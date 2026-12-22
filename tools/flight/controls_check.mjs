#!/usr/bin/env node
// Every cockpit control, operated through the real systems API and judged against its function (step B6, decision ق69).
// Pure Node, no browser. For every row of data/cockpit-controls.json, in both panel variants where the row exists, and in two
// states (cockpit: on the ramp, power on, engine running; air: 3000 ft, cruise, engine running, avionics on), it runs the row's
// scenarios (every position, both directions, every softkey row where the key has a name, the setups a function needs, such
// as a NAV source on the CDI for the CRS knob or a recorded message for PLAY) and judges each step with
// tools/flight/controls_expect.mjs (the browser test judges its taps with the same module).
//   node tools/flight/controls_check.mjs           writes docs/controls-check.json, prints the rows that are not ok
//   node tools/flight/controls_check.mjs --check   fails when a row is not ok or docs/controls-check.json is stale
// A row is ok in a state when every judged step is ok and at least one of them changed what the crew sees or hears (a display
// row: when what it shows is there). The JSON is deterministic (seed 1, sorted keys, no time).
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { KT } from "../../sim/atmosphere.js";
import { createSystems } from "../../sim/systems.js";
import { lightLevels } from "../../site/v2/flight/lights.js";
import { indicatedAirspeed } from "../../site/v2/flight/modes.js";
import { snap, judge, displayWhy } from "./controls_expect.mjs";
import { buildChecklists } from "../../sim/checklists.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (f) => JSON.parse(fs.readFileSync(ROOT + f, "utf8"));
export const OUT_FILE = "docs/controls-check.json";
export const VARIANTS = ["2017-2022", "2023+"];

export function loadCtx() {
  const P = makeParams(J("data/c172s-training-values.json"));
  const C = J("data/cockpit-controls.json");
  const AV = J("data/avionics.json");
  const W = J("data/world.json");
  const HA = W.airports[0], HP = HA.parking[0];
  const ENVS = {
    cockpit: { tas_ms: 0, rho: 1.204, oat_c: 14, onGround: true, alt_ft: HA.elev_ft, hdg_deg: HP.hdg, vs_fpm: 0, pitch_deg: 0, roll_deg: 0, x_m: HP.pos[0], z_m: HP.pos[1] },
    air: { tas_ms: 110 * KT, rho: 1.12, oat_c: 10, onGround: false, alt_ft: 3000, hdg_deg: 270, trk_deg: 270, gs_kt: 110, vs_fpm: 0, pitch_deg: 2, roll_deg: 0, x_m: 15000, z_m: 0 },
  };
  // a checklist file as the page gets it for a subscriber, built from the public structure (data/checklists.json) with
  // placeholder lines made from the ids: the real lines are paid and never enter this check or its output (decision ق73)
  const ST = J("data/checklists.json");
  const stub = { groups: {}, lists: {}, lines: {} };
  for (const g of ST.groups) {
    stub.groups[g.id] = { chk_grp_en: g.id };
    for (const l of g.lists) { stub.lists[l.id] = { chk_list_en: l.id }; for (const it of l.items) stub.lines[it.id] = { chk_line_en: it.id, chk_act_en: "x" }; }
  }
  const files = new Map();
  const chkFile = (variant) => { if (!files.has(variant)) files.set(variant, buildChecklists(ST, stub, { variant, P })); return files.get(variant); };
  return { P, C, AV, W, rows: C.controls, ENVS, lightLevels, indicatedAirspeed, chkFile };
}

const STEP = 1 / 60;
function run(s, sec, env) { for (let i = 0; i < Math.round(sec / STEP); i++) s.step(STEP, env); }
const pr = (id) => (s) => { s.press(id); s.release(id); };

// a fresh copy of the state: systems made once per state and variant, then restored from their snapshot
export function maker(ctx) {
  const cache = new Map();
  return (state, variant) => {
    const env = ctx.ENVS[state];
    const make = () => createSystems(ctx.P, { controls: ctx.C, variant, seed: 1, start: state === "air" ? "air" : "running", env, avionics: ctx.AV, world: ctx.W });
    const key = `${state}|${variant}`;
    if (!cache.has(key)) { const s = make(); run(s, 0.5, env); cache.set(key, s.serialize()); }
    const s = make();
    s.restore(cache.get(key));
    return s;
  };
}

// ---- the softkey rows: how to reach each level (labels pressed from the top row; "rev" = reversionary mode first) ----
const PFD_PATHS = { top: [], INSET: ["INSET"], PFD: ["PFD"], WIND: ["PFD", "WIND"], HSI_FRMT: ["PFD", "HSI FRMT"], ALT_UNIT: ["PFD", "ALT UNIT"], XPDR: ["XPDR"], CODE: ["XPDR", "CODE"],
  top_rev: ["rev"], ENGINE: ["rev", "ENGINE"], LEAN: ["rev", "ENGINE", "LEAN"], SYSTEM: ["rev", "ENGINE", "SYSTEM"], GAL_REM: ["rev", "ENGINE", "SYSTEM", "GAL REM"] };
const MFD_PATHS = { top: [], ENGINE: ["ENGINE"], LEAN: ["ENGINE", "LEAN"], SYSTEM: ["ENGINE", "SYSTEM"], GAL_REM: ["ENGINE", "SYSTEM", "GAL REM"], MAP: ["MAP"] };
// the other choice of a page-state key (pressed first, so the key itself changes something)
const AWAY = { "tis:operate": "STANDBY", "trip:auto": "MANUAL", "trip:wpts": "FPL", "terrain:view:360": "ARC", "user_wpt:delete": "NEW" };
// the position of a marker beacon of data/world.json (type O outer, M middle ...): the first navaid that has one
function markerAt(ctx, type) {
  for (const n of ctx.W.navaids || []) for (const m of n.markers || []) if (m.type === type) return m.pos;
  return null;
}
// the PFD settings moved off their defaults, from the PFD row and back to it
const PFD_AWAY = ["WIND", "OPTN 2", "BACK", "BRG1", "BRG2", "HSI FRMT", "ARC HSI", "BACK", "ALT UNIT", "METERS", "HPA", "BACK"];
function pressLabel(s, u, label) {
  const i = s.out.av[u].softkeys.findIndex((k) => k.label === label && k.enabled);
  if (i < 0) return false;
  pr(u === "pfd" ? `softkey_${i + 1}` : `mfd_softkey_${i + 1}`)(s);
  return true;
}
function goLevel(s, u, path) {
  for (const l of path) {
    if (l === "rev") { s.set("display_backup", "ON"); continue; }
    if (!pressLabel(s, u, l)) return false;
  }
  return true;
}
// every MFD page by the FMS knobs (outer = group, inner = page): [{ turns: [outer, inner], level }]
export function mfdPages(mk) {
  const s = mk("cockpit", VARIANTS[0]);
  const seen = new Map();
  const groups = s.out.av.mfd.page.groups.length;
  for (let g = 0; g < groups; g++) {
    const t = mk("cockpit", VARIANTS[0]);
    if (g) t.turn("mfd_fms_outer", g);
    const n = t.out.av.mfd.page.groupPages.length;
    for (let p = 0; p < n; p++) {
      const u = mk("cockpit", VARIANTS[0]);
      if (g) u.turn("mfd_fms_outer", g);
      if (p) u.turn("mfd_fms_inner", p);
      const lvl = u.out.av.mfd.level;
      if (!seen.has(lvl)) seen.set(lvl, [g, p]);
    }
  }
  return seen;
}

const turnTo = (s, [g, p]) => { if (g) s.turn("mfd_fms_outer", g); if (p) s.turn("mfd_fms_inner", p); };
// a flight plan along the first airway of data/world.json (so LD AIRWY has an airway at its legs), loaded as the active plan
export function loadPlan(s, ctx, env) {
  const ids = ctx.W.airways[0].fixes.slice();
  s.av.gdu.nav.fpl.load(ids, { pos: [env.x_m, env.z_m] });
  run(s, 0.1, env);
}
// the same plan stored in the catalog by the FPL page menu (Store Flight Plan, then ENT on the question), then the plan cleared
export function storePlan(s, ctx, env) {
  loadPlan(s, ctx, env);
  pr("mfd_fpl")(s);
  pr("mfd_menu")(s);
  const items = (s.out.av.mfd.menu && s.out.av.mfd.menu.items) || [];
  const i = items.findIndex((x) => x.label === "Store Flight Plan");
  if (i < 0) throw new Error("storePlan: no Store Flight Plan in the FPL page menu");
  if (i) s.turn("mfd_fms_outer", i);
  pr("mfd_ent")(s);
  if (s.out.av.mfd.confirm) pr("mfd_ent")(s);
  pr("mfd_fpl")(s);
  s.av.gdu.nav.fpl.clear();
  run(s, 0.1, env);
}

// ---- scenarios: [{ name, setup(s, env), ops: [{ do(s), settle }] }] per row ----
const T = (id, n) => ({ do: (s) => s.turn(id, n) });
const SETP = (id, v, settle) => ({ do: (s) => s.set(id, v), settle });
const PRESS = (id, settle) => ({ do: (s) => s.press(id), settle });
const REL = (id, settle) => ({ do: (s) => s.release(id), settle });
const PUSH = (id) => [PRESS(id), REL(id)];
function cdiTo(src) {
  return (s, env) => { for (let i = 0; i < 4 && s.out.av.pfd.cdi.source !== src; i++) { pressLabel(s, "pfd", "CDI"); run(s, 0.1, env); } };
}
export const SETTLE = { ignition: 1.5, throttle: 1.5, mixture: 1.5, flaps: 2, fuel_selector: 2, master_alt: 2, master_bat: 0.5, met_trim_a: 0.5, met_trim_b: 0.5, cabin_heat: 0.2, cabin_air: 0.2 };
const ALL_ON = (s) => {
  for (const id of ["land", "taxi", "strobe", "pitot_heat", "fuel_pump", "nav_lights", "beacon"]) s.set(id, "ON");
  s.set("outlet_12v", "PLUGGED");
  for (const id of ["dim_panel", "dim_pedestal", "dim_flood", "chart_light"]) s.set(id, 1);
  s.set("elt", "ON");
};

// exported: tests/flight_controls_air_test.js replays the same scenarios with real taps on the flight page (decision ق190)
export function scenarios(row, ctx, pages) {
  const id = row.id, pos = row.positions, k = row.state_key;
  const S = [];
  const add = (name, ops, setup, o = {}) => S.push({ name, ops, setup, ...o });
  const sk = /softkey_(\d+)$/.exec(id);
  if (sk) {
    const u = id.startsWith("mfd_") ? "mfd" : "pfd";
    const i = Number(sk[1]) - 1;
    const levels = { ...(u === "pfd" ? PFD_PATHS : MFD_PATHS) };
    if (u === "mfd") {
      for (const [lvl, [g, p]] of pages) if (!(lvl in levels)) levels[lvl] = { turns: [g, p] };
      // the rows no page group shows: behind VIEW on the terrain page, and behind the FPL key (active plan, catalog)
      const tp = pages.get("TERRAIN_PAGE");
      if (tp) levels.TERRAIN_VIEW = { go: (s) => { turnTo(s, tp); pressLabel(s, "mfd", "VIEW"); } };
      levels.FPL_ACTIVE = { go: (s) => pr("mfd_fpl")(s) };
      levels.FPL_CATALOG = { go: (s) => { pr("mfd_fpl")(s); s.turn("mfd_fms_inner", 1); } };
    }
    for (const [lvl, path] of Object.entries(levels)) {
      const row2 = ctx.AV.softkeys[u][lvl];
      const key = Array.isArray(row2) ? row2[i] : null;
      if (lvl !== "top" && !(key && key.label && key.action)) continue;
      const go = (s) => {
        if (Array.isArray(path)) goLevel(s, u, path);
        else if (path.go) path.go(s);
        else turnTo(s, path.turns);
      };
      add(`${u} ${lvl}`, PUSH(id), go);
      // the flight plan keys act on a plan: the same keys with a plan loaded (FPL_ACTIVE) and with one stored (FPL_CATALOG)
      if (lvl === "FPL_ACTIVE") add(`${u} ${lvl} with a flight plan`, PUSH(id), (s, env) => { loadPlan(s, ctx, env); go(s); });
      // GO BACK shows only on a user waypoint made from the navigation map's pointer (ENT with the pointer out)
      if (lvl === "USER_WPT") add(`${u} ${lvl} made from the map pointer`, PUSH(id), (s) => { pr("mfd_joystick")(s); s.move("mfd_joystick", [1, 1]); pr("mfd_ent")(s); });
      // LD WPT shows only while the map pointer is out (the joystick pushed on the plan's map)
      if (lvl === "FPL_ACTIVE") add(`${u} ${lvl} with a flight plan and the map pointer`, PUSH(id), (s, env) => { loadPlan(s, ctx, env); go(s); pr("mfd_joystick")(s); s.move("mfd_joystick", [1, 1]); });
      if (lvl === "FPL_CATALOG") add(`${u} ${lvl} with a stored plan`, PUSH(id), (s, env) => { storePlan(s, ctx, env); go(s); });
      // a key that selects a page state already selected at the start is also pressed after its other choice (STANDBY then
      // OPERATE, NEW then DELETE ...), so its own change is judged
      if (key && AWAY[key.action]) add(`${u} ${lvl} after ${AWAY[key.action]}`, PUSH(id), (s) => { go(s); pressLabel(s, u, AWAY[key.action]); });
      // DFLTS after every setting of its default set was changed (wind, both bearings, ARC HSI, meters, hPa), so its effect is judged
      if (key && key.action === "pfd:dflts") add(`${u} ${lvl} after the PFD settings changed`, PUSH(id), (s) => { go(s); for (const l of PFD_AWAY) pressLabel(s, u, l); });
      // VFR after a code was typed, pressed twice: the VFR code, then the typed code back (review B6-B R13)
      if (key && key.action === "xpdr:vfr") add(`${u} ${lvl} after a code typed, twice`, [...PUSH(id), ...PUSH(id)], (s) => { go(s); pressLabel(s, u, "CODE"); for (const d of "1234") pressLabel(s, u, d); pressLabel(s, u, "BACK"); });
      if (lvl === "CODE") add(`${u} CODE after a digit`, PUSH(id), (s) => { go(s); pr("softkey_2")(s); });
      if (key && key.action === "eng:rst_fuel") add(`${u} ${lvl} after 20 s of fuel burn`, PUSH(id), (s, env) => { run(s, 20, env); go(s); });
      if (lvl === "GAL_REM") add(`${u} GAL_REM after -10 GAL`, PUSH(id), (s) => { go(s); pressLabel(s, u, "-10 GAL"); });
      // the checklist keys with a checklist file (a subscriber; without one CHKLIST is dim and the page, reached with the large
      // FMS knob above, has only EXIT): CHKLIST from every row that has it, and the CHKLIST row's keys on the open page
      if (key && key.action === "goto:CHKLIST") add(`${u} ${lvl} with a checklist file`, PUSH(id), go, { chk: true });
      if (u === "mfd" && lvl === "CHKLIST") {
        const open = (s) => pressLabel(s, "mfd", "CHKLIST");
        add(`${u} CHKLIST with a checklist file`, PUSH(id), open, { chk: true });
        const act = key && key.action;
        if (act === "chk:check") {
          // on a checked item the key reads UNCHECK; and the last item of a list, which finishes it
          add(`${u} CHKLIST on a checked item (UNCHECK)`, PUSH(id), (s) => { open(s); pressLabel(s, "mfd", "CHECK"); s.turn("mfd_fms_inner", -1); }, { chk: true });
          add(`${u} CHKLIST checking a whole list`, (s) => Array.from({ length: s.out.av.mfd.chklist.items.length }, () => PUSH(id)).flat(), open, { chk: true });
        }
        if (act === "chk:return") add(`${u} CHKLIST after EMERGCY`, PUSH(id), (s) => { open(s); pressLabel(s, "mfd", "CHECK"); pressLabel(s, "mfd", "EMERGCY"); }, { chk: true });
        if (act === "chk:emergency") add(`${u} CHKLIST pressed twice`, [...PUSH(id), ...PUSH(id)], (s) => { open(s); pressLabel(s, "mfd", "CHECK"); }, { chk: true });
        if (act === "chk:exit") {
          const tp = pages.get("TRAFFIC_PAGE");
          if (tp) add(`${u} CHKLIST opened from the traffic page`, PUSH(id), (s) => { turnTo(s, tp); open(s); }, { chk: true });
        }
      }
    }
    if (u === "mfd") add("MFD powered again: power-up page", PUSH(id), mfdRepower);
    return S;
  }
  if (row.type === "display") return [{ name: "read", ops: [] }];
  if (row.group === "breakers") {
    add("pulled and pushed in", [SETP(id, "OUT", 0.3), SETP(id, "IN", 0.5)], ALL_ON);
    const twins = ctx.rows.filter((c) => c.group === "breakers" && c.id !== id && c.loads.some((l) => row.loads.includes(l)));
    if (twins.length) add("with its twin feed out", [SETP(id, "OUT", 0.3), SETP(id, "IN", 0.5)], (s) => { ALL_ON(s); for (const t of twins) s.set(t.id, "OUT"); });
    if (row.loads.includes("starter")) add("during START", [SETP(id, "OUT", 0.2), SETP(id, "IN", 0.2)], (s) => s.set("ignition", "START"));
    return S;
  }
  // FMS keys and knobs of each display
  const fms = /^(fms|mfd)\.(direct_to|menu|fpl|proc|clr|ent|outer|inner|fms_outer|fms_inner|joystick)$/.exec(k);
  if (fms) {
    const u = fms[1] === "fms" ? "pfd" : "mfd";
    const p = u === "pfd" ? "" : "mfd_";
    const f = fms[2];
    if (/direct_to|menu|fpl|proc/.test(f)) { add("twice", [...PUSH(id), ...PUSH(id)]); return S; }
    // on the checklist page with a file (CRG p104-105): the place, the cursor and the checks
    if (u === "mfd" && /clr|ent|outer|inner/.test(f)) chkFmsScen(add, f, id);
    if (f === "clr") {
      add("nothing open", PUSH(id));
      add("direct-to window open", PUSH(id), pr(`${p}direct_to`));
      add("menu open", PUSH(id), pr(`${p}menu`));
      if (u === "mfd") add("held: default page", [PRESS(id, ctx.P.v("av.clr_hold_s") + 0.2), REL(id)], (s) => s.turn("mfd_fms_outer", 1));
      return S;
    }
    if (f === "ent") {
      add("nothing open", PUSH(id));
      add("direct-to window, nothing typed", PUSH(id), pr(`${p}direct_to`));
      add("direct-to window, XSDR typed", [...PUSH(id), ...PUSH(id)], (s) => typeDto(s, p, "XSDR"));
      if (u === "mfd") add("MFD powered again: power-up page", PUSH(id), mfdRepower);
      return S;
    }
    if (f === "joystick") {
      add("range", [T(id, 1), T(id, -2)]);
      add("push and pan", [...PUSH(id), { do: (s) => s.move(id, [2, 1]) }, ...PUSH(id)], u === "pfd" ? (s) => goLevel(s, "pfd", ["INSET"]) : null);
      if (u === "pfd") add("inset map on: range", [T(id, 1), T(id, -2)], (s) => goLevel(s, "pfd", ["INSET"]));
      if (u === "mfd") add("traffic page", [T(id, 1), T(id, -1)], (s) => s.turn("mfd_fms_inner", 1));
      return S;
    }
    // outer/inner knobs (+ push on the inner)
    add("no window", [T(id, 1), T(id, -1), ...(pos.push ? PUSH(id) : [])]);
    add("direct-to window", [T(id, 1), T(id, -1), ...(pos.push ? PUSH(id) : [])], pr(`${p}direct_to`));
    if (u === "mfd" && pos.push) add("a page with a cursor", [...PUSH(id), T(id, 1), ...PUSH(id)], (s) => s.turn("mfd_fms_outer", 1));
    return S;
  }
  const specials = {
    crs: () => { add("CDI on GPS", [T(id, 2), ...PUSH(id)]); add("CDI on NAV2 (VOR)", [T(id, 3), T(id, -5), ...PUSH(id)], cdiTo("NAV2")); add("CDI on NAV1 (LOC)", [T(id, 2), ...PUSH(id)], cdiTo("NAV1")); },
    afcs_nav: () => { add("no source", PUSH(id)); add("CDI on NAV2 (VOR)", [...PUSH(id), ...PUSH(id)], cdiTo("NAV2")); add("CDI on NAV1 (LOC)", PUSH(id), cdiTo("NAV1")); },
    afcs_apr: () => { add("no source", PUSH(id)); add("CDI on NAV1 (ILS)", [...PUSH(id), ...PUSH(id)], cdiTo("NAV1")); add("CDI on NAV2 (VOR)", PUSH(id), cdiTo("NAV2")); },
    afcs_bc: () => { add("no source", PUSH(id)); add("CDI on NAV1 (LOC)", [...PUSH(id), ...PUSH(id)], cdiTo("NAV1")); add("CDI on NAV2 (VOR: refused)", PUSH(id), cdiTo("NAV2")); },
    afcs_vnv: () => {
      add("no profile", PUSH(id));
      add("flight plan with an altitude", [...PUSH(id), ...PUSH(id)], (s, env) => {
        const n = s.av.gdu.nav;
        n.fpl.insert(0, "XKAMR", { pos: [env.x_m, env.z_m] });
        n.fpl.setAlt(0, env.alt_ft - 500, "AT");
        n.fpl.directTo("XKAMR", [env.x_m, env.z_m]);
        run(s, 0.1, env);
      });
    },
    afcs_up: () => { add("FD off", PUSH(id)); for (const m of ["afcs_fd", "afcs_vs", "afcs_alt", "afcs_flc"]) add(`in ${m}`, [...PUSH(id), ...PUSH(id)], (s) => { if (m !== "afcs_fd") pr("afcs_fd")(s); pr(m)(s); }); },
    cws: () => { add("FD off", [PRESS(id), REL(id)]); add("AP engaged", [PRESS(id), REL(id)], pr("afcs_ap")); },
    ap_disc: () => { add("AP engaged", [PRESS(id), REL(id)], pr("afcs_ap")); add("AP off (trim interrupt)", [PRESS(id), REL(id)]); },
    afcs_ap: () => { add("engage and disconnect", [...PUSH(id), ...PUSH(id)]); },
    afcs_fd: () => { add("on and off", [...PUSH(id), ...PUSH(id)]); add("with the AP on", PUSH(id), pr("afcs_ap")); },
    afcs_hdg_mode: () => add("on and back", [...PUSH(id), ...PUSH(id)]),
    afcs_alt: () => add("on and back", [...PUSH(id), ...PUSH(id)]),
    afcs_vs: () => add("on and back", [...PUSH(id), ...PUSH(id)]),
    afcs_flc: () => add("on and back", [...PUSH(id), ...PUSH(id)]),
    ga: () => add("go-around", PUSH(id), pr("afcs_ap")),
    aud_play: () => {
      add("nothing recorded", PUSH(id));
      add("one message recorded", [...PUSH(id), ...PUSH(id)], (s, env) => record(s, env, 1));
      add("two messages recorded", [...PUSH(id), ...PUSH(id), ...PUSH(id)], (s, env) => record(s, env, 2));
    },
    aud_mkr: () => {
      add("every position", (s) => [SETP(id, s.sw[k] === "ON" ? "OFF" : "ON"), SETP(id, s.sw[k])]);
      add("during playback", [SETP(id, "ON")], (s, env) => { record(s, env, 1); pr("aud_play")(s); });
      // over the outer marker with MKR selected: the first press mutes the tone (MKR stays selected), the second deselects
      // MKR (CRG p17; review B6-B R7)
      const om = markerAt(ctx, "O");
      if (om) add("over the outer marker, tone sounding", [SETP(id, "OFF"), SETP(id, "OFF")], (s) => s.set(id, "ON"), { states: ["air"], env: { x_m: om[0], z_m: om[1] } });
    },
    aud_com1: () => add("MIC from COM2", PUSH(id), pr("aud_com2")),
    aud_com2: () => add("MIC from COM1", PUSH(id)),
    aux_jack: () => { add("plugged and unplugged", [SETP(id, "PLUGGED"), SETP(id, "EMPTY")]); add("pilot isolated", [SETP(id, "PLUGGED")], (s) => s.set("aud_pilot", "ON")); },
    stby_batt: () => {
      add("main bus on", [SETP(id, "OFF", 0.5), SETP(id, "TEST", 0.5), REL(id), SETP(id, "ARM", 0.5)]);
      add("main battery off", [SETP(id, "OFF", 0.5), SETP(id, "ARM", 0.5)], (s) => s.set("master_bat", "OFF"));
    },
    master_bat: () => add("off and on", [SETP(id, "OFF", 0.5), SETP(id, "ON", 0.5)]),
    master_alt: () => add("off and on", [SETP(id, "OFF", 1), SETP(id, "ON", 2)]),
    elt: () => {
      add("ON, RESET, AUTO", [SETP(id, "ON"), SETP(id, "RESET"), REL(id)]);
      // the impact is the step's own env (B.env.impact_g), so the judge sees AUTO start the transmission because of it
      add("AUTO, an impact, RESET", [{ do: () => {}, env: { impact_g: ctx.P.v("elt.auto_g") + 0.5 }, settle: 0.2 }, SETP(id, "RESET"), REL(id)]);
      add("AUTO, a jolt below the impact switch", [{ do: () => {}, env: { impact_g: ctx.P.v("elt.auto_g") - 0.5 }, settle: 0.2 }, SETP(id, "ON"), SETP(id, "AUTO")]);
    },
    ignition: () => add("every position", [SETP(id, "L"), SETP(id, "BOTH"), SETP(id, "R"), SETP(id, "BOTH"), SETP(id, "START", 0.5), REL(id, 0.5), SETP(id, "OFF", 1), SETP(id, "BOTH", 2)]),
    throttle: () => add("in and out", [T(id, 10), T(id, -10)]),
    mixture: () => add("lean, rich, cutoff", [T(id, -10), T(id, 10), SETP(id, 0, 1.5)]),
    fuel_selector: () => add("every tank", [SETP(id, "LEFT"), SETP(id, "RIGHT"), SETP(id, "BOTH")]),
    fuel_shutoff: () => {
      add("off and on", [SETP(id, "OFF"), SETP(id, "ON")]);
      // the selector on the left tank, emptied to its unusable fuel: ON gives no supply (review B6-B R8)
      const emptyLeft = (s) => {
        s.set("fuel_selector", "LEFT");
        const o = s.serialize();
        o.fuelL = ctx.P.v("fuel.per_tank") - ctx.P.v("fuel.usable_per_tank");
        s.restore(o);
      };
      add("off and on, the left tank selected and empty", [SETP(id, "OFF"), SETP(id, "ON")], emptyLeft);
    },
    flaps: () => add("every detent", [SETP(id, 10), SETP(id, 20), SETP(id, 30), SETP(id, 0, 6)]),
    trim: () => add("both ways", [T(id, 5), T(id, -10)]),
    yoke: () => add("pull, push, roll", [SETP(id, [0.6, -0.4]), SETP(id, [-0.5, 0.7]), SETP(id, [0, 0])]),
    pedals: () => { add("rudder and brakes", [SETP(id, [1, 0, 0]), SETP(id, [1, 0, 1]), SETP(id, [-0.5, 0.8, 0]), SETP(id, [0, 0, 0])], (s) => s.set("parking_brake", "OFF")); },
    parking_brake: () => add("off and set", (s) => [SETP(id, s.sw[k] === "SET" ? "OFF" : "SET"), SETP(id, s.sw[k])]),
    cabin_heat: () => add("pull and push", [T(id, 5), T(id, -3)]),
    cabin_air: () => { add("no heat", [T(id, 5)]); add("with heat", [T(id, 5), T(id, -3)], (s) => s.set("cabin_heat", 1)); },
    alt_static: () => add("on and off", [SETP(id, "ON"), SETP(id, "OFF")]),
    outlet_12v: () => add("plug and unplug", [SETP(id, "PLUGGED"), SETP(id, "EMPTY")]),
    display_backup: () => add("on and off", [SETP(id, "ON"), SETP(id, "OFF")]),
    chart_light: () => { add("NAV lights on", [T(id, 10), T(id, -4)], (s) => s.set("nav_lights", "ON")); add("NAV lights off", [T(id, 10)], (s) => s.set("nav_lights", "OFF")); },
    gi275_knob: () => add("baro, menu, unit", [T(id, 2), T(id, -3), ...PUSH(id), T(id, 1), T(id, -1), ...PUSH(id), T(id, 1)]),
    met_trim_a: () => metScen(add, id, id === "met_trim_a" ? "met_trim_b" : "met_trim_a"),
    met_trim_b: () => metScen(add, id, id === "met_trim_a" ? "met_trim_b" : "met_trim_a"),
  };
  specials.mfd_crs = specials.crs;
  specials.afcs_dn = specials.afcs_up;
  if (specials[id]) { specials[id](); return S; }
  // the rest by kind
  if (row.counter) { add("press and release", [PRESS(id, /ptt|hand_mic/.test(id) ? 0.2 : 0.1), REL(id, 0.2)]); return S; }
  if (row.value !== undefined) { add("select", PUSH(id)); return S; }
  if (pos && !Array.isArray(pos) && pos.encoder) { add("both ways", [T(id, 2), T(id, -3), ...(pos.push ? PUSH(id) : [])]); return S; }
  if (pos && !Array.isArray(pos) && typeof pos.min === "number") { add("both ways", [T(id, 3), T(id, -6), ...(pos.push ? PUSH(id) : [])]); return S; }
  if (Array.isArray(pos)) {
    // every position from where the state has it (not the cold default), a spring position released, then back
    add("every position", (s) => {
      const start = s.sw[k];
      const ops = [];
      for (const p of pos) if (p !== start) { ops.push(SETP(id, p)); if (row.momentary_to && row.momentary_to[p] !== undefined) ops.push(REL(id)); }
      ops.push(SETP(id, start));
      return ops;
    });
    return S;
  }
  return S;
}
// the MFD checklist page with a checklist file: the FMS keys on each field (GROUP, CHECKLIST, the items, GO TO NEXT CHECKLIST?)
function chkFmsScen(add, f, id) {
  const open = (s) => pressLabel(s, "mfd", "CHKLIST");
  const last = (s) => s.out.av.mfd.chklist.items.length - 1;
  const o = { chk: true };
  if (f === "fms_outer") {
    add("checklist page: items, CHECKLIST, GROUP and back", [T(id, -1), T(id, -1), T(id, 1), T(id, 1), T(id, 1)], open, o);
    add("checklist page: back past GROUP", [T(id, -1), T(id, -1), T(id, -1)], open, o);
    add("checklist page: past the last item", [T(id, 1), T(id, -1)], (s) => { open(s); s.turn("mfd_fms_inner", last(s)); }, o);
  }
  if (f === "fms_inner") {
    add("checklist page: the items", [T(id, 1), T(id, 1), T(id, -1), ...PUSH(id)], open, o);
    add("checklist page: the CHECKLIST field", [T(id, 1), T(id, -1)], (s) => { open(s); s.turn("mfd_fms_outer", -1); }, o);
    add("checklist page: the GROUP field", [T(id, 1), T(id, -1)], (s) => { open(s); s.turn("mfd_fms_outer", -1); s.turn("mfd_fms_outer", -1); }, o);
    add("checklist page: past the last item", [T(id, 1), T(id, 1), T(id, -1)], (s) => { open(s); s.turn(id, last(s)); }, o);
  }
  if (f === "ent") {
    // every item checked by ENT, then GO TO NEXT CHECKLIST?, then the next list (CRG p104-105 steps 6-9)
    add("checklist page: a whole list and the next", (s) => Array.from({ length: last(s) + 3 }, () => PUSH(id)).flat(), open, o);
    add("checklist page: on a checked item", PUSH(id), (s) => { open(s); pressLabel(s, "mfd", "CHECK"); s.turn("mfd_fms_inner", -1); }, o);
    add("checklist page: the CHECKLIST field", PUSH(id), (s) => { open(s); s.turn("mfd_fms_outer", -1); }, o);
    add("checklist page: the GROUP field", PUSH(id), (s) => { open(s); s.turn("mfd_fms_outer", -1); s.turn("mfd_fms_outer", -1); }, o);
  }
  if (f === "clr") {
    add("checklist page: a checked item", PUSH(id), (s) => { open(s); pressLabel(s, "mfd", "CHECK"); s.turn("mfd_fms_inner", -1); }, o);
    add("checklist page: an item not checked", PUSH(id), open, o);
    add("checklist page: GO TO NEXT CHECKLIST?", PUSH(id), (s) => { open(s); s.turn("mfd_fms_inner", last(s)); s.turn("mfd_fms_inner", 1); }, o);
  }
}
// the MFD powered off and on again (AVN BUS 2): it boots to the power-up page that asks for an acknowledgement
function mfdRepower(s, env) {
  s.set("avn_bus2", "OFF"); run(s, 1, env); s.set("avn_bus2", "ON");
  for (let t = 0; t < 30 && !(s.out.av.mfd.page && s.out.av.mfd.page.id === "power_up"); t++) run(s, 0.5, env);
}
// an ident typed in the direct-to window with the FMS knobs (inner = letter, outer = next character)
function typeDto(s, p, ident) {
  pr(`${p}direct_to`)(s);
  [...ident].forEach((c, i) => { if (i) s.turn(`${p}fms_outer`, 1); s.turn(`${p}fms_inner`, c.charCodeAt(0) - 64); });
}
// n tower calls heard on COM1 with COM1 MIC: the audio panel records them (the last blocks are played by PLAY)
function record(s, env, n) {
  for (let i = 0; i < n; i++) { s.step(0.1, { ...env, radioMessages: [{ mhz: s.out.av.radio.com1.active, t: 1, text: i ? "XSDR TOWER WIND 270 AT 8" : "XSDR TOWER RADIO CHECK" }] }); run(s, 8, env); }
}
function metScen(add, id, other) {
  add("one half alone", [SETP(id, "NOSE UP"), REL(id), SETP(id, "NOSE DN"), REL(id)]);
  add("both halves", [SETP(id, "NOSE UP"), REL(id), SETP(id, "NOSE DN"), REL(id)], (s) => s.set(other, "NOSE UP"));
  add("both halves down", [SETP(id, "NOSE DN"), REL(id)], (s) => s.set(other, "NOSE DN"));
  add("both halves with the AP on", [SETP(id, "NOSE UP")], (s) => { pr("afcs_ap")(s); s.set(other, "NOSE UP"); });
}
// the MET halves: a held position judged with the other half where the setup put it; the release lets the other go too
function metFix(row, s, op) { return op; }
void metFix;

// seen (optional Set): every softkey press is added as "unit:level:key number" (the row shown when it was pressed), so a test
// can tell that every key with a label on every row was pressed at least once
export function checkRow(row, ctx, mk, pages, seen) {
  const skm = /^(mfd_)?softkey_(\d+)$/.exec(row.id);
  const res = {};
  const vars = row.variant ? [row.variant] : VARIANTS;
  for (const state of ["cockpit", "air"]) {
    let ok = true, effect = false;
    const hows = [], fails = [];
    for (const variant of vars) {
      for (const sc of scenarios(row, ctx, pages)) {
        if (sc.states && !sc.states.includes(state)) continue;
        // a scenario with its own env (the aircraft over a marker ...) keeps it for its setup, every op and every snap
        // a scenario with a checklist file (sc.chk) gives it in the env of every step, as the page does for a subscriber
        // (site/v2/flight/main.js feedChecklists); one step first, so the page has the file before the setup presses CHKLIST
        const env = sc.env || sc.chk ? { ...ctx.ENVS[state], ...(sc.env || {}), ...(sc.chk ? { checklists: ctx.chkFile(variant) } : {}) } : ctx.ENVS[state];
        const s = mk(state, variant);
        if (sc.chk) s.step(STEP, env);
        if (sc.setup) sc.setup(s, env);
        run(s, 0.2, env);
        const ops = typeof sc.ops === "function" ? sc.ops(s) : sc.ops;
        if (!ops.length) {
          const r = judge(row, snap(s, env), snap(s, env), ctx);
          if (!r.ok) { ok = false; fails.push(`${variant} ${sc.name}: ${r.how}`); } else { effect = true; if (!hows.includes(r.how) && variant === vars[0]) hows.push(r.how); }
          continue;
        }
        for (const op of ops) {
          const A = snap(s, env);
          // an op with its own env (an impact for the ELT, the aircraft over a marker ...) runs and is snapped in it, so
          // the judge reads in B.env what the systems were given (review B6-B R6)
          const envB = op.env ? { ...env, ...op.env } : env;
          op.do(s, envB);
          run(s, op.settle ?? SETTLE[row.id] ?? 0.1, envB);
          const B = snap(s, envB);
          if (seen && skm && Number(B.sw[row.state_key]) > Number(A.sw[row.state_key])) { const u = skm[1] ? "mfd" : "pfd"; seen.add(`${u}:${A.out.av[u].level}:${skm[2]}`); }
          const r = judge(row, A, B, ctx);
          if (!r.ok) { ok = false; fails.push(`${variant} ${sc.name}: ${r.how}`); }
          if (r.effect) { effect = true; if (variant === vars[0] && !hows.includes(r.how)) hows.push(r.how); }
        }
        // a spring position left held by the scenario goes back
        for (const c of [row]) if (s.held(c.state_key)) s.release(c.id);
      }
    }
    const good = ok && effect;
    res[state] = { ok: good, how: good ? hows.slice(0, 4).join("; ") : (fails.slice(0, 3).join("; ") || "no step changed anything the crew can see") };
  }
  return res;
}

export function checkAll(ctx = loadCtx(), only = null, seen = null) {
  const mk = maker(ctx);
  const pages = mfdPages(mk);
  const out = {};
  for (const row of [...ctx.rows].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))) {
    if (only && !only.includes(row.id)) continue;
    const r = checkRow(row, ctx, mk, pages, seen);
    out[row.id] = {
      variants: row.variant ? [row.variant] : VARIANTS.slice(),
      operable: row.type !== "display",
      ...(row.type === "display" ? { why: displayWhy(row) } : {}),
      cockpit: r.cockpit, air: r.air,
    };
  }
  return out;
}

export function render(res) {
  return JSON.stringify({ about: "Every cockpit control operated through sim/systems.js and judged against its function (tools/flight/controls_check.mjs, decision ق69). cockpit = on the ramp, power on, engine running; air = in cruise at 3000 ft, engine running, avionics on. Both panel variants where the row exists. Generated: do not edit.", controls: res }, null, 1) + "\n";
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1]);
if (isMain) {
  const check = process.argv.includes("--check");
  const only = process.argv.filter((a) => a.startsWith("--only=")).flatMap((a) => a.slice(7).split(","));
  const res = checkAll(loadCtx(), only.length ? only : null);
  const bad = Object.entries(res).filter(([, r]) => !r.cockpit.ok || !r.air.ok);
  for (const [id, r] of bad) console.log(`NOT OK ${id}\n  cockpit: ${r.cockpit.ok ? "ok" : r.cockpit.how}\n  air: ${r.air.ok ? "ok" : r.air.how}`);
  const text = render(res);
  if (only.length) { console.log(text); process.exit(bad.length ? 1 : 0); }
  if (check) {
    const cur = fs.existsSync(ROOT + OUT_FILE) ? fs.readFileSync(ROOT + OUT_FILE, "utf8") : "";
    if (cur !== text) { console.log(`${OUT_FILE}: stale (run node tools/flight/controls_check.mjs)`); process.exit(1); }
    console.log(`${OUT_FILE}: up to date (${Object.keys(res).length} controls, ${bad.length} not ok)`);
    process.exit(bad.length ? 1 : 0);
  }
  fs.writeFileSync(ROOT + OUT_FILE, text);
  console.log(`wrote ${OUT_FILE}: ${Object.keys(res).length} controls, ${bad.length} not ok`);
  process.exit(0);
}
