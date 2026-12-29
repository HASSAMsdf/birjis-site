// node --test tests/sim/ : the pure target planner of site/v2/flight/hits.js (planTargets). No DOM but for the last test, which
// gives createHits a stand-in of the few DOM calls it makes: the buttons themselves are checked in the browser suites.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { planTargets, conflict, grow, reaches, fingerOf, distToBox, targetLabel, MIN_TARGET, nearestFirst, NEAR_CAP, CLEAR_MIN, holdsSquare, createHits, spread } from "../../site/v2/flight/hits.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const CONTROLS = JSON.parse(fs.readFileSync(ROOT + "data/cockpit-controls.json", "utf8"));
const ROWS = CONTROLS.controls;
const byId = new Map(ROWS.map((c) => [c.id, c]));

// the panel drawn flat at s CSS px per panel unit (a stand-in for cockpit.screenRects at a straight-on camera)
// the sheet: the panel as wide as the cabin and the pedestal under it (u from -160 to 1720, v from 0 to 1620; before the layout of the
// manual's Figure 7-2 the panel was 1600 x 900 with every control right of u 0)
const U0 = -160, SHEET = [1880, 1620];
const rectOf = (c, s) => ({ id: c.id, x: (c.at[0] - c.at[2] / 2 - U0) * s, y: (c.at[1] - c.at[3] / 2) * s, w: c.at[2] * s, h: c.at[3] * s, visible: true });
const panel = (s, variant = "2017-2022") => ROWS.filter((c) => Array.isArray(c.at) && (!c.variant || c.variant === variant)).map((c) => rectOf(c, s));
const ctl = (id, group, type = "momentary") => ({ id, group, type, name_ar: id });

test("a zoom's keys that lie turned: two far enough apart share the space between them, each its own button; closer ones stay one", () => {
  const keys = [{ id: "a", x: 118, y: 125, w: 86, h: 72, visible: true }, { id: "b", x: 194, y: 154, w: 78, h: 70, visible: true }, { id: "c", x: 82, y: 185, w: 98, h: 126, visible: true }, { id: "d", x: 152, y: 200, w: 100, h: 130, visible: true }, { id: "e", x: 108, y: 306, w: 74, h: 56, visible: true }];
  const rows = keys.map((k) => ctl(k.id, "wheel")), view = { w: 360, h: 390 }, mid = (k) => [k.x + k.w / 2, k.y + k.h / 2];
  assert.equal(planTargets(keys, rows, 44, view).length, 1, "their upright boxes overlap: one button for all");
  const before = JSON.stringify(keys), t = planTargets(spread(keys), rows, 44, view); assert.equal(JSON.stringify(keys), before, "the rects given stay as they were");
  assert.deepEqual(t.map((x) => x.ids.join()).sort(), ["a", "b", "c", "d", "e"]);
  for (const x of t) {
    const [px, py] = mid(keys.find((k) => k.id === x.ids[0])); assert.ok(x.w >= 44 && x.h >= 44, `${x.ids} ${x.w}x${x.h}`);
    assert.ok(px - x.x >= 21.9 && x.x + x.w - px >= 21.9 && py - x.y >= 21.9 && x.y + x.h - py >= 21.9, `${x.ids}: a finger's room round its middle`);
    for (const y of t) if (y !== x) assert.ok(!(x.x < y.x + y.w - 1e-6 && y.x < x.x + x.w - 1e-6 && x.y < y.y + y.h - 1e-6 && y.y < x.y + x.h - 1e-6), `${x.ids} over ${y.ids}`);
  }
  // the left wheel's keys as measured on a 360 px phone, and the same moved by fractions of a pixel
  const real = [["a", 24, 266, 161, 192], ["b", 132, 302, 157, 195], ["c", 201, 217, 123, 105], ["d", 69, 446, 112, 97], ["e", 85, 178, 130, 107]];
  for (let q = 0; q < 50; q++) assert.equal(planTargets(spread(real.map(([id, x, y, w, h], i) => ({ id, x: x + q * 0.137 + i / 7, y: y + q * 0.0713 + i / 3, w, h, visible: true }))), rows, 44, { w: 360, h: 741 }).length, 5, `step ${q}`);
  const tight = [{ id: "a", x: 0, y: 0, w: 60, h: 60, visible: true }, { id: "b", x: 40, y: 0, w: 60, h: 60, visible: true }];
  assert.deepEqual(spread(tight).map((r) => [r.x, r.w]), [[0, 60], [40, 60]], "centres 40 px apart: as they were"); assert.equal(planTargets(spread(tight), rows).length, 1);
});
const centreOf = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
const inBox = (t, p) => p.x >= t.x && p.x <= t.x + t.w && p.y >= t.y && p.y <= t.y + t.h;
// what a tap at point p reaches: the target of the topmost box (each box is a button with its own z) that holds it, as
// elementFromPoint would
const topAt = (plan, p) => { let best = null; for (const t of plan) for (const b of t.boxes) if (inBox(b, p) && (!best || b.z > best.z)) best = { z: b.z, t }; return best && best.t; };

const flat = (C, s, variant) => C.controls.filter((c) => Array.isArray(c.at) && (!c.variant || c.variant === variant)).map((c) => rectOf(c, s));

// The rules every plan keeps (docs/flight-decisions.md ق6, the review of step 3 and the review of the near groups): every element has
// ONE home target; one box per target, at least min x min and inside the view; designated groups stay pure, a mix is an ad hoc
// "near" group; a near target lists only what it reaches (no chain: each listed element's centre is within the fingertip of its
// box) and only elements whose home sits below it; and a tap at the centre of every element, or anywhere within the fingertip of
// it, reaches a target that lists it, never only a neighbour's. And no target is a sliver (the review of B5, ق58): the part of its
// box that no box above it covers holds a CLEAR_MIN x CLEAR_MIN square.
function checkPlan(tag, rects, C, plan, view, min = 44) {
  const by = new Map(C.controls.map((c) => [c.id, c]));
  const homes = plan.flatMap((x) => x.home);
  assert.equal(homes.length, new Set(homes).size, `${tag}: an element with two homes`);
  assert.deepEqual([...new Set(homes)].sort(), [...new Set(rects.map((r) => r.id))].sort(), `${tag}: every visible element has a home`);
  const homeOf = new Map(plan.flatMap((x) => x.home.map((id) => [id, x])));
  for (const x of plan) {
    assert.ok(Array.isArray(x.boxes) && x.boxes.length === 1, `${tag}: ${x.ids} has ${x.boxes && x.boxes.length} boxes`);
    const b = x.boxes[0];
    assert.ok(b.w >= min - 1e-9 && b.h >= min - 1e-9, `${tag}: ${x.ids} has a ${b.w}x${b.h} box`);
    assert.ok(b.x >= -1e-9 && b.y >= -1e-9 && b.x + b.w <= view.w + 1e-9 && b.y + b.h <= view.h + 1e-9, `${tag}: ${x.ids} leaves the view`);
    assert.deepEqual(x.ids.slice(0, x.home.length), x.home, `${tag}: ids start with the home`);
    const over = plan.filter((y) => y.z > x.z).map((y) => y.boxes[0]);
    assert.ok(holdsSquare(b, over, Math.min(CLEAR_MIN, min)), `${tag}: ${x.ids.slice(0, 4)} keeps no clear ${CLEAR_MIN} px square under the boxes above it`);
    for (const id of x.ids.slice(x.home.length)) {   // what it lists: local, and only above that element's home
      assert.ok(rects.some((r) => r.id === id && reaches(b, centreOf(r), min)), `${tag}: ${x.home} lists ${id}, which it does not reach`);
      assert.ok(homeOf.get(id).z < x.z, `${tag}: ${x.home} lists ${id} but sits under its home`);
    }
    if (x.kind === "one") { assert.equal(x.ids.length, 1, `${tag}: ${x.ids}`); continue; }
    assert.ok(x.ids.length >= 2, `${tag}: a group of one ${x.ids}`);
    if (x.group === "near") {
      for (const g of x.groups) assert.ok(C.controls.filter((c) => c.group === g && rects.some((r) => r.id === c.id)).every((c) => x.ids.includes(c.id)), `${tag}: near ${x.ids} names ${g} but does not hold it whole`);
    } else assert.ok(x.ids.every((id) => by.get(id).group === x.group), `${tag}: mixed designated group ${x.ids}`);
  }
  const f = fingerOf(min) - 0.5;
  for (const r of rects) {
    const p = centreOf(r);
    for (let k = -1; k < 16; k++) {   // the centre, then a ring just inside the fingertip
      const q = k < 0 ? p : { x: p.x + f * Math.cos((k * Math.PI) / 8), y: p.y + f * Math.sin((k * Math.PI) / 8) };
      if (q.x < 0 || q.y < 0 || q.x > view.w || q.y > view.h) continue;
      const t = topAt(plan, q);
      assert.ok(t && t.ids.includes(r.id), `${tag}: a tap ${k < 0 ? "at the centre" : "within the fingertip"} of ${r.id} reaches ${t ? t.ids.slice(0, 4) : "nothing"}`);
    }
  }
}
// a box 1e-6 smaller on each side (two boxes that only touch, up to rounding, do not crowd)
const shrink = (b) => ({ x: b.x + 1e-6, y: b.y + 1e-6, w: b.w - 2e-6, h: b.h - 2e-6 });
// the biggest list a target holds
const widest = (plan) => Math.max(...plan.map((x) => x.ids.length));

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

test("elements of different groups that crowd: the upper box lists the one under it (an ad hoc \"near\" group); a knob on a big display stays its own target above it", () => {
  const rows = [ctl("x", "g1"), ctl("y", "g2"), { id: "disp", type: "display", name_ar: "d" }, { id: "knob", type: "knob", name_ar: "k" }];
  // centres 28 px apart: the boxes reach each other's centre, and the lower one keeps 28 px of its own
  const rects = [
    { id: "x", x: 100, y: 0, w: 20, h: 20, visible: true }, { id: "y", x: 128, y: 0, w: 20, h: 20, visible: true },
    { id: "disp", x: 200, y: 200, w: 300, h: 300, visible: true }, { id: "knob", x: 300, y: 300, w: 10, h: 10, visible: true },
  ];
  const t = planTargets(rects, rows, 44, { w: 1000, h: 1000 });
  assert.equal(t.length, 4);
  const near = t.filter((x) => x.group === "near");
  assert.equal(near.length, 1);
  assert.deepEqual(near[0].ids, ["y", "x"], "its own element first, then what it lists");
  assert.deepEqual(near[0].home, ["y"]);
  assert.equal(near[0].kind, "group");
  assert.equal(near[0].whole, false);
  assert.deepEqual(near[0].groups, []);
  const z = Object.fromEntries(t.filter((x) => x.kind === "one").map((x) => [x.ids[0], x.z]));
  assert.ok(z.knob > z.disp, "the knob is above the display it sits on");
  assert.ok(near[0].z > z.x, "the listing box is above the home it lists");
  assert.deepEqual(t.map((x) => x.z).sort((a, b) => a - b), [0, 1, 2, 3], "one z per box");
  checkPlan("mixed", rects, { controls: rows }, t, { w: 1000, h: 1000 });
  // centres 10 px apart (the review of B5, ق58): the lower box would keep a 10 px sliver, so the two share one target, both its home
  const r2 = [{ id: "x", x: 100, y: 0, w: 20, h: 20, visible: true }, { id: "y", x: 110, y: 0, w: 20, h: 20, visible: true }];
  const t2 = planTargets(r2, rows, 44, { w: 1000, h: 1000 });
  assert.deepEqual(t2.map((x) => [x.kind, x.group, [...x.home].sort()]), [["group", "near", ["x", "y"]]]);
  assert.equal(planTargets(r2, rows, 44, { w: 1000, h: 1000 }, 0).length, 2, "without the fold (clear 0): the old plan, a box under a box");
  checkPlan("sliver", r2, { controls: rows }, t2, { w: 1000, h: 1000 });
});

test("the reviewer's case: two ungrouped switches side by side (MASTER ALT and BAT): when they crowd one keeps its own button and the other lists both; two buttons when they do not; one shared when the lower would be a sliver", () => {
  const ids = ["master_alt", "master_bat"];
  const rects = ids.map((id) => rectOf(byId.get(id), 1.5)), view = { w: 1280, h: 720 };   // centres 30 px apart (the halves of one split rocker, 20 units: Figure 7-2)
  const small = planTargets(rects, CONTROLS, 44, view);
  assert.equal(small.length, 2);
  const near = small.find((x) => x.group === "near"), one = small.find((x) => x.kind === "one");
  assert.ok(near && one, JSON.stringify(small.map((x) => x.ids)));
  assert.deepEqual([...near.ids].sort(), [...ids].sort());
  assert.equal(targetLabel(near, byId, CONTROLS.groups), near.ids.map((id) => byId.get(id).name_ar).join("، "));
  checkPlan("alt|bat", rects, CONTROLS, small, view);
  // centres 19 px apart: the lower box would keep 19 px, less than CLEAR_MIN, so one target holds both (ق58)
  const tiny = ids.map((id) => rectOf(byId.get(id), 0.95)), shared = planTargets(tiny, CONTROLS, 44, { w: 800, h: 450 });
  assert.deepEqual(shared.map((x) => [x.kind, [...x.home].sort()]), [["group", [...ids].sort()]]);
  checkPlan("alt|bat 0.95", tiny, CONTROLS, shared, { w: 800, h: 450 });
  const big = planTargets(ids.map((id) => rectOf(byId.get(id), 2.5)), CONTROLS);
  assert.deepEqual(big.map((x) => x.kind), ["one", "one"]);
  assert.equal(targetLabel(big[0], byId, CONTROLS.groups), byId.get(big[0].ids[0]).name_ar);
});

test("the fingertip (min/4): neighbours 21 px from each other's centre keep their own buttons; a split rocker 29 px apart shares one", () => {
  // the rects measured at 844x390 (the pedestal view: trim wheel and FUEL SHUTOFF; the switch view: MASTER ALT | BAT, STBY BATT)
  const rows = ["trim", "fuel_shutoff", "master_alt", "master_bat", "stby_batt"].map((id) => ctl(id));
  const ped = [{ id: "trim", x: 320, y: 268, w: 35, h: 99 }, { id: "fuel_shutoff", x: 279, y: 272, w: 33, h: 42 }].map((r) => ({ ...r, visible: true }));
  const a = planTargets(ped, { controls: rows }, 44, { w: 557, h: 390 });
  assert.deepEqual(a.map((t) => [t.kind, t.ids.join()]).sort(), [["one", "fuel_shutoff"], ["one", "trim"]], "the knob's box ends 21 px from the wheel's centre");
  checkPlan("ped", ped, { controls: rows }, a, { w: 557, h: 390 });
  const sw = [{ id: "master_alt", x: 11, y: 130, w: 42, h: 48 }, { id: "master_bat", x: 41, y: 130, w: 40, h: 48 }, { id: "stby_batt", x: 90, y: 128, w: 37, h: 47 }].map((r) => ({ ...r, visible: true }));
  const b = planTargets(sw, { controls: rows }, 44, { w: 557, h: 390 });
  const near = b.filter((t) => t.group === "near");
  assert.equal(near.length, 1);
  assert.deepEqual([...near[0].ids].sort(), ["master_alt", "master_bat"]);
  assert.ok(b.some((t) => t.kind === "one" && t.ids[0] === "stby_batt"), "STBY BATT, 9 px beyond BAT's edge, is not listed");
  checkPlan("sw", sw, { controls: rows }, b, { w: 557, h: 390 });
});

test("a near group that lists a designated group whole is named by that group, the rest by their own names", () => {
  // three tiny keys in a row (one group, merged) and a lone key just under them whose box reaches all three centres
  const rows = [...["k1", "k2", "k3"].map((id) => ctl(id, "keys")), ctl("lone")];
  // (lone's box reaches the three centres and leaves the keys' box 26 px of its own: no fold)
  const rects = [...[100, 110, 120].map((x, i) => ({ id: rows[i].id, x, y: 100, w: 8, h: 8 })), { id: "lone", x: 118, y: 126, w: 8, h: 8 }].map((r) => ({ ...r, visible: true }));
  const t = planTargets(rects, { controls: rows, groups: { keys: "KEYS" } }, 44, { w: 400, h: 300 });
  const near = t.find((x) => x.group === "near");
  assert.ok(near, JSON.stringify(t.map((x) => x.ids)));
  assert.deepEqual(near.home, ["lone"]);
  assert.deepEqual(near.groups, ["keys"]);
  assert.equal(targetLabel(near, new Map(rows.map((c) => [c.id, c])), { keys: "KEYS" }), "KEYS، lone");
  checkPlan("named", rects, { controls: rows }, t, { w: 400, h: 300 });
});

test("reaches: a box takes what it covers or comes within min/4 of (one element's box, a group's box and a display alike)", () => {
  const small = { x: 0, y: 0, w: 44, h: 44 }, big = { x: 0, y: 0, w: 100, h: 100 };
  assert.equal(fingerOf(44), 11);
  assert.ok(reaches(small, { x: 22, y: 22 }));
  assert.ok(reaches(small, { x: 54, y: 22 }), "10 px from its edge: inside the fingertip");
  assert.ok(!reaches(small, { x: 55, y: 22 }), "11 px away");
  assert.ok(!reaches(small, { x: 66, y: 22 }), "a 44 px neighbour side by side (centres 44 apart) is not reached");
  assert.ok(reaches(big, { x: 110, y: 50 }) && !reaches(big, { x: 111, y: 50 }));
  assert.equal(distToBox(small, { x: 47, y: 48 }), 5);
});

test("the review of the near groups: a key whose centre lies 0.7 px outside a designated group's box is never taken by that box", () => {
  // the 360x640 switches view: the PFD's right bezel keys (one group target) and SOFTKEY 12 just under its corner
  const rows = [...["r1", "r2", "r3"].map((id) => ctl(id, "bezel")), ctl("sk", "softkeys"), ctl("sk2", "softkeys")];
  const rects = [{ id: "r1", x: 300, y: 100, w: 10, h: 10 }, { id: "r2", x: 300, y: 115, w: 10, h: 10 }, { id: "r3", x: 300, y: 130, w: 10, h: 10 },
    { id: "sk", x: 285, y: 146.7, w: 8, h: 8 }, { id: "sk2", x: 200, y: 146.7, w: 8, h: 8 }].map((r) => ({ ...r, visible: true }));
  const view = { w: 360, h: 300 }, t = planTargets(rects, { controls: rows }, 44, view);
  const g = t.find((x) => x.group === "bezel");
  assert.ok(g && distToBox(g, centreOf(rects[3])) < fingerOf(44), "the setup: the bezel box comes within the fingertip of the key");
  checkPlan("bezel+key", rects, { controls: rows }, t, view);
});

test("no chains: a long crowded row of ungrouped keys lists each key's neighbours, never the whole row", () => {
  const rows = Array.from({ length: 20 }, (_, i) => ctl(`k${i}`));
  const rects = rows.map((c, i) => ({ id: c.id, x: 20 + 20 * i, y: 100, w: 16, h: 16, visible: true }));
  const view = { w: 500, h: 300 }, t = planTargets(rects, { controls: rows }, 44, view);
  assert.ok(widest(t) <= 3, `the widest target lists ${widest(t)}`);
  // keys 20 px apart: one button per key would leave each a 20 px sliver (ق58), so they pair up, each pair listing one neighbour
  assert.ok(t.every((x) => x.home.length <= 2) && t.length === 10, JSON.stringify(t.map((x) => x.ids)));
  checkPlan("row", rects, { controls: rows }, t, view);
});

test("a slanted row merged into one group target does not swallow the row beside it (the 844x390 switch panel)", () => {
  // eight keys of one group, 20 px apart along a row that rises 3 px per key (a panel seen at an angle), and a row of ungrouped
  // knobs 50 px above the keys under them: the group's box covers the slant and a fingertip round the keys, no more
  const rows = [...Array.from({ length: 8 }, (_, i) => ctl(`k${i}`, "row")), ...[0, 1, 2].map((i) => ctl(`n${i}`))];
  const rects = [...Array.from({ length: 8 }, (_, i) => ({ id: `k${i}`, x: 100 + 20 * i, y: 200 - 3 * i, w: 14, h: 14 })),
    ...[0, 1, 2].map((i) => ({ id: `n${i}`, x: 100 + 60 * i, y: 147 - 9 * i, w: 30, h: 20 }))].map((r) => ({ ...r, visible: true }));
  const t = planTargets(rects, { controls: rows }, 44, { w: 600, h: 400 });
  const g = t.find((x) => x.group === "row");
  assert.ok(g && g.whole && !reaches(g, centreOf(rects[8])), "the row's box (its keys' rects and a fingertip) keeps clear of the first knob");
  assert.ok(!t.some((x) => x.group === "near"), JSON.stringify(t.map((x) => x.ids)));
  assert.deepEqual(t.filter((x) => x.kind === "one").map((x) => x.ids[0]).sort(), ["n0", "n1", "n2"]);
  checkPlan("slant", rects, { controls: rows }, t, { w: 600, h: 400 });
});

test("a big display keeps its own target next to a row of small keys under it; each key keeps its group", () => {
  const ids = ["pfd", ...ROWS.filter((c) => c.group === "softkeys").map((c) => c.id)];
  for (const s of [0.5, 1, 2]) {
    const rects = ids.map((id) => rectOf(byId.get(id), s)), view = { w: SHEET[0] * s, h: SHEET[1] * s };
    const t = planTargets(rects, CONTROLS, 44, view);
    assert.ok(t.some((x) => x.kind === "one" && x.ids[0] === "pfd"), `scale ${s}: the PFD is its own target`);
    assert.ok(!t.some((x) => x.group === "near"), `scale ${s}: nothing mixed`);
    checkPlan(`pfd+softkeys ${s}`, rects, CONTROLS, t, view);
  }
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

test("real panel at several scales: every target >= 44 px and inside the view, every element once, groups pure, a tap at every centre reaches its element", () => {
  for (const variant of ["2017-2022", "2023+"]) {
    for (const s of [0.25, 0.4, 0.6, 0.8, 1, 1.6, 2.5]) {
      const rects = panel(s, variant), view = { w: SHEET[0] * s, h: SHEET[1] * s };
      const t = planTargets(rects, CONTROLS, 44, view);
      checkPlan(`${variant} ${s}`, rects, CONTROLS, t, view);
      // designated groups: two homes of one group never hold members that crowd (those were merged first)
      const rOf = new Map(rects.map((r) => [r.id, r])), homes = {};
      for (const x of t) { const g = byId.get(x.home[0]).group; if (g) (homes[g] ||= []).push(x.home); }
      for (const [g, list] of Object.entries(homes))
        for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++)
          for (const a of list[i]) for (const b of list[j]) assert.ok(!conflict(shrink(grow(rOf.get(a))), shrink(grow(rOf.get(b))), 44 - 1e-6), `${variant} ${s}: ${g}: ${a} and ${b} crowd in two targets`);
    }
  }
});

// The rows phase 3b added to the file (step B1, docs/flight-decisions.md ق31): the MFD's right bezel = the PFD's right bezel at
// x + MFD_DX, twelve MFD softkeys under the MFD, HDG and ALT SEL knobs on the PFD's left bezel, the electric trim's two halves,
// a second PTT and the CWS button on the left wheel, and thirty breakers: three rows left of the wheel's column and three right of it, 38.8
// units apart, one row per bus (IM 172S NAV III Figure 7-2 items 31, 33-38; they stood in one row until the layout of that figure).
test("the rows phase 3b added (MFD bezel and softkeys, PFD HDG/ALT SEL, MET halves, PTT and CWS on the left wheel, 30 breakers) plan with no code change", () => {
  for (const id of ["pfd_hdg", "pfd_alt_sel", "pfd_alt_sel_outer", "met_trim_a", "met_trim_b", "ptt_left", "cws", "afcs_bc", "aud_play"]) assert.ok(byId.has(id), id);
  assert.equal(ROWS.filter((c) => c.group === "mfd_right").length, ROWS.filter((c) => c.group === "pfd_right").length, "the MFD's right bezel is the PFD's");
  for (const c of ROWS.filter((c) => c.group === "mfd_right")) {
    const twin = byId.get(c.twin);
    assert.ok(twin && twin.group === "pfd_right", `${c.id}: twin ${c.twin}`);
    assert.equal(c.at[0] - twin.at[0], ROWS.find((r) => r.id === "mfd_com_vol").at[0] - byId.get("com_vol").at[0], `${c.id}: one shift for the whole bezel`);
    assert.deepEqual(c.at.slice(1), twin.at.slice(1), `${c.id}: same height and size`);
  }
  // where there is room each new key is its own target; where there is not, its designated group takes it
  const keys = ROWS.filter((c) => c.group === "mfd_softkeys");
  assert.equal(keys.length, 12);
  const big = planTargets(keys.map((c) => rectOf(c, 2.5)), CONTROLS), small = planTargets(keys.map((c) => rectOf(c, 0.5)), CONTROLS);
  assert.equal(big.length, 12);
  assert.deepEqual(small.map((x) => [x.kind, x.group, x.ids.length]), [["group", "mfd_softkeys", 12]]);
  const cbs = ROWS.filter((c) => c.group === "breakers");
  assert.equal(cbs.length, 30);
  for (const b of CONTROLS.cb_rows) assert.equal(new Set(cbs.filter((c) => c.id.startsWith(`cb_${b.bus}_`)).map((c) => c.at[1])).size, 1, `${b.label}: one row`);
  assert.equal(new Set(cbs.map((c) => c.at[1])).size, 6, "three rows on each side of the wheel's column");
  assert.equal(planTargets(cbs.map((c) => rectOf(c, 1.2)), CONTROLS).length, 30, "38.8 units apart at 1.2 px/unit: 46 px, one target each");
  assert.deepEqual(planTargets(cbs.map((c) => rectOf(c, 1)), CONTROLS).map((x) => x.ids.length).sort(), [1, 2, 3, 6, 6, 6, 6], "38.8 px apart in rows 50 px apart: one target per bus, and ADF DME alone beyond its row's plug");
  assert.deepEqual(planTargets(cbs.map((c) => rectOf(c, 0.5)), CONTROLS).map((x) => [x.group, x.whole]), [["breakers", true]], "19 px apart: one breakers target");
  // the keys on the left wheel: at 1 px per unit one wheel target, at 1.6 the MET halves (18 apart) are one group target and the PTT
  // and CWS beside them their own; at 2.5 each is its own
  const wheel = (s) => planTargets(["met_trim_a", "met_trim_b", "ptt_left", "cws"].map((id) => rectOf(byId.get(id), s)), CONTROLS).map((x) => x.ids.join(",")).sort();
  assert.deepEqual(wheel(1), ["met_trim_a,met_trim_b,ptt_left,cws"]);
  assert.deepEqual(wheel(1.6), ["cws", "met_trim_a,met_trim_b", "ptt_left"]);
  assert.deepEqual(wheel(2.5), ["cws", "met_trim_a", "met_trim_b", "ptt_left"]);
});

test("the planner stays fast on the whole file (well under a frame budget)", () => {
  const rects = flat(CONTROLS, 0.6, "2023+"), view = { w: 960, h: 540 };
  planTargets(rects, CONTROLS, 44, view);
  const t0 = performance.now();
  for (let i = 0; i < 10; i++) planTargets(rects, CONTROLS, 44, view);
  const ms = (performance.now() - t0) / 10;
  assert.ok(ms < 50, `${ms.toFixed(1)} ms per plan`);
});

// decision ق53: an ad hoc cluster's sheet lists the elements nearest the finger, at most NEAR_CAP of them
test("nearestFirst: at most NEAR_CAP, nearest the point first, ties and elements with no rect in their order", () => {
  assert.equal(NEAR_CAP, 8);
  const ids = ["a", "b", "c", "d"], R = [
    { id: "a", x: 0, y: 0, w: 10, h: 10, visible: true }, { id: "b", x: 100, y: 0, w: 10, h: 10, visible: true },
    { id: "c", x: 50, y: 0, w: 10, h: 10, visible: true }, { id: "c", x: 300, y: 0, w: 10, h: 10, visible: true },
    { id: "a", x: 104, y: 0, w: 2, h: 2, visible: false },   // a hidden copy does not count
  ];
  assert.deepEqual(nearestFirst(ids, R, { x: 105, y: 5 }), { shown: ["b", "c", "a", "d"], more: 0 });
  assert.deepEqual(nearestFirst(ids, R, { x: 105, y: 5 }, 2), { shown: ["b", "c"], more: 2 });
  assert.deepEqual(nearestFirst(ids, R, null, 3), { shown: ["a", "b", "c"], more: 1 }, "no point (a key, not a tap): the order of the target");
});

test("real panel: a tap at the centre of any element of an ad hoc cluster lists it in that cluster's sheet (two taps to any element)", () => {
  let big = 0;
  for (const variant of ["2017-2022", "2023+"]) {
    for (const s of [0.25, 0.4, 0.6]) {   // the scales the plan test above checks
      const rects = panel(s, variant), view = { w: SHEET[0] * s, h: SHEET[1] * s };
      const plan = planTargets(rects, CONTROLS, 44, view);
      for (const r of rects) {
        const p = centreOf(r), t = topAt(plan, p);
        if (!t || t.group !== "near") continue;
        big = Math.max(big, t.ids.length);
        const { shown } = nearestFirst(t.ids, rects, p);
        assert.ok(shown.length <= NEAR_CAP && shown.includes(r.id), `${variant} ${s}: a tap at ${r.id}'s centre opens ${shown} (of ${t.ids.length})`);
      }
    }
  }
  assert.ok(big > NEAR_CAP, `some cluster is bigger than the cap here (${big}), so the cap is exercised`);
});

// the review of B5 (decision ق58): some own buttons were almost or wholly under a neighbour's button (SOFTKEY 12 at 360x800: 0 % of it
// left). A box whose clear part (under no box above it) holds no CLEAR_MIN square joins the box above that covers most of it.
test("no target is a sliver: every box keeps a clear CLEAR_MIN square on the real panel; without the fold some did not", () => {
  assert.equal(CLEAR_MIN, 24);
  let before = 0, folded = 0;
  const lacks = (plan) => plan.filter((x) => !holdsSquare(x.boxes[0], plan.filter((y) => y.z > x.z).map((y) => y.boxes[0]), CLEAR_MIN));
  for (const variant of ["2017-2022", "2023+"]) {
    for (const s of [0.25, 0.4, 0.6, 0.8, 1, 1.6, 2.5]) {
      const rects = panel(s, variant), view = { w: SHEET[0] * s, h: SHEET[1] * s };
      const old = planTargets(rects, CONTROLS, 44, view, 0), plan = planTargets(rects, CONTROLS, 44, view);
      before += lacks(old).length;
      folded += old.length - plan.length;
      assert.deepEqual(lacks(plan).map((x) => x.ids.slice(0, 4)), [], `${variant} ${s}`);
      // what a fold costs: an element that had a clear own button of its own keeps one (only slivers fold)
      const ownOld = old.filter((x) => x.kind === "one" && !lacks(old).includes(x)).map((x) => x.ids[0]);
      const ownNew = new Set(plan.filter((x) => x.kind === "one").map((x) => x.ids[0]));
      const lost = ownOld.filter((id) => !ownNew.has(id));
      assert.ok(lost.length <= Math.ceil(ownOld.length * 0.1), `${variant} ${s}: ${lost.length} of ${ownOld.length} clear own buttons lost: ${lost.slice(0, 8)}`);
    }
  }
  assert.ok(before > 0 && folded > 0, `the old plan left ${before} slivers here (the test sees the case), ${folded} boxes folded`);
});

test("holdsSquare: a free square slides to the edges of the boxes over it", () => {
  const a = { x: 0, y: 0, w: 44, h: 44 };
  assert.ok(holdsSquare(a, [], 24));
  assert.ok(holdsSquare(a, [{ x: 24, y: 0, w: 44, h: 44 }], 24), "the left 24 px are free");
  assert.ok(!holdsSquare(a, [{ x: 23, y: 0, w: 44, h: 44 }], 24), "23 px free");
  assert.ok(holdsSquare(a, [{ x: 0, y: 0, w: 20, h: 20 }], 24), "a free square under the corner box");
  assert.ok(!holdsSquare(a, [{ x: 10, y: 0, w: 4, h: 44 }, { x: 30, y: 0, w: 4, h: 44 }], 24), "two posts leave strips of 10, 16 and 10 px");
  assert.ok(holdsSquare(a, [{ x: 0, y: 0, w: 44, h: 10 }, { x: 0, y: 40, w: 44, h: 4 }], 24) === true, "30 px between a top band and a bottom band");
  assert.ok(!holdsSquare({ x: 0, y: 0, w: 20, h: 44 }, [], 24), "a box narrower than the square");
});

// A key held from the scene is let go where the pointer lifts, not only over its own button (ق193), and on the key that was pressed.
// The page's own events, on a stand-in: a target with its listeners, `window` in the capture phase before the target's own
function fakeDom() {
  const target = () => {
    const on = new Map();
    return { on, addEventListener: (t, f) => { on.set(t, [...(on.get(t) || []), f]); }, removeEventListener: (t, f) => { on.set(t, (on.get(t) || []).filter((g) => g !== f)); } };
  };
  const el = () => Object.assign(target(), {
    children: [], dataset: {}, style: {}, attrs: {}, classList: { add() {}, contains: () => true }, clientWidth: 900, clientHeight: 600,
    setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k] ?? null; }, removeAttribute(k) { delete this.attrs[k]; }, append(...c) { this.children.push(...c); },
    contains(x) { return x === this || this.children.some((c) => c.contains(x)); }, remove() { this.gone = true; }, setPointerCapture() {},
  });
  const window = target(), document = { createElement: el, getElementById: () => ({}), head: el(), activeElement: null };
  const fire = (type, at, o = {}) => {
    const e = { type, target: at, pointerId: 1, pointerType: "mouse", button: 0, clientX: 0, clientY: 0, stopPropagation() {}, preventDefault() {}, ...o };
    for (const f of window.on.get(type) || []) f(e);
    for (const f of (at.on && at.on.get(type)) || []) f(e);
  };
  return { window, document, el, fire, left: () => [...window.on.values()].flat().length };
}
test("a held key is let go wherever the pointer lifts, once, and it is the key that was pressed (ق193, AIR-5)", () => {
  const keep = { window: globalThis.window, document: globalThis.document };
  try {
    for (const id of ["ptt_left", "hand_mic", "ap_disc", "cws"]) {
      assert.ok(byId.has(id), id);
      const D = fakeDom(), log = [];
      Object.assign(globalThis, { window: D.window, document: D.document });
      const layer = D.el(), scene = D.el();
      const hits = createHits(layer, { controls: [byId.get(id), ctl("other")], onDown: (k) => log.push(`down ${k}`), onUp: (k) => log.push(`up ${k}`), onActivate: () => {} });
      const at = (x) => ({ id, x, y: 100, w: 60, h: 60, visible: true });
      hits.layout([at(100), { id: "other", x: 500, y: 100, w: 60, h: 60, visible: true }]);
      const btn = (k) => layer.children.find((b) => !b.gone && b.dataset.ids === k), key = btn(id), other = btn("other");
      const held = (what, lift) => { log.length = 0; D.fire("pointerdown", key); assert.deepEqual(log, [`down ${id}`], `${what}: pressed`); lift(); assert.deepEqual(log, [`down ${id}`, `up ${id}`], `${id}: ${what}`); assert.equal(D.left(), 0, `${what}: nothing left on the window`); };
      held("lifted over its own button", () => D.fire("pointerup", key));
      held("lifted over the bare scene", () => D.fire("pointerup", scene));
      held("lifted over another button", () => D.fire("pointerup", other));
      held("the press cancelled elsewhere", () => D.fire("pointercancel", scene));
      held("another finger lifts first: still held, then let go", () => { D.fire("pointerup", scene, { pointerId: 2 }); assert.deepEqual(log, [`down ${id}`]); D.fire("pointerup", scene); });
      // what carries the key moves away under the finger (CWS and the yoke pulled): the same button, laid out elsewhere
      held("its button moved away, lifted where the finger is", () => { hits.layout([at(700), { id: "other", x: 500, y: 100, w: 60, h: 60, visible: true }]); D.fire("pointerup", scene); });
      hits.destroy();
    }
  } finally { for (const [k, v] of Object.entries(keep)) if (v === undefined) delete globalThis[k]; else globalThis[k] = v; }
});
