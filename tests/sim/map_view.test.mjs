// The game's map (site/v2/flight/map_view.js, contract docs/cockpit-restore-contract.md §5), the part without a page:
//   node --test tests/sim/map_view.test.mjs
// Where the card lies beside the seat view (flyframe.js), the metres on it, the scale, the circuit's rectangle against the game's own downwind
// start (sim/hook.js), the route, and that its labels never lie on each other.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mapBox, project, zoomed, scaleBar, patternRect, routePoints, runwayShape, planePoints, mapPlan, ACROSS_NM, ACROSS_0, DRAW_MS, DPR_MAX, NOTICE, mapHTML } from "../../site/v2/flight/map_view.js";
import { aimX, hudBoxes, BTN } from "../../site/v2/flight/playhud.js";
import { flyFrame, flyGeom } from "../../site/v2/flight/flyframe.js";
import { createLayout } from "../../site/v2/flight/layout.js";
import { makeParams } from "../../sim/params.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..") + "/", J = (f) => JSON.parse(fs.readFileSync(ROOT + f, "utf8"));
const W = J("data/world.json"), P = makeParams(J("data/c172s-training-values.json")), geom = flyGeom(createLayout(P, J("data/cockpit-controls.json"), { variant: "2023+" }));
const NM = 1852, near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m || ""} ${a} ≠ ${b} (± ${e})`);
const PHONES = [[640, 360], [667, 375], [740, 360], [780, 360], [800, 360], [844, 390], [896, 414], [932, 430]], WIDE = [[1024, 768], [1180, 820], [1366, 1024], [1440, 900], [1920, 1080]];
const meet = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

test("the card: under the left corner, before the runway, off the yoke, the throttle and the displays; the left third of a phone at most", () => {
  for (const [w, h] of [...PHONES, ...WIDE]) for (const hand of ["left", "right"]) for (const edge of [null, { t: 0, r: 47, b: 21, l: 47 }]) {
    if (edge && w > 1000) continue;
    const f = flyFrame({ w, h, top: 0, hand, lens: true, geom }), z = f.zones, keep = [z.yoke, z.throttle, f.pfd].filter(Boolean), aim = aimX(f), at = `${w}x${h} ${hand} ${JSON.stringify(edge)}`;
    const B = mapBox({ w, h, edge, aim, keep, soft: [z.lock, z.more].filter(Boolean) }), H = hudBoxes({ w, h, edge, seat: true, aim });
    assert.ok(B.x >= (edge ? edge.l : 0) && B.y >= H.map.y + BTN && B.y + B.h <= h, `inside, under the buttons: ${at} ${JSON.stringify(B)}`);
    assert.ok(B.h >= 130 && B.w >= 130, `room to read: ${at} ${JSON.stringify(B)}`);
    for (const k of keep) assert.ok(!meet(B, k), `covers a control or a display: ${at} ${JSON.stringify([B, k])}`);
    if (!edge) assert.ok(B.x + B.w <= aim - 6, `before the runway's far end (${aim}): ${at} ${B.x + B.w}`);
    if (!edge && h < 480) { assert.equal(B.small, true); assert.ok(B.x + B.w <= w / 3 + 0.5, `the left third: ${at} ${B.x + B.w}`); } else if (h >= 480) { assert.equal(B.small, false); assert.ok(B.w <= 340 && B.w >= 200, `${at} ${B.w}`); }
  }
});

test("the card stands beside the read-outs of the outside view, not under them", () => {
  const B = mapBox({ w: 667, h: 375, keep: [{ x: 173, y: 42, w: 322, h: 43 }] }); assert.ok(B.x + B.w <= 173 && B.w >= 150, JSON.stringify(B));
});

test("metres to the card: north up, east right, the same scale both ways, the aircraft in the middle", () => {
  const { k, at } = project({ w: 300, h: 200, cx: 1000, cz: -500, across: 4 });
  assert.deepEqual(at(1000, -500), [150, 100]);
  const [xe, ye] = at(1000 + NM, -500), [xn, yn] = at(1000, -500 - NM);
  near(xe, 225, 1e-6); near(ye, 100, 1e-6); near(xn, 150, 1e-6); near(yn, 25, 1e-6); near(k * NM * 4, 300, 1e-6);
});

test("nearer and farther: one step at a time, never past the ends", () => {
  assert.equal(zoomed(2, 1), 1); assert.equal(zoomed(2, -1), 3); assert.equal(zoomed(0, 1), 0); assert.equal(zoomed(ACROSS_NM.length - 1, -1), ACROSS_NM.length - 1);
  assert.ok(ACROSS_NM[ACROSS_0] >= 2 && ACROSS_NM[ACROSS_0] <= 8, "the first opening shows the airport and its circuit");
  for (let i = 1; i < ACROSS_NM.length; i++) assert.ok(ACROSS_NM[i] > ACROSS_NM[i - 1]);
});

test("the scale bar is true, and a round distance, at every step", () => {
  for (const w of [150, 211, 317]) for (const a of ACROSS_NM) { const k = w / (a * NM), b = scaleBar(k, w * 0.3); near(b.px / k, b.nm * NM, 1e-6); assert.ok(b.px <= w * 0.3 + 1e-9 && b.px >= w * 0.09, `${w} ${a}: ${b.px}`); assert.equal(b.label, `${b.nm} NM`); }
});

test("the circuit: on the side the runway has it, as far out as the game's own downwind start", () => {
  const off = P.v("sys.teleport_downwind")[0];
  for (const a of W.airports) for (const r of a.runways) for (const e of r.ends) {
    const R = patternRect(W, P, { apt: a.ident, rwy: e.id }), d = [Math.sin((e.hdg * Math.PI) / 180), -Math.cos((e.hdg * Math.PI) / 180)], s = e.traffic === "R" ? [-d[1], d[0]] : [d[1], -d[0]], at = `${a.ident} ${e.id}`;
    assert.equal(R.length, 4);
    const along = R.map((q) => (q[0] - e.thr[0]) * d[0] + (q[1] - e.thr[1]) * d[1]), out = R.map((q) => (q[0] - e.thr[0]) * s[0] + (q[1] - e.thr[1]) * s[1]);
    near(out[0], 0, 1, at); near(out[1], 0, 15, at); near(out[2], off, 15, at); near(out[3], off, 1, at);
    near(along[0], -off, 1, at); near(along[3], -off, 1, at); assert.ok(along[1] > Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]) * 0.9 + off * 0.9, `past the far end: ${at} ${along[1]}`);
  }
  // runway 27 of the home field: landing west, a left circuit is south of it (z grows southward)
  assert.ok(patternRect(W, P, { apt: "XSDR", rwy: "27" })[2][1] > 0 && patternRect(W, P, { apt: "XSDR", rwy: "09" })[2][1] < 0);
  assert.equal(patternRect(W, P, { apt: "XSDR", rwy: "18" }), null); assert.equal(patternRect(W, P, {}), null);
});

test("the route: pairs, places with their own point, and names the world knows; what it does not know is left out", () => {
  const n = W.intersections[0], r = routePoints([[10, 20], { pos: [1, 2], ident: "A", active: true }, { fix: n.ident }, { apt: "XNKL" }, "XDR", { apt: "ZZZZ" }, null, { pos: [NaN, 1] }], W);
  assert.deepEqual(r.map((q) => [q.ident, q.x, q.z, q.active]), [[null, 10, 20, false], ["A", 1, 2, true], [n.ident, ...n.pos, false], ["XNKL", ...W.airports.find((a) => a.ident === "XNKL").pos, false], ["XDR", ...W.navaids.find((a) => a.ident === "XDR").pos, false]]);
  assert.deepEqual(routePoints(null, W), []);
});

test("a runway is to scale near, and still a line in its own direction from far", () => {
  const r = W.airports[0].runways[0], m = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]);
  let q = project({ w: 300, h: 300, cx: 0, cz: 0, across: 1 }), s = runwayShape(r, q.at, q.k); near(s.l, m * q.k, 1e-6); near(s.w, Math.max(2, r.width_m * q.k), 1e-6);
  q = project({ w: 300, h: 300, cx: 0, cz: 0, across: 96 }); s = runwayShape(r, q.at, q.k); near(Math.hypot(s.x2 - s.x1, s.y2 - s.y1), 12, 1e-6); assert.equal(s.w, 2);
  near(Math.atan2(s.y2 - s.y1, s.x2 - s.x1), Math.atan2(r.b[1] - r.a[1], r.b[0] - r.a[0]), 1e-6);
});

test("the aircraft points along its heading", () => {
  for (const [h, x, y] of [[0, 0, -1], [90, 1, 0], [180, 0, 1], [270, -1, 0]]) { const [n] = planePoints(50, 50, h, 10); near(n[0], 50 + 10 * x, 1e-6); near(n[1], 50 + 10 * y, 1e-6); }
});

test("the plan: everything of the world that is in view, labels whole and clear of each other and of the buttons, at every step and place", () => {
  const taken = [{ x: 270, y: 0, w: 47, h: 102 }], about = (s, px, mono) => s.length * px * (mono ? 0.6 : 0.5);
  for (const across of ACROSS_NM) for (const [x_m, z_m] of [[0, 0], [900, 900], [9000, -9000], [35000, -29000], [2000, 60000]]) for (const lang of ["ar", "en"]) {
    const o = mapPlan({ world: W, P, w: 317, h: 250, across, ac: { x_m, z_m, hdg_deg: 90 }, pattern: { apt: "XSDR", rwy: "27" }, route: [{ apt: "XSDR" }, { apt: "XNKL" }], lang, taken }), at = `${across} NM at ${x_m},${z_m} ${lang}`;
    const T = o.filter((q) => q.k === "text").map((q) => { const w = about(q.s, q.px, q.mono); return { s: q.s, x: q.x - w / 2, y: q.y - q.px / 2, w, h: q.px }; });
    for (const a of T) { assert.ok(a.s && a.x >= 0 && a.y >= 0 && a.x + a.w <= 317 && a.y + a.h <= 250, `cut: ${a.s} ${at}`); assert.ok(!meet(a, taken[0]), `under the buttons: ${a.s} ${at}`); for (const b of T) if (a !== b) assert.ok(!meet(a, b), `${a.s} on ${b.s}: ${at}`); }
    const plane = o.filter((q) => q.k === "plane"); assert.equal(plane.length, 1); assert.equal(o.indexOf(plane[0]), o.length - 1, "the aircraft over everything");
    assert.ok(o.some((q) => q.k === "bar") && o.some((q) => q.k === "pat") && o.some((q) => q.k === "leg"), at);
  }
  const all = mapPlan({ world: W, P, w: 317, h: 317, across: 96, ac: { x_m: 5000, z_m: 15000, hdg_deg: 0 } }), of = (k) => all.filter((q) => q.k === k).map((q) => q.id);
  assert.deepEqual(of("apt").sort(), W.airports.map((a) => a.ident).sort()); assert.ok(of("nav").includes("XDR") && !of("nav").includes("IXSD"), "the localizer is no place to fly to");
  assert.equal(of("fix").length, 0, "from this far the points would lie on the names"); assert.ok(W.airports.every((a) => all.some((q) => q.k === "text" && q.s === a.ident)), "each airport by its name");
  const r = mapPlan({ world: W, P, w: 317, h: 317, across: 96, ac: { x_m: 5000, z_m: 15000, hdg_deg: 0 }, route: [{ apt: "XSDR" }, { fix: "XNAJM" }] }).filter((q) => q.k === "fix"); assert.deepEqual(r.map((q) => q.id), ["XNAJM"]);
  assert.ok(mapPlan({ world: W, P, w: 317, h: 317, across: 32, ac: { x_m: 5000, z_m: 0, hdg_deg: 0 } }).filter((q) => q.k === "fix").length >= 5);
  const close = mapPlan({ world: W, P, w: 317, h: 250, across: 4, ac: { x_m: 0, z_m: 900, hdg_deg: 90 } }).filter((q) => q.k === "text").map((q) => q.s); assert.ok(["09", "27", "XSDR", W.airports[0].name_ar].every((s) => close.includes(s)), close.join());
});

test("nothing to show yet: the home field, without an aircraft", () => {
  const o = mapPlan({ world: W, P, w: 200, h: 140 }); assert.ok(o.some((q) => q.k === "rwy") && !o.some((q) => q.k === "plane" || q.k === "track" || q.k === "pat" || q.k === "leg"));
});

test("it says what it is, and it is drawn no more than it needs", () => {
  assert.equal(NOTICE, "خريطة اللعبة، ليست للملاحة"); assert.ok(mapHTML.includes(`<p class="fl-map-note">${NOTICE}</p>`));
  assert.ok(DRAW_MS >= 200 && DPR_MAX === 2);
});
