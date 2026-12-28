// node tests/sim/index.mjs : site/v2/flight/freeflight.js, the free flight screen's pure parts (Phase 5, W7; decisions
// ق138–ق149): the seven starts of the home airport through the page's own applyStart on the loop and hook the page builds
// (each one where it says, the chocks out, the parking brake as it says, the engine as it says), «أعد» after a crash (the same
// start again, the crash gone), the words of the screen (the touchdown's sink rate in ft/min, every crash cause of the flight
// model in Arabic), and the render blend of the two last states (sim/loop.js alpha / prevKin).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createLoop, STEP } from "../../sim/loop.js";
import { createSimHook } from "../../sim/hook.js";
import { createSystems } from "../../sim/systems.js";
import { createFdm } from "../../sim/fdm.js";
import { createAirdata } from "../../sim/airdata.js";
import { createAutopilot } from "../../sim/autopilot.js";
import { createGround } from "../../sim/ground.js";
import { createNav } from "../../sim/nav.js";
import { qToMat } from "../../sim/vec.js";
import {
  freeStarts, startById, applyStart, nightLights, hashOf, idOfHash, partsHTML, partsText, stateParts, fdmToast, crashInfo, CRASH_CAUSES,
  blendKin, homeEnd, FPM_PER_FPS,
} from "../../site/v2/flight/freeflight.js";
import { esc } from "../../site/v2/flight/ui.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (f) => JSON.parse(fs.readFileSync(ROOT + f, "utf8"));
const VALUES = J("data/c172s-training-values.json"), CONTROLS = J("data/cockpit-controls.json"), AV = J("data/avionics.json"), W = J("data/world.json");
const P = makeParams(VALUES);
const APT = W.airports[0], PK = APT.parking[0];
const GROUND = createGround(W, createNav(W));

// the page's rig (site/v2/flight/main.js openCockpit): cold systems, the aircraft on the ramp with the chocks in
function rig() {
  const makeSys = (start, env) => createSystems(P, { controls: CONTROLS, variant: "2023+", seed: 1, start, env, avionics: AV, world: W });
  const fdm = createFdm(P, { ground: GROUND, world: W, state: { x_m: PK.pos[0], z_m: PK.pos[1], hdg_deg: PK.hdg, onGround: true } });
  fdm.setChocks(true);
  const loop = createLoop({ P, sys: makeSys("cold"), fdm, airdata: createAirdata(P), autopilot: createAutopilot(P) });
  const told = [];
  const hook = createSimHook({ P, loop, world: W, makeSys, onSys: (s) => told.push(s) });
  return { hook, loop, fdm, makeSys, told };
}
const ctxOf = (R) => ({ hook: R.hook, loop: R.loop, makeSys: R.makeSys, onSys: (s) => R.told.push(s) });

test("freeflight.js is pure: it imports only sim/vec.js, and uses no DOM, three.js, JSON, time or Math.random", () => {
  const code = fs.readFileSync(ROOT + "site/v2/flight/freeflight.js", "utf8");
  const imports = [...code.matchAll(/^import .* from "(.*)";$/gm)].map((m) => m[1]);
  assert.deepEqual(imports, ["../../../sim/vec.js"]);
  for (const bad of ["Math.random", "Date.now", "performance.", "document.", "window.", "THREE", "require(", "fetch(", "JSON.", "localStorage"]) assert.ok(!code.includes(bad), bad);
});

test("the seven starts: the home airport's ILS runway end (27), the hook's teleports, the cruise height from sys.air_start", () => {
  const S = freeStarts(W, P);
  assert.equal(homeEnd(W).rwy, "27", "the runway end with the ILS");
  assert.deepEqual(S.map((s) => s.id), ["ramp_cold", "ramp_run", "hold", "lineup", "final", "downwind", "cruise"]);
  assert.deepEqual(S.map((s) => s.teleport), ["ramp", "ramp", "hold_27", "rwy_27", "final_3nm_27", "downwind_27", "cruise_3000"]);
  assert.deepEqual(S.map((s) => s.sys), ["cold", "running", "running", "running", "cold", "cold", "cold"]);
  assert.deepEqual(S.map((s) => s.air), [false, false, false, false, true, true, true]);
  assert.equal(startById(S, "lineup").park, "OFF");
  assert.equal(startById(S, "nope"), null);
  const cruise = partsText(startById(S, "cruise").title);
  assert.ok(cruise.includes(String(P.v("sys.air_start")[0])), cruise);
  for (const s of S) {
    assert.ok(partsText(s.title).length > 4 && partsText(s.note).length > 4, s.id);
    assert.ok(!/[A-Za-z]/.test(s.title.filter((p) => typeof p === "string").join("")), `${s.id}: Latin only inside { ltr } parts`);
    assert.equal(idOfHash(hashOf(s.id)), s.id);
  }
  assert.equal(idOfHash("#cockpit"), null); assert.equal(idOfHash("#fly-<x>"), null);
  assert.throws(() => freeStarts({ airports: [] }, P), /no airport/);
});

test("applyStart: each start puts the aircraft where it says, the chocks out, the parking brake and the engine as it says", () => {
  const R = rig();
  const tdz = APT.runways.flatMap((r) => r.ends).find((e) => e.id === "27");
  for (const st of freeStarts(W, P)) {
    const s = applyStart(ctxOf(R), st);
    const sys = R.loop.sys;
    assert.equal(s.chocks, false, `${st.id}: chocks out`);
    assert.equal(s.crashed, null, st.id);
    assert.equal(s.onGround, !st.air, `${st.id}: on the ground ${s.onGround}`);
    assert.equal(!!(sys.out.eng && sys.out.eng.running), st.sys !== "cold" || st.air, `${st.id}: engine running ${sys.out.eng && sys.out.eng.running}`);
    if (!st.air) assert.equal(sys.sw["ctl.park"], st.park || "SET", `${st.id}: park ${sys.sw["ctl.park"]}`);
    if (st.air) assert.ok(s.agl_ft > 200 && s.kias > 50, `${st.id}: flying ${s.agl_ft} ft ${s.kias} kt`);
    if (st.id === "lineup") assert.ok(Math.hypot(s.x_m - tdz.thr[0], s.z_m - tdz.thr[1]) < 60 && Math.abs(((s.hdg - tdz.hdg + 540) % 360) - 180) < 2, `lineup at the threshold ${s.x_m} ${s.z_m} ${s.hdg}`);
    if (st.id.startsWith("ramp")) assert.ok(Math.hypot(s.x_m - PK.pos[0], s.z_m - PK.pos[1]) < 2, `${st.id} at the parking spot`);
    assert.deepEqual(R.loop.events(), [], `${st.id}: the last flight's news drained`);
    // a few seconds of flight: nothing crashes, the air starts keep flying
    R.hook.pause(); R.hook.step(240); R.hook.resume();
    assert.equal(R.fdm.crashed, null, `${st.id}: no crash in 2 s`);
    if (st.air) assert.equal(R.hook.state().onGround, false, st.id);
  }
});

test("the running starts on the ground (ق162): hold and ramp_run at the IM's ground RPM held by the parking brake, lineup at idle standing still; LOW VOLTS only at idle", () => {
  const R = rig(), S = freeStarts(W, P);
  assert.deepEqual(S.map((s) => s.thr), [null, "ground", "ground", "idle", null, null, null]);
  const [g0, g1] = P.v("engine.ground_rpm"), idle = P.v("engine.idle_rpm"), low = P.v("elec.low_volts");
  const thrRun = R.makeSys("running", { onGround: true, tas_ms: 0 }).sw["eng.throttle"];
  assert.ok(thrRun > 0.02, `the systems' running start opens the throttle: ${thrRun}`);
  for (const id of ["ramp_run", "hold", "lineup"]) {
    const st = startById(S, id);
    const s0 = applyStart(ctxOf(R), st);
    const sys = R.loop.sys;
    assert.equal(sys.sw["eng.throttle"], st.thr === "ground" ? thrRun : 0, `${id}: throttle ${sys.sw["eng.throttle"]}`);
    R.hook.pause(); R.hook.step(120 * 20); R.hook.resume();
    const s = R.hook.state(), o = sys.out, rpm = o.eng.rpm, lit = o.annun.includes("LOW VOLTS");
    const moved = Math.hypot(s.x_m - s0.x_m, s.z_m - s0.z_m);
    // the parking brake holds the ground RPM; at idle with the brakes released the aircraft creeps (0.5 m in 20 s today)
    assert.ok(moved < (st.thr === "ground" ? 0.05 : 1), `${id}: stands in 20 s (${moved.toFixed(3)} m)`);
    if (st.thr === "ground") {
      assert.ok(rpm >= g0 && rpm <= g1, `${id}: ${rpm.toFixed(0)} RPM inside engine.ground_rpm ${g0}–${g1}`);
      assert.ok(!lit && o.elec.mainV > low, `${id}: the alternator covers the loads, no LOW VOLTS (${o.elec.mainV.toFixed(2)} V, ${o.annun.join(", ") || "no annunciation"})`);
    } else {
      // the physics kept (IM: the least alternator output is at idle, and VOLTS may come on at low RPM with a load; it goes out
      // at higher RPM): the page does not toast it before the player acts (main.js S.quiet)
      assert.ok(Math.abs(rpm - idle) < 50, `${id}: idle ${rpm.toFixed(0)} RPM (engine.idle_rpm ${idle})`);
      assert.ok(lit && o.elec.altA < o.elec.loadA, `${id}: at idle the alternator (${o.elec.altA.toFixed(1)} A) is under the loads (${o.elec.loadA.toFixed(1)} A): LOW VOLTS ${lit}`);
      sys.set("eng.throttle", thrRun);
      R.hook.pause(); R.hook.step(120 * 5); R.hook.resume();
      assert.ok(!sys.out.annun.includes("LOW VOLTS"), `${id}: at the ground RPM LOW VOLTS goes out (${sys.out.eng.rpm.toFixed(0)} RPM, ${sys.out.elec.mainV.toFixed(2)} V)`);
    }
  }
});

test("a start at dusk or at night has the panel's lights up (ق245): on a live bus only, never over a dimmer that was moved, and LOW VOLTS stays out", () => {
  const D = ["dim.panel", "dim.pedestal", "dim.flood"], lvl = P.v("ck.night_dim");
  for (const st of freeStarts(W, P)) for (const time of ["day", "dusk", "night"]) {
    const R = rig(); applyStart(ctxOf(R), st);
    const lit = time !== "day" && st.id !== "ramp_cold";
    assert.equal(nightLights(R.loop.sys, time, lvl), lit, `${st.id} ${time}`);
    assert.deepEqual(D.map((k) => R.loop.sys.sw[k]), D.map(() => (lit ? lvl : 0)), `${st.id} ${time}`);
    assert.equal(R.loop.sys.sw["dim.displays"], 0, "the displays keep their automatic end");
    assert.equal(nightLights(R.loop.sys, time, lvl), false, "a second call changes nothing");
    if (!lit || st.thr === "idle") continue;   // at idle LOW VOLTS is lit by day too (the test above)
    R.hook.pause(); R.hook.step(120 * 20); R.hook.resume();
    assert.ok(!R.loop.sys.out.annun.includes("LOW VOLTS"), `${st.id} ${time}: the panel's lights do not light LOW VOLTS`);
  }
  const R = rig(); applyStart(ctxOf(R), startById(freeStarts(W, P), "cruise")); R.loop.sys.set("dim.panel", 0.2);
  assert.equal(nightLights(R.loop.sys, "night", lvl), false); assert.equal(R.loop.sys.sw["dim.flood"], 0);
});

test("«أعد» after a crash: the same start again, the crash gone, on the same loop (no new page)", () => {
  const R = rig(), st = startById(freeStarts(W, P), "final");
  applyStart(ctxOf(R), st);
  const fdm0 = R.fdm;
  // banked 80° at 30 ft above the ground: a wing tip hits the ground within two seconds
  R.hook.setState({ agl_ft: 30, roll: 80, kias: 90 });
  R.hook.pause();
  let n = 0;
  while (!R.fdm.crashed && n < 120 * 10) { R.hook.step(12); n += 12; }
  const c = R.fdm.crashed;
  assert.ok(c && CRASH_CAUSES.includes(c.cause), `a known crash cause: ${JSON.stringify(c)}`);
  const ev = R.loop.events("fdm").find((e) => e.kind === "crash");
  assert.ok(ev && crashInfo(ev).known, `the crash event's cause has Arabic words: ${JSON.stringify(ev)}`);
  R.hook.resume();
  const s = applyStart(ctxOf(R), st);
  assert.equal(R.fdm, fdm0, "the same flight model");
  assert.equal(s.crashed, null); assert.equal(s.onGround, false);
  R.hook.pause(); R.hook.step(240);
  assert.equal(R.fdm.crashed, null, "flying again");
});

test("a terrain crash of the flight model carries its sink rate, and the crash screen tells it (review F5 of the free-flight core)", () => {
  const R = rig();
  applyStart(ctxOf(R), startById(freeStarts(W, P), "final"));
  // stalled 40 ft above the ground, the throttle closed and the yoke back: it drops onto its wheels faster than limit.sink_crash_fps
  R.hook.setState({ agl_ft: 40, pitch: 14, kias: 45 });
  R.hook.input({ throttle: 0, yoke: [0.6, 0] });
  R.hook.pause();
  let n = 0;
  while (!R.fdm.crashed && n < 120 * 15) { R.hook.step(12); n += 12; }
  const all = R.loop.events("fdm"), ev = all.find((e) => e.kind === "crash");
  assert.ok(ev && ev.cause === "terrain" && R.fdm.crashed && R.fdm.crashed.cause === "terrain", `a terrain crash: ${JSON.stringify(all)}`);
  assert.ok(ev.sink_fps > P.v("limit.sink_crash_fps"), `the crash event's own sink rate: ${ev.sink_fps} ft/s`);
  const td = all.find((e) => e.kind === "touchdown" && e.wheel === ev.id);
  if (td) assert.equal(ev.sink_fps, td.sink_fps, "the same contact's sink as its touchdown");
  const info = crashInfo(ev);
  assert.ok(info.known && info.detail && partsText(info.detail).includes(String(Math.round(ev.sink_fps * FPM_PER_FPS))), `the detail line: ${info.detail && partsText(info.detail)}`);
  R.hook.resume();
});

test("the words: touchdown in ft/min, the other flight-model toasts, every crash cause in Arabic, the state chip", () => {
  const td = fdmToast({ kind: "touchdown", sink_fps: 4.2 });
  assert.equal(partsText(td), `لامست العجلات الأرض · معدل النزول ${Math.round(4.2 * FPM_PER_FPS)} قدماً في الدقيقة`);
  assert.ok(partsText(fdmToast({ kind: "touchdown", sink_fps: 9 }, true)).startsWith("هبوط قاسٍ"));
  assert.ok(partsHTML(td, esc).includes(`<bdi dir="ltr">${Math.round(4.2 * 60)}</bdi>`));
  for (const k of ["tail_strike", "runway_excursion", "bounds", "over_g"]) assert.ok(fdmToast({ kind: k, pitch_deg: 12, nz: 4.1 }), k);
  for (const k of ["liftoff", "stall_horn", "crash", "nope"]) assert.equal(fdmToast({ kind: k }), null, k);
  // the causes the flight model and the gear can give (sim/fdm.js, sim/gear.js): each has its own Arabic words
  const src = fs.readFileSync(ROOT + "sim/fdm.js", "utf8") + fs.readFileSync(ROOT + "sim/gear.js", "utf8");
  const causes = new Set([...src.matchAll(/cause: "([a-z_]+)"/g)].map((m) => m[1]));
  for (const c of ["terrain", "gear_collapse", "structural"]) assert.ok(causes.has(c), `the sim gives ${c}`);
  for (const c of causes) assert.ok(crashInfo({ cause: c }).known, `Arabic words for the cause ${c}`);
  for (const c of CRASH_CAUSES) { const i = crashInfo({ cause: c }); assert.ok(/[\u0600-\u06FF]/.test(i.cause) && !/[A-Za-z]/.test(i.cause), c); }
  assert.equal(crashInfo({ cause: "?" }).known, false);
  assert.ok(partsText(crashInfo({ cause: "terrain", sink_fps: 20 }).detail).includes("1200"));
  assert.equal(partsText(stateParts({ crashed: true, paused: true })), "تحطّمت الطائرة");
  assert.equal(partsText(stateParts({ paused: true, onGround: true })), "متوقّف مؤقتاً");
  assert.equal(partsText(stateParts({ onGround: true, park: true })), "على الأرض · فرامل الوقوف مشدودة");
  assert.equal(partsText(stateParts({ onGround: false })), "في الجو");
  assert.equal(partsHTML(["<b>", { ltr: "a&b" }], esc), '&lt;b&gt;<bdi dir="ltr">a&amp;b</bdi>');
});

test("the render blend: blendKin between the two last states; loop.alpha / loop.prevKin from advance()", () => {
  const R = rig();
  applyStart(ctxOf(R), startById(freeStarts(W, P), "cruise"));
  const loop = R.loop;
  loop.advance(STEP * 2.5);
  const prev = loop.prevKin, cur = R.fdm.kin(), a = loop.alpha;
  assert.ok(prev && Math.abs(cur.t - prev.t - STEP) < 1e-9, "prevKin is the state one step before the last");
  assert.ok(Math.abs(a - 0.5) < 1e-6, `alpha ${a}`);
  assert.equal(blendKin(prev, cur, 1), cur); assert.equal(blendKin(null, cur, 0.3), cur);
  const b0 = blendKin(prev, cur, 0), bh = blendKin(prev, cur, 0.5);
  for (let i = 0; i < 3; i++) {
    assert.ok(Math.abs(b0.pos_w[i] - prev.pos_w[i]) < 1e-9);
    assert.ok(Math.abs(bh.pos_w[i] - (prev.pos_w[i] + cur.pos_w[i]) / 2) < 1e-9);
  }
  assert.ok(Math.abs(Math.hypot(...bh.q) - 1) < 1e-12);
  const M = qToMat(bh.q);
  assert.deepEqual(bh.R_bn, M);
  // the short arc: q and −q are the same attitude
  const neg = { ...prev, q: prev.q.map((v) => -v) }, bn = blendKin(neg, cur, 0.5);
  for (let i = 0; i < 4; i++) assert.ok(Math.abs(bn.q[i] - bh.q[i]) < 1e-12);
  loop.pause(); assert.equal(loop.prevKin, null, "pause: nothing to blend from");
  loop.resume(); loop.advance(STEP * 1.2); assert.ok(loop.prevKin);
  loop.step(); assert.equal(loop.prevKin, null, "a step alone (the hook's step(n)): nothing to blend from");
});
