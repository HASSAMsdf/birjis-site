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

test("START springs back to BOTH, TEST to OFF, ELT RESET to AUTO", () => {
  const sys = make();
  sys.set("eng.mags", "START");
  assert.equal(sys.sw["eng.mags"], "START");
  sys.release("eng.mags");
  assert.equal(sys.sw["eng.mags"], "BOTH");
  sys.set("elec.stby", "TEST");
  sys.release("elec.stby");
  assert.equal(sys.sw["elec.stby"], "OFF");
  assert.equal(sys.sw["elt.mode"], "AUTO", "ON / AUTO / RESET (decision 28), AUTO by default");
  sys.set("elt.mode", "RESET");
  sys.release("elt.mode");
  assert.equal(sys.sw["elt.mode"], "AUTO");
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
  sys.set("elec.avn2", "ON");   // the MFD is on AVN 2 (IM 7-46, decision 33)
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
  sys.set("elec.avn2", "ON");   // the audio panel (MIC keys) is on AVN 2 (IM 7-46, decision 33)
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
  // without power nothing tunes, but the knob count moves (COM1 is on ESS: MASTER off)
  sys.set("elec.bat", "OFF");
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

// the real file has a push on an FMS encoder and on a continuous knob (COM VOL); no row is "simplified" (decision 31)
function controlsWithPushes() {
  for (const k of ["fms.inner", "radio.com_vol"]) assert.ok(CONTROLS.controls.some((c) => c.state_key === k && c.positions && c.positions.push), `${k} has a push`);
  assert.ok(!CONTROLS.controls.some((c) => "simplified" in c));
  return CONTROLS;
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
  assert.throws(() => sys.press("dim.displays"), /not a key/);
  // the counts survive serialize/restore
  const c = make({ controls: controlsWithPushes() });
  c.restore(sys.serialize());
  assert.deepEqual([c.sw["fms.inner" + PUSH], c.sw["radio.com_vol" + PUSH], c.sw["ap.hdg_bug" + PUSH]], [2, 1, 1]);
});

test("key feedback: every momentary key lights for a moment when its unit has power", () => {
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

// ---- step B1 (decision 31): the 173 rows ----

const CBS = CONTROLS.controls.filter((c) => c.group === "breakers");
const L = (k) => P.v("sys.load_" + k);
const U = (...units) => units.reduce((a, u) => a + P.v(`sys.load_unit_${u}_a`), 0);
// running, every switch with a load on (so each breaker has something to cut)
function allOn(o = {}) {
  const sys = make({ start: "running", ...o });
  for (const [k, x] of [["fuel.pump", "ON"], ["lights.land", "ON"], ["lights.taxi", "ON"], ["lights.strobe", "ON"], ["elec.pitot_heat", "ON"], ["elec.outlet", "PLUGGED"]]) sys.set(k, x);
  run(sys, 0.5);
  return sys;
}

test("every named breaker: OUT removes the feed of its loads (a dual feed keeps it), IN gives it back", () => {
  assert.equal(CBS.length, 30);
  const sys = allOn();
  const live = { ...sys.out.feed };
  for (const c of CBS) for (const l of c.loads) assert.equal(live[l], true, `${l} fed with every breaker IN`);
  for (const c of CBS) {
    sys.set(c.state_key, "OUT");
    run(sys, 0.1);
    for (const l of c.loads) {
      const other = CBS.some((o) => o !== c && o.loads.includes(l));
      assert.equal(sys.out.feed[l], other, `${c.id} OUT: ${l} ${other ? "still fed by its other breaker" : "unfed"}`);
    }
    sys.set(c.state_key, "IN");
    run(sys, 0.1);
    for (const l of c.loads) assert.equal(sys.out.feed[l], true, `${c.id} IN again: ${l}`);
  }
});

test("each bus load follows its named breaker: lights, fuel pump, pitot heat, flaps, outlet, AVN 1 / AVN 2, MFD, audio, autopilot", () => {
  const cases = [
    ["cb.bus1_fuel_pump", (o) => o.pwr.fuelPump, L("fuel_pump_a")],
    ["cb.bus1_bcn_lt", (o) => o.pwr.lights.beacon, L("beacon_a")],
    ["cb.bus1_land_lt", (o) => o.pwr.lights.land, L("land_a")],
    ["cb.bus2_taxi_lt", (o) => o.pwr.lights.taxi, L("taxi_a")],
    ["cb.bus2_nav_lts", (o) => o.pwr.lights.nav, L("nav_a")],
    ["cb.bus2_strobe_lts", (o) => o.pwr.lights.strobe, L("strobe_a")],
    ["cb.bus2_pitot_heat", (o) => o.pwr.pitotHeat, L("pitot_a")],
    ["cb.bus1_flaps", (o) => o.pwr.flapsMotor, 0],
    ["cb.bus1_cabin_lts_pwr", (o) => o.feed.outlet, L("outlet_a")],
    // the AVIONICS buses: their units' own currents (decision ق51); the GPS moves to AVN 2 (NAV2) when AVN 1 is lost
    ["cb.bus1_avn1", (o) => o.elec.avn1V > 0 && o.pwr.dme, U("pfd", "pfd_fans", "adc", "ahrs", "nav1", "eng", "dme")],
    ["cb.bus2_avn2", (o) => o.elec.avn2V > 0 && o.pwr.ap, U("mfd", "xpdr", "nav2", "com2", "audio", "ap", "trim")],
    ["cb.avn2_mfd", (o) => o.pwr.mfd, U("mfd")],
    ["cb.avn2_audio", (o) => o.pwr.audio, U("audio")],
    ["cb.avn2_autopilot", (o) => o.pwr.ap, U("ap", "trim")],
    ["cb.avn2_xpndr", (o) => o.pwr.xpdr, U("xpdr")],
    ["cb.avn2_comm2", (o) => o.pwr.com2, U("com2")],
    ["cb.avn1_adf_dme", (o) => o.pwr.dme, U("dme")],
  ];
  for (const [k, on, amps] of cases) {
    const sys = allOn();
    assert.equal(!!on(sys.out), true, `${k}: on before`);
    const a0 = sys.out.elec.loadA, n0 = sys.out.elec.avn1A + sys.out.elec.avn2A;
    sys.set(k, "OUT");
    run(sys, 0.2);
    assert.equal(!!on(sys.out), false, `${k} OUT: its load is off`);
    if (amps) assert.ok(Math.abs(a0 - sys.out.elec.loadA - amps) < 1e-6, `${k}: ${a0} - ${sys.out.elec.loadA} = ${amps} A`);
    const n1 = sys.out.elec.avn1A + sys.out.elec.avn2A;
    assert.ok(Math.abs(n0 - n1 - (k.includes("avn") ? amps : 0)) < 1e-6, `${k}: the AVN buses' current ${n0} -> ${n1}`);
    sys.set(k, "IN");
    run(sys, 0.2);
    assert.equal(!!on(sys.out), true, `${k} IN: back on`);
  }
  // FLAPS OUT: the motor stops where it is
  const f = allOn();
  f.set("cb.bus1_flaps", "OUT");
  f.set("ctl.flaps_cmd", 10);
  run(f, 3);
  assert.equal(f.out.flaps_deg, 0, "no flap motion with the FLAPS breaker out");
  f.set("cb.bus1_flaps", "IN");
  run(f, 5);
  assert.equal(f.out.flaps_deg, 10);
  // AUTO PILOT OUT with the AP on: it disconnects
  const a = allOn();
  a.press("afcs_ap"); a.release("afcs_ap");
  assert.equal(a.out.ap.on, true);
  a.drainEvents();
  a.set("cb.avn2_autopilot", "OUT");
  run(a, 0.1);
  assert.equal(a.out.ap.on, false);
  assert.ok(a.drainEvents().some((e) => e.kind === "ap_disc" && e.reason === "power"));
});

test("PFD on two feeds (ESS and AVN 1): either breaker IN keeps it on, both OUT turn it off", () => {
  const sys = allOn();
  for (const [ess, avn, on] of [["OUT", "IN", true], ["IN", "OUT", true], ["OUT", "OUT", false], ["IN", "IN", true]]) {
    sys.set("cb.ess_pfd", ess);
    sys.set("cb.avn1_pfd", avn);
    run(sys, 0.1);
    assert.equal(sys.out.pwr.pfd, on, `ESS ${ess}, AVN1 ${avn}`);
  }
});

test("ALT FIELD, WARN (starter, hour meter) and STDBY BATT follow their breakers", () => {
  const sys = allOn();
  assert.equal(sys.out.elec.altOnline, true);
  sys.set("cb.alt_field", "OUT");
  run(sys, 0.2);
  assert.equal(sys.out.elec.altOnline, false, "ALT FIELD out: the alternator is off line");
  sys.set("cb.alt_field", "IN");
  // WARN out: the hour meter stops, the starter does not crank
  run(sys, 0.2);
  const h0 = sys.out.eng.hobbs_h;
  sys.set("cb.xfeed_warn", "OUT");
  run(sys, 36);
  assert.equal(sys.out.eng.hobbs_h, h0, "the hour meter is fed through WARN");
  sys.set("cb.xfeed_warn", "IN");
  run(sys, 36);
  assert.ok(sys.out.eng.hobbs_h > h0 + 0.009, "counting again");
  const cold = make();
  cold.set("elec.bat", "ON");
  cold.set("cb.xfeed_warn", "OUT");
  cold.set("eng.mags", "START");
  run(cold, 1);
  assert.equal(cold.out.pwr.starter, false);
  assert.equal(cold.out.eng.cranking, false, "no cranking with WARN out");
  cold.release("eng.mags");
  cold.set("cb.xfeed_warn", "IN");
  cold.set("eng.mags", "START");
  run(cold, 0.5);
  assert.equal(cold.out.pwr.starter, true);
  // STDBY BATT out: the standby battery cannot hold the ESS bus
  const s = make();
  s.set("elec.stby", "ARM");
  s.set("cb.ess_stby_batt", "OUT");
  run(s, 1);
  assert.equal(s.out.elec.stbyFeeding, false);
  assert.equal(s.out.pwr.pfd, false);
  s.set("cb.ess_stby_batt", "IN");
  run(s, 1);
  assert.equal(s.out.elec.stbyFeeding, true);
  assert.equal(s.out.pwr.pfd, true);
});

test("electric trim halves (CRG p117): the trim runs only while both halves are pushed the same way", () => {
  const rate = P.v("sys.met_trim_rate");
  const sys = allOn();
  const t0 = sys.out.trim;
  sys.set("ap.met_l", "NOSE UP");
  run(sys, 1);
  assert.equal(sys.out.trim, t0, "one half alone does nothing");
  assert.equal(sys.out.ap.trim_cmd, 0);
  sys.set("ap.met_r", "NOSE UP");
  run(sys, 1);
  assert.equal(sys.out.ap.trim_cmd, 1);
  assert.ok(Math.abs(sys.out.trim - (t0 + rate)) < 1e-6, `${sys.out.trim}`);
  // the halves spring back to OFF when let go
  sys.release("ap.met_l");
  assert.equal(sys.sw["ap.met_l"], "OFF");
  let t1 = sys.out.trim;
  run(sys, 1);
  assert.equal(sys.out.trim, t1, "one half let go: stop");
  // opposite halves: nothing; both NOSE DN: down
  sys.set("ap.met_l", "NOSE DN");
  run(sys, 1);
  assert.equal(sys.out.trim, t1);
  sys.set("ap.met_r", "NOSE DN");
  run(sys, 1);
  assert.ok(Math.abs(sys.out.trim - (t1 - rate)) < 1e-6);
  // AP DISC / TRIM INT held: nothing; AUTO PILOT breaker out: nothing
  t1 = sys.out.trim;
  sys.press("ap_disc");
  run(sys, 1);
  assert.equal(sys.out.trim, t1, "TRIM INT held");
  sys.release("ap_disc");
  sys.set("cb.avn2_autopilot", "OUT");
  run(sys, 1);
  assert.equal(sys.out.trim, t1, "no trim power");
  sys.set("cb.avn2_autopilot", "IN");
  // the stop at the end of travel; and using it disconnects the autopilot
  run(sys, 30);
  assert.equal(sys.out.trim, -1);
  sys.set("ap.met_l", "OFF"); sys.set("ap.met_r", "OFF");
  sys.press("afcs_ap"); sys.release("afcs_ap");
  assert.equal(sys.out.ap.on, true);
  sys.drainEvents();
  sys.set("ap.met_l", "NOSE UP"); sys.set("ap.met_r", "NOSE UP");
  run(sys, 0.1);
  assert.equal(sys.out.ap.on, false);
  assert.ok(sys.drainEvents().some((e) => e.kind === "ap_disc" && e.reason === "met"));
  // no power at all: nothing
  const cold = make();
  cold.set("ap.met_l", "NOSE UP"); cold.set("ap.met_r", "NOSE UP");
  run(cold, 1);
  assert.equal(cold.out.trim, 0);
});

test("CWS, the left PTT, PLAY, BC and the MFD bezel: counted like their twins, each with its effect", () => {
  const sys = allOn();
  // CWS (CRG p19): FD on from off; held with the AP on = hand flying; on release the new pitch is held
  sys.press("cws");
  assert.equal(sys.out.ap.fd, true);
  sys.release("cws");
  sys.press("afcs_ap"); sys.release("afcs_ap");
  sys.press("cws");
  assert.equal(sys.out.ap.cws, true);
  assert.equal(sys.out.ap.on, true, "CWS does not disconnect");
  sys.step(1 / HZ, { ...ENV, tas_ms: 0, pitch_deg: 4 });
  sys.release("cws");
  assert.equal(sys.out.ap.cws, false);
  assert.equal(sys.out.ap.pitch_ref_deg, 4);
  // the left wheel PTT transmits like the right one, and draws the transmitter current
  const a0 = sys.out.elec.loadA;
  sys.press("ptt_left");
  run(sys, 0.1);
  assert.equal(sys.out.radio.tx, true);
  assert.ok(Math.abs(sys.out.elec.loadA - a0 - P.v("sys.load_tx_a")) < 1e-6);
  sys.release("ptt_left");
  run(sys, 0.1);
  assert.equal(sys.out.radio.tx, false);
  // PLAY and BC: counted, lit while their unit has power (the avionics act on the count)
  for (const [id, k] of [["aud_play", "audio.play"], ["afcs_bc", "ap.key_bc"]]) {
    const n = sys.sw[k];
    sys.press(id);
    assert.equal(sys.sw[k], n + 1, k);
    assert.equal(sys.out.lamps[id], true, id);
    sys.release(id);
  }
  // the MFD bezel: its own keys count on mfd.*; its radio/BARO/CRS/HDG/ALT knobs drive the PFD twins' state
  for (const c of CONTROLS.controls.filter((r) => r.group === "mfd_right" || r.group === "mfd_softkeys")) {
    // the softkeys have no twin (their labels are the MFD's own): softkey n stands for the PFD's softkey n
    const twin = CONTROLS.controls.find((r) => r.id === (c.twin || c.id.replace(/^mfd_/, "")));
    assert.ok(twin, `${c.id}: twin`);
    if (twin.state_key.startsWith("fms.") || twin.state_key.startsWith("pfd.")) assert.match(c.state_key, /^mfd\./, c.id);
    else assert.equal(c.state_key, twin.state_key, `${c.id} drives ${twin.state_key}`);
    assert.equal(c.type, twin.type, c.id);
  }
  const f0 = sys.sw["mfd.fpl"];
  sys.press("mfd_fpl"); sys.release("mfd_fpl");
  assert.equal(sys.sw["mfd.fpl"], f0 + 1);
  assert.equal(sys.out.lamps.mfd_fpl, true, "lit: the MFD has power");
  sys.turn("mfd_fms_outer", 3);
  assert.equal(sys.sw["mfd.fms_outer"], 3);
  const s0 = sys.out.radio.com_stby;
  sys.turn("mfd_com_outer", 1);
  assert.notEqual(sys.out.radio.com_stby, s0, "the MFD COM knob tunes the same radio");
  // the ALT SEL large rings (MFD and PFD) step by afcs.alt_sel_outer_ft
  const alt0 = sys.out.ap.alt_sel_ft;
  sys.turn("alt_sel_outer", 2);
  sys.turn("pfd_alt_sel_outer", 1);
  assert.equal(sys.out.ap.alt_sel_ft, alt0 + 3 * P.v("afcs.alt_sel_outer_ft"));
  // the COM receive keys light while ON, and while their radio is the MIC one
  sys.set("audio.mic", "COM2");
  assert.equal(sys.out.lamps.aud_com2_rx, true, "the MIC radio is heard");
  assert.equal(sys.out.lamps.aud_com1_rx, undefined);
  sys.set("audio.com1", "ON");
  assert.equal(sys.out.lamps.aud_com1_rx, true);
});

test("restore: a state saved before B1 loads (ELT ARM becomes AUTO, new keys at their defaults, breakers IN)", () => {
  const a = make({ start: "running" });
  run(a, 0.2);
  const old = a.serialize();
  old.sw["elt.mode"] = "ARM";
  for (const k of Object.keys(old.sw)) if (k.startsWith("cb.") && k !== "cb.alt_field") delete old.sw[k];
  for (const k of ["ap.met_l", "ap.met_r", "ap.cws", "mfd.fpl", "audio.play", "radio.ptt_left"]) delete old.sw[k];
  delete old.metCmd;
  const b = make();
  b.restore(old);
  assert.equal(b.sw["elt.mode"], "AUTO");
  for (const c of CBS) assert.equal(b.sw[c.state_key], "IN", c.state_key);
  assert.deepEqual([b.sw["ap.met_l"], b.sw["ap.met_r"], b.sw["mfd.fpl"], b.sw["radio.ptt_left"]], ["OFF", "OFF", 0, 0]);
  run(b, 0.2);
  assert.equal(b.out.pwr.mfd, true);
  assert.equal(b.out.ap.trim_cmd, 0);
});

// review of B1+B2: CABIN HT and CABIN AIR did nothing. IM 7-57: HT lets in air heated by the exhaust shroud, AIR fresh outside
// air; most heat with HT out and AIR in. The cabin temperature follows (game values sys.cabin_*), shown on the knobs' cards.
test("cabin heat and air: the cabin warms with HT and the engine running, fresh air cools it, nothing without the engine", async () => {
  const { stateOf, stateText } = await import("../../site/v2/flight/ui.js");
  const rise = P.v("sys.cabin_heat_rise_c"), mix = P.v("sys.cabin_air_mix"), tau = P.v("sys.cabin_temp_tau_s");
  const env = { ...ENV, oat_c: 5 };
  const heatRow = CONTROLS.controls.find((c) => c.id === "cabin_heat"), airRow = CONTROLS.controls.find((c) => c.id === "cabin_air");
  assert.equal(heatRow.drives, "cabin.temp_c"); assert.equal(airRow.drives, "cabin.temp_c");
  // engine stopped: HT out brings no heat
  const cold = make();
  run(cold, 1, env);
  cold.set("cabin_heat", 1); run(cold, 3 * tau, env);
  assert.ok(Math.abs(cold.out.cabin.temp_c - 5) < 0.01, `no engine, no heat: ${cold.out.cabin.temp_c}`);
  assert.equal(cold.out.cabin.heating, false);
  // engine running: HT full out, AIR in = the most heat
  const s = make({ start: "running", env });
  run(s, 1, env);
  assert.ok(Math.abs(s.out.cabin.temp_c - 5) < 0.01, "starts at the outside air");
  s.set("cabin_heat", 1); run(s, 5 * tau, env);
  assert.ok(Math.abs(s.out.cabin.temp_c - (5 + rise)) < 0.2, `max heat: ${s.out.cabin.temp_c}`);
  assert.equal(s.out.cabin.heating, true);
  assert.match(stateText(stateOf(heatRow, s)), new RegExp(`حرارة المقصورة ${Math.round(5 + rise)}°C`));
  // fresh air pulled: cooler
  s.set("cabin_air", 1); run(s, 5 * tau, env);
  assert.ok(Math.abs(s.out.cabin.temp_c - (5 + rise * (1 - mix))) < 0.2, `with fresh air: ${s.out.cabin.temp_c}`);
  // half heat: in between; it moves gradually (one time constant: about 63 %)
  s.set("cabin_air", 0); s.set("cabin_heat", 0); run(s, 5 * tau, env);
  assert.ok(Math.abs(s.out.cabin.temp_c - 5) < 0.2);
  s.set("cabin_heat", 0.5); run(s, tau, env);
  const frac = (s.out.cabin.temp_c - 5) / (0.5 * rise);
  assert.ok(frac > 0.55 && frac < 0.7, `one time constant: ${frac}`);
  assert.match(stateText(stateOf(airRow, s)), /ترتفع نحو/);
  // saved and restored (an old state without it starts at the outside air)
  const t = make({ start: "running", env }); t.restore(JSON.parse(JSON.stringify(s.serialize())));
  assert.ok(Math.abs(t.out.cabin.temp_c - s.out.cabin.temp_c) < 1e-9);
  const old = JSON.parse(JSON.stringify(s.serialize())); delete old.cabinC;
  t.restore(old); assert.ok(Number.isFinite(t.out.cabin.temp_c));
});

test("the AVIONICS buses' currents: the sum of the units each one feeds, a pulled breaker lowering it, the AP and COM2's transmitter on top", () => {
  const sys = allOn();
  const e = () => sys.out.elec;
  const A1 = U("pfd", "pfd_fans", "adc", "ahrs", "nav1", "gps", "eng", "dme"), A2 = U("mfd", "xpdr", "nav2", "com2", "audio", "ap", "trim");
  assert.ok(Math.abs(e().avn1A - A1) < 1e-9 && Math.abs(e().avn2A - A2) < 1e-9, `${e().avn1A} ${e().avn2A}`);
  sys.set("cb.avn2_mfd", "OUT"); run(sys, 0.2);
  assert.ok(Math.abs(e().avn2A - (A2 - U("mfd"))) < 1e-9, "MFD out: AVN 2 lighter");
  sys.set("cb.avn2_mfd", "IN"); sys.set("cb.avn1_nav1_eng", "OUT"); run(sys, 0.2);
  assert.ok(Math.abs(e().avn1A - (A1 - U("nav1", "gps", "eng"))) < 1e-9 && Math.abs(e().avn2A - (A2 + U("gps"))) < 1e-9, "the GPS on NAV2's breaker now");
  sys.set("cb.avn1_nav1_eng", "IN"); sys.set("elec.avn1", "OFF"); run(sys, 0.2);
  assert.equal(e().avn1A, 0, "AVN 1 switched off: no current");
  assert.ok(Math.abs(e().avn2A - (A2 + U("gps"))) < 1e-9);
  sys.set("elec.avn1", "ON"); run(sys, 0.2);
  // the master switch off: no current anywhere
  sys.set("elec.alt", "OFF"); sys.set("elec.bat", "OFF"); run(sys, 0.2);
  assert.equal(e().avn1A + e().avn2A, 0);
});

test("ELT (IM 7-71, decision 68): ON transmits; AUTO starts on an impact of elt.auto_g and keeps transmitting; RESET stops and re-arms", () => {
  const s = make({ start: "running" });
  run(s, 0.5);
  const g = P.v("elt.auto_g");
  assert.equal(s.sw["elt.mode"], "AUTO");
  assert.deepEqual(s.out.elt, { transmitting: false, triggered: false });
  assert.ok(!s.out.lamps.elt);
  run(s, 0.2, { ...ENV, impact_g: g * 0.9 });
  assert.equal(s.out.elt.transmitting, false, "below the impact switch: nothing");
  s.drainEvents();
  run(s, 0.1, { ...ENV, impact_g: g });
  assert.equal(s.out.elt.transmitting, true, "the impact switch starts it");
  assert.ok(s.drainEvents().some((e) => e.kind === "elt" && e.on));
  run(s, 1);
  assert.equal(s.out.elt.transmitting, true, "it keeps transmitting after the impact");
  assert.equal(s.out.lamps.elt, true, "the switch lamp shows it");
  s.set("elt", "RESET");
  assert.deepEqual(s.out.elt, { transmitting: false, triggered: false }, "RESET stops it at once");
  assert.ok(!s.out.lamps.elt);
  s.release("elt");
  assert.equal(s.sw["elt.mode"], "AUTO", "RESET springs back to AUTO (armed again)");
  run(s, 0.1, { ...ENV, impact_g: g + 1 });
  assert.equal(s.out.elt.transmitting, true, "armed again: a new impact starts it");
  run(s, 0.1);
  s.set("elt", "ON");
  assert.equal(s.out.elt.transmitting, true);
  s.set("elt", "RESET"); s.release("elt");
  assert.equal(s.out.elt.transmitting, false);
  s.set("elt", "ON");
  assert.equal(s.out.elt.transmitting, true, "ON transmits without any impact");
  const t = make({ start: "running" });
  t.restore(s.serialize());
  assert.deepEqual(t.out.elt, s.out.elt);
});

test("out.fuel.supply: the shutoff valve and the selected tank decide at once whether fuel can reach the engine (B6)", () => {
  const s = make({ start: "running" });
  s.step(0.1, ENV);
  assert.equal(s.out.fuel.supply, true);
  s.set("fuel_shutoff", "OFF");
  assert.equal(s.out.fuel.supply, false, "valve OFF: no supply, shown at once");
  assert.equal(s.out.eng.running, true, "the engine still runs on the fuel in the lines");
  s.set("fuel_shutoff", "ON");
  assert.equal(s.out.fuel.supply, true);
  const unusable = (s.out.fuel.l_gal - s.out.fuel.l_usable_gal);
  const e = make({ start: "running", fuel_gal: [unusable, 20] });
  e.step(0.1, ENV);
  assert.equal(e.out.fuel.supply, true, "BOTH: the right tank feeds");
  e.set("fuel_selector", "LEFT");
  assert.equal(e.out.fuel.supply, false, "LEFT with only unusable fuel in it: no supply");
  e.set("fuel_selector", "RIGHT");
  assert.equal(e.out.fuel.supply, true);
});
