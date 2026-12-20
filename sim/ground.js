// The ground under the aircraft: height, slope and surface at a point of the world (docs/flight-contract.md «sim/ground.js»,
// ق86). Pure (Node + browser): no DOM, no three.js, no JSON import, no time, no randomness, no state.
//
// createGround(world, nav) → ground       world = the parsed world file (data/world); nav = createNav(world, …) of sim/nav.js
//   ground.at(x, z) → { h_m,              // terrain height MSL (m) = nav.terrainAt(x, z)·FT: the one terrain implementation
//     n_w,                                // unit normal in W (x east, y up, z south), central differences of the height;
//                                         // exactly [0, 1, 0] where the terrain is flat (inside an airport's flat_r_m)
//     surf: "paved" | "grass",
//     area: null | { airport, kind: "runway" | "taxiway" | "ramp", id } }
//   ground.height(x, z) → h_m alone (the same bits as at(x, z).h_m)
// Paved = inside a runway rectangle (a → b, ± width_m/2), within width_m/2 of a taxiway polyline segment, or inside a ramp
// polygon (points, even–odd rule); checked in that order. Everything else is grass.
// FT comes from sim/atmosphere.js (the one place for unit conversions, ق74).

import { FT } from "./atmosphere.js";

// numerical method only: the half step (m) of the central differences for the normal. The hills are cosines thousands of
// metres wide and the airport blends hundreds, so a 1 m step resolves the slope to far better than the slope matters.
const FD_M = 1;
// numerical method only: a point at least FD_M + FLAT_EPS inside an airport's flat_r_m has all five height samples of the
// central differences inside the flat circle (nav.terrainAt returns exactly elev_ft there), so at() skips the samples and
// gives the same bits (the fast path of a parked or taxiing aircraft, F7 ق90)
const FLAT_EPS = 0.01;

const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const pos0 = (x) => x + 0;   // −0 → +0

function compile(world) {
  const out = [];
  for (const a of world.airports || []) {
    const runways = [], taxiways = [], ramps = [];
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    const grow = (p, r) => { x0 = Math.min(x0, p[0] - r); x1 = Math.max(x1, p[0] + r); z0 = Math.min(z0, p[1] - r); z1 = Math.max(z1, p[1] + r); };
    for (const r of a.runways || []) {
      if (!Array.isArray(r.a) || !Array.isArray(r.b) || !isNum(r.width_m)) continue;
      const dx = r.b[0] - r.a[0], dz = r.b[1] - r.a[1], len = Math.hypot(dx, dz);
      if (!(len > 0)) continue;
      runways.push({ id: r.id, a: r.a, u: [dx / len, dz / len], len, hw: r.width_m / 2 });
      grow(r.a, r.width_m); grow(r.b, r.width_m);
    }
    for (const t of a.taxiways || []) {
      const pts = (t.points || []).filter((p) => Array.isArray(p) && isNum(p[0]) && isNum(p[1]));
      if (pts.length < 2 || !isNum(t.width_m)) continue;
      taxiways.push({ id: t.id, pts, hw: t.width_m / 2 });
      for (const p of pts) grow(p, t.width_m);
    }
    for (const r of a.ramps || []) {
      const pts = (r.points || []).filter((p) => Array.isArray(p) && isNum(p[0]) && isNum(p[1]));
      if (pts.length < 3) continue;
      ramps.push({ id: r.id, pts });
      for (const p of pts) grow(p, 0);
    }
    if (runways.length || taxiways.length || ramps.length) out.push({ ident: a.ident, box: [x0, x1, z0, z1], runways, taxiways, ramps });
  }
  return out;
}

function inRunway(r, x, z) {
  const px = x - r.a[0], pz = z - r.a[1];
  const s = px * r.u[0] + pz * r.u[1];
  const t = px * r.u[1] - pz * r.u[0];
  return s >= 0 && s <= r.len && Math.abs(t) <= r.hw;
}
function segDist(p, q, x, z) {
  const dx = q[0] - p[0], dz = q[1] - p[1], l2 = dx * dx + dz * dz;
  let t = l2 > 0 ? ((x - p[0]) * dx + (z - p[1]) * dz) / l2 : 0;
  t = Math.min(1, Math.max(0, t));
  return Math.hypot(x - (p[0] + t * dx), z - (p[1] + t * dz));
}
function inPoly(pts, x, z) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, zi] = pts[i], [xj, zj] = pts[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

export function createGround(world, nav) {
  if (!world || typeof world !== "object") throw new Error("ground: createGround(world, nav) needs the parsed world file");
  if (!nav || typeof nav.terrainAt !== "function") throw new Error("ground: createGround(world, nav) needs sim/nav.js createNav(world)");
  const airports = compile(world);
  const hAt = (x, z) => nav.terrainAt(x, z) * FT;
  // the flat circles of the airports (world.airports[].pos, flat_r_m, elev_ft: what terrainAt reads)
  const flats = [];
  for (const a of world.airports || []) {
    const p = Array.isArray(a.pos) ? a.pos : a.pos && isNum(a.pos.x) ? [a.pos.x, a.pos.z] : null;
    if (p && isNum(p[0]) && isNum(p[1]) && isNum(a.flat_r_m) && isNum(a.elev_ft) && a.flat_r_m > FD_M + FLAT_EPS) flats.push({ x: p[0], z: p[1], r: a.flat_r_m - FD_M - FLAT_EPS, h_m: a.elev_ft * FT });
  }

  function pavedAt(x, z) {
    for (const ap of airports) {
      const b = ap.box;
      if (x < b[0] || x > b[1] || z < b[2] || z > b[3]) continue;
      for (const r of ap.runways) if (inRunway(r, x, z)) return { airport: ap.ident, kind: "runway", id: r.id };
      for (const t of ap.taxiways) {
        for (let i = 1; i < t.pts.length; i++) if (segDist(t.pts[i - 1], t.pts[i], x, z) <= t.hw) return { airport: ap.ident, kind: "taxiway", id: t.id };
      }
      for (const r of ap.ramps) if (inPoly(r.pts, x, z)) return { airport: ap.ident, kind: "ramp", id: r.id };
    }
    return null;
  }

  function at(x, z) {
    const X = Number(x), Z = Number(z);
    for (const f of flats) {
      if (Math.hypot(X - f.x, Z - f.z) <= f.r) {
        const area = pavedAt(X, Z);
        return { h_m: f.h_m, n_w: [0, 1, 0], surf: area ? "paved" : "grass", area };
      }
    }
    const h_m = hAt(X, Z);
    const gx = (hAt(X + FD_M, Z) - hAt(X - FD_M, Z)) / (2 * FD_M);
    const gz = (hAt(X, Z + FD_M) - hAt(X, Z - FD_M)) / (2 * FD_M);
    const l = Math.sqrt(gx * gx + 1 + gz * gz);
    const area = pavedAt(X, Z);
    return { h_m, n_w: [pos0(-gx / l), 1 / l, pos0(-gz / l)], surf: area ? "paved" : "grass", area };
  }

  // the terrain height alone (m MSL): the same bits as at(x, z).h_m, without the normal and the surface (the FDM asks it at the
  // CG every stage and needs the rest only near the ground)
  function height(x, z) {
    const X = Number(x), Z = Number(z);
    for (const f of flats) if (Math.hypot(X - f.x, Z - f.z) <= f.r) return f.h_m;
    return hAt(X, Z);
  }

  return { at, pavedAt, height };
}
