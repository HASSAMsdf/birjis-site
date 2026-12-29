// node --test tests/sim/ : the six controls the hand moves in the 3D cockpit (the wheel, the throttle, the mixture, the flap lever and
// its indicator, the trim wheel and its indicator, the pedals with their toe brakes) stand where the systems say they stand. Each value
// is driven the way the page drives it (sys.set, the page's keyboard model, the autopilot in the running flight loop), then read as the
// place of the drawn part: the right way, by the amount of its row in data/c172s-training-values.json, and still when nothing moves.
// The real modules, bundled as the site bundles them (three = three r187); no renderer, no picture.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";
import { makeParams } from "../../sim/params.js";
import { createSystems } from "../../sim/systems.js";
import { createEngine } from "../../sim/engine.js";
import { createFdm } from "../../sim/fdm.js";
import { createAirdata } from "../../sim/airdata.js";
import { createAutopilot } from "../../sim/autopilot.js";
import { createLoop } from "../../sim/loop.js";
import { createGround } from "../../sim/ground.js";
import { createNav } from "../../sim/nav.js";
import { trim } from "../../sim/trim.js";
import { KT, FT, air } from "../../sim/atmosphere.js";
import { createInputModel } from "../../site/v2/flight/controls.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (p) => JSON.parse(fs.readFileSync(ROOT + p, "utf8"));
const built = await esbuild.build({
  stdin: { contents: 'export * as THREE from "three"; export { createCockpit } from "./site/v2/flight/cockpit3d.js"; export { createNose } from "./site/v2/flight/nose3d.js";', resolveDir: ROOT },
  bundle: true, write: false, format: "esm", logLevel: "silent", alias: { three: path.join(ROOT, "node_modules/three-v2/build/three.module.js") },
});
const { THREE, createCockpit, createNose } = await import("data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64"));
const P = makeParams(J("data/c172s-training-values.json")), CONTROLS = J("data/cockpit-controls.json"), AV = J("data/avionics.json"), W = J("data/world.json");
const D2R = Math.PI / 180, SIX = ["yoke", "throttle", "mixture", "flaps", "trim", "pedals"];
const near = (a, b, e, what) => assert.ok(Math.abs(a - b) <= e, `${what}: ${a} is not ${b} (± ${e})`);

function deck(sys) {
  const cp = createCockpit({ P, controls: CONTROLS, variant: "2023+", detail: "high" });
  const show = (o = {}) => cp.update(sys.sw, sys.out, { dt: 0, held: sys.held, ...o });
  show();
  // the matrix of one drawn part in the cockpit (metres, +x right, +y up, +z to the pilot)
  const M = (id, role, copy = 0) => new THREE.Matrix4().fromArray(cp.parts(id).find((p) => p.role === role && p.copy === copy).m);
  const at = (id, role, v = [0, 0, 0], copy = 0) => new THREE.Vector3(...v).applyMatrix4(M(id, role, copy));
  const frame = (id) => cp.layout.frame(cp.layout.byId.get(id)), off = (id, p) => { const f = frame(id); return p.clone().sub(new THREE.Vector3(...f.p)); };
  // how far a part stands off its panel, and how far up along its own face
  const out = (id, p) => off(id, p).dot(new THREE.Vector3(...frame(id).n)), up = (id, p) => off(id, p).dot(new THREE.Vector3(...frame(id).up));
  return { cp, L: cp.layout, show, M, at, out, up, all: () => JSON.stringify(cp.ids.map((id) => cp.parts(id).map((p) => p.m))) };
}
const ground = () => createSystems(P, { controls: CONTROLS, variant: "2023+", seed: 1, start: "running", avionics: AV, world: W });
// what the wheel shows: how far it stands towards the pilot from the middle (m) and its turn (rad, + = right, clockwise for the pilot)
function wheelAt(d, copy = 0) {
  const c = d.at("yoke", "yoke", [0, 0, 0], copy), r = d.at("yoke", "yoke", [1, 0, 0], copy).sub(c), hub = d.L.yoke(copy).hub;
  near(c.x, hub[0], 1e-5, "the wheel stays on its shaft (x)"); near(c.y, hub[1], 1e-5, "the wheel stays on its shaft (y)");
  return { pull: c.z - hub[2], turn: Math.atan2(-r.y, r.x) };
}

test("the wheel: pulled it comes to the pilot, right it turns clockwise, by its rows; both wheels move as one and their shafts follow", () => {
  const sys = ground(), d = deck(sys), T = P.v("ck.yoke_travel_m"), R = P.v("ck.yoke_roll_deg") * D2R;
  const long = (copy) => d.at("yoke", "yokeShaft", [0, 0, 1], copy).z - d.at("yoke", "yokeShaft", [0, 0, 0], copy).z, l0 = [long(0), long(1)];
  for (const [p, r] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.4, -0.3], [-0.25, 0.8]]) {
    sys.set("ctl.yoke", [p, r]); d.show();
    for (const copy of [0, 1]) {
      const w = wheelAt(d, copy);
      near(w.pull, p * T, 1e-5, `pitch ${p}, wheel ${copy}`); near(w.turn, r * R, 1e-4, `roll ${r}, wheel ${copy}`);
      near(long(copy) - l0[copy], p * T, 1e-5, `the shaft of wheel ${copy} at pitch ${p}`);
    }
  }
  sys.set("ctl.yoke", [5, -5]); d.show();
  near(wheelAt(d).pull, T, 1e-5, "past the stop"); near(wheelAt(d).turn, -R, 1e-4, "past the stop");
  // the switches on the grips ride with the wheel
  sys.set("ctl.yoke", [0, 0]); d.show(); const a = d.at("ap_disc", "key"), hub = d.L.yoke(0).hub;
  sys.set("ctl.yoke", [0.5, 1]); d.show(); const b = d.at("ap_disc", "key"), x = a.x - hub[0], y = a.y - hub[1];
  near(b.x, hub[0] + x * Math.cos(R) + y * Math.sin(R), 1e-5, "the disconnect switch turns with the wheel (x)");
  near(b.y, hub[1] - x * Math.sin(R) + y * Math.cos(R), 1e-5, "the disconnect switch turns with the wheel (y)");
  near(b.z - a.z, 0.5 * T, 1e-5, "the disconnect switch comes with the wheel");
});

test("throttle and mixture: full forward (1) stands at the panel, pulled out (0) by the lever's travel, evenly between, with the shaft under the knob", () => {
  const sys = ground(), d = deck(sys), T = P.v("eng.throttle_travel_in") * 0.0254;
  for (const [id, key] of [["throttle", "eng.throttle"], ["mixture", "eng.mixture"]]) {
    const other = id === "throttle" ? "mixture" : "throttle", z = () => d.out(id, d.at(id, "pullRound"));
    sys.set(key, 1); d.show(); const z1 = z(), still = d.out(other, d.at(other, "pullRound"));
    for (const v of [1, 0.75, 0.5, 0.1, 0]) {
      sys.set(key, v); d.show();
      near(z() - z1, (1 - v) * T, 1e-5, `${id} ${v}`);
      if (v < 1) near(d.out(id, d.at(id, "pullShaft", [0, 0, 1])), z() + 0.002, 1e-5, `the end of the ${id}'s shaft is in its knob at ${v}`);
    }
    near(d.out(other, d.at(other, "pullRound")), still, 1e-6, `the ${other} stays`);
  }
});

test("flaps: the lever stands at the chosen position's mark at once, the indicator follows the flaps themselves (IM 7-31: the motor's time)", () => {
  const sys = ground(), d = deck(sys), c = d.L.byId.get("flaps"), r = d.L.rect(c), k = d.L.frame(c).k;
  const lever = () => d.up("flaps", d.at("flaps", "flapHandle")), ind = () => d.up("flaps", d.at("flaps", "flapInd"));
  let last = Infinity;
  P.v("flaps.positions").forEach((deg, i) => {
    sys.set("ctl.flaps_cmd", deg); d.show();
    near(lever(), -(d.L.flapDetentV(c, i) - r[1]) * k, 1e-5, `the lever at ${deg}°`); assert.ok(lever() < last - 0.005, `${deg}° is lower on the plate`); last = lever();
  });
  sys.set("ctl.flaps_cmd", 0); for (let i = 0; i < 3000; i++) sys.step(1 / 60, {}); d.show();
  near(sys.out.flaps_deg, 0, 1e-6, "the flaps are up"); const top = ind();
  sys.set("ctl.flaps_cmd", 30); sys.step(0, {}); d.show(); near(ind(), top, 1e-5, "the indicator has not left 0 yet");
  let y = ind(), n = 0;
  while (sys.out.flaps_deg < 30 && n++ < 3000) { sys.step(1 / 60, {}); d.show(); const q = ind(); assert.ok(q <= y + 1e-9, "the indicator goes down only"); y = q; if (n === 60) near(q, -(d.L.flapIndicatorV(c, Math.round(sys.out.flaps_deg * 10) / 10) - r[1]) * k, 1e-5, `after one second, at ${sys.out.flaps_deg.toFixed(1)}°`); }
  near(sys.out.flaps_deg, 30, 1e-6, "the flaps are down"); assert.ok(n > 60, `the motor took ${n} steps of 1/60 s`); assert.ok(y < top - 0.015, `the indicator went ${((top - y) * 1000).toFixed(1)} mm down`);
  // no power: the lever moves, the flaps and their indicator stay
  sys.set("elec.bat", "OFF"); sys.set("elec.alt", "OFF"); sys.set("ctl.flaps_cmd", 0); for (let i = 0; i < 300; i++) sys.step(1 / 60, {}); d.show();
  near(lever(), -(d.L.flapDetentV(c, 0) - r[1]) * k, 1e-5, "the lever without power"); near(ind(), y, 1e-5, "the indicator without power");
});

test("the trim wheel: nose up turns the near side down (forward = nose down, IM 7-24), by its turns; its indicator goes to the marked end", () => {
  const sys = ground(), d = deck(sys), turns = P.v("ck.trim_wheel_turns");
  const turn = () => { const c = d.at("trim", "trim"), e = d.at("trim", "trim", [0, 0, 1]).sub(c); return Math.atan2(-e.dot(new THREE.Vector3(...d.L.frame(d.L.byId.get("trim")).up)), e.dot(new THREE.Vector3(...d.L.frame(d.L.byId.get("trim")).n))); };
  const ind = () => d.up("trim", d.at("trim", "trimInd"));
  sys.set("ctl.trim", 0); sys.step(0, {}); d.show(); near(turn(), 0, 1e-5, "neutral"); const i0 = ind();   // wherever the panel's paint has the middle of its scale
  for (const v of [0.02, -0.02, 0.1, -0.1]) { sys.set("ctl.trim", v); sys.step(0, {}); d.show(); near(turn(), v * turns * 2 * Math.PI, 1e-4, `trim ${v}`); assert.equal(Math.sign(ind() - i0), -Math.sign(v), `the indicator at ${v}`); }
  // on through its turns: a small step at a time never turns it back
  let q = -1; sys.set("ctl.trim", q); d.show(); let a = turn(), sum = 0;
  while (q < 1 - 1e-9) { q = Math.min(1, q + 0.05); sys.set("ctl.trim", q); d.show(); let da = turn() - a; if (da < -Math.PI) da += 2 * Math.PI; assert.ok(da > 0, `it turns on at ${q.toFixed(2)}`); sum += da; a = turn(); }
  near(sum, 2 * turns * 2 * Math.PI, 1e-3, "from one end to the other");
  const h = d.L.frame(d.L.byId.get("trim")).h, end = (v) => { sys.set("ctl.trim", v); sys.step(0, {}); d.show(); return ind() - i0; }, up = end(1), dn = end(-1);
  near(up, -dn, 1e-6, "as far one way as the other"); assert.ok(up < -0.12 * h && i0 + up > -h / 2, "full nose up: the indicator is near the UP end");
});

test("the pedals: right rudder puts the right one forward and the left one back by the same way; a toe brake tips its own plate only", () => {
  const sys = ground(), d = deck(sys), T = P.v("ck.pedal_travel_m"), toe = P.v("ck.toe_brake_deg") * D2R;
  const hinge = (side, copy) => d.at("pedals", side, [0, 0, 0], copy), lean = (side, copy) => { const e = d.at("pedals", side, [0, 1, 0], copy).sub(hinge(side, copy)); return Math.atan2(-e.z, e.y); };
  const z0 = [0, 1].map((c) => [hinge("pedL", c).z, hinge("pedR", c).z]), tl = lean("pedL", 0);
  for (const r of [1, -1, 0.3, 0]) { sys.set("ctl.pedals", [r, 0, 0]); d.show();
    for (const c of [0, 1]) { near(hinge("pedR", c).z - z0[c][1], -r * T, 1e-5, `rudder ${r}: the right pedal of pilot ${c}`); near(hinge("pedL", c).z - z0[c][0], r * T, 1e-5, `rudder ${r}: the left pedal of pilot ${c}`); near(lean("pedL", c), tl, 1e-5, "no toe brake"); } }
  for (const [l, b] of [[1, 0], [0, 1], [0.5, 0.5]]) { sys.set("ctl.pedals", [0, l, b]); d.show();
    near(lean("pedL", 0) - tl, l * toe, 1e-4, `left toe brake ${l}`); near(lean("pedR", 0) - tl, b * toe, 1e-4, `right toe brake ${b}`); near(hinge("pedL", 0).z, z0[0][0], 1e-6, "the brake does not push the rudder"); }
  // the arm reaches the pedal's hinge wherever it stands
  sys.set("ctl.pedals", [0.7, 0, 0]); d.show();
  for (const [arm, ped] of [["armL", "pedL"], ["armR", "pedR"]]) assert.ok(d.at("pedals", arm, [0, 0, 1]).distanceTo(hinge(ped, 0)) < 1e-4, `${arm} holds its pedal`);
});

test("the keyboard moves the same parts: arrows the wheel, X the pedals, B the brakes, PageUp / F7 / End the levers and the trim", () => {
  const sys = ground(), d = deck(sys), m = createInputModel({ P, controls: CONTROLS, settings: { yokeSens: "high" } });
  const apply = (sets) => { for (const [id, v] of sets) sys.set(id, v); };
  const hold = (code, s) => { apply(m.key(code, true, {}, sys.sw).sets); for (let i = 0; i < s * 60; i++) apply(m.tick(1 / 60, { sw: sys.sw }).sets); sys.step(0, {}); d.show(); };
  const let_ = (code) => { apply(m.key(code, false, {}, sys.sw).sets); for (let i = 0; i < 120; i++) apply(m.tick(1 / 60, { sw: sys.sw }).sets); sys.step(0, {}); d.show(); };
  hold("ArrowDown", 1); assert.ok(wheelAt(d).pull > 0.9 * P.v("ck.yoke_travel_m"), "arrow down pulls the wheel out"); let_("ArrowDown"); near(wheelAt(d).pull, 0, 1e-5, "let go: back to the middle");
  hold("ArrowRight", 1); assert.ok(wheelAt(d).turn > 0.9 * P.v("ck.yoke_roll_deg") * D2R, "arrow right turns it right"); let_("ArrowRight"); near(wheelAt(d).turn, 0, 1e-5, "let go: level");
  const z = (s) => d.at("pedals", s).z, r0 = z("pedR"); hold("KeyX", 1); assert.ok(z("pedR") < r0 - 0.9 * P.v("ck.pedal_travel_m"), "X: the right pedal goes forward"); let_("KeyX"); near(z("pedR"), r0, 1e-5, "let go");
  const top = () => d.at("pedals", "pedL", [0, 1, 0]).z, t0 = top(); hold("KeyB", 0.1); assert.ok(top() < t0 - 0.1, "B tips the plates"); let_("KeyB"); near(top(), t0, 1e-5, "let go");
  const thr = () => d.out("throttle", d.at("throttle", "pullRound")), a = thr(), v0 = sys.sw["eng.throttle"]; hold("PageUp", 0.5); let_("PageUp");
  assert.ok(sys.sw["eng.throttle"] > v0 && thr() < a - 1e-3, "PageUp pushes the throttle in");
  const fl = () => d.up("flaps", d.at("flaps", "flapHandle")), f0 = fl(); hold("F7", 0); let_("F7"); assert.ok(fl() < f0 - 0.005, "F7 moves the flap lever down one");
  const tr = () => d.up("trim", d.at("trim", "trimInd")), q0 = tr(); hold("End", 1); let_("End"); assert.ok(sys.sw["ctl.trim"] > 0 && tr() < q0, "End trims the nose up");
});

test("with the autopilot flying, the wheel stands where its servos hold the controls, and the trim wheel turns as it trims", () => {
  const nav = createNav(W), fdm = createFdm(P, { ground: createGround(W, nav), world: W }), alt = 4000, a = air(alt * FT);
  const sys = createSystems(P, { controls: CONTROLS, variant: "2023+", seed: 1, start: "air", env: { tas_ms: 100 * KT, rho: a.rho, oat_c: a.oat_c, alt_ft: alt, onGround: false }, avionics: AV, world: W });
  const r = trim(P, fdm, { alt_ft: alt, hdg_deg: 0, x_m: 0, z_m: -3000, kias: 100, fuel: { l_gal: sys.out.fuel.l_gal, r_gal: sys.out.fuel.r_gal } });
  assert.ok(r.ok, r.why);
  const s0 = fdm.sens();
  sys.set("eng.throttle", createEngine(P).throttleAt(r.eng.rpm, sys.sw["eng.mixture"], s0.rho, s0.tas_ms));
  sys.set("ctl.trim", r.ctl.trim); sys.set("ctl.yoke", [r.ctl.elevator, r.ctl.aileron]); sys.set("ctl.pedals", [r.ctl.rudder, 0, 0]);
  const loop = createLoop({ P, sys, fdm, airdata: createAirdata(P), autopilot: createAutopilot(P) }), d = deck(sys);
  const T = P.v("ck.yoke_travel_m"), R = P.v("ck.yoke_roll_deg") * D2R, run = (s) => { for (let i = 0; i < s * 120; i++) loop.step(); };
  const key = (k) => { sys.press(k); sys.release(k); };
  run(0.5); d.show({ servo: loop.servo }); near(wheelAt(d).turn, sys.sw["ctl.yoke"][1] * R, 1e-4, "by hand the servos add nothing");
  key("ap.key_ap"); run(1); key("ap.key_hdg_mode"); sys.turn("ap.hdg_bug", 90); let right = 0, spread = 0, trimmed = 0; const t0 = sys.sw["ctl.trim"];
  key("ap.key_vs"); for (let i = 0; i < 5; i++) key("ap.key_up");
  for (let i = 0; i < 200; i++) {
    run(0.1); d.show({ servo: loop.servo });
    const y = sys.sw["ctl.yoke"], w = wheelAt(d), e = Math.max(-1, Math.min(1, y[0] + loop.servo.elevator)), l = Math.max(-1, Math.min(1, y[1] + loop.servo.aileron));
    near(w.pull, e * T, 1e-5, `the wheel in pitch at ${i / 10} s`); near(w.turn, l * R, 1e-4, `the wheel in roll at ${i / 10} s`);
    right = Math.max(right, w.turn); spread = Math.max(spread, Math.abs(w.pull - y[0] * T)); trimmed = Math.max(trimmed, Math.abs(sys.sw["ctl.trim"] - t0));
  }
  assert.equal(sys.out.ap.on, true, "the autopilot is on");
  assert.ok(right > 0.5 * D2R, `a turn to the right turns the wheel right (${(right / D2R).toFixed(1)}°)`);
  assert.ok(spread > 5e-4, `the climb moves the wheel (${(spread * 1000).toFixed(1)} mm)`);
  assert.ok(trimmed > 0, "the autopilot trims, so the trim wheel turned");
});

test("nothing moves when nothing changed: the same state again redraws nothing, and one control's move leaves the others alone", () => {
  const sys = ground(), d = deck(sys);
  sys.set("ctl.yoke", [0.2, -0.1]); sys.set("ctl.trim", 0.13); sys.set("ctl.flaps_cmd", 10); sys.step(0, {}); d.show();
  const was = d.all();
  for (let i = 0; i < 5; i++) assert.equal(d.show(), false, "the same state asks for no new frame");
  assert.equal(d.show({ servo: { elevator: 0, aileron: 0 } }), false, "servos at rest neither"); assert.equal(d.show({ servo: null }), false);
  assert.equal(d.all(), was);
  const of = (id) => JSON.stringify(d.cp.parts(id).map((p) => p.m)), before = Object.fromEntries(d.cp.ids.map((id) => [id, of(id)]));
  const riders = new Set(CONTROLS.controls.filter((c) => d.L.mountOf(c)).map((c) => c.id));
  for (const [id, v] of [["yoke", [0.5, 0.5]], ["throttle", 0.33], ["mixture", 0.4], ["flaps", 20], ["trim", -0.4], ["pedals", [0.5, 0.2, 0]]]) {
    sys.set(d.L.byId.get(id).state_key, v); assert.equal(d.show(), true, `${id} moved`);
    for (const q of d.cp.ids) { const now = of(q); if (q !== id && !(id === "yoke" && riders.has(q))) assert.equal(now, before[q], `${id} moved ${q}`); else if (q === id) assert.notEqual(now, before[q]); before[q] = now; }
  }
  assert.ok(SIX.every((id) => d.cp.ids.includes(id)));
});

test("what the hand may press covers what is drawn: every point of a control lies in its pick boxes, at rest and moved, in both details", () => {
  // what is seen but not pressed: the shafts and the cord behind a knob or a wheel, the arms under the pedals, the pointers beside a plate, a handle's plate, the lamps;
  // nor what lies behind the panel's face (the hidden half of the trim wheel, the foot of a rocker)
  const NOT = new Set(["pullShaft", "yokeShaft", "yokeCord", "armL", "armR", "flapInd", "trimInd", "test", "elt", "bar", "glow", "plug", "socket"]), SLACK = 0.0025, bad = [];
  const PULLED = CONTROLS.controls.filter((c) => ["alt_static", "fuel_shutoff", "cb_ess_pfd", "cb_xfeed_warn"].includes(c.id)).map((c) => [c.state_key, c.positions.find((q) => q !== c.default)]);
  assert.equal(PULLED.length, 4);
  for (const detail of ["high", "low"]) {
    const sys = ground(), cp = createCockpit({ P, controls: CONTROLS, variant: "2023+", detail }), mesh = {}; cp.group.traverse((o) => { if (o.isInstancedMesh) mesh[o.name.replace(/^ck-/, "")] = o; });
    for (const [n, sets] of [["at rest", []], ["moved", [["ctl.yoke", [0.7, -0.6]], ["eng.throttle", 0.3], ["eng.mixture", 0.2], ["ctl.flaps_cmd", 20], ["ctl.trim", 0.6], ["ctl.pedals", [-0.8, 1, 0]], ["ctl.park", "SET"], ...PULLED]]]) {
      for (const [k, v] of sets) sys.set(k, v);
      cp.update(sys.sw, sys.out, { dt: 0, held: sys.held });
      for (const id of cp.ids) {
        const flat = !["yoke", "pedals"].includes(id) && !cp.layout.mountOf(cp.layout.byId.get(id)), f = cp.layout.frame(cp.layout.byId.get(id)), n0 = flat && new THREE.Vector3(...f.n), p0 = flat && new THREE.Vector3(...f.p);
        const boxes = cp.boxes(id).map((b) => ({ inv: new THREE.Matrix4().fromArray(b.m).invert(), h: b.h })), v = new THREE.Vector3(), u = new THREE.Vector3(); let worst = 0, role = "";
        for (const p of cp.parts(id)) {
          if (NOT.has(p.role) || p.hidden || !mesh[p.kind]) continue;
          const pos = mesh[p.kind].geometry.attributes.position, M = new THREE.Matrix4().fromArray(p.m); if (Math.abs(M.determinant()) < 1e-15) continue;
          for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(M); if (flat && u.copy(v).sub(p0).dot(n0) < 0) continue; let o = Infinity; for (const b of boxes) { u.copy(v).applyMatrix4(b.inv); o = Math.min(o, Math.max(Math.abs(u.x) - b.h[0], Math.abs(u.y) - b.h[1], Math.abs(u.z) - b.h[2])); } if (o > worst) { worst = o; role = p.role; } }
        }
        if (worst > SLACK) bad.push(`${detail} ${n} ${id} (${role}): ${(worst * 1000).toFixed(1)} mm outside`);
      }
    }
    cp.dispose();
  }
  assert.deepEqual(bad, []);
});

test("a switch of three positions tips the way its words say: the first sinks the top half, the last the bottom half (NOSE DN is the upper end of the trim switch)", () => {
  const s = ground(), d = deck(s);
  // how far the top edge of the drawn face stands out against the bottom edge
  const lean = (id, v) => { s.sw[d.L.byId.get(id).state_key] = v; d.show(); const role = d.cp.parts(id).map((q) => q.role).find((q) => q === "rocker" || q === "bat") || d.cp.parts(id)[0].role; return d.out(id, d.at(id, role, [0, 0.4, 0])) - d.out(id, d.at(id, role, [0, -0.4, 0])); };
  for (const [id, top, mid, foot] of [["elt", "ON", "AUTO", "RESET"], ["met_trim_a", "NOSE DN", "OFF", "NOSE UP"], ["met_trim_b", "NOSE DN", "OFF", "NOSE UP"]]) {
    near(lean(id, mid), 0, 1e-6, `${id} ${mid}`); assert.ok(lean(id, top) < -1e-5, `${id} ${top}: its top is pressed in`); assert.ok(lean(id, foot) > 1e-5, `${id} ${foot}: its foot is pressed in`);
  }
});

test("the cabin's shadows: redrawn when the wheel's move shows, not for the autopilot's small corrections every frame", () => {
  const s = ground(), d = deck(s); let sun = null; d.cp.setShadow(true); d.cp.group.traverse((o) => { if (o.name === "cockpit-sun") sun = o; });
  const asked = (servo) => { sun.shadow.needsUpdate = false; d.show({ servo }); return sun.shadow.needsUpdate; };
  assert.equal(asked({ elevator: 0, aileron: 0 }), false, "at rest");
  assert.deepEqual([0.005, 0.012, 0.004, 0.016].map((e) => asked({ elevator: e, aileron: -e })), [false, false, false, false], "small corrections");
  assert.equal(asked({ elevator: 0.03, aileron: 0 }), true, "a move that shows"); assert.equal(asked({ elevator: 0.035, aileron: 0 }), false); assert.equal(asked({ elevator: 0.06, aileron: 0 }), true, "small ones add up");
  s.sw["eng.throttle"] = 0.4; assert.equal(asked({ elevator: 0.06, aileron: 0 }), true, "the throttle's move");
});

test("the cockpit and the nose in front of it stay inside the budget in triangles (docs/cockpit-real-contract.md): every quality and model year", () => {
  for (const [quality, most] of [["high", 90000], ["low", 50000]]) for (const variant of ["2017-2022", "2023+"]) {
    const cp = createCockpit({ P, controls: CONTROLS, variant, detail: quality, quality }), n = createNose({ P, quality }); let sum = 0;
    for (const g of [cp.group, n.group]) g.traverse((o) => { if (o.isMesh && o.visible) sum += ((o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1); });
    assert.ok(sum > most * 0.5 && sum <= most, `${quality} ${variant}: ${sum} of ${most}`); cp.dispose(); n.dispose();
  }
});
