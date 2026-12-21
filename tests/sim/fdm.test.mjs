// node --test tests/sim/ : sim/fdm.js, the 6-DOF rigid body of the Cessna 172S (classic RK4 at 1/120 s with every load
// re-evaluated at each stage), its limits and events, the env and sensor views, setState / serialize / restore
// (docs/flight-contract.md «sim/fdm.js (F7)», ق90–ق92).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createFdm } from "../../sim/fdm.js";
import { createAirframe, massProps } from "../../sim/airframe.js";
import { createGear } from "../../sim/gear.js";
import { createNav } from "../../sim/nav.js";
import { createGround } from "../../sim/ground.js";
import { createEngine } from "../../sim/engine.js";
import { createAirdata } from "../../sim/airdata.js";
import { createSystems } from "../../sim/systems.js";
import { createRng } from "../../sim/rng.js";
import { qToMat } from "../../sim/vec.js";
import { air, G0, FT, KT, DEG } from "../../sim/atmosphere.js";
import { contactsFromRows, massFromRows } from "./lib/gear_rig.mjs";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const P = makeParams(JSON.parse(fs.readFileSync(ROOT + "data/c172s-training-values.json", "utf8")));
const WORLD = JSON.parse(fs.readFileSync(ROOT + "data/world.json", "utf8"));
const GROUND = createGround(WORLD, createNav(WORLD));
const AF = createAirframe(P);
const ENGINE = createEngine(P);
const H = 1 / 120;
const XSDR = WORLD.airports.find((a) => a.ident === "XSDR");
const ELEV = XSDR.elev_ft * FT;
const RAMP = { x_m: XSDR.parking[0].pos[0], z_m: XSDR.parking[0].pos[1], hdg_deg: XSDR.parking[0].hdg, onGround: true };
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (±${tol})`);
const mk = (o = {}) => createFdm(P, { af: AF, ground: GROUND, world: WORLD, ...o });
const run = (f, sec, inp = {}, each) => {
  const ev = [];
  const n = Math.round(sec / H);
  for (let i = 0; i < n; i++) {
    f.step(H, typeof inp === "function" ? inp(f) : inp);
    ev.push(...f.events());
    if (each && each(f, ev) === true) break;
  }
  return ev;
};
const hz = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const mvec = (M, v) => [0, 1, 2].map((i) => M[i][0] * v[0] + M[i][1] * v[1] + M[i][2] * v[2]);
const allFinite = (o) => JSON.stringify(o, (k, v) => { if (typeof v === "number" && !Number.isFinite(v)) throw new Error(`${k} = ${v}`); return v; }) !== undefined;
// the propeller's thrust and torque at this RPM and true airspeed (standing still: staticEng); FULL_RPM: the engine model's
// full-throttle static RPM
const engAt = (rpm, tas) => { const rho = air(ELEV).rho; return { thrust_n: ENGINE.propThrust(rpm, tas, rho), torque_nm: ENGINE.propTorque(rpm, tas, rho), rpm }; };
const staticEng = (rpm) => engAt(rpm, 0);
const FULL_RPM = ENGINE.steadyRpm({ throttle: 1, mixture: 1, mags: "BOTH", rho: air(ELEV).rho, tas_ms: 0 });

test("the module is pure: no DOM, three.js, JSON import, time or Math.random; it imports only the sim modules it drives", () => {
  const code = fs.readFileSync(ROOT + "sim/fdm.js", "utf8");
  for (const bad of ["Math.random", "Date.now", "performance.", "document.", "window.", "THREE", "require(", "fetch(", ".json\""]) assert.ok(!code.includes(bad), bad);
  const imports = [...code.matchAll(/^import .* from "(.*)";$/gm)].map((m) => m[1]).sort();
  assert.deepEqual(imports, ["./aero.js", "./airframe.js", "./atmosphere.js", "./gear.js", "./vec.js", "./wind.js"]);
});

test("the lanes agree: airframe's contacts are the contract's table, massProps is the gear rig's mass, the gear takes them", () => {
  const R = contactsFromRows(P);
  assert.deepEqual(AF.contacts.map((c) => c.id), R.map((c) => c.id));
  for (const r of R) {
    const a = AF.contacts.find((c) => c.id === r.id);
    for (const k of new Set([...Object.keys(a), ...Object.keys(r)])) {
      // airframe writes null for an absent field, the rig leaves it out: the same thing to the gear
      const av = a[k] ?? null, rv = r[k] ?? null;
      if (Array.isArray(av)) av.forEach((x, i) => near(x, rv[i], 1e-12, `${r.id}.${k}[${i}]`));
      else assert.equal(av, rv, `${r.id}.${k}`);
    }
  }
  for (const [load, fuel] of [[undefined, undefined], [{ front_lb: [200, 150], rear_lb: 170, bag_lb: [50, 20] }, { l_gal: 10, r_gal: 20 }]]) {
    const a = massProps(AF, P, load, fuel), b = massFromRows(P, load, fuel);
    near(a.m, b.m, 1e-9, "mass"); near(a.cg_in, b.cg_in, 1e-9, "cg_in");
    a.cg_s.forEach((x, i) => near(x, b.cg_s[i], 1e-12, `cg_s[${i}]`));
    // the inertia: airframe's lumped masses; the rig's is the radius-of-gyration estimate they are checked against (±30 %)
    [0, 1, 2].forEach((i) => near(a.I[i][i], b.I[i], 0.3 * b.I[i], `I[${i}][${i}]`));
  }
  // the gear made from airframe's list in the fdm is the gear of the rig's list
  assert.deepEqual(createGear(P, AF.contacts).contacts, createGear(P, R).contacts);
});

test("free fall and a ballistic arc (aero and gear off) match the closed form; the attitude does not move", () => {
  const f = mk({ aero: false, gear: false, state: { x_m: 0, z_m: -3000, msl_m: 3000, hdg_deg: 0 } });
  run(f, 10);
  const k = f.kin();
  near(k.pos_w[1], 3000 - 0.5 * G0 * 100, 1e-8, "fallen height");
  near(k.v_b[2], G0 * 10, 1e-10, "sink speed");
  near(f.sens().vs_ms, -G0 * 10, 1e-10, "vs");
  assert.deepEqual(k.q, [1, 0, 0, 0]);
  near(f.sens().nz, 0, 1e-12, "weightless");
  // thrown east at 50 m/s and up at 20 m/s
  const b = mk({ aero: false, gear: false, state: { x_m: 1000, z_m: -3000, msl_m: 2000, hdg_deg: 90, v_b: [50, 0, -20] } });
  const q0 = b.kin().q;
  run(b, 6);
  const p = b.kin().pos_w;
  near(p[0], 1000 + 50 * 6, 1e-8, "east");
  near(p[1], 2000 + 20 * 6 - 0.5 * G0 * 36, 1e-8, "height");
  near(p[2], -3000, 1e-8, "north-south");
  assert.deepEqual(b.kin().q, q0);
  near(b.env().gs_kt, 50 / KT, 1e-9, "ground speed");
  near(b.env().trk_deg, 90, 1e-9, "track");
});

test("a torque-free spin keeps its angular momentum (in NED) and its rotational energy for 60 s", () => {
  const mp = massProps(AF, P);
  const w0 = [1.2, -0.7, 2.0];
  // thrown straight up so it comes back to the same height after 60 s (the air model stays inside its range)
  const f = mk({ aero: false, gear: false, state: { x_m: 0, z_m: -3000, msl_m: 5000, hdg_deg: 0, v_b: [0, 0, -G0 * 30], w_b: w0 } });
  const Hn = (k) => mvec(qToMat(k.q), mvec(mp.I, k.w_b));
  const E = (k) => 0.5 * k.w_b.reduce((s, w, i) => s + w * mvec(mp.I, k.w_b)[i], 0);
  const h0 = Hn(f.kin()), e0 = E(f.kin()), hl = Math.hypot(...h0);
  let maxH = 0, maxE = 0;
  run(f, 60, {}, (ff) => {
    const k = ff.kin(), h = Hn(k);
    maxH = Math.max(maxH, Math.hypot(h[0] - h0[0], h[1] - h0[1], h[2] - h0[2]) / hl);
    maxE = Math.max(maxE, Math.abs(E(k) - e0) / e0);
  });
  assert.ok(maxH < 1e-7, `|ΔH|/|H| = ${maxH}`);
  assert.ok(maxE < 1e-7, `ΔE/E = ${maxE}`);
  near(Math.hypot(...f.kin().q), 1, 1e-15, "unit quaternion");
  near(f.kin().pos_w[1], 5000, 1e-5, "back at the start height (the fall is in tumbling body axes)");
  // the spin really tumbles (not a trivial rotation about a principal axis)
  assert.ok(Math.abs(f.kin().w_b[0] - w0[0]) > 0.1);
});

test("the static pose on the ramp: level, the weight on the three tyres, agl_ft 0, msl_ft the CG height", () => {
  const f = mk({ state: RAMP });
  run(f, 10, { ctl: { park: true } });
  const s = f.sens(), e = f.env(), d = f.detail();
  assert.ok(Math.abs(s.pitch_deg) < 0.5 && Math.abs(s.roll_deg) < 0.05, `pitch ${s.pitch_deg} roll ${s.roll_deg} (the contract's ±0.5°)`);
  near(Math.abs(((s.hdg_deg + 180) % 360) - 180), 0, 0.05, "heading (north)");
  near(e.agl_ft, 0, 0.05, "agl_ft (the static pose's ground plane)");
  near(e.msl_ft, (ELEV - d.mass.cg_s[2]) / FT, 0.2, "msl_ft = the CG's height (the S frame's z is down)");
  near(e.alt_ft, air(f.kin().pos_w[1]).palt_ft, 1e-9, "alt_ft = the pressure altitude");
  const N = d.gear.wheels.reduce((sum, w) => sum + w.load_n, 0);
  near(N, d.mass.m * G0, 0.005 * d.mass.m * G0, "the wheels carry the weight");
  assert.ok(d.gear.wheels.every((w) => w.anchored), "anchored");
  assert.equal(e.onGround, true);
  assert.equal(e.crashed, false);
  near(e.kcas, 0, 1e-9, "no airspeed in calm air");
});

test("setState({ onGround: true }) after a banked, nose-high flight is the static pose: level, quiet, no crash (review R2)", () => {
  const f = mk({ state: { x_m: 0, z_m: -3000, msl_m: 1500, hdg_deg: 90, pitch_deg: 25, roll_deg: 40, v_b: [50, 0, 0] } });
  run(f, 0.5);
  assert.ok(f.sens().pitch_deg > 20 && f.sens().roll_deg > 35, "flying nose high and banked");
  f.setState(RAMP);
  const s0 = f.sens();
  near(s0.pitch_deg, 0, 1e-9, "pitch at once");
  near(s0.roll_deg, 0, 1e-9, "roll at once");
  near(((s0.hdg_deg - RAMP.hdg_deg + 540) % 360) - 180, 0, 1e-9, "the partial's heading");
  const ev = run(f, 3, { ctl: { park: true } });
  assert.deepEqual(ev, [], "no crash, no tail strike");
  assert.equal(f.crashed, null);
  assert.ok(Math.abs(f.sens().pitch_deg) < 0.5 && Math.abs(f.sens().roll_deg) < 0.05, `${f.sens().pitch_deg} ${f.sens().roll_deg}`);
  // a partial that gives the attitude keeps it; without onGround the old attitude stays
  f.setState({ ...RAMP, roll_deg: 1.5, pitch_deg: 0.5 });
  near(f.sens().roll_deg, 1.5, 1e-9, "a given roll");
  near(f.sens().pitch_deg, 0.5, 1e-9, "a given pitch");
  f.setState({ x_m: 0, z_m: -3000, msl_m: 1500 });
  near(f.sens().roll_deg, 1.5, 1e-9, "a teleport in the air keeps the attitude");
});

test("parked 600 s with the parking brake SET: drift under 1 mm, no jitter, no events", () => {
  const f = mk({ state: RAMP });
  const ev = run(f, 10, { ctl: { park: true } });
  const p0 = f.kin().pos_w, q0 = f.kin().q;
  let maxV = 0, maxW = 0;
  ev.push(...run(f, 590, {}, (ff) => {
    const k = ff.kin();
    maxV = Math.max(maxV, Math.hypot(...k.v_b));
    maxW = Math.max(maxW, Math.hypot(...k.w_b));
  }));
  const p = f.kin().pos_w;
  assert.deepEqual(ev, []);
  assert.ok(Math.hypot(p[0] - p0[0], p[1] - p0[1], p[2] - p0[2]) < 1e-3, `drift ${Math.hypot(p[0] - p0[0], p[1] - p0[1], p[2] - p0[2])} m`);
  assert.ok(maxV < 1e-5 && maxW < 1e-5, `jitter v ${maxV} m/s, w ${maxW} rad/s`);
  near(f.kin().q.reduce((s, x, i) => s + x * q0[i], 0), 1, 1e-10, "attitude");
  near(f.t, 600, 1e-9, "time");
});

test("on the chocks, full power and every control rocked fore and aft cannot move it; without them it rolls away", (t) => {
  const f = mk({ state: RAMP });
  run(f, 5, { ctl: { park: false } });
  f.setChocks(true);
  run(f, 1);
  const p0 = f.kin().pos_w, a0 = f.gear.serialize().anchors;
  assert.ok(a0.slice(0, 3).every(Boolean), "every wheel on its chocks");
  const eng = staticEng(FULL_RPM);
  let maxD = 0, minMain = Infinity, minNose = Infinity;
  const ev = run(f, 30, (ff) => {
    const s = Math.floor(ff.t / 2) % 2 ? 1 : -1;
    return { ctl: { elevator: s, aileron: -s, rudder: s, brake_l: 0, brake_r: 0, park: false }, eng };
  }, (ff) => {
    maxD = Math.max(maxD, hz(ff.kin().pos_w, p0));
    const w = ff.detail().gear.wheels;
    minMain = Math.min(minMain, w[1].load_n + w[2].load_n);
    minNose = Math.min(minNose, w[0].load_n);
  });
  assert.deepEqual(ev, []);
  // whether a wheel unloads here is the rocking's transient (statically the mains stay loaded: the weight's moment about the
  // nose wheel is about twice the thrust's and the elevator's), so it is printed, not asserted (review R9); the lifted
  // wheel the chocks must hold is driven by an explicit moment in tests/sim/gear.test.mjs (ق92)
  t.diagnostic(`on the chocks, rocking at full power: the least load on the mains ${minMain.toFixed(0)} N, on the nose ${minNose.toFixed(0)} N`);
  assert.deepEqual(f.gear.serialize().anchors, a0, "the chocks never moved");
  assert.ok(maxD < 0.25, `the CG moves only as the aircraft rocks: ${maxD} m`);
  run(f, 5, { ctl: { elevator: 0, aileron: 0, rudder: 0 }, eng: { thrust_n: 0, torque_nm: 0, rpm: 0 } });
  assert.ok(hz(f.kin().pos_w, p0) < 0.005, `back on the chocks: ${hz(f.kin().pos_w, p0)} m`);
  assert.equal(f.chocks, true);
  // chocks away, brakes off, the same power: it moves
  f.setChocks(false);
  const p1 = f.kin().pos_w;
  run(f, 10, { eng });
  assert.ok(hz(f.kin().pos_w, p1) > 5, `rolled ${hz(f.kin().pos_w, p1)} m`);
});

test("the parking brake holds the run-up power (engine.runup_rpm) with the propeller's slipstream on the tail", () => {
  const f = mk({ state: RAMP });
  run(f, 2, { ctl: { park: true } });
  const p0 = f.kin().pos_w;
  const ev = run(f, 20, { eng: staticEng(P.v("engine.runup_rpm")), ctl: { elevator: 1 } });
  assert.deepEqual(ev, []);
  assert.ok(hz(f.kin().pos_w, p0) < 0.05, `held: ${hz(f.kin().pos_w, p0)} m`);
});

// a flight with wind, turbulence and gusts that crosses the ground and the air: the takeoff roll on runway 27 with the
// pedals on the centreline, the rotation at 55 KCAS to 7°, the climb, and a turn to 300° (a few feedback lines from the
// fdm's own sensors, so the inputs too are part of what must repeat)
const clamp1 = (x) => Math.max(-1, Math.min(1, x));
function flightPlan(f) {
  const s = f.sens(), hdgErr = (((f.t > 22 ? 300 : 270) - s.hdg_deg + 540) % 360) - 180;
  const phiT = s.onGround ? 0 : Math.max(-20, Math.min(20, 2 * hdgErr));
  return {
    ctl: {
      park: false, flaps_deg: 10,
      elevator: s.kcas < 50 ? 0 : clamp1(0.08 * ((s.kcas < 55 ? 0 : 7) - s.pitch_deg) - s.w_b[1]),
      aileron: s.onGround ? 0 : clamp1(0.04 * (phiT - s.roll_deg) - 0.3 * s.w_b[0]),
      rudder: clamp1(0.1 * hdgErr - s.w_b[2]),
    },
    // the thrust at the airspeed (F10: the calibrated propeller's thrust grows with speed at low J, ق100)
    eng: engAt(FULL_RPM, s.tas_ms),
  };
}
const RWY27 = { x_m: XSDR.runways[0].ends[1].thr[0] - 30, z_m: XSDR.runways[0].ends[1].thr[1], hdg_deg: 270, onGround: true };

test("determinism: the same seed gives the same bits, a restore half-way gives the same end, another seed differs", () => {
  const go = (seed, split) => {
    const f = mk({ seed, state: RWY27 });
    f.wind.set({ dir_deg: 240, kt: 12, gust_kt: 8, turb: 2 });
    const ev = run(f, split ?? 30, flightPlan);
    if (split == null) return { s: f.serialize(), sens: f.sens(), env: f.env(), ev };
    const mid = JSON.parse(JSON.stringify(f.serialize()));
    // a fresh fdm made with another seed: the restore brings the turbulence generator's state back
    const g = mk({ seed: 999, state: { x_m: 5000, z_m: 5000, msl_m: 2000 } });
    g.restore(mid);
    const ev2 = run(g, 30 - split, flightPlan);
    return { s: g.serialize(), sens: g.sens(), env: g.env(), ev: [...ev, ...ev2] };
  };
  const a = go(7), b = go(7), c = go(7, 13.5), d = go(8);
  assert.ok(a.ev.some((e) => e.kind === "liftoff"), "it flew");
  assert.ok(a.env.msl_ft > XSDR.elev_ft + 50, `climbing: ${a.env.msl_ft}`);
  assert.deepEqual(b.s, a.s);
  assert.deepEqual(c.s, a.s);
  assert.deepEqual(c.sens, a.sens);
  assert.deepEqual(c.env, a.env);
  assert.deepEqual(c.ev, a.ev);
  assert.notDeepEqual(d.s.pos_w, a.s.pos_w);
  // serialize is plain JSON
  assert.deepEqual(JSON.parse(JSON.stringify(a.s)), a.s);
  assert.throws(() => mk().restore({ ...a.s, v: 2 }), /version/);
});

test("no NaN from rest to 90 m/s in every direction, attitude and rate, in the air and on the runway", () => {
  const rng = createRng(4242);
  const r = (lo, hi) => lo + (hi - lo) * rng.next();
  let n = 0;
  for (let V = 0; V <= 90; V += 10) {
    for (let k = 0; k < 6; k++) {
      const dir = [r(-1, 1), r(-1, 1), r(-1, 1)], l = Math.hypot(...dir) || 1;
      const ground = k === 5 && V <= 40;
      const f = mk({ seed: 1 + n, state: ground ? { ...RWY27, v_b: [V, 0, 0] } : {
        x_m: 0, z_m: -4000, msl_m: 1500, hdg_deg: r(0, 360), pitch_deg: r(-80, 80), roll_deg: r(-180, 180),
        v_b: dir.map((x) => (x / l) * V), w_b: [r(-2, 2), r(-2, 2), r(-2, 2)],
      } });
      f.wind.set({ dir_deg: r(0, 360), kt: r(0, 25), turb: k % 4 });
      const ctl = { elevator: r(-1, 1), aileron: r(-1, 1), rudder: r(-1, 1), flaps_deg: k % 2 ? 30 : 0, trim: r(-1, 1) };
      run(f, 2, { ctl, eng: staticEng(r(0, P.v("engine.rpm_max"))) });
      allFinite([f.kin(), f.sens(), f.env(), f.detail(), f.deriv({})]);
      n++;
    }
  }
  assert.equal(n, 60);
});

test("events: a touchdown on runway 27 says where the aircraft is (its CG past the threshold and off the centreline) and how fast", () => {
  const thr = XSDR.runways[0].ends[1].thr;   // 27: landing west from the east end
  const td0 = (state, ctl) => {
    const f = mk({ state });
    let cg = null;
    const ev = run(f, 5, { ctl, eng: { thrust_n: 0 } }, (ff, e) => { if (e.some((x) => x.kind === "touchdown")) { cg = ff.kin().pos_w; return true; } });
    return { f, td: ev.find((e) => e.kind === "touchdown"), ev, cg };
  };
  const { f, td, ev, cg } = td0({ x_m: thr[0] - 350, z_m: thr[1] + 1.5, msl_m: ELEV + 2.2, hdg_deg: 270, pitch_deg: 5, v_b: [30, 0, 0.5] }, { flaps_deg: 30 });
  assert.ok(td, JSON.stringify(ev));
  assert.equal(td.airport, "XSDR");
  assert.equal(td.rwy, "27");
  // the place is the CG's at the step of the touchdown; x_m, z_m stay the touching wheel's contact patch (gear's)
  near(td.x_from_thr_m, thr[0] - cg[0], 1e-9, "distance past the threshold");
  near(td.cl_dev_m, -(cg[2] - thr[1]), 1e-9, "centreline (+ right: north of it on 27)");
  assert.ok(td.cl_dev_m < 0 && td.cl_dev_m > -2, `south of the centreline is left on 27: ${td.cl_dev_m}`);
  assert.ok(td.kias > 30 && td.kias < 70, `kias ${td.kias}`);
  assert.equal(f.detail().flags.inAir, false);
  // banked 3° right with the CG on the centreline: the right main touches first, about half the track right of the CG; the
  // aircraft is still near the centreline (review R1: the wheel's patch read 1.4 m off for a 0.1 m landing)
  const half = Math.abs(AF.contacts.find((c) => c.id === "main_r").pos_s[1]);
  const static_h = mk({ state: { x_m: thr[0] - 350, z_m: thr[1], hdg_deg: 270, onGround: true } }).kin().pos_w[1];
  // (pitch 5° − 2.68°: the same wing angle as before the wing's incidence moved up 2.68° in ق119)
  const b = td0({ x_m: thr[0] - 350, z_m: thr[1], msl_m: static_h + 0.3, hdg_deg: 270, pitch_deg: 2.32, roll_deg: 3, v_b: [28, 0, 0.8] }, { flaps_deg: 30, elevator: 0.2 });
  assert.ok(b.td && b.td.wheel === "main_r", JSON.stringify(b.ev));
  near(b.td.cl_dev_m, -(b.cg[2] - thr[1]), 1e-9, "the CG's offset");
  assert.ok(Math.abs(b.td.cl_dev_m) < 0.6, `near the centreline: ${b.td.cl_dev_m} m`);
  near(-(b.td.z_m - thr[1]) - b.td.cl_dev_m, half, 0.3, "the wheel's patch is about half the track right of the CG");
});

test("events: the stall horn on and off, the stall of both wings; teleports are not transitions", () => {
  const f = mk({ state: { x_m: 0, z_m: -3000, msl_m: 1500, hdg_deg: 90, v_b: [32, 0, 2] } });
  // (a pull of 0.5, 0.7 before ق119: with the wing's incidence 2.68° higher, 0.7 stalls deeper and the left wing stalls
  // again in the recovery, a second stall event this test is not about)
  const ev = run(f, 15, (ff) => ({ ctl: { elevator: ff.t < 4 ? 0.5 : -0.4 }, eng: { thrust_n: 600 } }),
    (ff, e) => e.some((x) => x.kind === "stall_horn" && x.on === false));
  const k = ev.map((e) => `${e.kind}${e.on === true ? ":on" : e.on === false ? ":off" : ""}${e.side ? ":" + e.side : ""}`);
  assert.deepEqual(k, ["stall_horn:on", "stall:both", "stall_horn:off"]);
  assert.ok(ev[0].t < ev[1].t, "the horn sounds before the break");
  // set straight into a stalled, horn-blowing state, or past Vne: the flags follow quietly, no event
  f.setState({ v_b: [24, 0, 6], pitch_deg: 12 });
  run(f, H);
  assert.deepEqual(f.events(), []);
  assert.equal(f.detail().flags.horn, true);
  f.setState({ v_b: [95, 0, 0], pitch_deg: 0 });
  f.step(H, { ctl: { elevator: 0 } });
  assert.deepEqual(f.events(), []);
  assert.equal(f.detail().flags.overspeed, true);
});

test("events: overspeed past Vne (in KIAS through the calibration) and flaps out above their speed", () => {
  const f = mk({ state: { x_m: 0, z_m: -3000, msl_m: 1500, hdg_deg: 90, pitch_deg: -10, v_b: [85, 0, 0] } });
  assert.ok(f.env().kcas < P.v("spd.vne") - 5);
  // (elevator −0.25, −0.15 before ق119: the wing's incidence 2.68° higher lifts more at the same pitch, and −0.15 pulled
  // out of the dive short of Vne)
  const ev = run(f, 15, { ctl: { elevator: -0.25 }, eng: { thrust_n: 1200 } }, (ff, e) => e.some((x) => x.kind === "overspeed"));
  const o = ev.find((e) => e.kind === "overspeed");
  assert.ok(o, JSON.stringify(ev));
  near(o.kias, P.v("spd.vne"), 0.5, "at Vne");
  const g = mk({ state: { x_m: 0, z_m: -3000, msl_m: 1500, hdg_deg: 90, v_b: [60, 0, 2] } });
  g.step(H, {});
  assert.deepEqual(g.events(), []);
  g.step(H, { ctl: { flaps_deg: 30 } });
  const fo = g.events().find((e) => e.kind === "flap_overspeed");
  assert.ok(fo && fo.flaps_deg === 30 && fo.kias > P.v("spd.vfe_full"), JSON.stringify(fo));
});

test("events: over_g past the IM limit, a structural crash past 1.5 times it; the crash freezes the aircraft", () => {
  const f = mk({ state: { x_m: 0, z_m: -3000, msl_m: 1500, hdg_deg: 90, v_b: [60, 0, 2] } });
  const ev = run(f, 2, { ctl: { elevator: 0.6 } });
  const og = ev.find((e) => e.kind === "over_g");
  assert.ok(og && og.limit === P.v("load.pos_flaps_up") && og.nz > og.limit, JSON.stringify(ev));
  assert.equal(f.crashed, null, "4 g is not a breakup");
  const g = mk({ state: { x_m: 0, z_m: -3000, msl_m: 1500, hdg_deg: 90, v_b: [75, 0, 2] } });
  const ev2 = run(g, 2, { ctl: { elevator: 1 } }, (gg) => !!gg.crashed);
  const cr = ev2.find((e) => e.kind === "crash");
  assert.ok(cr && cr.cause === "structural" && cr.nz > P.v("limit.ultimate_factor") * P.v("load.pos_flaps_up"), JSON.stringify(ev2));
  assert.deepEqual(g.crashed, { cause: "structural", t: cr.t, id: null });
  const p = g.kin().pos_w, t = g.t;
  run(g, 1, { ctl: { elevator: -1 }, eng: { thrust_n: 2000 } });
  assert.deepEqual(g.kin().pos_w, p, "frozen");
  assert.deepEqual([g.kin().v_b, g.kin().w_b], [[0, 0, 0], [0, 0, 0]]);
  near(g.t, t + 1, 1e-9, "the time goes on");
  assert.equal(g.env().crashed, true);
  assert.ok(g.env().impact_g > 10, `impact_g ${g.env().impact_g}`);
  // a new pose (the reset of the loop) clears the crash
  g.setState(RAMP);
  assert.equal(g.crashed, null);
  assert.equal(g.env().impact_g, 0);
});

test("events: flying into the ground crashes (terrain) and freezes; the world's edge warns once", () => {
  const f = mk({ state: { x_m: 300, z_m: 0, msl_m: ELEV + 4, hdg_deg: 270, pitch_deg: -15, v_b: [40, 0, 0] } });
  const ev = run(f, 3, {}, (ff) => !!ff.crashed);
  assert.ok(ev.some((e) => e.kind === "crash" && e.cause === "terrain"), JSON.stringify(ev));
  assert.equal(f.crashed.cause, ev.find((e) => e.kind === "crash").cause, "the first crash is the one kept");
  assert.ok(f.env().impact_g > 10);
  const p = f.kin().pos_w;
  run(f, 0.5);
  assert.deepEqual(f.kin().pos_w, p);
  const b = mk({ state: { x_m: WORLD.bounds.x[1] - 30, z_m: 0, msl_m: 1000, hdg_deg: 90, v_b: [60, 0, 0] } });
  const ev2 = run(b, 2);
  assert.deepEqual(ev2.map((e) => e.kind), ["bounds"]);
  assert.ok(ev2[0].x_m > WORLD.bounds.x[1]);
  assert.equal(b.crashed, null, "a warning, never a crash");
});

test("env feeds the systems, sens feeds the air data; env's heights and pressure altitude with a QNH", () => {
  const f = mk({ state: RAMP, wx: { qnh_hpa: 1003 } });
  run(f, 2, { ctl: { park: true } });
  const e = f.env();
  for (const k of ["t", "x_m", "z_m", "msl_ft", "agl_ft", "alt_ft", "palt_ft", "tas_ms", "tas_kt", "gs_kt", "vs_fpm", "kcas", "hdg_deg", "trk_deg",
    "pitch_deg", "roll_deg", "rho", "oat_c", "onGround", "wind_dir", "wind_kt", "g_load", "impact_g", "crashed", "crash_cause"]) assert.ok(k in e, k);
  assert.equal(e.crash_cause, null, "no crash: no cause (ق97)");
  assert.equal("ias_kt" in e, false, "the indicated airspeed comes from the air data (ق90)");
  // 10 hPa below standard: the pressure altitude is about 270 ft above the true height
  near(e.alt_ft - e.msl_ft, 10 * 27.3, 15, "alt_ft − msl_ft at QNH 1003");
  near(e.g_load, 1, 0.01, "1 g standing");
  const sys = createSystems(P, { controls: JSON.parse(fs.readFileSync(ROOT + "data/cockpit-controls.json", "utf8")), variant: "2017-2022", seed: 1, start: "cold" });
  const out = sys.step(H, e);
  assert.ok(out && out.ctl && typeof out.ctl.elevator === "number");
  const ad = createAirdata(P);
  const a = ad.step(H, f.sens(), {});
  near(a.adc.palt_ft, e.alt_ft, 1, "the air data's pressure altitude");
  near(a.adc.oat_c, e.oat_c, 1e-9, "the outside air temperature");
  // in flight the views agree with each other
  const g = mk({ state: { x_m: 0, z_m: -3000, msl_m: 1500, hdg_deg: 45, pitch_deg: 3, v_b: [55, 0, 1] } });
  g.wind.set({ dir_deg: 270, kt: 15 });
  run(g, 1, { eng: { thrust_n: 1500 } });
  const s = g.sens(), v = g.env();
  near(v.tas_kt * KT, s.tas_ms, 1e-12, "tas");
  near(v.kcas, s.kcas, 1e-12, "kcas");
  near(v.vs_fpm, (s.vs_ms / FT) * 60, 1e-9, "vs");
  near(v.wind_kt, 15 * Math.pow(Math.min(g.kin().agl_m, P.v("wind.bl_top_ft") * FT) / P.v("wind.ref_h_m"), P.v("wind.profile_exp")), 1e-9, "the mean wind at that height");
  assert.equal(v.onGround, false);
});

test("deriv() is pure: the same answer twice, the state and the inputs unchanged", () => {
  const f = mk({ state: { x_m: 0, z_m: -3000, msl_m: 1500, hdg_deg: 90, v_b: [50, 0, 3] } });
  run(f, 0.5, { ctl: { elevator: 0.1 }, eng: { thrust_n: 1000 } });
  const s0 = f.serialize();
  const a = f.deriv({ ctl: { elevator: -0.3, flaps_deg: 20 }, eng: { thrust_n: 2000 } });
  const b = f.deriv({ ctl: { elevator: -0.3, flaps_deg: 20 }, eng: { thrust_n: 2000 } });
  assert.deepEqual(a, b);
  assert.deepEqual(f.serialize(), s0);
  assert.notDeepEqual(f.deriv({}).dw_b, a.dw_b, "the inputs matter");
  near(f.deriv({}).nz, f.sens().nz, 1e-12, "deriv at the state's own inputs = the snapshot");
});

test("cost per step (the loop's budget: 120 steps per frame second)", (t) => {
  const time = (f, n, inp) => {
    for (let i = 0; i < 200; i++) f.step(H, inp);
    const t0 = performance.now();
    for (let i = 0; i < n; i++) f.step(H, inp);
    return ((performance.now() - t0) / n) * 1000;
  };
  const g = time(mk({ state: RAMP }), 6000, { ctl: { park: true } });
  const a = time(mk({ state: { x_m: 0, z_m: -3000, msl_m: 1500, hdg_deg: 90, v_b: [55, 0, 2] } }), 6000, { eng: { thrust_n: 1500 } });
  t.diagnostic(`fdm.step: ${g.toFixed(1)} µs parked on the ramp, ${a.toFixed(1)} µs in the air`);
  // a loose bound only (shared machines): 120 steps must fit well inside one 60 Hz frame
  assert.ok(g < 500 && a < 500, `${g} / ${a} µs`);
});
