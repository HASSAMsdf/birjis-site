// node --test tests/sim/ : the hand on the 3D cockpit's controls (site/v2/flight/drag3d.js): what a drag of so many pixels does to each
// kind of control, a knob turned up and down or round, and the pointers: a tap is not a drag, one write a frame, the springs, a second
// finger, a cancelled pointer, a lost window. The travel on the screen is the real cockpit's (cockpit3d.js grip()); no browser here:
// the page itself is dragged in tests/flight_drag_test.js.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";
import { grabKind, mover, knobTurn, createGrab, GRAB_PX, CLICK_PX } from "../../site/v2/flight/drag3d.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (p) => JSON.parse(fs.readFileSync(ROOT + p, "utf8"));
const CONTROLS = J("data/cockpit-controls.json"), byId = new Map(CONTROLS.controls.map((c) => [c.id, c]));
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;

test("what each control is to the hand", () => {
  const k = (id) => grabKind(byId.get(id));
  assert.deepEqual(["yoke", "pedals", "throttle", "mixture", "cabin_heat", "alt_static", "fuel_shutoff", "parking_brake", "flaps", "trim", "com_outer", "chart_light"].map(k),
    ["wheel", "pedals", "pull", "pull", "pull", "latch", "latch", "latch", "lever", "rim", "knob", "knob"]);
  // switches, keys, breakers, displays, the fuel selector and the ignition key stay with the tap
  for (const id of ["master_bat", "beacon", "ap_disc", "pfd", "cb_xfeed_warn", "fuel_selector", "ignition"]) assert.equal(k(id), null, id);
  assert.equal(grabKind(null), null);
});

test("push-pull knobs follow the finger along their shaft: out is less throttle and mixture, but more cabin heat; the ends hold", () => {
  const G = { a: [100, 100], b: [100, 196] }, thr = mover("pull", byId.get("throttle"), G, 1);
  assert.equal(thr(0, 0), 1); assert.equal(thr(0, 48), 0.5); assert.equal(thr(0, 500), 0); assert.equal(thr(0, -50), 1); assert.equal(thr(70, 48), 0.5, "sideways is not along the shaft");
  assert.equal(mover("pull", byId.get("cabin_heat"), G, 0)(0, 48), 0.5);
  // a shaft that leans on the screen is pulled along its lean; a small one gets a stroke a hand can steer
  assert.equal(mover("pull", byId.get("throttle"), { a: [0, 0], b: [72, 96] }, 1)(60, 80), 0.209, "along the shaft"); assert.equal(mover("pull", byId.get("throttle"), { a: [0, 0], b: [72, 96] }, 1)(0, 100), 0.209, "straight down does as well"); assert.equal(mover("pull", byId.get("throttle"), { a: [0, 0], b: [0, 400] }, 1)(0, 80), 0.5, "close up the whole way is no longer than a finger's stroke");
  assert.equal(mover("pull", byId.get("throttle"), { a: [0, 0], b: [0, 20] }, 1)(0, 20), 0.792);
  assert.equal(mover("pull", byId.get("throttle"), { a: [0, 0], b: [0, 1] }, 1)(0, 48), 0.5, "seen end-on: down is out");
});

test("a handle with two places changes over half way; the flap lever stops at its positions; the trim wheel's near side goes with the finger", () => {
  const G = { a: [0, 0], b: [0, 100] }, alt = mover("latch", byId.get("alt_static"), G, "OFF"), back = mover("latch", byId.get("alt_static"), G, "ON");
  assert.deepEqual([alt(0, 0), alt(0, 45), alt(0, 60)], ["OFF", "OFF", "ON"]); assert.deepEqual([back(0, 0), back(0, -45), back(0, -60)], ["ON", "ON", "OFF"]);
  const fl = mover("lever", byId.get("flaps"), { a: [0, 0], b: [0, 90] }, 10);
  assert.deepEqual([-90, -20, 0, 10, 20, 40, 60, 300].map((y) => fl(0, y)), [0, 0, 10, 10, 20, 20, 30, 30]);
  const tr = mover("rim", byId.get("trim"), { a: [0, 0], b: [0, 300] }, 0.1);
  assert.ok(near(tr(0, 30), 0.2)); assert.ok(near(tr(0, -60), -0.1)); assert.equal(tr(0, 900), 1); assert.equal(tr(0, -900), -1);
});

test("the wheel: down pulls, up pushes, sideways turns; the pedals: each goes forward with the finger, and its upper edge is its toe brake", () => {
  const w = mover("wheel", byId.get("yoke"), { span: 400 }, [0, 0]);   // 0.45 of 400 px = 180 px for full deflection
  assert.deepEqual(w(0, 90), [0.5, 0]); assert.deepEqual(w(-180, 0), [0, -1]); assert.deepEqual(w(400, -400), [-1, 1]);
  assert.deepEqual(mover("wheel", byId.get("yoke"), { span: 400 }, [0.5, 0])(0, 45), [0.75, 0], "taken again while it springs back");
  const ped = (side, t, dy) => mover("pedals", byId.get("pedals"), { side, h: 100, t, heel: true }, null)(0, dy);
  assert.deepEqual(ped(1, 0.3, -50), [0.5, 0, 0]); assert.deepEqual(ped(-1, 0.3, -50), [-0.5, 0, 0]); assert.deepEqual(ped(1, 0.3, 50), [-0.5, 0, 0]);
  assert.deepEqual(ped(-1, 0.9, -100), [0, 1, 0]); assert.deepEqual(ped(1, 0.9, -40), [0, 0, 0.4]); assert.deepEqual(ped(1, 0.9, 40), [0, 0, 0], "a toe brake does not pull");
  assert.deepEqual(mover("pedals", byId.get("pedals"), { side: 1, h: 40, t: 0.9, heel: true }, null)(0, -56), [1, 0, 0], "a pedal too small on the screen has no edge of its own");
  assert.deepEqual(mover("pedals", byId.get("pedals"), { side: 1, h: 100, t: 0.9, heel: false }, null)(0, -100), [1, 0, 0], "from the seat only its upper part shows: that is the pedal");
});

test("a knob: 12 px up is a click, as before; round it, a click is its own angle, clockwise forward; a straight drag past it is no circle", () => {
  const G = { c: [0, 0], from: [30, 0], clickDeg: 15 }, a = knobTurn(G);
  assert.deepEqual([-11, -12, -36, 24].map((y) => a.to(0, y)), [0, 1, 3, -2]); assert.equal(CLICK_PX, 12);
  const circle = (deg, from = 0) => { const k = knobTurn({ c: [0, 0], from: [30 * Math.cos(from), 30 * Math.sin(from)], clickDeg: 15 }); let n = 0; const s = Math.sign(deg);
    for (let i = 0; i <= Math.abs(deg); i += 5) { const q = from + (s * i * Math.PI) / 180; n = k.to(30 * (Math.cos(q) - Math.cos(from)), 30 * (Math.sin(q) - Math.sin(from))); } return [k.round, n]; };
  for (const f of [0, 1, 2, 3, 4, 5]) { assert.deepEqual(circle(366, f), [true, 24], `clockwise from ${f}`); assert.deepEqual(circle(-366, f), [true, -24], `back from ${f}`); }
  for (const x of [0, 8, 15, 25]) { const k = knobTurn({ c: [0, 0], from: [x, 60], clickDeg: 15 }); let n; for (let y = 0; y >= -120; y -= 4) n = k.to(Math.sin(y) * 2, y); assert.deepEqual([k.round, n], [false, 10], `a straight drag ${x} px beside it`); }
});

// ---- the pointers
function hand(over = {}) {
  const L = new Map(), D = new Map(), reg = (M) => ({ addEventListener: (t, f) => { if (!M.has(t)) M.set(t, new Set()); M.get(t).add(f); }, removeEventListener: (t, f) => M.get(t)?.delete(f) });
  const win = { ...reg(L), document: { hidden: false, ...reg(D) } }, log = [], sw = { throttle: 1, trim: 0, flaps: 0 }, S = { can: true, over: "throttle", cursor: "" };
  const g = createGrab({ byId, win, local: (e) => [e.x, e.y], tau: 0.12, can: () => S.can, pick: () => S.over, carrier: (id) => (["cws", "ap_disc"].includes(id) ? "yoke" : null),
    grip: (id) => ({ throttle: { a: [0, 0], b: [0, 100] }, mixture: { a: [0, 0], b: [0, 100] }, yoke: { span: 400 }, pedals: { side: S.side || 1, h: 100, t: 0.2 }, com_outer: { c: [0, 0], clickDeg: 15 } })[id] || null,
    get: (id) => sw[id], set: (id, v) => { sw[id] = v; log.push([id, v]); }, hand: (id, v) => log.push([id, v]), turn: (id, n) => log.push([id, n]), onStart: (id) => log.push(["start", id]), capture() {}, cursor: (n) => { S.cursor = n; }, ...over });
  const ev = (type, x, y, pointerId = 1, pointerType = "touch") => { const e = { type, x, y, pointerId, pointerType, button: 0 }; for (const f of [...(L.get(type) || [])]) f(e); return e; };
  return { g, S, log, sw, ev, win, down: (ids, x, y, id = 1, t = "touch") => g.down(ids, { type: "pointerdown", x, y, pointerId: id, pointerType: t, button: 0 }), count: () => [...L.values(), ...D.values()].reduce((a, s) => a + s.size, 0), blur: () => { for (const f of [...(L.get("blur") || [])]) f({}); } };
}

const EDGE = GRAB_PX + 1e-4;   // the first sample past the edge of a tap: the travel counts from the edge
test("a tap writes nothing; a drag starts after 10 px, without a jump, one write a frame, and leaves a lever where it is", () => {
  const h = hand();
  assert.equal(h.down(["throttle"], 0, 0), true); h.ev("pointermove", 0, GRAB_PX); h.g.tick(0.016); h.ev("pointerup", 0, GRAB_PX); assert.deepEqual(h.log, [], "a tap"); assert.equal(h.count(), 0, "no listener stays");
  h.down(["throttle"], 0, 0); h.ev("pointermove", 0, EDGE); assert.deepEqual(h.log, [["start", "throttle"]]); h.g.tick(0.016); assert.equal(h.log.length, 1, "it starts from where it is");
  for (const y of [14, 24, 35]) h.ev("pointermove", 0, y); h.g.tick(0.016); assert.deepEqual(h.log.slice(1), [["throttle", 0.75]], "one write for three moves");
  h.g.tick(0.016); assert.equal(h.log.length, 2, "none when the finger rests"); assert.deepEqual(h.g.held(), ["throttle"]); assert.equal(h.S.cursor, "grabbing");
  h.ev("pointermove", 0, 60); h.ev("pointerup", 0, 60); assert.deepEqual(h.log.at(-1), ["throttle", 0.5], "the last move counts"); h.g.tick(0.016); assert.equal(h.sw.throttle, 0.5); assert.equal(h.S.cursor, ""); assert.equal(h.count(), 0);
  const f = hand(); f.down(["throttle"], 0, 0); f.ev("pointermove", 0, 60); f.g.tick(0.016); assert.equal(f.sw.throttle, 0.5, "a fast hand: its first sample is far off, and counts from the edge too");
});

test("let go, the wheel springs back to its rest and ends exactly there: a lifted finger, a cancelled pointer, a lost window, a hidden page", () => {
  for (const how of ["pointerup", "pointercancel", "blur", "cannot", "cancel"]) {
    const h = hand(); h.S.over = "yoke";
    assert.equal(h.down(["yoke"], 0, 0), true); h.ev("pointermove", EDGE, 0); h.ev("pointermove", 100, 0); h.g.tick(0.016); assert.deepEqual(h.log.at(-1), ["yoke", [0, 0.5]]);
    if (how === "blur") h.blur(); else if (how === "cannot") h.S.can = false; else if (how === "cancel") h.g.cancel(); else h.ev(how, 100, 0);
    let last = 0.5; for (let i = 0; i < 60; i++) { h.g.tick(0.016); const v = h.log.at(-1)[1][1]; assert.ok(v <= last + 1e-12, how); last = v; }
    assert.deepEqual(h.log.at(-1), ["yoke", [0, 0]], how); const n = h.log.length; h.g.tick(0.016); assert.equal(h.log.length, n, "and rests"); assert.equal(h.count(), 0, how);
    if (how === "pointerup") assert.ok(h.log.length > 20, "not at once");
  }
  // paused, the spring waits (dt 0); a new hand takes it from where it is
  const h = hand(); h.S.over = "yoke"; h.down(["yoke"], 0, 0); h.ev("pointermove", 0, EDGE); h.ev("pointermove", 0, 100); h.ev("pointerup", 0, 100); h.g.tick(0); assert.deepEqual(h.log.at(-1), ["yoke", [0.5, 0]]);
  h.down(["yoke"], 0, 0); h.ev("pointermove", 0, EDGE); h.ev("pointermove", 0, 55); h.g.tick(0.016); assert.deepEqual(h.log.at(-1), ["yoke", [0.75, 0]]);
});

test("two fingers: another control beside the first; both toe brakes or pedals add up; a second hand on the same control changes nothing", () => {
  const h = hand(); h.S.over = "yoke"; h.down(["yoke"], 0, 0, 1); h.ev("pointermove", 0, EDGE, 1); h.ev("pointermove", 0, 100, 1);
  h.S.over = "throttle"; h.down(["throttle"], 0, 0, 2); h.ev("pointermove", 0, EDGE, 2); h.ev("pointermove", 0, 60, 2); h.g.tick(0.016);
  assert.deepEqual(h.g.held(), ["yoke", "throttle"]); assert.equal(h.sw.throttle, 0.5); assert.ok(h.log.some(([k, v]) => k === "yoke" && v[0] === 0.5));
  h.down(["throttle"], 0, 0, 3); h.ev("pointermove", 0, 90, 3); h.g.tick(0.016); assert.equal(h.sw.throttle, 0.5, "the second finger on the throttle"); assert.equal(h.g.held().length, 2);
  h.ev("pointerup", 0, 60, 2); h.g.tick(0.016); assert.deepEqual(h.log.filter((q) => q[0] === "yoke").at(-1), ["yoke", [0.5, 0]], "the wheel is still held");
  const p = hand(); p.S.over = "pedals"; p.S.side = 1; p.down(["pedals"], 0, 0, 1); p.ev("pointermove", 0, -EDGE, 1); p.ev("pointermove", 0, -60, 1); p.S.side = -1; p.down(["pedals"], 0, 0, 2); p.ev("pointermove", 0, -EDGE, 2); p.ev("pointermove", 0, -35, 2); p.g.tick(0.016);
  assert.deepEqual(p.log.at(-1), ["pedals", [0.25, 0, 0]], "half right and a quarter left");
});

test("which control a press takes: what is drawn under the finger, the wheel by a key on its grip, nothing on a display or the empty scene", () => {
  const h = hand(); const took = (ids, over, t = "touch") => { h.S.over = over; const ok = h.down(ids, 0, 0, 9, t); h.ev("pointercancel", 0, 0, 9); return ok; };
  assert.equal(took(["yoke"], null), false, "inside the wheel's rectangle but not on the wheel: the head turns"); assert.equal(took(["yoke"], "yoke"), true);
  assert.equal(took(["cws"], "cws"), true, "a key on the grip: the hand holds the wheel"); assert.equal(took(["pfd"], "pfd"), false); assert.equal(took(["throttle"], null), true, "beside a small knob, on its button");
  assert.equal(took(["mixture", "throttle", "flaps"], "throttle"), true); assert.equal(took(["mixture", "flaps"], "beacon"), false); assert.equal(took(null, "trim"), true, "a control without a button"); assert.equal(took(null, null), false);
  // two buttons that overlap: the control in sight under the finger moves, not the one whose button lies on top; a switch's button does not hide a lever
  const moves = (ids, over) => { h.S.over = over; const n = h.log.length; h.down(ids, 0, 0, 9); h.ev("pointermove", 0, EDGE, 9); h.ev("pointermove", 0, 60, 9); h.g.tick(0.016); h.ev("pointerup", 0, 60, 9); h.g.tick(1); const q = h.log.slice(n).find((r) => r[0] === "start"); return q ? q[1] : null; };
  assert.equal(moves(["trim"], "throttle"), "throttle", "the trim's button over the throttle's knob"); assert.equal(moves(["beacon"], "mixture"), "mixture"); assert.equal(moves(["throttle"], "beacon"), "throttle", "its own button, a switch drawn beside it");
  h.S.can = false; assert.equal(took(["throttle"], "throttle"), false, "not in the quiz");
  // the cursor
  h.S.can = true; h.S.over = "yoke"; h.g.hover(["yoke"], 5, 5); h.g.tick(0.016); assert.equal(h.S.cursor, "grab"); h.S.over = null; h.g.hover(["yoke"], 5, 5); h.g.tick(0.016); assert.equal(h.S.cursor, "");
});

test("the real cockpit says where each travel lies on the screen, and a drag along it moves the drawn part with the finger", async () => {
  const built = await esbuild.build({ stdin: { contents: 'export * as THREE from "three"; export { createCockpit } from "./site/v2/flight/cockpit3d.js"; export { createCameraRig } from "./site/v2/flight/camera.js"; export { makeParams } from "./sim/params.js";', resolveDir: ROOT },
    bundle: true, write: false, format: "esm", logLevel: "silent", alias: { three: path.join(ROOT, "node_modules/three-v2/build/three.module.js") } });
  const { THREE, createCockpit, createCameraRig, makeParams } = await import("data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64"));
  const P = makeParams(J("data/c172s-training-values.json")), sw = {}; for (const c of CONTROLS.controls) if (c.state_key != null && !(c.state_key in sw)) sw[c.state_key] = c.default;
  for (const [w, h] of [[1440, 820], [390, 640], [844, 340]]) {
    const cp = createCockpit({ P, controls: CONTROLS, variant: "2023+", detail: "low" }), camera = new THREE.PerspectiveCamera(55, w / h, 0.01, 100), rig = createCameraRig(camera, cp.layout, { viewport: { w, h }, reducedMotion: true, cockpit: cp });
    const px = (v) => { const q = v.clone().project(camera); return [((q.x + 1) / 2) * w, ((1 - q.y) / 2) * h]; }, show = (o = {}) => cp.update({ ...sw, ...o }, null, { dt: 0 });
    const role = (id, r, at) => px(new THREE.Vector3(...at).applyMatrix4(new THREE.Matrix4().fromArray(cp.parts(id).find((p) => p.role === r).m)));
    const goes = (id, r, at, key, v0, dx, dy) => { show({ [key]: v0 }); const a = role(id, r, at), G = cp.grip(id, camera, w, h, a[0], a[1]), c = byId.get(id), v = mover(grabKind(c), c, G, grabKind(c) === "wheel" ? [0, 0] : v0)(dx, dy); show({ [key]: v }); const b = role(id, r, at); return { v, move: [b[0] - a[0], b[1] - a[1]] }; };
    const same = (what, m, dx, dy) => assert.ok(m[0] * dx + m[1] * dy > 0, `${w}x${h} ${what}: the part went ${m.map(Math.round)} for a drag of ${dx},${dy}`);
    for (const c of [byId.get("throttle"), byId.get("mixture"), byId.get("alt_static"), byId.get("flaps")]) {
      rig.setPreset(c.camera, { instant: true, part: rig.views().find((q) => q.name === c.camera && (!q.ids || q.ids.includes(c.id))).part }); const G = (show(), cp.grip(c.id, camera, w, h, 0, 0)), d = [G.b[0] - G.a[0], G.b[1] - G.a[1]], n = Math.max(1, Math.hypot(...d));
      const [r, at, v0] = c.id === "flaps" ? ["flapHandle", [0, 0, 0], 0] : ["pullRound", [0, 0, 1], c.id === "alt_static" ? "OFF" : 1], dx = (d[0] / n) * 120, dy = (d[1] / n) * 120;
      same(c.id, goes(c.id, r, at, c.state_key, v0, dx, dy).move, dx, dy);
    }
    rig.focus(["trim"], { instant: true, open: true }); const tr = goes("trim", "trim", [0, 0, 0.5], "ctl.trim", 0, 0, 12); assert.ok(tr.v > 0, "down = nose up"); same("trim", tr.move, 0, 12);
    { const G = cp.grip("trim", camera, w, h, 0, 0), len = Math.hypot(G.b[0] - G.a[0], G.b[1] - G.a[1]); if (len > 150) assert.ok(Math.abs(tr.move[1] - 12) < 4, `the rim keeps to the finger: ${tr.move[1].toFixed(1)} px for 12`); }
    rig.focus(["yoke"], { instant: true, open: true }); same("the wheel pulled", goes("yoke", "yoke", [0, 0, 0], "ctl.yoke", [0, 0], 0, 40).move, 0, 40);
    rig.focus(["pedals"], { instant: true, open: true }); show();
    for (const [r, side] of [["pedL", -1], ["pedR", 1]]) { const a = role("pedals", r, [0, 0.02, 0]), b = role("pedals", r, [0, 0.12, 0]), G0 = cp.grip("pedals", camera, w, h, ...a), G1 = cp.grip("pedals", camera, w, h, ...b); assert.equal(G0.side, side); assert.ok(G0.t < 0.6 && G1.t > 0.6 && G0.heel, `${r}: ${G0.t.toFixed(2)} at the heel, ${G1.t.toFixed(2)} at the toes`); }
    cp.setYokesHidden(true); assert.equal(cp.grip("yoke", camera, w, h, 0, 0), null, "a hidden wheel cannot be taken");
    cp.dispose();
  }
});
