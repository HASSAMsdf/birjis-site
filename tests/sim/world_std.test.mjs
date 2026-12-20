// node --test tests/sim/ : data/world.json, the Phase 5 additions of step W0 (decisions ق108–ق111): the standards block
// (airport markings, PAPI) where every number names its document and paragraph, the marking category and PAPI type of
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
  assert.deepEqual(Object.keys(S).sort(), ["docs", "markings", "note", "papi"]);
});

test("standards: every entry is {v, doc, ref, verified}; a document entry names a paragraph, table or figure; a game entry is unverified", () => {
  const S = WORLD.standards;
  let n = 0, game = 0;
  for (const block of ["markings", "papi"]) {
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
  assert.ok(n >= 60, `${n} entries`);
  assert.equal(game, 3, "glyphs, iso_shape and outside_cd are the only game entries");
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

test("structures: game boxes on the grass of their airport's flat circle, clear of the runway, a tower only where there is one", () => {
  const kinds = new Set(["tower", "terminal", "hangar"]);
  for (const a of WORLD.airports) {
    const st = a.structures;
    assert.ok(Array.isArray(st) && st.length >= 2, a.ident);
    assert.equal(st.some((s) => s.kind === "tower"), a.towered, `${a.ident}: a tower ⇔ towered`);
    assert.ok(st.some((s) => s.kind === "hangar") && st.some((s) => s.kind === "terminal"), a.ident);
    assert.equal(new Set(st.map((s) => s.id)).size, st.length, `${a.ident} ids`);
    const rw = a.runways[0], u = [(rw.b[0] - rw.a[0]), (rw.b[1] - rw.a[1])], L = Math.hypot(...u);
    const corners = (s) => {
      const h = s.hdg * D2R, f = [Math.sin(h), -Math.cos(h)], r = [Math.cos(h), Math.sin(h)];
      const sz = s.kind === "tower" ? [Math.max(s.size_m[0], s.cab_m[0]), Math.max(s.size_m[1], s.cab_m[1])] : s.size_m;
      const out = [];
      for (const i of [-1, 1]) for (const j of [-1, 1]) out.push([s.pos[0] + i * r[0] * sz[0] / 2 + j * f[0] * sz[1] / 2, s.pos[1] + i * r[1] * sz[0] / 2 + j * f[1] * sz[1] / 2]);
      return out;
    };
    for (const s of st) {
      assert.equal(s.source, GAME, `${a.ident} ${s.id}`);
      assert.ok(kinds.has(s.kind), s.kind);
      assert.ok(s.name_ar && /[\u0600-\u06FF]/.test(s.name_ar), `${a.ident} ${s.id} name`);
      assert.equal(s.size_m.length, 3);
      assert.ok(s.size_m.every((v) => v > 0) && s.hdg >= 0 && s.hdg < 360, `${a.ident} ${s.id}`);
      if (s.kind === "tower") assert.ok(s.cab_m.length === 3 && s.eye_h_m > s.size_m[2] && s.eye_h_m < s.size_m[2] + s.cab_m[2], "tower eye inside the cab");
      for (const [x, z] of [s.pos, ...corners(s)]) {
        assert.equal(G.at(x, z).surf, "grass", `${a.ident} ${s.id}: ${x},${z} on the grass`);
        assert.ok(Math.hypot(x - a.pos[0], z - a.pos[1]) < a.flat_r_m, `${a.ident} ${s.id}: inside the flat circle`);
        // distance to the runway centerline (an infinite line): at least 150 m (game rule of this world)
        const d = Math.abs(((x - rw.a[0]) * u[1] - (z - rw.a[1]) * u[0]) / L);
        assert.ok(d >= 150, `${a.ident} ${s.id}: ${d.toFixed(0)} m from the runway centerline`);
      }
    }
    // no two boxes overlap (their circumscribed circles are apart)
    for (let i = 0; i < st.length; i++) for (let j = i + 1; j < st.length; j++) {
      const ri = Math.hypot(st[i].size_m[0], st[i].size_m[1]) / 2, rj = Math.hypot(st[j].size_m[0], st[j].size_m[1]) / 2;
      assert.ok(Math.hypot(st[i].pos[0] - st[j].pos[0], st[i].pos[1] - st[j].pos[1]) > ri + rj, `${a.ident} ${st[i].id}/${st[j].id}`);
    }
  }
});
