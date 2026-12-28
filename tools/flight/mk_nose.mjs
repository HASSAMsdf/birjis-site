// The aircraft itself as the pilot sees it from the seat (site/v2/flight/nose3d.js): the cowling over the glareshield, the propeller, the
// high wing's underside with its flaps and ailerons, the struts, the main wheels with their legs. Cut here, once, out of the site's own
// 3D model (site/v2/viewer/model.js + parts/, the model every other view of the site shows), so the shapes, the stripes and the colours
// agree everywhere and the page builds nothing. Writes site/v2/flight/nose_data.js.
//   node tools/flight/mk_nose.mjs          writes the file
//   node tools/flight/mk_nose.mjs --check  fails when the file is not what the model gives now (tests/sim/nose3d.test.mjs runs it)
// What is kept: the triangles a head can see. Heads: a grid of points round the pilot's eye (ck.eye) across both front seats and as far as he
// leans; a triangle stays when one of them sees its front through the windshield or a side window, with nothing of the aircraft before it.
// Frame: the cockpit's (docs/flight-contract.md): x right, y up from the cabin floor, z towards the pilot, metres.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url)), OUT = path.join(ROOT, "site/v2/flight/nose_data.js");
const P = makeParams(JSON.parse(fs.readFileSync(path.join(ROOT, "data/c172s-training-values.json"), "utf8")));
const esbuild = createRequire(import.meta.url)("esbuild");
const built = await esbuild.build({ stdin: { contents: 'export * as THREE from "three"; export { buildC172 } from "./site/v2/viewer/model.js";', resolveDir: ROOT, loader: "js" },
  bundle: true, format: "esm", platform: "neutral", write: false, logLevel: "error", alias: { three: path.join(ROOT, "node_modules/three-v2/build/three.module.js") } });
import { MeshoptSimplifier } from "meshoptimizer";
const { THREE, buildC172 } = await import("data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64"));

// ---------------------------------------------------------------------------------------------------- the model's parts, in the cockpit frame
const FLOOR = P.v("cabin.floor_h"), PANEL_X = P.v("panel.x");
const B = buildC172(), src = B.root;
src.updateMatrixWorld(true);
const noseX = B.groups.prop.position.x + P.v("prop.plane_x");
const TO_CK = new THREE.Matrix4().set(0, 0, 1, 0, 0, 1, 0, -FLOOR, -1, 0, 0, noseX - PANEL_X, 0, 0, 0, 1);
// the parts taken (part ids of model.js), with how finely each is kept: the error allowed, in thousandths of its distance from the pilot's eye (one is
// about a pixel of a desktop screen). BOTH: the same on both sides, only the right one is written and the page mirrors it. Left out on purpose: what stands
// behind the seats (tail, baggage door), what cabin3d.js draws from inside (doors, windows, posts), and the small rods inside the wing's gaps
const BOTH = { cowling_baffling: 0.7, cowl_upper: 0.6, cowl_fastener: 3, refuel_handle: 4, wing_skin: 1, wing_root_fairing: 1.6, wing_tiedown_ring: 4, wing_inspection_plate: 7, courtesy_light: 6, cabin_air_inlet: 3,
  wingtip: 1, wing_strut: 0.6, strut_fairing_upper: 2, strut_fairing_lower: 2, refuel_step: 4, main_gear_strut: 1.5, gear_leg_fairing: 1.5, cabin_step: 4, main_wheel_tire: 1.6, wheel_fairing: 1.6, aileron: 0.6, wing_flaps: 0.6, flap_pushrod: 5, fuselage: 0.2 };
const ONE = { oil_access_door: 1.8, spinner: 1, propeller: 1.2, propeller_tip: 1, pitot_static: 5, pitot_mast: 5, fuel_vent_line: 5, landing_taxi_lights: 5 };
const TAKE = { ...BOTH, ...ONE };
// the pieces that turn, by the name of the nearest ancestor (as site/v2/flight/exterior.js), and their hinges: a point and an axis at rest
const BONE_OF = { aileron_l: "ail_l", aileron_r: "ail_r", wing_flaps_l: "flap_l", wing_flaps_r: "flap_r", propeller: "prop" };
const BONES = ["fixed", "ail_l", "ail_r", "flap_l", "flap_r", "prop"];
const node = (n) => { const o = src.getObjectByName(n); if (!o) throw new Error("mk_nose: model.js has no " + n); return o; };
const hinge = (o, axis) => { const M = TO_CK.clone().multiply(o.matrixWorld), p = new THREE.Vector3().setFromMatrixPosition(M), a = new THREE.Vector3(...axis).transformDirection(M); return [...p.toArray(), ...a.toArray()]; };
const HINGE = { ail_l: hinge(node("aileron_l"), [0, 0, 1]), ail_r: hinge(node("aileron_r"), [0, 0, 1]), flap_l: hinge(node("wing_flaps_l"), [0, 0, 1]), flap_r: hinge(node("wing_flaps_r"), [0, 0, 1]), prop: hinge(B.groups.prop, [1, 0, 0]) };
// the paints as the page needs them. A system's teaching colour (the vent line's orange) is bare metal on the aircraft
const PAINT_OF = { sys_fuel: "metal", glass: "lens" };
const pal = [], palIx = new Map();
const palette = (mat) => { const name = PAINT_OF[mat.name] || mat.name, m = PAINT_OF[mat.name] === "metal" ? B.materials.metal : mat;
  if (!palIx.has(name)) { palIx.set(name, pal.length); pal.push([name, m.color.getHex(), Math.round((m.roughness ?? 0.6) * 100) / 100, Math.round((m.metalness ?? 0) * 100) / 100]); } return palIx.get(name); };

const tris = [];   // { v: [3 Vector3], n: [3 Vector3], b, m }
const WS = [P.v("panel.x") * -1 + P.v("windshield.base")[0], P.v("windshield.base")[1] - FLOOR];   // the windshield's lower edge: z, y
src.traverse((o) => {
  if (!o.isMesh || !o.visible) return;
  let id = null, bone = 0;
  for (let p = o; p && p !== src; p = p.parent) { if (!id && p.userData.part_id) id = p.userData.part_id; if (!bone && BONE_OF[p.name]) bone = BONES.indexOf(BONE_OF[p.name]); }
  if (id === "spinner") bone = 0;   // round: it need not turn
  const skin = o.name === "fuselage_mesh";   // of the body only the deck between the cowling and the windshield
  if (!skin && !(id in TAKE) || id === "fuselage" && !skin) return;
  const mat = Array.isArray(o.material) ? o.material[0] : o.material, g = o.geometry, pos = g.attributes.position, nor = g.attributes.normal, ix = g.index, M = TO_CK.clone().multiply(o.matrixWorld), N = new THREE.Matrix3().getNormalMatrix(M), m = palette(mat);
  for (let i = 0, n = ix ? ix.count : pos.count; i + 2 < n; i += 3) {
    const k = [0, 1, 2].map((j) => (ix ? ix.getX(i + j) : i + j)), v = k.map((q) => new THREE.Vector3().fromBufferAttribute(pos, q).applyMatrix4(M)), nn = k.map((q) => new THREE.Vector3().fromBufferAttribute(nor, q).applyMatrix3(N).normalize());
    if (skin && !(v.every((p) => p.z <= WS[0] + 0.012 && p.y > 0.7))) continue;
    const cx = (v[0].x + v[1].x + v[2].x) / 3;   // of a part that is the same on both sides, the right half (and what lies across the middle, once)
    if (id in BOTH && cx < -1e-4) continue;
    tris.push({ v, n: nn, b: bone, m, id, two: id in BOTH && cx > 1e-4 });
  }
});

// ---------------------------------------------------------------------------------------------------- fewer triangles (meshoptimizer, part by part)
const EYE = P.v("ck.eye"), eyeV = new THREE.Vector3(...EYE), D2R = Math.PI / 180;
await MeshoptSimplifier.ready; MeshoptSimplifier.useExperimentalFeatures = true;
const box = (T) => { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const t of T) for (const v of t.v) { const q = [v.x, v.y, v.z]; for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], q[k]); b[k + 3] = Math.max(b[k + 3], q[k]); } } return b; };
function simplify(T) {
  const key = (p, n) => [p.x, p.y, p.z].map((v) => Math.round(v * 1e5)).join() + "|" + [n.x, n.y, n.z].map((v) => Math.round(v * 12)).join(), ix = new Map(), pos = [], nor = [], idx = [];
  let near = 1e9;
  for (const t of T) for (let k = 0; k < 3; k++) { const p = t.v[k], n = t.n[k], q = key(p, n); if (!ix.has(q)) { ix.set(q, pos.length / 3); pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); near = Math.min(near, p.distanceTo(eyeV)); } idx.push(ix.get(q)); }
  const err = near * TAKE[T[0].id] * 1e-3, PA = new Float32Array(pos), NA = new Float32Array(nor), bb = box(T), size = Math.max(bb[3] - bb[0], bb[4] - bb[1], bb[5] - bb[2]);
  const w = (4 * err) / size;   // a normal turned by a quarter of a radian counts as the whole error: the shading stays, not only the outline
  const [out] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(idx), PA, 3, NA, 3, [w, w, w], null, 0, err, ["ErrorAbsolute", "Prune"]);
  const V = (a, i) => new THREE.Vector3(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]), res = [];
  for (let i = 0; i + 2 < out.length; i += 3) { const q = [out[i], out[i + 1], out[i + 2]]; res.push({ ...T[0], v: q.map((j) => V(PA, j)), n: q.map((j) => V(NA, j)) }); }
  return res;
}
// the deck before the windshield: its normals from its own triangles (the model rounds them into the steep frame of the glass, which is not taken)
{ const T = tris.filter((t) => t.id === "fuselage"), key = (p) => [p.x, p.y, p.z].map((v) => Math.round(v * 1e4)).join(), sum = new Map(), F = (t) => t.v[1].clone().sub(t.v[0]).cross(t.v[2].clone().sub(t.v[0]));
  for (const t of T) { const f = F(t); if (f.y < 0) f.negate(); for (const p of t.v) { const k = key(p); if (!sum.has(k)) sum.set(k, new THREE.Vector3()); sum.get(k).add(f); if (Math.abs(p.x) < 1e-4) sum.get(k).x = 0; } }
  for (const t of T) t.n = t.v.map((p) => sum.get(key(p)).clone().normalize()); }
const groups = new Map();
for (const t of tris) { const k = `${t.id}|${t.b}|${t.m}|${t.two}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(t); }
const all = tris.length; tris.length = 0;
for (const T of groups.values()) tris.push(...simplify(T));

// ---------------------------------------------------------------------------------------------------- which of them a head sees
const area = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
for (const t of tris) { t.f = area.crossVectors(e1.subVectors(t.v[1], t.v[0]), e2.subVectors(t.v[2], t.v[0])).clone(); t.a = t.f.length() / 2; t.f.normalize(); if (t.f.dot(t.n[0]) < 0 && t.f.dot(t.n[1]) < 0 && t.f.dot(t.n[2]) < 0) t.f.negate(); t.c = t.v[0].clone().add(t.v[1]).add(t.v[2]).multiplyScalar(1 / 3); }
const HEADS = [];
for (const x of [-0.41, -0.25, -0.09, 0.09, 0.25, 0.41]) for (const y of [EYE[1] - 0.09, EYE[1], EYE[1] + 0.07]) for (const z of [EYE[2] - 0.25, EYE[2], EYE[2] + 0.12]) HEADS.push(new THREE.Vector3(x, y, z));
// a straight look leaves the cabin through glass: over the panel and the windshield's lower edge, over the sill, under the roof (each with a margin of
// a few centimetres, so a window drawn a little bigger does not show a hole)
const HALF = P.v("fuselage.width_max") / 2 - P.v("ck.wall"), SILL = P.v("door.window_sill_h") - FLOOR, ROOF = P.v("windshield.top")[1] - FLOOR, DOOR1 = P.v("door.box")[1] - PANEL_X, MARGIN = 0.06;
function outside(h, p) {
  const d = p.clone().sub(h), at = (s) => [h.x + d.x * s, h.y + d.y * s, h.z + d.z * s];
  if (d.z < 0) { const s = (WS[0] - h.z) / d.z, q = at(s); if (s < 1 && s > 0 && Math.abs(q[0]) < HALF) return q[1] > WS[1] - MARGIN && q[1] < ROOF + MARGIN; }
  if (d.x) { const s = ((d.x < 0 ? -HALF : HALF) - h.x) / d.x, q = at(s); if (s < 1 && s > 0) return q[1] > SILL - MARGIN && q[1] < ROOF + MARGIN && q[2] < DOOR1 + MARGIN && q[2] > WS[0] - 0.02; }
  return false;
}
// a small tree of boxes for "is anything before it": the triangles at rest (the moving pieces and the see-through lenses hide nothing)
const mirror = (t) => { const f = (q) => new THREE.Vector3(-q.x, q.y, q.z); return { ...t, v: [f(t.v[0]), f(t.v[2]), f(t.v[1])], c: f(t.c) }; };
const solid = tris.filter((t) => !t.b && pal[t.m][0] !== "lens"); solid.push(...solid.filter((t) => t.two).map(mirror));
const tree = (T) => { const b = box(T); if (T.length <= 6) return { b, T }; const k = [0, 1, 2].sort((i, j) => b[j + 3] - b[j] - (b[i + 3] - b[i]))[0], ax = "xyz"[k]; T.sort((p, q) => p.c[ax] - q.c[ax]); const h = T.length >> 1; return { b, l: tree(T.slice(0, h)), r: tree(T.slice(h)) }; };
const TREE = tree(solid.slice());
function cut(o, d, t, max) {   // the distance to triangle t along d when it is nearer than max, else max
  const a = t.v[0], u = e1.subVectors(t.v[1], a), w = e2.subVectors(t.v[2], a), px = d.y * w.z - d.z * w.y, py = d.z * w.x - d.x * w.z, pz = d.x * w.y - d.y * w.x, det = u.x * px + u.y * py + u.z * pz;
  if (Math.abs(det) < 1e-12) return max;
  const f = 1 / det, sx = o.x - a.x, sy = o.y - a.y, sz = o.z - a.z, U = f * (sx * px + sy * py + sz * pz); if (U < 0 || U > 1) return max;
  const qx = sy * u.z - sz * u.y, qy = sz * u.x - sx * u.z, qz = sx * u.y - sy * u.x, V = f * (d.x * qx + d.y * qy + d.z * qz); if (V < 0 || U + V > 1) return max;
  const s = f * (w.x * qx + w.y * qy + w.z * qz); return s > 1e-4 && s < max ? s : max;
}
function hit(o, d, max, n = TREE) {   // true when a triangle stands between o and o + d·max
  let t0 = 1e-4, t1 = max;
  for (let k = 0; k < 3; k++) { const i = 1 / d.getComponent(k), oo = o.getComponent(k); let a = (n.b[k] - 1e-6 - oo) * i, b = (n.b[k + 3] + 1e-6 - oo) * i; if (a > b) [a, b] = [b, a]; if (a > t0) t0 = a; if (b < t1) t1 = b; if (!(t0 <= t1)) return false; }
  if (n.T) return n.T.some((t) => cut(o, d, t, max) < max);
  return hit(o, d, max, n.l) || hit(o, d, max, n.r);
}
// the moving pieces are looked at where they can go: the flaps at every notch, the ailerons at both stops, the propeller all the way round
const ail = P.v("surf.aileron_deg"), POSES = { 0: [0], 1: [-ail[1], 0, ail[0]], 2: [-ail[1], 0, ail[0]], 3: P.v("flaps.positions"), 4: P.v("flaps.positions"), 5: [...Array(12)].map((_, i) => i * 30) };
const turned = (b, deg) => { const h = HINGE[BONES[b]]; if (!h || !deg) return null; const p = new THREE.Vector3(h[0], h[1], h[2]); return new THREE.Matrix4().makeTranslation(p.x, p.y, p.z).multiply(new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(h[3], h[4], h[5]).normalize(), deg * D2R)).multiply(new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z)); };
const poses = Object.fromEntries(Object.entries(POSES).map(([b, a]) => [b, a.map((d) => turned(+b, d))]));
const BARY = [[1 / 3, 1 / 3, 1 / 3], [0.8, 0.1, 0.1], [0.1, 0.8, 0.1], [0.1, 0.1, 0.8]], ray = new THREE.Vector3();
function seen(t) {
  for (const M of poses[t.b]) {
    const v = M ? t.v.map((q) => q.clone().applyMatrix4(M)) : t.v, f = M ? t.f.clone().transformDirection(M) : t.f;
    for (const w of BARY) { const p = new THREE.Vector3().addScaledVector(v[0], w[0]).addScaledVector(v[1], w[1]).addScaledVector(v[2], w[2]);
      for (const h of HEADS) { ray.subVectors(p, h); if (ray.dot(f) >= 0) continue; if (!outside(h, p)) continue; const l = ray.length(); if (!hit(h, ray.clone().divideScalar(l), l - 0.012)) return true; } }
  }
  return false;
}
const kept = tris.filter((t) => t.a > 1e-9 && seen(t));
if (process.argv.includes("--list")) { const c = {}; for (const t of tris) (c[t.id] ||= [0, 0])[0]++; for (const t of kept) c[t.id][1]++; for (const [k, v] of Object.entries(c).sort((a, b) => b[1][1] - a[1][1])) console.log(k, v.join(" -> ")); console.log("all", all, "->", tris.length, "->", kept.length, "with the mirrored", kept.length + kept.filter((t) => t.two).length); }

// ---------------------------------------------------------------------------------------------------- one vertex where several meet
const GRAIN = 0.0008, CREASE = Math.cos(32 * D2R), verts = [], cells = new Map(), faces = [];
function vertexOf(p, n, t) {
  const g = Math.max(0.0006, p.distanceTo(eyeV) * GRAIN), q = [p.x, p.y, p.z].map((v) => Math.floor(v / g)), own = `${t.b},${t.m},${t.two},`;
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (const i of cells.get(own + `${q[0] + dx},${q[1] + dy},${q[2] + dz}`) || []) {
    const v = verts[i]; if (v.p.distanceTo(p) <= g && v.n0.dot(n) >= CREASE) { v.n.add(n); return i; }
  }
  const k = own + q.join(); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(verts.length);
  verts.push({ p, n0: n, n: n.clone() }); return verts.length - 1;
}
for (const t of kept.sort((x, y) => x.b - y.b || x.m - y.m || x.two - y.two || y.a - x.a)) {
  const f = t.v.map((p, k) => vertexOf(p, t.n[k], t));
  if (f[0] === f[1] || f[1] === f[2] || f[0] === f[2]) continue;
  const flip = e1.subVectors(t.v[1], t.v[0]).cross(e2.subVectors(t.v[2], t.v[0])).dot(t.f) < 0;   // counter-clockwise from the side the head sees
  faces.push({ i: flip ? [f[0], f[2], f[1]] : f, b: t.b, m: t.m, two: t.two });
}
for (const v of verts) v.n.normalize();

// ---------------------------------------------------------------------------------------------------- how much open air each vertex sees
// (the corner between wing and cabin, the gap before a flap, the wheel in its fairing): the light of the sky and the ground is less there. 128 rays over the
// half round, weighted by the cosine; what stands before one counts less the farther it is, up to REACH metres. The cabin's body hides too
const REACH = 1.1, RAYS = [...Array(128)].map((_, i) => { const u = (i + 0.5) / 128, a = i * Math.PI * (3 - Math.sqrt(5)), r = Math.sqrt(u); return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - u)]; });
const body = [];
src.traverse((o) => { if (!o.isMesh || !["fuselage_mesh", "door_skin", "cabin_door_mesh"].includes(o.name)) return; const pos = o.geometry.attributes.position, ix = o.geometry.index, M = TO_CK.clone().multiply(o.matrixWorld);
  for (let i = 0, n = ix ? ix.count : pos.count; i + 2 < n; i += 3) { const v = [0, 1, 2].map((j) => new THREE.Vector3().fromBufferAttribute(pos, ix ? ix.getX(i + j) : i + j).applyMatrix4(M)); body.push({ v, c: v[0].clone().add(v[1]).add(v[2]).multiplyScalar(1 / 3) }); } });
const AIR = tree([...solid, ...body]);
function first(o, d, max, n = AIR) {   // the distance to the first triangle, or max
  let t0 = 1e-4, t1 = max;
  for (let k = 0; k < 3; k++) { const i = 1 / d.getComponent(k), oo = o.getComponent(k); let a = (n.b[k] - 1e-6 - oo) * i, b = (n.b[k + 3] + 1e-6 - oo) * i; if (a > b) [a, b] = [b, a]; if (a > t0) t0 = a; if (b < t1) t1 = b; if (!(t0 <= t1)) return max; }
  if (n.T) { for (const t of n.T) max = cut(o, d, t, max); return max; }
  return first(o, d, first(o, d, max, n.l), n.r);
}
const upV = new THREE.Vector3(), tx = new THREE.Vector3(), ty = new THREE.Vector3(), dir = new THREE.Vector3();
const airAt = (p, n) => {
  const v = { p, n }; upV.set(Math.abs(v.n.y) < 0.9 ? 0 : 1, Math.abs(v.n.y) < 0.9 ? 1 : 0, 0); tx.crossVectors(upV, v.n).normalize(); ty.crossVectors(v.n, tx);
  const o = v.p.clone().addScaledVector(v.n, 0.006); let s = 0;
  for (const [x, y, z] of RAYS) { dir.set(0, 0, 0).addScaledVector(tx, x).addScaledVector(ty, y).addScaledVector(v.n, z); s += Math.pow(first(o, dir, REACH) / REACH, 0.6); }
  return s / RAYS.length;
};
// at a vertex: the mean over its triangles, each looked at half way to its middle (a long one, as on the strut, would else carry the dark of its two ends)
const airSum = new Float64Array(verts.length), airW = new Float64Array(verts.length);
for (const f of faces) { const [a, b, c] = f.i.map((i) => verts[i]), mid = a.p.clone().add(b.p).add(c.p).divideScalar(3), w = Math.sqrt(e1.subVectors(b.p, a.p).cross(e2.subVectors(c.p, a.p)).length()) + 1e-5;
  f.i.forEach((i) => { airSum[i] += w * airAt(verts[i].p.clone().lerp(mid, 0.5), verts[i].n); airW[i] += w; }); }
const airOf = (i) => airSum[i] / airW[i];

// ---------------------------------------------------------------------------------------------------- the file
// the triangles of one piece and paint one beside the other (small differences, a small file): next is always the one with most corners already
// written, and of those the one whose corners were written last
{ const same = (a, b) => a.b === b.b && a.m === b.m && a.two === b.two, done = [], when = new Map(), left = faces.slice();
  while (left.length) {
    let best = 0, s0 = -1;
    for (let k = 0; k < left.length; k++) { const f = left[k]; if (!same(f, left[0])) break; let n = 0, w = 0; for (const i of f.i) if (when.has(i)) { n++; w = Math.max(w, when.get(i)); } const s = n >= 2 ? 1e6 + (n - 2) * 1e6 + w : n * w; if (s > s0) { s0 = s; best = k; } }
    const [f] = left.splice(best, 1); done.push(f); for (const i of f.i) if (!when.has(i)) when.set(i, when.size);
  }
  faces.splice(0, faces.length, ...done); }
// vertices in the order the triangles first use them; positions in millimetres as differences, normals as two numbers on an octahedron, the open air in
// sixteenths, indices as "how far back from the newest"; each number in as few bytes as it needs (7 bits a byte), all of it as base64
const STEP = 0.001, used = new Map(), order = [];
for (const f of faces) for (const i of f.i) if (!used.has(i)) { used.set(i, order.length); order.push(i); }
const bytes = (a) => { const o = []; for (let v of a) { v = v < 0 ? -2 * v - 1 : 2 * v; while (v > 127) { o.push((v & 127) | 128); v = Math.floor(v / 128); } o.push(v); } return o; };
const at = order.map((i) => verts[i].p.toArray().map((v) => Math.round(v / STEP))), axes = [0, 1, 2].map((k) => at.map((p, i) => p[k] - (i ? at[i - 1][k] : 0)));
const oct = order.map((i) => { const n = verts[i].n, l = Math.abs(n.x) + Math.abs(n.y) + Math.abs(n.z); let x = n.x / l, y = n.y / l; if (n.z < 0) [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)]; return [Math.round((x + 1) * 31.5), Math.round((y + 1) * 31.5)]; });
const air = order.map((i) => Math.max(1, Math.min(16, Math.round(airOf(i) * 16))));
let hi = 0; const back = [];
for (const f of faces) for (const i of f.i) { const k = used.get(i); back.push(hi - k); if (k === hi) hi++; }
const runs = []; for (const f of faces) { const r = runs[runs.length - 1]; if (r && r[0] === f.b && r[1] === f.m && r[2] === +f.two) r[3]++; else runs.push([f.b, f.m, +f.two, 1]); }
const blob = Buffer.from([...axes.flatMap(bytes), ...bytes(oct.map((o, i) => o[0] - (i ? oct[i - 1][0] : 0))), ...bytes(oct.map((o, i) => o[1] - (i ? oct[i - 1][1] : 0))), ...bytes(air.map((v, i) => v - (i ? air[i - 1] : 0))), ...bytes(back)]);
const r5 = (v) => Math.round(v * 1e5) / 1e5, usedPal = new Set(runs.map((r) => r[1]));
const text = `// GENERATED by tools/flight/mk_nose.mjs from the site's 3D model (site/v2/viewer/model.js, parts/). Do not edit by hand: run the tool again
// (tests/sim/nose3d.test.mjs fails while this file is not what the model gives). What the numbers mean: nose3d.js, unpack().
// The aircraft as seen from the two front seats: ${faces.length + faces.filter((f) => f.two).length} triangles, ${faces.filter((f) => f.two).length} of them mirrored from the right side to the left.
export const NOSE = {
  step: ${STEP}, verts: ${order.length}, tris: ${faces.length},
  bones: ${JSON.stringify(BONES)},
  hinge: ${JSON.stringify(Object.fromEntries(Object.entries(HINGE).map(([k, v]) => [k, v.map(r5)])))},
  paint: ${JSON.stringify(pal.map((p, i) => (usedPal.has(i) ? p : 0)))},   // name, colour, roughness, metalness (0: not seen)
  runs: ${JSON.stringify(runs)},   // piece, paint, 1 = mirrored too, triangles
  data: "${blob.toString("base64")}",
};
`;
if (process.argv.includes("--list")) console.log(`vertices ${order.length}, triangles ${faces.length}, bytes ${blob.length}, gzip of the file ${zlib.gzipSync(text, { level: 9 }).length}`);
if (process.argv.includes("--check")) { if (!fs.existsSync(OUT) || fs.readFileSync(OUT, "utf8") !== text) { console.error("site/v2/flight/nose_data.js is not what the model gives: run node tools/flight/mk_nose.mjs"); process.exit(1); } console.log("nose_data.js: as the model gives"); }
else if (!process.argv.includes("--dry")) fs.writeFileSync(OUT, text);
