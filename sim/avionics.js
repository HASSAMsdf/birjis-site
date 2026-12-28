// sim/avionics.js — the two display units of the glass cockpit (PFD and MFD): softkey rows, PFD windows,
// MFD pages, FMS knobs, menus, transponder entry, engine display pages, reversion and power-up.
//
// Pure ES module: no DOM, no three.js, no JSON import, no Math.random, no Date.now. Deterministic: the same
// inputs and steps give the same out, and serialize()/restore() round-trip as plain JSON.
//
// Data (passed in, never imported):
//   opts.data  = data/avionics.json  (softkey rows, levels, pages, windows, menus, map, timer/refs, xpdr, av_nav)
//   opts.world = data/world.json     (used to create the navigator when opts.nav is not given)
//   P          = makeParams(data/c172s-training-values.json): every number about the aircraft and the avionics
//                behaviour constants (rows "av.*"), read with P.v(id). Where data/avionics.json carries a p_id, P wins.
// Navigation (flight plan, direct-to, procedures, receivers, nearest lists) is sim/nav.js: one nav object.
//
// Sources of the behaviour: CRG = cockpit reference guide of the trainer's glass cockpit (printed pages), IM = the
// aircraft information manual. A behaviour the sources do not state is our closest logical choice; the list of those
// is in the report of this module (functions with confirmed:false), not repeated here.
//
// API (docs/flight-contract.md, Phase 3b):
//   const g = createGdu(P, { data, world, nav?, variant?, start?, checklists?, galRem? })
//   g.input(kind, stateKey, arg)  kind "press" | "release" | "turn" (arg clicks, + = clockwise) | "set" (arg value) | "move" (arg [dx, dy])
//   g.step(dt, env, pwr)          env = flight state (contract); pwr = { pfd, mfd, com1, com2, nav1, nav2, xpdr, audio, ap, adc, ahrs, dme, gps }
//   g.out                         displays, nav, xpdr, requests to the radios, sounds (one-shot)
//   g.serialize() / g.restore(o)
//   createAvionics(P, opts) composes the display units, sim/radios.js and sim/afcs.js into one avionics (see below).

import { createNav } from "./nav.js";
import { createRadios } from "./radios.js";
import { createAfcs } from "./afcs.js";

const NM = 1852;
const D2R = Math.PI / 180;
// Standard atmosphere (physics, not the aircraft): sea-level temperature, kelvin offset and lapse rate per metre,
// used only by the cold-temperature compensation of the minimums (TEMP COMP).
const ISA_T0_C = 15;
const KELVIN = 273;
const LAPSE_C_PER_M = 0.0065;
const FT = 0.3048;
const HPA_PER_INHG = 33.8639;   // unit conversion (1 inHg in hPa)

const ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";   // identifier characters of the FMS entry
const wrap360 = (a) => ((a % 360) + 360) % 360;
const crs360 = (a) => { const w = Math.round(wrap360(a)); return w === 0 ? 360 : w; };
const mod = (a, n) => ((a % n) + n) % n;
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const deep = (o) => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));
const sgn = (v) => (v > 0 ? 1 : v < 0 ? -1 : 0);
const clicksOf = (a) => (isNum(a) ? Math.trunc(a) : 1);

// Annunciation levels (CRG p115-116): warnings sound a continuous tone until acknowledged, cautions a single chime.
// PITCH TRIM has no tone; LOW VOLTS has no tone on the ground. Unknown names are advisories.
const ALERT_LEVEL = {
  "OIL PRESSURE": "warning", "LOW VOLTS": "warning", "HIGH VOLTS": "warning", "CO LVL HIGH": "warning", "PITCH TRIM": "warning",
  "LOW FUEL L": "caution", "LOW FUEL R": "caution", "LOW VACUUM": "caution", "STBY BATT": "caution", "STBY BAT": "caution",
};
const ALERT_NO_TONE = new Set(["PITCH TRIM"]);
const ALERT_NO_TONE_GROUND = new Set(["LOW VOLTS"]);
const LEVELS = ["warning", "caution", "advisory"];

const EIS_ROWS = new Set(["ENGINE", "LEAN", "SYSTEM", "GAL_REM"]);
const PFD_UA_DISABLED = new Set(["goto:INSET", "goto:PFD", "window:tmr", "window:nrst", "window:dme_tune", "goto:XPDR"]);
const LRUS = [
  ["PFD", "pfd"], ["MFD", "mfd"], ["COM1", "com1"], ["COM2", "com2"], ["NAV1", "nav1"], ["NAV2", "nav2"], ["XPDR", "xpdr"],
  ["AUDIO", "audio"], ["AFCS", "ap"], ["ADC", "adc"], ["AHRS", "ahrs"], ["DME", "dme"], ["GPS", "gps"],
];

// ================================================================================================== createGdu
export function createGdu(P, opts = {}) {
  const AV = opts.data;
  if (!AV || !AV.softkeys || !AV.softkey_levels) throw new Error("avionics: createGdu needs opts.data (data/avionics.json)");
  if (!P || typeof P.v !== "function") throw new Error("avionics: createGdu needs P from makeParams");
  const pv = (id, fallback) => (P.has(id) ? P.v(id) : fallback !== undefined ? fallback : P.v(id));

  // ---- constants: P first (rows av.*), data/avionics.json as the fallback where it carries the value ----
  const R = AV.windows.rules;
  const UA = pv(R.unusual_attitude.p_id, [R.unusual_attitude.pitch_up_deg, R.unusual_attitude.pitch_down_deg, R.unusual_attitude.bank_deg]);
  const KNOB_BOX_S = pv(R.knob_boxes.p_id, R.knob_boxes.seconds);
  const RANGES = pv(AV.map.ranges_nm.p_id, AV.map.ranges_nm.value);
  const DEF_RANGE = pv(AV.map.default_range_nm.p_id, [AV.map.default_range_nm.mfd, AV.map.default_range_nm.inset]);
  const TERRAIN_BANDS = pv(AV.map.terrain_colours.p_id, AV.map.terrain_colours.bands.filter((b) => isNum(b.ft)).map((b) => b.ft));
  const MINS = AV.timer_refs.minimums;
  const MIN_LIM = pv(MINS.p_id, [MINS.alt_ft.min, MINS.alt_ft.max, MINS.temp_c.min, MINS.temp_c.max]);
  const IDENT_S = pv(AV.xpdr.ident_s.p_id, AV.xpdr.ident_s.value);
  const XPDR_COMMIT_S = pv(AV.xpdr.code.fms_entry.p_id, AV.xpdr.code.fms_entry.auto_commit_s);
  const TA_NM = P.v("av.tis_ta_nm");        // TIS traffic advisory zone (game values, confirmed:false)
  const TA_FT = P.v("av.tis_ta_ft");
  const VFR = String(pv("av.vfr_code", AV.xpdr.vfr_code.value));
  const STD_BARO = P.v("av.std_baro_inhg");
  const BARO_STEP = P.v("sys.baro_step_inhg");
  const BARO_RANGE = P.v("sys.baro_range_inhg");
  const BARO_DEF = P.v("sys.baro_default_inhg");
  const BARO_STEP_HPA = P.v("av.baro_step_hpa");
  const REF_STEP = pv("av.refs_step_kt", AV.timer_refs.refs_rules.step_kt);
  const NCYL = P.v("av.eis_cylinders");
  const CYL_AUTO_S = P.v("av.cyl_slct_auto_s");
  const PEAK_DROP = P.v("av.assist_peak_drop_f");
  const EGT_SPREAD = P.v("av.egt_cyl_spread_f");
  const CHT_SPREAD = P.v("av.cht_cyl_spread_f");
  const BOOT_S = P.v("av.gdu_boot_s");
  const CLR_HOLD_S = P.v("av.clr_hold_s");
  const [ALT_STEP, DIST_STEP, CRS_STEP, MIN_STEP] = P.v("av.fms_steps");
  const HOLD_MIN = P.v("av.hold_leg_min");
  const PTR_STEP = P.v("av.map_pointer_step");
  const JOY_RANGE = new Set(AV.map.joystick.range_pages), JOY_PAN = new Set(AV.map.joystick.pan_pages);
  // the traffic map page's own range: inner/outer ring pairs (CRG p76-77; the pairs other than 2/6 nm are ours)
  const TFC = pv(AV.map.traffic_ranges_nm.p_id, AV.map.traffic_ranges_nm.value);
  const TFC_DEF = Math.max(0, TFC.findIndex((r) => r[0] === AV.map.traffic_ranges_nm.default[0] && r[1] === AV.map.traffic_ranges_nm.default[1]));
  const tfcIdx = () => clamp(isNum(S.mfd.tfcRange) ? S.mfd.tfcRange : TFC_DEF, 0, TFC.length - 1);   // older saved states have none
  const EIS = AV.pages.mfd.eis;
  const FUEL_MAX = P.v(EIS.gal_rem.max.id);
  const RST_USED = EIS.rst_fuel.used;
  const RST_REM = P.v(EIS.rst_fuel.remaining.id);
  const RPM_RED = P.v("engine.rpm_red_display");     // IM 7-30: at or above this the LEAN/SYSTEM page returns to ENGINE
  const OIL_T_MAX = P.v("oil.temp_max");              // IM 7-32: oil hotter than this on LEAN/SYSTEM returns to ENGINE
  const CHT_RED = P.v("cht.green")[1];               // CYL SLCT is disabled while a cylinder is in the red (CRG p7-8)
  const REFS = AV.timer_refs.refs.map((r) => ({ id: r.id, label: r.label, kt: P.v(r.speed), on: !!r.default_on }));
  const XPDR_MODES = AV.xpdr.modes.map((m) => m.id);
  const MIN_MODES = MINS.modes.slice();

  const INST = new Set(AV.equipment.installed.map((e) => e.id));
  const installed = (id) => !id || INST.has(id);

  // ---- navigator ----
  function navCfg() {
    const o = {};
    for (const [k, c] of Object.entries(AV.av_nav || {})) if (c && isNum(c.value)) o[k] = c.p_id && P.has(c.p_id) ? P.v(c.p_id) : c.value;
    if (isNum(o.cdi_dots)) o.cdi_dots_full = o.cdi_dots;       // nav.js calls it cdi_dots_full
    for (const k of ["term_radius_nm", "apr_faf_nm", "ils_capture_nm", "vnav_fpa_deg", "seq_turn_rate_dps"]) if (P.has("av." + k)) o[k] = P.v("av." + k);
    return o;
  }
  const NAV_CFG = navCfg();
  const ownNav = !opts.nav;
  if (ownNav && !opts.world) throw new Error("avionics: createGdu needs opts.world (data/world.json) or opts.nav");
  const WORLD = ownNav ? opts.world : null;
  const worldWith = (usr) => ({ ...WORLD, user_waypoints: [...(WORLD.user_waypoints || []), ...usr.map((u) => ({ ident: u.ident, pos: u.pos.slice() }))] });
  let nav = opts.nav || createNav(WORLD, NAV_CFG);
  function rebuildNav() {
    if (!ownNav) return false;
    const st = nav.serialize();
    nav = createNav(worldWith(S.usr), NAV_CFG);
    nav.restore(st);
    return true;
  }

  // ---- data lookups ----
  const rowOf = (d, lv) => (AV.softkeys[d] || {})[lv] || null;
  const levelOf = (d, lv) => (AV.softkey_levels[d] || {})[lv] || null;
  const cycleCache = new Map();
  function cycleOf(action) {
    if (cycleCache.has(action)) return cycleCache.get(action);
    let c = null;
    for (const d of ["pfd", "mfd"]) for (const row of Object.values(AV.softkeys[d])) for (const e of row) if (!c && e.action === action && e.cycle) c = e.cycle;
    cycleCache.set(action, c);
    return c;
  }
  const entryCache = new Map();
  function entryOfAction(action) {
    if (entryCache.has(action)) return entryCache.get(action);
    let f = null;
    for (const d of ["pfd", "mfd"]) for (const row of Object.values(AV.softkeys[d])) for (const e of row) if (!f && e.action === action) f = e;
    entryCache.set(action, f);
    return f;
  }
  const PM = AV.pages.mfd;
  const PAGE = new Map();      // id -> { id, label, softkeys, group }
  const GROUPS = [];           // large-knob stops: { id, pages: [ids] }
  for (const g of PM.groups) {
    const ids = [];
    for (const p of g.pages) { if (!installed(p.needs)) continue; PAGE.set(p.id, { ...p, group: g.id }); ids.push(p.id); }
    GROUPS.push({ id: g.id, pages: ids });
  }
  if (PM.checklist_page && installed(PM.checklist_page.needs)) {
    const cp = PM.checklist_page;
    PAGE.set(cp.id, { ...cp, group: "CHKLIST" });
    if (cp.in_large_fms_cycle) {
      const k = GROUPS.findIndex((g) => g.id === cp.after_group);
      GROUPS.splice(k < 0 ? GROUPS.length : k + 1, 0, { id: "CHKLIST", pages: [cp.id] });
    }
  }
  for (const p of PM.fpl_key.pages) PAGE.set(p.id, { ...p, group: "FPL" });
  PAGE.set(PM.power_up.id, { ...PM.power_up, group: "POWER" });
  const FPL_PAGES = PM.fpl_key.pages.map((p) => p.id);
  const CHK_PAGE = PM.checklist_page ? PM.checklist_page.id : "checklist";
  const PROC_ITEMS = AV.windows.pfd.proc.items.slice();

  // ---- state ----
  const rangeIdx = (nm) => { const i = RANGES.indexOf(nm); return i >= 0 ? i : 0; };
  const pfdDefaults = () => ({ hsi: "360", brg1: "off", brg2: "off", wind: { on: false, opt: 1 }, altMeters: false, baroUnit: "IN" });
  const mapDefaults = () => ({ range: rangeIdx(DEF_RANGE[0]), dcltr: 0, topo: true, terrain: false, traffic: false, profile: false, airways: "off", orient: AV.map.orientation.default });
  function freshPfd() {
    return {
      level: "top", win: null, menu: null, confirm: null, notice: null,
      inset: { on: false, dcltr: 0, traffic: "off", topo: true, terrain: false, range: rangeIdx(DEF_RANGE[1]), pan: false, ptr: null },
      ...pfdDefaults(), dmeInfo: false, stdBaro: false, baro: BARO_DEF, cdi: "GPS", dmeSrc: "NAV1", crs: { NAV1: 360, NAV2: 360 },
      tmr: { set_s: 0, val_s: 0, dir: "UP", userDir: "UP", run: false, cmd: "START?", expired: false },
      refs: REFS.map((r) => ({ ...r, def: r.kt })),
      mins: { mode: MINS.default, alt: 0, temp: 0 },
    };
  }
  // the checklist page's place and checks (S.mfd.chk): group, list, item, the field the large knob is on, the checks (by list id: the
  // ids of the checked items), the checklist RETURN goes back to, whether GO TO NEXT CHECKLIST? holds the cursor, and at = the ids of
  // the place (group, list, item) to find it again in another file (the other panel's lists after a variant switch, review of B6-A:
  // the place and the checks were kept by position, so they pointed at other lists and items). The cursor is on the items (the current
  // item of the current list) whenever the page opens: CRG p104 steps 2 and 4 turn the large knob to reach GROUP, then CHECKLIST
  // (data/avionics.json checklist_page.cursor_start, confirmed false)
  const freshChk = () => ({ g: 0, l: 0, item: 0, field: "items", checked: {}, ret: null, next: false, at: null });
  function freshMfd() {
    const last = {};
    for (const g of GROUPS) last[g.id] = g.pages[0];
    return {
      level: "top", page: PM.default_page, last, prevPage: null, fplPrev: null, goBack: null, fromPointer: false,
      win: null, menu: null, confirm: null, notice: null, cur: null,
      map: { ...mapDefaults(), pan: false, ptr: null },
      tis: "operate", tnaMute: false, terrainView: "360", tfcRange: TFC_DEF,
      info: { airport_info: null, int_info: null, vor_info: null, user_wpt: null },
      trip: { mode: "AUTO", sub: "wpts", from: "P.POS", to: null, leg: 0, man: null },
      status: { lru: 0, db: "MFD" },
      chk: freshChk(),
      clrHeld: null,
    };
  }
  const startRun = opts.start === "running" || opts.start === "air";
  let S = {
    t: 0,
    variant: opts.variant || null,
    units: { pfd: { phase: startRun ? "run" : "off", bootT: 0 }, mfd: { phase: startRun ? "run" : "off", bootT: 0 } },
    backup: false, rev: false, ua: false,
    pfd: freshPfd(), mfd: freshMfd(),
    xpdr: { mode: AV.xpdr.initial.mode, code: String(AV.xpdr.initial.code), prev: null, entry: null, fms: null, ident_s: 0 },
    eis: { page: { pfd: "ENGINE", mfd: "ENGINE" }, cylSel: null, cylT: 0, snap: { egt: null, hot: null, chtRed: false, ff: 0 }, assist: { on: false, max: null, peakCyl: null, peak: null }, rem: isNum(opts.galRem) ? clamp(opts.galRem, 0, FUEL_MAX) : FUEL_MAX, used: 0 },
    alerts: { items: {}, order: [] },
    usr: [], usrN: 0, catalog: [], recent: [],
    flight: { air: null, dep_t: null, flight_s: 0, odo_nm: 0, trip_nm: 0 },
    last: { pos: null, alt: null, gs: 0, trk: 0, hdg: 0, onGround: true, vs: 0, t: 0, oat: null, radio: null },
    prev: { alt: null, marker: null, tis: null, onGround: null, rpmRed: false, oilHot: false, xpdrPw: false },
    boxes: { hdg: 0, crs: 0 },
    reqN: 0,
    pend: { sounds: [], req: [] },
  };
  let D = {};               // values derived by the last step (not state: rebuilt by every step)
  let chkCache = { src: null, groups: [] };
  let chkEnvSrc = null;     // the last env.checklists given to step() (data, not state)
  const out = {};

  // ================================================================================================ helpers
  const pwrOk = (pw, k) => pw == null || pw[k] === undefined || !!pw[k];
  let PW = null;            // pwr of the last step
  const pw = (k) => pwrOk(PW, k);
  const alive = (u) => S.units[u].phase !== "off";
  const running = (u) => S.units[u].phase === "run" || S.units[u].phase === "powerup";
  const logical = (u) => (u === "mfd" && S.units.mfd.phase === "powerup" ? "mfd" : S.rev ? "pfd" : u);
  const posNow = () => (S.last.pos ? S.last.pos.slice() : null);
  const gpsOk = () => pw("gps") && !!S.last.pos;
  function sound(kind, extra) { S.pend.sounds.push({ t: Math.round(S.t * 1000) / 1000, kind, ...(extra || {}) }); }
  function request(kind, o) { S.reqN += 1; const r = { n: S.reqN, kind, ...o }; S.pend.req.push(r); return r; }
  function notice(d, code, extra) { S[d].notice = { code, ...(extra || {}) }; }
  const wpLabel = (w) => (w ? w.ident : null);
  function activeIdent() {
    const dto = nav.fpl.dto;
    if (dto && !dto.inPlan) return dto.ident;
    const w = nav.fpl.activeWpt;
    return w ? w.ident : null;
  }
  function find(ident) { return ident ? nav.find(ident) : null; }
  function addRecent(ident) { S.recent = [ident, ...S.recent.filter((x) => x !== ident)]; }
  function brgDistTo(p) {
    if (!S.last.pos || !p) return { brg_deg: null, dist_nm: null };
    return nav.brgDist(S.last.pos, p);
  }

  // ---- identifier entry (letters with the small knob, position with the large knob) ----
  function editNew(text) { return { chars: [], pos: 0, orig: text || "" }; }
  function editTurnChar(ed, c) {
    const cur = ed.chars[ed.pos];
    let i = cur == null ? (c > 0 ? -1 : 0) : ALPHA.indexOf(cur);
    i = mod(i + c, ALPHA.length);
    ed.chars[ed.pos] = ALPHA[i];
  }
  function editMove(ed, c) { ed.pos = clamp(ed.pos + c, 0, Math.max(0, ed.chars.length)); }
  const editText = (ed) => ed.chars.filter((x) => x != null).join("");

  // ================================================================================================ levels and softkeys
  function lvEff(d) {
    const lv = S[d].level;
    if (d !== "pfd") return lv;
    if (S.rev && lv === "top") return "top_rev";
    if (!S.rev) { const m = levelOf("pfd", lv); if (m && m.when === "reversion") return "top"; }
    return lv;
  }
  function pageRow() { const p = PAGE.get(S.mfd.page); return p ? p.softkeys : "top"; }
  function enter(d, lv) {
    if (!rowOf(d, lv)) return false;
    const was = S[d].level;
    if (d === "pfd" && was === "CODE" && lv !== "CODE") { S.xpdr.entry = null; S.xpdr.fms = null; }
    S[d].level = lv;
    const m = levelOf(d, lv);
    if (m && m.on_enter) run(d, m.on_enter, null);
    return true;
  }
  function back(d) {
    const m = levelOf(d, lvEff(d));
    if (!m || m.parent == null) return false;
    let p = m.parent === "@page" ? pageRow() : m.parent;
    if (d === "pfd" && p === "top" && S.rev) p = "top_rev";
    return enter(d, p);
  }

  function cond(when, d) {
    switch (when) {
      case "gps.suspended": return nav.fpl.suspended;
      case "alerts.warning_unack": return unack("warning");
      case "alerts.caution_unack": return unack("caution");
      case "alerts.advisory_unack": return unack("advisory");
      case "chk.item_checked": { const c = chkCur(); return !!(c && c.checked[c.item]); }
      case "status.db_pfd": return S.mfd.status.db === "PFD";
      case "page.reached_from_map_pointer": return !!S.mfd.fromPointer;
      case "map.pointer_active": return !!S.mfd.map.pan;
      default: return false;
    }
  }
  // The data rows carry WARNING and CAUTION for the ALERTS key; the ADVISORY label (new message) is added here when
  // the data does not have it yet.
  const EXTRA_ALT = { alerts: [{ when: "alerts.advisory_unack", label: "ADVISORY" }] };

  function cycleState(action) {
    switch (action) {
      case "cycle:brg1": return [S.pfd, "brg1"];
      case "cycle:brg2": return [S.pfd, "brg2"];
      case "cycle:cdi": return [S.pfd, "cdi"];
      case "cycle:inset_dcltr": return [S.pfd.inset, "dcltr"];
      case "cycle:inset_traffic": return [S.pfd.inset, "traffic"];
      case "cycle:map_dcltr": return [S.mfd.map, "dcltr"];
      case "cycle:map_airways": return [S.mfd.map, "airways"];
      default: return null;
    }
  }
  const TOGGLES = {
    "toggle:alt_meters": () => [S.pfd, "altMeters"],
    "toggle:dme_info": () => [S.pfd, "dmeInfo"],
    "toggle:inset_terrain": () => [S.pfd.inset, "terrain"],
    "toggle:inset_topo": () => [S.pfd.inset, "topo"],
    "toggle:map_profile": () => [S.mfd.map, "profile"],
    "toggle:map_terrain": () => [S.mfd.map, "terrain"],
    "toggle:map_topo": () => [S.mfd.map, "topo"],
    "toggle:map_traffic": () => [S.mfd.map, "traffic"],
    "toggle:tis_tna_mute": () => [S.mfd, "tnaMute"],
  };

  function onFor(d, a) {
    if (TOGGLES[a]) { const [o, k] = TOGGLES[a](); return !!o[k]; }
    const cs = cycleState(a);
    // lit (data softkey_levels.rules.lit): on away from the off state of the cycle; off null = a selector, never on (CDI)
    if (cs) { const c = cycleOf(a); if (!c) return false; const off = "off" in c ? c.off : c.states[0]; return off !== null && cs[0][cs[1]] !== off; }
    const [h, x, y] = a.split(":");
    switch (h) {
      case "toggle": return a === "toggle:obs" ? nav.fpl.obs.on : a === "toggle:status_db" ? S.mfd.status.db === "PFD" : false;
      case "xpdr": return x === "mode" ? S.xpdr.mode === y : x === "vfr" ? S.xpdr.code === VFR : x === "ident" ? S.xpdr.ident_s > 0 : false;
      case "hsi": return S.pfd.hsi === x;
      case "wind": return x === "opt" ? S.pfd.wind.on && S.pfd.wind.opt === Number(y) : x === "off" ? !S.pfd.wind.on : S.pfd.wind.on;
      case "baro": return x === "std" ? S.pfd.stdBaro : S.pfd.baroUnit === y.toUpperCase();
      case "window": return !!(S.pfd.win && S.pfd.win.kind === x);
      case "alerts": return !!(S.pfd.win && S.pfd.win.kind === "alerts");
      case "goto": return EIS_ROWS.has(lvEff(d)) && EIS_ROWS.has(x) && x !== "GAL_REM" ? S.eis.page[d] === x : false;
      case "eis": return x === "assist" ? S.eis.assist.on : x === "cyl_slct" ? S.eis.cylSel != null : false;
      case "tis": return S.mfd.tis === x;
      case "terrain": return S.mfd.terrainView === y;
      case "trip": return x === "auto" ? S.mfd.trip.mode === "AUTO" : x === "manual" ? S.mfd.trip.mode === "MANUAL" : x === "wpts" ? S.mfd.trip.sub === "wpts" : x === "fpl" ? S.mfd.trip.sub === "fpl" : false;
      default: return false;
    }
  }
  function enabledFor(d, a) {
    if (d === "pfd" && S.ua && PFD_UA_DISABLED.has(a)) return false;
    if (a === "toggle:obs") return gpsOk() && (nav.fpl.suspended || nav.fpl.active >= 0 || !!nav.fpl.dto);
    if (a === "eis:cyl_slct") return !S.eis.assist.on && !S.eis.snap.chtRed;
    if (a === "goto:CHKLIST") return chkGroups().length > 0;
    if (a === "chk:return") return !!S.mfd.chk.ret;
    // without a checklist file the page (reached with the large FMS knob) has nothing to check or open: only EXIT works
    if ((a === "chk:check" || a === "chk:uncheck" || a === "chk:emergency" || a === "chk:uncheck_all" || a === "chk:reset_all") && !chkGroups().length) return false;
    if (a.startsWith("xpdr:")) return pw("xpdr");
    if (a === "tis:operate" || a === "tis:standby" || a === "cycle:inset_traffic" || a === "toggle:map_traffic") return installed("tis");
    return true;
  }
  function resolveKey(d, lv, i) {
    const blank = { label: "", on: false, enabled: false, action: null };
    const row = rowOf(d, lv);
    const e = row && row[i];
    if (!e || !e.action || !installed(e.needs)) return blank;
    if (e.visible_when && !cond(e.visible_when, d)) return blank;
    let label = e.label;
    let action = e.action;
    let alt = false;
    const alts = [...(e.label_alt || [])];
    for (const x of EXTRA_ALT[e.action] || []) if (!alts.some((y) => y.when === x.when)) alts.push(x);
    for (const x of alts) if (cond(x.when, d)) { label = x.label; if (x.action) action = x.action; alt = true; break; }
    if (!alt && e.cycle && e.cycle.labels) {
      const cs = cycleState(e.action);
      if (cs) { const k = e.cycle.states.indexOf(cs[0][cs[1]]); if (k >= 0) label = e.cycle.labels[k]; }
    }
    if (e.value && label.includes("%v")) label = label.replace("%v", String(Math.round(P.v(e.value.id) * (e.value.times || 1) * 100) / 100));
    return { label, on: onFor(d, action), enabled: enabledFor(d, action), action };
  }
  function softkeysOf(u) {
    if (!running(u)) return Array.from({ length: 12 }, () => ({ label: "", on: false, enabled: false }));
    const d = logical(u);
    const lv = u === "mfd" && S.units.mfd.phase === "powerup" ? PM.power_up.softkeys : lvEff(d);
    return Array.from({ length: 12 }, (_, i) => { const k = resolveKey(d, lv, i); return { label: k.label, on: k.on, enabled: k.enabled }; });
  }
  function pressSoftkey(u, n) {
    if (!running(u) || !(n >= 1 && n <= 12)) return false;
    const d = logical(u);
    const lv = u === "mfd" && S.units.mfd.phase === "powerup" ? PM.power_up.softkeys : lvEff(d);
    const k = resolveKey(d, lv, n - 1);
    S[d].notice = null;
    if (!k.action || !k.enabled) return false;
    const e = rowOf(d, lv)[n - 1];
    const r = run(d, k.action, e);
    if (e.then) enter(d, d === "pfd" && S.rev && e.then === "top" ? "top_rev" : e.then);
    return !!r || !!e.then;
  }

  // ================================================================================================ actions
  function run(d, a, e) {
    if (TOGGLES[a]) { const [o, k] = TOGGLES[a](); o[k] = !o[k]; return true; }
    const cs = cycleState(a);
    if (cs) return doCycle(d, a, e, cs);
    const [h, x, y] = a.split(":");
    switch (h) {
      case "back": return back(d);
      case "goto": return enter(d, x);
      case "alerts": return doAlerts(d);
      case "baro":
        if (x === "std") { S.pfd.stdBaro = true; S.pfd.baro = STD_BARO; request("baro", { inhg: STD_BARO }); return true; }
        S.pfd.baroUnit = y.toUpperCase();
        return true;
      case "hsi": S.pfd.hsi = x; return true;
      case "inset": S.pfd.inset.on = x === "on"; if (!S.pfd.inset.on) { S.pfd.inset.pan = false; S.pfd.inset.ptr = null; } return true;
      case "wind":
        if (x === "off") S.pfd.wind.on = false;
        else if (x === "on") S.pfd.wind.on = true;
        else { S.pfd.wind.on = true; S.pfd.wind.opt = Number(y); }
        return true;
      case "pfd": { Object.assign(S.pfd, pfdDefaults()); return true; }   // pfd:dflts
      case "window": return toggleWin(d, x);
      case "toggle":
        if (x === "obs") return doObs();
        if (x === "status_db") { S.mfd.status.db = S.mfd.status.db === "PFD" ? "MFD" : "PFD"; return true; }
        return false;
      case "xpdr": return doXpdr(x, y);
      case "eis": return doEis(d, x);
      case "eng": return doFuel(x, y, e);
      case "dto": if (x === "cancel") { const ok = nav.fpl.cancelDirect(posNow() || undefined); closeWin(d, "dto"); return ok; } return false;
      case "fpl": return doFpl(d, x);
      case "chk": return doChk(x);
      case "map":
        if (x === "orient") { S.mfd.map.orient = y; return true; }
        if (x === "setup") {
          if (y === "defaults") { Object.assign(S.mfd.map, mapDefaults()); return true; }
          const k = { topo: "topo", terrain: "terrain", traffic: "traffic" }[y];
          if (k) { S.mfd.map[k] = !S.mfd.map[k]; return true; }
        }
        return false;
      case "menu": if (x === "map_setup") { openMenu("mfd", "mfd_map_setup"); return true; } return false;
      case "page": if (x === "go_back") { if (S.mfd.goBack) setPage(S.mfd.goBack); S.mfd.fromPointer = false; S.mfd.goBack = null; return true; } return false;
      case "powerup": return ackPowerUp();
      case "refs": for (const r of S.pfd.refs) r.on = x === "all_on"; return true;
      case "status": if (x === "lru") { S.mfd.status.lru = mod(S.mfd.status.lru + 1, LRUS.length); return true; } return false;
      case "terrain": S.mfd.terrainView = y; return true;
      case "tis": S.mfd.tis = x; return true;
      case "trip": return doTrip(x);
      case "user_wpt": return x === "new" ? usrNew(false) : usrDeleteAsk();
      default: return false;
    }
  }

  function doCycle(d, a, e, [o, k]) {
    const c = (e && e.cycle) || cycleOf(a);
    if (!c) return false;
    const i = c.states.indexOf(o[k]);
    o[k] = c.states[mod(i + 1, c.states.length)];
    if (a === "cycle:cdi" && (o[k] === "NAV1" || o[k] === "NAV2")) request("radio_box", { radio: o[k].toLowerCase() });
    return true;
  }

  // ---- alerts ----
  function unack(level) { for (const n of S.alerts.order) { const it = S.alerts.items[n]; if (it.level === level && !it.ack) return true; } return false; }
  function doAlerts(d) {
    for (const lvl of LEVELS) {
      if (!unack(lvl)) continue;
      for (const n of S.alerts.order) { const it = S.alerts.items[n]; if (it.level === lvl) it.ack = true; }
      if (lvl === "advisory") openWin("pfd", { kind: "alerts", scroll: 0 });
      return true;
    }
    return toggleWin(d, "alerts");
  }

  // ---- OBS / SUSP (CRG p1) ----
  function doObs() {
    if (nav.fpl.suspended) return nav.fpl.setSusp(false);
    const on = !nav.fpl.obs.on;
    nav.fpl.setObs(on);
    return true;
  }

  // ---- transponder (CRG p15-16, p146) ----
  function doXpdr(x, y) {
    const X = S.xpdr;
    if (!pw("xpdr")) return false;
    switch (x) {
      case "mode": X.mode = y; return true;
      case "vfr":
        if (X.code !== VFR) { X.prev = X.code; X.code = VFR; } else if (X.prev) { X.code = X.prev; X.prev = null; }
        X.entry = null; X.fms = null;
        return true;
      case "ident": if (X.mode === "STBY") return false; X.ident_s = IDENT_S; sound("xpdr_ident"); return true;
      case "code_start": X.entry = ""; X.fms = null; return true;
      case "digit":
        if (X.entry == null || X.entry.length >= 4) X.entry = "";
        X.fms = null;
        X.entry += y;
        if (X.entry.length === 4) { X.code = X.entry; X.entry = null; }
        return true;
      case "bksp": if (X.entry) { X.entry = X.entry.slice(0, -1); return true; } return false;
      default: return false;
    }
  }
  function xpdrFms(ctl, c) {
    const X = S.xpdr;
    if (!pw("xpdr")) return false;
    if (ctl === "inner") {
      if (!X.fms) X.fms = { digits: X.code.split("").map(Number), pair: 0, idle: 0 };
      const p = X.fms.pair * 2;
      const v = mod(X.fms.digits[p] * 8 + X.fms.digits[p + 1] + c, 64);
      X.fms.digits[p] = Math.floor(v / 8); X.fms.digits[p + 1] = v % 8; X.fms.idle = 0;
      X.entry = null;
      return true;
    }
    if (ctl === "outer") { if (!X.fms) X.fms = { digits: X.code.split("").map(Number), pair: 0, idle: 0 }; X.fms.pair = c > 0 ? 1 : 0; X.fms.idle = 0; return true; }
    if (ctl === "ent" && X.fms) { X.code = X.fms.digits.join(""); X.fms = null; return true; }
    if (ctl === "clr" && X.fms) { X.fms = null; return true; }
    return false;
  }

  // ---- engine display (CRG p7-10, IM 7-29..7-40) ----
  function doEis(d, x) {
    const E = S.eis;
    if (x === "engine" || x === "lean" || x === "system") {
      E.page[d] = x.toUpperCase();
      if (x === "lean") { E.cylSel = null; E.cylT = 0; }
      return true;
    }
    if (x === "cyl_slct") {
      if (E.assist.on || E.snap.chtRed) return false;
      const base = E.cylSel == null ? (E.snap.hot == null ? -1 : E.snap.hot) : E.cylSel;
      E.cylSel = mod(base + 1, NCYL); E.cylT = 0;
      return true;
    }
    if (x === "assist") {
      if (E.assist.on) E.assist = { on: false, max: null, peakCyl: null, peak: null };
      else { E.assist = { on: true, max: E.snap.egt ? E.snap.egt.slice() : null, peakCyl: null, peak: null }; E.cylSel = null; }
      return true;
    }
    return false;
  }
  function doFuel(x, y, e) {
    const E = S.eis;
    if (x === "rst_fuel") { E.used = RST_USED; E.rem = RST_REM; return true; }
    if (x !== "gal") return false;
    if (y === "full" || y === "tabs") {
      const en = e && e.value ? e : entryOfAction("eng:gal:" + y);
      E.rem = y === "full" ? FUEL_MAX : clamp(P.v(en.value.id) * (en.value.times || 1), EIS.gal_rem.min, FUEL_MAX);
      return true;
    }
    E.rem = clamp(E.rem + Number(y), EIS.gal_rem.min, FUEL_MAX);
    return true;
  }

  // ---- power-up page (CRG p153) ----
  function ackPowerUp() {
    if (S.units.mfd.phase !== "powerup") return false;
    S.units.mfd.phase = "run";
    S.mfd.page = PM.default_page;
    S.mfd.level = pageRow();
    return true;
  }

  // ================================================================================================ windows (PFD lower right; MFD pop-ups)
  function openWin(d, w) {
    S[d].win = w; S[d].menu = null; S[d].confirm = null;
    return true;
  }
  function closeWin(d, kind) { if (S[d].win && (!kind || S[d].win.kind === kind)) S[d].win = null; S[d].menu = null; }
  function toggleWin(d, kind) {
    if (S[d].win && S[d].win.kind === kind) { closeWin(d); return true; }
    const w = newWin(d, kind);
    return w ? openWin(d, w) : false;
  }
  function newWin(d, kind) {
    switch (kind) {
      case "dto": return dtoNew(d);
      case "fpl": return { kind: "fpl", cur: fplCurNew() };
      case "proc": return { kind: "proc", stage: "menu", sel: 0 };
      case "nrst": return { kind: "nrst", sel: 0 };
      case "tmr": return { kind: "tmr", f: 0 };
      case "alerts": return { kind: "alerts", scroll: 0 };
      case "dme_tune": return { kind: "dme_tune", sel: S.pfd.dmeSrc === "NAV2" ? 1 : 0 };
      default: return null;
    }
  }

  // ---- Direct-to (CRG p23-24) ----
  function dtoDefault(d) {
    const w = S[d].win;
    if (d === "pfd" && w && w.kind === "fpl") { const L = nav.fpl.legs[w.cur.row]; if (L) return L.ident; }
    if (d === "mfd") {
      const pg = S.mfd.page;
      if (S.mfd.info[pg]) return S.mfd.info[pg];
      if (pg === "fpl_active" && S.mfd.cur) { const L = nav.fpl.legs[S.mfd.cur.row]; if (L) return L.ident; }
      const nl = nrstList(pg);
      if (nl && S.mfd.cur && nl[S.mfd.cur.sel]) return nl[S.mfd.cur.sel].ident;
    }
    return activeIdent() || "";
  }
  function dtoNew(d) {
    const ident = dtoDefault(d);
    const f = find(ident);
    return { kind: "dto", f: "ident", ident, ed: null, alt: null, ref: "MSL", off: 0, crs: null, isApt: !!(f && f.kind === "apt"), bad: false };
  }
  function dtoFields(w) { return w.isApt ? ["ident", "alt", "ref", "off", "crs", "act"] : ["ident", "alt", "off", "crs", "act"]; }
  function dtoKey(d, w, ctl, c) {
    const fs = dtoFields(w);
    if (ctl === "outer") {
      if (w.ed) editMove(w.ed, c);
      else w.f = fs[clamp(fs.indexOf(w.f) + c, 0, fs.length - 1)];
      return true;
    }
    if (ctl === "inner") {
      switch (w.f) {
        case "ident": if (!w.ed) w.ed = editNew(w.ident); editTurnChar(w.ed, c); w.bad = false; return true;
        case "alt": w.alt = Math.max(0, (w.alt == null ? Math.round((S.last.alt || 0) / ALT_STEP) * ALT_STEP : w.alt) + c * ALT_STEP); return true;
        case "ref": w.ref = w.ref === "MSL" ? "AGL" : "MSL"; return true;
        case "off": w.off = Math.max(0, w.off + c * DIST_STEP); return true;
        case "crs": { const b = w.crs == null ? dtoBearing(w.ident) : w.crs; w.crs = crs360((b == null ? 360 : b) + c * CRS_STEP); return true; }
        default: return false;
      }
    }
    if (ctl === "ent") {
      if (w.f === "ident") {
        if (w.ed) {
          const t = editText(w.ed);
          const f = find(t);
          if (!f) { w.bad = true; notice(d, "wpt_not_found", { ident: t }); return false; }
          w.ident = f.ident; w.ed = null; w.isApt = f.kind === "apt";
        } else if (!find(w.ident)) { w.bad = true; notice(d, "wpt_not_found", { ident: w.ident }); return false; }
        w.f = "act";
        return true;
      }
      if (w.f === "alt") { w.f = w.isApt ? "ref" : "off"; return true; }
      if (w.f === "ref") { w.f = "off"; return true; }
      if (w.f === "off" || w.f === "crs") { w.f = "act"; return true; }
      if (w.f === "act") return dtoActivate(d, w);
      return false;
    }
    if (ctl === "clr") { if (w.ed) { w.ed = null; return true; } closeWin(d); return true; }
    return false;
  }
  function dtoBearing(ident) { const f = find(ident); return f && S.last.pos ? Math.round(nav.brgDist(S.last.pos, f.pos).brg_deg) : null; }
  function dtoActivate(d, w) {
    if (!gpsOk()) { notice(d, "no_gps"); return false; }
    const f = find(w.ident);
    if (!f) { notice(d, "wpt_not_found", { ident: w.ident }); return false; }
    const elev = isNum(f.elev_ft) ? f.elev_ft : 0;
    const alt = w.alt == null ? undefined : w.ref === "AGL" ? w.alt + elev : w.alt;
    const ok = nav.fpl.directTo(f.ident, posNow(), w.crs == null ? undefined : w.crs, { alt_ft: alt, offset_nm: w.off });
    if (ok) { addRecent(f.ident); closeWin(d); }
    return ok;
  }

  // ---- flight plan cursor (PFD window, MFD active flight plan page; CRG p25-26, p36-44) ----
  function fplCurNew() {
    const a = nav.fpl.active;
    return { row: a >= 0 ? a : 0, col: "wpt", ins: null, pick: null, altEdit: null };
  }
  function pickItems() {
    const seen = new Set();
    const items = [];
    const add = (ident, src) => { if (ident && !seen.has(ident)) { seen.add(ident); items.push({ ident, src }); } };
    for (const L of nav.fpl.legs) add(L.ident, "FPL");
    if (S.last.pos) for (const k of ["apt", "vor", "int"]) for (const n of nav.nearest(k, S.last.pos)) add(n.ident, "NRST");
    for (const r of S.recent) add(r, "RECENT");
    for (const u of S.usr) add(u.ident, "USER");
    return items;
  }
  function fplKey(d, cur, ctl, c, editFn) {
    const legs = nav.fpl.legs;
    const n = legs.length;
    if (cur.pick) {
      if (ctl === "outer" || ctl === "inner") { cur.pick.sel = clamp(cur.pick.sel + c, 0, Math.max(0, cur.pick.items.length - 1)); return true; }
      if (ctl === "ent") { const it = cur.pick.items[cur.pick.sel]; cur.pick = null; if (it) cur.ins = { ed: null, ident: it.ident, stage: "confirm" }; return true; }
      if (ctl === "clr") { cur.pick = null; return true; }
      return false;
    }
    if (cur.ins) {
      const I = cur.ins;
      if (I.stage === "ident") {
        if (ctl === "inner") { editTurnChar(I.ed, c); return true; }
        if (ctl === "outer") { editMove(I.ed, c); return true; }
        if (ctl === "ent") {
          const t = editText(I.ed);
          const f = find(t);
          if (!f) { notice(d, "wpt_not_found", { ident: t }); return false; }
          I.ident = f.ident; I.stage = "confirm";
          return true;
        }
      } else if (ctl === "ent") {
        const ok = nav.fpl.insert(cur.row, I.ident, { pos: posNow() || undefined });
        if (ok) { addRecent(I.ident); cur.row += 1; }
        cur.ins = null;
        return ok;
      }
      if (ctl === "clr") { cur.ins = null; return true; }
      return false;
    }
    if (cur.altEdit != null) {
      if (ctl === "inner") { cur.altEdit = Math.max(0, cur.altEdit + c * ALT_STEP); return true; }
      if (ctl === "ent") { nav.fpl.setAlt(cur.row, cur.altEdit, "AT"); cur.altEdit = null; return true; }
      if (ctl === "clr") { cur.altEdit = null; return true; }
      if (ctl === "outer") cur.altEdit = null;
    }
    if (ctl === "outer") {
      const s = clamp(cur.row * 2 + (cur.col === "alt" ? 1 : 0) + c, 0, n * 2);
      cur.row = Math.floor(s / 2); cur.col = s % 2 && cur.row < n ? "alt" : "wpt";
      return true;
    }
    if (ctl === "inner") {
      if (cur.col === "alt" && cur.row < n) {
        const L = legs[cur.row];
        const base = isNum(L.alt_ft) ? L.alt_ft : Math.round((S.last.alt || 0) / ALT_STEP) * ALT_STEP;
        cur.altEdit = Math.max(0, base + c * ALT_STEP);
        return true;
      }
      if (c > 0) cur.ins = { ed: editNew(""), ident: null, stage: "ident" };
      else cur.pick = { items: pickItems(), sel: 0 };
      return true;
    }
    if (ctl === "ent") {
      if (cur.col === "alt" && cur.row < n) { const L = legs[cur.row]; if (isNum(L.alt_ft) && !L.designated) return nav.fpl.designate(cur.row, true); }
      return false;
    }
    if (ctl === "clr") {
      if (cur.row >= n) return false;
      const L = legs[cur.row];
      if (cur.col === "alt") { if (L.designated) return nav.fpl.designate(cur.row, false); return false; }
      ask(d, `REMOVE ${L.ident}?`, { op: "fpl_remove", i: cur.row, ident: L.ident });
      return true;
    }
    return editFn ? editFn(ctl, c) : false;
  }
  function fplCursor(d) {
    if (d === "pfd") return S.pfd.win && S.pfd.win.kind === "fpl" ? S.pfd.win.cur : null;
    return S.mfd.page === "fpl_active" && S.mfd.cur ? S.mfd.cur : null;
  }

  // ---- confirmations (OK / CANCEL) ----
  function ask(d, prompt, op) { S[d].confirm = { prompt, op, sel: 0 }; S[d].menu = null; }
  function confirmKey(d, ctl, c) {
    const C = S[d].confirm;
    if (ctl === "outer" || ctl === "inner") { C.sel = mod(C.sel + c, 2); return true; }
    if (ctl === "clr") { S[d].confirm = null; return true; }
    if (ctl === "ent") { S[d].confirm = null; return C.sel === 0 ? runOp(d, C.op) : true; }
    return false;
  }
  function runOp(d, op) {
    const pos = posNow() || undefined;
    switch (op.op) {
      case "fpl_remove": return nav.fpl.remove(op.i);
      case "activate_leg": return nav.fpl.activateLeg(op.i, pos);
      case "fpl_delete": return nav.fpl.clear();
      case "fpl_invert": return nav.fpl.invert();
      case "fpl_store": return storePlan();
      case "cat_activate": { const p = S.catalog[op.slot]; if (!p) return false; nav.fpl.load(p.idents, { pos }); setPage("fpl_active"); return true; }
      case "cat_invert": { const p = S.catalog[op.slot]; if (!p) return false; nav.fpl.load(p.idents.slice().reverse(), { pos }); setPage("fpl_active"); return true; }
      case "cat_copy": { const p = S.catalog[op.slot]; if (!p) return false; S.catalog[freeSlot()] = deep(p); return true; }
      case "cat_delete": if (!S.catalog[op.slot]) return false; S.catalog[op.slot] = null; return true;
      case "usr_delete": return usrDelete(op.ident);
      case "missed": return nav.fpl.activateMissed();
      default: return false;
    }
  }

  // ---- menus (CRG: MENU key; rules no_menu and fms) ----
  function menuCtx(d) {
    const w = S[d].win;
    if (w) { const def = (AV.windows[d] || {})[w.kind]; return def && def.menu ? def.menu : null; }
    if (d === "pfd") return null;
    const pg = S.mfd.page;
    const name = pg === "trip_planning" ? "mfd_trip" : "mfd_" + pg;
    return AV.menus[name] ? name : null;
  }
  function openMenu(d, ctx) {
    if (!ctx) { S[d].menu = { ctx: "none", items: [], sel: 0 }; return; }
    const items = AV.menus[ctx].items.filter((it) => installed(it.needs)).map((it) => ({ label: it.label, action: it.action }));
    S[d].menu = { ctx, items, sel: 0 };
  }
  function menuKey(d, ctl, c) {
    const M = S[d].menu;
    // the small knob's push closes the menu: the map setup back to the navigation map (CRG p53), the other menus the
    // same way (menus.rules.fms_push, confirmed:false for them)
    if (ctl === "push") { S[d].menu = null; return true; }
    if (M.ctx === "none") { if (ctl === "ent" || ctl === "clr" || ctl === "menu") { S[d].menu = null; return true; } return false; }
    if (ctl === "outer" || ctl === "inner") { M.sel = clamp(M.sel + c, 0, M.items.length - 1); return true; }
    if (ctl === "clr" || ctl === "menu") { S[d].menu = null; return true; }
    if (ctl === "ent") {
      const it = M.items[M.sel];
      const keep = M.ctx === "mfd_map_setup";      // the map setup stays open for the next change
      S[d].menu = keep ? M : null;
      return it ? run(d, it.action, null) : false;
    }
    return false;
  }

  // ---- flight plan actions (softkeys and menu items) ----
  function freeSlot() { const i = S.catalog.indexOf(null); return i >= 0 ? i : S.catalog.length; }
  function storePlan() {
    const ids = nav.fpl.legs.filter((L) => L.seg === "enr").map((L) => L.ident);
    if (!ids.length) return false;
    S.catalog[freeSlot()] = { idents: ids };
    return true;
  }
  function doFpl(d, x) {
    const cur = fplCursor(d);
    const legs = nav.fpl.legs;
    const row = cur ? cur.row : nav.fpl.active;
    switch (x) {
      case "activate_leg":
        if (!(row >= 0 && row < legs.length)) return false;
        ask(d, "ACTIVATE LEG?", { op: "activate_leg", i: row });
        return true;
      case "delete": if (!legs.length) return false; ask(d, "DELETE FLIGHT PLAN?", { op: "fpl_delete" }); return true;
      case "invert": if (!legs.length) return false; ask(d, "INVERT FLIGHT PLAN?", { op: "fpl_invert" }); return true;
      case "store": if (!legs.length) return false; ask(d, "STORE FLIGHT PLAN?", { op: "fpl_store" }); return true;
      case "hold_wpt":
        if (!(row >= 0 && row < legs.length)) return false;
        return openWin(d, holdNew(row, false));
      case "hold_ppos": if (!gpsOk()) { notice(d, "no_gps"); return false; } return openWin(d, holdNew(-1, true));
      case "ld_airway": return airwayOpen(d, row);
      case "ld_wpt": return usrNew(true);
      case "temp_comp": return openWin(d, { kind: "tcomp", temp: S.pfd.mins.temp, on: !!S.mfd.tcomp });
      case "new": { const s = freeSlot(); S.catalog[s] = { idents: [] }; S.mfd.cur = { sel: s, edit: { row: 0, ins: null } }; setPage("fpl_catalog", true); return true; }
      case "cat_activate": case "cat_invert": case "cat_copy": case "cat_delete": {
        const s = catSel();
        if (s == null || !S.catalog[s]) return false;
        const q = { cat_activate: "ACTIVATE FLIGHT PLAN?", cat_invert: "INVERT AND ACTIVATE STORED FLIGHT PLAN?", cat_copy: "COPY FLIGHT PLAN?", cat_delete: "DELETE FLIGHT PLAN?" }[x];
        ask(d, q, { op: x, slot: s });
        return true;
      }
      case "cat_edit": { const s = catSel(); if (s == null || !S.catalog[s]) return false; S.mfd.cur = { sel: s, edit: { row: 0, ins: null } }; return true; }
      case "import": case "export": notice(d, "no_card"); return false;
      default: return false;
    }
  }
  function catSel() {
    if (S.mfd.page !== "fpl_catalog") return null;
    if (S.mfd.cur) return S.mfd.cur.sel;
    const i = S.catalog.findIndex((p) => !!p);
    return i >= 0 ? i : null;
  }

  // ---- holding (CRG p39-41, our fields) ----
  function holdNew(row, ppos) {
    const L = row >= 0 ? nav.fpl.legs[row] : null;
    const dtk = L && isNum(L.dtk) ? L.dtk : S.last.trk || 360;
    return { kind: "hold", row, ppos, f: 0, crs: crs360(dtk), dir: "INBOUND", turn: "R", mode: "TIME", len: HOLD_MIN, load: 0 };
  }
  const HOLD_FIELDS = ["crs", "dir", "turn", "mode", "len", "load"];
  function holdKey(d, w, ctl, c) {
    if (ctl === "outer") { w.f = clamp(w.f + c, 0, HOLD_FIELDS.length - 1); return true; }
    if (ctl === "clr") { closeWin(d); return true; }
    const f = HOLD_FIELDS[w.f];
    if (ctl === "inner") {
      if (f === "crs") w.crs = crs360(w.crs + c * CRS_STEP);
      else if (f === "dir") w.dir = w.dir === "INBOUND" ? "OUTBOUND" : "INBOUND";
      else if (f === "turn") w.turn = w.turn === "R" ? "L" : "R";
      else if (f === "mode") w.mode = w.mode === "TIME" ? "DIST" : "TIME";
      else if (f === "len") w.len = Math.max(1, w.len + c);
      else w.load = mod(w.load + c, 2);
      return true;
    }
    if (ctl === "ent") {
      if (f !== "load") { w.f = HOLD_FIELDS.length - 1; return true; }
      return holdLoad(d, w);
    }
    return false;
  }
  function holdLoad(d, w) {
    let i = w.row;
    let ident;
    if (w.ppos) {
      const u = usrAdd(posNow());
      if (!u) { notice(d, "usr_unsupported"); return false; }
      const a = nav.fpl.active;
      const at = a >= 0 ? a : nav.fpl.length;
      if (!nav.fpl.insert(at, u.ident, { pos: posNow() })) return false;
      i = at; ident = u.ident;
    } else ident = nav.fpl.legs[i] && nav.fpl.legs[i].ident;
    if (!ident) return false;
    const st = nav.serialize();
    const wp = st.wpts[i];
    if (!wp) return false;
    wp.hold = { fix: wp.ident, inbound_crs: w.dir === "INBOUND" ? w.crs : crs360(w.crs + 180), turn: w.turn, ...(w.mode === "TIME" ? { leg_min: w.len } : { leg_nm: w.len }) };
    wp.fly = "over";
    nav.restore(st);
    if (w.load === 1 || w.ppos) nav.fpl.directTo(ident, posNow() || undefined);
    closeWin(d);
    return true;
  }

  // ---- airways (LD AIRWY: CRG p37-38) ----
  function airwayOpen(d, row) {
    const L = nav.fpl.legs[row];
    if (!L) return false;
    const ways = (nav.world.airways || []).filter((a) => a.fixes.includes(L.ident));
    if (!ways.length) { notice(d, "no_airway", { ident: L.ident }); return false; }
    return openWin(d, { kind: "airway", row, entry: L.ident, ways: ways.map((a) => a.ident), sel: 0, stage: "airway", exit: 0 });
  }
  function airwayExits(w) {
    const a = (nav.world.airways || []).find((x) => x.ident === w.ways[w.sel]);
    if (!a) return [];
    const k = a.fixes.indexOf(w.entry);
    const fwd = a.fixes.slice(k + 1);
    const rev = a.fixes.slice(0, k).reverse();
    return [...fwd.map((f, j) => ({ ident: f, path: fwd.slice(0, j + 1) })), ...rev.map((f, j) => ({ ident: f, path: rev.slice(0, j + 1) }))];
  }
  function airwayKey(d, w, ctl, c) {
    if (ctl === "clr") { closeWin(d); return true; }
    if (ctl === "outer" || ctl === "inner") {
      if (w.stage === "airway") w.sel = clamp(w.sel + c, 0, w.ways.length - 1);
      else w.exit = clamp(w.exit + c, 0, Math.max(0, airwayExits(w).length - 1));
      return true;
    }
    if (ctl === "ent") {
      if (w.stage === "airway") { w.stage = "exit"; w.exit = 0; return true; }
      const ex = airwayExits(w)[w.exit];
      if (!ex) return false;
      let at = w.row + 1;
      for (const f of ex.path) if (nav.fpl.insert(at, f, { pos: posNow() || undefined })) at++;
      closeWin(d);
      return true;
    }
    return false;
  }

  // ---- temperature compensation box (CRG p51) ----
  function tcompKey(d, w, ctl, c) {
    if (ctl === "inner") { w.temp = clamp(w.temp + c, MIN_LIM[2], MIN_LIM[3]); return true; }
    if (ctl === "outer") { w.on = !w.on; return true; }
    if (ctl === "ent") { S.mfd.tcomp = w.on ? { temp: w.temp } : null; closeWin(d); return true; }
    if (ctl === "clr") { closeWin(d); return true; }
    return false;
  }
  function tempComp(altFt, tempC, elevFt) {
    // cold-temperature correction of an altitude above the airport (standard atmosphere, ICAO-style formula)
    if (!isNum(altFt) || !isNum(tempC)) return altFt;
    const elevM = (isNum(elevFt) ? elevFt : 0) * FT;
    const hM = Math.max(0, altFt * FT - elevM);
    const t0 = tempC + LAPSE_C_PER_M * elevM;                     // airport temperature brought to sea level
    if (t0 >= ISA_T0_C) return altFt;
    const corr = hM * (ISA_T0_C - t0) / (KELVIN + t0 - 0.5 * LAPSE_C_PER_M * (hM + elevM));
    return altFt + corr / FT;
  }
  function minsElev() {
    const a = nav.fpl.approach;
    if (a && isNum(a.elev_ft)) return a.elev_ft;
    if (S.last.pos) { const n = nav.nearest("apt", S.last.pos, 1)[0]; if (n) return n.elev_ft; }
    return 0;
  }

  // ---- procedures (CRG p47-50) ----
  function procAirports() {
    const all = nav.airports.filter((a) => nav.approaches(a.ident).length > 0).map((a) => a.ident);
    const pref = [];
    const ap = nav.fpl.approach;
    if (ap) pref.push(ap.apt);
    const legs = nav.fpl.legs.filter((L) => L.kind === "apt");
    if (legs.length) pref.push(legs[legs.length - 1].ident);
    if (S.last.pos) for (const n of nav.nearest("apt", S.last.pos)) pref.push(n.ident);
    const order = [...new Set([...pref, ...all])].filter((x) => all.includes(x));
    return order;
  }
  function procItemOk(item) {
    const ap = nav.fpl.approach;
    const act = nav.fpl.activeWpt;
    switch (item) {
      case "SELECT APPROACH": return procAirports().length > 0;
      case "ACTIVATE APPROACH": return !!ap;
      case "ACTIVATE VECTOR-TO-FINAL": return !!ap;
      case "ACTIVATE MISSED APPROACH": return !!ap && !!act && act.seg === "apr";
      default: return true;
    }
  }
  function autoTune(ap) {
    // CRG p17: the approach's NAV frequency goes in the active or standby NAV field depending on the CDI source
    if (!ap || !isNum(ap.nav_mhz)) return;
    request("radio_freq", { radio: "nav1", field: S.pfd.cdi === "NAV1" ? "standby" : "active", mhz: ap.nav_mhz });
  }
  function procKey(d, w, ctl, c) {
    const pos = posNow() || undefined;
    if (ctl === "clr") { closeWin(d); return true; }
    const list = procList(w);
    if (ctl === "outer" || ctl === "inner") {
      if (w.stage === "mins") { w.mins = MIN_MODES[mod(MIN_MODES.indexOf(w.mins) + c, MIN_MODES.length)]; return true; }
      if (w.stage === "min_alt") { w.minAlt = clamp(w.minAlt + c * MIN_STEP, MIN_LIM[0], MIN_LIM[1]); return true; }
      if (w.stage === "min_temp") { w.minTemp = clamp(w.minTemp + c, MIN_LIM[2], MIN_LIM[3]); return true; }
      if (w.stage === "load") { w.load = mod(w.load + c, 2); return true; }
      if (w.stage === "missed") return false;
      w.sel = clamp(w.sel + c, 0, Math.max(0, list.length - 1));
      return true;
    }
    if (ctl !== "ent") return false;
    switch (w.stage) {
      case "menu": {
        const item = PROC_ITEMS[w.sel];
        if (!procItemOk(item)) { notice(d, "not_available"); return false; }
        if (item === "SELECT APPROACH") { Object.assign(w, { stage: "apt", sel: 0 }); return true; }
        if (item === "SELECT ARRIVAL" || item === "SELECT DEPARTURE") {
          const apt = procAirports()[0] || (S.last.pos ? (nav.nearest("apt", S.last.pos, 1)[0] || {}).ident : null);
          const has = apt ? (item === "SELECT ARRIVAL" ? nav.arrivals(apt) : nav.departures(apt)).length > 0 : false;
          notice(d, has ? "not_supported" : "no_procedure", { apt });
          return false;
        }
        if (item === "ACTIVATE APPROACH") { const ok = nav.fpl.activateApproach(pos); if (ok) autoTune(nav.fpl.approach); closeWin(d); return ok; }
        if (item === "ACTIVATE VECTOR-TO-FINAL") { const ok = nav.fpl.activateVtf(); if (ok) autoTune(nav.fpl.approach); closeWin(d); return ok; }
        if (item === "ACTIVATE MISSED APPROACH") { w.stage = "missed"; return true; }
        return false;
      }
      case "apt": { const a = list[w.sel]; if (!a) return false; Object.assign(w, { apt: a, stage: "apr", sel: 0 }); return true; }
      case "apr": { const a = list[w.sel]; if (!a) return false; Object.assign(w, { apr: a, stage: "trans", sel: 0 }); return true; }
      case "trans": {
        const t = list[w.sel];
        if (!t) return false;
        const apInfo = nav.approaches(w.apt).find((x) => x.name === w.apr);
        Object.assign(w, { trans: t, stage: "mins", mins: S.pfd.mins.mode, minAlt: apInfo && isNum(apInfo.minimums_ft) ? apInfo.minimums_ft : S.pfd.mins.alt, minTemp: S.pfd.mins.temp });
        return true;
      }
      case "mins": w.stage = w.mins === "OFF" ? "load" : "min_alt"; w.load = 0; return true;
      case "min_alt": w.stage = w.mins === "TEMP COMP" ? "min_temp" : "load"; return true;
      case "min_temp": w.stage = "load"; return true;
      case "load": {
        const vtf = w.trans === "VECTORS";
        const ok = nav.fpl.loadApproach(w.apt, w.apr, w.trans, { activate: w.load === 1, vtf, pos });
        if (!ok) return false;
        S.pfd.mins = { mode: w.mins, alt: w.mins === "OFF" ? S.pfd.mins.alt : w.minAlt, temp: w.mins === "TEMP COMP" ? w.minTemp : S.pfd.mins.temp };
        autoTune(nav.fpl.approach);
        closeWin(d);
        return true;
      }
      case "missed": { const ok = nav.fpl.activateMissed(); closeWin(d); return ok; }
      default: return false;
    }
  }
  function procList(w) {
    switch (w.stage) {
      case "menu": return PROC_ITEMS;
      case "apt": return procAirports();
      case "apr": return nav.approaches(w.apt).map((a) => a.name);
      case "trans": return (nav.approaches(w.apt).find((a) => a.name === w.apr) || { transitions: [] }).transitions;
      default: return [];
    }
  }

  // ---- nearest airports window (PFD; CRG p17) ----
  function nrstFreqs() {
    if (!gpsOk()) return [];
    const rows = [];
    for (const a of nav.nearest("apt", S.last.pos)) for (const f of a.freqs) rows.push({ ident: a.ident, type: f.type, mhz: f.mhz, brg_deg: a.brg_deg, dist_nm: a.dist_nm });
    return rows;
  }
  function comLoad(mhz, from, d) {
    // CRG p17: on the PFD, ENT puts the highlighted frequency in the standby field of the active COM (the COM MIC
    // radio); on the MFD it goes to the standby field of the radio in the tuning box ("com" = the boxed COM, which
    // sim/radios.js resolves)
    if (d === "mfd") return request("com_load", { radio: "com", field: "standby", mhz, from });
    const mic = S.last.radio && S.last.radio.mic ? String(S.last.radio.mic).toLowerCase() : "com1";
    return request("com_load", { radio: mic === "com2" ? "com2" : "com1", field: "standby", mhz, from });
  }
  function navLoad(mhz, from) {
    // MFD pages only (CRG p17): the standby of the NAV in the tuning box ("nav", resolved by sim/radios.js)
    return request("radio_freq", { radio: "nav", field: "standby", mhz, from });
  }
  function nrstKey(d, w, ctl, c) {
    const rows = nrstFreqs();
    if (ctl === "outer" || ctl === "inner") { w.sel = clamp(w.sel + c, 0, Math.max(0, rows.length - 1)); return true; }
    if (ctl === "ent") { const r = rows[w.sel]; if (!r) return false; comLoad(r.mhz, r.ident + " " + r.type); return true; }
    if (ctl === "clr") { closeWin(d); return true; }
    return false;
  }

  // ---- timer / references (CRG p2-3) ----
  function tmrFields() {
    const f = ["t_h", "t_m", "t_s", "dir", "run"];
    for (const r of S.pfd.refs) f.push(r.id, r.id + "_on");
    f.push("min_mode");
    if (S.pfd.mins.mode !== "OFF") f.push("min_alt");
    if (S.pfd.mins.mode === "TEMP COMP") f.push("min_temp");
    return f;
  }
  function tmrCmds() { const T = S.pfd.tmr; return T.run ? ["STOP?"] : ["START?", "RESET?"]; }
  function tmrExec() {
    const T = S.pfd.tmr;
    if (T.cmd === "START?") { T.run = true; T.cmd = "STOP?"; return true; }
    if (T.cmd === "STOP?") { T.run = false; T.cmd = "RESET?"; return true; }
    if (T.cmd === "RESET?") { T.run = false; T.val_s = T.set_s; T.dir = T.userDir; T.expired = false; T.cmd = "START?"; return true; }
    return false;
  }
  function tmrKey(d, w, ctl, c) {
    const fs = tmrFields();
    const T = S.pfd.tmr;
    if (w.f >= fs.length) w.f = fs.length - 1;
    const f = fs[w.f];
    if (ctl === "outer") { w.f = clamp(w.f + c, 0, fs.length - 1); return true; }
    if (ctl === "clr") { closeWin(d); return true; }
    const ref = S.pfd.refs.find((r) => r.id === f || r.id + "_on" === f);
    if (ctl === "inner") {
      if (f === "t_h" || f === "t_m" || f === "t_s") {
        let h = Math.floor(T.set_s / 3600); let m = Math.floor((T.set_s % 3600) / 60); let s = T.set_s % 60;
        if (f === "t_h") h = mod(h + c, 100); else if (f === "t_m") m = mod(m + c, 60); else s = mod(s + c, 60);
        T.set_s = h * 3600 + m * 60 + s;
        if (!T.run) T.val_s = T.set_s;
        return true;
      }
      if (f === "dir") { T.dir = T.dir === "UP" ? "DN" : "UP"; T.userDir = T.dir; return true; }
      if (f === "run") { const cmds = tmrCmds(); T.cmd = cmds[mod(cmds.indexOf(T.cmd) + c, cmds.length)]; return true; }
      if (ref && f === ref.id) { ref.kt = Math.max(0, ref.kt + c * REF_STEP); return true; }
      if (ref) { ref.on = c > 0; return true; }
      if (f === "min_mode") { S.pfd.mins.mode = MIN_MODES[mod(MIN_MODES.indexOf(S.pfd.mins.mode) + c, MIN_MODES.length)]; return true; }
      if (f === "min_alt") { S.pfd.mins.alt = clamp(S.pfd.mins.alt + c * MIN_STEP, MIN_LIM[0], MIN_LIM[1]); return true; }
      if (f === "min_temp") { S.pfd.mins.temp = clamp(S.pfd.mins.temp + c, MIN_LIM[2], MIN_LIM[3]); return true; }
      return false;
    }
    if (ctl === "ent") {
      if (f === "t_h" || f === "t_m" || f === "t_s") { w.f = fs.indexOf("dir"); return true; }
      if (f === "dir") { w.f = fs.indexOf("run"); return true; }
      if (f === "run") return tmrExec();
      if (ref && f === ref.id) { w.f = fs.indexOf(ref.id + "_on"); return true; }
      if (ref) { w.f = clamp(w.f + 1, 0, fs.length - 1); return true; }
      if (f === "min_mode") { const k = fs.indexOf("min_alt"); if (k >= 0) w.f = k; return true; }
      if (f === "min_alt") { const k = fs.indexOf("min_temp"); if (k >= 0) w.f = k; return true; }
      return false;
    }
    return false;
  }

  // ---- DME tuning (CRG p15) and alerts window ----
  function dmeKey(d, w, ctl, c) {
    if (ctl === "inner") { w.sel = mod(w.sel + c, 2); return true; }
    if (ctl === "outer") return true;
    if (ctl === "ent") { S.pfd.dmeSrc = w.sel === 1 ? "NAV2" : "NAV1"; closeWin(d); return true; }
    if (ctl === "clr") { closeWin(d); return true; }
    return false;
  }
  function alertsKey(d, w, ctl, c) {
    if (ctl === "outer" || ctl === "inner") { w.scroll = clamp(w.scroll + c, 0, Math.max(0, S.alerts.order.length - 1)); return true; }
    return false;
  }
  const WIN_KEYS = { dto: dtoKey, proc: procKey, nrst: nrstKey, tmr: tmrKey, dme_tune: dmeKey, alerts: alertsKey, hold: holdKey, airway: airwayKey, tcomp: tcompKey };

  // ================================================================================================ MFD pages
  function setPage(id, keepCur) {
    const p = PAGE.get(id);
    if (!p) return false;
    const M = S.mfd;
    // opening the checklist page (CHKLIST or the large FMS knob): the cursor on the current item (checklist_page.cursor_start)
    if (id === CHK_PAGE && M.page !== CHK_PAGE) { M.prevPage = M.page; M.chk.field = "items"; M.chk.next = false; }
    if (FPL_PAGES.includes(id) && !FPL_PAGES.includes(M.page)) M.fplPrev = M.page;
    if (id !== M.page) { M.map.pan = false; M.map.ptr = null; }   // leaving the page ends panning (map.joystick.leave_page)
    M.page = id;
    if (M.last[p.group] !== undefined) M.last[p.group] = id;
    if (!keepCur) M.cur = null;
    if (!EIS_ROWS.has(M.level)) M.level = p.softkeys;
    M.menu = null;
    if (id === "airport_info" && !M.info.airport_info && S.last.pos) { const n = nav.nearest("apt", S.last.pos, 1)[0]; if (n) M.info.airport_info = n.ident; }
    if (id === "vor_info" && !M.info.vor_info && S.last.pos) { const n = nav.nearest("vor", S.last.pos, 1)[0]; if (n) M.info.vor_info = n.ident; }
    if (id === "int_info" && !M.info.int_info && S.last.pos) { const n = nav.nearest("int", S.last.pos, 1)[0]; if (n) M.info.int_info = n.ident; }
    if (id === "user_wpt" && !M.info.user_wpt && S.usr.length) M.info.user_wpt = S.usr[0].ident;
    return true;
  }
  function groupStep(c) {
    const M = S.mfd;
    const p = PAGE.get(M.page);
    let gi = GROUPS.findIndex((g) => g.id === (p && p.group));
    if (gi < 0) { const pv0 = PAGE.get(M.fplPrev || PM.default_page); gi = Math.max(0, GROUPS.findIndex((g) => g.id === (pv0 && pv0.group))); if (FPL_PAGES.includes(M.page)) c = 0; }
    gi = mod(gi + c, GROUPS.length);
    const g = GROUPS[gi];
    return setPage(M.last[g.id] && g.pages.includes(M.last[g.id]) ? M.last[g.id] : g.pages[0]);
  }
  function pageStep(c) {
    const M = S.mfd;
    if (FPL_PAGES.includes(M.page)) { const i = FPL_PAGES.indexOf(M.page); return setPage(FPL_PAGES[mod(i + c, FPL_PAGES.length)]); }
    const p = PAGE.get(M.page);
    const g = GROUPS.find((x) => x.id === (p && p.group));
    if (!g) return false;
    return setPage(g.pages[mod(g.pages.indexOf(M.page) + c, g.pages.length)]);
  }
  function nrstList(pg) {
    if (!pg || !pg.startsWith("nrst_")) return null;
    if (!gpsOk()) return [];
    const p = S.last.pos;
    switch (pg) {
      case "nrst_airports": return nav.nearest("apt", p).map((a) => ({ ident: a.ident, brg_deg: a.brg_deg, dist_nm: a.dist_nm, elev_ft: a.elev_ft, rwy: a.rwy, apr: a.apr, freqs: a.freqs }));
      case "nrst_int": return nav.nearest("int", p).map((a) => ({ ident: a.ident, brg_deg: a.brg_deg, dist_nm: a.dist_nm }));
      case "nrst_vor": return nav.nearest("vor", p).map((a) => ({ ident: a.ident, type: a.type, mhz: a.mhz, brg_deg: a.brg_deg, dist_nm: a.dist_nm }));
      case "nrst_user": return S.usr.map((u) => ({ ident: u.ident, ...nav.brgDist(p, u.pos) })).sort((a, b) => a.dist_nm - b.dist_nm || (a.ident < b.ident ? -1 : 1));
      case "nrst_freq": return nav.nearest("freq", p).map((f) => ({ ident: f.ident, type: f.type, mhz: f.mhz, brg_deg: f.brg_deg, dist_nm: f.dist_nm }));
      case "nrst_airspace": return [];     // world.json has no airspaces
      default: return [];
    }
  }
  function nrstRows(pg) {
    const l = nrstList(pg) || [];
    if (pg === "nrst_airports") { const rows = []; for (const a of l) for (const f of a.freqs) rows.push({ ident: a.ident, type: f.type, mhz: f.mhz }); return rows; }
    return l;
  }
  function infoFreqs(pg) {
    const id = S.mfd.info[pg];
    const f = find(id);
    if (!f) return [];
    if (pg === "airport_info") { const a = nav.airports.find((x) => x.ident === f.ident); return a ? (a.freqs || []).map((q) => ({ type: q.type, mhz: q.mhz, nav: false })) : []; }
    if (pg === "vor_info" && isNum(f.mhz)) return [{ type: f.type, mhz: f.mhz, nav: true }];
    return [];
  }
  const INFO_PAGES = new Set(["airport_info", "int_info", "vor_info", "user_wpt"]);
  const TRIP_FIELDS = (T) => (T.sub === "wpts" ? ["from", "to"] : ["leg"]).concat(T.mode === "MANUAL" ? ["gs", "ff", "fob"] : []);

  function mfdPageKey(ctl, c) {
    const M = S.mfd;
    const pg = M.page;
    if (pg === CHK_PAGE) return chkKey(ctl, c);
    if (ctl === "push") {
      if (M.cur) { M.cur = null; return true; }
      M.cur = pageCurNew(pg);
      return !!M.cur;
    }
    if (!M.cur) {
      if (ctl === "outer") return groupStep(c);
      if (ctl === "inner") return pageStep(c);
      if (ctl === "ent" && pg === "nav_map" && M.map.pan) return usrNew(false, true);
      return false;
    }
    // cursor on
    if (pg === "fpl_active") {
      const r = fplKey("mfd", M.cur, ctl, c);
      if (!r && ctl === "clr") { M.cur = null; return true; }
      return r;
    }
    if (pg === "fpl_catalog") return catKey(ctl, c);
    if (INFO_PAGES.has(pg)) return infoKey(pg, ctl, c);
    if (pg.startsWith("nrst_")) {
      const rows = nrstRows(pg);
      if (ctl === "outer" || ctl === "inner") { M.cur.sel = clamp(M.cur.sel + c, 0, Math.max(0, rows.length - 1)); return true; }
      if (ctl === "ent") {
        const r = rows[M.cur.sel];
        if (!r || !isNum(r.mhz)) return false;
        if (pg === "nrst_vor") navLoad(r.mhz, r.ident); else comLoad(r.mhz, r.ident + " " + (r.type || ""), "mfd");
        return true;
      }
      if (ctl === "clr") { M.cur = null; return true; }
      return false;
    }
    if (pg === "trip_planning") return tripKey(ctl, c);
    if (pg === "utility") {
      if (ctl === "outer" || ctl === "inner") { M.cur.f = mod(M.cur.f + c, 2); return true; }
      if (ctl === "ent") { if (M.cur.f === 0) S.flight.trip_nm = 0; else { S.flight.flight_s = 0; S.flight.dep_t = null; } return true; }
      if (ctl === "clr") { M.cur = null; return true; }
      return false;
    }
    if (ctl === "clr") { M.cur = null; return true; }
    return false;
  }
  function pageCurNew(pg) {
    if (pg === "fpl_active") return fplCurNew();
    if (pg === "fpl_catalog") return { sel: Math.max(0, S.catalog.findIndex((p) => !!p)), edit: null };
    if (INFO_PAGES.has(pg)) return { f: "ident", ed: null, sel: 0 };
    if (pg.startsWith("nrst_")) return { sel: 0 };
    if (pg === "trip_planning") return { f: 0, ed: null };
    if (pg === "utility") return { f: 0 };
    return null;
  }
  function infoKey(pg, ctl, c) {
    const M = S.mfd;
    const C = M.cur;
    if (pg === "user_wpt") {
      if (ctl === "outer" || ctl === "inner") { const i = S.usr.findIndex((u) => u.ident === M.info.user_wpt); const u = S.usr[clamp(i + c, 0, Math.max(0, S.usr.length - 1))]; M.info.user_wpt = u ? u.ident : null; return true; }
      if (ctl === "clr") { M.cur = null; return true; }
      return false;
    }
    if (C.f === "ident") {
      if (ctl === "inner") { if (!C.ed) C.ed = editNew(M.info[pg]); editTurnChar(C.ed, c); return true; }
      if (ctl === "outer") { if (C.ed) { editMove(C.ed, c); return true; } if (c > 0 && infoFreqs(pg).length) { C.f = "freq"; C.sel = 0; } return true; }
      if (ctl === "ent") {
        if (!C.ed) return false;
        const t = editText(C.ed);
        const f = find(t);
        const want = { airport_info: "apt", int_info: "int", vor_info: "vor" }[pg];
        if (!f || (want && f.kind !== want && !(want === "vor" && f.kind === "ils"))) { notice("mfd", "wpt_not_found", { ident: t }); return false; }
        M.info[pg] = f.ident; C.ed = null;
        return true;
      }
      if (ctl === "clr") { if (C.ed) { C.ed = null; return true; } M.cur = null; return true; }
      return false;
    }
    const fr = infoFreqs(pg);
    if (ctl === "inner") { C.sel = clamp(C.sel + c, 0, Math.max(0, fr.length - 1)); return true; }
    if (ctl === "outer") { if (c < 0 && C.sel === 0) C.f = "ident"; else C.sel = clamp(C.sel + c, 0, Math.max(0, fr.length - 1)); return true; }
    if (ctl === "ent") { const q = fr[C.sel]; if (!q) return false; if (q.nav) navLoad(q.mhz, M.info[pg]); else comLoad(q.mhz, M.info[pg] + " " + q.type, "mfd"); return true; }
    if (ctl === "clr") { M.cur = null; return true; }
    return false;
  }
  function catKey(ctl, c) {
    const M = S.mfd;
    const C = M.cur;
    if (C.edit) {
      const p = S.catalog[C.sel];
      if (!p) { C.edit = null; return false; }
      const E = C.edit;
      if (E.ins) {
        if (ctl === "inner") { editTurnChar(E.ins, c); return true; }
        if (ctl === "outer") { editMove(E.ins, c); return true; }
        if (ctl === "ent") { const t = editText(E.ins); const f = find(t); if (!f) { notice("mfd", "wpt_not_found", { ident: t }); return false; } p.idents.splice(E.row, 0, f.ident); E.row++; E.ins = null; addRecent(f.ident); return true; }
        if (ctl === "clr") { E.ins = null; return true; }
        return false;
      }
      if (ctl === "outer") { E.row = clamp(E.row + c, 0, p.idents.length); return true; }
      if (ctl === "inner") { if (c > 0) E.ins = editNew(""); return true; }
      if (ctl === "clr") { if (E.row < p.idents.length) { p.idents.splice(E.row, 1); return true; } C.edit = null; return true; }
      if (ctl === "ent") { C.edit = null; return true; }
      return false;
    }
    if (ctl === "outer" || ctl === "inner") { C.sel = clamp(C.sel + c, 0, Math.max(0, S.catalog.length - 1)); return true; }
    if (ctl === "clr") { M.cur = null; return true; }
    if (ctl === "ent") { if (S.catalog[C.sel]) { ask("mfd", "ACTIVATE FLIGHT PLAN?", { op: "cat_activate", slot: C.sel }); return true; } return false; }
    return false;
  }

  // ---- trip planning (CRG p29-30) ----
  function doTrip(x) {
    const T = S.mfd.trip;
    if (x === "auto") { T.mode = "AUTO"; return true; }
    if (x === "manual") { if (!T.man) { const a = tripAuto(); T.man = { gs: Math.round(a.gs), ff: Math.round(a.ff * 10) / 10, fob: Math.round(a.fob) }; } T.mode = "MANUAL"; return true; }
    if (x === "wpts") { T.sub = "wpts"; return true; }
    if (x === "fpl") { T.sub = "fpl"; return true; }
    if (x === "set_wpt_ppos") { T.from = "P.POS"; return true; }
    return false;
  }
  function tripAuto() { return { gs: S.last.gs || 0, ff: S.eis.snap.ff || 0, fob: S.eis.rem }; }
  function tripKey(ctl, c) {
    const T = S.mfd.trip;
    const C = S.mfd.cur;
    const fs = TRIP_FIELDS(T);
    if (C.f >= fs.length) C.f = 0;
    const f = fs[C.f];
    if (C.ed) {
      if (ctl === "inner") { editTurnChar(C.ed, c); return true; }
      if (ctl === "outer") { editMove(C.ed, c); return true; }
      if (ctl === "ent") { const t = editText(C.ed); const w = find(t); if (!w) { notice("mfd", "wpt_not_found", { ident: t }); return false; } T[f] = w.ident; C.ed = null; return true; }
      if (ctl === "clr") { C.ed = null; return true; }
      return false;
    }
    if (ctl === "outer") { C.f = clamp(C.f + c, 0, fs.length - 1); return true; }
    if (ctl === "inner") {
      if (f === "from" || f === "to") { C.ed = editNew(T[f]); editTurnChar(C.ed, c); return true; }
      if (f === "leg") { T.leg = clamp(T.leg + c, 0, Math.max(0, nav.fpl.length - 1)); return true; }
      if (f === "gs") { T.man.gs = Math.max(0, T.man.gs + c); return true; }
      if (f === "ff") { T.man.ff = Math.max(0, Math.round((T.man.ff + c / 10) * 10) / 10); return true; }
      if (f === "fob") { T.man.fob = Math.max(0, T.man.fob + c); return true; }
      return false;
    }
    if (ctl === "clr") { S.mfd.cur = null; return true; }
    return false;
  }
  function tripView() {
    const T = S.mfd.trip;
    const src = T.mode === "MANUAL" && T.man ? T.man : tripAuto();
    let dis = null;
    let dtk = null;
    let cum = null;
    if (T.sub === "wpts") {
      const a = T.from === "P.POS" ? S.last.pos : (find(T.from) || {}).pos;
      const b = (find(T.to) || {}).pos;
      if (a && b) { const r = nav.brgDist(a, b); dis = r.dist_nm; dtk = r.brg_deg; }
    } else {
      const L = nav.fpl.legs[T.leg];
      if (L) { dis = L.dis_nm; dtk = L.dtk; cum = L.cum_nm; }
    }
    const gs = src.gs;
    const ete = isNum(dis) && gs > 1 ? (dis / gs) * 3600 : null;
    const req = ete != null ? (ete / 3600) * src.ff : null;
    return {
      mode: T.mode, sub: T.sub, from: T.from, to: T.to, leg: T.leg, inputs: { gs, ff: src.ff, fob: src.fob },
      dtk_deg: dtk, dis_nm: dis, cum_nm: cum, ete_s: ete, eta_t: ete != null ? S.last.t + ete : null,
      fuel_req_gal: req, fuel_rem_gal: req != null ? src.fob - req : null,
      endur_s: src.ff > 0 ? (src.fob / src.ff) * 3600 : null, range_nm: src.ff > 0 ? (src.fob / src.ff) * gs : null,
      eff_nm_per_gal: src.ff > 0 ? gs / src.ff : null, cursor: S.mfd.page === "trip_planning" && S.mfd.cur ? TRIP_FIELDS(T)[S.mfd.cur.f] : null,
    };
  }

  // ---- user waypoints (CRG p44; LD WPT, NEW, DELETE, GO BACK) ----
  function usrAdd(p) {
    if (!p || !ownNav) return null;
    const ident = "USR" + String(S.usrN).padStart(3, "0");
    S.usrN += 1;
    const u = { ident, pos: [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10] };
    S.usr.push(u);
    rebuildNav();
    return u;
  }
  function usrNew(intoFpl, fromMapEnt) {
    const M = S.mfd;
    const ptr = M.map.pan && M.map.ptr ? M.map.ptr : null;
    const p = intoFpl || fromMapEnt ? ptr : ptr || S.last.pos;
    if (!p) { notice("mfd", intoFpl || fromMapEnt ? "no_pointer" : "no_gps"); return false; }
    const u = usrAdd(p);
    if (!u) { notice("mfd", "usr_unsupported"); return false; }
    M.info.user_wpt = u.ident;
    if (intoFpl) {
      const cur = fplCursor("mfd");
      const at = cur ? cur.row : nav.fpl.length;
      nav.fpl.insert(at, u.ident, { pos: posNow() || undefined });
      if (cur) cur.row += 1;
      return true;
    }
    if (fromMapEnt) { M.goBack = M.page; M.fromPointer = true; setPage("user_wpt"); return true; }
    return true;
  }
  function usrDeleteAsk() {
    const id = S.mfd.info.user_wpt;
    if (!id || !S.usr.some((u) => u.ident === id)) return false;
    ask("mfd", `DELETE ${id}?`, { op: "usr_delete", ident: id });
    return true;
  }
  function usrDelete(id) {
    if (nav.fpl.legs.some((L) => L.ident === id) || (nav.fpl.dto && nav.fpl.dto.ident === id)) { notice("mfd", "in_use", { ident: id }); return false; }
    S.usr = S.usr.filter((u) => u.ident !== id);
    S.recent = S.recent.filter((x) => x !== id);
    rebuildNav();
    S.mfd.info.user_wpt = S.usr.length ? S.usr[0].ident : null;
    return true;
  }

  // ---- checklists (CRG p104-105) ----
  function normChecklists(src) {
    if (!src) return [];
    const nm = (o) => (typeof o === "string" ? o : o && (o.name_en || o.name || o.title_en || o.title || o.label || o.id)) || "";
    const itemText = (it) => (typeof it === "string" ? it : it && (it.text_en || it.text || it.label || it.item || it.title || it.step_en || it.step)) || "";
    let groups = Array.isArray(src) ? src : src.groups || src.checklists || [];
    if (groups.length && !(groups[0].lists || groups[0].checklists)) groups = [{ name: "CHECKLISTS", lists: groups }];
    // an item: a string, or { id, text, action } (sim/checklists.js buildChecklists: the line and what to do, drawn apart)
    const item = (it) => ({ id: it && typeof it === "object" && it.id != null ? String(it.id) : null, text: String(itemText(it)), action: it && typeof it === "object" && it.action != null ? String(it.action) : "" });
    const idOf = (o) => (o && typeof o === "object" && o.id != null ? String(o.id) : null);
    return groups.map((g) => ({
      id: idOf(g), name: String(nm(g)), emergency: !!g.emergency || /emerg/i.test(String(nm(g))),
      lists: (g.lists || g.checklists || []).map((l) => ({ id: idOf(l), name: String(nm(l)), items: (l.items || l.steps || []).map(item) })),
    })).filter((g) => g.lists.length > 0);
  }
  // a list's and an item's key: its id (a file without ids, such as a test's list of strings: its position)
  const chkLKey = (gi, li, l) => (l && l.id != null ? l.id : `${gi}/${li}`);
  const chkIKey = (i, it) => (it && it.id != null ? it.id : `#${i}`);
  function chkGroups() {
    const src = opts.checklists || chkEnvSrc || null;
    if (src !== chkCache.src) { chkCache = { src, groups: normChecklists(src) }; if (chkCache.groups.length) chkRemap(chkCache.groups); }
    return chkCache.groups;
  }
  // a place { g, l, item } in the file G: by its ids (at) where the file has them, else the same position clamped to the file (a list
  // the file lacks: the one at its position, from its first item). A file without ids (a test's lists of strings) keeps positions.
  function chkFind(G, p, at) {
    const idx = (arr, id) => (id != null ? arr.findIndex((x) => x.id === id) : -1);
    let g = at ? idx(G, at.g) : -1;
    if (g < 0) g = clamp(Math.round(Number(p.g)) || 0, 0, G.length - 1);
    const L = G[g].lists;
    let l = at ? idx(L, at.l) : -1;
    const same = l >= 0 || !at || at.l == null;
    if (l < 0) l = clamp(Math.round(Number(p.l)) || 0, 0, L.length - 1);
    const I = L[l].items;
    let item = at && same ? idx(I, at.i) : -1;
    if (item < 0) item = same ? clamp(Math.round(Number(p.item)) || 0, 0, Math.max(0, I.length - 1)) : 0;
    return { g, l, item };
  }
  // a new file (the subscriber's texts arrived, or the other panel's lists after a variant switch): the place and RETURN's place found
  // again by their ids, and the checks of lists and items this file does not have dropped (a check on the other panel's item is not
  // one on this panel)
  function chkRemap(G) {
    const C = S.mfd.chk;
    const p = chkFind(G, C, C.at);
    if (p.g !== C.g || p.l !== C.l) C.next = false;
    Object.assign(C, p);
    if (C.ret) C.ret = { ...chkFind(G, C.ret, C.ret.at), at: C.ret.at || null };
    const keep = {};
    G.forEach((g, gi) => g.lists.forEach((l, li) => {
      const k = chkLKey(gi, li, l), had = Array.isArray(C.checked[k]) ? C.checked[k] : [];
      const ks = new Set(l.items.map((it, i) => chkIKey(i, it)));
      const left = had.filter((x) => ks.has(x));
      if (left.length) keep[k] = left;
    }));
    C.checked = keep;
    if (!G[C.g].lists[C.l].items.length) C.next = false;
  }
  // the ids of the place, kept with it (state) after every input and step
  function chkPin() {
    const G = chkCache.groups, C = S.mfd.chk, g = G[C.g], l = g && g.lists[C.l], it = l && l.items[C.item];
    if (g) C.at = { g: g.id, l: l ? l.id : null, i: it ? it.id : null };
  }
  function chkCur() {
    const G = chkGroups();
    const C = S.mfd.chk;
    const g = G[C.g];
    const l = g && g.lists[C.l];
    if (!l) return null;
    const key = chkLKey(C.g, C.l, l);
    const set = Array.isArray(C.checked[key]) ? C.checked[key] : [];
    const checked = l.items.map((it, i) => set.includes(chkIKey(i, it)));
    return { g, l, key, item: C.item, checked };
  }
  function chkSet(i, v) {
    const c = chkCur();
    if (!c || !c.l.items[i]) return false;
    const k = chkIKey(i, c.l.items[i]), C = S.mfd.chk;
    const arr = (Array.isArray(C.checked[c.key]) ? C.checked[c.key] : []).filter((x) => x !== k);
    if (v) arr.push(k);
    C.checked[c.key] = arr;
    return true;
  }
  function chkDone() { const c = chkCur(); return !!c && c.l.items.length > 0 && c.l.items.every((_, i) => !!c.checked[i]); }
  // the next checklist: the next one of the same group; the last list of a group has none (no GO TO NEXT CHECKLIST?), so a
  // normal list never leads into the emergency group (closest logical behaviour: data/avionics.json checklist_page.next)
  function chkHasNext() { const G = chkGroups(), C = S.mfd.chk, g = G[C.g]; return !!g && C.l + 1 < g.lists.length; }
  function chkNext() {
    const C = S.mfd.chk;
    if (!chkHasNext()) return false;
    C.l += 1; C.item = 0; C.next = false; C.field = "items";
    return true;
  }
  function chkKey(ctl, c) {
    const G = chkGroups();
    const C = S.mfd.chk;
    if (!G.length) return ctl === "outer" ? groupStep(c) : ctl === "inner" ? pageStep(c) : false;
    // a turn of several detents is that many single steps (a field, an item or a list each); once a step has left the page (back
    // from GROUP), the detents left turn the page groups as on any page
    if ((ctl === "outer" || ctl === "inner") && isNum(c) && Math.abs(c) > 1) {
      const d = Math.sign(c), n = Math.round(Math.abs(c));
      let r = false;
      for (let k = 0; k < n; k++) {
        if (S.mfd.page !== CHK_PAGE) { r = mfdPageKey(ctl, d * (n - k)) || r; break; }
        r = chkKey(ctl, d) || r;
      }
      return r;
    }
    const cur = chkCur();
    if (C.field === "group") {
      if (ctl === "inner") { C.g = clamp(C.g + c, 0, G.length - 1); C.l = 0; C.item = 0; return true; }
      if (ctl === "outer") { if (c > 0) C.field = "list"; else return groupStep(c); return true; }
      // ENT accepts the group and the cursor stays on GROUP: CRG p104 step 4 then turns the large knob to the CHECKLIST field
      // (checklist_page.ent_group, confirmed false)
      if (ctl === "ent") return true;
      return false;
    }
    if (C.field === "list") {
      const n = G[C.g] ? G[C.g].lists.length : 0;
      if (ctl === "inner") { C.l = clamp(C.l + c, 0, Math.max(0, n - 1)); C.item = 0; return true; }
      if (ctl === "outer") { C.field = c > 0 ? "items" : "group"; C.item = 0; return true; }
      // ENT accepts the list and puts the cursor on its first item (the white box of CRG p104 step 5)
      if (ctl === "ent") { C.field = "items"; C.item = 0; return true; }
      return false;
    }
    if (!cur) return false;
    const n = cur.l.items.length;
    // GO TO NEXT CHECKLIST? under the cursor (CRG p105 steps 8-9): ENT opens the next list; back up with a knob or CLR
    if (C.next) {
      if (ctl === "ent") return chkNext();
      if (ctl === "clr" || ((ctl === "outer" || ctl === "inner") && c < 0)) { C.next = false; C.item = Math.max(0, n - 1); return true; }
      return ctl === "outer" || ctl === "inner";
    }
    if (ctl === "outer" && c < 0 && C.item === 0) { C.field = "list"; return true; }
    // either knob scrolls the items (CRG p104 step 6); past the last one the cursor goes on to GO TO NEXT CHECKLIST?
    if (ctl === "outer" || ctl === "inner") {
      if (c > 0 && C.item >= n - 1 && chkHasNext()) { C.next = true; return true; }
      C.item = clamp(C.item + c, 0, Math.max(0, n - 1));
      return true;
    }
    if (ctl === "ent") {
      if (!cur.checked[C.item]) return doChk("check");
      // ENT on an item already checked: on to the next item, and from the last one to GO TO NEXT CHECKLIST? (CRG p105 step 8;
      // that ENT on a checked item that is not the last moves on is our closest logical reading: checklist_page.ent_checked)
      if (C.item + 1 < n) { C.item += 1; return true; }
      if (chkHasNext()) { C.next = true; return true; }
      return false;
    }
    if (ctl === "clr") return doChk("uncheck");
    return false;
  }
  function doChk(x) {
    const M = S.mfd;
    const C = M.chk;
    const G = chkGroups();
    switch (x) {
      case "open": if (M.page !== CHK_PAGE) setPage(CHK_PAGE); M.level = PAGE.get(CHK_PAGE).softkeys; return true;
      case "exit": { const to = M.prevPage && M.prevPage !== CHK_PAGE ? M.prevPage : PM.default_page; M.prevPage = null; setPage(to); M.level = pageRow(); return true; }
      case "check": {
        const c = chkCur();
        if (!c) return false;
        chkSet(C.item, true);
        C.field = "items"; C.next = false;
        // the next item is selected (CRG p104 step 6); on the last one the cursor stays, and the next ENT goes to GO TO NEXT CHECKLIST?
        if (C.item + 1 < c.l.items.length) C.item += 1;
        return true;
      }
      case "uncheck": { const c = chkCur(); if (!c) return false; C.next = false; return chkSet(C.item, false); }
      case "uncheck_all": { const c = chkCur(); if (!c) return false; C.checked[c.key] = []; C.item = 0; C.next = false; return true; }
      case "reset_all": C.checked = {}; C.item = 0; C.next = false; return true;
      case "emergency": {
        const gi = G.findIndex((g) => g.emergency);
        if (gi < 0) { notice("mfd", "no_emergency_list"); return false; }
        if (!G[C.g] || !G[C.g].emergency) { chkPin(); C.ret = { g: C.g, l: C.l, item: C.item, at: C.at }; }
        Object.assign(C, { g: gi, l: 0, item: 0, field: "list", next: false });
        return true;
      }
      case "return": { if (!C.ret) return false; const { g, l, item } = C.ret; Object.assign(C, { g, l, item, field: "items", next: false }); C.ret = null; return true; }
      default: return false;
    }
  }
  function chkView() {
    const G = chkGroups();
    const C = S.mfd.chk;
    const exitTo = S.mfd.prevPage && S.mfd.prevPage !== CHK_PAGE ? S.mfd.prevPage : PM.default_page;
    if (!G.length) return { available: false, groups: [], empty: true, exitTo };
    chkPin();
    const c = chkCur();
    const it = c ? c.l.items[C.item] : null;
    return {
      available: true, empty: false, field: C.field, group: C.g, list: C.l, item: C.item,
      groups: G.map((g) => ({ id: g.id, name: g.name, emergency: g.emergency, lists: g.lists.map((l) => l.name), listIds: g.lists.map((l) => l.id) })),
      items: c ? c.l.items.map((x, i) => ({ id: x.id, text: x.text, action: x.action, checked: !!c.checked[i] })) : [],
      // finished: every item checked (*Checklist Finished*, green), else *CHECKLIST NOT FINISHED* (yellow) (CRG p105 step 7);
      // hasNext: this list has a next one (GO TO NEXT CHECKLIST? is shown); goNext: the cursor is on it
      finished: chkDone(), goNext: C.next, hasNext: chkHasNext(), canReturn: !!C.ret,
      // ret: the place RETURN goes back to (pinned by EMERGCY); exitTo: the page EXIT goes back to (the page shown before the
      // checklist page, else the default page). Read by the every-control check (tools/flight/controls_expect.mjs)
      ret: C.ret ? { group: C.ret.g, list: C.ret.l, item: C.ret.item } : null,
      exitTo,
      // the ids under the cursor (the page's Arabic panel shows that item's own text)
      ids: { group: G[C.g] ? G[C.g].id : null, list: c ? c.l.id : null, item: it && C.field === "items" && !C.next ? it.id : null },
    };
  }

  // ================================================================================================ input
  const FMS_CTL = { outer: "outer", inner: "inner", push: "push", fms_outer: "outer", fms_inner: "inner", fms_push: "push", joystick: "joy", direct_to: "dto", menu: "menu", fpl: "fpl", proc: "proc", clr: "clr", ent: "ent" };
  function parseKey(k) {
    let m = /^(pfd|mfd)\.softkey_(\d+)$/.exec(k);
    if (m) return { unit: m[1], soft: Number(m[2]) };
    m = /^(fms|pfd|mfd)\.([a-z_]+)$/.exec(k);
    if (m && FMS_CTL[m[2]]) return { unit: m[1] === "mfd" ? "mfd" : "pfd", ctl: FMS_CTL[m[2]] };
    return null;
  }
  function input(kind, key, arg) {
    const k = String(key || "");
    const r = inputRaw(kind, k, arg);
    writeOut();
    return r;
  }
  function inputRaw(kind, k, arg) {
    if (k === "disp.backup") {
      // a latching button (cockpit-controls.json: toggle OFF/ON): it keeps its position without power, and the displays
      // come up in reversion when it is in; the crew sees the change only on a display that is on
      if (kind === "press") S.backup = !S.backup;
      else if (kind === "set") S.backup = arg === true || arg === "ON" || arg === 1;
      else return false;
      updateRev();
      return alive("pfd") || alive("mfd");
    }
    if (k === "nav.crs") return crsKnob(kind, arg);
    if (k === "nav.baro") return baroKnob(kind, arg);
    // the HDG knob of either bezel: the AFCS keeps the bug, the PFD shows the selected heading box (IM 7-18)
    if (k === "ap.hdg_bug") { if ((kind === "turn" || kind === "press" || kind === "set") && (running("pfd") || running("mfd"))) { S.boxes.hdg = KNOB_BOX_S; return true; } return false; }
    if (k.startsWith("xpdr.")) return xpdrKey(kind, k.slice(5), arg);
    const pk = parseKey(k);
    if (!pk) return false;
    const u = pk.unit;
    if (!running(u)) return false;                        // no power, booting: the key moves, nothing changes
    if (pk.soft) return kind === "press" ? pressSoftkey(u, pk.soft) : false;
    const d = logical(u);
    let ctl = pk.ctl;
    let c = 0;
    if (kind === "turn") { c = clicksOf(arg); if (!c) return false; if (ctl === "push") return false; }
    else if (kind === "press") { if (ctl === "inner") ctl = "push"; else if (ctl === "outer") return false; }
    else if (kind === "move") { if (ctl !== "joy") return false; return joyMove(d, arg); }
    else if (kind === "release") { if (ctl === "clr" && u === "mfd") S.mfd.clrHeld = null; return false; }
    else return false;
    if (ctl === "joy") return kind === "turn" ? joyTurn(d, c) : joyPush(d);
    if (kind === "turn" && ctl !== "outer" && ctl !== "inner") return false;
    if (d === "mfd" && S.units.mfd.phase === "powerup") return ctl === "ent" ? ackPowerUp() : false;
    S[d].notice = null;
    if (ctl === "clr" && d === "mfd") {
      S.mfd.clrHeld = { t: 0, fired: false };
      if (arg === "hold") { S.mfd.clrHeld.fired = true; return clrHold(); }
    }
    return fmsKey(d, ctl, c);
  }
  function fmsKey(d, ctl, c) {
    const X = S[d];
    if (X.confirm) return confirmKey(d, ctl, c);
    if (ctl === "menu") { if (X.menu) { X.menu = null; return true; } openMenu(d, menuCtx(d)); return true; }
    if (X.menu) return menuKey(d, ctl, c);
    if (ctl === "dto" || ctl === "fpl" || ctl === "proc") return bezelWindowKey(d, ctl);
    // PFD FMS knob push: removes the cursor from the open window and puts it back (CRG p36 for the flight plan;
    // the other PFD windows follow the same rule, confirmed:false). Without the cursor the knobs, ENT and CLR wait.
    if (d === "pfd" && X.win) {
      if (ctl === "push") { X.win.curOff = !X.win.curOff; return true; }
      if (X.win.curOff) return false;
    }
    if (X.win) { const fn = WIN_KEYS[X.win.kind]; if (fn) return fn(d, X.win, ctl, c); if (X.win.kind === "fpl") { const r = fplKey(d, X.win.cur, ctl, c); return r; } return false; }
    if (d === "pfd") {
      if (lvEff("pfd") === "CODE") return xpdrFms(ctl, c);
      return false;
    }
    return mfdPageKey(ctl, c);
  }
  function bezelWindowKey(d, ctl) {
    if (d === "pfd" && S.ua) return false;      // CRG p110: the lower-right windows are removed in unusual attitudes
    if (ctl === "dto") return toggleWin(d, "dto");
    if (ctl === "proc") return toggleWin(d, "proc");
    // FPL
    if (d === "pfd") return toggleWin("pfd", "fpl");
    const M = S.mfd;
    M.win = null; M.menu = null;
    if (FPL_PAGES.includes(M.page)) { const to = M.fplPrev && PAGE.has(M.fplPrev) && !FPL_PAGES.includes(M.fplPrev) ? M.fplPrev : PM.default_page; M.fplPrev = null; return setPage(to); }
    return setPage(FPL_PAGES[0]);
  }
  function clrHold() {
    // holding CLR on the MFD shows the navigation map (default page)
    const M = S.mfd;
    M.win = null; M.menu = null; M.confirm = null; M.cur = null; M.map.pan = false; M.map.ptr = null;
    M.level = "top";
    return setPage(PM.default_page);
  }
  // BARO knob (CRG p1; IM 7-18): altimeter setting in inHg or hPa (BARO softkeys, CRG p143). Turning leaves STD BARO
  // and steps from 29.92; one hPa per click in HPA (confirmed:false); "set" takes inHg (the systems layer's sync).
  function baroKnob(kind, arg) {
    if (!running("pfd") && !running("mfd")) return false;
    const P0 = S.pfd;
    const cur = isNum(P0.baro) ? P0.baro : BARO_DEF;
    let nv;
    if (kind === "turn") {
      const c = clicksOf(arg);
      if (!c) return false;
      nv = P0.baroUnit === "HPA" ? (Math.round(cur * HPA_PER_INHG) + c * BARO_STEP_HPA) / HPA_PER_INHG : Math.round((cur + c * BARO_STEP) * 100) / 100;
    } else if (kind === "set") {
      nv = Number(arg);
      if (!isNum(nv)) return false;
    } else return false;
    P0.baro = Math.round(clamp(nv, BARO_RANGE[0], BARO_RANGE[1]) * 10000) / 10000;
    P0.stdBaro = false;
    return true;
  }
  // xpdr.* keys: a separate transponder control is not part of this panel (the G1000 drives the transponder from the
  // PFD softkeys, CRG p15-16); the keys map to the same actions for the sheet and later panels (confirmed:false).
  function xpdrKey(kind, name, arg) {
    if (!running("pfd") && !running("mfd")) return false;
    if (!pw("xpdr")) return false;
    const X = S.xpdr;
    switch (name) {
      case "mode": {
        if (kind === "set") { const m = String(arg || "").toUpperCase(); return XPDR_MODES.includes(m) && m !== X.mode ? doXpdr("mode", m) : false; }
        if (kind === "press") return doXpdr("mode", XPDR_MODES[mod(XPDR_MODES.indexOf(X.mode) + 1, XPDR_MODES.length)]);
        return false;
      }
      case "stby": case "on": case "alt": case "gnd": return kind === "press" && X.mode !== name.toUpperCase() ? doXpdr("mode", name.toUpperCase()) : false;
      case "ident": return kind === "press" ? doXpdr("ident") : false;
      case "vfr": return kind === "press" ? doXpdr("vfr") : false;
      case "code": {
        const s = String(arg ?? "");
        if (kind !== "set" || !/^[0-7]{4}$/.test(s)) return false;
        if (s === X.code) return false;
        X.code = s; X.entry = null; X.fms = null;
        return true;
      }
      case "digit": { const s = String(arg ?? ""); return kind === "press" && /^[0-7]$/.test(s) ? doXpdr("digit", s) : false; }
      default: return false;
    }
  }
  function crsKnob(kind, arg) {
    if (!running("pfd") && !running("mfd")) return false;
    const src = S.pfd.cdi;
    if (kind === "turn") {
      const c = clicksOf(arg);
      S.boxes.crs = KNOB_BOX_S;
      if (src === "GPS") { if (!nav.fpl.obs.on) return false; nav.fpl.setObsCrs(crs360(nav.fpl.obs.crs + c)); return true; }
      S.pfd.crs[src] = crs360(S.pfd.crs[src] + c);
      return true;
    }
    if (kind === "press") {
      S.boxes.crs = KNOB_BOX_S;
      if (src === "GPS") {
        if (!nav.fpl.obs.on) return false;
        const w = nav.fpl.activeWpt;
        if (!w || !S.last.pos) return false;
        nav.fpl.setObsCrs(crs360(nav.brgDist(S.last.pos, w.pos).brg_deg));
        return true;
      }
      const k = src.toLowerCase();
      const fr = S.last.radio && S.last.radio[k];
      const r = fr && isNum(fr.active) && S.last.pos && pw(k) ? nav.receiver(fr.active, S.last.pos, S.last.alt, S.pfd.crs[src]) : null;
      if (r && r.inRange) {
        if (r.kind === "LOC" && isNum(r.crs)) S.pfd.crs[src] = crs360(r.crs);
        else if (isNum(r.bearing_to)) S.pfd.crs[src] = crs360(r.bearing_to);
        return true;
      }
      return false;
    }
    return false;
  }
  // the MFD joystick acts on the pages that draw a map (map.joystick.range_pages / pan_pages); elsewhere it does nothing
  function joyTurn(d, c) {
    if (d === "pfd") { const I = S.pfd.inset; I.range = clamp(I.range + c, 0, RANGES.length - 1); return true; }
    if (S.mfd.page === "traffic_map") { S.mfd.tfcRange = clamp(tfcIdx() + c, 0, TFC.length - 1); return true; }
    if (!JOY_RANGE.has(S.mfd.page)) return false;
    const m = S.mfd.map; m.range = clamp(m.range + c, 0, RANGES.length - 1); return true;
  }
  function joyPush(d) {
    const m = d === "pfd" ? S.pfd.inset : S.mfd.map;
    if (d === "pfd" && !m.on) return false;
    if (d === "mfd" && !m.pan && !JOY_PAN.has(S.mfd.page)) return false;
    m.pan = !m.pan;
    m.ptr = m.pan && S.last.pos ? S.last.pos.slice() : null;
    if (m.pan && !m.ptr) m.ptr = [0, 0];
    return true;
  }
  function joyMove(d, arg) {
    const m = d === "pfd" ? S.pfd.inset : S.mfd.map;
    if (!m.pan || !Array.isArray(arg)) return false;
    const [sx, sy] = [Number(arg[0]) || 0, -(Number(arg[1]) || 0)];      // screen: x right, y down -> up positive
    const rng = RANGES[m.range] * NM * PTR_STEP;
    const th = mapUpDeg(S.mfd.map.orient) * D2R;
    const east = (sx * Math.cos(th) + sy * Math.sin(th)) * rng;
    const north = (-sx * Math.sin(th) + sy * Math.cos(th)) * rng;
    m.ptr = [m.ptr[0] + east, m.ptr[1] - north];
    return true;
  }
  function mapUpDeg(orient) {
    if (orient === "north_up") return 0;
    if (orient === "trk_up") return mod(S.last.trk || 0, 360);
    if (orient === "dtk_up") return mod(D.gps && isNum(D.gps.dtk) ? D.gps.dtk : S.last.trk || 0, 360);
    return mod(S.last.hdg || 0, 360);
  }

  // ================================================================================================ step
  function updateRev() {
    const rev = S.backup || !alive("pfd") || !alive("mfd");
    if (rev === S.rev) return;
    S.rev = rev;
    const lv = S.pfd.level;
    if (rev && lv === "top") S.pfd.level = "top_rev";
    if (!rev) { const m = levelOf("pfd", lv); if (lv === "top_rev" || (m && m.when === "reversion")) S.pfd.level = "top"; }
  }
  function normRadio(r) {
    const o = { nav1: null, nav2: null, com1: null, com2: null, mic: "COM1" };
    if (!r || typeof r !== "object") return o;
    const pair = (v, a, s) => (v && typeof v === "object" ? (Array.isArray(v) ? { active: v[0], stby: v[1] } : { active: v.active ?? v.active_mhz ?? v[a], stby: v.stby ?? v.standby ?? v.stby_mhz ?? v[s] }) : null);
    o.nav1 = pair(r.nav1) || (isNum(r.nav_active) ? { active: r.nav_active, stby: r.nav_stby } : null);
    o.nav2 = pair(r.nav2);
    o.com1 = pair(r.com1) || (isNum(r.com_active) ? { active: r.com_active, stby: r.com_stby } : null);
    o.com2 = pair(r.com2);
    if (r.mic) o.mic = r.mic;
    return o;
  }
  function alertsStep(env) {
    const names = [];
    const add = (x, lvl) => { const n = typeof x === "string" ? x : x && (x.text || x.name); if (n) names.push([n, lvl || (x && x.level) || ALERT_LEVEL[n] || "advisory", x && typeof x === "object" && x.detail ? String(x.detail) : null]); };
    for (const a of env.annun || []) add(a);
    for (const m of env.messages || []) add(m, typeof m === "string" ? "advisory" : null);
    if (S.pfd.tmr.expired) add(AV.timer_refs.timer.expired_message, "advisory");
    const now = new Set(names.map((x) => x[0]));
    for (const n of Object.keys(S.alerts.items)) if (!now.has(n)) delete S.alerts.items[n];
    S.alerts.order = S.alerts.order.filter((n) => now.has(n));
    for (const [n, lvl, detail] of names) {
      if (S.alerts.items[n]) { if (detail) S.alerts.items[n].detail = detail; continue; }
      S.alerts.items[n] = { level: LEVELS.includes(lvl) ? lvl : "advisory", ack: false, t: Math.round(S.t * 1000) / 1000 };
      if (detail) S.alerts.items[n].detail = detail;
      S.alerts.order.unshift(n);
      if (S.alerts.items[n].level === "caution") sound("caution_chime", { text: n });
      if (S.alerts.items[n].level === "warning" && !ALERT_NO_TONE.has(n)) sound("warning_start", { text: n });
    }
  }
  function eisStep(dt, env) {
    const E = S.eis;
    const eng = env.eng || {};
    const num = (a, b) => (isNum(a) ? a : isNum(b) ? b : null);
    const ff = num(eng.ff_gph, env.ff_gph);
    const egt = num(eng.egt_f, env.egt_f);
    const cht = num(eng.cht_f, env.cht_f);
    const rpm = num(eng.rpm, env.rpm);
    const oilT = num(eng.oilT_f, env.oilT_f);
    D.engValid = eng.valid !== false;      // the engine unit's data (sim/systems.js: false without its power; no numbers then)
    D.ff = ff || 0;
    D.rpm = rpm;
    D.egtCyl = Array.isArray(eng.egt_cyl_f) && eng.egt_cyl_f.length === NCYL ? eng.egt_cyl_f.slice() : egt != null ? EGT_SPREAD.slice(0, NCYL).map((s) => egt + s) : null;
    D.chtCyl = Array.isArray(eng.cht_cyl_f) && eng.cht_cyl_f.length === NCYL ? eng.cht_cyl_f.slice() : cht != null ? CHT_SPREAD.slice(0, NCYL).map((s) => cht + s) : null;
    const argmax = (a) => (a ? a.reduce((b, v, i) => (v > a[b] ? i : b), 0) : null);
    D.hotEgt = argmax(D.egtCyl);
    D.hotCht = argmax(D.chtCyl);
    D.chtRed = !!(D.chtCyl && D.chtCyl.some((v) => v >= CHT_RED));
    E.snap = { egt: D.egtCyl, hot: D.hotEgt, chtRed: D.chtRed, ff: D.ff };
    const eisOn = alive("pfd") || alive("mfd");
    if (eisOn && ff > 0 && dt > 0 && !env.held) { const g = (ff * dt) / 3600; E.used += g; E.rem = Math.max(0, E.rem - g); }
    if (E.cylSel != null) { E.cylT += dt; if (E.cylT >= CYL_AUTO_S || D.chtRed) { E.cylSel = null; E.cylT = 0; } }
    const A = E.assist;
    if (A.on && D.egtCyl) {
      if (!A.max) A.max = D.egtCyl.slice();
      if (A.peakCyl == null) {
        for (let i = 0; i < NCYL; i++) if (D.egtCyl[i] > A.max[i]) A.max[i] = D.egtCyl[i];
        let best = -1;
        let bestDrop = 0;
        for (let i = 0; i < NCYL; i++) { const drop = A.max[i] - D.egtCyl[i]; if (drop >= PEAK_DROP && drop > bestDrop) { best = i; bestDrop = drop; } }
        if (best >= 0) { A.peakCyl = best; A.peak = A.max[best]; }
      }
    }
    // IM 7-30: engine speed at the red value on the LEAN or SYSTEM page returns the display to ENGINE; IM 7-32: so does
    // oil becoming hotter than its limit (both when it happens, so the pilot can go back to LEAN or SYSTEM after)
    const red = isNum(rpm) && rpm >= RPM_RED;
    const hot = isNum(oilT) && oilT > OIL_T_MAX;
    if ((red && !S.prev.rpmRed) || (hot && !S.prev.oilHot)) {
      for (const d of ["pfd", "mfd"]) {
        if (S.eis.page[d] !== "ENGINE") S.eis.page[d] = "ENGINE";
        if (EIS_ROWS.has(S[d].level) && S[d].level !== "ENGINE") S[d].level = "ENGINE";
      }
    }
    S.prev.rpmRed = red;
    S.prev.oilHot = hot;
  }
  function step(dt, env, pwr) {
    const h = Math.max(0, Number(dt) || 0);
    S.t += h;
    PW = pwr || null;
    const e = env || {};
    // ---- last known flight state ----
    const L = S.last;
    if (isNum(e.x_m) && isNum(e.z_m)) L.pos = [e.x_m, e.z_m];
    if (isNum(e.alt_ft)) L.alt = e.alt_ft;
    if (isNum(e.gs_kt)) L.gs = e.gs_kt;
    if (isNum(e.trk_deg)) L.trk = e.trk_deg;
    if (isNum(e.hdg_deg)) L.hdg = e.hdg_deg;
    if (isNum(e.vs_fpm)) L.vs = e.vs_fpm;
    if (isNum(e.oat_c)) L.oat = e.oat_c;
    if (typeof e.onGround === "boolean") L.onGround = e.onGround;
    L.t = isNum(e.t) ? e.t : S.t;
    if (e.radio) L.radio = normRadio(e.radio);
    if (e.checklists) chkEnvSrc = e.checklists;
    D = { radio: L.radio || normRadio(null) };
    const failed = (u) => !!((pwr && pwr.fail && pwr.fail[u]) || (e.fail && e.fail[u]));
    // ---- display units: power, boot, power-up page ----
    for (const u of ["pfd", "mfd"]) {
      const U = S.units[u];
      const on = pwrOk(pwr, u) && !failed(u);
      if (!on) {
        // the MFD restarts without its checklist checks: they are not kept through a power loss (closest logical behaviour,
        // data/avionics.json pages.mfd.checklist_page.power_loss: confirmed false)
        if (U.phase !== "off") { U.phase = "off"; U.bootT = 0; S[u].win = null; S[u].menu = null; S[u].confirm = null; S[u].notice = null; if (u === "mfd") { S.mfd.cur = null; S.mfd.chk = freshChk(); } }
        continue;
      }
      if (U.phase === "off") { U.phase = "boot"; U.bootT = 0; }
      if (U.phase === "boot") {
        U.bootT += h;
        if (U.bootT >= BOOT_S) {
          if (u === "mfd") { U.phase = "powerup"; S.mfd.page = PM.power_up.id; S.mfd.level = PM.power_up.softkeys; }
          else { U.phase = "run"; S.pfd.level = "top"; }
        }
      }
    }
    if (pwr && typeof pwr.backup === "boolean") S.backup = pwr.backup;
    updateRev();
    // ---- unusual attitude (CRG p110) ----
    const ua = (isNum(e.pitch_deg) && (e.pitch_deg > UA[0] || e.pitch_deg < UA[1])) || (isNum(e.roll_deg) && Math.abs(e.roll_deg) > UA[2]);
    if (ua && !S.ua) { S.pfd.win = null; S.pfd.menu = null; S.pfd.confirm = null; S.pfd.level = S.rev ? "top_rev" : "top"; }
    S.ua = !!ua;
    // ---- GPS (one call per step: it sequences the flight plan) ----
    D.gps = null;
    if (pw("gps") && L.pos) {
      try { D.gps = nav.gps(L.pos, L.gs, L.trk, L.alt, h); } catch (err) { D.gps = null; }
      for (const ev of (D.gps && D.gps.events) || []) {
        if (ev.kind === "tod_1min") sound("vertical_track", { ident: ev.ident });
        if (ev.kind === "ils_capture" && S.pfd.cdi === "GPS") {
          // IM 4-44: with an ILS approach active the CDI moves from GPS to the localizer at final course capture
          const ap = nav.fpl.approach;
          S.pfd.cdi = "NAV1";
          if (ap) { S.pfd.crs.NAV1 = crs360(ap.final_crs); if (isNum(ap.nav_mhz) && !(D.radio.nav1 && Math.abs(D.radio.nav1.active - ap.nav_mhz) < 0.001)) request("radio_freq", { radio: "nav1", field: "active", mhz: ap.nav_mhz }); }
          sound("cdi_capture");
        }
      }
    }
    // ---- NAV receivers, DME, markers ----
    const rx = (k) => {
      const r = D.radio[k];
      if (!pw(k) || !r || !isNum(r.active) || !L.pos) return null;
      return nav.receiver(r.active, L.pos, L.alt, S.pfd.crs[k.toUpperCase()]);
    };
    D.nav1 = rx("nav1");
    D.nav2 = rx("nav2");
    D.dme = null;
    if (pw("dme") && L.pos) {
      const r = D.radio[S.pfd.dmeSrc.toLowerCase()];
      const st = r && isNum(r.active) ? nav.byFreq(r.active, L.pos, L.alt) : null;
      const dm = st ? nav.dme(st.ident, L.pos, L.gs, L.trk, L.alt) : null;
      D.dme = { src: S.pfd.dmeSrc, mhz: r ? r.active : null, ident: dm && dm.inRange ? dm.ident : null, nm: dm ? dm.nm : null, gs_kt: dm ? dm.gs_kt : null, min: dm ? dm.min : null };
    }
    D.marker = pw("audio") && L.pos ? nav.marker(L.pos, L.alt) : null;
    if (D.marker && D.marker !== S.prev.marker) sound("marker", { type: D.marker });
    S.prev.marker = D.marker;
    // ---- timer (CRG p2) ----
    const T = S.pfd.tmr;
    if (T.run && h > 0) {
      if (T.dir === "UP") T.val_s += h;
      else {
        T.val_s -= h;
        if (T.val_s <= 0) { T.val_s = -T.val_s; T.dir = "UP"; T.expired = true; sound("timer_expired"); }
      }
    }
    // ---- minimums aural (CRG p122) ----
    const minAlt = minsEffective();
    if (minAlt != null && isNum(L.alt) && S.prev.alt != null && S.prev.alt > minAlt && L.alt <= minAlt && running("pfd") && pw("adc")) sound("minimums");
    S.prev.alt = isNum(L.alt) ? L.alt : S.prev.alt;
    // ---- transponder ----
    const X = S.xpdr;
    if (X.ident_s > 0) X.ident_s = Math.max(0, X.ident_s - h);
    if (X.fms) { X.fms.idle += h; if (X.fms.idle >= XPDR_COMMIT_S) { X.code = X.fms.digits.join(""); X.fms = null; } }
    // automatic GND <-> ALT (confirmed:false). The first powered step of a transponder in the air counts as a
    // lift-off (an air start, or the avionics switched on or the breaker reset in flight): S.prev.onGround moves on
    // while the unit has no power, so the unit compares against its own last powered step (S.prev.xpdrPw).
    const xpOn = pw("xpdr");
    if (xpOn && typeof L.onGround === "boolean") {
      const woke = !S.prev.xpdrPw;
      if (!L.onGround && X.mode === "GND" && (woke || S.prev.onGround !== false)) X.mode = "ALT";
      else if (!woke && L.onGround && S.prev.onGround === false && X.mode === "ALT") X.mode = "GND";
    }
    S.prev.xpdrPw = xpOn;
    // ---- flight statistics (utility page): the still aircraft of sim/loop.js hold (env.held) flies no time and no distance ----
    const F = S.flight;
    if (e.held) { /* nothing counted */ }
    else if (S.prev.onGround === true && L.onGround === false) { F.air = true; if (F.dep_t == null) F.dep_t = L.t; }
    if (L.onGround === false && !e.held) { F.flight_s += h; const nm = ((L.gs || 0) * h) / 3600; F.odo_nm += nm; F.trip_nm += nm; }
    // ---- traffic availability voice (TNA) ----
    const tisAvail = S.mfd.tis === "operate" && pw("xpdr") && (X.mode === "ON" || X.mode === "ALT") && !L.onGround;
    // the voice comes from a running display (a unit without power says nothing)
    if (S.prev.tis === true && !tisAvail && S.mfd.tis === "operate" && !S.mfd.tnaMute && (running("pfd") || running("mfd"))) sound("traffic_not_available");
    S.prev.tis = tisAvail;
    D.tisAvail = tisAvail;
    S.prev.onGround = L.onGround;
    // ---- TIS traffic advisory (CRG p122 voice "Traffic", TIS): a new intruder inside the TA zone (game values
    // av.tis_ta_nm / av.tis_ta_ft; the zone is not in our sources, confirmed:false) ----
    D.env = e;
    const nTa = tisAvail ? trafficView().filter((x) => x.ta).length : 0;
    if (nTa > (S.prev.ta || 0)) sound("traffic", { count: nTa });
    S.prev.ta = nTa;
    // ---- engine display, alerts, knob boxes, CLR hold ----
    eisStep(h, e);
    alertsStep(e);
    S.boxes.hdg = Math.max(0, S.boxes.hdg - h);
    S.boxes.crs = Math.max(0, S.boxes.crs - h);
    if (S.mfd.clrHeld && !S.mfd.clrHeld.fired) {
      S.mfd.clrHeld.t += h;
      if (S.mfd.clrHeld.t >= CLR_HOLD_S && running("mfd") && !S.rev) { S.mfd.clrHeld.fired = true; clrHold(); }
    }
    D.env = e;
    writeOut();
    S.pend = { sounds: [], req: [] };
    return out;
  }
  function minsEffective() {
    const M = S.pfd.mins;
    if (M.mode === "BARO") return M.alt;
    if (M.mode === "TEMP COMP") return tempComp(M.alt, M.temp, minsElev());
    return null;
  }

  // ================================================================================================ out
  function winView(d) {
    const w = S[d].win;
    if (!w) return null;
    const v = winViewOf(d, w);
    if (d === "pfd") v.cursorOn = !w.curOff;
    return v;
  }
  function winViewOf(d, w) {
    switch (w.kind) {
      case "dto": {
        const f = find(w.ed ? editText(w.ed) : w.ident);
        return { kind: "dto", field: w.f, ident: w.ed ? editText(w.ed) : w.ident, editing: !!w.ed, charPos: w.ed ? w.ed.pos : null, name: f ? f.name_en || null : null, found: !!f, alt_ft: w.alt, ref: w.ref, offset_nm: w.off, crs_deg: w.crs, isApt: w.isApt, fields: dtoFields(w) };
      }
      case "fpl": return { kind: "fpl", ...fplView(w.cur) };
      case "proc": return { kind: "proc", stage: w.stage, sel: w.sel, list: procList(w), enabled: w.stage === "menu" ? PROC_ITEMS.map(procItemOk) : null, apt: w.apt || null, apr: w.apr || null, trans: w.trans || null, mins: w.mins || null, min_alt: w.minAlt ?? null, min_temp: w.minTemp ?? null, load: w.stage === "load" ? (w.load ? "ACTIVATE?" : "LOAD?") : null };
      case "nrst": return { kind: "nrst", sel: w.sel, rows: nrstFreqs(), airports: gpsOk() ? nav.nearest("apt", S.last.pos).map((a) => ({ ident: a.ident, brg_deg: a.brg_deg, dist_nm: a.dist_nm, rwy: a.rwy, apr: a.apr })) : [] };
      case "tmr": return { kind: "tmr", field: tmrFields()[Math.min(w.f, tmrFields().length - 1)], fields: tmrFields() };
      case "alerts": return { kind: "alerts", scroll: w.scroll };
      case "dme_tune": return { kind: "dme_tune", sel: w.sel ? "NAV2" : "NAV1" };
      case "hold": { const { curOff, ...h } = w; return { kind: "hold", field: HOLD_FIELDS[w.f], ...h, load: w.load ? "ACTIVATE?" : "LOAD?" }; }
      case "airway": return { kind: "airway", stage: w.stage, airways: w.ways, sel: w.sel, exits: airwayExits(w).map((x) => x.ident), exit: w.exit, entry: w.entry };
      case "tcomp": return { kind: "tcomp", temp_c: w.temp, on: w.on };
      default: return { kind: w.kind };
    }
  }
  function fplView(cur) {
    // pos: the waypoint in the world frame [x, z] m (the PFD inset map and the MFD map draw the legs)
    const legs = nav.fpl.legs.map((L) => ({ i: L.i, ident: L.ident, kind: L.kind, seg: L.seg, dtk: L.dtk, dis_nm: L.dis_nm, cum_nm: L.cum_nm, alt_ft: L.alt_ft, designated: L.designated, active: L.active, skip: L.skip, hold: !!L.hold, pos: Array.isArray(L.pos) ? [...L.pos] : null }));
    const v = { legs, active: nav.fpl.active, dto: nav.fpl.dto ? nav.fpl.dto.ident : null, approach: nav.fpl.approach ? { apt: nav.fpl.approach.apt, name: nav.fpl.approach.name, trans: nav.fpl.approach.trans } : null };
    if (cur) {
      v.cursor = { row: cur.row, col: cur.col };
      v.ins = cur.ins ? { stage: cur.ins.stage, text: cur.ins.stage === "ident" ? editText(cur.ins.ed) : cur.ins.ident, charPos: cur.ins.ed ? cur.ins.ed.pos : null } : null;
      v.pick = cur.pick ? { sel: cur.pick.sel, items: cur.pick.items } : null;
      v.altEdit = cur.altEdit;
    }
    if (S.mfd.tcomp) {
      const elev = minsElev();
      v.tempComp = { temp_c: S.mfd.tcomp.temp, alts: legs.map((L) => (L.designated && isNum(L.alt_ft) ? Math.round(tempComp(L.alt_ft, S.mfd.tcomp.temp, elev)) : null)) };
    }
    return v;
  }
  function unitView(u) {
    const U = S.units[u];
    let shows = U.phase === "off" ? "off" : U.phase === "boot" ? "boot" : U.phase === "powerup" ? "powerup" : S.rev ? "pfd_eis" : u;
    return { phase: U.phase, shows };
  }
  function cdiView() {
    const src = S.pfd.cdi;
    if (src === "GPS") {
      const G = D.gps;
      const obs = nav.fpl.obs;
      return { source: "GPS", label: "GPS", valid: !!(G && G.active), dev_dots: G ? G.dev_dots : null, toFrom: G ? G.toFrom : null, crs: G && isNum(G.dtk) ? crs360(G.dtk) : obs.on ? obs.crs : null, scale: G ? G.cdi_scale : null, gs_dots: G && G.gp && G.gp.valid ? G.gp.dots : null };
    }
    const r = D[src.toLowerCase()];
    const n = src === "NAV1" ? "1" : "2";
    const loc = r && r.kind === "LOC";
    return {
      source: src, label: (loc ? "LOC" : "VOR") + n, valid: !!(r && r.inRange), dev_dots: r ? (loc ? r.dev_dots : r.dots) ?? null : null,
      toFrom: r && !loc ? r.toFrom : null, crs: S.pfd.crs[src], scale: null, gs_dots: loc && r.gsValid ? r.gs_dots : null, ident: r ? r.ident : null,
    };
  }
  function brgView(k) {
    const s = S.pfd[k];
    if (s === "off") return { src: "off" };
    if (s === "gps") { const G = D.gps; return { src: "gps", ident: G && G.active ? G.active.ident : null, brg_deg: G ? G.brg : null, dist_nm: G ? G.dis_nm : null, valid: !!(G && G.active) }; }
    const r = D[s];
    return { src: s, ident: r ? r.ident : null, brg_deg: r && r.kind === "VOR" && r.inRange ? r.bearing_to : null, dist_nm: r && r.kind === "VOR" ? r.dme_nm : null, valid: !!(r && r.kind === "VOR" && r.inRange) };
  }
  function alertsView() {
    const list = S.alerts.order.map((n) => ({ text: n, level: S.alerts.items[n].level, ack: S.alerts.items[n].ack, ...(S.alerts.items[n].detail ? { detail: S.alerts.items[n].detail } : {}) }));
    const k = resolveKey("pfd", "top", 11);
    return { list, ack: !LEVELS.some(unack), softkeyLabel: k.label, unack: { warning: unack("warning"), caution: unack("caution"), advisory: unack("advisory") } };
  }
  function engineView(d) {
    const E = S.eis;
    const A = E.assist;
    const shown = A.on ? (A.peakCyl != null ? A.peakCyl : D.hotEgt) : E.cylSel != null ? E.cylSel : D.hotEgt;
    return {
      valid: D.engValid !== false,
      page: E.page[d], cylSel: E.cylSel, cylShown: shown ?? null, hotEgt: D.hotEgt ?? null, hotCht: D.hotCht ?? null,
      egt_cyl: D.egtCyl || null, cht_cyl: D.chtCyl || null,
      assist: { on: A.on, peakCyl: A.peakCyl, peak_f: A.peak, dpeak_f: A.on && A.peakCyl != null && D.egtCyl ? D.egtCyl[A.peakCyl] - A.peak : null },
      galRem: E.rem, galUsed: E.used, ff_gph: D.ff || 0,
    };
  }
  function trafficView() {
    if (!D.tisAvail || !S.last.pos) return [];
    const L = S.last;
    return (D.env && D.env.traffic ? D.env.traffic : []).filter((t) => isNum(t.x_m) && isNum(t.z_m)).map((t) => {
      const r = nav.brgDist(L.pos, [t.x_m, t.z_m]);
      const rel = isNum(t.alt_ft) && isNum(L.alt) ? t.alt_ft - L.alt : null;
      const ta = r.dist_nm <= TA_NM && (rel == null || Math.abs(rel) <= TA_FT);
      return { brg_deg: r.brg_deg, dist_nm: r.dist_nm, rel_alt_ft: rel, trk_deg: t.trk_deg ?? null, gs_kt: t.gs_kt ?? null, ta };
    });
  }
  function ptrView(m) {
    if (!m.pan || !m.ptr) return null;
    const r = S.last.pos ? nav.brgDist(S.last.pos, m.ptr) : { brg_deg: null, dist_nm: null };
    return { x_m: m.ptr[0], z_m: m.ptr[1], brg_deg: r.brg_deg, dist_nm: r.dist_nm };
  }
  function pageView() {
    const M = S.mfd;
    const pg = M.page;
    const p = PAGE.get(pg) || {};
    const v = { id: pg, group: p.group || null, name: p.label || pg };
    // for the page group indicator (step B4): the large knob's groups, the pages of this page's group (the small knob's
    // stops) and where this page is among them
    const gp = p.group === "FPL" ? FPL_PAGES : (GROUPS.find((g) => g.id === p.group) || { pages: [pg] }).pages;
    v.groups = GROUPS.map((g) => g.id);
    v.groupPages = gp.map((id) => ({ id, name: (PAGE.get(id) || {}).label || id }));
    v.index = Math.max(0, gp.indexOf(pg));
    if (INFO_PAGES.has(pg)) {
      const id = M.info[pg];
      const f = find(id);
      v.info = f ? { ident: f.ident, kind: f.kind, name_en: f.name_en || null, name_ar: f.name_ar || null, elev_ft: f.elev_ft ?? null, mhz: f.mhz ?? null, ...brgDistTo(f.pos), freqs: infoFreqs(pg), approaches: f.kind === "apt" ? nav.approaches(f.ident).map((a) => a.name) : [] } : { ident: id || null };
      if (M.cur) v.info.cursor = { field: M.cur.f, sel: M.cur.sel, text: M.cur.ed ? editText(M.cur.ed) : null };
    }
    if (pg.startsWith("nrst_")) v.nrst = { list: nrstList(pg), rows: nrstRows(pg), sel: M.cur ? M.cur.sel : null };
    if (pg === "trip_planning") v.trip = tripView();
    if (pg === "utility") v.utility = { flight_s: S.flight.flight_s, dep_t: S.flight.dep_t, odo_nm: S.flight.odo_nm, trip_nm: S.flight.trip_nm, cursor: M.cur ? ["trip_reset", "flight_reset"][M.cur.f] : null };
    if (pg === "gps_status") {
      const ok = gpsOk();
      v.gps = { solution: ok ? "3D NAV" : "NO POSITION", pos: ok ? nav.latlon(S.last.pos[0], S.last.pos[1]).text : null, alt_ft: ok ? S.last.alt : null, gs_kt: ok ? S.last.gs : null, trk_deg: ok ? S.last.trk : null, cdi_scale: D.gps ? D.gps.cdi_scale : null };
    }
    if (pg === "system_status") v.status = { db: M.status.db, lru: LRUS[M.status.lru][0], lrus: LRUS.map(([n, k]) => ({ name: n, ok: k === "pfd" || k === "mfd" ? alive(k) : pw(k) })) };
    if (pg === "fpl_catalog") v.catalog = { plans: S.catalog.map((c) => (c ? c.idents.slice() : null)), sel: M.cur ? M.cur.sel : null, edit: M.cur && M.cur.edit ? { row: M.cur.edit.row, text: M.cur.edit.ins ? editText(M.cur.edit.ins) : null } : null };
    if (pg === "traffic_map") v.traffic = { tis: M.tis, available: !!D.tisAvail, tnaMute: M.tnaMute, rings_nm: TFC[tfcIdx()].slice(), range_nm: TFC[tfcIdx()][1] };
    if (pg === "terrain") v.terrain = { view: M.terrainView, arc_deg: AV.map.terrain_colours.arc_view_deg, bands_ft: TERRAIN_BANDS, below_ft: S.last.pos && isNum(S.last.alt) ? S.last.alt - nav.terrainAt(S.last.pos[0], S.last.pos[1]) : null };
    if (pg === "user_wpt") v.users = S.usr.map((u) => u.ident);
    return v;
  }
  function writeOut() {
    const P0 = S.pfd;
    const M = S.mfd;
    out.t = S.t;
    out.reversion = S.rev;
    out.ua = S.ua;
    const insetShown = P0.inset.on && !S.ua;
    out.pfd = {
      ...unitView("pfd"),
      softkeys: softkeysOf("pfd"), level: lvEff("pfd"),
      window: S.ua ? null : winView("pfd"), menu: P0.menu ? deep(P0.menu) : null, confirm: P0.confirm ? { prompt: P0.confirm.prompt, sel: P0.confirm.sel ? "CANCEL" : "OK" } : null,
      notice: P0.notice, cursor: P0.win && !P0.win.curOff ? (winView("pfd") || {}).field || null : null,
      inset: { on: P0.inset.on, shown: insetShown, dcltr: P0.inset.dcltr, traffic: P0.inset.traffic, topo: P0.inset.topo, terrain: P0.inset.terrain, range_nm: RANGES[P0.inset.range], pan: P0.inset.pan, pointer: ptrView(P0.inset), gpsPos: gpsOk(), hazardsShown: gpsOk() },
      hsi: P0.hsi, brg1: brgView("brg1"), brg2: brgView("brg2"),
      wind: { on: P0.wind.on, opt: P0.wind.opt, shown: P0.wind.on && !S.ua && !S.last.onGround, ...windView() },
      dmeWin: { on: P0.dmeInfo, shown: P0.dmeInfo && !S.ua, ...(D.dme || { src: P0.dmeSrc }) },
      altUnit: P0.altMeters ? "FT+M" : "FT", altMeters: P0.altMeters, baroUnit: P0.baroUnit, stdBaro: P0.stdBaro,
      cdi: { source: P0.cdi, label: cdiView().label }, obs: { on: nav.fpl.obs.on, crs: nav.fpl.obs.crs, susp: nav.fpl.suspended },
      minimums: { mode: P0.mins.mode, alt_ft: P0.mins.alt, temp_c: P0.mins.temp, comp_ft: P0.mins.mode === "TEMP COMP" ? Math.round(minsEffective()) : null, shown: P0.mins.mode !== "OFF" && !S.ua, below: minsEffective() != null && isNum(S.last.alt) ? S.last.alt <= minsEffective() : null },
      timer: { dir: P0.tmr.dir, run: P0.tmr.run, val_s: P0.tmr.val_s, set_s: P0.tmr.set_s, cmd: P0.tmr.cmd, expired: P0.tmr.expired },
      refs: Object.fromEntries(P0.refs.map((r) => [r.id, { kt: r.kt, on: r.on, changed: r.kt !== r.def }])),
      alerts: alertsView(), markers: D.marker || null,
      eis: S.rev || (D.env && D.env.eng && D.env.eng.cranking) ? engineView("pfd") : null,
      hdgBox: S.boxes.hdg > 0 && !S.ua, crsBox: S.boxes.crs > 0 && !S.ua,
      baro: baroView(), navCrs: { NAV1: P0.crs.NAV1, NAV2: P0.crs.NAV2 },
      // CRG p110: also removed in unusual attitudes (and their softkeys disabled)
      xpdrBox: { shown: !S.ua }, oat: { c: isNum(S.last.oat) ? S.last.oat : null, shown: !S.ua }, time: { shown: !S.ua, t_s: isNum(S.last.t) ? Math.floor(S.last.t) : null },   // the clock of the MFD's DEPARTURE TIME
      vdi: { shown: !S.ua }, trafficAnn: { shown: !S.ua, on: !S.ua && (S.prev.ta || 0) > 0 },
    };
    const mfdWin = winView("mfd");
    out.mfd = {
      ...unitView("mfd"),
      softkeys: softkeysOf("mfd"), level: S.units.mfd.phase === "powerup" ? PM.power_up.softkeys : S.rev ? lvEff("pfd") : M.level, page: pageView(), cursor: M.cur ? true : false,
      window: mfdWin, menu: M.menu ? deep(M.menu) : null, confirm: M.confirm ? { prompt: M.confirm.prompt, sel: M.confirm.sel ? "CANCEL" : "OK" } : null, notice: M.notice,
      map: { range_nm: RANGES[M.map.range], pan: M.map.pan, pointer: ptrView(M.map), dcltr: M.map.dcltr, topo: M.map.topo, terrain: M.map.terrain, traffic: M.map.traffic, profile: M.map.profile, airways: M.map.airways, orient: M.map.orient, up_deg: mapUpDeg(M.map.orient),
        // CRG p109: with the GPS position lost the selected hazards (terrain, traffic) leave the navigation map
        gpsPos: gpsOk(), hazardsShown: gpsOk(),
        // what the joystick does on the page shown (joyTurn / joyPush): turn = "range" (this map's range), "rings" (the traffic
        // page's ring pairs) or null (no map here: turning does nothing); push = whether a push toggles the pointer here
        joy: { turn: M.page === "traffic_map" ? "rings" : JOY_RANGE.has(M.page) ? "range" : null, push: !!M.map.pan || JOY_PAN.has(M.page) } },
      engine: engineView("mfd"),
      fpl: fplView(M.page === "fpl_active" ? M.cur : null),
      proc: mfdWin && mfdWin.kind === "proc" ? mfdWin : null,
      dto: mfdWin && mfdWin.kind === "dto" ? mfdWin : null,
      nrst: M.page.startsWith("nrst_") ? pageView().nrst : null,
      chklist: chkView(),
      traffic: trafficView(),
      // the user waypoints with their places, for the navigation map (step B4)
      users: S.usr.map((u) => ({ ident: u.ident, pos: u.pos.slice() })),
    };
    out.xpdr = { mode: pw("xpdr") ? S.xpdr.mode : "OFF", setMode: S.xpdr.mode, code: S.xpdr.code, prev: S.xpdr.prev, entry: S.xpdr.fms ? S.xpdr.fms.digits.join("") : S.xpdr.entry, entryPair: S.xpdr.fms ? S.xpdr.fms.pair : null, ident_s: S.xpdr.ident_s, reply: pw("xpdr") && (S.xpdr.mode === "ON" || S.xpdr.mode === "ALT") && !(D.env && D.env.interrogated === false) };
    const G = D.gps;
    out.nav = {
      // active_pos / from_pos: the leg's ends in the world frame (a direct-to starts where it was made: from null,
      // from_label "D->"), for the maps
      gps: G ? { active: G.active ? G.active.ident : null, from: G.from ? G.from.ident : null, active_pos: G.active && G.active.pos ? [...G.active.pos] : null,
        from_pos: G.from && G.from.pos ? [...G.from.pos] : null, from_label: G.from ? G.from.label : null, dtk: G.dtk, brg: G.brg, dis_nm: G.dis_nm, ete_s: G.ete_s, xtk_nm: G.xtk_nm, toFrom: G.toFrom, cdi_scale: G.cdi_scale, dev_dots: G.dev_dots, obs: G.obs, suspended: G.suspended, susp_why: G.susp_why, approach: G.approach, vnav: G.vnav, gp: G.gp, events: G.events } : null,
      nav1: D.nav1 ? navRx(D.nav1) : null, nav2: D.nav2 ? navRx(D.nav2) : null, dme: D.dme || null, marker: D.marker || null,
      cdi: cdiView(),
    };
    // views for sim/systems.js (sys.out.nav): the PFD altimeter setting and the selected course of the CDI
    out.nav.baro_inhg = isNum(P0.baro) ? P0.baro : BARO_DEF;
    out.nav.crs_deg = out.nav.cdi.crs;
    const req = S.pend.req;
    const last = (kinds) => { for (let i = req.length - 1; i >= 0; i--) if (kinds.includes(req[i].kind)) return req[i]; return null; };
    out.requests = req.slice();
    out.radioTuneRequest = last(["radio_freq", "radio_box"]);
    out.comLoadRequest = last(["com_load"]);
    out.baroRequest = last(["baro"]);
    out.sounds = S.pend.sounds.slice();
    const tone = S.alerts.order.some((n) => { const it = S.alerts.items[n]; return it.level === "warning" && !it.ack && !ALERT_NO_TONE.has(n) && !(ALERT_NO_TONE_GROUND.has(n) && S.last.onGround); });
    out.alertTone = tone && (running("pfd") || running("mfd")) ? "warning" : null;
  }
  function baroView() {
    const P0 = S.pfd;
    const inhg = isNum(P0.baro) ? P0.baro : BARO_DEF;
    const hpa = Math.round(inhg * HPA_PER_INHG);
    return { inhg, hpa, unit: P0.baroUnit, std: P0.stdBaro, text: P0.stdBaro ? "STD BARO" : P0.baroUnit === "HPA" ? `${hpa}HPA` : `${inhg.toFixed(2)}IN`, shown: !S.ua };
  }
  function navRx(r) {
    const o = {};
    for (const [k, v] of Object.entries(r)) if (typeof v !== "function") o[k] = v;
    return o;
  }
  function windView() {
    const e = D.env || {};
    if (!isNum(e.wind_dir) || !isNum(e.wind_kt)) return { dir: null, kt: null, head_kt: null, cross_kt: null };
    const rel = (e.wind_dir - (S.last.hdg || 0)) * D2R;
    return { dir: e.wind_dir, kt: e.wind_kt, head_kt: e.wind_kt * Math.cos(rel), cross_kt: e.wind_kt * Math.sin(rel) };
  }

  // ================================================================================================ state
  function serialize() { return deep({ v: 1, S, nav: nav.serialize() }); }
  function restore(o) {
    if (!o || o.v !== 1 || !o.S) throw new Error("avionics: restore() needs an object from serialize()");
    S = deep(o.S);
    // the checklist file is read again at the next look: the restored place is found again in it by its ids (chkRemap)
    chkCache = { src: null, groups: [] };
    if (S.mfd && S.mfd.chk && S.mfd.chk.at === undefined) S.mfd.chk.at = null;
    if (ownNav) nav = createNav(worldWith(S.usr), NAV_CFG);
    nav.restore(o.nav);
    D = {};
    writeOut();
  }
  function goAround() {
    // CRG p50: the GA switch activates the missed approach
    if (!nav.fpl.approach) return false;
    const ok = nav.fpl.activateMissed();
    writeOut();
    return ok;
  }

  writeOut();
  return {
    input, step, out, serialize, restore, goAround,
    get nav() { return nav; },
    get state() { return deep(S); },
  };
}

// ================================================================================================== createAvionics
// The whole avionics of the trainer (docs/flight-contract.md, Phase 3b):
//   const av = createAvionics(P, { data, world, controls?, variant?, seed?, start?, checklists?, galRem?, radioInit? })
//   av.input(kind, stateKey, arg)  routed by data/avionics.json "routes": fms./pfd./mfd./xpdr. and nav.baro, nav.crs,
//                                  disp.backup -> the display units; radio./audio. -> sim/radios.js; ap. -> sim/afcs.js
//                                  (ap.hdg_bug also shows the PFD heading box). Keys of "not_forwarded" return false.
//                                  kind "fail" (key = "com1_tune" | "com2_tune" | "pitch" | "roll" | "trim" | "system" | "pft").
//                                  Returns true when the key changed something the crew can see or hear (a sound
//                                  counts; an event, such as a refused AP key, does not).
//   av.step(dt, env, pwr)          one fixed order each step: navigation (GPS sequencing, receivers; inside the display
//                                  units) -> display units -> radios -> AFCS.
//   av.out = { pfd, mfd, radio, audio, xpdr, nav, ap, sounds, lamps, events, requests, reversion, ua, t }
//                                  sounds/events: what happened since the previous step. A step's out holds each one
//                                  once (inputs included); right after an input, out holds those not yet stepped.
//   av.serialize() / av.restore(o), av.keys() (every routed state key), av.route(key), av.gdu / av.radios / av.afcs.
// Cross-module wiring (each one read by the next module in the same step; inputs show their own effect at once):
//   CDI source -> NAV tuning box; NRST/info-page frequency -> COM standby; approach load/ILS capture -> NAV active or
//   standby (CRG p1, p17; IM 4-44): the display units' requests, applied by the radios in the same step.
//   Radios -> display units: active/standby frequencies feed the NAV receivers, CDI, bearing pointers and DME window.
//   Display units -> AFCS: CDI source, deviations, GPS approach, glideslope/glidepath and VNV (CRG p19-22).
//   GA switch -> missed approach in the flight plan when airborne (CRG p50); the AFCS takes GA or TO (CRG p19-22).
//   Message advisories from the other units into the PFD alerts: COM1/COM2 PTT (CRG p129), XPDR1 FAIL (CRG p132),
//   GPS NAV LOST and ABORT APR (CRG p130), CHECK CRS (CRG p138), GMA1 FAIL (CRG p127, on power loss: confirmed:false).
//   COM PTT and CHECK CRS are sensed from a step's outputs and posted at the next step (kept in the serialized state).
//   AFCS annunciations and alerts, flight director bars, selected altitude: on the PFD, removed in unusual attitudes
//   (CRG p110). The radios own the DME distances, marker beacons and their sounds (one source each).
//   Altitude alerting from the selected altitude (AFCS) and the altitude (CRG p18 names an "altitude" aural alert that
//   is always on the speaker; the 1000/200 ft thresholds are av.alt_alert_ft, game values from the KAP 140 analogue).
const PWR_KEYS = ["pfd", "mfd", "com1", "com2", "nav1", "nav2", "xpdr", "audio", "ap", "adc", "ahrs", "dme", "gps"];
const PREFIX_UNIT = { "fms.": "gdu", "pfd.": "gdu", "mfd.": "gdu", "xpdr.": "gdu", "radio.": "radios", "audio.": "radios", "ap.": "afcs" };
const RADIO_FAILS = new Set(["com1_tune", "com2_tune"]);
const AFCS_FAILS = new Set(["pitch", "roll", "trim", "system", "pft"]);
const angDiff = (a, b) => Math.abs(((((a - b) % 360) + 540) % 360) - 180);

export function createAvionics(P, opts = {}) {
  const AV = opts.data;
  if (!AV || !AV.routes) throw new Error("avionics: createAvionics needs opts.data (data/avionics.json) with routes");
  const RT = AV.routes;
  const CHECK_CRS = P.v("av.check_crs_deg");
  const [ALT_ALERT_NEAR, ALT_ALERT_DEV] = P.v("av.alt_alert_ft");
  const ALT_ALERT_FLASH_S = P.v("av.alt_alert_flash_s");
  const gdu = createGdu(P, opts);
  // the radios read stations, markers and DME through the display units' navigator (rebuilt with user waypoints)
  const navView = {
    get world() { return gdu.nav.world; },
    receiver: (...a) => gdu.nav.receiver(...a), byFreq: (...a) => gdu.nav.byFreq(...a),
    dme: (...a) => gdu.nav.dme(...a), marker: (...a) => gdu.nav.marker(...a),
  };
  const radios = createRadios(P, { data: AV, world: opts.world, nav: navView, init: opts.radioInit });
  const afcs = createAfcs(P, { data: AV, start: opts.start });
  const out = {};
  // last: what the next step needs from this one (serialized): ground/air, an active GPS approach, and the advisories
  // sensed from this step's outputs (COM PTT, CHECK CRS), posted in the PFD alerts at the next step
  const ALT0 = () => ({ sel: null, zone: null, flash_s: 0, why: null });
  let last = { onGround: null, aprActive: false, msgs: [], altAlert: ALT0() };
  let compSounds = [];   // the composition's own sounds of the last step (altitude alerting)
  // the sound/event lists each module gave at the last step: after an input, a module that did not take it still
  // holds them, and out then leaves them out (they were in the step's out already)
  let stale = {};
  // sounds each module holds since its last step (an input shows them at once; the next step's out holds them again)
  const pend = { radios: 0, afcs: 0 };
  const strip = (o) => { const { sounds, events, ...rest } = o; return JSON.stringify(rest); };

  // ---- routes ----
  const isNotFwd = (k) => (RT.not_forwarded || []).some((p) => (p.endsWith(".") ? k.startsWith(p) : k === p));
  function route(key) {
    const k = String(key || "");
    if (!k || isNotFwd(k)) return null;
    if ((RT.forward_keys || []).includes(k)) return "gdu";          // nav.baro, nav.crs, disp.backup: the display units
    const p = (RT.forward_prefixes || []).find((x) => k.startsWith(x));
    return p ? PREFIX_UNIT[p] || null : null;
  }
  function keys() {
    const set = new Set();
    const add = (k) => { if (k && route(k)) set.add(k); };
    for (const r of (opts.controls && opts.controls.controls) || []) add(r.state_key);
    const pb = RT.pfd_bezel || {};
    for (const k of pb.keys || []) add(k);
    for (const k of Object.values(pb.knobs || {})) add(k);
    const mb = RT.mfd_bezel || {};
    for (const k of mb.keys || []) add(k);
    for (const k of Object.values(mb.shared_knobs || {})) add(k);
    for (const k of RT.forward_keys || []) add(k);
    return [...set].sort();
  }

  // ---- power ----
  // pwr omitted: a bench test with every unit on. Otherwise each unit is on only when its entry is true (ADC and
  // AHRS follow the PFD when absent, as in sim/afcs.js); pwr.fail and pwr.backup pass through.
  function normPwr(pwr) {
    const o = {};
    for (const k of PWR_KEYS) o[k] = pwr == null ? true : pwr[k] === undefined && (k === "adc" || k === "ahrs") ? !!pwr.pfd : !!pwr[k];
    if (pwr && pwr.fail) o.fail = pwr.fail;
    if (pwr && typeof pwr.backup === "boolean") o.backup = pwr.backup;
    return o;
  }
  const dispRun = () => { const g = gdu.out; return (g.pfd && (g.pfd.phase === "run" || g.pfd.phase === "powerup")) || (g.mfd && (g.mfd.phase === "run" || g.mfd.phase === "powerup")); };

  // ---- message advisories from the other units (the PFD alerts window, CRG p125-138) ----
  function messages(e, p) {
    const m = Array.isArray(e.messages) ? e.messages.slice() : [];
    for (const x of last.msgs || []) m.push({ ...x });
    if (!p.xpdr) m.push({ text: "XPDR1 FAIL", level: "advisory" });
    if (!p.audio) m.push({ text: "GMA1 FAIL", level: "advisory" });
    if (!p.gps) {
      m.push({ text: "GPS NAV LOST", level: "advisory" });
      if (last.aprActive) m.push({ text: "ABORT APR", level: "advisory" });          // lost during an active approach
    }
    return m;
  }
  // after a step: the advisories that need this step's outputs (shown one step later)
  function sensed() {
    const m = [];
    for (const x of (radios.out.radio && radios.out.radio.msgs) || []) m.push({ text: x, level: "advisory" });   // COM1/COM2 PTT
    const g = gdu.out.nav;
    const src = g && g.cdi ? g.cdi.source : null;
    if (src === "NAV1" || src === "NAV2") {
      const r = g[src.toLowerCase()];
      const sel = gdu.out.pfd && gdu.out.pfd.navCrs ? gdu.out.pfd.navCrs[src] : null;
      if (r && r.kind === "LOC" && r.inRange && isNum(r.crs) && isNum(sel) && angDiff(sel, r.crs) > CHECK_CRS) {
        m.push({ text: "CHECK CRS", level: "advisory", detail: `LOC${src.slice(3)} ${r.ident || ""} ${crs360(r.crs)}`.replace(/\s+/g, " ").trim() });
      }
    }
    return m;
  }

  // ---- altitude alerting (G1000 PFD; CRG p18: the "altitude" aural alert is always heard on the speaker) ----
  // far (> av.alt_alert_ft[0]) -> nearer: tone + selected-altitude box flash ("approach"); after reaching the selected
  // altitude (within av.alt_alert_ft[1]) leaving it by more: tone + flash ("deviation"). A new selected altitude
  // re-arms it without a tone. Needs a display, the air data and the aircraft in the air (confirmed:false).
  function altAlertStep(dt, e, p) {
    const A = last.altAlert;
    if (A.flash_s > 0) A.flash_s = Math.max(0, A.flash_s - dt);
    const sel = afcs.out.ap.alt_sel;
    if (!(e.onGround === false && dispRun() && p.adc && isNum(e.alt_ft) && isNum(sel))) { A.zone = null; A.sel = null; A.flash_s = 0; return; }
    const d = Math.abs(e.alt_ft - sel);
    const zone = d <= ALT_ALERT_DEV ? "at" : d <= ALT_ALERT_NEAR ? "near" : "far";
    let why = null;
    if (A.zone !== null && A.sel === sel) {
      if (A.zone === "far" && zone !== "far") why = "approach";
      else if (A.zone === "at" && zone !== "at") why = "deviation";
    }
    A.zone = zone; A.sel = sel;
    if (why) { A.flash_s = ALT_ALERT_FLASH_S; A.why = why; compSounds.push({ t: gdu.out.t, kind: "altitude_alert", why }); }
  }

  // ---- out ----
  function compose(fromStep = false) {
    const g = gdu.out;
    const cur = (m, list) => (fromStep || list !== stale[m] ? list : []);
    const r = radios.out;
    const a = afcs.out;
    const ua = !!g.ua;
    const pfdOn = !!g.pfd && g.pfd.phase === "run";
    out.t = g.t;
    out.reversion = g.reversion;
    out.ua = ua;
    // PFD: one source for the DME window and the marker lights (the radios); the AFCS status box and its alerts, the
    // flight director bars and the selected altitude come from the AFCS; removed in unusual attitudes (CRG p110)
    const dme = r.dme || null;
    out.pfd = {
      ...g.pfd,
      dmeWin: { on: g.pfd.dmeWin.on, shown: g.pfd.dmeWin.shown && !!dme && dme.powered, src: dme ? dme.src : g.pfd.dmeWin.src, mhz: dme ? dme.mhz : null, ident: dme ? dme.ident : null, nm: dme ? dme.nm : null, gs_kt: dme ? dme.gs_kt : null, min: dme ? dme.min : null },
      markers: r.markers || null,
      afcs: { ...a.ap.box, alerts: a.ap.alerts.map((x) => ({ ...x })), pft: a.ap.pft, shown: pfdOn && !ua },
      fd: { on: !!a.ap.fd, pitch_deg: a.ap.cmd_pitch_deg, roll_deg: a.ap.cmd_roll_deg, shown: pfdOn && !!a.ap.fd && !ua },
      altSel: { ft: a.ap.alt_sel, shown: pfdOn && !ua, alert: { flash: last.altAlert.flash_s > 0, why: last.altAlert.flash_s > 0 ? last.altAlert.why : null } },
      hdgBug: { deg: a.ap.hdg_bug },
      vnvTarget: { ft: g.nav.gps && g.nav.gps.vnav && g.nav.gps.vnav.target ? g.nav.gps.vnav.target.alt_ft ?? null : null, shown: pfdOn && !ua },
    };
    out.mfd = g.mfd;
    out.xpdr = g.xpdr;
    out.nav = { ...g.nav, dme, marker: r.markers || null };
    out.radio = r.radio;
    out.audio = { ...r.audio, alertTone: g.alertTone };
    out.ap = a.ap;
    out.lamps = { ...r.lamps, ...a.lamps };
    const tag = (src) => (x) => ({ ...x, src });
    out.sounds = cur("gdu", g.sounds).filter((x) => x.kind !== "marker").map(tag("gdu"))
      .concat(cur("radios", r.sounds).map(tag("radios")), cur("afcs", a.sounds).map(tag("afcs")), compSounds.map(tag("avionics")));
    out.events = cur("radiosEv", r.events).map(tag("radios")).concat(cur("afcsEv", a.events).map(tag("afcs")));
    out.requests = g.requests;
    out.radioTuneRequest = g.radioTuneRequest;
    out.comLoadRequest = g.comLoadRequest;
    out.baroRequest = g.baroRequest;
    out.alertTone = g.alertTone;
  }

  // ---- input ----
  function input(kind, key, arg) {
    const k = String(key || "");
    compSounds = [];          // out after an input holds only what is not yet stepped
    if (kind === "fail") {
      let r = false;
      if (RADIO_FAILS.has(k)) { r = radios.input("fail", k, arg); pend.radios = radios.out.sounds.length; }
      else if (AFCS_FAILS.has(k)) { r = afcs.input("fail", k, arg); pend.afcs = afcs.out.sounds.length; }
      compose();
      return r;
    }
    // the G1000 picks the DME source in the PFD DME window (CRG p15), which the radios follow each step: the radios'
    // own source key (for a stand-alone radio stack) would be undone at the next step, so it is not taken here
    if (k === "radio.dme_src") return false;
    const unit = route(k);
    let r = false;
    if (unit === "gdu") r = gdu.input(kind, k, arg);
    else if (unit === "radios" || unit === "afcs") {
      // a key acts when it changes what the module shows or adds a sound; the events (an instructor log, e.g. a
      // refused AP key) are not something the crew sees
      const mod = unit === "radios" ? radios : afcs;
      const before = strip(mod.out);
      mod.input(kind, k, arg);
      r = strip(mod.out) !== before || mod.out.sounds.length > pend[unit];
      pend[unit] = mod.out.sounds.length;
    }
    if (unit === "afcs") {
      if (k === "ap.hdg_bug") r = gdu.input(kind, k, arg) || r;          // the selected heading box shows the knob
      // CRG p50: the go-around switch also activates the missed approach of the flight plan (in the air)
      if ((k === "ap.key_ga" || k === "ap.ga") && kind === "press" && last.onGround === false && dispRun()) r = gdu.goAround() || r;
    }
    compose();
    return r;
  }

  // ---- step ----
  function step(dt, env, pwr) {
    const e = env || {};
    const p = normPwr(pwr);
    gdu.step(dt, { ...e, radio: radios.out.radio, messages: messages(e, p) }, p);
    const g = gdu.out;
    const off = (u) => !u || u.phase === "off";
    radios.step(dt, e, p, { requests: g.requests, nav: g.nav, dmeSource: g.pfd.dmeWin.src, dualDisplayFail: off(g.pfd) && off(g.mfd) });
    afcs.step(dt, e, p, g.nav);
    compSounds = [];
    altAlertStep(Math.max(0, Number(dt) || 0), e, p);
    if (typeof e.onGround === "boolean") last.onGround = e.onGround;
    if (p.gps) last.aprActive = !!(g.nav.gps && g.nav.gps.approach && g.nav.gps.approach.active && !g.nav.gps.approach.missed);
    last.msgs = sensed();
    pend.radios = 0; pend.afcs = 0;
    stale = { gdu: gdu.out.sounds, radios: radios.out.sounds, afcs: afcs.out.sounds, radiosEv: radios.out.events, afcsEv: afcs.out.events };
    compose(true);
    return out;
  }

  // ---- state ----
  function serialize() { return { v: 2, gdu: gdu.serialize(), radios: radios.serialize(), afcs: afcs.serialize(), last: deep(last) }; }
  function restore(o) {
    if (!o || o.v !== 2 || !o.gdu || !o.radios || !o.afcs) throw new Error("avionics: restore() needs an object from serialize()");
    gdu.restore(o.gdu);
    radios.restore(o.radios);
    afcs.restore(o.afcs);
    last = { onGround: null, aprActive: false, msgs: [], ...deep(o.last || {}) };
    last.altAlert = { ...ALT0(), ...(last.altAlert || {}) };
    compSounds = [];
    stale = {};
    pend.radios = 0; pend.afcs = 0;
    compose();
  }

  compose();
  return {
    input, step, out, serialize, restore, keys, route,
    gdu, radios, afcs,
    get nav() { return gdu.nav; },
  };
}
