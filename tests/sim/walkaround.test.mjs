// The preflight walk-around (Phase 6, M7; decision ق166): sim/walkaround.js (the points in the IM's order, the items, the walk's
// marks and acts, what the items hold), site/v2/flight/walk_view.js (the projection, the markers spread apart, the card drawings),
// extcam.js setWalk (the walker's eye), the value rows, and the paid words' coverage (content/c172/cockpit-modes.json flight_walk:
// read here for its keys and rules only; no paid text is copied into this file).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { AREAS, POINTS, ITEMS, ITEM_IDS, ACTS, PICKS, pickItems, createWalkaround, walkIssues } from "../../sim/walkaround.js";
import { project, spread, samplerSVG, dipstickSVG, MIN_PX } from "../../site/v2/flight/walk_view.js";
import { createExtCam, lookAtQuat, quatForward } from "../../site/v2/flight/extcam.js";
import { createRng } from "../../sim/rng.js";
import { makeParams } from "../../sim/params.js";
import { qFromEuler } from "../../sim/vec.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const VALUES = JSON.parse(fs.readFileSync(ROOT + "data/c172s-training-values.json", "utf8"));
const WORLD = JSON.parse(fs.readFileSync(ROOT + "data/world.json", "utf8"));
const P = makeParams(VALUES);
const AR = /[\u0600-\u06FF]/;
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (±${tol})`);
const strip = (src) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'\\])\/\/.*$/gm, "$1");

test("the points: the IM's exterior order in lane A's five areas, every item placed, sound anchors", () => {
  assert.deepEqual(walkIssues(), []);
  assert.deepEqual(AREAS.map((a) => a.id), ["cabin", "tail", "wing_r", "nose", "wing_l"], "data/missions.json walkaround.points");
  // the IM's figure 4-1 order inside the areas: the tail tie-down first at the tail, the right wing's trailing edge before the wing,
  // the nose's drain, oil, inlets, propeller, filter, nose wheel and static port; the left wing, its leading edge, its trailing edge
  const order = POINTS.map((p) => p.id);
  const before = (a, b) => assert.ok(order.indexOf(a) < order.indexOf(b), `${a} before ${b}`);
  before("tail_tiedown", "tail_surfaces"); before("right_te", "right_tiedown"); before("right_tiedown", "right_tire"); before("right_sump", "right_fuel");
  before("strainer", "oil"); before("oil", "inlets"); before("prop", "air_filter"); before("nose_tire", "static");
  before("left_fuel", "left_sump"); before("left_tire", "fuel_vent"); before("fuel_vent", "stall_warn"); before("stall_warn", "left_tiedown"); before("landing_light", "left_te");
  assert.equal(POINTS.length, 25);
  // the items are data/missions.json walkaround's ids (covers and defects), each with its act's words
  assert.deepEqual(ITEM_IDS, ["pitot_cover", "tiedown_tail", "tiedown_r", "tiedown_l", "chocks", "fuel_water", "oil_low", "pitot_blocked"]);
  for (const [id, it] of Object.entries(ITEMS)) { assert.ok(ACTS[it.act] && AR.test(ACTS[it.act][0]) && !AR.test(ACTS[it.act][1]), id); assert.ok(["cover", "defect"].includes(it.kind), id); }
  // every marker node is a named node of the model (site/v2/viewer/model.js), every pick known, a box ordered
  const model = fs.readFileSync(ROOT + "site/v2/viewer/model.js", "utf8");
  for (const p of POINTS) {
    // a side's node is built as id + "_r" / "_l" (the flaps, the ailerons)
    const named = model.includes(`"${p.at.node}"`) || (/_[lr]$/.test(p.at.node) && model.includes(`"${p.at.node.slice(0, -2)}"`) && /side > 0 \? "_r" : "_l"/.test(model));
    assert.ok(named, `${p.id}: model.js names ${p.at.node}`);
    assert.ok(PICKS.includes(p.at.pick), p.id);
    if (p.at.box) for (let k = 0; k < 3; k++) assert.ok(p.at.box[0][k] < p.at.box[1][k], `${p.id} box`);
  }
});

test("pickItems: seeded by the attempt, distinct, the last draw avoided while others are left", () => {
  const defects = ITEM_IDS.filter((i) => ITEMS[i].kind === "defect");
  const a = pickItems(createRng(42), { n: 1, pool: defects }), b = pickItems(createRng(42), { n: 1, pool: defects });
  assert.deepEqual(a, b, "the same seed draws the same");
  const seen = new Set(); for (let k = 1; k <= 30; k++) seen.add(pickItems(createRng(1000 + k), { n: 1, pool: defects })[0]);
  assert.equal(seen.size, defects.length, "over attempts every defect comes up");
  for (let k = 1; k <= 30; k++) { const last = pickItems(createRng(k), { n: 1, pool: defects }); assert.notDeepEqual(pickItems(createRng(k + 77), { n: 1, pool: defects, avoid: last }), last, "never the last one twice"); }
  assert.deepEqual(pickItems(createRng(3), { n: 9 }).length, ITEM_IDS.length, "at most every item");
  const three = pickItems(createRng(5), { n: 3 }); assert.equal(new Set(three).size, 3);
  assert.deepEqual(pickItems(createRng(5), { n: 3 }), three);
  assert.deepEqual(pickItems(createRng(5), { n: 1, pool: ["nope", "oil_low"] }), ["oil_low"], "unknown ids are not drawn");
  assert.throws(() => pickItems(null), /rng/);
});

test("the walk: marks judged against what is planted, acts remove covers and put defects right, holds, result, events", () => {
  const got = [];
  const w = createWalkaround({ onEvent: (e) => got.push(e) });
  assert.throws(() => w.setItems(["nope"]), /unknown item/);
  assert.deepEqual(w.setItems(["oil_low", "chocks", "tiedown_r", "pitot_cover"]), ["pitot_cover", "tiedown_r", "chocks", "oil_low"], "ITEMS order");
  assert.deepEqual(w.holds(), { wheels: true, fails: { pitot_blocked: true } });
  // a fine point marked fine: right; a point with a cover marked fine: wrong (missed)
  let e = w.mark("prop", "ok"); assert.equal(e.correct, true); assert.equal(e.first, true); assert.equal(e.area, "nose");
  e = w.mark("nose_tire", "ok"); assert.equal(e.correct, false);
  assert.deepEqual(w.result().missed, ["pitot_cover", "tiedown_r", "chocks", "oil_low"]);
  // a fine point marked as a problem: a false alarm
  e = w.mark("inlets", "issue"); assert.equal(e.correct, false); assert.deepEqual(w.result().wrong, ["inlets"]);
  e = w.mark("inlets", "ok"); assert.equal(e.correct, true); assert.equal(e.first, false); assert.deepEqual(w.result().wrong, []);
  // the act: the chocks pulled (found, gone, the point marked a problem), the tie-down still holds the wheels
  e = w.act("nose_tire", "chocks"); assert.equal(e.kind, "walk_act"); assert.equal(e.item, "chocks"); assert.equal(e.act, "pull_chocks"); assert.equal(e.kind_, "cover");
  assert.equal(w.present("chocks"), false); assert.equal(w.holds().wheels, true);
  assert.equal(w.act("nose_tire", "chocks"), null, "nothing left to pull"); assert.equal(w.act("prop", "chocks"), null, "not that point's");
  e = w.mark("nose_tire", "ok"); assert.equal(e.correct, true, "fine once the chocks are out");
  w.act("right_tiedown", "tiedown_r"); assert.equal(w.holds().wheels, false, "nothing holds the wheels now");
  w.act("pitot", "pitot_cover"); assert.deepEqual(w.holds().fails, {});
  // a defect: seen as a problem, then put right
  e = w.mark("oil", "issue"); assert.equal(e.correct, true); assert.equal(w.present("oil_low"), true);
  e = w.act("oil", "oil_low"); assert.equal(e.kind_, "defect"); assert.equal(e.act, "add_oil"); assert.equal(w.present("oil_low"), false);
  const r = w.result();
  assert.deepEqual(r.missed, []); assert.deepEqual(r.left, []); assert.equal(r.complete, false);
  assert.equal(r.marked, 6); assert.equal(r.correct, 6);
  // every point: the areas finish, complete
  for (const p of POINTS) if (!w.state().points.find((x) => x.id === p.id).mark) w.mark(p.id, "ok");
  assert.equal(w.result().complete, true); assert.ok(w.state().areas.every((a) => a.done));
  assert.ok(got.some((x) => x.areaDone && x.area === "wing_l"));
  assert.deepEqual(w.events().length, got.length, "the queue holds what onEvent got"); assert.deepEqual(w.events(), []);
  assert.throws(() => w.mark("nope", "ok"), /unknown point/); assert.throws(() => w.mark("prop", "fine"), /verdict/);
  // serialize / restore
  const w2 = createWalkaround(); w2.restore(w.serialize());
  assert.deepEqual(w2.result(), w.result()); assert.deepEqual(w2.holds(), w.holds()); assert.deepEqual(w2.state(), w.state());
  assert.throws(() => w2.restore({}), /restore/);
  // a pitot defect under the cover: both found by the problem mark; the cover off, the defect still blocks the pitot
  const w3 = createWalkaround({ items: ["pitot_cover", "pitot_blocked"] });
  w3.act("pitot", "pitot_cover"); assert.deepEqual(w3.holds().fails, { pitot_blocked: true });
  assert.deepEqual(w3.result().missed, ["pitot_blocked"]);
  w3.mark("pitot", "issue"); assert.deepEqual(w3.result().missed, []);
  w3.act("pitot", "pitot_blocked"); assert.deepEqual(w3.holds(), { wheels: false, fails: {} });
  w3.clear(); assert.deepEqual(w3.items(), []); assert.equal(w3.state().marked, 0);
});

test("the value rows: cam.walk_m and game.walk.oil_qt are game values; the low reading under the IM's minimum", () => {
  for (const id of ["cam.walk_m", "game.walk.oil_qt"]) {
    const r = VALUES.values.find((x) => x.id === id);
    assert.ok(r, id); assert.equal(r.source, "قيمة لعبة"); assert.equal(r.verified, false); assert.equal(r.sourceUrl, "");
  }
  const [ok, low] = P.v("game.walk.oil_qt"), min = P.v("oil.min_qt"), max = P.v("oil.sump_qt");
  assert.ok(low < min && min <= ok && ok <= max, `${low} < ${min} ≤ ${ok} ≤ ${max}`);
  const [d, eh] = P.v("cam.walk_m"); assert.ok(d > 2.5 && eh > 1 && eh < 2.2);
});

test("the paid words: every point and item has its four words, Arabic and English, no number (keys only checked here)", () => {
  const M = JSON.parse(fs.readFileSync(ROOT + "content/c172/cockpit-modes.json", "utf8")), W = M.flight_walk;
  assert.ok(W && W.points && W.items, "cockpit-modes.json flight_walk");
  assert.deepEqual(Object.keys(W.points).sort(), POINTS.map((p) => p.id).sort());
  assert.deepEqual(Object.keys(W.items).sort(), ITEM_IDS.slice().sort());
  const check = (o, keys, where) => { for (const k of keys) { const v = o[k]; assert.ok(typeof v === "string" && v.length > 3, `${where}.${k}`);
    assert.equal(AR.test(v), k.endsWith("_ar"), `${where}.${k}: Arabic in _ar only`); assert.ok(!/[0-9٠-٩]/.test(v), `${where}.${k}: no number`); } };
  check(W, ["walk_intro_ar", "walk_intro_en"], "intro");
  for (const [id, o] of Object.entries(W.points)) check(o, ["walk_check_ar", "walk_check_en", "walk_ok_ar", "walk_ok_en"], id);
  for (const [id, o] of Object.entries(W.items)) check(o, ["walk_seen_ar", "walk_seen_en", "walk_why_ar", "walk_why_en"], id);
  // paid.mjs serves it with the rest of /api/cockpit/1, the leak tripwire knows its field names
  assert.match(fs.readFileSync(ROOT + "tools/pages/paid.mjs", "utf8"), /o\.flight_walk = ck\.flight_walk/);
  assert.match(fs.readFileSync(ROOT + "tests/lib/leak.cjs", "utf8"), /"walk_check_ar"/);
  // the page reads them by property only (the tripwire's rule), never as an object key
  const page = fs.readFileSync(ROOT + "site/v2/flight/walkaround.js", "utf8");
  assert.ok(!/(?<![.\w$])["']?walk_(check|ok|seen|why|intro)_ar["']?\s*:/.test(page));
});

test("walk_view: the projection, markers spread apart and out of the card, the drawings", () => {
  // a camera at the origin looking north (−z): a point ahead is at the centre, one up and right lands up and right
  const view = { eye: [0, 0, 0], quat: lookAtQuat([0, 0, 0], [0, 0, -1]), fov: 60 };
  let s = project(view, { w: 800, h: 400 }, [0, 0, -10]); near(s.x, 400, 1e-6, "x"); near(s.y, 200, 1e-6, "y"); assert.equal(s.front, true);
  s = project(view, { w: 800, h: 400 }, [1, 1, -10]); assert.ok(s.x > 400 && s.y < 200);
  near(s.y, 200 - (0.1 / Math.tan(Math.PI / 6)) * 200, 1e-6, "y by the vertical fov");
  assert.equal(project(view, { w: 800, h: 400 }, [0, 0, 5]).front, false, "behind the eye");
  // turned to look east (+x)
  const east = { eye: [0, 0, 0], quat: lookAtQuat([0, 0, 0], [1, 0, 0]), fov: 60 };
  s = project(east, { w: 800, h: 400 }, [10, 0, 0]); near(s.x, 400, 1e-6, "east x"); assert.equal(s.front, true);
  s = project(east, { w: 800, h: 400 }, [10, 0, 2]); assert.ok(s.x > 400, "south is to the right looking east");
  // spread: six markers on one spot end at least MIN_PX apart, inside the screen, out of the card's box
  const card = { x: 500, y: 0, w: 300, h: 400 };
  const list = Array.from({ length: 6 }, (_, i) => ({ id: "p" + i, x: 480, y: 200 + i }));
  const out = spread(list, { w: 800, h: 400, avoid: [card] });
  for (let i = 0; i < out.length; i++) {
    for (let j = i + 1; j < out.length; j++) assert.ok(Math.hypot(out[i].x - out[j].x, out[i].y - out[j].y) >= MIN_PX - 0.5, `${i}-${j} apart`);
    assert.ok(out[i].x <= card.x - MIN_PX / 2 + 0.5, `${out[i].id} out of the card (${out[i].x})`);
    assert.ok(out[i].y >= MIN_PX / 2 - 1e-6 && out[i].y <= 400 - MIN_PX / 2 + 1e-6);
    assert.equal(out[i].ax, 480); assert.equal(out[i].moved, Math.hypot(out[i].x - 480, out[i].y - out[i].ay) > 6);
  }
  assert.deepEqual(spread(list, { w: 800, h: 400, avoid: [card] }), out, "the same every frame");
  const far = spread([{ id: "a", x: 100, y: 100 }, { id: "b", x: 300, y: 300 }], { w: 800, h: 400 });
  assert.deepEqual(far.map((m) => [m.x, m.y, m.moved]), [[100, 100, false], [300, 300, false]], "markers far apart stay");
  // drawings: water in the cup or not; the dipstick's Latin marks and reading
  assert.notEqual(samplerSVG({ water: true }), samplerSVG({ water: false }));
  assert.ok(samplerSVG({ water: true }).includes("ellipse") && !samplerSVG().includes("ellipse"));
  const dip = dipstickSVG({ qt: 4, min: 5, max: 8 });
  assert.match(dip, /MIN 5/); assert.match(dip, /MAX 8/); assert.match(dip, />4</); assert.ok(!AR.test(dip)); assert.match(dip, / direction="ltr"/);   // the SVG attribute: dir does nothing on an <svg>
  assert.throws(() => dipstickSVG({ qt: "x", min: 5, max: 8 }), /numbers/);
});

test("extcam setWalk: the walker stands at cam.walk_m from the target on the area's side, looks at it, moves there eased", () => {
  const cam = createExtCam(P, { world: WORLD, heightAt: () => 100, mode: "chase" });
  const kin = { pos_w: [0, 101.5, 0], q: qFromEuler(0, 0, 0), cg_s: [1, 0, -0.9] };   // heading north
  cam.update(0.016, { kin, viewport: { w: 1280, h: 800 } });
  const [D, EH] = P.v("cam.walk_m"), tgt = [3, 101, 0];
  assert.throws(() => cam.setWalk({ key: "x" }), /setWalk/);
  cam.setWalk({ key: "wing_r", target: () => tgt, az: Math.PI / 2, dist: D, eyeH: EH }, { instant: true });
  assert.equal(cam.walk, "wing_r");
  let v = cam.update(0.016, { kin, viewport: { w: 1280, h: 800 } });
  near(v.eye[0], tgt[0] + D, 1e-9, "on the right (east) side"); near(v.eye[2], tgt[2], 1e-9, "z"); near(v.eye[1], 100 + EH, 1e-9, "standing height");
  const f = quatForward(v.quat), to = [tgt[0] - v.eye[0], tgt[1] - v.eye[1], tgt[2] - v.eye[2]], l = Math.hypot(...to);
  near(f[0] * to[0] / l + f[1] * to[1] / l + f[2] * to[2] / l, 1, 1e-9, "looks at the target");
  // behind (az π): south of the target; a new key moves there over TWEEN_S (eased), the same key is no move
  cam.setWalk({ key: "tail", target: () => tgt, az: Math.PI, dist: D, eyeH: EH });
  v = cam.update(0.1, { kin, viewport: { w: 1280, h: 800 } }); assert.ok(v.tween != null && v.tween < 1);
  for (let i = 0; i < 10; i++) v = cam.update(0.1, { kin, viewport: { w: 1280, h: 800 } });
  near(v.eye[2], tgt[2] + D, 1e-9, "behind = south"); assert.equal(v.tween, null);
  cam.setWalk({ key: "tail", target: () => tgt, az: Math.PI, dist: D, eyeH: EH });
  assert.equal(cam.update(0.016, { kin, viewport: { w: 1280, h: 800 } }).tween, null, "same key: no move");
  // the drag turns the walker round the target; null = the chase camera again
  assert.equal(cam.look(-50, 0), true);
  v = cam.update(0.016, { kin, viewport: { w: 1280, h: 800 } }); near(Math.hypot(v.eye[0] - tgt[0], v.eye[2] - tgt[2]), D, 1e-9, "still at the distance");
  cam.setWalk(null, { instant: true }); assert.equal(cam.walk, null);
  v = cam.update(0.016, { kin, viewport: { w: 1280, h: 800 } }); assert.ok(v.eye[2] > 5, "the chase camera behind the aircraft again");
});

test("purity: sim/walkaround.js imports nothing; walk_view.js nothing; no clock, randomness, DOM or three", () => {
  for (const f of ["sim/walkaround.js", "site/v2/flight/walk_view.js"]) {
    const src = strip(fs.readFileSync(ROOT + f, "utf8"));
    assert.ok(!/^import /m.test(src), `${f}: no import`);
    for (const bad of ["Math.random", "Date.now", "new Date", "performance.now", "document.", "window.", "THREE"]) assert.ok(!src.includes(bad), `${f}: ${bad}`);
  }
});
