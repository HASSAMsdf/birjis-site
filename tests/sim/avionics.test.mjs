// node --test tests/sim/ : sim/avionics.js createAvionics, the composed avionics (display units + sim/radios.js + sim/afcs.js).
// Every state key the routes of data/avionics.json accept is driven in the parked cockpit and in flight, each with a visible
// effect in av.out; then no power, reversion, the cross-module wiring, and a scripted 10-minute approach run twice.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createAvionics } from "../../sim/avionics.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (p) => JSON.parse(fs.readFileSync(ROOT + p, "utf8"));
const AV = J("data/avionics.json");
const W = J("data/world.json");
const C = J("data/cockpit-controls.json");
const P = makeParams(J("data/c172s-training-values.json"));
const SRC = fs.readFileSync(ROOT + "sim/avionics.js", "utf8");

const PWR = { pfd: true, mfd: true, com1: true, com2: true, nav1: true, nav2: true, xpdr: true, audio: true, ap: true, adc: true, ahrs: true, dme: true, gps: true };
const OFF = Object.fromEntries(Object.keys(PWR).map((k) => [k, false]));
const PARKED = {
  t: 0, x_m: -60, z_m: 215, alt_ft: 600, palt_ft: 600, ias_kt: 0, tas_kt: 0, gs_kt: 0, vs_fpm: 0, hdg_deg: 360, trk_deg: 360,
  pitch_deg: 0, roll_deg: 0, onGround: true, oat_c: 15, wind_dir: 270, wind_kt: 8, g_load: 1, traffic: [],
};
// on the extended centreline of runway 27, 15 km east, level at 3000 ft, heading west
const FLIGHT = {
  t: 600, x_m: 15000, z_m: 0, alt_ft: 3000, palt_ft: 3000, ias_kt: 105, tas_kt: 110, gs_kt: 110, vs_fpm: 0, hdg_deg: 270, trk_deg: 270,
  pitch_deg: 2, roll_deg: 0, onGround: false, oat_c: 10, wind_dir: 250, wind_kt: 12, g_load: 1, traffic: [],
};
const ENVS = [["parked", PARKED], ["flight", FLIGHT]];
const CHK = { groups: [{ name: "NORMAL", lists: [{ name: "BEFORE TAKEOFF", items: ["Doors", "Flaps"] }] }] };
const ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

// ---------------------------------------------------------------------------------------------------- helpers
function mk(env, o = {}) {
  const a = createAvionics(P, { data: AV, world: W, controls: C, start: "running", checklists: CHK, ...o });
  a.step(0.1, env, PWR);
  return a;
}
const st = (a, env, dt = 0.1, pwr = PWR) => a.step(dt, env, pwr);
const labels = (a, u) => a.out[u].softkeys.map((k) => k.label);
function pressLabel(a, u, label) {
  const i = labels(a, u).indexOf(label);
  assert.ok(i >= 0, `${u}: no softkey ${label} in [${labels(a, u).join("|")}]`);
  return a.input("press", `${u}.softkey_${i + 1}`);
}
function sk(a, u, n, label) {
  assert.equal(a.out[u].softkeys[n - 1].label, label, `${u}.softkey_${n} is ${label} at ${a.out[u].level}`);
  assert.equal(a.out[u].softkeys[n - 1].enabled, true, `${u}.softkey_${n} enabled`);
  assert.equal(a.input("press", `${u}.softkey_${n}`), true, `${u}.softkey_${n} (${label}) acts`);
}
// identifier entry with the FMS knobs: small knob = letter, large knob = next position
function typeIdent(a, pre, s) {
  [...s].forEach((ch, i) => { if (i) a.input("turn", pre + "outer", 1); a.input("turn", pre + "inner", ALPHA.indexOf(ch) + 1); });
}
const fms = (u) => (u === "pfd" ? "fms." : "mfd.fms_");
const bez = (u) => (u === "pfd" ? "fms." : "mfd.");
function dtoTo(a, env, u, ident) {
  assert.equal(a.input("press", bez(u) + "direct_to"), true);
  typeIdent(a, fms(u), ident);
  assert.equal(a.input("press", bez(u) + "ent"), true);
  assert.equal(a.input("press", bez(u) + "ent"), true);
  st(a, env);
  assert.equal(a.out.nav.gps.active, ident, "direct-to active");
}
const snd = (a, kind) => a.out.sounds.filter((s) => s.kind === kind);
const cdiTo = (a, env, src) => { for (let i = 0; i < 3 && a.out.pfd.cdi.source !== src; i++) pressLabel(a, "pfd", "CDI"); st(a, env); assert.equal(a.out.nav.cdi.source, src); };
const near = (x, y, tol = 1e-6) => Math.abs(x - y) <= tol;
function pfdLevel(a, path) { for (const [n, label] of path) sk(a, "pfd", n, label); }
function mfdLevel(a, path) { for (const [n, label] of path) sk(a, "mfd", n, label); }

// ---------------------------------------------------------------------------------------------------- one case per state key
// Each case drives the key in context and asserts what the crew would see or hear (a label, a window, a frequency, a
// mode, a lamp or a sound). Run once parked and once in flight.
const PFD_SK = {
  1: (a) => { pfdLevel(a, [[8, "XPDR"], [8, "CODE"]]); sk(a, "pfd", 1, "0"); assert.equal(a.out.xpdr.entry, "0"); },
  2: (a) => { sk(a, "pfd", 2, "INSET"); assert.equal(a.out.pfd.level, "INSET"); assert.equal(a.out.pfd.inset.on, true); },
  3: (a) => { pfdLevel(a, [[4, "PFD"]]); sk(a, "pfd", 3, "WIND"); assert.equal(a.out.pfd.level, "WIND"); },
  4: (a) => { sk(a, "pfd", 4, "PFD"); assert.equal(a.out.pfd.level, "PFD"); assert.equal(a.out.pfd.softkeys[9].label, "STD BARO"); },
  5: (a) => { pfdLevel(a, [[4, "PFD"]]); sk(a, "pfd", 5, "BRG1"); assert.equal(a.out.pfd.brg1.src, "nav1"); },
  6: (a, env) => {
    a.input("press", "radio.nav_inner"); assert.equal(a.out.radio.tune.nav, "NAV2");
    sk(a, "pfd", 6, "CDI"); assert.equal(a.out.pfd.cdi.source, "NAV1");
    st(a, env); assert.equal(a.out.radio.tune.nav, "NAV1", "CRG p1: the CDI moves the NAV tuning box");
  },
  7: (a) => { sk(a, "pfd", 7, "DME"); assert.equal(a.out.pfd.window.kind, "dme_tune"); },
  8: (a) => { sk(a, "pfd", 8, "XPDR"); assert.equal(a.out.pfd.level, "XPDR"); },
  9: (a) => { sk(a, "pfd", 9, "IDENT"); assert.equal(a.out.xpdr.ident_s, P.v("av.xpdr_ident_s")); assert.equal(snd(a, "xpdr_ident").length, 1); },
  10: (a) => { sk(a, "pfd", 10, "TMR/REF"); assert.equal(a.out.pfd.window.kind, "tmr"); },
  11: (a) => { sk(a, "pfd", 11, "NRST"); assert.equal(a.out.pfd.window.kind, "nrst"); assert.ok(a.out.pfd.window.rows.length > 0); },
  12: (a) => { sk(a, "pfd", 12, "ALERTS"); assert.equal(a.out.pfd.window.kind, "alerts"); },
};
const MFD_SK = {
  1: (a) => { sk(a, "mfd", 1, "ENGINE"); assert.equal(a.out.mfd.level, "ENGINE"); },
  2: (a) => { mfdLevel(a, [[1, "ENGINE"]]); sk(a, "mfd", 2, "LEAN"); assert.equal(a.out.mfd.engine.page, "LEAN"); },
  3: (a) => { sk(a, "mfd", 3, "MAP"); assert.equal(a.out.mfd.level, "MAP"); },
  4: (a) => { mfdLevel(a, [[3, "MAP"]]); const t0 = a.out.mfd.map.terrain; sk(a, "mfd", 4, "TERRAIN"); assert.equal(a.out.mfd.map.terrain, !t0); },
  5: (a) => { mfdLevel(a, [[3, "MAP"]]); const w0 = a.out.mfd.map.airways; sk(a, "mfd", 5, "AIRWAYS"); assert.notEqual(a.out.mfd.map.airways, w0); },
  6: (a) => { mfdLevel(a, [[1, "ENGINE"], [2, "LEAN"]]); sk(a, "mfd", 6, "ASSIST"); assert.equal(a.out.mfd.engine.assist.on, true); },
  7: (a) => {
    mfdLevel(a, [[1, "ENGINE"], [3, "SYSTEM"], [8, "GAL REM"], [4, "-10 GAL"]]);
    const r0 = a.out.mfd.engine.galRem;
    sk(a, "mfd", 7, "+10 GAL"); assert.equal(a.out.mfd.engine.galRem, r0 + 10);
  },
  8: (a) => { mfdLevel(a, [[1, "ENGINE"], [3, "SYSTEM"]]); sk(a, "mfd", 8, "GAL REM"); assert.equal(a.out.mfd.level, "GAL_REM"); },
  9: (a) => {
    mfdLevel(a, [[1, "ENGINE"], [3, "SYSTEM"], [8, "GAL REM"]]);
    const lb = a.out.mfd.softkeys[8].label;
    assert.match(lb, /^\d+ GAL$/);
    sk(a, "mfd", 9, lb); assert.equal(a.out.mfd.engine.galRem, Number(lb.split(" ")[0]));
  },
  10: (a) => { const d0 = a.out.mfd.map.dcltr; sk(a, "mfd", 10, "DCLTR"); assert.notEqual(a.out.mfd.map.dcltr, d0); },
  11: (a) => { mfdLevel(a, [[1, "ENGINE"]]); sk(a, "mfd", 11, "BACK"); assert.equal(a.out.mfd.level, "top"); },
  12: (a) => {
    sk(a, "mfd", 12, "CHKLIST"); assert.equal(a.out.mfd.page.id, "checklist");
    const c = a.out.mfd.chklist; assert.equal(c.groups[c.group].lists[c.list], "BEFORE TAKEOFF"); assert.equal(c.items[0].text, "Doors");
  },
};

const CASES = {
  // ---- PFD bezel (CRG p23-26, p36; IM 7-15) ----
  "fms.outer": (a) => { a.input("press", "fms.direct_to"); assert.equal(a.out.pfd.window.field, "ident"); assert.equal(a.input("turn", "fms.outer", 1), true); assert.equal(a.out.pfd.window.field, "alt"); },
  "fms.inner": (a) => {
    a.input("press", "fms.direct_to");
    assert.equal(a.input("turn", "fms.inner", ALPHA.indexOf("X") + 1), true); assert.equal(a.out.pfd.window.ident, "X");
    assert.equal(a.input("press", "fms.inner"), true, "push: cursor off (CRG p36)"); assert.equal(a.out.pfd.cursor, null); assert.equal(a.out.pfd.window.cursorOn, false);
    assert.equal(a.input("turn", "fms.inner", 1), false, "no cursor: the knob waits"); assert.equal(a.out.pfd.window.ident, "X");
    assert.equal(a.input("press", "fms.inner"), true); assert.equal(a.out.pfd.cursor, "ident");
  },
  "fms.joystick": (a) => {
    const r0 = a.out.pfd.inset.range_nm;
    assert.equal(a.input("turn", "fms.joystick", 1), true); assert.ok(a.out.pfd.inset.range_nm > r0, "RANGE: inset range");
    pressLabel(a, "pfd", "INSET");
    assert.equal(a.input("press", "fms.joystick"), true); assert.equal(a.out.pfd.inset.pan, true);
    const p0 = a.out.pfd.inset.pointer;
    assert.equal(a.input("move", "fms.joystick", [1, 0]), true); assert.notDeepEqual(a.out.pfd.inset.pointer, p0);
  },
  "fms.direct_to": (a, env) => { dtoTo(a, env, "pfd", "XDR"); assert.equal(a.out.pfd.window, null); },
  "fms.menu": (a) => { a.input("press", "fms.fpl"); assert.equal(a.input("press", "fms.menu"), true); assert.ok(a.out.pfd.menu.items.length > 0); },
  "fms.fpl": (a) => { assert.equal(a.input("press", "fms.fpl"), true); assert.equal(a.out.pfd.window.kind, "fpl"); a.input("press", "fms.fpl"); assert.equal(a.out.pfd.window, null); },
  "fms.proc": (a) => { assert.equal(a.input("press", "fms.proc"), true); assert.equal(a.out.pfd.window.kind, "proc"); },
  "fms.clr": (a) => { a.input("press", "fms.direct_to"); assert.equal(a.input("press", "fms.clr"), true); assert.equal(a.out.pfd.window, null); },
  "fms.ent": (a, env) => {
    pressLabel(a, "pfd", "NRST");
    const f = a.out.pfd.window.rows[0].mhz;
    assert.equal(a.input("press", "fms.ent"), true);
    st(a, env);
    assert.ok(near(a.out.radio.com1.stby, f), "CRG p17: NRST + ENT puts the frequency in the COM standby");
  },
  // ---- MFD bezel (the same bezel, IM 7-15; on the panel since step B1, routes.mfd_bezel_planned) ----
  "mfd.fms_outer": (a) => { const g0 = a.out.mfd.page.group; assert.equal(a.input("turn", "mfd.fms_outer", 1), true); assert.notEqual(a.out.mfd.page.group, g0); },
  "mfd.fms_inner": (a) => {
    const p0 = a.out.mfd.page.id;
    assert.equal(a.input("turn", "mfd.fms_inner", 1), true); assert.notEqual(a.out.mfd.page.id, p0);
    a.input("press", "mfd.fpl"); assert.equal(a.input("press", "mfd.fms_inner"), true); assert.equal(a.out.mfd.cursor, true, "push: cursor (CRG p36)");
  },
  "mfd.joystick": (a) => {
    const r0 = a.out.mfd.map.range_nm;
    assert.equal(a.input("turn", "mfd.joystick", 1), true); assert.ok(a.out.mfd.map.range_nm > r0);
    assert.equal(a.input("press", "mfd.joystick"), true); assert.equal(a.out.mfd.map.pan, true);
    const p0 = a.out.mfd.map.pointer;
    assert.equal(a.input("move", "mfd.joystick", [1, 0]), true); assert.notDeepEqual(a.out.mfd.map.pointer, p0);
  },
  "mfd.direct_to": (a, env) => { dtoTo(a, env, "mfd", "XDR"); },
  "mfd.menu": (a) => { assert.equal(a.input("press", "mfd.menu"), true); assert.ok(a.out.mfd.menu.items.some((x) => x.label === "Map Setup")); },
  "mfd.fpl": (a) => { assert.equal(a.input("press", "mfd.fpl"), true); assert.equal(a.out.mfd.page.id, "fpl_active"); a.input("press", "mfd.fpl"); assert.equal(a.out.mfd.page.id, "nav_map"); },
  "mfd.proc": (a) => { assert.equal(a.input("press", "mfd.proc"), true); assert.equal(a.out.mfd.window.kind, "proc"); },
  "mfd.clr": (a) => {
    a.input("press", "mfd.direct_to"); assert.equal(a.input("press", "mfd.clr"), true); assert.equal(a.out.mfd.window, null);
    a.input("turn", "mfd.fms_outer", 1); assert.notEqual(a.out.mfd.page.id, "nav_map");
    assert.equal(a.input("press", "mfd.clr", "hold"), true); assert.equal(a.out.mfd.page.id, "nav_map", "CLR held: navigation map");
  },
  "mfd.ent": (a) => { a.input("press", "mfd.direct_to"); typeIdent(a, "mfd.fms_", "XDR"); assert.equal(a.input("press", "mfd.ent"), true); assert.equal(a.out.mfd.window.field, "act"); },
  // ---- BARO, CRS, display backup ----
  "nav.baro": (a) => {
    assert.equal(a.input("turn", "nav.baro", 3), true);
    assert.equal(a.out.pfd.baro.text, "29.95IN"); assert.equal(a.out.nav.baro_inhg, 29.95);
    assert.equal(a.input("set", "nav.baro", 30.12), true); assert.equal(a.out.nav.baro_inhg, 30.12);
    pressLabel(a, "pfd", "PFD"); pressLabel(a, "pfd", "STD BARO");
    assert.equal(a.out.pfd.baro.text, "STD BARO"); assert.equal(a.out.nav.baro_inhg, P.v("av.std_baro_inhg"));
    pressLabel(a, "pfd", "ALT UNIT"); pressLabel(a, "pfd", "HPA");
    const h0 = a.out.pfd.baro.hpa;
    a.input("turn", "nav.baro", 2); assert.equal(a.out.pfd.baro.hpa, h0 + 2 * P.v("av.baro_step_hpa")); assert.equal(a.out.pfd.baro.text, `${h0 + 2}HPA`);
  },
  "nav.crs": (a, env) => {
    cdiTo(a, env, "NAV1");
    assert.equal(a.input("turn", "nav.crs", 5), true); assert.equal(a.out.nav.cdi.crs, 5); assert.equal(a.out.pfd.crsBox, true); assert.equal(a.out.nav.crs_deg, 5);
    assert.equal(a.input("press", "nav.crs"), true, "push: the localizer course"); assert.equal(a.out.nav.cdi.crs, 270);
  },
  "disp.backup": (a) => {
    assert.equal(a.input("press", "disp.backup"), true); assert.equal(a.out.reversion, true); assert.equal(a.out.pfd.level, "top_rev"); assert.equal(a.out.mfd.shows, "pfd_eis");
    assert.equal(a.input("set", "disp.backup", "OFF"), true); assert.equal(a.out.reversion, false); assert.equal(a.out.mfd.shows, "mfd");
  },
  // ---- transponder keys (the G1000 drives it from the PFD; separate keys for the sheet) ----
  "xpdr.mode": (a) => { assert.equal(a.input("set", "xpdr.mode", "ALT"), true); assert.equal(a.out.xpdr.mode, "ALT"); assert.equal(a.input("press", "xpdr.mode"), true); assert.equal(a.out.xpdr.mode, "GND"); },
  "xpdr.code": (a) => { assert.equal(a.input("set", "xpdr.code", "4521"), true); assert.equal(a.out.xpdr.code, "4521"); assert.equal(a.input("set", "xpdr.code", "4581"), false, "octal digits only"); },
  "xpdr.ident": (a) => { assert.equal(a.input("press", "xpdr.ident"), true); assert.equal(a.out.xpdr.ident_s, P.v("av.xpdr_ident_s")); assert.equal(snd(a, "xpdr_ident").length, 1); },
  "xpdr.vfr": (a) => { a.input("set", "xpdr.code", "4521"); assert.equal(a.input("press", "xpdr.vfr"), true); assert.equal(a.out.xpdr.code, "1200"); a.input("press", "xpdr.vfr"); assert.equal(a.out.xpdr.code, "4521", "CRG p15: a second press restores"); },
  // ---- NAV/COM radios (CRG p16-17) ----
  "radio.com_outer": (a) => { const f = a.out.radio.com1.stby; assert.equal(a.input("turn", "radio.com_outer", 1), true); assert.ok(near(a.out.radio.com1.stby, f + 1)); },
  "radio.com_inner": (a) => {
    const f = a.out.radio.com1.stby;
    assert.equal(a.input("turn", "radio.com_inner", 1), true); assert.ok(near(a.out.radio.com1.stby, f + P.v("sys.com_step_khz") / 1000));
    assert.equal(a.input("press", "radio.com_inner"), true); assert.equal(a.out.radio.tune.com, "COM2");
  },
  "radio.com_swap": (a) => {
    const { act, stby } = a.out.radio.com1;
    assert.equal(a.input("press", "radio.com_swap"), true); a.input("release", "radio.com_swap");
    assert.equal(a.out.radio.com1.act, stby); assert.equal(a.out.radio.com1.stby, act);
  },
  "radio.com_vol": (a, env) => {
    const v0 = a.out.radio.com1.vol;
    assert.equal(a.input("turn", "radio.com_vol", -2), true); assert.ok(near(a.out.radio.com1.vol, v0 - 2 * P.v("av.vol_step")));
    assert.equal(a.input("set", "radio.com_vol", 0.8), true); assert.equal(a.out.radio.com1.vol, 0.8);
    assert.equal(a.input("press", "radio.com_vol"), true); assert.equal(a.out.radio.com1.sq, true);
    st(a, env); assert.equal(snd(a, "hiss").length, 1, "squelch off: hiss");
  },
  "radio.nav_outer": (a) => { const f = a.out.radio.nav1.stby; assert.equal(a.input("turn", "radio.nav_outer", 1), true); assert.ok(near(a.out.radio.nav1.stby, f + 1)); },
  "radio.nav_inner": (a) => {
    const f = a.out.radio.nav1.stby;
    assert.equal(a.input("turn", "radio.nav_inner", 1), true); assert.ok(near(a.out.radio.nav1.stby, f + P.v("sys.nav_step_khz") / 1000));
    assert.equal(a.input("press", "radio.nav_inner"), true); assert.equal(a.out.radio.tune.nav, "NAV2");
  },
  "radio.nav_swap": (a, env) => {
    const stby = a.out.radio.nav1.stby;
    assert.equal(a.input("press", "radio.nav_swap"), true); assert.equal(a.out.radio.nav1.act, stby);
    st(a, env); assert.equal(a.out.nav.nav1.ident, "XDR", "the PFD receiver follows the new active frequency");
  },
  "radio.nav_vol": (a, env) => {
    const v0 = a.out.radio.nav1.vol;
    assert.equal(a.input("turn", "radio.nav_vol", 2), true); assert.ok(near(a.out.radio.nav1.vol, v0 + 2 * P.v("av.vol_step")));
    assert.equal(a.input("set", "radio.nav_vol", 0.2), true); assert.equal(a.out.radio.nav1.vol, 0.2);
    a.input("set", "audio.nav1", "ON");
    assert.equal(a.input("press", "radio.nav_vol"), true); assert.equal(a.out.radio.nav1.id, true);
    st(a, env); assert.deepEqual(snd(a, "ident").map((s) => [s.radio, s.ident]), [["NAV1", "IXSD"]], "Morse ident");
  },
  "radio.ptt": (a, env) => pttCase(a, env, "radio.ptt"),
  "radio.ptt_hand": (a, env) => pttCase(a, env, "radio.ptt_hand"),
  "radio.ptt_left": (a, env) => pttCase(a, env, "radio.ptt_left"),
  // ---- audio panel (CRG p16-18) ----
  "audio.mic": (a) => { assert.equal(a.input("set", "audio.mic", "COM2"), true); assert.equal(a.out.audio.mic, "COM2"); assert.equal(a.out.lamps.aud_com2, true); assert.equal(a.out.radio.com2.mic, true); },
  "audio.nav1": (a) => audioKey(a, "nav1", () => a.out.audio.monitor.nav1),
  "audio.nav2": (a) => audioKey(a, "nav2", () => a.out.audio.monitor.nav2),
  "audio.mkr": (a) => audioKey(a, "mkr", () => a.out.audio.monitor.mkr),
  "audio.dme": (a, env) => { audioKey(a, "dme", () => a.out.audio.monitor.dme); a.input("set", "audio.dme", "ON"); st(a, env); assert.equal(snd(a, "ident")[0].radio, "DME"); },
  "audio.pa": (a) => { audioKey(a, "pa", () => a.out.audio.pa); a.input("set", "audio.pa", "ON"); assert.equal(a.out.audio.mic, null, "PA: no COM transmits"); },
  "audio.spkr": (a) => audioKey(a, "spkr", () => a.out.audio.spkr.on),
  "audio.pilot": (a) => { audioKey(a, "pilot", () => a.out.audio.iso === "PILOT"); a.input("set", "audio.pilot", "ON"); assert.equal(a.out.audio.instructorHeard, false); },
  "audio.aux": (a) => { assert.equal(a.input("set", "audio.aux", "PLUGGED"), true); assert.equal(a.out.audio.music, true); assert.equal(a.input("set", "audio.aux", "EMPTY"), true); assert.equal(a.out.audio.music, false); },
  // ---- GFC 700 (CRG p19-22, p113) ----
  "ap.key_fd": (a) => { assert.equal(a.input("press", "ap.key_fd"), true); assert.equal(a.out.ap.fd, true); assert.equal(a.out.lamps.afcs_fd, true); assert.equal(a.out.pfd.fd.shown, true); assert.equal(a.out.pfd.afcs.vert_active, "PIT"); },
  "ap.key_ap": (a, env) => {
    assert.equal(a.input("press", "ap.key_ap"), true); assert.equal(a.out.ap.on, true); assert.equal(a.out.pfd.afcs.ap, "AP"); assert.equal(a.out.lamps.afcs_ap, true);
    assert.equal(a.input("press", "ap.key_ap"), true); assert.equal(a.out.ap.on, false); assert.equal(snd(a, "ap_disconnect")[0].on, true);
    st(a, env);
  },
  "ap.key_hdg_mode": (a) => { assert.equal(a.input("press", "ap.key_hdg_mode"), true); assert.equal(a.out.ap.lat.active, "HDG"); assert.equal(a.out.lamps.afcs_hdg_mode, true); },
  "ap.key_nav": (a, env) => {
    cdiTo(a, env, "NAV2");
    assert.equal(a.input("press", "ap.key_nav"), true); assert.ok([a.out.ap.lat.active, a.out.ap.lat.armed].includes("VOR")); assert.equal(a.out.lamps.afcs_nav, true);
  },
  "ap.key_apr": (a, env) => {
    cdiTo(a, env, "NAV1");
    assert.equal(a.input("press", "ap.key_apr"), true); assert.ok([a.out.ap.lat.active, a.out.ap.lat.armed].includes("LOC")); assert.ok(a.out.ap.vert.armed.includes("GS"));
    assert.equal(a.out.lamps.afcs_apr, true);
  },
  "ap.key_alt": (a, env) => { assert.equal(a.input("press", "ap.key_alt"), true); assert.equal(a.out.ap.vert.active, "ALT"); assert.equal(a.out.ap.vert.ref, `${Math.round(env.alt_ft / 10) * 10}FT`); },
  "ap.key_vs": (a) => { assert.equal(a.input("press", "ap.key_vs"), true); assert.equal(a.out.ap.vert.active, "VS"); assert.equal(a.out.pfd.afcs.vert_ref, "0FPM"); },
  "ap.key_flc": (a) => { assert.equal(a.input("press", "ap.key_flc"), true); assert.equal(a.out.ap.vert.active, "FLC"); assert.match(a.out.pfd.afcs.vert_ref, /^\d+KT$/); },
  "ap.key_vnv": (a, env) => {
    a.gdu.nav.fpl.insert(0, "XKAMR", { pos: [env.x_m, env.z_m] });
    a.gdu.nav.fpl.setAlt(0, env.alt_ft - 500, "AT");
    a.gdu.nav.fpl.directTo("XKAMR", [env.x_m, env.z_m]);
    st(a, env);
    assert.equal(a.input("press", "ap.key_vnv"), true); assert.ok(a.out.ap.vert.armed.includes("VPTH")); assert.equal(a.out.lamps.afcs_vnv, true);
  },
  "ap.key_up": (a) => { a.input("press", "ap.key_fd"); const p0 = a.out.ap.pitch_ref; assert.equal(a.input("press", "ap.key_up"), true); a.input("release", "ap.key_up"); assert.equal(a.out.ap.pitch_ref, p0 + P.v("sys.ap_pitch_step_deg")); },
  "ap.key_dn": (a) => { a.input("press", "ap.key_fd"); const p0 = a.out.ap.pitch_ref; assert.equal(a.input("press", "ap.key_dn"), true); a.input("release", "ap.key_dn"); assert.equal(a.out.ap.pitch_ref, p0 - P.v("sys.ap_pitch_step_deg")); },
  "ap.key_ga": (a, env) => {
    assert.equal(a.input("press", "ap.key_ga"), true);
    const m = env.onGround ? "TO" : "GA";
    assert.equal(a.out.ap.lat.active, m); assert.equal(a.out.ap.vert.active, m); assert.equal(a.out.pfd.afcs.lat_active, m);
  },
  "ap.disc": (a, env) => {
    a.input("press", "ap.key_ap"); assert.equal(a.out.ap.on, true);
    assert.equal(a.input("press", "ap.disc"), true); assert.equal(a.out.ap.on, false); assert.equal(a.out.ap.trim_interrupt, true);
    assert.equal(snd(a, "ap_disconnect").length, 1); assert.equal(a.out.pfd.afcs.ap_color, "yellow");
    a.input("release", "ap.disc"); st(a, env); assert.equal(a.out.ap.trim_interrupt, false);
  },
  "ap.hdg_bug": (a, env) => {
    const h0 = a.out.ap.hdg_bug;
    assert.equal(a.input("turn", "ap.hdg_bug", 5), true); assert.equal(a.out.ap.hdg_bug, ((h0 + 4) % 360) + 1); assert.equal(a.out.pfd.hdgBox, true); assert.equal(a.out.pfd.hdgBug.deg, a.out.ap.hdg_bug);
    assert.equal(a.input("press", "ap.hdg_bug"), true, "push: sync"); assert.equal(a.out.ap.hdg_bug, env.hdg_deg);
  },
  "ap.key_bc": (a, env) => {
    cdiTo(a, env, "NAV1");
    assert.equal(a.input("press", "ap.key_bc"), true);
    assert.ok([a.out.ap.lat.active, a.out.ap.lat.armed].includes("BC"), "CRG p19: BC on a valid LOC");
    assert.ok(!a.out.ap.vert.armed.includes("GS"), "no glideslope on a back course");
    assert.equal(a.out.lamps.afcs_bc, true);
    assert.equal(a.input("press", "ap.key_bc"), true); assert.ok(![a.out.ap.lat.active, a.out.ap.lat.armed].includes("BC"), "second press cancels");
    const b = mk(env); cdiTo(b, env, "NAV2");
    b.input("press", "ap.key_bc"); assert.equal(b.out.ap.fd, false, "a VOR: BC does nothing (CRG p19 footnote)"); assert.equal(!!b.out.lamps.afcs_bc, false);
  },
  "ap.cws": (a, env) => {
    assert.equal(a.out.ap.fd, false);
    assert.equal(a.input("press", "ap.cws"), true); assert.equal(a.out.ap.fd, true, "CRG p19: CWS turns the FD on");
    assert.equal(a.out.ap.lat.active, "ROL"); assert.equal(a.out.ap.vert.active, "PIT");
    a.input("release", "ap.cws");
    a.input("press", "ap.key_ap"); assert.equal(a.out.ap.on, true);
    assert.equal(a.input("press", "ap.cws"), true); assert.equal(a.out.ap.on, true, "CWS keeps the AP engaged"); assert.equal(a.out.ap.cws, true, "servos released");
    const e2 = { ...env, pitch_deg: env.pitch_deg + 3 };
    st(a, e2); assert.ok(near(a.out.ap.cmd_pitch_deg, e2.pitch_deg), "the command bars follow the hand-flown attitude");
    a.input("release", "ap.cws"); assert.equal(a.out.ap.cws, false); assert.ok(near(a.out.ap.pitch_ref, e2.pitch_deg), "release: the new pitch is held");
  },
  "ap.met_r": (a, env) => {
    assert.equal(a.input("set", "ap.met_r", "NOSE UP"), true); st(a, env); assert.equal(a.out.ap.trim_cmd, 0, "CRG p117: one half alone does nothing");
    a.input("set", "ap.met_l", "NOSE UP"); st(a, env); assert.equal(a.out.ap.trim_cmd, 1, "both halves the same way");
    a.input("set", "ap.met_l", "NOSE DN"); st(a, env); assert.equal(a.out.ap.trim_cmd, 0, "opposite halves");
    a.input("set", "ap.met_r", "OFF"); a.input("set", "ap.met_l", "OFF"); st(a, env); assert.equal(a.out.ap.trim_cmd, 0);
  },
  "ap.alt_sel": (a) => { assert.equal(a.input("turn", "ap.alt_sel", 5), true); assert.equal(a.out.ap.alt_sel, 5 * P.v("sys.ap_alt_sel_step_ft")); assert.equal(a.out.pfd.altSel.ft, a.out.ap.alt_sel); },
};
for (let n = 1; n <= 12; n++) { CASES[`pfd.softkey_${n}`] = PFD_SK[n]; CASES[`mfd.softkey_${n}`] = MFD_SK[n]; }

// Names the modules accept (some of them panel rows since step B1, others for the sheet or the instructor): same rule.
const EXTRA = {
  "audio.coplt": (a) => audioKey(a, "coplt", () => a.out.audio.iso === "COPILOT"),
  "audio.com1": (a) => { a.input("set", "audio.mic", "COM2"); audioKey(a, "com1", () => a.out.audio.monitor.com1); },
  "audio.com2": (a) => audioKey(a, "com2", () => a.out.audio.monitor.com2),
  "audio.com1_mic": (a) => { a.input("set", "audio.mic", "COM2"); assert.equal(a.input("press", "audio.com1_mic"), true); assert.equal(a.out.audio.mic, "COM1"); },
  "audio.com2_mic": (a) => { assert.equal(a.input("press", "audio.com2_mic"), true); assert.equal(a.out.audio.mic, "COM2"); },
  "audio.play": (a, env) => {
    const f = a.out.radio.com1.act;
    st(a, { ...env, radioMessages: [{ mhz: f, text: "wind two seven zero at eight", t: 1 }] });
    assert.equal(a.out.audio.recorder.length, 1, "CRG p17: the COM MIC audio is recorded");
    assert.equal(a.input("press", "audio.play"), true); assert.equal(a.out.audio.play.on, true); assert.equal(snd(a, "playback")[0].text, "wind two seven zero at eight");
    assert.equal(a.input("press", "audio.mkr"), true); assert.equal(a.out.audio.play.on, false, "MKR/MUTE stops the play");
  },
  "radio.com_sq": (a) => { assert.equal(a.input("press", "radio.com_sq"), true); assert.equal(a.out.radio.com1.sq, true); },
  "radio.nav_id": (a) => { assert.equal(a.input("press", "radio.nav_id"), true); assert.equal(a.out.radio.nav1.id, true); },
  "xpdr.alt": (a, env) => {
    assert.equal(a.out.xpdr.mode, env.onGround ? "GND" : "ALT", "automatic GND/ALT (an airborne start counts as a lift-off)");
    a.input("press", "xpdr.stby"); assert.equal(a.input("press", "xpdr.alt"), true); assert.equal(a.out.xpdr.mode, "ALT");
  },
  "xpdr.digit": (a) => { assert.equal(a.input("press", "xpdr.digit", "7"), true); assert.equal(a.out.xpdr.entry, "7"); },
  "ap.key_hdg": (a) => { assert.equal(a.input("press", "ap.key_hdg"), true); assert.equal(a.out.ap.lat.active, "HDG"); },
  "ap.key_nose_up": (a) => { a.input("press", "ap.key_fd"); const p0 = a.out.ap.pitch_ref; a.input("press", "ap.key_nose_up"); a.input("release", "ap.key_nose_up"); assert.ok(a.out.ap.pitch_ref > p0); },
  "ap.ga": (a, env) => { assert.equal(a.input("press", "ap.ga"), true); assert.equal(a.out.ap.lat.active, env.onGround ? "TO" : "GA"); },
  "ap.alt_sel_outer": (a) => { assert.equal(a.input("turn", "ap.alt_sel_outer", 2), true); assert.equal(a.out.ap.alt_sel, 2 * P.v("afcs.alt_sel_outer_ft")); },
  "ap.met": (a, env) => { assert.equal(a.input("set", "ap.met", "UP"), true); st(a, env); assert.equal(a.out.ap.trim_cmd, 1); a.input("set", "ap.met", "OFF"); st(a, env); assert.equal(a.out.ap.trim_cmd, 0); },
  "ap.met_l": (a, env) => {
    a.input("set", "ap.met_l", "DN"); assert.equal(a.input("set", "ap.met_r", "DN"), true); st(a, env); assert.equal(a.out.ap.trim_cmd, -1);
    a.input("set", "ap.met_l", "NOSE DN"); a.input("set", "ap.met_r", "NOSE DN"); st(a, env); assert.equal(a.out.ap.trim_cmd, -1, "the cockpit row's words");
  },
};

function pttCase(a, env, k) {
  assert.equal(a.input("press", k), false, "the transmitter keys at the next step");
  st(a, env);
  assert.equal(a.out.radio.tx.on, true); assert.equal(a.out.radio.tx.com, "COM1"); assert.deepEqual(snd(a, "tx").map((s) => s.on), [true]);
  assert.equal(a.out.audio.spkr.muted, false);
  a.input("set", "audio.spkr", "ON"); assert.equal(a.out.audio.spkr.muted, true, "CRG p18: speaker muted while the PTT is pressed");
  a.input("release", k); st(a, env);
  assert.equal(a.out.radio.tx.on, false); assert.deepEqual(snd(a, "tx").map((s) => s.on), [false]);
}
function audioKey(a, name, on) {
  const k = "audio." + name;
  assert.equal(on(), false, `${k} starts off`);
  assert.equal(a.input("set", k, "ON"), true); assert.equal(on(), true, `${k} on`);
  const lamp = { com1: "aud_com1_rx", com2: "aud_com2_rx" }[name] || "aud_" + name;
  assert.equal(!!a.out.lamps[lamp], true, `${k} lamp`);
  assert.equal(a.input("press", k), true); assert.equal(on(), false, `${k} press toggles off`);
}

// ---------------------------------------------------------------------------------------------------- tests
test("routes: every forwarded key goes to its unit; not_forwarded keys are refused", () => {
  const a = mk(PARKED);
  assert.equal(a.route("pfd.softkey_3"), "gdu"); assert.equal(a.route("mfd.fms_inner"), "gdu"); assert.equal(a.route("fms.ent"), "gdu");
  assert.equal(a.route("nav.baro"), "gdu"); assert.equal(a.route("nav.crs"), "gdu"); assert.equal(a.route("disp.backup"), "gdu"); assert.equal(a.route("xpdr.code"), "gdu");
  assert.equal(a.route("radio.com_swap"), "radios"); assert.equal(a.route("audio.mkr"), "radios"); assert.equal(a.route("ap.key_apr"), "afcs");
  for (const k of ["elt.switch", "cb.pfd", "nav.sb_baro", "nav.gi275_baro", "eng.mixture", ""]) {
    assert.equal(a.route(k), null, k);
    const before = JSON.stringify(a.out);
    for (const kind of ["press", "turn", "set"]) assert.equal(a.input(kind, k, kind === "turn" ? 1 : "ON"), false, `${kind} ${k}`);
    assert.equal(JSON.stringify(a.out), before);
  }
  // the DME source is chosen in the PFD DME window (CRG p15), not by the radios' own key
  assert.equal(a.input("set", "radio.dme_src", "NAV2"), false); st(a, PARKED); assert.equal(a.out.nav.dme.src, "NAV1");
  // every forwarded state key of the panel, the PFD bezel and the planned MFD bezel is listed by keys()
  const fwd = (k) => RT.forward_prefixes.some((p) => k.startsWith(p)) || RT.forward_keys.includes(k);
  const RT = AV.routes;
  for (const r of C.controls) if (r.state_key && fwd(r.state_key) && !RT.not_forwarded.some((p) => r.state_key.startsWith(p))) assert.ok(a.keys().includes(r.state_key), r.state_key);
  for (const k of [...RT.pfd_bezel.keys, ...RT.mfd_bezel_planned.keys, ...Object.values(RT.pfd_bezel.knobs)]) assert.ok(a.keys().includes(k), k);
});

const ALL_KEYS = (() => { const a = mk(PARKED); return a.keys(); })();
for (const k of ALL_KEYS) {
  for (const [name, env] of ENVS) {
    test(`key ${k} (${name}): visible effect`, () => {
      const a = mk(env);
      const fn = CASES[k] || EXTRA[k];
      if (fn) { fn(a, env); return; }
      // a key added to the panel later without its own case: it must still change what the crew sees
      const before = JSON.stringify(a.out);
      const r = a.input("press", k) || a.input("turn", k, 1) || a.input("set", k, "ON");
      assert.ok(r && JSON.stringify(a.out) !== before, `${k}: no visible effect`);
    });
  }
}
for (const [k, fn] of Object.entries(EXTRA)) for (const [name, env] of ENVS) test(`extra key ${k} (${name}): visible effect`, () => fn(mk(env), env));

test("every panel key has its own case (not only the generic check)", () => {
  const missing = ALL_KEYS.filter((k) => !CASES[k] && !EXTRA[k]);
  assert.deepEqual(missing, []);
});

// ---------------------------------------------------------------------------------------------------- power
// out without sounds/events: after an input those lists hold only what is pending since the last step
const view = (o) => { const { sounds, events, ...rest } = o; return JSON.stringify(rest); };
const KINDS = (k) => [["press"], ["release"], ["turn", 1], ["turn", -1], ["set", "ON"], ["set", "OFF"], ["set", "COM2"], ["set", 0.3], ["move", [1, 1]], ["press", "hold"], ["release"]];
for (const [name, env] of ENVS) {
  test(`no power (${name}): no key does anything, now or at the next step`, () => {
    const a = mk(env);
    const b = mk(env);
    st(a, env, 0.1, OFF); st(b, env, 0.1, OFF);
    assert.equal(a.out.pfd.phase, "off"); assert.equal(a.out.mfd.phase, "off");
    for (const k of [...ALL_KEYS, ...Object.keys(EXTRA), "xpdr.mode", "xpdr.code", "xpdr.ident", "xpdr.vfr"]) {
      for (const [kind, arg] of KINDS(k)) {
        const before = view(a.out);
        assert.equal(a.input(kind, k, arg), false, `${kind} ${k} ${arg ?? ""} without power`);
        assert.equal(view(a.out), before, `${kind} ${k}: out unchanged`);
        assert.deepEqual(a.out.sounds, [], `${kind} ${k}: no sound`);
      }
    }
    for (let i = 0; i < 5; i++) { st(a, env, 0.1, OFF); st(b, env, 0.1, OFF); }
    assert.equal(JSON.stringify(a.out), JSON.stringify(b.out), "the next steps are the same as with no input");
    assert.equal(a.out.radio.tx.on, false); assert.equal(a.out.ap.on, false); assert.equal(a.out.ap.fd, false);
    assert.deepEqual(a.out.lamps, {});
  });
}

test("one unit unpowered: its keys do nothing, the others work", () => {
  const a = mk(FLIGHT);
  st(a, FLIGHT, 0.1, { ...PWR, com1: false, xpdr: false, ap: false });
  const s0 = a.out.radio.com1.stby;
  assert.equal(a.input("turn", "radio.com_outer", 1), false); assert.equal(a.out.radio.com1.stby, s0);
  a.input("press", "radio.com_inner"); assert.equal(a.input("turn", "radio.com_outer", 1), true, "COM2 still tunes");
  assert.equal(a.input("set", "xpdr.mode", "ALT"), false); assert.equal(a.out.xpdr.mode, "OFF");
  assert.equal(a.input("press", "ap.key_ap"), false); assert.equal(a.out.ap.on, false);
  assert.equal(a.input("press", "ap.key_fd"), true, "the flight director needs the displays and attitude, not the servos"); assert.equal(a.out.ap.fd, true);
  st(a, FLIGHT, 0.1, { ...PWR, com1: false, xpdr: false, ap: false }); st(a, FLIGHT, 0.1, { ...PWR, com1: false, xpdr: false, ap: false });
  assert.ok(a.out.pfd.alerts.list.some((x) => x.text === "XPDR1 FAIL"), "CRG p132");
  assert.equal(a.out.pfd.softkeys[11].label, "ADVISORY");
});

// ---------------------------------------------------------------------------------------------------- reversion (CRG p109)
test("reversion: DISPLAY BACKUP, PFD failure, MFD bezel on the PFD functions, dual failure 121.5", () => {
  for (const [, env] of ENVS) {
    const a = mk(env);
    a.input("press", "disp.backup");
    assert.equal(a.out.reversion, true); assert.equal(a.out.pfd.shows, "pfd_eis"); assert.equal(a.out.mfd.shows, "pfd_eis");
    assert.equal(a.out.pfd.softkeys[0].label, "ENGINE"); assert.deepEqual(labels(a, "mfd"), labels(a, "pfd"), "both bezels show the PFD row");
    a.input("press", "disp.backup");
    assert.equal(a.out.reversion, false);
    // PFD fails: the MFD shows the PFD; its bezel keys act on the PFD functions; radios and AFCS keep working
    const pw = { ...PWR, pfd: false };
    st(a, env, 0.1, pw);
    assert.equal(a.out.reversion, true); assert.equal(a.out.pfd.phase, "off"); assert.equal(a.out.mfd.shows, "pfd_eis");
    const i = labels(a, "mfd").indexOf("CDI");
    assert.ok(i >= 0);
    assert.equal(a.input("press", `mfd.softkey_${i + 1}`), true); assert.equal(a.out.pfd.cdi.source, "NAV1");
    st(a, env, 0.1, pw); assert.equal(a.out.radio.tune.nav, "NAV1");
    assert.equal(a.input("turn", "radio.com_outer", 1), true, "tuning works from the MFD");
    assert.equal(a.input("press", "ap.key_fd"), true); assert.equal(a.out.ap.fd, true);
    assert.equal(a.input("turn", "nav.baro", 1), true, "BARO of the MFD bezel");
    // both displays fail: COM1 goes to 121.500 in the pilot headset, the AFCS keys are lost
    st(a, env, 0.1, { ...PWR, pfd: false, mfd: false });
    assert.equal(a.out.radio.com1.act, P.v("av.com_emergency_mhz")); assert.equal(a.out.radio.dual121, true);
    assert.equal(a.out.ap.fd, false);
    assert.equal(a.input("press", "ap.key_fd"), false);
    assert.equal(a.input("turn", "radio.com_outer", 1), false, "no display: no tuning");
  }
});

// ---------------------------------------------------------------------------------------------------- unusual attitude (CRG p110)
test("unusual attitude removes the AFCS annunciations, FD bars, baro, selected altitude and the rest", () => {
  const a = mk(FLIGHT);
  a.input("press", "ap.key_fd"); pressLabel(a, "pfd", "NRST");
  assert.equal(a.out.pfd.afcs.shown, true); assert.equal(a.out.pfd.fd.shown, true);
  st(a, { ...FLIGHT, roll_deg: 70 });
  const p = a.out.pfd;
  assert.equal(a.out.ua, true);
  for (const [n, v] of Object.entries({ afcs: p.afcs.shown, fd: p.fd.shown, altSel: p.altSel.shown, baro: p.baro.shown, xpdrBox: p.xpdrBox.shown, oat: p.oat.shown, time: p.time.shown, vdi: p.vdi.shown, traffic: p.trafficAnn.shown, vnvTarget: p.vnvTarget.shown, dme: p.dmeWin.shown, wind: p.wind.shown, inset: p.inset.shown })) assert.equal(v, false, n);
  assert.equal(p.window, null);
  assert.equal(a.input("press", "fms.fpl"), false, "the lower-right windows are removed");
  st(a, FLIGHT);
  assert.equal(a.out.pfd.afcs.shown, true); assert.equal(a.out.pfd.baro.shown, true);
});

// ---------------------------------------------------------------------------------------------------- cross-module wiring
test("AFCS alerts and annunciations reach the PFD; message advisories from the radios and the sensors", () => {
  const a = mk(FLIGHT);
  a.input("fail", "pitch", true);
  assert.deepEqual(a.out.pfd.afcs.alerts.map((x) => [x.id, x.color]), [["PTCH", "red"]]);
  a.input("fail", "pitch", false);
  // COM1 PTT stuck (CRG p129)
  a.input("press", "radio.ptt");
  for (let t = 0; t < P.v("av.ptt_stuck_s") + 1; t += 1) st(a, FLIGHT, 1);
  st(a, FLIGHT);
  assert.ok(a.out.pfd.alerts.list.some((x) => x.text === "COM1 PTT"));
  assert.equal(a.out.radio.tx.on, false, "a stuck mic stops transmitting");
  a.input("release", "radio.ptt"); st(a, FLIGHT); st(a, FLIGHT);
  assert.ok(!a.out.pfd.alerts.list.some((x) => x.text === "COM1 PTT"));
  // CHECK CRS (CRG p138): the selected course of the LOC on the CDI more than 10 degrees from the published one
  cdiTo(a, FLIGHT, "NAV1");
  a.input("turn", "nav.crs", -90 + 20); st(a, FLIGHT); st(a, FLIGHT);
  assert.equal(a.out.nav.cdi.crs, 290);
  const cc = a.out.pfd.alerts.list.find((x) => x.text === "CHECK CRS");
  assert.ok(cc); assert.equal(cc.detail, "LOC1 IXSD 270");
  a.input("press", "nav.crs"); st(a, FLIGHT); st(a, FLIGHT);
  assert.ok(!a.out.pfd.alerts.list.some((x) => x.text === "CHECK CRS"));
  // GPS lost during an active approach (CRG p130)
  a.gdu.nav.fpl.loadApproach("XSDR", "ILS 27", "VECTORS", { activate: true, pos: [FLIGHT.x_m, FLIGHT.z_m] });
  st(a, FLIGHT); st(a, FLIGHT);
  st(a, FLIGHT, 0.1, { ...PWR, gps: false }); st(a, FLIGHT, 0.1, { ...PWR, gps: false });
  const t = a.out.pfd.alerts.list.map((x) => x.text);
  assert.ok(t.includes("GPS NAV LOST") && t.includes("ABORT APR"), t.join());
});

test("APR with the CDI on GPS arms LOC and GS; the automatic CDI switch to LOC1 hands them to the localizer", () => {
  const off = { ...FLIGHT, x_m: 20000, z_m: -4000 };                 // 2.2 NM north of the final course: no CDI switch yet
  const a = mk(off);
  a.gdu.nav.fpl.loadApproach("XSDR", "ILS 27", "VECTORS", { activate: true, pos: [off.x_m, off.z_m] });
  st(a, off); st(a, off);
  assert.equal(a.out.nav.cdi.source, "GPS");
  a.input("press", "ap.key_apr");
  assert.equal(a.out.ap.lat.armed, "LOC"); assert.ok(a.out.ap.vert.armed.includes("GS"));
  const on = { ...FLIGHT, x_m: 18000, z_m: 0 };
  st(a, on);
  assert.equal(a.out.nav.cdi.source, "NAV1", "IM 4-44: CDI to LOC1");
  st(a, on);
  assert.equal(a.out.ap.lat.active, "LOC"); assert.equal(a.out.ap.nav_src, "NAV1");
});

test("approach capture tunes NAV1 to the localizer when it is not (IM 4-44, CRG p17)", () => {
  const a = mk(FLIGHT);
  a.input("press", "radio.nav_swap");
  assert.equal(a.out.radio.nav1.act, 113.9);
  a.gdu.nav.fpl.loadApproach("XSDR", "ILS 27", "VECTORS", { activate: true, pos: [FLIGHT.x_m, FLIGHT.z_m] });
  st(a, { ...FLIGHT, x_m: 9000, alt_ft: 2300 });
  assert.equal(a.out.pfd.cdi.source, "NAV1");
  assert.equal(a.out.radio.nav1.act, 110.5);
  assert.equal(a.out.radio.nav1.stby, 113.9);
});

test("one source for the DME and the marker beacons: the radios, with the audio panel keys", () => {
  const a = mk(FLIGHT);
  pressLabel(a, "pfd", "PFD"); pressLabel(a, "pfd", "DME");
  st(a, FLIGHT);
  assert.equal(a.out.pfd.dmeWin.shown, true); assert.equal(a.out.pfd.dmeWin.ident, a.out.nav.dme.ident); assert.ok(a.out.pfd.dmeWin.nm > 0);
  const om = { ...FLIGHT, x_m: 10358.3, alt_ft: 2300 };
  st(a, om);
  assert.equal(a.out.pfd.markers, "O"); assert.equal(a.out.nav.marker, "O");
  assert.deepEqual(snd(a, "marker").map((s) => [s.which, s.heard, s.src]), [["O", false, "radios"]], "MKR off: the light only");
  a.input("set", "audio.mkr", "ON");
  st(a, FLIGHT); st(a, om);
  assert.deepEqual(snd(a, "marker").map((s) => [s.which, s.heard]), [["O", true]]);
  assert.equal(a.out.audio.markerTone, "O");
});

test("the radios' frequencies feed the PFD receivers, CDI and bearing pointers", () => {
  const a = mk(FLIGHT);
  pressLabel(a, "pfd", "PFD"); pressLabel(a, "pfd", "BRG2");
  st(a, FLIGHT);
  assert.equal(a.out.pfd.brg2.ident, "XDR");
  assert.equal(a.out.radio.nav2.stby, 116.4);
  assert.equal(a.input("press", "radio.nav_inner"), true);        // tuning box to NAV2
  assert.equal(a.input("press", "radio.nav_swap"), true);         // 116.40 active
  st(a, FLIGHT);
  assert.equal(a.out.radio.nav2.act, 116.4);
  assert.equal(a.out.nav.nav2 && a.out.nav.nav2.inRange ? a.out.nav.nav2.ident : null, a.out.radio.nav2.ident);
  assert.notEqual(a.out.pfd.brg2.ident, "XDR");
});

test("MFD auto-tune goes to the radio in the tuning box; PFD NRST to the COM MIC radio (CRG p17)", () => {
  const a = mk(FLIGHT);
  a.input("press", "radio.com_inner"); a.input("press", "radio.nav_inner");
  assert.equal(a.out.radio.tune.com, "COM2"); assert.equal(a.out.radio.tune.nav, "NAV2"); assert.equal(a.out.audio.mic, "COM1");
  const c1 = a.out.radio.com1.stby;
  const n1 = a.out.radio.nav1.stby;
  const page = (id) => {
    for (let i = 0; i < 6 && !String(a.out.mfd.page.id).startsWith("nrst"); i++) a.input("turn", "mfd.fms_outer", 1);
    for (let i = 0; i < 10 && a.out.mfd.page.id !== id; i++) a.input("turn", "mfd.fms_inner", 1);
    assert.equal(a.out.mfd.page.id, id);
  };
  page("nrst_freq");
  a.input("press", "mfd.fms_inner"); assert.equal(a.input("press", "mfd.ent"), true);
  const f = a.out.mfd.page.nrst.rows[0].mhz;
  st(a, FLIGHT);
  assert.ok(near(a.out.radio.com2.stby, f), "the boxed COM2 gets it"); assert.equal(a.out.radio.com1.stby, c1);
  a.input("press", "mfd.fms_inner");
  page("nrst_vor");
  a.input("press", "mfd.fms_inner"); assert.equal(a.input("press", "mfd.ent"), true);
  const v = a.out.mfd.page.nrst.rows[0].mhz;
  st(a, FLIGHT);
  assert.ok(near(a.out.radio.nav2.stby, v), "the boxed NAV2 gets it"); assert.equal(a.out.radio.nav1.stby, n1);
  // the PFD nearest window: the standby of the active (COM MIC) radio, here COM1 while the box is on COM2
  pressLabel(a, "pfd", "NRST");
  const g = a.out.pfd.window.rows[0].mhz;
  a.input("press", "fms.ent"); st(a, FLIGHT);
  assert.ok(near(a.out.radio.com1.stby, g));
});

test("TIS: a traffic advisory gives the Traffic voice and the PFD TRAFFIC annunciation; no voice from a unit without power", () => {
  const a = mk(FLIGHT);
  assert.equal(a.out.xpdr.mode, "ALT");
  const ta = { ...FLIGHT, traffic: [{ x_m: FLIGHT.x_m - 0.5 * 1852, z_m: 0, alt_ft: FLIGHT.alt_ft + 200, trk_deg: 90, gs_kt: 100 }] };
  const far = { ...FLIGHT, traffic: [{ x_m: FLIGHT.x_m - 3 * 1852, z_m: 0, alt_ft: FLIGHT.alt_ft, trk_deg: 90, gs_kt: 100 }] };
  st(a, far);
  assert.equal(a.out.mfd.traffic.length, 1); assert.equal(a.out.mfd.traffic[0].ta, false); assert.equal(a.out.pfd.trafficAnn.on, false);
  assert.equal(snd(a, "traffic").length, 0);
  st(a, ta);
  assert.equal(a.out.mfd.traffic[0].ta, true); assert.equal(a.out.pfd.trafficAnn.on, true); assert.equal(snd(a, "traffic").length, 1, "CRG p122: Traffic");
  st(a, ta);
  assert.equal(snd(a, "traffic").length, 0, "once per new advisory");
  assert.equal(a.input("press", "xpdr.stby"), true); st(a, ta);
  assert.deepEqual(a.out.mfd.traffic, []); assert.equal(a.out.pfd.trafficAnn.on, false);
  assert.equal(snd(a, "traffic_not_available").length, 1, "CRG p122: Traffic Not Available");
  const b = mk(FLIGHT);
  st(b, FLIGHT, 0.1, OFF);
  assert.equal(snd(b, "traffic_not_available").length, 0, "a display without power says nothing");
});

test("altitude alerting: 1000 ft before the selected altitude and leaving it; a new selection re-arms it", () => {
  const [nearFt, devFt] = P.v("av.alt_alert_ft");
  const a = mk(FLIGHT);
  a.input("turn", "ap.alt_sel", 50);
  const sel = a.out.ap.alt_sel;
  assert.equal(sel, 50 * P.v("sys.ap_alt_sel_step_ft"));
  const at = (alt) => st(a, { ...FLIGHT, alt_ft: alt, palt_ft: alt });
  at(sel - nearFt - 300);
  assert.equal(snd(a, "altitude_alert").length, 0); assert.equal(a.out.pfd.altSel.alert.flash, false);
  at(sel - nearFt + 10);
  assert.deepEqual(snd(a, "altitude_alert").map((x) => [x.why, x.src]), [["approach", "avionics"]]); assert.equal(a.out.pfd.altSel.alert.flash, true);
  at(sel - devFt / 2);
  assert.equal(snd(a, "altitude_alert").length, 0);
  at(sel + devFt + 50);
  assert.deepEqual(snd(a, "altitude_alert").map((x) => x.why), ["deviation"]);
  for (let i = 0; i < (P.v("av.alt_alert_flash_s") + 1) * 10; i++) at(sel + devFt + 50);
  assert.equal(a.out.pfd.altSel.alert.flash, false, "the flash ends");
  a.input("turn", "ap.alt_sel", 10); at(sel + devFt + 50);
  assert.equal(snd(a, "altitude_alert").length, 0, "a new selected altitude: no tone");
  // on the ground or without air data: nothing
  const g = mk(PARKED);
  g.input("turn", "ap.alt_sel", 7);
  st(g, { ...PARKED, alt_ft: 0 }); st(g, PARKED);
  assert.equal(snd(g, "altitude_alert").length, 0);
});

test("out after an input holds only sounds not yet stepped, whichever module took the input", () => {
  const a = mk(FLIGHT);
  a.input("press", "pfd.softkey_9");                                 // IDENT: a display-unit sound
  st(a, FLIGHT);
  assert.equal(snd(a, "xpdr_ident").length, 1, "in the step's out once");
  a.input("press", "ap.key_fd");                                     // an AFCS key: the display units' list is old
  assert.equal(snd(a, "xpdr_ident").length, 0);
  a.input("turn", "radio.com_outer", 1);
  assert.equal(snd(a, "xpdr_ident").length, 0);
});

// ---------------------------------------------------------------------------------------------------- the scripted approach
const THR_X = 762;
const ELEV = 600;
const GP = Math.tan((3 * Math.PI) / 180) / 0.3048;            // ft of height per metre along the 3-degree path
function approachEnv(t) {
  const v = (90 * 1852) / 3600;
  let x = 25000 - v * t;
  const onGround = x <= THR_X;
  if (onGround) x = THR_X - Math.min(THR_X - x, 600);
  const gs = onGround ? Math.max(0, 90 - (THR_X - x) / 7) : 90;
  const alt = onGround ? ELEV : Math.min(3000, ELEV + 50 + (x - THR_X) * GP);
  const vs = alt >= 3000 || onGround ? 0 : -v * 60 * 3.28084 * Math.tan((3 * Math.PI) / 180);
  return {
    t, x_m: x, z_m: 0, alt_ft: alt, palt_ft: alt, ias_kt: gs, tas_kt: gs, gs_kt: gs, vs_fpm: vs, hdg_deg: 270, trk_deg: 270,
    pitch_deg: onGround ? 0 : -1, roll_deg: 0, onGround, oat_c: 12, wind_dir: 270, wind_kt: 5, g_load: 1,
    traffic: [{ x_m: x - 3000, z_m: 400, alt_ft: alt + 500, trk_deg: 90, gs_kt: 100 }],
    radioMessages: t >= 60 && t < 64 ? [{ mhz: 120.15, text: "information alpha wind two seven zero at five", t: 60 }] : [],
  };
}
const SCRIPT = [
  [1, "press", "ap.key_fd"], [1.5, "turn", "ap.hdg_bug", -90], [2, "press", "ap.key_hdg_mode"], [2.5, "turn", "ap.alt_sel", 20],
  [3, "set", "audio.mkr", "ON"], [3.5, "set", "audio.nav1", "ON"], [4, "press", "radio.nav_vol"], [5, "press", "ap.key_apr"],
  [8, "press", "ap.key_ap"], [20, "turn", "nav.baro", 2], [30, "press", "pfd.softkey_2"], [31, "turn", "fms.joystick", -1], [32, "press", "pfd.softkey_11"],
  [70, "press", "audio.play"], [120, "turn", "radio.com_outer", 1], [121, "turn", "radio.com_inner", -4], [122, "press", "radio.com_swap"],
  [122.2, "release", "radio.com_swap"], [130, "press", "radio.ptt"], [134, "release", "radio.ptt"], [140, "press", "radio.com_swap"],
  [140.2, "release", "radio.com_swap"], [200, "press", "mfd.softkey_1"], [201, "press", "mfd.softkey_2"], [260, "press", "pfd.softkey_9"],
  [300, "press", "fms.fpl"], [301, "turn", "fms.outer", 1], [302, "press", "fms.fpl"], [400, "set", "audio.spkr", "ON"],
  [470, "press", "ap.key_ga"], [480, "press", "ap.key_hdg_mode"], [520, "press", "disp.backup"], [540, "press", "disp.backup"],
];
function flyApproach(opts = {}) {
  const a = createAvionics(P, { data: AV, world: W, controls: C, start: "air", checklists: CHK });
  const dt = 0.25;
  a.step(dt, approachEnv(0), PWR);
  a.gdu.nav.fpl.loadApproach("XSDR", "ILS 27", "VECTORS", { activate: true, pos: [25000, 0] });
  let k = 0;
  let h = 2166136261;
  const seen = { lat: new Set(), vert: new Set(), sounds: [], gpsActive: new Set(), xpdrAir: new Set() };
  let av = a;
  for (let i = 1; i <= 2400; i++) {
    const t = i * dt;
    while (k < SCRIPT.length && SCRIPT[k][0] <= t) { const [, kind, key, arg] = SCRIPT[k++]; av.input(kind, key, arg); }
    const o = av.step(dt, approachEnv(t), PWR);
    if (opts.restoreAt === i) { const b = createAvionics(P, { data: AV, world: W, controls: C, checklists: CHK }); b.restore(JSON.parse(JSON.stringify(av.serialize()))); av = b; }
    const s = JSON.stringify(o);
    for (let j = 0; j < s.length; j++) { h ^= s.charCodeAt(j); h = Math.imul(h, 16777619) >>> 0; }
    if (o.ap.lat.active) seen.lat.add(o.ap.lat.active);
    if (o.ap.vert.active) seen.vert.add(o.ap.vert.active);
    for (const x of o.sounds) if (x.kind !== "ident") seen.sounds.push([Math.round(t * 4) / 4, x.kind, x.which || x.text || x.on]);
    if (o.nav.gps && o.nav.gps.active) seen.gpsActive.add(o.nav.gps.active);
    if (!approachEnv(t).onGround) seen.xpdrAir.add(o.xpdr.mode);
  }
  return { av, hash: h, seen, final: JSON.stringify(av.out), state: JSON.stringify(av.serialize()) };
}

test("a scripted 10-minute ILS approach: captures, markers, recorder, missed approach; deterministic and restorable", () => {
  const r1 = flyApproach();
  const r2 = flyApproach();
  assert.equal(r1.hash, r2.hash, "the same out at every step");
  assert.equal(r1.state, r2.state);
  const r3 = flyApproach({ restoreAt: 1200 });                        // serialize at 5 minutes, restore, carry on
  assert.equal(r3.final, r1.final);
  assert.equal(r3.state, r1.state);
  const { seen, av } = r1;
  assert.ok(seen.lat.has("LOC") && seen.vert.has("GS"), `LOC and GS captured: ${[...seen.lat]} / ${[...seen.vert]}`);
  const kinds = seen.sounds.map((x) => x[1]);
  assert.ok(seen.sounds.some((x) => x[1] === "marker" && x[2] === "O") && seen.sounds.some((x) => x[1] === "marker" && x[2] === "M"), "outer and middle markers");
  assert.ok(kinds.includes("rx") && kinds.includes("playback") && kinds.includes("tx") && kinds.includes("xpdr_ident") && kinds.includes("ap_disconnect"), kinds.join());
  assert.equal(av.out.audio.recorder.length, 1);
  assert.ok(seen.gpsActive.has("XSAMA"), "GA: missed approach to XSAMA (CRG p50)");
  assert.equal(av.out.reversion, false);
  assert.deepEqual([...seen.xpdrAir], ["ALT"], "transponder in ALT in the air (started in the air)");
  assert.equal(av.out.xpdr.mode, "GND", "transponder back to GND after landing");
});

// ---------------------------------------------------------------------------------------------------- state, numbers, purity
test("serialize/restore: plain JSON; a restored avionics continues exactly", () => {
  const a = mk(FLIGHT);
  a.input("press", "ap.key_fd"); a.input("press", "radio.com_swap"); a.input("release", "radio.com_swap"); pressLabel(a, "pfd", "CDI");
  st(a, FLIGHT, 1); st(a, FLIGHT, 1);                                   // the advisory is posted one step after it is sensed
  const s = a.serialize();
  assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
  assert.ok(a.out.pfd.alerts.list.some((x) => x.text === "CHECK CRS"), "the course 360 against the localizer 270");
  const b = createAvionics(P, { data: AV, world: W, controls: C, checklists: CHK });
  b.restore(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(b.serialize(), s);
  const tail = (x) => { x.input("press", "ap.key_hdg_mode"); x.input("turn", "radio.nav_outer", 1); x.step(1, FLIGHT, PWR); return JSON.stringify(x.out) + JSON.stringify(x.serialize()); };
  assert.equal(tail(b), tail(a));
  assert.throws(() => b.restore({ v: 1 }), /serialize/);
});

test("composition code: numbers from P, no forbidden calls", () => {
  const comp = SRC.slice(SRC.indexOf("export function createAvionics"));
  const code = comp.replace(/\/\/.*$/gm, "");
  for (const bad of ["Math.random", "Date.now", "document.", "window.", "THREE", "require(", "fetch("]) assert.ok(!code.includes(bad), bad);
  assert.doesNotMatch(SRC, /^\s*import\b[^;]*\.json/m);
  for (const id of ["av.check_crs_deg", "av.baro_step_hpa", "av.alt_alert_ft", "av.alt_alert_flash_s", "av.tis_ta_nm", "av.tis_ta_ft"]) { assert.ok(P.has(id), id); assert.ok(SRC.includes(`"${id}"`), id); }
  assert.equal(P.v("av.check_crs_deg"), 10, "CRG p138");
});
