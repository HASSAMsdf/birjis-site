// node --test tests/sim/ : the systems side of the flight model (step F9, decisions ق96–ق98): the constants written once,
// the propeller's thrust and torque for the FDM, the autotrim (env.ap_trim), the ELT's impact switch once per crash and the
// engine stopped by a crash (env.crash_cause). docs/flight-contract.md «Phase 4, lane 1 (systems hook, calibration)».
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createSystems } from "../../sim/systems.js";
import { createEngine } from "../../sim/engine.js";
import { createFdm } from "../../sim/fdm.js";
import { trim } from "../../sim/trim.js";
import { createNav } from "../../sim/nav.js";
import { createGround } from "../../sim/ground.js";
import { KT, RHO0, FT, air } from "../../sim/atmosphere.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (f) => JSON.parse(fs.readFileSync(ROOT + f, "utf8"));
const P = makeParams(J("data/c172s-training-values.json"));
const C = J("data/cockpit-controls.json");
const AV = J("data/avionics.json");
const W = J("data/world.json");
const ENGINE = createEngine(P);
const H = 1 / 120;
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (±${tol})`);
const make = (o = {}) => createSystems(P, { controls: C, variant: "2017-2022", seed: 1, start: "cold", ...o });
const run = (s, sec, env) => { for (let i = 0; i < Math.round(sec / H); i++) s.step(H, env); return s.out; };
// the sea-level points of the IM are below every place in the world (lowest terrain 540 ft): a ground far down
const DEEP = { at: () => ({ h_m: -2000, n_w: [0, 1, 0], surf: "paved", area: null }), height: () => -2000 };
const GROUND = createGround(W, createNav(W));
const XSDR = W.airports.find((a) => a.ident === "XSDR");
const ELEV = XSDR.elev_ft * FT;
const RAMP = { x_m: XSDR.parking[0].pos[0], z_m: XSDR.parking[0].pos[1], hdg_deg: XSDR.parking[0].hdg, onGround: true };
// the loop of the page (F13) in small: the fdm steps with the systems' engine, the systems with the fdm's env
const loop = (s, f, sec, ctl = {}, until = null) => {
  const ev = [];
  for (let i = 0; i < Math.round(sec / H); i++) {
    f.step(H, { ctl, eng: s.out.eng });
    ev.push(...f.events());
    s.step(H, f.env());
    if (until && until(f, s)) break;
  }
  return ev;
};
const FIELD = { tas_ms: 0, rho: air(W.airports[0].elev_ft * FT).rho, oat_c: air(W.airports[0].elev_ft * FT).oat_c, onGround: true, alt_ft: W.airports[0].elev_ft };

test("ق98: the knot and the sea-level density are written once (sim/atmosphere.js), not again in the systems, engine, page or judge", () => {
  assert.equal(KT, 1852 / 3600);
  assert.ok(Math.abs(RHO0 - 1.225) < 1e-7, `RHO0 ${RHO0}`);
  const files = ["sim/systems.js", "sim/engine.js", "site/v2/flight/modes.js", "site/v2/flight/main.js", "tools/flight/controls_expect.mjs", "tools/flight/controls_check.mjs"];
  for (const f of files) {
    const src = fs.readFileSync(ROOT + f, "utf8").split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n");
    assert.doesNotMatch(src, /0\.514444|\b1\.225\b|KT_MS\s*=|RHO0\s*=/, `${f}: a constant of sim/atmosphere.js written again`);
  }
});

test("ق96: out.eng.thrust_n and out.eng.torque_nm are sim/engine.js's propeller at the step's RPM, TAS and density", () => {
  const cases = [
    ["running on the ground", make({ start: "running", env: FIELD }), FIELD],
    ["the air start", make({ start: "air" }), null],
    ["the air start with the avionics", make({ start: "air", avionics: AV, world: W }), null],
  ];
  for (const [name, s, env0] of cases) {
    const env = env0 || { tas_ms: P.v("sys.air_start")[1] * KT, rho: air(P.v("sys.air_start")[0] * FT).rho, oat_c: air(P.v("sys.air_start")[0] * FT).oat_c, onGround: false, alt_ft: P.v("sys.air_start")[0] };
    run(s, 2, env);
    const e = s.out.eng;
    assert.equal(e.running, true, name);
    assert.equal(e.thrust_n, ENGINE.propThrust(e.rpm, env.tas_ms, env.rho), `${name}: thrust, the same bits`);
    assert.equal(e.torque_nm, ENGINE.propTorque(e.rpm, env.tas_ms, env.rho), `${name}: torque, the same bits`);
    assert.ok(e.thrust_n > 0 && e.torque_nm > 0, `${name}: the engine drives the propeller`);
    // the torque times the shaft speed is the power the propeller absorbs; steady, it is the engine's brake power
    const w = (e.rpm * 2 * Math.PI) / 60;
    near(e.torque_nm * w, ENGINE.propPower(e.rpm, env.tas_ms, env.rho), 1e-9 * e.torque_nm * w, `${name}: Q·ω = P`);
    near(e.torque_nm * w / 745.7, e.power_hp, 0.002 * e.power_hp, `${name}: steady: the brake power`);
    // what trim.js gives the fdm for this RPM is the same object
    const t = make();
    t.restore(s.serialize());
    assert.deepEqual([t.out.eng.thrust_n, t.out.eng.torque_nm], [e.thrust_n, e.torque_nm], `${name}: restore`);
  }
  // stopped: no thrust, no torque; the density of a missing env is the ISA sea level
  const cold = make();
  run(cold, 0.5);
  assert.deepEqual([cold.out.eng.rpm, cold.out.eng.thrust_n, cold.out.eng.torque_nm], [0, 0, 0]);
});

test("ق96: the systems drive the fdm: a trimmed flight at the air start stays steady with eng = sys.out.eng (and sinks without it)", (t) => {
  const [altFt, ktas] = P.v("sys.air_start");
  const fly = (withEng) => {
    const s = make({ start: "air" });
    const f = createFdm(P, { ground: DEEP, state: { x_m: 0, z_m: 0, msl_m: altFt * FT, hdg_deg: 90, v_b: [ktas * KT, 0, 0] } });
    const fuel = { l_gal: s.out.fuel.l_gal, r_gal: s.out.fuel.r_gal };
    // the flight path the air start's levers give at its speed (the engine's steady RPM there: the systems' own RPM)
    const tr = trim(P, f, { ktas, alt_ft: altFt, hdg_deg: 90, fuel, free: "gamma", power: { throttle: s.sw["eng.throttle"], mixture: s.sw["eng.mixture"], mags: "BOTH" } }, { engine: ENGINE });
    assert.ok(tr.ok, tr.why);
    near(tr.eng.rpm, s.out.eng.rpm, 0.01, "the trim's RPM is the systems' steady RPM");
    s.set("ctl.trim", tr.ctl.trim); s.set("ctl.yoke", [0, tr.ctl.aileron]); s.set("ctl.pedals", [tr.ctl.rudder, 0, 0]);
    const k0 = f.env().kcas, v0 = f.env().vs_fpm, r0 = s.out.eng.rpm, h0 = f.env().msl_ft;
    for (let i = 0; i < 20 * 120; i++) {
      const o = s.out;
      f.step(H, { ctl: { ...o.ctl, flaps_deg: o.flaps_deg, trim: o.trim }, eng: withEng ? o.eng : { thrust_n: 0, torque_nm: 0, rpm: 0 }, fuel: { l_gal: o.fuel.l_gal, r_gal: o.fuel.r_gal } });
      s.step(H, f.env());
    }
    // the path the trim gave, flown for 20 s
    const dh = f.env().msl_ft - h0 - (tr.vs_fpm / 60) * 20;
    return { dk: f.env().kcas - k0, dv: f.env().vs_fpm - v0, dh, dr: s.out.eng.rpm - r0, held: f.serialize().eng, out: s.out.eng };
  };
  const a = fly(true);
  t.diagnostic(`with the systems' propeller, 20 s: KCAS ${a.dk.toFixed(3)}, VS ${a.dv.toFixed(1)} fpm, height ${a.dh.toFixed(2)} ft off the trimmed path, RPM ${a.dr.toFixed(3)}`);
  near(a.dk, 0, 0.5, "KCAS after 20 s");
  near(a.dv, 0, 50, "vertical speed after 20 s");
  near(a.dh, 0, 20, "height against the trimmed path after 20 s");
  near(a.dr, 0, 2, "RPM after 20 s");
  // the fdm holds what the systems gave it one step before (the 1/120 s lag the plan accepts)
  near(a.held.thrust_n, a.out.thrust_n, 2, "thrust held by the fdm");
  near(a.held.torque_nm, a.out.torque_nm, 0.5, "torque held by the fdm");
  const b = fly(false);
  assert.ok(b.dh < -300, `without the propeller's thrust the aircraft sinks below the trimmed path: ${b.dh.toFixed(0)} ft in 20 s (KCAS ${b.dk.toFixed(1)}, VS ${b.dv.toFixed(0)} fpm)`);
});

// the air start's own air (3000 ft, 100 KTAS, ISA), flying level east
const [AIR_FT, AIR_KT] = P.v("sys.air_start");
const AIR = { tas_ms: AIR_KT * KT, rho: air(AIR_FT * FT).rho, oat_c: air(AIR_FT * FT).oat_c, onGround: false, alt_ft: AIR_FT, palt_ft: AIR_FT,
  ias_kt: 95, tas_kt: AIR_KT, gs_kt: AIR_KT, vs_fpm: 0, hdg_deg: 90, trk_deg: 90, pitch_deg: 2, roll_deg: 0, x_m: 15000, z_m: 0 };
const tap = (s, id) => { s.press(id); s.release(id); };

test("ق96: the autotrim moves the trim wheel at sys.met_trim_rate × env.ap_trim while the AP is engaged; AP DISC, a trim or AFCS failure, CWS, MET, no power and the AP off stop it", () => {
  const rate = P.v("sys.met_trim_rate");
  const s = make({ start: "air", avionics: AV, world: W });
  run(s, 0.5, AIR);
  const tr = () => s.out.trim;
  const at = (cmd, sec) => { const t0 = tr(); run(s, sec, { ...AIR, ap_trim: cmd }); return tr() - t0; };
  // the AP off: nothing moves
  assert.equal(s.out.ap.on, false);
  assert.equal(at(1, 1), 0, "AP off");
  assert.deepEqual(s.out.autotrim, { cmd: 1, rate: 0, held: "ap_off" });
  // engaged: the command times the motor's rate, both ways, and nothing without a command
  tap(s, "afcs_ap");
  assert.equal(s.out.ap.on, true);
  near(at(1, 2), 2 * rate, 1e-9, "nose up at the full command");
  assert.deepEqual(s.out.autotrim, { cmd: 1, rate, held: null });
  near(at(-0.5, 1), -0.5 * rate, 1e-9, "nose down at half the command");
  near(at(3, 0.5), 0.5 * rate, 1e-9, "a command past 1 is 1");
  assert.equal(at(0, 1), 0, "no command");
  assert.deepEqual(s.out.autotrim, { cmd: 0, rate: 0, held: null });
  // AP DISC / TRIM INT held: the AP disconnects and the trim motor has no power (CRG p113); released, the AP stays off
  s.press("ap_disc");
  assert.equal(at(1, 1), 0, "AP DISC held");
  assert.equal(s.out.autotrim.held, "interrupt");
  s.release("ap_disc");
  assert.equal(at(1, 0.5), 0, "AP DISC released: the AP stays off");
  assert.equal(s.out.autotrim.held, "ap_off");
  // a failed trim motor (PTRM): the AP stays engaged and its trim does not run; back when the failure goes
  tap(s, "afcs_ap");
  s.fail("afcs_trim", true);
  assert.equal(at(1, 1), 0, "trim failed");
  assert.equal(s.out.ap.on, true, "a trim failure does not disconnect the AP");
  assert.ok(s.out.ap.alerts.some((a) => a.id === "PTRM"), "PTRM");
  assert.equal(s.out.autotrim.held, "trim_fail");
  s.fail("afcs_trim", false);
  near(at(1, 1), rate, 1e-9, "the trim back");
  // CWS held: the servos let go, the trim too; released, it runs again
  s.press("cws");
  assert.equal(s.out.ap.cws, true);
  assert.equal(at(1, 1), 0, "CWS held");
  assert.equal(s.out.autotrim.held, "cws");
  s.release("cws");
  near(at(-1, 1), -rate, 1e-9, "CWS released");
  // MET (both halves NOSE DN) against a nose-up command: MET moves the trim its own way and disconnects the AP
  s.drainEvents();
  s.set("met_trim_a", "NOSE DN"); s.set("met_trim_b", "NOSE DN");
  // the AFCS gives MET's command at its step (once per systems step), so for the first 1/120 s the AP's trim still runs: 2 steps
  near(at(1, 1), -rate, 2 * rate * H + 1e-9, "MET wins, at its own rate");
  assert.equal(s.out.autotrim.held, "met");
  assert.equal(s.out.ap.on, false, "MET disconnects the AP");
  s.release("met_trim_a"); s.release("met_trim_b");
  assert.equal(at(1, 0.5), 0, "MET let go: the AP is off");
  // the AFCS failed: the AP disconnects, no trim
  tap(s, "afcs_ap");
  assert.equal(s.out.ap.on, true);
  s.fail("afcs_system", true);
  assert.equal(at(1, 1), 0, "AFCS failed");
  assert.equal(s.out.ap.on, false);
  s.fail("afcs_system", false);
  // no AUTO PILOT power: nothing
  tap(s, "afcs_ap");
  assert.equal(s.out.ap.on, true);
  s.set("cb.avn2_autopilot", "OUT");
  assert.equal(at(1, 1), 0, "AUTO PILOT breaker out");
  assert.equal(s.out.autotrim.held, "power");
  s.set("cb.avn2_autopilot", "IN");
});

test("ق96: the autotrim stops at the wheel's end, the hand wheel still works with it, and the state round-trips", () => {
  const rate = P.v("sys.met_trim_rate");
  const s = make({ start: "air", avionics: AV, world: W });
  run(s, 0.5, AIR);
  tap(s, "afcs_ap");
  s.set("ctl.trim", 0.9);
  run(s, 3, { ...AIR, ap_trim: 1 });
  assert.equal(s.out.trim, 1, "at the stop (CRG p113: prolonged, the trim hits the stop)");
  assert.equal(s.out.ap.on, true);
  // the pilot's wheel moves it; the autotrim goes on from there
  s.set("ctl.trim", 0.2);
  assert.equal(s.out.trim, 0.2);
  run(s, 1, { ...AIR, ap_trim: -1 });
  near(s.out.trim, 0.2 - rate, 1e-9, "on from the hand's setting");
  // serialize in the middle of it: the same bits after 1 s more
  const t = make({ start: "air", avionics: AV, world: W });
  t.restore(s.serialize());
  run(s, 1, { ...AIR, ap_trim: 0.7 });
  run(t, 1, { ...AIR, ap_trim: 0.7 });
  assert.equal(t.out.trim, s.out.trim);
  assert.deepEqual(t.out.autotrim, s.out.autotrim);
  // without the avionics (the simple autopilot logic of decision 9): the same rule
  const u = make({ start: "air" });
  run(u, 0.5, AIR);
  tap(u, "afcs_ap");
  assert.equal(u.out.ap.on, true);
  const u0 = u.out.trim;
  run(u, 1, { ...AIR, ap_trim: 1 });
  near(u.out.trim - u0, rate, 1e-9, "simple AP: runs");
  u.press("ap_disc");
  const u1 = u.out.trim;
  run(u, 1, { ...AIR, ap_trim: 1 });
  assert.equal(u.out.trim, u1, "simple AP: AP DISC held");
  assert.equal(u.out.autotrim.held, "interrupt");
});

test("ق97: the ELT's impact switch fires once per crash: a wreck's standing impact_g does not start it again after RESET; a new impact does", () => {
  const g = P.v("elt.auto_g");
  const s = make({ start: "running", env: FIELD });
  const hit = { ...FIELD, impact_g: g + 0.5 };
  const eltEvents = () => s.drainEvents().filter((e) => e.kind === "elt" && e.on).length;
  s.drainEvents();
  assert.equal(s.sw["elt.mode"], "AUTO");
  run(s, 0.2, hit);
  assert.equal(s.out.elt.transmitting, true, "the crash starts it");
  assert.equal(eltEvents(), 1, "one start");
  // the wreck stays still: the flight model keeps its impact_g; RESET, back to AUTO, and nothing starts it again
  s.set("elt", "RESET"); s.release("elt");
  assert.equal(s.sw["elt.mode"], "AUTO");
  run(s, 2, hit);
  assert.deepEqual(s.out.elt, { transmitting: false, triggered: false }, "the same crash does not start it again");
  assert.equal(eltEvents(), 0);
  // the closed switch survives a round trip, and a state from before ق97 (no eltG) takes it from the env it kept
  const snap = s.serialize();
  const t = make({ start: "running", env: FIELD });
  t.restore(snap);
  run(t, 0.5, hit);
  assert.equal(t.out.elt.transmitting, false, "restore keeps the closed switch");
  const old = s.serialize();
  delete old.eltG;
  const u = make({ start: "running", env: FIELD });
  u.restore(old);
  run(u, 0.5, hit);
  assert.equal(u.out.elt.transmitting, false, "an old state over a wreck: the switch is already closed");
  // the switch opens (a reset of the flight: impact_g 0) and a new crash closes it again
  run(s, 0.1, FIELD);
  run(s, 0.1, hit);
  assert.equal(s.out.elt.transmitting, true, "a new impact starts it");
  assert.equal(eltEvents(), 1);
  // an impact while RESET is held is used up: letting RESET go over it does not start the ELT
  s.set("elt", "RESET");
  run(s, 0.1, FIELD);
  run(s, 0.1, hit);
  s.release("elt");
  run(s, 0.5, hit);
  assert.equal(s.out.elt.transmitting, false, "the impact came while RESET was held");
  // ON transmits whatever the switch
  s.set("elt", "ON");
  assert.equal(s.out.elt.transmitting, true);
  s.set("elt", "AUTO");
  assert.equal(s.out.elt.transmitting, false);
});

test("ق97: a crash stops the engine for good until the reset: a prop strike from the fdm (env.crash_cause), no start, no windmilling; the ELT once", () => {
  // a drop nose down onto the field: the propeller disk hits first (fdm crash prop_strike)
  const s = make({ start: "running", env: FIELD });
  const f = createFdm(P, { ground: GROUND, world: W, state: { x_m: 300, z_m: 0, msl_m: ELEV + 2.5, hdg_deg: 270, pitch_deg: -40, v_b: [3, 0, 0] } });
  s.step(H, f.env());
  s.drainEvents();
  const rpm0 = s.out.eng.rpm;
  assert.ok(s.out.eng.running && rpm0 > 500, `running at ${rpm0}`);
  assert.equal(s.out.crash, null);
  const fev = loop(s, f, 2, {}, (ff) => !!ff.crashed);
  assert.deepEqual(f.crashed && [f.crashed.cause, f.crashed.id], ["prop_strike", "prop"], JSON.stringify(fev));
  const e = f.env();
  assert.equal(e.crash_cause, "prop_strike", "env.crash_cause is the fdm's crashed.cause");
  assert.ok(e.impact_g >= P.v("elt.auto_g"), `impact_g ${e.impact_g}`);
  // the step that saw the crash stopped the engine
  const o = s.out.eng;
  assert.deepEqual([o.running, o.rpm, o.thrust_n, o.torque_nm, o.power_hp], [false, 0, 0, 0, 0]);
  assert.deepEqual(s.out.crash, { cause: "prop_strike" });
  const ev = s.drainEvents();
  assert.deepEqual(ev.filter((x) => x.kind === "stop").map((x) => [x.reason, x.cause]), [["crash", "prop_strike"]], "one stop, the crash's");
  assert.equal(ev.filter((x) => x.kind === "elt" && x.on).length, 1, "the ELT's impact switch");
  assert.equal(s.out.elt.transmitting, true);
  // the starter cannot turn it, the wind cannot windmill it, the ELT is not started again by the same wreck
  s.set("eng.mixture", 1);
  s.set("eng.mags", "START");
  loop(s, f, 3);
  assert.deepEqual([s.out.eng.rpm, s.out.eng.running, s.out.eng.cranking], [0, false, false], "no cranking");
  s.release("eng.mags");
  run(s, 2, { ...f.env(), tas_ms: 40 });
  assert.deepEqual([s.out.eng.rpm, s.out.eng.thrust_n], [0, ENGINE.propThrust(0, 40, f.env().rho)], "no windmilling: a stopped propeller's drag only");
  s.set("elt", "RESET"); s.release("elt");
  loop(s, f, 1);
  assert.equal(s.out.elt.transmitting, false, "the same wreck: no second start");
  assert.deepEqual(s.drainEvents().filter((x) => x.kind === "stop" || x.kind === "start" || x.kind === "elt"), [], "no more starts or stops");
  // the state round-trips with the crash
  const t = make();
  t.restore(s.serialize());
  assert.deepEqual([t.out.crash, t.out.eng.rpm], [{ cause: "prop_strike" }, 0]);
  t.step(H, f.env());
  assert.deepEqual([t.out.crash, t.out.eng.rpm, t.out.eng.running], [{ cause: "prop_strike" }, 0, false]);
  // the reset: a new pose clears the fdm's crash; the engine starts again (warm, mixture RICH)
  f.setState(RAMP);
  assert.equal(f.env().crash_cause, null);
  loop(s, f, 0.5);
  assert.equal(s.out.crash, null, "the crash ends with the env's");
  s.set("eng.mags", "START");
  loop(s, f, 4, {}, (ff, ss) => ss.out.eng.running);
  s.release("eng.mags");
  loop(s, f, 2);
  assert.equal(s.out.eng.running, true, "after the reset it starts");
  assert.ok(s.out.eng.thrust_n > 0);
});

test("ق97: a terrain or a structural crash stops the engine too (every crash ends the flight); a crash without a cause still does", () => {
  const cases = [
    ["terrain", { x_m: 300, z_m: 0, msl_m: ELEV + 4, hdg_deg: 270, pitch_deg: -15, v_b: [40, 0, 0] }, {}],
    ["structural", { x_m: 0, z_m: -3000, msl_m: 1500, hdg_deg: 90, v_b: [75, 0, 2] }, { elevator: 1 }],
  ];
  for (const [cause, state, ctl] of cases) {
    const s = make({ start: "air" });
    const f = createFdm(P, { ground: GROUND, world: W, state });
    s.step(H, f.env());
    s.drainEvents();
    assert.ok(s.out.eng.running, cause);
    loop(s, f, 4, ctl, (ff) => !!ff.crashed);
    assert.equal(f.crashed && f.crashed.cause, cause);
    assert.deepEqual([s.out.eng.running, s.out.eng.rpm, s.out.crash], [false, 0, { cause }], cause);
    assert.deepEqual(s.drainEvents().filter((x) => x.kind === "stop").map((x) => x.cause), [cause]);
    loop(s, f, 1);
    assert.equal(s.out.eng.rpm, 0, `${cause}: it stays stopped`);
  }
  // an env with only the boolean (an fdm before env.crash_cause) still stops it; the cause is then "crash"
  const s = make({ start: "air" });
  const env = { tas_ms: 0, rho: RHO0, onGround: true, crashed: true, impact_g: 30 };
  run(s, 0.5, env);
  assert.deepEqual([s.out.eng.rpm, s.out.crash], [0, { cause: "crash" }]);
  // a crash that came while the engine was stopped: no stop event, and it cannot be started
  const c = make({ env: FIELD });
  c.set("elec.bat", "ON");
  run(c, 0.2, { ...FIELD, crashed: true, crash_cause: "terrain" });
  c.drainEvents();
  c.set("eng.mixture", 1); c.set("eng.mags", "START");
  run(c, 3, { ...FIELD, crashed: true, crash_cause: "terrain" });
  assert.deepEqual([c.out.eng.rpm, c.out.eng.running], [0, false]);
  assert.deepEqual(c.drainEvents().filter((x) => x.kind === "stop" || x.kind === "start"), []);
});
