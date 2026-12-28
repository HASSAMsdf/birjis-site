// node --test tests/sim/ : site/v2/flight/world_geom.js (Phase 5, W3–W5, decisions ق128–ق134): the pure parts of the world
// renderer. The terrain quadtree (LOD by distance and height, a gap-free cover while chunks are built one a frame), the
// chunk arrays (counts, up-facing tops, outward skirts), the ground colours (bands, airfield grass, slopes; the fields themselves are
// land.js, tests/sim/land.test.mjs), the floating origin's rebase, the pavement against sim/ground.js, the paint against
// sim/markings.js rectangle by rectangle, box faces against their normals, the PAPI (housings on base_w, colours from
// papiLights at the real lenses, the UI spread), the buildings' lamps and shadows, the hold signs and the wind socks, fog, the noise texture, the visibility row, and a pure module.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import * as WG from "../../site/v2/flight/world_geom.js";
import { runwayMarkings, taxiwayMarkings, rectCorners } from "../../sim/markings.js";
import { papiSites, papiSite, papiLights, papiReading } from "../../sim/papi.js";
import { createNav } from "../../sim/nav.js";
import { createGround } from "../../sim/ground.js";
import { FT } from "../../sim/atmosphere.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const WORLD = JSON.parse(fs.readFileSync(ROOT + "data/world.json", "utf8"));
const STD = WORLD.standards;
const GROUND = createGround(WORLD, createNav(WORLD));
const APT = Object.fromEntries(WORLD.airports.map((a) => [a.ident, a]));
const CTX = WG.groundContext(WORLD);
const D2R = Math.PI / 180;
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (±${tol})`);
const nearV = (a, b, tol, msg) => a.forEach((v, i) => near(v, b[i], tol, `${msg}[${i}]`));
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vtx = (pos, i) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
// the winding normal of triangle t (three.js's front side: counter-clockwise seen from outside)
const triN = (pos, idx, t) => { const [a, b, c] = idx ? [idx[t * 3], idx[t * 3 + 1], idx[t * 3 + 2]] : [t * 3, t * 3 + 1, t * 3 + 2]; const p = vtx(pos, a); return cross(sub(vtx(pos, b), p), sub(vtx(pos, c), p)); };
const inTri = (p, a, b, c) => {   // [x, z] in the triangle (either winding), with a small tolerance
  const s = (q, r, t) => (r[0] - q[0]) * (t[1] - q[1]) - (r[1] - q[1]) * (t[0] - q[0]);
  const d1 = s(a, b, p), d2 = s(b, c, p), d3 = s(c, a, p), e = 1e-6;
  return !((d1 < -e || d2 < -e || d3 < -e) && (d1 > e || d2 > e || d3 > e));
};
const flatTriangles = (pos, anchor) => { const out = []; for (let t = 0; t < pos.length / 9; t++) out.push([0, 1, 2].map((k) => [pos[(t * 3 + k) * 3] + anchor[0], pos[(t * 3 + k) * 3 + 2] + anchor[2]])); return out; };

// ------------------------------------------------------------------------------------------------------------ purity
test("world_geom and world_frame: pure modules (no JSON, no three.js, no DOM, no randomness, no clock); inputs untouched", () => {
  const imp = (f) => { const src = fs.readFileSync(ROOT + f, "utf8").replace(/\/\/.*$/gm, ""); return { src, imports: [...src.matchAll(/^\s*import\s[^;]*?from\s+["']([^"']+)["']/gm)].map((m) => m[1]) }; };
  const g = imp("site/v2/flight/world_geom.js"), f = imp("site/v2/flight/world_frame.js");
  assert.deepEqual(g.imports, ["../../../sim/atmosphere.js", "../../../sim/markings.js", "../../../sim/papi.js"]);
  assert.deepEqual(f.imports, ["../../../sim/vec.js"]);
  for (const { src } of [g, f]) for (const bad of ["Math.random", "Date.now", "performance.now", "document.", "window.", "\"three\"", "require(", ".json\""]) assert.ok(!src.includes(bad), bad);
  const frozen = JSON.parse(JSON.stringify(WORLD));
  const deepFreeze = (o) => { if (o && typeof o === "object") { Object.freeze(o); for (const v of Object.values(o)) deepFreeze(v); } return o; };
  deepFreeze(frozen);
  const a = frozen.airports[0], anchor = Object.freeze([10, 20, 30]);
  const run = () => JSON.stringify([WG.pavementArrays(a, anchor, 0.03).pos, WG.markingArrays(a, frozen.standards, anchor, 0.06).white, WG.structureArrays(a, anchor).pos,
    WG.groundBase(1234.5, -987.25, 200, 0.99, 64, WG.groundContext(frozen)), WG.terrainLeaves([5, 300, 7], { far_m: 20000, agl_m: 120 }).map((n) => n.key)]);
  assert.equal(run(), run());
  assert.equal(JSON.stringify(frozen), JSON.stringify(WORLD), "inputs unchanged");
});

// ------------------------------------------------------------------------------------------------------------ the quadtree
// every leaf of a selection: aligned, sizes min..base, no overlaps, and every ground point within far_m in exactly one leaf
function checkLeaves(L, eye, far, base = WG.T_BASE_M, min = WG.T_MIN_M) {
  for (const n of L) {
    assert.ok(n.size >= min && n.size <= base && Number.isInteger(Math.log2(n.size / min)), `size ${n.size}`);
    assert.ok(n.x0 % n.size === 0 && n.z0 % n.size === 0, `aligned ${n.key}`);
    assert.equal(n.key, WG.nodeKey(n.size, n.x0, n.z0));
  }
  assert.equal(new Set(L.map((n) => n.key)).size, L.length, "no repeated leaf");
  const step = far / 23;
  for (let i = -23; i <= 23; i++) for (let j = -23; j <= 23; j++) {
    const x = eye[0] + i * step + 0.37, z = eye[2] + j * step + 0.61;
    if (Math.hypot(x - eye[0], z - eye[2]) > far * 0.999) continue;
    const hit = L.filter((n) => x >= n.x0 && x < n.x0 + n.size && z >= n.z0 && z < n.z0 + n.size);
    assert.equal(hit.length, 1, `(${x}, ${z}) is in ${hit.length} leaves`);
  }
}
test("terrainLeaves: a gap-free, overlap-free quadtree out to far_m; small leaves under the eye on the ground, bigger ones high up; nearest first", () => {
  const far = WG.fogReach(40000, 0.01);
  near(far, 43400, 100, "the reach of the 40 km visibility");
  for (const [eye, agl] of [[[0, 183, 0], 0], [[762, 183, 120], 2], [[6318, 490, 0], 305], [[19282, 914, 0], 731], [[-45000, 3000, 70000], 2600]]) {
    const L = WG.terrainLeaves(eye, { far_m: far, agl_m: agl });
    checkLeaves(L, eye, far);
    assert.ok(L.length >= 40 && L.length <= 160, `${L.length} leaves at ${eye}`);
    const under = L.find((n) => eye[0] >= n.x0 && eye[0] < n.x0 + n.size && eye[2] >= n.z0 && eye[2] < n.z0 + n.size);
    // the split rule: a node splits while hypot(its horizontal distance, AGL) < K · size; under the eye the distance is 0,
    // so the leaf there is the biggest size with K · size ≤ AGL (never under T_MIN_M)
    let want = WG.T_BASE_M;
    while (want > WG.T_MIN_M && agl < WG.T_SPLIT_K * want) want /= 2;
    assert.equal(under.size, want, `under the eye at AGL ${agl}`);
    // nearest first: the horizontal distance to each leaf never decreases
    const d = (n) => Math.hypot(Math.max(n.x0 - eye[0], 0, eye[0] - n.x0 - n.size), Math.max(n.z0 - eye[2], 0, eye[2] - n.z0 - n.size));
    for (let i = 1; i < L.length; i++) assert.ok(d(L[i]) >= d(L[i - 1]) - 1e-9, "nearest first");
  }
  // LOD: the leaf size grows with the distance (a 1024 m leaf never beyond K·2048 m; a base leaf never nearer than K·base/2)
  const L0 = WG.terrainLeaves([0, 183, 0], { far_m: far, agl_m: 0 });
  for (const n of L0) {
    const dh = Math.hypot(Math.max(n.x0, 0, -n.x0 - n.size), Math.max(n.z0, 0, -n.z0 - n.size));
    if (n.size > WG.T_MIN_M) assert.ok(dh >= WG.T_SPLIT_K * n.size, `${n.key} at ${dh} m should have split`);
  }
  assert.ok(L0.filter((n) => n.size === WG.T_MIN_M).length >= 4, "the smallest leaves around the eye");
  assert.throws(() => WG.terrainLeaves([0, 0, 0], { far_m: 0 }), /far_m/);
  assert.throws(() => WG.terrainLeaves([0, 0, 0], { far_m: 1000, base_m: 3000, min_m: 1024 }), /power of two/);
  assert.throws(() => WG.terrainLeaves([0, NaN, 0], { far_m: 1000 }), /eye/);
});

test("coverNodes: nothing built draws the base nodes (forced); all built draws the leaves; part built draws a built ancestor in place of its missing leaves, never overlapping", () => {
  const eye = [300, 200, -500], far = 20000;
  const L = WG.terrainLeaves(eye, { far_m: far, agl_m: 20 });
  const none = WG.coverNodes(L, new Set());
  assert.equal(none.need.length, L.length);
  assert.ok(none.force.length > 0 && none.force.every((n) => n.size === WG.T_BASE_M));
  assert.deepEqual(none.draw.map((n) => n.key).sort(), none.force.map((n) => n.key).sort());
  const all = WG.coverNodes(L, new Set(L.map((n) => n.key)));
  assert.equal(all.need.length, 0); assert.equal(all.force.length, 0);
  assert.deepEqual(all.draw.map((n) => n.key).sort(), L.map((n) => n.key).sort());
  // the leaves of one base node missing, that base node built: it is drawn in their place
  const small = L.filter((n) => n.size < WG.T_BASE_M);
  const b = WG.ancestors(small[0]).at(-1);
  const inB = (n) => n.x0 >= b.x0 && n.z0 >= b.z0 && n.x0 + n.size <= b.x0 + b.size && n.z0 + n.size <= b.z0 + b.size;
  const built = new Set([...L.filter((n) => !inB(n)).map((n) => n.key), b.key]);
  const part = WG.coverNodes(L, (k) => built.has(k));
  assert.equal(part.force.length, 0);
  assert.ok(part.draw.some((n) => n.key === b.key));
  assert.ok(!part.draw.some((n) => n.key !== b.key && inB(n)), "nothing drawn inside the stand-in");
  assert.deepEqual(part.need.map((n) => n.key).sort(), L.filter(inB).map((n) => n.key).sort());
  // whatever is built, the drawn set covers every leaf once (no hole, no overlap)
  for (let seed = 1; seed <= 5; seed++) {
    const B = new Set(L.filter((n, i) => WG.hash2(i, seed) < 0.6).map((n) => n.key));
    for (const n of L) for (const a of WG.ancestors(n)) if (WG.hash2(a.x0 + a.size, seed) < 0.5) B.add(a.key);
    const c = WG.coverNodes(L, B);
    for (const n of c.force) B.add(n.key);
    checkLeaves(c.draw, eye, far * 0.98, WG.T_BASE_M, WG.T_MIN_M);
  }
  assert.deepEqual(WG.ancestors({ size: 1024, x0: 3072, z0: -2048 }, 4096).map((n) => n.key), ["2048:2048:-2048", "4096:0:-4096"]);
});

// ------------------------------------------------------------------------------------------------------------ chunks
test("chunkArrays: (n+1)² top vertices and 4 skirts; tops face up, skirts face out of the chunk; heights and colours from the callbacks; mergeChunks keeps them", () => {
  const node = { key: "1024:2048:-1024", size: 1024, x0: 2048, z0: -1024 };
  const hAt = (x, z) => 200 + 30 * Math.sin(x / 300) + 20 * Math.cos(z / 250);
  for (const segs of [8, 16]) {
    const A = WG.chunkArrays(node, hAt, (x, z, h, ny, cell) => [0.1, 0.2, 0.3, cell / 1000], segs);
    const V = segs + 1;
    assert.equal(A.verts, V * V + 4 * V); assert.equal(A.tris, 2 * segs * segs + 8 * segs);
    assert.equal(A.pos.length, A.verts * 3); assert.equal(A.idx.length, A.tris * 3); assert.equal(A.fw.length, A.verts);
    near(A.fw[0], 1024 / segs / 1000, 1e-6, "the 4th value of colourAt");
    for (let k = 0; k < V * V; k++) near(A.pos[k * 3 + 1], hAt(node.x0 + A.pos[k * 3], node.z0 + A.pos[k * 3 + 2]), 1e-3, "height");
    for (let t = 0; t < 2 * segs * segs; t++) assert.ok(triN(A.pos, A.idx, t)[1] > 0, `top triangle ${t} faces down`);
    const mid = [node.size / 2, node.size / 2];
    for (let t = 2 * segs * segs; t < A.tris; t++) {
      const n = triN(A.pos, A.idx, t), a = vtx(A.pos, A.idx[t * 3]);
      const out = [a[0] - mid[0], 0, a[2] - mid[1]];
      // a skirt triangle stands on one edge: its normal is horizontal and points away from the chunk's middle
      assert.ok(Math.abs(n[1]) < 1e-6 * Math.hypot(...n) + 1e-9, "skirt is vertical");
      assert.ok(dot(n, out) > 0, `skirt triangle ${t} faces into the chunk`);
    }
    // normals: unit, and up on flat ground
    for (let k = 0; k < A.verts; k++) near(Math.hypot(A.nrm[k * 3], A.nrm[k * 3 + 1], A.nrm[k * 3 + 2]), 1, 1e-5, "unit normal");
  }
  const flat = WG.chunkArrays(node, () => 183, () => [1, 1, 1], 8);
  assert.ok([...flat.fw].every((v) => v === 0), "3 colour values: no field weight");
  for (let k = 0; k < flat.verts; k++) nearV([flat.nrm[k * 3], flat.nrm[k * 3 + 1], flat.nrm[k * 3 + 2]], [0, 1, 0], 1e-12, "flat normal");
  // two chunks merged around an anchor: the same world points, the indices shifted
  const n2 = { key: "1024:3072:-1024", size: 1024, x0: 3072, z0: -1024 };
  const A1 = WG.chunkArrays(node, hAt, () => [0, 0, 0, 1], 8), A2 = WG.chunkArrays(n2, hAt, () => [0, 0, 0, 0.5], 8);
  const anchor = [2560, 0, -512];
  const M = WG.mergeChunks([{ node, arr: A1 }, { node: n2, arr: A2 }], anchor);
  assert.equal(M.verts, A1.verts + A2.verts); assert.equal(M.tris, A1.tris + A2.tris);
  assert.ok(M.idx instanceof Uint16Array);
  nearV(vtx(M.pos, A1.verts + 5), [A2.pos[15] + n2.x0 - anchor[0], A2.pos[16], A2.pos[17] + n2.z0 - anchor[2]], 1e-3, "second chunk vertex");
  assert.equal(M.idx[A1.tris * 3], A2.idx[0] + A1.verts);
  assert.equal(M.fw[A1.verts], 0.5);
});

// ------------------------------------------------------------------------------------------------------------ ground colours
test("ground colours: plains are the fields; airfield grass beside the pavement; dry, brown and rock bands by height above the plains; steep slopes barer", () => {
  const C = CTX.col, base = WORLD.terrain.base_ft * FT;
  const far = [9000, -6000];   // far from every airport and hill
  nearV(WG.groundBase(far[0], far[1], base, 1, 64, CTX), [...C.field_avg, 1], 1e-12, "plains: the fields' average, all of the field shows");
  // XSDR: 30 m south of the runway centreline (x = 300, between the taxiway joins) is grass 18.55 m from the runway's edge:
  // airfield; 1500 m south of the field is fields
  nearV(WG.groundBase(300, 30, 600 * FT, 1, 32, CTX), [...C.airfield, 0], 1e-12, "the infield");
  near(WG.paveDist(300, 30, CTX.flats[0].inf), 30 - APT.XSDR.runways[0].width_m / 2, 1e-9, "distance to the runway's edge");
  near(WG.paveDist(300, 100, CTX.flats[0].inf), 20 - APT.XSDR.taxiways[0].width_m / 2, 1e-9, "distance to taxiway A's edge");
  assert.equal(WG.paveDist(0, 200, CTX.flats[0].inf), 0, "on the ramp");
  assert.equal(WG.groundBase(0, 1500, 600 * FT, 1, 32, CTX)[3], 1, "the fields reach the flat circle");
  // the bands: +300 ft is all dry (150 ± 60), +600 ft all brown, +1000 ft all rock
  nearV(WG.groundBase(far[0], far[1], base + 300 * FT, 1, 64, CTX), [...C.dry, 0], 1e-9, "+300 ft");
  nearV(WG.groundBase(far[0], far[1], base + 600 * FT, 1, 64, CTX), [...C.brown, 0], 1e-9, "+600 ft");
  nearV(WG.groundBase(far[0], far[1], base + 1000 * FT, 1, 64, CTX), [...C.rock, 0], 1e-9, "+1000 ft");
  const mid = WG.groundBase(far[0], far[1], base + 150 * FT, 1, 64, CTX);
  nearV(mid.slice(0, 3), C.field_avg.map((v, i) => (v + C.dry[i]) / 2), 1e-9, "a band's middle is half and half");
  near(mid[3], 0.5, 1e-9, "half the field shows there");
  // a steep slope (normal 0.8 up): 60 % slope colour, 40 % of the field left
  const st = WG.groundBase(far[0], far[1], base, 0.8, 64, CTX);
  nearV(st.slice(0, 3), C.field_avg.map((v, i) => v * 0.4 + C.slope[i] * 0.6), 1e-9, "slope"); near(st[3], 0.4, 1e-9, "slope fw");
  // the real hills: the top of the highest is rock, its foot fields
  const hill = WORLD.terrain.hills.reduce((a, h) => (h.h_ft > a.h_ft ? h : a));
  const top = GROUND.at(hill.x, hill.z);
  nearV(WG.groundBase(hill.x, hill.z, top.h_m, top.n_w[1], 64, CTX).slice(0, 3), C.rock, 1e-6, `${hill.name_en} top`);
  // colours are linear: sRGB 0.5 → 0.214
  near(WG.srgbToLinear(0.5), 0.21404, 1e-5, "sRGB → linear"); nearV(WG.hexLinear("#ffffff"), [1, 1, 1], 1e-12, "white");
  assert.throws(() => WG.hexLinear("nope"), /colour/);
});

// The patchwork of equal turned rectangles (FIELD_M, fieldIndex, fieldFade, groundColour) is gone on purpose (phase 2 of the one
// cockpit, lane R5: «today's chequerboard of equal squares must go»): the fields, roads, woods, river and villages are the layout of
// land.js, drawn by the same hash in the shader, checked in tests/sim/land.test.mjs. What stays here is the average they vary round.
test("the fields' average is about the mean of land.js's kinds, so that far fields melt into it without a step", async () => {
  const { KINDS } = await import("../../site/v2/flight/land.js");
  const m = [0, 1, 2].map((i) => KINDS.reduce((a, [h]) => a + WG.hexLinear(h)[i], 0) / KINDS.length);
  nearV(CTX.col.field_avg, m, 0.045, "linear mean");
  const M32 = 2n ** 32n, glsl = (i, j) => { let h = (BigInt(i) * 374761393n + BigInt(j) * 668265263n) % M32; h = ((h ^ (h >> 13n)) * 1274126177n) % M32; h ^= h >> 16n; return Number(h) / 2 ** 32; };
  for (const [i, j] of [[32768, 32768], [33000, 32000], [1, 2], [65535, 0]]) assert.equal(WG.hash2(i, j), glsl(i, j), `hash(${i}, ${j})`);
});

// ------------------------------------------------------------------------------------------------------------ floating origin
test("rebase: the origin stays while the eye is within REBASE_M of it on every axis, then snaps to the REBASE_GRID_M grid; world = scene + origin", () => {
  const o = [0, 0, 0];
  assert.equal(WG.rebase(o, [1000, -1000, 1024]), o, "the same object when it stays");
  const n = WG.rebase(o, [1025, 183, 0]);
  assert.notEqual(n, o);
  assert.deepEqual(n, [1024, 0, 0]);
  for (const eye of [[19282.4, 914.4, -3.2], [-45000.7, 3000.1, 70000.9], [35481.2, 164.6, -29772.8], [-0.4, 1024.6, 0.2]]) {
    const r = WG.rebase([0, 0, 0], eye);
    r.forEach((v) => assert.ok(v % WG.REBASE_GRID_M === 0, `on the grid: ${v}`));
    sub(eye, r).forEach((d) => assert.ok(Math.abs(d) <= WG.REBASE_GRID_M / 2, `${eye} − ${r}`));
    assert.equal(WG.rebase(r, eye), r, "stable once rebased");
    // the scene point (float32 as the GPU holds it) plus the origin is the world point to a centimetre
    const scene = new Float32Array(sub(eye, r));
    nearV([scene[0] + r[0], scene[1] + r[1], scene[2] + r[2]], eye, 0.01, "world = scene + origin");
    assert.ok(Object.is(r[0] + 0, r[0]) && !Object.is(r[1], -0) && !Object.is(r[2], -0), "no −0");
  }
  assert.throws(() => WG.rebase(o, [0, 1]), /eye/);
});

// ------------------------------------------------------------------------------------------------------------ airports
test("pavement: every triangle on paved ground (sim/ground.js) and up-facing; every paved point of the runways and ramps drawn", () => {
  for (const apt of WORLD.airports) {
    const anchor = [apt.pos[0] + 7, 0, apt.pos[1] - 3];
    const pv = WG.pavementArrays(apt, anchor, 0.03);
    assert.equal(pv.pos.length, pv.tris * 9);
    for (let t = 0; t < pv.tris; t++) assert.ok(triN(pv.pos, null, t)[1] > 0, `${apt.ident} pavement triangle ${t} faces down`);
    for (let i = 0; i < pv.pos.length / 3; i++) near(pv.pos[i * 3 + 1] + anchor[1], apt.elev_ft * FT + 0.03, 1e-3, "lift");
    const T = flatTriangles(pv.pos, anchor);
    for (const [a, b, c] of T) {
      const g = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3];
      assert.equal(GROUND.at(g[0], g[1]).surf, "paved", `${apt.ident}: a pavement triangle's middle (${g}) is grass`);
    }
    // the reverse on a grid over the airport (runways and ramps: exact; taxiways: away from the round caps' chords)
    const xs = T.flat().map((p) => p[0]), zs = T.flat().map((p) => p[1]);
    let checked = 0;
    for (let x = Math.min(...xs) - 20; x <= Math.max(...xs) + 20; x += 7.3) for (let z = Math.min(...zs) - 20; z <= Math.max(...zs) + 20; z += 3.1) {
      const g = GROUND.at(x, z);
      if (!g.area || g.area.kind === "taxiway") continue;
      checked++;
      assert.ok(T.some((t) => inTri([x, z], ...t)), `${apt.ident} ${g.area.kind} ${g.area.id} at (${x}, ${z}) not drawn`);
    }
    assert.ok(checked > 100, `${apt.ident}: ${checked} paved points`);
  }
});

test("paint: one quad per rectangle of sim/markings.js (XSDR 62 white + 74 yellow), corners from rectCorners, up-facing, above the pavement", () => {
  for (const apt of WORLD.airports) {
    const anchor = [apt.pos[0], 100, apt.pos[1]];
    const mk = WG.markingArrays(apt, STD, anchor, 0.06);
    const rects = [...apt.runways.flatMap((r) => runwayMarkings(r, STD)), ...taxiwayMarkings(apt, STD)];
    assert.equal(mk.rects.length, rects.length);
    assert.equal(mk.nWhite, rects.filter((r) => r.color !== "yellow").length);
    assert.equal(mk.nYellow, rects.filter((r) => r.color === "yellow").length);
    assert.equal(mk.white.length, mk.nWhite * 18); assert.equal(mk.yellow.length, mk.nYellow * 18);
    for (const [arr, list] of [[mk.white, rects.filter((r) => r.color !== "yellow")], [mk.yellow, rects.filter((r) => r.color === "yellow")]]) {
      list.forEach((r, i) => {
        // the six vertices are the four corners (float32, 2 mm at 70 km), every corner used
        const corners = rectCorners(r), used = new Set();
        for (let k = 0; k < 6; k++) {
          const v = vtx(arr, i * 6 + k), x = v[0] + anchor[0], z = v[2] + anchor[2];
          const c = corners.findIndex((p) => Math.abs(p[0] - x) < 0.005 && Math.abs(p[1] - z) < 0.005);
          assert.ok(c >= 0, `${apt.ident} ${r.kind} ${i}: vertex (${x}, ${z}) is no corner`);
          used.add(c);
          near(v[1] + anchor[1], apt.elev_ft * FT + 0.06, 1e-3, "paint lift");
        }
        assert.equal(used.size, 4, `${apt.ident} ${r.kind} ${i}: all four corners`);
        for (const t of [0, 1]) assert.ok(triN(arr, null, i * 2 + t)[1] > 0, "paint faces up");
      });
    }
    if (apt.ident === "XSDR") { assert.equal(mk.nWhite, 62); assert.equal(mk.nYellow, 74); }
  }
});

test("boxes: every face wound outward along its normal; buildings stand on the airport's ground; PAPI housings stand on base_w, the lens on the face", () => {
  const sites = papiSites(WORLD, STD);
  for (const apt of WORLD.airports) {
    const anchor = [apt.pos[0] + 1, 50, apt.pos[1] + 2];
    for (const A of [WG.structureArrays(apt, anchor), WG.structureArrays(apt, anchor, STD), WG.papiHousingArrays(sites.filter((s) => s.apt === apt.ident), anchor)]) {
      assert.equal(A.pos.length, A.tris * 9); assert.equal(A.nrm.length, A.pos.length); assert.equal(A.col.length, A.pos.length);
      for (let t = 0; t < A.tris; t++) {
        const n = [A.nrm[t * 9], A.nrm[t * 9 + 1], A.nrm[t * 9 + 2]], w = triN(A.pos, null, t);
        near(Math.hypot(...n), 1, 1e-6, "unit normal");
        assert.ok(dot(n, w) > 0, `${apt.ident} triangle ${t}: wound against its normal`);
      }
      const ys = []; for (let i = 0; i < A.pos.length / 3; i++) ys.push(A.pos[i * 3 + 1] + anchor[1]);
      near(Math.min(...ys), apt.elev_ft * FT, 1e-3, `${apt.ident}: boxes on the ground`);
    }
    const S = WG.structureArrays(apt, anchor);
    assert.ok(S.tris >= 10 * (apt.structures || []).length, "a box (5 faces: no bottom, 10 triangles) at least per structure");
    assert.equal(S.lit.length, S.pos.length / 3); assert.ok([...S.lit].every((v) => v >= 0 && v <= 1), "lamp light 0..1");
    assert.ok(!(apt.structures || []).length || S.lit.some((v) => v > 0.4), "some window is lit at night");
  }
  for (const s of sites) {
    const anc = s.units[0].base_w, H = WG.papiHousingArrays([s], anc);   // near the site: float32 keeps millimetres
    assert.equal(H.tris, 10 * s.units.length, "5 faces a housing (no bottom)");
    const L = WG.papiLens(s);
    s.units.forEach((u, i) => {
      // the housing's bottom face is centred on base_w
      const box = [];
      for (let k = i * 30; k < (i + 1) * 30; k++) { const v = vtx(H.pos, k); box.push([v[0] + anc[0], v[1] + anc[1], v[2] + anc[2]]); }
      near(Math.min(...box.map((p) => p[1])), u.base_w[1], 1e-3, "the housing stands on base_w");
      const cx = (Math.min(...box.map((p) => p[0])) + Math.max(...box.map((p) => p[0]))) / 2, cz = (Math.min(...box.map((p) => p[2])) + Math.max(...box.map((p) => p[2]))) / 2;
      near(cx, u.base_w[0], 1e-3, `${s.apt} ${s.end} unit ${u.id} x`); near(cz, u.base_w[2], 1e-3, `${s.apt} ${s.end} unit ${u.id} z`);
      // the lens: PAPI_LENS_H_M up, on the face towards the approach
      const d = WG.PAPI_BOX_M[2] / 2 + 0.02;
      nearV(L[i], [u.base_w[0] + s.out[0] * d, u.base_w[1] + WG.PAPI_LENS_H_M, u.base_w[2] + s.out[1] * d], 1e-9, "lens");
      assert.ok(Math.max(...box.map((p) => p[1])) - u.base_w[1] > WG.PAPI_LENS_H_M, "the lens is within the housing's height");
    });
  }
});

// ------------------------------------------------------------------------------------------------------------ PAPI
test("PAPI dots: colours are papiLights at the real units (2W2R on the path at 3 NM, the world eye not the rebased one); the far row spread outward for the screen only", () => {
  const sites = papiSites(WORLD, STD), s27 = papiSite(WORLD, "XSDR", "27", STD);
  const at = (dist, e, h = 0) => { const o = s27.out, r = [-o[1], o[0]], p = s27.units[0].pos_w, c = Math.cos(h * D2R), sn = Math.sin(h * D2R); return [p[0] + dist * (o[0] * c + r[0] * sn), p[1] + dist * Math.tan(e * D2R), p[2] + dist * (o[1] * c + r[1] * sn)]; };
  const eye = at(3 * 1852, s27.path_deg);
  for (const mode of ["day", "night_high"]) {
    const D = WG.papiDots(eye, sites, STD, mode);
    const mine = D.filter((d) => d.site === "XSDR 27");
    assert.equal(papiReading(mine), "2W2R", mode);
    const L = papiLights(eye, s27, STD, { mode });
    mine.forEach((d, i) => { assert.equal(d.white, L[i].white); assert.equal(d.intensity, L[i].intensity); assert.equal(d.dark, L[i].colour === "dark"); });
    assert.ok(D.filter((d) => d.site === "XSDR 09").every((d) => d.dark), "09's lights face the other way");
  }
  for (const [de, want] of [[-0.6, "0W4R"], [0.6, "4W0R"]]) assert.equal(papiReading(WG.papiDots(at(3 * 1852, s27.path_deg + de), [s27], STD).filter((d) => d.site === "XSDR 27")), want);
  // the spread: 800 px tall, 55° fov; at 3 NM neighbours are ~1.2 px apart → spread to DOT_SEP_PX, the inboard lens fixed,
  // the row growing outward (away from the runway), still on its line; near the runway no spread
  const pxPerRad = 800 / (2 * Math.tan(27.5 * D2R));
  const lens = WG.papiLens(s27);
  const sp = WG.papiSpread(lens, eye, pxPerRad, 800);
  assert.ok(sp.sepPx > 0.8 && sp.sepPx < 1.6, `sep ${sp.sepPx}`);
  near(sp.gapPx, WG.DOT_SEP_PX, 1e-9, "gap after"); near(sp.sepPx * sp.k, WG.DOT_SEP_PX, 1e-9, "k");
  nearV(sp.pivot, lens[0], 0, "the inboard lens stays");
  const drawn = lens.map((p) => p.map((v, i) => sp.pivot[i] + (v - sp.pivot[i]) * sp.k));
  const cl = (p) => Math.abs(p[2]);   // runway 09/27 lies on z = 0
  for (let i = 1; i < drawn.length; i++) assert.ok(cl(drawn[i]) > cl(drawn[i - 1]), "outward");
  nearV(cross(sub(drawn[3], drawn[0]), sub(lens[3], lens[0])), [0, 0, 0], 1e-6, "on the row's line");
  assert.equal(WG.papiSpread(lens, at(300, 3), pxPerRad, 800).k, 1, "no spread at 300 m");
  near(WG.papiSpread(lens, eye, pxPerRad / 2, 390).gapPx, WG.DOT_SEP_MIN_PX, 1e-9, "a short phone screen: the floor");
  assert.equal(WG.papiSpread([lens[0]], eye, pxPerRad, 800).k, 1);
  // dot sizes and the fade
  assert.equal(WG.dotPx(100, 800, 1), WG.DOT_PX[1]); near(WG.dotPx(1e6, 800, 1), WG.DOT_PX[0], 0.01, "far");
  assert.ok(WG.dotPx(1000, 800, 1) < WG.dotPx(500, 800, 1) && WG.dotPx(500, 800, 0.1) < WG.dotPx(500, 800, 1));
  near(WG.dotPx(100, 390, 1), WG.DOT_PX[1] * 0.6, 1e-9, "a short screen: 0.6 floor");
  const R = 5 * 1609.344;
  assert.equal(WG.papiFade(0.8 * R, R), 1); assert.equal(WG.papiFade(R, R), 0); assert.ok(WG.papiFade(0.9 * R, R) > 0 && WG.papiFade(0.9 * R, R) < 1);
});

// ------------------------------------------------------------------------------------------------------------ fog, texture, values
test("hold signs, wind socks and the buildings' shadows: beside the pavement, on the grass; the shadows start under the walls and point away from the sun", () => {
  for (const apt of WORLD.airports) {
    for (const h of apt.hold_short || []) {
      const T = WG.signText(apt, h); assert.ok(T, `${apt.ident} ${h.twy} ${h.rwy}: a sign`);
      assert.match(T.text, /^\d{1,2}(-\d{1,2})?$/); assert.ok(String(h.rwy).split("/").length === T.text.split("-").length, `${h.rwy} reads ${T.text}`);
      const at = [h.pos[0] + T.left[0] * (T.half + WG.SIGN_M.off), h.pos[1] + T.left[1] * (T.half + WG.SIGN_M.off)];
      assert.equal(GROUND.at(at[0], at[1]).surf, "grass", `${apt.ident}: the sign ${T.text} stands on the grass`);
    }
    const socks = WG.sockSites(apt); assert.equal(socks.length, 2);
    for (const [x, z] of socks) { assert.equal(GROUND.at(x, z).surf, "grass", "a wind sock on the grass"); assert.ok(WG.paveDist(x, z, WG.groundContext(WORLD).flats.find((f) => f.x === apt.pos[0] && f.z === apt.pos[1]).inf) > 50, "50 m clear of the pavement"); }
    const el = 40 * D2R, az = 150 * D2R, dir = [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)], H = WG.structureShadows(apt, dir);
    assert.equal(H.length, (apt.structures || []).length + (apt.structures || []).filter((q) => q.kind === "tower" && q.cab_m).length, "one outline a building, two for a tower");
    const mean = (L) => [L.reduce((a, p) => a + p[0], 0) / L.length, L.reduce((a, p) => a + p[1], 0) / L.length];
    let k = 0; for (const q of apt.structures || []) { const m = mean(H[k]); assert.ok((m[0] - q.pos[0]) * -dir[0] + (m[1] - q.pos[1]) * -dir[2] > 0, `${q.kind}: away from the sun`); assert.ok(inHull(q.pos, H[k]), `${q.kind}: from its own foot`); k += q.kind === "tower" && q.cab_m ? 2 : 1; }
  }
  function inHull([x, z], L) { let sg = 0; return L.every((a, i) => { const b = L[(i + 1) % L.length], c = (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]); if (Math.abs(c) < 1e-6) return true; if (!sg) sg = Math.sign(c); return Math.sign(c) === sg; }); }
});

test("fog: exp² with 2 % contrast left at the visibility (Koschmieder 3.912); the terrain reaches to 1 %; the noise tile is seamless in all four channels", () => {
  for (const V of [5000, 40000]) {
    const d = WG.fogDensity(V);
    near(Math.exp(-((d * V) ** 2)), Math.exp(-3.912), 1e-12, "2 % at V");
    near(Math.exp(-((d * WG.fogReach(V)) ** 2)), 0.01, 1e-12, "1 % at the reach");
    near(WG.fogReach(V) / V, Math.sqrt(Math.log(100) / 3.912), 1e-12, "reach / V");
  }
  assert.throws(() => WG.fogDensity(0), /vis_m/);
  // four noises for the shaders in place of the one grey grain (on purpose, lane R5): each about 0.5 in the mean, seamless
  const N = 64, G = WG.noisePixels(N);
  assert.equal(G.length, N * N * 4); assert.deepEqual(WG.noisePixels(N), G, "the same every time");
  for (let ch = 0; ch < 4; ch++) {
    let sum = 0, edge = 0, inner = 0;
    for (let i = 0; i < N * N; i++) sum += G[i * 4 + ch];
    near(sum / (N * N) / 255, 0.5, 0.04, `mean of channel ${ch}`);
    const px = (x, y) => G[(((y + N) % N) * N + ((x + N) % N)) * 4 + ch];
    for (let y = 0; y < N; y++) { edge += Math.abs(px(N - 1, y) - px(0, y)) + Math.abs(px(y, N - 1) - px(y, 0)); inner += Math.abs(px(N / 2 - 1, y) - px(N / 2, y)) + Math.abs(px(y, N / 2 - 1) - px(y, N / 2)); }
    assert.ok(edge < inner * 1.6 + N, `the wrap is no sharper than the inside: channel ${ch}, ${edge} vs ${inner}`);
  }
  assert.throws(() => WG.noisePixels(100), /power of two/);
});

test("the values file: world.vis_km is a game value (no source read), in the new block after the annunciators", () => {
  const rows = JSON.parse(fs.readFileSync(ROOT + "data/c172s-training-values.json", "utf8"));
  const list = Array.isArray(rows) ? rows : rows.values || rows.rows;
  const i = list.findIndex((r) => r.id === "world.vis_km");
  assert.ok(i > 0, "world.vis_km");
  const r = list[i];
  assert.equal(r.source, "قيمة لعبة"); assert.equal(r.verified, false); assert.equal(r.unit, "km"); assert.ok(r.value > 0);
  const lastAnnun = list.map((x) => x.id).findLastIndex((id) => id.startsWith("annun."));
  assert.ok(i > lastAnnun, "after the last annun. row");
});

test("world_geom: an airfield light's dot (ق164): largest near, shrinking with the distance, never under LAMP_MIN_PX; faded by the haze and gone at the far plane", () => {
  const { lampPx, lampAlpha, LAMP_PX, LAMP_FULL_M, LAMP_MIN_PX, LAMP_RGB } = WG;
  assert.equal(lampPx(10, 800, 1), LAMP_PX[1]);
  assert.equal(lampPx(LAMP_FULL_M, 800, 1), LAMP_PX[1]);
  let prev = Infinity;
  for (const d of [200, 500, 1000, 5556, 20000]) { const p = lampPx(d, 800, 1); assert.ok(p < prev && p >= LAMP_MIN_PX, `${d} m: ${p} px`); prev = p; }
  assert.ok(lampPx(5556, 390, 0.55) >= LAMP_MIN_PX, "a phone's dot at 3 NM is still a dot");
  assert.ok(lampPx(500, 800, 0.55) < lampPx(500, 800, 1), "a dimmer system draws a smaller dot");
  const vis = 40000, far = 1.25 * vis;
  assert.ok(lampAlpha(100, vis, far) > 0.99);
  assert.ok(lampAlpha(5556, vis, far) > 0.9, "3 NM in clear air");
  assert.ok(lampAlpha(vis, vis, far) > 0.25 && lampAlpha(vis, vis, far) < 0.5, "at the visibility: lights keep more than the ground's 2 %");
  assert.equal(lampAlpha(far, vis, far), 0);
  for (const c of ["white", "yellow", "green", "red", "blue"]) assert.equal(LAMP_RGB[c].length, 3, c);
});
