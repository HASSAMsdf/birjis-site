// node --test tests/sim/ : the coach (sim/assist.js; Phase 6, lane A part 2, M4; decision ق159). Made-up views of a
// frame first (each rule, the gap, the repeat, the aid levels, serialize / restore), then the coach on a mission driven by
// the hook (sim/hook.js): the after-start item left undone is reminded with its control before the list closes. The
// texts of the lines are paid (content/c172/cockpit-modes.json flight_game): no text is copied here; the last test only
// checks that every rule and every mission has its keys there, by name.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createLoop } from "../../sim/loop.js";
import { createSimHook } from "../../sim/hook.js";
import { createSystems } from "../../sim/systems.js";
import { createFdm } from "../../sim/fdm.js";
import { createAirdata } from "../../sim/airdata.js";
import { createAutopilot } from "../../sim/autopilot.js";
import { createGround } from "../../sim/ground.js";
import { createNav } from "../../sim/nav.js";
import { CRITERIA } from "../../sim/score.js";
import { createAssist, assistIssues, quantityOf, controlOf, COACH_RULES, LEVELS } from "../../sim/assist.js";
import { flightData } from "./lib/cold_flight.mjs";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (f) => JSON.parse(fs.readFileSync(ROOT + f, "utf8"));
const D = flightData();
const P = makeParams(D.values);
const W = D.data.world, STRUCT = J("data/checklists.json"), MISSIONS = J("data/missions.json");
const GAP = P.v("game.coach.min_gap_s"), REPEAT = P.v("game.coach.repeat_s"), WAIT = P.v("game.coach.item_wait_s"), MARGIN = P.v("game.coach.margin_kt");

// a made-up frame: in the air at 2000 ft AGL in the climb, nothing wrong
const view = (o = {}) => ({ t: 0, phase: "climb", over: null, onGround: false, agl_ft: 2000, kias: 80, flaps_deg: 0, current: null, lists: [], edges: [], live: [], events: [], ...o });
const rules = (lines) => lines.map((l) => l.rule);

test("sim/assist.js is pure: it imports only sim/score.js, and uses no DOM, three.js, JSON, time or Math.random", () => {
  const code = fs.readFileSync(ROOT + "sim/assist.js", "utf8");
  assert.deepEqual([...code.matchAll(/^import .* from "(.*)";$/gm)].map((m) => m[1]), ["./score.js"]);
  for (const bad of ["Math.random", "Date.now", "performance.", "document.", "window.", "THREE", "require(", "fetch(", "JSON."]) assert.ok(!code.includes(bad), bad);
});

test("the coach's rows exist, and every band / min / max criterion has a quantity and a rule for each side it can leave by", () => {
  assert.deepEqual(assistIssues(P), []);
  assert.equal(new Set(COACH_RULES).size, COACH_RULES.length);
  assert.deepEqual(LEVELS, ["all", "some", "none"]);
  assert.equal(quantityOf("approach_spd"), "speed");
  assert.equal(quantityOf("pattern_alt"), "alt");
  assert.equal(quantityOf("nav_hdg"), "hdg");
  assert.equal(quantityOf("steep_bank"), "bank");
  assert.equal(quantityOf("eng_cht"), "eng");
  assert.equal(quantityOf("touchdown_zone"), null);
  for (const [id, d] of Object.entries(CRITERIA)) if (["band", "min", "max"].includes(d.kind)) assert.ok(quantityOf(id), id);
  assert.throws(() => createAssist({ P, level: "most" }), /unknown aid level/);
});

test("a band criterion near its edge (game.coach.edge_frac), still inside: warned with its criterion and side, before any deduction", () => {
  const A = createAssist({ P });
  const edge = (frac, dev, inside = true) => ({ id: "approach_spd", value: 70, lo: 65, hi: 75, dev, frac, inside });
  assert.deepEqual(A.update(view({ t: 1, phase: "approach", edges: [edge(0.5, 2.5)] })), [], "half way to the edge: quiet");
  const [l] = A.update(view({ t: 2, phase: "approach", edges: [edge(P.v("game.coach.edge_frac"), 3.75)] }));
  assert.deepEqual([l.rule, l.cls, l.cause, l.criterion, l.side, l.aid], ["speed_hi", "warn", "edge", "approach_spd", "hi", false]);
  // the slow side, and outside while its grace runs (live), on another criterion: after the gap
  const B = createAssist({ P });
  const live = [{ id: "pattern_alt", out_s: 2, dev: -120, value: 1480, limit: [1500, 1700], failed: false, grace_s: 3 }];
  assert.deepEqual(rules(B.update(view({ t: 5, phase: "downwind", live }))), ["alt_lo"]);
  // a criterion already deducted (failed) is not warned: too late
  const C = createAssist({ P });
  assert.deepEqual(C.update(view({ t: 5, phase: "downwind", live: [{ ...live[0], failed: true }] })), []);
});

test("one line in game.coach.min_gap_s at most, by priority; never twice while its cause lasts; again after it clears and game.coach.repeat_s", () => {
  const A = createAssist({ P });
  const fast = { kias: P.v("spd.vfe_10") - MARGIN, flaps_deg: 10 };
  const edges = [{ id: "takeoff_vy", value: 79, lo: 69, hi: 79, dev: 5, frac: 1, inside: true }];
  // two causes in one frame: the flaps first (its priority), the edge after the gap
  assert.deepEqual(rules(A.update(view({ t: 10, ...fast, edges }))), ["flap_speed"]);
  assert.deepEqual(A.update(view({ t: 10 + GAP - 0.5, ...fast, edges })), [], "inside the gap");
  assert.deepEqual(rules(A.update(view({ t: 10 + GAP, ...fast, edges }))), ["speed_hi"]);
  for (let t = 10 + GAP; t < 10 + 3 * REPEAT; t += 1) assert.deepEqual(A.update(view({ t, ...fast, edges })), [], `not again while it lasts (t ${t})`);
  // cleared, back within repeat_s of the last time it was said: quiet; after it: said again
  const t1 = 10 + 3 * REPEAT;
  A.update(view({ t: t1 }));
  assert.deepEqual(rules(A.update(view({ t: t1 + 1, ...fast }))), ["flap_speed"], "the last flap line was at t 10: long ago");
  A.update(view({ t: t1 + 2 }));
  assert.deepEqual(A.update(view({ t: t1 + 2 + GAP, ...fast })), [], "said at t1+1: within repeat_s");
  A.update(view({ t: t1 + 3 + REPEAT }));
  assert.deepEqual(rules(A.update(view({ t: t1 + 4 + REPEAT, ...fast }))), ["flap_speed"]);
  assert.equal(A.count, 4);
});

test("the flaps near their limit speed (spd.vfe_10 / spd.vfe_full less game.coach.margin_kt) and Vne; not on the ground", () => {
  const say = (o) => rules(createAssist({ P }).update(view({ t: 1, ...o })));
  assert.deepEqual(say({ flaps_deg: 10, kias: P.v("spd.vfe_10") - MARGIN - 1 }), []);
  assert.deepEqual(say({ flaps_deg: 10, kias: P.v("spd.vfe_10") - MARGIN }), ["flap_speed"]);
  assert.deepEqual(say({ flaps_deg: 20, kias: P.v("spd.vfe_full") - MARGIN - 1 }), []);
  assert.deepEqual(say({ flaps_deg: 20, kias: P.v("spd.vfe_full") - MARGIN }), ["flap_speed"]);
  assert.deepEqual(say({ flaps_deg: 0, kias: P.v("spd.vfe_10") + 10 }), []);
  assert.deepEqual(say({ kias: P.v("spd.vne") - MARGIN }), ["vne_near"]);
  assert.deepEqual(say({ onGround: true, agl_ft: 0, flaps_deg: 30, kias: P.v("spd.vfe_full") }), []);
});

test("the stall horn in the air (above game.coach.quiet_agl_ft, not in the landing); an emergency list first of all", () => {
  const horn = [{ kind: "stall_horn", on: true }];
  assert.deepEqual(rules(createAssist({ P }).update(view({ t: 1, events: horn }))), ["stall_horn"]);
  assert.deepEqual(createAssist({ P }).update(view({ t: 1, phase: "landing", agl_ft: 10, events: horn })), []);
  assert.deepEqual(createAssist({ P }).update(view({ t: 1, phase: "approach", agl_ft: P.v("game.coach.quiet_agl_ft") - 1, events: horn })), []);
  // the horn's state is kept between frames until its off event
  const A = createAssist({ P });
  A.update(view({ t: 1, phase: "landing", agl_ft: 10, events: horn }));
  assert.deepEqual(rules(A.update(view({ t: 2, phase: "go_around", agl_ft: 300 }))), ["stall_horn"]);
  const B = createAssist({ P });
  B.update(view({ t: 1, phase: "landing", agl_ft: 10, events: horn }));
  assert.deepEqual(B.update(view({ t: 2, phase: "go_around", agl_ft: 300, events: [{ kind: "stall_horn", on: false }] })), []);
  // the engine failure: the emergency list's line before the horn
  const C = createAssist({ P });
  const [l] = C.update(view({ t: 3, lists: ["em_fail_after_to"], events: [...horn, { kind: "failure_fired", fail: "engine", opens: "em_fail_after_to" }] }));
  assert.deepEqual([l.rule, l.list, l.cause], ["emergency", "em_fail_after_to", "failure"]);
  assert.deepEqual(rules(C.update(view({ t: 3 + GAP, lists: ["em_fail_after_to"] }))), ["stall_horn"]);
});

test("a checklist item left behind (the runner's out_of_order): warned with its control («خذني إليه»), waiting for the gap while still undone", () => {
  assert.equal(controlOf(STRUCT, "start", "st_beacon"), "beacon");
  assert.equal(controlOf(STRUCT, "start", "st_prop"), null);
  const cur = { list: "start", item: "st_beacon", control: "beacon", auto: true, now: false };
  // a line just said (the flaps, made up) opens a gap: the forgotten item waits for it, still undone
  const B = createAssist({ P, structure: STRUCT });
  B.update(view({ t: 1, flaps_deg: 10, kias: P.v("spd.vfe_10") }));
  const ooo = { kind: "out_of_order", list: "start", item: "st_master", expected: "st_beacon" };
  assert.deepEqual(B.update(view({ t: 2, current: cur, lists: ["start"], events: [ooo] })), [], "the gap");
  const [l] = B.update(view({ t: 1 + GAP, current: cur, lists: ["start"] }));
  assert.deepEqual([l.rule, l.list, l.item, l.target, l.cls], ["item_forgotten", "start", "st_beacon", "beacon", "warn"]);
  // done in the gap: not said
  const C = createAssist({ P, structure: STRUCT });
  C.update(view({ t: 1, flaps_deg: 10, kias: P.v("spd.vfe_10") }));
  C.update(view({ t: 2, current: cur, lists: ["start"], events: [ooo] }));
  assert.deepEqual(C.update(view({ t: 1 + GAP, current: { ...cur, item: "st_pump", control: "fuel_pump" }, lists: ["start"] })), []);
  // the list closed (the phase moved on: the deduction is made): not said
  const E = createAssist({ P, structure: STRUCT });
  E.update(view({ t: 1, flaps_deg: 10, kias: P.v("spd.vfe_10") }));
  E.update(view({ t: 2, current: cur, lists: ["start"], events: [ooo] }));
  assert.deepEqual(E.update(view({ t: 1 + GAP, current: null, lists: [] })), []);
  // «خذني إليه»: the control of the pilot's item; none with the aids off
  assert.equal(createAssist({ P }).takeMe(cur), "beacon");
  assert.equal(createAssist({ P, level: "none" }).takeMe(cur), null);
  assert.equal(createAssist({ P }).takeMe(null), null);
});

test("the item waiting (game.coach.item_wait_s, wrong all along): a hint with its control, aids «all» only; «some» warns only; «none» says nothing", () => {
  const cur = { list: "after_start", item: "as_nav_lights", control: "nav_lights", auto: true, now: false };
  const run = (level, now = false) => {
    const A = createAssist({ P, level });
    const out = [];
    for (let t = 0; t <= WAIT + 1; t += 0.5) out.push(...A.update(view({ t, onGround: true, agl_ft: 0, kias: 0, phase: "before_taxi", lists: ["after_start"], current: { ...cur, now: typeof now === "function" ? now(t) : now } })));
    return out;
  };
  const all = run("all");
  assert.deepEqual(all.map((l) => [l.rule, l.cls, l.target, l.aid, l.t]), [["item_waiting", "hint", "nav_lights", true, WAIT]]);
  assert.deepEqual(run("some"), []);
  assert.deepEqual(run("none"), []);
  assert.deepEqual(run("all", true), [], "right: nothing to remind");
  // right for a moment half way: the wait starts again from there
  assert.deepEqual(run("all", (t) => (t === WAIT / 2 ? true : false)), []);
  // «none»: not even a warning
  assert.deepEqual(createAssist({ P, level: "none" }).update(view({ t: 1, kias: P.v("spd.vne") })), []);
  assert.deepEqual(rules(createAssist({ P, level: "some" }).update(view({ t: 1, kias: P.v("spd.vne") }))), ["vne_near"]);
});

test("serialize / restore in the middle gives the same lines after, bit for bit", () => {
  const frames = [];
  for (let i = 0; i < 400; i++) {
    const t = i * 0.5;
    frames.push(view({
      t, phase: t < 100 ? "climb" : "approach", flaps_deg: t > 60 && t < 90 ? 10 : 0, kias: 80 + 30 * Math.sin(t / 9),
      edges: [{ id: "approach_spd", value: 70, lo: 65, hi: 75, dev: 5 * Math.sin(t / 7), frac: Math.abs(Math.sin(t / 7)), inside: true }],
      events: i % 97 === 5 ? [{ kind: "stall_horn", on: i % 2 === 1 }] : [],
      current: { list: "climb", item: "cl_x", control: "c", auto: true, now: t % 50 > 30 }, lists: ["climb"],
    }));
  }
  const A = createAssist({ P });
  const all = frames.flatMap((f) => A.update(f));
  assert.ok(all.length >= 5, `${all.length} lines`);
  const B = createAssist({ P });
  const head = frames.slice(0, 180).flatMap((f) => B.update(f));
  const C = createAssist({ P });
  C.restore(B.serialize());
  const tail = frames.slice(180).flatMap((f) => C.update(f));
  assert.deepEqual([...head, ...tail], all);
  assert.deepEqual(C.serialize(), A.serialize());
  assert.throws(() => createAssist({ P, level: "some" }).restore(A.serialize()), /bad state/);
});

// ---------------------------------------------------------------- on a mission, through the hook
function rig() {
  const makeSys = (start, env) => createSystems(P, { controls: D.data.controls, variant: "2017-2022", seed: 1, start, env, avionics: D.data.avionics, world: W });
  const PK = W.airports[0].parking[0];
  const fdm = createFdm(P, { ground: createGround(W, createNav(W)), world: W, state: { x_m: PK.pos[0], z_m: PK.pos[1], hdg_deg: PK.hdg, onGround: true } });
  const loop = createLoop({ P, sys: makeSys("cold"), fdm, airdata: createAirdata(P), autopilot: createAutopilot(P) });
  const hook = createSimHook({ P, loop, world: W, makeSys, missions: MISSIONS, checklists: STRUCT });
  hook.pause();
  return { hook, loop };
}
// the engine start of the IM, the nav lights left off (the after-start list's last item)
function startEngine(hook, loop) {
  const sys = loop.sys, run = (s) => { for (let i = 0; i < Math.round(s * 30); i++) hook.step(4); };
  sys.set("eng.throttle", P.v("start.throttle_open_in") / P.v("eng.throttle_travel_in"));
  sys.set("eng.mixture", 0); sys.set("elec.stby", "TEST");
  run(P.v("start.stby_test_s")); sys.release("elec.stby"); sys.set("elec.stby", "ARM");
  run(1); sys.set("elec.bat", "ON"); sys.set("elec.alt", "ON"); sys.set("lights.beacon", "ON");
  run(1); sys.set("fuel.pump", "ON"); sys.set("eng.mixture", 1);
  run(P.v("engine.prime_s")[0]); sys.set("eng.mixture", 0); sys.set("fuel.pump", "OFF");
  sys.set("eng.mags", "START");
  for (let i = 0; i < 300 && !sys.out.eng.running; i++) hook.step(4);
  sys.set("eng.mixture", 1); sys.release("eng.mags");
  for (let i = 0; i < 3000 && sys.out.eng.oilP < P.v("oil.press_green")[0]; i++) hook.step(4);
  sys.set("eng.throttle", 0.08); sys.set("elec.avn1", "ON"); sys.set("elec.avn2", "ON"); sys.set("lights.taxi", "ON");
  for (let i = 0; i < 30 * 120 && hook.mission.active; i++) hook.step(4);
}

test("on a mission (m1, through the hook): the nav lights left off are reminded with their control before the list closes, and the hint counts as an aid", () => {
  const at = {};
  for (const level of ["all", "some", "none"]) {
    const { hook, loop } = rig();
    hook.mission.start("m1_start", { aids: level });
    startEngine(hook, loop);
    const ev = hook.mission.events(), done = ev.find((e) => e.kind === "mission_done");
    assert.ok(done, `${level}: m1 done`);
    at[level] = { coach: ev.filter((e) => e.kind === "coach"), ev, done };
  }
  const hint = at.all.coach.find((l) => l.rule === "item_waiting" && l.item === "as_nav_lights");
  assert.ok(hint, JSON.stringify(at.all.coach));
  assert.deepEqual([hint.target, hint.list, hint.aid], ["nav_lights", "after_start", true]);
  const closed = at.all.ev.findIndex((e) => e.kind === "list_closed" && e.list === "after_start");
  assert.ok(at.all.ev.indexOf(hint) < closed, "before the list closes (the deduction)");
  assert.equal(at.all.done.result.aids, at.all.coach.filter((l) => l.aid).length, "every hint shown counted");
  assert.ok(at.all.done.result.aids >= 1);
  assert.notEqual(at.all.done.result.grade, "S", "an S needs no aid (ق150)");
  assert.deepEqual(at.some.coach.filter((l) => l.cls === "hint"), []);
  assert.equal(at.some.done.result.aids, 0);
  assert.deepEqual(at.none.coach, []);
  // «خذني إليه» through the hook: counted, and nothing with the aids off
  const { hook } = rig();
  hook.mission.start("m1_start", { aids: "none" });
  assert.equal(hook.mission.takeMe(), null);
  assert.equal(hook.mission.result().aids, 0);
});

test("the paid texts have a key for every coach rule and every mission (names only: the texts are not read here)", () => {
  const ck = J("content/c172/cockpit-modes.json");
  assert.ok(ck.flight_game, "flight_game");
  assert.deepEqual(Object.keys(ck.flight_game.coach).sort(), [...COACH_RULES].sort());
  for (const r of COACH_RULES) assert.deepEqual(Object.keys(ck.flight_game.coach[r]).sort(), ["fg_line_ar", "fg_line_en"], r);
  assert.deepEqual(Object.keys(ck.flight_game.missions).sort(), MISSIONS.missions.map((m) => m.id).sort());
  for (const m of MISSIONS.missions) assert.deepEqual(Object.keys(ck.flight_game.missions[m.id]).sort(), ["fg_brief_ar", "fg_brief_en", "fg_tip_ar", "fg_tip_en"], m.id);
});
