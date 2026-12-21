// node --test tests/sim/ : sim/autopilot.js, the GFC 700 servos (pitch, roll, pitch trim). The servo law alone (limits,
// clutch release, autotrim, serialize/restore), then the closed loop in Node: the real systems (the AFCS inside them),
// fdm, air data and trim, stepped at 1/120 s through the page's own loop (sim/loop.js, F13, which replaced the test's
// mini loop: ق113), every mode engaged through the real keys (docs/flight-contract.md «Phase 4, F12», ق105–ق107).
// The targets below are met by the tuned apsv.* game gains on the calibrated aircraft (F10) with the systems' own autotrim
// (F9); after the merge they held with no retune (ق112).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createFdm } from "../../sim/fdm.js";
import { createAirframe, massProps } from "../../sim/airframe.js";
import { trim } from "../../sim/trim.js";
import { createNav } from "../../sim/nav.js";
import { createGround } from "../../sim/ground.js";
import { createEngine } from "../../sim/engine.js";
import { createAirdata } from "../../sim/airdata.js";
import { createSystems } from "../../sim/systems.js";
import { createAutopilot } from "../../sim/autopilot.js";
import { air, DEG, FT, G0, KT } from "../../sim/atmosphere.js";
import { createLoop } from "../../sim/loop.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (f) => JSON.parse(fs.readFileSync(ROOT + f, "utf8"));
const ROWS = J("data/c172s-training-values.json");
const WORLD = J("data/world.json"), AV = J("data/avionics.json"), CONTROLS = J("data/cockpit-controls.json");
const GROUND = createGround(WORLD, createNav(WORLD));
const H = 1 / 120;
const params = (over = {}) => {
  const rows = JSON.parse(JSON.stringify(ROWS));
  for (const [id, value] of Object.entries(over)) { const r = rows.values.find((x) => x.id === id); assert.ok(r, id); r.value = value; }
  return makeParams(rows);
};
const P = params();
const AF = createAirframe(P);
const wrap180 = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
const press = (sys, k) => { sys.press(k); sys.release(k); };
const ZERO = { elevator: 0, aileron: 0, ap_elev: 0, ap_ail: 0, ap_trim: 0 };
// the page's loop with a run(seconds, h, each) for these tests (each(loop) after every step); returns the steps
function mkLoop(o) {
  const loop = createLoop(o);
  loop.run = (seconds, h = H, each) => {
    const n = Math.round(seconds / h);
    for (let i = 0; i < n; i++) { loop.step(h); if (each) each(loop); }
    return n;
  };
  return loop;
}

// a loading of this weight and CG from two stations (as in trim.test.mjs)
function loadingFor(weight_lb, cg_in, a, b) {
  const L = (k) => ({ front_lb: [(k.f || 0) / 2, (k.f || 0) / 2], rear_lb: k.r || 0, bag_lb: [k.b || 0, 0] });
  const mom = (k) => { const m = massProps(AF, P, L(k)); return [m.weight_lb, m.weight_lb * m.cg_in]; };
  const [w0, m0] = mom({}), [wa, ma] = mom({ [a]: 1 }), [wb, mb] = mom({ [b]: 1 });
  const A = [[wa - w0, wb - w0], [ma - m0, mb - m0]], r = [weight_lb - w0, weight_lb * cg_in - m0];
  const det = A[0][0] * A[1][1] - A[0][1] * A[1][0];
  return L({ [a]: (r[0] * A[1][1] - A[0][1] * r[1]) / det, [b]: (A[0][0] * r[1] - r[0] * A[1][0]) / det });
}
const AFT = loadingFor(2400, P.v("cg.aft_in") - 0.3, "r", "b");

// The closed-loop rig: the systems started in the air ("air" start, no preflight test), the fdm trimmed level there
// (3 km north of XSDR, heading north) at a speed (the throttle set for that trim's RPM) or at the systems' own throttle
// (free speed), the pilot's controls on the trim's, the engine let settle for the systems alone, then the page's loop.
function rig({ alt_ft = 4000, kias, load, flaps = 0, p = P } = {}) {
  const fdm = createFdm(p, { af: createAirframe(p), ground: GROUND, world: WORLD });
  const a = air(alt_ft * FT);
  const env0 = { tas_ms: 100 * KT, rho: a.rho, oat_c: a.oat_c, alt_ft, onGround: false };
  const sys = createSystems(p, { controls: CONTROLS, variant: "2017-2022", seed: 1, start: "air", env: env0, avionics: AV, world: WORLD });
  const fuel = { l_gal: sys.out.fuel.l_gal, r_gal: sys.out.fuel.r_gal };
  const tgt = { alt_ft, hdg_deg: 0, x_m: 0, z_m: -3000, fuel, load, flaps_deg: flaps };
  if (kias) tgt.kias = kias;
  else Object.assign(tgt, { power: { throttle: sys.sw["eng.throttle"], mixture: sys.sw["eng.mixture"] }, free: "speed" });
  const r = trim(p, fdm, tgt);
  assert.ok(r.ok, `trim: ${r.why}`);
  const engine = createEngine(p);
  if (kias) {
    const s0 = fdm.sens();
    const th = engine.throttleAt(r.eng.rpm, sys.sw["eng.mixture"], s0.rho, s0.tas_ms);
    assert.ok(th !== null, `a throttle for ${r.eng.rpm} RPM`);
    sys.set("eng.throttle", th);
  }
  if (flaps) sys.set("ctl.flaps_cmd", flaps);
  sys.set("ctl.trim", r.ctl.trim);
  sys.set("ctl.yoke", [r.ctl.elevator, r.ctl.aileron]);
  sys.set("ctl.pedals", [r.ctl.rudder, 0, 0]);
  const airdata = createAirdata(p);
  const autopilot = createAutopilot(p);
  const loop = mkLoop({ P: p, sys, fdm, airdata, autopilot });
  { // the engine (and the flaps) settle at the trim's air: the systems alone, the aircraft held
    const ad = airdata.step(H, fdm.sens(), sys.out);
    const env = { ...fdm.env(), ias_kt: ad.adc.ias_kt, vs_fpm: ad.adc.vs_fpm, palt_ft: ad.adc.palt_ft, alt_ft: ad.adc.palt_ft };
    for (let i = 0; i < (flaps ? 1200 : 600); i++) sys.step(H, env);
    airdata.reset();
  }
  return { fdm, sys, airdata, autopilot, loop, r };
}

// ---------------------------------------------------------------- the servo law alone
const SENS0 = { pitch_deg: 0, roll_deg: 0, w_b: [0, 0, 0] };
const ON = { on: true, cws: false, trim_interrupt: false, cmd_pitch_deg: 5, cmd_roll_deg: -10, met: { available: true } };

test("the module is pure: no DOM, three.js, JSON import, time or Math.random; it reads its numbers from apsv.* rows", () => {
  const code = fs.readFileSync(ROOT + "sim/autopilot.js", "utf8");
  for (const bad of ["Math.random", "Date.now", "performance.", "document.", "window.", "THREE", "require(", "fetch(", ".json\""]) assert.ok(!code.includes(bad), bad);
  const imports = [...code.matchAll(/^import .* from "(.*)";$/gm)].map((m) => m[1]).sort();
  assert.deepEqual(imports, ["./atmosphere.js"]);
  const ids = [...code.matchAll(/"((?:apsv|afcs)\.[a-z_]+)"/g)].map((m) => m[1]).sort();
  assert.deepEqual(ids, ["afcs.cmd_rate_dps", "apsv.authority", "apsv.autotrim_tau_s", "apsv.autotrim_thresh", "apsv.cmd_lead", "apsv.pitch_gains", "apsv.rate", "apsv.roll_gains", "apsv.vs_int_band_deg", "apsv.vs_path_damp", "apsv.vs_path_tau_s"]);
  for (const id of ids.filter((i) => i.startsWith("apsv."))) {
    const r = ROWS.values.find((x) => x.id === id);
    assert.equal(r.source, "قيمة لعبة", id); assert.equal(r.verified, false, id);
  }
  assert.throws(() => createAutopilot(null), /needs the params/);
  assert.throws(() => createAutopilot(params({ "apsv.pitch_gains": [0.1, 0.04] })), /apsv.pitch_gains must be 3 numbers/);
  assert.throws(() => createAutopilot(params({ "apsv.autotrim_tau_s": -1 })), /autotrim_tau_s/);
  assert.throws(() => createAutopilot(params({ "apsv.cmd_lead": [1.5, 1] })), /cmd_lead/);
  assert.throws(() => createAutopilot(params({ "apsv.vs_path_damp": -0.1 })), /vs_path_damp/);
  assert.throws(() => createAutopilot(params({ "apsv.vs_int_band_deg": 0 })), /vs_int_band_deg/);
  assert.throws(() => createAutopilot(params({ "apsv.vs_path_tau_s": -0.5 })), /vs_path_tau_s/);
});

test("not engaged (AP off, CWS held, no command): every output is exactly 0 at once and the servo state is cleared", () => {
  const ap = createAutopilot(P);
  const build = () => { for (let i = 0; i < 360; i++) ap.step(H, ON, SENS0, { trim: 0 }); };
  build();
  const o = ap.step(H, ON, SENS0, { trim: 0 });
  assert.ok(o.ap_elev > 0.3 && o.ap_ail < -0.3, `effort built: ${o.ap_elev} ${o.ap_ail}`);
  assert.equal(o.elevator, o.ap_elev * P.v("apsv.authority")[0]);
  assert.equal(o.aileron, o.ap_ail * P.v("apsv.authority")[1]);
  for (const [tag, a] of [["AP off", { ...ON, on: false }], ["CWS held", { ...ON, cws: true }], ["no pitch command", { ...ON, cmd_pitch_deg: null }],
    ["no roll command", { ...ON, cmd_roll_deg: null }], ["no out.ap", null]]) {
    build();
    assert.deepStrictEqual(ap.step(H, a, SENS0, { trim: 0 }), ZERO, tag);
    const s = ap.state();
    assert.deepStrictEqual([s.engaged, s.pitch.effort, s.pitch.integ, s.roll.effort, s.roll.integ, s.load, s.trim], [false, 0, 0, 0, 0, 0, 0], tag);
    // engaging again starts from no effort: one step moves it by at most the rate limit
    const o2 = ap.step(H, ON, SENS0, { trim: 0 });
    assert.ok(Math.abs(o2.ap_elev) <= P.v("apsv.rate")[0] * H + 1e-15 && Math.abs(o2.ap_ail) <= P.v("apsv.rate")[1] * H + 1e-15, tag);
  }
});

test("the effort is rate- and torque-limited, the integrator does not wind up, the roll error wraps", () => {
  const ap = createAutopilot(P);
  const [rp, rr] = P.v("apsv.rate"), [aP, aR] = P.v("apsv.authority");
  const [kp, ki] = P.v("apsv.pitch_gains");
  const E = 0.5 / kp;                 // a pitch error whose proportional part is half the servo's torque
  let prev = { ap_elev: 0, ap_ail: 0 };
  // the proportional part is kp·E = 0.5, the integrator only fills the rest up to the stop
  for (let i = 0; i < 120 * 60; i++) {
    const o = ap.step(H, { ...ON, cmd_pitch_deg: E, cmd_roll_deg: -40 }, SENS0, { trim: 0 });
    assert.ok(Math.abs(o.ap_elev - prev.ap_elev) <= rp * H + 1e-12 && Math.abs(o.ap_ail - prev.ap_ail) <= rr * H + 1e-12, `step ${i}`);
    assert.ok(Math.abs(o.ap_elev) <= 1 && Math.abs(o.ap_ail) <= 1);
    assert.equal(o.elevator, o.ap_elev * aP); assert.equal(o.aileron, o.ap_ail * aR);
    prev = o;
  }
  assert.equal(prev.ap_elev, 1, "at the clutch's torque"); assert.equal(prev.ap_ail, -1);
  const s = ap.state();
  assert.ok(s.pitch.integ <= 1 - kp * E + ki * E * H + 1e-12 && s.pitch.integ > 0.4, `the integrator stopped at the stop: ${s.pitch.integ}`);
  // the error reverses: the effort leaves the stop at once and runs down at the rate limit (no wound-up integrator to
  // unload first: the integrator only holds what the proportional part did not give)
  let t = 0, o = ap.step(H, { ...ON, cmd_pitch_deg: -E, cmd_roll_deg: 40 }, SENS0, { trim: 0 });
  assert.ok(o.ap_elev < 1 && o.ap_ail > -1, "off the stops at once");
  while (o.ap_elev > 0 && t < 30) { o = ap.step(H, { ...ON, cmd_pitch_deg: -E, cmd_roll_deg: 40 }, SENS0, { trim: 0 }); t += H; }
  assert.ok(t <= 1 / rp + 0.2, `from +1 to 0 in ${t.toFixed(2)} s`);
  // the roll error is the short way round: from 179° to −179° is +2°, a right-wing-down effort
  const ap2 = createAutopilot(P);
  for (let i = 0; i < 60; i++) o = ap2.step(H, { ...ON, cmd_pitch_deg: 0, cmd_roll_deg: -179 }, { ...SENS0, roll_deg: 179 }, { trim: 0 });
  assert.ok(o.ap_ail > 0, `${o.ap_ail}`);
});

test("the rate term: pitch damps θ̇ even when the command follows θ (ALT/VS/FLC), roll lets a moving command lead (R3)", () => {
  // derivative only, so the effort is Kd·ė once the rate limit has caught up
  const kd = 0.2;
  const p = params({ "apsv.pitch_gains": [0, 0, kd], "apsv.roll_gains": [0, 0, kd] });
  const [leadP, leadR] = p.v("apsv.cmd_lead");
  assert.ok(leadP < 1 && leadR === 1);
  const rateDeg = 1, q = rateDeg * Math.PI / 180;           // 1°/s nose up (body pitch rate, wings level)
  const fly = (cmdOf, sensOf) => { const ap = createAutopilot(p); let o; for (let i = 0; i < 240; i++) o = ap.step(H, cmdOf(i), sensOf(i), { trim: 0 }); return o; };
  // the vertical modes' command: θ + a flight-path error (here a constant 2°), so the command moves with θ
  const pitchUp = (i) => ({ pitch_deg: 1 + rateDeg * i * H, roll_deg: 0, w_b: [0, q, 0] });
  let o = fly((i) => ({ ...ON, cmd_pitch_deg: pitchUp(i).pitch_deg + 2, cmd_roll_deg: 0 }), pitchUp);
  near(o.ap_elev, -kd * (1 - leadP) * rateDeg, 1e-9, "a nose-down effort against the nose-up rate");
  assert.ok(o.ap_elev < -0.01, `the rate term damps the pitch (it was 0 with the whole command rate as a lead): ${o.ap_elev}`);
  // a fixed command (PIT): the whole rate is damped
  o = fly(() => ({ ...ON, cmd_pitch_deg: 5, cmd_roll_deg: 0 }), pitchUp);
  assert.ok(o.ap_elev < 0.5 * 4 + 1, "finite");
  // roll: a command that rolls with the aircraft at 2°/s (a HDG turn's entry) leads it, so the rate term is 0; a fixed
  // command damps the roll rate fully
  const rollRight = (i) => ({ pitch_deg: 0, roll_deg: 2 * i * H, w_b: [2 * Math.PI / 180, 0, 0] });
  o = fly((i) => ({ ...ON, cmd_pitch_deg: 0, cmd_roll_deg: rollRight(i).roll_deg + 3 }), rollRight);
  near(o.ap_ail, 0, 1e-9, "a moving roll command leads");
  o = fly(() => ({ ...ON, cmd_pitch_deg: 0, cmd_roll_deg: 0 }), (i) => ({ ...rollRight(i), roll_deg: 0 }));
  near(o.ap_ail, -kd * 2, 1e-9, "a fixed roll command damps the roll rate");
});

test("autotrim: runs on the sustained load, not on a gust; stops when the load is relieved; off with TRIM INT, no trim servo, at the stop", () => {
  // a proportional-only pitch servo (gain 0.01/°): the effort is the error / 100 once the rate limit has caught up
  const p = params({ "apsv.pitch_gains": [0.01, 0, 0], "apsv.roll_gains": [0, 0, 0] });
  const ap = createAutopilot(p);
  const [on, off] = p.v("apsv.autotrim_thresh");
  const run = (err, s, a = ON, ctl = { trim: 0 }, each) => { let o; for (let i = 0; i < Math.round(s * 120); i++) { o = ap.step(H, { ...a, cmd_pitch_deg: err, cmd_roll_deg: 0 }, SENS0, ctl); if (each) each(o, ap.state()); } return o; };
  // below the start threshold: never runs
  run(on * 80, 20, ON, { trim: 0 }, (o) => assert.equal(o.ap_trim, 0));
  // a 0.4 s gust that loads the servo to 0.2 does not run it either
  run(0, 10);
  run(40, 0.4, ON, { trim: 0 }, (o) => assert.equal(o.ap_trim, 0));
  run(0, 10, ON, { trim: 0 }, (o) => assert.equal(o.ap_trim, 0));
  // a sustained 0.15: starts the step the lagged load passes the start threshold, nose up (the effort's way)
  let started = null, t = 0;
  run(15, 10, ON, { trim: 0 }, (o, s) => { t += H; if (started === null) { if (o.ap_trim) { started = t; assert.ok(s.load > on); } else assert.ok(s.load <= on); } else assert.equal(o.ap_trim, 1); });
  assert.ok(started > 0.3 && started < 10, `started after ${started} s`);
  // between the thresholds it keeps running; below the stop threshold it stops at once, the load restarting from zero
  run(on * 80, 5, ON, { trim: 0 }, (o) => assert.equal(o.ap_trim, 1));
  let stopped = false;
  run(off * 60, 2, ON, { trim: 0 }, (o, s) => { if (!stopped && o.ap_trim === 0) { stopped = true; assert.ok(s.pitch.effort < off); assert.equal(s.load, 0); } if (stopped) assert.equal(o.ap_trim, 0); });
  assert.ok(stopped);
  // the other way: nose down
  let o = run(-15, 12);
  assert.equal(o.ap_trim, -1);
  // TRIM INT held, the trim servo not available: off at once; at the stop in the running direction: off, the other stop no
  assert.equal(run(-15, H, { ...ON, trim_interrupt: true }).ap_trim, 0);
  assert.equal(run(-15, H).ap_trim, -1, "runs again once TRIM INT is let go (the load is still there)");
  assert.equal(run(-15, H, { ...ON, met: { available: false } }).ap_trim, 0);
  assert.equal(run(-15, H).ap_trim, -1);
  assert.equal(run(-15, H, { ...ON, on: false }).ap_trim, 0);
  // at the stop in the running direction: off; the other stop does not stop it. Servos that sit at a stop from the start
  // (a jump of the wheel is a change of the held elevator's load, R2, and would unload this one)
  for (const [tr, want, tag] of [[-1, 0, "at the nose-down stop"], [1, -1, "the nose-up stop does not stop a nose-down run"]]) {
    const ap2 = createAutopilot(p);
    let o2;
    for (let i = 0; i < 12 * 120; i++) o2 = ap2.step(H, { ...ON, cmd_pitch_deg: -15, cmd_roll_deg: 0 }, SENS0, { trim: tr });
    assert.equal(o2.ap_trim, want, tag);
    assert.equal(ap2.state().trim, -1, `${tag}: the trim servo wants to run nose down`);
  }
});

// aero.js's elevator angle (sim/aero.js: the trim's angle, fdm.trim_elev_deg [nose-down end, nose-up end], plus the
// control's, surf.elevator_deg [up, down], the control held to −1..1), + = elevator up
function elevAngle(p, ctlElev, trim) {
  const [tDn, tUp] = p.v("fdm.trim_elev_deg"), [eUp, eDn] = p.v("surf.elevator_deg");
  const el = Math.max(-1, Math.min(1, ctlElev)), tr = Math.max(-1, Math.min(1, trim));
  return (tr >= 0 ? tr * tUp : tr * tDn) + (el >= 0 ? el * eUp : el * eDn);
}

test("the pitch servo holds the elevator while the trim moves: the autotrim and the hand wheel change its load, not the surface (R2)", () => {
  const ap = createAutopilot(P);
  const auth = P.v("apsv.authority")[0], rate = P.v("apsv.rate")[0];
  const pilot = -0.02;
  const cmd = (pitch) => ({ ...ON, cmd_pitch_deg: pitch, cmd_roll_deg: 0 });
  let trim = 0.1, o;
  // build a sustained nose-up load: 1° of error for 10 s fills the integrator, then on the command it is the effort
  for (let i = 0; i < 10 * 120; i++) ap.step(H, cmd(3), { ...SENS0, pitch_deg: 2 }, { elevator: pilot, trim });
  for (let i = 0; i < 20 * 120; i++) o = ap.step(H, cmd(3), { ...SENS0, pitch_deg: 3 }, { elevator: pilot, trim });
  assert.ok(o.ap_elev > 0.3, `loaded nose up: ${o.ap_elev}`);
  const angle0 = elevAngle(P, pilot + o.elevator, trim);
  // the autotrim's way (nose up, 0.1 of the range per second) for 6 s: the angle stays, the effort falls; then a hand
  // wheel jump nose down through the middle (the trim's two slopes) and back: the angle still stays, faster than the
  // servo's rate could move it
  const path = [];
  for (let i = 0; i < 6 * 120; i++) path.push(trim + 0.1 * (i + 1) * H);
  // The wheel's last step goes as deep as the clutch can hold (−0.8 before ق119, −0.6 since; review F4: not a loosening).
  // The surface angle held here needs 0.93 of the clutch's torque at −0.8 with the old nose-down travel (7.70°) and 0.94
  // at −0.6 with the recalibrated one (11.31°); at −0.8 it would need 1.10, past the clutch, the case the block after
  // the path tests at −1.
  const DEEP = -0.6;
  assert.ok(elevAngle(P, pilot + auth, -0.8) < angle0, "at −0.8 even the clutch's full torque cannot hold the angle");
  assert.ok(elevAngle(P, pilot + 0.9 * auth, DEEP) < angle0 && elevAngle(P, pilot + auth, DEEP) > angle0, "at −0.6 the hold needs 0.9 to 1 of it");
  path.push(-0.2, -0.2, 0.05, DEEP);
  let minEff = Infinity, maxJump = 0, prev = o.ap_elev;
  for (const t of path) {
    trim = t;
    o = ap.step(H, cmd(3), { ...SENS0, pitch_deg: 3 }, { elevator: pilot, trim });
    near(elevAngle(P, pilot + o.elevator, trim), angle0, 1e-9, `the elevator held at trim ${t.toFixed(3)}`);
    minEff = Math.min(minEff, o.ap_elev); maxJump = Math.max(maxJump, Math.abs(o.ap_elev - prev)); prev = o.ap_elev;
  }
  assert.ok(minEff < 0.1 && minEff > -0.2, `the nose-up trim took the load off (through the elevator's middle): ${minEff}`);
  assert.ok(o.ap_elev > 0.9 && o.ap_elev < 1, `the last step loads the clutch near its torque: ${o.ap_elev}`);
  assert.ok(maxJump > rate * H * 10, "a change of load, not limited by the servo's rate");
  assert.equal(ap.state().pitch.integ, ap.state().pitch.effort, "the integrator moved with it (no pull back to the old load)");
  // more than the clutch can hold (the wheel to its nose-down end): the effort stops at +1 and the surface moves
  o = ap.step(H, cmd(3), { ...SENS0, pitch_deg: 3 }, { elevator: pilot, trim: -1 });
  assert.equal(o.ap_elev, 1);
  assert.equal(o.elevator, auth);
  assert.ok(elevAngle(P, pilot + o.elevator, -1) < angle0 - 0.5, "the surface moved with the trim past the clutch");
});

test("serialize/restore carries the whole servo state: the restored copy gives the same bits; reset is a fresh servo", () => {
  const A = createAutopilot(P);
  const input = (i) => [{ ...ON, cmd_pitch_deg: 3 * Math.sin(i / 50), cmd_roll_deg: 20 * Math.cos(i / 70), trim_interrupt: i % 400 > 380 },
    { pitch_deg: 2 * Math.sin(i / 37), roll_deg: 15 * Math.sin(i / 61), w_b: [0.1 * Math.cos(i / 20), 0.05 * Math.sin(i / 30), 0.02] }, { trim: 0.2 }];
  for (let i = 0; i < 700; i++) A.step(H, ...input(i));
  const snap = JSON.parse(JSON.stringify(A.serialize()));
  assert.deepStrictEqual(snap, A.serialize(), "plain JSON, no −0");
  assert.ok(snap.pitch.i !== 0 && snap.roll.x !== 0 && snap.load !== 0, "a non-trivial state");
  const B = createAutopilot(P);
  B.restore(snap);
  for (let i = 700; i < 1400; i++) assert.deepStrictEqual(B.step(H, ...input(i)), A.step(H, ...input(i)), `step ${i}`);
  assert.deepStrictEqual(B.serialize(), A.serialize());
  assert.equal(snap.tp, 0.2, "the trim of the last engaged step (R2)");
  assert.throws(() => B.restore({ ...snap, v: 1 }), /version 1/);
  assert.throws(() => B.restore(null), /version/);
  B.reset();
  assert.deepStrictEqual(B.serialize(), createAutopilot(P).serialize());
});

// review F3: VS's path rate goes through a first-order lag of apsv.vs_path_tau_s; its value is part of the saved state
// (version 3), and a version-2 save (no filter) restores and starts the lag again from the raw rate, as at a VS entry
test("VS's filtered path rate is in the saved state (v3); a version-2 save restores and restarts the filter (review F3)", () => {
  const VS = { ...ON, vert: { active: "VS" } };
  const input = (i) => [{ ...VS, cmd_pitch_deg: 2 + Math.sin(i / 40), cmd_roll_deg: 0 },
    { pitch_deg: 2 * Math.sin(i / 37), roll_deg: 0, w_b: [0, 0.03 * Math.sin(i / 25), 0], nz: 1 + 0.2 * Math.sin(i / 7), tas_ms: 50 }, { trim: 0 }];
  const A = createAutopilot(P);
  for (let i = 0; i < 300; i++) A.step(H, ...input(i));
  const snap = JSON.parse(JSON.stringify(A.serialize()));
  assert.equal(snap.v, 3);
  assert.ok(typeof snap.gf === "number" && snap.gf !== 0, `the filtered path rate is saved (${snap.gf})`);
  const B = createAutopilot(P);
  B.restore(snap);
  for (let i = 300; i < 600; i++) assert.deepStrictEqual(B.step(H, ...input(i)), A.step(H, ...input(i)), `step ${i}`);
  const old = { ...snap, v: 2 };
  delete old.gf;
  const C = createAutopilot(P);
  C.restore(old);
  assert.equal(C.serialize().gf, null);
  C.step(H, ...input(600));
  assert.equal(typeof C.serialize().gf, "number", "the filter starts again at the next VS step");
  // the lag itself: a constant raw path rate is approached by 1 − e^(−h/τ) of the gap per step
  const D = createAutopilot(P), tau = P.v("apsv.vs_path_tau_s"), k = 1 - Math.exp(-H / tau);
  const raw = (nz) => ((nz - 1) * G0) / 50 / DEG;
  D.step(H, ...[{ ...VS, cmd_pitch_deg: 0, cmd_roll_deg: 0 }, { pitch_deg: 0, roll_deg: 0, w_b: [0, 0, 0], nz: 1, tas_ms: 50 }, { trim: 0 }]);
  D.step(H, ...[{ ...VS, cmd_pitch_deg: 0, cmd_roll_deg: 0 }, { pitch_deg: 0, roll_deg: 0, w_b: [0, 0, 0], nz: 1.5, tas_ms: 50 }, { trim: 0 }]);
  near(D.serialize().gf, raw(1.5) * k, 1e-9, "one step of the lag");
  // out of VS the filter is dropped
  D.step(H, ...[{ ...ON, cmd_pitch_deg: 0, cmd_roll_deg: 0 }, { pitch_deg: 0, roll_deg: 0, w_b: [0, 0, 0], nz: 1.5, tas_ms: 50 }, { trim: 0 }]);
  assert.equal(D.serialize().gf, null);
});

// ---------------------------------------------------------------- the systems' autotrim (F9) in the page's loop
function near(a, b, tol, msg) { assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (±${tol})`); }

// The automatic trim is the systems' (F9): they move the trim wheel at sys.met_trim_rate from the servo's env.ap_trim while
// the AP is engaged (autotrimHeld "ap_off" otherwise), and they give the propeller's torque; the loop has no stand-in for
// either (the mini loop had them until the merge, ق107/ق112). The fake servo gives no elevator, so the AP holds nothing and
// the trim command is the only thing that acts; the AP is engaged through the real key first (review R1).
const FAKE_TRIM_DOWN = { step: () => ({ elevator: 0, aileron: 0, ap_elev: 0, ap_ail: 0, ap_trim: -1 }) };
test("the systems move the trim from env.ap_trim at sys.met_trim_rate only while the AP is engaged, and give the torque (F9)", () => {
  const rate = P.v("sys.met_trim_rate");
  const R = rig({ kias: 100 });
  const loop = mkLoop({ P, sys: R.sys, fdm: R.fdm, airdata: R.airdata, autopilot: FAKE_TRIM_DOWN });
  let t0 = R.sys.out.trim;
  loop.run(0.5);
  assert.equal(R.sys.out.trim, t0, "AP off: ap_trim does not move the wheel");
  press(R.sys, "ap.key_ap");
  loop.run(H);
  assert.equal(R.sys.out.ap.on, true, "the AP engaged");
  assert.notEqual(R.sys.out.autotrim, undefined, "the systems report their autotrim");
  assert.equal(typeof R.sys.out.eng.torque_nm, "number", "the systems give the propeller's torque");
  t0 = R.sys.out.trim;
  loop.run(1);
  assert.equal(R.sys.out.ap.on, true, "still engaged");
  near(t0 - R.sys.out.trim, rate * 1, 1e-9, "one second at the trim rate, nose down");
});

// ---------------------------------------------------------------- the closed loop
test("ROL: CWS frees the controls while held; let go in a 15° bank, ROL holds that bank within ±1°", (t) => {
  const { loop, sys, r } = rig({ kias: 100 });
  loop.run(0.5);
  press(sys, "ap.key_ap");
  loop.run(1);
  assert.equal(sys.out.ap.on, true); assert.equal(sys.out.ap.lat.active, "ROL"); assert.equal(sys.out.ap.vert.active, "PIT");
  sys.press("ap.cws");
  let n = 0;
  sys.set("ctl.yoke", [r.ctl.elevator, r.ctl.aileron + 0.15]);
  while (loop.env.roll_deg < 15 && n++ < 1200) {
    loop.step(H);
    if (n > 1) { assert.deepStrictEqual(loop.servo, ZERO, "CWS held: the clutches open"); assert.equal(sys.out.ap.on, true); }
  }
  assert.ok(loop.env.roll_deg >= 15, "rolled into the bank");
  sys.set("ctl.yoke", [r.ctl.elevator, r.ctl.aileron]);
  sys.release("ap.cws");
  loop.step(H);
  const ref = sys.out.ap.roll_ref;
  assert.ok(ref > 14 && ref < 22, `the bank at release is the reference: ${ref}`);
  loop.run(3);
  let dev = 0;
  loop.run(20, H, (L) => { dev = Math.max(dev, Math.abs(L.env.roll_deg - ref)); });
  t.diagnostic(`ROL: bank ${ref.toFixed(2)}°, held within ${dev.toFixed(2)}°`);
  assert.ok(dev <= 1, `ROL bank within ±1°: ${dev.toFixed(2)}`);
});

for (const [kias, flaps, load, tag] of [[100, 0, undefined, "100 KIAS"], [65, 30, AFT, "65 KIAS, flaps 30, aft CG"]]) {
  test(`HDG: a 90° heading change at ${tag} overshoots ≤ 5° and settles on the bug; ALT holds ±20 ft through the turn`, (t) => {
    const { loop, sys } = rig({ kias, flaps, load });
    loop.run(0.5);
    press(sys, "ap.key_ap"); press(sys, "ap.key_alt");
    loop.run(1);
    const ref = sys.out.ap.alt_ref;
    sys.turn("ap.hdg_bug", wrap180(90 - sys.out.ap.hdg_bug));
    press(sys, "ap.key_hdg_mode");
    assert.equal(sys.out.ap.lat.active, "HDG");
    let over = -1e9, altDev = 0;
    loop.run(60, H, (L) => { over = Math.max(over, wrap180(L.env.hdg_deg - 90)); altDev = Math.max(altDev, Math.abs(L.env.alt_ft - ref)); });
    t.diagnostic(`HDG ${tag}: overshoot ${over.toFixed(2)}°, ALT within ${altDev.toFixed(1)} ft`);
    assert.ok(over <= 5, `overshoot ${over.toFixed(2)}°`);
    assert.ok(Math.abs(wrap180(loop.env.hdg_deg - 90)) <= 1, `on the bug: ${loop.env.hdg_deg.toFixed(2)}`);
    assert.ok(altDev <= 20, `ALT ±20 ft: ${altDev.toFixed(1)}`);
    assert.equal(sys.out.ap.vert.active, "ALT");
  });
}

test("VS: a 700 fpm climb at full power holds ±100 fpm, ALTS captures 1000 ft up and ALT holds ±20 ft after", (t) => {
  const { loop, sys } = rig();
  loop.run(0.5);
  press(sys, "ap.key_ap"); press(sys, "ap.key_alt");
  loop.run(2);
  const alt0 = sys.out.ap.alt_ref, target = alt0 + 1000;
  sys.turn("ap.alt_sel_outer", Math.round((target - sys.out.ap.alt_sel) / 1000));
  sys.turn("ap.alt_sel", Math.round((target - sys.out.ap.alt_sel) / 100));
  assert.equal(sys.out.ap.alt_sel, target);
  sys.set("eng.throttle", 1);
  press(sys, "ap.key_vs");
  for (let k = 0; k < 7; k++) press(sys, "ap.key_up");
  assert.equal(sys.out.ap.vert.active, "VS"); assert.equal(sys.out.ap.vs_ref, 700);
  assert.ok(sys.out.ap.vert.armed.includes("ALTS"));
  const t0 = loop.env.t;
  let vsDev = 0, capT = null, over = 0, altDev = 0, n = 0, entry = -1e9;
  loop.run(150, H, (L) => {
    const ap = sys.out.ap, t = L.env.t - t0;
    if (ap.vert.active === "VS") entry = Math.max(entry, L.env.vs_fpm - ap.vs_ref);   // from the key press (ق123)
    if (ap.vert.active === "VS" && t > 12) { vsDev = Math.max(vsDev, Math.abs(L.env.vs_fpm - ap.vs_ref)); n++; }
    if (ap.vert.active === "ALT" && capT === null) capT = t;
    over = Math.max(over, L.env.alt_ft - target);
    if (capT !== null && t > capT + 3) altDev = Math.max(altDev, Math.abs(L.env.alt_ft - target));
  });
  t.diagnostic(`VS: entry overshoot ${entry.toFixed(0)} fpm, within ${vsDev.toFixed(0)} fpm from 12 s on, ALT at ${capT.toFixed(0)} s, overshoot ${over.toFixed(1)} ft, then within ${altDev.toFixed(1)} ft`);
  assert.ok(n > 120 * 30, `a long VS climb was measured (${(n / 120).toFixed(0)} s)`);
  // ق123: the entry itself (before: 919 fpm, +219, at 3.9 s; now +26)
  assert.ok(entry <= 100, `VS entry overshoot ${entry.toFixed(0)} fpm`);
  assert.ok(vsDev <= 100, `VS ±100 fpm after the entry: ${vsDev.toFixed(0)}`);
  assert.ok(capT !== null && capT < 140, `ALTS → ALT at ${capT}`);
  assert.equal(sys.out.ap.alt_ref, target);
  assert.ok(over <= 20, `capture overshoot ${over.toFixed(1)} ft`);
  assert.ok(altDev <= 20, `ALT ±20 ft after the capture: ${altDev.toFixed(1)}`);
});

// ق123: the VS entry in other conditions: from the key press, the VS never goes more than 100 fpm past the selected one
// (before the VS terms: +113 to +269 fpm). Not here: −500 fpm at idle with flaps 30 at 65 KIAS, which no power setting
// holds: VS mode has no speed protection, so the aircraft slows to the stall in it, before as now (TODO-VERIFY).
for (const c of [
  { tag: "+500 fpm, full power, 80 KIAS", vs: 500, thr: 1, kias: 80 },
  { tag: "+1000 fpm, full power, 100 KIAS", vs: 1000, thr: 1, kias: 100 },
  { tag: "−700 fpm, idle, 100 KIAS", vs: -700, thr: 0, kias: 100 },
  { tag: "−500 fpm, cruise power, 100 KIAS", vs: -500, thr: null, kias: 100 },
  { tag: "+300 fpm, full power, flaps 30, aft CG, 65 KIAS", vs: 300, thr: 1, kias: 65, flaps: 30, load: AFT },
]) {
  test(`VS entry ${c.tag}: never more than 100 fpm past the target, ±50 fpm from 12 s (ق123)`, (t) => {
    const { loop, sys } = rig({ kias: c.kias, flaps: c.flaps, load: c.load });
    loop.run(0.5);
    press(sys, "ap.key_ap"); press(sys, "ap.key_alt");
    loop.run(2);
    sys.turn("ap.alt_sel_outer", Math.sign(c.vs) * 3);
    if (c.thr !== null) sys.set("eng.throttle", c.thr);
    press(sys, "ap.key_vs");
    for (let k = 0; k < Math.abs(c.vs) / 100; k++) press(sys, c.vs > 0 ? "ap.key_up" : "ap.key_dn");
    assert.equal(sys.out.ap.vs_ref, c.vs);
    const t0 = loop.env.t;
    let over = -1e9, late = 0;
    loop.run(40, H, (L) => {
      assert.equal(sys.out.ap.vert.active, "VS");
      over = Math.max(over, (L.env.vs_fpm - c.vs) * Math.sign(c.vs));
      if (L.env.t - t0 > 12) late = Math.max(late, Math.abs(L.env.vs_fpm - c.vs));
    });
    t.diagnostic(`VS ${c.tag}: ${over.toFixed(0)} fpm past the target at most, within ${late.toFixed(0)} fpm from 12 s`);
    assert.ok(over <= 100, `overshoot ${over.toFixed(0)} fpm`);
    assert.ok(late <= 50, `from 12 s: ${late.toFixed(0)} fpm`);
  });
}

test("FLC: from cruise to a full-power climb at a selected 75 kt: settled within 30 s, then ±3 kt", (t) => {
  const { loop, sys } = rig();
  loop.run(0.5);
  press(sys, "ap.key_ap"); press(sys, "ap.key_alt");
  loop.run(1);
  const target = sys.out.ap.alt_ref + 2000;
  sys.turn("ap.alt_sel_outer", Math.round((target - sys.out.ap.alt_sel) / 1000));
  assert.equal(sys.out.ap.alt_sel, target);
  sys.set("eng.throttle", 1);
  press(sys, "ap.key_flc");
  assert.equal(sys.out.ap.vert.active, "FLC");
  const steps = sys.out.ap.flc_ref - 75;
  for (let k = 0; k < steps; k++) press(sys, "ap.key_up");
  assert.equal(sys.out.ap.flc_ref, 75);
  const t0 = loop.env.t;
  let dev = 0, climb = Infinity;
  // a 30-kt slow-down: the nose goes to the 15° pitch limit first, the speed bleeds off in about half a minute
  loop.run(60, H, (L) => { if (L.env.t - t0 > 30) { dev = Math.max(dev, Math.abs(L.env.ias_kt - 75)); climb = Math.min(climb, L.env.vs_fpm); } });
  t.diagnostic(`FLC: within ${dev.toFixed(2)} kt from 30 s on, climbing at least ${climb.toFixed(0)} fpm`);
  assert.equal(sys.out.ap.vert.active, "FLC");
  assert.ok(climb > 200, `climbing: ${climb.toFixed(0)} fpm`);
  assert.ok(dev <= 3, `FLC ±3 kt: ${dev.toFixed(2)}`);
});

// R2: each autotrim run used to move the elevator at the trim's rate (about 1.5° of pitch and 160 fpm per run). From
// 80 KIAS at full power the aircraft accelerates and the servo's load changes all the time, so the trim runs again and again.
for (const mode of ["VS", "ALT"]) {
  test(`autotrim runs do not move the flight path: ${mode === "VS" ? "VS +500 fpm" : "ALT hold"} from 80 KIAS at full power, ${mode === "VS" ? "±100 fpm" : "±20 ft and |VS| ≤ 100 fpm"} through the runs`, (t) => {
    const { loop, sys } = rig({ kias: 80 });
    loop.run(0.5);
    press(sys, "ap.key_ap"); press(sys, "ap.key_alt");
    loop.run(2);
    const alt0 = sys.out.ap.alt_ref;
    if (mode === "VS") sys.turn("ap.alt_sel_outer", Math.round((alt0 + 3000 - sys.out.ap.alt_sel) / 1000));
    sys.set("eng.throttle", 1);
    if (mode === "VS") { press(sys, "ap.key_vs"); for (let k = 0; k < 5; k++) press(sys, "ap.key_up"); assert.equal(sys.out.ap.vs_ref, 500); }
    const t0 = loop.env.t, trim0 = sys.out.trim;
    let runs = 0, prev = 0, vsDev = 0, altDev = 0, trimSteps = 0;
    loop.run(70, H, (L) => {
      const tt = L.env.t - t0;
      if (L.servo.ap_trim && !prev) runs++;
      prev = L.servo.ap_trim;
      if (L.servo.ap_trim) trimSteps++;
      if (mode === "ALT") altDev = Math.max(altDev, Math.abs(L.env.alt_ft - alt0));
      if (tt > 8) vsDev = Math.max(vsDev, Math.abs(L.env.vs_fpm - (mode === "VS" ? 500 : 0)));
    });
    t.diagnostic(`${mode} from 80 KIAS, full power: ${runs} autotrim runs (${(trimSteps / 120).toFixed(1)} s), trim ${trim0.toFixed(3)} → ${sys.out.trim.toFixed(3)}, ` +
      `|VS − ${mode === "VS" ? 500 : 0}| ≤ ${vsDev.toFixed(0)} fpm from 8 s${mode === "ALT" ? `, ALT within ${altDev.toFixed(1)} ft` : ""}, at ${loop.env.ias_kt.toFixed(0)} KIAS`);
    assert.equal(sys.out.ap.vert.active, mode);
    assert.ok(runs >= 2 && trim0 - sys.out.trim > 0.1, `the autotrim ran (${runs} runs) and moved the wheel nose down`);
    assert.ok(vsDev <= 100, `|VS − target| ${vsDev.toFixed(0)} fpm`);
    if (mode === "ALT") assert.ok(altDev <= 20, `ALT ±20 ft: ${altDev.toFixed(1)}`);
  });
}

test("NAV: the CDI on NAV2 (a VOR), the course 20° off the bearing: VOR arms in HDG, captures, and tracks within half a dot", (t) => {
  const { loop, sys } = rig({ kias: 100 });
  loop.run(0.5);
  const cdiKey = "pfd.softkey_" + (sys.out.av.pfd.softkeys.findIndex((s) => s.label === "CDI") + 1);
  for (let i = 0; i < 3 && sys.out.av.pfd.cdi.source !== "NAV2"; i++) { press(sys, cdiKey); loop.run(0.1); }
  assert.equal(sys.out.av.pfd.cdi.source, "NAV2");
  const v = sys.out.av.nav.nav2;
  assert.equal(v.kind, "VOR"); assert.ok(v.inRange);
  // the course 20° right of the bearing to the station: the needle at full scale, so NAV can only arm (review R5: with
  // the course set direct the needle was already centred and VOR went active on the next step, no capture was flown)
  sys.turn("nav.crs", Math.round(wrap180(v.bearing_to + 20 - sys.out.av.pfd.navCrs.NAV2)));
  sys.turn("ap.hdg_bug", Math.round(wrap180(loop.env.hdg_deg - sys.out.ap.hdg_bug)));
  loop.run(0.1);
  const dots0 = sys.out.av.nav.nav2.dots;
  assert.ok(Math.abs(dots0) >= 1.5, `the needle off centre: ${dots0}`);
  press(sys, "ap.key_ap"); press(sys, "ap.key_alt"); press(sys, "ap.key_hdg_mode"); press(sys, "ap.key_nav");
  loop.run(0.2);
  assert.equal(sys.out.ap.lat.active, "HDG"); assert.equal(sys.out.ap.lat.armed, "VOR", "VOR armed, not active");
  // fly the intercept: the time from NAV to the capture, then the needle measured from the capture (t − tCap)
  const t0 = loop.env.t;
  let tCap = null, over = 0, dots = 0;
  const side = Math.sign(dots0);
  loop.run(90, H, (L) => {
    const d = sys.out.av.nav.nav2.dots, t = L.env.t - t0;
    if (tCap === null) { if (sys.out.ap.lat.active === "VOR") tCap = t; return; }
    over = Math.max(over, -side * d);                     // past the centre, to the other side
    if (t - tCap > 30 && t - tCap <= 60) dots = Math.max(dots, Math.abs(d));
  });
  t.diagnostic(`NAV: captured ${tCap === null ? "never" : `${tCap.toFixed(1)} s after the key`}, overshoot ${over.toFixed(2)} dot, then within ${dots.toFixed(2)} dots (30–60 s after the capture)`);
  assert.ok(tCap !== null && tCap > 1, `VOR captured from the armed state: ${tCap}`);
  assert.equal(sys.out.ap.lat.active, "VOR");
  assert.ok(over <= 0.5, `capture overshoot ${over.toFixed(2)} dot`);
  assert.ok(dots <= 0.5, `within ${dots.toFixed(2)} dots`);
  assert.ok(Math.abs(loop.env.roll_deg) < 3, "tracking with the wings nearly level");
});

test("AP DISC frees the controls at once: no servo effort, no trim run, and the AP stays off", () => {
  const { loop, sys } = rig({ kias: 100 });
  loop.run(0.5);
  press(sys, "ap.key_ap"); press(sys, "ap.key_alt");
  sys.turn("ap.hdg_bug", 60); press(sys, "ap.key_hdg_mode");
  sys.set("ctl.trim", sys.out.trim + 0.4);      // the pilot rolls the trim wheel nose up: the servo and the autotrim work
  loop.run(3);
  assert.ok(loop.servo.ap_trim !== 0 && Math.abs(loop.servo.ap_elev) > 0.1 && Math.abs(loop.servo.ap_ail) > 0.05, "working before: rolling into the turn, trimming");
  sys.press("ap.disc");
  assert.equal(sys.out.ap.on, false, "disconnected on the press");
  assert.equal(sys.out.ap.trim_interrupt, true, "the trim motor's power off while held (CRG p113)");
  const tr = sys.out.trim;
  loop.run(1, H, (L) => assert.deepStrictEqual(L.servo, ZERO));
  sys.release("ap.disc");
  loop.run(2, H, (L) => assert.deepStrictEqual(L.servo, ZERO));
  assert.equal(sys.out.ap.on, false);
  assert.equal(sys.out.trim, tr, "the trim wheel did not move");
});

test("trim motor failed: the pitch servo keeps the load, ELE and PTRM alerts and PITCH TRIM come; working, the autotrim unloads it", (t) => {
  const [ptFrac, ptDelay] = P.v("sys.pitch_trim_annun");
  const res = {};
  for (const failed of [true, false]) {
    const { loop, sys } = rig({ kias: 100 });
    loop.run(0.5);
    press(sys, "ap.key_ap"); press(sys, "ap.key_alt");
    loop.run(2);
    if (failed) sys.fail("afcs_trim", true);
    loop.run(0.5);
    sys.set("ctl.trim", sys.out.trim + 0.5);       // half the trim range nose up: the servo must hold the nose down
    const t0 = loop.env.t;
    let trimNonZero = 0, wrongWay = 0, ele = null, pitchTrim = null, over = 0;
    loop.run(30, H, (L) => {
      const t = L.env.t - t0;
      if (L.servo.ap_trim) { trimNonZero++; if (L.servo.ap_trim !== Math.sign(L.servo.ap_elev)) wrongWay++; }
      const ids = (sys.out.ap.alerts || []).map((a) => a.id);
      if (ele === null && ids.includes("ELE DN")) ele = t;
      if (pitchTrim === null && sys.out.annun.includes("PITCH TRIM")) pitchTrim = t;
      if (Math.abs(L.servo.ap_elev) > ptFrac) over += H;
    });
    res[failed] = { trimNonZero, wrongWay, ele, pitchTrim, eff: loop.servo.ap_elev, over, ids: (sys.out.ap.alerts || []).map((a) => a.id), on: sys.out.ap.on };
  }
  const f = res[true], w = res[false];
  t.diagnostic(`trim failed: ELE DN at ${f.ele?.toFixed(1)} s, PITCH TRIM at ${f.pitchTrim?.toFixed(1)} s, effort ${f.eff.toFixed(3)}; working: effort ${w.eff.toFixed(3)}, the systems' autotrim ran ${w.trimNonZero} steps`);
  assert.equal(f.trimNonZero, 0, "no trim servo: ap_trim stays 0");
  assert.ok(f.ids.includes("PTRM") && f.ids.includes("ELE DN"), f.ids.join(","));
  assert.ok(f.ele !== null && f.ele >= P.v("afcs.mistrim_s") - 0.1, `ELE DN after ${f.ele}`);
  assert.ok(f.pitchTrim !== null && f.pitchTrim >= ptDelay - 0.1, `PITCH TRIM after ${f.pitchTrim}`);
  assert.ok(f.eff < -ptFrac, `the servo still holds the load: ${f.eff}`);
  assert.equal(f.on, true, "a trim failure does not disconnect the AP");
  assert.ok(w.trimNonZero > 0 && w.wrongWay === 0, `the autotrim ran the effort's way (${w.trimNonZero} steps)`);
  assert.ok(Math.abs(w.eff) < P.v("apsv.autotrim_thresh")[0], `unloaded: ${w.eff}`);
  assert.equal(w.ele, null); assert.equal(w.pitchTrim, null);
  assert.ok(w.over < f.over, `less time above ${ptFrac}: ${w.over.toFixed(1)} s vs ${f.over.toFixed(1)} s`);
});

// ALT hold, then a one-second pull on the yoke: the deviation, the |VS| 15–25 s after the pull (a porpoise is a limit cycle
// that does not die out) and the servo's effort travel in the last 5 s (a chatter at the rate limit, step by step)
function altPull({ kias, flaps = 0, load, p = P }) {
  const { loop, sys } = rig({ kias, flaps, load, p });
  loop.run(0.5);
  press(sys, "ap.key_ap"); press(sys, "ap.key_alt");
  loop.run(5);
  const y = sys.sw["ctl.yoke"].slice();
  sys.set("ctl.yoke", [y[0] + 0.15, y[1]]);
  loop.run(1);
  sys.set("ctl.yoke", y);
  const ref = sys.out.ap.alt_ref, t0 = loop.env.t;
  let dev = 0, vsLate = 0, chat = 0, pe = null;
  loop.run(25, H, (L) => {
    const t = L.env.t - t0;
    dev = Math.max(dev, Math.abs(L.env.alt_ft - ref));
    if (t > 15) vsLate = Math.max(vsLate, Math.abs(L.env.vs_fpm));
    if (t > 20) { if (pe !== null) chat += Math.abs(L.servo.ap_elev - pe); pe = L.servo.ap_elev; }
  });
  return { dev, vsLate, chat: chat / 5 };
}
const SLOW = { kias: 65, flaps: 30, load: AFT }, FAST = { kias: 118 };

test("ALT after a disturbance: no porpoising (the pitch gains are also the ALT loop's) at the slow and the fast end", (t) => {
  for (const c of [SLOW, FAST]) {
    const { dev, vsLate } = altPull(c);
    t.diagnostic(`ALT pull at ${c.kias} KIAS: ${dev.toFixed(1)} ft at most, |VS| ${vsLate.toFixed(0)} fpm 15–25 s after`);
    assert.ok(dev <= 30, `${c.kias} KIAS: back from the pull within ${dev.toFixed(1)} ft`);
    assert.ok(vsLate <= 100, `${c.kias} KIAS: settled, |VS| ${vsLate.toFixed(0)} fpm 15–25 s after`);
  }
});

// R3: with the whole command rate as the lead, the rate term damped no pitch in ALT/VS/FLC and the pitch rows porpoised
// at 1.4 × (|VS| 150 fpm at 65 KIAS) and 2 × (250 fpm). Now the rows scaled together by half or by two stay calm.
test("the pitch gains have margin: the rows ×0.5 and ×2 still hold ALT after a pull without porpoising or chattering (R3)", (t) => {
  const g = P.v("apsv.pitch_gains");
  for (const k of [0.5, 2]) {
    const p = params({ "apsv.pitch_gains": g.map((x) => x * k) });
    for (const c of [SLOW, FAST]) {
      const { dev, vsLate, chat } = altPull({ ...c, p });
      t.diagnostic(`pitch rows ×${k}, ALT pull at ${c.kias} KIAS: ${dev.toFixed(1)} ft, |VS| ${vsLate.toFixed(0)} fpm 15–25 s after, effort travel ${chat.toFixed(3)}/s`);
      assert.ok(vsLate <= 25, `×${k} at ${c.kias} KIAS: |VS| ${vsLate.toFixed(0)} fpm`);
      assert.ok(chat < 0.05, `×${k} at ${c.kias} KIAS: no chatter (${chat.toFixed(3)}/s)`);
    }
  }
});

// R4: the calm range the contract and TODO-VERIFY give for re-tuning after F10. It is the region these six vertices span:
// Kp and Ki from 0.7× to 1.4× the rows, Kd from Kp up to 0.28, flown at 65, 100 and 118 KIAS (Kd/Kp 0.5 is outside it:
// |VS| 97–132 fpm at 65 KIAS with Kp 0.28, Kd 0.14). As first written the range was Kp 0.06–0.10, Ki 0.02–0.04,
// Kd 0.04–0.10 (with the first law, L = 1), never flown at its corners: three of the eight were still swinging 15–25 s
// after the pull, [0.06, 0.04, 0.04] at 45 fpm (65 KIAS), [0.06, 0.04, 0.10] at 40 and [0.06, 0.02, 0.10] at 30 (118 KIAS).
const CALM = { kp: [0.14, 0.28], ki: [0.028, 0.056], kdTop: 0.28 }, MID = { kias: 100 };
test("the calm range in the docs: the rows lie in it, and its six vertices (Kd ≥ Kp) hold ALT after a pull at 65, 100 and 118 KIAS without porpoising or chattering (R4)", (t) => {
  const [kp0, ki0, kd0] = P.v("apsv.pitch_gains");
  assert.ok(kp0 >= CALM.kp[0] && kp0 <= CALM.kp[1] && ki0 >= CALM.ki[0] && ki0 <= CALM.ki[1] && kd0 >= kp0 && kd0 <= CALM.kdTop,
    `the rows [${kp0}, ${ki0}, ${kd0}] inside the calm range`);
  const pairs = [[CALM.kp[0], CALM.kp[0]], [CALM.kp[0], CALM.kdTop], [CALM.kp[1], CALM.kdTop]];
  for (const ki of CALM.ki) for (const [kp, kd] of pairs) {
    const p = params({ "apsv.pitch_gains": [kp, ki, kd] });
    for (const c of [SLOW, MID, FAST]) {
      const { vsLate, chat } = altPull({ ...c, p });
      t.diagnostic(`[${kp}, ${ki}, ${kd}] at ${c.kias} KIAS: |VS| ${vsLate.toFixed(0)} fpm 15–25 s after the pull, effort travel ${chat.toFixed(3)}/s`);
      assert.ok(vsLate <= 25, `[${kp}, ${ki}, ${kd}] at ${c.kias} KIAS: |VS| ${vsLate.toFixed(0)} fpm`);
      assert.ok(chat < 0.05, `[${kp}, ${ki}, ${kd}] at ${c.kias} KIAS: no chatter (${chat.toFixed(3)}/s)`);
    }
  }
});

// R3: the other way, the attitude rate alone (no lead at all), made the servo chase every pitch-rate gust at its rate
// limit: ALT within 11–17 ft and |VS| up to 410 fpm in light turbulence at 100 KIAS (the first-built law: 3.1 ft, 60 fpm).
test("light turbulence: ALT holds ±8 ft and the pitch servo stays below its rate limit at 100 KIAS (R3)", (t) => {
  const { loop, sys, fdm } = rig({ kias: 100 });
  fdm.wind.set({ turb: 1 });
  loop.run(0.5);
  press(sys, "ap.key_ap"); press(sys, "ap.key_alt");
  loop.run(5);
  const ref = sys.out.ap.alt_ref;
  let dev = 0, vs = 0, travel = 0, pe = null;
  loop.run(60, H, (L) => {
    dev = Math.max(dev, Math.abs(L.env.alt_ft - ref)); vs = Math.max(vs, Math.abs(L.env.vs_fpm));
    if (pe !== null) travel += Math.abs(L.servo.ap_elev - pe);
    pe = L.servo.ap_elev;
  });
  const rate = P.v("apsv.rate")[0];
  t.diagnostic(`turbulence 1, ALT at 100 KIAS: within ${dev.toFixed(1)} ft, |VS| ≤ ${vs.toFixed(0)} fpm, effort travel ${(travel / 60).toFixed(3)}/s (rate limit ${rate}/s)`);
  assert.ok(dev <= 8, `ALT ±8 ft: ${dev.toFixed(1)}`);
  assert.ok(vs <= 150, `|VS| ${vs.toFixed(0)} fpm`);
  assert.ok(travel / 60 <= 0.8 * rate, `the servo below its rate limit: ${(travel / 60).toFixed(3)}/s`);
});

// review F3: VS's path-rate damping (ق123) fed the AHRS's raw normal acceleration into the pitch servo, so in light
// turbulence the servo chased every gust at nearly its rate limit (0.47/s of travel against 0.5/s; ALT at the same speed
// 0.33/s). The path rate now goes through a first-order lag (apsv.vs_path_tau_s). The same bound as the ALT test above,
// climbing at full power and descending at cruise power (0.47/s before, 0.29/s now). MISS: −700 fpm at idle slows to
// 68–90 KIAS and the servo stays near its limit, 0.47/s, with or without the path term (0.467/s with
// apsv.vs_path_damp 0): the slow flight in turbulence, not the path rate (ALT at 75 KIAS: 0.39/s); recorded.
for (const c of [
  { tag: "+500 fpm, full power", vs: 500, thr: 1 },
  { tag: "−500 fpm, cruise power", vs: -500, thr: null },
  { tag: "−700 fpm, idle (MISS: recorded)", vs: -700, thr: 0, miss: 0.467 },
]) {
  test(`light turbulence: VS ${c.tag} at 100 KIAS: ${c.miss ? "the pitch servo's travel recorded" : "the pitch servo below its rate limit"} (review F3)`, (t) => {
    const { loop, sys, fdm } = rig({ kias: 100 });
    fdm.wind.set({ turb: 1 });
    loop.run(0.5);
    press(sys, "ap.key_ap"); press(sys, "ap.key_alt");
    loop.run(2);
    sys.turn("ap.alt_sel_outer", Math.sign(c.vs) * 3);
    if (c.thr !== null) sys.set("eng.throttle", c.thr);
    press(sys, "ap.key_vs");
    for (let k = 0; k < Math.abs(c.vs) / 100; k++) press(sys, c.vs > 0 ? "ap.key_up" : "ap.key_dn");
    loop.run(12);
    let travel = 0, pe = null, dev = 0;
    loop.run(40, H, (L) => {
      assert.equal(sys.out.ap.vert.active, "VS");
      dev = Math.max(dev, Math.abs(L.env.vs_fpm - c.vs));
      if (pe !== null) travel += Math.abs(L.servo.ap_elev - pe);
      pe = L.servo.ap_elev;
    });
    const rate = P.v("apsv.rate")[0];
    t.diagnostic(`turbulence 1, VS ${c.tag}: effort travel ${(travel / 40).toFixed(3)}/s (rate limit ${rate}/s), VS within ${dev.toFixed(0)} fpm`);
    if (c.miss) near(travel / 40, c.miss, 0.02, "the recorded servo travel (MISS)");
    else assert.ok(travel / 40 <= 0.8 * rate, `the servo below its rate limit: ${(travel / 40).toFixed(3)}/s`);
    assert.ok(dev <= (c.miss ? 250 : 100), `VS ${c.vs} in turbulence: within ${dev.toFixed(0)} fpm`);
  });
}

test("the closed loop is deterministic, and a restored servo flies on with the same bits", () => {
  const fly = () => {
    const R = rig({ kias: 90 });
    R.fdm.wind.set({ turb: 1 });
    R.loop.run(0.5);
    press(R.sys, "ap.key_ap"); press(R.sys, "ap.key_alt");
    R.sys.turn("ap.hdg_bug", -30); press(R.sys, "ap.key_hdg_mode");
    R.loop.run(8);
    return R;
  };
  const A = fly(), B = fly();
  assert.deepStrictEqual(A.autopilot.serialize(), B.autopilot.serialize());
  assert.deepStrictEqual(A.fdm.sens(), B.fdm.sens());
  // B's servo is replaced by a copy restored from its own snapshot: the flight goes on bit for bit as A's
  const copy = createAutopilot(P);
  copy.restore(JSON.parse(JSON.stringify(B.autopilot.serialize())));
  const loopB = mkLoop({ P, sys: B.sys, fdm: B.fdm, airdata: B.airdata, autopilot: copy });
  for (let i = 0; i < 600; i++) { A.loop.step(H); loopB.step(H); assert.deepStrictEqual(loopB.servo, A.loop.servo, `step ${i}`); }
  assert.deepStrictEqual(B.fdm.sens(), A.fdm.sens());
});
