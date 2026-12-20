// node --test tests/sim/ : sim/avionics.js, the display units (PFD/MFD). Every softkey action of data/avionics.json and
// every window, in the parked cockpit and in flight; power, reversion, determinism and serialize/restore.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createGdu, createAvionics } from "../../sim/avionics.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const AV = JSON.parse(fs.readFileSync(ROOT + "data/avionics.json", "utf8"));
const W = JSON.parse(fs.readFileSync(ROOT + "data/world.json", "utf8"));
const P = makeParams(JSON.parse(fs.readFileSync(ROOT + "data/c172s-training-values.json", "utf8")));
const SRC = fs.readFileSync(ROOT + "sim/avionics.js", "utf8");

const ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const RADIO = { nav_active: 110.5, nav_stby: 113.9, com_active: 120.15, com_stby: 118.5, mic: "COM1" };
const RADIO2 = { nav1: { active: 110.5, stby: 113.9 }, nav2: { active: 113.9, stby: 116.4 }, com1: { active: 120.15, stby: 118.5 }, com2: { active: 121.85, stby: 125.35 }, mic: "COM1" };
const PARKED = {
  t: 0, x_m: -60, z_m: 215, alt_ft: 600, palt_ft: 600, ias_kt: 0, tas_kt: 0, gs_kt: 0, vs_fpm: 0, hdg_deg: 360, trk_deg: 360,
  pitch_deg: 0, roll_deg: 0, onGround: true, oat_c: 15, wind_dir: 270, wind_kt: 8, g_load: 1, traffic: [], radio: RADIO2,
  eng: { rpm: 0, ff_gph: 0, egt_f: 80, cht_f: 80 },
};
const FLIGHT = {
  t: 600, x_m: 15000, z_m: 0, alt_ft: 3000, palt_ft: 3000, ias_kt: 105, tas_kt: 110, gs_kt: 110, vs_fpm: 0, hdg_deg: 270, trk_deg: 270,
  pitch_deg: 2, roll_deg: 0, onGround: false, oat_c: 10, wind_dir: 250, wind_kt: 12, g_load: 1,
  traffic: [{ x_m: 12000, z_m: 600, alt_ft: 3400, trk_deg: 90, gs_kt: 100 }], radio: RADIO2,
  eng: { rpm: 2400, ff_gph: 9, egt_f: 1350, cht_f: 380 },
};
const ENVS = [["parked", PARKED], ["flight", FLIGHT]];
const PWR = { pfd: true, mfd: true, com1: true, com2: true, nav1: true, nav2: true, xpdr: true, audio: true, ap: true, adc: true, ahrs: true, dme: true, gps: true };
const CHK = {
  groups: [
    { name: "NORMAL", lists: [{ name: "BEFORE TAKEOFF", items: ["Doors", "Flaps", "Trim"] }, { name: "CRUISE", items: ["Power", "Mixture"] }] },
    { name: "EMERGENCY", emergency: true, lists: [{ name: "ENGINE FIRE", items: ["Mixture", "Fuel shutoff"] }] },
  ],
};

// ---------------------------------------------------------------------------------------------------- helpers
function mk(env, o = {}) {
  const g = createGdu(P, { data: AV, world: W, start: "running", checklists: CHK, ...o });
  g.step(0.1, env, PWR);
  return g;
}
const S = (g, dt, env, pwr = PWR) => g.step(dt, env, pwr);
const key = (g, k, kind = "press", arg) => g.input(kind, k, arg);
const unitKey = (u, k) => (u === "pfd" ? "fms." + k : "mfd." + (k === "outer" || k === "inner" ? "fms_" + k : k));
const turn = (g, u, k, n) => g.input("turn", unitKey(u, k), n);
const labels = (g, u) => g.out[u].softkeys.map((k) => k.label);
const skIndex = (g, u, label) => labels(g, u).indexOf(label);
function pressLabel(g, u, label) {
  const i = skIndex(g, u, label);
  assert.ok(i >= 0, `${u}: no softkey ${label} in [${labels(g, u).join("|")}] at level ${g.out[u].level}`);
  return key(g, `${u}.softkey_${i + 1}`);
}
function pathTo(d, root, target) {
  const prev = new Map([[root, null]]);
  const q = [root];
  while (q.length) {
    const lv = q.shift();
    (AV.softkeys[d][lv] || []).forEach((e, i) => {
      if (e.action && e.action.startsWith("goto:")) { const nx = e.action.slice(5); if (!prev.has(nx)) { prev.set(nx, [lv, i]); q.push(nx); } }
    });
  }
  if (!prev.has(target)) return null;
  const path = [];
  let cur = target;
  while (prev.get(cur)) { const [lv, i] = prev.get(cur); path.unshift(i + 1); cur = lv; }
  return path;
}
function gotoPage(g, id) {
  if (g.out.mfd.page.id === id) return;
  if (g.out.mfd.page.id === "checklist") key(g, "mfd.clr", "press", "hold");       // the knobs move the checklist cursor there
  if (g.out.mfd.page.id === id) return;
  if (id === "fpl_active" || id === "fpl_catalog") {
    if (!g.out.mfd.page.id.startsWith("fpl_")) key(g, "mfd.fpl");
    for (let i = 0; i < 3 && g.out.mfd.page.id !== id; i++) turn(g, "mfd", "inner", 1);
    assert.equal(g.out.mfd.page.id, id);
    return;
  }
  if (g.out.mfd.page.id.startsWith("fpl_")) key(g, "mfd.fpl");
  const grp = AV.pages.mfd.groups.find((x) => x.pages.some((p) => p.id === id));
  const gid = grp ? grp.id : "CHKLIST";
  for (let i = 0; i < 12 && g.out.mfd.page.group !== gid; i++) {
    if (g.out.mfd.page.id === "checklist") key(g, "mfd.clr", "press", "hold"); else turn(g, "mfd", "outer", 1);
  }
  for (let i = 0; i < 12 && g.out.mfd.page.id !== id; i++) turn(g, "mfd", "inner", 1);
  assert.equal(g.out.mfd.page.id, id);
}
const ALL_PAGES = AV.pages.mfd.groups.flatMap((x) => x.pages).concat(AV.pages.mfd.fpl_key.pages, [AV.pages.mfd.checklist_page]);
const PAGE_OF = { PAGE_BASIC: "int_info" };
function reach(g, d, lv) {
  if (g.out[d].level === lv) return;
  if (d === "pfd") {
    const rev = AV.softkey_levels.pfd[lv].when === "reversion";
    if (rev && !g.out.reversion) key(g, "disp.backup");
    const root = g.out.reversion ? "top_rev" : "top";
    for (let i = 0; i < 6 && g.out.pfd.level !== root; i++) { const b = skIndex(g, "pfd", "BACK"); if (b < 0) break; key(g, `pfd.softkey_${b + 1}`); }
    const path = pathTo("pfd", root, lv);
    assert.ok(path, `no path to pfd.${lv}`);
    for (const n of path) key(g, `pfd.softkey_${n}`);
  } else {
    const m = AV.softkey_levels.mfd[lv];
    const here = ALL_PAGES.find((p) => p.id === g.out.mfd.page.id);
    const page = (m && m.page) || PAGE_OF[lv] || (here && pathTo("mfd", here.softkeys, lv) ? here : ALL_PAGES.find((p) => pathTo("mfd", p.softkeys, lv))).id;
    gotoPage(g, page);
    const root = ALL_PAGES.find((p) => p.id === page).softkeys;
    for (let i = 0; i < 6 && g.out.mfd.level !== root; i++) { const b = skIndex(g, "mfd", "BACK"); if (b < 0) break; key(g, `mfd.softkey_${b + 1}`); }
    const path = pathTo("mfd", root, lv);
    assert.ok(path, `no path to mfd.${lv}`);
    for (const n of path) key(g, `mfd.softkey_${n}`);
  }
  assert.equal(g.out[d].level, lv, `reached ${d}.${lv}`);
}
// press the softkey with this action on the row; returns its index
function act(g, d, lv, action) {
  reach(g, d, lv);
  const i = AV.softkeys[d][lv].findIndex((e) => e.action === action || (e.label_alt || []).some((a) => a.action === action));
  assert.ok(i >= 0, `${d}.${lv}: no key for ${action}`);
  assert.ok(g.out[d].softkeys[i].enabled, `${d}.${lv}.${i + 1} (${action}) enabled`);
  assert.equal(key(g, `${d}.softkey_${i + 1}`), true, `${action} did something`);
  return i;
}
function menuRun(g, u, label) {
  key(g, unitKey(u, "menu"));
  const M = g.out[u].menu;
  assert.ok(M && M.items, `${u} menu open`);
  const i = M.items.findIndex((x) => x.label === label);
  assert.ok(i >= 0, `menu item ${label} in ${M.items.map((x) => x.label).join("|")}`);
  if (i) turn(g, u, "outer", i);
  return key(g, unitKey(u, "ent"));
}
function type(g, u, text) {
  [...text].forEach((ch, j) => {
    if (j) turn(g, u, "outer", 1);
    turn(g, u, "inner", ALPHA.indexOf(ch) + 1);
  });
}
const ackConfirm = (g, u) => { assert.ok(g.out[u].confirm, `${u}: a confirmation is asked`); key(g, unitKey(u, "ent")); assert.equal(g.out[u].confirm, null); };
const legs = (g) => g.out.mfd.fpl.legs.map((L) => L.ident);
function withPlan(g, env, ids = ["XSDR", "XDR", "XNAJM", "XNKL"]) {
  g.nav.fpl.load(ids, { pos: [env.x_m, env.z_m] });
  S(g, 0.1, env);
}
const usedActions = () => {
  const s = new Set();
  for (const d of ["pfd", "mfd"]) for (const row of Object.values(AV.softkeys[d])) for (const e of row) { if (e.action) s.add(e.action); for (const a of e.label_alt || []) if (a.action) s.add(a.action); }
  for (const d of ["pfd", "mfd"]) for (const m of Object.values(AV.softkey_levels[d])) if (m.on_enter) s.add(m.on_enter);
  for (const [c, m] of Object.entries(AV.menus)) if (c !== "rules") for (const it of m.items) s.add(it.action);
  return s;
};

// ---------------------------------------------------------------------------------------------------- one test per action
const T = {};
T["alerts"] = (env) => {
  const g = mk(env);
  S(g, 0.1, { ...env, annun: ["LOW VACUUM"] });
  assert.equal(g.out.pfd.softkeys[11].label, "CAUTION");
  assert.ok(g.out.sounds.some((s) => s.kind === "caution_chime"));
  key(g, "pfd.softkey_12");
  assert.equal(g.out.pfd.softkeys[11].label, "ALERTS");
  assert.equal(g.out.pfd.alerts.list[0].ack, true);
  S(g, 0.1, { ...env, annun: ["LOW VACUUM", "OIL PRESSURE"] });
  assert.equal(g.out.pfd.softkeys[11].label, "WARNING");
  assert.equal(g.out.alertTone, "warning");
  key(g, "pfd.softkey_12");
  assert.equal(g.out.alertTone, null, "the press stops the tone");
  key(g, "pfd.softkey_12");
  assert.equal(g.out.pfd.window.kind, "alerts");
  assert.deepEqual(g.out.pfd.alerts.list.map((a) => a.text), ["OIL PRESSURE", "LOW VACUUM"]);
  key(g, "pfd.softkey_12");
  assert.equal(g.out.pfd.window, null);
};
T["back"] = (env) => { const g = mk(env); reach(g, "pfd", "WIND"); pressLabel(g, "pfd", "BACK"); assert.equal(g.out.pfd.level, "PFD"); pressLabel(g, "pfd", "BACK"); assert.equal(g.out.pfd.level, "top"); };
T["baro:std"] = (env) => { const g = mk(env); act(g, "pfd", "PFD", "baro:std"); assert.equal(g.out.pfd.stdBaro, true); assert.equal(g.out.baroRequest.inhg, P.v("av.std_baro_inhg")); key(g, "nav.baro", "turn", 1); assert.equal(g.out.pfd.stdBaro, false); };
T["baro:unit:hpa"] = (env) => { const g = mk(env); act(g, "pfd", "ALT_UNIT", "baro:unit:hpa"); assert.equal(g.out.pfd.baroUnit, "HPA"); };
T["baro:unit:in"] = (env) => { const g = mk(env); act(g, "pfd", "ALT_UNIT", "baro:unit:hpa"); act(g, "pfd", "ALT_UNIT", "baro:unit:in"); assert.equal(g.out.pfd.baroUnit, "IN"); };
function chkOpen(env) { const g = mk(env); act(g, "mfd", "top", "goto:CHKLIST"); assert.equal(g.out.mfd.page.id, "checklist"); return g; }
T["chk:open"] = (env) => { const g = chkOpen(env); assert.equal(g.out.mfd.level, "CHKLIST"); assert.equal(g.out.mfd.chklist.available, true); };
T["chk:check"] = (env) => {
  const g = chkOpen(env);
  pressLabel(g, "mfd", "CHECK");
  assert.deepEqual(g.out.mfd.chklist.items.map((i) => i.checked), [true, false, false]);
  assert.equal(g.out.mfd.chklist.item, 1);
  key(g, "mfd.ent"); key(g, "mfd.ent");
  assert.equal(g.out.mfd.chklist.finished, true, "*Checklist Finished* once every item is checked (CRG p105 step 7)");
  assert.equal(g.out.mfd.chklist.goNext, false, "the cursor stays on the last item");
  key(g, "mfd.ent");
  assert.equal(g.out.mfd.chklist.goNext, true, "ENT: GO TO NEXT CHECKLIST? under the cursor (step 8)");
  key(g, "mfd.ent");
  assert.equal(g.out.mfd.chklist.list, 1, "GO TO NEXT CHECKLIST? + ENT opens the next list (step 9)");
};
T["chk:uncheck"] = (env) => {
  const g = chkOpen(env);
  pressLabel(g, "mfd", "CHECK");
  turn(g, "mfd", "inner", -1);
  assert.equal(g.out.mfd.softkeys[skIndex(g, "mfd", "UNCHECK")].label, "UNCHECK");
  pressLabel(g, "mfd", "UNCHECK");
  assert.equal(g.out.mfd.chklist.items[0].checked, false);
  assert.ok(skIndex(g, "mfd", "CHECK") >= 0);
};
T["chk:emergency"] = (env) => { const g = chkOpen(env); act(g, "mfd", "CHKLIST", "chk:emergency"); assert.equal(g.out.mfd.chklist.groups[g.out.mfd.chklist.group].emergency, true); };
T["chk:return"] = (env) => {
  const g = chkOpen(env);
  turn(g, "mfd", "outer", -1); turn(g, "mfd", "inner", 1); key(g, "mfd.ent");   // the first item -> CHECKLIST, the second list
  assert.equal(g.out.mfd.chklist.list, 1);
  pressLabel(g, "mfd", "EMERGCY");
  act(g, "mfd", "CHKLIST", "chk:return");
  assert.equal(g.out.mfd.chklist.group, 0);
  assert.equal(g.out.mfd.chklist.list, 1);
};
T["chk:exit"] = (env) => { const g = mk(env); gotoPage(g, "trip_planning"); pressLabel(g, "mfd", "CHKLIST"); act(g, "mfd", "CHKLIST", "chk:exit"); assert.equal(g.out.mfd.page.id, "trip_planning"); };
T["chk:uncheck_all"] = (env) => { const g = chkOpen(env); pressLabel(g, "mfd", "CHECK"); pressLabel(g, "mfd", "CHECK"); menuRun(g, "mfd", "Uncheck All Items"); assert.ok(g.out.mfd.chklist.items.every((i) => !i.checked)); };
T["chk:reset_all"] = (env) => {
  const g = chkOpen(env);
  pressLabel(g, "mfd", "CHECK");
  pressLabel(g, "mfd", "EMERGCY"); key(g, "mfd.ent"); pressLabel(g, "mfd", "CHECK");
  menuRun(g, "mfd", "Reset All Checklists");
  assert.ok(g.out.mfd.chklist.items.every((i) => !i.checked));
  pressLabel(g, "mfd", "RETURN");
  assert.ok(g.out.mfd.chklist.items.every((i) => !i.checked));
};
T["cycle:brg1"] = (env) => { const g = mk(env); const seq = []; for (let i = 0; i < 3; i++) { act(g, "pfd", "PFD", "cycle:brg1"); seq.push(g.out.pfd.brg1.src); } assert.deepEqual(seq, ["nav1", "gps", "off"]); };
T["cycle:brg2"] = (env) => {
  const g = mk(env); act(g, "pfd", "PFD", "cycle:brg2"); S(g, 0.1, env);
  assert.equal(g.out.pfd.brg2.src, "nav2");
  assert.equal(g.out.pfd.brg2.ident, "XDR");
  assert.ok(g.out.pfd.brg2.valid && g.out.pfd.brg2.brg_deg >= 0);
};
T["cycle:cdi"] = (env) => {
  const g = mk(env);
  act(g, "pfd", "top", "cycle:cdi");
  assert.equal(g.out.pfd.cdi.source, "NAV1");
  assert.deepEqual({ kind: g.out.radioTuneRequest.kind, radio: g.out.radioTuneRequest.radio }, { kind: "radio_box", radio: "nav1" });
  S(g, 0.1, env);
  assert.equal(g.out.nav.cdi.label, "LOC1");
  act(g, "pfd", "top", "cycle:cdi");
  assert.equal(g.out.radioTuneRequest.radio, "nav2");
  S(g, 0.1, env);
  assert.equal(g.out.nav.cdi.label, "VOR2");
  act(g, "pfd", "top", "cycle:cdi");
  assert.equal(g.out.pfd.cdi.source, "GPS");
};
T["cycle:inset_dcltr"] = (env) => { const g = mk(env); const l = []; for (let i = 0; i < 4; i++) { act(g, "pfd", "INSET", "cycle:inset_dcltr"); l.push(g.out.pfd.softkeys[1].label + ":" + g.out.pfd.inset.dcltr); } assert.deepEqual(l, ["DCLTR-1:1", "DCLTR-2:2", "DCLTR-3:3", "DCLTR:0"]); };
T["cycle:inset_traffic"] = (env) => { const g = mk(env); const l = []; for (let i = 0; i < 3; i++) { const k = act(g, "pfd", "INSET", "cycle:inset_traffic"); l.push(g.out.pfd.softkeys[k].label + ":" + g.out.pfd.inset.traffic); } assert.deepEqual(l, ["TRFC-1:overlay", "TRFC-2:traffic_map", "TRAFFIC:off"]); };
T["cycle:map_airways"] = (env) => { const g = mk(env); const l = []; for (let i = 0; i < 4; i++) { const k = act(g, "mfd", "MAP", "cycle:map_airways"); l.push(g.out.mfd.softkeys[k].label + ":" + g.out.mfd.map.airways); } assert.deepEqual(l, ["AIRWY ON:all", "AIRWY LO:low", "AIRWY HI:high", "AIRWAYS:off"]); };
T["cycle:map_dcltr"] = (env) => { const g = mk(env); const k = act(g, "mfd", "top", "cycle:map_dcltr"); assert.equal(g.out.mfd.map.dcltr, 1); assert.equal(g.out.mfd.softkeys[k].label, "DCLTR-1"); };
function dtoTo(g, u, ident) {
  key(g, unitKey(u, "direct_to"));
  assert.equal(g.out[u].window.kind, "dto");
  type(g, u, ident);
  assert.equal(g.out[u].window.ident, ident);
  key(g, unitKey(u, "ent"));
  assert.equal(g.out[u].window.field, "act");
  key(g, unitKey(u, "ent"));
  assert.equal(g.out[u].window, null);
}
T["dto:cancel"] = (env) => {
  const g = mk(env);
  withPlan(g, env);
  dtoTo(g, "pfd", "XJB");
  S(g, 0.1, env);
  assert.equal(g.out.nav.gps.active, "XJB");
  key(g, "fms.direct_to");
  menuRun(g, "pfd", "Cancel Direct-To NAV");
  S(g, 0.1, env);
  assert.equal(g.nav.fpl.dto, null);
  assert.ok(["XDR", "XNAJM", "XNKL"].includes(g.out.nav.gps.active), "the flight plan resumes");
};
function engEnv(env, egt) { return { ...env, eng: { ...env.eng, egt_cyl_f: egt } }; }
T["eis:engine"] = (env) => { const g = mk(env); act(g, "mfd", "LEAN", "goto:ENGINE"); assert.equal(g.out.mfd.engine.page, "ENGINE"); };
T["eis:lean"] = (env) => { const g = mk(env); act(g, "mfd", "ENGINE", "goto:LEAN"); assert.equal(g.out.mfd.engine.page, "LEAN"); };
T["eis:system"] = (env) => { const g = mk(env); act(g, "mfd", "ENGINE", "goto:SYSTEM"); assert.equal(g.out.mfd.engine.page, "SYSTEM"); };
T["eis:cyl_slct"] = (env) => {
  const g = mk(env);
  S(g, 0.1, engEnv(env, [1300, 1340, 1320, 1310]));
  assert.equal(g.out.mfd.engine.hotEgt, 1);
  act(g, "mfd", "LEAN", "eis:cyl_slct");
  assert.equal(g.out.mfd.engine.cylSel, 2);
  pressLabel(g, "mfd", "CYL SLCT");
  assert.equal(g.out.mfd.engine.cylSel, 3);
  S(g, P.v("av.cyl_slct_auto_s") + 0.5, engEnv(env, [1300, 1340, 1320, 1310]));
  assert.equal(g.out.mfd.engine.cylSel, null, "back to automatic after a while");
};
T["eis:assist"] = (env) => {
  const g = mk(env);
  const base = [1300, 1340, 1320, 1310];
  S(g, 0.1, engEnv(env, base));
  act(g, "mfd", "LEAN", "eis:assist");
  assert.equal(g.out.mfd.engine.assist.on, true);
  assert.equal(g.out.mfd.softkeys[skIndex(g, "mfd", "CYL SLCT")].enabled, false, "CYL SLCT disabled while ASSIST is on");
  S(g, 1, engEnv(env, base.map((v) => v + 30)));
  S(g, 1, engEnv(env, [1330, 1360, 1350, 1340]));       // cylinder 2 falls by 10 from 1370: the first to peak
  assert.equal(g.out.mfd.engine.assist.peakCyl, 1);
  assert.equal(g.out.mfd.engine.assist.peak_f, 1370);
  assert.equal(g.out.mfd.engine.assist.dpeak_f, -10);
  S(g, 1, engEnv(env, [1340, 1380, 1360, 1350]));
  assert.equal(g.out.mfd.engine.assist.peak_f, 1370, "an exceeded peak is not updated");
  assert.equal(g.out.mfd.engine.assist.dpeak_f, 10);
  pressLabel(g, "mfd", "ASSIST");
  assert.equal(g.out.mfd.engine.assist.on, false);
};
for (const n of [-10, -1, 1, 10]) {
  const a = `eng:gal:${n > 0 ? "+" : ""}${n}`;
  T[a] = (env) => {
    const g = mk(env);
    act(g, "mfd", "GAL_REM", "eng:gal:-10");
    const r0 = g.out.mfd.engine.galRem;
    act(g, "mfd", "GAL_REM", a);
    assert.ok(Math.abs(g.out.mfd.engine.galRem - Math.min(P.v("fuel.usable"), r0 + n)) < 1e-9, a);
  };
}
T["eng:gal:full"] = (env) => { const g = mk(env); act(g, "mfd", "GAL_REM", "eng:gal:-10"); const k = act(g, "mfd", "GAL_REM", "eng:gal:full"); assert.equal(g.out.mfd.engine.galRem, P.v("fuel.usable")); assert.equal(g.out.mfd.softkeys[k].label, `${P.v("fuel.usable")} GAL`); };
T["eng:gal:tabs"] = (env) => { const g = mk(env); const k = act(g, "mfd", "GAL_REM", "eng:gal:tabs"); const v = 2 * P.v("fuel.reduced_usable_per_tank"); assert.equal(g.out.mfd.engine.galRem, v); assert.equal(g.out.mfd.softkeys[k].label, `${v} GAL`); };
T["eng:rst_fuel"] = (env) => {
  const g = mk(env);
  const u0 = g.out.mfd.engine.galUsed;
  const r0 = g.out.mfd.engine.galRem;
  S(g, 3600, { ...env, eng: { ...env.eng, ff_gph: 8 } });
  assert.ok(Math.abs(g.out.mfd.engine.galUsed - u0 - 8) < 1e-6, "totalizer from fuel flow");
  assert.ok(Math.abs(g.out.mfd.engine.galRem - (r0 - 8)) < 1e-6);
  act(g, "mfd", "SYSTEM", "eng:rst_fuel");
  assert.equal(g.out.mfd.engine.galUsed, 0);
  assert.equal(g.out.mfd.engine.galRem, P.v("fuel.usable"));
};
function fplPage(g, env) { withPlan(g, env); gotoPage(g, "fpl_active"); key(g, "mfd.fms_push"); assert.ok(g.out.mfd.fpl.cursor); }
T["fpl:activate_leg"] = (env) => {
  const g = mk(env);
  fplPage(g, env);
  const row = g.out.mfd.fpl.cursor.row;
  turn(g, "mfd", "outer", 2);
  assert.equal(g.out.mfd.fpl.cursor.row, row + 1);
  act(g, "mfd", "FPL_ACTIVE", "fpl:activate_leg");
  ackConfirm(g, "mfd");
  assert.equal(g.nav.fpl.active, row + 1);
  // the PFD way: FPL window, MENU, Activate Leg
  key(g, "fms.fpl"); turn(g, "pfd", "outer", 2);
  menuRun(g, "pfd", "Activate Leg"); ackConfirm(g, "pfd");
  assert.equal(g.nav.fpl.active, row + 2);
};
function catWithPlan(g, env) { withPlan(g, env); gotoPage(g, "fpl_active"); menuRun(g, "mfd", "Store Flight Plan"); ackConfirm(g, "mfd"); gotoPage(g, "fpl_catalog"); assert.deepEqual(g.out.mfd.page.catalog.plans[0], ["XSDR", "XDR", "XNAJM", "XNKL"]); }
T["fpl:store"] = (env) => { const g = mk(env); catWithPlan(g, env); };
T["fpl:cat_activate"] = (env) => { const g = mk(env); catWithPlan(g, env); g.nav.fpl.clear(); act(g, "mfd", "FPL_CATALOG", "fpl:cat_activate"); ackConfirm(g, "mfd"); assert.deepEqual(legs(g), ["XSDR", "XDR", "XNAJM", "XNKL"]); assert.equal(g.out.mfd.page.id, "fpl_active"); };
T["fpl:cat_copy"] = (env) => { const g = mk(env); catWithPlan(g, env); act(g, "mfd", "FPL_CATALOG", "fpl:cat_copy"); ackConfirm(g, "mfd"); assert.equal(g.out.mfd.page.catalog.plans.filter(Boolean).length, 2); };
T["fpl:cat_delete"] = (env) => { const g = mk(env); catWithPlan(g, env); act(g, "mfd", "FPL_CATALOG", "fpl:cat_delete"); ackConfirm(g, "mfd"); assert.equal(g.out.mfd.page.catalog.plans.filter(Boolean).length, 0); };
T["fpl:cat_invert"] = (env) => { const g = mk(env); catWithPlan(g, env); act(g, "mfd", "FPL_CATALOG", "fpl:cat_invert"); ackConfirm(g, "mfd"); assert.deepEqual(legs(g), ["XNKL", "XNAJM", "XDR", "XSDR"]); gotoPage(g, "fpl_catalog"); assert.deepEqual(g.out.mfd.page.catalog.plans[0], ["XSDR", "XDR", "XNAJM", "XNKL"], "the stored plan stays"); };
T["fpl:cat_edit"] = (env) => {
  const g = mk(env); catWithPlan(g, env);
  act(g, "mfd", "FPL_CATALOG", "fpl:cat_edit");
  assert.ok(g.out.mfd.page.catalog.edit);
  key(g, "mfd.clr");
  assert.deepEqual(g.out.mfd.page.catalog.plans[0], ["XDR", "XNAJM", "XNKL"], "CLR removes the waypoint under the cursor");
  turn(g, "mfd", "inner", 1); type(g, "mfd", "XJB"); key(g, "mfd.ent");
  assert.deepEqual(g.out.mfd.page.catalog.plans[0], ["XJB", "XDR", "XNAJM", "XNKL"]);
};
T["fpl:new"] = (env) => {
  const g = mk(env); gotoPage(g, "fpl_catalog");
  act(g, "mfd", "FPL_CATALOG", "fpl:new");
  assert.deepEqual(g.out.mfd.page.catalog.plans, [[]]);
  key(g, "mfd.fms_push"); key(g, "mfd.fms_push");
  menuRun(g, "mfd", "Create New Flight Plan");
  assert.equal(g.out.mfd.page.catalog.plans.length, 2);
};
T["fpl:delete"] = (env) => { const g = mk(env); withPlan(g, env); gotoPage(g, "fpl_active"); menuRun(g, "mfd", "Delete Flight Plan"); ackConfirm(g, "mfd"); assert.deepEqual(legs(g), []); };
T["fpl:invert"] = (env) => { const g = mk(env); withPlan(g, env); key(g, "fms.fpl"); menuRun(g, "pfd", "Invert Flight Plan"); ackConfirm(g, "pfd"); assert.deepEqual(legs(g), ["XNKL", "XNAJM", "XDR", "XSDR"]); };
T["fpl:import"] = (env) => { const g = mk(env); gotoPage(g, "fpl_catalog"); reach(g, "mfd", "FPL_CATALOG"); pressLabel(g, "mfd", "IMPORT"); assert.equal(g.out.mfd.notice.code, "no_card"); };
T["fpl:export"] = (env) => { const g = mk(env); gotoPage(g, "fpl_catalog"); pressLabel(g, "mfd", "EXPORT"); assert.equal(g.out.mfd.notice.code, "no_card"); };
T["fpl:hold_wpt"] = (env) => {
  const g = mk(env); withPlan(g, env);
  key(g, "fms.fpl"); turn(g, "pfd", "outer", 2);
  const row = g.out.pfd.window.cursor.row;
  menuRun(g, "pfd", "Hold At Waypoint");
  assert.equal(g.out.pfd.window.kind, "hold");
  key(g, "fms.ent"); key(g, "fms.ent");
  assert.equal(g.out.pfd.window, null);
  assert.equal(g.out.mfd.fpl.legs[row].hold, true);
};
T["fpl:hold_ppos"] = (env) => {
  const g = mk(env); withPlan(g, env);
  key(g, "fms.fpl");
  menuRun(g, "pfd", "Hold At Present Position");
  assert.equal(g.out.pfd.window.kind, "hold");
  turn(g, "pfd", "outer", 5); key(g, "fms.ent");
  const L = g.out.mfd.fpl.legs.find((x) => x.ident.startsWith("USR"));
  assert.ok(L && L.hold, "a hold at a new waypoint at the present position");
  S(g, 0.1, env);
  assert.equal(g.out.nav.gps.active, L.ident);
};
T["fpl:ld_airway"] = (env) => {
  const g = mk(env); withPlan(g, env, ["XSDR", "XDR"]);
  gotoPage(g, "fpl_active"); key(g, "mfd.fms_push");
  turn(g, "mfd", "outer", -10); turn(g, "mfd", "outer", 2);
  assert.equal(g.out.mfd.fpl.legs[g.out.mfd.fpl.cursor.row].ident, "XDR");
  act(g, "mfd", "FPL_ACTIVE", "fpl:ld_airway");
  assert.equal(g.out.mfd.window.kind, "airway");
  assert.equal(g.out.mfd.window.airways[0], "XV1");
  key(g, "mfd.ent"); turn(g, "mfd", "inner", 1); key(g, "mfd.ent");
  assert.deepEqual(legs(g), ["XSDR", "XDR", "XNAJM", "XWARD"]);
};
T["fpl:ld_wpt"] = (env) => {
  const g = mk(env); withPlan(g, env);
  gotoPage(g, "fpl_active"); key(g, "mfd.fms_push");
  assert.equal(skIndex(g, "mfd", "LD WPT"), -1, "LD WPT shown only with the map pointer");
  key(g, "mfd.joystick"); key(g, "mfd.joystick", "move", [3, -2]);
  act(g, "mfd", "FPL_ACTIVE", "fpl:ld_wpt");
  assert.ok(legs(g).includes("USR000"));
};
T["fpl:temp_comp"] = (env) => {
  const g = mk(env); withPlan(g, env); g.nav.fpl.setAlt(1, 3000, "AT"); S(g, 0.1, env);
  gotoPage(g, "fpl_active"); menuRun(g, "mfd", "Temperature Compensation");
  assert.equal(g.out.mfd.window.kind, "tcomp");
  turn(g, "mfd", "inner", -30); turn(g, "mfd", "outer", 1); key(g, "mfd.ent");
  const tc = g.out.mfd.fpl.tempComp;
  assert.ok(tc && tc.alts[1] > 3000, "a cold day raises the designated altitude");
};
for (const lv of Object.keys(AV.softkeys.pfd).filter((x) => x !== "top" && x !== "top_rev")) {
  const a = "goto:" + lv;
  T[a] = T[a] || ((env) => {
    const g = mk(env);
    const pfdPath = pathTo("pfd", AV.softkey_levels.pfd[lv].when === "reversion" ? "top_rev" : "top", lv);
    if (pfdPath) reach(g, "pfd", lv);
    if (AV.softkeys.mfd[lv]) { const h = mk(env); reach(h, "mfd", lv); }
  });
}
for (const lv of Object.keys(AV.softkeys.mfd)) {
  const a = "goto:" + lv;
  if (usedActionsHas(a)) T[a] = T[a] || ((env) => { const g = mk(env); reach(g, "mfd", lv); });
}
function usedActionsHas(a) { return a in AV.actions; }
T["goto:CODE"] = (env) => { const g = mk(env); reach(g, "pfd", "CODE"); assert.equal(g.out.xpdr.entry, "", "a new entry starts"); };
T["hsi:360"] = (env) => { const g = mk(env); act(g, "pfd", "HSI_FRMT", "hsi:arc"); act(g, "pfd", "HSI_FRMT", "hsi:360"); assert.equal(g.out.pfd.hsi, "360"); };
T["hsi:arc"] = (env) => { const g = mk(env); const k = act(g, "pfd", "HSI_FRMT", "hsi:arc"); assert.equal(g.out.pfd.hsi, "arc"); assert.equal(g.out.pfd.softkeys[k].on, true); };
T["inset:on"] = (env) => { const g = mk(env); reach(g, "pfd", "INSET"); assert.equal(g.out.pfd.inset.on, true); assert.equal(g.out.pfd.inset.range_nm, P.v("av.map_default_range_nm")[1]); };
T["inset:off"] = (env) => { const g = mk(env); act(g, "pfd", "INSET", "inset:off"); assert.equal(g.out.pfd.inset.on, false); assert.equal(g.out.pfd.level, "top"); };
for (const o of AV.map.orientation.options) {
  T["map:orient:" + o] = (env) => {
    const g = mk(env);
    key(g, "mfd.menu"); key(g, "mfd.ent");
    assert.equal(g.out.mfd.menu.ctx, "mfd_map_setup");
    const i = g.out.mfd.menu.items.findIndex((x) => x.action === "map:orient:" + o);
    turn(g, "mfd", "outer", i); key(g, "mfd.ent");
    assert.equal(g.out.mfd.map.orient, o);
    assert.equal(g.out.mfd.map.up_deg, o === "north_up" ? 0 : (env.hdg_deg % 360));
  };
}
function setupRun(g, action) { key(g, "mfd.menu"); key(g, "mfd.ent"); const i = g.out.mfd.menu.items.findIndex((x) => x.action === action); turn(g, "mfd", "outer", i); return key(g, "mfd.ent"); }
T["menu:map_setup"] = (env) => { const g = mk(env); key(g, "mfd.menu"); assert.equal(g.out.mfd.menu.ctx, "mfd_nav_map"); key(g, "mfd.ent"); assert.equal(g.out.mfd.menu.ctx, "mfd_map_setup"); key(g, "mfd.menu"); assert.equal(g.out.mfd.menu, null); };
T["map:setup:topo"] = (env) => { const g = mk(env); const v = g.out.mfd.map.topo; setupRun(g, "map:setup:topo"); assert.equal(g.out.mfd.map.topo, !v); };
T["map:setup:terrain"] = (env) => { const g = mk(env); setupRun(g, "map:setup:terrain"); assert.equal(g.out.mfd.map.terrain, true); reach(g, "mfd", "MAP"); assert.equal(g.out.mfd.softkeys[skIndex(g, "mfd", "TERRAIN")].on, true, "same state as the TERRAIN key"); };
T["map:setup:traffic"] = (env) => { const g = mk(env); setupRun(g, "map:setup:traffic"); assert.equal(g.out.mfd.map.traffic, true); };
T["map:setup:defaults"] = (env) => { const g = mk(env); act(g, "mfd", "MAP", "toggle:map_topo"); key(g, "mfd.joystick", "turn", 3); key(g, "mfd.softkey_11"); setupRun(g, "map:setup:defaults"); assert.equal(g.out.mfd.map.topo, true); assert.equal(g.out.mfd.map.range_nm, P.v("av.map_default_range_nm")[0]); };
T["page:go_back"] = (env) => {
  const g = mk(env);
  key(g, "mfd.joystick"); key(g, "mfd.joystick", "move", [2, 2]);
  key(g, "mfd.ent");
  assert.equal(g.out.mfd.page.id, "user_wpt");
  assert.equal(g.out.mfd.page.info.ident, "USR000");
  act(g, "mfd", "USER_WPT", "page:go_back");
  assert.equal(g.out.mfd.page.id, "nav_map");
};
T["pfd:dflts"] = (env) => {
  const g = mk(env);
  act(g, "pfd", "HSI_FRMT", "hsi:arc"); act(g, "pfd", "ALT_UNIT", "baro:unit:hpa"); act(g, "pfd", "ALT_UNIT", "toggle:alt_meters"); act(g, "pfd", "WIND", "wind:opt:2"); act(g, "pfd", "PFD", "cycle:brg1");
  act(g, "pfd", "PFD", "pfd:dflts");
  const o = g.out.pfd;
  assert.deepEqual([o.hsi, o.baroUnit, o.altMeters, o.wind.on, o.brg1.src, o.brg2.src], ["360", "IN", false, false, "off", "off"]);
};
T["powerup:ack"] = (env) => {
  const g = createGdu(P, { data: AV, world: W, checklists: CHK });
  S(g, 0.1, env);
  assert.equal(g.out.mfd.shows, "boot");
  S(g, P.v("av.gdu_boot_s"), env);
  assert.equal(g.out.mfd.page.id, "power_up");
  assert.equal(g.out.mfd.softkeys[11].label, "OK");
  key(g, "mfd.softkey_12");
  assert.equal(g.out.mfd.page.id, "nav_map");
  assert.equal(g.out.mfd.level, "top");
  const h = createGdu(P, { data: AV, world: W });
  S(h, P.v("av.gdu_boot_s") + 0.1, env);
  key(h, "mfd.ent");
  assert.equal(h.out.mfd.page.id, "nav_map", "ENT acknowledges too");
};
T["refs:all_on"] = (env) => { const g = mk(env); key(g, "pfd.softkey_" + (skIndex(g, "pfd", "TMR/REF") + 1)); menuRun(g, "pfd", "All References On"); assert.ok(Object.values(g.out.pfd.refs).every((r) => r.on)); };
T["refs:all_off"] = (env) => { const g = mk(env); pressLabel(g, "pfd", "TMR/REF"); menuRun(g, "pfd", "All References On"); menuRun(g, "pfd", "All References Off"); assert.ok(Object.values(g.out.pfd.refs).every((r) => !r.on)); };
T["status:lru"] = (env) => { const g = mk(env); gotoPage(g, "system_status"); const a = g.out.mfd.page.status.lru; act(g, "mfd", "SYSTEM_STATUS", "status:lru"); assert.notEqual(g.out.mfd.page.status.lru, a); };
T["toggle:status_db"] = (env) => { const g = mk(env); gotoPage(g, "system_status"); const k = act(g, "mfd", "SYSTEM_STATUS", "toggle:status_db"); assert.equal(g.out.mfd.page.status.db, "PFD"); assert.equal(g.out.mfd.softkeys[k].label, "PFD1 DB"); };
T["terrain:view:arc"] = (env) => { const g = mk(env); act(g, "mfd", "TERRAIN_VIEW", "terrain:view:arc"); assert.equal(g.out.mfd.page.terrain.view, "arc"); };
T["terrain:view:360"] = (env) => { const g = mk(env); act(g, "mfd", "TERRAIN_VIEW", "terrain:view:arc"); act(g, "mfd", "TERRAIN_VIEW", "terrain:view:360"); assert.equal(g.out.mfd.page.terrain.view, "360"); };
T["tis:standby"] = (env) => { const g = mk(env); act(g, "mfd", "TRAFFIC_PAGE", "tis:standby"); assert.equal(g.out.mfd.page.traffic.tis, "standby"); S(g, 0.1, env); assert.equal(g.out.mfd.traffic.length, 0); };
T["tis:operate"] = (env) => {
  const g = mk(env); key(g, "pfd.softkey_8"); pressLabel(g, "pfd", "ALT"); S(g, 0.1, env);
  act(g, "mfd", "TRAFFIC_PAGE", "tis:standby"); act(g, "mfd", "TRAFFIC_PAGE", "tis:operate");
  S(g, 0.1, env);
  assert.equal(g.out.mfd.page.traffic.tis, "operate");
  assert.equal(g.out.mfd.traffic.length, env.onGround ? 0 : 1, "traffic shown in flight with the transponder replying");
};
T["toggle:tis_tna_mute"] = (env) => { const g = mk(env); act(g, "mfd", "TRAFFIC_PAGE", "toggle:tis_tna_mute"); assert.equal(g.out.mfd.page.traffic.tnaMute, true); };
T["toggle:alt_meters"] = (env) => { const g = mk(env); act(g, "pfd", "ALT_UNIT", "toggle:alt_meters"); assert.equal(g.out.pfd.altUnit, "FT+M"); };
T["toggle:dme_info"] = (env) => {
  const g = mk(env); act(g, "pfd", "PFD", "toggle:dme_info"); S(g, 0.1, env);
  assert.equal(g.out.pfd.dmeWin.on, true);
  assert.equal(g.out.pfd.dmeWin.src, "NAV1");
  assert.equal(g.out.pfd.dmeWin.mhz, 110.5);
};
T["toggle:inset_terrain"] = (env) => { const g = mk(env); act(g, "pfd", "INSET", "toggle:inset_terrain"); assert.equal(g.out.pfd.inset.terrain, true); };
T["toggle:inset_topo"] = (env) => { const g = mk(env); act(g, "pfd", "INSET", "toggle:inset_topo"); assert.equal(g.out.pfd.inset.topo, false); };
for (const k of ["profile", "terrain", "topo", "traffic"]) T["toggle:map_" + k] = (env) => { const g = mk(env); const v = g.out.mfd.map[k]; act(g, "mfd", "MAP", "toggle:map_" + k); assert.equal(g.out.mfd.map[k], !v); };
T["toggle:obs"] = (env) => {
  const g = mk(env); withPlan(g, env);
  const k = act(g, "pfd", "top", "toggle:obs");
  assert.equal(g.out.pfd.obs.on, true);
  assert.equal(g.out.pfd.softkeys[k].on, true);
  key(g, "nav.crs", "turn", 5);
  assert.equal(g.out.pfd.obs.crs, g.nav.fpl.obs.crs);
  key(g, "nav.crs");          // push: course straight to the waypoint
  S(g, 0.1, env);
  assert.ok(Math.abs(g.out.nav.gps.dev_dots) < 0.05, "CRS push centres the CDI on the waypoint");
  pressLabel(g, "pfd", "OBS");
  assert.equal(g.out.pfd.obs.on, false);
  g.nav.fpl.setSusp(true); S(g, 0.1, env);
  assert.equal(g.out.pfd.softkeys[k].label, "SUSP");
  pressLabel(g, "pfd", "SUSP");
  assert.equal(g.nav.fpl.suspended, false);
};
T["trip:auto"] = (env) => { const g = mk(env); act(g, "mfd", "TRIP_PLAN", "trip:manual"); act(g, "mfd", "TRIP_PLAN", "trip:auto"); assert.equal(g.out.mfd.page.trip.mode, "AUTO"); assert.equal(g.out.mfd.page.trip.inputs.gs, env.gs_kt); };
T["trip:manual"] = (env) => {
  const g = mk(env); act(g, "mfd", "TRIP_PLAN", "trip:manual");
  assert.equal(g.out.mfd.page.trip.mode, "MANUAL");
  key(g, "mfd.fms_push"); turn(g, "mfd", "outer", 2); turn(g, "mfd", "inner", 20);
  assert.equal(g.out.mfd.page.trip.inputs.gs, env.gs_kt + 20);
};
T["trip:wpts"] = (env) => {
  const g = mk(env); act(g, "mfd", "TRIP_PLAN", "trip:fpl"); act(g, "mfd", "TRIP_PLAN", "trip:wpts");
  assert.equal(g.out.mfd.page.trip.sub, "wpts");
  key(g, "mfd.fms_push"); turn(g, "mfd", "outer", 1); type(g, "mfd", "XDR"); key(g, "mfd.ent");
  const t = g.out.mfd.page.trip;
  assert.equal(t.to, "XDR");
  const want = g.nav.brgDist([env.x_m, env.z_m], "XDR");
  assert.ok(Math.abs(t.dis_nm - want.dist_nm) < 1e-9 && Math.abs(t.dtk_deg - want.brg_deg) < 1e-9);
};
T["trip:fpl"] = (env) => { const g = mk(env); withPlan(g, env); act(g, "mfd", "TRIP_PLAN", "trip:fpl"); key(g, "mfd.fms_push"); turn(g, "mfd", "inner", 2); const t = g.out.mfd.page.trip; assert.equal(t.sub, "fpl"); assert.equal(t.dis_nm, g.out.mfd.fpl.legs[2].dis_nm); };
T["trip:set_wpt_ppos"] = (env) => { const g = mk(env); gotoPage(g, "trip_planning"); key(g, "mfd.fms_push"); type(g, "mfd", "XDR"); key(g, "mfd.ent"); key(g, "mfd.clr"); menuRun(g, "mfd", "Set WPT to Present Position"); assert.equal(g.out.mfd.page.trip.from, "P.POS"); };
T["user_wpt:new"] = (env) => { const g = mk(env); act(g, "mfd", "USER_WPT", "user_wpt:new"); assert.deepEqual(g.out.mfd.page.users, ["USR000"]); assert.ok(g.nav.find("USR000"), "the navigator knows it"); };
T["user_wpt:delete"] = (env) => { const g = mk(env); act(g, "mfd", "USER_WPT", "user_wpt:new"); act(g, "mfd", "USER_WPT", "user_wpt:delete"); ackConfirm(g, "mfd"); assert.deepEqual(g.out.mfd.page.users, []); assert.equal(g.nav.find("USR000"), null); };
T["wind:on"] = (env) => { const g = mk(env); reach(g, "pfd", "WIND"); assert.equal(g.out.pfd.wind.on, true); assert.equal(g.out.pfd.wind.shown, !env.onGround); };
T["wind:off"] = (env) => { const g = mk(env); act(g, "pfd", "WIND", "wind:off"); assert.equal(g.out.pfd.wind.on, false); };
for (const n of [1, 2, 3]) T["wind:opt:" + n] = (env) => {
  const g = mk(env); const k = act(g, "pfd", "WIND", "wind:opt:" + n);
  assert.equal(g.out.pfd.wind.opt, n); assert.equal(g.out.pfd.softkeys[k].on, true);
  const w = g.out.pfd.wind; assert.ok(Math.abs(w.head_kt - env.wind_kt * Math.cos((env.wind_dir - env.hdg_deg) * Math.PI / 180)) < 1e-9);
};
T["window:dme_tune"] = (env) => {
  const g = mk(env); act(g, "pfd", "top", "window:dme_tune");
  assert.equal(g.out.pfd.window.kind, "dme_tune");
  turn(g, "pfd", "inner", 1); key(g, "fms.ent");
  assert.equal(g.out.pfd.window, null);
  act(g, "pfd", "PFD", "toggle:dme_info"); S(g, 0.1, env);
  assert.equal(g.out.pfd.dmeWin.src, "NAV2"); assert.equal(g.out.pfd.dmeWin.ident, "XDR"); assert.ok(g.out.pfd.dmeWin.nm > 0);
};
T["window:nrst"] = (env) => {
  const g = mk(env); act(g, "pfd", "top", "window:nrst");
  const w = g.out.pfd.window;
  assert.equal(w.kind, "nrst");
  assert.equal(w.airports[0].ident, "XSDR");
  turn(g, "pfd", "outer", 2);
  key(g, "fms.ent");
  assert.deepEqual({ radio: g.out.comLoadRequest.radio, field: g.out.comLoadRequest.field, mhz: g.out.comLoadRequest.mhz }, { radio: "com1", field: "standby", mhz: w.rows[2].mhz });
  key(g, "fms.clr"); assert.equal(g.out.pfd.window, null);
};
T["window:tmr"] = (env) => {
  const g = mk(env); act(g, "pfd", "top", "window:tmr");
  assert.equal(g.out.pfd.window.kind, "tmr");
  pressLabel(g, "pfd", "TMR/REF");
  assert.equal(g.out.pfd.window, null);
};
T["xpdr:code_start"] = (env) => { const g = mk(env); reach(g, "pfd", "CODE"); assert.equal(g.out.xpdr.entry, ""); };
for (let n = 0; n <= 7; n++) T["xpdr:digit:" + n] = (env) => { const g = mk(env); reach(g, "pfd", "CODE"); pressLabel(g, "pfd", String(n)); assert.equal(g.out.xpdr.entry, String(n)); };
T["xpdr:bksp"] = (env) => { const g = mk(env); reach(g, "pfd", "CODE"); pressLabel(g, "pfd", "4"); pressLabel(g, "pfd", "5"); act(g, "pfd", "CODE", "xpdr:bksp"); assert.equal(g.out.xpdr.entry, "4"); };
T["xpdr:ident"] = (env) => {
  const g = mk(env); reach(g, "pfd", "XPDR"); pressLabel(g, "pfd", "ON");
  act(g, "pfd", "XPDR", "xpdr:ident");
  assert.equal(g.out.xpdr.ident_s, P.v("av.xpdr_ident_s"));
  S(g, 10, env); assert.equal(g.out.xpdr.ident_s, P.v("av.xpdr_ident_s") - 10);
  S(g, 10, env); assert.equal(g.out.xpdr.ident_s, 0);
};
for (const m of AV.xpdr.modes.map((x) => x.id)) T["xpdr:mode:" + m] = (env) => {
  const g = mk(env); const k = act(g, "pfd", "XPDR", "xpdr:mode:" + m);
  assert.equal(g.out.xpdr.mode, m); assert.equal(g.out.pfd.softkeys[k].on, true);
  assert.equal(g.out.xpdr.reply, m === "ON" || m === "ALT");
};
T["xpdr:vfr"] = (env) => {
  const g = mk(env); reach(g, "pfd", "CODE"); for (const d of "4521") pressLabel(g, "pfd", d);
  assert.equal(g.out.xpdr.code, "4521");
  pressLabel(g, "pfd", "BACK"); act(g, "pfd", "XPDR", "xpdr:vfr");
  assert.equal(g.out.xpdr.code, P.v("av.vfr_code"));
  pressLabel(g, "pfd", "VFR"); assert.equal(g.out.xpdr.code, "4521", "a second press restores the code");
};

test("every action of data/avionics.json has its test here", () => {
  for (const a of Object.keys(AV.actions)) assert.ok(T[a], "no test for action " + a);
  for (const a of usedActions()) assert.ok(T[a], "no test for used action " + a);
});
for (const a of Object.keys(AV.actions)) {
  test(`action ${a}`, async (t) => {
    for (const [name, env] of ENVS) await t.test(name, () => T[a](env));
  });
}

// ---------------------------------------------------------------------------------------------------- softkey rows
test("softkey rows follow the data: 12 keys, labels, BACK, blank keys do nothing", () => {
  for (const [, env] of ENVS) {
    const g = mk(env);
    assert.equal(g.out.pfd.softkeys.length, 12);
    assert.deepEqual(labels(g, "pfd"), AV.softkeys.pfd.top.map((e) => (e.needs && !AV.equipment.installed.some((x) => x.id === e.needs) ? "" : e.label)));
    assert.deepEqual(labels(g, "mfd"), AV.softkeys.mfd.top.map((e) => e.label));
    const before = JSON.stringify(g.serialize());
    for (const [i, e] of AV.softkeys.pfd.top.entries()) if (!e.action) assert.equal(key(g, `pfd.softkey_${i + 1}`), false, "blank key " + (i + 1));
    assert.equal(JSON.stringify(g.serialize()), before, "blank keys changed nothing");
    // every row reachable on the PFD shows its data labels
    for (const lv of ["INSET", "PFD", "WIND", "HSI_FRMT", "ALT_UNIT", "XPDR", "CODE"]) {
      const h = mk(env);
      reach(h, "pfd", lv);
      AV.softkeys.pfd[lv].forEach((e, i) => { if (e.action && !e.label_alt && !e.cycle) assert.equal(h.out.pfd.softkeys[i].label, e.label, `pfd.${lv}.${i + 1}`); });
    }
    assert.equal(SRC.includes('"OPTN 1"'), false, "labels come from the data, not the code");
  }
});
// review of B6-A: restore() reads the checklist file again and finds the place by its ids; a file without ids (this test's lists of
// strings) keeps the place by position, so a serialize/restore round trip leaves the cursor and the checks where they were
test("checklists: a serialize/restore round trip keeps the place and the checks, with a file without ids too", () => {
  const g = mk(PARKED);
  pressLabel(g, "mfd", "CHKLIST");
  turn(g, "mfd", "outer", -1); turn(g, "mfd", "inner", 1); key(g, "mfd.ent");   // the second list (CRUISE)
  key(g, "mfd.ent");
  const before = g.out.mfd.chklist;
  assert.deepEqual([before.list, before.item, before.items.map((i) => i.checked)], [1, 1, [true, false]]);
  g.restore(g.serialize()); S(g, 0.1, PARKED);
  const after = g.out.mfd.chklist;
  assert.deepEqual([after.list, after.item, after.field, after.items.map((i) => i.checked)], [1, 1, "items", [true, false]]);
  // RETURN's place too: EMERGCY, a round trip, RETURN comes back to CRUISE's second item
  pressLabel(g, "mfd", "EMERGCY");
  assert.equal(g.out.mfd.chklist.groups[g.out.mfd.chklist.group].emergency, true);
  g.restore(g.serialize()); S(g, 0.1, PARKED);
  pressLabel(g, "mfd", "RETURN");
  const back = g.out.mfd.chklist;
  assert.deepEqual([back.group, back.list, back.item, back.items.map((i) => i.checked)], [0, 1, 1, [true, false]]);
});

test("softkey lit rule (data softkey_levels.rules.lit): CDI never on at GPS, NAV1 or NAV2; BRG1, DCLTR and TRAFFIC on away from off", () => {
  assert.equal(AV.softkey_levels.rules.lit.confirmed, false, "the CRG is silent on the CDI key's look");
  for (const env of [PARKED, FLIGHT]) {
    const g = mk(env);
    const k = skIndex(g, "pfd", "CDI");
    const seen = [];
    for (let i = 0; i < 3; i++) { seen.push(g.out.pfd.cdi.source + ":" + g.out.pfd.softkeys[k].on); key(g, `pfd.softkey_${k + 1}`); }
    assert.deepEqual(seen, ["GPS:false", "NAV1:false", "NAV2:false"]);
    assert.equal(g.out.pfd.cdi.source, "GPS");
    const b = act(g, "pfd", "PFD", "cycle:brg1");
    assert.equal(g.out.pfd.softkeys[b].on, true, "BRG1 at NAV1 is on");
    act(g, "pfd", "PFD", "cycle:brg1"); act(g, "pfd", "PFD", "cycle:brg1");
    assert.equal(g.out.pfd.softkeys[b].on, false, "BRG1 back at off");
    const d = act(g, "pfd", "INSET", "cycle:inset_dcltr");
    assert.equal(g.out.pfd.softkeys[d].on, true, "DCLTR-1 is on");
    if (env === PARKED) {
      key(g, "disp.backup");
      const r = skIndex(g, "pfd", "CDI");
      if (r >= 0) { key(g, `pfd.softkey_${r + 1}`); assert.equal(g.out.pfd.softkeys[r].on, false, "reversion row CDI too"); }
    }
  }
});
test("CHKLIST is disabled without a checklist file (CRG p105); the page then shows an empty state", () => {
  const g = mk(PARKED, { checklists: null });
  const k = skIndex(g, "mfd", "CHKLIST");
  assert.equal(g.out.mfd.softkeys[k].enabled, false);
  gotoPage(g, "checklist");
  assert.equal(g.out.mfd.chklist.empty, true);
  const h = mk(PARKED, { checklists: null });
  S(h, 0.1, { ...PARKED, checklists: CHK });
  assert.equal(h.out.mfd.softkeys[k].enabled, true, "checklists can come with env");
});

test("the MFD page view names its group's pages and the groups (page group indicator, step B4); user waypoints have places", () => {
  const g = mk(FLIGHT);
  let p = g.out.mfd.page;
  assert.deepEqual(p.groups, AV.pages.mfd.groups.map((x) => x.id).concat(["CHKLIST"]), "MAP, WPT, AUX, NRST, then the checklist page");
  assert.deepEqual(p.groupPages.map((x) => x.id), AV.pages.mfd.groups[0].pages.map((x) => x.id));
  assert.equal(p.index, 0);
  assert.equal(p.groupPages[0].name, "NAVIGATION MAP");
  turn(g, "mfd", "inner", 2);
  p = g.out.mfd.page;
  assert.equal(p.index, 2, "the small knob moves the page within the group");
  assert.equal(p.groupPages[p.index].id, p.id);
  key(g, "mfd.fpl");
  p = g.out.mfd.page;
  assert.deepEqual([p.group, p.index, p.groupPages.map((x) => x.id).join()], ["FPL", 0, "fpl_active,fpl_catalog"]);
  assert.deepEqual(g.out.mfd.users, []);
  gotoPage(g, "user_wpt");
  pressLabel(g, "mfd", "NEW");
  assert.equal(g.out.mfd.users.length, 1);
  assert.deepEqual(g.out.mfd.users[0].pos, [FLIGHT.x_m, FLIGHT.z_m], "a new user waypoint at the present position");
});

// ---------------------------------------------------------------------------------------------------- windows
for (const [name, env] of ENVS) {
  test(`Direct-to window: letters, altitude, offset, course, CLR (${name})`, () => {
    const g = mk(env);
    key(g, "fms.direct_to");
    type(g, "pfd", "XQQ");
    key(g, "fms.ent");
    assert.equal(g.out.pfd.notice.code, "wpt_not_found");
    assert.equal(g.out.pfd.window.field, "ident");
    key(g, "fms.clr"); key(g, "fms.clr");
    assert.equal(g.out.pfd.window, null, "CLR leaves the entry, then closes");
    key(g, "fms.direct_to");
    type(g, "pfd", "XNKL");
    key(g, "fms.ent");
    assert.equal(g.out.pfd.window.isApt, true);
    turn(g, "pfd", "outer", -4);                        // from ACTIVATE? back to the altitude field
    assert.equal(g.out.pfd.window.field, "alt");
    turn(g, "pfd", "inner", 10);
    key(g, "fms.ent"); assert.equal(g.out.pfd.window.field, "ref");
    turn(g, "pfd", "inner", 1); assert.equal(g.out.pfd.window.ref, "AGL");
    key(g, "fms.ent"); turn(g, "pfd", "inner", 3);
    assert.equal(g.out.pfd.window.offset_nm, 3 * P.v("av.fms_steps")[1]);
    turn(g, "pfd", "outer", 1); turn(g, "pfd", "inner", 2);
    const crs = g.out.pfd.window.crs_deg;
    key(g, "fms.ent"); key(g, "fms.ent");
    assert.equal(g.out.pfd.window, null);
    const dto = g.nav.fpl.dto;
    assert.equal(dto.ident, "XNKL");
    assert.equal(dto.crs, crs);
    assert.equal(dto.offset_nm, 3 * P.v("av.fms_steps")[1]);
    const alt0 = Math.round(env.alt_ft / 100) * 100 + 10 * P.v("av.fms_steps")[0];
    assert.equal(dto.alt_ft, alt0 + 540, "AGL altitude goes to MSL with the airport elevation");
    // the MFD has its own Direct-to window
    dtoTo(g, "mfd", "XDR");
    assert.equal(g.nav.fpl.dto.ident, "XDR");
  });

  test(`flight plan window: insert by entry, pick list, remove, designate (${name})`, () => {
    const g = mk(env);
    key(g, "fms.fpl");
    assert.equal(g.out.pfd.window.kind, "fpl");
    turn(g, "pfd", "inner", 1);
    type(g, "pfd", "XDR");
    key(g, "fms.ent");
    assert.equal(g.out.pfd.window.ins.stage, "confirm");
    key(g, "fms.ent");
    assert.deepEqual(legs(g), ["XDR"]);
    S(g, 0.1, env);
    assert.equal(g.out.nav.gps.active, "XDR", "the first leg of a new plan is active");
    turn(g, "pfd", "inner", -1);
    const pick = g.out.pfd.window.pick;
    assert.ok(pick.items.some((x) => x.src === "NRST"));
    const i = pick.items.findIndex((x) => x.ident === "XNKL");
    turn(g, "pfd", "inner", i); key(g, "fms.ent"); key(g, "fms.ent");
    assert.deepEqual(legs(g), ["XDR", "XNKL"]);
    turn(g, "pfd", "outer", -10);
    key(g, "fms.clr");
    assert.equal(g.out.pfd.confirm.prompt, "REMOVE XDR?");
    turn(g, "pfd", "inner", 1); key(g, "fms.ent");
    assert.deepEqual(legs(g), ["XDR", "XNKL"], "CANCEL keeps it");
    key(g, "fms.clr"); key(g, "fms.ent");
    assert.deepEqual(legs(g), ["XNKL"]);
    turn(g, "pfd", "outer", 1);
    assert.equal(g.out.pfd.window.cursor.col, "alt");
    turn(g, "pfd", "inner", 5); key(g, "fms.ent");
    assert.equal(g.out.mfd.fpl.legs[0].designated, true);
    key(g, "fms.clr");
    assert.equal(g.out.mfd.fpl.legs[0].designated, false, "CLR removes the designation");
    key(g, "fms.fpl");
    assert.equal(g.out.pfd.window, null);
  });

  test(`procedures: approach, transition, minimums, LOAD, activate, VTF, missed, auto-tune (${name})`, () => {
    const g = mk(env);
    withPlan(g, env, ["XNKL", "XSDR"]);
    key(g, "fms.proc");
    assert.equal(g.out.pfd.window.stage, "menu");
    key(g, "fms.ent");                                   // SELECT APPROACH
    assert.equal(g.out.pfd.window.stage, "apt");
    assert.equal(g.out.pfd.window.list[0], "XSDR", "destination first");
    key(g, "fms.ent");
    assert.deepEqual(g.out.pfd.window.list, ["ILS 27", "RNAV GPS 09"]);
    key(g, "fms.ent");
    assert.deepEqual(g.out.pfd.window.list, ["XDR", "XNAJM", "VECTORS"]);
    key(g, "fms.ent");                                   // transition XDR
    assert.equal(g.out.pfd.window.stage, "mins");
    turn(g, "pfd", "inner", 1); assert.equal(g.out.pfd.window.mins, "BARO");
    key(g, "fms.ent"); assert.equal(g.out.pfd.window.min_alt, 800, "the approach minimum is offered");
    turn(g, "pfd", "inner", 2); key(g, "fms.ent");
    assert.equal(g.out.pfd.window.load, "LOAD?");
    key(g, "fms.ent");
    assert.equal(g.out.pfd.window, null);
    assert.equal(g.nav.fpl.approach.name, "ILS 27");
    assert.deepEqual([g.out.pfd.minimums.mode, g.out.pfd.minimums.alt_ft], ["BARO", 800 + 2 * P.v("av.fms_steps")[3]]);
    assert.deepEqual({ radio: g.out.radioTuneRequest.radio, field: g.out.radioTuneRequest.field, mhz: g.out.radioTuneRequest.mhz }, { radio: "nav1", field: "active", mhz: 110.5 });
    // ACTIVATE VECTOR-TO-FINAL, then ACTIVATE MISSED APPROACH with its confirmation
    key(g, "fms.proc"); turn(g, "pfd", "outer", 4); key(g, "fms.ent");
    assert.equal(g.nav.fpl.activeWpt.ident, "XRIMA", "vectors to final: the final approach fix is active");
    key(g, "fms.proc"); turn(g, "pfd", "outer", 5); key(g, "fms.ent");
    assert.equal(g.out.pfd.window.stage, "missed");
    key(g, "fms.ent");
    assert.equal(g.nav.fpl.activeWpt.ident, "XSAMA");
    // ACTIVATE APPROACH of a loaded approach; ACTIVATE with the CDI on NAV1 goes to standby
    const h = mk(env);
    act(h, "pfd", "top", "cycle:cdi");
    withPlan(h, env, ["XNKL", "XSDR"]);
    key(h, "fms.proc"); key(h, "fms.ent"); key(h, "fms.ent"); key(h, "fms.ent"); turn(h, "pfd", "inner", 2); key(h, "fms.ent"); key(h, "fms.ent");
    turn(h, "pfd", "inner", 1); assert.equal(h.out.pfd.window.load, "ACTIVATE?");
    key(h, "fms.ent");
    assert.equal(h.nav.fpl.activeWpt.ident, "XRIMA", "vectors to final activated with the approach");
    assert.equal(h.out.radioTuneRequest.field, "standby");
    key(h, "fms.proc"); turn(h, "pfd", "outer", 3); key(h, "fms.ent");
    assert.ok(["XKAMR", "XRIMA"].includes(h.nav.fpl.activeWpt.ident));
    // the MFD PROC key opens the same box
    key(h, "mfd.proc"); assert.equal(h.out.mfd.window.kind, "proc"); key(h, "mfd.clr"); assert.equal(h.out.mfd.window, null);
  });

  test(`timer and references: count down, expiry message, references, minimums (${name})`, () => {
    const g = mk(env);
    pressLabel(g, "pfd", "TMR/REF");
    turn(g, "pfd", "outer", 2); turn(g, "pfd", "inner", 5);
    key(g, "fms.ent");
    assert.equal(g.out.pfd.window.field, "dir");
    turn(g, "pfd", "inner", 1); key(g, "fms.ent");
    assert.equal(g.out.pfd.window.field, "run");
    assert.equal(g.out.pfd.timer.cmd, "START?");
    key(g, "fms.ent");
    S(g, 3, env);
    assert.equal(g.out.pfd.timer.val_s, 2);
    S(g, 3, env);
    assert.equal(g.out.pfd.timer.expired, true);
    assert.equal(g.out.pfd.timer.dir, "UP");
    assert.equal(g.out.pfd.timer.val_s, 1, "past zero it counts up");
    assert.ok(g.out.sounds.some((s) => s.kind === "timer_expired"));
    assert.ok(g.out.pfd.alerts.list.some((a) => a.text === AV.timer_refs.timer.expired_message));
    assert.equal(g.out.pfd.softkeys[11].label, "ADVISORY");
    key(g, "fms.ent"); key(g, "fms.ent");                // STOP?, RESET?
    assert.deepEqual([g.out.pfd.timer.run, g.out.pfd.timer.val_s, g.out.pfd.timer.dir], [false, 5, "DN"]);
    // V-speed references
    turn(g, "pfd", "outer", 1);
    assert.equal(g.out.pfd.window.field, "glide");
    turn(g, "pfd", "inner", 3);
    assert.deepEqual(g.out.pfd.refs.glide, { kt: P.v("spd.best_glide") + 3, on: false, changed: true });
    key(g, "fms.ent"); turn(g, "pfd", "inner", 1);
    assert.equal(g.out.pfd.refs.glide.on, true);
    // minimums BARO and the aural when descending through
    while (g.out.pfd.window.field !== "min_mode") turn(g, "pfd", "outer", 1);
    turn(g, "pfd", "inner", 1); key(g, "fms.ent");
    assert.equal(g.out.pfd.window.field, "min_alt");
    turn(g, "pfd", "inner", 100);
    const m = 100 * P.v("av.fms_steps")[3];
    assert.equal(g.out.pfd.minimums.alt_ft, m);
    key(g, "fms.clr");
    S(g, 1, { ...env, alt_ft: m + 50, vs_fpm: -500 });
    S(g, 1, { ...env, alt_ft: m - 10, vs_fpm: -500 });
    assert.ok(g.out.sounds.some((s) => s.kind === "minimums"));
    assert.equal(g.out.pfd.minimums.below, true);
    // TEMP COMP raises the minimum on a cold day
    pressLabel(g, "pfd", "TMR/REF");
    while (g.out.pfd.window.field !== "min_mode") turn(g, "pfd", "outer", 1);
    turn(g, "pfd", "inner", 1);
    assert.equal(g.out.pfd.minimums.mode, "TEMP COMP");
    turn(g, "pfd", "outer", 2); turn(g, "pfd", "inner", -30);
    assert.equal(g.out.pfd.minimums.temp_c, -30);
    assert.ok(g.out.pfd.minimums.comp_ft > m);
  });

  test(`alerts window and ALERTS label (${name})`, () => {
    const g = mk(env);
    S(g, 0.1, { ...env, annun: ["LOW VOLTS"], messages: ["DATABASE CHANGE"] });
    assert.equal(g.out.pfd.softkeys[11].label, "WARNING");
    assert.equal(g.out.alertTone, env.onGround ? null : "warning", "LOW VOLTS has no tone on the ground");
    key(g, "pfd.softkey_12");
    assert.equal(g.out.pfd.softkeys[11].label, "ADVISORY");
    key(g, "pfd.softkey_12");
    assert.equal(g.out.pfd.window.kind, "alerts");
    turn(g, "pfd", "inner", 1);
    assert.equal(g.out.pfd.window.scroll, 1);
    S(g, 0.1, env);
    assert.deepEqual(g.out.pfd.alerts.list, [], "a cleared condition leaves the list");
  });

  test(`MENU without options shows the no-menu box; one lower-right window at a time (${name})`, () => {
    const g = mk(env);
    key(g, "fms.menu");
    assert.equal(g.out.pfd.menu.ctx, "none");
    key(g, "fms.clr");
    assert.equal(g.out.pfd.menu, null);
    pressLabel(g, "pfd", "NRST");
    key(g, "fms.fpl");
    assert.equal(g.out.pfd.window.kind, "fpl");
    pressLabel(g, "pfd", "TMR/REF");
    assert.equal(g.out.pfd.window.kind, "tmr");
  });

  test(`transponder code with the FMS knobs: pairs, ENT, automatic after the delay (${name})`, () => {
    const g = mk(env);
    reach(g, "pfd", "CODE");
    turn(g, "pfd", "inner", 9);                          // 12 -> 23 (octal pairs)
    assert.equal(g.out.xpdr.entry, "2300");
    turn(g, "pfd", "outer", 1); turn(g, "pfd", "inner", 1);
    assert.equal(g.out.xpdr.entry, "2301");
    key(g, "fms.ent");
    assert.equal(g.out.xpdr.code, "2301");
    turn(g, "pfd", "inner", -1);
    S(g, P.v("av.xpdr_fms_commit_s") - 1, env);
    assert.equal(g.out.xpdr.code, "2301");
    S(g, 1.5, env);
    assert.equal(g.out.xpdr.code, "2201", "active after the delay");
    for (const d of "12") pressLabel(g, "pfd", d);
    pressLabel(g, "pfd", "BACK");
    assert.equal(g.out.xpdr.code, "2201", "BACK keeps the old code");
  });

  test(`MFD pages with the FMS knobs, FPL key, CLR hold, joystick range and pan (${name})`, () => {
    const g = mk(env);
    const seen = [];
    for (let i = 0; i < 5; i++) { seen.push(g.out.mfd.page.group); turn(g, "mfd", "outer", 1); }
    assert.deepEqual(seen, ["MAP", "WPT", "AUX", "NRST", "CHKLIST"]);
    assert.equal(g.out.mfd.page.id, "checklist", "on the checklist page the large knob moves the cursor (CRG p104)");
    // the page opens with the cursor on the current item, and the large knob turned on scrolls the items (CRG p104 step 6); back from
    // the first item it reaches CHECKLIST, then GROUP (p104 steps 2 and 4: checklist_page.cursor_start)
    assert.deepEqual([g.out.mfd.chklist.field, g.out.mfd.chklist.item], ["items", 1]);
    turn(g, "mfd", "outer", -1);
    assert.deepEqual([g.out.mfd.chklist.field, g.out.mfd.chklist.item], ["items", 0]);
    turn(g, "mfd", "outer", -1);
    assert.equal(g.out.mfd.chklist.field, "list");
    turn(g, "mfd", "outer", -1);
    assert.equal(g.out.mfd.chklist.field, "group");
    turn(g, "mfd", "outer", -1);
    assert.equal(g.out.mfd.page.group, "NRST", "from the GROUP field the large knob leaves the page");
    turn(g, "mfd", "outer", -2);
    assert.equal(g.out.mfd.page.group, "WPT");
    turn(g, "mfd", "inner", 2);
    assert.equal(g.out.mfd.page.id, "vor_info");
    assert.equal(g.out.mfd.softkeys[0].label, "ENGINE");
    key(g, "mfd.fpl"); assert.equal(g.out.mfd.page.id, "fpl_active");
    turn(g, "mfd", "inner", 1); assert.equal(g.out.mfd.page.id, "fpl_catalog");
    key(g, "mfd.fpl"); assert.equal(g.out.mfd.page.id, "vor_info", "FPL again returns to the page before");
    key(g, "mfd.clr", "press", "hold");
    assert.equal(g.out.mfd.page.id, "nav_map");
    turn(g, "mfd", "outer", 3);
    key(g, "mfd.clr"); key(g, "mfd.clr", "release"); S(g, P.v("av.clr_hold_s") + 0.1, env);
    assert.equal(g.out.mfd.page.group, "NRST", "a short CLR press is not a hold");
    key(g, "mfd.clr"); S(g, P.v("av.clr_hold_s") + 0.1, env);
    assert.equal(g.out.mfd.page.id, "nav_map", "holding CLR (press, time, no release) shows the navigation map");
    const r = P.v("av.map_ranges_nm");
    key(g, "mfd.joystick", "turn", 2);
    assert.equal(g.out.mfd.map.range_nm, r[r.indexOf(P.v("av.map_default_range_nm")[0]) + 2]);
    key(g, "mfd.joystick", "turn", 99); assert.equal(g.out.mfd.map.range_nm, r[r.length - 1]);
    key(g, "mfd.joystick", "turn", -99); assert.equal(g.out.mfd.map.range_nm, r[0]);
    key(g, "mfd.joystick");
    assert.equal(g.out.mfd.map.pan, true);
    key(g, "mfd.joystick", "move", [0, -10]);
    const p = g.out.mfd.map.pointer;
    assert.ok(Math.abs(p.brg_deg - (env.hdg_deg % 360)) < 1e-6 || Math.abs(p.brg_deg - env.hdg_deg) < 1e-6, "up on the pad moves the pointer ahead (heading up)");
    key(g, "mfd.joystick"); assert.equal(g.out.mfd.map.pointer, null);
    // PFD joystick: inset range
    pressLabel(g, "pfd", "INSET");
    key(g, "fms.joystick", "turn", -1);
    assert.equal(g.out.pfd.inset.range_nm, r[r.indexOf(P.v("av.map_default_range_nm")[1]) - 1]);
  });

  test(`nearest, information pages and auto-tune on the MFD (${name})`, () => {
    const g = mk(env);
    gotoPage(g, "nrst_freq");
    key(g, "mfd.fms_push"); turn(g, "mfd", "inner", 1); key(g, "mfd.ent");
    const rows = g.out.mfd.page.nrst.rows;
    assert.equal(g.out.comLoadRequest.mhz, rows[1].mhz);
    key(g, "mfd.clr");
    gotoPage(g, "nrst_vor");
    key(g, "mfd.fms_push"); key(g, "mfd.ent");
    assert.deepEqual({ kind: g.out.radioTuneRequest.kind, mhz: g.out.radioTuneRequest.mhz, field: g.out.radioTuneRequest.field }, { kind: "radio_freq", mhz: g.out.mfd.page.nrst.rows[0].mhz, field: "standby" });
    key(g, "mfd.clr");
    gotoPage(g, "airport_info");
    assert.equal(g.out.mfd.page.info.ident, "XSDR");
    key(g, "mfd.fms_push"); type(g, "mfd", "XNKL"); key(g, "mfd.ent");
    assert.equal(g.out.mfd.page.info.ident, "XNKL");
    turn(g, "mfd", "outer", 1); turn(g, "mfd", "inner", 1); key(g, "mfd.ent");
    assert.equal(g.out.comLoadRequest.mhz, 122.725);
    key(g, "mfd.direct_to");
    assert.equal(g.out.mfd.window.ident, "XNKL", "D-> takes the waypoint of the page");
  });

  test(`GPS status, system status, utility pages (${name})`, () => {
    const g = mk(env);
    gotoPage(g, "gps_status");
    assert.equal(g.out.mfd.page.gps.solution, "3D NAV");
    S(g, 0.1, env, { ...PWR, gps: false });
    assert.equal(g.out.mfd.page.gps.solution, "NO POSITION");
    gotoPage(g, "system_status");
    assert.equal(g.out.mfd.page.status.lrus.find((x) => x.name === "GPS").ok, false);
    S(g, 0.1, env);
    gotoPage(g, "utility");
    S(g, 60, env);
    const u = g.out.mfd.page.utility;
    if (env.onGround) assert.equal(u.flight_s, 0);
    else { assert.ok(u.flight_s >= 60); assert.ok(Math.abs(u.trip_nm - (110 * 60.1) / 3600) < 0.01); }
    key(g, "mfd.fms_push"); key(g, "mfd.ent");
    assert.equal(g.out.mfd.page.utility.trip_nm, 0);
  });
}

// ---------------------------------------------------------------------------------------------------- power and reversion
test("an unpowered display takes no state change from its keys; power-up runs the power-up page", () => {
  const g = createGdu(P, { data: AV, world: W });
  S(g, 1, PARKED, { ...PWR, pfd: false, mfd: false });
  const before = JSON.stringify(g.serialize());
  for (const k of ["pfd.softkey_2", "fms.direct_to", "fms.fpl", "mfd.softkey_1", "mfd.ent", "fms.menu"]) assert.equal(key(g, k), false, k);
  assert.equal(key(g, "fms.inner", "turn", 3), false);
  assert.equal(JSON.stringify(g.serialize()), before);
  assert.deepEqual(g.out.pfd.softkeys.map((k) => k.label), Array(12).fill(""));
  S(g, 0.5, PARKED, PWR);
  assert.equal(g.out.pfd.shows, "boot");
  assert.equal(key(g, "pfd.softkey_2"), false, "keys wait for the boot");
  S(g, P.v("av.gdu_boot_s"), PARKED, PWR);
  assert.equal(g.out.pfd.shows, "pfd");
  assert.equal(g.out.mfd.shows, "powerup");
  assert.equal(key(g, "mfd.softkey_1"), false, "only the rightmost key or ENT acknowledge");
  key(g, "mfd.softkey_12");
  assert.equal(g.out.mfd.shows, "mfd");
});

for (const [name, env] of ENVS) {
  test(`reversion: DISPLAY BACKUP, failed MFD, failed PFD; softkeys in reversion (${name})`, () => {
    const g = mk(env);
    pressLabel(g, "pfd", "INSET");
    key(g, "disp.backup");
    assert.equal(g.out.reversion, true);
    assert.equal(g.out.pfd.shows, "pfd_eis");
    assert.equal(g.out.mfd.shows, "pfd_eis");
    assert.deepEqual(labels(g, "mfd"), labels(g, "pfd"), "both bezels drive the reversionary PFD");
    pressLabel(g, "pfd", "BACK");
    assert.equal(g.out.pfd.level, "top_rev");
    assert.equal(g.out.pfd.softkeys[0].label, "ENGINE");
    pressLabel(g, "mfd", "ENGINE");
    assert.equal(g.out.pfd.level, "ENGINE");
    assert.equal(g.out.pfd.eis.page, "ENGINE");
    pressLabel(g, "pfd", "SYSTEM"); pressLabel(g, "pfd", "GAL REM");
    const r0 = g.out.pfd.eis.galRem;
    pressLabel(g, "pfd", "-10 GAL");
    assert.equal(g.out.pfd.eis.galRem, r0 - 10);
    key(g, "disp.backup", "set", "OFF");
    assert.equal(g.out.reversion, false);
    assert.equal(g.out.pfd.level, "top", "reversion rows leave with the reversion");
    S(g, 0.1, env, { ...PWR, mfd: false });
    assert.equal(g.out.reversion, true);
    assert.equal(g.out.mfd.shows, "off");
    assert.equal(g.out.pfd.softkeys[0].label, "ENGINE");
    S(g, 0.1, env, { ...PWR, pfd: false });
    assert.equal(g.out.pfd.shows, "off");
    assert.equal(g.out.reversion, true);
    S(g, P.v("av.gdu_boot_s") + 0.1, env, { ...PWR, pfd: false });
    assert.equal(g.out.mfd.shows, "powerup");
    key(g, "mfd.ent");
    assert.equal(g.out.mfd.shows, "pfd_eis", "the MFD becomes the PFD when the PFD fails");
    pressLabel(g, "mfd", "XPDR"); pressLabel(g, "mfd", "ALT");
    assert.equal(g.out.xpdr.mode, "ALT");
    S(g, 0.1, env, { ...PWR, fail: { mfd: true } });
    assert.equal(g.out.mfd.shows, "off", "a failed display is dark");
  });
}

test("unusual attitude removes the inset and windows and disables their keys (CRG p110)", () => {
  const g = mk(FLIGHT);
  pressLabel(g, "pfd", "INSET"); pressLabel(g, "pfd", "BACK"); pressLabel(g, "pfd", "TMR/REF");
  const [up, , bank] = P.v("av.ua_limits_deg");
  S(g, 0.1, { ...FLIGHT, roll_deg: bank + 5 });
  assert.equal(g.out.ua, true);
  assert.equal(g.out.pfd.window, null);
  assert.equal(g.out.pfd.inset.shown, false);
  for (const l of ["INSET", "PFD", "TMR/REF", "NRST", "DME", "XPDR"]) assert.equal(g.out.pfd.softkeys[skIndex(g, "pfd", l)].enabled, false, l);
  assert.equal(key(g, "fms.fpl"), false);
  S(g, 0.1, { ...FLIGHT, pitch_deg: up + 1, roll_deg: 0 });
  assert.equal(g.out.ua, true);
  S(g, 0.1, FLIGHT);
  assert.equal(g.out.ua, false);
  assert.equal(g.out.pfd.inset.shown, true, "the inset comes back");
});

test("engine speed at the red value returns LEAN/SYSTEM to the ENGINE page (IM 7-30)", () => {
  const g = mk(FLIGHT);
  reach(g, "mfd", "LEAN");
  S(g, 0.1, { ...FLIGHT, eng: { ...FLIGHT.eng, rpm: P.v("engine.rpm_red_display") } });
  assert.equal(g.out.mfd.engine.page, "ENGINE");
  assert.equal(g.out.mfd.level, "ENGINE");
});

test("oil hotter than its limit returns LEAN/SYSTEM to the ENGINE page (IM 7-32), once: the pilot may go back", () => {
  const g = mk(FLIGHT);
  reach(g, "mfd", "SYSTEM");
  const lim = P.v("oil.temp_max");
  S(g, 0.1, { ...FLIGHT, eng: { ...FLIGHT.eng, oilT_f: lim } });
  assert.equal(g.out.mfd.engine.page, "SYSTEM", "at the limit: not hotter yet");
  const hot = { ...FLIGHT, eng: { ...FLIGHT.eng, oilT_f: lim + 2 } };
  S(g, 0.1, hot);
  assert.equal(g.out.mfd.engine.page, "ENGINE");
  assert.equal(g.out.mfd.level, "ENGINE");
  reach(g, "mfd", "LEAN");
  S(g, 0.1, hot);
  assert.equal(g.out.mfd.engine.page, "LEAN", "still hot: the page the pilot chose stays");
});

test("transponder: GND goes to ALT after lift-off and back after landing; IDENT not in STBY", () => {
  const g = mk(PARKED);
  assert.equal(g.out.xpdr.mode, "GND");
  S(g, 0.1, FLIGHT);
  assert.equal(g.out.xpdr.mode, "ALT");
  S(g, 0.1, PARKED);
  assert.equal(g.out.xpdr.mode, "GND");
  reach(g, "pfd", "XPDR"); pressLabel(g, "pfd", "STBY");
  assert.equal(key(g, "pfd.softkey_" + (skIndex(g, "pfd", "IDENT") + 1)), false);
  S(g, 0.1, PARKED, { ...PWR, xpdr: false });
  assert.equal(g.out.xpdr.mode, "OFF");
  assert.equal(g.out.pfd.softkeys[skIndex(g, "pfd", "ON")].enabled, false);
});

test("transponder powered in the air (avionics on or its breaker reset in flight): GND goes to ALT and replies", () => {
  const g = mk(PARKED);
  assert.equal(g.out.xpdr.mode, "GND");
  S(g, 0.1, FLIGHT, { ...PWR, xpdr: false });   // lifts off with the transponder unpowered: it cannot see the lift-off
  S(g, 2, FLIGHT, { ...PWR, xpdr: false });
  assert.equal(g.out.xpdr.mode, "OFF");
  S(g, 0.1, FLIGHT);
  assert.equal(g.out.xpdr.mode, "ALT", "its first powered step in the air counts as a lift-off");
  assert.equal(g.out.xpdr.reply, true);
  reach(g, "pfd", "XPDR"); pressLabel(g, "pfd", "GND");
  S(g, 2, FLIGHT);
  assert.equal(g.out.xpdr.mode, "GND", "GND chosen by the pilot in the air stays (no lift-off while powered)");
  S(g, 0.5, FLIGHT, { ...PWR, xpdr: false }); S(g, 0.1, FLIGHT);
  assert.equal(g.out.xpdr.mode, "ALT", "a breaker reset in the air: ALT again");
  S(g, 0.5, PARKED, { ...PWR, xpdr: false }); S(g, 0.1, PARKED);
  assert.equal(g.out.xpdr.mode, "ALT", "powered again on the ground after a landing it did not see: no automatic change");
  S(g, 0.1, FLIGHT); S(g, 0.1, PARKED);
  assert.equal(g.out.xpdr.mode, "GND", "a landing seen while powered: GND");
  // an air start of the whole aircraft (start "air"): ALT from the first step
  const a = mk(FLIGHT, { start: "air" });
  assert.equal(a.out.xpdr.mode, "ALT");
});

test("ILS capture moves the CDI from GPS to LOC1 with the final course (IM 4-44)", () => {
  const g = mk(FLIGHT);
  withPlan(g, FLIGHT, ["XNKL", "XSDR"]);
  g.nav.fpl.loadApproach("XSDR", "ILS 27", "VECTORS", { activate: true, pos: [FLIGHT.x_m, FLIGHT.z_m] });
  S(g, 0.1, { ...FLIGHT, x_m: 9000, z_m: 0, alt_ft: 2300 });
  assert.equal(g.out.pfd.cdi.source, "NAV1");
  assert.equal(g.out.nav.cdi.crs, 270);
  assert.ok(g.out.sounds.some((s) => s.kind === "cdi_capture"));
  S(g, 0.1, { ...FLIGHT, x_m: 9000, z_m: 0, alt_ft: 2300 });
  assert.equal(g.out.nav.cdi.label, "LOC1");
  assert.ok(Math.abs(g.out.nav.cdi.dev_dots) < 0.1);
});

test("marker beacon passage and the knob boxes", () => {
  const g = mk(FLIGHT);
  S(g, 0.1, { ...FLIGHT, x_m: 10358.3, z_m: 0, alt_ft: 2300 });
  assert.equal(g.out.pfd.markers, "O");
  assert.ok(g.out.sounds.some((s) => s.kind === "marker" && s.type === "O"));
  key(g, "nav.crs", "turn", 1);
  pressLabel(g, "pfd", "CDI");
  key(g, "nav.crs", "turn", 3);
  assert.equal(g.out.nav.cdi.crs, 3);
  assert.equal(g.out.pfd.crsBox, true);
  S(g, P.v("av.knob_box_s") + 0.1, FLIGHT);
  assert.equal(g.out.pfd.crsBox, false);
});

// ---------------------------------------------------------------------------------------------------- numbers, purity, determinism
test("every av.* id the module reads is in the training values; no forbidden calls", () => {
  const ids = [...new Set(SRC.match(/"av\.[a-z_0-9]+"/g).map((s) => s.slice(1, -1)))];
  assert.ok(ids.length > 10);
  for (const id of ids) assert.ok(P.has(id), id);
  for (const p of [AV.windows.rules.unusual_attitude.p_id, AV.windows.rules.knob_boxes.p_id, AV.map.ranges_nm.p_id, AV.map.default_range_nm.p_id, AV.map.terrain_colours.p_id, AV.timer_refs.minimums.p_id, AV.xpdr.ident_s.p_id, AV.xpdr.code.fms_entry.p_id]) assert.ok(P.has(p), p);
  for (const c of Object.values(AV.av_nav)) if (c.p_id) assert.ok(P.has(c.p_id), c.p_id);
  const code = SRC.replace(/\/\/.*$/gm, "");
  for (const bad of ["Math.random", "Date.now", "document.", "window.", "THREE", "require(", "fetch("]) assert.ok(!code.includes(bad), bad);
  assert.doesNotMatch(code, /import[^;]+\.json/);
});

function script(g) {
  const seq = [
    ["step", 0.5, PARKED], ["press", "pfd.softkey_2"], ["press", "pfd.softkey_2"], ["turn", "fms.joystick", 2], ["press", "pfd.softkey_11"],
    ["press", "fms.direct_to"], ["turn", "fms.inner", 24], ["turn", "fms.outer", 1], ["turn", "fms.inner", 4], ["turn", "fms.outer", 1], ["turn", "fms.inner", 18],
    ["press", "fms.ent"], ["press", "fms.ent"], ["step", 1, FLIGHT], ["press", "pfd.softkey_10"], ["turn", "fms.outer", 2], ["turn", "fms.inner", 3],
    ["press", "fms.ent"], ["turn", "fms.inner", 1], ["press", "fms.ent"], ["press", "fms.ent"], ["step", 2, FLIGHT], ["press", "mfd.softkey_1"],
    ["press", "mfd.softkey_2"], ["press", "mfd.softkey_6"], ["step", 1, { ...FLIGHT, eng: { ...FLIGHT.eng, egt_f: 1370 } }], ["move", "mfd.joystick", [1, 1]],
    ["press", "mfd.joystick"], ["move", "mfd.joystick", [2, -1]], ["press", "mfd.ent"], ["step", 1, { ...FLIGHT, annun: ["LOW FUEL L"] }],
    ["press", "pfd.softkey_12"], ["press", "disp.backup"], ["press", "mfd.softkey_1"], ["step", 3, FLIGHT], ["press", "disp.backup"], ["step", 1, FLIGHT],
  ];
  const outs = [];
  for (const s of seq) {
    if (s[0] === "step") g.step(s[1], s[2], PWR); else g.input(s[0], s[1], s[2]);
    outs.push(JSON.stringify(g.out));
  }
  return outs;
}
test("determinism: the same inputs give the same out", () => {
  const a = script(mk(PARKED));
  const b = script(mk(PARKED));
  assert.deepEqual(a, b);
  assert.ok(a.some((o) => o.includes("USR000")));
});
test("serialize/restore: plain JSON, and a restored unit continues exactly", () => {
  const g = mk(PARKED);
  script(g);
  const snap = g.serialize();
  assert.deepEqual(JSON.parse(JSON.stringify(snap)), snap, "plain JSON");
  const h = createGdu(P, { data: AV, world: W, checklists: CHK });
  h.restore(JSON.parse(JSON.stringify(snap)));
  assert.deepEqual(h.serialize(), snap);
  const tail = (x) => { x.step(0.5, FLIGHT, PWR); x.input("press", "fms.fpl"); x.input("turn", "fms.outer", 1); x.step(2, FLIGHT, PWR); return JSON.stringify(x.out) + JSON.stringify(x.serialize()); };
  assert.equal(tail(h), tail(g));
  assert.throws(() => h.restore({}), /serialize/);
});
test("createAvionics composes the display units with the radios and the AFCS (more in avionics.test.mjs)", () => {
  const a = createAvionics(P, { data: AV, world: W, start: "running" });
  a.step(0.1, FLIGHT, PWR);
  assert.equal(typeof a.out.radio.com1.act, "number", "the radios fill out.radio");
  assert.equal(a.out.ap.fd, false, "the AFCS fills out.ap");
  const stby = a.out.radio.com1.stby;
  assert.equal(a.input("press", "radio.com_swap"), true, "the radios take the radio keys");
  assert.equal(a.out.radio.com1.act, stby);
  assert.equal(a.input("press", "pfd.softkey_2"), true);
  assert.equal(a.out.pfd.inset.on, true);
  a.gdu.nav.fpl.loadApproach("XSDR", "ILS 27", "VECTORS", { activate: true, pos: [FLIGHT.x_m, FLIGHT.z_m] });
  a.input("press", "ap.key_ga");
  a.step(0.1, FLIGHT, PWR);
  assert.equal(a.out.nav.gps.active, "XSAMA", "the GA switch activates the missed approach");
  assert.equal(a.out.ap.lat.active, "GA");
  const s = a.serialize();
  const b = createAvionics(P, { data: AV, world: W });
  b.restore(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(b.serialize(), s);
});
