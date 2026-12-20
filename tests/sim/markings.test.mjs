// node --test tests/sim/ : sim/markings.js (Phase 5, W1, decision ق109): the runway and taxiway markings of the three
// airports against AC 150/5340-1M as world.standards.markings writes it: counts, sizes and stations of every marking,
// the centerline stripe-gap pattern, the touchdown zone tables on runways of other lengths, every rectangle on the
// pavement, no two kinds of marking on top of each other, and a pure, deterministic module.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { runwayMarkings, taxiwayMarkings, runwayLayout, thresholdStripes, centerlinePattern, designatorText, stdValues, rectCorners } from "../../sim/markings.js";
import { createNav } from "../../sim/nav.js";
import { createGround } from "../../sim/ground.js";
import { FT } from "../../sim/atmosphere.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const WORLD = JSON.parse(fs.readFileSync(ROOT + "data/world.json", "utf8"));
const STD = WORLD.standards;
const M = stdValues(STD.markings);
const G = createGround(WORLD, createNav(WORLD));
const APT = Object.fromEntries(WORLD.airports.map((a) => [a.ident, a]));
const XSDR = APT.XSDR, RW = XSDR.runways[0];
const D2R = Math.PI / 180;
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (±${tol})`);

// a rectangle in the frame of a runway end: s along the landing direction from its threshold (toward the other
// threshold), t across (> 0 right), ft
function inEnd(r, end) {
  const f0 = [end.other[0] - end.thr[0], end.other[1] - end.thr[1]], L = Math.hypot(...f0);
  const f = [f0[0] / L, f0[1] / L], g = [-f[1], f[0]], hdg = Math.atan2(f[0], -f[1]) / D2R;
  const dx = r.c[0] - end.thr[0], dz = r.c[1] - end.thr[1];
  let rot = ((r.hdg_deg - hdg) % 180 + 180) % 180;
  if (rot > 90) rot -= 180;
  return { s: (dx * f[0] + dz * f[1]) / FT, t: (dx * g[0] + dz * g[1]) / FT, len: r.len_m / FT, wid: r.wid_m / FT, rot };
}
const endOf = (rw, id) => { const e = rw.ends.find((x) => x.id === id); return { ...e, other: rw.ends.find((x) => x.id !== id).thr }; };

// a runway like XSDR's with another length (and width): the ends move along the same axis
function synth(len_ft, wid_ft, cats) {
  const L = (len_ft * FT) / 2, w = wid_ft * FT;
  return {
    id: "09/27", ids: ["09", "27"], hdg: 90, len_ft, wid_ft, width_m: w, a: [-L, 0], b: [L, 0],
    ends: [{ id: "09", hdg: 90, thr: [-L, 0], marking: cats[0], papi: "L-880" }, { id: "27", hdg: 270, thr: [L, 0], marking: cats[1], papi: "L-880" }],
  };
}

const ALL = {};
for (const a of WORLD.airports) ALL[a.ident] = { rwy: a.runways.flatMap((r) => runwayMarkings(r, STD)), twy: taxiwayMarkings(a, STD) };
const kinds = (list, k) => list.filter((r) => r.kind === k);

test("markings: a pure module (no JSON, no three.js, no DOM, no randomness, no clock); same inputs, same output; inputs untouched", () => {
  const src = fs.readFileSync(ROOT + "sim/markings.js", "utf8").replace(/\/\/.*$/gm, "");
  const imports = [...src.matchAll(/^\s*import\s[^;]*?from\s+["']([^"']+)["']/gm)].map((m) => m[1]);
  assert.deepEqual(imports, ["./atmosphere.js"]);
  for (const bad of ["Math.random", "Date.now", "performance.now", "document.", "window.", "three", "require("]) assert.ok(!src.includes(bad), bad);
  const frozen = JSON.parse(JSON.stringify(WORLD));
  const deepFreeze = (o) => { if (o && typeof o === "object") { Object.freeze(o); for (const v of Object.values(o)) deepFreeze(v); } return o; };
  deepFreeze(frozen);
  for (const a of frozen.airports) {
    const r1 = JSON.stringify([runwayMarkings(a.runways[0], frozen.standards), taxiwayMarkings(a, frozen.standards)]);
    const r2 = JSON.stringify([runwayMarkings(a.runways[0], frozen.standards), taxiwayMarkings(a, frozen.standards)]);
    assert.equal(r1, r2, a.ident);
    // the standards may be given whole, as the markings block, or as bare values
    assert.equal(JSON.stringify(runwayMarkings(a.runways[0], frozen.standards.markings)), r1.slice(1, r1.indexOf("],[") + 1), a.ident);
    assert.equal(JSON.stringify(runwayMarkings(a.runways[0], M)), JSON.stringify(runwayMarkings(a.runways[0], STD)), a.ident);
  }
  assert.equal(JSON.stringify(frozen), JSON.stringify(WORLD), "inputs unchanged");
});

test("markings: every rectangle is well formed; runway marks white on the runway, taxiway marks yellow on the taxiway", () => {
  for (const [id, { rwy, twy }] of Object.entries(ALL)) {
    for (const r of [...rwy, ...twy]) {
      assert.ok(r.c.every(Number.isFinite) && r.len_m > 0 && r.wid_m > 0 && r.hdg_deg >= 0 && r.hdg_deg < 360, `${id} ${JSON.stringify(r)}`);
      assert.deepEqual(Object.keys(r).sort(), ["c", "color", "hdg_deg", "kind", "len_m", "ref", "wid_m"]);
    }
    for (const r of rwy) assert.equal(r.color, "white", `${id} ${r.kind}`);
    for (const r of twy) assert.equal(r.color, "yellow", `${id} ${r.kind}`);
  }
});

test("markings: nothing outside the pavement (every corner, 1 cm in, of all three airports); runway paint on the runway", () => {
  let n = 0;
  for (const [id, { rwy, twy }] of Object.entries(ALL)) {
    for (const r of rwy) for (const [x, z] of rectCorners(r, 0.01)) {
      const g = G.at(x, z); n++;
      assert.equal(g.surf, "paved", `${id} ${r.kind} ${r.ref} corner ${x.toFixed(2)},${z.toFixed(2)}`);
      assert.equal(g.area.kind, "runway", `${id} ${r.kind} ${r.ref}`);
    }
    for (const r of twy) for (const [x, z] of rectCorners(r, 0.01)) {
      const g = G.at(x, z); n++;
      assert.equal(g.surf, "paved", `${id} ${r.kind} ${r.ref} corner ${x.toFixed(2)},${z.toFixed(2)}`);
      if (r.kind !== "taxi_lead") assert.equal(g.area.kind, "taxiway", `${id} ${r.kind} ${r.ref}`);
    }
  }
  assert.ok(n > 1000, `${n} corners`);
});

// separating axes: two rectangles overlap (both shrunk by 1 mm)
function overlap(a, b) {
  const A = rectCorners(a, 0.001), B = rectCorners(b, 0.001);
  for (const P of [A, B]) {
    for (let i = 0; i < 4; i++) {
      const p = P[i], q = P[(i + 1) % 4], ax = [-(q[1] - p[1]), q[0] - p[0]];
      const pa = A.map((v) => v[0] * ax[0] + v[1] * ax[1]), pb = B.map((v) => v[0] * ax[0] + v[1] * ax[1]);
      if (Math.max(...pa) < Math.min(...pb) || Math.max(...pb) < Math.min(...pa)) return false;
    }
  }
  return true;
}

test("markings: no two kinds of marking paint over each other (the lead lines miss the centerline stripes, the taxiway line the hold bars)", () => {
  for (const [id, { rwy, twy }] of Object.entries(ALL)) {
    const all = [...rwy, ...twy];
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i], b = all[j];
      if (a.kind === b.kind) continue;
      // a lead line continues the taxiway centerline: they join end to end at the runway edge
      if (a.ref === b.ref && [a.kind, b.kind].sort().join() === "taxi_cl,taxi_lead") continue;
      if (Math.hypot(a.c[0] - b.c[0], a.c[1] - b.c[1]) > (a.len_m + b.len_m + a.wid_m + b.wid_m) / 2) continue;
      assert.ok(!overlap(a, b), `${id}: ${a.kind} ${a.ref} over ${b.kind} ${b.ref}`);
    }
  }
});

test("threshold marking: Table 2-2 stripe counts, 150 × 5.75 ft from 20 ft past the threshold, 11.5 ft apart at the centerline", () => {
  assert.deepEqual([60, 75, 100, 150, 200].map((w) => thresholdStripes(w, M).length), [4, 6, 8, 12, 16]);
  assert.equal(thresholdStripes(125, M).length, 10, "§2.5.5 item 3: the circular's own example of a 125 ft runway");
  assert.equal(thresholdStripes(260, M).length, 16, "never past 92 ft from the centerline");
  for (const w of [60, 75, 100, 125, 150, 200, 260]) {
    const lat = thresholdStripes(w, M);
    const outer = Math.max(...lat) + M.threshold_stripe_wid_ft / 2;
    assert.ok(outer <= Math.min(92, w / 2 - (M.threshold_stripes.some(([s]) => s === w) ? 0 : 4)) + 1e-9, `${w} ft: outer edge ${outer}`);
    const pos = lat.filter((v) => v > 0);
    near(pos[0] - M.threshold_stripe_wid_ft / 2, 11.5 / 2, 1e-9, `${w}: inner edge`);
    for (let i = 1; i < pos.length; i++) near(pos[i] - pos[i - 1], 5.75 + 5.75, 1e-9, `${w}: stripe-gap`);
    assert.deepEqual(lat.map((v) => -v).reverse(), lat, `${w}: symmetric`);
  }
  // XSDR: six stripes at each end (75 ft), XNKL: four at the non-precision end, none at the visual end; XJBL none
  for (const id of ["09", "27"]) {
    const th = kinds(ALL.XSDR.rwy, "threshold").filter((r) => r.ref === id).map((r) => inEnd(r, endOf(RW, id)));
    assert.equal(th.length, 6, id);
    for (const s of th) { near(s.s - s.len / 2, 20, 1e-6, `${id} start`); near(s.len, 150, 1e-6, id); near(s.wid, 5.75, 1e-6, id); near(s.rot, 0, 1e-9, id); }
  }
  assert.deepEqual(kinds(ALL.XNKL.rwy, "threshold").map((r) => r.ref), ["05", "05", "05", "05"]);
  assert.equal(kinds(ALL.XJBL.rwy, "threshold").length, 0);
});

test("designators: the end numbers without a leading zero, 40 ft past the threshold marking (20 ft past a visual threshold), centred, read by the landing pilot", () => {
  assert.equal(designatorText("09"), "9");
  assert.equal(designatorText("05"), "5");
  assert.equal(designatorText("27"), "27");
  assert.equal(designatorText("36"), "36");
  assert.throws(() => designatorText("01"), /lone numeral 1/);
  assert.throws(() => designatorText("18L"), /letters/);
  const want = { XSDR: { "09": ["9", 210], "27": ["27", 210] }, XNKL: { "05": ["5", 210], "23": ["23", 20] }, XJBL: { "15": ["15", 20], "33": ["33", 20] } };
  for (const a of WORLD.airports) {
    const rw = a.runways[0], lay = runwayLayout(rw, STD);
    for (const e of lay.ends) {
      assert.deepEqual([e.designator.text, e.designator.base_ft], want[a.ident][e.id], `${a.ident} ${e.id}`);
      const W = e.designator.chars.reduce((s, c) => s + c.w, 0) + 15 * (e.designator.chars.length - 1);
      near(e.designator.width_ft, W, 1e-9, "box width");
      const rs = kinds(ALL[a.ident].rwy, "designator").filter((r) => r.ref === e.id).map((r) => inEnd(r, endOf(rw, e.id)));
      const nStrokes = [...e.designator.text].reduce((s, c) => s + M.glyphs[c].s.length, 0);
      assert.equal(rs.length, nStrokes, `${a.ident} ${e.id} strokes`);
      // the box: from the base up 60 ft (63 for the 6, from 3 ft below for the 9), ±W/2 about the centerline
      let lo = Infinity, hi = -Infinity, l = Infinity, r = -Infinity;
      for (const s of rs) {
        const c = Math.cos(s.rot * D2R), si = Math.abs(Math.sin(s.rot * D2R));
        const hs = (s.len / 2) * c + (s.wid / 2) * si, ht = (s.len / 2) * si + (s.wid / 2) * c;
        lo = Math.min(lo, s.s - hs); hi = Math.max(hi, s.s + hs); l = Math.min(l, s.t - ht); r = Math.max(r, s.t + ht);
      }
      const base = e.designator.base_ft, has9 = e.designator.text.includes("9"), has6 = e.designator.text.includes("6");
      assert.ok(lo >= base - (has9 ? 3 : 0) - 1e-6 && hi <= base + (has6 ? 63 : 60) + 1e-6, `${a.ident} ${e.id}: ${lo}..${hi}`);
      assert.ok(hi >= base + 59 && lo <= base + 1, `${a.ident} ${e.id} fills the 60 ft`);
      assert.ok(l >= -W / 2 - 1e-6 && r <= W / 2 + 1e-6, `${a.ident} ${e.id}: inside the box`);
      near(l + r, 0, 0.6, `${a.ident} ${e.id}: centred`);
      // the centerline begins 40 ft past the 60 ft designator
      near(e.cl_from_ft, base + 60 + 40, 1e-9, `${a.ident} ${e.id} centerline start`);
    }
  }
  // the landing pilot reads 27 left to right: heading 270, the 2 (four strokes) on the pilot's left (south, z > 0), the 7 (two) on the right
  const d27 = kinds(ALL.XSDR.rwy, "designator").filter((r) => r.ref === "27");
  assert.equal(d27.filter((r) => r.c[1] > 0).length, 4);
  assert.equal(d27.filter((r) => r.c[1] < 0).length, 2);
});

test("centerline: 120 ft stripes and 80 ft gaps from each end, the middle shortened uniformly (≥ 80 / ≥ 40 ft), width by the runway's highest category", () => {
  for (const a of WORLD.airports) {
    const rw = a.runways[0], lay = runwayLayout(rw, STD), C = lay.centerline;
    const st = C.stripes;
    near(st[0][0], lay.ends[0].cl_from_ft, 1e-9, `${a.ident} first`);
    near(st.at(-1)[1], lay.len_ft - lay.ends[1].cl_from_ft, 1e-6, `${a.ident} last`);
    const gaps = st.slice(1).map((s, i) => s[0] - st[i][1]), lens = st.map(([x, y]) => y - x);
    for (let i = 0; i < C.k; i++) { near(lens[i], 120, 1e-9, `${a.ident} stripe ${i}`); near(lens[st.length - 1 - i], 120, 1e-6, a.ident); }
    for (let i = 0; i < C.k - 1; i++) { near(gaps[i], 80, 1e-9, `${a.ident} gap ${i}`); near(gaps[gaps.length - 1 - i], 80, 1e-6, a.ident); }
    const mid = lens.slice(C.k, st.length - C.k), midGaps = gaps.slice(C.k - 1, gaps.length - (C.k - 1));
    assert.equal(mid.length, C.m);
    assert.equal(midGaps.length, C.m + 1);
    for (const l of mid) { assert.ok(l >= 80 - 1e-9, `${a.ident} middle stripe ${l}`); near(l, 120 * C.f, 1e-6, "uniform"); }
    for (const g of midGaps) { assert.ok(g >= 40 - 1e-9, `${a.ident} middle gap ${g}`); near(g, 80 * C.f, 1e-6, "uniform"); }
    assert.ok(C.f <= 1 + 1e-12);
    // symmetric about the middle of the two starts
    const centre = (st[0][0] + st.at(-1)[1]) / 2;
    st.forEach(([x, y], i) => { const [x2, y2] = st[st.length - 1 - i]; near(x - centre, centre - y2, 1e-6, `${a.ident} symmetric`); });
    // the stripes drawn: same count, the category's width
    const cl = kinds(ALL[a.ident].rwy, "centerline");
    assert.equal(cl.length, st.length);
    for (const r of cl) near(r.wid_m / FT, { XSDR: 3, XNKL: 1.5, XJBL: 1 }[a.ident], 1e-9, a.ident);
  }
  const x = runwayLayout(RW, STD).centerline;
  assert.deepEqual([x.k, x.m, x.stripes.length], [10, 3, 23], "XSDR: 10 full stripes from each end, 3 shortened in the middle");
  // the most full stripes first: on every length from 1,000 to 13,000 ft a pattern exists and k is the largest that fits
  const fits = (A, k) => {   // some middle section fits beside k full stripes from each end
    const C = A - 2 * (120 * k + 80 * (k - 1));
    if (C < 0) return false;
    for (let m = 0; m < 99; m++) { const f = C / (120 * m + 80 * (m + 1)); if (f <= 1 && f >= (m === 0 ? 0.5 : 2 / 3)) return true; }
    return false;
  };
  for (let L = 1000; L <= 13000; L += 37) {
    const A = L - 620, p = centerlinePattern(310, L - 310, M);
    assert.ok(p.f <= 1 + 1e-12 && p.f >= (p.m === 0 ? 0.5 : 2 / 3) - 1e-12, `${L}: f ${p.f}`);
    near(p.stripes.at(-1)[1], L - 310, 1e-6, `${L}: ends at the far start`);
    if (A >= 560) assert.ok(p.k >= 1, `${L}: full stripes from the ends`);
    assert.ok(!fits(A, p.k + 1), `${L}: k = ${p.k} is the most that fits`);
  }
  assert.equal(centerlinePattern(310, 690, M).k, 0, "a 1,000 ft runway: one shortened section");
});

// (review L1) the uniform middle section does not fit every short length; the pattern must still exist from the shortest
// runway that has room for the two ends' markings, within the circular's limits (stripes 80–120 ft, gaps 40–80 ft)
test("centerline on short runways: a pattern for every length from 0 ft of centerline (stripes 80–120 ft, gaps 40–80 ft); too short throws", () => {
  const sLo = 120 * (2 / 3);   // the shortest stripe of the uniform rule (= centerline_min_stripe_ft here)
  let n = 0;
  const seen = new Set();
  for (let A = 0; A <= 1200; A += 0.25) {
    const p = centerlinePattern(0, A, M), st = p.stripes;
    seen.add(p.fit);
    n++;
    if (A < 80) { assert.equal(st.length, 0, `${A}: shorter than the shortest stripe: none`); assert.equal(p.fit, "none"); continue; }
    assert.ok(st.length >= 1, `${A}: at least one stripe`);
    // the uniform rule as before wherever it fits (the gaps the review found are 120–213.3 and 320–346.7 ft)
    const gap = (A > 120 + 1e-9 && A < 213 + 1 / 3 - 1e-9) || (A > 320 + 1e-9 && A < 346 + 2 / 3 - 1e-9);
    assert.equal(p.fit !== "uniform", gap, `${A}: fit ${p.fit}`);
    for (let i = 0; i < st.length; i++) {
      const l = st[i][1] - st[i][0];
      assert.ok(l >= 80 - 1e-9 && l <= 120 + 1e-9, `${A}: stripe ${i} ${l}`);
      if (i) { const g = st[i][0] - st[i - 1][1]; assert.ok(g >= 40 - 1e-9 && g <= 80 + 1e-9, `${A}: gap ${i} ${g}`); }
    }
    // inside the two starts, symmetric, and no more than half a stripe and a gap of spare at each end
    near(st[0][0] - 0, A - st.at(-1)[1], 1e-6, `${A}: symmetric`);
    assert.ok(st[0][0] >= -1e-9 && st[0][0] <= (sLo + 40) / 2 + 1e-9, `${A}: spare ${st[0][0]}`);
    // the middle section is uniform: its stripes one length, its gaps one length
    const mid = st.slice(p.k, st.length - p.k);
    for (const s of mid) near(s[1] - s[0], mid[0][1] - mid[0][0], 1e-6, `${A}: uniform stripes`);
  }
  assert.deepEqual([...seen].sort(), ["centred", "none", "short_gaps", "uniform"]);
  assert.ok(n > 4000);
  assert.deepEqual(centerlinePattern(0, 330, M).stripes.map(([a, b]) => b - a), [80, 80, 80], "330 ft: three 80 ft stripes, 45 ft gaps");
  near(centerlinePattern(0, 330, M).stripes[1][0], 125, 1e-9, "330 ft: 45 ft gaps");
  assert.deepEqual(centerlinePattern(0, 150, M).stripes, [[15, 135]], "150 ft: one full stripe in the middle");
  assert.throws(() => centerlinePattern(0, -0.5, M), /too short/);
  // whole runways, every category pair, from the shortest with room for both ends' markings: the reviewer's 575 ft
  // visual/visual and 950 ft non-precision/non-precision runways among them
  const cats = ["visual", "nonprecision", "precision"];
  const start = { visual: 120, nonprecision: 310, precision: 310 };
  for (const c0 of cats) for (const c1 of cats) {
    const Lmin = start[c0] + start[c1];
    assert.throws(() => runwayLayout(synth(Lmin - 1, 60, [c0, c1]), STD), /too short/, `${c0}/${c1} ${Lmin - 1} ft`);
    for (let L = Lmin; L <= 3000; L += L < 1400 ? 1 : 7) {
      const lay = runwayLayout(synth(L, 60, [c0, c1]), STD), st = lay.centerline.stripes;
      const marks = runwayMarkings(synth(L, 60, [c0, c1]), STD);
      assert.equal(marks.filter((r) => r.kind === "centerline").length, st.length, `${c0}/${c1} ${L}`);
      if (st.length) assert.ok(st[0][0] >= lay.ends[0].cl_from_ft - 1e-9 && st.at(-1)[1] <= L - lay.ends[1].cl_from_ft + 1e-6, `${c0}/${c1} ${L}`);
    }
  }
  for (const [L, c] of [[575, "visual"], [950, "nonprecision"]]) assert.ok(runwayLayout(synth(L, 60, [c, c]), STD).centerline.stripes.length >= 2, `${L} ft ${c}`);
});

test("aiming point: 1,020 ft from the threshold, 150 ft long, width and spacing by the runway width; only where Table 2-1 wants it", () => {
  for (const id of ["09", "27"]) {
    const ai = kinds(ALL.XSDR.rwy, "aiming").filter((r) => r.ref === id).map((r) => inEnd(r, endOf(RW, id)));
    assert.equal(ai.length, 2, id);
    for (const s of ai) { near(s.s - s.len / 2, 1020, 1e-6, id); near(s.len, 150, 1e-9, id); near(s.wid, 15, 1e-9, id); }
    near(Math.min(...ai.map((s) => Math.abs(s.t) - s.wid / 2)) * 2, 36, 1e-6, `${id} inner spacing`);
  }
  // XNKL: the non-precision 05 on a 4,200 ft runway (Table 2-1 note 3: 4,200 ft or more), 60 ft wide; not on the visual 23
  const nk = APT.XNKL.runways[0];
  const ai = kinds(ALL.XNKL.rwy, "aiming").map((r) => inEnd(r, endOf(nk, r.ref)));
  assert.deepEqual(kinds(ALL.XNKL.rwy, "aiming").map((r) => r.ref), ["05", "05"]);
  for (const s of ai) { near(s.s - s.len / 2, 1020, 1e-6, "05"); near(s.len, 150, 1e-9, "05"); near(s.wid, 12, 1e-9, "05"); near(Math.abs(s.t) - 6, 14.4, 1e-6, "05 inner"); }
  assert.equal(kinds(ALL.XJBL.rwy, "aiming").length, 0);
  // shorter runways: 100 ft long (§2.6.5 item 1); a non-precision end of a runway under 4,200 ft has none
  const short = runwayLayout(synth(4000, 75, ["precision", "nonprecision"]), STD);
  assert.equal(short.ends[0].aiming.len_ft, 100);
  assert.equal(short.ends[1].aiming, null);
});

test("touchdown zone: XSDR 27 keeps the 3-bar group at 520 ft and the 2-bar group at 1,520 ft (Table 2-3, 5,000 ft: less three groupings)", () => {
  const td = kinds(ALL.XSDR.rwy, "tdz");
  assert.ok(td.every((r) => r.ref === "27"), "only the precision end");
  const s = td.map((r) => inEnd(r, endOf(RW, "27")));
  assert.equal(s.length, 10);
  const at = (x) => s.filter((b) => Math.abs(b.s - b.len / 2 - x) < 1e-6);
  assert.equal(at(520).length, 6);
  assert.equal(at(1520).length, 4);
  for (const b of s) { near(b.len, 75, 1e-9, "bar length"); near(b.wid, 3, 1e-9, "75/150 of 6 ft"); }
  for (const grp of [at(520), at(1520)]) {
    const right = grp.filter((b) => b.t > 0).map((b) => b.t).sort((p, q) => p - q);
    near(right[0] - 1.5, 18, 1e-9, "inner spacing 36 ft (the aiming point's)");
    for (let i = 1; i < right.length; i++) near(right[i] - right[i - 1] - 3, 2.5, 1e-9, "75/150 of 5 ft between bars");
    grp.filter((b) => b.t < 0).map((b) => -b.t).sort((p, q) => p - q).forEach((v, i) => near(v, right[i], 1e-9, "symmetric"));
  }
  // Table 2-3 (one precision end) and Table 2-4 (two), on other lengths of the same runway: pairs left per end
  const pairs = (lay, i) => (lay.ends[i].tdz ? lay.ends[i].tdz.groups.reduce((n, g) => n + g.bars, 0) : 0);
  const one = (L) => pairs(runwayLayout(synth(L, 150, ["nonprecision", "precision"]), STD), 1);
  assert.deepEqual([7000, 6065, 6064, 5565, 5564, 5065, 5064, 4565].map(one), [9, 9, 8, 8, 7, 7, 5, 5]);
  const both = (L) => { const l = runwayLayout(synth(L, 150, ["precision", "precision"]), STD); assert.equal(pairs(l, 0), pairs(l, 1)); return pairs(l, 0); };
  assert.deepEqual([9000, 7990, 7989, 6990, 6989, 5990, 5989, 4990].map(both), [9, 9, 8, 8, 7, 7, 5, 5]);
  // the 900 ft no-marking zones of §2.7.3.1: one end keeps 2,070 ft for the other; both keep 900 ft each side of the middle
  for (const L of [4565, 5000, 5065, 5565, 6065, 7000]) {
    const lay = runwayLayout(synth(L, 150, ["nonprecision", "precision"]), STD), t = lay.ends[1].tdz;
    const far = Math.max(...t.groups.map((g) => g.at_ft + 75));
    assert.ok(far <= L - 2070 + 1e-9, `${L}: last bar ends ${far} ft`);
  }
  for (const L of [4990, 5990, 6990, 7990, 9000]) {
    const t = runwayLayout(synth(L, 150, ["precision", "precision"]), STD).ends[0].tdz;
    assert.ok(Math.max(...t.groups.map((g) => g.at_ft + 75)) <= L / 2 - 900 + 1e-9, `${L}`);
  }
});

test("edge stripes: on the runway with a precision end only, the full length, 18 in, outer side on the pavement edge", () => {
  const ed = kinds(ALL.XSDR.rwy, "edge");
  assert.equal(ed.length, 2);
  for (const r of ed) {
    const s = inEnd(r, endOf(RW, "09"));
    near(s.len, 5000, 0.01, "full length");
    near(s.wid, 1.5, 1e-9, "18 in below 100 ft");
    near(Math.abs(s.t) + s.wid / 2, RW.width_m / 2 / FT, 1e-6, "outer side on the edge");
  }
  assert.equal(kinds(ALL.XNKL.rwy, "edge").length + kinds(ALL.XJBL.rwy, "edge").length, 0);
  assert.equal(runwayLayout(synth(5000, 100, ["precision", "visual"]), STD).edge.wid_ft, 3, "36 in from 100 ft");
});

test("holding position (Pattern A): dash, dash, solid, solid from the runway side; 12 in at the towered XSDR, 6 in elsewhere; the holding edge on hold_short.pos", () => {
  for (const a of WORLD.airports) {
    const w = (a.towered ? 1 : 0.5) * FT;
    for (const h of a.hold_short) {
      const tw = a.taxiways.find((t) => t.id === h.twy);
      const bars = kinds(ALL[a.ident].twy, "hold").filter((r) => r.ref === h.twy && Math.hypot(r.c[0] - h.pos[0], r.c[1] - h.pos[1]) < 12);
      // the foot of hold_short.pos on the taxiway centerline (the file rounds positions to 0.1 m)
      const [p0, p1] = tw.points.slice(-2), tl = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      const td = [(p1[0] - p0[0]) / tl, (p1[1] - p0[1]) / tl], ta = (h.pos[0] - p0[0]) * td[0] + (h.pos[1] - p0[1]) * td[1];
      const foot = [p0[0] + td[0] * ta, p0[1] + td[1] * ta];
      assert.ok(Math.hypot(foot[0] - h.pos[0], foot[1] - h.pos[1]) < 0.1, `${a.ident} ${h.twy}: the hold point is on the centerline`);
      // the direction toward the runway centerline
      const rw = a.runways[0], ux = rw.b[0] - rw.a[0], uz = rw.b[1] - rw.a[1], L = Math.hypot(ux, uz);
      const lat = (x, z) => ((x - rw.a[0]) * uz - (z - rw.a[1]) * ux) / L;
      const dist = (r) => Math.abs(lat(...foot)) - Math.abs(lat(r.c[0], r.c[1]));   // toward the runway from the hold point
      const tn = [-td[1], td[0]];                                                         // across the taxiway
      const rows = new Map();
      for (const b of bars) { const k = Math.round(dist(b) / w * 2) / 2; rows.set(k, [...(rows.get(k) || []), b]); near(b.len_m, w, 1e-9, "line width"); }
      assert.deepEqual([...rows.keys()].sort((p, q) => p - q), [0.5, 2.5, 4.5, 6.5], `${a.ident} ${h.twy}: four lines, lines and spaces one width`);
      const solid = (k) => rows.get(k).length === 1 && Math.abs(rows.get(k)[0].wid_m - tw.width_m) < 1e-9;
      assert.ok(solid(0.5) && solid(2.5), `${a.ident} ${h.twy}: solid on the holding side`);
      for (const k of [4.5, 6.5]) {
        const ds = rows.get(k);
        assert.ok(ds.length >= 5, `${a.ident} dashed`);
        const across = ds.map((d) => ((d.c[0] - foot[0]) * tn[0] + (d.c[1] - foot[1]) * tn[1]) / FT).sort((p, q) => p - q);
        assert.ok(across.some((v) => Math.abs(v) < 1e-6), `${a.ident}: a dash centred on the taxiway centerline`);
        for (const d of ds) assert.ok(d.wid_m / FT <= 3 + 1e-9, "3 ft dashes");
        const full = ds.filter((d) => Math.abs(d.wid_m / FT - 3) < 1e-9).map((d) => ((d.c[0] - foot[0]) * tn[0] + (d.c[1] - foot[1]) * tn[1]) / FT);
        full.sort((p, q) => p - q);
        for (let i = 1; i < full.length; i++) near(full[i] - full[i - 1], 6, 1e-6, "dash 3 + space 3");
      }
      // the holding side edge of the last solid line is on hold_short.pos
      near(dist(rows.get(0.5)[0]) - w / 2, 0, 1e-6, `${a.ident} ${h.twy}: on the hold point`);
    }
  }
});

test("taxiway centerline: 6 in, interrupted 3 ft before the dashes and 6 in before the solid line, stopped at the runway edge at the runway ends", () => {
  const cl = kinds(ALL.XSDR.twy, "taxi_cl");
  for (const r of cl) near(r.wid_m / FT, 0.5, 1e-9, "6 in");
  // A2 at x = 0: from the ramp (z 160) to the hold, then from the runway side of the hold to the runway edge
  const a2 = cl.filter((r) => r.ref === "A2").map((r) => [r.c[1] - r.len_m / 2, r.c[1] + r.len_m / 2]).sort((p, q) => p[0] - q[0]);
  const w = FT, hw = RW.width_m / 2;
  near(a2[0][0], hw, 1e-9, "A2 ends at the runway edge");
  near(a2[0][1], 61 - 7 * w - 3 * FT, 1e-9, "3 ft before the dashed line");
  near(a2[1][0], 61 + 0.5 * FT, 1e-9, "6 in after the solid line");
  near(a2.at(-1)[1], 160, 1e-9, "from the ramp");
  // A1 and A3 meet the runway at its ends: they stop at the edge, no lead lines there
  for (const id of ["A1", "A3"]) {
    const seg = cl.filter((r) => r.ref === id).map((r) => r.c[1] - r.len_m / 2);
    near(Math.min(...seg), hw, 1e-9, `${id} at the edge`);
    assert.ok(!kinds(ALL.XSDR.twy, "taxi_lead").some((r) => r.ref === id), id);
  }
  // A runs straight through its three junctions
  const a = cl.filter((r) => r.ref === "A");
  assert.equal(a.length, 1);
  near(a[0].len_m, 1524, 1e-9, "A from A1 to A3");
});

// (review L2) A1 and A3 run along the threshold lines of XSDR: a few centimetres of rounding outside the line must not
// paint their yellow centerline across the runway end to the runway centerline
test("taxiway centerline at a runway end: the same cut at the runway edge when the taxiway is nudged ±0.1 m off the threshold line", () => {
  const hw = RW.width_m / 2;
  const ends = (r) => { const f = [Math.sin(r.hdg_deg * D2R), -Math.cos(r.hdg_deg * D2R)]; return [r.c[1] - f[1] * r.len_m / 2, r.c[1] + f[1] * r.len_m / 2]; };
  for (const [id, out] of [["A1", -1], ["A3", 1]]) {
    for (const [d0, d1] of [[0.1, 0.1], [-0.1, -0.1], [0.1, 0], [0, 0.1], [-0.1, 0], [0, -0.1], [0.4, 0.4], [-0.4, 0.1]]) {
      const apt = JSON.parse(JSON.stringify(XSDR));
      const tw = apt.taxiways.find((t) => t.id === id);
      tw.points = [[tw.points[0][0] + out * d0, tw.points[0][1]], [tw.points[1][0] + out * d1, tw.points[1][1]]];
      const h = apt.hold_short.find((x) => x.twy === id);
      h.pos = [h.pos[0] + out * (d0 + (d1 - d0) * (120 - h.pos[1]) / 120), h.pos[1]];
      const cl = taxiwayMarkings(apt, STD).filter((r) => r.ref === id && r.kind === "taxi_cl");
      assert.equal(cl.length, 2, `${id} ${d0},${d1}: the ramp side and the runway side of the hold`);
      const zMin = Math.min(...cl.flatMap(ends));
      near(zMin, hw, 1e-6, `${id} moved ${d0},${d1} m outward: stops at the runway edge`);
    }
  }
});

test("lead-on/lead-off lines: where a taxiway meets the runway away from its ends, both ways, a quarter circle from the edge, then 200 ft 3 ft beside the centerline", () => {
  for (const a of WORLD.airports) {
    const rw = a.runways[0], lay = runwayLayout(rw, STD);
    const ux = (rw.b[0] - rw.a[0]), uz = (rw.b[1] - rw.a[1]), L = Math.hypot(ux, uz);
    const u = [ux / L, uz / L], n = [-u[1], u[0]];
    const lead = kinds(ALL[a.ident].twy, "taxi_lead");
    const mid = a.ident === "XSDR" ? "A2" : "A";
    assert.ok(lead.length > 0 && lead.every((r) => r.ref === mid), a.ident);
    const off = lay.centerline.wid_ft / 2 + 3 + 0.25;   // near edge to near edge 3 ft, the line 6 in
    const par = lead.filter((r) => Math.abs(r.len_m / FT - 200 - 0) < 1e-6 || r.len_m / FT > 150);
    assert.equal(par.length, 2, `${a.ident}: two parallel pieces`);
    for (const r of par) {
      const t = (r.c[0] - rw.a[0]) * n[0] + (r.c[1] - rw.a[1]) * n[1];
      near(Math.abs(t) / FT, off, 1e-6, `${a.ident}: 3 ft from the centerline stripe`);
      near(r.len_m / FT, 200, 1e-6, `${a.ident}: 200 ft`);
      near(Math.abs(Math.cos((r.hdg_deg - lay.hdg_deg) * D2R)), 1, 1e-9, "parallel");
    }
    // the arcs start on the runway edge and their chords turn by equal steps
    const arcs = lead.filter((r) => !par.includes(r));
    assert.equal(arcs.length, 16, `${a.ident}: 8 chords a side`);
    const lats = arcs.map((r) => Math.abs((r.c[0] - rw.a[0]) * n[0] + (r.c[1] - rw.a[1]) * n[1]));
    assert.ok(Math.max(...lats) < rw.width_m / 2 && Math.min(...lats) > off * FT, `${a.ident}: inside the runway, outside the line`);
    // they start at the runway edge, or at the inner side of the edge stripe where the runway has one
    const start = rw.width_m / 2 - (lay.edge ? lay.edge.wid_ft * FT : 0);
    const outer = arcs.map((r) => rectCorners(r).map(([x, z]) => Math.abs((x - rw.a[0]) * n[0] + (z - rw.a[1]) * n[1])));
    // (without an edge stripe the first chord joins the taxiway centerline at the edge: its corners may pass it by half the line)
    assert.ok(Math.max(...outer.flat()) <= start + (lay.edge ? 1e-9 : 0.25 * FT), `${a.ident}: no paint over the edge stripe`);
    assert.ok(Math.max(...outer.flat()) >= start - 0.25 * FT, `${a.ident}: the line starts at the edge (stripe)`);
  }
});
