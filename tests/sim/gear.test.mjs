// node --test tests/sim/ : sim/gear.js, the landing gear and the hard points, in a small rigid-body rig integrated the way
// the FDM will be (classic RK4 at 1/120 s, the gear re-evaluated at every stage, gear.commit after the step; the rig is
// tests/sim/lib/gear_rig.mjs). docs/flight-contract.md «sim/gear.js», ق87.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createGear } from "../../sim/gear.js";
import { createNav } from "../../sim/nav.js";
import { createGround } from "../../sim/ground.js";
import { createEngine } from "../../sim/engine.js";
import { air, FT, KT, DEG, G0 } from "../../sim/atmosphere.js";
import { contactsFromRows, massFromRows, createRig, planeGround, euler, qToMat, mv, sub, add, nedToW } from "./lib/gear_rig.mjs";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const P = makeParams(JSON.parse(fs.readFileSync(ROOT + "data/c172s-training-values.json", "utf8")));
const WORLD = JSON.parse(fs.readFileSync(ROOT + "data/world.json", "utf8"));
const GROUND = createGround(WORLD, createNav(WORLD));
const C = contactsFromRows(P);
const M = massFromRows(P);
const H = 1 / 120;
const W = M.m * G0;
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (±${tol})`);
const rig = (o = {}) => createRig({ P, gear: o.gear || createGear(P, o.contacts || C), ground: o.ground || planeGround(0), mass: M, contacts: C, ...o });
const run = (r, sec, ctl = {}, ext = {}, each) => {
  const ev = [];
  const n = Math.round(sec / H);
  for (let i = 0; i < n; i++) {
    ev.push(...r.step(H, typeof ctl === "function" ? ctl(r) : ctl, typeof ext === "function" ? ext(r) : ext));
    if (each) each(r);
  }
  return ev;
};
const kinds = (ev) => ev.map((e) => (e.kind === "crash" ? `crash:${e.cause}` : e.kind));
const gsOf = (r) => { const v = mv(qToMat(r.st.q), r.st.v); return Math.hypot(v[0], v[1]); };
// a body point (S frame) in W
const pointW = (r, s) => add(r.st.p, nedToW(mv(qToMat(r.st.q), sub(s, M.cg_s))));
const mainMid = () => { const l = C.find((c) => c.id === "main_l").pos_s, rr = C.find((c) => c.id === "main_r").pos_s; return [(l[0] + rr[0]) / 2, 0, l[2]]; };
const ELEV = WORLD.airports.find((a) => a.ident === "XSDR").elev_ft * FT;
const ENGINE = createEngine(P);

test("the module is pure and imports only the atmosphere's units", () => {
  const code = fs.readFileSync(ROOT + "sim/gear.js", "utf8");
  for (const bad of ["Math.random", "Date.now", "document.", "window.", "THREE", "require(", "fetch(", ".json"]) assert.ok(!code.includes(bad), bad);
  const imports = [...code.matchAll(/^import .* from "(.*)";$/gm)].map((m) => m[1]);
  assert.deepEqual(imports, ["./atmosphere.js"]);
  assert.throws(() => createGear(P, []), /contact/);
  assert.throws(() => createGear(P, [{ kind: "wheel" }]), /id/);
});

test("every numerical-method constant in the code is named and commented; every other number is a row (ق74, review B6)", () => {
  // a decimal or exponent literal may appear only in a top-level «const NAME = …; // why» line; small integers (indices,
  // 0, 1, 2, unit factors such as 180) are not scanned
  const lines = fs.readFileSync(ROOT + "sim/gear.js", "utf8").split("\n");
  const bad = [];
  lines.forEach((ln, i) => {
    if (/^\s*\/\//.test(ln)) return;
    if (/^const [A-Z][A-Z0-9_]* = [^;]+;\s*\/\/\s*\S/.test(ln)) return;
    const code = ln.replace(/\/\/.*$/, "");
    if (/(?<![\w.])(\d*\.\d+|\d+(\.\d+)?e[-+]?\d+)(?![\w.])/.test(code)) bad.push(`${i + 1}: ${ln.trim()}`);
  });
  assert.deepEqual(bad, []);
});

test("the contact list follows the contract's table (F7 compares airframe.contacts with it)", () => {
  assert.deepEqual(C.map((c) => c.id), ["nose", "main_l", "main_r", "prop", "tail", "belly", "wingtip_l", "wingtip_r", "fin_top"]);
  const g = createGear(P, C);
  assert.equal(g.contacts.length, 9);
  assert.deepEqual(g.contacts.filter((c) => c.kind === "wheel").map((c) => [c.id, c.steer, c.brake, c.strut]), [["nose", true, null, 0], ["main_l", false, "l", 1], ["main_r", false, "r", 1]]);
  // the wheelbase and the track come out of the rows
  const n = C[0].pos_s, l = C[1].pos_s, rr = C[2].pos_s;
  near(n[0] - l[0], P.v("gear.wheelbase"), 1e-12, "wheelbase");
  near(rr[1] - l[1], P.v("gear.track"), 1e-12, "track");
  // the «on contact» column of the table, exactly as airframe.contacts writes it (lane A: the tail has crash "structural")
  assert.deepEqual(C.map((c) => [c.id, c.event, c.crash]), [
    ["nose", null, null], ["main_l", null, null], ["main_r", null, null], ["prop", null, "prop_strike"], ["tail", "tail_strike", "structural"],
    ["belly", null, "belly"], ["wingtip_l", null, "wingtip"], ["wingtip_r", null, "wingtip"], ["fin_top", null, "nose_over"],
  ]);
  // the mass of the default loading with full tanks
  assert.ok(M.weight_lb > 2200 && M.weight_lb < P.v("weight.max_takeoff") + 1, `weight ${M.weight_lb}`);
});

test("static pose: every strut at k·ext, the loads carry the weight, the nose share matches the CG", () => {
  const r = rig();
  const L = r.loads({});
  for (const w of L.wheels) { near(w.comp_m, 0, 1e-12, `${w.id} compression`); assert.equal(w.wow, true, w.id); }
  const N = L.wheels.map((w) => w.load_n);
  const k = P.v("gear.strut_k"), ext = P.v("gear.strut_ext_m");
  near(N[0], k[0] * ext[0], 1e-6, "nose = k·ext");
  near(N[1], k[1] * ext[1], 1e-6, "main = k·ext");
  const sum = N[0] + N[1] + N[2];
  near(sum / W, 1, 0.005, "ΣN = weight within 0.5 %");
  // the nose wheel's share by moments about the main axle
  const sn = C[0].pos_s[0], sm = C[1].pos_s[0];
  near(N[0] / sum, (M.cg_s[0] - sm) / (sn - sm), 0.01, "nose share");
  for (const h of L.hard) assert.equal(h.load_n, 0, h.id);
  assert.equal(L.wow, true);
  // the gear force balances gravity: the vertical body force within 0.5 % of the weight, no side or fore-aft force
  near(-L.F_b[2] / W, 1, 0.005, "vertical");
  near(L.F_b[0], 0, 1e-6, "fore-aft"); near(L.F_b[1], 0, 1e-6, "side");
  // left alone it stays put: pitch within ±0.5°, CG height within ±3 cm
  const y0 = r.st.p[1];
  const ev = run(r, 5);
  assert.deepEqual(ev, []);
  const [, th, ph] = euler(qToMat(r.st.q));
  near(th / DEG, 0, 0.5, "pitch");
  near(ph / DEG, 0, 1e-9, "roll");
  near(r.st.p[1], y0, 0.03, "CG height");
});

test("parked 600 s with the parking brake SET on the real ramp: drift under 1 mm, no jitter, no events", () => {
  const r = rig({ ground: GROUND, x: -60, z: 215, psi: 200 * DEG });
  const ctl = { park: "SET" };
  const ev = run(r, 10, ctl);
  assert.deepEqual(ev, []);
  const p10 = r.st.p.slice(), a10 = r.loads(ctl).wheels.map((w) => w.anchored);
  assert.deepEqual(a10, [true, true, true]);
  let maxD = 0, maxV = 0, maxW = 0, flips = 0;
  ev.push(...run(r, 590, ctl, {}, (rr) => {
    maxD = Math.max(maxD, Math.hypot(rr.st.p[0] - p10[0], rr.st.p[1] - p10[1], rr.st.p[2] - p10[2]));
    maxV = Math.max(maxV, Math.hypot(...rr.st.v));
    maxW = Math.max(maxW, Math.hypot(...rr.st.w));
  }));
  const a600 = r.loads(ctl).wheels.map((w) => w.anchored);
  flips += a600.filter((a, i) => a !== a10[i]).length;
  assert.deepEqual(ev, []);
  assert.ok(maxD < 1e-3, `drift ${maxD} m`);
  assert.ok(maxV < 1e-5, `speed ${maxV} m/s`);
  assert.ok(maxW < 1e-5, `rotation ${maxW} rad/s`);
  assert.equal(flips, 0);
  near(r.st.t, 600, 1e-6, "time");
});

test("the parking brake holds the run-up thrust; without brakes the same thrust moves the aircraft", () => {
  const T = ENGINE.propThrust(P.v("engine.runup_rpm"), 0, air(ELEV).rho);
  assert.ok(T > 1000 && T < 2500, `run-up thrust ${T}`);
  const r = rig({ ground: GROUND, x: -60, z: 215 });
  run(r, 2, { park: "SET" });
  const p0 = r.st.p.slice();
  const ev = run(r, 30, { park: "SET" }, { thrust_n: T });
  assert.deepEqual(ev, []);
  const d = Math.hypot(r.st.p[0] - p0[0], r.st.p[2] - p0[2]);
  assert.ok(d < 0.05, `moved ${d} m with the brake set`);
  const L = r.loads({ park: "SET" });
  assert.deepEqual(L.wheels.map((w) => w.anchored), [true, true, true]);
  // the toe brakes held fully do the same
  const r2 = rig({ ground: GROUND, x: -60, z: 215 });
  run(r2, 2, { brake_l: 1, brake_r: 1 });
  const q0 = r2.st.p.slice();
  run(r2, 10, { brake_l: 1, brake_r: 1 }, { thrust_n: T });
  assert.ok(Math.hypot(r2.st.p[0] - q0[0], r2.st.p[2] - q0[2]) < 0.05, "toe brakes");
  // no brakes: it rolls away
  const r3 = rig({ ground: GROUND, x: -60, z: 215 });
  run(r3, 2, {});
  const s0 = r3.st.p.slice();
  run(r3, 10, {}, { thrust_n: T });
  assert.ok(Math.hypot(r3.st.p[0] - s0[0], r3.st.p[2] - s0[2]) > 5, "unbraked");
});

test("drops: 0.3 m settles with a normal touchdown, 0.6 m is a hard landing, 1.5 m crashes", () => {
  const ext = P.v("gear.strut_ext_m");
  // 0.3 m: the nose wheel hangs lowest (its strut extends the most) and touches first
  const r = rig({ dh: 0.3 });
  const ev = run(r, 6);
  assert.deepEqual(kinds(ev), ["touchdown"]);
  const td = ev[0];
  assert.equal(td.wheel, "nose");
  const sink = Math.sqrt(2 * G0 * (0.3 - ext[0])) / FT;
  near(td.sink_fps, sink, 0.4, "sink at touchdown");
  assert.ok(td.sink_fps < P.v("limit.sink_fps"));
  near(td.pitch_deg, 0, 0.05, "pitch"); near(td.roll_deg, 0, 1e-9, "roll");
  near(td.x_m, pointW(r, C[0].pos_s)[0], 0.05, "x of the patch");
  assert.ok(Math.hypot(...r.st.v) < 1e-3 && Math.hypot(...r.st.w) < 1e-3, "settled");
  near(euler(qToMat(r.st.q))[1] / DEG, 0, 0.5, "pitch after settling");
  // 0.6 m: above limit.sink_fps
  const ev2 = run(rig({ dh: 0.6 }), 4);
  assert.deepEqual(kinds(ev2), ["touchdown", "hard_landing"]);
  assert.ok(ev2[1].sink_fps > P.v("limit.sink_fps") && ev2[1].sink_fps < P.v("limit.sink_crash_fps"));
  // 1.5 m: faster than limit.sink_crash_fps, and the struts' loads pass gear.collapse_n
  const ev3 = run(rig({ dh: 1.5 }), 4);
  const k3 = kinds(ev3);
  assert.ok(k3.includes("crash:terrain"), k3.join());
  assert.ok(k3.includes("crash:gear_collapse"), k3.join());
  assert.ok(k3.includes("hard_landing"), k3.join());
});

test("rolling resistance: gear.mu_roll × g on paved and on grass", () => {
  const mr = P.v("gear.mu_roll");
  for (const [surf, mu] of [["paved", mr[0]], ["grass", mr[1]]]) {
    const r = rig({ ground: planeGround(0, surf), v_b: [10, 0, 0] });
    run(r, 1);
    const v1 = r.st.v[0];
    run(r, 4);
    const a = (v1 - r.st.v[0]) / 4;
    near(a / (mu * G0), 1, 0.03, `${surf} deceleration`);
  }
});

test("side force: Cα·slip at small slip, ramped below gear.v_ramp_ms, μ_peak·N sliding; a sideways slide stops in ≈ v²/(2 μ_peak g)", () => {
  const ca = P.v("gear.c_alpha"), mp = P.v("gear.mu_peak")[0], vr = P.v("gear.v_ramp_ms");
  const sumN = (L) => L.wheels.reduce((a, w) => a + w.load_n, 0);
  // rolling at 5 m/s with 0.2 m/s of side slip: the linear tyre (every wheel below its cap)
  let L = rig({ v_b: [5, 0.2, 0] }).loads({});
  near(L.F_b[1], -(ca[0] + 2 * ca[1]) * Math.atan2(0.2, 5), 1e-6, "linear tyre");
  // pure sideways at 0.2 m/s: below v_ramp the force grows from zero, μ_peak·N·|v|/v_ramp
  L = rig({ v_b: [0, 0.2, 0] }).loads({});
  near(L.F_b[1] / sumN(L), -mp * (0.2 / vr), 1e-9, "ramp");
  // sliding sideways at 2 m/s: μ_peak·N on every wheel
  const r = rig({ v_b: [0, 2, 0] });
  L = r.loads({});
  near(L.F_b[1] / sumN(L), -mp, 1e-9, "sliding");
  let maxD = 0;
  const p0 = r.st.p.slice();
  const ev = run(r, 5, {}, {}, (rr) => { maxD = Math.max(maxD, rr.st.p[0] - p0[0]); });
  assert.deepEqual(ev, []);
  near(maxD / (4 / (2 * mp * G0)), 1, 0.15, `stopping distance ${maxD} m`);
  assert.ok(Math.hypot(...r.st.v) < 1e-3, "at rest");
});

test("braking: the deceleration is Σ(μ_roll + μ_brake·brake)·N / m and never above (μ_brake + μ_roll)·g", () => {
  const mb = P.v("gear.mu_brake"), mr = P.v("gear.mu_roll")[0];
  const ctl = { brake_l: 1, brake_r: 1 };
  const r = rig({ v_b: [20, 0, 0] });
  run(r, 1, ctl);
  const v1 = r.st.v[0];
  let pred = 0, n = 0;
  run(r, 1, ctl, {}, (rr) => {
    const L = rr.loads(ctl);
    pred += (mr * L.wheels[0].load_n + (mr + mb) * (L.wheels[1].load_n + L.wheels[2].load_n)) / M.m;
    n++;
  });
  const a = v1 - r.st.v[0];
  near(a / (pred / n), 1, 0.03, "deceleration vs the wheel loads");
  assert.ok(a <= (mb + mr) * G0, `${a / G0} g`);
  assert.ok(a > 0.2 * G0, `${a / G0} g`);
  // brakes stop it and then it stays stopped
  const ev = run(r, 15, ctl);
  assert.deepEqual(ev, []);
  assert.ok(Math.hypot(...r.st.v) < 1e-4, "stopped");
  assert.deepEqual(r.loads(ctl).wheels.map((w) => w.anchored), [true, true, true]);
});

test("full pedal: the nose wheel at gear.steer_pedal_deg and a turn radius of wheelbase / tan(angle) ±10 %", () => {
  const r = rig({ v_b: [3, 0, 0] });
  const ctl = { rudder: 1 };
  const thrust = (rr) => ({ thrust_n: Math.max(0, 300 + 1500 * (3 - gsOf(rr))) });
  run(r, 15, ctl, thrust);
  const L = r.loads(ctl);
  near(L.nose_deg, P.v("gear.steer_pedal_deg"), 1e-9, "nose angle");
  // the main axle midpoint's speed over the yaw rate
  const mid = sub(mainMid(), M.cg_s);
  const vMid = add(r.st.v, [r.st.w[1] * mid[2] - r.st.w[2] * mid[1], r.st.w[2] * mid[0] - r.st.w[0] * mid[2], r.st.w[0] * mid[1] - r.st.w[1] * mid[0]]);
  const R0 = Math.hypot(vMid[0], vMid[1]) / Math.abs(r.st.w[2]);
  const Rk = P.v("gear.wheelbase") / Math.tan(P.v("gear.steer_pedal_deg") * DEG);
  near(R0 / Rk, 1, 0.1, `radius ${R0} m vs ${Rk} m`);
  assert.ok(r.st.w[2] > 0, "right pedal turns right");
  // the left pedal mirrors it
  const r2 = rig({ v_b: [3, 0, 0] });
  run(r2, 15, { rudder: -1 }, thrust);
  near(r2.loads({}).nose_deg, -P.v("gear.steer_pedal_deg"), 1e-9, "left");
  near(r2.st.w[2], -r.st.w[2], 1e-6, "mirrored yaw rate");
});

test("differential braking turns the nose wheel past the pedal range to gear.steer_brake_max_deg (the bungee yields)", () => {
  const max = P.v("gear.steer_brake_max_deg");
  // a slow taxi (1 m/s): with the calibrated gear.mu_brake (F10, ق101) a pivot on one wheel needs the speed low, as in a
  // real one; the full aircraft (rudder and slipstream too) is checked in tests/sim/fdm_calibration.test.mjs (plan row 20)
  for (const [rud, bl, br, s] of [[1, 0, 1, 1], [-1, 1, 0, -1]]) {
    const r = rig({ v_b: [1, 0, 0] });
    let ext = 0;
    run(r, 20, { rudder: rud, brake_l: bl, brake_r: br }, { thrust_n: 1000 }, (rr) => { ext = Math.max(ext, s * rr.loads({}).nose_deg); });
    assert.ok(ext >= max - 0.5 && ext <= max + 1e-9, `${s > 0 ? "right" : "left"}: ${ext}°`);
    assert.ok(s * r.st.w[2] > 0, "turns toward the braked side");
  }
});

test("steering only while the nose strut is loaded; liftoff after the debounce and a touchdown when it comes back", () => {
  const r = rig();
  const ctl = { rudder: 1 };
  assert.deepEqual(run(r, 1, ctl), []);
  near(r.loads(ctl).nose_deg, P.v("gear.steer_pedal_deg"), 1e-9, "steered on the ground");
  // lift it with an upward force of 1.15 W until the liftoff event
  const up = { F_ned: [0, 0, -1.15 * W] };
  let ev = [], tUnload = null;
  for (let i = 0; i < 240 && !ev.some((e) => e.kind === "liftoff"); i++) {
    ev.push(...r.step(H, ctl, up));
    if (tUnload === null && !r.loads(ctl).wow) tUnload = r.st.t;
  }
  assert.deepEqual(kinds(ev), ["liftoff"]);
  const lo = ev[0];
  assert.ok(tUnload !== null);
  near(lo.t, tUnload, 1e-9, "liftoff t = when the last wheel unloaded");
  near(r.st.t - lo.t, P.v("gear.wow_debounce_s"), H + 1e-9, "debounce");
  assert.ok(["nose", "main_l", "main_r"].includes(lo.wheel));
  const L = r.loads(ctl);
  assert.equal(L.wow, false);
  assert.ok(L.wheels.every((w) => !w.wow && w.load_n === 0 && !w.anchored));
  near(L.nose_deg, 0, 1e-9, "centred in the air");
  // let it come back down at 0.5 m/s (a vertical force holding that sink rate)
  const down = (rr) => ({ F_ned: [0, 0, -(W + M.m * 2 * (-0.5 - nedToW(mv(qToMat(rr.st.q), rr.st.v))[1]))] });
  ev = run(r, 6, ctl, down);
  assert.deepEqual(kinds(ev), ["touchdown"]);
  near(ev[0].sink_fps, 0.5 / FT, 0.3, "sink at touchdown");
  near(r.loads(ctl).nose_deg, P.v("gear.steer_pedal_deg"), 1e-9, "steered again");
});

test("chocks hold full-power thrust with full rudder; the aircraft cannot move", () => {
  // at engine.rpm_max, above the full-throttle static RPM, so more than the engine gives standing still (the calibrated
  // propeller of F10 gives about 1850 N at the static RPM, ق100)
  const T = ENGINE.propThrust(P.v("engine.rpm_max"), 0, air(ELEV).rho);
  assert.ok(T > 2000, `full-power static thrust ${T}`);
  const r = rig({ ground: GROUND, x: -60, z: 215 });
  const ctl = { chocks: true, rudder: 1 };
  run(r, 1, ctl);
  const p0 = r.st.p.slice(), a0 = r.save().gear.anchors;
  assert.ok(a0.slice(0, 3).every(Boolean));
  const ev = run(r, 30, ctl, { thrust_n: T });
  assert.deepEqual(ev, []);
  // the tyres stay on their anchors (the chocks), which do not move; the CG moves only as the aircraft pitches onto
  // the nose strut (the thrust and the ground's push form a nose-down couple) and the springs take the load
  assert.deepEqual(r.save().gear.anchors, a0);
  assert.ok(Math.hypot(r.st.p[0] - p0[0], r.st.p[2] - p0[2]) < 0.15, "held");
  assert.ok(Math.hypot(...r.st.v) < 1e-4 && Math.hypot(...r.st.w) < 1e-4, "at rest");
  const L = r.loads(ctl);
  assert.ok(L.wheels[0].load_n > P.v("gear.strut_k")[0] * P.v("gear.strut_ext_m")[0] * 1.5, "the nose strut carries the couple");
});

test("chocks hold a wheel that lifts off them: full thrust with the aircraft rocked onto its nose and its tail cannot walk it (ق92)", () => {
  const T = ENGINE.propThrust(P.v("engine.rpm_max"), 0, air(ELEV).rho);
  const r = rig({ ground: GROUND, x: -60, z: 215 });
  const ctl = { chocks: true };
  run(r, 1, ctl);
  const p0 = r.st.p.slice(), a0 = r.save().gear.anchors;
  // a pitching moment that rocks the aircraft onto its nose (−7°, the main wheels up) and back onto its tail (+5°, the nose
  // wheel up) every 2 s, as the elevator in the slipstream does in the FDM: a stiff spring to that attitude. Without the
  // hold the lifted wheels drop their anchors and the aircraft walks forward a step each cycle.
  const pitchM = (rr) => {
    const th = euler(qToMat(rr.st.q))[1], target = (Math.floor(rr.st.t / 2) % 2 ? 5 : -7) * DEG;
    return 120000 * (target - th) - 8000 * rr.st.w[1];
  };
  let lifted = { nose: false, main: false }, maxD = 0;
  const ev = run(r, 30, ctl, (rr) => ({ thrust_n: T, M_b: [0, pitchM(rr), 0] }), (rr) => {
    const L = rr.loads(ctl);
    if (L.wheels[0].load_n === 0) lifted.nose = true;
    if (L.wheels[1].load_n === 0 && L.wheels[2].load_n === 0) lifted.main = true;
    maxD = Math.max(maxD, Math.hypot(rr.st.p[0] - p0[0], rr.st.p[2] - p0[2]));
  });
  assert.ok(lifted.nose && lifted.main, `both ends lifted: ${JSON.stringify(lifted)}`);
  assert.deepEqual(ev, []);
  assert.deepEqual(r.save().gear.anchors, a0, "the anchors (the chocks) never moved");
  assert.ok(maxD < 0.25, `the CG moves only as the aircraft rocks (about 1 m above the ground, ±7°): ${maxD} m`);
  // engine off, no moment: back where it stood
  run(r, 5, ctl);
  assert.ok(Math.hypot(r.st.p[0] - p0[0], r.st.p[2] - p0[2]) < 0.002, "back on the chocks");
  // lifted clear of the chocks (above gear.chock_h_m), the anchors go at the next commit
  const g = createGear(P, C), hi = rig({ gear: g, ground: GROUND, x: -60, z: 215 });
  run(hi, 1, ctl);
  assert.ok(g.serialize().anchors.slice(0, 3).every(Boolean));
  hi.st.p[1] += P.v("gear.chock_h_m") + 0.02 + Math.max(...P.v("gear.strut_ext_m"));
  hi.st.v = [0, 0, 0]; hi.st.w = [0, 0, 0];
  assert.deepEqual(hi.loads(ctl).F_b.map((x) => Math.abs(x) < 1e-12), [true, true, true], "no force from the chocks up there");
  g.commit(hi.kin(), ctl, GROUND, H);
  assert.deepEqual(g.serialize().anchors.slice(0, 3), [null, null, null]);
});

// place the aircraft at an attitude with one contact 'pen' metres into a flat ground and commit once
function placed(contactId, att, pen, contacts = C, sink_ms = 0) {
  const g = createGear(P, contacts);
  const r = rig({ gear: g, ...att });
  // moving straight down at sink_ms (NED z): the body velocity Rᵀ·[0, 0, sink]
  if (sink_ms) { const R = qToMat(r.st.q); r.st.v = [0, 1, 2].map((i) => R[2][i] * sink_ms); }
  const c = contacts.find((x) => x.id === contactId);
  let s = c.pos_s;
  if (c.kind === "disk") {
    // the disk's lowest point: its circle's point nearest the ground
    const R = qToMat(r.st.q);
    let best = null;
    for (let k = 0; k < 720; k++) {
      const a = (k / 720) * 2 * Math.PI, p = add(s, [0, Math.cos(a) * c.radius, Math.sin(a) * c.radius]);
      const y = mv(R, sub(p, M.cg_s))[2];
      if (!best || y > best[0]) best = [y, p];
    }
    s = best[1];
  }
  r.st.p[1] -= pointW(r, s)[1] + pen;
  return { r, ev: g.commit(r.kin(), {}, planeGround(0), H), g };
}

test("crashes by attitude: propeller strike, tail strike (structural when it hits faster than limit.sink_fps), wingtip, nose-over, belly", () => {
  let o = placed("prop", { theta: -40 * DEG }, 0.01);
  assert.ok(o.ev.some((e) => e.kind === "crash" && e.cause === "prop_strike" && e.id === "prop"), JSON.stringify(o.ev));
  // the tail (crash "structural" in the contract's table): never a crash by touching or by its load, only by the speed it
  // hits the ground with (ق120). Resting on it, even pressed 3 cm (6000 N), is a strike; touching faster than
  // limit.sink_fps (the main gear's design descent velocity) breaks it, once
  assert.equal(C.find((c) => c.id === "tail").crash, "structural");
  o = placed("tail", { theta: 20 * DEG }, 0.002);
  assert.deepEqual(kinds(o.ev), ["tail_strike"]);
  o = placed("tail", { theta: 20 * DEG }, 0.01);
  assert.deepEqual(kinds(o.ev), ["tail_strike"]);
  near(o.ev[0].pitch_deg, 20, 1e-9, "pitch");
  near(o.r.loads({}).hard.find((h) => h.id === "tail").load_n, P.v("gear.hard_k") * 0.01, 1e-6, "tail load");
  // still touching, pressed 2 cm further (6000 N): no crash and no second strike (the old 3000 N load rule is gone)
  o.r.st.p[1] -= 0.02;
  assert.deepEqual(kinds(o.g.commit(o.r.kin(), {}, planeGround(0), H)), []);
  o = placed("tail", { theta: 20 * DEG }, 0.03);
  assert.deepEqual(kinds(o.ev), ["tail_strike"]);
  // moving down at the touch: just under the limit a strike with its sink speed, just over it a structural crash
  const lim = P.v("limit.sink_fps") * FT;
  o = placed("tail", { theta: 20 * DEG }, 0.002, C, 0.97 * lim);
  assert.deepEqual(kinds(o.ev), ["tail_strike"]);
  near(o.ev[0].sink_fps, 0.97 * P.v("limit.sink_fps"), 1e-9, "the strike's sink speed");
  o = placed("tail", { theta: 20 * DEG }, 0.002, C, 1.03 * lim);
  assert.deepEqual(kinds(o.ev), ["tail_strike", "crash:structural"]);
  assert.equal(o.ev[1].id, "tail");
  o = placed("wingtip_r", { phi: 30 * DEG }, 0.01);
  assert.ok(o.ev.some((e) => e.cause === "wingtip" && e.id === "wingtip_r"), JSON.stringify(o.ev));
  o = placed("wingtip_l", { phi: -30 * DEG }, 0.01);
  assert.ok(o.ev.some((e) => e.cause === "wingtip" && e.id === "wingtip_l"), JSON.stringify(o.ev));
  o = placed("fin_top", { phi: Math.PI }, 0.01);
  assert.ok(o.ev.some((e) => e.cause === "nose_over" && e.id === "fin_top"), JSON.stringify(o.ev));
  const belly = C.filter((c) => c.id === "belly");
  o = placed("belly", {}, 0.01, belly);
  assert.deepEqual(o.ev, [{ t: 0, kind: "crash", cause: "belly", id: "belly" }]);
  // an event fires once on entering its condition: the next commit in the same place adds nothing
  assert.deepEqual(o.g.commit(o.r.kin(), {}, planeGround(0), H), []);
});

test("runway excursion: a loaded wheel on the grass beside XSDR's runway above limit.excursion_kt", () => {
  const r = rig({ ground: GROUND, x: 200, z: 8, psi: 150 * DEG, v_b: [6, 0, 0] });
  let ev = [];
  for (let i = 0; i < 600 && !ev.length; i++) ev.push(...r.step(H, {}));
  assert.deepEqual(kinds(ev), ["runway_excursion"]);
  assert.ok(ev[0].gs_kt > P.v("limit.excursion_kt") && ev[0].gs_kt < 6 / KT + 0.1, `${ev[0].gs_kt}`);
  assert.ok(r.loads({}).wheels.some((w) => w.surf === "grass"));
  // slow on the grass: no event
  const r2 = rig({ ground: GROUND, x: 200, z: 30, v_b: [1, 0, 0] });
  assert.deepEqual(run(r2, 2), []);
});

test("serialize mid-way and restore: the continuation is bit-identical, through JSON", () => {
  const ctl = { rudder: 0.6, brake_l: 0.3 };
  const a = rig({ v_b: [8, 0, 0], dh: 0.05 });
  run(a, 2, ctl, { thrust_n: 400 });
  const snap = a.save();
  const tail1 = run(a, 3, ctl, { thrust_n: 400 });
  const b = rig({ v_b: [0, 0, 0] });
  b.load(JSON.parse(JSON.stringify(snap)));
  const tail2 = run(b, 3, ctl, { thrust_n: 400 });
  assert.deepEqual(tail2, tail1);
  assert.deepEqual(b.st, a.st);
  assert.deepEqual(b.save(), a.save());
  // a different version is refused; reset gives the fresh state
  const g = createGear(P, C);
  assert.throws(() => g.restore({ ...snap.gear, v: 2 }), /version/);
  g.restore(snap.gear);
  assert.deepEqual(g.serialize(), snap.gear);
  g.reset();
  assert.deepEqual(g.serialize(), createGear(P, C).serialize());
});

test("loads() is pure: the same answer twice and the state unchanged", () => {
  const r = rig({ v_b: [5, 0.3, 0], dh: -0.02 });
  run(r, 0.5, { rudder: 0.4 });
  const before = JSON.stringify(r.save());
  const L1 = r.loads({ rudder: 0.4, brake_r: 1 }), L2 = r.loads({ rudder: 0.4, brake_r: 1 });
  assert.deepEqual(L2, L1);
  assert.equal(JSON.stringify(r.save()), before);
  assert.deepEqual(Object.keys(L1), ["F_b", "M_b", "wheels", "hard", "wow", "nose_deg"]);
  assert.deepEqual(Object.keys(L1.wheels[0]), ["id", "load_n", "comp_m", "wow", "slip_rad", "v_roll_ms", "surf", "anchored"]);
  // high above the ground nothing touches and the ground is not asked
  const g = createGear(P, C);
  const k = { ...r.kin(), agl_m: 500, pos_w: [0, 500, 0] };
  const L = g.loads(k, {}, { at() { throw new Error("asked"); } });
  assert.deepEqual(L.F_b, [0, 0, 0]);
  assert.equal(L.wow, false);
});

test("slopes: the parking brake holds on 1°, rolling resistance holds on 0.5°, unbraked it rolls back on 3°", () => {
  const moved = (slope, ctl) => {
    const r = rig({ ground: planeGround(0, "paved", slope), theta: slope * DEG });
    run(r, 3, ctl);
    const p0 = r.st.p.slice();
    const ev = run(r, 20, ctl);
    return { d: Math.hypot(r.st.p[0] - p0[0], r.st.p[2] - p0[2]), back: r.st.p[2] - p0[2], ev };
  };
  let m = moved(1, { park: "SET" });
  assert.ok(m.d < 0.005, `1° parked: ${m.d}`);
  assert.deepEqual(m.ev, []);
  m = moved(0.5, {});
  assert.ok(m.d < 0.005, `0.5° unbraked: ${m.d}`);
  m = moved(3, {});
  assert.ok(m.back > 10, `3° unbraked rolls back (south): ${m.back}`);
});
