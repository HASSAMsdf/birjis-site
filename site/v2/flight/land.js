// The countryside of the outside world (phase 2 of the one cockpit, lane R5): which field, road, river, wood or village lies at a
// place, for the ground's shader and for the trees and houses that stand on it. ONLY A PICTURE: no height, no surface and no
// number of the flight model comes from here (sim/ground.js and data/world.json stay the one truth); the land is made up, like
// the airports of data/world.json. Pure: no three.js, no DOM, no Math.random, no clock (tests/sim/land.test.mjs).
//
// One layout, drawn twice: landAt() below and LAND_GLSL (the same steps in the shader, written from the same constants), so that
// a tree line stands on the border that the ground shows.
//
//   the grid   world (x east, z south, m) → turned by rot_deg and bent by slow sines (bend) → (u, v). Lines about sec_m apart,
//              each moved by its own hash, cut (u, v) into sections; some lines carry a road (paved) or a track.
//   a section  cut into 2–4 strips one way (its hash says which), each strip into 1–4 fields, at jittered places: fields from a
//              few hectares to most of a section, never a chequerboard. A field has a kind (KINDS: crops, stubble, plough, wood).
//   the water  one river (riverZ: a sum of sines in x) and one lake (an ellipse with a wavy shore), on the flat plain only.
//   villages   where two paved roads cross and the crossing's hash says so.
//
//   landAt(x, z) → { u, v, i, j, field (32-bit hash), kind, edge_m, edge, road_m, road, river_m, lake_m }
//        edge_m = distance to the nearest border inside the section (m), edge = "trees" | "track" | "bare"; road_m = distance to
//        the nearest section line that has a road (m, Infinity: none next to it), road = "paved" | "track" | null;
//        river_m, lake_m = distance to the bank (m; under 0 in the water)
//   toWorld(u, v) → [x, z]   toLand(x, z) → [u, v]
//   siteFilter(world, height) → ok(x, z, { far, dry }) → true where a tree or a house may stand: far enough from every pavement,
//        out of the runways' approach strips, not in the water, not on a high hill (far, dry: known, not looked at again);
//        ok.far(x, z, r) → true when no airport reaches the circle
//   sectionThings(i, j, { quality, ok, height }) → { trees: Float32Array, houses: Float32Array, cx, cz, r, n, m }   what stands in
//        section (i, j), STRIDE numbers each: x, z from (cx, cz) and the ground's height y (m MSL), half width, height, turn
//        (rad), tint 0..1, rank 0..1 (the first to go with the distance has the highest; sorted by it)
//   sectionOf(x, z) → [i, j]   the section under a place;   sectionsNear(x, z, r) → [[i, j]…] every section within r (m)
//   villageAt(i, j) → { x, z, r } | null   the village at the lower corner of section (i, j)

const D2R = Math.PI / 180, TAU = 2 * Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ---------------------------------------------------------------------------------------------------- the layout (UI constants)
export const LAND = {
  rot_deg: 17,
  sec_m: [1180, 940],                     // mean distance of the section lines (u, v)
  line_jit: 0.36,                         // each line moved by ±half this share of a section
  cut_jit: 0.5,                           // each cut inside a section moved by ±half this share of a strip
  // u += Σ a·sin(k·v + p), v += Σ a·sin(k·u + p): [a (m), k (rad/m), p]
  bend_u: [[95, 0.00131, 1.3], [34, 0.0043, 0.4]],
  bend_v: [[85, 0.00117, 2.1], [30, 0.0039, 5.2]],
  road_p: [0.3, 0.62],                    // a section line is a paved road under the first, a track under the second, else a border
  road_hw: [3.6, 2.2],                    // half width of a paved road and of a track (m)
  edge_p: [0.36, 0.6],                    // a field border has trees under the first, a track under the second, else nothing
  wood_p: 0.075,                          // the share of fields that are woods
  village_p: 0.24,                        // of the crossings of two paved roads, the share that has a village
  village_r: [190, 330],                  // its radius (m)
  // the river: z = z0 + Σ a·sin(k·x + p); half width hw ± hv·sin(...) (m)
  river: { z0: -4500, s: [[1250, TAU / 31000, 5.9], [420, TAU / 7300, 0.9], [120, TAU / 2100, 0.7]], hw: 17, hv: 6, hk: TAU / 3300 },
  // the lake: centre, half axes, turn, and how much its shore waves (share of the radius)
  lake: { x: 6900, z: 4700, a: 820, b: 460, deg: 24, wave: [[0.13, 3, 0.6], [0.07, 5, 2.2], [0.035, 9, 4.0]] },
};
// kinds of field, by share: sRGB and how strongly its rows show (0..1)
export const KINDS = [
  ["#728049", 0.7], ["#858c55", 0.5], ["#a99c6c", 0.6], ["#647748", 0.8], ["#978863", 0.35], ["#80694f", 0.9],
  ["#8f905d", 0.4], ["#b2a578", 0.5], ["#778450", 0.6], ["#75624a", 0.8], ["#868f5e", 0.3], ["#a1946a", 0.5],
];
export const WOOD_COL = "#4c5c38", VERGE_COL = "#7d8453", TRACK_COL = "#a89a78", ROAD_COL = "#6d6d6a", HEDGE_COL = "#51613a", TOWN_COL = "#8a836b";
export const WATER_COL = "#31484b";

// ---------------------------------------------------------------------------------------------------- hashes (the same in GLSL)
// integers → an unsigned 32-bit hash; byte k of it as 0..1
export function h32(i, j) {
  let h = (Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}
export const b8 = (h, k) => ((h >>> (k * 8)) & 255) / 255;
// the hash's second argument for lines (u and v; byte 0 moves the line, byte 1 says what runs on it), and the offsets that keep the strips', fields' and borders' hashes apart
const LU = 90001, LV = 90002, STRIP = 100000, FIELD = 200000, CUTS = 300000, ROWS = 400000;

// ---------------------------------------------------------------------------------------------------- the grid
const CR = Math.cos(LAND.rot_deg * D2R), SR = Math.sin(LAND.rot_deg * D2R);
const bend = (L, t) => { let s = 0; for (const [a, k, p] of L) s += a * Math.sin(k * t + p); return s; };
export function toLand(x, z) {
  const a = x * CR - z * SR, b = x * SR + z * CR;
  return [a + bend(LAND.bend_u, b), b + bend(LAND.bend_v, a)];
}
// the inverse, by the fixed point of the bend (two slopes under 0.3 a round: five rounds leave under a millimetre)
export function toWorld(u, v) {
  let a = u, b = v;
  for (let n = 0; n < 5; n++) { const a1 = u - bend(LAND.bend_u, b); b = v - bend(LAND.bend_v, a1); a = a1; }
  return [a * CR + b * SR, -a * SR + b * CR];
}
// where line i lies, in sections (s = LU or LV)
const line = (i, s) => i + (b8(h32(i, s), 0) - 0.5) * LAND.line_jit;
function sect(t, S, s) {
  const q = t / S;
  let i = Math.floor(q), lo = line(i, s), hi = line(i + 1, s);
  if (q < lo) { i--; hi = lo; lo = line(i, s); } else if (q >= hi) { i++; lo = hi; hi = line(i + 1, s); }
  return { i, a: (q - lo) * S, b: (hi - q) * S, lo: lo * S, hi: hi * S };
}
const lineRoad = (i, s) => { const p = b8(h32(i, s), 1); return p < LAND.road_p[0] ? "paved" : p < LAND.road_p[1] ? "track" : null; };
// a hash → where a span is cut in n (the inner cuts, 0..1)
const cutsOf = (h, n) => { const L = []; for (let m = 1; m < n; m++) L.push((m + (b8(h, m - 1) - 0.5) * LAND.cut_jit) / n); return L; };
const stripsOf = (h) => 2 + ((h >>> 25) % 3), rowsOf = (h) => 1 + ((h >>> 25) % 4), swapOf = (h) => ((h >>> 24) & 1) === 1;
const kindEdge = (h) => { const p = b8(h, 0); return p < LAND.edge_p[0] ? "trees" : p < LAND.edge_p[1] ? "track" : "bare"; };
const isWood = (h) => b8(h, 3) < LAND.wood_p;
const kindOf = (h) => (isWood(h) ? "wood" : (h >>> 8) % KINDS.length);

export function sectionOf(x, z) { const [u, v] = toLand(x, z); return [sect(u, LAND.sec_m[0], LU).i, sect(v, LAND.sec_m[1], LV).i]; }

export function landAt(x, z) {
  const [u, v] = toLand(x, z);
  const U = sect(u, LAND.sec_m[0], LU), V = sect(v, LAND.sec_m[1], LV), i = U.i, j = V.i;
  const h = h32(i, j), sw = swapOf(h), A = sw ? V : U, B = sw ? U : V;
  const pick = (t, cuts) => { let k = 0; for (const c of cuts) if (t >= c) k++; return k; };
  const n = stripsOf(h), cA = cutsOf(h, n), LA = A.a + A.b, LB = B.a + B.b, tA = A.a / LA, k = pick(tA, cA);
  const hs = h32(i * 4 + k + STRIP, j), m = rowsOf(hs), cB = cutsOf(hs, m), tB = B.a / LB, r = pick(tB, cB);
  const field = h32(i * 4 + k + FIELD, j * 4 + r);
  // the nearest cut inside the section
  let edge_m = Infinity, edge = null;
  const see = (d, hh) => { if (d < edge_m) { edge_m = d; edge = kindEdge(hh); } };
  if (k > 0) see((tA - cA[k - 1]) * LA, h32(i * 4 + k + CUTS, j));
  if (k < n - 1) see((cA[k] - tA) * LA, h32(i * 4 + k + 1 + CUTS, j));
  if (r > 0) see((tB - cB[r - 1]) * LB, h32(i * 4 + k + ROWS, j * 4 + r));
  if (r < m - 1) see((cB[r] - tB) * LB, h32(i * 4 + k + ROWS, j * 4 + r + 1));
  let road_m = Infinity, road = null;
  for (const [d, q, s] of [[U.a, i, LU], [U.b, i + 1, LU], [V.a, j, LV], [V.b, j + 1, LV]]) { const w = lineRoad(q, s); if (w && d < road_m) { road_m = d; road = w; } }
  return { u, v, i, j, field, kind: kindOf(field), edge_m, edge, road_m, road, river_m: riverDist(x, z), lake_m: lakeDist(x, z) };
}

// ---------------------------------------------------------------------------------------------------- the water
export function riverZ(x) { let z = LAND.river.z0, d = 0; for (const [a, k, p] of LAND.river.s) { z += a * Math.sin(k * x + p); d += a * k * Math.cos(k * x + p); } return [z, d]; }
const riverHalf = (x) => LAND.river.hw + LAND.river.hv * Math.sin(LAND.river.hk * x);
// the distance to the nearer bank (m; negative in the water): across the river's local direction, right near it
export function riverDist(x, z) { const [rz, d] = riverZ(x); return Math.abs(z - rz) / Math.sqrt(1 + d * d) - riverHalf(x); }
export function lakeDist(x, z) {
  const L = LAND.lake, c = Math.cos(L.deg * D2R), s = Math.sin(L.deg * D2R), dx = x - L.x, dz = z - L.z;
  const a = (dx * c + dz * s) / L.a, b = (-dx * s + dz * c) / L.b, r = Math.hypot(a, b), t = Math.atan2(b, a);
  let R = 1; for (const [w, n, p] of L.wave) R += w * Math.sin(n * t + p);
  return (r - R) * L.b;   // along the shorter axis: enough for a shore line
}

// ---------------------------------------------------------------------------------------------------- villages
export function villageAt(i, j) {
  if (lineRoad(i, LU) !== "paved" || lineRoad(j, LV) !== "paved") return null;
  const h = h32(i * 7 + 10, j * 11 + 57);
  if (b8(h, 0) >= LAND.village_p) return null;
  const [x, z] = toWorld(line(i, LU) * LAND.sec_m[0], line(j, LV) * LAND.sec_m[1]);
  return { x, z, r: LAND.village_r[0] + (LAND.village_r[1] - LAND.village_r[0]) * b8(h, 1), h };
}

// ---------------------------------------------------------------------------------------------------- where things may stand
// clear of the pavement (m), of the approach strips (m beside the extended centreline at the threshold, widening by the share, to
// this length) and how high above the plain (m)
const CLEAR_M = 150, APP_HW = 130, APP_GROW = 0.12, APP_LEN = 2600, HILL_M = 170;
export function siteFilter(world, height) {
  const segs = [], runs = [], base = ((world.terrain && world.terrain.base_ft) || 0) * 0.3048;
  for (const a of world.airports || []) {
    for (const r of a.runways || []) { segs.push([...r.a, ...r.b, r.width_m / 2]); const L = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]); runs.push({ x: (r.a[0] + r.b[0]) / 2, z: (r.a[1] + r.b[1]) / 2, ux: (r.b[0] - r.a[0]) / L, uz: (r.b[1] - r.a[1]) / L, half: L / 2 }); }
    for (const t of a.taxiways || []) for (let i = 1; i < t.points.length; i++) segs.push([...t.points[i - 1], ...t.points[i], t.width_m / 2]);
    for (const r of a.ramps || []) r.points.forEach((p, i) => segs.push([...p, ...r.points[(i + 1) % r.points.length], 0]));
    for (const s of a.structures || []) segs.push([...s.pos, ...s.pos, Math.max(s.size_m[0], s.size_m[1]) / 2 - CLEAR_M + 25]);
  }
  const far = (x, z, r) => (world.airports || []).every((a) => Math.hypot(x - a.pos[0], z - a.pos[1]) > r + APP_LEN + 1700);
  const free = (x, z, o = {}) => {
    if (!o.far) for (const [ax, az, bx, bz, hw] of segs) {
      const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, t = l > 0 ? clamp(((x - ax) * dx + (z - az) * dz) / l, 0, 1) : 0;
      if (Math.hypot(x - ax - t * dx, z - az - t * dz) < hw + CLEAR_M) return false;
    }
    if (!o.far) for (const r of runs) {
      const px = x - r.x, pz = z - r.z, s = Math.abs(px * r.ux + pz * r.uz) - r.half, t = Math.abs(px * r.uz - pz * r.ux);
      if (s > -200 && s < APP_LEN && t < APP_HW + Math.max(0, s) * APP_GROW) return false;
    }
    if (!o.dry && (riverDist(x, z) < 5 || lakeDist(x, z) < 8)) return false;
    return height(x, z) < base + HILL_M;
  };
  free.far = far;
  return free;
}

// ---------------------------------------------------------------------------------------------------- what stands in a section
export const STRIDE = 8;
// spacing (m) of the trees of a line, of a wood and of the river's bank, by quality; a tree's height (m)
const SPACE = { high: { line: 17, wood: 33, bank: 32 }, low: { line: 26, wood: 52, bank: 56 } };
const TREE_H = [7, 14];
export function sectionThings(i, j, o) {
  const { ok, height } = o, q = SPACE[o.quality] || SPACE.high, S = LAND.sec_m;
  const u0 = line(i, LU) * S[0], u1 = line(i + 1, LU) * S[0], v0 = line(j, LV) * S[1], v1 = line(j + 1, LV) * S[1];
  const [cx, cz] = toWorld((u0 + u1) / 2, (v0 + v1) / 2);
  const T = [], H = [], R = Math.hypot(u1 - u0, v1 - v0) * 0.6 + 400;
  const know = { far: !!ok.far && ok.far(cx, cz, R), dry: Math.abs(riverDist(cx, cz)) > R * 1.4 && lakeDist(cx, cz) > R * 1.4 };
  let seq = 0, r = 0;
  const rnd = () => h32(i * 131 + 17 * ++seq, j * 113 + 7919 + seq);
  const put = (L, x, z, w, hgt, turn, tint, rank) => { L.push([x - cx, height(x, z), z - cz, w, hgt, turn, tint, rank]); r = Math.max(r, Math.hypot(x - cx, z - cz) + w); };
  const tree = (x, z, big = 1, rank = null) => {
    const h = rnd();
    if (!ok(x, z, know)) return;
    const hgt = (TREE_H[0] + (TREE_H[1] - TREE_H[0]) * b8(h, 0)) * big;
    put(T, x, z, hgt * (0.38 + 0.24 * b8(h, 1)), hgt, b8(h, 2) * TAU, b8(h, 3), rank == null ? b8(h ^ (h >>> 5), 1) : rank);
  };
  // trees along a border: from (a0, b) to (a1, b) of the section's own axes
  const at = (sw, a, b) => (sw ? toWorld(u0 + b, v0 + a) : toWorld(u0 + a, v0 + b));
  const row = (sw, alongA, fixed, from, to) => {
    for (let t = from + 6; t < to - 6; t += q.line) {
      const h = rnd();
      if (b8(h, 0) < 0.16) continue;   // a gap now and then
      const s = t + (b8(h, 1) - 0.5) * q.line * 0.8, e = fixed + (b8(h, 2) - 0.5) * 5, p = alongA ? at(sw, s, e) : at(sw, e, s);
      tree(p[0], p[1], 0.75 + 0.3 * b8(h, 3));
    }
  };
  const h = h32(i, j), sw = swapOf(h), LA = sw ? v1 - v0 : u1 - u0, LB = sw ? u1 - u0 : v1 - v0;
  const n = stripsOf(h), cA = [0, ...cutsOf(h, n), 1];
  for (let k = 0; k < n; k++) {
    if (k > 0 && kindEdge(h32(i * 4 + k + CUTS, j)) === "trees") row(sw, false, cA[k] * LA, 0, LB);
    const hs = h32(i * 4 + k + STRIP, j), m = rowsOf(hs), cB = [0, ...cutsOf(hs, m), 1];
    for (let g = 0; g < m; g++) {
      if (g > 0 && kindEdge(h32(i * 4 + k + ROWS, j * 4 + g)) === "trees") row(sw, true, cB[g] * LB, cA[k] * LA, cA[k + 1] * LA);
      if (!isWood(h32(i * 4 + k + FIELD, j * 4 + g))) continue;
      const a0 = cA[k] * LA + 9, a1 = cA[k + 1] * LA - 9, b0 = cB[g] * LB + 9, b1 = cB[g + 1] * LB - 9;
      for (let a = a0; a < a1; a += q.wood) for (let b = b0; b < b1; b += q.wood) {
        const w = rnd(), p = at(sw, Math.min(a1, a + b8(w, 0) * q.wood), Math.min(b1, b + b8(w, 1) * q.wood));
        tree(p[0], p[1], 1.2 + 0.45 * b8(w, 2));
      }
    }
  }
  // the river's banks inside the section
  {
    const c = [[u0, v0], [u1, v0], [u0, v1], [u1, v1]].map((p) => toWorld(...p)), x0 = Math.min(...c.map((p) => p[0])), x1 = Math.max(...c.map((p) => p[0]));
    const z0 = Math.min(...c.map((p) => p[1])) - 60, z1 = Math.max(...c.map((p) => p[1])) + 60;
    for (let x = Math.ceil(x0 / q.bank) * q.bank; x <= x1; x += q.bank) {
      const [rz, d] = riverZ(x), l = Math.sqrt(1 + d * d);
      if (rz < z0 || rz > z1) continue;
      for (const side of [-1, 1]) {
        const w = h32(Math.round(x) + side, 4441);
        if (b8(w, 0) < 0.4) continue;
        const off = riverHalf(x) + 8 + 22 * b8(w, 1) ** 2, px = x - side * off * d / l, pz = rz + side * off / l;
        const s = sectionOf(px, pz);
        if (s[0] === i && s[1] === j) tree(px, pz, 0.8 + 0.4 * b8(w, 2));
      }
    }
  }
  // the village on the section's lower corner: houses along both roads and behind them, trees between
  const vl = villageAt(i, j);
  const house = (x, z, turn, w, hgt, rank) => { const g = rnd(); if (ok(x, z, know)) put(H, x, z, w, hgt, turn, b8(g, 0), rank); };
  if (vl) {
    const au = line(i, LU) * S[0], av = line(j, LV) * S[1], step = o.quality === "low" ? 34 : 24;
    for (const along of [0, 1]) for (const side of [-1, 1]) for (const deep of [0, 1, 2]) for (let t = -vl.r; t <= vl.r; t += step) {
      const g = rnd(), far = Math.abs(t) / vl.r + deep * 0.22;
      if (Math.abs(t) < 16 + deep * 26 || b8(g, 0) < far * 0.75) continue;
      const off = side * (15 + deep * 30 + 7 * b8(g, 1)), s = t + (b8(g, 2) - 0.5) * 12;
      const p = along ? toWorld(au + s, av + off) : toWorld(au + off, av + s), p2 = along ? toWorld(au + s + 5, av + off) : toWorld(au + off, av + s + 5);
      house(p[0], p[1], Math.atan2(p2[1] - p[1], p2[0] - p[0]) + (b8(g, 3) < 0.3 ? Math.PI / 2 : 0), 4.4 + 3 * b8(g, 3), 4.6 + 2.6 * b8(g, 1), far * 0.5);
      if (deep && b8(g, 1) < 0.55) tree(p[0] + 13, p[1] + 9, 0.7, 0.2 + 0.6 * b8(g, 2));
    }
  }
  // a farm in some sections: by a cut near the road, a house, one or two barns and a few trees
  {
    const f = h32(i * 5 + 3, j * 3 + 91);
    if (b8(f, 0) < 0.55) {
      const a = LA * cA[1] + (b8(f, 1) < 0.5 ? 26 : -26), b = b8(f, 2) < 0.5 ? 34 : LB - 34, p = at(sw, a, b), p2 = at(sw, a + 5, b), t = Math.atan2(p2[1] - p[1], p2[0] - p[0]);
      const c = Math.cos(t), s = Math.sin(t), rel = (x, z) => [p[0] + x * c - z * s, p[1] + x * s + z * c];
      house(p[0], p[1], t, 5.5, 6, 0.1);
      house(...rel(26, 4), t + Math.PI / 2, 8.5, 6.5, 0.15);
      if (b8(f, 3) < 0.6) house(...rel(4, 25), t, 7.5, 5.2, 0.2);
      for (let k = 0; k < 7; k++) { const g = rnd(); tree(...rel(-22 + 60 * b8(g, 0), -20 + (b8(g, 1) < 0.5 ? 0 : 58) + 6 * b8(g, 2)), 0.8, 0.1 + 0.08 * k); }
    }
  }
  const pack = (L) => { L.sort((a, b) => a[7] - b[7]); const A = new Float32Array(L.length * STRIDE); L.forEach((t, k) => A.set(t, k * STRIDE)); return A; };
  return { i, j, cx, cz, r, trees: pack(T), houses: pack(H), n: T.length, m: H.length };
}
// the sections whose ground comes within r (m) of (x, z)
export function sectionsNear(x, z, r) {
  const [u, v] = toLand(x, z), S = LAND.sec_m, R = r * 1.25 + 60, out = [];   // the bend stretches a distance by under a quarter
  const i0 = sect(u - R, S[0], LU).i, i1 = sect(u + R, S[0], LU).i, j0 = sect(v - R, S[1], LV).i, j1 = sect(v + R, S[1], LV).i;
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) out.push([i, j]);
  return out;
}

// ---------------------------------------------------------------------------------------------------- the same in GLSL
const f = (v) => { const s = String(+v.toPrecision(9)); return /[.e]/.test(s) ? s : s + ".0"; };
const sines = (L, t) => L.map(([a, k, p]) => `${f(a)}*sin(${f(k)}*${t}+${f(p)})`).join("+");
// struct Land: kind = the field (0..KINDS−1; −1 a wood), h = its hash, ed = distance to the nearest cut (m) and ek its kind (0 trees,
// 1 track, 2 bare), rp, rt = distance to the nearest paved road and track (m; 1e5: none), ab = metres along the section's two axes,
// tw = the place in a village (0 its middle, 1 its edge, more outside), ls = distance to the nearest section line, road or not (m)
export const LAND_GLSL = `
uint H2(int a,int b){uint h=uint(a)*374761393u+uint(b)*668265263u;h=(h^(h>>13u))*1274126177u;return h^(h>>16u);}
float B8(uint h,int k){return float((h>>uint(k*8))&255u)/255.;}
struct Land{int kind;uint h;float ed;int ek;float rp;float rt;vec2 ab;float tw;float ls;};
vec2 toLand(vec2 w){float a=w.x*${f(CR)}-w.y*${f(SR)},b=w.x*${f(SR)}+w.y*${f(CR)};
return vec2(a+${sines(LAND.bend_u, "b")},b+${sines(LAND.bend_v, "a")});}
float lnAt(int i,uint h){return float(i)+(B8(h,0)-.5)*${f(LAND.line_jit)};}
void sect(float t,float S,int s,out int i,out vec2 d,out uvec2 H){float q=t/S;i=int(floor(q));H=uvec2(H2(i,s),H2(i+1,s));float lo=lnAt(i,H.x),hi=lnAt(i+1,H.y);
if(q<lo){i--;hi=lo;H=uvec2(H2(i,s),H.x);lo=lnAt(i,H.x);}else if(q>=hi){i++;lo=hi;H=uvec2(H.y,H2(i+1,s));hi=lnAt(i+1,H.y);}d=vec2(q-lo,hi-q)*S;}
void roadAt(uint h,float d,inout Land L){float p=B8(h,1);if(p<${f(LAND.road_p[0])})L.rp=min(L.rp,d);else if(p<${f(LAND.road_p[1])})L.rt=min(L.rt,d);}
float cutAt(uint h,int m,int n){return (float(m)+(B8(h,m-1)-.5)*${f(LAND.cut_jit)})/float(n);}
Land landAt(vec2 w){Land L;vec2 p=toLand(w);int i,j;vec2 U,V;uvec2 HU,HV;sect(p.x,${f(LAND.sec_m[0])},${LU},i,U,HU);sect(p.y,${f(LAND.sec_m[1])},${LV},j,V,HV);
uint h=H2(i,j);bool sw=((h>>24u)&1u)==1u;vec2 A=sw?V:U,B=sw?U:V;float la=A.x+A.y,lb=B.x+B.y,ta=A.x/la,tb=B.x/lb;
int n=2+int((h>>25u)%3u),k=0;float lo=0.,hi=1.;for(int m=1;m<n;m++){float c=cutAt(h,m,n);if(ta>=c){k=m;lo=c;}else{hi=c;break;}}
uint hs=H2(i*4+k+${STRIP},j);int nr=1+int((hs>>25u)%4u),r=0;float l2=0.,h2=1.;for(int m=1;m<nr;m++){float c=cutAt(hs,m,nr);if(tb>=c){r=m;l2=c;}else{h2=c;break;}}
L.h=H2(i*4+k+${FIELD},j*4+r);L.kind=B8(L.h,3)<${f(LAND.wood_p)}?-1:int((L.h>>8u)%${KINDS.length}u);
L.ed=1e5;ivec2 e=ivec2(0);float d;
d=(ta-lo)*la;if(k>0&&d<L.ed){L.ed=d;e=ivec2(i*4+k+${CUTS},j);}
d=(hi-ta)*la;if(k<n-1&&d<L.ed){L.ed=d;e=ivec2(i*4+k+1+${CUTS},j);}
d=(tb-l2)*lb;if(r>0&&d<L.ed){L.ed=d;e=ivec2(i*4+k+${ROWS},j*4+r);}
d=(h2-tb)*lb;if(r<nr-1&&d<L.ed){L.ed=d;e=ivec2(i*4+k+${ROWS},j*4+r+1);}
float q=B8(H2(e.x,e.y),0);L.ek=q<${f(LAND.edge_p[0])}?0:q<${f(LAND.edge_p[1])}?1:2;
L.rp=1e5;L.rt=1e5;roadAt(HU.x,U.x,L);roadAt(HU.y,U.y,L);roadAt(HV.x,V.x,L);roadAt(HV.y,V.y,L);
L.ab=vec2(A.x,B.x);L.tw=9.;L.ls=min(min(U.x,U.y),min(V.x,V.y));
int ci=U.x<U.y?i:i+1,cj=V.x<V.y?j:j+1;vec2 c=vec2(min(U.x,U.y),min(V.x,V.y));
if(max(c.x,c.y)<${f(LAND.village_r[1] * 1.3)}&&B8(U.x<U.y?HU.x:HU.y,1)<${f(LAND.road_p[0])}&&B8(V.x<V.y?HV.x:HV.y,1)<${f(LAND.road_p[0])}){uint v=H2(ci*7+10,cj*11+57);
if(B8(v,0)<${f(LAND.village_p)})L.tw=length(c)/mix(${f(LAND.village_r[0])},${f(LAND.village_r[1])},B8(v,1));}
return L;}
float riverAt(vec2 w){float x=w.x,z=${f(LAND.river.z0)}+${sines(LAND.river.s, "x")},d=${LAND.river.s.map(([a, k, p]) => `${f(a * k)}*cos(${f(k)}*x+${f(p)})`).join("+")};
return abs(w.y-z)/sqrt(1.+d*d)-(${f(LAND.river.hw)}+${f(LAND.river.hv)}*sin(${f(LAND.river.hk)}*x));}
float lakeAt(vec2 w){vec2 d=w-vec2(${f(LAND.lake.x)},${f(LAND.lake.z)});if(dot(d,d)>${f((LAND.lake.a * 1.6) ** 2)})return 1e5;
vec2 q=vec2(d.x*${f(Math.cos(LAND.lake.deg * D2R))}+d.y*${f(Math.sin(LAND.lake.deg * D2R))},-d.x*${f(Math.sin(LAND.lake.deg * D2R))}+d.y*${f(Math.cos(LAND.lake.deg * D2R))})/vec2(${f(LAND.lake.a)},${f(LAND.lake.b)});
float t=atan(q.y,q.x);return (length(q)-1.-(${LAND.lake.wave.map(([a, n, p]) => `${f(a)}*sin(${f(n)}*t+${f(p)})`).join("+")}))*${f(LAND.lake.b)};}
`;
