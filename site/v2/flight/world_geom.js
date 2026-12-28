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
//   chunkArrays(node, heightAt, colourAt, segs, opts) → { pos, nrm, col, fw, idx, verts, tris }   one chunk: a grid
//       of segs × segs cells with skirts hanging under its four edges (they hide the cracks between chunks of two sizes);
//       pos relative to the node's corner (x0, 0, z0); colours linear; fw = colourAt's 4th value (the fields' weight).
//   mergeChunks(list, anchor) → the same arrays for several chunks at once, pos relative to `anchor` [x, y, z]
//   groundBase(x, z, h_m, ny, cell_m, ctx) → [r, g, b, fw] linear: the airfield grass near the pavement, the height
//       bands and the slopes over the fields' average; fw = how much of a field still shows (land.js draws the fields, per pixel,
//       in world_gl.js)
//   rebase(origin, eye, limit_m, grid_m) → the floating origin: `origin` itself while the eye is within limit_m of it on
//       every axis, else the eye snapped to grid_m
// Airports (W4)
//   pavementArrays(apt, anchor, lift_m) → { pos, tris }   runways (rectangles), taxiways (each segment a capsule: the
//       sim/ground.js "within width_m/2 of the polyline"), ramps (ear-clipped polygons); one colour, so their overlaps
//       draw the same pixels
//   markingArrays(apt, std, anchor, lift_m) → { white, yellow, nWhite, nYellow, rects }   sim/markings.js's rectangles,
//       two triangles each, one array per colour
//   structureArrays(apt, anchor, std) → { pos, nrm, col, lit, tris }   the airport's buildings (world.json structures) on its flat
//       ground, and with std the holding position signs; lit = how much lamp light stands behind a face at dusk and at night
//   structureShadows(apt, dir) → [[[x, z] …] …]   their shadows' outlines on the ground; signText(apt, hold) → the sign's text
//   sockSites(apt) → [[x, z] …]   where the wind socks stand
//   papiHousingArrays(sites, anchor) → { pos, nrm, col, tris } and papiLens(site) → [[x, y, z]] the lens centres
// Lights (W5)
//   papiDots(eye_w, sites, std, mode) → [{ site, id, colour, white, intensity, dark }] papiLights(eye_w, site, std) per unit
//   dotPx(dist_m, viewportH, intensity) → the PAPI dot's size on the screen (px); papiFade(dist_m, range_m)
//   papiSpread(lensPts, eye_w, pxPerRad, viewportH) → { k, sepPx, gapPx, pivot }  the screen-only spread of a far bar
//   lampPx(dist_m, viewportH, rel) and lampAlpha(dist_m, vis_m, far_m): an airfield light's dot (ق164; the lights' places
//   and colours are sim/airfield_lights.js), LAMP_RGB its colours
// Haze: fogDensity(vis_m), fogReach(vis_m, left). The shaders' noise: noisePixels(size) (RGBA, tileable)
//
// The numbers: the world's from data/world.json, the visibility from data/c172s-training-values.json (world.vis_km, read
// by world.js). The constants below are method constants (how finely and how far the ground is drawn) or UI constants
// (colours, sizes on the screen), each named and commented.

import { FT } from "../../../sim/atmosphere.js";
import { runwayMarkings, taxiwayMarkings, rectCorners } from "../../../sim/markings.js";
import { papiLights } from "../../../sim/papi.js";

// ---------------------------------------------------------------------------------------------------- method constants
// the terrain quadtree: the biggest chunk (m), the smallest chunk (m), the split factor (split while the eye is nearer than
// K × the chunk's size)
export const T_BASE_M = 32768;
export const T_MIN_M = 1024;
export const T_SPLIT_K = 1;
// cells along a chunk's side by quality: "high" (a desktop) and "low" (a phone)
export const T_SEGS = { high: 12, low: 8 };
// skirt depth = SKIRT_K × the chunk's size + SKIRT_MIN_M: deeper than the height error of a chunk twice as coarse on these
// smooth hills (a cosine bump 2.5 km wide is off by under 0.6 % of the cell size at the coarser level)
export const SKIRT_K = 0.01, SKIRT_MIN_M = 2;
// finite-difference step (m) of the terrain normals: the same at every chunk size, so a shared vertex lights the same
export const NORMAL_STEP_M = 4;
// the floating origin: rebase when the eye is this far from it on any axis, to a grid of this size (m)
export const REBASE_M = 1024, REBASE_GRID_M = 512;
// −ln 0.02: Koschmieder's contrast threshold of 2 % defines the meteorological visibility; an exp² fog with density
// sqrt(KOSCHMIEDER)/V leaves 2 % of the contrast at V
export const KOSCHMIEDER = 3.912;
// chords of a taxiway cap's half circle
const CAP_CHORDS = 8;

// ---------------------------------------------------------------------------------------------------- UI constants: colours
// sRGB hex; converted to linear for the vertex colours. The fields' average (land.js draws the fields), the bands above the
// world's base height, the grass of the airfields, the slopes; the pavement, and the structures (by kind)
export const GROUND_COL = {
  field_avg: "#8e8a54",
  airfield: "#727f4a",
  dry: "#a09464", brown: "#8c7757", rock: "#958b7d", slope: "#7d705f",
};
// band edges in feet above terrain.base_ft (the plains), each blended over BAND_BLEND_FT
export const BANDS_FT = { dry: 150, brown: 450, rock: 900 };
const BAND_BLEND_FT = 120;
// the mown airfield grass: within INFIELD_M of a runway, taxiway or ramp (its pavement's edge), faded into the fields over
// INFIELD_BLEND_M; the fields reach the rest of the flat circle
export const INFIELD_M = 90, INFIELD_BLEND_M = 80;
export const PAVE_COL = "#55575a";
export const STRUCT_COL = {
  tower: { wall: "#cfcbc0", roof: "#6d6f73", cab: "#2f4650", cab_roof: "#dedbd2", trim: "#8b8d8e" },
  terminal: { wall: "#d8cfbd", roof: "#85868a", band: "#33505e", trim: "#f0ece2" },
  hangar: { wall: "#b9bfc2", roof: "#9aa2a8", door: "#8d969b", trim: "#5f686d", sky: "#c9d2d6" },
  sign: { red: "#b3261e", white: "#f4f4f0", back: "#3a3c3e" },
};
// a holding position sign (red, white numbers; sim data hold_short): a game drawing. Its middle this far off the taxiway's edge,
// the legs' height, the face's height, the numerals' height (m)
export const SIGN_M = { off: 3.6, leg: 0.22, h: 0.78, num: 0.46 };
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
// an integer hash → [0, 1) (deterministic, no Math.random)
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
// ---------------------------------------------------------------------------------------------------- terrain: one chunk
// heightAt(x, z) → m MSL (sim/ground.js ground.height); colourAt(x, z, h_m, ny, cell_m) → linear [r, g, b]
export function chunkArrays(node, heightAt, colourAt, segs, opts = {}) {
  const n = Math.max(1, segs | 0), cell = node.size / n, V = n + 1;
  const skirt = SKIRT_K * node.size + SKIRT_MIN_M, step = isNum(opts.normal_m) ? opts.normal_m : NORMAL_STEP_M;
  const verts = V * V + 4 * V, tris = 2 * n * n + 4 * 2 * n;
  const pos = new Float32Array(verts * 3), nrm = new Float32Array(verts * 3), col = new Float32Array(verts * 3);
  const fw = new Float32Array(verts);   // colourAt's 4th value (groundBase: the fields' weight), 0 when it gives 3
  const idx = new Uint32Array(tris * 3);
  const put = (i, lx, h, lz, N, c) => {
    pos[i * 3] = lx; pos[i * 3 + 1] = h; pos[i * 3 + 2] = lz;
    nrm.set(N, i * 3); col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2]; fw[i] = c.length > 3 ? c[3] : 0;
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
  return { pos, nrm, col, fw, idx, verts, tris };
}

// several chunks in one set of arrays, positions relative to anchor ([x, y, z] of the world frame)
export function mergeChunks(list, anchor) {
  let verts = 0, tris = 0;
  for (const { arr } of list) { verts += arr.verts; tris += arr.tris; }
  const pos = new Float32Array(verts * 3), nrm = new Float32Array(verts * 3), col = new Float32Array(verts * 3);
  const fw = new Float32Array(verts);
  const idx = verts > 65535 ? new Uint32Array(tris * 3) : new Uint16Array(tris * 3);
  let v = 0, t = 0;
  for (const { node, arr } of list) {
    const dx = node.x0 - anchor[0], dy = -anchor[1], dz = node.z0 - anchor[2];
    for (let i = 0; i < arr.verts; i++) { pos[(v + i) * 3] = arr.pos[i * 3] + dx; pos[(v + i) * 3 + 1] = arr.pos[i * 3 + 1] + dy; pos[(v + i) * 3 + 2] = arr.pos[i * 3 + 2] + dz; }
    nrm.set(arr.nrm, v * 3); col.set(arr.col, v * 3); if (arr.fw) fw.set(arr.fw, v);
    for (let i = 0; i < arr.tris * 3; i++) idx[t + i] = arr.idx[i] + v;
    v += arr.verts; t += arr.tris * 3;
  }
  return { pos, nrm, col, fw, idx, verts, tris };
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
const toArrays = (P, anchor, y) => {
  const nv = P.length / 2, pos = new Float32Array(nv * 3);
  for (let i = 0; i < nv; i++) {
    const x = P[i * 2], z = P[i * 2 + 1];
    pos[i * 3] = x - anchor[0]; pos[i * 3 + 1] = y - anchor[1]; pos[i * 3 + 2] = z - anchor[2];
  }
  return { pos, tris: nv / 3 };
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
  return toArrays(T.P, anchor, aptElev(apt) + lift_m);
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
  const P = [], N = [], C = [], L = [];
  let lit = 0;   // of the face being added: how much of a lamp shines behind it at dusk and at night (windows)
  const push = (p, n, col) => { P.push(p[0] - anchor[0], p[1] - anchor[1], p[2] - anchor[2]); N.push(...n); C.push(...col); L.push(lit); };
  // a quad with its outward normal n: wound counter-clockwise seen from outside (three.js's front side) whatever the order
  // the corners come in; ns = the four corners' own normals (a curved roof)
  const face = (q, n, col, ns) => {
    const e1 = [q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]], e2 = [q[2][0] - q[0][0], q[2][1] - q[0][1], q[2][2] - q[0][2]];
    const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const ok = cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] >= 0, i4 = ok ? [0, 1, 2, 3] : [0, 3, 2, 1];
    for (const k of q.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3]) { const i = q.length === 3 ? (ok ? k : [0, 2, 1][k]) : i4[k]; push(q[i], ns ? ns[i] : n, col); }
  };
  const nrmOf = (q, out) => {   // a face's own normal, on the side of `out`
    const a = [0, 1, 2].map((i) => q[1][i] - q[0][i]), c = [0, 1, 2].map((i) => q[2][i] - q[0][i]), n = [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]];
    const l = Math.hypot(...n) || 1, k = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? -1 : 1; return n.map((v) => (v * k) / l);
  };
  // the frame of a building: its bottom's centre, its heading: (a across the front, b toward the front, y up) → world
  const frame = (c, hdg_deg) => {
    const h = hdg_deg * D2R, f = [Math.sin(h), 0, -Math.cos(h)], r = [Math.cos(h), 0, Math.sin(h)];
    return { f, r, at: (a, b, y) => [c[0] + r[0] * a + f[0] * b, c[1] + y, c[2] + r[2] * a + f[2] * b], dir: (a, b, y) => [r[0] * a + f[0] * b, y, r[2] * a + f[2] * b] };
  };
  return {
    P, N, C, face, nrmOf, frame,
    lamp(v) { lit = v; },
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
    // a thin panel on a box's front face (a hangar door, a window): its bottom's centre along the front and up, its size, and
    // how far it stands off the wall
    panel(c, hdg_deg, d, at, size, col, out = 0.05) {
      const h = hdg_deg * D2R, f = [Math.sin(h), 0, -Math.cos(h)], r = [Math.cos(h), 0, Math.sin(h)];
      const off = d / 2 + out, [a, y0] = at, [w, H] = size;
      const P3 = (u, y) => [c[0] + r[0] * u + f[0] * off, c[1] + y, c[2] + r[2] * u + f[2] * off];
      face([P3(a - w / 2, y0), P3(a + w / 2, y0), P3(a + w / 2, y0 + H), P3(a - w / 2, y0 + H)], f, col);
    },
    arrays() { return { pos: new Float32Array(P), nrm: new Float32Array(N), col: new Float32Array(C), lit: new Float32Array(L), tris: P.length / 9 }; },
  };
}

// the buildings inside the boxes of world.json (size_m is the outline: the ridge of a hangar's roof is its height), and the
// holding position signs (std = world.standards: the numerals' strokes; none without it)
export function structureArrays(apt, anchor, std = null) {
  const B = boxes(anchor), y = aptElev(apt), L = (h, k = 1) => hexLinear(h).map((v) => v * k);
  for (const s of apt.structures || []) {
    const p = xzOf(s.pos), sz = s.size_m;
    if (!p || !Array.isArray(sz) || sz.length !== 3) continue;
    const K = STRUCT_COL[s.kind] || STRUCT_COL.hangar, hdg = isNum(s.hdg) ? s.hdg : 0, c = [p[0], y, p[1]], [w, d, H] = sz;
    if (s.kind === "tower" && Array.isArray(s.cab_m)) tower(B, c, hdg, sz, s.cab_m, K, L);
    else if (s.kind === "terminal") {
      const wall = L(K.wall), side = L(K.wall, 0.86);
      B.box(c, hdg, [w, d, H - 0.5], { front: wall, side, back: side, top: L(K.roof) });
      B.box([c[0], y + H - 0.5, c[2]], hdg, [w + 0.8, d + 0.8, 0.5], { front: L(K.trim), side: L(K.trim, 0.9), back: L(K.trim, 0.9), top: L(K.roof) });
      const n = Math.max(3, Math.round(w / 3.2)), pw = w / n;   // the glass front: panes between light posts, some lit at night
      B.panel(c, hdg, d, [0, H * 0.13], [w * 0.95, H * 0.6], L(K.trim, 0.8), 0.04);
      for (let i = 0; i < n; i++) for (const [y0, h] of [[0.15, 0.34], [0.52, 0.19]]) {
        const g = hash2(i + 11, Math.round(y0 * 100)); B.lamp(g < 0.62 ? 0.5 + 0.5 * g : 0.12);
        B.panel(c, hdg, d, [-w / 2 + pw * (i + 0.5), H * y0], [pw - 0.24, H * h], L(K.band, 0.75 + 0.5 * g), 0.07);
      }
      B.lamp(0);
      const F = B.frame(c, hdg), cn = F.at(0, d / 2 + 1.6, 3.1);   // a canopy over the door, and the plant on the roof
      B.box(cn, hdg, [Math.min(9, w * 0.35), 3.2, 0.28], { front: L(K.trim), side: L(K.trim), back: L(K.trim), top: L(K.roof) });
      for (const a of [-1, 1]) B.box(F.at(a * Math.min(4, w * 0.15), d / 2 + 2.9, 0), hdg, [0.18, 0.18, 3.1], { front: wall, side, back: side, top: side });
      for (const [a, b, u, v, h] of [[-0.28, -0.1, 3, 2.4, 1.3], [0.2, 0.08, 2.2, 2.2, 1]]) { const q = F.at(a * w, b * d, H); B.box(q, hdg, [Math.min(u, w * 0.12), v, h], { front: L(K.roof, 1.2), side: L(K.roof), back: L(K.roof), top: L(K.roof, 1.3) }); }
    } else hangar(B, c, hdg, sz, K, L);
  }
  if (std) for (const h of apt.hold_short || []) sign(B, apt, h, std, y);
  return B.arrays();
}
// a hangar: a round roof between two gables, sliding door leaves, a strip of light in the roof and small windows
function hangar(B, c, hdg, [w, d, H], K, L) {
  const F = B.frame(c, hdg), wall = L(K.wall), n = 8, eave = H * 0.64, rise = H - eave, R = (w * w / 4 + rise * rise) / (2 * rise), a0 = Math.asin(w / 2 / R);
  const ring = [];
  for (let i = 0; i <= n; i++) { const a = -a0 + (2 * a0 * i) / n; ring.push([Math.sin(a) * R, H - R + Math.cos(a) * R, Math.sin(a), Math.cos(a)]); }
  const side = L(K.wall, 0.86);
  for (const s of [1, -1]) {
    B.face([F.at(s * w / 2, -d / 2, 0), F.at(s * w / 2, d / 2, 0), F.at(s * w / 2, d / 2, eave), F.at(s * w / 2, -d / 2, eave)], F.dir(s, 0, 0), side);
    const nf = F.dir(0, s, 0), col = s > 0 ? wall : side;   // the gables: a fan under the round roof
    B.face([F.at(-w / 2, s * d / 2, 0), F.at(w / 2, s * d / 2, 0), F.at(w / 2, s * d / 2, eave), F.at(-w / 2, s * d / 2, eave)], nf, col);
    for (let i = 1; i < n; i++) B.face([F.at(ring[0][0], s * d / 2, ring[0][1]), F.at(ring[i][0], s * d / 2, ring[i][1]), F.at(ring[i + 1][0], s * d / 2, ring[i + 1][1])], nf, col);
  }
  const o = 0.35;   // the roof reaches over the gables
  for (let i = 0; i < n; i++) {
    const [x0, y0, s0, k0] = ring[i], [x1, y1, s1, k1] = ring[i + 1], q = [F.at(x0, d / 2 + o, y0 + 0.06), F.at(x1, d / 2 + o, y1 + 0.06), F.at(x1, -d / 2 - o, y1 + 0.06), F.at(x0, -d / 2 - o, y0 + 0.06)];
    const n0 = F.dir(s0, 0, k0), n1 = F.dir(s1, 0, k1), roof = L(i === 2 || i === n - 3 ? K.sky : K.roof, 0.96 + 0.08 * (i & 1));
    B.face(q, B.nrmOf(q, [0, 1, 0]), roof, [n0, n1, n1, n0]);
  }
  const dw = w * 0.82, dh = H * 0.58, m = 6;
  B.panel(c, hdg, d, [0, 0], [dw + 0.7, dh + 0.45], L(K.trim), 0.04);
  for (let i = 0; i < m; i++) B.panel(c, hdg, d, [-dw / 2 + (dw / m) * (i + 0.5), 0.08], [dw / m - 0.16, dh], L(K.door, 0.9 + 0.2 * (i & 1)), 0.07 + 0.05 * (i & 1));
  B.lamp(0.7);
  for (let i = 0; i < m; i++) B.panel(c, hdg, d, [-dw / 2 + (dw / m) * (i + 0.5), dh * 0.72], [dw / m - 1.1, dh * 0.14], L("#3c4c55"), 0.16);
  for (const s of [90, 270]) for (let i = 0; i < 4; i++) { B.lamp(i & 1 ? 0.5 : 0); B.panel(c, hdg + s, w, [-d / 2 + (d / 4) * (i + 0.5), eave * 0.55], [d / 4 - 1.6, eave * 0.2], L("#3c4c55"), 0.05); }
  B.lamp(0);
}
// a control tower: a slightly tapering shaft with a strip of windows, a walkway, a cab whose glass leans outward, a mast
function tower(B, c, hdg, [w, d, H], [cw, cd, ch], K, L) {
  const F = B.frame(c, hdg), wall = L(K.wall), side = L(K.wall, 0.88), glass = L(K.cab);
  const ring = (x0, z0, y0, x1, z1, y1, col, n = 1) => {   // four sides from one rectangle to a higher one, n panes each
    for (const [ax, az, bx, bz, ox, oz] of [[-1, 1, 1, 1, 0, 1], [1, 1, 1, -1, 1, 0], [1, -1, -1, -1, 0, -1], [-1, -1, -1, 1, -1, 0]]) for (let i = 0; i < n; i++) {
      const P = (sx, sz, y, t0) => F.at(sx[0] * sz[0] + (sx[1] - sx[0]) * sz[0] * t0, sx[2] * sz[1] + (sx[3] - sx[2]) * sz[1] * t0, y), g = n > 1 ? 0.03 : 0, t0 = i / n + g, t1 = (i + 1) / n - g, e = [ax, bx, az, bz];
      const q = [P(e, [x0, z0], y0, t0), P(e, [x0, z0], y0, t1), P(e, [x1, z1], y1, t1), P(e, [x1, z1], y1, t0)];
      B.face(q, B.nrmOf(q, F.dir(ox, oz, 0)), typeof col === "function" ? col(i) : oz > 0 ? col : col.map((v) => v * 0.9));
    }
  };
  ring(w / 2, d / 2, 0, w * 0.43, d * 0.43, H - 1.2, wall);
  ring(w * 0.43, d * 0.43, H - 1.2, cw / 2 - 0.3, cd / 2 - 0.3, H - 0.1, side);   // the shaft opens out under the cab
  B.lamp(0.45);
  for (let i = 0; i < 5; i++) B.panel(c, hdg, d * 0.94, [0, 2.4 + i * (H - 5) / 5], [1.1, 1.5], glass, 0.12);
  B.lamp(0);
  B.box([c[0], c[1] + H - 0.15, c[2]], hdg, [cw + 1.4, cd + 1.4, 0.3], { front: L(K.trim), side: L(K.trim, 0.9), back: L(K.trim, 0.9), top: L(K.trim, 0.8) });
  ring(cw / 2 - 0.55, cd / 2 - 0.55, H + 0.15, cw / 2 - 0.42, cd / 2 - 0.42, H + 1.15, L(K.cab_roof));
  ring(cw / 2 - 0.5, cd / 2 - 0.5, H + 1.15, cw / 2 - 0.05, cd / 2 - 0.05, H + ch - 0.35, L(K.trim, 0.5));
  B.lamp(0.22);
  ring(cw / 2 - 0.46, cd / 2 - 0.46, H + 1.15, cw / 2 - 0.01, cd / 2 - 0.01, H + ch - 0.35, (i) => glass.map((v) => v * (0.8 + 0.35 * hash2(i, 77))), 4);
  B.lamp(0);
  B.box([c[0], c[1] + H + ch - 0.35, c[2]], hdg, [cw + 0.9, cd + 0.9, 0.35], { front: L(K.cab_roof), side: L(K.cab_roof, 0.92), back: L(K.cab_roof, 0.92), top: L(K.roof) });
  B.box([c[0], c[1] + H + ch, c[2]], hdg, [1.6, 1.6, 0.9], { front: L(K.trim), side: L(K.trim, 0.9), back: L(K.trim, 0.9), top: L(K.trim) });
  for (const [a, b, h] of [[1.9, 1.6, 4.2], [-2.1, -1.4, 2.8]]) B.box(F.at(a, b, H + ch), hdg, [0.09, 0.09, h], { front: L(K.cab_roof), side: L(K.cab_roof), back: L(K.cab_roof), top: L(K.cab_roof) });
}
// a holding position sign at the left of the taxiway, level with the painted line, read by the pilot who comes to the runway: the
// runway's number, or both with the threshold on the left first
export function signText(apt, h) {
  const nums = String(h.rwy).split("/"), r = (apt.runways || []).find((q) => String(q.id).split("/").some((e) => nums.includes(e)));
  if (!r) return null;
  const c = xzOf(h.pos), t = (apt.taxiways || []).find((q) => q.id === h.twy);
  if (!t) return null;
  const L = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]), u = [(r.b[0] - r.a[0]) / L, (r.b[1] - r.a[1]) / L], k = (c[0] - r.a[0]) * u[0] + (c[1] - r.a[1]) * u[1];
  const f = [r.a[0] + u[0] * k, r.a[1] + u[1] * k], D = Math.hypot(f[0] - c[0], f[1] - c[1]) || 1, dir = [(f[0] - c[0]) / D, (f[1] - c[1]) / D], left = [dir[1], -dir[0]];
  const ends = String(r.id).split("/");   // the first is the one landed on from a toward b
  const list = nums.length < 2 ? nums : left[0] * -u[0] + left[1] * -u[1] > 0 ? ends : ends.slice().reverse();
  return { text: list.map((q) => String(parseInt(q, 10))).join("-"), dir, left, half: t.width_m / 2 };
}
function sign(B, apt, h, std, y) {
  const S = signText(apt, h), M = std.markings, G = M && (M.glyphs.v || M.glyphs);
  if (!S || !G) return;
  const K = STRUCT_COL.sign, L = (c) => hexLinear(c), k = SIGN_M.num / 60, gap = 9, W = [...S.text].map((c) => (c === "-" ? 14 : G[c].w)), tw = W.reduce((a, b) => a + b, 0) + gap * (W.length - 1), w = tw * k + 0.42;
  const p = xzOf(h.pos), o = S.half + SIGN_M.off + w / 2, c = [p[0] + S.left[0] * o, y + SIGN_M.leg, p[1] + S.left[1] * o], hdg = Math.atan2(-S.dir[0], S.dir[1]) / D2R;
  B.box(c, hdg, [w, 0.22, SIGN_M.h], { front: L(K.back), side: L(K.back), back: L(K.back), top: L(K.back) });
  const F = B.frame(c, hdg);
  for (const a of [-1, 1]) B.box(F.at(a * w * 0.36, 0, -SIGN_M.leg), hdg, [0.08, 0.08, SIGN_M.leg], { front: L(K.back), side: L(K.back), back: L(K.back), top: L(K.back) });
  B.lamp(0.55); B.panel(c, hdg, 0.22, [0, 0.05], [w - 0.1, SIGN_M.h - 0.1], L(K.red), 0.015); B.lamp(0.8);
  // the front faces the pilot: its right hand (frame a) is the pilot's left, so the text runs from +a to −a
  let u = tw / 2; const y0 = (SIGN_M.h - SIGN_M.num) / 2, white = L(K.white), nf = F.f, Q = (uu, tt) => F.at(uu * k, 0.13, y0 + tt * k);
  [...S.text].forEach((ch, i) => {
    for (const st of ch === "-" ? [[0, 25, 14, 35]] : G[ch].s) {
      if (st.length === 4) B.face([Q(u - st[0], st[1]), Q(u - st[2], st[1]), Q(u - st[2], st[3]), Q(u - st[0], st[3])], nf, white);
      else { const [ua, ta, ub, tb, sw] = st, l = Math.hypot(ub - ua, tb - ta), nx = (-(tb - ta) / l) * sw / 2, ny = ((ub - ua) / l) * sw / 2; B.face([Q(u - ua - nx, ta + ny), Q(u - ub - nx, tb + ny), Q(u - ub + nx, tb - ny), Q(u - ua + nx, ta - ny)], nf, white); }
    }
    u -= W[i] + gap;
  });
  B.lamp(0);
}
// the shadows of the buildings on the airport's flat ground, for the direction toward the sun: each a convex outline
// [[x, z] …] (the footprint and the roof's, hull of both); dir = [x, y, z], y > 0
export function structureShadows(apt, dir) {
  const k = [-dir[0] / dir[1], -dir[2] / dir[1]], out = [];
  for (const s of apt.structures || []) {
    const p = xzOf(s.pos), sz = s.size_m; if (!p || !sz) continue;
    const h = (isNum(s.hdg) ? s.hdg : 0) * D2R, f = [Math.sin(h), -Math.cos(h)], r = [Math.cos(h), Math.sin(h)];
    const rect = (w, d, y) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [p[0] + (r[0] * a * w + f[0] * b * d) / 2 + k[0] * y, p[1] + (r[1] * a * w + f[1] * b * d) / 2 + k[1] * y]);
    if (s.kind === "tower" && s.cab_m) { out.push(hull([...rect(sz[0], sz[1], 0), ...rect(sz[0], sz[1], sz[2] - Math.min(sz[2], 4.6 / Math.hypot(...k)))])); out.push(hull([...rect(s.cab_m[0], s.cab_m[1], sz[2]), ...rect(s.cab_m[0], s.cab_m[1], sz[2] + s.cab_m[2])])); }
    else out.push(hull([...rect(sz[0], sz[1], 0), ...rect(sz[0], sz[1], sz[2] * (s.kind === "terminal" ? 1 : 0.64)), ...(s.kind === "terminal" ? [] : rect(sz[0] * 0.3, sz[1], sz[2]))]));
  }
  return out;
}
function hull(P) {   // the convex hull (monotone chain)
  const S = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), x = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (L) => { const H = []; for (const p of L) { while (H.length > 1 && x(H[H.length - 2], H[H.length - 1], p) <= 0) H.pop(); H.push(p); } H.pop(); return H; };
  return [...half(S), ...half(S.slice().reverse())];
}
// where an airport's two wind socks stand: beside the runway, on the side away from its taxiways, SOCK_OFF_M from the
// centreline (a game choice), a share SOCK_AT of the length from each end; [[x, z] …]
export const SOCK_OFF_M = 80, SOCK_AT = 0.16;
export function sockSites(apt) {
  const r = (apt.runways || [])[0]; if (!r) return [];
  const L = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]), u = [(r.b[0] - r.a[0]) / L, (r.b[1] - r.a[1]) / L], n = [-u[1], u[0]];
  const side = Math.sign((apt.taxiways || []).flatMap((t) => t.points).reduce((a, p) => a + (p[0] - r.a[0]) * n[0] + (p[1] - r.a[1]) * n[1], 0)) || 1;
  return [SOCK_AT, 1 - SOCK_AT].map((k) => [r.a[0] + u[0] * L * k - n[0] * side * SOCK_OFF_M, r.a[1] + u[1] * L * k - n[1] * side * SOCK_OFF_M]);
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

// ---------------------------------------------------------------------------------------------------- the noise texture
// size × size RGBA bytes, tileable and deterministic: four noises for the shaders of world_gl.js and sky3d.js. r = fine grain,
// g = clouds of a middle size, b = large soft clouds, a = rounded cells (tree tops, gravel); each about 0.5 in the mean
const OCT = { r: [[64, 0.45], [0, 0.55]], g: [[8, 0.42], [16, 0.28], [32, 0.18], [64, 0.12]], b: [[4, 0.55], [8, 0.3], [16, 0.15]] };
const CELLS = 24;
export function noisePixels(size = 256) {
  if (!(size >= 64) || (size & (size - 1)) !== 0) throw new Error("world_geom: noisePixels(size) needs a power of two of 64 or more");
  const out = new Uint8Array(size * size * 4), N = size * size;
  const put = (ch, V) => {   // stretched so that the mean is 0.5 and three standard deviations fill the byte
    let m = 0, q = 0; for (let i = 0; i < N; i++) m += V[i]; m /= N; for (let i = 0; i < N; i++) q += (V[i] - m) ** 2;
    const k = 1 / (6 * Math.sqrt(q / N) || 1); for (let i = 0; i < N; i++) out[i * 4 + ch] = Math.round(255 * clamp(0.5 + (V[i] - m) * k, 0, 1));
  };
  Object.values(OCT).forEach((oct, ch) => {
    const V = new Float32Array(N);
    for (const [c, w] of oct) {
      const n = c || size, L = new Float32Array(n * n);
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) L[j * n + i] = hash2(i + n * 7919 + ch * 331, j + n * 104729);
      for (let y = 0; y < size; y++) {
        const fy = (y / size) * n, j = Math.floor(fy), ty = fy - j, sy = ty * ty * (3 - 2 * ty), j0 = j * n, j1 = ((j + 1) % n) * n;
        for (let x = 0; x < size; x++) {
          const fx = (x / size) * n, i = Math.floor(fx), tx = fx - i, sx = tx * tx * (3 - 2 * tx), i1 = (i + 1) % n;
          const a = L[j0 + i], b = L[j0 + i1], c0 = L[j1 + i], d = L[j1 + i1];
          V[y * size + x] += w * (a + (b - a) * sx + (c0 - a) * sy + (a - b - c0 + d) * sx * sy);
        }
      }
    }
    put(ch, V);
  });
  const V = new Float32Array(N), P = [];
  for (let j = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++) P.push([i + 0.1 + 0.8 * hash2(i, j + 5000), j + 0.1 + 0.8 * hash2(i + 9000, j), 0.55 + 0.45 * hash2(i + 40, j + 7000)]);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const px = (x / size) * CELLS, py = (y / size) * CELLS, i = Math.floor(px), j = Math.floor(py);
    let best = 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const ii = i + di, jj = j + dj, p = P[(((jj % CELLS) + CELLS) % CELLS) * CELLS + (((ii % CELLS) + CELLS) % CELLS)];
      const dx = px - p[0] - (ii - (((ii % CELLS) + CELLS) % CELLS)), dy = py - p[1] - (jj - (((jj % CELLS) + CELLS) % CELLS));
      best = Math.max(best, p[2] * (1 - (dx * dx + dy * dy) / 1.1));
    }
    V[y * size + x] = best;
  }
  put(3, V);
  return out;
}
