// node tests/sim/index.mjs : sim/loop.js hold(on), the still aircraft of the cockpit's «explore» and «checklist» views
// (docs/cockpit-unify-contract.md §4). Held, nothing of the flight model moves while the systems, the avionics and the
// displays' data live, no fuel is burnt and no time is flown; released, the flight goes on as if the pause had not been
// there: on the ground, in the cruise with the autopilot on, in a climb with a capture armed, and in a mission.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createLoop } from "../../sim/loop.js";
import { createSystems } from "../../sim/systems.js";
import { createFdm } from "../../sim/fdm.js";
import { createAirdata } from "../../sim/airdata.js";
import { createAutopilot } from "../../sim/autopilot.js";
import { createGround } from "../../sim/ground.js";
import { createNav } from "../../sim/nav.js";
import { createSimHook } from "../../sim/hook.js";
import { soundParams, audioConsts } from "../../site/v2/flight/audio.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (f) => JSON.parse(fs.readFileSync(ROOT + f, "utf8"));
const CONTROLS = J("data/cockpit-controls.json"), AV = J("data/avionics.json"), W = J("data/world.json");
const P = makeParams(J("data/c172s-training-values.json"));
const PK = W.airports[0].parking[0], GROUND = createGround(W, createNav(W));

function rig({ missions = false } = {}) {
  const makeSys = (start, env) => createSystems(P, { controls: CONTROLS, variant: "2023+", seed: 1, start, env, avionics: AV, world: W });
  const fdm = createFdm(P, { ground: GROUND, world: W, state: { x_m: PK.pos[0], z_m: PK.pos[1], hdg_deg: PK.hdg, onGround: true } });
  const loop = createLoop({ P, sys: makeSys("cold"), fdm, airdata: createAirdata(P), autopilot: createAutopilot(P) });
  const hook = createSimHook({ P, loop, world: W, makeSys, ...(missions ? { missions: J("data/missions.json"), checklists: J("data/checklists.json") } : {}) });
  hook.pause();
  return { hook, loop };
}
const press = (loop, k) => { loop.sys.press(k); loop.sys.release(k); };
// a cruise at 3000 ft (the systems' air start) with the autopilot holding heading and altitude
function cruise() {
  const r = rig();
  r.hook.airStart();
  r.hook.step(120);
  press(r.loop, "ap.key_ap"); press(r.loop, "ap.key_hdg_mode"); press(r.loop, "ap.key_alt");
  r.hook.step(120 * 30);
  assert.equal(r.loop.sys.out.ap.on, true);
  return r;
}
// the same state in two rigs: one flies on, the other is held first
function pair(make) {
  const A = make(), B = make();
  assert.deepStrictEqual(B.loop.serialize(), A.loop.serialize(), "the two start with the same bits");
  return [A, B];
}
const still = (loop) => JSON.stringify({ fdm: loop.fdm.serialize(), ad: loop.airdata.serialize(), ap: loop.autopilot.serialize(), t: loop.t });
// how far two flights are apart, step by step for s seconds
function apart(A, B, s) {
  const d = { pitch: 0, roll: 0, hdg: 0, msl_ft: 0, ktas: 0, vs_fpm: 0, kias: 0, alt_ft: 0 };
  for (let i = 0; i < s * 120; i++) {
    const a = A.hook.step(1), b = B.hook.step(1);
    for (const k of Object.keys(d)) { const x = Math.abs(a[k] - b[k]); d[k] = Math.max(d[k], k === "hdg" ? Math.min(x, 360 - x) : x); }
  }
  return d;
}
const say = (d) => Object.entries(d).map(([k, v]) => `${k} ${v.toExponential(1)}`).join(", ");

test("held: 30 s change nothing of the flight model, the air data and the servos, while the systems step", () => {
  const { hook, loop } = cruise();
  const s0 = still(loop), sys0 = loop.sys.out, f0 = { ...sys0.fuel }, h0 = sys0.eng.hobbs_h, used0 = sys0.av.mfd.engine.galUsed, st0 = loop.sys.out.t;
  assert.equal(loop.held, false);
  assert.equal(loop.hold(true), true);
  const clock0 = loop.clock;
  loop.events();
  hook.step(120 * 30);
  const o = loop.sys.out;
  assert.equal(still(loop), s0, "not one bit of the aircraft's motion");
  assert.ok(o.t - st0 > 29.9, "the systems stepped");
  assert.ok(Math.abs(loop.clock - clock0 - 30) < 1e-6, "the displays' clock went on");
  assert.ok(o.eng.running && o.eng.rpm > 1500, `the engine runs: ${o.eng.rpm}`);
  assert.deepEqual({ l: o.fuel.l_gal, r: o.fuel.r_gal }, { l: f0.l_gal, r: f0.r_gal }, "no fuel burnt");
  assert.equal(o.eng.hobbs_h, h0, "no hour metered");
  assert.equal(o.av.mfd.engine.galUsed, used0, "the fuel totalizer stands too");
  assert.deepEqual(loop.events().filter((e) => e.src === "fdm" || e.kind === "sound" || e.kind === "ap_disc"), [], "no event of the flight, no alert");
  assert.equal(loop.env.held, true);
  assert.equal(loop.prevKin, null);
});

test("released in the cruise with the autopilot on: the first second and the first minute are the unheld flight's", (t) => {
  const [A, B] = pair(cruise);
  B.loop.hold(true);
  B.hook.step(120 * 30);
  B.loop.hold(false);
  assert.equal(B.loop.env.held, undefined, "nothing of the held env is left");
  const d1 = apart(A, B, 1);
  t.diagnostic(`1 s: ${say(d1)}`);
  assert.ok(d1.pitch < 0.01 && d1.roll < 0.01 && d1.hdg < 0.01 && d1.msl_ft < 0.05 && d1.ktas < 0.01 && d1.vs_fpm < 2 && d1.kias < 0.01 && d1.alt_ft < 0.05, say(d1));
  const d2 = apart(A, B, 60);
  t.diagnostic(`60 s: ${say(d2)}`);
  assert.ok(d2.pitch < 0.1 && d2.msl_ft < 2 && d2.ktas < 0.2 && d2.vs_fpm < 25, say(d2));
  assert.equal(B.loop.sys.out.ap.on, true);
  assert.equal(B.loop.sys.out.ap.vert.active, "ALT");
});

test("released in a climb with an altitude armed: no captured mode, no wound-up servo, and the level-off is the same", (t) => {
  const climb = () => {
    const r = cruise();
    const alt = r.hook.state().alt_ft;
    r.loop.sys.set("ap.alt_sel", Math.round(alt / 100) * 100 + 500);
    press(r.loop, "ap.key_vs");
    for (let i = 0; i < 5; i++) press(r.loop, "ap.key_up");
    r.hook.step(120 * 12);
    return r;
  };
  const [A, B] = pair(climb);
  const vs = A.hook.state().vs_fpm;
  assert.ok(vs > 200, `climbing: ${vs}`);
  const m0 = B.loop.sys.out.ap.vert.active, i0 = B.loop.autopilot.state().pitch.integ;
  B.loop.hold(true);
  B.hook.step(120 * 60);
  assert.equal(B.loop.sys.out.ap.vert.active, m0, "a minute of standing still captures nothing");
  assert.equal(B.loop.autopilot.state().pitch.integ, i0);
  assert.deepEqual(B.loop.sys.out.ap.alerts, A.loop.sys.out.ap.alerts, "no mistrim alert");
  assert.ok(Math.abs(B.hook.state().vs_fpm - vs) < 1e-9, "the vertical speed shown stays");
  B.loop.hold(false);
  const d1 = apart(A, B, 1);
  t.diagnostic(`1 s: ${say(d1)}`);
  assert.ok(d1.pitch < 0.02 && d1.msl_ft < 0.1 && d1.ktas < 0.02 && d1.vs_fpm < 5 && d1.kias < 0.02, say(d1));
  const d2 = apart(A, B, 90);
  t.diagnostic(`90 s: ${say(d2)}`);
  assert.ok(d2.msl_ft < 10, say(d2));
  assert.equal(B.loop.sys.out.ap.vert.active, A.loop.sys.out.ap.vert.active);
});

test("held: what stops an engine stops it, in the unheld one's time, and the tanks and the hour meter stand", (t) => {
  const unusable = P.v("fuel.per_tank") - P.v("fuel.usable_per_tank");
  // the ramp with the engine running and the brake set; f = what the student does; → the seconds until it stops (null: it runs on)
  const stop = (held, f, over) => {
    const { hook, loop } = rig();
    loop.setSys(createSystems(P, { controls: CONTROLS, variant: "2023+", seed: 1, start: "running", avionics: AV, world: W, env: { onGround: true, tas_ms: 0 }, ...over }));
    hook.input({ park: "SET" });
    hook.step(120);
    if (held) loop.hold(true);
    const o = loop.sys.out, f0 = { l: o.fuel.l_gal, r: o.fuel.r_gal, h: o.eng.hobbs_h };
    f(loop.sys);
    let s = 0;
    while (loop.sys.out.eng.running && s < 300) { hook.step(60); s += 0.5; }
    const e = loop.sys.out;
    if (held) assert.deepEqual({ l: e.fuel.l_gal, r: e.fuel.r_gal, h: e.eng.hobbs_h }, f0, "no fuel out of the tanks, no hour metered");
    return e.eng.running ? null : s;
  };
  const ways = {
    "fuel shutoff OFF": [(s) => s.set("fuel.shutoff", "OFF")],
    "mixture pulled": [(s) => s.set("eng.mixture", 0)],
    "magnetos OFF": [(s) => s.set("eng.mags", "OFF")],
    "selector on the empty tank": [(s) => s.set("fuel.selector", "LEFT"), { fuel_gal: [unusable, 20] }],
  };
  for (const [name, [f, over]] of Object.entries(ways)) {
    const free = stop(false, f, over), held = stop(true, f, over);
    t.diagnostic(`${name}: ${free} s, held ${held} s`);
    assert.ok(free != null, `${name}: the unheld engine stops`);
    assert.ok(held != null && Math.abs(held - free) <= Math.max(1, free * 0.05), `${name}: held ${held} s, unheld ${free} s`);
  }
  assert.equal(stop(true, () => {}), null, "left alone it runs on");
});

test("on the ground with the engine running: held it does not roll, released it rolls as it did", () => {
  const make = () => {
    const r = rig();
    r.loop.setSys(createSystems(P, { controls: CONTROLS, variant: "2023+", seed: 1, start: "running", avionics: AV, world: W, env: { onGround: true, tas_ms: 0 } }));
    r.hook.teleport("rwy_27");
    r.hook.input({ park: "OFF", throttle: 0.5 });
    r.hook.step(120 * 3);
    return r;
  };
  const [A, B] = pair(make);
  const a0 = A.hook.state();
  assert.ok(a0.gs_kt > 1, `rolling: ${a0.gs_kt}`);
  B.loop.hold(true);
  const b = B.hook.step(120 * 30);
  assert.equal(b.x_m, a0.x_m); assert.equal(b.gs_kt, a0.gs_kt); assert.equal(b.held, true);
  B.loop.hold(false);
  const d = apart(A, B, 1);
  assert.ok(d.ktas < 0.05 && d.pitch < 0.02 && d.hdg < 0.02, say(d));
});

test("a control moved while held acts from the release on, and nothing jumps", () => {
  const { hook, loop } = cruise();
  loop.hold(true);
  press(loop, "ap.key_ap");
  hook.input({ throttle: 0.2, flaps: 10 });
  const h = hook.step(120 * 10);
  assert.equal(loop.sys.out.ap.on, false, "the autopilot's key works held");
  assert.ok(loop.sys.out.flaps_deg === 10, "the flaps ran");
  loop.hold(false);
  const s = hook.step(1);
  assert.ok(Math.abs(s.pitch - h.pitch) < 0.05 && Math.abs(s.ktas - h.ktas) < 0.05 && Math.abs(s.msl_ft - h.msl_ft) < 0.2);
  const e = hook.step(120 * 5);
  assert.ok(e.kias < h.kias - 2, `it slows down now: ${h.kias} to ${e.kias}`);
});

test("a teleport while held: the instruments settle at the new place at once, and the release starts there", () => {
  const { hook, loop } = cruise();
  loop.hold(true);
  hook.teleport("rwy_27");
  const s = hook.step(1), e = hook.step(120);
  assert.ok(s.onGround && s.kias < 1 && Math.abs(s.alt_ft - e.alt_ft) < 0.01, `${s.alt_ft} ${e.alt_ft}`);
  assert.equal(loop.held, true, "a teleport does not release");
  loop.hold(false);
  const r = hook.step(120);
  assert.ok(Math.abs(r.x_m - e.x_m) < 0.05 && r.gs_kt < 0.2, "standing with the brake set");
});

test("the frame: held it advances the systems in whole steps; pause stops it; neither change replays time", () => {
  const { loop } = cruise();
  loop.resume();
  loop.advance(0.012);
  loop.hold(true);
  const t0 = loop.t, n0 = loop.steps;
  assert.equal(loop.alpha, 0);
  assert.ok(loop.advance(0.05) >= 5 && loop.steps > n0);
  assert.equal(loop.t, t0); assert.equal(loop.prevKin, null);
  loop.pause();
  assert.equal(loop.advance(0.05), 0);
  loop.resume(); loop.hold(false);
  assert.equal(loop.alpha, 0);
  assert.equal(loop.advance(1 / 120), 1);
  assert.ok(loop.prevKin, "the blend is back with the first step");
});

test("the sliders' overlay is the held aircraft's only, and is gone with the release", () => {
  const { hook, loop } = cruise();
  loop.setOverlay({ ias_kt: 12 });
  hook.step(1);
  assert.notEqual(loop.env.ias_kt, 12, "not in flight");
  loop.hold(true);
  loop.setOverlay({ ias_kt: 12, pitch_deg: 5 });
  hook.step(1);
  assert.equal(loop.env.ias_kt, 12); assert.equal(loop.env.pitch_deg, 5);
  loop.hold(false);
  hook.step(1);
  assert.ok(loop.env.ias_kt > 60 && loop.env.pitch_deg !== 5);
});

test("serialize while held: the snapshot is the aircraft's, without the view; restored it flies the same second", () => {
  const { hook, loop } = cruise();
  loop.hold(true);
  hook.step(240);
  const snap = JSON.parse(JSON.stringify(loop.serialize()));
  assert.ok(!("held" in snap), "the hold is the page's view, not the aircraft's state");
  const B = cruise();
  B.loop.restore(snap);
  assert.equal(B.loop.held, false, "a restore does not change the view");
  loop.hold(false);
  const d = apart({ hook }, B, 1);
  assert.deepEqual(Object.values(d), Object.values(d).map(() => 0), say(d));
  assert.deepStrictEqual(B.loop.serialize(), loop.serialize());
});

test("a mission stands while held: no time, no phase, no mark, no hint; and it goes on after", () => {
  const { hook, loop } = rig({ missions: true });
  const m = J("data/missions.json").missions.find((x) => x.id.startsWith("m4")) || J("data/missions.json").missions[4];
  hook.mission.start(m.id, { seed: 1 });
  hook.step(120 * 2);
  const s0 = JSON.stringify(hook.mission.serialize());
  hook.mission.events();
  loop.hold(true);
  hook.step(120 * 40);
  assert.deepEqual(hook.mission.drive(), []);
  assert.deepEqual(hook.mission.tick("nothing"), [], "a step of the mission does nothing held");
  assert.deepEqual(hook.mission.events(), []);
  assert.equal(JSON.stringify(hook.mission.serialize()), s0, "the mission's state has not moved");
  loop.hold(false);
  hook.step(120 * 2);
  assert.notEqual(JSON.stringify(hook.mission.serialize()), s0, "it goes on");
});

test("«take me there» of a held mission does nothing and counts no aid", () => {
  const { hook, loop } = rig({ missions: true });
  hook.mission.start("m1_start", { seed: 1 });
  hook.step(120);
  assert.ok(hook.mission.current().control, "there is an element to be taken to");
  loop.hold(true);
  assert.equal(hook.mission.takeMe(), null);
  assert.equal(hook.mission.state().aids, 0);
  loop.hold(false);
  assert.equal(hook.mission.takeMe().control, hook.mission.current().control);
  assert.equal(hook.mission.state().aids, 1);
});

test("the still aircraft is quiet: the engine goes on, no wind, rumble, stall horn or marker", () => {
  const K = audioConsts(P), out = { eng: { rpm: 2400, power_hp: 120, running: true }, av: { audio: { markerTone: "O" } } };
  const env = { t: 1, tas_ms: 50, gs_kt: 60, onGround: true, horn: true };
  const a = soundParams(out, env, [], null, K), b = soundParams(out, { ...env, held: true }, [], null, K);
  assert.ok(a.wind.gain > 0 && a.rumble.gain > 0 && a.horn.gain > 0 && a.marker.gain > 0);
  assert.deepEqual([b.wind.gain, b.rumble.gain, b.horn.gain, b.marker.gain], [0, 0, 0, 0]);
  assert.equal(b.engine.gain, a.engine.gain);
});
