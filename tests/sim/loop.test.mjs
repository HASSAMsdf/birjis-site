// node tests/sim/index.mjs : sim/loop.js, the fixed-step loop of the live Cessna (F13, ق113–ق114). First the loop alone
// with fakes (the contract's order, the servo summed onto the pilot's controls, the env it hands the systems, the frame's
// accumulator, pause, the events, setState, the version of a snapshot), then with the real parts (a snapshot in the air
// flies on with the same bits; the chocks hold at run-up RPM), then a whole flight from cold and dark to the shutdown
// through the cockpit's own controls (tests/sim/lib/cold_flight.mjs), run three times at once: here, again from the cold
// aircraft in a worker thread, and from this run's mid-way snapshot in another; all three must end with the same JSON.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { Worker } from "node:worker_threads";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createLoop, STEP, MAX_STEPS, MAX_FRAME } from "../../sim/loop.js";
import { createSystems } from "../../sim/systems.js";
import { createFdm } from "../../sim/fdm.js";
import { createAirdata } from "../../sim/airdata.js";
import { createAutopilot } from "../../sim/autopilot.js";
import { createGround } from "../../sim/ground.js";
import { createNav } from "../../sim/nav.js";
import { createEngine } from "../../sim/engine.js";
import { trim } from "../../sim/trim.js";
import { air, FT, KT } from "../../sim/atmosphere.js";
import { createColdFlight, flightData, endOf, circuitOf } from "./lib/cold_flight.mjs";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const D = flightData();
const P = makeParams(D.values);
const W = D.data.world, APT = W.airports[0];
const GROUND = createGround(W, createNav(W));

// ---------------------------------------------------------------- the loop alone, with fakes
function fakes() {
  const calls = [];
  const out = { ctl: { elevator: 0.1, aileron: -0.05, rudder: 0.02, brake_l: 0, brake_r: 0, park: false, steer_deg: 1 }, flaps_deg: 10, trim: 0.2,
    ap: { on: true }, eng: { thrust_n: 1000, torque_nm: 200, rpm: 2300, running: true }, fuel: { l_gal: 20, r_gal: 21 } };
  let sysEv = [], fdmEv = [], t = 0, chocks = false, nf = 0;
  const sens = { tas_ms: 50, rho: 1.1, pitch_deg: 1, roll_deg: 0, w_b: [0, 0, 0] };
  const sys = {
    out, step(h, env) { calls.push(["sys", env]); sysEv.push({ t, kind: "beep" }); },
    drainEvents() { const e = sysEv; sysEv = []; return e; },
    serialize: () => ({ s: 1 }), restore(o) { calls.push(["sys.restore", o]); sysEv.push({ t, kind: "stale" }); },
  };
  const fdm = {
    sens: () => sens, env: () => ({ t, alt_m: 1000, onGround: false }),
    step(h, inp) { t += h; calls.push(["fdm", inp]); if (++nf === 2) fdmEv.push({ t, kind: "touchdown" }); },
    events() { const e = fdmEv; fdmEv = []; return e; },
    setState(p) { calls.push(["fdm.setState", p]); }, setChocks(on) { chocks = on; }, get chocks() { return chocks; }, get t() { return t; },
    serialize: () => ({ f: 1 }), restore(o) { calls.push(["fdm.restore", o]); },
  };
  const airdata = { step(h, s, o) { calls.push(["airdata", s, o]); return { adc: { ias_kt: 90, vs_fpm: 100, palt_ft: 3500 } }; },
    reset() { calls.push(["airdata.reset"]); }, serialize: () => ({ a: 1 }), restore(o) { calls.push(["airdata.restore", o]); } };
  const autopilot = { step(h, apOut, s, ctl) { calls.push(["ap", apOut, s, ctl]); return { elevator: 0.2, aileron: 0.1, ap_elev: 0.4, ap_ail: 0.25, ap_trim: -1 }; },
    reset() { calls.push(["ap.reset"]); }, serialize: () => ({ p: 1 }), restore(o) { calls.push(["ap.restore", o]); } };
  return { calls, out, sens, sys, fdm, airdata, autopilot };
}

test("sim/loop.js is pure: it imports nothing, and uses no DOM, three.js, JSON, time or Math.random", () => {
  const code = fs.readFileSync(ROOT + "sim/loop.js", "utf8");
  assert.equal([...code.matchAll(/^import /gm)].length, 0, "no imports");
  for (const bad of ["Math.random", "Date.now", "performance.", "document.", "window.", "THREE", "require(", "fetch(", "JSON."]) assert.ok(!code.includes(bad), bad);
  assert.equal(STEP, 1 / 120);
  assert.throws(() => createLoop({}), /needs the params/);
  const F = fakes();
  for (const k of ["sys", "fdm", "airdata", "autopilot"]) assert.throws(() => createLoop({ P, ...F, [k]: null }), new RegExp(`needs ${k}`));
});

test("the contract's order: servos, fdm, air data, systems; the servo adds to the pilot's controls; the env the systems get", () => {
  const F = fakes();
  const loop = createLoop({ P, sys: F.sys, fdm: F.fdm, airdata: F.airdata, autopilot: F.autopilot, arrays: { traffic: [1], messages: ["m"], lights: [2] } });
  const r = loop.step();
  assert.deepEqual(F.calls.map((c) => c[0]), ["ap", "fdm", "airdata", "sys"]);
  const [, apOut, s, ctl] = F.calls[0];
  assert.equal(apOut, F.out.ap); assert.equal(s, F.sens);
  assert.deepEqual(ctl, { ...F.out.ctl, flaps_deg: 10, trim: 0.2 }, "the systems' controls, the flaps' real angle and the trim wheel");
  const inp = F.calls[1][1];
  assert.ok(Math.abs(inp.ctl.elevator - 0.3) < 1e-15 && Math.abs(inp.ctl.aileron - 0.05) < 1e-15, "pilot + servo");
  assert.equal(inp.ctl.rudder, 0.02); assert.equal(inp.ctl.steer_deg, 1);
  assert.deepEqual(inp.eng, { thrust_n: 1000, torque_nm: 200, rpm: 2300 }, "the propeller's thrust, torque and RPM only");
  assert.deepEqual(inp.fuel, F.out.fuel);
  assert.equal(F.calls[2][2], F.out, "the air data reads the systems' out (the static source, the heat)");
  const env = F.calls[3][1];
  assert.deepEqual(env, { t: STEP, alt_m: 1000, onGround: false, ias_kt: 90, vs_fpm: 100, palt_ft: 3500, alt_ft: 3500, ap_elev: 0.4, ap_ail: 0.25, ap_trim: -1,
    traffic: [1], messages: ["m"] }, "the fdm's env, the ADC's air data, the servos' efforts and trim, only the page's four arrays");
  assert.deepEqual(loop.env, env); assert.notEqual(loop.env, env, "a copy");
  assert.equal(r.servo, loop.servo); assert.deepEqual(loop.ad, { adc: { ias_kt: 90, vs_fpm: 100, palt_ft: 3500 } });
  assert.equal(loop.steps, 1); assert.equal(loop.t, STEP);
  // no servo effort: the pilot's controls go to the fdm as they are
  const G = fakes();
  G.autopilot.step = () => ({ elevator: 0, aileron: 0, ap_elev: 0, ap_ail: 0, ap_trim: 0 });
  createLoop({ P, sys: G.sys, fdm: G.fdm, airdata: G.airdata, autopilot: G.autopilot }).step();
  assert.equal(G.calls.find((c) => c[0] === "fdm")[1].ctl.elevator, 0.1);
  // setArrays keeps the four keys only; before any step the env is the fdm's with the arrays
  const H = fakes();
  const l2 = createLoop({ P, sys: H.sys, fdm: H.fdm, airdata: H.airdata, autopilot: H.autopilot });
  l2.setArrays({ checklists: [3], radioMessages: [], ias_kt: 1 });
  assert.deepEqual(l2.env, { t: 0, alt_m: 1000, onGround: false, checklists: [3], radioMessages: [] });
});

test("the frame: advance() steps whole STEPs from an accumulator, at most MAX_STEPS a frame; pause stops it, step() still steps", () => {
  const F = fakes();
  const loop = createLoop({ P, sys: F.sys, fdm: F.fdm, airdata: F.airdata, autopilot: F.autopilot });
  assert.equal(loop.advance(3.5 * STEP), 3);
  assert.equal(loop.advance(0.5 * STEP), 1, "the half step left over");
  assert.equal(loop.advance(-1), 0); assert.equal(loop.advance(NaN), 0);
  assert.equal(loop.advance(10), MAX_STEPS, "a long frame: MAX_STEPS");
  assert.ok(loop.advance(0) <= 1, "the rest of a long frame is dropped, not replayed");
  assert.ok(MAX_FRAME * 120 > MAX_STEPS);
  loop.pause();
  assert.equal(loop.paused, true);
  const n0 = loop.steps;
  assert.equal(loop.advance(0.1), 0);
  loop.step();
  assert.equal(loop.steps, n0 + 1, "step() steps while paused (the hook's step(n))");
  loop.resume();
  assert.equal(loop.paused, false);
  assert.equal(loop.advance(STEP), 1, "the paused time is not replayed");
});

test("the render blend: prevKin = fdm.kin() before the last step of the last advance() that stepped, alpha = the accumulator's part of a step", () => {
  const F = fakes();
  let k = 0;
  F.fdm.kin = () => ({ t: F.fdm.t, n: k++ });
  const loop = createLoop({ P, sys: F.sys, fdm: F.fdm, airdata: F.airdata, autopilot: F.autopilot });
  assert.equal(loop.prevKin, null); assert.equal(loop.alpha, 0);
  loop.advance(3.25 * STEP);
  assert.ok(Math.abs(loop.prevKin.t - 2 * STEP) < 1e-12, "the state before the third (last) step");
  assert.equal(k, 1, "fdm.kin() once a frame, not once a step");
  assert.ok(Math.abs(loop.alpha - 0.25) < 1e-9);
  const pk = loop.prevKin;
  loop.advance(0.5 * STEP);
  assert.equal(loop.prevKin, pk, "a frame without a step keeps the pair; alpha grows");
  assert.ok(Math.abs(loop.alpha - 0.75) < 1e-9);
  loop.advance(10);
  assert.ok(loop.alpha <= 1 && loop.prevKin.t > pk.t, "a long frame: the pair of its last step");
  loop.step(); assert.equal(loop.prevKin, null, "a step alone");
  loop.advance(STEP); assert.ok(loop.prevKin);
  loop.setState({ x_m: 1 }); assert.equal(loop.prevKin, null, "setState");
  loop.advance(STEP); loop.pause(); assert.equal(loop.prevKin, null, "pause"); assert.equal(loop.alpha, 0);
  const G = fakes();
  const l2 = createLoop({ P, sys: G.sys, fdm: G.fdm, airdata: G.airdata, autopilot: G.autopilot });
  l2.advance(2 * STEP); assert.equal(l2.prevKin, null, "an fdm without kin(): nothing to blend");
});

test("the events: the fdm's and the systems' of every step, each with its src; events(src) drains that one only", () => {
  const F = fakes();
  const loop = createLoop({ P, sys: F.sys, fdm: F.fdm, airdata: F.airdata, autopilot: F.autopilot });
  loop.step(); loop.step();
  const fdmEv = loop.events("fdm");
  assert.deepEqual(fdmEv, [{ t: 2 * STEP, kind: "touchdown", src: "fdm" }]);
  assert.deepEqual(loop.events("fdm"), []);
  let pressed = false;   // a press between two steps leaves its event in the systems' queue
  F.sys.drainEvents = ((d) => () => { const e = d(); if (!pressed) { pressed = true; e.push({ t: 9, kind: "press" }); } return e; })(F.sys.drainEvents);
  const all = loop.events();
  assert.deepEqual(all.map((e) => [e.kind, e.src]), [["beep", "sys"], ["beep", "sys"], ["press", "sys"]]);
  assert.deepEqual(loop.events(), []);
  for (let i = 0; i < 600; i++) loop.step();
  assert.equal(loop.events().length, 512, "nobody drained: the newest 512 are kept");
});

test("setState resets the air data and the servos; serialize carries the four parts; restore checks the version and starts clean", () => {
  const F = fakes();
  const loop = createLoop({ P, sys: F.sys, fdm: F.fdm, airdata: F.airdata, autopilot: F.autopilot });
  loop.step();
  F.calls.length = 0;
  loop.setState({ x_m: 1 });
  assert.deepEqual(F.calls.map((c) => c[0]), ["fdm.setState", "airdata.reset", "ap.reset"]);
  assert.equal(loop.servo, null); assert.equal(loop.ad, null);
  assert.deepEqual(loop.env, F.fdm.env(), "the fdm's env at the new state, not the last step's");
  loop.setChocks(1); assert.equal(loop.chocks, true); loop.setChocks(0); assert.equal(loop.chocks, false);
  // another systems object (the variant switch, the air start): the next step drives it; the old one's events are kept
  const G = fakes();
  loop.events();
  F.sys.step(0, {});
  loop.setSys(G.sys);
  assert.equal(loop.sys, G.sys);
  assert.throws(() => loop.setSys(null), /setSys/);
  loop.step();
  assert.equal(G.calls.filter((c) => c[0] === "sys").length, 1, "the new systems stepped");
  assert.deepEqual(loop.events("sys").map((e) => e.kind), ["beep", "beep"], "the old systems' beep, then the new one's");
  loop.setSys(F.sys);
  const snap = loop.serialize();
  assert.deepEqual(snap, { v: 1, sys: { s: 1 }, fdm: { f: 1 }, airdata: { a: 1 }, autopilot: { p: 1 } });
  assert.throws(() => loop.restore({ ...snap, v: 2 }), /version 2/);
  assert.throws(() => loop.restore(null), /version/);
  loop.step();
  F.calls.length = 0;
  loop.restore(snap);
  assert.deepEqual(F.calls.map((c) => c[0]), ["sys.restore", "fdm.restore", "airdata.restore", "ap.restore"]);
  assert.deepEqual(loop.events(), [], "the restored systems' stale events and the queue are dropped");
  assert.equal(loop.steps, 0); assert.equal(loop.servo, null);
});

// ---------------------------------------------------------------- the real parts
function airLoop() {
  const fdm = createFdm(P, { ground: GROUND, world: W });
  const alt_ft = 4000, a = air(alt_ft * FT);
  const sys = createSystems(P, { controls: D.data.controls, variant: "2017-2022", seed: 1, start: "air",
    env: { tas_ms: 100 * KT, rho: a.rho, oat_c: a.oat_c, alt_ft, onGround: false }, avionics: D.data.avionics, world: W });
  const r = trim(P, fdm, { alt_ft, hdg_deg: 0, x_m: 0, z_m: -3000, kias: 100, fuel: { l_gal: sys.out.fuel.l_gal, r_gal: sys.out.fuel.r_gal } });
  assert.ok(r.ok, r.why);
  const s0 = fdm.sens();
  sys.set("eng.throttle", createEngine(P).throttleAt(r.eng.rpm, sys.sw["eng.mixture"], s0.rho, s0.tas_ms));
  sys.set("ctl.trim", r.ctl.trim); sys.set("ctl.yoke", [r.ctl.elevator, r.ctl.aileron]); sys.set("ctl.pedals", [r.ctl.rudder, 0, 0]);
  fdm.wind.set({ turb: 1 });
  return createLoop({ P, sys, fdm, airdata: createAirdata(P), autopilot: createAutopilot(P) });
}

test("the real parts: a snapshot in the air (AP on, turbulence) restored into fresh parts flies on with the same bits", () => {
  const A = airLoop();
  const press = (k) => { A.sys.press(k); A.sys.release(k); };
  for (let i = 0; i < 60; i++) A.step();
  press("ap.key_ap"); press("ap.key_alt");
  for (let i = 0; i < 240; i++) A.step();
  assert.equal(A.sys.out.ap.on, true);
  const snap = JSON.parse(JSON.stringify(A.serialize()));
  const B = airLoop();
  B.restore(snap);
  A.events(); B.events();
  for (let i = 0; i < 600; i++) { A.step(); B.step(); }
  assert.deepStrictEqual(B.serialize(), A.serialize());
  assert.deepStrictEqual(B.env, A.env);
  assert.deepStrictEqual(B.events(), A.events());
});

test("the chocks hold the aircraft at run-up RPM with the parking brake off; without them it rolls", (t) => {
  const res = {};
  for (const chocks of [true, false]) {
    const PK = APT.parking[0];
    const fdm = createFdm(P, { ground: GROUND, world: W, state: { x_m: PK.pos[0], z_m: PK.pos[1], hdg_deg: PK.hdg, onGround: true } });
    const sys = createSystems(P, { controls: D.data.controls, variant: "2017-2022", seed: 1, start: "running", avionics: D.data.avionics, world: W });
    const loop = createLoop({ P, sys, fdm, airdata: createAirdata(P), autopilot: createAutopilot(P) });
    loop.setChocks(chocks);
    sys.set("ctl.park", "OFF");
    for (let i = 0; i < 120; i++) loop.step();
    const e0 = loop.env, rho = e0.rho;
    const E = createEngine(P);
    let lo = 0, hi = 1;
    for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (E.steadyRpm({ throttle: m, mixture: sys.sw["eng.mixture"], rho, tas_ms: 0 }) < P.v("engine.runup_rpm")) lo = m; else hi = m; }
    sys.set("eng.throttle", (lo + hi) / 2);
    for (let i = 0; i < 600; i++) loop.step();
    const e = loop.env;
    res[chocks] = { moved: Math.hypot(e.x_m - e0.x_m, e.z_m - e0.z_m), rpm: sys.out.eng.rpm, park: sys.out.ctl.park };
  }
  t.diagnostic(`at ${res.true.rpm.toFixed(0)} RPM for 5 s, parking brake off: chocked ${res.true.moved.toFixed(3)} m, free ${res.false.moved.toFixed(1)} m`);
  assert.ok(Math.abs(res.true.rpm - P.v("engine.runup_rpm")) < 30, `run-up RPM ${res.true.rpm}`);
  assert.ok(!res.true.park, "the parking brake is off");
  assert.ok(res.true.moved < 0.05, `chocked: ${res.true.moved} m`);
  assert.ok(res.false.moved > 2, `not chocked, it rolls: ${res.false.moved} m`);
});

// ---------------------------------------------------------------- a whole flight, from cold and dark to the shutdown
function worker(mode) {
  const w = new Worker(new URL("./lib/cold_flight_worker.mjs", import.meta.url), { workerData: { mode, seed: 1 } });
  const done = new Promise((resolve, reject) => {
    w.once("message", (m) => (m.error ? reject(new Error(`${mode} worker: ${m.error}`)) : resolve(m.end)));
    w.once("error", reject);
    w.once("exit", (code) => { if (code) reject(new Error(`${mode} worker exited ${code}`)); });
  });
  done.catch(() => {});   // awaited by the test; a worker stopped after a failure must not be an unhandled rejection
  return { w, done };
}

const PHASES = ["start", "chocks", "taxi_out", "runup", "lineup", "takeoff", "crosswind", "downwind", "base", "final", "rollout", "taxi_clear", "shutdown", "done"];

test("the cold flight's numbers: the aircraft's from the values file, the circuit's technique named and inside the IM's flap limits (review F6)", () => {
  const c = circuitOf(P), [lo, hi] = P.v("spd.approach_flaps_full");
  assert.deepEqual(c.final, [(lo + hi) / 2, P.v("flaps.max_deg")], "final: the IM's full-flap approach speed");
  assert.deepEqual(c.climb, [P.v("spd.vy_sl"), 0]);
  assert.ok(c.abeam[0] <= P.v("spd.vfe_10") && c.abeam[1] === 10, `abeam ${c.abeam} under Vfe 10`);
  assert.ok(c.base[0] <= P.v("spd.vfe_full") && c.base[1] > 10 && c.base[1] < P.v("flaps.max_deg"), `base ${c.base} under Vfe full`);
  assert.ok(c.pattern[0] < P.v("spd.vno") && c.pattern[1] === 0, `pattern ${c.pattern}`);
  // no speed or flap setting of the circuit written as a bare number in the script (only named constants and rows)
  const code = fs.readFileSync(ROOT + "tests/sim/lib/cold_flight.mjs", "utf8");
  assert.deepEqual(code.match(/kcasFromKias\(\s*\d|flaps_cmd",\s*[1-9]|createPilot\(\{\s*kcas:\s*\d|"eng\.throttle",\s*0\.\d/g) || [], []);
});

test("cold and dark to shutdown through the cockpit's controls: start, taxi, run-up, a circuit and a landing on 27, taxi clear, shutdown; deterministic and restorable", async (t) => {
  const t0 = performance.now();
  const B = worker("full"), C = worker("restore");
  try {
    const f = createColdFlight({ values: D.values, data: D.data, seed: 1 });
    let snapAt = null;
    f.run((fl) => {
      if (!snapAt && fl.phase === "downwind") {
        const snap = fl.serialize();
        snapAt = { t: fl.fdm.t, n: fl.n };
        assert.deepStrictEqual(JSON.parse(JSON.stringify(snap)), snap, "the snapshot is plain JSON");
        C.w.postMessage(snap);
      }
    });
    const rep = f.report(), S = rep.samples, ms = () => (performance.now() - t0) / 1000;
    const tA = ms();
    const end = endOf(f);
    const [endB, endC] = await Promise.all([B.done, C.done]);
    t.diagnostic(`flight ${f.fdm.t.toFixed(0)} s in ${f.n} steps; this run ${tA.toFixed(1)} s, with the worker runs ${ms().toFixed(1)} s; snapshot at ${snapAt.t.toFixed(0)} s (downwind)`);
    t.diagnostic(`phases: ${rep.phases.map((p) => `${p.name} ${p.t.toFixed(0)}`).join(", ")}`);
    t.diagnostic(`oil green ${S.oil_s} s after the start; run-up ${S.runup.rpm} RPM, drops L ${S.runup.drop_l} R ${S.runup.drop_r}, moved ${(S.runup.moved_m * 1000).toFixed(0)} mm; taxi ≤ ${S.taxiMaxKt.toFixed(1)} kt, ≤ ${S.maxCrossTrack_m.toFixed(2)} m off the centrelines`);
    t.diagnostic(`liftoff at ${S.liftoff.kias} KIAS after ${S.roll.x_m} m; climb peak ${S.climb_fpm.toFixed(0)} fpm (200–400 ft), steady ${S.climb_steady.fpm.toFixed(0)} fpm at ${S.climb_steady.kias} KIAS, ${S.climb_steady.rpm} RPM, ${S.climb_steady.lb} lb (350–500 ft); downwind ${S.downwind.msl_ft} ft at ${S.downwind.kias} KIAS; 300 ft AGL on final: ${S.gate300.kias} KIAS, ${S.gate300.cl_m} m off, ${S.gate300.vs_fpm} fpm`);
    const td = S.touchdown;
    t.diagnostic(`touchdown ${td.airport} ${td.rwy}: ${td.wheel}, ${td.sink_fps.toFixed(2)} ft/s, ${td.kias.toFixed(1)} KIAS, pitch ${td.pitch_deg.toFixed(1)}°, ${td.x_from_thr_m.toFixed(0)} m past the threshold, ${td.cl_dev_m.toFixed(2)} m off the centreline`);

    // determinism: the run from the cold aircraft in the worker, and the run from this run's mid-way snapshot, end the same
    assert.equal(endB, end, "two runs from the cold aircraft end with the same JSON");
    assert.equal(endC, end, "the run restored from the mid-way snapshot ends with the same JSON");

    // the script went through every phase, in order
    assert.deepEqual(rep.phases.map((p) => p.name), PHASES);
    const fdmEv = rep.events.filter((e) => e.src === "fdm");
    // the stall horn may sound in the flare only (from the idle at 20 ft to 3 s after the touchdown): the IM's horn sounds
    // 5 to 10 kt above the stall, and the flare ends near it (ق122)
    const horn = fdmEv.filter((e) => e.kind === "stall_horn"), tdT = fdmEv.find((e) => e.kind === "touchdown").t;
    assert.ok(horn.every((e) => e.t >= S.flare_t && e.t <= tdT + 3), `the horn in the flare only: ${JSON.stringify(horn.map((e) => e.t))}, flare ${S.flare_t}, touchdown ${tdT}`);
    assert.deepEqual(fdmEv.filter((e) => e.kind !== "stall_horn").map((e) => e.kind), ["liftoff", "touchdown"], "one liftoff, one touchdown, nothing else (no stall, excursion, hard landing, tail strike)");
    const sysKinds = new Set(rep.events.filter((e) => e.src === "sys").map((e) => e.kind));
    for (const k of ["start", "stop", "flaps"]) assert.ok(sysKinds.has(k), `the systems' ${k} event`);

    // cold and dark with the chocks; the start items; the engine running; oil pressure in the green in time
    assert.ok(S.chockDrift_m < 0.05, `the chocks held through the start: ${S.chockDrift_m} m`);
    assert.ok(S.oil_s <= P.v("engine.oil_press_rise_s")[0], `oil pressure green after ${S.oil_s} s`);
    // the run-up with the parking brake SET at the hold-short line
    const ru = S.runup;
    assert.ok(Math.abs(ru.rpm - P.v("engine.runup_rpm")) <= 25, `run-up RPM ${ru.rpm}`);
    for (const d of [ru.drop_l, ru.drop_r]) assert.ok(d > 0 && d <= P.v("engine.mag_drop_max"), `magneto drop ${d}`);
    assert.ok(Math.abs(ru.drop_l - ru.drop_r) <= P.v("engine.mag_diff_max"), "the drops' difference");
    assert.ok(ru.moved_m < 0.05, `the parking brake held at run-up RPM: ${ru.moved_m} m`);
    const [vlo, vhi] = P.v("vac.green"), [elo, ehi] = P.v("elec.alt_check_volts");
    assert.ok(ru.vac_inhg >= vlo && ru.vac_inhg <= vhi, `suction ${ru.vac_inhg}`);
    assert.ok(ru.mainV >= elo && ru.mainV <= ehi, `the alternator charges: ${ru.mainV} V`);
    assert.deepEqual(ru.annun, [], "no annunciation at the run-up");
    // the taxi: the main wheels stay on the taxiways (10.7 m wide), the pedals' nose-wheel steering and the toe brakes
    const twy = APT.taxiways[0].width_m, track = P.v("gear.track");
    assert.ok(S.maxCrossTrack_m + track / 2 < twy / 2, `${S.maxCrossTrack_m.toFixed(2)} m off a taxiway centreline`);
    // the takeoff on 27: lifted off after the rotation speed, on the runway; the climb
    const rwy = APT.runways[0];
    assert.ok(S.liftoff.kias >= P.v("spd.rotate") && S.liftoff.kias <= P.v("spd.rotate") + 15, `liftoff ${S.liftoff.kias} KIAS`);
    assert.ok(S.rollMaxOff_m + track / 2 < rwy.width_m / 2, `the takeoff roll ${S.rollMaxOff_m.toFixed(2)} m off the centreline`);
    assert.ok(S.climb_fpm > 500, `climbing ${S.climb_fpm.toFixed(0)} fpm`);
    // the steady climb at Vy (review F4: the peak above is not the climb rate): the test pilot holds Vy, slower than the peak
    const cs = S.climb_steady;
    assert.ok(cs && Math.abs(cs.kias - P.v("spd.vy_sl")) <= 1.5 && cs.fpm > 500 && cs.fpm < S.climb_fpm, `steady climb ${JSON.stringify(cs)}`);
    // the circuit: the downwind at the pattern altitude
    assert.ok(Math.abs(S.downwind.msl_ft - APT.tpa_ft) <= 100, `downwind at ${S.downwind.msl_ft} ft`);
    // the approach and the landing on 27: on the centreline, the sink rate well inside the gear's
    assert.ok(Math.abs(S.gate300.cl_m) <= 10, `300 ft AGL: ${S.gate300.cl_m} m off the centreline`);
    assert.equal(td.airport, APT.ident); assert.equal(td.rwy, "27");
    assert.ok(td.wheel.startsWith("main_"), `the mains first: ${td.wheel}`);
    assert.ok(td.sink_fps <= P.v("limit.sink_fps") / 2, `sink ${td.sink_fps} ft/s`);
    assert.ok(Math.abs(td.cl_dev_m) + track / 2 < rwy.width_m / 2, `centreline ${td.cl_dev_m} m`);
    const len27 = Math.hypot(rwy.ends[0].thr[0] - rwy.ends[1].thr[0], rwy.ends[0].thr[1] - rwy.ends[1].thr[1]);
    assert.ok(td.x_from_thr_m > 0 && td.x_from_thr_m < len27 / 2, `${td.x_from_thr_m} m past the threshold`);
    // the rollout and the taxi clear: off the runway at A2, past its hold-short line
    const hsA2 = APT.hold_short.filter((h) => Math.abs(h.pos[0] - S.clear.x_m) < 1);
    assert.ok(hsA2.length && S.clear.z_m > hsA2[0].pos[1], `clear of the runway at ${S.clear.x_m}, ${S.clear.z_m}`);
    // the shutdown: mixture idle cut-off stopped the engine; magnetos off, master off, parking brake set
    const o = f.sys.out, sw = f.sys.sw;
    assert.ok(S.shutdown.t_stop_s <= 10, `the engine stopped ${S.shutdown.t_stop_s} s after the cut-off`);
    assert.equal(o.eng.running, false); assert.equal(o.eng.rpm, 0);
    assert.equal(sw["eng.mixture"], 0); assert.equal(sw["eng.mags"], "OFF");
    assert.equal(sw["elec.bat"], "OFF"); assert.equal(sw["elec.alt"], "OFF"); assert.equal(sw["ctl.park"], "SET");
    assert.equal(o.elec.mainV, 0, "the bus is dead");
  } finally {
    B.w.terminate(); C.w.terminate();
  }
});
