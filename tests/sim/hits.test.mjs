// node --test tests/sim/ : the pure target planner of site/v2/flight/hits.js (planTargets). No DOM: the buttons themselves are
// checked in the browser suites.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { planTargets, conflict, grow, MIN_TARGET } from "../../site/v2/flight/hits.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const CONTROLS = JSON.parse(fs.readFileSync(ROOT + "data/cockpit-controls.json", "utf8"));
const ROWS = CONTROLS.controls;
const byId = new Map(ROWS.map((c) => [c.id, c]));

// the panel drawn flat at s CSS px per panel unit (a stand-in for cockpit.screenRects at a straight-on camera)
const rectOf = (c, s) => ({ id: c.id, x: (c.at[0] - c.at[2] / 2) * s, y: (c.at[1] - c.at[3] / 2) * s, w: c.at[2] * s, h: c.at[3] * s, visible: true });
const panel = (s, variant = "2017-2022") => ROWS.filter((c) => Array.isArray(c.at) && (!c.variant || c.variant === variant)).map((c) => rectOf(c, s));
const ctl = (id, group, type = "momentary") => ({ id, group, type, name_ar: id });

test("a small element grows to min x min around its centre; a big one keeps its size", () => {
  const [a, b] = planTargets([{ id: "a", x: 100, y: 100, w: 10, h: 20, visible: true }, { id: "b", x: 400, y: 100, w: 120, h: 90, visible: true }], [ctl("a"), ctl("b")]);
  const small = [a, b].find((t) => t.ids[0] === "a"), big = [a, b].find((t) => t.ids[0] === "b");
  assert.equal(small.kind, "one");
  assert.equal(small.w, MIN_TARGET);
  assert.equal(small.h, MIN_TARGET);
  assert.equal(small.x + small.w / 2, 105);
  assert.equal(small.y + small.h / 2, 110);
  assert.deepEqual([big.x, big.y, big.w, big.h], [400, 100, 120, 90]);
  assert.deepEqual(grow({ x: 0, y: 0, w: 4, h: 4 }, 60), { x: -28, y: -28, w: 60, h: 60 });
});

test("hidden and offscreen elements get no target; a partly visible one is moved inside the view", () => {
  const rects = [
    { id: "hid", x: 10, y: 10, w: 30, h: 30, visible: false },
    { id: "off", x: 2000, y: 10, w: 30, h: 30, visible: true },
    { id: "edge", x: -10, y: 200, w: 20, h: 20, visible: true },
    { id: "nan", x: NaN, y: 0, w: 5, h: 5, visible: true },
  ];
  const t = planTargets(rects, [ctl("hid"), ctl("off"), ctl("edge"), ctl("nan")], 44, { w: 1000, h: 600 });
  assert.deepEqual(t.map((x) => x.ids[0]), ["edge"]);
  assert.equal(t[0].x, 0);
  assert.equal(t[0].w, 44);
});

test("group members that crowd merge into ONE group target covering them", () => {
  const rows = [ctl("k1", "g"), ctl("k2", "g"), ctl("k3", "g")];
  const rects = [0, 20, 40].map((x, i) => ({ id: "k" + (i + 1), x: 100 + x, y: 100, w: 16, h: 16, visible: true }));
  const t = planTargets(rects, rows);
  assert.equal(t.length, 1);
  assert.equal(t[0].kind, "group");
  assert.equal(t[0].group, "g");
  assert.equal(t[0].whole, true);
  assert.deepEqual(t[0].ids, ["k1", "k2", "k3"]);
  for (const r of rects) assert.ok(t[0].x <= r.x && t[0].x + t[0].w >= r.x + r.w, "covers every member");
});

test("group members far enough apart keep their own targets", () => {
  const rows = [ctl("k1", "g"), ctl("k2", "g")];
  const t = planTargets([{ id: "k1", x: 0, y: 0, w: 30, h: 30, visible: true }, { id: "k2", x: 100, y: 0, w: 30, h: 30, visible: true }], rows);
  assert.deepEqual(t.map((x) => x.kind), ["one", "one"]);
});

test("merging is repeated: a merged target that now reaches a third member takes it too, and only that cluster", () => {
  const rows = ["a", "b", "c", "far"].map((id) => ctl(id, "g"));
  // a and b overlap; c touches neither a nor b, only a corner of their union; far stays alone
  const rects = [{ id: "a", x: 95, y: 95, w: 10, h: 10 }, { id: "b", x: 135, y: 125, w: 10, h: 10 }, { id: "c", x: 165, y: 55, w: 10, h: 10 }, { id: "far", x: 600, y: 100, w: 10, h: 10 }].map((r) => ({ ...r, visible: true }));
  const box = (id) => grow(rects.find((r) => r.id === id));
  assert.ok(conflict(box("a"), box("b")) && !conflict(box("a"), box("c")) && !conflict(box("b"), box("c")), "the setup is a chain");
  const t = planTargets(rects, rows);
  const g = t.find((x) => x.kind === "group");
  assert.deepEqual(g.ids, ["a", "b", "c"]);
  assert.equal(g.whole, false);
  assert.ok(t.some((x) => x.kind === "one" && x.ids[0] === "far"));
});

test("elements of different groups, or without a group, are never merged; the smaller one stacks above", () => {
  const rows = [ctl("x", "g1"), ctl("y", "g2"), { id: "disp", type: "display", name_ar: "d" }, { id: "knob", type: "knob", name_ar: "k" }];
  const rects = [
    { id: "x", x: 0, y: 0, w: 20, h: 20, visible: true }, { id: "y", x: 10, y: 0, w: 20, h: 20, visible: true },
    { id: "disp", x: 200, y: 200, w: 300, h: 300, visible: true }, { id: "knob", x: 300, y: 300, w: 10, h: 10, visible: true },
  ];
  const t = planTargets(rects, rows);
  assert.equal(t.length, 4);
  assert.ok(t.every((x) => x.kind === "one"));
  const z = Object.fromEntries(t.map((x) => [x.ids[0], x.z]));
  assert.ok(z.knob > z.disp, "the knob is above the display it sits on");
  assert.deepEqual(t.map((x) => x.z), [0, 1, 2, 3]);
});

test("a custom minimum is respected", () => {
  const t = planTargets([{ id: "a", x: 0, y: 0, w: 5, h: 5, visible: true }], [ctl("a")], 60);
  assert.equal(t[0].w, 60);
  assert.equal(t[0].h, 60);
});

test("ids unknown to the controls still get a target (no group)", () => {
  const t = planTargets([{ id: "zz", x: 0, y: 0, w: 50, h: 50, visible: true }], ROWS);
  assert.equal(t.length, 1);
  assert.equal(t[0].kind, "one");
});

test("real panel: the PFD softkeys are one group target on a small screen and twelve keys on a big one", () => {
  const keys = ROWS.filter((c) => c.group === "softkeys");
  assert.equal(keys.length, 12);
  const small = planTargets(keys.map((c) => rectOf(c, 0.5)), CONTROLS);
  assert.equal(small.length, 1);
  assert.equal(small[0].kind, "group");
  assert.equal(small[0].group, "softkeys");
  assert.equal(small[0].ids.length, 12);
  const big = planTargets(keys.map((c) => rectOf(c, 2.5)), CONTROLS);
  assert.equal(big.length, 12);
  assert.ok(big.every((t) => t.kind === "one" && t.w >= 44 && t.h >= 44));
});

test("real panel: a concentric pair (COM outer and inner knob) is always one group target", () => {
  const ids = ["com_outer", "com_inner"];
  for (const s of [0.5, 1, 2.5, 4]) {
    const t = planTargets(ids.map((id) => rectOf(byId.get(id), s)), CONTROLS);
    assert.equal(t.length, 1, `scale ${s}`);
    assert.deepEqual(t[0].ids, ids);
  }
});

test("real panel at several scales: every target >= 44 px, every element once, groups pure, no two targets of a group in conflict", () => {
  for (const variant of ["2017-2022", "2023+"]) {
    for (const s of [0.25, 0.4, 0.6, 1, 1.6, 2.5]) {
      const rects = panel(s, variant), view = { w: 1600 * s, h: 900 * s };
      const t = planTargets(rects, CONTROLS, 44, view);
      const seen = t.flatMap((x) => x.ids);
      assert.equal(seen.length, new Set(seen).size, `${variant} ${s}: an element in two targets`);
      assert.deepEqual([...seen].sort(), rects.map((r) => r.id).sort(), `${variant} ${s}: every visible element has a target`);
      for (const x of t) {
        assert.ok(x.w >= 44 - 1e-9 && x.h >= 44 - 1e-9, `${variant} ${s}: ${x.ids} is ${x.w}x${x.h}`);
        assert.ok(x.x >= -1e-9 && x.y >= -1e-9 && x.x + x.w <= view.w + 1e-9 && x.y + x.h <= view.h + 1e-9, `${variant} ${s}: ${x.ids} leaves the view`);
        if (x.kind === "group") assert.ok(x.ids.every((id) => byId.get(id).group === x.group), `${variant} ${s}: mixed group ${x.ids}`);
        else assert.equal(x.ids.length, 1);
      }
      const byGroup = {};
      for (const x of t) { const g = byId.get(x.ids[0]).group; if (g) (byGroup[g] ||= []).push(x); }
      for (const [g, list] of Object.entries(byGroup))
        for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) assert.ok(!conflict(list[i], list[j], 44), `${variant} ${s}: ${g} targets still crowd`);
    }
  }
});
