// node --test tests/sim/ : sim/systems.js (electrical, fuel, start, engine use, vacuum, flaps,
// radios, autopilot keys, annunciations, serialize/restore, determinism).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createSystems, FAILURES, PUSH } from "../../sim/systems.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const P = makeParams(JSON.parse(fs.readFileSync(ROOT + "data/c172s-training-values.json", "utf8")));
const CONTROLS = JSON.parse(fs.readFileSync(ROOT + "data/cockpit-controls.json", "utf8"));
const ENV = { tas_ms: 0, rho: 1.225, oat_c: 15, onGround: true, alt_ft: 0 };
const HZ = 120;

const make = (o = {}) => createSystems(P, { controls: CONTROLS, variant: "2017-2022", seed: 1, start: "cold", ...o });
function run(sys, s, env = ENV, dt = 1 / HZ) {
  for (let i = 0; i < Math.round(s / dt); i++) sys.step(dt, env);
  return sys.out;
}
// Runs until cond(out) or the time is up; returns the seconds it took (Infinity = never).
function until(sys, cond, s, env = ENV) {
  for (let i = 0; i < Math.round(s * HZ); i++) {
    sys.step(1 / HZ, env);
    if (cond(sys.out)) return (i + 1) / HZ;
  }
  return Infinity;
}
const has = (sys, name) => sys.out.annun.includes(name);
const startThrottle = () => P.v("start.throttle_open_in") / P.v("eng.throttle_travel_in");

// Before-start items of the IM (4-12/4-13 order) up to the start itself.
function beforeStart(sys) {
  sys.set("eng.throttle", startThrottle());
  sys.set("eng.mixture", 0);
  sys.set("elec.stby", "TEST");
  run(sys, P.v("start.stby_test_s"));
  sys.release("elec.stby");
  sys.set("elec.stby", "ARM");
  run(sys, 1);
  sys.set("elec.bat", "ON");
  sys.set("elec.alt", "ON");
  sys.set("lights.beacon", "ON");
}
function prime(sys, s) {
  sys.set("fuel.pump", "ON");
  sys.set("eng.mixture", 1);
  run(sys, s);
  sys.set("eng.mixture", 0);
  sys.set("fuel.pump", "OFF");
}
// Magnetos START until the engine fires (max s seconds), then mixture RICH and release.
function crank(sys, s = 10) {
  sys.set("eng.mags", "START");
  const tFire = until(sys, (o) => o.eng.running, s);
  if (tFire !== Infinity) sys.set("eng.mixture", 1);
  sys.release("eng.mags");
  return tFire;
}

test("defaults come from data/cockpit-controls.json", () => {
  const sys = make();
  const first = {};
  for (const c of CONTROLS.controls) if (c.state_key && !(c.state_key in first)) first[c.state_key] = c.default;
  assert.ok(Object.keys(first).length > 50);
  for (const [k, d] of Object.entries(first)) assert.deepEqual(sys.sw[k], d === undefined ? null : d, k);
  assert.equal(sys.out.eng.running, false);
  assert.equal(sys.out.elec.mainV, 0);
  for (const f of FAILURES) assert.equal(sys.out.fail[f], false);
});

test("interlock: ALT ON turns BAT ON, BAT OFF turns ALT OFF", () => {
  const sys = make();
  sys.set("elec.alt", "ON");
  assert.equal(sys.sw["elec.bat"], "ON");
  sys.set("elec.bat", "OFF");
  assert.equal(sys.sw["elec.alt"], "OFF");
  sys.set("master_bat", "ON"); // control ids work too
  assert.equal(sys.sw["elec.bat"], "ON");
  assert.equal(sys.sw["elec.alt"], "OFF");
});

test("START springs back to BOTH, TEST to OFF, ELT RESET to ARM", () => {
  const sys = make();
  sys.set("eng.mags", "START");
  assert.equal(sys.sw["eng.mags"], "START");
  sys.release("eng.mags");
  assert.equal(sys.sw["eng.mags"], "BOTH");
  sys.set("elec.stby", "TEST");
  sys.release("elec.stby");
  assert.equal(sys.sw["elec.stby"], "OFF");
  sys.set("elt.mode", "RESET");
  sys.release("elt.mode");
  assert.equal(sys.sw["elt.mode"], "ARM");
  sys.set("eng.mags", "L");
  sys.release("eng.mags");
  assert.equal(sys.sw["eng.mags"], "L", "only START springs");
});

test("switches move without power, displays stay dark", () => {
  const sys = make();
  sys.set("elec.avn1", "ON");
  sys.set("elec.avn2", "ON");
  sys.set("lights.land", "ON");
  sys.set("disp.backup", "ON");
  run(sys, 1);
  assert.equal(sys.sw["elec.avn1"], "ON");
  assert.equal(sys.sw["lights.land"], "ON");
  const p = sys.out.pwr;
  assert.equal(p.pfd, false);
  assert.equal(p.mfd, false);
  assert.equal(p.radios, false);
  assert.equal(p.ap, false);
  assert.equal(p.lights.land, false);
  assert.deepEqual(sys.out.lamps, {});
});

test("STBY BATT ARM powers the PFD (ESS) with MASTER off; MFD stays dark; M BUS stays dead", () => {
  const sys = make();
  sys.set("elec.avn1", "ON");
  sys.set("elec.stby", "ARM");
  run(sys, 1);
  const o = sys.out;
  assert.equal(o.pwr.pfd, true);
  assert.equal(o.pwr.mfd, false);
  assert.ok(o.elec.essV >= P.v("start.ess_min_volts"), `ESS ${o.elec.essV}`);
  assert.ok(o.elec.mainV <= P.v("start.m_bus_max_volts"));
  assert.equal(o.elec.stbyFeeding, true);
  assert.ok(o.elec.stbyA < 0 && o.elec.stbyA > -P.v("elec.stby_discharge_max"));
  assert.ok(has(sys, "STBY BAT"));
  // MASTER on: the main bus takes over, STBY BAT goes out.
  sys.set("elec.bat", "ON");
  run(sys, 1);
  assert.equal(sys.out.elec.stbyFeeding, false);
  assert.ok(!has(sys, "STBY BAT"));
  assert.equal(sys.out.pwr.mfd, true);
});

test("standby battery feeds the ESS bus at least elec.stby_min_minutes", () => {
  const sys = make();
  sys.set("elec.stby", "ARM");
  run(sys, P.v("elec.stby_min_minutes") * 60, ENV, 0.5); // step(0.5) = 60 fixed substeps
  assert.equal(sys.out.pwr.pfd, true);
  assert.ok(sys.out.elec.stbySoc > 0);
});

test("STBY BATT TEST held 20 s: lamp lit with a good battery, out with a flat one", () => {
  const sys = make();
  sys.set("elec.stby", "TEST");
  let allLit = true;
  for (let i = 0; i < P.v("start.stby_test_s") * HZ; i++) {
    sys.step(1 / HZ, ENV);
    allLit = allLit && sys.out.elec.testLamp;
  }
  assert.equal(allLit, true);
  sys.release("elec.stby");
  assert.equal(sys.out.elec.testLamp, false);
  const flat = make();
  flat.fail("stby_batt_flat");
  flat.set("elec.stby", "TEST");
  run(flat, 2);
  assert.equal(flat.out.elec.testLamp, false);
  flat.release("elec.stby");
  flat.set("elec.stby", "ARM");
  run(flat, 1);
  assert.equal(flat.out.pwr.pfd, false, "a flat standby battery cannot power the PFD");
});

test("full cold start (IM order) runs, oil pressure green within engine.oil_press_rise_s", () => {
  const sys = make();
  beforeStart(sys);
  assert.ok(sys.out.elec.essV >= P.v("start.ess_min_volts"));
  prime(sys, P.v("engine.prime_s")[0]);
  assert.equal(sys.out.eng.primed, true);
  assert.equal(sys.out.eng.flooded, false);
  sys.drainEvents();
  const tFire = crank(sys);
  assert.ok(tFire < 5, `fired after ${tFire} s`);
  assert.ok(sys.drainEvents().some((e) => e.kind === "start"));
  const tOil = until(sys, (o) => o.eng.oilP >= P.v("oil.press_green")[0], 120);
  assert.ok(tOil <= P.v("engine.oil_press_rise_s")[0], `oil pressure green after ${tOil} s`);
  run(sys, 30);
  const o = sys.out;
  assert.equal(o.eng.running, true);
  const [g0, g1] = P.v("engine.ground_rpm");
  assert.ok(o.eng.rpm >= g0 && o.eng.rpm <= g1, `rpm ${o.eng.rpm}`);
  assert.equal(o.elec.altOnline, true);
  assert.ok(o.elec.mainV >= P.v("elec.alt_check_volts")[0] && o.elec.mainV <= P.v("elec.alt_check_volts")[1]);
  assert.ok(!has(sys, "OIL PRESSURE") && !has(sys, "LOW VOLTS") && !has(sys, "LOW VACUUM"), o.annun.join());
  assert.ok(o.eng.ff_gph > 0 && o.fuel.pressureOk);
});

test("no start: no fuel, fuel shutoff OFF, magnetos OFF", () => {
  const empty = make({ fuel_gal: [1.5, 1.5] });
  beforeStart(empty);
  prime(empty, 4);
  assert.equal(empty.out.eng.primed, false, "no usable fuel: no prime");
  assert.equal(crank(empty), Infinity);

  const shut = make();
  shut.set("fuel.shutoff", "OFF");
  beforeStart(shut);
  prime(shut, 4);
  assert.equal(crank(shut), Infinity);

  // Magnetos OFF: the starter is not engaged, nothing turns.
  const off = make();
  beforeStart(off);
  prime(off, 4);
  off.set("eng.mags", "OFF");
  run(off, 3);
  assert.equal(off.out.eng.cranking, false);
  assert.equal(off.out.eng.rpm, 0);
  assert.equal(off.out.eng.running, false);
  // No ignition (failure "engine"): it cranks but never fires.
  off.fail("engine");
  off.set("eng.mags", "START");
  run(off, 1);
  assert.ok(off.out.eng.cranking && off.out.eng.rpm > 0);
  off.release("eng.mags");
  assert.equal(crank(off, 5), Infinity, "no ignition: no start");
});

test("flooded engine will not start; IM clearing (mixture cutoff, throttle open, crank) starts it", () => {
  const sys = make();
  beforeStart(sys);
  prime(sys, P.v("eng.prime_flood_s") + 3);
  assert.equal(sys.out.eng.flooded, true);
  sys.drainEvents();
  assert.equal(crank(sys, 8), Infinity, "flooded at the normal start throttle");
  assert.ok(sys.drainEvents().some((e) => e.kind === "flooded"));
  sys.set("eng.mixture", 0);
  sys.set("eng.throttle", P.v("start.flooded_throttle")[1]);
  sys.set("eng.mags", "START");
  const t = until(sys, (o) => o.eng.running, 15);
  assert.ok(t < 15, "it fires while clearing");
  sys.set("eng.mixture", 1);
  sys.set("eng.throttle", startThrottle());
  sys.release("eng.mags");
  run(sys, 10);
  assert.equal(sys.out.eng.running, true);
});

test("a warm engine starts without prime; mixture IDLE CUTOFF stops the engine", () => {
  const sys = make({ start: "running" });
  sys.drainEvents();
  sys.set("eng.mixture", 0);
  run(sys, 1);
  assert.equal(sys.out.eng.running, false);
  assert.ok(sys.drainEvents().some((e) => e.kind === "stop" && e.reason === "mixture"));
  run(sys, 20);
  assert.ok(sys.out.eng.rpm < 1, "the propeller stops");
  sys.set("eng.throttle", startThrottle());
  assert.ok(crank(sys) < 5, "warm: no prime needed");
  run(sys, 5);
  assert.equal(sys.out.eng.running, true);
});

test("static RPM inside engine.static_rpm and below engine.rpm_max; idle near engine.idle_rpm", () => {
  const sys = make({ start: "running" });
  sys.set("eng.throttle", 1);
  for (const mix of [1, 0.9, 0.8, 0.7, 0.6]) {
    sys.set("eng.mixture", mix);
    run(sys, 15);
    assert.ok(sys.out.eng.rpm < P.v("engine.rpm_max"), `mixture ${mix}: ${sys.out.eng.rpm}`);
  }
  sys.set("eng.mixture", 1);
  run(sys, 15);
  const [s0, s1] = P.v("engine.static_rpm");
  assert.ok(sys.out.eng.rpm >= s0 && sys.out.eng.rpm <= s1, `static ${sys.out.eng.rpm}`);
  sys.set("eng.throttle", 0);
  run(sys, 20);
  assert.ok(Math.abs(sys.out.eng.rpm - P.v("engine.idle_rpm")) <= 100, `idle ${sys.out.eng.rpm}`);
  assert.equal(sys.out.eng.running, true);
});

// Average RPM over 4 s after 8 s of settling.
function avgRpm(sys) {
  run(sys, 8);
  let s = 0;
  const n = 4 * HZ;
  for (let i = 0; i < n; i++) { sys.step(1 / HZ, ENV); s += sys.out.eng.rpm; }
  return s / n;
}
function runupThrottle(sys) {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 40; i++) {
    const mid = 0.5 * (lo + hi);
    if (sys.engine.steadyRpm({ throttle: mid, mixture: 1, rho: 1.225 }) < P.v("engine.runup_rpm")) lo = mid; else hi = mid;
  }
  return hi;
}

test("magneto check at engine.runup_rpm: limits met; a rough magneto exceeds them", () => {
  const sys = make({ start: "running" });
  sys.set("eng.throttle", runupThrottle(sys));
  const both = avgRpm(sys);
  assert.ok(Math.abs(both - P.v("engine.runup_rpm")) < 20, `both ${both}`);
  sys.set("eng.mags", "R");
  const r = avgRpm(sys);
  sys.set("eng.mags", "BOTH");
  avgRpm(sys);
  sys.set("eng.mags", "L");
  const l = avgRpm(sys);
  sys.set("eng.mags", "BOTH");
  const dropR = both - r;
  const dropL = both - l;
  assert.ok(dropL > 0 && dropR > 0);
  assert.ok(dropL <= P.v("engine.mag_drop_max") && dropR <= P.v("engine.mag_drop_max"), `${dropL} ${dropR}`);
  assert.ok(Math.abs(dropL - dropR) <= P.v("engine.mag_diff_max"));

  sys.fail("mag_left_rough");
  const bothRough = avgRpm(sys);
  sys.set("eng.mags", "L");
  const lr = avgRpm(sys);
  assert.ok(both - lr > P.v("engine.mag_drop_max"), `rough drop ${both - lr}`);
  assert.ok(bothRough < both, "rough magneto: BOTH a little lower too");
  sys.set("eng.mags", "R");
  assert.ok(both - avgRpm(sys) <= P.v("engine.mag_drop_max"), "the good magneto is fine");
  sys.set("eng.mags", "OFF");
  run(sys, 1);
  assert.equal(sys.out.eng.running, false);
});

test("alternator OFF: battery discharges and LOW VOLTS comes on", () => {
  const sys = make({ start: "running" });
  run(sys, 2);
  assert.ok(!has(sys, "LOW VOLTS"));
  const soc0 = sys.out.elec.battSoc;
  sys.set("elec.alt", "OFF");
  run(sys, 60);
  assert.equal(sys.out.elec.altOnline, false);
  assert.ok(sys.out.elec.battA < 0);
  assert.ok(sys.out.elec.battSoc < soc0);
  assert.ok(has(sys, "LOW VOLTS"));
  sys.set("elec.alt", "ON");
  run(sys, 2);
  assert.ok(!has(sys, "LOW VOLTS"));
  assert.ok(sys.out.elec.battA > 0, "the battery recharges");
});

test("ALT FIELD breaker out (or alt_field_trip) gives LOW VOLTS; pushing it IN restores", () => {
  const sys = make({ start: "running" });
  sys.set("cb.alt_field", "OUT");
  run(sys, 2);
  assert.equal(sys.out.elec.altOnline, false);
  assert.ok(has(sys, "LOW VOLTS"));
  sys.set("cb.alt_field", "IN");
  run(sys, 2);
  assert.ok(!has(sys, "LOW VOLTS"));
  sys.fail("alt_field_trip");
  assert.equal(sys.sw["cb.alt_field"], "OUT");
  run(sys, 2);
  assert.ok(has(sys, "LOW VOLTS"));
});

test("LOW VOLTS below elec.low_volts_rpm with normal taxi loads, not above it", () => {
  const sys = make({ start: "running" });
  sys.set("lights.taxi", "ON");
  sys.set("eng.throttle", 0);
  run(sys, 20);
  assert.ok(sys.out.eng.rpm < P.v("elec.low_volts_rpm"));
  assert.ok(has(sys, "LOW VOLTS"), `at ${sys.out.eng.rpm.toFixed(0)} rpm ${sys.out.elec.mainV.toFixed(2)} V`);
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 40; i++) {
    const mid = 0.5 * (lo + hi);
    if (sys.engine.steadyRpm({ throttle: mid, mixture: 1, rho: 1.225 }) < P.v("elec.low_volts_rpm")) lo = mid; else hi = mid;
  }
  sys.set("eng.throttle", hi);
  run(sys, 20);
  assert.ok(!has(sys, "LOW VOLTS"), `at ${sys.out.eng.rpm.toFixed(0)} rpm ${sys.out.elec.mainV.toFixed(2)} V`);
});

test("alternator failure: HIGH VOLTS, then the alternator trips off", () => {
  const sys = make({ start: "running" });
  sys.fail("alternator");
  const tHigh = until(sys, () => has(sys, "HIGH VOLTS"), 30);
  assert.ok(tHigh < 30);
  run(sys, P.v("sys.overvolt_trip_s") + 1);
  assert.equal(sys.out.elec.altOnline, false);
  assert.ok(!has(sys, "HIGH VOLTS"));
  assert.ok(sys.drainEvents().some((e) => e.kind === "alt_trip"));
});

test("LOW FUEL L appears only after annun.low_fuel_delay_s below annun.low_fuel_gal", () => {
  const gal = P.v("annun.low_fuel_gal") - 0.2;
  const sys = make({ start: "running", fuel_gal: [gal, 20] });
  run(sys, P.v("annun.low_fuel_delay_s") - 1);
  assert.ok(!has(sys, "LOW FUEL L"));
  run(sys, 2);
  assert.ok(has(sys, "LOW FUEL L"));
  assert.ok(!has(sys, "LOW FUEL R"));
});

test("fuel: burn from the tanks, starvation on an empty tank, aux pump backs up the engine pump", () => {
  const sys = make({ start: "running" });
  const f0 = sys.out.fuel.l_gal + sys.out.fuel.r_gal;
  run(sys, 60);
  assert.ok(sys.out.fuel.l_gal + sys.out.fuel.r_gal < f0);
  const unusable = P.v("fuel.per_tank") - P.v("fuel.usable_per_tank");
  const dry = make({ start: "running", fuel_gal: [unusable, 20] });
  dry.set("fuel.selector", "LEFT");
  dry.drainEvents();
  const t = until(dry, (o) => !o.eng.running, 300);
  assert.ok(t < 300, "starved");
  assert.ok(dry.drainEvents().some((e) => e.kind === "stop" && e.reason === "starved"));
  assert.equal(dry.out.fuel.l_gal, unusable, "unusable fuel stays in the tank");

  const edp = make({ start: "running" });
  edp.set("fuel.pump", "ON");
  edp.fail("eng_pump");
  run(edp, 120);
  assert.equal(edp.out.eng.running, true, "aux pump keeps it running");
  edp.set("fuel.pump", "OFF");
  assert.ok(until(edp, (o) => !o.eng.running, 300) < 300, "without the aux pump it stops");
});

test("LOW VACUUM: below vac.low with the engine stopped or after a vacuum failure; none on 2023+", () => {
  const sys = make();
  sys.set("elec.bat", "ON");
  run(sys, 1);
  assert.ok(has(sys, "LOW VACUUM"), "engine stopped");
  const r = make({ start: "running" });
  run(r, 1);
  assert.ok(r.out.vac_inhg >= P.v("vac.green")[0] && r.out.vac_inhg <= P.v("vac.green")[1]);
  assert.ok(!has(r, "LOW VACUUM"));
  r.fail("vacuum");
  run(r, 1);
  assert.ok(r.out.vac_inhg < P.v("vac.low") && has(r, "LOW VACUUM"));
  const n = make({ start: "running", variant: "2023+" });
  n.fail("vacuum");
  run(n, 1);
  assert.equal(n.out.vac_inhg, null);
  assert.ok(!has(n, "LOW VACUUM"));
});

test("OIL PRESSURE annunciation while oil pressure is at or below annun.oil_press_psi", () => {
  const sys = make();
  sys.set("elec.bat", "ON");
  run(sys, 1);
  assert.ok(has(sys, "OIL PRESSURE"));
  const r = make({ start: "running" });
  run(r, 1);
  assert.ok(!has(r, "OIL PRESSURE"));
  r.set("eng.mixture", 0);
  until(r, (o) => o.eng.oilP <= P.v("annun.oil_press_psi"), 120);
  run(r, 0.1);
  assert.ok(has(r, "OIL PRESSURE"));
});

test("flaps do not move without main bus power, then move at the motor rate", () => {
  const sys = make();
  sys.set("ctl.flaps_cmd", 10);
  run(sys, 10);
  assert.equal(sys.out.flaps_deg, 0);
  assert.equal(sys.sw["ctl.flaps_cmd"], 10, "the lever moved");
  sys.set("elec.bat", "ON");
  run(sys, 1);
  assert.ok(sys.out.flaps_deg > 0 && sys.out.flaps_deg < 10);
  run(sys, 10);
  assert.equal(sys.out.flaps_deg, 10);
  sys.set("elec.bat", "OFF");
  sys.set("ctl.flaps_cmd", 0);
  run(sys, 5);
  assert.equal(sys.out.flaps_deg, 10, "stays where it was");
});

test("radios: COM 25 kHz / NAV 50 kHz steps, outer MHz, wrap inside the band, swap", () => {
  const sys = make();
  sys.set("elec.bat", "ON");
  sys.set("elec.avn1", "ON");
  const [comLo, comHi] = P.v("sys.com_range_mhz");
  const [navLo, navHi] = P.v("sys.nav_range_mhz");
  const r = () => sys.out.radio;
  const s0 = r().com_stby;
  sys.turn("radio.com_inner", 1);
  assert.ok(Math.abs(r().com_stby - s0 - P.v("sys.com_step_khz") / 1000) < 1e-9);
  sys.turn("radio.com_outer", 1);
  assert.ok(Math.abs(r().com_stby - s0 - 1 - 0.025) < 1e-9);
  // inner wraps inside the MHz without carrying
  const mhz = Math.floor(r().com_stby);
  sys.turn("radio.com_inner", 1000 / P.v("sys.com_step_khz"));
  assert.equal(Math.floor(r().com_stby), mhz);
  // outer wraps in the band
  sys.turn("radio.com_outer", Math.floor(comHi) - Math.floor(comLo) + 1); // one full turn of the band
  assert.ok(r().com_stby >= comLo && r().com_stby <= comHi);
  assert.equal(Math.floor(r().com_stby), mhz);
  sys.turn("radio.com_outer", -200);
  assert.ok(r().com_stby >= comLo && r().com_stby <= comHi);
  const a = r().com_active;
  const st = r().com_stby;
  sys.press("radio.com_swap");
  assert.equal(r().com_active, st);
  assert.equal(r().com_stby, a);
  const n0 = r().nav_stby;
  sys.turn("radio.nav_inner", 1);
  assert.ok(Math.abs(r().nav_stby - n0 - P.v("sys.nav_step_khz") / 1000) < 1e-9);
  sys.turn("radio.nav_outer", 50);
  assert.ok(r().nav_stby >= navLo && r().nav_stby <= navHi);
  const na = r().nav_active;
  const ns = r().nav_stby;
  sys.press("radio.nav_swap");
  assert.deepEqual([r().nav_active, r().nav_stby], [ns, na]);
  // MIC select and PTT
  sys.press("aud_com2");
  assert.equal(r().mic, "COM2");
  assert.equal(sys.out.lamps.aud_com2, true);
  sys.press("radio.ptt");
  assert.equal(r().tx, true);
  sys.release("radio.ptt");
  assert.equal(r().tx, false);
  // without power nothing tunes, but the knob count moves
  sys.set("elec.avn1", "OFF");
  const before = r().com_stby;
  const cnt = sys.sw["radio.com_inner"];
  sys.turn("radio.com_inner", 3);
  assert.equal(r().com_stby, before);
  assert.equal(sys.sw["radio.com_inner"], cnt + 3);
});

test("autopilot keys, HDG sync, ALT/VS/UP/DN, disconnect, BARO", () => {
  const sys = make({ start: "air" });
  const env = { tas_ms: 51, rho: 1.13, oat_c: 9, onGround: false, alt_ft: 3047, vs_fpm: 240, hdg_deg: 123.4, pitch_deg: 2.2 };
  sys.step(1 / HZ, env);
  sys.press("afcs_ap");
  sys.release("afcs_ap");
  assert.equal(sys.out.ap.on, true);
  assert.equal(sys.out.ap.fd, true);
  assert.equal(sys.out.lamps.afcs_ap, true);
  assert.equal(sys.out.ap.lmode, "ROL");
  assert.equal(sys.out.ap.vmode, "PIT");
  sys.press("hdg");
  assert.equal(sys.out.ap.hdg_bug_deg, 123);
  sys.turn("hdg", -125);
  assert.equal(sys.out.ap.hdg_bug_deg, 358);
  sys.press("afcs_hdg_mode");
  assert.equal(sys.out.ap.lmode, "HDG");
  sys.press("afcs_alt");
  assert.equal(sys.out.ap.vmode, "ALT");
  assert.equal(sys.out.ap.alt_hold_ft, Math.round(3047 / P.v("sys.ap_alt_step_ft")) * P.v("sys.ap_alt_step_ft"));
  sys.press("afcs_vs");
  assert.equal(sys.out.ap.vmode, "VS");
  assert.equal(sys.out.ap.vs_fpm, 200);
  sys.press("afcs_up");
  assert.equal(sys.out.ap.vs_fpm, 200 + P.v("sys.ap_vs_step_fpm"));
  sys.press("afcs_dn");
  sys.press("afcs_dn");
  assert.equal(sys.out.ap.vs_fpm, 200 - P.v("sys.ap_vs_step_fpm"));
  sys.turn("alt_sel", 45);
  assert.equal(sys.out.ap.alt_sel_ft, 45 * P.v("sys.ap_alt_sel_step_ft"));
  sys.press("ap_disc");
  assert.equal(sys.out.ap.on, false);
  assert.equal(sys.out.ap.fd, true, "disconnect leaves the flight director");
  sys.press("afcs_ap");
  sys.set("elec.avn2", "OFF");
  assert.equal(sys.out.ap.on, false, "AVN 2 off disconnects");
  sys.press("afcs_ap");
  assert.equal(sys.out.ap.on, false, "no AP without AVN 2");
  const b0 = sys.out.nav.baro_inhg;
  sys.turn("baro", 3);
  assert.ok(Math.abs(sys.out.nav.baro_inhg - b0 - 3 * P.v("sys.baro_step_inhg")) < 1e-9);
  sys.turn("sb_alt_baro", -2);
  assert.ok(Math.abs(sys.out.nav.sb_baro_inhg - (P.v("sys.baro_default_inhg") - 0.02)) < 1e-9);
});

test("PITCH TRIM (game rule): autopilot holding a large elevator force for long enough", () => {
  const sys = make({ start: "air" });
  const [force, delay] = P.v("sys.pitch_trim_annun");
  const env = { tas_ms: 51, rho: 1.13, oat_c: 9, onGround: false, alt_ft: 3000, ap_elev: force + 0.1 };
  sys.press("afcs_ap");
  run(sys, delay - 0.5, env);
  assert.ok(!has(sys, "PITCH TRIM"));
  run(sys, 1, env);
  assert.ok(has(sys, "PITCH TRIM"));
  run(sys, 0.1, { ...env, ap_elev: 0 });
  assert.ok(!has(sys, "PITCH TRIM"));
});

test("annunciations keep the annun.list order", () => {
  const sys = make({ fuel_gal: [2, 2] });
  sys.set("elec.bat", "ON");
  sys.set("elec.stby", "ARM");
  run(sys, P.v("annun.low_fuel_delay_s") + 1);
  sys.set("elec.bat", "OFF");   // main bus dead, the standby battery feeds ESS
  run(sys, 0.1);
  const order = P.v("annun.list");
  const shown = sys.out.annun;
  // engine stopped, 2 gal a side, MASTER off with STBY BATT ARM, 2017-2022: these six are on, the others off
  const on = new Set(["OIL PRESSURE", "LOW VACUUM", "LOW FUEL L", "LOW FUEL R", "LOW VOLTS", "STBY BAT"]);
  const expected = order.filter((n) => on.has(n));
  assert.equal(expected.length, on.size, "every expected name is in annun.list");
  assert.equal(shown.length, expected.length, shown.join());
  // index by index: the i-th shown name is the i-th active name of annun.list
  for (let i = 0; i < expected.length; i++) assert.equal(shown[i], expected[i], `position ${i}: ${shown.join()}`);
  // and each shown name sits after the previous one in annun.list
  for (let i = 1; i < shown.length; i++) assert.ok(order.indexOf(shown[i]) > order.indexOf(shown[i - 1]), `${shown[i - 1]} before ${shown[i]}`);
});

test("determinism: same seed and inputs give the same state; serialize/restore continues the same", () => {
  const script = (sys) => {
    sys.fail("mag_left_rough");
    sys.set("eng.throttle", 0.4);
    run(sys, 3);
    sys.set("eng.mags", "L");
    run(sys, 3);
    sys.set("ctl.flaps_cmd", 20);
    run(sys, 2);
  };
  const a = make({ start: "running", seed: 42 });
  const b = make({ start: "running", seed: 42 });
  script(a);
  script(b);
  assert.deepEqual(a.serialize(), b.serialize());
  assert.deepEqual(JSON.parse(JSON.stringify(a.out)), JSON.parse(JSON.stringify(b.out)));

  const snap = a.serialize();
  run(a, 5);
  const c = make({ seed: 7 });
  c.restore(snap);
  run(c, 5);
  assert.equal(c.out.eng.rpm, a.out.eng.rpm);
  assert.deepEqual(c.serialize(), a.serialize());
  const json = JSON.stringify(snap);
  assert.ok(json.length < 20000, "small enough to keep");
});

// ---- reviewer fixes (Phase 3 review): knob pushes, key feedback, limits from data, restore

// a copy of the controls with a push on an FMS encoder and on a continuous knob (COM VOL), and no "simplified" anywhere
function controlsWithPushes() {
  const C = JSON.parse(JSON.stringify(CONTROLS));
  for (const c of C.controls) {
    delete c.simplified;
    if (c.state_key === "fms.inner") c.positions = { ...c.positions, push: "cursor" };
    if (c.state_key === "radio.com_vol") c.positions = { ...c.positions, push: "squelch" };
  }
  return C;
}

test("knob pushes: counted in sw[key + PUSH], held until release, HDG sync kept", () => {
  const sys = make({ start: "air", controls: controlsWithPushes() });
  const env = { tas_ms: 51, rho: 1.13, oat_c: 9, onGround: false, alt_ft: 3047, hdg_deg: 211.4 };
  sys.step(1 / HZ, env);
  for (const k of ["ap.hdg_bug", "fms.inner", "radio.com_vol"]) assert.equal(sys.sw[k + PUSH], 0, `${k}: starts at 0`);
  // encoder with a push (FMS inner): its turn count is not touched by the push
  const turns = sys.sw["fms.inner"];
  sys.press("fms.inner");
  assert.equal(sys.sw["fms.inner" + PUSH], 1);
  assert.equal(sys.held("fms.inner"), true, "held while pushed");
  assert.equal(sys.sw["fms.inner"], turns);
  sys.release("fms.inner");
  assert.equal(sys.held("fms.inner"), false, "release ends the push");
  assert.equal(sys.sw["fms.inner" + PUSH], 1, "the count stays");
  sys.press("fms_inner");   // by control id
  sys.release("fms_inner");
  assert.equal(sys.sw["fms.inner" + PUSH], 2);
  // continuous knob with a push: counted, its value unchanged (it was a "not a key" error before)
  const vol = sys.sw["radio.com_vol"];
  sys.press("radio.com_vol");
  assert.equal(sys.sw["radio.com_vol" + PUSH], 1);
  assert.equal(sys.sw["radio.com_vol"], vol);
  assert.equal(sys.held("com_vol"), true);
  sys.release("com_vol");
  assert.equal(sys.held("com_vol"), false);
  // HDG push: counted and still syncs the bug to the heading
  sys.press("hdg");
  assert.equal(sys.out.ap.hdg_bug_deg, 211);
  assert.equal(sys.sw["ap.hdg_bug" + PUSH], 1);
  sys.release("hdg");
  // knob pushes light no lamp (knobs have none), and a knob without a push is still not a key
  assert.equal(sys.out.lamps.fms_inner, undefined);
  assert.throws(() => sys.press("radio.nav_vol"), /not a key/);
  // the counts survive serialize/restore
  const c = make({ controls: controlsWithPushes() });
  c.restore(sys.serialize());
  assert.deepEqual([c.sw["fms.inner" + PUSH], c.sw["radio.com_vol" + PUSH], c.sw["ap.hdg_bug" + PUSH]], [2, 1, 1]);
});

test("key feedback: every momentary key lights for a moment when its unit has power, with no 'simplified' field", () => {
  const C = controlsWithPushes();
  const keys = C.controls.filter((c) => c.type === "momentary" && (c.counter || c.value !== undefined));
  assert.ok(keys.length >= 30, `${keys.length} keys`);
  const sys = make({ start: "running", controls: C });
  run(sys, 1);
  assert.equal(sys.out.pwr.pfd && sys.out.pwr.radios && sys.out.pwr.audio && sys.out.pwr.ap, true, "every unit powered");
  for (const c of keys) {
    sys.press(c.id);
    assert.equal(sys.out.lamps[c.id], true, `${c.id} lit after the press`);
    sys.release(c.id);
    run(sys, 0.5);
    if (c.counter && !["afcs_ap", "afcs_fd", "afcs_hdg_mode", "afcs_alt", "afcs_vs"].includes(c.id)) {
      assert.equal(sys.out.lamps[c.id], undefined, `${c.id} dark again after the flash`);
    }
  }
  // without power a key lights nothing (but its counter still moves)
  const cold = make({ controls: C });
  const n = cold.sw["pfd.softkey_1"];
  cold.press("softkey_1");
  cold.release("softkey_1");
  assert.equal(cold.sw["pfd.softkey_1"], n + 1);
  assert.deepEqual(cold.out.lamps, {});
});

test("ALT mode: the held altitude stays inside sys.ap_alt_sel_range_ft (UP/DN and capture)", () => {
  const [lo, hi] = P.v("sys.ap_alt_sel_range_ft");
  const step = P.v("sys.ap_alt_step_ft");
  const sys = make({ start: "air" });
  const env = { tas_ms: 51, rho: 1.13, oat_c: 9, onGround: false, alt_ft: hi - step / 4, pitch_deg: 0 };
  sys.step(1 / HZ, env);
  sys.press("afcs_alt");
  assert.equal(sys.out.ap.vmode, "ALT");
  assert.equal(sys.out.ap.alt_hold_ft, hi);
  for (let i = 0; i < 3; i++) sys.press("afcs_up");
  assert.equal(sys.out.ap.alt_hold_ft, hi, "UP stops at the top of the range");
  sys.press("afcs_dn");
  assert.equal(sys.out.ap.alt_hold_ft, hi - step);
  sys.press("afcs_alt");                       // ALT off (PIT)
  sys.step(1 / HZ, { ...env, alt_ft: lo - 3 * step });
  sys.press("afcs_alt");                       // capture below the range
  assert.equal(sys.out.ap.alt_hold_ft, lo);
  for (let i = 0; i < 3; i++) sys.press("afcs_dn");
  assert.equal(sys.out.ap.alt_hold_ft, lo, "DN stops at the bottom of the range");
});

test("alternator runaway: the regulator rise stops at sys.ov_extra_max_v above elec.normal_volts", () => {
  const sys = make({ start: "running" });
  sys.fail("alternator");
  run(sys, P.v("sys.ov_extra_max_v") / P.v("sys.overvolt_ramp_vps") + 2);
  assert.equal(sys.serialize().vRegExtra, P.v("sys.ov_extra_max_v"));
  // ALT OFF/ON resets the trip latch: the runaway regulator comes back at its cap
  sys.set("elec.alt", "OFF");
  sys.set("elec.alt", "ON");
  run(sys, 0.2);
  assert.equal(sys.out.elec.altOnline, true);
  assert.ok(Math.abs(sys.out.elec.mainV - (P.v("elec.normal_volts") + P.v("sys.ov_extra_max_v"))) < 1e-6, `${sys.out.elec.mainV}`);
});

test("restore refreshes the derived values at once, for the variant of the new systems", () => {
  // the same variant: out equals the source's out with no step
  const a = make({ fuel_gal: [2, 2] });
  a.set("elec.bat", "ON");
  run(a, 2);
  const b = make({ seed: 9 });
  b.restore(a.serialize());
  a.step(0);   // the source refreshed from the same state (no time passes)
  assert.deepEqual(JSON.parse(JSON.stringify({ ...b.out, events: [] })), JSON.parse(JSON.stringify({ ...a.out, events: [] })));
  // 2017-2022 → 2023+: no vacuum and no LOW VACUUM right after restore (no step), the GI 275 on ESS
  assert.ok(has(a, "LOW VACUUM") && typeof a.out.vac_inhg === "number");
  const n = make({ variant: "2023+" });
  n.restore(a.serialize());
  assert.equal(n.out.vac_inhg, null);
  assert.ok(!has(n, "LOW VACUUM"), n.out.annun.join());
  assert.equal(n.out.pwr.gi275, n.out.pwr.pfd);
  assert.equal(n.serialize().variant, "2023+");
  // 2023+ → 2017-2022: the vacuum (engine stopped: 0) and LOW VACUUM at once
  const m = make();
  m.restore(n.serialize());
  assert.equal(m.out.vac_inhg, 0);
  assert.ok(has(m, "LOW VACUUM"));
  assert.equal(m.out.pwr.gi275, false);
});
