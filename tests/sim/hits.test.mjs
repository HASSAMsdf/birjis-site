// node --test tests/sim/ : the pure target planner of site/v2/flight/hits.js (planTargets). No DOM: the buttons themselves are
// checked in the browser suites.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { planTargets, conflict, grow, reaches, fingerOf, distToBox, targetLabel, MIN_TARGET } from "../../site/v2/flight/hits.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const CONTROLS = JSON.parse(fs.readFileSync(ROOT + "data/cockpit-controls.json", "utf8"));
const ROWS = CONTROLS.controls;
const byId = new Map(ROWS.map((c) => [c.id, c]));

// the panel drawn flat at s CSS px per panel unit (a stand-in for cockpit.screenRects at a straight-on camera)
const rectOf = (c, s) => ({ id: c.id, x: (c.at[0] - c.at[2] / 2) * s, y: (c.at[1] - c.at[3] / 2) * s, w: c.at[2] * s, h: c.at[3] * s, visible: true });
const panel = (s, variant = "2017-2022") => ROWS.filter((c) => Array.isArray(c.at) && (!c.variant || c.variant === variant)).map((c) => rectOf(c, s));
const ctl = (id, group, type = "momentary") => ({ id, group, type, name_ar: id });
const centreOf = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
const inBox = (t, p) => p.x >= t.x && p.x <= t.x + t.w && p.y >= t.y && p.y <= t.y + t.h;
// what a tap at point p reaches: the target of the topmost box (each box is a button with its own z) that holds it, as
// elementFromPoint would
const topAt = (plan, p) => { let best = null; for (const t of plan) for (const b of t.boxes) if (inBox(b, p) && (!best || b.z > best.z)) best = { z: b.z, t }; return best && best.t; };

// The rows the bezels and the wheels will get (about 40 more): the MFD's right bezel = the PFD's right bezel at x + 727, twelve MFD
// softkeys under the MFD, HDG and ALT knobs on the PFD's left bezel, the electric trim's two halves and a second PTT on the left wheel,
// and thirty breakers in one row at y 800, 22 units apart. Built here from the real file, so the planner is checked on them before
// the data has them (the same rows are written to a scratch file for the browser check).
function densify(C) {
  const D = JSON.parse(JSON.stringify(C)), rows = D.controls, add = [];
  for (const c of rows.filter((c) => c.group === "pfd_right")) add.push({ ...c, id: "mfd_" + c.id, group: "mfd_right", camera: "panel", at: [c.at[0] + 727, ...c.at.slice(1)] });
  for (const c of rows.filter((c) => c.group === "softkeys")) add.push({ ...c, id: "mfd_" + c.id, group: "mfd_softkeys", camera: "panel", at: [c.at[0] + 725, ...c.at.slice(1)] });
  const nv = rows.find((c) => c.id === "nav_vol"), ptt = rows.find((c) => c.id === "ptt");
  add.push({ ...nv, id: "pfd_hdg", at: [62, 305, 30, 30] }, { ...nv, id: "pfd_alt", at: [62, 460, 36, 36] });
  add.push({ ...ptt, id: "met_up", group: "met", at: [302, 851, 16, 14] }, { ...ptt, id: "met_dn", group: "met", at: [302, 869, 16, 14] }, { ...ptt, id: "ptt_left", at: [380, 860, 30, 20] });
  const cbs = rows.filter((c) => c.group === "breakers");
  for (let i = 0; i < 30; i++) { const at = [75 + 22 * i, 800, 18, 18]; if (i < cbs.length) cbs[i].at = at; else add.push({ ...cbs[0], id: `cb_new_${i}`, at }); }
  D.controls = [...rows, ...add];
  D.groups = { ...D.groups, mfd_right: "mfd right", mfd_softkeys: "mfd softkeys", met: "met" };
  return D;
}
const DENSE = densify(CONTROLS), DENSE_BY = new Map(DENSE.controls.map((c) => [c.id, c]));
const flat = (C, s, variant) => C.controls.filter((c) => Array.isArray(c.at) && (!c.variant || c.variant === variant)).map((c) => rectOf(c, s));

// The rules every plan keeps (docs/flight-decisions.md ق6, the review of step 3 and the review of the near groups): every element has
// ONE home target; one box per target, at least min x min and inside the view; designated groups stay pure, a mix is an ad hoc
// "near" group; a near target lists only what it reaches (no chain: each listed element's centre is within the fingertip of its
// box) and only elements whose home sits below it; and a tap at the centre of every element, or anywhere within the fingertip of
// it, reaches a target that lists it, never only a neighbour's.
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
  const rects = [
    { id: "x", x: 0, y: 0, w: 20, h: 20, visible: true }, { id: "y", x: 10, y: 0, w: 20, h: 20, visible: true },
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
});

test("the reviewer's case: two ungrouped switches side by side (MASTER ALT and BAT): when they crowd one keeps its own button and the other lists both; two buttons when they do not", () => {
  const ids = ["master_alt", "master_bat"];
  const rects = ids.map((id) => rectOf(byId.get(id), 0.5)), view = { w: 800, h: 450 };
  const small = planTargets(rects, CONTROLS, 44, view);
  assert.equal(small.length, 2);
  const near = small.find((x) => x.group === "near"), one = small.find((x) => x.kind === "one");
  assert.ok(near && one, JSON.stringify(small.map((x) => x.ids)));
  assert.deepEqual([...near.ids].sort(), [...ids].sort());
  assert.equal(targetLabel(near, byId, CONTROLS.groups), near.ids.map((id) => byId.get(id).name_ar).join("، "));
  checkPlan("alt|bat", rects, CONTROLS, small, view);
  const big = planTargets(ids.map((id) => rectOf(byId.get(id), 2)), CONTROLS);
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
  const rects = [...[100, 110, 120].map((x, i) => ({ id: rows[i].id, x, y: 100, w: 8, h: 8 })), { id: "lone", x: 118, y: 120, w: 8, h: 8 }].map((r) => ({ ...r, visible: true }));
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
  assert.ok(t.some((x) => x.kind === "one"), "some keys keep their own button");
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
    const rects = ids.map((id) => rectOf(byId.get(id), s)), view = { w: 1600 * s, h: 900 * s };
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
      const rects = panel(s, variant), view = { w: 1600 * s, h: 900 * s };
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

test("about 40 more rows (MFD bezel and softkeys, PFD HDG/ALT, MET halves and a second PTT on the left wheel, 30 breakers) plan with no code change", () => {
  assert.ok(DENSE.controls.length - ROWS.length >= 38);
  for (const variant of ["2017-2022", "2023+"]) {
    for (const s of [0.25, 0.4, 0.6, 0.8, 1, 1.6, 2.5]) {
      const rects = flat(DENSE, s, variant), view = { w: 1600 * s, h: 900 * s };
      checkPlan(`dense ${variant} ${s}`, rects, DENSE, planTargets(rects, DENSE, 44, view), view);
    }
  }
  // where there is room each new key is its own target; where there is not, its designated group takes it
  const keys = DENSE.controls.filter((c) => c.group === "mfd_softkeys");
  const big = planTargets(keys.map((c) => rectOf(c, 2.5)), DENSE), small = planTargets(keys.map((c) => rectOf(c, 0.5)), DENSE);
  assert.equal(big.length, 12);
  assert.deepEqual(small.map((x) => [x.kind, x.group, x.ids.length]), [["group", "mfd_softkeys", 12]]);
  const cbs = DENSE.controls.filter((c) => c.group === "breakers");
  assert.equal(cbs.length, 30);
  assert.equal(planTargets(cbs.map((c) => rectOf(c, 2.5)), DENSE).length, 30, "22 units apart at 2.5 px/unit: 55 px, one target each");
  const row = planTargets(cbs.map((c) => rectOf(c, 1)), DENSE);
  assert.deepEqual(row.map((x) => [x.group, x.whole]), [["breakers", true]], "22 px apart: one breakers target");
  // the keys on the left wheel: at 1 px per unit the MET halves (18 apart) are one group target and the PTT beside them its own;
  // at 2.5 each is its own
  const wheel = (s) => planTargets(["met_up", "met_dn", "ptt_left"].map((id) => rectOf(DENSE_BY.get(id), s)), DENSE).map((x) => x.ids.join(",")).sort();
  assert.deepEqual(wheel(1), ["met_up,met_dn", "ptt_left"]);
  assert.deepEqual(wheel(2.5), ["met_dn", "met_up", "ptt_left"]);
});

test("the planner stays fast on the denser file (well under a frame budget)", () => {
  const rects = flat(DENSE, 0.6, "2023+"), view = { w: 960, h: 540 };
  planTargets(rects, DENSE, 44, view);
  const t0 = performance.now();
  for (let i = 0; i < 10; i++) planTargets(rects, DENSE, 44, view);
  const ms = (performance.now() - t0) / 10;
  assert.ok(ms < 50, `${ms.toFixed(1)} ms per plan`);
});
