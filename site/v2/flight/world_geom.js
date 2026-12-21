// The outside world's geometry as plain arrays (Phase 5, W3–W5; docs/flight-contract.md «Phase 5, lane 2»; decisions
// ق128–ق134). No three.js, no DOM, no JSON import, no Math.random, no Date.now: world.js turns these arrays into meshes,
// and tests/sim/world_geom.test.mjs checks them in Node.
//
// Terrain (W3)
//   terrainLeaves(eye, { far_m, agl_m, base_m, min_m, k }) → [node]   the quadtree chunks around the eye, nearest first
//       node = { key, size, x0, z0, level }: a square of the world frame (x east, z south, metres) from (x0, z0), `size`
//       on a side; level 0 = base_m, each level half the size. A node is split while the eye is nearer than k × its size
//       (the distance in 3D: the horizontal distance to the square and the eye's height above the ground), down to min_m.
//   coverNodes(leaves, isBuilt, base_m) → { draw, need, force }  what to draw while some chunks are still being built:
//       a built leaf, else its nearest built ancestor (which then hides every leaf inside it), else its base node, which
//       must be built now (`force`); `need` = the leaves still to build, nearest first.
//   chunkArrays(node, heightAt, colourAt, segs, opts) → { pos, nrm, col, fw, uv, idx, verts, tris }   one chunk: a grid
//       of segs × segs cells with skirts hanging under its four edges (they hide the cracks between chunks of two sizes);
//       pos relative to the node's corner (x0, 0, z0); colours linear; fw = colourAt's 4th value (the fields' weight);
//       uv in texture tiles (TEX_M) of the world frame.
//   mergeChunks(list, anchor) → the same arrays for several chunks at once, pos relative to `anchor` [x, y, z]
//   groundBase(x, z, h_m, ny, cell_m, ctx) → [r, g, b, fw] linear: the airfield grass near the pavement, the height
//       bands and the slopes over the fields' average; fw = how much of a field still shows (the shader adds it per pixel)
//   groundColour(x, z, h_m, ny, cell_m, ctx, fade) → [r, g, b] what the terrain shader draws there; fieldIndex(x, z) the
//       field under a point (the shader's hash); fieldFade(dist_m) the fields' fade with the distance
//   rebase(origin, eye, limit_m, grid_m) → the floating origin: `origin` itself while the eye is within limit_m of it on
//       every axis, else the eye snapped to grid_m
// Airports (W4)
//   pavementArrays(apt, anchor, lift_m) → { pos, uv, tris }   runways (rectangles), taxiways (each segment a capsule: the
//       sim/ground.js "within width_m/2 of the polyline"), ramps (ear-clipped polygons); one colour, so their overlaps
//       draw the same pixels
//   markingArrays(apt, std, anchor, lift_m) → { white, yellow, nWhite, nYellow, rects }   sim/markings.js's rectangles,
//       two triangles each, one array per colour
//   structureArrays(apt, anchor) → { pos, nrm, col, tris }   the airport's boxes (world.json structures) on its flat ground
//   papiHousingArrays(sites, anchor) → { pos, nrm, col, tris } and papiLens(site) → [[x, y, z]] the lens centres
// Lights (W5)
//   papiDots(eye_w, sites, std, mode) → [{ site, id, colour, white, intensity, dark }] papiLights(eye_w, site, std) per unit
//   dotPx(dist_m, viewportH, intensity) → the PAPI dot's size on the screen (px); papiFade(dist_m, range_m)
//   papiSpread(lensPts, eye_w, pxPerRad, viewportH) → { k, sepPx, gapPx, pivot }  the screen-only spread of a far bar
//   lampPx(dist_m, viewportH, rel) and lampAlpha(dist_m, vis_m, far_m): an airfield light's dot (ق164; the lights' places
//   and colours are sim/airfield_lights.js), LAMP_RGB its colours
// Haze: fogDensity(vis_m), fogReach(vis_m, left). The ground's grain: grainPixels(size) (RGBA, tileable)
//
// The numbers: the world's from data/world.json, the visibility from data/c172s-training-values.json (world.vis_km, read
// by world.js). The constants below are method constants (how finely and how far the ground is drawn) or UI constants
// (colours, sizes on the screen), each named and commented.

import { FT } from "../../../sim/atmosphere.js";
import { runwayMarkings, taxiwayMarkings, rectCorners } from "../../../sim/markings.js";
import { papiLights } from "../../../sim/papi.js";

// ---------------------------------------------------------------------------------------------------- method constants
// the terrain quadtree: the biggest chunk (m), the smallest chunk (m), the split factor (split while the eye is nearer than
// K × the chunk's size: about 1.4° per cell at 16 cells a chunk whatever the distance)
export const T_BASE_M = 32768;
export const T_MIN_M = 1024;
export const T_SPLIT_K = 1;
// cells along a chunk's side by quality: "high" (a desktop) and "low" (a phone)
export const T_SEGS = { high: 16, low: 8 };
// skirt depth = SKIRT_K × the chunk's size + SKIRT_MIN_M: deeper than the height error of a chunk twice as coarse on these
// smooth hills (a cosine bump 2.5 km wide is off by under 0.6 % of the cell size at the coarser level)
export const SKIRT_K = 0.01, SKIRT_MIN_M = 2;
// finite-difference step (m) of the terrain normals: the same at every chunk size, so a shared vertex lights the same
export const NORMAL_STEP_M = 4;
// the ground texture's tile (m): 1024 (T_MIN_M) is a multiple, so the tiles run on across every chunk edge
export const TEX_M = 32;
// the floating origin: rebase when the eye is this far from it on any axis, to a grid of this size (m)
export const REBASE_M = 1024, REBASE_GRID_M = 512;
// −ln 0.02: Koschmieder's contrast threshold of 2 % defines the meteorological visibility; an exp² fog with density
// sqrt(KOSCHMIEDER)/V leaves 2 % of the contrast at V
export const KOSCHMIEDER = 3.912;
// chords of a taxiway cap's half circle
const CAP_CHORDS = 8;

// ---------------------------------------------------------------------------------------------------- UI constants: colours
// sRGB hex; converted to linear for the vertex colours. Field tones, the bands above the world's base height, the grass
// of the airfields, the slopes; the pavement, and the structures (by kind)
export const GROUND_COL = {
  fields: ["#7c8b4d", "#909656", "#a79c63", "#6e7f46", "#9b8b5b", "#84904f"],
  field_avg: "#8b8f56",
  airfield: "#6f8b47",
  dry: "#a09464", brown: "#8c7757", rock: "#958b7d", slope: "#7d705f",
};
// band edges in feet above terrain.base_ft (the plains), each blended over BAND_BLEND_FT
export const BANDS_FT = { dry: 150, brown: 450, rock: 900 };
const BAND_BLEND_FT = 120;
// the fields: rectangles FIELD_M[0] × FIELD_M[1] on a grid turned FIELD_DEG from north (cell indices offset by FIELD_OFF so
// the shader's unsigned hash sees the same numbers); drawn per pixel by the terrain's shader (world.js), fading into their
// average colour between FIELD_FADE_D[0] and [1] metres from the eye (far fields are smaller than a pixel and would shimmer)
export const FIELD_M = [260, 340], FIELD_DEG = 17, FIELD_OFF = 32768, FIELD_FADE_D = [4000, 15000];
// the mown airfield grass: within INFIELD_M of a runway, taxiway or ramp (its pavement's edge), faded into the fields over
// INFIELD_BLEND_M; the fields reach the rest of the flat circle
export const INFIELD_M = 90, INFIELD_BLEND_M = 80;
export const PAVE_COL = "#55575a";
export const STRUCT_COL = {
  tower: { wall: "#c9c6bd", roof: "#6d6f73", cab: "#2f4a57", cab_roof: "#3b3d41" },
  terminal: { wall: "#d8cfbd", roof: "#7a7c80", band: "#3c5a6a" },
  hangar: { wall: "#b7bcc2", roof: "#8e9399", door: "#5d6369" },
};
// international orange (the aerospace shade), the PAPI housing colour of AC 150/5345-28H §3.7 (papi.housing_color)
export const PAPI_COL = "#ff4f00";
// the PAPI housing as drawn: the circular gives the height limit (papi.unit_h_max_in) and the colour, not the shape. A game
// drawing: width across the beam, height, depth along the beam (m), the lens height on the front face (m)
export const PAPI_BOX_M = [1.1, 0.75, 0.7], PAPI_LENS_H_M = 0.5;
// the PAPI dot on the screen (px at a viewport 800 px high): smallest and largest size, and the distance (m) under which
// it is drawn at its largest. UI: the lens itself is under a pixel beyond a few hundred metres, the light is not
export const DOT_PX = [3, 12], DOT_FULL_M = 250;
// UI aid: far out, the four units of a bar are closer on the screen than a dot is wide (4 units about 9 m apart are 1.3 px apart
// at 3 NM on an 800 px screen). The drawn lenses are spread outward from the inboard unit (units[0], nearest the runway, so the
// row never grows over the runway) until neighbours are DOT_SEP_PX apart
// (for an 800 px viewport, never under DOT_SEP_MIN_PX), and a dot is never wider than DOT_SEP_FILL × that gap. Only the drawing
// moves: the colours are still taken at the real lens points (papiLights on pos_w).
export const DOT_SEP_PX = 6, DOT_SEP_MIN_PX = 4, DOT_SEP_FILL = 0.9;
// the airfield lights (ق164, sim/airfield_lights.js) as drawn. UI: each light colour as seen (sRGB, the shader writes it as
// it is); the dot's size (px at a viewport 800 px high: smallest, largest, never under LAMP_MIN_PX on any screen) and the
// distance (m) under which it is largest; LAMP_FOG = how much of the haze a light keeps (its exponent: lights are seen
// through more haze than the ground they stand on)
export const LAMP_RGB = { white: [1.0, 0.93, 0.8], yellow: [1.0, 0.76, 0.16], green: [0.3, 1.0, 0.55], red: [1.0, 0.16, 0.1], blue: [0.32, 0.5, 1.0] };
export const LAMP_PX = [2.5, 8], LAMP_FULL_M = 120, LAMP_MIN_PX = 2, LAMP_FOG = 0.35;

// ---------------------------------------------------------------------------------------------------- small helpers
const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const D2R = Math.PI / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const xzOf = (p) => (Array.isArray(p) ? p : p && isNum(p.x) ? [p.x, p.z] : null);
export function srgbToLinear(c) { return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
export function hexLinear(hex) {
  const n = parseInt(String(hex).replace("#", ""), 16);
  if (!Number.isFinite(n)) throw new Error(`world_geom: not a colour: ${hex}`);
  return [srgbToLinear(((n >> 16) & 255) / 255), srgbToLinear(((n >> 8) & 255) / 255), srgbToLinear((n & 255) / 255)];
}
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// an integer hash → [0, 1): the field patchwork's tone (deterministic, no Math.random)
export function hash2(i, j) {
  let h = (Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

// ---------------------------------------------------------------------------------------------------- terrain: the quadtree
export const nodeKey = (size, x0, z0) => `${size}:${x0}:${z0}`;
const mkNode = (size, x0, z0, base) => ({ key: nodeKey(size, x0, z0), size, x0, z0, level: Math.round(Math.log2(base / size)) });
// horizontal distance from (x, z) to the square
const sqDist = (x, z, x0, z0, s) => Math.hypot(Math.max(x0 - x, 0, x - x0 - s), Math.max(z0 - z, 0, z - z0 - s));

export function terrainLeaves(eye, opts = {}) {
  if (!Array.isArray(eye) || eye.length !== 3 || !eye.every(isNum)) throw new Error("world_geom: terrainLeaves(eye = [x, y, z], opts)");
  const base = isNum(opts.base_m) ? opts.base_m : T_BASE_M, min = isNum(opts.min_m) ? opts.min_m : T_MIN_M;
  const k = isNum(opts.k) ? opts.k : T_SPLIT_K, far = opts.far_m;
  const agl = Math.max(0, isNum(opts.agl_m) ? opts.agl_m : 0);
  if (!(far > 0)) throw new Error("world_geom: terrainLeaves needs far_m > 0");
  if (!(base >= min && min > 0) || Math.log2(base / min) % 1 !== 0) throw new Error("world_geom: base_m must be min_m × a power of two");
  const [x, , z] = eye, out = [];
  const rec = (size, x0, z0) => {
    const dh = sqDist(x, z, x0, z0, size);
    if (dh > far) return;
    if (size > min && Math.hypot(dh, agl) < k * size) {
      const h = size / 2;
      rec(h, x0, z0); rec(h, x0 + h, z0); rec(h, x0, z0 + h); rec(h, x0 + h, z0 + h);
    } else out.push({ ...mkNode(size, x0, z0, base), d: dh });
  };
  const i0 = Math.floor((x - far) / base), i1 = Math.floor((x + far) / base), j0 = Math.floor((z - far) / base), j1 = Math.floor((z + far) / base);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) rec(base, i * base, j * base);
  out.sort((a, b) => a.d - b.d || a.size - b.size || a.x0 - b.x0 || a.z0 - b.z0);
  return out.map(({ d, ...n }) => n);
}

// the ancestors of a node up to the base, nearest first
export function ancestors(node, base_m = T_BASE_M) {
  const out = [];
  for (let s = node.size * 2; s <= base_m; s *= 2) out.push(mkNode(s, Math.floor(node.x0 / s) * s, Math.floor(node.z0 / s) * s, base_m));
  return out;
}
const inside = (n, a) => n.x0 >= a.x0 && n.z0 >= a.z0 && n.x0 + n.size <= a.x0 + a.size && n.z0 + n.size <= a.z0 + a.size;

export function coverNodes(leaves, isBuilt, base_m = T_BASE_M) {
  const built = typeof isBuilt === "function" ? isBuilt : (k) => isBuilt.has(k);
  const covers = new Map();   // key → node: the ancestors drawn in place of missing leaves
  const force = new Map(), need = [];
  for (const l of leaves) {
    if (built(l.key)) continue;
    need.push(l);
    const anc = ancestors(l, base_m);
    const a = anc.find((n) => built(n.key));
    if (a) covers.set(a.key, a);
    else { const b = anc.length ? anc[anc.length - 1] : l; force.set(b.key, b); covers.set(b.key, b); }
  }
  // an ancestor drawn hides everything inside it; a cover inside a bigger cover goes too
  const cov = [...covers.values()].filter((c) => ![...covers.values()].some((o) => o !== c && o.size > c.size && inside(c, o)));
  const draw = leaves.filter((l) => built(l.key) && !cov.some((c) => inside(l, c)));
  return { draw: [...draw, ...cov], need, force: [...force.values()] };
}

// ---------------------------------------------------------------------------------------------------- terrain: colours
// ctx = groundContext(world): the base height and the airports' flat circles
// an airport's paved outline for the grass: segments [ax, az, bx, bz, half width] and ramp polygons
function infieldOf(a) {
  const seg = [], polys = [];
  for (const r of a.runways || []) if (Array.isArray(r.a) && Array.isArray(r.b) && isNum(r.width_m)) seg.push([r.a[0], r.a[1], r.b[0], r.b[1], r.width_m / 2]);
  for (const t of a.taxiways || []) {
    const pts = (t.points || []).filter((p) => Array.isArray(p) && isNum(p[0]) && isNum(p[1]));
    for (let i = 1; i < pts.length; i++) seg.push([pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], (t.width_m || 0) / 2]);
  }
  for (const r of a.ramps || []) {
    const pts = (r.points || []).filter((p) => Array.isArray(p) && isNum(p[0]) && isNum(p[1]));
    if (pts.length >= 3) { polys.push(pts); for (let i = 0; i < pts.length; i++) { const q = pts[(i + 1) % pts.length]; seg.push([pts[i][0], pts[i][1], q[0], q[1], 0]); } }
  }
  return { seg, polys };
}
const inPoly = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > z) !== (b[1] > z) && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
// the distance (m) from (x, z) to the nearest paved edge of an airport (0 on the pavement)
export function paveDist(x, z, inf) {
  for (const P of inf.polys) if (inPoly(x, z, P)) return 0;
  let d = Infinity;
  for (const [ax, az, bx, bz, hw] of inf.seg) {
    const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
    const t = L2 > 0 ? clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1) : 0;
    d = Math.min(d, Math.max(0, Math.hypot(x - ax - t * dx, z - az - t * dz) - hw));
  }
  return d;
}
export function groundContext(world) {
  const ter = (world && world.terrain) || {};
  const flats = [];
  for (const a of (world && world.airports) || []) {
    const p = xzOf(a.pos);
    if (p && isNum(a.flat_r_m)) flats.push({ x: p[0], z: p[1], r: a.flat_r_m, blend: isNum(ter.blend_m) ? ter.blend_m : 0, inf: infieldOf(a) });
  }
  return { base_ft: isNum(ter.base_ft) ? ter.base_ft : 0, flats, col: Object.fromEntries(Object.entries(GROUND_COL).map(([k, v]) => [k, Array.isArray(v) ? v.map(hexLinear) : hexLinear(v)])) };
}

// the field under (x, z): its index in GROUND_COL.fields (the same hash the terrain's shader uses)
export function fieldIndex(x, z, n = GROUND_COL.fields.length) {
  const c = Math.cos(FIELD_DEG * D2R), s = Math.sin(FIELD_DEG * D2R);
  const u = x * c - z * s, v = x * s + z * c;
  return Math.min(n - 1, Math.floor(hash2(Math.floor(u / FIELD_M[0]) + FIELD_OFF, Math.floor(v / FIELD_M[1]) + FIELD_OFF) * n));
}
// the ground's colour without the fields: [r, g, b, fw] (linear), with the fields' average where the fields go, and fw = how
// much of a field's difference from that average still shows through the airfield grass, the height bands and the slopes
// (each mix scales what was under it by 1 − its weight). cell_m widens the airfield ring on coarse cells.
export function groundBase(x, z, h_m, ny, cell_m, ctx) {
  const C = ctx.col;
  let col = C.field_avg, fw = 1;
  const put = (target, t) => { if (t > 0) { col = mix(col, target, t); fw *= 1 - t; } };
  // the mown airfield grass near the pavement (inside the flat circles); a coarse cell takes it over a wider ring so a far
  // airport still reads as a lighter patch
  let w = 0;
  for (const a of ctx.flats) {
    if (Math.hypot(x - a.x, z - a.z) > a.r) continue;
    const d = paveDist(x, z, a.inf), m = INFIELD_M + cell_m / 2;
    w = Math.max(w, 1 - smooth(m, m + INFIELD_BLEND_M + cell_m / 2, d));
  }
  put(C.airfield, w);
  // the height bands above the plains
  const hf = h_m / FT - ctx.base_ft;
  const b = BAND_BLEND_FT / 2;
  put(C.dry, smooth(BANDS_FT.dry - b, BANDS_FT.dry + b, hf));
  put(C.brown, smooth(BANDS_FT.brown - b, BANDS_FT.brown + b, hf));
  put(C.rock, smooth(BANDS_FT.rock - b, BANDS_FT.rock + b, hf));
  // steep slopes darker and barer (ny = the normal's up component)
  put(C.slope, smooth(0.97, 0.85, ny) * 0.6);
  return [col[0], col[1], col[2], fw];
}
// the colour the terrain shader draws at (x, z) for a field shown at `fade` (1 near, 0 beyond FIELD_FADE_D[1]): linear rgb
export function groundColour(x, z, h_m, ny, cell_m, ctx, fade = 1) {
  const g = groundBase(x, z, h_m, ny, cell_m, ctx), C = ctx.col, f = C.fields[fieldIndex(x, z, C.fields.length)];
  return [0, 1, 2].map((i) => g[i] + g[3] * fade * (f[i] - C.field_avg[i]));
}
// the shader's fade of the fields with the distance from the eye
export function fieldFade(dist_m) { return 1 - smooth(FIELD_FADE_D[0], FIELD_FADE_D[1], dist_m); }

// ---------------------------------------------------------------------------------------------------- terrain: one chunk
// heightAt(x, z) → m MSL (sim/ground.js ground.height); colourAt(x, z, h_m, ny, cell_m) → linear [r, g, b]
export function chunkArrays(node, heightAt, colourAt, segs, opts = {}) {
  const n = Math.max(1, segs | 0), cell = node.size / n, V = n + 1;
  const skirt = SKIRT_K * node.size + SKIRT_MIN_M, step = isNum(opts.normal_m) ? opts.normal_m : NORMAL_STEP_M;
  const verts = V * V + 4 * V, tris = 2 * n * n + 4 * 2 * n;
  const pos = new Float32Array(verts * 3), nrm = new Float32Array(verts * 3), col = new Float32Array(verts * 3), uv = new Float32Array(verts * 2);
  const fw = new Float32Array(verts);   // colourAt's 4th value (groundBase: the fields' weight), 0 when it gives 3
  const idx = new Uint32Array(tris * 3);
  const put = (i, lx, h, lz, N, c) => {
    pos[i * 3] = lx; pos[i * 3 + 1] = h; pos[i * 3 + 2] = lz;
    nrm.set(N, i * 3); col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2]; fw[i] = c.length > 3 ? c[3] : 0;
    uv[i * 2] = (node.x0 + lx) / TEX_M - Math.floor(node.x0 / TEX_M); uv[i * 2 + 1] = (node.z0 + lz) / TEX_M - Math.floor(node.z0 / TEX_M);
  };
  const H = new Float64Array(V * V), NN = [], CC = [];
  for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) {
    const x = node.x0 + i * cell, z = node.z0 + j * cell, h = heightAt(x, z);
    const gx = (heightAt(x + step, z) - heightAt(x - step, z)) / (2 * step), gz = (heightAt(x, z + step) - heightAt(x, z - step)) / (2 * step);
    const l = Math.sqrt(gx * gx + 1 + gz * gz), N = [-gx / l, 1 / l, -gz / l], c = colourAt(x, z, h, N[1], cell);
    const k = j * V + i;
    H[k] = h; NN[k] = N; CC[k] = c;
    put(k, i * cell, h, j * cell, N, c);
  }
  let t = 0;
  const tri = (a, b, c) => { idx[t++] = a; idx[t++] = b; idx[t++] = c; };
  // up-facing seen from above (+y): with x east and z south, a → (x + 1) → (z + 1) turns clockwise seen from above, so
  // the triangles go a, c, b
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = j * V + i, b = a + 1, c = a + V, d = c + 1;
    tri(a, c, b); tri(b, c, d);
  }
  // skirts: the edge vertices again, `skirt` lower, joined to the edge and facing out of the chunk (a crack between two
  // chunks is then covered by the neighbour's skirt, seen from either side). North (z0) and east (x0 + size) edges run
  // the other way round, so their triangles are wound the other way
  const edges = [[[...Array(V).keys()].map((i) => i), true], [[...Array(V).keys()].map((i) => n * V + i), false],
    [[...Array(V).keys()].map((j) => j * V), false], [[...Array(V).keys()].map((j) => j * V + n), true]];
  let v = V * V;
  for (const [e, flip] of edges) {
    const first = v;
    for (const k of e) { put(v, pos[k * 3], H[k] - skirt, pos[k * 3 + 2], NN[k], CC[k]); v++; }
    for (let q = 0; q < n; q++) {
      const a = e[q], b = e[q + 1], c = first + q, d = first + q + 1;
      if (flip) { tri(a, b, c); tri(b, d, c); } else { tri(a, c, b); tri(b, c, d); }
    }
  }
  return { pos, nrm, col, fw, uv, idx, verts, tris };
}

// several chunks in one set of arrays, positions relative to anchor ([x, y, z] of the world frame)
export function mergeChunks(list, anchor) {
  let verts = 0, tris = 0;
  for (const { arr } of list) { verts += arr.verts; tris += arr.tris; }
  const pos = new Float32Array(verts * 3), nrm = new Float32Array(verts * 3), col = new Float32Array(verts * 3), uv = new Float32Array(verts * 2);
  const fw = new Float32Array(verts);
  const idx = verts > 65535 ? new Uint32Array(tris * 3) : new Uint16Array(tris * 3);
  let v = 0, t = 0;
  for (const { node, arr } of list) {
    const dx = node.x0 - anchor[0], dy = -anchor[1], dz = node.z0 - anchor[2];
    for (let i = 0; i < arr.verts; i++) { pos[(v + i) * 3] = arr.pos[i * 3] + dx; pos[(v + i) * 3 + 1] = arr.pos[i * 3 + 1] + dy; pos[(v + i) * 3 + 2] = arr.pos[i * 3 + 2] + dz; }
    nrm.set(arr.nrm, v * 3); col.set(arr.col, v * 3); uv.set(arr.uv, v * 2); if (arr.fw) fw.set(arr.fw, v);
    for (let i = 0; i < arr.tris * 3; i++) idx[t + i] = arr.idx[i] + v;
    v += arr.verts; t += arr.tris * 3;
  }
  return { pos, nrm, col, fw, uv, idx, verts, tris };
}

// ---------------------------------------------------------------------------------------------------- the floating origin
export function rebase(origin, eye, limit_m = REBASE_M, grid_m = REBASE_GRID_M) {
  if (!Array.isArray(eye) || eye.length !== 3 || !eye.every(isNum)) throw new Error("world_geom: rebase(origin, eye = [x, y, z])");
  if (origin && Math.abs(eye[0] - origin[0]) <= limit_m && Math.abs(eye[1] - origin[1]) <= limit_m && Math.abs(eye[2] - origin[2]) <= limit_m) return origin;
  return eye.map((c) => Math.round(c / grid_m) * grid_m + 0);
}

// ---------------------------------------------------------------------------------------------------- airports: pavement
// a flat triangle list on the airport's ground (y = lift_m above the flat elevation), up-facing
function flatTris() {
  const P = [];
  return {
    P,
    tri(a, b, c) {   // a, b, c = [x, z]; turned so that the normal points up (+y)
      const cr = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);   // > 0: clockwise seen from above (z south)
      const q = cr > 0 ? [a, c, b] : [a, b, c];
      if (Math.abs(cr) < 1e-12) return;
      for (const p of q) P.push(p[0], p[1]);
    },
    quad(c) { this.tri(c[0], c[1], c[2]); this.tri(c[0], c[2], c[3]); },
  };
}
// ear clipping of a simple polygon ([[x, z]...], either winding)
export function earClip(pts) {
  const n = pts.length;
  if (n < 3) return [];
  let area = 0;
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const idx = [...Array(n).keys()], out = [];
  const sgn = Math.sign(area) || 1;
  const cross = (a, b, c) => ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) * sgn;
  const inTri = (p, a, b, c) => cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0;
  let guard = 0;
  while (idx.length > 3 && guard++ < n * n) {
    let cut = false;
    for (let i = 0; i < idx.length; i++) {
      const ia = idx[(i + idx.length - 1) % idx.length], ib = idx[i], ic = idx[(i + 1) % idx.length];
      const a = pts[ia], b = pts[ib], c = pts[ic];
      if (cross(a, b, c) <= 0) continue;
      if (idx.some((j) => j !== ia && j !== ib && j !== ic && inTri(pts[j], a, b, c))) continue;
      out.push([ia, ib, ic]); idx.splice(i, 1); cut = true; break;
    }
    if (!cut) break;
  }
  if (idx.length === 3) out.push([idx[0], idx[1], idx[2]]);
  return out;
}
const aptElev = (apt) => (isNum(apt.elev_ft) ? apt.elev_ft : 0) * FT;
const toArrays = (P, anchor, y, uvOf) => {
  const nv = P.length / 2, pos = new Float32Array(nv * 3), uv = new Float32Array(nv * 2);
  for (let i = 0; i < nv; i++) {
    const x = P[i * 2], z = P[i * 2 + 1];
    pos[i * 3] = x - anchor[0]; pos[i * 3 + 1] = y - anchor[1]; pos[i * 3 + 2] = z - anchor[2];
    if (uvOf) { const u = uvOf(x, z); uv[i * 2] = u[0]; uv[i * 2 + 1] = u[1]; }
  }
  return { pos, uv, tris: nv / 3 };
};

export function pavementArrays(apt, anchor, lift_m = 0) {
  const T = flatTris();
  for (const r of apt.runways || []) {
    if (!Array.isArray(r.a) || !Array.isArray(r.b) || !isNum(r.width_m)) continue;
    const dx = r.b[0] - r.a[0], dz = r.b[1] - r.a[1], L = Math.hypot(dx, dz), hw = r.width_m / 2;
    if (!(L > 0)) continue;
    const g = [-dz / L * hw, dx / L * hw];
    T.quad([[r.a[0] + g[0], r.a[1] + g[1]], [r.b[0] + g[0], r.b[1] + g[1]], [r.b[0] - g[0], r.b[1] - g[1]], [r.a[0] - g[0], r.a[1] - g[1]]]);
  }
  for (const t of apt.taxiways || []) {
    const pts = (t.points || []).filter((p) => Array.isArray(p) && isNum(p[0]) && isNum(p[1]));
    if (pts.length < 2 || !isNum(t.width_m)) continue;
    const hw = t.width_m / 2;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
      if (!(L > 0)) continue;
      const g = [-dz / L * hw, dx / L * hw];
      T.quad([[a[0] + g[0], a[1] + g[1]], [b[0] + g[0], b[1] + g[1]], [b[0] - g[0], b[1] - g[1]], [a[0] - g[0], a[1] - g[1]]]);
    }
    // a full disc at every point: the caps at the ends and the joins between segments
    for (const p of pts) for (let k = 0; k < 2 * CAP_CHORDS; k++) {
      const a0 = (k / (2 * CAP_CHORDS)) * 2 * Math.PI, a1 = ((k + 1) / (2 * CAP_CHORDS)) * 2 * Math.PI;
      T.tri(p, [p[0] + hw * Math.cos(a0), p[1] + hw * Math.sin(a0)], [p[0] + hw * Math.cos(a1), p[1] + hw * Math.sin(a1)]);
    }
  }
  for (const r of apt.ramps || []) {
    const pts = (r.points || []).filter((p) => Array.isArray(p) && isNum(p[0]) && isNum(p[1]));
    for (const [i, j, k] of earClip(pts)) T.tri(pts[i], pts[j], pts[k]);
  }
  return toArrays(T.P, anchor, aptElev(apt) + lift_m, (x, z) => [x / TEX_M, z / TEX_M]);
}

// ---------------------------------------------------------------------------------------------------- airports: markings
export function markingArrays(apt, std, anchor, lift_m = 0) {
  const rects = [];
  for (const r of apt.runways || []) rects.push(...runwayMarkings(r, std));
  rects.push(...taxiwayMarkings(apt, std));
  const W = flatTris(), Y = flatTris();
  let nWhite = 0, nYellow = 0;
  for (const r of rects) {
    const c = rectCorners(r);
    if (r.color === "yellow") { Y.quad(c); nYellow++; } else { W.quad(c); nWhite++; }
  }
  const y = aptElev(apt) + lift_m;
  return { white: toArrays(W.P, anchor, y).pos, yellow: toArrays(Y.P, anchor, y).pos, nWhite, nYellow, rects };
}

// ---------------------------------------------------------------------------------------------------- airports: boxes
// a box builder: non-indexed triangles with flat normals and linear colours, positions relative to anchor
function boxes(anchor) {
  const P = [], N = [], C = [];
  // a quad with its outward normal n: wound counter-clockwise seen from outside (three.js's front side) whatever the order
  // the corners come in
  const face = (q, n, col) => {
    const e1 = [q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]], e2 = [q[2][0] - q[0][0], q[2][1] - q[0][1], q[2][2] - q[0][2]];
    const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const qq = cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] >= 0 ? q : [q[0], q[3], q[2], q[1]];
    for (const k of [0, 1, 2, 0, 2, 3]) { const p = qq[k]; P.push(p[0] - anchor[0], p[1] - anchor[1], p[2] - anchor[2]); N.push(...n); C.push(...col); }
  };
  return {
    P, N, C,
    // centre of the bottom [x, y, z], heading (the front faces it), size [width across the front, depth, height]; colours
    // { front, side, back, top }
    box(c, hdg_deg, sz, cols) {
      const h = hdg_deg * D2R, f = [Math.sin(h), 0, -Math.cos(h)], r = [Math.cos(h), 0, Math.sin(h)];
      const [w, d, H] = sz;
      const P3 = (a, b, y) => [c[0] + r[0] * a + f[0] * b, c[1] + y, c[2] + r[2] * a + f[2] * b];
      const x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2;
      // each face: its corners and its outward normal (face() winds it; tests/sim/world_geom.test.mjs checks every one)
      face([P3(x0, z1, 0), P3(x1, z1, 0), P3(x1, z1, H), P3(x0, z1, H)], f, cols.front);           // front (+f)
      face([P3(x1, z0, 0), P3(x0, z0, 0), P3(x0, z0, H), P3(x1, z0, H)], [-f[0], 0, -f[2]], cols.back);
      face([P3(x1, z1, 0), P3(x1, z0, 0), P3(x1, z0, H), P3(x1, z1, H)], r, cols.side);
      face([P3(x0, z0, 0), P3(x0, z1, 0), P3(x0, z1, H), P3(x0, z0, H)], [-r[0], 0, -r[2]], cols.side);
      face([P3(x0, z1, H), P3(x1, z1, H), P3(x1, z0, H), P3(x0, z0, H)], [0, 1, 0], cols.top);
    },
    // a thin panel on a box's front face (a hangar door, a window band): bottom-centre offset along the front
    panel(c, hdg_deg, d, at, size, col) {
      const h = hdg_deg * D2R, f = [Math.sin(h), 0, -Math.cos(h)], r = [Math.cos(h), 0, Math.sin(h)];
      const off = d / 2 + 0.05, [a, y0] = at, [w, H] = size;
      const P3 = (u, y) => [c[0] + r[0] * u + f[0] * off, c[1] + y, c[2] + r[2] * u + f[2] * off];
      face([P3(a - w / 2, y0), P3(a + w / 2, y0), P3(a + w / 2, y0 + H), P3(a - w / 2, y0 + H)], f, col);
    },
    arrays() { return { pos: new Float32Array(P), nrm: new Float32Array(N), col: new Float32Array(C), tris: P.length / 9 }; },
  };
}

export function structureArrays(apt, anchor) {
  const B = boxes(anchor), y = aptElev(apt);
  for (const s of apt.structures || []) {
    const p = xzOf(s.pos), sz = s.size_m;
    if (!p || !Array.isArray(sz) || sz.length !== 3) continue;
    const K = STRUCT_COL[s.kind] || STRUCT_COL.hangar, L = (h) => hexLinear(h);
    const hdg = isNum(s.hdg) ? s.hdg : 0, c = [p[0], y, p[1]];
    const wall = L(K.wall), shade = wall.map((v) => v * 0.82);
    B.box(c, hdg, sz, { front: wall, side: shade, back: shade, top: L(K.roof) });
    if (s.kind === "tower" && Array.isArray(s.cab_m)) {
      const [cw, cd, ch] = s.cab_m;
      B.box([c[0], y + sz[2], c[2]], hdg, [cw, cd, ch], { front: L(K.cab), side: L(K.cab), back: L(K.cab), top: L(K.cab_roof) });
      B.box([c[0], y + sz[2] + ch, c[2]], hdg, [cw * 1.08, cd * 1.08, 0.4], { front: L(K.cab_roof), side: L(K.cab_roof), back: L(K.cab_roof), top: L(K.cab_roof) });
    } else if (s.kind === "hangar") B.panel(c, hdg, sz[1], [0, 0], [sz[0] * 0.8, sz[2] * 0.72], L(K.door));
    else if (s.kind === "terminal") B.panel(c, hdg, sz[1], [0, sz[2] * 0.35], [sz[0] * 0.92, sz[2] * 0.3], L(K.band));
  }
  return B.arrays();
}

// ---------------------------------------------------------------------------------------------------- PAPI (W5)
// the housings: one box per unit standing on base_w, its front facing the site's `out` (towards the approach)
const outHdg = (site) => (Math.atan2(site.out[0], -site.out[1]) / D2R + 360) % 360;
export function papiHousingArrays(sites, anchor) {
  const B = boxes(anchor), K = hexLinear(PAPI_COL), side = K.map((v) => v * 0.8);
  for (const s of sites) for (const u of s.units) B.box(u.base_w, outHdg(s), PAPI_BOX_M, { front: K, side, back: side, top: side });
  return B.arrays();
}
// the lens centres (world frame): on the housing's front face, PAPI_LENS_H_M above base_w. The colour is measured from pos_w
// (the beam centre), never from here (docs/flight-contract.md «For the world renderer»)
export function papiLens(site) {
  const o = site.out, d = PAPI_BOX_M[2] / 2 + 0.02;
  return site.units.map((u) => [u.base_w[0] + o[0] * d, u.base_w[1] + PAPI_LENS_H_M, u.base_w[2] + o[1] * d]);
}
// per unit of every site (in order): white 0..1, intensity 0..1 (of the mode: cd / the mode's top), dark
export function papiDots(eye_w, sites, std, mode = "day") {
  const out = [];
  for (const s of sites) {
    const L = papiLights(eye_w, s, std, { mode });
    for (const l of L) out.push({ site: `${s.apt} ${s.end}`, id: l.id, colour: l.colour, white: l.white, intensity: l.intensity, dark: l.colour === "dark" || !(l.cd > 0) });
  }
  return out;
}
// the dot's size on the screen (px): DOT_PX[1] nearer than DOT_FULL_M, shrinking as 1/distance to DOT_PX[0]; scaled by the
// viewport's height (DOT_PX is for 800 px) and a little by the light's intensity (the beam's edge reads smaller)
export function dotPx(dist_m, viewportH, intensity = 1) {
  const k = clamp(viewportH / 800, 0.6, 2.5);
  const base = DOT_PX[0] + (DOT_PX[1] - DOT_PX[0]) * clamp(DOT_FULL_M / Math.max(1, dist_m), 0, 1);
  return base * k * (0.7 + 0.3 * Math.sqrt(clamp(intensity, 0, 1)));
}
// how far to spread one bar's drawn lenses (pts: its units' lens points, in papi.js order) for an eye at eye_w, with pxPerRad
// pixels per radian on a viewport viewportH px tall: { k (≥ 1), sepPx (neighbours' gap on the screen before), gapPx (after),
// pivot (the inboard lens, which stays) }; a drawn lens is pivot + (lens − pivot)·k
export function papiSpread(pts, eye_w, pxPerRad, viewportH) {
  const n = pts.length, c = [0, 0, 0];
  for (const p of pts) for (let i = 0; i < 3; i++) c[i] += p[i] / n;
  const pivot = n ? pts[0].slice() : c;
  if (n < 2) return { k: 1, sepPx: Infinity, gapPx: Infinity, pivot };
  const row = [0, 1, 2].map((i) => (pts[n - 1][i] - pts[0][i]) / (n - 1));
  const los = [0, 1, 2].map((i) => c[i] - eye_w[i]);
  const d = Math.hypot(...los) || 1;
  const u = los.map((v) => v / d);
  // the part of one unit step across the line of sight, as an angle
  const x = [row[1] * u[2] - row[2] * u[1], row[2] * u[0] - row[0] * u[2], row[0] * u[1] - row[1] * u[0]];
  const sepPx = (Math.hypot(...x) / d) * pxPerRad;
  const want = Math.max(DOT_SEP_MIN_PX, DOT_SEP_PX * viewportH / 800);
  const k = sepPx > 0 ? Math.max(1, want / sepPx) : 1;
  return { k, sepPx, gapPx: sepPx * k, pivot };
}
// the fade of the PAPI with distance: 1 within 0.8 × the range, 0 beyond it (papi.range_sm: by day, at night)
export function papiFade(dist_m, range_m) {
  return 1 - smooth(0.8 * range_m, range_m, dist_m);
}

// an airfield light's dot (px): LAMP_PX[1] nearer than LAMP_FULL_M, shrinking as 1/distance to LAMP_PX[0], scaled by the
// viewport's height (never under LAMP_MIN_PX) and by the system's relative brightness (lights.dot_rel, a game value)
export function lampPx(dist_m, viewportH, rel = 1) {
  const k = clamp(viewportH / 800, 0.6, 2.5);
  const base = LAMP_PX[0] + (LAMP_PX[1] - LAMP_PX[0]) * clamp(LAMP_FULL_M / Math.max(1, dist_m), 0, 1);
  return Math.max(LAMP_MIN_PX, base * k * (0.6 + 0.4 * clamp(rel, 0, 1)));
}
// an airfield light's opacity at dist_m in the haze of visibility vis_m: the exp² transmission to the power LAMP_FOG, and
// gone at the camera's far plane far_m (from 0.85 × far_m)
export function lampAlpha(dist_m, vis_m, far_m) {
  const t = Math.exp(-Math.pow(fogDensity(vis_m) * dist_m, 2));
  return Math.pow(t, LAMP_FOG) * (1 - smooth(0.85 * far_m, far_m, dist_m));
}

// ---------------------------------------------------------------------------------------------------- fog
export function fogDensity(vis_m) {
  if (!(vis_m > 0)) throw new Error("world_geom: fogDensity(vis_m > 0)");
  return Math.sqrt(KOSCHMIEDER) / vis_m;
}
// the distance (m) beyond which the exp² fog leaves under `left` of the contrast
export function fogReach(vis_m, left = 0.01) { return Math.sqrt(-Math.log(left)) / fogDensity(vis_m); }

// ---------------------------------------------------------------------------------------------------- the ground texture
// size × size RGBA bytes of grey grain (a tileable value noise of three octaves, deterministic): the detail texture of the
// terrain and the pavement, multiplied by their colours. Mean about GRAIN_MEAN, so that the vertex colours keep their look
const GRAIN_MEAN = 0.93, GRAIN_AMP = 0.09;
export function grainPixels(size = 256) {
  if (!(size >= 8) || (size & (size - 1)) !== 0) throw new Error("world_geom: grainPixels(size) needs a power of two");
  const out = new Uint8Array(size * size * 4);
  const oct = [[8, 0.5], [32, 0.3], [size, 0.2]];   // [cells across the tile, weight]
  const val = (n, i, j) => hash2(((i % n) + n) % n + n * 7919, ((j % n) + n) % n + n * 104729);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let v = 0;
    for (const [n, w] of oct) {
      const fx = (x / size) * n, fy = (y / size) * n, i = Math.floor(fx), j = Math.floor(fy);
      const tx = fx - i, ty = fy - j, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const a = val(n, i, j), b = val(n, i + 1, j), c = val(n, i, j + 1), d = val(n, i + 1, j + 1);
      v += w * (a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy);
    }
    const g = Math.round(255 * clamp(GRAIN_MEAN + GRAIN_AMP * (2 * v - 1), 0, 1));
    const k = (y * size + x) * 4;
    out[k] = g; out[k + 1] = g; out[k + 2] = g; out[k + 3] = 255;
  }
  return out;
}
