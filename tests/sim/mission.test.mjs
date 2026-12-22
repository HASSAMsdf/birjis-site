// node --test tests/sim/ : the game's missions (Phase 6, lane A part 2, M3; decisions ق155–ق159). sim/mission.js drives the
// checklist runner (sim/checklist.js) and the grading (sim/score.js) over the flight; data/missions.json holds the ladder.
// The full flight (m9_full) is flown by the scripted test pilot of tests/sim/lib/cold_flight.mjs from cold and dark on the
// ramp, through the walk-around, the start, the taxi, the run-up, a circuit, the landing, the taxi back and the shutdown,
// to the securing: no teleport anywhere. The short missions start through the hook (sim/hook.js mission.start), as the
// page and the browser tests do. The gate machine's branches (a go-around, the trip's legs) are fed snapshots made here.
// About a minute (the full flight once and a half, ~35 s).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createLoop } from "../../sim/loop.js";
import { createSimHook } from "../../sim/hook.js";
import { createSystems, FAILURES } from "../../sim/systems.js";
import { createFdm } from "../../sim/fdm.js";
import { createAirdata } from "../../sim/airdata.js";
import { createAutopilot } from "../../sim/autopilot.js";
import { createGround } from "../../sim/ground.js";
import { createNav } from "../../sim/nav.js";
import { CRITERIA } from "../../sim/score.js";
import { createMission, defectOf, unlocked, missionIssues, resolveRef } from "../../sim/mission.js";
import { createColdFlight, flightData, endOf } from "./lib/cold_flight.mjs";
import { createPilot } from "./lib/pilot.mjs";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (f) => JSON.parse(fs.readFileSync(ROOT + f, "utf8"));
const D = flightData();
const P = makeParams(D.values);
const W = D.data.world, STRUCT = J("data/checklists.json"), MISSIONS = J("data/missions.json");
const APT = W.airports[0], PK = APT.parking[0];
const GROUND = createGround(W, createNav(W));
const HC = 4 / 120;

// the page's rig with the missions (as tests/sim/hook.test.mjs, plus missions and checklists)
function rig(variant = "2017-2022") {
  const makeSys = (start, env) => createSystems(P, { controls: D.data.controls, variant, seed: 1, start, env, avionics: D.data.avionics, world: W });
  const fdm = createFdm(P, { ground: GROUND, world: W, state: { x_m: PK.pos[0], z_m: PK.pos[1], hdg_deg: PK.hdg, onGround: true } });
  fdm.setChocks(true);
  const loop = createLoop({ P, sys: makeSys("cold"), fdm, airdata: createAirdata(P), autopilot: createAutopilot(P) });
  const hook = createSimHook({ P, loop, world: W, makeSys, missions: MISSIONS, checklists: STRUCT });
  hook.pause();
  return { hook, loop, fdm };
}
const kinds = (evs, k) => evs.filter((e) => e.kind === k);
const critOf = (res, id) => res.criteria.find((c) => c.id === id);

// ---------------------------------------------------------------- the module and the data
test("sim/mission.js is pure: it imports only sim/checklist.js, sim/score.js, sim/rng.js and sim/logbook.js, and uses no DOM, three.js, JSON, time or Math.random", () => {
  const code = fs.readFileSync(ROOT + "sim/mission.js", "utf8");
  const imports = [...code.matchAll(/^import .* from "(.*)";$/gm)].map((m) => m[1]).sort();
  assert.deepEqual(imports, ["./checklist.js", "./logbook.js", "./rng.js", "./score.js"]);
  for (const bad of ["Math.random", "Date.now", "performance.", "document.", "window.", "THREE", "require(", "fetch(", "JSON."]) assert.ok(!code.includes(bad), bad);
});

test("data/missions.json: the ladder 0–9 and the free flight, every phase, criterion, list, failure, value reference, teleport and unlock exists", () => {
  assert.deepEqual(missionIssues(MISSIONS, { P, structure: STRUCT, world: W, criteria: CRITERIA, failures: FAILURES }), []);
  const ids = MISSIONS.missions.map((m) => m.id);
  assert.deepEqual(ids, ["m0_walkaround", "m1_start", "m2_taxi_runup", "m3_takeoff", "m4_pattern", "m5a_xwind", "m5b_xwind", "m5c_xwind", "m5d_xwind", "m6_efato", "m7_electrical", "m8_trip", "m9_full", "free"]);
  for (const m of MISSIONS.missions) {
    assert.ok(m.title_ar && m.title_en && !/[\u0600-\u06FF]/.test(m.title_en), `${m.id}: titles`);
    assert.deepEqual(m.aids.levels, ["all", "some", "none"], `${m.id}: aid levels`);
  }
  // no number lives in the file: every number is a v: reference to the values file (ق155)
  const nums = [];
  (function walk(o, path) {
    if (typeof o === "number" && !/\.n$/.test(path)) nums.push(path);
    else if (Array.isArray(o)) o.forEach((x, i) => walk(x, `${path}[${i}]`));
    else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) walk(v, `${path}.${k}`);
  })(MISSIONS, "");
  assert.deepEqual(nums, []);
  // a broken copy is caught
  const bad = JSON.parse(JSON.stringify(MISSIONS));
  bad.missions[1].phases.splice(1, 0, "warp");
  bad.missions[5].weather.wind.kt = 12;
  bad.missions[6].criteria.push("nonsense");
  bad.missions[9].failures[0].fail = "gremlins";
  const iss = missionIssues(bad, { P, structure: STRUCT, world: W, criteria: CRITERIA, failures: FAILURES });
  for (const re of [/unknown phase warp/, /12 is not a v: reference/, /unknown criterion nonsense/, /unknown failure gremlins/]) assert.ok(iss.some((x) => re.test(x)), `${re}: ${iss.join("; ")}`);
});

// «خذني إليه» and the coach's target are the item's first control (sim/mission.js current(), sim/assist.js controlOf, the page's
// ITEM_CTL): for an item whose expect reads a switch, that first control is the one with that switch's state key (review P6C-3:
// bs_brakes listed the pedals first while its expect reads ctl.park, the parking brake); an item whose expect reads only the
// systems' outputs (the RPM, the volts) keeps the control that makes or shows them
test("every checklist item whose expect reads a switch has that switch's control first; bs_brakes takes the player to the parking brake (review P6C-3)", () => {
  const CT = D.data.controls.controls || D.data.controls, by = new Map(CT.map((c) => [c.id, c]));
  const sws = (e) => { const o = []; (function w(x) { if (Array.isArray(x)) x.forEach(w); else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) { if (k === "sw" && typeof v === "string") o.push(v); else w(v); } })(e); return o; };
  const drives = (sk, sw) => (sw.endsWith("*") ? typeof sk === "string" && sk.startsWith(sw.slice(0, -1)) : sk === sw);
  const bad = [];
  let n = 0;
  for (const g of STRUCT.groups) for (const l of g.lists) for (const it of l.items) {
    const ks = sws(it.expect);
    if (!ks.length) continue;
    n++;
    const c0 = by.get(it.controls[0]);
    if (!c0 || !ks.some((k) => drives(c0.state_key, k))) bad.push(`${l.id}/${it.id}: ${it.controls[0]} (${c0 && c0.state_key}) for ${ks.join(", ")}`);
  }
  assert.ok(n >= 90, `${n} items read a switch`);
  assert.deepEqual(bad, []);
  // in a mission: the parking brake released before the start, bs_brakes waits; the top bar, «خذني إليه» and the coach's hint
  // name the parking brake
  const { hook } = rig();
  hook.mission.start("m1_start", { aids: "all" });
  hook.input({ park: "OFF" });
  for (let i = 0; i < 60; i++) hook.step(4);
  const cur = hook.mission.current();
  assert.equal(cur.item, "bs_brakes");
  assert.equal(cur.control, "parking_brake");
  for (let i = 0; i < 30 * P.v("game.coach.item_wait_s"); i++) hook.step(4);
  const hint = hook.mission.events().find((e) => e.kind === "coach" && e.rule === "item_waiting");
  assert.ok(hint && hint.item === "bs_brakes", "the coach's hint about bs_brakes");
  assert.equal(hint.target, "parking_brake");
  assert.equal(hook.mission.takeMe().control, "parking_brake");
});

test("every mission loads through the hook: its start (systems, wind, place, parking brake) and its first phase", () => {
  const { hook, loop, fdm } = rig();
  for (const m of MISSIONS.missions) {
    const st = hook.mission.start(m.id, { seed: 3, attempt: 2 });
    const first = m.phases.length ? (typeof m.phases[0] === "string" ? m.phases[0] : m.phases[0].id) : null;
    assert.equal(st.phase, first, `${m.id}: first phase`);
    assert.equal(st.over, null, `${m.id}: running`);
    const evs = hook.mission.events();
    if (first) assert.deepEqual(kinds(evs, "phase_change").map((e) => [e.from, e.to]), [[null, first]], m.id);
    if (!m.start) continue;
    const s = hook.state();
    assert.equal(loop.sys.out.eng.running, m.start.sys !== "cold", `${m.id}: engine`);
    assert.equal(s.onGround, m.start.sys !== "air", `${m.id}: on the ground`);
    // the cold starts with covers hold the aircraft (the chocks, the tie-downs)
    assert.equal(s.chocks, m.start.sys === "cold", `${m.id}: chocks`);
    if (m.start.park) assert.equal(loop.sys.sw["ctl.park"], m.start.park, `${m.id}: parking brake`);
    if (!m.weather) assert.equal(fdm.wind.get().kt, 0, `${m.id}: calm`);
  }
});

test("the crosswind missions set the wind: 0, 5, 10 and 15 kt (game.mission.xwind_kt) square across runway 27, from the right", () => {
  const { hook, fdm } = rig();
  const kts = P.v("game.mission.xwind_kt");
  assert.ok(kts[kts.length - 1] <= P.v("wind.max_demo_xwind"), "never above the IM's demonstrated crosswind");
  ["m5a_xwind", "m5b_xwind", "m5c_xwind", "m5d_xwind"].forEach((id, i) => {
    hook.mission.start(id);
    const w = fdm.wind.get();
    assert.equal(w.kt, kts[i], `${id}: kt`);
    assert.equal(w.dir_deg, (270 + P.v("game.mission.xwind_rel_deg")) % 360, `${id}: from 360`);
    const s = hook.state();
    assert.ok(!s.onGround && s.agl_ft > 900, `${id}: on final, trimmed in that wind`);
    const eff = kinds(hook.mission.events(), "effect");
    assert.ok(!eff.some((e) => e.do === "chocks" && e.on), id);
  });
});

test("the planted defect: the same seed and attempt give the same one, two attempts in a row never the same, every defect is drawn", () => {
  const all = MISSIONS.walkaround.defects.map((d) => d.id), seen = new Set();
  for (let seed = 1; seed <= 6; seed++) {
    let prev = null;
    for (let a = 1; a <= 12; a++) {
      const d = defectOf(MISSIONS, seed, a);
      assert.equal(defectOf(MISSIONS, seed, a), d, "reproducible");
      assert.ok(all.includes(d));
      assert.notEqual(d, prev, `seed ${seed}: attempts ${a - 1} and ${a}`);
      prev = d; seen.add(d);
    }
  }
  assert.deepEqual([...seen].sort(), all.slice().sort());
  const m = createMission({ P, missions: MISSIONS, structure: STRUCT, world: W, id: "m0_walkaround", seed: 5, attempt: 3 });
  assert.equal(m.defect, defectOf(MISSIONS, 5, 3));
  assert.equal(createMission({ P, missions: MISSIONS, structure: STRUCT, world: W, id: "m1_start", seed: 5, attempt: 3 }).defect, null, "no walk-around, no defect");
});

test("unlock: mission 0 and the free flight are open; each next one opens on the previous mission's grade", () => {
  assert.equal(unlocked(MISSIONS, "m0_walkaround", {}), true);
  assert.equal(unlocked(MISSIONS, "free", {}), true);
  assert.equal(unlocked(MISSIONS, "m1_start", {}), false);
  for (const g of ["S", "A", "B", "C"]) assert.equal(unlocked(MISSIONS, "m1_start", { m0_walkaround: g }), true, g);
  assert.equal(unlocked(MISSIONS, "m1_start", { m0_walkaround: "F" }), false);
  assert.equal(unlocked(MISSIONS, "m9_full", { m7_electrical: "S" }), false, "m9 after m8");
  assert.equal(resolveRef(P, "v:game.mission.xwind_kt[2]"), P.v("game.mission.xwind_kt")[2]);
});

// ---------------------------------------------------------------- the walk-around
test("the walk-around: the covers hold the aircraft and block the pitot until removed; a defect left on deducts with its rule id", () => {
  const { hook, loop } = rig();
  // a seed and attempt whose defect is the blocked pitot: the cover off is not enough
  let seed = 1;
  while (defectOf(MISSIONS, seed, 1) !== "pitot_blocked") seed++;
  hook.mission.start("m0_walkaround", { seed, attempt: 1 });
  let ev = hook.mission.events();
  assert.deepEqual(kinds(ev, "effect").map((e) => [e.do, e.name || null, e.on]), [["chocks", null, true], ["fail", "pitot_blocked", true]]);
  assert.equal(loop.chocks, true);
  // refused: fixing before seeing it, boarding before every point
  assert.equal(kinds(hook.mission.fix("pitot_cover"), "refused")[0].why, "not_seen");
  assert.equal(kinds(hook.mission.board(), "refused")[0].why, "walk_not_done");
  for (const p of MISSIONS.walkaround.points) {
    const seen = kinds(hook.mission.walk(p), "walk_seen")[0];
    for (const it of seen.items) if (it !== "pitot_blocked") hook.mission.fix(it);
  }
  ev = hook.mission.events();
  assert.ok(kinds(ev, "walk_seen").some((e) => e.point === "wing_l" && e.items.includes("pitot_blocked")), "the defect is seen at its point");
  assert.equal(loop.chocks, false, "every hold off: free to roll");
  assert.equal(loop.sys.serialize().fail.pitot_blocked, true, "the pitot still blocked (the defect)");
  hook.mission.board();
  hook.step(8); hook.step(8); hook.step(8);
  ev = hook.mission.events();
  const done = kinds(ev, "mission_done")[0];
  assert.ok(done, "m0 ends aboard");
  const c = critOf(done.result, "preflight_defect");
  assert.deepEqual([c.pass, c.rule_id, c.measured, c.limit, c.deducted], [false, "defect_missed", 0, 1, P.v("score.w_preflight")]);
  assert.deepEqual([critOf(done.result, "preflight_covers").pass, critOf(done.result, "preflight_covers").measured], [true, 0]);
  const f = kinds(ev, "criterion_fail").find((e) => e.id === "preflight_defect");
  assert.deepEqual([f.rule_id, f.measured], ["defect_missed", 0]);
  assert.equal(done.logbook.secured, false);
});

// ---------------------------------------------------------------- a forgotten item (the engine start)
// the page hides the coach's line while the walk-around's (or the radio's) card is over the stage (flight.css .fl-mstack), and
// tells the hook so (mission.coachShown): a hint the player could not see is not said and not counted, so a walk-around at a
// person's pace (7 s a point) costs no aid; shown again, the item waits game.coach.item_wait_s before its hint (review P6C-2)
test("the coach hidden by the page says nothing and counts no aid: a 35 s walk-around in m0 leaves aids 0; shown again, the waiting item's hint comes after item_wait_s (review P6C-2)", () => {
  const { hook } = rig();
  const M = hook.mission, WAIT = P.v("game.coach.item_wait_s");
  M.start("m0_walkaround", { aids: "all", seed: 1, attempt: 1 });
  M.events();
  assert.equal(M.coachShown(false), false);
  const run = (s) => { for (let i = 0; i < Math.round(s * 30); i++) hook.step(4); };
  const coach = () => M.events().filter((e) => e.kind === "coach");
  const said = [];
  for (const p of M.state().walk.points) { run(7); said.push(...coach()); M.walk(p); }
  assert.ok(M.current() && M.current().now === false, "an item is waiting (the battery of the cabin preflight)");
  assert.deepEqual(said.map((e) => e.rule), [], "no coach line while the walk-around covers it");
  assert.equal(M.state().aids, 0, "no aid counted for the walk-around");
  // the line shows again: the item's clock starts from here
  assert.equal(M.coachShown(true), true);
  run(WAIT - 1);
  assert.deepEqual(coach().map((e) => e.rule), [], `no hint within ${WAIT - 1} s of the line showing`);
  run(2);
  const h = coach();
  assert.equal(h.length, 1);
  assert.equal(h[0].rule, "item_waiting");
  assert.equal(M.state().aids, 1, "the hint shown is counted");
});

// the IM's before-start and start items as tests/sim/lib/cold_flight.mjs does them, with the hook; forget: switches never set
function startEngine(hook, loop, { forget = [] } = {}) {
  const sys = loop.sys, set = (k, v) => { if (!forget.includes(k)) sys.set(k, v); };
  const run = (s) => { for (let i = 0; i < Math.round(s * 30); i++) hook.step(4); };
  set("eng.throttle", P.v("start.throttle_open_in") / P.v("eng.throttle_travel_in"));
  set("eng.mixture", 0); set("elec.stby", "TEST");
  run(P.v("start.stby_test_s")); sys.release("elec.stby"); set("elec.stby", "ARM");
  run(1); set("elec.bat", "ON"); set("elec.alt", "ON"); set("lights.beacon", "ON");
  run(1); set("fuel.pump", "ON"); set("eng.mixture", 1);
  run(P.v("engine.prime_s")[0]); set("eng.mixture", 0); set("fuel.pump", "OFF");
  set("eng.mags", "START");
  for (let i = 0; i < 300 && !sys.out.eng.running; i++) hook.step(4);
  set("eng.mixture", 1); sys.release("eng.mags");
  for (let i = 0; i < 3000 && sys.out.eng.oilP < P.v("oil.press_green")[0]; i++) hook.step(4);
  set("eng.throttle", 0.08); set("elec.avn1", "ON"); set("elec.avn2", "ON"); set("lights.nav", "ON"); set("lights.taxi", "ON");
  for (let i = 0; i < 30 * 120 && hook.mission.active; i++) hook.step(4);
}
test("a forgotten checklist item deducts with its rule id and measured value: the nav lights left off after the start (m1)", () => {
  const ok = rig();
  ok.hook.mission.start("m1_start");
  startEngine(ok.hook, ok.loop);
  const evOk = ok.hook.mission.events(), doneOk = kinds(evOk, "mission_done")[0];
  assert.ok(doneOk, "m1 done");
  assert.deepEqual(kinds(evOk, "phase_change").map((e) => e.to), ["before_start", "start", "before_taxi", "done"]);
  assert.equal(critOf(doneOk.result, "chk.start").pass, true, JSON.stringify(critOf(doneOk.result, "chk.start")));
  const okAs = critOf(doneOk.result, "chk.after_start");

  const bad = rig();
  bad.hook.mission.start("m1_start");
  startEngine(bad.hook, bad.loop, { forget: ["lights.nav"] });
  const ev = bad.hook.mission.events(), done = kinds(ev, "mission_done")[0];
  assert.ok(done, "m1 done (the after-start list's wait, game.mission.after_start_max_s)");
  const c = critOf(done.result, "chk.after_start");
  assert.deepEqual([c.pass, c.rule_id, c.measured, c.items.missed], [false, "chk_missed", okAs.measured + 1, [...okAs.items.missed, "as_nav_lights"]]);
  assert.equal(c.deducted, okAs.deducted + P.v("score.w_chk_item"));
  assert.equal(done.result.points, doneOk.result.points - P.v("score.w_chk_item"));
  // the coach's moment: the miss is told as it happens, when the list closes
  const f = kinds(ev, "criterion_fail").find((e) => e.id === "chk.after_start");
  assert.deepEqual([f.rule_id, f.measured], ["chk_missed", okAs.measured + 1]);
  assert.ok(kinds(ev, "list_closed").some((e) => e.list === "after_start" && e.missed.includes("as_nav_lights")));
});

// ---------------------------------------------------------------- a hard landing (m5a, calm)
test("a hard landing is judged with its rule id and measured value, a coach note while limit.sink_fps is unverified: no flare, idle from 30 ft (m5a)", () => {
  const { hook, loop, fdm } = rig();
  hook.mission.start("m5a_xwind");
  const pilot = createPilot({ kcas: P.kcasFromKias(65, P.v("flaps.max_deg")), rwy: { thr: [762, 0], hdg_deg: 270 }, flare_ft: 0 });
  let td = null;
  for (let i = 0; i < 30 * 200 && hook.mission.active; i++) {
    const c = pilot.step(HC, fdm);
    loop.sys.set("eng.throttle", fdm.env().agl_ft < 30 ? 0 : 0.25);
    loop.sys.set("ctl.yoke", [c.elevator, c.aileron]); loop.sys.set("ctl.pedals", [c.rudder, 0, 0]);
    hook.step(4);
    for (const e of hook.events()) if (e.kind === "touchdown" && !td) td = e;
  }
  const ev = hook.mission.events(), done = kinds(ev, "mission_done")[0];
  assert.ok(td && done, "landed and done");
  const c = critOf(done.result, "touchdown_sink");
  assert.ok(td.sink_fps > P.v("limit.sink_fps") && td.sink_fps < P.v("limit.sink_crash_fps"), `sink ${td.sink_fps}`);
  // limit.sink_fps is a computed, unverified row (ق154): the failure is told, no point is lost (review A-3)
  assert.deepEqual([c.pass, c.rule_id, c.measured, c.limit, c.deducted, c.coach, c.unverified], [false, "hard_landing", Math.round(td.sink_fps * 10) / 10, P.v("limit.sink_fps"), 0, true, ["limit.sink_fps"]]);
  assert.ok(kinds(ev, "criterion_fail").some((e) => e.id === "touchdown_sink" && e.rule_id === "hard_landing"));
  assert.deepEqual(kinds(ev, "phase_change").map((e) => e.to), ["approach", "landing", "rollout", "done"]);
  assert.equal(done.logbook.landings, 1);
});

// ---------------------------------------------------------------- the engine failure after takeoff (m6)
test("the engine failure after takeoff fires at its trigger (game.mission.efato_agl_ft in the climb), opens its list, and best glide is measured", () => {
  const { hook, loop, fdm } = rig();
  hook.mission.start("m6_efato");
  const sw = (k, v) => loop.sys.set(k, v);
  const pilot = createPilot({ kcas: P.kcasFromKias(P.v("spd.vy_sl"), 0), rwy: { thr: [762, 0], hdg_deg: 270 }, flare_ft: 0 });
  let rot = false, th = 0, air = false, fired = null, aglAt = null;
  const all = [];
  for (let i = 0; i < 30 * 300 && hook.mission.active; i++) {
    const s = fdm.sens(), e = fdm.env(), kias = P.kiasFromKcas(s.kcas, loop.sys.out.flaps_deg), c = pilot.step(HC, fdm);
    if (!air) {
      // the takeoff as the cold flight flies it: the nose light on the roll, rotation at spd.rotate
      sw("eng.throttle", 1);
      if (!rot && kias >= P.v("spd.rotate")) { rot = true; th = s.pitch_deg; }
      if (rot) th = Math.min(10, th + 3 * HC);
      const el = rot ? Math.max(-1, Math.min(1, 0.25 + 0.15 * (th - s.pitch_deg) - 6 * s.w_b[1])) : Math.max(-1, Math.min(0.25, 0.15 * (2 - s.pitch_deg) - 6 * s.w_b[1]));
      sw("ctl.yoke", [el, c.aileron]); sw("ctl.pedals", [c.rudder, 0, 0]);
      if (!s.onGround && e.agl_ft > 5) { air = true; pilot.set({ pitch_ref_deg: s.pitch_deg }); }
    } else {
      sw("ctl.yoke", [c.elevator, c.aileron]); sw("ctl.pedals", [c.rudder, 0, 0]);
      if (!fired) sw("eng.throttle", 1);
    }
    hook.step(4);
    for (const x of hook.mission.events()) {
      all.push(x);
      if (x.kind === "failure_fired" && !fired) { fired = x; aglAt = fdm.env().agl_ft; sw("eng.throttle", 0); pilot.set({ kcas: P.kcasFromKias(P.v("spd.best_glide"), 0), flare_ft: 20, tau_s: 3 }); }
    }
  }
  const trig = P.v("game.mission.efato_agl_ft");
  assert.ok(fired, "fired");
  assert.deepEqual([fired.fail, fired.opens], ["engine", "em_fail_after_to"]);
  // within the 4 steps of one update of the climb rate (under 1000 fpm: 1 ft) of the trigger
  assert.ok(aglAt >= trig && aglAt < trig + 3, `fired at ${aglAt.toFixed(1)} ft AGL`);
  assert.ok(all.some((e) => e.kind === "effect" && e.do === "fail" && e.name === "engine" && e.on));
  assert.ok(all.some((e) => e.kind === "list_open" && e.list === "em_fail_after_to"));
  assert.deepEqual(kinds(all, "phase_change").map((e) => e.to), ["before_takeoff", "takeoff", "climb", "glide", "landing", "rollout", "done"]);
  const done = kinds(all, "mission_done")[0];
  const g = critOf(done.result, "best_glide");
  assert.ok(g.n > 100 && Number.isFinite(g.measured), `best glide judged: ${JSON.stringify(g)}`);
  assert.deepEqual(g.limit, [P.v("spd.best_glide") + P.v("acs.best_glide_kt")[0], P.v("spd.best_glide") + P.v("acs.best_glide_kt")[1]]);
  assert.equal(g.acs_id, "acs.best_glide_kt");
  assert.equal(critOf(done.result, "chk.em_fail_after_to").rule_id, "chk_missed", "the script did none of its items");
  assert.equal(loop.sys.out.eng.running, false);
});

// ---------------------------------------------------------------- the gate machine's branches, from made-up snapshots
// a snapshot of a made-up flight: what update() reads (env, the switches and the engine's outputs)
function snapOf(o, events = []) {
  const elev = o.elev ?? 600, agl = o.agl ?? (o.msl !== undefined ? o.msl - elev : 0);
  return {
    env: { t: o.t, x_m: o.x, z_m: o.z, hdg_deg: o.hdg, trk_deg: o.hdg, onGround: agl <= 0, gs_kt: o.gs ?? 0, agl_ft: agl, msl_ft: o.msl ?? elev + agl, alt_ft: o.msl ?? elev + agl, vs_fpm: o.vs ?? 0, ias_kt: o.kias ?? 90, kcas: o.kias ?? 90, roll_deg: 0, pitch_deg: 0 },
    sys: { sw: { "eng.throttle": o.thr ?? 0.6, "ctl.park": o.park ?? "OFF", "eng.mags": "BOTH", "elec.bat": "ON", "elec.alt": "ON", "eng.mixture": 1, "ctl.pedals": o.ped ?? [0, 0, 0] }, out: { eng: { running: true, rpm: 2300, oilP: 60, cht_f: 300, oilT_f: 180, hobbs_h: 1250 + o.t / 3600 }, flaps_deg: 0, annun: [], elec: {} } },
    events, nose_m: 1.5,
  };
}
function feed(m, frames) {
  const evs = [];
  for (const f of frames) evs.push(...m.update(snapOf(f, f.events || [])));
  return evs;
}
const hold = (o, from, s, dt = 0.25) => Array.from({ length: Math.round(s / dt) }, (_, i) => ({ ...o, t: from + (i + 1) * dt }));

test("the circuit's gates and a go-around (m4, made-up snapshots): back to the crosswind leg, then the landing", () => {
  const m = createMission({ P, missions: MISSIONS, structure: STRUCT, world: W, id: "m4_pattern" });
  const evs = m.begin(snapOf({ t: 0, x: 750, z: 0, hdg: 270 }));
  let t = 0;
  const leg = (o, s) => { const fr = hold(o, t, s); t = fr[fr.length - 1].t; evs.push(...feed(m, fr)); };
  leg({ x: 740, z: 0, hdg: 270, gs: 20, thr: 1 }, 3);               // the takeoff roll
  leg({ x: 0, z: 0, hdg: 270, agl: 100, thr: 1, vs: 700 }, 3);       // airborne
  leg({ x: -1500, z: 200, hdg: 180, agl: 600, thr: 1 }, 3);          // crosswind
  leg({ x: -500, z: 900, hdg: 90, agl: 1000, thr: 0.6 }, 3);         // downwind
  leg({ x: 2000, z: 700, hdg: 0, agl: 800, thr: 0.4 }, 3);           // base
  leg({ x: 2000, z: 50, hdg: 270, agl: 500, thr: 0.3, vs: -500 }, 3); // final
  leg({ x: 1500, z: 20, hdg: 270, agl: 200, thr: 1, vs: 600 }, 3);   // go-around: full power, climbing
  leg({ x: 0, z: 0, hdg: 270, agl: 500, thr: 1, vs: 600, kias: P.v("spd.vy_sl") }, 20); // the climb-out at Vy
  leg({ x: -800, z: 300, hdg: 180, agl: 600, thr: 1 }, 3);
  leg({ x: -500, z: 900, hdg: 90, agl: 1000 }, 3);
  leg({ x: 2000, z: 700, hdg: 0, agl: 800 }, 3);
  leg({ x: 2000, z: 50, hdg: 270, agl: 500, vs: -500 }, 3);
  evs.push(...feed(m, [{ t: t + 0.25, x: 600, z: 0, hdg: 270, gs: 55, events: [{ kind: "touchdown", t: t + 0.25, sink_fps: 2, x_from_thr_m: 162, rwy: "27", cl_dev_m: 0 }] }]));
  t += 0.25;
  leg({ x: 400, z: 0, hdg: 270, gs: 40 }, 3);
  leg({ x: 300, z: 0, hdg: 270, gs: 10 }, 3);
  assert.deepEqual(kinds(evs, "phase_change").map((e) => e.to), ["before_takeoff", "takeoff", "climb", "crosswind", "downwind", "base", "approach", "go_around", "crosswind", "downwind", "base", "approach", "landing", "rollout", "done"]);
  const done = kinds(evs, "mission_done")[0];
  assert.ok(done);
  assert.equal(critOf(done.result, "goaround_vy").n > 0, true, "Vy judged in the go-around");
  assert.equal(critOf(done.result, "touchdown_zone").measured, Math.round((162 / 0.3048 - W.standards.markings.aiming_start_ft.v) * 10) / 10);
});

// R-MP-2 (ق216): whatever way the pilot flew round, a landing with a full stop ends the mission; the legs it did not see flown are
// marked (leg_missed, the criterion's own weight). Before: a right-hand circuit stood on the runway in the crosswind phase for ever
const LAND = (t, o = {}) => ({ kind: "touchdown", t, sink_fps: 2, x_from_thr_m: 162, rwy: "27", cl_dev_m: 0, ...o });
function legsOf(id, start, prep = null) {
  const m = createMission({ P, missions: MISSIONS, structure: STRUCT, world: W, id });
  const evs = m.begin(snapOf({ t: 0, ...start }));
  let t = 0;
  if (prep) prep(m);
  const leg = (o, s) => { const fr = hold(o, t, s); t = fr[fr.length - 1].t; evs.push(...feed(m, fr)); };
  const at = (o, kind, e = {}) => { t += 0.25; evs.push(...feed(m, [{ ...o, t, events: [kind === "touchdown" ? LAND(t, e) : { kind, t, ...e }] }])); };
  return { m, evs, leg, at, phases: () => kinds(evs, "phase_change").map((e) => e.to), done: () => kinds(evs, "mission_done")[0], rule: (id2) => { const c = critOf(m.result(), id2); return [c.pass, c.rule_id, c.deducted]; } };
}
const TAKEOFF = (f) => { f.leg({ x: 740, z: 0, hdg: 270, gs: 20, thr: 1 }, 3); f.leg({ x: 0, z: 0, hdg: 270, agl: 100, thr: 1, vs: 700, kias: P.v("spd.vy_sl") }, 3); };
const ROLL = (f) => { f.at({ x: 600, z: 0, hdg: 270, gs: 55 }, "touchdown"); f.leg({ x: 400, z: 0, hdg: 270, gs: 40 }, 3); f.leg({ x: 300, z: 0, hdg: 270 }, 60); };
const MISSED = (k) => [false, "leg_missed", P.v(k)];

test("a right-hand circuit (m4, made-up snapshots) ends with its landing: the final is the approach, the legs of the left-hand circuit are marked missed (R-MP-2)", () => {
  const f = legsOf("m4_pattern", { x: 750, z: 0, hdg: 270 });
  TAKEOFF(f);
  f.leg({ x: -1500, z: -200, hdg: 0, agl: 600, thr: 1 }, 30);        // to the right: the mission's crosswind leg is 180
  f.leg({ x: -500, z: -1500, hdg: 90, agl: 1000 }, 60);
  f.leg({ x: 2500, z: -900, hdg: 180, agl: 800, thr: 0.4 }, 20);
  assert.equal(f.m.phase, "crosswind", "heading 180: the mission takes the right-hand base for its crosswind leg");
  f.leg({ x: 2500, z: 0, hdg: 270, agl: 500, thr: 0.3, vs: -500, kias: 65 }, 20);
  assert.equal(f.m.phase, "approach", "on the final of the arrival runway");
  ROLL(f);
  assert.deepEqual(f.phases(), ["before_takeoff", "takeoff", "climb", "crosswind", "approach", "landing", "rollout", "done"]);
  assert.ok(f.done(), "the debrief comes");
  assert.deepEqual(f.rule("pattern_alt"), MISSED("score.w_band"), "the downwind leg of the left-hand circuit was not flown");
  const spd = critOf(f.done().result, "pattern_spd");
  assert.deepEqual([spd.pass, spd.rule_id, spd.deducted, spd.coach, spd.verified], [false, "leg_missed", 0, true, false], "its row is a game value: a note (ق150)");
  assert.equal(critOf(f.done().result, "approach_spd").rule_id, "ok", "the approach was flown and judged");
  assert.equal(critOf(f.done().result, "touchdown_zone").n, 1);
  assert.equal(f.done().result.points, 100 - f.done().result.criteria.reduce((a, c) => a + c.deducted, 0));
});

test("a landing with a full stop ends the mission from the climb, the crosswind leg, the downwind or a go-around, on any runway or none (m4, made-up snapshots); a touch and go does not (R-MP-2)", () => {
  // straight ahead from the climb onto the same strip the other way: no leg of the circuit, no landing on 27
  const a = legsOf("m4_pattern", { x: 750, z: 0, hdg: 270 });
  TAKEOFF(a);
  a.leg({ x: -3000, z: 300, hdg: 60, agl: 200, thr: 0.2, vs: -300, kias: P.v("spd.vy_sl") }, 5);
  a.at({ x: -500, z: 0, hdg: 90, gs: 50 }, "touchdown", { rwy: "09" });
  a.leg({ x: 0, z: 0, hdg: 90, gs: 30 }, 5);
  assert.equal(a.m.phase, "climb", "still rolling");
  a.leg({ x: 200, z: 0, hdg: 90 }, 10);
  assert.deepEqual(a.phases().slice(-3), ["climb", "rollout", "done"]);
  for (const id of ["pattern_alt", "approach_spd", "touchdown_zone"]) assert.deepEqual(a.rule(id), MISSED(id === "touchdown_zone" ? "score.w_touchdown" : "score.w_band"), id);
  assert.equal(critOf(a.done().result, "takeoff_vy").rule_id, "ok", "the climb was flown");
  // in a field from the downwind leg: the touchdown is judged where it was, the wheels' way off the runway too
  const b = legsOf("m4_pattern", { x: 750, z: 0, hdg: 270 });
  TAKEOFF(b);
  b.leg({ x: -1500, z: 200, hdg: 180, agl: 600, thr: 1 }, 3); b.leg({ x: -500, z: 900, hdg: 90, agl: 1000 }, 3);
  b.at({ x: 500, z: 900, hdg: 90, gs: 50 }, "touchdown", { rwy: null, x_from_thr_m: null });
  b.at({ x: 520, z: 900, hdg: 90, gs: 45 }, "runway_excursion", { gs_kt: 45 });
  b.leg({ x: 600, z: 900, hdg: 90 }, 10);
  assert.ok(b.done());
  assert.deepEqual(b.rule("touchdown_zone").slice(0, 2), [false, "td_off_runway"]);
  assert.deepEqual(b.rule("excursion").slice(0, 2), [false, "limit_event"]);
  assert.deepEqual(b.rule("approach_spd"), MISSED("score.w_band"));
  assert.notEqual(b.rule("pattern_alt")[1], "leg_missed", "the downwind leg was flown");
  // a touch and go from the crosswind leg, then the whole circuit: nothing ends early, nothing is marked, one landing is judged
  const c = legsOf("m4_pattern", { x: 750, z: 0, hdg: 270 });
  TAKEOFF(c);
  c.leg({ x: -1500, z: 200, hdg: 180, agl: 600, thr: 1 }, 3);
  c.at({ x: 500, z: 0, hdg: 270, gs: 60 }, "touchdown", { sink_fps: 9 });
  c.at({ x: 300, z: 0, hdg: 270, gs: 60, agl: 1, thr: 1 }, "liftoff");
  assert.equal(c.m.phase, "crosswind");
  c.leg({ x: -1500, z: 200, hdg: 180, agl: 600, thr: 1 }, 15);
  c.leg({ x: -500, z: 900, hdg: 90, msl: W.airports[0].tpa_ft }, 30); c.leg({ x: 2000, z: 700, hdg: 0, agl: 800 }, 3); c.leg({ x: 2000, z: 0, hdg: 270, agl: 500, vs: -500 }, 3);
  ROLL(c);
  assert.ok(c.done());
  assert.ok(!c.done().result.criteria.some((x) => x.rule_id === "leg_missed"), "every leg was flown in the end");
  assert.equal(critOf(c.done().result, "touchdown_sink").n, 1, "the landing, not the touch and go");
  // after a go-around, down on the runway without its circuit
  const d = legsOf("m5a_xwind", { x: 6000, z: 0, hdg: 270, agl: 900 });
  d.leg({ x: 3000, z: 0, hdg: 270, agl: 400, thr: 0.3, vs: -500, kias: 65 }, 4);
  d.leg({ x: 1000, z: 0, hdg: 270, agl: 300, thr: 1, vs: 600, kias: 74 }, 4);
  assert.equal(d.m.phase, "go_around");
  ROLL(d);
  assert.ok(d.done(), "the go-around that came down");
});

test("a full stop ends the trip too (m8), goes on to the taxi back in the full flight (m9), and leaves a takeoff mission its next takeoff (m3) (made-up snapshots, R-MP-2)", () => {
  const a = legsOf("m8_trip", { x: -750, z: 0, hdg: 90 });
  a.leg({ x: -700, z: 0, hdg: 90, gs: 30, thr: 1 }, 3); a.leg({ x: 0, z: 0, hdg: 90, agl: 200, thr: 1, vs: 700 }, 3);
  a.at({ x: 600, z: 0, hdg: 270, gs: 50 }, "touchdown"); a.leg({ x: 300, z: 0, hdg: 270 }, 10);
  assert.ok(a.done());
  for (const id of ["nav_alt", "nav_hdg", "nav_route", "nav_eta", "approach_spd"]) assert.deepEqual(a.rule(id), MISSED("score.w_band"), id);
  assert.deepEqual(a.rule("touchdown_zone"), MISSED("score.w_touchdown"), "27 at XSDR is not the arrival runway, XNKL 05");
  const b = legsOf("m9_full", { x: 0, z: 200, hdg: 0, park: "SET" }, (m) => { const o = m.serialize(); o.S.cur = "crosswind"; o.S.idx = o.S.list.indexOf("crosswind"); m.restore(o); });
  b.leg({ x: -1500, z: 200, hdg: 200, agl: 600 }, 3); b.at({ x: 600, z: 0, hdg: 270, gs: 50 }, "touchdown"); b.leg({ x: 300, z: 0, hdg: 270 }, 10);
  assert.deepEqual([b.m.phase, b.m.over], ["taxi_in", null], "the taxi back, the shutdown and the securing are still to do");
  const c = legsOf("m3_takeoff", { x: 750, z: 0, hdg: 270 });
  TAKEOFF(c); c.at({ x: -200, z: 0, hdg: 270, gs: 50 }, "touchdown"); c.leg({ x: -500, z: 0, hdg: 270 }, 10);
  assert.deepEqual([c.m.phase, c.m.over], ["climb", null], "its goal is still the climb: take off again");
});

// ---------------------------------------------------------------- can the player win? (Phase 7, ق196: the missions flown to their debrief)
// the taxi phase begins game.mission.gate_dwell_s after the aircraft moves; a pilot who checks the brakes at once, as the
// briefing asks, has let them go again by then
test("the brake check counts from the first movement: the toe brakes 1 s after rolling, before the taxi phase begins, are the brake check (m2)", () => {
  const m = createMission({ P, missions: MISSIONS, structure: STRUCT, world: W, id: "m2_taxi_runup" });
  const at = { x: PK.pos[0], z: PK.pos[1], hdg: 0 }, B = P.v("score.brake_min");
  const evs = m.begin(snapOf({ t: 0, ...at, park: "SET" }));
  let t = 0;
  const leg = (o, s) => { const fr = hold(o, t, s); t = fr[fr.length - 1].t; evs.push(...feed(m, fr)); };
  leg({ ...at, park: "SET" }, 2);
  leg({ ...at, gs: 4 }, 1);
  leg({ ...at, gs: 3, ped: [0, B, B] }, 0.75);     // still in before_taxi (the gate's dwell)
  leg({ ...at, gs: 5 }, 14);
  assert.equal(m.phase, "taxi");
  const c = critOf(m.result(), "brake_check");
  assert.deepEqual([c.pass, c.rule_id], [true, "ok"], JSON.stringify(c));
  assert.ok(c.measured > 0 && c.measured <= 2, `measured ${c.measured} s after the first movement`);
  assert.equal(kinds(evs, "criterion_fail").length, 0);
  // no brakes at all: late, as before
  const n = createMission({ P, missions: MISSIONS, structure: STRUCT, world: W, id: "m2_taxi_runup" });
  n.begin(snapOf({ t: 0, ...at, park: "SET" }));
  feed(n, hold({ ...at, gs: 5 }, 0, P.v("score.brake_check_s") + 4));
  assert.equal(critOf(n.result(), "brake_check").rule_id, "brake_late");
});

test("the after-start list is not cut off while the pilot works on it (m1): an item every 25 s, then the mission ends game.mission.after_start_max_s after the last", () => {
  const MAX = P.v("game.mission.after_start_max_s"), items = STRUCT.groups.flatMap((g) => g.lists).find((l) => l.id === "after_start").items.map((i) => i.id);
  const m = createMission({ P, missions: MISSIONS, structure: STRUCT, world: W, id: "m1_start" });
  const at = { x: PK.pos[0], z: PK.pos[1], hdg: PK.hdg, park: "SET" };
  const bare = (o) => { const s = snapOf(o); s.sys.sw["eng.mags"] = o.mags ?? "BOTH"; s.sys.out.eng.rpm = 900; Object.assign(s.sys.sw, { "elec.avn1": "OFF", "elec.avn2": "OFF", "lights.nav": "OFF" }, o.sw || {}); return s; };
  const evs = m.begin(bare({ t: 0, ...at, mags: "START" }));
  let t = 0;
  const run = (s, o = {}) => { for (let i = 0; i < s * 4; i++) { t += 0.25; evs.push(...m.update(bare({ t, ...at, ...o }))); } };
  run(6);
  assert.equal(m.phase, "before_taxi");
  // the avionics buses, the altimeters, the nav lights: 25 s each (looking for the switch), 75 s in all, over the 60 s
  const sw = {};
  run(25); sw["elec.avn1"] = "ON"; run(25, { sw }); sw["elec.avn2"] = "ON"; run(25, { sw });
  assert.equal(m.phase, "before_taxi", `still open ${t} s into the mission: the pilot is working on the list`);
  evs.push(...m.tick("as_altimeters"));
  sw["lights.nav"] = "ON";
  const t0 = t;
  run(MAX + 15, { sw });
  const done = kinds(evs, "mission_done")[0];
  assert.ok(done, "a list left alone ends the mission");
  assert.ok(done.t - t0 >= MAX && done.t - t0 <= MAX + 12, `ended ${done.t - t0} s after the last item (MAX ${MAX})`);
  const cl = kinds(evs, "list_closed").find((e) => e.list === "after_start");
  assert.ok(!cl.missed.includes("as_avn2") && !cl.missed.includes("as_nav_lights") && items.includes("as_nav_lights"), JSON.stringify(cl));
});

// the trip (m8): the checkpoint's turn. Its passage is the closest approach inside game.mission.checkpoint_nm; a pilot who leads
// the turn, or begins it overhead, is on neither course for its seconds: the heading is not judged inside the ring
test("m8: a turn over the checkpoint, led or late, costs no heading: nothing is judged inside game.mission.checkpoint_nm; a wrong heading outside it is (made-up snapshots)", () => {
  const NM = 1852, CRZ = P.v("game.mission.cruise_ft"), fix = W.intersections.find((x) => x.ident === "XKAMR").pos, to = W.airports.find((a) => a.ident === "XNKL").pos;
  const crs2 = ((Math.atan2(to[0] - fix[0], -(to[1] - fix[1])) * 180) / Math.PI + 360) % 360;
  const v = (110 * NM) / 3600;
  const fly = ({ lead_m, wrong = 0 }) => {
    const m = createMission({ P, missions: MISSIONS, structure: STRUCT, world: W, id: "m8_trip" });
    const evs = m.begin(snapOf({ t: 0, x: -750, z: 0, hdg: 90 }));
    let t = 0, x = -740, z = 0, hdg = 90, turning = false;
    const put = (o, s) => { for (let i = 0; i < s * 4; i++) { t += 0.25; evs.push(...feed(m, [{ ...o, x, z, hdg, t }])); } };
    put({ gs: 20, thr: 1 }, 3); x = 3000; put({ agl: 100, thr: 1, vs: 700, gs: 80 }, 3);
    // the cruise: straight at the fix, the turn at the standard 3°/s begun lead_m before it (or after it), then direct to XNKL
    while (t < 700 && Math.hypot(to[0] - x, to[1] - z) > 11 * NM) {
      const d = Math.hypot(fix[0] - x, fix[1] - z);
      if (!turning && (lead_m >= 0 ? d < lead_m : x > fix[0] - lead_m)) turning = true;
      const g = turning ? to : d > 2000 ? fix : [fix[0] + 9999, fix[1]];
      const want = ((Math.atan2(g[0] - x, -(g[1] - z)) * 180) / Math.PI + 360) % 360 + (!turning && x > 8000 && x < 12000 ? wrong : 0);
      const e = ((want - hdg + 540) % 360) - 180;
      hdg = (hdg + Math.max(-0.75, Math.min(0.75, e)) + 360) % 360;
      x += v * 0.25 * Math.sin((hdg * Math.PI) / 180); z -= v * 0.25 * Math.cos((hdg * Math.PI) / 180); t += 0.25;
      evs.push(...feed(m, [{ x, z, hdg, t, msl: CRZ, gs: 110, kias: 100 }]));
    }
    assert.ok(Math.abs(((hdg - crs2 + 540) % 360) - 180) < 8, `on the second leg (${hdg})`);
    return { c: critOf(m.result(), "nav_hdg"), evs };
  };
  const [lo, hi] = P.v("acs.nav_hdg_deg");
  for (const lead_m of [900, 400, -300]) {
    const { c } = fly({ lead_m });
    assert.equal(c.pass, true, `turn begun ${lead_m} m before the fix: ${JSON.stringify(c)}`);
  }
  const bad = fly({ lead_m: 400, wrong: hi + 10 }).c;
  assert.deepEqual([bad.pass, bad.rule_id, bad.deducted], [false, "out_of_band", P.v("score.w_band")], "a wrong heading on the leg still costs");
  assert.ok(lo < 0);
});

// R-MP-3 (ق216): the route goes on to its next leg abeam the fix too, where the two legs are equally far (the corner's bisector),
// not only inside game.mission.checkpoint_nm. Before, a player 1.5 to 3 NM off, inside the ACS route limit the briefing shows, had the
// whole second leg judged against the first one
test("m8: a checkpoint passed abeam, on either side and inside the route's limit, is passed: the distance off, the heading and the time are judged against the leg being flown (made-up snapshots, R-MP-3)", (tc) => {
  const NM = 1852, CRZ = P.v("game.mission.cruise_ft"), LIM = P.v("acs.nav_route_nm"), fix = W.intersections.find((x) => x.ident === "XKAMR").pos, to = W.airports.find((a) => a.ident === "XNKL").pos, v = (110 * NM) / 3600;
  // off: NM to the right of the first course (outside the turn), minus: inside it; lead: the turn begun this far before abeam (NM);
  // late: minutes lost on the first leg; wrong: this many degrees off on the second leg for a while
  const fly = ({ off, lead = 0, late = 0, wrong = 0, from = 3000 }) => {
    const m = createMission({ P, missions: MISSIONS, structure: STRUCT, world: W, id: "m8_trip" });
    const evs = m.begin(snapOf({ t: 0, x: -750, z: 0, hdg: 90 }));
    let t = 0, x = -740, z = 0, hdg = 90, leg2 = false, lost = late * 60;
    const put = (o, s) => { for (let i = 0; i < s * 4; i++) { t += 0.25; evs.push(...feed(m, [{ ...o, x, z, hdg, t }])); } };
    put({ gs: 20, thr: 1 }, 3); x = from; z = off * NM; put({ agl: 100, thr: 1, vs: 700, gs: 80 }, 3);   // the climb already beside the course
    while (t < 1500 && m.phase !== "descent") {
      if (!leg2 && x > fix[0] - lead * NM) leg2 = true;
      const g = leg2 ? to : [x + 9999, off * NM];
      const want = ((Math.atan2(g[0] - x, -(g[1] - z)) * 180) / Math.PI + 360) % 360 + (leg2 && z < -3 * NM && z > -5 * NM ? wrong : 0), e = ((want - hdg + 540) % 360) - 180;
      hdg = (hdg + Math.max(-0.75, Math.min(0.75, e)) + 360) % 360;
      x += v * 0.25 * Math.sin((hdg * Math.PI) / 180); z -= v * 0.25 * Math.cos((hdg * Math.PI) / 180); t += 0.25;
      if (lost && x > 9000) { t += lost; lost = 0; }
      evs.push(...feed(m, [{ x, z, hdg, t, msl: CRZ, gs: 110, kias: 100 }]));
    }
    assert.equal(m.phase, "descent");
    feed(m, [{ x, z, hdg, t: t + 0.25, msl: CRZ, gs: 110, kias: 100 }]);
    const r = m.result(), c = (id) => critOf(r, id);
    tc.diagnostic(`${off} NM${lead ? `, the turn ${lead} NM early` : ""}${late ? `, ${late} min lost` : ""}${wrong ? `, ${wrong}° wrong` : ""}: ${["nav_route", "nav_hdg", "nav_eta"].map((id) => `${id} ${c(id).measured} ${c(id).rule_id}`).join(", ")}`);
    return { route: c("nav_route"), hdg: c("nav_hdg"), eta: c("nav_eta") };
  };
  for (const off of [1.1, 1.5, 2, 2.5, 2.9, -1.1, -1.5, -2, -2.5]) for (const lead of off > 0 ? [0, 0.35] : [0]) {
    const r = fly({ off, lead });
    assert.ok(r.route.pass && r.route.measured <= Math.abs(off) + 0.05 && r.route.measured >= Math.abs(off) - 0.05, `${off} NM off: the worst distance is the aircraft's own, ${r.route.measured} NM`);
    assert.deepEqual([r.hdg.pass, r.hdg.deducted], [true, 0], `${off} NM off, the turn ${lead} NM before abeam: the heading ${r.hdg.measured} ${r.hdg.limit}`);
    assert.ok(r.hdg.n > 1000, "both legs' headings are judged");
    assert.ok(r.eta.pass && Math.abs(r.eta.measured) <= 1, `${off} NM off, on time: ${r.eta.measured} min`);
  }
  // what is wrong still costs: too far off, a wrong heading on the second leg, the minutes lost on the way
  const far = fly({ off: LIM + 0.5 }), hdg = fly({ off: 2, wrong: P.v("acs.nav_hdg_deg")[1] + 15 }), late = fly({ off: 2, late: P.v("acs.nav_eta_min") + 1 });
  assert.deepEqual([far.route.pass, far.route.rule_id, far.route.measured], [false, "over_limit", LIM + 0.5]);
  assert.deepEqual([hdg.hdg.pass, hdg.hdg.rule_id], [false, "out_of_band"], "the second leg's heading is judged against the second leg");
  assert.ok(late.eta.pass === false && late.eta.measured > P.v("acs.nav_eta_min") && late.eta.measured < P.v("acs.nav_eta_min") + 1.6, `late by ${late.eta.measured} min`);
  // the cruise altitude reached only after the fix: the second leg from there, and no time to a fix already behind
  const past = fly({ off: 0.5, from: fix[0] + 2 * NM });
  assert.deepEqual([past.eta.rule_id, past.hdg.pass, past.route.pass], ["not_judged", true, true]);
});

// ق218, the review of ق216: the corner's rule had no outer end, so a pilot who turned the wrong way over the fix was never judged again;
// and the time at a checkpoint passed abeam was the closest approach's, before whatever was flown between
test("m8: over the checkpoint and then a wrong heading is warned of and costs, on every wrong side; a wait before the abeam counts in the time (made-up snapshots)", () => {
  const NM = 1852, CRZ = P.v("game.mission.cruise_ft"), fix = W.intersections.find((x) => x.ident === "XKAMR").pos, to = W.airports.find((a) => a.ident === "XNKL").pos, v = (110 * NM) / 3600;
  // the plan: [heading, NM] rows flown one after the other from `from`, then direct to XNKL
  const fly = (from, plan) => {
    const m = createMission({ P, missions: MISSIONS, structure: STRUCT, world: W, id: "m8_trip" }), evs = m.begin(snapOf({ t: 0, x: -750, z: 0, hdg: 90 }));
    let t = 0, x = -740, z = 0, hdg = 90;
    const put = (o, s) => { for (let i = 0; i < s * 4; i++) { t += 0.25; evs.push(...feed(m, [{ ...o, x, z, hdg, t }])); } };
    put({ gs: 20, thr: 1 }, 3); [x, z] = from; put({ agl: 100, thr: 1, vs: 700, gs: 80 }, 3);
    const step = (want) => {
      const e = ((want - hdg + 540) % 360) - 180; hdg = (hdg + Math.max(-0.75, Math.min(0.75, e)) + 360) % 360;
      x += v * 0.25 * Math.sin((hdg * Math.PI) / 180); z -= v * 0.25 * Math.cos((hdg * Math.PI) / 180); t += 0.25;
      evs.push(...feed(m, [{ x, z, hdg, t, msl: CRZ, gs: 110, kias: 100 }]));
    };
    for (const [h, nm] of plan) for (let i = 0; i < (nm * NM) / (v * 0.25); i++) step(h);
    while (t < 4000 && m.phase !== "descent") step(((Math.atan2(to[0] - x, -(to[1] - z)) * 180) / Math.PI + 360) % 360);
    feed(m, [{ x, z, hdg, t: t + 0.25, msl: CRZ, gs: 110, kias: 100 }]);
    return { warned: kinds(evs, "criterion_warn").some((e) => e.id === "nav_hdg"), hdg: critOf(m.result(), "nav_hdg"), eta: critOf(m.result(), "nav_eta") };
  };
  const over = [fix[0] - 6 * NM, fix[1]];
  for (const wrong of [90, 120, 150, 180, 210, 240]) {
    const r = fly(over, [[90, 6], [wrong, 3]]);
    assert.deepEqual([r.warned, r.hdg.rule_id, r.hdg.deducted], [true, "out_of_band", P.v("score.w_band")], `heading ${wrong} for 3 NM after the fix: ${JSON.stringify(r.hdg)}`);
  }
  assert.deepEqual((({ warned, hdg }) => [warned, hdg.pass])(fly(over, [[90, 6]])), [false, true], "over the fix and direct");
  // 1.8 NM south of the course: the same way to the abeam, once straight and once with two rounds flown 2 NM before it
  const south = [fix[0] - 6 * NM, fix[1] + 1.8 * NM], ROUND = [[180, 1], [270, 2], [0, 1], [90, 2]];
  const straight = fly(south, [[90, 6]]).eta, waited = fly(south, [[90, 4], ...ROUND, ...ROUND, [90, 2]]).eta;
  assert.ok(straight.pass && Math.abs(straight.measured) <= 1, `straight: ${straight.measured} min`);
  assert.ok(waited.pass === false && waited.measured - straight.measured > 5 && waited.measured - straight.measured < 9, `12 NM of rounds at 110 kt are about 6.5 min: ${straight.measured} → ${waited.measured}`);
});

// ق218: a hop over 50 ft and a stop on the same runway is a takeoff given up, not a landing. Before, the full flight went to its taxi back
// and judged nothing of the circuit flown after it; the circuit mission ended at once
test("a takeoff given up in the air, straight ahead and stopped on the runway, is flown again: the whole circuit after it is judged (m4, m9); a turn away and a landing is a landing (made-up snapshots)", () => {
  const HOP = (f) => { TAKEOFF(f); f.at({ x: 0, z: 0, hdg: 270, gs: 55 }, "touchdown", { x_from_thr_m: 760 }); f.leg({ x: -300, z: 0, hdg: 270, gs: 0, thr: 0 }, 10); };
  const a = legsOf("m4_pattern", { x: 750, z: 0, hdg: 270 });
  HOP(a);
  assert.deepEqual([a.m.phase, a.m.over], ["takeoff", null], "m4: once more");
  TAKEOFF(a);
  assert.equal(a.m.phase, "climb");
  const b = legsOf("m9_full", { x: 750, z: 0, hdg: 270 }, (m) => { const o = m.serialize(); o.S.cur = "takeoff"; o.S.idx = o.S.list.indexOf("takeoff"); m.restore(o); });
  HOP(b);
  assert.deepEqual([b.m.phase, b.m.over], ["takeoff", null], "m9: not the taxi back");
  const c = legsOf("m4_pattern", { x: 750, z: 0, hdg: 270 });
  TAKEOFF(c); c.leg({ x: 0, z: -1500, hdg: 90, agl: 900, thr: 0.6 }, 20); c.leg({ x: 1500, z: 0, hdg: 270, agl: 300, thr: 0.2, vs: -500 }, 1);
  c.at({ x: 400, z: 0, hdg: 270, gs: 50 }, "touchdown"); c.leg({ x: 0, z: 0, hdg: 270 }, 10);
  assert.ok(c.done(), "the wrong-way circuit still ends the mission");
});

test("a go-around from a straight-in (m5d, made-up snapshots) is one go-around: the phase does not flicker back to the approach while the aircraft climbs away along the final", () => {
  const m = createMission({ P, missions: MISSIONS, structure: STRUCT, world: W, id: "m5d_xwind" });
  const evs = m.begin(snapOf({ t: 0, x: 6000, z: 0, hdg: 270, agl: 900 }));
  let t = 0;
  const leg = (o, s) => { const fr = hold(o, t, s); t = fr[fr.length - 1].t; evs.push(...feed(m, fr)); };
  leg({ x: 3000, z: 0, hdg: 283, agl: 400, thr: 0.3, vs: -500, kias: 65 }, 4);
  leg({ x: 2000, z: 0, hdg: 283, agl: 300, thr: 1, vs: 600, kias: 74 }, 16);  // still before the threshold, climbing away
  leg({ x: 0, z: 0, hdg: 270, agl: 800, thr: 1, vs: 600, kias: 74 }, 5);
  leg({ x: 0, z: 1500, hdg: 90, agl: 1000, thr: 0.5, kias: 90 }, 30);
  leg({ x: 4000, z: 0, hdg: 283, agl: 600, thr: 0.3, vs: -500, kias: 65 }, 10);
  assert.deepEqual(kinds(evs, "phase_change").map((e) => e.to), ["approach", "go_around", "approach"]);
  assert.equal(critOf(m.result(), "approach_spd").pass, true, "the circuit flown between is not judged as an approach");
});

// review C-1: the mission's logbook takes its hours, air time and landings from sim/logbook.js createFlightTimer (the page's
// logbook rule, the row game.log_min_air_s): a bounce shorter than it is air time but no landing. Before the merge the
// mission counted every touchdown after a liftoff (2 here); it was a todo until the merge brought lane B's timer.
test("a bounce after the touchdown is one landing in the mission's logbook (review C-1: lane B's timer)", () => {
  const m = createMission({ P, missions: MISSIONS, structure: STRUCT, world: W, id: "m4_pattern" });
  const evs = m.begin(snapOf({ t: 0, x: 750, z: 0, hdg: 270 }));
  let t = 0;
  const leg = (o, s) => { const fr = hold(o, t, s); t = fr[fr.length - 1].t; evs.push(...feed(m, fr)); };
  const at = (o, kind) => { t += 0.25; evs.push(...feed(m, [{ ...o, t, events: [{ kind, t, sink_fps: 2, x_from_thr_m: 162, rwy: "27", cl_dev_m: 0 }] }])); };
  leg({ x: 740, z: 0, hdg: 270, gs: 20, thr: 1 }, 3);
  at({ x: 300, z: 0, hdg: 270, gs: 55, thr: 1 }, "liftoff");
  leg({ x: 0, z: 0, hdg: 270, agl: 100, thr: 1, vs: 700 }, 3);
  leg({ x: -1500, z: 200, hdg: 180, agl: 600, thr: 1 }, 3);
  leg({ x: -500, z: 900, hdg: 90, agl: 1000, thr: 0.6 }, 3);
  leg({ x: 2000, z: 700, hdg: 0, agl: 800, thr: 0.4 }, 3);
  leg({ x: 2000, z: 50, hdg: 270, agl: 500, thr: 0.3, vs: -500 }, 3);
  at({ x: 600, z: 0, hdg: 270, gs: 55 }, "touchdown");
  at({ x: 590, z: 0, hdg: 270, gs: 54 }, "liftoff");      // a bounce: half a second in the air
  at({ x: 580, z: 0, hdg: 270, gs: 53 }, "touchdown");
  leg({ x: 400, z: 0, hdg: 270, gs: 40 }, 3);
  leg({ x: 300, z: 0, hdg: 270, gs: 10 }, 3);
  const done = kinds(evs, "mission_done")[0];
  assert.ok(done, "the mission is done");
  assert.equal(done.logbook.landings, 1, "the bounce is not a second landing");
});

test("no go-around in a failure's then-list without a circuit (m6, made-up snapshots): a bounce at full throttle after the engine failure stays in the landing, then rolls out to done (review A-6)", () => {
  const m = createMission({ P, missions: MISSIONS, structure: STRUCT, world: W, id: "m6_efato" });
  const evs = m.begin(snapOf({ t: 0, x: 750, z: 0, hdg: 270 }));
  let t = 0;
  const leg = (o, s) => { const fr = hold(o, t, s); t = fr[fr.length - 1].t; evs.push(...feed(m, fr)); };
  leg({ x: 740, z: 0, hdg: 270, gs: 20, thr: 1 }, 3);
  leg({ x: 0, z: 0, hdg: 270, agl: 100, thr: 1, vs: 700 }, 3);
  leg({ x: -800, z: 0, hdg: 270, agl: P.v("game.mission.efato_agl_ft") + 10, thr: 1, vs: 700 }, 1);   // the engine fails
  leg({ x: -1500, z: 0, hdg: 270, agl: 200, thr: 1, vs: -700, kias: P.v("spd.best_glide") }, 5);       // the glide
  evs.push(...feed(m, [{ t: t + 0.25, x: -2000, z: 0, hdg: 270, gs: 55, events: [{ kind: "touchdown", t: t + 0.25, sink_fps: 3, x_from_thr_m: 2700, rwy: null, cl_dev_m: 0 }] }]));
  t += 0.25;
  leg({ x: -2050, z: 0, hdg: 270, agl: 5, thr: 1, vs: 200, kias: 50 }, 3);   // a bounce, the dead engine's throttle full
  leg({ x: -2100, z: 0, hdg: 270, gs: 20 }, 3);
  leg({ x: -2120, z: 0, hdg: 270, gs: 5 }, 3);
  assert.equal(m.state().phases.indexOf(m.phase) >= 0, true, `phase ${m.phase} in the list`);
  assert.deepEqual(kinds(evs, "phase_change").map((e) => e.to), ["before_takeoff", "takeoff", "climb", "glide", "landing", "rollout", "done"]);
  assert.equal(kinds(evs, "mission_done").length, 1);
});

test("the securing (m9's end over the real systems): secure needs the parking brake SET and the mixture at idle cut-off, stays so to the stamp, and an item undone after its tick is missed at the close (review A-2)", () => {
  const MS = JSON.parse(JSON.stringify(MISSIONS));
  const m9 = MS.missions.find((m) => m.id === "m9_full");
  MS.missions.push({ ...m9, id: "end_only", start: { sys: "cold", teleport: "ramp" }, phases: ["taxi_in", "shutdown", "secure", "done"], unlock: null });
  const go = () => {
    const sys = createSystems(P, { controls: D.data.controls, variant: "2017-2022", seed: 1, start: "cold", env: { onGround: true, tas_ms: 0 }, avionics: D.data.avionics, world: W });
    const m = createMission({ P, missions: MS, structure: STRUCT, world: W, controls: D.data.controls, variant: "2017-2022", id: "end_only" });
    let t = 0;
    const sn = (o) => ({ env: { t, x_m: PK.pos[0], z_m: PK.pos[1], hdg_deg: PK.hdg, onGround: true, gs_kt: 0, agl_ft: 0, msl_ft: 600, alt_ft: 600, vs_fpm: 0, ias_kt: 0, kcas: 0, roll_deg: 0, pitch_deg: 0, trk_deg: PK.hdg, ...o }, sys: { sw: sys.sw, out: sys.out }, events: [], nose_m: 1.5 });
    const evs = m.begin(sn({ gs_kt: 5 }));
    const feed = (o, s) => { for (let i = 0; i < s * 30; i++) { t += 1 / 30; evs.push(...m.update(sn(o))); } };
    sys.set("ctl.park", "SET");
    feed({}, 3);
    assert.equal(m.phase, "shutdown");
    return { sys, m, evs, feed };
  };
  // the brake released and the mixture pushed rich after the shutdown began: not secure, the covers refused
  const a = go();
  a.sys.set("ctl.park", "OFF"); a.sys.set("eng.mixture", 1);
  a.feed({}, 4);
  assert.equal(a.m.phase, "shutdown", "not secure with the brake off and the mixture rich");
  assert.deepEqual(a.m.install("chocks").map((e) => e.why), ["not_secure"]);
  a.sys.set("ctl.park", "SET"); a.sys.set("eng.mixture", 0);
  a.feed({}, 3);
  assert.equal(a.m.phase, "secure");
  // released again in the secure phase: the stamp waits for it
  a.sys.set("ctl.park", "OFF");
  for (const it of ["chocks", "pitot_cover"]) a.m.install(it);
  a.feed({}, 3);
  assert.equal(a.m.phase, "secure", "no secured stamp with the brake off");
  a.sys.set("ctl.park", "SET");
  a.feed({}, 3);
  const done = kinds(a.evs, "mission_done")[0];
  assert.ok(done && done.logbook.secured, "secured once set again");
  assert.deepEqual(critOf(done.result, "chk.securing").items.missed, []);
  // the nav lights on again after their tick: undone, missed at the close (set by the pilot first: an item right since
  // the list opened is only preset, review A-4)
  const b = go();
  b.sys.set("lights.nav", "ON");
  b.feed({}, 1);
  b.sys.set("lights.nav", "OFF");
  b.feed({}, 4);
  assert.equal(b.m.phase, "secure");
  assert.ok(b.m.checklist.state("securing").items.find((i) => i.id === "se_elec").done);
  b.sys.set("lights.nav", "ON");
  b.feed({}, 1);
  assert.ok(kinds(b.evs, "item_undone").some((e) => e.item === "se_elec"), "se_elec undone");
  for (const it of ["chocks", "pitot_cover"]) b.m.install(it);
  b.feed({}, 3);
  const d2 = kinds(b.evs, "mission_done")[0];
  assert.deepEqual(critOf(d2.result, "chk.securing").items.missed, ["se_elec"]);
  assert.ok(critOf(d2.result, "chk.securing").deducted > 0);
});

test("the taxi's way out (m2, made-up snapshots): the run-up at any hold line of the departure runway (A2 as well as A3), or skipped onto the runway with the run-up and the hold line deducted (review A-1)", () => {
  const holds = APT.hold_short.filter((h) => String(h.rwy).split("/").includes("27"));
  assert.deepEqual(holds.map((h) => h.pos), [[762, 61], [0, 61]], "A3 and A2 serve runway 27");
  const run = (frames) => {
    const m = createMission({ P, missions: MISSIONS, structure: STRUCT, world: W, id: "m2_taxi_runup" });
    const evs = m.begin(snapOf({ t: 0, x: PK.pos[0], z: PK.pos[1], hdg: 0, park: "SET" }));
    let t = 0;
    for (const [o, s] of frames) { const fr = hold(o, t, s); t = fr[fr.length - 1].t; evs.push(...feed(m, fr)); }
    return { m, evs };
  };
  const taxi = [[{ x: 0, z: 150, hdg: 0, gs: 8 }, 3]];
  // stopped at A2's line (0, 61), the nose 3.5 m short of it: the run-up
  const a = run([...taxi, [{ x: 0, z: 66, hdg: 0 }, 5]]);
  assert.deepEqual(kinds(a.evs, "phase_change").map((e) => e.to), ["before_taxi", "taxi", "runup"]);
  // the run-up skipped: onto runway 27 at its threshold and lined up, then stopped there: before_takeoff, then done
  const b = run([...taxi, [{ x: 762, z: 20, hdg: 0, gs: 8 }, 2], [{ x: 740, z: 0, hdg: 270, gs: 3 }, 3], [{ x: 735, z: 0, hdg: 270 }, 4]]);
  assert.deepEqual(kinds(b.evs, "phase_change").map((e) => e.to), ["before_taxi", "taxi", "before_takeoff", "done"]);
  const r = kinds(b.evs, "mission_done")[0].result;
  assert.deepEqual([critOf(r, "runup_check").measured, critOf(r, "runup_check").rule_id], [0, "runup_missed"]);
  assert.equal(critOf(r, "hold_short").rule_id, "past_hold_line", "onto the runway without holding short");
  assert.ok(critOf(r, "hold_short").deducted > 0, "the hold line: acs.taxi_hold_line, no game row");
  assert.deepEqual([critOf(r, "runup_check").pass, critOf(r, "runup_check").deducted, critOf(r, "runup_check").coach], [false, 0, true], "the run-up's rows are game values (review A-3)");
});

test("the trip's legs (m8, made-up snapshots): the course of each leg, the checkpoint's time against its ETA, the cross-track, the descent and the arrival at XNKL 05", () => {
  const m = createMission({ P, missions: MISSIONS, structure: STRUCT, world: W, id: "m8_trip" });
  const evs = m.begin(snapOf({ t: 0, x: -762, z: 61, hdg: 0, park: "SET" }));
  let t = 0;
  const go = (o, s, dt = 0.25) => { const fr = hold(o, t, s, dt); t = fr[fr.length - 1].t; evs.push(...feed(m, fr)); };
  const CR = P.v("game.mission.cruise_ft"), KR = W.intersections.find((x) => x.ident === "XKAMR").pos, NK = W.airports.find((a) => a.ident === "XNKL");
  go({ x: -700, z: 0, hdg: 90, gs: 30, thr: 1 }, 3);
  go({ x: 0, z: 0, hdg: 90, agl: 200, thr: 1, vs: 700 }, 3);
  // level at the cruise altitude 3 km east, 100 kt: the ETA is set here
  go({ x: 3000, z: 0, hdg: 90, msl: CR, gs: 100 }, 3);
  assert.equal(m.phase, "cruise");
  // the first leg flown at 100 kt, 300 m north of the course (cross-track), arriving on time
  const v = 100 * 1852 / 3600, x0 = 3000;
  for (let x = x0; x < KR[0] - 1700; x += v * 1) go({ x, z: -300, hdg: 90, msl: CR, gs: 100 }, 1, 1);
  assert.equal(m.phase, "cruise");
  const live1 = m.scorer.result().criteria.find((c) => c.id === "nav_hdg");
  assert.ok(live1.n > 100 && live1.pass, "on the first leg's course 090");
  // the second leg: toward XNKL, the course from XKAMR
  const crs = (Math.atan2(NK.pos[0] - KR[0], -(NK.pos[1] - KR[1])) * 180) / Math.PI;
  const u = [Math.sin(crs * Math.PI / 180), -Math.cos(crs * Math.PI / 180)];
  for (let d = 2000; d < 26000; d += v * 2) go({ x: KR[0] + u[0] * d, z: KR[1] + u[1] * d, hdg: crs, msl: CR, gs: 100 }, 2, 2);
  assert.equal(m.phase, "descent");
  // the straight-in to 05: 3 km before the threshold on its centreline, then the touchdown and the roll-out
  const R5 = NK.runways[0].ends.find((e) => e.id === "05"), u5 = [Math.sin(50 * Math.PI / 180), -Math.cos(50 * Math.PI / 180)];
  go({ x: R5.thr[0] - u5[0] * 3000, z: R5.thr[1] - u5[1] * 3000, hdg: 50, agl: 600, elev: NK.elev_ft, vs: -500 }, 3);
  assert.equal(m.phase, "approach");
  evs.push(...feed(m, [{ t: t + 0.25, x: R5.thr[0] + u5[0] * 150, z: R5.thr[1] + u5[1] * 150, hdg: 50, gs: 55, elev: NK.elev_ft, events: [{ kind: "touchdown", t: t + 0.25, sink_fps: 2, x_from_thr_m: 150, rwy: "05", cl_dev_m: 0 }] }]));
  t += 0.25;
  go({ x: R5.thr[0] + u5[0] * 300, z: R5.thr[1] + u5[1] * 300, hdg: 50, gs: 30, elev: NK.elev_ft }, 3);
  go({ x: R5.thr[0] + u5[0] * 350, z: R5.thr[1] + u5[1] * 350, hdg: 50, gs: 5, elev: NK.elev_ft }, 3);
  assert.deepEqual(kinds(evs, "phase_change").map((e) => e.to), ["before_takeoff", "takeoff", "climb", "cruise", "descent", "approach", "landing", "rollout", "done"]);
  const done = kinds(evs, "mission_done")[0];
  const route = critOf(done.result, "nav_route"), eta = critOf(done.result, "nav_eta"), hdg = critOf(done.result, "nav_hdg");
  assert.equal(route.measured, Math.round(300 / 1852 * 10) / 10, "the worst cross-track (NM)");
  assert.ok(route.pass && eta.pass && Math.abs(eta.measured) <= 1, `ETA ${eta.measured} min`);
  assert.ok(hdg.pass && hdg.n > 200, "the second leg's course judged too");
  assert.equal(done.logbook.arr, "XNKL");
});

// ---------------------------------------------------------------- the full flight, cold and dark to secure (m9)
let FULL = null;
function fullFlight() {
  if (FULL) return FULL;
  const opts = { values: D.values, data: D.data, mission: { missions: MISSIONS, structure: STRUCT, id: "m9_full", seed: 1, attempt: 1 } };
  const f = createColdFlight(opts);
  let snap = null, prev = null, jump = 0;
  f.run((fl) => {
    const e = fl.fdm.env();
    if (prev) jump = Math.max(jump, Math.hypot(e.x_m - prev[0], e.z_m - prev[1]));
    prev = [e.x_m, e.z_m];
    if (!snap && fl.mission.phase === "downwind" && fl.n % 4 === 0) snap = fl.serialize();
  });
  FULL = { f, opts, snap, jump, end: endOf(f) };
  return FULL;
}

test("the full flight (m9) from cold and dark to secure, flown by the test pilot with no teleport: every phase in order, mission_done with a grade, the logbook entry", () => {
  const { f, jump } = fullFlight();
  const mev = f.report().mission;
  const def = MISSIONS.missions.find((m) => m.id === "m9_full");
  assert.deepEqual(kinds(mev, "phase_change").map((e) => e.to), def.phases);
  assert.ok(jump < 1, `no teleport: the largest move in one step ${jump.toFixed(3)} m`);
  const done = kinds(mev, "mission_done");
  assert.equal(done.length, 1);
  assert.equal(kinds(mev, "mission_failed").length, 0);
  const r = done[0].result;
  assert.ok(["S", "A", "B", "C"].includes(r.grade) && r.points > 0, `${r.grade} ${r.points}`);
  // what the walk-around, the hold line, the run-up and the landing measured
  for (const id of ["preflight_defect", "preflight_covers", "hold_short", "runup_check", "takeoff_vy", "pattern_alt", "approach_spd", "touchdown_zone", "touchdown_sink", "brake_check"]) {
    const c = critOf(r, id);
    assert.equal(c.pass, true, `${id}: ${JSON.stringify(c)}`);
  }
  assert.equal(critOf(r, "runup_check").measured, 2, "both magnetos");
  assert.ok(critOf(r, "hold_short").measured < 0, "the nose short of the line");
  // the securing: only after it, the logbook entry (secured), with its hour meter and its one landing
  const lb = done[0].logbook;
  assert.deepEqual([lb.mission, lb.dep, lb.arr, lb.landings, lb.secured, lb.grade], ["m9_full", "XSDR", "XSDR", 1, true, r.grade]);
  assert.ok(lb.hobbs_h > 0 && lb.air_s > 120, JSON.stringify(lb));
  const inst = kinds(mev, "item_installed").map((e) => e.item);
  assert.deepEqual(inst, ["chocks", "pitot_cover"]);
  const before = mev.findIndex((e) => e.kind === "phase_change" && e.to === "secure"), stamp = mev.findIndex((e) => e.kind === "mission_done");
  assert.ok(before >= 0 && stamp > before, "the stamp after secure");
  assert.equal(f.mission.logbook().secured, true);
});

test("serialize / restore in the middle of the full flight (on the downwind) continues bit for bit to the same end", () => {
  const { opts, snap, end } = fullFlight();
  assert.ok(snap, "a snapshot on the downwind");
  const g = createColdFlight(opts);
  g.restore(snap);
  g.run();
  assert.equal(endOf(g), end);
  assert.equal(JSON.stringify(g.mission.serialize()), JSON.stringify(FULL.f.mission.serialize()));
});
