// Airfield lights at night (Node + browser): where the runway edge lights, the threshold/runway end lights and the taxiway
// and apron edge lights of an airport of data/world.json stand, and which colour each one shows to an eye. Laid out by
// AC 150/5340-30J chapter 2 with the numbers of world.standards.lights (each one carries its paragraph there).
// Contract: «Phase 6, lane B part 1» in docs/flight-contract.md; decision ق164. The PAPI is sim/papi.js.
// Pure: no DOM, no three.js, no JSON import, no Math.random, no Date.now, no state; the same inputs give the same output
// and the inputs are never changed.
//
// airportLights(apt, std) → { apt, runways: [rwyReport], lights: [light] }      one airport of world.airports
// airfieldLights(world, std) → [light]                                          every airport, in the file's order
// lightColour(light, eye_w) → "white" | "yellow" | "green" | "red" | "blue"     the colour toward an eye [x, y, z]
// edgeSpacing(len_ft, max_ft) → { n, s_ft }       lights (both ends included) and spacing of a line len_ft long
// twySpacing(len_ft, table) → { n, s_ft, max_ft } Table 2-1: lights per side and spacing of a straight section
//   std = world.standards (or its lights block); entries may be {v, doc, ref, verified} or bare values.
//   light = { apt, kind: "rwy_edge" | "rwy_thr" | "twy_edge", ref, sys: "LIRL" | "MIRL" | "HIRL" | "MITL", pos_w: [x, y, z],
//             flush, colour, faces: [{ n: [x, z], colour }] }
//     pos_w in the world frame (x east, y up MSL, z south, m): the light-emitting point, rwy_h_in / twy_h_in above the
//     airport's flat elevation (flush = an in-pavement light: at the pavement's level). colour = what the light shows; a
//     face overrides it toward the eyes on its side: an eye at e sees the first face with (e − pos)·n > 0 (x and z only).
//     ref: the runway ("09/27") for edge lights, the runway end ("27") for threshold lights, the taxiway or apron id.
//   rwyReport = { id, sys, cat, n_side: [left, right] edge lights (threshold lights apart), s_ft, gap_max_ft (the longest gap on
//             a side, across left-out lights), omitted, flush, caution: { end: lights per side }, thr_n (lights per group),
//             thr_flush: { end: a group of it in pavement } }
//
// Rules (ق164; paragraphs in the rows of world.standards.lights):
// - System (§2.2): by the runway's higher end category (end.marking: precision HIRL, nonprecision MIRL, visual LIRL).
// - Threshold/runway end lights (§2.3.2): on the line perpendicular to the centerline thr_before_ft before each threshold,
//   two symmetric groups of thr_group_n (3 on a visual runway, 4 on an instrument runway: a runway with an instrument end),
//   the outermost light in line with the edge lights, the others thr_step_ft apart inward. Green outward (to the
//   approach), red toward the runway: one fixture is the threshold of its end and the runway end of the other direction.
//   A group with any light on other pavement (an entrance taxiway at the runway end) is all in pavement (§2.3.2.1.3).
// - Runway edge lights (§2.3.1): two lines edge_offset_ft outside the pavement edge, from the outermost threshold light of
//   one end to that of the other (they are the reference, item 5), uniformly at the fewest intervals of at most
//   edge_spacing_max_ft, both sides at the same stations. A light that falls on a taxiway or apron is left out while the
//   gap on its side stays within edge_gap_max_ft (§2.3.1.2.2), else it is kept in pavement. White; on a MIRL or HIRL
//   runway, for each instrument end, the edge lights in the last caution_ft (or half the length, whichever is less) of
//   the landing run from that end show yellow toward that end's threshold (§2.3.1.1.2).
// - Taxiway edge lights (§2.5): blue, on the two lines twy_offset_ft outside each straight taxiway segment, cut where they
//   run onto other pavement (a taxiway or apron, grown by twy_offset_ft) or near a runway (its edge light line plus
//   twy_rwy_clear_ft across, twy_end_clear_ft beyond its threshold lights, §2.5.3.3.1). Each free section takes Table 2-1:
//   N = ⌈L / max⌉ + 1 per side, spaced L / (N − 1). Opposite sections are lit at the same stations (opposite lights in
//   line, §2.5.3.1) over their common part; a side's section that runs past it gets its own end light too, and a section
//   with no opposite one is a single edge (note 3). Apron (ramp) edges are single edges, twy_offset_ft outside the
//   polygon. Lights of two lines nearer than dedupe_ft (a corner) are one light.
// This world has no fillets, curves, displaced thresholds, stopways or guidance signs: none of their lights are made.

import { FT } from "./atmosphere.js";

const IN = FT / 12;
// numerical method only: the step (m) along a light line when finding the parts off other pavement, then bisection steps
const SAMPLE_M = 0.25, BISECT = 40;
// numerical method only: tolerance (m) of the geometric comparisons
const EPS = 1e-6;
const CAT_RANK = { visual: 0, nonprecision: 1, precision: 2 };
const CAT_NAME = ["visual", "nonprecision", "precision"];

const isObj = (o) => o && typeof o === "object" && !Array.isArray(o);
const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const unwrap1 = (e) => (isObj(e) && "v" in e && "doc" in e ? e.v : e);
const REQ = ["rwy_system", "edge_color", "caution_color", "caution_systems", "caution_ft", "edge_offset_ft", "edge_spacing_max_ft",
  "edge_gap_max_ft", "thr_colors", "thr_before_ft", "thr_step_ft", "thr_group_n", "twy_color", "twy_h_in", "twy_offset_ft",
  "twy_max_ft", "twy_single_max_ft", "twy_rwy_clear_ft", "twy_end_clear_ft", "rwy_h_in", "dedupe_ft"];

function lightStd(std) {
  if (!isObj(std)) throw new Error("airfield_lights: needs world.standards or its lights block");
  const b = isObj(std.lights) && !("v" in std.lights) ? std.lights : std;
  const L = {};
  for (const [k, e] of Object.entries(b)) L[k] = unwrap1(e);
  for (const k of REQ) if (L[k] === undefined) throw new Error("airfield_lights: the standards have no lights." + k);
  return L;
}

// ---------------------------------------------------------------------------------------------------- spacing rules
// a line len_ft long with lights at both ends, at most max_ft apart: the fewest intervals
export function edgeSpacing(len_ft, max_ft) {
  if (!(len_ft > 0) || !(max_ft > 0)) throw new Error("airfield_lights: edgeSpacing(len_ft > 0, max_ft > 0)");
  const k = Math.max(1, Math.ceil(len_ft / max_ft - 1e-9));
  return { n: k + 1, s_ft: len_ft / k };
}
// Table 2-1: table = [[up_to_ft | null, max_ft], ...] (null = longer); N = ⌈L / max⌉ + 1 (rounded up, note 2), at least 2
export function twySpacing(len_ft, table) {
  if (!(len_ft >= 0) || !Array.isArray(table) || !table.length) throw new Error("airfield_lights: twySpacing(len_ft ≥ 0, table)");
  let max = null;
  for (const [up, m] of table) if (up === null || len_ft <= up + 1e-9) { max = m; break; }
  if (!(max > 0)) throw new Error(`airfield_lights: Table 2-1 has no row for ${len_ft} ft`);
  const n = Math.max(2, Math.ceil(len_ft / max - 1e-9) + 1);
  return { n, s_ft: len_ft / (n - 1), max_ft: max };
}

// ---------------------------------------------------------------------------------------------------- geometry
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
function distSeg(p, a, b) {
  const d = sub(b, a), L2 = dot(d, d);
  const t = L2 > 0 ? Math.min(1, Math.max(0, dot(sub(p, a), d) / L2)) : 0;
  return Math.hypot(p[0] - a[0] - d[0] * t, p[1] - a[1] - d[1] * t);
}
function inPoly(p, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i], b = pts[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}
function distPolyEdge(p, pts) {
  let d = Infinity;
  for (let i = 0; i < pts.length; i++) d = Math.min(d, distSeg(p, pts[i], pts[(i + 1) % pts.length]));
  return d;
}
const signedArea = (pts) => { let s = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };

// the airport's pavement as tests: runways (rectangles, threshold to threshold), taxiways (capsules: the drawn segments
// with a disc at every point, as world_geom.pavementArrays), aprons (polygons)
function pavementOf(apt) {
  const runways = [], segs = [], ramps = [];
  for (const r of apt.runways || []) {
    const e0 = r.ends && r.ends[0], e1 = r.ends && r.ends[1];
    if (!e0 || !e1 || !Array.isArray(e0.thr) || !Array.isArray(e1.thr)) throw new Error(`airfield_lights: ${apt.ident} ${r.id} needs two ends with thresholds`);
    const d = sub(e1.thr, e0.thr), len = Math.hypot(d[0], d[1]);
    if (!(len > 0)) throw new Error(`airfield_lights: ${apt.ident} ${r.id} has no length`);
    const f = [d[0] / len, d[1] / len];
    const hw = (isNum(r.width_m) ? r.width_m : r.wid_ft * FT) / 2;
    runways.push({ r, e0, e1, a: e0.thr, f, left: [f[1], -f[0]], len, hw });
  }
  for (const t of apt.taxiways || []) {
    const pts = (t.points || []).filter((p) => Array.isArray(p) && isNum(p[0]) && isNum(p[1]));
    if (pts.length < 2 || !isNum(t.width_m)) continue;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], d = sub(b, a), len = Math.hypot(d[0], d[1]);
      if (!(len > 0)) continue;
      segs.push({ id: t.id, a, b, len, f: [d[0] / len, d[1] / len], hw: t.width_m / 2 });
    }
  }
  for (const r of apt.ramps || []) {
    const pts = (r.points || []).filter((p) => Array.isArray(p) && isNum(p[0]) && isNum(p[1]));
    if (pts.length >= 3) ramps.push({ id: r.id, pts });
  }
  return { runways, segs, ramps };
}
// is p (x, z) on a runway's box grown by lat_m across and lon_m past its thresholds
function onRunway(p, R, lat_m, lon_m) {
  const q = sub(p, R.a), u = dot(q, R.f), v = dot(q, R.left);
  return u > -lon_m + EPS && u < R.len + lon_m - EPS && Math.abs(v) < R.hw + lat_m - EPS;
}
const onSeg = (p, s, grow_m) => distSeg(p, s.a, s.b) < s.hw + grow_m - EPS;
const onRamp = (p, rp, grow_m) => inPoly(p, rp.pts) || distPolyEdge(p, rp.pts) < grow_m - EPS;
// two segments of one taxiway on one straight line (their edge lines run on into each other)
function collinear(s, o) {
  if (s.id !== o.id) return false;
  const cr = s.f[0] * o.f[1] - s.f[1] * o.f[0];
  if (Math.abs(cr) > 1e-9) return false;
  const q = sub(o.a, s.a);
  return Math.abs(q[0] * s.f[1] - q[1] * s.f[0]) < 1e-6;
}

// the parts [t0, t1] of the line p(t) = a + d·t, t ∈ [0, len], where blocked(p) is false
function freeParts(a, d, len, blocked) {
  const at = (t) => [a[0] + d[0] * t, a[1] + d[1] * t];
  const n = Math.max(1, Math.ceil(len / SAMPLE_M));
  const edge = (t0, t1, b0) => {   // the change from b0 between t0 and t1
    let lo = t0, hi = t1;
    for (let i = 0; i < BISECT; i++) { const m = (lo + hi) / 2; if (blocked(at(m)) === b0) lo = m; else hi = m; }
    return b0 ? hi : lo;
  };
  const parts = [];
  let prevT = 0, prevB = blocked(at(0)), start = prevB ? null : 0;
  for (let i = 1; i <= n; i++) {
    const t = (len * i) / n, b = blocked(at(t));
    if (b !== prevB) {
      const x = edge(prevT, t, prevB);
      if (b) parts.push([start, x]); else start = x;
    }
    prevT = t; prevB = b;
  }
  if (!prevB) parts.push([start, len]);
  return parts.filter(([t0, t1]) => t1 - t0 > EPS || len === 0);
}

// ---------------------------------------------------------------------------------------------------- the airport
export function airportLights(apt, std) {
  const S = lightStd(std);
  if (!apt || !Array.isArray(apt.runways)) throw new Error("airfield_lights: airportLights(apt of world.airports, std)");
  const P = pavementOf(apt);
  const elev = (isNum(apt.elev_ft) ? apt.elev_ft : 0) * FT;
  const rwyH = S.rwy_h_in * IN, twyH = S.twy_h_in * IN;
  const lights = [], runways = [];
  const offR = S.edge_offset_ft * FT, before = S.thr_before_ft * FT, step = S.thr_step_ft * FT;
  // pavement other than the runway itself, for its lights: taxiways and aprons as drawn
  const onOther = (p) => P.segs.some((s) => onSeg(p, s, 0)) || P.ramps.some((rp) => onRamp(p, rp, 0));
  const put = (o) => lights.push({ apt: apt.ident, ...o });
  const pos = (p, h) => [p[0], elev + h, p[1]];

  for (const R of P.runways) {
    const rank = Math.max(CAT_RANK[R.e0.marking] ?? 0, CAT_RANK[R.e1.marking] ?? 0);
    const cat = CAT_NAME[rank], sys = S.rwy_system[cat];
    if (!sys) throw new Error(`airfield_lights: the standards name no system for a ${cat} runway`);
    const instrument = rank > 0;
    const off = R.hw + offR;
    const at = (u, v) => [R.a[0] + R.f[0] * u + R.left[0] * v, R.a[1] + R.f[1] * u + R.left[1] * v];
    // threshold / runway end lights: u = −before (end 0, approach from −f) and len + before (end 1, approach from +f)
    const nG = S.thr_group_n[instrument ? "instrument" : "visual"];
    const [green, red] = S.thr_colors;
    const thrFlush = {};
    for (const [E, u, out] of [[R.e0, -before, [-R.f[0], -R.f[1]]], [R.e1, R.len + before, [R.f[0], R.f[1]]]]) {
      let flushAny = false;
      const groups = [1, -1].map((side) => {
        const g = [];
        for (let k = 0; k < nG; k++) g.push(at(u, side * (off - k * step)));
        return g;
      });
      const groupFlush = groups.map((g) => g.some(onOther));   // §2.3.2.1.3: the whole group
      groups.forEach((g, gi) => {
        if (groupFlush[gi]) flushAny = true;
        for (const p of g) put({ kind: "rwy_thr", ref: E.id, sys, pos_w: pos(p, groupFlush[gi] ? 0 : rwyH), flush: groupFlush[gi], colour: red, faces: [{ n: out, colour: green }] });
      });
      thrFlush[E.id] = flushAny;
    }
    // edge lights: from the outermost threshold light of one end to the other's, both sides at the same stations
    const lineM = R.len + 2 * before;
    const sp = edgeSpacing(lineM / FT, S.edge_spacing_max_ft);
    const sM = sp.s_ft * FT;
    const zone = Math.min(S.caution_ft * FT, R.len / 2);
    const caution = S.caution_systems.includes(sys);
    const cautionN = { [R.e0.id]: 0, [R.e1.id]: 0 };
    let omitted = 0, flushN = 0, gapMax = 0;
    const nSide = [];
    for (const side of [1, -1]) {
      const st = [];
      for (let k = 1; k < sp.n - 1; k++) { const u = -before + k * sM, p = at(u, side * off); st.push({ u, p, on: onOther(p) }); }
      // left out while the gap on this side stays within edge_gap_max_ft (the threshold lights close each end)
      let lastU = -before;
      for (let i = 0; i < st.length; i++) {
        const s = st[i];
        if (s.on) {
          let j = i + 1; while (j < st.length && st[j].on) j++;
          const nextU = j < st.length ? st[j].u : R.len + before;
          if ((nextU - lastU) / FT <= S.edge_gap_max_ft + 1e-9) { s.out = true; omitted++; continue; }
          s.flush = true; flushN++;
        }
        gapMax = Math.max(gapMax, (s.u - lastU) / FT);
        lastU = s.u;
      }
      gapMax = Math.max(gapMax, (R.len + before - lastU) / FT);
      nSide.push(st.filter((s) => !s.out).length);
      for (const s of st) {
        if (s.out) continue;
        const faces = [];
        if (caution) {
          // the landing from end 0 runs +f: its last `zone` is near end 1, yellow back toward end 0's threshold (−f)
          if ((CAT_RANK[R.e0.marking] ?? 0) > 0 && R.len - s.u < zone - EPS) { faces.push({ n: [-R.f[0], -R.f[1]], colour: S.caution_color }); if (side === 1) cautionN[R.e0.id]++; }
          if ((CAT_RANK[R.e1.marking] ?? 0) > 0 && s.u < zone - EPS) { faces.push({ n: [R.f[0], R.f[1]], colour: S.caution_color }); if (side === 1) cautionN[R.e1.id]++; }
        }
        put({ kind: "rwy_edge", ref: R.r.id, sys, pos_w: pos(s.p, s.flush ? 0 : rwyH), flush: !!s.flush, colour: S.edge_color, faces });
      }
    }
    runways.push({ id: R.r.id, sys, cat, n_side: nSide, s_ft: sp.s_ft, gap_max_ft: gapMax, omitted, flush: flushN, caution: cautionN, thr_n: nG, thr_flush: thrFlush });
  }

  // ---- taxiway and apron edge lights
  const offT = S.twy_offset_ft * FT;
  const rLat = offR + S.twy_rwy_clear_ft * FT, rLon = before + S.twy_end_clear_ft * FT;
  const nearRunway = (p) => P.runways.some((R) => onRunway(p, R, rLat, rLon));
  const twy = [];
  const add = (p, ref) => twy.push({ p, ref });
  const lightsOn = (a, d, t0, t1, table, ref) => {
    const L = t1 - t0, sp = twySpacing(L / FT, table);
    for (let k = 0; k < sp.n; k++) { const t = t0 + (L * k) / (sp.n - 1); add([a[0] + d[0] * t, a[1] + d[1] * t], ref); }
  };
  for (const s of P.segs) {
    const left = [s.f[1], -s.f[0]];
    const lines = [1, -1].map((side) => {
      const a = [s.a[0] + left[0] * side * (s.hw + offT), s.a[1] + left[1] * side * (s.hw + offT)];
      const blocked = (p) => nearRunway(p) || P.segs.some((o) => o !== s && !collinear(s, o) && onSeg(p, o, offT)) || P.ramps.some((rp) => onRamp(p, rp, offT));
      return { a, parts: freeParts(a, s.f, s.len, blocked) };
    });
    const [A, B] = lines, usedB = new Set();
    for (const pa of A.parts) {
      const bi = B.parts.findIndex((pb, i) => !usedB.has(i) && Math.min(pa[1], pb[1]) - Math.max(pa[0], pb[0]) > EPS);
      if (bi < 0) { lightsOn(A.a, s.f, pa[0], pa[1], S.twy_single_max_ft, s.id); continue; }
      usedB.add(bi);
      const pb = B.parts[bi], c0 = Math.max(pa[0], pb[0]), c1 = Math.min(pa[1], pb[1]);
      lightsOn(A.a, s.f, c0, c1, S.twy_max_ft, s.id);
      lightsOn(B.a, s.f, c0, c1, S.twy_max_ft, s.id);
      for (const [ln, p] of [[A, pa], [B, pb]]) {   // a side's section past the common part: its own end light
        if (p[0] < c0 - EPS) add([ln.a[0] + s.f[0] * p[0], ln.a[1] + s.f[1] * p[0]], s.id);
        if (p[1] > c1 + EPS) add([ln.a[0] + s.f[0] * p[1], ln.a[1] + s.f[1] * p[1]], s.id);
      }
    }
    B.parts.forEach((pb, i) => { if (!usedB.has(i)) lightsOn(B.a, s.f, pb[0], pb[1], S.twy_single_max_ft, s.id); });
  }
  for (const rp of P.ramps) {
    // the apron edge, offT outside the polygon (convex: each corner moved along its bisector)
    const pts = rp.pts, n = pts.length, ccw = signedArea(pts) > 0;
    const nrm = [];
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n], d = sub(b, a), L = Math.hypot(d[0], d[1]);
      nrm.push(ccw ? [d[1] / L, -d[0] / L] : [-d[1] / L, d[0] / L]);   // outward
    }
    for (let i = 0; i < n; i++) {
      const cr = (pts[(i + 1) % n][0] - pts[i][0]) * (pts[(i + 2) % n][1] - pts[(i + 1) % n][1]) - (pts[(i + 1) % n][1] - pts[i][1]) * (pts[(i + 2) % n][0] - pts[(i + 1) % n][0]);
      if ((cr > 0) !== ccw && Math.abs(cr) > EPS) throw new Error(`airfield_lights: apron ${apt.ident} ${rp.id} is not convex`);
    }
    const corner = (i) => {   // the offset corner at pts[i], between edges i − 1 and i
      const n0 = nrm[(i - 1 + n) % n], n1 = nrm[i], k = offT / (1 + dot(n0, n1));
      return [pts[i][0] + (n0[0] + n1[0]) * k, pts[i][1] + (n0[1] + n1[1]) * k];
    };
    for (let i = 0; i < n; i++) {
      const a = corner(i), b = corner((i + 1) % n), d = sub(b, a), L = Math.hypot(d[0], d[1]), f = [d[0] / L, d[1] / L];
      const blocked = (p) => nearRunway(p) || P.segs.some((o) => onSeg(p, o, offT)) || P.ramps.some((o) => o !== rp && onRamp(p, o, offT));
      for (const [t0, t1] of freeParts(a, f, L, blocked)) lightsOn(a, f, t0, t1, S.twy_single_max_ft, rp.id);
    }
  }
  const dd = S.dedupe_ft * FT, kept = [];
  for (const l of twy) if (!kept.some((k) => Math.hypot(k.p[0] - l.p[0], k.p[1] - l.p[1]) < dd)) kept.push(l);
  for (const l of kept) put({ kind: "twy_edge", ref: l.ref, sys: "MITL", pos_w: pos(l.p, twyH), flush: false, colour: S.twy_color, faces: [] });
  return { apt: apt.ident, runways, lights };
}

export function airfieldLights(world, std) {
  return ((world && world.airports) || []).flatMap((a) => airportLights(a, std).lights);
}

export function lightColour(light, eye_w) {
  const dx = eye_w[0] - light.pos_w[0], dz = eye_w[2] - light.pos_w[2];
  for (const f of light.faces) if (dx * f.n[0] + dz * f.n[1] > 0) return f.colour;
  return light.colour;
}
