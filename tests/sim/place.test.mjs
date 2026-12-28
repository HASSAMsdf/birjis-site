// site/v2/flight/place.js: the floating card is on the stage, on the side away from the control and never over it
import test from "node:test";
import assert from "node:assert/strict";
import { floatBox, latinParts } from "../../site/v2/flight/place.js";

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

test("latinParts: the Latin names and numbers apart, nothing lost", () => {
  assert.deepEqual(latinParts("المفتاح الرئيسي: البطارية (BAT)"), ["المفتاح الرئيسي: البطارية (", { ltr: "BAT" }, ")"]);
  assert.deepEqual(latinParts("مفتاح الإلكترونيات (AVIONICS BUS 1/BUS 2)").filter((p) => p.ltr), [{ ltr: "AVIONICS BUS 1/BUS 2" }]);
  assert.deepEqual(latinParts("الخانق"), ["الخانق"]);
  assert.equal(latinParts("فرامل الوقوف (PARK BRK) الآن 12%").map((p) => p.ltr ?? p).join(""), "فرامل الوقوف (PARK BRK) الآن 12%");
  assert.deepEqual(latinParts(""), []);
});
