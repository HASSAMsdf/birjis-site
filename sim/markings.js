// Airport surface markings as flat rectangles (Node + browser): the painted runway and taxiway markings of one airport of
// data/world.json, laid out by the FAA's rules (AC 150/5340-1M) with the dimensions of world.standards.markings (each one
// carries its paragraph there). Contract: «Phase 5, W0–W2» at the end of docs/flight-contract.md; decisions ق108, ق109.
// Pure: no DOM, no three.js, no JSON import, no Math.random, no Date.now, no state; the same inputs give the same output
// and the inputs are never changed.
//
// runwayMarkings(rwy, std) → [rect]       one runway of world.airports[].runways, both ends
// taxiwayMarkings(apt, std) → [rect]      the taxiway centerlines (with the lead-on/lead-off lines onto the runway) and
//                                         the runway holding position markings of one airport
// runwayLayout(rwy, std) → layout          the same runway markings as stations in feet (what tests and charts read)
//   std = world.standards (or its markings block); the entries may be {v, doc, ref, verified} or bare values.
//   rect = { kind, ref, c: [x, z], len_m, wid_m, hdg_deg, color }: a rectangle on the ground of the world frame (x east,
//   z south, metres) centred at c, len_m along the heading hdg_deg (degrees clockwise from north, [0, 360)) and wid_m
//   across it; color "white" | "yellow". kind: runway "threshold" | "designator" | "centerline" | "aiming" | "tdz" |
//   "edge"; taxiway "taxi_cl" | "taxi_lead" | "hold". ref = the runway end ("27") or "09/27" for the runway-long
//   marks; the taxiway id for taxiway marks.
//
// Rules (AC 150/5340-1M; numbers in world.standards.markings; the choices are ق109). The circular's length rules (Table
// 2-1 note 3, §2.6.5, Tables 2-3 and 2-4) read the runway's published len_ft; the paint is laid on the drawn thresholds.
// - Each runway end has a category (end.marking: precision | nonprecision | visual); Table 2-1 says which markings it
//   needs (required). A non-precision end gets the aiming point only on runways of aiming_np_min_rwy_ft or more.
// - Threshold: stripes threshold_stripe_len_ft long from threshold_offset_ft past the threshold; their number from
//   Table 2-2 for a standard width, else the stripe-gap pattern continued until the outer stripe is threshold_edge_min_ft
//   from the edge (never past threshold_pattern_max_ft); the two nearest the centerline threshold_center_gap_ft apart.
// - Designator: the end's number without a leading zero ("09" is painted 9), base designator_gap_ft past the threshold
//   marking (designator_visual_ft past the threshold where there is none), centred on the centerline, read by the pilot
//   landing on that end; the numeral strokes are the game drawing of markings.glyphs. Letters and a lone 1 throw.
// - Centerline: from designator_gap_ft past each designator (its 60 ft height; the 3 ft tips of 6 and 9 ignored), stripes
//   and gaps of the standard length from each end; the section at the middle has m stripes and m + 1 gaps shortened
//   uniformly by one factor f (stripes ≥ centerline_min_stripe_ft, gaps ≥ centerline_min_gap_ft), §2.4.5 item 3: the
//   most full stripes from the ends, then the fewest middle stripes. Width by the highest category of the two ends.
//   Short runways where that rule fits nothing take the fallbacks of centerlinePattern (shorter gaps, one centred stripe,
//   none under 80 ft); a runway whose two ends' markings leave no room throws ("too short").
// - Aiming point: aiming_start_ft from the threshold, aiming_len_ft (aiming_len_short_ft on runways under
//   aiming_long_rwy_ft), bar width and inner spacing by the runway width (aiming_wid_ft, aiming_inner_ft, proportional
//   between the rows).
// - Touchdown zone (precision ends): the groupings tdz_groups at threshold_offset_ft + (k + 1)·tdz_step_ft; Table 2-3 (one
//   end with them) or Table 2-4 (both) leaves out the groupings nearest the midpoint; bars tdz_bar_len_ft long, width and
//   spacing scaled by width/150 below 150 ft, the inner spacing of the aiming point.
// - Edge stripes on runways with a precision end, the full length, outer side on the pavement edge, continuous past the
//   taxiways (§2.8.5 item 2).
// - Taxiway centerline: along every taxiway segment, straight through the intersections (no fillets in this world), cut
//   at the runway edge; interrupted by the holding position marking (hold_cl_gap_rwy_ft on the runway side,
//   hold_cl_gap_hold_ft on the holding side). A taxiway that meets a runway away from its ends (more than its own width
//   from a threshold, at right angles) gets lead-on/lead-off lines both ways: a quarter circle from the runway edge to a
//   line lead_offset_ft (near edge to near edge) beside the runway centerline stripes, then lead_parallel_ft parallel;
//   interrupted across the runway edge stripes (they stay continuous, §2.8.5 item 2). The circle's radius (runway half
//   width less that offset) is a game choice: this world has no fillets to start it earlier.
// - Holding position (Pattern A): across the taxiway, from the runway side dash, dash, solid, solid (hold_pattern),
//   lines and spaces hold_line_ft (hold_line_small_ft at an airport without a tower), the holding side of the last solid
//   line on hold_short.pos (its foot on the taxiway centerline); dashes hold_dash_ft with equal spaces, one centred on the
//   taxiway centerline, cut at the taxiway edges.

import { FT } from "./atmosphere.js";

// numerical method only: chords per quarter circle of a lead-on/lead-off line (the line is drawn as straight pieces)
const ARC_CHORDS = 8;
// numerical method only: tolerance (ft or m) of the layout comparisons
const EPS = 1e-9;
// numerical method only: a taxiway meets a runway "at right angles" within this many degrees (lead lines need it)
const PERP_TOL_DEG = 1;
// data tolerance (m): a taxiway centerline within this of a runway's threshold line counts as on it (the file rounds to
// 0.1 m; the hold matching takes the same 0.5 m). Review L2: an exact test let 5 cm outside the line paint the yellow
// line along the runway end to the runway centerline
const ON_END_M = 0.5;

const D2R = Math.PI / 180;
const CAT_RANK = { visual: 0, nonprecision: 1, precision: 2 };

const isObj = (o) => o && typeof o === "object" && !Array.isArray(o);
const unwrap1 = (e) => (isObj(e) && "v" in e && "doc" in e ? e.v : e);

// the plain values of a standards block: { key: value } (an entry {v, doc, ref, verified} gives its v)
export function stdValues(block) {
  if (!isObj(block)) throw new Error("markings: stdValues(block) needs an object");
  const o = {};
  for (const [k, e] of Object.entries(block)) o[k] = unwrap1(e);
  return o;
}
function markStd(std) {
  if (!isObj(std)) throw new Error("markings: needs world.standards or its markings block");
  const b = isObj(std.markings) && !("v" in std.markings) ? std.markings : std;
  const M = stdValues(b);
  for (const k of ["threshold_stripes", "centerline_stripe_ft", "glyphs", "required", "hold_pattern"]) {
    if (M[k] === undefined) throw new Error("markings: the standards have no markings." + k);
  }
  return M;
}

const norm360 = (h) => { const n = ((h % 360) + 360) % 360; return n >= 360 - 1e-12 ? 0 : n + 0; };
const hdgOf = (dx, dz) => norm360(Math.atan2(dx, -dz) / D2R);
const fwd = (hdg) => [Math.sin(hdg * D2R), -Math.cos(hdg * D2R)];
const rgt = (hdg) => [Math.cos(hdg * D2R), Math.sin(hdg * D2R)];

// proportional value of a [[width_ft, value], ...] table (clamped at both ends)
function interp(table, x) {
  if (x <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) {
    if (x <= table[i][0]) { const [x0, y0] = table[i - 1], [x1, y1] = table[i]; return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0); }
  }
  return table[table.length - 1][1];
}
// the value of the last row whose key is ≤ x (a "from this width on" table)
function stepVal(table, x) {
  let v = table[0][1];
  for (const [k, y] of table) if (x + EPS >= k) v = y;
  return v;
}

// lateral centres (ft, > 0 = right of the centerline) of the threshold stripes of a runway wid_ft wide
export function thresholdStripes(wid_ft, M) {
  const sw = M.threshold_stripe_wid_ft, gap = M.threshold_stripe_gap_ft, cg = M.threshold_center_gap_ft;
  const row = M.threshold_stripes.find(([w]) => Math.abs(w - wid_ft) < EPS);
  let n;
  if (row) n = row[1] / 2;
  else {
    const half = (k) => cg / 2 + k * sw + (k - 1) * gap;   // outer edge of the k-th stripe from the centerline
    n = 0;
    while (half(n + 1) <= Math.min(wid_ft / 2 - M.threshold_edge_min_ft, M.threshold_pattern_max_ft) + EPS) n++;
  }
  const out = [];
  for (let i = n - 1; i >= 0; i--) out.push(-(cg / 2 + i * (sw + gap) + sw / 2));
  for (let i = 0; i < n; i++) out.push(cg / 2 + i * (sw + gap) + sw / 2);
  return out;
}

// the painted designator of an end id: "09" → "9"; letters (L, C, R) and a lone 1 are not drawn yet (throw)
export function designatorText(id) {
  const s = String(id);
  if (!/^\d{1,2}$/.test(s)) throw new Error(`markings: runway designator "${s}" (letters are not drawn yet)`);
  const t = String(Number(s));
  if (t === "1") throw new Error("markings: a lone numeral 1 (runway 1) is not drawn yet");
  if (t === "0" || Number(s) > 36) throw new Error(`markings: runway designator "${s}"`);
  return t;
}

// the centerline stripes between two stations (ft): k full stripes and k − 1 full gaps from each end, then a middle
// section of m stripes and m + 1 gaps shortened by f (§2.4.5 item 3). Most k first, then fewest m. Every length of
// 560 ft or more has one with k ≥ 1 (the middle sections of m ≥ 2 cover every length from 320 ft up).
// Shorter lines (review L1) take, in this order: the same rule with no full stripes (fit "uniform", k = 0); the stripes at
// the uniform rule's shortest and the gaps shortened further, to centerline_min_gap_ft ("short_gaps": with today's
// numbers 200–213 and 320–347 ft); one full stripe in the middle, the spare length shared by the two gaps beside the
// designators ("centred": 120–200 ft); no stripe under the shortest stripe ("none": under 80 ft). A negative length (the
// two ends' markings meet) throws. → { k, m, f (the stripe factor), f_gap (the gap factor), fit, stripes: [[from, to]] }
export function centerlinePattern(from_ft, to_ft, M) {
  const S = M.centerline_stripe_ft, G = M.centerline_gap_ft;
  const fMin = Math.max(M.centerline_min_stripe_ft / S, M.centerline_min_gap_ft / G);
  const fGapOnly = M.centerline_min_gap_ft / G;
  const avail = to_ft - from_ft;
  if (!Number.isFinite(avail) || avail < -EPS) {
    throw new Error(`markings: no room for a centerline (${Number.isFinite(avail) ? avail.toFixed(1) : avail} ft): the runway is too short for the markings of its ends`);
  }
  for (let k = Math.floor((avail + G) / (2 * (S + G))) + 1; k >= 1; k--) {
    const C = avail - 2 * (k * S + (k - 1) * G);
    if (C < -EPS) continue;
    for (let m = 0; m <= 2 * k + 4; m++) {
      const full = m * S + (m + 1) * G, f = C / full;
      if (f > 1 + EPS) continue;
      if (f < (m === 0 ? fGapOnly : fMin) - EPS) break;
      const st = [];
      let s = from_ft;
      for (let i = 0; i < k; i++) { st.push([s, s + S]); s += S + G; }
      s -= G;
      s += G * f;
      for (let i = 0; i < m; i++) { st.push([s, s + S * f]); s += (S + G) * f; }
      let e = to_ft;
      const tail = [];
      for (let i = 0; i < k; i++) { tail.push([e - S, e]); e -= S + G; }
      st.push(...tail.reverse());
      return { k, m, f, f_gap: f, fit: "uniform", stripes: st };
    }
  }
  // a short runway (under about 560 ft of centerline): no full stripe fits beside the middle section, so the whole line is
  // one shortened section of m stripes and m − 1 gaps
  for (let m = 1; m <= 8; m++) {
    const f = avail / (m * S + (m - 1) * G);
    if (f > 1 + EPS) continue;
    if (f < fMin - EPS) break;
    const st = [];
    for (let i = 0, s = from_ft; i < m; i++, s += (S + G) * f) st.push([s, s + S * f]);
    return { k: 0, m, f, f_gap: f, fit: "uniform", stripes: st };
  }
  // still none: §2.4.5 item 3 asks the shortened stripes ≥ centerline_min_stripe_ft and gaps ≥ centerline_min_gap_ft;
  // one factor for both (above) is our stricter reading. Here the stripes stay at the uniform rule's shortest and the gaps
  // shorten further: the pattern nearest the uniform one (still one stripe length and one gap length)
  const sLo = S * fMin;
  for (let m = 2; m <= 8; m++) {
    const g = (avail - m * sLo) / (m - 1);
    if (g > G * fMin + EPS) continue;
    if (g < M.centerline_min_gap_ft - EPS) break;
    const st = [];
    for (let i = 0, s = from_ft; i < m; i++, s += sLo + g) st.push([s, s + sLo]);
    return { k: 0, m, f: fMin, f_gap: g / G, fit: "short_gaps", stripes: st };
  }
  // longer than one full stripe, shorter than two of the shortest with the shortest gap: one full stripe in the middle;
  // the spare length goes half to each gap beside a designator (each grows by less than (sLo + min gap) / 2)
  if (avail >= S - EPS) {
    const s0 = from_ft + (avail - S) / 2;
    return { k: 0, m: 1, f: 1, f_gap: 1, fit: "centred", stripes: [[s0, s0 + S]] };
  }
  // shorter than the shortest stripe: no centerline stripe fits (the uniform rule covers sLo … S)
  return { k: 0, m: 0, f: 0, f_gap: 0, fit: "none", stripes: [] };
}

function runwayGeom(rwy) {
  if (!isObj(rwy) || !Array.isArray(rwy.ends) || rwy.ends.length !== 2) throw new Error("markings: a runway with two ends");
  const [A, B] = rwy.ends;
  const pa = A.thr || rwy.a, pb = B.thr || rwy.b;
  const dx = pb[0] - pa[0], dz = pb[1] - pa[1], L = Math.hypot(dx, dz);
  if (!(L > 0)) throw new Error("markings: runway " + rwy.id + " has no length");
  const width_m = Number.isFinite(rwy.width_m) ? rwy.width_m : rwy.wid_ft * FT;
  const wid_ft = Number.isFinite(rwy.wid_ft) ? rwy.wid_ft : Math.round(width_m / FT);
  // the tables of the circular go by the published distance between the thresholds (len_ft) when the runway gives it; the
  // stations of the paint go by the drawn length (the two may differ by a few tenths of a foot)
  const rule_ft = Number.isFinite(rwy.len_ft) ? rwy.len_ft : L / FT;
  return { A, B, pa, pb, L, len_ft: L / FT, rule_ft, u: [dx / L, dz / L], hdg: hdgOf(dx, dz), width_m, wid_ft };
}

export function runwayLayout(rwy, std) {
  const M = markStd(std);
  const g = runwayGeom(rwy);
  const cats = [g.A, g.B].map((e) => {
    if (!(e.marking in CAT_RANK)) throw new Error(`markings: runway end ${e.id} has no marking category`);
    return e.marking;
  });
  const needs = (cat, what) => (M.required[cat] || []).includes(what);
  const clCat = CAT_RANK[cats[0]] >= CAT_RANK[cats[1]] ? cats[0] : cats[1];
  const tdzEnds = cats.filter((c) => needs(c, "tdz")).length;
  const sideFac = Math.min(1, g.wid_ft / 150);
  const ends = [g.A, g.B].map((e, i) => {
    const cat = cats[i];
    const text = designatorText(e.id);
    const thr = needs(cat, "threshold")
      ? { from_ft: M.threshold_offset_ft, to_ft: M.threshold_offset_ft + M.threshold_stripe_len_ft, lat_ft: thresholdStripes(g.wid_ft, M), wid_ft: M.threshold_stripe_wid_ft }
      : null;
    const base = thr ? thr.to_ft + M.designator_gap_ft : M.designator_visual_ft;
    const chars = [...text].map((c) => {
      const gl = M.glyphs[c];
      if (!gl) throw new Error(`markings: no glyph for "${c}"`);
      return { c, w: gl.w };
    });
    const W = chars.reduce((s, ch) => s + ch.w, 0) + M.designator_space_ft * (chars.length - 1);
    let aiming = null;
    if (needs(cat, "aiming") && (cat !== "nonprecision" || g.rule_ft + EPS >= M.aiming_np_min_rwy_ft)) {
      aiming = {
        from_ft: M.aiming_start_ft,
        len_ft: g.rule_ft + EPS >= M.aiming_long_rwy_ft ? M.aiming_len_ft : M.aiming_len_short_ft,
        wid_ft: interp(M.aiming_wid_ft, g.wid_ft),
        inner_ft: interp(M.aiming_inner_ft, g.wid_ft),
      };
    }
    let tdz = null;
    if (needs(cat, "tdz")) {
      const table = tdzEnds === 2 ? M.tdz_both_ends : M.tdz_one_end;
      let drop = null;
      for (const [d, n] of table) if (g.rule_ft + EPS >= d) { drop = n; break; }
      const groupings = M.tdz_groups.map((n, k) => ({ k, n })).filter((x) => x.n > 0);
      if (drop === null) drop = groupings.length;   // shorter than the tables: no bars (only the aiming point)
      const keep = groupings.slice(0, Math.max(0, groupings.length - drop));
      const bw = M.tdz_bar_wid_150_ft * sideFac, bs = M.tdz_bar_space_150_ft * sideFac;
      const inner = interp(M.aiming_inner_ft, g.wid_ft);
      tdz = {
        dropped: drop, bar_len_ft: M.tdz_bar_len_ft, bar_wid_ft: bw, bar_space_ft: bs, inner_ft: inner,
        groups: keep.map(({ k, n }) => {
          const lat = [];
          for (let j = 0; j < n; j++) { const o = inner / 2 + j * (bw + bs) + bw / 2; lat.push(-o, o); }
          lat.sort((a, b) => a - b);
          return { k, at_ft: M.threshold_offset_ft + (k + 1) * M.tdz_step_ft, bars: n, lat_ft: lat };
        }),
      };
    }
    return {
      id: e.id, cat, hdg_deg: i === 0 ? g.hdg : norm360(g.hdg + 180), thr_w: i === 0 ? g.pa : g.pb,
      threshold: thr, designator: { text, base_ft: base, width_ft: W, chars }, aiming, tdz,
      cl_from_ft: base + M.designator_h_ft + M.designator_gap_ft,
    };
  });
  const cl = centerlinePattern(ends[0].cl_from_ft, g.len_ft - ends[1].cl_from_ft, M);
  const edgeNeeded = cats.some((c) => needs(c, "edge"));
  return {
    id: rwy.id, len_ft: g.len_ft, rule_len_ft: g.rule_ft, wid_ft: g.wid_ft, width_m: g.width_m, hdg_deg: g.hdg, cl_cat: clCat,
    ends,
    centerline: { ...cl, wid_ft: M.centerline_wid_ft[clCat] },
    edge: edgeNeeded ? { wid_ft: stepVal(M.edge_wid_ft, g.wid_ft) } : null,
  };
}

// a rectangle in the frame of a runway end: s_ft along the landing direction from its threshold, t_ft across (> 0 right),
// len along the direction rotated by rot_deg (clockwise)
function endRect(kind, ref, color, end, s_ft, t_ft, len_ft, wid_ft, rot_deg = 0) {
  const f = fwd(end.hdg_deg), r = rgt(end.hdg_deg);
  const s = s_ft * FT, t = t_ft * FT;
  return {
    kind, ref,
    c: [end.thr_w[0] + f[0] * s + r[0] * t, end.thr_w[1] + f[1] * s + r[1] * t],
    len_m: len_ft * FT, wid_m: wid_ft * FT, hdg_deg: norm360(end.hdg_deg + rot_deg), color,
  };
}

export function runwayMarkings(rwy, std) {
  const M = markStd(std);
  const lay = runwayLayout(rwy, M);
  const W = M.rwy_color;
  const out = [];
  for (const e of lay.ends) {
    if (e.threshold) {
      const T = e.threshold;
      for (const lat of T.lat_ft) out.push(endRect("threshold", e.id, W, e, (T.from_ft + T.to_ft) / 2, lat, T.to_ft - T.from_ft, T.wid_ft));
    }
    const D = e.designator;
    let U = 0;
    for (const ch of D.chars) {
      const gl = M.glyphs[ch.c];
      for (const st of gl.s) {
        if (st.length === 4) {
          const [u0, t0, u1, t1] = st;
          out.push(endRect("designator", e.id, W, e, D.base_ft + (t0 + t1) / 2, U + (u0 + u1) / 2 - D.width_ft / 2, t1 - t0, u1 - u0));
        } else {
          const [ua, ta, ub, tb, w] = st;
          const du = ub - ua, dt = tb - ta;
          out.push(endRect("designator", e.id, W, e, D.base_ft + (ta + tb) / 2, U + (ua + ub) / 2 - D.width_ft / 2, Math.hypot(du, dt), w, Math.atan2(du, dt) / D2R));
        }
      }
      U += ch.w + M.designator_space_ft;
    }
    if (e.aiming) {
      const A = e.aiming, o = A.inner_ft / 2 + A.wid_ft / 2;
      for (const lat of [-o, o]) out.push(endRect("aiming", e.id, W, e, A.from_ft + A.len_ft / 2, lat, A.len_ft, A.wid_ft));
    }
    if (e.tdz) {
      for (const gr of e.tdz.groups) for (const lat of gr.lat_ft) out.push(endRect("tdz", e.id, W, e, gr.at_ft + e.tdz.bar_len_ft / 2, lat, e.tdz.bar_len_ft, e.tdz.bar_wid_ft));
    }
  }
  const e0 = lay.ends[0];
  for (const [a, b] of lay.centerline.stripes) out.push(endRect("centerline", lay.id, W, e0, (a + b) / 2, 0, b - a, lay.centerline.wid_ft));
  if (lay.edge) {
    const o = lay.width_m / 2 / FT - lay.edge.wid_ft / 2;
    for (const lat of [-o, o]) out.push(endRect("edge", lay.id, W, e0, lay.len_ft / 2, lat, lay.len_ft, lay.edge.wid_ft));
  }
  return out;
}

// ---- taxiways ----

// the part [t0, t1] (0..1) of segment p→q inside the rectangle of a runway (Liang–Barsky), or null. Along the runway the
// rectangle reaches ON_END_M past each threshold line, so a centerline lying on that line within the file's rounding is
// cut at the runway's side edges as one lying exactly on it; across the runway the cut is at the pavement edge exactly
function clipRunway(p, q, R) {
  const d = [q[0] - p[0], q[1] - p[1]];
  const ps = (p[0] - R.a[0]) * R.u[0] + (p[1] - R.a[1]) * R.u[1], ds = d[0] * R.u[0] + d[1] * R.u[1];
  const pt = (p[0] - R.a[0]) * R.n[0] + (p[1] - R.a[1]) * R.n[1], dt = d[0] * R.n[0] + d[1] * R.n[1];
  let t0 = 0, t1 = 1;
  for (const [pp, dd, lo, hi] of [[ps, ds, -ON_END_M, R.len + ON_END_M], [pt, dt, -R.hw, R.hw]]) {
    if (Math.abs(dd) < 1e-12) { if (pp < lo - 1e-9 || pp > hi + 1e-9) return null; continue; }
    let a = (lo - pp) / dd, b = (hi - pp) / dd;
    if (a > b) [a, b] = [b, a];
    t0 = Math.max(t0, a); t1 = Math.min(t1, b);
    if (t0 > t1) return null;
  }
  return t1 - t0 > 1e-12 ? [t0, t1] : null;
}

function subtract(intervals, [a, b]) {
  const out = [];
  for (const [x, y] of intervals) {
    if (b <= x || a >= y) { out.push([x, y]); continue; }
    if (a > x) out.push([x, a]);
    if (b < y) out.push([b, y]);
  }
  return out;
}

const lineRect = (kind, ref, color, p, q, wid_m, extra_m = 0) => {
  const dx = q[0] - p[0], dz = q[1] - p[1];
  return { kind, ref, c: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], len_m: Math.hypot(dx, dz) + extra_m, wid_m, hdg_deg: hdgOf(dx, dz), color };
};

export function taxiwayMarkings(apt, std) {
  const M = markStd(std);
  if (!isObj(apt)) throw new Error("markings: taxiwayMarkings(airport, std)");
  const Y = M.twy_color;
  const lineW = M.taxi_cl_wid_ft * FT;
  const holdW = (apt.towered ? M.hold_line_ft : M.hold_line_small_ft) * FT;
  const runways = (apt.runways || []).map((r) => {
    const g = runwayGeom(r), lay = runwayLayout(r, M);
    return { id: r.id, a: g.pa, u: g.u, n: [-g.u[1], g.u[0]], len: g.L, hw: g.width_m / 2, hdg: g.hdg, clHalf_m: (lay.centerline.wid_ft * FT) / 2, edge_m: lay.edge ? lay.edge.wid_ft * FT : 0 };
  });
  const out = [];
  for (const tw of apt.taxiways || []) {
    const hw = tw.width_m / 2;
    const holds = (apt.hold_short || []).filter((h) => h.twy === tw.id);
    for (let i = 1; i < tw.points.length; i++) {
      const p = tw.points[i - 1], q = tw.points[i];
      const dx = q[0] - p[0], dz = q[1] - p[1], segL = Math.hypot(dx, dz);
      if (!(segL > 0)) continue;
      const d = [dx / segL, dz / segL];
      let keep = [[0, segL]];
      // the runway parts: cut, and where the centerline meets the runway away from its ends, lead lines both ways
      for (const R of runways) {
        const cut = clipRunway(p, q, R);
        if (!cut) continue;
        keep = subtract(keep, [cut[0] * segL, cut[1] * segL]);
        for (const tEdge of [cut[0], cut[1]]) {
          if (tEdge <= 1e-12 || tEdge >= 1 - 1e-12) continue;            // the segment ends inside: no edge crossing there
          const E = [p[0] + dx * tEdge, p[1] + dz * tEdge];
          const s = (E[0] - R.a[0]) * R.u[0] + (E[1] - R.a[1]) * R.u[1];
          const sig = Math.sign((E[0] - R.a[0]) * R.n[0] + (E[1] - R.a[1]) * R.n[1]);
          if (Math.min(s, R.len - s) <= tw.width_m) continue;             // at a runway end: the centerline stops at the edge
          const cosA = Math.abs(d[0] * R.u[0] + d[1] * R.u[1]);
          if (cosA > Math.sin(PERP_TOL_DEG * D2R)) continue;              // not at right angles: no lead lines (none in this world)
          const o = R.clHalf_m + M.lead_offset_ft * FT + lineW / 2;
          const rad = R.hw - o;
          if (!(rad > lineW)) continue;
          const P = (ss, tt) => [R.a[0] + R.u[0] * ss + R.n[0] * tt, R.a[1] + R.u[1] * ss + R.n[1] * tt];
          // the line is interrupted across the runway edge stripe: it starts half its width inside the stripe's inner side
          const th0 = R.edge_m > 0 ? Math.asin(Math.min(1, (R.edge_m + lineW / 2) / rad)) : 0;
          for (const dir of [1, -1]) {
            const cs = s + dir * rad, ct = sig * R.hw;
            const dth = (Math.PI / 2 - th0) / ARC_CHORDS;
            let prev = P(cs - dir * rad * Math.cos(th0), ct - sig * rad * Math.sin(th0));
            for (let k = 1; k <= ARC_CHORDS; k++) {
              const th = th0 + k * dth;
              const cur = P(cs - dir * rad * Math.cos(th), ct - sig * rad * Math.sin(th));
              out.push(lineRect("taxi_lead", tw.id, Y, prev, cur, lineW, lineW * Math.tan(dth / 2)));
              prev = cur;
            }
            out.push(lineRect("taxi_lead", tw.id, Y, prev, P(cs + dir * M.lead_parallel_ft * FT, sig * o), lineW));
          }
        }
      }
      // the holding position markings on this segment
      for (const h of holds) {
        const along = (h.pos[0] - p[0]) * d[0] + (h.pos[1] - p[1]) * d[1];
        const off = Math.abs((h.pos[0] - p[0]) * d[1] - (h.pos[1] - p[1]) * d[0]);
        if (off > 0.5 || along < -EPS || along > segL + EPS) continue;
        const hp = [p[0] + d[0] * along, p[1] + d[1] * along];          // on the centerline (the file rounds to 0.1 m)
        // the runway side: toward the runway the hold protects (the nearer end of the segment to that runway's centerline)
        const R = runways.find((r) => r.id === h.rwy || r.id.split("/").includes(h.rwy)) || runways[0];
        const latOf = (pt) => Math.abs((pt[0] - R.a[0]) * R.n[0] + (pt[1] - R.a[1]) * R.n[1]);
        const toQ = latOf(q) < latOf(p) ? 1 : -1;                       // +1: the runway is toward q
        const dh = [d[0] * toQ, d[1] * toQ];
        const n = [-dh[1], dh[0]];
        const pat = M.hold_pattern;                                       // from the runway side
        const nL = pat.length;
        for (let j = 0; j < nL; j++) {
          const iFromHold = nL - 1 - j;
          const r0 = 2 * holdW * iFromHold, rc = r0 + holdW / 2;
          const c = [hp[0] + dh[0] * rc, hp[1] + dh[1] * rc];
          if (pat[j] === "solid") {
            out.push({ kind: "hold", ref: tw.id, c, len_m: holdW, wid_m: tw.width_m, hdg_deg: hdgOf(dh[0], dh[1]), color: Y });
          } else {
            const dash = M.hold_dash_ft * FT;
            const kMax = Math.ceil(hw / (2 * dash)) + 1;
            for (let k = -kMax; k <= kMax; k++) {
              const a = Math.max(-hw, k * 2 * dash - dash / 2), b = Math.min(hw, k * 2 * dash + dash / 2);
              if (b - a < 0.01) continue;
              const m = (a + b) / 2;
              out.push({ kind: "hold", ref: tw.id, c: [c[0] + n[0] * m, c[1] + n[1] * m], len_m: holdW, wid_m: b - a, hdg_deg: hdgOf(dh[0], dh[1]), color: Y });
            }
          }
        }
        // the centerline gaps: hold side ends hold_cl_gap_hold_ft before the solid line, runway side starts
        // hold_cl_gap_rwy_ft after the dashed line
        const span = 2 * holdW * (nL - 1) + holdW;
        const gH = M.hold_cl_gap_hold_ft * FT, gR = M.hold_cl_gap_rwy_ft * FT;
        const lo = toQ > 0 ? along - gH : along - span - gR;
        const hi = toQ > 0 ? along + span + gR : along + gH;
        keep = subtract(keep, [lo, hi]);
      }
      for (const [a, b] of keep) {
        if (b - a < 0.01) continue;
        out.push(lineRect("taxi_cl", tw.id, Y, [p[0] + d[0] * a, p[1] + d[1] * a], [p[0] + d[0] * b, p[1] + d[1] * b], lineW));
      }
    }
  }
  return out;
}

// the four corners of a rectangle (world [x, z]), shrunk by inset_m on every side (tests and renderers)
export function rectCorners(r, inset_m = 0) {
  const f = fwd(r.hdg_deg), g = rgt(r.hdg_deg);
  const hl = r.len_m / 2 - inset_m, hw = r.wid_m / 2 - inset_m;
  const out = [];
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) out.push([r.c[0] + f[0] * hl * i + g[0] * hw * j, r.c[1] + f[1] * hl * i + g[1] * hw * j]);
  return out;
}
