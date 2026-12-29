// site/v2/flight/place.js: the floating card is on the stage, on the side away from the control and never over it; in «طيران» the
// mixture's sheet and the words keep off the runway, the displays and the brakes
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createLayout } from "../../site/v2/flight/layout.js";
import { flyFrame, flyGeom, handZones } from "../../site/v2/flight/flyframe.js";
import { besideStand, heldWords, floatBox, stripRoom, sheetRoom, footSpot, latinParts } from "../../site/v2/flight/place.js";

const J = (p) => JSON.parse(fs.readFileSync(fileURLToPath(new URL("../../" + p, import.meta.url)), "utf8"));
const geom = flyGeom(createLayout(makeParams(J("data/c172s-training-values.json")), J("data/cockpit-controls.json"), { variant: "2023+" }));
// the stages inside the app with the drawer closed (flyframe.test.mjs APP): 390x844, 390x664, 375x667, 360x640, 375x553, 360x568, 667x375, 740x360, 844x390,
// 820x1180, 1180x820, 1440x900; the page alone is higher
const FLY = [[390, 646], [390, 466], [375, 469], [360, 442], [375, 355], [360, 370], [344, 442], [667, 324], [740, 309], [844, 339], [820, 1003], [1180, 643], [1440, 743], [390, 785], [360, 533]];

const STAGES = [[390, 560], [390, 740], [360, 540], [844, 338], [740, 306], [1180, 716], [1440, 796], [885, 716]];
const over = (a, b) => a.x < b.x + b.w - 1e-9 && b.x < a.x + a.w - 1e-9 && a.y < b.y + b.h - 1e-9 && b.y < a.y + a.h - 1e-9;

test("a control anywhere on any stage: the card's room is on the stage, big enough to read, and never over the control", () => {
  for (const [w, h] of STAGES) for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) {
    const rect = { x: (i / 12) * (w - 56), y: (j / 12) * (h - 56), w: 56, h: 56 };
    const b = floatBox({ w, h, rect }), at = `${w}x${h} control at ${Math.round(rect.x)},${Math.round(rect.y)}: ${JSON.stringify(b)}`;
    assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= w + 1e-9 && b.y + b.h <= h + 1e-9, "on the stage " + at);
    assert.ok(b.w >= 160 && b.h >= 130, "big enough " + at);
    assert.ok(!over(b, rect), "over the control " + at);
    if (w > h) assert.equal(b.side, rect.x + 28 < w / 2 ? "right" : "left", at);
    else assert.equal(b.side, rect.y + 28 < h / 2 ? "below" : "above", at);
  }
});

test("a display of the panel: beside it where there is room, over its far edge only when it fills the stage", () => {
  const b = floatBox({ w: 1440, h: 796, rect: { x: 300, y: 200, w: 520, h: 390 } });
  assert.ok(b.side === "right" && b.x >= 828);
  const f = floatBox({ w: 390, h: 560, rect: { x: 0, y: 20, w: 390, h: 520 } });
  assert.ok(f.w > 300 && f.h > 200 && f.h <= 280, JSON.stringify(f));
});

test("no control (a sheet of the flight controls): on the stage, at its start side", () => {
  const l = floatBox({ w: 1180, h: 716 }), u = floatBox({ w: 390, h: 560 });
  assert.equal(l.side, "right"); assert.equal(u.side, "above");
});

test("the mixture's sheet in flight: on the stage, under the windshield, never on a display, the brakes, the rudder or the yoke; the levers are its last resort", () => {
  for (const [w, h] of FLY) for (const hand of ["right", "left"]) {
    const f = flyFrame({ w, h, top: 0, lens: true, geom }), z = handZones(f, hand), b = sheetRoom(f, z), n = `${w}x${h} ${hand} ${JSON.stringify(b)}`;
    assert.ok(b.ok && b.w >= 130 && b.h >= 94, "big enough " + n);   // two rows of 44 px keys with their gap, padding and border (flight.css "snug")
    assert.ok(b.x >= 0 && b.x + b.w <= w && b.y >= f.glare && b.y + b.h <= h, "under the windshield, on the stage " + n);
    for (const k of ["pfd", "mfd"]) assert.ok(!over(b, f[k]), `on the ${k} ${n}`);
    const on = Object.keys(z).filter((k) => over(b, z[k]));
    for (const k of ["yoke", "rudder", "brakeL", "brakes", "brakeR"]) assert.ok(!on.includes(k), `on ${k} ${n}`);
    if (!f.tight) assert.deepEqual(on, [], "on a control " + n);
    assert.match(b.room, /^(row|col|stack)( lean)?( snug)?$/); if (f.cls !== "upright") assert.match(b.room, /^row/, n);
  }
});

test("the words' strip in flight: between the windshield and the displays, clear of the controls, wide enough to read", () => {
  for (const [w, h] of FLY) for (const hand of ["right", "left"]) {
    const f = flyFrame({ w, h, top: 0, lens: true, geom }), z = handZones(f, hand), s = stripRoom(f, z), n = `${w}x${h} ${hand} ${JSON.stringify(s)}`;
    assert.ok(s.w >= 170 && s.h >= 80 && s.y >= f.glare && s.x >= 0 && s.x + s.w <= w, n);
    for (const b of [f.pfd, f.mfd, ...Object.values(z)]) assert.ok(!over(s, b), n);
  }
  const f = flyFrame({ w: 1180, h: 643, top: 0, lens: true, geom });
  assert.equal(stripRoom(f).w, 1180, "the whole width with the controls hidden");
});

test("play, the flight over the whole screen: the mixture's sheet and the words' strip keep off the same things, with a notch too, both sides and all sizes", () => {
  const over1 = (a, b) => over({ x: a.x + 0.5, y: a.y + 0.5, w: a.w - 1, h: a.h - 1 }, b);   // the boxes are rounded to whole px, the strip is not
  for (const [w, h] of [[844, 390], [932, 430], [740, 360], [667, 375], [1180, 820], [1024, 768], [1440, 900], [1280, 720], [1920, 1080], [820, 1180], [500, 800]]) for (const edge of [{}, { r: 47, b: 34, l: 47 }]) for (const yokeSide of ["left", "right"]) for (const size of ["small", "normal", "large"]) {
    const f = flyFrame({ w, h, play: true, edge, yokeSide, size, lens: true, geom }), z = handZones(f, yokeSide, size), b = sheetRoom(f, z), s = stripRoom(f, z), n = `${w}x${h} ${edge.l || 0} ${yokeSide} ${size}`;
    assert.ok(b.ok && b.w >= 130 && b.h >= 94 && b.x >= 0 && b.x + b.w <= w && b.y >= f.glare && b.y + b.h <= h, `the sheet: big enough, under the windshield ${n} ${JSON.stringify(b)}`);
    for (const k of ["pfd", "mfd"]) assert.ok(!over1(b, f[k]), `the sheet on the ${k} ${n} ${JSON.stringify(b)}`);
    for (const k of ["yoke", "rudder", "brakeL", "brakes", "brakeR"]) assert.ok(!over1(b, z[k]), `the sheet on ${k} ${n} ${JSON.stringify([b, z[k]])}`);
    assert.ok(s.w >= 170 && s.h >= 60 && s.x >= 0 && s.x + s.w <= w, `the words' strip ${n} ${JSON.stringify(s)}`);
    for (const q of [f.pfd, f.mfd, ...Object.values(z)]) assert.ok(!over1(s, q), `the words' strip ${n}`);
  }
});

test("latinParts: the Latin names and numbers apart, nothing lost", () => {
  assert.deepEqual(latinParts("المفتاح الرئيسي: البطارية (BAT)"), ["المفتاح الرئيسي: البطارية (", { ltr: "BAT" }, ")"]);
  assert.deepEqual(latinParts("مفتاح الإلكترونيات (AVIONICS BUS 1/BUS 2)").filter((p) => p.ltr), [{ ltr: "AVIONICS BUS 1/BUS 2" }]);
  assert.deepEqual(latinParts("الخانق"), ["الخانق"]);
  assert.equal(latinParts("فرامل الوقوف (PARK BRK) الآن 12%").map((p) => p.ltr ?? p).join(""), "فرامل الوقوف (PARK BRK) الآن 12%");
  assert.deepEqual(latinParts(""), []);
});

test("on a phone on its side the short words stand beside the compass and the angle of attack indicator; the long ones take the strip", () => {
  const s = { x: 184, y: 0, w: 476, h: 90 }, b = { x: 411, y: 60, w: 91, h: 70 };   // 844 x 338: 227 px left of them, 158 right
  const short = besideStand(s, b, 150), long = besideStand(s, b);
  assert.ok(short.x + short.w <= b.x || short.x >= b.x + b.w, `clear of them: ${JSON.stringify(short)}`); assert.ok(short.w >= 150);
  assert.deepEqual([long.x, long.w], [s.x, s.w], "too narrow to read a sentence in: the whole strip");
});

test("the way back to the seat stands where it covers the least of what was enlarged", () => {
  const B = { w: 844, h: 337, bw: 126, bh: 44 }, box = (dx) => ({ x: (844 - 126) / 2 + dx, y: 337 - 8 - 44, w: 126, h: 44 });
  assert.equal(footSpot({ ...B }), 0, "nothing there: the middle");
  assert.equal(footSpot({ ...B, rects: [{ x: 20, y: 20, w: 60, h: 60 }] }), 0, "nothing under it: the middle");
  const knob = { x: 430, y: 270, w: 70, h: 70 }, d = footSpot({ ...B, rects: [knob] });
  assert.ok(d !== 0 && !over(box(d), knob), `off the mixture's knob: ${d}`);
  const row = [120, 210, 300, 390, 480].map((x) => ({ x, y: 280, w: 60, h: 50 })), e = footSpot({ ...B, rects: row });
  assert.ok(row.every((r) => !over(box(e), r)), `the free end of a row: ${e}`);
  for (const x of [d, e]) assert.ok(box(x).x >= 8 && box(x).x + 126 <= 836, "on the stage");
});

test("held: the hint's card stands beside the compass and the indicator where the stage has the room, as near the middle as they let it", () => {
  const card = 460, at = (w, q) => [q.a, w - q.b];
  // a wide stage, the two right of the middle (1280x800 from the seat), then left of it (the drawer open pushes nothing over)
  const r = heldWords(1280, { x: 807, w: 119 }), L = at(1280, r);
  assert.ok(L[1] <= 807 - 8 + 1e-6 && Math.abs(L[1] - L[0] - card) < 1e-6 && L[0] > 0, JSON.stringify(L));
  const l = at(1280, heldWords(1280, { x: 420, w: 119 }));
  assert.ok(l[0] >= 539 + 8 - 1e-6 && Math.abs(l[1] - l[0] - card) < 1e-6 && l[1] < 1280, JSON.stringify(l));
  // clear of the middle already, no room on either side (an upright phone), nothing shown: as it was
  assert.equal(heldWords(1280, { x: 1000, w: 119 }), null);
  assert.equal(heldWords(390, { x: 313, w: 77 }), null);
  assert.equal(heldWords(1280, null), null);
});
