// node --test tests/sim/ : data/world.json, the Phase 5 additions of step W0 (decisions ق108–ق111) and the Phase 6 airfield
// lights (ق164): the standards block (airport markings, PAPI, lights) where every number names its document and paragraph, the marking category and PAPI type of
// every runway end, and the airport structures (game boxes).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { createNav } from "../../sim/nav.js";
import { createGround } from "../../sim/ground.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const WORLD = JSON.parse(fs.readFileSync(ROOT + "data/world.json", "utf8"));
const nav = createNav(WORLD);
const G = createGround(WORLD, nav);
const GAME = "قيمة لعبة";
const D2R = Math.PI / 180;

test("standards: three FAA circulars, each on faa.gov", () => {
  const S = WORLD.standards;
  assert.ok(S && typeof S.note === "string" && S.note.length > 40);
  assert.deepEqual(Object.keys(S.docs).sort(), ["5340-1M", "5340-30J", "5345-28H"]);
  for (const [k, d] of Object.entries(S.docs)) {
    assert.match(d.title, new RegExp("AC 150/" + k.replace("-", "-")), k);
    assert.match(d.url, /^https:\/\/www\.faa\.gov\/documentLibrary\/media\/Advisory_Circular\/[^ ]+\.pdf$/, k);
  }
  assert.deepEqual(Object.keys(S).sort(), ["docs", "lights", "markings", "note", "papi"]);
});

test("standards: every entry is {v, doc, ref, verified}; a document entry names a paragraph, table or figure; a game entry is unverified", () => {
  const S = WORLD.standards;
  let n = 0, game = 0;
  for (const block of ["markings", "papi", "lights"]) {
    for (const [k, e] of Object.entries(S[block])) {
      n++;
      assert.deepEqual(Object.keys(e).sort(), ["doc", "ref", "v", "verified"], `${block}.${k}`);
      assert.ok(e.v !== null && e.v !== undefined, `${block}.${k} value`);
      assert.equal(typeof e.verified, "boolean", `${block}.${k}`);
      assert.ok(typeof e.ref === "string" && e.ref.length >= 4, `${block}.${k} ref`);
      if (e.doc === GAME) { game++; assert.equal(e.verified, false, `${block}.${k}: a game value is never verified`); continue; }
      assert.ok(Object.hasOwn(S.docs, e.doc), `${block}.${k}: unknown doc ${e.doc}`);
      assert.match(e.ref, /§\d|Tables? \d|Figures? [A-Z]?-?\d|Painting Note/, `${block}.${k}: ref names a paragraph, table or figure`);
      // the suffix carries the unit: numbers (or number tables) under a unit key
      if (/_(ft|in|min|deg|cd|sm)$/.test(k)) assert.ok(JSON.stringify(e.v).match(/\d/), `${block}.${k}`);
    }
  }
  assert.ok(n >= 90, `${n} entries`);
  // glyphs, iso_shape and outside_cd; the lights' rwy_h_in, dedupe_ft, lit_times and dot_rel (ق164)
  assert.equal(game, 7, "the game entries");
  const lg = Object.entries(S.lights).filter(([, e]) => e.doc === GAME).map(([k]) => k).sort();
  assert.deepEqual(lg, ["dedupe_ft", "dot_rel", "lit_times", "rwy_h_in"]);
  // every lights entry from a document names 5340-30J (the circular read for them)
  for (const [k, e] of Object.entries(S.lights)) if (e.doc !== GAME) assert.equal(e.doc, "5340-30J", `lights.${k}`);
});

test("standards: the tables are ordered and consistent with each other", () => {
  const M = Object.fromEntries(Object.entries(WORLD.standards.markings).map(([k, e]) => [k, e.v]));
  const P = Object.fromEntries(Object.entries(WORLD.standards.papi).map(([k, e]) => [k, e.v]));
  for (const k of ["threshold_stripes", "aiming_wid_ft", "aiming_inner_ft", "edge_wid_ft"]) {
    for (let i = 1; i < M[k].length; i++) assert.ok(M[k][i][0] > M[k][i - 1][0] && M[k][i][1] > M[k][i - 1][1], k);
  }
  for (const k of ["tdz_one_end", "tdz_both_ends"]) for (let i = 1; i < M[k].length; i++) assert.ok(M[k][i][0] < M[k][i - 1][0] && M[k][i][1] === M[k][i - 1][1] + 1, k);
  // Table 2-3 note 1: 3,995 ft for the precision side (20 + 3,000 + 75 + 900; the sixth pair starts 6 × 500 ft past the
  // threshold marking) and 2,070 ft for the other end (1,020 + 150 + 900)
  const prec = M.threshold_offset_ft + M.tdz_groups.length * M.tdz_step_ft + M.tdz_bar_len_ft + 900;
  assert.equal(prec, 3995);
  assert.equal(prec + M.aiming_start_ft + M.aiming_len_ft + 900, M.tdz_one_end[0][0]);
  assert.equal(2 * prec, M.tdz_both_ends[0][0]);
  // the aiming point and the touchdown zone bars share their inner spacing (§2.7.5 item 3) and the 150 ft scaling (Painting Note No. 6)
  assert.equal(M.tdz_groups[1], 0, "the aiming point takes the second step");
  for (const [w, s] of M.aiming_inner_ft) assert.ok(Math.abs(s / w - 0.48) < 1e-12, `inner ${w}`);
  for (const [w, s] of M.aiming_wid_ft) assert.ok(Math.abs(s / w - 0.2) < 1e-12, `bar ${w}`);
  // the threshold pattern of the 200 ft runway is the 92 ft maximum of §2.5.5 item 3
  const half = (n) => M.threshold_center_gap_ft / 2 + n / 2 * M.threshold_stripe_wid_ft + (n / 2 - 1) * M.threshold_stripe_gap_ft;
  assert.equal(half(16), M.threshold_pattern_max_ft);
  // PAPI: aims symmetric about the path, nearest the runway highest; the lowest on-course unit is below the path
  for (const [t, a] of Object.entries(P.aim_min)) {
    assert.deepEqual(a, [...a].sort((x, y) => y - x), t);
    assert.equal(a.reduce((s, x) => s + x, 0), 0, t);
    assert.ok(a[P.lowest_on_course[t]] < 0 && (P.lowest_on_course[t] === 0 || a[P.lowest_on_course[t] - 1] > 0), t);
  }
  assert.equal(P.iso_h_deg.length, 5);
  for (const k of ["iso_v_deg", "iso_white_cd", "iso_red_cd"]) assert.equal(P[k].length, 5, k);
  P.iso_white_cd.forEach((w, i) => assert.equal(P.iso_red_cd[i] * 2, w, "red is half the white in every contour of Figure 3-1"));
  assert.equal(P.iso_h_deg.at(-1), P.beam_edge_deg);
});

test("standards: the numeral strokes stay inside their boxes, and the boxes have the circular's sizes", () => {
  const M = Object.fromEntries(Object.entries(WORLD.standards.markings).map(([k, e]) => [k, e.v]));
  assert.deepEqual(Object.keys(M.glyphs).sort(), ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]);
  for (const [c, g] of Object.entries(M.glyphs)) {
    assert.equal(g.w, M.designator_w_char_ft[c] ?? M.designator_w_ft, `${c} width`);
    const tall = c === "6" ? [0, M.designator_h69_ft] : c === "9" ? [M.designator_h_ft - M.designator_h69_ft, M.designator_h_ft] : [0, M.designator_h_ft];
    assert.deepEqual(g.t, tall, `${c} height (rule of 69: the 6 grows up, the 9 down)`);
    let lo = Infinity, hi = -Infinity;
    for (const s of g.s) {
      let pts;
      if (s.length === 4) {
        assert.ok(s[2] > s[0] && s[3] > s[1], `${c} stroke ${s}`);
        pts = [[s[0], s[1]], [s[2], s[3]]];
      } else {
        assert.equal(s.length, 5);
        assert.equal(s[4], M.designator_stroke_ft[2], `${c}: diagonal stroke width`);
        const dx = s[2] - s[0], dt = s[3] - s[1], L = Math.hypot(dx, dt), nx = (-dt / L) * s[4] / 2, nt = (dx / L) * s[4] / 2;
        pts = [[s[0] + nx, s[1] + nt], [s[0] - nx, s[1] - nt], [s[2] + nx, s[3] + nt], [s[2] - nx, s[3] - nt]];
      }
      for (const [u, t] of pts) {
        assert.ok(u >= -1e-9 && u <= g.w + 1e-9 && t >= g.t[0] - 1e-9 && t <= g.t[1] + 1e-9, `${c}: ${u},${t} outside its box`);
        lo = Math.min(lo, t); hi = Math.max(hi, t);
      }
      // a straight stroke is a vertical (5 ft) or a horizontal (10 ft) one, or a short serif of the 1
      if (s.length === 4 && !(c === "1" && s[2] - s[0] === 2)) {
        const w = s[2] - s[0], h = s[3] - s[1];
        assert.ok(w === M.designator_stroke_ft[0] || h === M.designator_stroke_ft[1], `${c}: stroke ${s} is ${w} × ${h}`);
      }
    }
    assert.ok(hi - lo >= M.designator_h_ft - 3, `${c} fills its height`);
  }
});

test("runway ends: a marking category from Table 2-1 and a PAPI type; precision only where an ILS serves the end", () => {
  const ils = new Set(WORLD.navaids.filter((n) => n.type === "ILS").map((n) => n.apt + " " + n.rwy));
  for (const a of WORLD.airports) {
    for (const r of a.runways) {
      for (const e of r.ends) {
        assert.ok(["precision", "nonprecision", "visual"].includes(e.marking), `${a.ident} ${e.id}`);
        assert.ok(["L-880", "L-881"].includes(e.papi), `${a.ident} ${e.id}`);
        assert.equal(e.marking === "precision", ils.has(a.ident + " " + e.id), `${a.ident} ${e.id}: precision ⇔ ILS`);
        const hasApp = a.procedures.approaches.some((p) => p.rwy === e.id);
        assert.equal(e.marking !== "visual", hasApp, `${a.ident} ${e.id}: an instrument approach ⇔ not visual`);
      }
    }
  }
  const x = WORLD.airports[0].runways[0].ends;
  assert.deepEqual(x.map((e) => [e.id, e.marking, e.papi]), [["09", "nonprecision", "L-880"], ["27", "precision", "L-880"]]);
});

// ---- exact clearance of the structures from the paved areas (review L3: five sample points per box missed a taxiway
// passing between them). The paved model is sim/ground.js's: runway rectangles (a → b ± width_m/2), taxiway capsules
// (within width_m/2 of a segment), ramp polygons.

// the footprint of a structure: its box (the tower: the larger of the shaft and the cab), corners in order
function footprint(s) {
  const h = s.hdg * D2R, f = [Math.sin(h), -Math.cos(h)], r = [Math.cos(h), Math.sin(h)];
  const sz = s.kind === "tower" ? [Math.max(s.size_m[0], s.cab_m[0]), Math.max(s.size_m[1], s.cab_m[1])] : s.size_m;
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [s.pos[0] + i * r[0] * sz[0] / 2 + j * f[0] * sz[1] / 2, s.pos[1] + i * r[1] * sz[0] / 2 + j * f[1] * sz[1] / 2]);
}
const ptSeg = (p, a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
  const t = l2 > 0 ? Math.min(1, Math.max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l2)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz);
};
const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
const segsCross = (a, b, c, d) => {
  const d1 = cross(c, d, a), d2 = cross(c, d, b), d3 = cross(a, b, c), d4 = cross(a, b, d);
  return ((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0));
};
const segSeg = (a, b, c, d) => (segsCross(a, b, c, d) ? 0 : Math.min(ptSeg(a, c, d), ptSeg(b, c, d), ptSeg(c, a, b), ptSeg(d, a, b)));
const inPoly = (P, p) => {
  let inside = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [xi, zi] = P[i], [xj, zj] = P[j];
    if ((zi > p[1]) !== (zj > p[1]) && p[0] < ((xj - xi) * (p[1] - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
};
const edges = (P) => P.map((p, i) => [p, P[(i + 1) % P.length]]);
// distance between a polygon and a segment (0 when they touch or the segment lies inside)
const polySeg = (P, a, b) => (inPoly(P, a) || inPoly(P, b) ? 0 : Math.min(...edges(P).map(([c, d]) => segSeg(a, b, c, d))));
// distance between two polygons (0 when they overlap or one holds the other)
const polyPoly = (P, Q) => (P.some((p) => inPoly(Q, p)) || Q.some((q) => inPoly(P, q)) ? 0 : Math.min(...edges(P).map(([a, b]) => polySeg(Q, a, b))));

// every structure's clearance from every paved area and every other structure of its airport (m; ≤ 0 = on it)
function clearances(world) {
  const out = [];
  for (const a of world.airports) {
    const boxes = (a.structures || []).map((s) => ({ s, P: footprint(s) }));
    for (const { s, P } of boxes) {
      for (const r of a.runways || []) {
        const L = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]), n = [-(r.b[1] - r.a[1]) / L * r.width_m / 2, (r.b[0] - r.a[0]) / L * r.width_m / 2];
        const R = [[r.a[0] + n[0], r.a[1] + n[1]], [r.b[0] + n[0], r.b[1] + n[1]], [r.b[0] - n[0], r.b[1] - n[1]], [r.a[0] - n[0], r.a[1] - n[1]]];
        out.push({ apt: a.ident, id: s.id, what: "runway " + r.id, d: polyPoly(P, R) });
      }
      for (const t of a.taxiways || []) {
        let d = Infinity;
        for (let i = 1; i < t.points.length; i++) d = Math.min(d, polySeg(P, t.points[i - 1], t.points[i]) - t.width_m / 2);
        out.push({ apt: a.ident, id: s.id, what: "taxiway " + t.id, d });
      }
      for (const r of a.ramps || []) out.push({ apt: a.ident, id: s.id, what: "ramp " + r.id, d: polyPoly(P, r.points) });
    }
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      out.push({ apt: a.ident, id: boxes[i].s.id, what: "structure " + boxes[j].s.id, d: polyPoly(boxes[i].P, boxes[j].P) });
    }
  }
  return out;
}

test("structures: game boxes on the grass of their airport's flat circle, clear of the runway, a tower only where there is one", () => {
  const kinds = new Set(["tower", "terminal", "hangar"]);
  for (const a of WORLD.airports) {
    const st = a.structures;
    assert.ok(Array.isArray(st) && st.length >= 2, a.ident);
    assert.equal(st.some((s) => s.kind === "tower"), a.towered, `${a.ident}: a tower ⇔ towered`);
    assert.ok(st.some((s) => s.kind === "hangar") && st.some((s) => s.kind === "terminal"), a.ident);
    assert.equal(new Set(st.map((s) => s.id)).size, st.length, `${a.ident} ids`);
    const rw = a.runways[0], u = [(rw.b[0] - rw.a[0]), (rw.b[1] - rw.a[1])], L = Math.hypot(...u);
    for (const s of st) {
      assert.equal(s.source, GAME, `${a.ident} ${s.id}`);
      assert.ok(kinds.has(s.kind), s.kind);
      assert.ok(s.name_ar && /[\u0600-\u06FF]/.test(s.name_ar), `${a.ident} ${s.id} name`);
      assert.equal(s.size_m.length, 3);
      assert.ok(s.size_m.every((v) => v > 0) && s.hdg >= 0 && s.hdg < 360, `${a.ident} ${s.id}`);
      if (s.kind === "tower") assert.ok(s.cab_m.length === 3 && s.eye_h_m > s.size_m[2] && s.eye_h_m < s.size_m[2] + s.cab_m[2], "tower eye inside the cab");
      for (const [x, z] of [s.pos, ...footprint(s)]) {
        assert.ok(Math.hypot(x - a.pos[0], z - a.pos[1]) < a.flat_r_m, `${a.ident} ${s.id}: inside the flat circle`);
        // distance to the runway centerline (an infinite line): at least 150 m (game rule of this world)
        const d = Math.abs(((x - rw.a[0]) * u[1] - (z - rw.a[1]) * u[0]) / L);
        assert.ok(d >= 150, `${a.ident} ${s.id}: ${d.toFixed(0)} m from the runway centerline`);
      }
    }
  }
  // the whole footprint clear of every runway, taxiway and ramp, and of the other structures (exact geometry)
  const c = clearances(WORLD);
  const pairs = WORLD.airports.reduce((n, a) => { const k = a.structures.length; return n + k * (a.runways.length + a.taxiways.length + a.ramps.length) + (k * (k - 1)) / 2; }, 0);
  assert.equal(c.length, pairs, "every pair checked");
  for (const x of c) assert.ok(x.d > 0, `${x.apt} ${x.id}: ${x.d.toFixed(2)} m from ${x.what}`);
  // and sim/ground.js agrees: grass on a 0.5 m grid over every footprint
  for (const a of WORLD.airports) for (const s of a.structures) {
    const P = footprint(s), xs = P.map((p) => p[0]), zs = P.map((p) => p[1]);
    for (let x = Math.min(...xs); x <= Math.max(...xs); x += 0.5) for (let z = Math.min(...zs); z <= Math.max(...zs); z += 0.5) {
      if (inPoly(P, [x, z])) assert.equal(G.at(x, z).surf, "grass", `${a.ident} ${s.id}: ${x},${z}`);
    }
  }
});

test("structures clearance check: it finds a taxiway, a ramp or a box passing between the sample points of a footprint", () => {
  const W = JSON.parse(JSON.stringify(WORLD));
  const X = W.airports[0];
  // the review's probe: a 10.7 m taxiway under the XSDR terminal (50 × 14 m at [0, 280]) between its centre and corners
  X.taxiways.push({ id: "B", points: [[12, 262], [12, 300]], width_m: 10.7 });
  // a narrow ramp across the hangar HGR1 (30 × 20 m at [-105, 282]), no corner and not its centre inside
  X.ramps.push({ id: "THIN", points: [[-125, 288], [-85, 288], [-85, 290], [-125, 290]] });
  // the cab of the tower (9 × 9 m) reaching a box placed against its 6 m shaft
  X.structures.push({ id: "SHED", kind: "hangar", name_ar: "مخزن", pos: [-200 + 3 + 3.5, 330], hdg: 0, size_m: [6, 6, 3], source: GAME });
  const bad = clearances(W).filter((x) => !(x.d > 0)).map((x) => `${x.id}~${x.what}`).sort();
  assert.deepEqual(bad, ["HGR1~ramp THIN", "TERM~taxiway B", "TWR~structure SHED"]);
  const G2 = createGround(W, createNav(W));
  assert.equal(G2.at(12, 280).surf, "paved", "the probe's taxiway is paved under the terminal");
});
