// The expected effect of every cockpit control (step B6, decision ق69): one judge shared by the pure-Node check
// (tools/flight/controls_check.mjs, tests/sim/controls_check.test.mjs) and the browser test (tests/flight_cockpit_test.js).
//
//   snap(sys, env)           -> { sw, held, env, out }: a plain JSON picture of the systems (out without events/sounds)
//   SNAP_SRC                 the same function as source text, for page.evaluate in the browser
//   judge(row, A, B, ctx)    -> { ok, effect, how }: A and B are snaps before and after operating row. The operation is read
//                            from the change of the row's own switch (sw): a press (counter), a knob push (sw[k + ".push"]),
//                            encoder clicks, a new position, a continuous value or new axes; a release when only held went.
//                            ok: what the row's function says happened, given the state A was in (the right sw key, the right
//                            out / out.av field, the bus or breaker consequence). effect: something the crew can see or hear
//                            changed because of it (false: the real unit does nothing in this state, e.g. a blank softkey,
//                            the CRS knob on GPS without OBS, the PLAY key with nothing recorded); how: one line saying which.
//   ctx = { rows, AV, P, lightLevels, indicatedAirspeed }: the controls, data/avionics.json, the params, and the two pure
//   functions of site/v2/flight (lights.js, modes.js) the page itself uses for the cockpit lights and the airspeed.
// The MFD checklist page (CHKLIST, its softkeys and the FMS keys on it; CRG p104-105 and p149, decisions ق62/ق64/ق73) is judged on
// out.av.mfd.chklist: with no checklist file CHKLIST is dim and does nothing; with one, every key's own change of the page's place,
// checks and cursor (judgeChk, judgeChkFms).

import { KT, RHO0 } from "../../sim/atmosphere.js";   // unit conversion and ISA sea-level density, written once (ق98)

export function snap(sys, env) {
  const out = JSON.parse(JSON.stringify(sys.out, (k, v) => (k === "events" || k === "sounds" ? undefined : v)));
  const held = {};
  for (const c of sys.controls) if (c.state_key && !held[c.state_key] && sys.held(c.state_key)) held[c.state_key] = true;
  return { sw: JSON.parse(JSON.stringify(sys.sw)), held, env: env ? JSON.parse(JSON.stringify(env)) : null, out };
}
export const SNAP_SRC = snap.toString();

const num = (x, d = 0) => (Number.isFinite(Number(x)) && x !== null && x !== "" ? Number(x) : d);
const mod = (a, n) => ((a % n) + n) % n;
const near = (a, b, e = 1e-6) => Math.abs(num(a) - num(b)) <= e;
const J = (x) => JSON.stringify(x);
const f2 = (x) => (Number.isFinite(Number(x)) ? Number(x).toFixed(2) : String(x));
const f3 = (x) => (Number.isFinite(Number(x)) ? Number(x).toFixed(3) : String(x));
const wrap360 = (x) => 1 + mod(Math.round(x) - 1, 360);
const R = (ok, how, effect = true) => ({ ok: !!ok, effect: !!ok && !!effect, how: String(how) });
const NONE = (how) => R(true, how, false);
const FAIL = (how) => R(false, how);
const av = (S) => (S && S.out && S.out.av) || {};
const unitOf = (row) => (row.unit === "mfd" ? "mfd" : "pfd");
const BUS_V = { ess: "essV", avn1: "avn1V", avn2: "avn2V", bus1: "mainV", bus2: "mainV", xfeed: "mainV" };
const SPRING = { ON: true };

// the mode-ish part of a display unit (no clock, no moving numbers): what a key or knob on that unit can change
export function modeSig(S, u) {
  const d = av(S)[u];
  if (!d) return "";
  const pick = (o, ks) => (o ? Object.fromEntries(ks.filter((k) => k in o).map((k) => [k, o[k]])) : null);
  const base = {
    phase: d.phase, shows: d.shows, level: d.level, keys: (d.softkeys || []).map((k) => `${k.label}|${k.on}|${k.enabled}`),
    window: d.window ? { ...d.window, list: undefined, legs: undefined, rows: undefined } : null, menu: d.menu, confirm: d.confirm, cursor: d.cursor,
  };
  if (u === "pfd") Object.assign(base, {
    inset: pick(d.inset, ["on", "dcltr", "traffic", "topo", "terrain", "range_nm", "pan", "pointer"]), hsi: d.hsi,
    brg1: d.brg1 && d.brg1.src, brg2: d.brg2 && d.brg2.src, wind: pick(d.wind, ["on", "opt"]), dme: pick(d.dmeWin, ["on", "src"]),
    alt: [d.altUnit, d.altMeters, d.baroUnit, d.stdBaro], cdi: d.cdi && d.cdi.source, obs: d.obs, mins: d.minimums && d.minimums.mode,
    timer: pick(d.timer, ["dir", "run", "cmd"]), refs: d.refs, alerts: d.alerts && [d.alerts.ack, (d.alerts.list || []).length], baro: d.baro, navCrs: d.navCrs,
    eis: d.eis ? pick(d.eis, ["page", "cylSel", "assist"]) : null, xpdr: av(S).xpdr ? pick(av(S).xpdr, ["mode", "setMode", "code", "entry"]) : null,
  });
  else {
    // the page's own state is under out.av.mfd.page (sim/avionics.js pageView): status, trip, traffic, terrain, users, catalog
    const pg = d.page || {};
    Object.assign(base, {
      page: pg.id, map: d.map ? pick(d.map, ["range_nm", "pan", "pointer", "dcltr", "topo", "terrain", "traffic", "profile", "airways", "orient"]) : null,
      engine: d.engine ? pick(d.engine, ["page", "cylSel", "assist"]) : null, fpl: d.fpl ? [d.fpl.legs && d.fpl.legs.length, d.fpl.active, d.fpl.dto] : null,
      dto: d.dto, proc: d.proc, users: (d.users || []).map((x) => x.ident), info: pg.info ? pg.info.cursor || pg.info.ident : null,
      status: pg.status ? pick(pg.status, ["db", "lru"]) : null, trip: pg.trip ? pick(pg.trip, ["mode", "sub", "from", "to", "leg", "cursor"]) : null,
      traffic: pg.traffic ? pick(pg.traffic, ["tis", "tnaMute", "rings_nm"]) : null, terrainView: pg.terrain ? pg.terrain.view : null, catalog: pg.catalog || null,
      // the checklist page's place, cursor and checks (sim/avionics.js chkView)
      chk: d.chklist ? { ...pick(d.chklist, ["available", "field", "group", "list", "item", "goNext", "finished", "canReturn", "ret"]), checked: (d.chklist.items || []).map((x) => !!x.checked) } : null,
    });
  }
  return J(base);
}

// a load is "working" (what the crew sees of it), for the breaker consequences (tests/sim/breaker_loads.test.mjs has the same list)
function conseq(ctx) {
  const L = (S) => ctx.lightLevels(S.sw, S.out);
  return {
    pfd: (S) => av(S).pfd.phase !== "off", mfd: (S) => av(S).mfd.phase !== "off",
    com1: (S) => !!av(S).radio.com1.powered, com2: (S) => !!av(S).radio.com2.powered,
    nav1: (S) => !!av(S).radio.nav1.powered, nav2: (S) => !!av(S).radio.nav2.powered,
    xpdr: (S) => av(S).xpdr.mode !== "OFF", audio: (S) => !!av(S).audio.powered,
    ap: (S) => av(S).ap.unavailable_why !== "power", adc: (S) => !!S.out.pwr.adc, ahrs: (S) => !!S.out.pwr.ahrs,
    dme: (S) => !!(av(S).nav.dme && av(S).nav.dme.powered), gps: (S) => av(S).nav.gps != null,
    eng: (S) => !!S.out.eis.valid, ess_volts: (S) => S.out.eis.essV > 0, main_volts: (S) => S.out.eis.mainV > 0,
    stby_ind_lts: (S) => L(S).stby > 0, panel_lts: (S) => L(S).panel > 0 || L(S).ped > 0, map_lts: (S) => L(S).chart > 0,
    fuel_pump: (S) => !!S.out.pwr.fuelPump, beacon: (S) => !!S.out.pwr.lights.beacon, land: (S) => !!S.out.pwr.lights.land,
    taxi: (S) => !!S.out.pwr.lights.taxi, nav_lts: (S) => !!S.out.pwr.lights.nav, strobe: (S) => !!S.out.pwr.lights.strobe,
    pitot_heat: (S) => !!S.out.pwr.pitotHeat, flaps: (S) => !!S.out.pwr.flapsMotor,
    avn1: (S) => S.out.elec.avn1V > 0, avn2: (S) => S.out.elec.avn2V > 0, alt_field: (S) => !!S.out.elec.altOnline,
    starter: (S) => !!S.out.pwr.starter, elt_warn: (S) => !!S.out.lamps.elt,
  };
}

// ---- the operation, from the row's own switch ----
export function opOf(row, A, B) {
  const k = row.state_key;
  const pos = row.positions;
  const a = A.sw[k], b = B.sw[k];
  const op = { k, held: !!(B.held && B.held[k]), wasHeld: !!(A.held && A.held[k]) };
  if (pos && !Array.isArray(pos) && pos.push) op.pushes = num(B.sw[k + ".push"]) - num(A.sw[k + ".push"]);
  if (row.counter) op.presses = num(b) - num(a);
  else if (pos && !Array.isArray(pos) && pos.encoder) op.clicks = num(b) - num(a);
  else if (pos && !Array.isArray(pos) && Array.isArray(pos.axes)) { op.axes = Array.isArray(b) ? b : []; op.axesFrom = Array.isArray(a) ? a : []; }
  else if (pos && !Array.isArray(pos) && typeof pos.min === "number") op.dv = num(b) - num(a);
  else if (Array.isArray(pos)) { op.from = a; op.to = b; }
  op.release = op.wasHeld && !op.held && !op.presses && !op.pushes;
  op.kind = op.presses > 0 ? "press" : op.pushes > 0 ? "push" : op.clicks ? "turn" : op.dv ? "set" : op.axes && J(op.axes) !== J(op.axesFrom) ? "axes"
    : op.from !== undefined && op.from !== op.to ? "move" : op.release ? "release" : row.value !== undefined && a !== row.value && b === row.value ? "select" : "none";
  return op;
}

// ---- softkeys ----
function skAction(ctx, u, S, i) {
  const d = av(S)[u];
  const lvl = d && d.level;
  const row = lvl && ctx.AV.softkeys[u] && ctx.AV.softkeys[u][lvl];
  const k = Array.isArray(row) ? row[i] : null;
  if (!k) return null;
  // a key whose label changes with the state and, with it, its action (CHECK -> UNCHECK on a checked item, CRG p149)
  const shown = ((d.softkeys || [])[i] || {}).label;
  const alt = (k.label_alt || []).find((x) => x.label === shown && x.action);
  return alt ? alt.action : k.action;
}
// the PFD settings DFLTS restores: data/avionics.json "pfd:dflts" (CRG p143; our default set: wind off, bearings off, 360 HSI,
// feet, inches)
const PFD_DEFAULTS = { hsi: "360", brg1: "off", brg2: "off", wind: false, altMeters: false, baroUnit: "IN" };
const pfdSet = (S) => { const p = av(S).pfd; return { hsi: p.hsi, brg1: p.brg1 && p.brg1.src, brg2: p.brg2 && p.brg2.src, wind: !!(p.wind && p.wind.on), altMeters: !!p.altMeters, baroUnit: p.baroUnit }; };
function judgeSoftkey(row, A, B, ctx, op) {
  const u = row.id.startsWith("mfd_") ? "mfd" : "pfd";
  const i = Number(/softkey_(\d+)$/.exec(row.id)[1]) - 1;
  if (op.kind === "release" || op.kind === "none") return NONE("released: nothing more");
  const a = av(A), b = av(B);
  if (!A.out.pwr[u]) return modeSig(A, u) === modeSig(B, u) ? NONE(`${u.toUpperCase()} off: the key does nothing`) : FAIL("acted without power");
  const key = (a[u].softkeys || [])[i] || {};
  const lvl = a[u].level;
  const act = skAction(ctx, u, A, i);
  const same = modeSig(A, u) === modeSig(B, u) && J(a.xpdr) === J(b.xpdr);
  if (key.label && act && (act === "goto:CHKLIST" || act.startsWith("chk:"))) return judgeChk(`${key.label} at ${lvl}`, act, key, A, B, ctx, same);
  if (!key.label || !key.enabled || !act) return same ? NONE(`blank or disabled at ${lvl}: nothing (as the unit)`) : FAIL(`blank key ${row.id} at ${lvl} changed the unit`);
  const L = `${key.label} at ${lvl}`;
  const [verb, x, y] = act.split(":");
  const eng = (S) => (u === "mfd" ? av(S).mfd.engine : av(S).pfd.eis) || {};
  const flip = (get, what) => (J(get(A)) !== J(get(B)) ? R(true, `${L}: ${what} ${J(get(A))} -> ${J(get(B))}`) : FAIL(`${L}: ${what} stayed ${J(get(A))}`));
  switch (verb) {
    case "goto": return b[u].level === x ? R(true, `${L}: softkey row ${lvl} -> ${x}`) : FAIL(`${L}: row ${b[u].level}, not ${x}`);
    case "back": return b[u].level !== lvl ? R(true, `${L}: back to row ${b[u].level}`) : FAIL(`${L}: still on ${lvl}`);
    case "alerts": return flip((S) => [av(S).pfd.window && av(S).pfd.window.kind, av(S).pfd.alerts && av(S).pfd.alerts.ack], "alerts window/ack");
    case "baro": if (x === "std") {   // STD BARO: the altimeter on av.std_baro_inhg, the value read from B (review B6-B R13)
        const std = ctx.P.v("av.std_baro_inhg"), got = av(B).nav && av(B).nav.baro_inhg;
        return b.pfd.baro && b.pfd.baro.std && near(got, std, 1e-6) ? R(true, `${L}: baro STD (${got} in)`, !(a.pfd.baro && a.pfd.baro.std)) : FAIL(`${L}: STD ${b.pfd.baro && b.pfd.baro.std}, baro ${got} in (want ${std})`);
      }
      return b.pfd.baroUnit === y.toUpperCase() ? R(true, `${L}: baro unit ${b.pfd.baroUnit}`, a.pfd.baroUnit !== b.pfd.baroUnit) : FAIL(`${L}: unit ${b.pfd.baroUnit}`);
    case "cycle": {
      const get = { brg1: (S) => av(S).pfd.brg1.src, brg2: (S) => av(S).pfd.brg2.src, cdi: (S) => av(S).pfd.cdi.source, inset_dcltr: (S) => av(S).pfd.inset.dcltr,
        inset_traffic: (S) => av(S).pfd.inset.traffic, map_airways: (S) => av(S).mfd.map.airways, map_dcltr: (S) => av(S).mfd.map.dcltr }[x];
      return get ? flip(get, x) : FAIL(`${L}: unknown cycle ${x}`);
    }
    case "eis": return x === "assist" ? flip((S) => eng(S).assist && eng(S).assist.on, "lean assist") : flip((S) => eng(S).cylSel, "selected cylinder");
    case "eng": {
      if (x === "rst_fuel") return num(eng(B).galUsed) < num(eng(A).galUsed) || num(eng(B).galUsed) === 0 ? R(true, `${L}: fuel used ${f3(eng(A).galUsed)} -> ${f3(eng(B).galUsed)} gal`, num(eng(A).galUsed) >= 0.0005) : FAIL(`${L}: fuel used not reset`);
      const dg = num(eng(B).galRem) - num(eng(A).galRem);
      if (/^[+-]\d+$/.test(y) && Math.abs(dg) < 0.01) return NONE(`${L}: fuel remaining already at its limit (${f2(eng(B).galRem)} gal)`);
      if (/^[+-]\d+$/.test(y)) return Math.abs(dg - Number(y)) < 0.05 || (Math.sign(dg) === Math.sign(Number(y)) && Math.abs(dg) > 0) ? R(true, `${L}: fuel remaining ${f2(eng(A).galRem)} -> ${f2(eng(B).galRem)} gal`) : FAIL(`${L}: fuel remaining moved ${f2(dg)}`);
      return Math.abs(dg) > 0.01 ? R(true, `${L}: fuel remaining set to ${f2(eng(B).galRem)} gal`) : NONE(`${L}: already ${f2(eng(B).galRem)} gal`);
    }
    case "hsi": return b.pfd.hsi === (x === "arc" ? "arc" : "360") ? R(true, `${L}: HSI ${b.pfd.hsi}`, a.pfd.hsi !== b.pfd.hsi) : FAIL(`${L}: HSI ${b.pfd.hsi}`);
    case "inset": return !b.pfd.inset.on && b.pfd.level !== lvl ? R(true, `${L}: inset map off, row ${b.pfd.level}`) : FAIL(`${L}: inset ${b.pfd.inset.on}`);
    case "pfd": {   // DFLTS (review B6-B R5): every setting of the default set, read from B, not "something changed"
      const got = pfdSet(B), was = pfdSet(A);
      const off = Object.keys(PFD_DEFAULTS).filter((f) => got[f] !== PFD_DEFAULTS[f]);
      if (off.length) return FAIL(`${L}: not the default ${off.map((f) => `${f} ${got[f]} (want ${PFD_DEFAULTS[f]})`).join(", ")}`);
      const back = Object.keys(PFD_DEFAULTS).filter((f) => was[f] !== got[f]);
      return back.length ? R(true, `${L}: PFD settings to defaults (${back.map((f) => `${f} ${was[f]} -> ${got[f]}`).join(", ")})`) : NONE(`${L}: the PFD settings were already the defaults`);
    }
    case "toggle": {
      const get = { alt_meters: (S) => av(S).pfd.altMeters, dme_info: (S) => av(S).pfd.dmeWin.on, inset_terrain: (S) => av(S).pfd.inset.terrain, inset_topo: (S) => av(S).pfd.inset.topo,
        map_profile: (S) => av(S).mfd.map.profile, map_terrain: (S) => av(S).mfd.map.terrain, map_topo: (S) => av(S).mfd.map.topo, map_traffic: (S) => av(S).mfd.map.traffic,
        obs: (S) => av(S).pfd.obs.on }[x];
      if (get) return flip(get, x);
      return modeSig(A, u) !== modeSig(B, u) ? R(true, `${L}: ${x} toggled`) : FAIL(`${L}: ${x} did nothing`);
    }
    case "wind": return x === "off" ? (!b.pfd.wind.on ? R(true, `${L}: wind window off`, a.pfd.wind.on) : FAIL(`${L}: wind still on`))
      : (b.pfd.wind.on && String(b.pfd.wind.opt) === y ? R(true, `${L}: wind option ${y}`) : FAIL(`${L}: wind ${J(b.pfd.wind.on)} opt ${b.pfd.wind.opt}`));
    case "window": {
      const kind = (S) => (av(S).pfd.window ? av(S).pfd.window.kind : null);
      return kind(A) !== kind(B) ? R(true, `${L}: window ${kind(A)} -> ${kind(B)}`) : FAIL(`${L}: window stayed ${kind(A)}`);
    }
    case "xpdr": {
      if (x === "mode") return b.xpdr.setMode === y || b.xpdr.mode === y ? R(true, `${L}: transponder ${a.xpdr.mode} -> ${b.xpdr.mode}`, a.xpdr.setMode !== b.xpdr.setMode) : FAIL(`${L}: mode ${b.xpdr.mode}`);
      if (x === "ident") return num(b.xpdr.ident_s) > 0 ? R(true, `${L}: IDENT sent (${f2(b.xpdr.ident_s)} s)`) : FAIL(`${L}: no ident`);
      if (x === "vfr") {   // av.vfr_code; pressed on the VFR code it brings back the code before (CRG p15; review B6-B R13)
        const VFR = String(ctx.P.v("av.vfr_code"));
        if (a.xpdr.code !== VFR) return b.xpdr.code === VFR && b.xpdr.prev === a.xpdr.code ? R(true, `${L}: code ${a.xpdr.code} -> ${VFR} (VFR), ${a.xpdr.code} kept for the next press`) : FAIL(`${L}: code ${b.xpdr.code}, kept ${b.xpdr.prev} (want ${VFR}, kept ${a.xpdr.code})`);
        if (a.xpdr.prev) return b.xpdr.code === a.xpdr.prev ? R(true, `${L}: on the VFR code: back to the code before, ${a.xpdr.prev}`) : FAIL(`${L}: code ${b.xpdr.code}, want the code before ${a.xpdr.prev}`);
        return J(a.xpdr) === J(b.xpdr) ? NONE(`${L}: already the VFR code ${VFR}, no code before it to bring back`) : FAIL(`${L}: changed ${J(a.xpdr)} -> ${J(b.xpdr)}`);
      }
      if (x === "bksp" && !a.xpdr.entry) return J(a.xpdr) === J(b.xpdr) ? NONE(`${L}: no digit typed yet, nothing to erase`) : FAIL(`${L}: changed the code with nothing typed`);
      return J([a.xpdr.entry, a.xpdr.code]) !== J([b.xpdr.entry, b.xpdr.code]) ? R(true, `${L}: code entry ${J(a.xpdr.entry)} -> ${J(b.xpdr.entry)}`) : FAIL(`${L}: entry unchanged`);
    }
    // ---- the MFD page rows: each key's own field of out.av.mfd.page (sim/avionics.js pageView)
    case "tis": case "terrain": case "trip": {
      const pg = (S) => av(S).mfd.page || {};
      const [what, get, want] = verb === "tis" ? ["TIS", (S) => (pg(S).traffic || {}).tis, x]
        : verb === "terrain" ? ["terrain view", (S) => (pg(S).terrain || {}).view, y]
        : x === "auto" || x === "manual" ? ["trip planning mode", (S) => (pg(S).trip || {}).mode, x.toUpperCase()] : ["trip planning by", (S) => (pg(S).trip || {}).sub, x];
      if (get(B) !== want) return FAIL(`${L}: ${what} ${J(get(B))}, want ${want}`);
      return get(A) === want ? NONE(`${L}: ${what} already ${want}`) : R(true, `${L}: ${what} ${get(A)} -> ${get(B)}`);
    }
    case "status": {
      const lru = (S) => ((av(S).mfd.page || {}).status || {}).lru;
      return x === "lru" && lru(B) && lru(B) !== lru(A) ? R(true, `${L}: unit shown ${lru(A)} -> ${lru(B)}`) : FAIL(`${L}: unit shown stayed ${J(lru(B))}`);
    }
    case "user_wpt": {
      const ids = (S) => (av(S).mfd.users || []).map((w) => w.ident);
      const shown = ((a.mfd.page || {}).info || {}).ident;
      if (x === "new") {
        const added = ids(B).filter((i) => !ids(A).includes(i));
        if (added.length === 1 && ((b.mfd.page || {}).info || {}).ident === added[0]) return R(true, `${L}: user waypoint ${added[0]} made at the aircraft's position`);
        return !added.length && b.mfd.notice ? R(true, `${L}: refused, notice ${b.mfd.notice.code}`) : FAIL(`${L}: no user waypoint made (${J(ids(B))})`);
      }
      if (!shown || !ids(A).includes(shown)) return modeSig(A, u) === modeSig(B, u) ? NONE(`${L}: no user waypoint on the page, nothing to delete`) : FAIL(`${L}: acted with no waypoint`);
      return b.mfd.confirm && /DELETE/.test(b.mfd.confirm.prompt) && b.mfd.confirm.prompt.includes(shown) ? R(true, `${L}: asks «${b.mfd.confirm.prompt}»`) : FAIL(`${L}: no delete question (${J(b.mfd.confirm)})`);
    }
    case "page": return (b.mfd.page || {}).id !== (a.mfd.page || {}).id ? R(true, `${L}: back to page ${b.mfd.page.id}`) : FAIL(`${L}: page stayed ${a.mfd.page.id}`);
    case "powerup": return (a.mfd.page || {}).id === "power_up" && (b.mfd.page || {}).id !== "power_up" ? R(true, `${L}: power-up page accepted, page ${b.mfd.page.id}`) : FAIL(`${L}: page ${J((b.mfd.page || {}).id)}`);
    // ---- the flight plan rows (FPL_ACTIVE, FPL_CATALOG): a question to confirm, the catalog editor, or a notice
    case "fpl": {
      const cat = (S) => (av(S).mfd.page || {}).catalog || {};
      const stored = (S) => (cat(S).plans || []).filter(Boolean).length;
      const legsN = (S) => ((av(S).mfd.fpl || {}).legs || []).length;
      const asked = !a.mfd.confirm && b.mfd.confirm ? b.mfd.confirm.prompt : null;
      const none = (why) => (modeSig(A, u) === modeSig(B, u) ? NONE(`${L}: ${why}`) : FAIL(`${L}: acted with ${why}`));
      const wk = (d) => (d.window ? d.window.kind : null);
      switch (x) {
        case "activate_leg": return !legsN(A) ? none("no flight plan, no leg to activate") : asked ? R(true, `${L}: asks «${asked}»`) : FAIL(`${L}: no question with a plan loaded`);
        case "ld_airway": return !legsN(A) ? none("no flight plan, no leg to load an airway at") : wk(b.mfd) === "airway" ? R(true, `${L}: airway window at ${b.mfd.window.entry}`) : b.mfd.notice ? R(true, `${L}: notice ${b.mfd.notice.code}`) : FAIL(`${L}: no airway window`);
        case "ld_wpt": return legsN(B) === legsN(A) + 1 && (av(B).mfd.users || []).length === (av(A).mfd.users || []).length + 1 ? R(true, `${L}: a user waypoint at the pointer, put in the plan`) : FAIL(`${L}: plan ${legsN(A)} -> ${legsN(B)} legs`);
        case "new": return (cat(B).plans || []).length > (cat(A).plans || []).length && cat(B).edit ? R(true, `${L}: a new empty plan in the catalog, open to edit`) : FAIL(`${L}: catalog ${J(cat(B))}`);
        case "cat_activate": case "cat_invert": case "cat_copy": case "cat_delete": return !stored(A) ? none("no stored plan selected") : asked ? R(true, `${L}: asks «${asked}»`) : FAIL(`${L}: no question with a stored plan`);
        case "cat_edit": return !stored(A) ? none("no stored plan selected") : cat(B).edit && !cat(A).edit ? R(true, `${L}: the stored plan open to edit`) : FAIL(`${L}: not open to edit`);
        case "import": case "export": return b.mfd.notice && b.mfd.notice.code ? R(true, `${L}: notice ${b.mfd.notice.code} (the trainer has no data card)`) : FAIL(`${L}: no notice`);
        default: return FAIL(`${L}: no rule for ${act}`);
      }
    }
    default: return FAIL(`${L}: no rule for ${act}`);
  }
}

// ---- the MFD checklist page (CRG p104-105, p149; sim/avionics.js chkKey/doChk; decisions ق62, ق64, ق73) ----
const CHKV = (S) => (av(S).mfd && av(S).mfd.chklist) || { available: false };
const chkPage = (ctx) => (ctx.AV.pages.mfd.checklist_page || {}).id || "checklist";
const onChk = (S, ctx) => ((av(S).mfd && av(S).mfd.page) || {}).id === chkPage(ctx);
const checks = (K) => (K.items || []).map((x) => !!x.checked);
const listId = (K, g = K.group, l = K.list) => ((K.groups[g] || {}).listIds || [])[l];
const place = (K) => (K.available ? `${(K.groups[K.group] || {}).id}/${listId(K)} ${K.field === "items" ? (K.goNext ? "GO TO NEXT" : `item ${K.item + 1}`) : K.field}` : "no file");
const samePlace = (P, Q) => P.group === Q.group && P.list === Q.list && P.item === Q.item;
// whether a checklist key is lit: CHKLIST and the keys that act on a list need a checklist file (CRG p104: without a valid file
// CHKLIST is not available, ق62); RETURN needs a place pinned by EMERGCY; EXIT always works
function chkLit(act, K) {
  if (act === "chk:exit") return true;
  if (act === "chk:return") return !!K.canReturn;
  return !!K.available;
}
function judgeChk(L, act, key, A, B, ctx, same) {
  const KA = CHKV(A), KB = CHKV(B), pa = av(A).mfd, pb = av(B).mfd;
  const lit = chkLit(act, KA);
  if (!!key.enabled !== lit) return FAIL(`${L}: ${key.enabled ? "lit" : "dim"} with ${KA.available ? "a checklist file" : "no checklist file"}${act === "chk:return" ? `, return place ${J(KA.ret)}` : ""} (want ${lit ? "lit" : "dim"})`);
  if (!key.enabled) {
    if (!same) return FAIL(`${L}: dim, but the unit changed`);
    return NONE(act === "goto:CHKLIST" ? `${L}: no checklist file, CHKLIST is dim and does nothing (CRG p104, ق62)`
      : act === "chk:return" ? `${L}: dim, no place pinned by EMERGCY to return to` : `${L}: dim, no checklist file`);
  }
  const n = (KA.items || []).length, i = KA.item;
  switch (act) {
    case "goto:CHKLIST":
      if (!onChk(B, ctx) || pb.level !== "CHKLIST") return FAIL(`${L}: page ${(pb.page || {}).id}, row ${pb.level} (want ${chkPage(ctx)}, row CHKLIST)`);
      // the page opens on the current item of the current list (checklist_page.cursor_start)
      if (KB.field !== "items" || KB.goNext || !samePlace(KA, KB)) return FAIL(`${L}: opened on ${place(KB)} (want the current item, ${place({ ...KA, field: "items", goNext: false })})`);
      return R(true, `${L}: checklist page, cursor on ${place(KB)}`);
    case "chk:check": case "chk:uncheck": {
      const on = act === "chk:check";
      if (!onChk(A, ctx) || !n) return FAIL(`${L}: pressed off the checklist page or on an empty list`);
      if (KB.group !== KA.group || KB.list !== KA.list) return FAIL(`${L}: the list changed, ${place(KA)} -> ${place(KB)}`);
      const want = checks(KA).map((c, j) => (j === i ? on : c));
      if (J(checks(KB)) !== J(want)) return FAIL(`${L}: checks ${J(checks(KB))} (want item ${i + 1} ${on ? "checked" : "unchecked"}, the others kept: ${J(want)})`);
      // CHECK selects the next item (CRG p104 step 6; on the last one the cursor stays); UNCHECK leaves the cursor where it is
      const next = on ? Math.min(i + 1, n - 1) : i;
      if (KB.item !== next || KB.field !== "items" || KB.goNext) return FAIL(`${L}: cursor on ${place(KB)} (want item ${next + 1})`);
      if (KB.finished !== want.every(Boolean)) return FAIL(`${L}: finished ${KB.finished} with ${want.filter(Boolean).length}/${n} checked`);
      return R(true, `${L}: item ${i + 1} of ${listId(KA)} ${on ? "checked" : "unchecked"}, cursor on item ${next + 1}${KB.finished ? ", *Checklist Finished*" : ""}`);
    }
    case "chk:emergency": {
      const ge = KA.groups.findIndex((g) => g.emergency);
      if (ge < 0) return pb.notice ? R(true, `${L}: no emergency group, notice ${pb.notice.code}`) : FAIL(`${L}: no emergency group and no notice`);
      if (KB.group !== ge || KB.list !== 0 || KB.item !== 0 || KB.field !== "list" || KB.goNext) return FAIL(`${L}: on ${place(KB)} (want the first emergency list, cursor on the CHECKLIST field)`);
      // from a normal list, its place is pinned for RETURN (CRG p149)
      const fromNormal = !(KA.groups[KA.group] || {}).emergency;
      if (fromNormal && !(KB.canReturn && KB.ret && samePlace(KB.ret, KA))) return FAIL(`${L}: return place ${J(KB.ret)} (want ${J({ group: KA.group, list: KA.list, item: KA.item })})`);
      if (!fromNormal && J(KB.ret) !== J(KA.ret)) return FAIL(`${L}: from an emergency list the return place changed ${J(KA.ret)} -> ${J(KB.ret)}`);
      return R(true, `${L}: emergency group, ${place(KB)}${fromNormal ? `, RETURN to ${place(KA)}` : ""}`, !same);
    }
    case "chk:return":
      if (!KA.ret || !samePlace(KB, KA.ret) || KB.field !== "items" || KB.goNext || KB.canReturn) return FAIL(`${L}: on ${place(KB)}, return ${J(KB.ret)} (want ${J(KA.ret)}, the return place used up)`);
      return R(true, `${L}: back from the emergency list to ${place(KB)}`);
    case "chk:exit": {
      const to = KA.exitTo;
      if (((pb.page || {}).id) !== to || pb.level === "CHKLIST") return FAIL(`${L}: page ${(pb.page || {}).id}, row ${pb.level} (want ${to} with its own row)`);
      // the place and the checks are kept for the next time the page opens
      if (KA.available && (!samePlace(KA, KB) || J(checks(KA)) !== J(checks(KB)))) return FAIL(`${L}: the checklist place or checks changed on EXIT`);
      return R(true, `${L}: back to page ${to}`);
    }
    default: return FAIL(`${L}: no rule for ${act}`);
  }
}
// the FMS knobs, ENT and CLR on the checklist page with a file (CRG p104-105): the large knob moves between the GROUP and
// CHECKLIST fields and the items, the small one changes the choice, either scrolls the items and passes the last one to GO TO
// NEXT CHECKLIST?; ENT accepts the list, checks the selected item (or moves on from a checked one) and opens the next list from
// GO TO NEXT; CLR unchecks the selected item or backs off GO TO NEXT. Without a file the page is any page (the generic rules)
function judgeChkFms(k, op, A, B, ctx) {
  const KA = CHKV(A), KB = CHKV(B);
  const n = (KA.items || []).length, i = KA.item, c = op.clicks;
  const ga = KA.groups.length, la = ((KA.groups[KA.group] || {}).lists || []).length;
  // where the cursor must be after the key, and the checks of the list (kept, unless the key checks an item; another list has its own)
  const at = (want, what, wantChecks = checks(KA)) => {
    const ck = KB.group !== KA.group || KB.list !== KA.list || J(checks(KB)) === J(wantChecks);
    const ok = KB.available && KB.field === want.field && KB.group === want.group && KB.list === want.list && KB.item === want.item && !!KB.goNext === !!want.goNext && ck;
    return ok ? R(true, `MFD ${what}: ${place(KA)} -> ${place(KB)}`, !samePlace(KA, KB) || KA.field !== KB.field || !!KA.goNext !== !!KB.goNext || J(checks(KA)) !== J(checks(KB)))
      : FAIL(`MFD ${what}: ${place(KB)} checks ${J(checks(KB))} (want ${place({ ...KA, ...want })} checks ${J(wantChecks)})`);
  };
  const here = { field: KA.field, group: KA.group, list: KA.list, item: i, goNext: KA.goNext };
  const inner = /inner/.test(k);
  if (/outer|inner/.test(k)) {
    if (op.kind === "push") return modeSig(A, "mfd") === modeSig(B, "mfd") ? NONE("MFD FMS push: the checklist page has no cursor to toggle") : FAIL("MFD FMS push changed the checklist page");
    if (Math.abs(c) !== 1) return modeSig(A, "mfd") !== modeSig(B, "mfd") ? R(true, `MFD FMS ${inner ? "inner" : "outer"} ${c} detents on the checklist page`) : FAIL("MFD FMS knob: nothing moved on the checklist page");
    const what = `FMS ${inner ? "inner" : "outer"} ${c > 0 ? "+1" : "-1"}`;
    if (KA.field === "group") {
      // the small knob picks the group; its first list and item are selected (also at the end of the groups)
      if (inner) return at({ ...here, group: Math.min(Math.max(KA.group + c, 0), ga - 1), list: 0, item: 0 }, what);
      if (c > 0) return at({ ...here, field: "list" }, what);
      // back past GROUP the large knob leaves the page for the page groups, as on any page
      const pg = (av(B).mfd.page || {});
      return pg.id !== chkPage(ctx) ? R(true, `MFD ${what}: off the checklist page to ${pg.group}`) : FAIL(`MFD ${what}: stayed on the checklist page`);
    }
    if (KA.field === "list") {
      if (inner) return at({ ...here, list: Math.min(Math.max(KA.list + c, 0), la - 1), item: 0 }, what);
      return at({ ...here, field: c > 0 ? "items" : "group", item: 0 }, what);
    }
    if (KA.goNext) return c < 0 ? at({ ...here, goNext: false, item: n - 1 }, what) : at(here, what);
    if (!inner && c < 0 && i === 0) return at({ ...here, field: "list" }, what);
    if (c > 0 && i >= n - 1 && KA.hasNext) return at({ ...here, goNext: true }, what);
    return at({ ...here, item: Math.min(Math.max(i + c, 0), n - 1) }, what);
  }
  if (k === "ent") {
    if (KA.field === "group") return at(here, "ENT on GROUP (the group accepted, checklist_page.ent_group)");
    if (KA.field === "list") return at({ ...here, field: "items", item: 0 }, "ENT on CHECKLIST (the list accepted)");
    if (KA.goNext) return at({ field: "items", group: KA.group, list: KA.list + 1, item: 0, goNext: false }, "ENT on GO TO NEXT CHECKLIST?");
    if (!n) return modeSig(A, "mfd") === modeSig(B, "mfd") ? NONE("MFD ENT: an empty list") : FAIL("MFD ENT changed an empty list");
    if (!checks(KA)[i]) return at({ ...here, field: "items", item: Math.min(i + 1, n - 1) }, `ENT checks item ${i + 1}`, checks(KA).map((x, j) => (j === i ? true : x)));
    // on a checked item: on to the next, from the last to GO TO NEXT CHECKLIST? (checklist_page.ent_checked)
    if (i + 1 < n) return at({ ...here, item: i + 1 }, `ENT on item ${i + 1}, already checked`);
    return KA.hasNext ? at({ ...here, goNext: true }, "ENT on the last checked item") : at(here, "ENT on the last checked item (no next list)");
  }
  if (k === "clr") {
    if (KA.goNext) return at({ ...here, goNext: false, item: n - 1 }, "CLR on GO TO NEXT CHECKLIST?");
    if (KA.field !== "items" || !checks(KA)[i]) return modeSig(A, "mfd") === modeSig(B, "mfd") ? NONE(`MFD CLR: nothing checked under the cursor (${place(KA)})`) : FAIL("MFD CLR changed the checklist page with nothing to clear");
    return at(here, `CLR unchecks item ${i + 1}`, checks(KA).map((x, j) => (j === i ? false : x)));
  }
  return null;
}

// ---- the FMS keys, knobs and joystick of each display ----
function judgeFms(row, A, B, ctx, op) {
  const u = unitOf(row);
  const a = av(A)[u], b = av(B)[u];
  const k = row.state_key.split(".")[1];
  if (!A.out.pwr[u] || a.phase === "off") return modeSig(A, u) === modeSig(B, u) ? NONE(`${u.toUpperCase()} off: nothing`) : FAIL("acted without power");
  if (op.kind === "release" || op.kind === "none") return NONE("released");
  const win = (d) => (d.window ? d.window.kind : null);
  const ch = modeSig(A, u) !== modeSig(B, u);
  const U = u.toUpperCase();
  if (a.menu && k !== "menu" && k !== "clr" && !/outer|inner|ent/.test(k)) return ch ? R(true, `${U}: with the page menu open`) : NONE(`${U}: the page menu takes the key`);
  // the checklist page with a file, nothing in front of it (no menu, window or question): its own rules
  if (u === "mfd" && onChk(A, ctx) && CHKV(A).available && !a.menu && !a.window && !a.confirm && /^(ent|clr|outer|inner|fms_outer|fms_inner)$/.test(k) && !(k === "clr" && op.held && num(av(B).t) - num(av(A).t) >= ctx.P.v("av.clr_hold_s") - 1e-6)) {
    const r = judgeChkFms(k.replace(/^fms_/, ""), op, A, B, ctx);
    if (r) return r;
  }
  switch (k) {
    case "menu": return !!a.menu !== !!b.menu ? R(true, `${U} MENU: page menu ${a.menu ? "closed" : "opened"}`) : FAIL(`${U} MENU: menu ${J(!!b.menu)}`);
    case "direct_to": return win(a) === "dto" ? (win(b) !== "dto" ? R(true, `${U} D->: direct-to window closed`) : FAIL("dto stayed")) : win(b) === "dto" ? R(true, `${U} D->: direct-to window opened`) : a.confirm || a.window ? NONE(`${U} D->: another window is open`) : FAIL(`${U} D->: no window`);
    case "fpl":
      if (u === "mfd") return (b.page && b.page.id) !== (a.page && a.page.id) ? R(true, `MFD FPL: page ${a.page.id} -> ${b.page.id}`) : FAIL("MFD FPL: page unchanged");
      return win(a) === "fpl" ? (win(b) !== "fpl" ? R(true, "PFD FPL: flight plan window closed") : FAIL("fpl stayed")) : win(b) === "fpl" ? R(true, "PFD FPL: flight plan window opened") : a.window ? NONE("PFD FPL: another window is open") : FAIL("PFD FPL: no window");
    case "proc": return win(a) === "proc" ? (win(b) !== "proc" ? R(true, `${U} PROC: procedures window closed`) : FAIL("proc stayed")) : win(b) === "proc" ? R(true, `${U} PROC: procedures window opened`) : a.window ? NONE(`${U} PROC: another window is open`) : FAIL(`${U} PROC: no window`);
    case "clr": {
      // held on the MFD for av.clr_hold_s (the avionics' own clock, out.av.t, between the two snaps): the default page with
      // nothing open (sim/avionics.js clrHold). A shorter press acts at once, as a press: the question, the menu, the window
      // (or its entry) or the cursor in front is cleared, and nothing new opens
      const dflt = ctx.AV.pages.mfd.default_page;
      if (u === "mfd" && op.held && num(av(B).t) - num(av(A).t) >= ctx.P.v("av.clr_hold_s") - 1e-6) {
        const home = b.page && b.page.id === dflt && !b.menu && !b.window && !b.confirm && !b.cursor && b.level === "top";
        return home ? R(true, `MFD CLR held: default page ${dflt}, nothing open`, ch) : FAIL(`MFD CLR held: page ${b.page && b.page.id}, open ${J([!!b.menu, win(b), !!b.confirm, !!b.cursor])}`);
      }
      if (b.menu && !a.menu || b.confirm && !a.confirm || b.window && !a.window) return FAIL(`${U} CLR opened something (${b.menu ? "menu" : b.confirm ? "question" : `window ${win(b)}`})`);
      if (a.confirm) return !b.confirm ? R(true, `${U} CLR: question «${a.confirm.prompt}» cancelled`) : FAIL(`${U} CLR: question still open`);
      if (a.menu) return !b.menu ? R(true, `${U} CLR: page menu closed`) : FAIL(`${U} CLR: menu still open`);
      if (a.window) return !b.window ? R(true, `${U} CLR: window ${win(a)} closed`) : ch && win(b) === win(a) ? R(true, `${U} CLR: entry in the ${win(a)} window cleared`) : FAIL(`${U} CLR: window ${win(a)} not cleared`);
      if (a.cursor) return !b.cursor || ch ? R(true, `${U} CLR: ${b.cursor ? "entry under the cursor cleared" : "cursor removed"}`) : FAIL(`${U} CLR: cursor not cleared`);
      return ch ? R(true, `${U} CLR`) : NONE(`${U} CLR: nothing to clear`);
    }
    case "ent":
      if (win(a) === "dto" && !a.window.found && !ch) return NONE(`${U} ENT: no waypoint with the ident "${a.window.ident}", nothing to confirm`);
      if (a.menu || a.window || a.cursor || a.confirm || (a.page && a.page.id === "power_up") || (u === "mfd" && a.map && a.map.pan)) return ch || J(av(A).nav) !== J(av(B).nav) ? R(true, `${U} ENT: entry confirmed (${win(a) || (a.menu ? "menu" : a.cursor ? "cursor" : a.page ? a.page.id : "")})`) : FAIL(`${U} ENT: nothing confirmed`);
      return ch ? R(true, `${U} ENT`) : NONE(`${U} ENT: nothing to confirm`);
    case "outer": case "inner": case "fms_outer": case "fms_inner": {
      const inner = /inner/.test(k);
      if (op.kind === "push") {
        if (u === "pfd") return a.window ? (ch ? R(true, "PFD FMS push: cursor in the window") : FAIL("PFD FMS push: no cursor")) : ch ? R(true, "PFD FMS push") : NONE("PFD FMS push: no window to put a cursor in");
        return ch ? R(true, `MFD FMS push: cursor ${a.cursor ? "off" : "on"} (${b.page.id})`) : NONE(`MFD FMS push: page ${a.page.id} has no cursor`);
      }
      if (a.window || a.cursor || a.menu) return ch ? R(true, `${U} FMS ${inner ? "inner" : "outer"}: moves in the ${win(a) || (a.menu ? "menu" : "cursor")}`) : NONE(`${U} FMS: nothing to move in this window`);
      if (u === "pfd") return ch ? FAIL("PFD FMS knob acted without a window") : NONE("PFD FMS knob: no window open (nothing to change)");
      const pa = a.page || {}, pb = b.page || {};
      if (inner) return pb.id !== pa.id && pb.group === pa.group ? R(true, `MFD FMS inner: page ${pa.id} -> ${pb.id}`) : pa.groupPages && pa.groupPages.length < 2 ? NONE("MFD FMS inner: one page in this group") : FAIL(`MFD FMS inner: page ${pb.id}`);
      return pb.group !== pa.group ? R(true, `MFD FMS outer: page group ${pa.group} -> ${pb.group}`) : FAIL(`MFD FMS outer: group ${pb.group}`);
    }
    case "joystick": {
      if (u === "pfd") {
        const ia = a.inset, ib = b.inset;
        if (op.kind === "turn") return Math.sign(ib.range_nm - ia.range_nm) === Math.sign(op.clicks) ? R(true, `PFD range knob: inset map range ${ia.range_nm} -> ${ib.range_nm} nm${ia.on ? "" : " (kept for the inset map, which is off)"}`, !!ia.on) : ia.range_nm === ib.range_nm ? NONE(`PFD range knob: at its end (${ia.range_nm} nm)`) : FAIL("inset range the wrong way");
        if (op.kind === "push") return ia.on ? (ia.pan !== ib.pan ? R(true, `PFD range knob push: inset pan ${ib.pan ? "on" : "off"}`) : FAIL("inset pan unchanged")) : NONE("PFD range knob push: the inset map is off");
        return ia.pan ? (J(ia.pointer) !== J(ib.pointer) ? R(true, "PFD range knob: inset pointer moved") : FAIL("pointer did not move")) : NONE("PFD range knob moved: not panning");
      }
      const ma = a.map || {}, mb = b.map || {}, joy = ma.joy || {};
      if (op.kind === "turn") {
        if (joy.turn === "range") return Math.sign(mb.range_nm - ma.range_nm) === Math.sign(op.clicks) ? R(true, `MFD range knob: map range ${ma.range_nm} -> ${mb.range_nm} nm`) : ma.range_nm === mb.range_nm ? NONE(`MFD range knob: at its end (${ma.range_nm} nm)`) : FAIL("map range the wrong way");
        return ch || J(av(A).mfd.traffic) !== J(av(B).mfd.traffic) ? R(true, `MFD range knob: ${joy.turn}`) : NONE(`MFD range knob: no map on ${a.page.id}`);
      }
      if (op.kind === "push") return joy.push ? (ma.pan !== mb.pan ? R(true, `MFD range knob push: map pan ${mb.pan ? "on" : "off"}`) : FAIL("map pan unchanged")) : NONE(`MFD range knob push: no map to pan on ${a.page.id}`);
      return ma.pan ? (J(ma.pointer) !== J(mb.pointer) ? R(true, "MFD range knob: map pointer moved") : FAIL("pointer did not move")) : NONE("MFD range knob moved: not panning");
    }
    default: return ch ? R(true, `${U} ${k}`) : NONE(`${U} ${k}: nothing`);
  }
}

// ---- radios and audio ----
function judgeRadio(row, A, B, ctx, op) {
  const ra = av(A).radio, rb = av(B).radio;
  const k = row.state_key.split(".")[1];
  const com = /com/.test(k);
  const kind = com ? "com" : "nav";
  const box = (r) => (com ? (r.tune.com === "COM2" ? "com2" : "com1") : r.tune.nav === "NAV2" ? "nav2" : "nav1");
  const n = box(ra);
  const dispOn = A.out.pwr.pfd || A.out.pwr.mfd;
  const on = dispOn && ra[n].powered && !ra[n].fail;
  if (op.kind === "release" || op.kind === "none") return NONE("released");
  if (!on) return J(ra[n]) === J(rb[n]) ? NONE(`${n.toUpperCase()} or its display off: nothing`) : FAIL("acted without power");
  const N = n.toUpperCase();
  const P = ctx.P;
  const [lo, hi] = P.v(com ? "sys.com_range_mhz" : "sys.nav_range_mhz");
  const stepK = P.v(com ? "sys.com_step_khz" : "sys.nav_step_khz");
  const kh = (x) => Math.round(num(x) * 1000);
  if (k === `${kind}_outer` || (k === `${kind}_inner` && op.kind === "turn")) {
    const fa = kh(ra[n].stby), fb = kh(rb[n].stby);
    let mhz = Math.floor(fa / 1000), khz = fa - mhz * 1000;
    const L = Math.floor(lo), H = Math.floor(hi);
    if (k.endsWith("outer")) mhz = L + mod(mhz - L + op.clicks, H - L + 1);
    else khz = mod(Math.round(khz / stepK) + op.clicks, Math.round(1000 / stepK)) * stepK;
    const want = Math.min(Math.max(mhz * 1000 + khz, kh(lo)), kh(hi));
    return fb === want ? R(true, `${N} standby ${(fa / 1000).toFixed(3)} -> ${(fb / 1000).toFixed(3)} MHz (${op.clicks > 0 ? "+" : ""}${op.clicks} ${k.endsWith("outer") ? "MHz" : "steps"})`) : FAIL(`${N} standby ${fb / 1000}, want ${want / 1000}`);
  }
  if (k === `${kind}_inner` && op.kind === "push") return box(rb) !== n ? R(true, `tuning box ${N} -> ${box(rb).toUpperCase()}`) : FAIL("tuning box did not move");
  if (k === `${kind}_swap`) return near(rb[n].active, ra[n].stby) && near(rb[n].stby, ra[n].active) ? R(true, `${N} active/standby swapped: ${f3(ra[n].active)} <-> ${f3(ra[n].stby)}`) : FAIL(`${N} not swapped`);
  if (k === `${kind}_vol`) {
    if (op.kind === "push") return com ? (ra[n].sq !== rb[n].sq ? R(true, `${N} squelch ${rb[n].sq ? "off (hiss heard)" : "on"}`) : FAIL("squelch unchanged")) : ra[n].id !== rb[n].id ? R(true, `${N} Morse ident ${rb[n].id ? "on" : "off"}`) : FAIL("ident unchanged");
    const want = Math.min(1, Math.max(0, num(B.sw[row.state_key])));
    return near(rb[n].vol, want, 1e-3) ? R(true, `${N} volume ${f2(ra[n].vol)} -> ${f2(rb[n].vol)}`, !near(ra[n].vol, rb[n].vol)) : FAIL(`${N} volume ${rb[n].vol}, want ${want}`);
  }
  return FAIL(`radio key ${k}: no rule`);
}
const SEL = { "audio.com1": "com1", "audio.com2": "com2", "audio.nav1": "nav1", "audio.nav2": "nav2", "audio.dme": "dme", "audio.mkr": "mkr", "audio.pa": "pa", "audio.spkr": "spkr", "audio.pilot": "pilot", "audio.coplt": "coplt" };
function judgeAudio(row, A, B, ctx, op) {
  const a = av(A).audio, b = av(B).audio;
  const k = row.state_key;
  if (!a.powered) return J(a.sel) === J(b.sel) ? NONE("audio panel off (fail-safe): its keys do nothing") : FAIL("acted without power");
  if (k === "audio.mic") return b.mic === row.value ? R(true, `MIC ${a.mic} -> ${b.mic} (transmits and is heard on ${row.value})`, a.mic !== b.mic) : row.value && a.pa ? FAIL("PA not left") : FAIL(`MIC ${b.mic}`);
  if (k === "audio.play") {
    if (op.kind !== "press") return NONE("released");
    if (!(a.recorder || []).length) return b.play && b.play.on ? FAIL("played nothing") : NONE("PLAY: nothing recorded yet (the unit plays the last COM MIC blocks)");
    if (a.play && a.play.on) {
      const next = num(a.play.block) + 1;
      if (next >= num(a.play.of)) return b.play && b.play.on ? FAIL("PLAY on the oldest block: still playing") : R(true, "PLAY again on the oldest block: playback stops");
      return b.play && b.play.on && b.play.block === next ? R(true, `PLAY again: the block before (${next + 1} of ${b.play.of})`) : FAIL(`PLAY again: block ${b.play && b.play.block}`);
    }
    return b.play && b.play.on ? R(true, `PLAY: block ${b.play.block + 1} of ${b.play.of} played`) : FAIL("PLAY: no playback");
  }
  if (k === "audio.aux") {
    const plugged = B.sw[k] === "PLUGGED";
    const rxNow = !!(av(B).radio.rx && (av(B).radio.rx.com1 || av(B).radio.rx.com2));
    const want = plugged && (b.iso === "ALL" || b.iso === "COPILOT") && !rxNow;
    return !!b.music === want ? R(true, `music ${plugged ? (want ? "plays" : `muted (${rxNow ? "radio traffic" : `isolation ${b.iso}`})`) : "stopped (unplugged)"}`, !!a.music !== !!b.music) : FAIL(`music ${b.music}, want ${want}`);
  }
  const n = SEL[k];
  if (!n) return FAIL(`audio key ${k}: no rule`);
  const on = B.sw[k] === "ON";
  if (n === "mkr" && a.play && a.play.on) return !(b.play && b.play.on) ? R(true, "MKR/MUTE during playback: playback stops (CRG p17)") : FAIL("playback not stopped");
  // a marker tone sounding with MKR selected: the press mutes that tone and MKR stays selected (CRG p17; review B6-B R7)
  if (n === "mkr" && a.markerTone && a.sel.mkr) return !b.markerTone && b.sel.mkr ? R(true, `MKR/MUTE: the ${{ O: "outer", M: "middle", I: "inner" }[a.markerTone] || a.markerTone} marker tone muted, MKR stays selected (CRG p17)`)
    : FAIL(`MKR/MUTE over a marker: tone ${b.markerTone}, MKR ${b.sel.mkr ? "selected" : "deselected"} (want the tone muted, MKR selected)`);
  if (n === "dme" && !(A.out.pwr.dme)) return b.sel.dme === a.sel.dme ? NONE("no DME power") : FAIL("dme");
  if (b.sel[n] !== on) return FAIL(`${n} key lamp ${b.sel[n]} but switch ${B.sw[k]}`);
  if (a.sel[n] === b.sel[n]) return NONE(`${n} already ${on ? "on" : "off"}`);
  const cons = {
    com1: () => b.monitor.com1 === (on || b.mic === "COM1"), com2: () => b.monitor.com2 === (on || b.mic === "COM2"),
    nav1: () => b.monitor.nav1 === on, nav2: () => b.monitor.nav2 === on, dme: () => b.monitor.dme === on, mkr: () => b.monitor.mkr === on,
    pa: () => b.pa === on && (!on || b.mic === null), spkr: () => b.spkr.on === on,
    pilot: () => b.iso === (b.sel.pilot ? (b.sel.coplt ? "CREW" : "PILOT") : b.sel.coplt ? "COPILOT" : "ALL"),
    coplt: () => b.iso === (b.sel.pilot ? (b.sel.coplt ? "CREW" : "PILOT") : b.sel.coplt ? "COPILOT" : "ALL"),
  }[n];
  const what = { com1: on ? "COM1 heard" : b.monitor.com1 ? "COM1 still heard (it is the MIC radio)" : "COM1 not heard", com2: on ? "COM2 heard" : b.monitor.com2 ? "COM2 still heard (it is the MIC radio)" : "COM2 not heard",
    nav1: `NAV1 audio ${on ? "heard" : "off"}`, nav2: `NAV2 audio ${on ? "heard" : "off"}`, dme: `DME audio ${on ? "heard" : "off"}`, mkr: `marker audio ${on ? "on" : "off"}`,
    pa: on ? "passenger address (COM MIC off)" : `passenger address off (MIC ${b.mic})`, spkr: `cabin speaker ${on ? "on" : "off"}`, pilot: `isolation ${b.iso}`, coplt: `isolation ${b.iso}` }[n];
  return cons() ? R(true, `${n.toUpperCase()} key ${on ? "on" : "off"}: ${what}`) : FAIL(`${n}: the panel did not follow (${J(b.monitor)} ${b.iso})`);
}

// ---- the AFCS ----
function judgeAfcs(row, A, B, ctx, op) {
  const a = av(A).ap, b = av(B).ap;
  const k = row.state_key.split(".")[1];
  const env = B.env || A.env || {};
  const P = ctx.P;
  if (op.kind === "release" || op.kind === "none") {
    if (k === "cws") return a.cws && !b.cws ? R(true, "CWS released: the autopilot flies again, references re-synced") : NONE("CWS released");
    if (k === "disc") return op.release && !b.trim_interrupt && b.unavailable_why !== "disc" ? R(true, "AP DISC released: trim interrupt ends", a.unavailable_why === "disc") : NONE("AP DISC released");
    if (k === "key_up" || k === "key_dn") return NONE("released: no more repeat");
    return NONE("released");
  }
  if (a.unavailable_why === "power") return a.on === b.on && a.fd === b.fd ? NONE("autopilot without power: its keys do nothing") : FAIL("acted without power");
  const lat = (x) => x.lat && x.lat.active, vert = (x) => x.vert && x.vert.active;
  const latArm = (x) => x.lat && x.lat.armed, vertArm = (x) => (x.vert && x.vert.armed) || [];
  const stepOf = { PIT: P.v("sys.ap_pitch_step_deg"), VS: P.v("sys.ap_vs_step_fpm"), ALT: P.v("sys.ap_alt_step_ft"), FLC: P.v("afcs.flc_step_kt") };
  switch (k) {
    case "key_ap":
      if (a.on) return !b.on ? R(true, "AP key: autopilot disconnected (tone)") : FAIL("AP stayed on");
      if (!a.available) return !b.on ? NONE(`AP key: not available (${a.unavailable_why})`) : FAIL("AP engaged while unavailable");
      return b.on && b.fd ? R(true, `AP key: autopilot engaged in ${lat(b)}/${vert(b)}`) : FAIL("AP not engaged");
    case "key_fd":
      if (a.on) return b.fd ? NONE("FD key: the autopilot keeps the flight director on") : FAIL("FD off with the AP on");
      if (a.fd) return !b.fd ? R(true, "FD key: flight director off") : FAIL("FD stayed on");
      return b.fd ? R(true, `FD key: flight director on in ${lat(b)}/${vert(b)}`) : a.fd_available ? FAIL("FD not on") : NONE("FD not available");
    case "key_hdg_mode": case "key_hdg":
      if (!a.fd_available) return NONE("HDG: flight director not available");
      return a.fd && lat(a) === "HDG" ? (lat(b) === "ROL" ? R(true, "HDG key again: back to roll hold") : FAIL(`lat ${lat(b)}`)) : lat(b) === "HDG" ? R(true, `HDG key: heading mode on the bug (${b.hdg_bug})`) : FAIL(`lat ${lat(b)}`);
    case "key_nav": case "key_apr": case "key_bc": {
      const key = k.slice(4).toUpperCase();
      const cdi = av(A).nav.cdi || {};
      const valid = !!cdi.valid || (cdi.source === "GPS" && !!(av(A).nav.gps && av(A).nav.gps.active));
      const modes = key === "BC" ? ["BC"] : ["GPS", "VOR", "LOC", "VAPP"];
      if (a.fd && a.nav_key === key && (modes.includes(lat(a)) || latArm(a))) return !(modes.includes(lat(b)) && lat(b) === lat(a)) || latArm(b) !== latArm(a) ? R(true, `${key} key again: mode cancelled`) : FAIL(`${key} not cancelled`);
      const rx = cdi.source === "GPS" ? null : av(A).nav[cdi.source === "NAV2" ? "nav2" : "nav1"] || {};
      if (key === "BC" && valid && rx && rx.kind !== "LOC") return J([lat(a), latArm(a)]) === J([lat(b), latArm(b)]) ? NONE(`BC key: ${cdi.label || cdi.source} is not a localizer, refused (CRG p19)`) : FAIL("BC acted on a VOR");
      if (!valid || (key === "BC" && cdi.source === "GPS")) return J([lat(a), latArm(a)]) === J([lat(b), latArm(b)]) ? NONE(`${key} key: no valid ${cdi.source || "nav"} signal on the CDI, refused (CRG p19)`) : FAIL(`${key} acted without a valid source`);
      const got = modes.includes(lat(b)) ? `${lat(b)} captured` : modes.includes(latArm(b)) ? `${latArm(b)} armed` : null;
      if (!got) return FAIL(`${key}: lat ${lat(b)} armed ${latArm(b)}`);
      if (key === "APR" && cdi.source !== "GPS" && cdi.kind !== "VOR" && av(A).nav[cdi.source === "NAV2" ? "nav2" : "nav1"].kind === "LOC" && !vertArm(b).includes("GS") && vert(b) !== "GS") return FAIL("APR on a LOC: GS not armed");
      return R(true, `${key} key on ${cdi.label || cdi.source}: ${got}${vertArm(b).includes("GS") ? ", GS armed" : ""}`);
    }
    case "key_vnv": {
      const vn = av(A).nav.gps && av(A).nav.gps.vnav;
      if (a.fd && (vertArm(a).includes("VPTH") || vert(a) === "VPTH")) return !vertArm(b).includes("VPTH") && vert(b) !== "VPTH" ? R(true, "VNV key again: vertical path off") : FAIL("VPTH stayed");
      if (!vn || vn.status === "none") return J(b.vert) === J(a.vert) ? NONE("VNV key: no vertical profile in the flight plan, refused (CRG p20)") : FAIL("VNV acted without a profile");
      return vertArm(b).includes("VPTH") || vert(b) === "VPTH" ? R(true, "VNV key: vertical path VPTH armed") : FAIL("VPTH not armed");
    }
    case "key_alt": case "key_vs": case "key_flc": {
      const m = k.slice(4).toUpperCase();
      if (!a.fd_available || !A.out.pwr.adc) return vert(b) === vert(a) ? NONE(`${m}: no air data / FD`) : FAIL(m);
      if (a.fd && vert(a) === m) return vert(b) === "PIT" ? R(true, `${m} key again: back to pitch hold`) : FAIL(`vert ${vert(b)}`);
      if (vert(b) !== m) return FAIL(`${m}: vert ${vert(b)}`);
      if (m === "ALT") { const want = Math.round(num(env.alt_ft) / stepOf.ALT) * stepOf.ALT; return near(b.alt_ref, want, stepOf.ALT) ? R(true, `ALT key: holds ${b.alt_ref} ft (the altitude when pressed)`) : FAIL(`ALT ref ${b.alt_ref}, want ${want}`); }
      if (m === "VS") { const want = Math.round(num(env.vs_fpm) / stepOf.VS) * stepOf.VS; return near(b.vs_ref, want, stepOf.VS) ? R(true, `VS key: holds ${b.vs_ref} fpm (the rate when pressed)`) : FAIL(`VS ref ${b.vs_ref}`); }
      return Number.isFinite(b.flc_ref) ? R(true, `FLC key: holds ${b.flc_ref} kt (the airspeed when pressed)`) : FAIL("FLC ref missing");
    }
    case "key_up": case "key_dn": {
      const sg = k === "key_up" ? 1 : -1;
      if (!a.fd) return J(b) === J(a) || (b.pitch_ref === a.pitch_ref && b.vs_ref === a.vs_ref) ? NONE(`${k === "key_up" ? "UP" : "DN"}: flight director off, nothing to change`) : FAIL("changed without FD");
      const v = vert(a);
      const field = { PIT: "pitch_ref", VS: "vs_ref", FLC: "flc_ref", ALT: "alt_ref" }[v];
      if (!field) return J(b.vert) === J(a.vert) ? NONE(`${k}: no reference in ${v}`) : FAIL(k);
      // One step, cut at the reference's own limits (review B6-B R4): no change is right only at that limit.
      const vsMax = P.v("sys.ap_vs_max_fpm");
      const lim = { PIT: P.v("afcs.pitch_limits_deg"), VS: [-vsMax, vsMax], FLC: P.v("afcs.flc_range_kt") }[v];
      const a0 = num(a[field]), d = num(b[field]) - a0;
      const want = (v === "FLC" ? -sg : sg) * stepOf[v];
      const raw = v === "PIT" ? Math.round((a0 + want) * 1000) / 1000 : a0 + want;
      const to = lim ? Math.min(lim[1], Math.max(lim[0], raw)) : raw;
      const key = sg > 0 ? "UP" : "DN";
      if (!near(d, to - a0, 1e-6)) return FAIL(`${field} moved ${d}, want ${to - a0}${to !== raw ? ` (limit ${lim.join("..")})` : ""}`);
      return d === 0 ? NONE(`${key} in ${v}: ${field} ${a0} is already at its limit (${lim.join("..")})`)
        : R(true, `${key} in ${v}: ${field} ${a[field]} -> ${b[field]}${to !== raw ? " (stopped at its limit)" : ""}`);
    }
    case "key_ga": {
      const air = env.onGround === false;
      if (!a.fd_available) return NONE("GA: flight director not available");
      return air ? (lat(b) === "GA" && vert(b) === "GA" && !b.on ? R(true, `GA (in the air): AP off, go-around GA/GA${num(b.missed_seq) > num(a.missed_seq) ? ", missed approach started" : ""}`) : FAIL(`GA: ${lat(b)}/${vert(b)} on ${b.on}`))
        : lat(b) === "TO" && vert(b) === "TO" ? R(true, "GA (on the ground): takeoff mode TO/TO") : FAIL(`TO: ${lat(b)}/${vert(b)}`);
    }
    case "cws":
      if (!a.fd && a.fd_available) return b.fd ? R(true, `CWS: flight director on in ${lat(b)}/${vert(b)}`) : FAIL("CWS did not turn the FD on");
      if (a.on) return b.cws ? R(true, "CWS held: the servos let go, the pilot flies") : FAIL("cws not set");
      return NONE("CWS: flight director already on, autopilot off");
    case "disc":
      if (a.on) return !b.on ? R(true, "AP DISC: autopilot disconnected (tone)") : FAIL("AP stayed on");
      // with the AP off the key only interrupts the trim while held: a tap (B after the release) leaves nothing to see
      if (!op.held) return !b.trim_interrupt && b.unavailable_why !== "disc" ? NONE("AP DISC tapped with the AP off: the trim interrupt lasts only while held") : FAIL("trim interrupt stuck after the release");
      return b.unavailable_why === "disc" || b.trim_interrupt ? R(true, "AP DISC held: trim interrupt (manual electric trim and AP blocked)") : FAIL("no trim interrupt");
    default: return FAIL(`AFCS key ${k}: no rule`);
  }
}

// ---- breakers ----
function judgeBreaker(row, A, B, ctx, op) {
  if (op.kind !== "move") return NONE("not moved");
  const cbs = ctx.rows.filter((c) => c.group === "breakers" && Array.isArray(c.loads));
  const busLive = (c, S) => num(S.out.elec[BUS_V[c.bus]]) > 0;
  const C = conseq(ctx);
  const parts = [];
  let effect = false;
  for (const load of row.loads) {
    const fedB = cbs.some((c) => c.loads.includes(load) && B.sw[c.state_key] === "IN" && busLive(c, B));
    if (!!B.out.feed[load] !== fedB) return FAIL(`load ${load}: feed ${B.out.feed[load]}, want ${fedB}`);
    const was = !!A.out.feed[load];
    if (was && !fedB) {
      effect = true;
      if (C[load] && C[load](A) && C[load](B)) return FAIL(`${load} still works with its last breaker out`);
      parts.push(`${load} lost${C[load] && C[load](A) ? " (crew sees it)" : ""}`);
    } else if (!was && fedB) {
      effect = true;
      parts.push(`${load} fed again`);
    } else if (op.to === "OUT" && fedB) parts.push(`${load} kept by its other breaker`);
  }
  return R(true, `${row.label || row.id} ${op.to}: ${parts.join(", ") || "no change"}`, effect);
}

// ---- the electrical switches, lights and dimmers ----
function judgeElec(row, A, B, ctx, op) {
  const ea = A.out.elec, eb = B.out.elec;
  const to = op.to;
  switch (row.id) {
    case "master_bat":
      if (to === "OFF") return B.sw["elec.alt"] === "OFF" && eb.battA === 0 && eb.mainV < Math.max(1, ea.mainV) ? R(true, `BAT OFF: battery off the bus, ALT off with it, main bus ${f2(ea.mainV)} -> ${f2(eb.mainV)} V${eb.stbyFeeding ? ", standby battery takes ESS" : ""}`) : FAIL(`BAT OFF: ${J(eb)}`);
      if (to === "ON") return eb.mainV > 0 && !eb.stbyFeeding ? R(true, `BAT ON: main bus ${f2(ea.mainV)} -> ${f2(eb.mainV)} V`, ea.mainV !== eb.mainV) : FAIL(`BAT ON: ${J(eb)}`);
      break;
    case "master_alt":
      if (to === "OFF") return !eb.altOnline && eb.altA === 0 ? R(true, `ALT OFF: alternator off line (${f2(ea.altA)} -> 0 A), battery ${f2(eb.battA)} A`) : FAIL(`ALT OFF: ${J(eb)}`);
      if (to === "ON") {
        if (B.sw["elec.bat"] !== "ON") return FAIL("ALT ON without BAT ON");
        return B.out.eng.running ? (eb.altOnline ? R(true, `ALT ON: alternator on line (${f2(eb.altA)} A), BAT ON with it`) : FAIL("alternator not on line")) : NONE("ALT ON: engine stopped, no output");
      }
      break;
    case "stby_batt":
      if (to === "TEST") return eb.testLamp ? R(true, "STBY BATT TEST: the TEST lamp lights (charge good)") : eb.stbySoc <= 0 ? NONE("TEST: battery flat, lamp out") : FAIL("TEST lamp out");
      if (to === "ARM") return eb.essV > 0 && (ea.mainV > 0 || eb.stbyFeeding) ? R(true, eb.stbyFeeding ? `ARM: standby battery feeds ESS (${f2(eb.essV)} V, PFD ${av(B).pfd.phase})` : `ARM: armed, ESS on the main bus (charges ${f2(eb.stbyA)} A)`, eb.stbyFeeding !== ea.stbyFeeding || ea.testLamp) : FAIL(`ARM: ${J(eb)}`);
      if (to === "OFF") return !eb.stbyFeeding && !eb.testLamp ? R(true, ea.stbyFeeding ? `OFF: standby battery off, ESS ${f2(ea.essV)} -> ${f2(eb.essV)} V` : ea.testLamp ? "TEST released: lamp out, switch OFF" : "OFF: standby battery disconnected", ea.stbyFeeding || ea.testLamp) : FAIL(`OFF: ${J(eb)}`);
      break;
    case "avn_bus1": case "avn_bus2": {
      const n = row.id === "avn_bus1" ? "avn1" : "avn2";
      const only = n === "avn1" ? ["dme"] : ["mfd", "xpdr", "com2", "audio", "ap"];
      if (to === "OFF") return eb[`${n}V`] === 0 && only.every((u) => !B.out.pwr[u]) ? R(true, `AVN BUS ${n.slice(-1)} OFF: ${only.join(", ")} lose power`, ea[`${n}V`] > 0) : FAIL(`${n} OFF: ${eb[`${n}V`]} V, ${J(only.map((u) => B.out.pwr[u]))}`);
      if (to === "ON") return eb.mainV > 0 ? (eb[`${n}V`] > 0 && only.every((u) => B.out.pwr[u] || !B.out.feed[u]) ? R(true, `AVN BUS ${n.slice(-1)} ON: ${only.join(", ")} powered`, ea[`${n}V`] === 0) : FAIL(`${n} ON: ${eb[`${n}V`]} V`)) : NONE("main bus dead");
      break;
    }
    default: break;
  }
  return FAIL(`${row.id}: no rule for ${to}`);
}
const LIGHT = { beacon: ["beacon", "beacon"], land: ["land", "land"], taxi: ["taxi", "taxi"], nav_lights: ["nav", "nav_lts"], strobe: ["strobe", "strobe"] };
function judgeLoadSwitch(row, A, B, ctx, op) {
  const on = op.to === "ON";
  const pw = (S) => (row.id === "fuel_pump" ? S.out.pwr.fuelPump : row.id === "pitot_heat" ? S.out.pwr.pitotHeat : S.out.pwr.lights[LIGHT[row.id][0]]);
  const load = row.id === "fuel_pump" ? "fuel_pump" : row.id === "pitot_heat" ? "pitot_heat" : LIGHT[row.id][1];
  const fed = !!B.out.feed[load];
  if (!!pw(B) !== (on && fed)) return FAIL(`${row.id}: powered ${pw(B)}, switch ${op.to}, feed ${fed}`);
  if (pw(A) === pw(B)) return NONE(`${row.id} ${op.to}: ${fed ? "no change" : "its breaker is out"}`);
  const dA = B.out.elec.loadA - A.out.elec.loadA;
  if (Math.sign(dA) !== (on ? 1 : -1)) return FAIL(`${row.id}: bus load ${f2(A.out.elec.loadA)} -> ${f2(B.out.elec.loadA)} A`);
  const what = { fuel_pump: "aux fuel pump", pitot_heat: "pitot heat", beacon: "beacon", land: "landing light", taxi: "taxi light", nav_lights: "position lights", strobe: "strobes" }[row.id];
  return R(true, `${what} ${on ? "on" : "off"}, bus load ${f2(A.out.elec.loadA)} -> ${f2(B.out.elec.loadA)} A`);
}
function judgeDimmer(row, A, B, ctx, op) {
  const key = { dim_displays: "disp", dim_panel: "panel", dim_pedestal: "ped", dim_flood: "stby", chart_light: "chart" }[row.id];
  const opts = { dispAuto: num(row.auto_at, -Infinity) };
  const la = ctx.lightLevels(A.sw, A.out, opts)[key], lb = ctx.lightLevels(B.sw, B.out, opts)[key];
  const v = Math.min(1, Math.max(0, num(B.sw[row.state_key])));
  const what = { disp: "display and bezel brightness", panel: "switch and breaker panel lights", ped: "pedestal lights", stby: "standby gauge and compass lights", chart: "control-wheel map light" }[key];
  if (key === "disp") { const want = v <= opts.dispAuto + 1e-9 ? 1 : v; return near(lb, want) ? R(true, `${what} ${f2(la)} -> ${f2(lb)}${want === 1 && v <= opts.dispAuto + 1e-9 ? " (OFF: automatic, photocells)" : ""}`, !near(la, lb)) : FAIL(`${key} ${lb}, want ${want}`); }
  const load = { panel: "panel_lts", ped: "panel_lts", stby: "stby_ind_lts", chart: "map_lts" }[key];
  const want = B.out.feed[load] && (key !== "chart" || B.sw["lights.nav"] === "ON") ? v : 0;
  if (!near(lb, want)) return FAIL(`${key} ${lb}, want ${want}`);
  return near(la, lb) ? NONE(`${what}: ${key === "chart" && B.sw["lights.nav"] !== "ON" ? "lit only with the NAV light switch ON (IM 7-56)" : B.out.feed[load] ? "at its end" : "no power"}`) : R(true, `${what} ${f2(la)} -> ${f2(lb)}`);
}

// ---- engine, fuel, flaps, trim, flight controls, cabin, ELT ----
function judgeEngine(row, A, B, ctx, op) {
  const ea = A.out.eng, eb = B.out.eng;
  const rpm = (e) => Math.round(num(e.rpm));
  if (row.id === "ignition") {
    const to = op.to, from = op.from;
    if (op.kind === "release") return B.sw[row.state_key] === "BOTH" && !B.out.pwr.starter ? R(true, "key released from START: springs to BOTH, starter off", ea.cranking || A.out.pwr.starter) : FAIL("START did not spring back");
    if (to === "START") return B.out.pwr.starter ? R(true, `START: starter engaged (${f2(A.out.elec.loadA)} -> ${f2(B.out.elec.loadA)} A)${ea.running ? " with the engine running" : ", cranking"}`) : FAIL("starter not engaged");
    if (!ea.running) return to === "OFF" || eb.running === ea.running ? NONE(`${to}: engine not running`) : R(true, `${to}: engine fires`);
    if (to === "OFF") return eb.ff_gph === 0 || !eb.running || eb.power_hp < 0.5 ? R(true, `magnetos OFF: no ignition, engine stops (${rpm(ea)} -> ${rpm(eb)} rpm)`) : FAIL(`OFF: still ${eb.power_hp} hp`);
    if ((to === "L" || to === "R") && from === "BOTH") return rpm(eb) < rpm(ea) && eb.running ? R(true, `magneto ${to} only: rpm drop ${rpm(ea)} -> ${rpm(eb)}`) : FAIL(`${to}: ${rpm(ea)} -> ${rpm(eb)}`);
    if (to === "BOTH" && (from === "L" || from === "R")) return rpm(eb) >= rpm(ea) ? R(true, `BOTH: rpm back ${rpm(ea)} -> ${rpm(eb)}`, rpm(eb) > rpm(ea)) : FAIL(`BOTH: ${rpm(ea)} -> ${rpm(eb)}`);
    if (to === "BOTH" && from === "OFF") return eb.running || eb.power_hp > ea.power_hp ? R(true, `BOTH from OFF: ignition back (${rpm(eb)} rpm)`) : NONE("BOTH: engine already stopped");
    return R(true, `${from} -> ${to}: ${rpm(ea)} -> ${rpm(eb)} rpm`, rpm(ea) !== rpm(eb));
  }
  if (!ea.running) return NONE(`${row.id}: engine not running`);
  if (row.id === "throttle") {
    const d = rpm(eb) - rpm(ea);
    if (!op.dv) return NONE("throttle not moved");
    return Math.sign(d) === Math.sign(op.dv) ? R(true, `throttle ${op.dv > 0 ? "in" : "out"}: ${rpm(ea)} -> ${rpm(eb)} rpm, ${f2(ea.ff_gph)} -> ${f2(eb.ff_gph)} gph`) : FAIL(`throttle ${f2(op.dv)}: rpm ${rpm(ea)} -> ${rpm(eb)}`);
  }
  if (row.id === "mixture") {
    const mix = num(B.sw[row.state_key]);
    if (mix <= 0) return !eb.running || eb.ff_gph === 0 ? R(true, `mixture IDLE CUTOFF: fuel cut, engine stops (${rpm(ea)} -> ${rpm(eb)} rpm)`) : FAIL("cutoff: still running");
    // a lean or rich move changes the fuel flow that way (the engine model meters fuel by the mixture); no change is right only
    // when the lever did not move (already at its end)
    if (!op.dv) return near(eb.ff_gph, ea.ff_gph, 1e-3) ? NONE(`mixture at its end (${f2(mix)}): nothing moves`) : FAIL(`mixture not moved but fuel flow ${f2(ea.ff_gph)} -> ${f2(eb.ff_gph)}`);
    const d = eb.ff_gph - ea.ff_gph;
    return Math.sign(d) === Math.sign(op.dv) && Math.abs(d) >= 1e-3 ? R(true, `mixture ${op.dv > 0 ? "richer" : "leaner"}: fuel flow ${f2(ea.ff_gph)} -> ${f2(eb.ff_gph)} gph, ${rpm(ea)} -> ${rpm(eb)} rpm`) : FAIL(`mixture ${f2(op.dv)}: fuel flow ${f2(ea.ff_gph)} -> ${f2(eb.ff_gph)} gph`);
  }
  return FAIL(`${row.id}: no rule`);
}
function judgeFuel(row, A, B, ctx, op) {
  const fa = A.out.fuel, fb = B.out.fuel;
  if (row.id === "fuel_shutoff") {
    // fuel reaches the engine only from the tank the selector takes it from (review B6-B R8): LEFT the left tank, RIGHT the
    // right one, BOTH either
    const sel = B.sw["fuel.selector"];
    const tank = sel === "LEFT" ? fb.l_usable_gal > 0 : sel === "RIGHT" ? fb.r_usable_gal > 0 : fb.l_usable_gal > 0 || fb.r_usable_gal > 0;
    const want = op.to === "ON" && tank;
    if (fb.supply !== want) return FAIL(`shutoff ${op.to}, selector ${sel}: supply ${fb.supply}, want ${want}`);
    if (op.to === "ON" && !tank) return NONE(`fuel shutoff ON: the ${sel.toLowerCase()} tank the selector takes has no usable fuel, none reaches the engine`);
    return R(true, op.to === "OFF" ? `fuel shutoff OFF: no fuel to the engine (it runs on the fuel in the lines${B.out.eng.running ? "" : ", stopped"})` : "fuel shutoff ON: fuel flows to the engine", fa.supply !== fb.supply);
  }
  // selector: which tank the engine draws from
  if (!A.out.eng.running || !(B.out.eng.ff_gph > 0)) return NONE(`selector ${op.to}: engine not burning fuel`);
  const dl = fb.l_gal - fa.l_gal, dr = fb.r_gal - fa.r_gal;
  // the other tank: nothing in the systems; in the page its own frames between snapshot A and the tap drew on the old selection,
  // so it may show a trace (under 5% of the selected tank's draw; BOTH draws them about equally)
  const none = (d, of) => d === 0 || (d < 0 && Math.abs(d) < 0.05 * Math.abs(of));
  const ok = op.to === "LEFT" ? dl < 0 && none(dr, dl) : op.to === "RIGHT" ? dr < 0 && none(dl, dr) : dl < 0 && dr < 0;
  return ok ? R(true, `selector ${op.to}: ${op.to === "BOTH" ? "both tanks" : `only the ${op.to.toLowerCase()} tank`} feeds (L ${f3(dl)}, R ${f3(dr)} gal)`) : FAIL(`selector ${op.to}: L ${dl} R ${dr}`);
}
function judgeOther(row, A, B, ctx, op) {
  const oa = A.out, ob = B.out;
  switch (row.id) {
    case "flaps": {
      const cmd = num(B.sw[row.state_key]);
      if (!ob.pwr.flapsMotor) return near(ob.flaps_deg, oa.flaps_deg) ? NONE("flap motor without power: flaps stay") : FAIL("flaps moved without power");
      const da = Math.abs(cmd - oa.flaps_deg), db = Math.abs(cmd - ob.flaps_deg);
      return db < da || db < 1e-6 ? R(true, `flaps lever ${cmd}°: flaps ${f2(oa.flaps_deg)} -> ${f2(ob.flaps_deg)}°${ob.flapsMoving ? " (moving)" : ""}`, da > 1e-6) : FAIL(`flaps ${oa.flaps_deg} -> ${ob.flaps_deg}, lever ${cmd}`);
    }
    case "trim": {
      const d = ob.trim - oa.trim;
      return Math.sign(d) === Math.sign(op.dv) && op.dv ? R(true, `trim wheel ${op.dv > 0 ? "nose up" : "nose down"}: ${f2(oa.trim)} -> ${f2(ob.trim)}`) : !op.dv ? NONE("trim at its end") : FAIL(`trim ${oa.trim} -> ${ob.trim}`);
    }
    case "met_trim_a": case "met_trim_b": {
      const l = B.sw["ap.met_l"], r = B.sw["ap.met_r"];
      const both = l === r && l !== "OFF" ? (l === "NOSE UP" ? 1 : -1) : 0;
      const d = ob.trim - oa.trim;
      const apA = av(A).ap || {};
      if (op.kind === "release" || (op.to === "OFF")) return Math.abs(num(av(B).ap.trim_cmd)) === 0 ? R(true, "MET released: trim stops", Math.abs(num(apA.trim_cmd)) > 0) : FAIL("trim still commanded");
      if (!both) return Math.abs(d) < 1e-9 ? R(true, `one MET half (${row.id === "met_trim_a" ? "left" : "right"} ${op.to}) alone: no trim (both halves needed, CRG p117)`, false) : FAIL(`one half moved the trim ${d}`);
      if (!ob.pwr.ap || apA.unavailable_why === "disc" || apA.pft !== "pass") return Math.abs(d) < 1e-9 ? NONE("MET: no trim servo power / TRIM INT / preflight test") : FAIL("trim moved");
      if (Math.sign(d) !== both) return FAIL(`MET ${l}: trim ${f3(oa.trim)} -> ${f3(ob.trim)}`);
      return R(true, `both MET halves ${l}: trim ${f3(oa.trim)} -> ${f3(ob.trim)}${apA.on && !av(B).ap.on ? ", autopilot disconnected" : ""}`);
    }
    case "yoke": {
      const [p, r] = op.axes || [];
      return near(ob.ctl.elevator, num(p)) && near(ob.ctl.aileron, num(r)) ? R(true, `wheel: elevator ${f2(oa.ctl.elevator)} -> ${f2(ob.ctl.elevator)}, ailerons ${f2(oa.ctl.aileron)} -> ${f2(ob.ctl.aileron)}`, J(oa.ctl) !== J(ob.ctl)) : FAIL(`ctl ${J(ob.ctl)}`);
    }
    case "pedals": {
      const [rud, bl, br] = (op.axes || []).map((x) => num(x));
      const P = ctx.P;
      const park = !!ob.ctl.park;
      const wantL = park ? 1 : Math.max(0, bl), wantR = park ? 1 : Math.max(0, br);
      const ground = (B.env || {}).onGround !== false;
      const sp = P.v("gear.steer_pedal_deg"), sm = P.v("gear.steer_brake_max_deg");
      const steer = ground ? Math.min(sm, Math.max(-sm, rud * sp + (wantR - wantL) * (sm - sp))) : 0;
      return near(ob.ctl.rudder, rud) && near(ob.ctl.brake_l, wantL) && near(ob.ctl.brake_r, wantR) && near(ob.ctl.steer_deg, steer)
        ? R(true, `pedals: rudder ${f2(ob.ctl.rudder)}, brakes L ${f2(ob.ctl.brake_l)} R ${f2(ob.ctl.brake_r)}, nose wheel ${f2(ob.ctl.steer_deg)}°${ground ? "" : " (in the air: rudder only)"}`, J(oa.ctl) !== J(ob.ctl)) : FAIL(`ctl ${J(ob.ctl)}`);
    }
    case "parking_brake": {
      const set = op.to === "SET";
      const pd = Array.isArray(B.sw["ctl.pedals"]) ? B.sw["ctl.pedals"] : [0, 0, 0];
      const okB = set ? ob.ctl.brake_l === 1 && ob.ctl.brake_r === 1 : near(ob.ctl.brake_l, Math.max(0, num(pd[1]))) && near(ob.ctl.brake_r, Math.max(0, num(pd[2])));
      return ob.ctl.park === set && okB ? R(true, set ? "parking brake SET: both main wheel brakes held" : "parking brake OFF: the brakes are the toe brakes again", oa.ctl.park !== ob.ctl.park) : FAIL(`park ${J(ob.ctl)}`);
    }
    case "cabin_heat": case "cabin_air": {
      const ta = oa.cabin.target_c, tb = ob.cabin.target_c;
      const heat = num(B.sw["air.cabin_heat"]);
      // without heat the cabin follows the outside air, and in flight that moves a little with the height (ق190): compared with it
      const still = near(tb - num((B.env || {}).oat_c), ta - num((A.env || {}).oat_c), 0.01);
      if (!ob.eng.running && row.id === "cabin_heat") return still ? NONE("cabin heat: engine stopped, the exhaust shroud gives no heat") : FAIL("heat without engine");
      if (row.id === "cabin_air" && !(heat > 0 && ob.eng.running)) return still ? NONE("cabin air: no heat to mix with (the cabin follows the outside air)") : FAIL("cabin air changed without heat");
      const want = row.id === "cabin_heat" ? Math.sign(op.dv) : -Math.sign(op.dv);
      return Math.sign(tb - ta) === want ? R(true, `${row.id === "cabin_heat" ? "cabin heat" : "fresh air"} ${op.dv > 0 ? "pulled" : "pushed"}: cabin air target ${f2(ta)} -> ${f2(tb)} °C`) : near(ta, tb) && (num(A.sw[row.state_key]) === num(B.sw[row.state_key])) ? NONE("knob at its end") : FAIL(`target ${ta} -> ${tb}`);
    }
    case "alt_static": {
      const on = op.to === "ON";
      if (ob.alt_static !== on) return FAIL(`alt_static ${ob.alt_static}`);
      const env = B.env || {};
      const kcas = num(env.tas_ms) / KT * Math.sqrt(num(env.rho, RHO0) / RHO0);
      const ias = (S) => ctx.indicatedAirspeed(ctx.P, kcas, { flapsDeg: num(S.out.flaps_deg), altStatic: !!S.out.alt_static });
      const ia = ias(A), ib = ias(B);
      return R(true, `alternate static ${on ? "ON" : "OFF"}: instruments on ${on ? "cabin" : "outside"} static${ia !== ib ? `, airspeed reads ${f2(ia)} -> ${f2(ib)} kt` : ""}`, oa.alt_static !== ob.alt_static);
    }
    case "outlet_12v": {
      const plugged = op.to === "PLUGGED";
      if (!B.out.feed.outlet) return NONE("outlet without power");
      const d = ob.elec.loadA - oa.elec.loadA;
      return Math.sign(d) === (plugged ? 1 : -1) ? R(true, `12 V outlet ${plugged ? "in use" : "unplugged"}: bus load ${f2(oa.elec.loadA)} -> ${f2(ob.elec.loadA)} A`) : FAIL(`outlet: load ${oa.elec.loadA} -> ${ob.elec.loadA}`);
    }
    case "elt": {
      const mode = B.sw[row.state_key];
      const tx = mode === "ON" || (ob.elt.triggered && mode !== "RESET");
      if (ob.elt.transmitting !== tx) return FAIL(`ELT transmitting ${ob.elt.transmitting}, want ${tx}`);
      if (B.out.feed.elt_warn && !!ob.lamps.elt !== tx) return FAIL("ELT lamp does not follow");
      // AUTO: the impact switch starts it at elt.auto_g (review B6-B R6); B.env carries the deceleration of the step
      const g = Number(B.env && B.env.impact_g), autoG = ctx.P.v("elt.auto_g");
      if (mode === "AUTO" && Number.isFinite(g)) {
        if (g >= autoG && !(ob.elt.triggered && ob.elt.transmitting)) return FAIL(`ELT AUTO: an impact of ${f2(g)} g (switch at ${autoG} g) did not start it`);
        if (g < autoG && !oa.elt.triggered && ob.elt.triggered) return FAIL(`ELT AUTO: started by ${f2(g)} g, below the switch (${autoG} g)`);
        if (op.kind === "none") return g >= autoG ? R(true, `ELT AUTO: an impact of ${f2(g)} g (switch ${autoG} g) started it${B.out.feed.elt_warn ? ", lamp lit" : ""}`, !oa.elt.transmitting)
          : NONE(`ELT AUTO: ${f2(g)} g is below the impact switch (${autoG} g), it stays armed`);
      }
      const what = op.kind === "release" ? "RESET released: back to AUTO (armed)" : B.sw[row.state_key] === "ON" ? `ON: transmits${B.out.feed.elt_warn ? ", lamp lit" : ""}` : B.sw[row.state_key] === "RESET" ? "RESET: transmission stopped, impact switch re-armed" : "AUTO: armed, transmits after an impact";
      return R(true, `ELT ${what}`, oa.elt.transmitting !== ob.elt.transmitting || op.kind === "move");
    }
    case "display_backup": {
      const on = B.sw[row.state_key] === "ON";
      if (!B.out.pwr.pfd) return NONE("PFD off");
      return ob.disp.reversion === on && (!on || av(B).pfd.shows === "pfd_eis") ? R(true, on ? "DISPLAY BACKUP: reversionary mode, engine strip on the PFD" : "DISPLAY BACKUP off: normal PFD and MFD", oa.disp.reversion !== ob.disp.reversion) : FAIL(`reversion ${ob.disp.reversion}`);
    }
    case "ptt": case "ptt_left": case "hand_mic": {
      const ra = av(A).radio, rb = av(B).radio, au = av(B).audio;
      if (op.kind === "release") return !rb.tx.on && !au.pa_talk ? R(true, "talk switch released: transmission ends", ra.tx.on || av(A).audio.pa_talk) : FAIL("still transmitting");
      if (!op.held) return NONE("not held");
      if (au.pa) return au.pa_talk ? R(true, "talk switch with PA: voice to the cabin speaker") : FAIL("PA talk missing");
      if (!B.out.pwr.audio) return rb.tx.on ? R(true, "talk switch (audio fail-safe): COM1 transmits") : NONE("no audio panel");
      return rb.tx.on && rb.tx.com === au.mic ? R(true, `talk switch held: ${rb.tx.com} transmits on ${f3(rb.tx.mhz)} MHz`) : FAIL(`tx ${J(rb.tx)} mic ${au.mic}`);
    }
    default: return FAIL(`${row.id}: no rule`);
  }
}
function judgeBaro(row, A, B, ctx, op) {
  const k = row.state_key;
  const P = ctx.P;
  const st = P.v("sys.baro_step_inhg");
  if (k === "nav.baro") {
    const pa = av(A).pfd, pb = av(B).pfd;
    if (!(A.out.pwr.pfd || A.out.pwr.mfd)) return NONE("displays off");
    const step = pa.baroUnit === "HPA" ? null : st;
    const d = num(B.out.nav.baro_inhg) - num(A.out.nav.baro_inhg);
    if (step) return near(d, op.clicks * step, 1e-6) || (Math.sign(d) === Math.sign(op.clicks) && pa.baro.std) ? R(true, `BARO: ${pa.baro.text} -> ${pb.baro.text}`) : near(d, 0) ? NONE("BARO at its end") : FAIL(`baro moved ${d}`);
    return Math.sign(pb.baro.hpa - pa.baro.hpa) === Math.sign(op.clicks) ? R(true, `BARO: ${pa.baro.text} -> ${pb.baro.text}`) : FAIL("hPa baro");
  }
  if (k === "nav.sb_baro") { const d = num(B.out.nav.sb_baro_inhg) - num(A.out.nav.sb_baro_inhg); return near(d, op.clicks * st, 1e-6) ? R(true, `standby altimeter: ${f2(A.out.nav.sb_baro_inhg)} -> ${f2(B.out.nav.sb_baro_inhg)} inHg (mechanical, no power)`) : FAIL(`sb baro ${d}`); }
  // GI 275
  const ga = A.out.nav.gi275, gb = B.out.nav.gi275;
  if (!A.out.pwr.gi275) return NONE("GI 275 off");
  if (op.kind === "push") return ga.menu ? (J(ga.menu) !== J(gb.menu) || ga.unit !== gb.unit ? R(true, `GI 275 push: menu item ${ga.menu.items[ga.menu.item]} picked${ga.unit !== gb.unit ? `, unit ${gb.unit}` : ""}`) : FAIL("menu item not picked")) : gb.menu ? R(true, `GI 275 push: menu opened (battery ${gb.batt_pct} %)`) : FAIL("no menu");
  if (op.kind === "release") return NONE("released");
  if (ga.menu) return gb.menu && gb.menu.item !== ga.menu.item ? R(true, `GI 275 knob: menu ${ga.menu.items[ga.menu.item]} -> ${gb.menu.items[gb.menu.item]}`) : FAIL("menu item not moved");
  const d = num(B.out.nav.gi275_baro_inhg) - num(A.out.nav.gi275_baro_inhg);
  return ga.unit === "IN" ? (near(d, op.clicks * st, 1e-6) ? R(true, `GI 275 baro: ${f2(A.out.nav.gi275_baro_inhg)} -> ${f2(B.out.nav.gi275_baro_inhg)} inHg`) : FAIL(`gi baro ${d}`)) : Math.sign(gb.hpa - ga.hpa) === Math.sign(op.clicks) ? R(true, `GI 275 baro: ${ga.hpa} -> ${gb.hpa} hPa`) : FAIL("gi hpa");
}
function judgeBugs(row, A, B, ctx, op) {
  const k = row.state_key;
  const a = av(A), b = av(B);
  const env = B.env || A.env || {};
  if (k === "nav.crs") {
    if (!(A.out.pwr.pfd || A.out.pwr.mfd)) return NONE("displays off");
    const src = a.pfd.cdi.source;
    if (src === "GPS") {
      if (!a.pfd.obs.on) return J(a.pfd.navCrs) === J(b.pfd.navCrs) && J(a.pfd.obs) === J(b.pfd.obs) ? NONE("CRS on GPS without OBS: the course comes from the flight plan") : FAIL("crs on gps changed something");
      return J(a.pfd.obs) !== J(b.pfd.obs) ? R(true, `CRS in OBS: course ${a.pfd.obs.crs} -> ${b.pfd.obs.crs}`) : FAIL("obs crs unchanged");
    }
    const ca = a.pfd.navCrs[src], cb = b.pfd.navCrs[src];
    if (op.kind === "push") {
      const n = a.nav[src === "NAV2" ? "nav2" : "nav1"] || {};
      const want = n.kind === "LOC" ? Math.round(num(n.crs)) : Math.round(num(n.bearing_to));
      return (near(wrap360(cb), wrap360(want), 1) || cb !== ca) ? R(true, `CRS push on ${src}: course ${ca} -> ${cb} (${n.kind === "LOC" ? "localizer course" : "centres the needle, TO"})`, cb !== ca) : FAIL(`crs push ${ca} -> ${cb}`);
    }
    if (op.kind !== "turn") return NONE("released");
    return wrap360(cb) === wrap360(ca + op.clicks) ? R(true, `CRS on ${src}: course ${ca} -> ${cb}`) : FAIL(`crs ${ca} -> ${cb}, clicks ${op.clicks}`);
  }
  const apa = a.ap || {}, apb = b.ap || {};
  if (A.out.pwr.ap === false && apa.unavailable_why === "power") return NONE("no autopilot power");
  if (k === "ap.hdg_bug") {
    if (op.kind === "push") { const want = wrap360(num(env.hdg_deg)); return apb.hdg_bug === want ? R(true, `HDG push: bug synced to the heading ${want}`, apa.hdg_bug !== want) : FAIL(`hdg sync ${apb.hdg_bug} want ${want}`); }
    if (op.kind !== "turn") return NONE("released");
    return apb.hdg_bug === wrap360(apa.hdg_bug + op.clicks) ? R(true, `HDG: bug ${apa.hdg_bug} -> ${apb.hdg_bug}`) : FAIL(`hdg ${apa.hdg_bug} -> ${apb.hdg_bug}`);
  }
  // ALT SEL (inner = sys.ap_alt_sel_step_ft, outer = afcs.alt_sel_outer_ft)
  const P = ctx.P;
  const st = k === "ap.alt_sel_outer" ? P.v("afcs.alt_sel_outer_ft") : P.v("sys.ap_alt_sel_step_ft");
  const [lo, hi] = P.v("sys.ap_alt_sel_range_ft");
  const want = Math.min(hi, Math.max(lo, num(apa.alt_sel) + op.clicks * st));
  return apb.alt_sel === want ? R(true, `ALT SEL ${k.endsWith("outer") ? "outer" : "inner"}: ${apa.alt_sel} -> ${apb.alt_sel} ft`, apa.alt_sel !== apb.alt_sel) : FAIL(`alt sel ${apa.alt_sel} -> ${apb.alt_sel}, want ${want}`);
}

const RADIO_KEYS = /^radio\.(com|nav)_(outer|inner|swap|vol)$/;
const DISPLAY_WHY = {
  magnetic_compass: "a magnetic compass: it is read, not operated (no power)",
  aoa: "the AoA indicator: lights that are read, not operated",
  pfd: "the PFD screen area: its keys and knobs are their own rows",
  mfd: "the MFD screen area: its keys and knobs are their own rows",
  eis: "the engine strip of the MFD: data that is read",
  sb_asi: "the standby airspeed indicator: a gauge (pitot-static)", sb_ai: "the standby attitude indicator: a gauge (vacuum)",
  sb_alt: "the standby altimeter: a gauge; its knob is the row sb_alt_baro",
  gi275: "the GI 275 electronic standby screen: its knob is the row gi275_knob",
  hour_meter: "the Hobbs meter: it counts, nothing to operate",
};
// what a display row shows, read from out (the display is "working" when its source is there)
export function readDisplay(row, S) {
  const o = S.out;
  switch (row.id) {
    case "magnetic_compass": return R(true, "reads the heading by itself (no power needed)", false);
    case "aoa": return R(true, "lights from the flight model's angle of attack (main bus)", false);
    case "pfd": return R(o.av.pfd.phase !== "off", `PFD ${o.av.pfd.phase}`, false);
    case "mfd": return R(o.av.mfd.phase !== "off", `MFD ${o.av.mfd.phase}`, false);
    case "eis": return R(!!o.eis.valid, `engine data ${o.eis.valid ? "valid" : "red X"}`, false);
    case "sb_asi": case "sb_alt": return R(true, "pitot-static gauge, no power needed", false);
    case "sb_ai": return R(num(o.vac_inhg) > 0, `vacuum ${f2(o.vac_inhg)} inHg`, false);
    case "gi275": return R(!!o.pwr.gi275, `GI 275 ${o.pwr.gi275 ? "on" : "off"}`, false);
    case "hour_meter": return R(Number.isFinite(o.eng.hobbs_h), `${f2(o.eng.hobbs_h)} h`, false);
    default: return R(true, "display", false);
  }
}
export const displayWhy = (row) => DISPLAY_WHY[row.id] || "a display: read, not operated";

export function judge(row, A, B, ctx) {
  if (row.type === "display") return readDisplay(row, B);
  const op = opOf(row, A, B);
  const k = row.state_key || "";
  try {
    if (/softkey_\d+$/.test(row.id)) return judgeSoftkey(row, A, B, ctx, op);
    if (/^(fms|mfd)\.(direct_to|menu|fpl|proc|clr|ent|outer|inner|fms_outer|fms_inner|joystick)$/.test(k)) return judgeFms(row, A, B, ctx, op);
    if (RADIO_KEYS.test(k)) return judgeRadio(row, A, B, ctx, op);
    if (k.startsWith("audio.")) return judgeAudio(row, A, B, ctx, op);
    if (/^ap\.(key_|cws|disc)/.test(k)) return judgeAfcs(row, A, B, ctx, op);
    if (/^(nav\.crs|ap\.hdg_bug|ap\.alt_sel)/.test(k)) return judgeBugs(row, A, B, ctx, op);
    if (/^nav\.(baro|sb_baro|gi275_baro)$/.test(k)) return judgeBaro(row, A, B, ctx, op);
    if (row.group === "breakers") return judgeBreaker(row, A, B, ctx, op);
    if (/^(master_bat|master_alt|stby_batt|avn_bus1|avn_bus2)$/.test(row.id)) return op.kind === "release" ? judgeElec(row, A, B, ctx, { ...op, to: B.sw[k] }) : op.kind === "move" ? judgeElec(row, A, B, ctx, op) : NONE("not moved");
    if (/^(fuel_pump|pitot_heat|beacon|land|taxi|nav_lights|strobe)$/.test(row.id)) return op.kind === "move" ? judgeLoadSwitch(row, A, B, ctx, op) : NONE("not moved");
    if (/^(dim_|chart_light)/.test(row.id)) return judgeDimmer(row, A, B, ctx, op);
    if (/^(ignition|throttle|mixture)$/.test(row.id)) return judgeEngine(row, A, B, ctx, op);
    if (/^fuel_(shutoff|selector)$/.test(row.id)) return op.kind === "move" ? judgeFuel(row, A, B, ctx, op) : NONE("not moved");
    return judgeOther(row, A, B, ctx, op);
  } catch (e) {
    return FAIL(`${row.id}: judge error ${e && e.message}`);
  }
}
void SPRING;
