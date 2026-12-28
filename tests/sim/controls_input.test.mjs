// node tests/sim/index.mjs : the input model of site/v2/flight/controls.js (step L1b, decisions ق126 and ق127): how a drag, a
// button, a key, a gamepad and the frame's time become sys.set calls on the cockpit's own controls (yoke, pedals, throttle,
// mixture, flaps, trim, parking_brake), the springs, the sensitivity curve, the detents, the key repeat, the hand mirroring
// and the auto-rudder, on its own and on the live aircraft (sim/loop.js + sim/hook.js, as the page builds them). No DOM: the
// overlay itself is checked in the browser (the harness of step L1b).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createSystems } from "../../sim/systems.js";
import { createLoop } from "../../sim/loop.js";
import { createSimHook } from "../../sim/hook.js";
import { createFdm } from "../../sim/fdm.js";
import { createAirdata } from "../../sim/airdata.js";
import { createAutopilot } from "../../sim/autopilot.js";
import { createGround } from "../../sim/ground.js";
import { createNav } from "../../sim/nav.js";
import {
  CTL, curve, sensExpo, springTo, keyAxis, padDeflect, dragTo, detentNext, repeatDue, autoRudder, placement, keyAction, KEY_CODES,
  readGamepad, controlTravel, createInputModel, OUT_EPS, PAD_FULL, REPEAT_DELAY_MS, PILOT_RUDDER_DEAD, GP_DEAD,
} from "../../site/v2/flight/controls.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (f) => JSON.parse(fs.readFileSync(ROOT + f, "utf8"));
const VALUES = J("data/c172s-training-values.json"), CONTROLS = J("data/cockpit-controls.json"), AV = J("data/avionics.json"), W = J("data/world.json");
const P = makeParams(VALUES);
const near = (a, b, e = 1e-9) => Math.abs(a - b) <= e;
const FRAME = 1 / 60;
const sysRunning = () => createSystems(P, { controls: CONTROLS, variant: "2023+", seed: 1, start: "running" });
// the page's way: every set the model asks for goes through sys.set (the 3D levers read sys.sw)
const apply = (sys, sets) => { for (const [id, v] of sets) sys.set(id, v); return sets; };
const ticks = (m, sys, n, air = {}) => { const all = []; for (let i = 0; i < n; i++) { const r = m.tick(FRAME, { sw: sys.sw, ...air }); apply(sys, r.sets); all.push(...r.sets); } return all; };

test("controls.js: the page module has a pure part (no DOM, three.js, JSON, time or Math.random at import or in the model)", () => {
  const code = fs.readFileSync(ROOT + "site/v2/flight/controls.js", "utf8");
  const pure = code.slice(0, code.indexOf("// ---------------------------------------------------------------- browser part")).replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  for (const bad of ["Math.random", "Date.now", "performance.", "document.", "window.", "navigator.", "THREE", "JSON."]) assert.ok(!pure.includes(bad), bad);
  // its only imports are the two pure modules that say where the overlay's controls lie
  assert.deepEqual([...pure.matchAll(/^import .* from "(.+)";$/gm)].map((m) => m[1]), ["./layout.js", "./flyframe.js"]);
  assert.equal((pure.match(/import /g) || []).length, 2);
  // every id it drives is a row of data/cockpit-controls.json with the state key the systems read
  const T = controlTravel(CONTROLS);
  assert.deepEqual(T.key, { yoke: "ctl.yoke", pedals: "ctl.pedals", throttle: "eng.throttle", mixture: "eng.mixture", trim: "ctl.trim", flaps: "ctl.flaps_cmd", park: "ctl.park" });
  assert.deepEqual(T.flaps, P.v("flaps.positions"), "the flap detents are the lever's positions (flaps.positions)");
  assert.deepEqual(T.park, ["OFF", "SET"]);
  assert.throws(() => controlTravel({ controls: CONTROLS.controls.filter((c) => c.id !== "trim") }), /no control "trim"/);
});

test("the sensitivity curve: odd, the ends stay, linear at e = 0, softer near the centre as e grows; the settings pick input.yoke_expo", () => {
  const E = P.v("input.yoke_expo");
  assert.equal(E.length, 3);
  assert.ok(E[0] > E[1] && E[1] > E[2] && E[2] >= 0 && E[0] <= 1, "low > normal > high, all in 0..1");
  assert.equal(sensExpo(P, "low"), E[0]); assert.equal(sensExpo(P, "normal"), E[1]); assert.equal(sensExpo(P, "high"), E[2]);
  assert.equal(sensExpo(P, "nonsense"), E[1], "an unknown setting is normal");
  for (const e of [0, ...E, 1]) {
    assert.equal(curve(1, e), 1); assert.equal(curve(-1, e), -1); assert.equal(curve(0, e), 0);
    let prev = -Infinity;
    for (let x = -1; x <= 1.0001; x += 0.05) { const y = curve(x, e); assert.ok(near(y, -curve(-x, e), 1e-12)); assert.ok(y >= prev - 1e-12, `monotonic e=${e}`); prev = y; }
  }
  assert.equal(curve(0.5, 0), 0.5);
  assert.ok(curve(0.5, E[0]) < curve(0.5, E[1]) && curve(0.5, E[1]) < curve(0.5, E[2]) + 1e-12);
  assert.equal(curve(3, 0), 1, "clamped");
});

test("springs: a released yoke or rudder returns to exactly 0 with input.spring_tau_s; a held key ramps at its rate and reverses through the centre", () => {
  const tau = P.v("input.spring_tau_s");
  assert.ok(near(springTo(1, tau, tau), Math.exp(-1), 1e-12));
  assert.ok(springTo(1, 3 * tau, tau) < 0.05, "5 % after three time constants");
  assert.equal(springTo(0.001, 0.001, tau), 0, "snapped to the centre");
  assert.equal(springTo(0.7, 0.1, 0), 0, "no spring time: at once");
  const rate = P.v("input.yoke_key_rate");
  let v = 0;
  for (let i = 0; i < 6; i++) v = keyAxis(v, 1, 0.05, rate, tau);
  assert.ok(near(v, Math.min(1, 6 * 0.05 * rate), 1e-12), "ramps at the rate");
  assert.equal(keyAxis(0.9, 1, 1, rate, tau), 1, "clamped at full");
  assert.ok(near(keyAxis(0.8, -1, 0.05, rate, tau), -0.05 * rate, 1e-12), "the other key: from the centre at once");
  assert.ok(keyAxis(0.8, 0, 0.05, rate, tau) < 0.8 && keyAxis(0.8, 0, 0.05, rate, tau) > 0, "let go: the spring");
});

test("the pad, the strips, the detents, the key repeat and the hand", () => {
  assert.deepEqual(padDeflect([0, 0], 0, 45, 90), [0.5, 0], "screen down = the wheel pulled (+ pitch, nose up)");
  assert.deepEqual(padDeflect([0, 0], -90, 0, 90), [0, -1], "left = left roll");
  assert.deepEqual(padDeflect([0.5, 0.5], 900, 900, 90), [1, 1], "clamped");
  const pd = padDeflect([0.2, -0.3], 9, -9, 90);
  assert.ok(near(pd[0], 0.1, 1e-12) && near(pd[1], -0.2, 1e-12));
  assert.equal(dragTo(0.5, -100, 200, 1, 0, 1), 0);
  assert.equal(dragTo(0.5, 50, 200, 1, 0, 1), 0.75);
  const F = P.v("flaps.positions");
  assert.deepEqual([0, 10, 20, 30].map((c) => detentNext(F, c, 1)), [10, 20, 30, 30], "down one detent at a time, held at full");
  assert.deepEqual([0, 10, 20, 30].map((c) => detentNext(F, c, -1)), [0, 0, 10, 20], "up one detent");
  assert.equal(detentNext(F, 13, 1), 20, "between detents: the next one that way");
  assert.equal(detentNext(F, 13, -1), 10);
  assert.equal(detentNext(F, 20, "up"), 0); assert.equal(detentNext(F, 0, "full"), 30);
  assert.equal(repeatDue(REPEAT_DELAY_MS - 1), 0); assert.ok(near(repeatDue(REPEAT_DELAY_MS + 500), 0.5));
  assert.deepEqual(placement("right"), { yoke: "end", levers: "start" }, "the right thumb's yoke at the inline end of the ltr overlay (right)");
  assert.deepEqual(placement("left"), { yoke: "start", levers: "end" }, "mirrored");
  assert.deepEqual(placement(undefined), placement("right"));
});

test("the keyboard: event.code (any layout), Shift+B = the parking brake, nothing with Ctrl/Alt/Meta", () => {
  const k = (c, m) => { const a = keyAction(c, m); return a && `${a.kind}:${a.arg}`; };
  assert.equal(k("ArrowUp"), "pitch:-1", "up = push (nose down)"); assert.equal(k("KeyS"), "pitch:1");
  assert.equal(k("ArrowLeft"), "roll:-1"); assert.equal(k("KeyD"), "roll:1");
  assert.equal(k("KeyZ"), "rudder:-1"); assert.equal(k("Comma"), "rudder:-1"); assert.equal(k("KeyX"), "rudder:1"); assert.equal(k("Period"), "rudder:1");
  assert.equal(k("KeyB"), "brakes:0"); assert.equal(k("KeyB", { shift: true }), "park:0");
  assert.equal(k("PageUp"), "throttle:1"); assert.equal(k("F3"), "throttle:1"); assert.equal(k("PageDown"), "throttle:-1"); assert.equal(k("F2"), "throttle:-1");
  assert.equal(k("F5"), "flaps:up"); assert.equal(k("F6"), "flaps:-1"); assert.equal(k("F7"), "flaps:1"); assert.equal(k("F8"), "flaps:full");
  assert.equal(k("Home"), "trim:-1", "Home = nose down (the wheel's top forward)"); assert.equal(k("End"), "trim:1");
  assert.equal(k("KeyP"), "pause:0"); assert.equal(k("KeyC"), "camera:0");
  for (const m of [{ ctrl: true }, { alt: true }, { meta: true }]) assert.equal(k("KeyW", m), null);
  assert.equal(k("KeyQ"), null); assert.equal(k("F1"), null); assert.equal(k("Space"), null);
  assert.equal(KEY_CODES.length, 25);
});

test("the gamepad: standard mapping, dead zone, triggers as toe brakes, a per-device axis map", () => {
  const btn = (v) => ({ pressed: v > 0.5, value: v });
  const gp = { id: "x", axes: [0.5, -1, 0.05, -0.6], buttons: Array.from({ length: 17 }, () => btn(0)) };
  gp.buttons[6] = btn(0.7); gp.buttons[5] = btn(1);
  const r = readGamepad(gp);
  assert.ok(near(r.roll, (0.5 - GP_DEAD) / (1 - GP_DEAD))); assert.equal(r.pitch, -1, "stick forward = push");
  assert.equal(r.rudder, 0, "in the dead zone"); assert.ok(r.thr > 0, "right stick up = open the throttle (a rate)");
  assert.equal(r.brakeL, 0.7); assert.equal(r.brakeR, 0); assert.equal(r.btn.flapsDn, true); assert.equal(r.btn.flapsUp, false);
  const m = readGamepad(gp, { pitch: 3, throttle: 1 });
  assert.ok(m.pitch < 0 && near(m.pitch, -(0.6 - GP_DEAD) / (1 - GP_DEAD))); assert.equal(m.thr, 1);
  assert.equal(readGamepad(null), null);
});

test("the yoke pad on the systems: a drag moves sys.sw ctl.yoke and out.ctl at once; let go it springs back to exactly 0 and stops writing", () => {
  const sys = sysRunning();
  const m = createInputModel({ P, controls: CONTROLS, settings: { yokeSens: "high" } });
  assert.deepEqual(apply(sys, m.pointer("yoke", "start", { size: 200 }, sys.sw)), [], "a touch alone writes nothing");
  const full = 200 * PAD_FULL;
  apply(sys, m.pointer("yoke", "move", { dx: full / 2, dy: full, size: 200 }, sys.sw));
  assert.deepEqual(sys.sw["ctl.yoke"], [1, 0.5]);
  assert.equal(sys.out.ctl.elevator, 1); assert.equal(sys.out.ctl.aileron, 0.5);
  apply(sys, m.pointer("yoke", "end", {}, sys.sw));
  const tau = P.v("input.spring_tau_s");
  const n = Math.ceil((tau * Math.log(1 / 0.002)) / FRAME) + 1;
  ticks(m, sys, n);
  assert.deepEqual(sys.sw["ctl.yoke"], [0, 0], `centred within ${n} frames`);
  assert.equal(ticks(m, sys, 30).length, 0, "at rest: no sys.set at all");
  // the lock: let go, it stays; unlocked, it springs
  apply(sys, m.pointer("yoke", "start", { size: 200 }, sys.sw));
  apply(sys, m.pointer("yoke", "move", { dx: -full * 0.3, dy: -full * 0.2, size: 200 }, sys.sw));
  apply(sys, m.lock(true));
  apply(sys, m.pointer("yoke", "end", {}, sys.sw));
  ticks(m, sys, 60);
  assert.ok(near(sys.sw["ctl.yoke"][0], -0.2, 1e-9) && near(sys.sw["ctl.yoke"][1], -0.3, 1e-9), "locked: held");
  apply(sys, m.lock(false));
  ticks(m, sys, n);
  assert.deepEqual(sys.sw["ctl.yoke"], [0, 0], "unlocked: back to the centre");
});

test("the sensitivity curve and the pitch inversion reach sys.set; a cockpit sheet's yoke is not fought while the player does nothing", () => {
  const sys = sysRunning();
  const e = sensExpo(P, "low");
  const m = createInputModel({ P, controls: CONTROLS, settings: { yokeSens: "low" } });
  apply(sys, m.pointer("yoke", "start", { size: 100 }, sys.sw));
  apply(sys, m.pointer("yoke", "move", { dx: 0, dy: 100 * PAD_FULL * 0.5, size: 100 }, sys.sw));
  assert.ok(near(sys.sw["ctl.yoke"][0], curve(0.5, e), 1e-12), "half the pad = the curve at 0.5");
  apply(sys, m.setSettings({ yokeSens: "low", invertPitch: true }));
  assert.ok(near(sys.sw["ctl.yoke"][0], -curve(0.5, e), 1e-12), "inverted: the same drag pushes");
  apply(sys, m.pointer("yoke", "end", {}, sys.sw));
  ticks(m, sys, 60);
  // someone else (the cockpit's pad sheet, the hook's trim) sets the yoke: the model at rest does not write over it
  sys.set("yoke", [0.1, -0.05]);
  assert.equal(ticks(m, sys, 30).length, 0);
  assert.deepEqual(sys.sw["ctl.yoke"], [0.1, -0.05]);
});

test("rudder strip, toe brakes (L / R / both / B key) and the parking brake (Shift+B, the sheet) through ctl.pedals and ctl.park", () => {
  const sys = sysRunning();
  sys.set("parking_brake", "OFF");
  const m = createInputModel({ P, controls: CONTROLS, settings: { autoRudder: true } });
  apply(sys, m.pointer("rudder", "start", { size: 300 }, sys.sw));
  apply(sys, m.pointer("rudder", "move", { dx: 75, size: 300 }, sys.sw));
  assert.deepEqual(sys.sw["ctl.pedals"], [0.5, 0, 0], "half the strip's half = half right rudder");
  assert.ok(sys.out.ctl.steer_deg > 0, "on the ground the nose wheel follows");
  apply(sys, m.pointer("rudder", "end", {}, sys.sw));
  ticks(m, sys, 60, { onGround: true });
  assert.deepEqual(sys.sw["ctl.pedals"], [0, 0, 0], "springs back; the auto-rudder is off on the ground");
  apply(sys, m.button("brakeL", true, sys.sw));
  assert.equal(sys.out.ctl.brake_l, 1); assert.equal(sys.out.ctl.brake_r, 0);
  apply(sys, m.button("brakeR", true, sys.sw));
  apply(sys, m.button("brakeL", false, sys.sw));
  assert.equal(sys.out.ctl.brake_l, 0); assert.equal(sys.out.ctl.brake_r, 1);
  apply(sys, m.button("brakeR", false, sys.sw));
  apply(sys, m.button("brakes", true, sys.sw));
  assert.deepEqual([sys.out.ctl.brake_l, sys.out.ctl.brake_r], [1, 1]);
  apply(sys, m.button("brakes", false, sys.sw));
  apply(sys, m.key("KeyB", true, {}, sys.sw).sets);
  assert.deepEqual(sys.sw["ctl.pedals"], [0, 1, 1], "B: both brakes while held");
  apply(sys, m.key("KeyB", false, {}, sys.sw).sets);
  assert.deepEqual(sys.sw["ctl.pedals"], [0, 0, 0]);
  const r = m.key("KeyB", true, { shift: true }, sys.sw);
  apply(sys, r.sets);
  assert.equal(sys.sw["ctl.park"], "SET"); assert.equal(sys.out.ctl.park, true);
  assert.deepEqual(sys.sw["ctl.pedals"], [0, 0, 0], "Shift+B is the parking brake only, not the toe brakes");
  assert.deepEqual(m.key("KeyB", true, { shift: true }, sys.sw).sets, [], "the key's auto-repeat does not toggle it back");
  apply(sys, m.key("KeyB", false, { shift: true }, sys.sw).sets);
  apply(sys, m.button("park", true, sys.sw));
  assert.equal(sys.sw["ctl.park"], "OFF", "the sheet's button toggles it");
  // the keys Z / X ramp the rudder at input.rudder_key_rate
  apply(sys, m.key("KeyX", true, {}, sys.sw).sets);
  ticks(m, sys, 6, { onGround: true });
  assert.ok(near(sys.sw["ctl.pedals"][0], 6 * FRAME * P.v("input.rudder_key_rate"), 1e-9));
  apply(sys, m.key("KeyX", false, {}, sys.sw).sets);
});

test("throttle (drag, PageUp/PageDown at input.throttle_key_rate), trim (drag, Home/End, a held button), flaps (F5–F8, the buttons)", () => {
  const sys = sysRunning();
  const m = createInputModel({ P, controls: CONTROLS, settings: {} });
  sys.set("throttle", 0.2);
  apply(sys, m.pointer("throttle", "start", { size: 200 }, sys.sw));
  apply(sys, m.pointer("throttle", "move", { dy: -100, size: 200 }, sys.sw));
  assert.ok(near(sys.sw["eng.throttle"], 0.7, 1e-12), "up half the strip = half the travel more");
  apply(sys, m.pointer("throttle", "move", { dy: -1000, size: 200 }, sys.sw));
  assert.equal(sys.sw["eng.throttle"], 1);
  apply(sys, m.pointer("throttle", "end", {}, sys.sw));
  apply(sys, m.key("PageDown", true, {}, sys.sw).sets);
  ticks(m, sys, 60);
  apply(sys, m.key("PageDown", false, {}, sys.sw).sets);
  assert.ok(near(sys.sw["eng.throttle"], 1 - P.v("input.throttle_key_rate"), 1e-9), "one second of PageDown");
  apply(sys, m.key("F3", true, {}, sys.sw).sets); ticks(m, sys, 600); apply(sys, m.key("F3", false, {}, sys.sw).sets);
  assert.equal(sys.sw["eng.throttle"], 1, "clamped at full");
  // trim: drag down = nose up; Home = nose down at input.trim_key_rate
  sys.set("trim", 0);
  apply(sys, m.pointer("trim", "start", { size: 100 }, sys.sw));
  apply(sys, m.pointer("trim", "move", { dy: 25, size: 100 }, sys.sw));
  assert.ok(near(sys.sw["ctl.trim"], 0.25, 1e-12));
  apply(sys, m.pointer("trim", "end", {}, sys.sw));
  apply(sys, m.key("Home", true, {}, sys.sw).sets); ticks(m, sys, 60); apply(sys, m.key("Home", false, {}, sys.sw).sets);
  assert.ok(near(sys.sw["ctl.trim"], 0.25 - P.v("input.trim_key_rate"), 1e-9));
  // a button: a tap is one step of the wheel (ctl.trim's own step), held past REPEAT_DELAY_MS it runs at the rate
  const step = CONTROLS.controls.find((c) => c.id === "trim").positions.step;
  const t0 = sys.sw["ctl.trim"];
  apply(sys, m.button("trimUp", true, sys.sw)); apply(sys, m.button("trimUp", false, sys.sw));
  assert.ok(near(sys.sw["ctl.trim"], t0 + step, 1e-12), "a tap = one step");
  apply(sys, m.button("trimUp", true, sys.sw));
  const d = Math.floor(REPEAT_DELAY_MS / 1000 / FRAME) - 1;
  ticks(m, sys, d);
  assert.ok(near(sys.sw["ctl.trim"], t0 + 2 * step, 1e-9), "nothing more until the delay");
  ticks(m, sys, 61);
  apply(sys, m.button("trimUp", false, sys.sw));
  assert.ok(Math.abs(sys.sw["ctl.trim"] - (t0 + 2 * step + P.v("input.trim_key_rate"))) < P.v("input.trim_key_rate") * 3 * FRAME + 1e-9, "then the rate");
  // flaps through the detents
  const fl = () => sys.sw["ctl.flaps_cmd"];
  const tap = (code) => { apply(sys, m.key(code, true, {}, sys.sw).sets); apply(sys, m.key(code, false, {}, sys.sw).sets); return fl(); };
  assert.deepEqual([tap("F7"), tap("F7"), tap("F6"), tap("F8"), tap("F7"), tap("F5")], [10, 20, 10, 30, 30, 0]);
  apply(sys, m.key("F7", true, {}, sys.sw).sets);
  assert.deepEqual(m.key("F7", true, {}, sys.sw).sets, [], "a held key's auto-repeat: one detent per press");
  apply(sys, m.key("F7", false, {}, sys.sw).sets);
  apply(sys, m.button("flapsDn", true, sys.sw)); assert.equal(fl(), 20);
  apply(sys, m.button("flapsUp", true, sys.sw)); assert.equal(fl(), 10);
  // the pause and camera keys are the page's
  assert.equal(m.key("KeyP", true, {}, sys.sw).action, "pause"); m.key("KeyP", false);
  assert.equal(m.key("KeyC", true, {}, sys.sw).action, "camera");
  assert.equal(m.key("KeyC", true, {}, sys.sw).action, null, "not on the auto-repeat");
  // a blur lets every key go: the springs take over
  apply(sys, m.key("ArrowDown", true, {}, sys.sw).sets); ticks(m, sys, 30);
  assert.ok(sys.sw["ctl.yoke"][0] > 0.9);
  apply(sys, m.releaseAll()); ticks(m, sys, 60);
  assert.deepEqual(sys.sw["ctl.yoke"], [0, 0]); assert.deepEqual(m.state().keys, []);
});

test("a gamepad flies the yoke, the rudder, the brakes, the throttle and the flaps; the setting turns it off", () => {
  const sys = sysRunning();
  sys.set("parking_brake", "OFF");
  const m = createInputModel({ P, controls: CONTROLS, settings: { yokeSens: "high", gamepad: true } });
  const gp = (axes, b = {}) => ({ pitch: axes[0], roll: axes[1], rudder: axes[2], thr: axes[3], brakeL: b.l || 0, brakeR: b.r || 0, btn: { flapsUp: false, flapsDn: !!b.fd, trimDn: false, trimUp: false, pause: !!b.p, camera: false } });
  sys.set("throttle", 0.5);
  let r = m.tick(FRAME, { sw: sys.sw, gp: gp([0.4, -0.2, 0.3, 1], { l: 0.6, fd: true }) });
  apply(sys, r.sets);
  assert.deepEqual(sys.sw["ctl.yoke"], [0.4, -0.2]);
  assert.deepEqual(sys.sw["ctl.pedals"], [0.3, 0.6, 0]);
  assert.ok(near(sys.sw["eng.throttle"], 0.5 + P.v("input.throttle_key_rate") * FRAME, 1e-12));
  assert.equal(sys.sw["ctl.flaps_cmd"], 10, "RB: one detent on the press");
  r = m.tick(FRAME, { sw: sys.sw, gp: gp([0.4, -0.2, 0.3, 0], { fd: true, p: true }) });
  apply(sys, r.sets);
  assert.equal(sys.sw["ctl.flaps_cmd"], 10, "held: not again");
  assert.equal(r.action, "pause");
  const off = createInputModel({ P, controls: CONTROLS, settings: { gamepad: false } });
  sys.set("pedals", [0, 0, 0]);   // a rudder left off the middle on the ground would spring back to it (ق215)
  assert.deepEqual(off.tick(FRAME, { sw: sys.sw, gp: gp([1, 1, 1, 1]) }).sets, []);
});

test("the frame says when a gamepad acted (a stick past its dead zone, a trigger or a button): the page's quiet start ends on it as on a tap or a key (review B-2)", () => {
  const sys = sysRunning();
  const m = createInputModel({ P, controls: CONTROLS, settings: { gamepad: true } });
  const gp = (axes, b = {}) => ({ pitch: axes[0], roll: axes[1], rudder: axes[2], thr: axes[3], brakeL: b.l || 0, brakeR: b.r || 0, btn: { flapsUp: false, flapsDn: false, trimDn: false, trimUp: !!b.tu, pause: false, camera: false } });
  assert.equal(m.tick(FRAME, { sw: sys.sw }).acted, false, "no pad");
  assert.equal(m.tick(FRAME, { sw: sys.sw, gp: gp([0, 0, 0, 0]) }).acted, false, "a pad at rest (inside its dead zone, readGamepad gives zeros)");
  assert.equal(m.tick(FRAME, { sw: sys.sw, gp: gp([0.2, 0, 0, 0]) }).acted, true, "a stick");
  assert.equal(m.tick(FRAME, { sw: sys.sw, gp: gp([0, 0, 0, 0], { l: 0.4 }) }).acted, true, "a brake trigger");
  assert.equal(m.tick(FRAME, { sw: sys.sw, gp: gp([0, 0, 0, 0], { tu: true }) }).acted, true, "a button");
  assert.equal(m.tick(FRAME, { sw: sys.sw, gp: gp([0, 0, 0, 0]) }).acted, false, "at rest again");
  const off = createInputModel({ P, controls: CONTROLS, settings: { gamepad: false } });
  assert.equal(off.tick(FRAME, { sw: sys.sw, gp: gp([1, 0, 0, 0]) }).acted, false, "the gamepad turned off in the settings");
  // a pad at rest reads zeros through readGamepad (worn sticks inside GP_DEAD)
  const rest = readGamepad({ axes: [GP_DEAD * 0.9, -GP_DEAD * 0.9, 0, 0], buttons: [] });
  assert.equal(m.tick(FRAME, { sw: sys.sw, gp: rest }).acted, false);
});

test("the auto-rudder law: step on the ball in the air, nothing on the ground, it lets go to the player's rudder, it starts without a jump", () => {
  const K = P.v("input.auto_rudder_k"), MAX = P.v("input.auto_rudder_max");
  let r = autoRudder(null, { slip: 1, onGround: false, dt: FRAME }, K, MAX);
  assert.ok(r.out > 0 && near(r.out, K[0] + K[1] * FRAME, 1e-12), "ball right = right rudder");
  r = autoRudder(r.st, { slip: 0, onGround: true, dt: FRAME }, K, MAX);
  assert.deepEqual(r, { out: 0, st: { on: false, i: 0 } }, "on the ground: off, reset");
  r = autoRudder({ on: true, i: 0.2 }, { slip: 1, onGround: false, pilot: PILOT_RUDDER_DEAD * 2, dt: FRAME }, K, MAX);
  assert.equal(r.out, 0, "the player's rudder rules");
  r = autoRudder(null, { slip: 0, onGround: false, dt: FRAME, cur: 0.12 }, K, MAX);
  assert.ok(near(r.out, 0.12, 1e-12), "starts on the rudder the systems hold (a trimmed air start)");
  let st = null;
  for (let i = 0; i < 6000; i++) { r = autoRudder(st, { slip: 3, onGround: false, dt: FRAME }, K, MAX); st = r.st; }
  assert.equal(r.out, MAX, "authority input.auto_rudder_max");
  assert.ok(st.i <= MAX, "no wind-up past it");
  r = autoRudder(st, { slip: -0.5, onGround: false, dt: FRAME }, K, MAX);
  assert.ok(r.out < MAX, "and it comes back at once");
  assert.equal(autoRudder(null, { slip: 1, onGround: false, dt: FRAME, enabled: false }, K, MAX).out, 0, "the setting off");
});

// the page's rig in Node (site/v2/flight/main.js, F14): the systems with the avionics, the flight model, the air data, the servos
function rig() {
  const makeSys = (start, env) => createSystems(P, { controls: CONTROLS, variant: "2023+", seed: 1, start, env, avionics: AV, world: W });
  const PK = W.airports[0].parking[0];
  const fdm = createFdm(P, { ground: createGround(W, createNav(W)), world: W, state: { x_m: PK.pos[0], z_m: PK.pos[1], hdg_deg: PK.hdg, onGround: true } });
  fdm.setChocks(true);
  const loop = createLoop({ P, sys: makeSys("cold"), fdm, airdata: createAirdata(P), autopilot: createAutopilot(P) });
  return { loop, hook: createSimHook({ P, loop, world: W, makeSys }) };
}
// a thumb on the yoke pad holding a bank for 20 s then wings level, the pitch for the altitude: the controls' frame (tick before
// the steps, the air data's ball) as the page will run it; → the ball and the rudder
function turnFlight(autoRudderOn, kias) {
  const { loop, hook } = rig();
  hook.airStart();
  if (kias) hook.trim({ kias, alt_ft: 3000 });
  hook.pause();
  const m = createInputModel({ P, controls: CONTROLS, settings: { autoRudder: autoRudderOn, yokeSens: "high" } });
  const size = 200, full = size * PAD_FULL;
  apply(loop.sys, m.pointer("yoke", "start", { size }, loop.sys.sw));
  const alt0 = hook.state().alt_ft;
  let max = 0, sum = 0, n = 0, rudMax = 0, sumTurn = 0, nTurn = 0;
  for (let f = 0; f < 30 * 60; f++) {
    const s = hook.state();
    const bank = f < 20 * 60 ? 25 : 0;
    const roll = Math.max(-0.6, Math.min(0.6, 0.04 * (bank - s.roll) - 0.02 * s.p_dps));
    const th = Math.max(-5, Math.min(10, 0.02 * (alt0 - s.alt_ft))) + 1;
    const pitch = Math.max(-0.6, Math.min(0.6, 0.06 * (th - s.pitch) - 0.03 * s.q_dps));
    apply(loop.sys, m.pointer("yoke", "move", { dx: roll * full, dy: pitch * full, size }, loop.sys.sw));
    apply(loop.sys, m.tick(FRAME, { sw: loop.sys.sw, onGround: s.onGround, slip: loop.ad ? loop.ad.slip : 0 }).sets);
    hook.step(2);
    const sl = Math.abs(hook.state().slip);
    if (f > 60) { max = Math.max(max, sl); sum += sl; n++; }
    if (f > 8 * 60 && f < 20 * 60) { sumTurn += sl; nTurn++; }
    rudMax = Math.max(rudMax, Math.abs(loop.sys.sw["ctl.pedals"][0]));
  }
  const e = hook.state();
  return { max, mean: sum / n, turn: sumTurn / nTurn, rudMax, crashed: e.crashed, alt: e.alt_ft - alt0 };
}

test("the auto-rudder on the live aircraft: a 25° turn and back, the ball nearer the centre, no swinging", (t) => {
  for (const kias of [0, 70]) {   // the air start (100 KTAS) and 70 KIAS
    const off = turnFlight(false, kias), on = turnFlight(true, kias);
    const f = (o) => `ball mean ${o.mean.toFixed(3)} max ${o.max.toFixed(3)} in the turn ${o.turn.toFixed(3)} widths, rudder max ${o.rudMax.toFixed(3)}`;
    t.diagnostic(`${kias || "air start"}: without ${f(off)}; with ${f(on)}`);
    assert.ok(!off.crashed && !on.crashed);
    assert.ok(on.mean < 0.6 * off.mean, "the mean ball offset at least 40 % smaller");
    assert.ok(on.turn < 0.5 * off.turn, "and in the steady turn at least halved");
    assert.ok(on.max <= off.max + 0.01, "the largest offset no larger (the roll's adverse yaw stays: the ball lags it)");
    assert.ok(on.rudMax < P.v("input.auto_rudder_max"), "never at its stop: no swinging");
  }
});

// review F6: the hook's trim (and a cockpit sheet) leave the yoke and the rudder off the centre; the pad and the strip add to
// that rest and spring back to it exactly, never to 0 (the trimmed aileron and rudder are not thrown away by a touch)
test("a trimmed yoke and rudder are the rest: the pad and the strip add to them and spring back to them, not to 0 (review F6)", () => {
  const tau = P.v("input.spring_tau_s"), n = Math.ceil((tau * Math.log(1 / 0.002)) / FRAME) + 1;
  for (const autoRudderOn of [false, true]) {
    const { loop, hook } = rig();
    hook.airStart();
    hook.trim({ kias: 70, alt_ft: 3000 });
    hook.pause();
    const sys = loop.sys, y0 = sys.sw["ctl.yoke"].slice(), r0 = sys.sw["ctl.pedals"][0];
    assert.ok(Math.abs(y0[1]) > 0.01 && Math.abs(r0) > 0.01, `the trim holds an aileron and a rudder: ${y0} ${r0}`);
    const air = { onGround: false, slip: 0 };
    const m = createInputModel({ P, controls: CONTROLS, settings: { autoRudder: autoRudderOn, yokeSens: "high" } });
    assert.equal(ticks(m, sys, 30, air).length, 0, `${autoRudderOn}: at rest after the trim nothing is written`);
    // the pad: the rest plus the curve (yokeSens high = linear), then back to the rest exactly
    const size = 200, full = size * PAD_FULL;
    apply(sys, m.pointer("yoke", "start", { size }, sys.sw));
    apply(sys, m.pointer("yoke", "move", { dx: 0.2 * full, dy: -0.1 * full, size }, sys.sw));
    assert.ok(near(sys.sw["ctl.yoke"][0], y0[0] - 0.1, 1e-12) && near(sys.sw["ctl.yoke"][1], y0[1] + 0.2, 1e-12), `rest + drag: ${sys.sw["ctl.yoke"]}`);
    apply(sys, m.pointer("yoke", "end", {}, sys.sw));
    ticks(m, sys, n, air);
    assert.deepEqual(sys.sw["ctl.yoke"], y0, `${autoRudderOn}: the pad let go, back to the trimmed yoke`);
    // the keys too: a held roll key, let go
    m.key("ArrowLeft", true, {}, sys.sw);
    ticks(m, sys, 20, air);
    assert.ok(sys.sw["ctl.yoke"][1] < y0[1] - 0.05, "a roll key moves from the rest");
    apply(sys, m.key("ArrowLeft", false, {}, sys.sw).sets);
    ticks(m, sys, n, air);
    assert.deepEqual(sys.sw["ctl.yoke"], y0, `${autoRudderOn}: the key let go, back to the trimmed yoke`);
    // the rudder strip: the rest plus the drag, then back to the rest (the auto-rudder, on, takes over from it at 0 slip)
    apply(sys, m.pointer("rudder", "start", { size: 300 }, sys.sw));
    apply(sys, m.pointer("rudder", "move", { dx: 75, size: 300 }, sys.sw));
    assert.ok(near(sys.sw["ctl.pedals"][0], r0 + 0.5, 1e-12), `rest + strip: ${sys.sw["ctl.pedals"][0]}`);
    apply(sys, m.pointer("rudder", "end", {}, sys.sw));
    ticks(m, sys, n, air);
    // (the auto-rudder, on, takes the rudder over without a jump once the player's is under PILOT_RUDDER_DEAD: it then holds
    // what was there, within that band of the rest, and moves it with the ball)
    if (autoRudderOn) assert.ok(Math.abs(sys.sw["ctl.pedals"][0] - r0) < PILOT_RUDDER_DEAD, `the strip let go, the auto-rudder holds near the trimmed rudder: ${sys.sw["ctl.pedals"][0]} ${r0}`);
    else assert.equal(sys.sw["ctl.pedals"][0], r0, "the strip let go, back to the trimmed rudder");
    assert.equal(ticks(m, sys, 30, air).length, 0, "and quiet again");
  }
  // a cockpit sheet's yoke is the rest too
  const sys = sysRunning();
  const m = createInputModel({ P, controls: CONTROLS, settings: { yokeSens: "high" } });
  sys.set("yoke", [0.1, -0.05]);
  apply(sys, m.pointer("yoke", "start", { size: 100 }, sys.sw));
  apply(sys, m.pointer("yoke", "move", { dx: 0, dy: 100 * PAD_FULL * 0.5, size: 100 }, sys.sw));
  assert.ok(near(sys.sw["ctl.yoke"][0], 0.6, 1e-12) && near(sys.sw["ctl.yoke"][1], -0.05, 1e-12), `${sys.sw["ctl.yoke"]}`);
  apply(sys, m.pointer("yoke", "end", {}, sys.sw));
  ticks(m, sys, n);
  assert.deepEqual(sys.sw["ctl.yoke"], [0.1, -0.05]);
});

test("on the wheels the pedals' rest is the middle (R-MP-1, ق215): the trimmed rudder springs to 0, the held rudder and brake stay, a pause holds it, and the next flight starts from 0", () => {
  const tau = P.v("input.spring_tau_s"), n = Math.ceil((tau * Math.log(1 / 0.002)) / FRAME) + 1;
  for (const autoRudderOn of [false, true]) {
    const { loop, hook } = rig();
    hook.airStart();
    hook.trim({ kias: 65, alt_ft: 3000 });
    hook.pause();
    const sys = loop.sys, y0 = sys.sw["ctl.yoke"].slice(), r0 = sys.sw["ctl.pedals"][0], ped = () => sys.sw["ctl.pedals"], ground = { onGround: true, slip: 0 };
    assert.ok(Math.abs(r0) > 0.02, `the trim holds a rudder: ${r0}`);
    const m = createInputModel({ P, controls: CONTROLS, settings: { autoRudder: autoRudderOn, yokeSens: "high" } });
    ticks(m, sys, 30, { onGround: false, slip: 0 });
    assert.equal(ped()[0], r0, `${autoRudderOn}: in the air the trimmed rudder stays`);
    for (let i = 0; i < 30; i++) assert.deepEqual(m.tick(0, { sw: sys.sw, ...ground }).sets, [], "a paused page moves nothing");
    // touchdown with the left toe brake held: the rudder glides to the middle, no jump, and the brake stays on
    apply(sys, m.button("brakeL", true, sys.sw));
    ticks(m, sys, 1, ground);
    assert.ok(Math.abs(ped()[0]) < Math.abs(r0) && Math.abs(ped()[0]) > 0.8 * Math.abs(r0), `one frame: ${r0} → ${ped()[0]}`);
    ticks(m, sys, n, ground);
    assert.deepEqual(ped(), [0, 1, 0], `${autoRudderOn}: the middle exactly`);
    apply(sys, m.button("brakeL", false, sys.sw));
    assert.equal(ticks(m, sys, 30, ground).length, 0, "and quiet");
    assert.deepEqual(sys.sw["ctl.yoke"], y0, "the yoke's rest is left alone");
    // off again: the rest is 0 now, as after a start on the runway
    apply(sys, m.pointer("rudder", "start", { size: 300 }, sys.sw));
    apply(sys, m.pointer("rudder", "move", { dx: 75, size: 300 }, sys.sw));
    assert.ok(near(ped()[0], 0.5, 1e-12), `the strip from the middle: ${ped()[0]}`);
    apply(sys, m.pointer("rudder", "end", {}, sys.sw));
    ticks(m, sys, n, ground);
    assert.equal(ped()[0], 0);
  }
  // the strip held through the touchdown: what the player holds stays, only the trimmed flight's part goes
  const { loop, hook } = rig();
  hook.airStart();
  hook.trim({ kias: 65, alt_ft: 3000 });
  hook.pause();
  const sys = loop.sys, r0 = sys.sw["ctl.pedals"][0], m = createInputModel({ P, controls: CONTROLS, settings: { autoRudder: true } });
  apply(sys, m.pointer("rudder", "start", { size: 300 }, sys.sw));
  apply(sys, m.pointer("rudder", "move", { dx: -45, size: 300 }, sys.sw));
  assert.ok(near(sys.sw["ctl.pedals"][0], r0 - 0.3, 1e-12));
  ticks(m, sys, n, { onGround: true, slip: 0 });
  assert.ok(near(sys.sw["ctl.pedals"][0], -0.3, 1e-12), `held: ${sys.sw["ctl.pedals"][0]}`);
});

test("the cockpit's own sheet in flight (ق191): the yoke and the pedals held there add to the trimmed rest and go back to it; a held rudder or toe brake is not written over by the auto-rudder", () => {
  const { loop, hook } = rig();
  hook.airStart();
  hook.trim({ kias: 70, alt_ft: 3000 });
  hook.pause();
  const sys = loop.sys, y0 = sys.sw["ctl.yoke"].slice(), r0 = sys.sw["ctl.pedals"][0], air = { onGround: false, slip: 0.4 };
  const m = createInputModel({ P, controls: CONTROLS, settings: { autoRudder: true, yokeSens: "low", invertPitch: true } });
  // the yoke: at once, no curve and no inversion (a sheet's pad shows the wheel itself), held through the frames, then the rest exactly
  apply(sys, m.hand("yoke", [0.3, -0.5], sys.sw));
  assert.ok(near(sys.sw["ctl.yoke"][0], y0[0] + 0.3) && near(sys.sw["ctl.yoke"][1], y0[1] - 0.5), `rest + hand: ${sys.sw["ctl.yoke"]}`);
  ticks(m, sys, 60, { onGround: false, slip: 0 });
  assert.ok(near(sys.sw["ctl.yoke"][1], y0[1] - 0.5), "held: it stays");
  apply(sys, m.hand("yoke", [0, 0], sys.sw));
  assert.deepEqual(sys.sw["ctl.yoke"], y0, "let go: the trimmed yoke, not 0");
  // the rudder: with the ball out the auto-rudder would step on it; the held rudder stays where the foot is
  apply(sys, m.hand("pedals", [0.6, 0, 0], sys.sw));
  ticks(m, sys, 90, air);
  assert.ok(near(sys.sw["ctl.pedals"][0], r0 + 0.6), `the held rudder stays: ${sys.sw["ctl.pedals"][0]}`);
  assert.equal(m.state().auto, 0, "the auto-rudder is off while the foot is on the pedal");
  apply(sys, m.hand("pedals", [0, 0, 0], sys.sw));
  assert.ok(Math.abs(sys.sw["ctl.pedals"][0] - r0) < 1e-9, "let go: the trimmed rudder");
  // each toe brake held through the auto-rudder's own writes: the left one, then the right one (AIR-1: the right one was in no test)
  for (const [side, l, r] of [["left", 1, 0], ["right", 0, 1]]) {
    ticks(m, sys, 30, { onGround: false, slip: 0 });
    apply(sys, m.hand("pedals", [0, l, r], sys.sw));
    assert.deepEqual(sys.sw["ctl.pedals"].slice(1), [l, r], `the ${side} brake at once`);
    const w = ticks(m, sys, 30, air).filter(([id]) => id === "pedals");
    assert.ok(w.length > 5, "the auto-rudder writes the pedals meanwhile");
    assert.ok(w.every(([, v]) => v[1] === l && v[2] === r), `and keeps the held ${side} brake`);
    apply(sys, m.hand("pedals", [0, 0, 0], sys.sw));
    assert.deepEqual(sys.sw["ctl.pedals"].slice(1), [0, 0], `the ${side} brake let go`);
  }
  assert.equal(m.hand("flaps", 10, sys.sw), null, "no other control goes through it");
});

test("a slow page (4 frames/s: 0.25 s of real time, 8 steps of flight a frame, ق191): the auto-rudder runs on the flight's time and the ball settles", () => {
  const settle = (flightDt) => {
    const { loop, hook } = rig();
    hook.airStart();
    hook.trim({ kias: 90, alt_ft: 3000 });
    hook.pause();
    const sys = loop.sys, m = createInputModel({ P, controls: CONTROLS, settings: { autoRudder: true } });
    let worst = 0;
    const run = (s, from) => { for (let i = 0; i < Math.round(s * 15); i++) { apply(sys, m.tick(0.25, { sw: sys.sw, onGround: false, slip: loop.ad ? loop.ad.slip : 0, flightDt }).sets); hook.step(8); if (i >= from * 15) worst = Math.max(worst, Math.abs(loop.ad.slip)); } };
    apply(sys, m.hand("pedals", [0.6, 0, 0], sys.sw)); run(1.5, 9);
    apply(sys, m.hand("pedals", [0, 0, 0], sys.sw)); run(12, 7);   // 7 s after the rudder is let go
    return worst;
  };
  const good = settle(8 / 120), old = settle(null);
  assert.ok(good < 0.15, `the ball after 7 s: at most ${good.toFixed(2)}`);
  assert.ok(old > 3 * good, `(with the whole frame's time it swings on: ${old.toFixed(2)}, against ${good.toFixed(2)})`);
});

test("a frame without time (dt 0: the page's frames while the flight is paused, review F2): held keys and the auto-rudder write nothing", () => {
  const sys = sysRunning();
  const m = createInputModel({ P, controls: CONTROLS, settings: { autoRudder: true } });
  sys.set("throttle", 0.5); sys.set("trim", 0);
  const air = { onGround: false, slip: 0.3 };   // in the air with the ball off centre: the auto-rudder works
  ticks(m, sys, 30, air);
  const ped = sys.sw["ctl.pedals"][0], auto = m.state().auto;
  assert.ok(Math.abs(auto) > 0.01, `the auto-rudder took the ball: ${auto}`);
  apply(sys, m.key("PageDown", true, {}, sys.sw).sets); apply(sys, m.key("End", true, {}, sys.sw).sets); apply(sys, m.key("ArrowLeft", true, {}, sys.sw).sets);
  let n = 0;
  for (let i = 0; i < 600; i++) n += apply(sys, m.tick(0, { sw: sys.sw, ...air }).sets).length;   // ten seconds of paused frames
  assert.equal(n, 0, "nothing written");
  assert.equal(sys.sw["eng.throttle"], 0.5, "the throttle key held"); assert.equal(sys.sw["ctl.trim"], 0, "the trim key held");
  assert.equal(sys.sw["ctl.pedals"][0], ped, "the rudder"); assert.equal(m.state().auto, auto, "the auto-rudder's integrator");
  // the same keys with time move them again
  ticks(m, sys, 6, air);
  assert.ok(sys.sw["eng.throttle"] < 0.5 && sys.sw["ctl.trim"] > 0 && sys.sw["ctl.yoke"][1] < 0, `${sys.sw["eng.throttle"]} ${sys.sw["ctl.trim"]} ${sys.sw["ctl.yoke"]}`);
});

test("reset(): a new start finds the wheel and the pedals at rest and the lock off, with no frame run (panel3, core4); the first touch does not jump", () => {
  const sys = sysRunning(), m = createInputModel({ P, controls: CONTROLS, settings: {} });
  const hold = () => {   // the yoke locked away from the middle, a rudder and a brake held, a key down
    apply(sys, m.pointer("yoke", "start", { size: 200 }, sys.sw)); apply(sys, m.pointer("yoke", "move", { dx: 50, dy: 60, size: 200 }, sys.sw));
    apply(sys, m.lock(true)); apply(sys, m.pointer("yoke", "end", {}, sys.sw));
    apply(sys, m.pointer("rudder", "start", { size: 300 }, sys.sw)); apply(sys, m.pointer("rudder", "move", { dx: 60, size: 300 }, sys.sw));
    apply(sys, m.button("brakeL", true, sys.sw)); apply(sys, m.key("KeyD", true, {}, sys.sw).sets); ticks(m, sys, 6, { onGround: true });
    assert.ok(sys.sw["ctl.yoke"][1] > 0.4 && sys.sw["ctl.pedals"][0] > 0.2 && sys.sw["ctl.pedals"][1] === 1, JSON.stringify([sys.sw["ctl.yoke"], sys.sw["ctl.pedals"]]));
  };
  hold();
  apply(sys, m.reset());
  assert.deepEqual([sys.sw["ctl.yoke"], sys.sw["ctl.pedals"], m.state().lock], [[0, 0], [0, 0, 0], false], "at rest at once");
  assert.equal(ticks(m, sys, 60, { onGround: true }).length, 0, "and nothing comes back: no key, no lock");
  apply(sys, m.pointer("yoke", "start", { size: 200 }, sys.sw)); apply(sys, m.pointer("yoke", "move", { dx: 1, dy: 0, size: 200 }, sys.sw));
  assert.ok(Math.abs(sys.sw["ctl.yoke"][1]) < 0.03 && sys.sw["ctl.yoke"][0] === 0, `a touch of 1 px: ${sys.sw["ctl.yoke"]}`);
  apply(sys, m.pointer("yoke", "end", {}, sys.sw)); ticks(m, sys, 60, { onGround: true });
  // another view of the cockpit runs no frame of the controls: what is not locked centres at once (panel9), the locked wheel stays
  hold();
  apply(sys, m.reset({ keepLock: true }));
  assert.ok(m.state().lock && sys.sw["ctl.yoke"][1] > 0.4, "the lock keeps the wheel where the player left it"); assert.deepEqual(sys.sw["ctl.pedals"], [0, 0, 0]);
  apply(sys, m.lock(false)); apply(sys, m.reset({ keepLock: true }));
  assert.deepEqual(sys.sw["ctl.yoke"], [0, 0]);
  assert.deepEqual(m.reset(), [], "at rest it writes nothing");
});

test("efficiency: a model at rest writes nothing; a held control writes once per OUT_EPS of movement", () => {
  const sys = sysRunning();
  const m = createInputModel({ P, controls: CONTROLS, settings: {} });
  assert.equal(ticks(m, sys, 120, { onGround: true }).length, 0);
  apply(sys, m.pointer("yoke", "start", { size: 200 }, sys.sw));
  let n = 0;
  for (let px = 0; px <= 90; px += 0.05) n += apply(sys, m.pointer("yoke", "move", { dx: px, dy: 0, size: 200 }, sys.sw)).length;
  assert.ok(n <= Math.ceil(1 / OUT_EPS) + 1, `${n} writes for a full deflection`);
  assert.equal(CTL.yoke, "yoke");
});
