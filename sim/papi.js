// Precision approach path indicator (PAPI) (Node + browser): where the light units of each runway end stand, and what
// colour and brightness each one shows to an eye in the world. Siting by AC 150/5340-30J §7.5.4, the light unit by
// AC 150/5345-28H §3.2.1 and Figure 3-1; the numbers are world.standards.papi (each with its paragraph there).
// Contract: «Phase 5, W0–W2» at the end of docs/flight-contract.md; decisions ق110 (siting), ق111 (signal).
// Pure: no DOM, no three.js, no JSON import, no Math.random, no Date.now, no state; inputs are never changed.
//
// papiSite(world, apt, end, std) → site   apt = airport ident ("XSDR"), end = runway end id ("27")
//   site = { apt, end, type: "L-880" | "L-881", side: "L", path_deg, d_ft, rrp: "ils" | "gp" | "tch",
//            tch_ft (the glide path's TCH where it is harmonised, else standards tch_ft), lowest_tch_ft (the TCH of the
//            lowest on-course signal: d_ft·tan of its aim), land_hdg_deg, out: [x, z] unit vector outward into the
//            approach, elev_m (beam centres, MSL), units: [{ id, pos_w: [x, y, z], base_w: [x, y, z], aim_deg }] }
//   units[0] (id 1) is the one nearest the runway (Figure A-82); pos_w is the beam centre (the lens centre: where the light
//   comes from and what papiLights measures from), base_w the ground straight under it (the airport's flat elevation);
//   both in the world frame (x east, y up MSL, z south, m). With beam_h_ft = 0 the two are one point: this flat world has
//   no transverse grade to put the pad below the runway centreline (review L4; the renderer's rule is in the contract).
// papiSites(world, std) → every site of every runway end that has end.papi
// papiLights(eye_w, site, std, opts) → [{ id, colour: "white" | "red" | "pink" | "dark", white, cd, intensity }]
//   eye_w = [x, y, z] (m, y MSL), in the world frame: a renderer with a floating origin passes the camera's world
//   position (its scene position plus the origin), never the rebased scene position. white = the white share of the light (0 red … 1 white; "pink" between, in the
//   transition band); cd = candela toward the eye (0 = dark: behind the unit or outside the outer contour);
//   intensity = cd / the brightest white of Figure 3-1. opts.mode: "day" (default) | "night_high" | "night_low"
//   (the two Style A night settings, §3.3.8: the larger and the smaller fraction of standards night_frac).
//
// Siting (ق110): on the left of the landing direction (§7.5.4.1.1); the inboard unit edge_dist_ft from the runway edge,
// the others spacing_ft apart outward, on a line perpendicular to the runway (§7.5.4.7.5) at d_ft from the threshold:
// - an end with an ILS glide slope: the glide path's touchdown point (gs.gpi) (§7.5.4.2.2: the RRP at that distance);
// - an end with an approach glide path (gp angle, TCH): its touchdown point TCH/tan(angle) (same rule, §7.5.4.2.1);
// - otherwise D1 = tch_ft · cot(lowest on-course aim) (§7.5.4.3.1), tch_ft of height group 1 (Table 7-1).
// The aims: path_deg (or the glide path's angle) plus aim_min of Table 7-2 (L-880) or 7-3 (L-881), nearest unit first.
// Beam centres at the runway end's elevation + beam_h_ft (§7.5.4.7.4).
//
// Signal (ق111): seen from each unit, v = the eye's elevation angle − the unit's aim, h = the azimuth off the outward
// axis (units aimed parallel to the runway, §7.5.4.7.3). The red-to-white transition band is transition_min[0] minutes
// of arc wide at h = 0 and widens linearly to transition_min[1] at |h| = beam_edge_deg (§3.2.1 item 3); above it
// white, below it red, inside it pink with the white share rising linearly across the band. The candela: the
// isocandela contours of Figure 3-1 (half widths iso_h_deg, half heights iso_v_deg about the transition) read as
// stadiums (iso_shape, a game reading), intensity linear in the contour index between two contours, the inner
// contour's value inside it, dark (outside_cd) beyond the outer one and behind the unit.

import { FT } from "./atmosphere.js";

const D2R = Math.PI / 180;
// numerical method only: bisection steps when finding which contour of Figure 3-1 passes through a direction
const BISECT = 40;

const isObj = (o) => o && typeof o === "object" && !Array.isArray(o);
const unwrap1 = (e) => (isObj(e) && "v" in e && "doc" in e ? e.v : e);
const isNum = (v) => typeof v === "number" && Number.isFinite(v);

function papiStd(std) {
  if (!isObj(std)) throw new Error("papi: needs world.standards or its papi block");
  const b = isObj(std.papi) && !("v" in std.papi) ? std.papi : std;
  const P = {};
  for (const [k, e] of Object.entries(b)) P[k] = unwrap1(e);
  for (const k of ["aim_min", "edge_dist_ft", "spacing_ft", "path_deg", "transition_min", "iso_h_deg", "iso_white_cd"]) {
    if (P[k] === undefined) throw new Error("papi: the standards have no papi." + k);
  }
  if (P.side !== undefined && P.side !== "L") throw new Error("papi: only the left side is sited (standards papi.side)");
  return P;
}

export function papiSite(world, aptIdent, endId, std) {
  const P = papiStd(std);
  const apt = ((world && world.airports) || []).find((a) => a.ident === aptIdent);
  if (!apt) throw new Error(`papi: no airport ${aptIdent}`);
  let rwy = null, end = null, other = null;
  for (const r of apt.runways || []) for (const e of r.ends || []) if (e.id === endId) { rwy = r; end = e; other = r.ends.find((x) => x !== e); }
  if (!end || !other) throw new Error(`papi: no runway end ${aptIdent} ${endId}`);
  const type = end.papi;
  const aims = P.aim_min[type];
  if (!aims) throw new Error(`papi: ${aptIdent} ${endId} has no PAPI type the standards know (end.papi = ${type})`);
  const dx = other.thr[0] - end.thr[0], dz = other.thr[1] - end.thr[1], L = Math.hypot(dx, dz);
  const f = [dx / L, dz / L];              // landing direction
  const left = [f[1], -f[0]];              // the pilot's left: −right, right = [−f_z, f_x]
  const hw = (isNum(rwy.width_m) ? rwy.width_m : rwy.wid_ft * FT) / 2;
  // the glide path the PAPI is harmonised with
  const ils = ((world && world.navaids) || []).find((n) => n.type === "ILS" && n.apt === aptIdent && n.rwy === endId && n.gs);
  const ap = ((apt.procedures && apt.procedures.approaches) || []).find((a) => a.rwy === endId && a.gp && isNum(a.gp.angle_deg));
  let d_m, path, tch, rrp;
  if (ils) {
    const g = ils.gs;
    path = g.angle_deg; tch = g.tch_ft; rrp = "ils";
    d_m = Array.isArray(g.gpi) ? (g.gpi[0] - end.thr[0]) * f[0] + (g.gpi[1] - end.thr[1]) * f[1] : (g.tch_ft / Math.tan(path * D2R)) * FT;
  } else if (ap) {
    path = ap.gp.angle_deg; tch = isNum(ap.gp.tch_ft) ? ap.gp.tch_ft : P.tch_ft; rrp = "gp";
    d_m = (tch / Math.tan(path * D2R)) * FT;
  } else {
    path = P.path_deg; tch = P.tch_ft; rrp = "tch";
    const low = path + aims[P.lowest_on_course[type]] / 60;
    d_m = (tch / Math.tan(low * D2R)) * FT;
  }
  const elev_ft = isNum(end.elev_ft) ? end.elev_ft : apt.elev_ft;
  const elev_m = (elev_ft + (isNum(P.beam_h_ft) ? P.beam_h_ft : 0)) * FT;
  // the ground under the units: the airport's flat elevation (sim/ground.js inside flat_r_m)
  const ground_m = (isNum(apt.elev_ft) ? apt.elev_ft : elev_ft) * FT;
  const units = aims.map((a, i) => {
    const lat = hw + (P.edge_dist_ft + i * P.spacing_ft) * FT;
    const x = end.thr[0] + f[0] * d_m + left[0] * lat, z = end.thr[1] + f[1] * d_m + left[1] * lat;
    return { id: i + 1, pos_w: [x, elev_m, z], base_w: [x, ground_m, z], aim_deg: path + a / 60 };
  });
  const lowAim = path + aims[P.lowest_on_course[type]] / 60;
  return {
    apt: aptIdent, end: endId, type, side: "L", path_deg: path, d_ft: d_m / FT, rrp, tch_ft: tch,
    lowest_tch_ft: (d_m / FT) * Math.tan(lowAim * D2R),
    land_hdg_deg: ((Math.atan2(f[0], -f[1]) / D2R) % 360 + 360) % 360, out: [-f[0], -f[1]], elev_m, units,
  };
}

export function papiSites(world, std) {
  const out = [];
  for (const a of (world && world.airports) || []) for (const r of a.runways || []) for (const e of r.ends || []) if (e.papi) out.push(papiSite(world, a.ident, e.id, std));
  return out;
}

// the contour index (1 = inner … n = outer, fractional between) through the direction (h, v) degrees; < 1 inside the
// inner contour (returned as 1), Infinity outside the outer one
function contourIndex(h, v, P) {
  const H = P.iso_h_deg, V = P.iso_v_deg, n = H.length;
  const ah = Math.abs(h), av = Math.abs(v);
  const inside = (Hk, Vk) => Math.hypot(Math.max(0, ah - Math.max(0, Hk - Vk)), av) <= Vk;
  const at = (lam) => { const i = Math.min(n - 2, Math.floor(lam - 1)), t = lam - 1 - i; return [H[i] + (H[i + 1] - H[i]) * t, V[i] + (V[i + 1] - V[i]) * t]; };
  if (inside(H[0], V[0])) return 1;
  if (!inside(H[n - 1], V[n - 1])) return Infinity;
  let lo = 1, hi = n;
  for (let k = 0; k < BISECT; k++) { const mid = (lo + hi) / 2; if (inside(...at(mid))) hi = mid; else lo = mid; }
  return hi;
}
const cdAt = (lam, list) => { const n = list.length, i = Math.min(n - 2, Math.floor(lam - 1)), t = lam - 1 - i; return list[i] + (list[i + 1] - list[i]) * t; };

export function papiLights(eye_w, site, std, opts = {}) {
  const P = papiStd(std);
  if (!site || !Array.isArray(site.units)) throw new Error("papi: papiLights(eye, site, std) needs a site of papiSite");
  if (!Array.isArray(eye_w) || eye_w.length !== 3 || !eye_w.every(isNum)) throw new Error("papi: eye_w = [x, y, z] metres");
  const mode = opts.mode || "day";
  const nf = Array.isArray(P.night_frac) ? P.night_frac : [1, 1];
  const scale = mode === "day" ? 1 : mode === "night_high" ? Math.max(...nf) : mode === "night_low" ? Math.min(...nf) : NaN;
  if (!isNum(scale)) throw new Error(`papi: mode "${mode}" (day, night_high, night_low)`);
  const o = site.out, r = [-o[1], o[0]];
  const tr = P.transition_min, edge = isNum(P.beam_edge_deg) ? P.beam_edge_deg : P.iso_h_deg[P.iso_h_deg.length - 1];
  const outside = isNum(P.outside_cd) ? P.outside_cd : 0;
  const top = Math.max(...P.iso_white_cd);
  return site.units.map((u) => {
    const dx = eye_w[0] - u.pos_w[0], dy = eye_w[1] - u.pos_w[1], dz = eye_w[2] - u.pos_w[2];
    const along = dx * o[0] + dz * o[1], lat = dx * r[0] + dz * r[1];
    if (!(along > 0)) return { id: u.id, colour: "dark", white: 0, cd: outside, intensity: outside / top };
    const h = Math.atan2(lat, along) / D2R;
    const e = Math.atan2(dy, Math.hypot(along, lat)) / D2R;
    const v = e - u.aim_deg;
    const band = (tr[0] + (tr[1] - tr[0]) * Math.min(1, Math.abs(h) / edge)) / 60;
    const white = Math.min(1, Math.max(0, (v + band / 2) / band));
    const lam = contourIndex(h, v, P);
    if (!Number.isFinite(lam)) return { id: u.id, colour: "dark", white, cd: outside, intensity: outside / top };
    const cd = (white * cdAt(lam, P.iso_white_cd) + (1 - white) * cdAt(lam, P.iso_red_cd)) * scale;
    const colour = white >= 1 ? "white" : white <= 0 ? "red" : "pink";
    return { id: u.id, colour, white, cd, intensity: cd / top };
  });
}

// the count of white and red units (a pink unit counts as the colour it is nearer): "2W2R" and the like
export function papiReading(lights) {
  let w = 0, r = 0;
  for (const l of lights) { if (l.colour === "dark") continue; if (l.white >= 0.5) w++; else r++; }
  return `${w}W${r}R`;
}
