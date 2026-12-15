#!/usr/bin/env node
// The trial Cessna's outside, packed for the viewer and the app: assets/c172/trial-c172.glb -> site/v2/viewer/c172-shell.bin
//
// The trial model (our own procedural work, docs/licenses/c172-trial-model.md) is the shape the owner liked. This tool keeps its surfaces as
// they are and only: moves them into model.js's frame (the spinner's tip on model.js's NOSE), puts the wheels where the data file has them
// (the verified wheelbase), splits the surfaces into the teaching parts model.js already has (the door, the windshield, the wing tips, the trim
// tab, the livery on the door and on the cowl), cuts real openings under the glass so the cabin shows through, adds a lining with rims and end
// walls inside the cabin, caps the cut faces, simplifies each piece (borders kept) and writes them quantised. Nothing is read from the GLB's
// names into the output: the pieces are named after model.js's meshes.
//
//   node tools/c172/trial_shell.mjs           writes the file
//   node tools/c172/trial_shell.mjs --check   fails when the file is not what this tool writes now (check.sh)
//
// Format (version 1, little endian): "B7SH", u32 header length, the header (JSON, padded with spaces to 4 bytes), then per piece:
// positions int16 x3 (quantised to the piece's box), normals int16 x2 (octahedral), indices u16 (u32 when the piece has 65536 vertices or
// more), each block padded to 4 bytes. site/v2/viewer/shell.js reads it.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { MeshoptSimplifier as MS } from "meshoptimizer";
import { decodeShell } from "../../site/v2/viewer/shell.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SRC = "assets/c172/trial-c172.glb", OUT = "site/v2/viewer/c172-shell.bin";
const TV = JSON.parse(fs.readFileSync(path.join(ROOT, "data/c172s-training-values.json"), "utf8"));
const DV = {}; for (const v of TV.values) DV[v.id] = v.value;
const d = (id) => { if (!(id in DV)) throw new Error("trial_shell: no training value " + id); return DV[id]; };

// ---------- the GLB
function loadGlb(file) {
  const buf = fs.readFileSync(file); if (buf.toString("latin1", 0, 4) !== "glTF") throw new Error("not a GLB: " + file);
  let off = 12; const ch = []; while (off < buf.length) { const n = buf.readUInt32LE(off); ch.push(buf.subarray(off + 8, off + 8 + n)); off += 8 + n; }
  const j = JSON.parse(ch[0].toString("utf8")), bin = ch[1];
  const acc = (i) => { const a = j.accessors[i], bv = j.bufferViews[a.bufferView], n = { SCALAR: 1, VEC3: 3 }[a.type], T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array }[a.componentType];
    if (!n || !T || (bv.byteStride && bv.byteStride !== n * T.BYTES_PER_ELEMENT)) throw new Error("trial_shell: unexpected accessor " + i);
    const o = bin.byteOffset + (bv.byteOffset || 0) + (a.byteOffset || 0); return Array.from(new T(bin.buffer.slice(o, o + a.count * n * T.BYTES_PER_ELEMENT))); };
  const nodes = {};
  for (const nd of j.nodes) { if (nd.rotation || nd.scale || nd.matrix) throw new Error("trial_shell: node " + nd.name + " is rotated or scaled; only moves are handled");
    if (nd.mesh == null) continue; const t = nd.translation || [0, 0, 0];
    nodes[nd.name] = { t, prims: j.meshes[nd.mesh].primitives.map((p) => ({ mat: j.materials[p.material].name, P: acc(p.attributes.POSITION), N: acc(p.attributes.NORMAL), I: acc(p.indices) })) }; }
  // the trial's own finishes (colours linear in the GLB, written as sRGB hex for three.js), for the livery
  const srgb = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055), hex = (f) => "#" + f.slice(0, 3).map((c) => Math.round(Math.max(0, Math.min(1, srgb(c))) * 255).toString(16).padStart(2, "0")).join("");
  const colours = {}; for (const m of j.materials) { const q = m.pbrMetallicRoughness; colours[m.name] = [hex(q.baseColorFactor), q.roughnessFactor ?? 1, q.metallicFactor ?? 1]; }   // [colour, roughness, metalness]
  return { j, nodes, colours, sha: crypto.createHash("sha256").update(buf).digest("hex") };
}

// ---------- pieces: { P: [x,y,z...], N: [...], I: [...], tag: [per vertex: 0, or the cut that made it] }
const piece = (P, N, I, tag) => ({ P, N, I, tag: tag || new Array(P.length / 3).fill(0) });
const ntri = (m) => m.I.length / 3;
function compact(P, N, tag, I) { const map = new Map(), o = piece([], [], [], []);
  for (const i of I) { let k = map.get(i); if (k === undefined) { k = map.size; map.set(i, k); o.P.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); o.N.push(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]); o.tag.push(tag[i]); } o.I.push(k); } return o; }
function merge(list) { const o = piece([], [], [], []); for (const m of list) { if (!m) continue; const b = o.P.length / 3; o.P.push(...m.P); o.N.push(...m.N); o.tag.push(...m.tag); for (const i of m.I) o.I.push(i + b); } return o; }
const subset = (m, tris) => compact(m.P, m.N, m.tag, tris.flatMap((t) => [m.I[t * 3], m.I[t * 3 + 1], m.I[t * 3 + 2]]));
function move(m, f) { const o = piece(m.P.slice(), m.N.slice(), m.I.slice(), m.tag.slice()); for (let i = 0; i < o.P.length; i += 3) { const p = f(o.P[i], o.P[i + 1], o.P[i + 2]); o.P[i] = p[0]; o.P[i + 1] = p[1]; o.P[i + 2] = p[2]; } return o; }
function box(m) { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < m.P.length; i += 3) for (let a = 0; a < 3; a++) { b[a] = Math.min(b[a], m.P[i + a]); b[a + 3] = Math.max(b[a + 3], m.P[i + a]); } return b; }
const wkey = (P, i) => Math.round(P[i * 3] * 1e5) + "," + Math.round(P[i * 3 + 1] * 1e5) + "," + Math.round(P[i * 3 + 2] * 1e5);
// connected parts of a piece (by shared vertex and by equal position), in order of their first triangle
function comps(m) { const n = m.P.length / 3, par = Array.from({ length: n }, (_, i) => i), find = (i) => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; }, seen = new Map();
  for (let i = 0; i < n; i++) { const k = wkey(m.P, i); if (seen.has(k)) par[find(i)] = find(seen.get(k)); else seen.set(k, i); }
  for (let t = 0; t < m.I.length; t += 3) { par[find(m.I[t])] = find(m.I[t + 1]); par[find(m.I[t + 1])] = find(m.I[t + 2]); }
  const g = new Map(); for (let t = 0; t < m.I.length / 3; t++) { const r = find(m.I[t * 3]); if (!g.has(r)) g.set(r, []); g.get(r).push(t); }
  return [...g.values()].map((tris) => subset(m, tris)); }

// split a piece where f(x, y, z) changes sign: [the part where f < 0, the part where f > 0]; the new vertices on the cut carry `tag`
function clip(m, f, tag) { const n = m.P.length / 3, fv = new Float64Array(n);
  for (let i = 0; i < n; i++) { const v = f(m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]); fv[i] = Math.abs(v) < 1e-9 ? 1e-9 : v; }
  const P = m.P.slice(), N = m.N.slice(), tg = m.tag.slice(), cache = new Map(), A = [], B = [];
  const mid = (a, b) => { const k = a < b ? a * n + b : b * n + a; if (cache.has(k)) return cache.get(k); const t = fv[a] / (fv[a] - fv[b]), i = P.length / 3;
    for (let c = 0; c < 3; c++) P.push(P[a * 3 + c] + (P[b * 3 + c] - P[a * 3 + c]) * t);
    const nn = [0, 1, 2].map((c) => N[a * 3 + c] + (N[b * 3 + c] - N[a * 3 + c]) * t), l = Math.hypot(...nn) || 1; N.push(nn[0] / l, nn[1] / l, nn[2] / l); tg.push(tag); cache.set(k, i); return i; };
  for (let t = 0; t < m.I.length; t += 3) { const v = [m.I[t], m.I[t + 1], m.I[t + 2]], s = v.map((i) => fv[i] > 0);
    if (s[0] === s[1] && s[1] === s[2]) { (s[0] ? B : A).push(...v); continue; }
    const k = s[0] !== s[1] && s[0] !== s[2] ? 0 : s[1] !== s[0] && s[1] !== s[2] ? 1 : 2, a = v[k], b = v[(k + 1) % 3], c = v[(k + 2) % 3], pab = mid(a, b), pac = mid(a, c);
    (s[k] ? B : A).push(a, pab, pac); (s[k] ? A : B).push(pab, b, c, pab, c, pac); }
  return [compact(P, N, tg, A), compact(P, N, tg, B)]; }

// the open edges of a piece (vertices welded by position), as loops of vertex indices in the direction the triangles run along them
function loops(m) { const n = m.P.length / 3, w = new Array(n), first = new Map(); for (let i = 0; i < n; i++) { const k = wkey(m.P, i); if (!first.has(k)) first.set(k, i); w[i] = first.get(k); }
  const E = new Map(); for (let t = 0; t < m.I.length; t += 3) for (let e = 0; e < 3; e++) { const a = w[m.I[t + e]], b = w[m.I[t + (e + 1) % 3]]; if (a !== b) E.set(a + "_" + b, [a, b]); }
  const next = new Map(); for (const [k, [a, b]] of E) if (!E.has(b + "_" + a)) next.set(a, b);
  const out = [], used = new Set(); for (const s of [...next.keys()].sort((p, q) => p - q)) { if (used.has(s)) continue; const L = []; let v = s;
    while (v !== undefined && !used.has(v)) { used.add(v); L.push(v); v = next.get(v); } if (L.length > 2) out.push(L); } return out; }
// a flat cap over each chosen open loop (a fan from its middle), facing the way the piece's surface would continue over the hole
function caps(m, pick) { const o = piece([], [], []); for (const L of loops(m)) { if (!pick(L, m)) continue; const c = [0, 0, 0]; for (const i of L) for (let a = 0; a < 3; a++) c[a] += m.P[i * 3 + a] / L.length;
    const nr = [0, 0, 0]; for (let k = 0; k < L.length; k++) { const a = L[(k + 1) % L.length], b = L[k], pa = [0, 1, 2].map((q) => m.P[a * 3 + q] - c[q]), pb = [0, 1, 2].map((q) => m.P[b * 3 + q] - c[q]);
      nr[0] += pa[1] * pb[2] - pa[2] * pb[1]; nr[1] += pa[2] * pb[0] - pa[0] * pb[2]; nr[2] += pa[0] * pb[1] - pa[1] * pb[0]; }
    const l = Math.hypot(...nr) || 1, b0 = o.P.length / 3; o.P.push(...c); o.N.push(nr[0] / l, nr[1] / l, nr[2] / l); o.tag.push(0);
    for (const i of L) { o.P.push(m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]); o.N.push(nr[0] / l, nr[1] / l, nr[2] / l); o.tag.push(0); }
    for (let k = 0; k < L.length; k++) o.I.push(b0 + 1 + ((k + 1) % L.length), b0 + 1 + k, b0); } return o; }
// the same surface `off` metres inside (against its normals), facing the other way; `rims` joins the chosen open edges of the two with flat strips
function lining(m, off) { const o = move(m, (x, y, z) => [x, y, z]); for (let i = 0; i < o.P.length; i++) o.P[i] -= m.N[i] * off; for (let i = 0; i < o.N.length; i++) o.N[i] = -o.N[i];
  for (let t = 0; t < o.I.length; t += 3) { const s = o.I[t + 1]; o.I[t + 1] = o.I[t + 2]; o.I[t + 2] = s; } return o; }
function rims(m, inner, pick) { const o = piece([], [], []); for (const L of loops(m)) for (let k = 0; k < L.length; k++) { const a = L[k], b = L[(k + 1) % L.length]; if (!pick(a, b, m)) continue;
    const q = [b, a].map((i) => [m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]]).concat([a, b].map((i) => [inner.P[i * 3], inner.P[i * 3 + 1], inner.P[i * 3 + 2]]));
    const u = [0, 1, 2].map((c) => q[1][c] - q[0][c]), v = [0, 1, 2].map((c) => q[3][c] - q[0][c]), nr = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...nr) || 1;
    const b0 = o.P.length / 3; for (const p of q) { o.P.push(...p); o.N.push(nr[0] / l, nr[1] / l, nr[2] / l); o.tag.push(0); } o.I.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3); } return o; }

// fewer triangles where the surface is flat enough: `err` metres at most, open edges and creases (split vertices) stay where they are.
// `nw` > 0 also weighs the normals (meshopt's simplifyWithAttributes): the moving surfaces (flaps, ailerons, elevator, tab, rudder) keep
// more triangles round their noses, so they stay round when a lesson frames one up close
MS.useExperimentalFeatures = true;
const SURF_NW = 0.2;
function simplify(m, err, nw) { if (ntri(m) < 300) return m;
  const I = new Uint32Array(m.I), P = new Float32Array(m.P), F = ["LockBorder", "ErrorAbsolute"];
  const [idx] = nw ? MS.simplifyWithAttributes(I, P, 3, new Float32Array(m.N), 3, [nw, nw, nw], null, 3, err, F) : MS.simplify(I, P, 3, 3, err, F);
  return compact(m.P, m.N, m.tag, Array.from(idx)); }
// a simplified piece can leave a big triangle on a vertex whose normal belongs to another face of the surface (a collapse onto the
// nose's or the trailing edge's own copy of a point): the underside of a flap then shades as its leading edge (a band of sky and a saw
// edge). Each corner whose normal is more than 45 degrees off its triangle gets the normal of the faces round that point that lie
// within 40 degrees of the triangle (area-weighted); every other corner keeps the trial's normal
const cosD = (deg) => Math.cos((deg * Math.PI) / 180);
function faceN(m, t) { const a = m.I[t * 3] * 3, b = m.I[t * 3 + 1] * 3, c = m.I[t * 3 + 2] * 3, P = m.P, e1 = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], e2 = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]];
  return [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; }   // length = twice the area
function fixCorners(m) { const nt = ntri(m), FN = [], at = new Map(), o = piece(m.P.slice(), m.N.slice(), m.I.slice(), m.tag.slice()), made = new Map();
  for (let t = 0; t < nt; t++) { const f = faceN(m, t); FN.push(f); for (let k = 0; k < 3; k++) { const key = wkey(m.P, m.I[t * 3 + k]); if (!at.has(key)) at.set(key, []); at.get(key).push(t); } }
  for (let t = 0; t < nt; t++) { const f = FN[t], l = Math.hypot(...f); if (l < 1e-14) continue;
    for (let k = 0; k < 3; k++) { const v = m.I[t * 3 + k], d = (f[0] * m.N[v * 3] + f[1] * m.N[v * 3 + 1] + f[2] * m.N[v * 3 + 2]) / l; if (d >= cosD(45)) continue;
      const s = [0, 0, 0]; for (const u of at.get(wkey(m.P, v))) { const g = FN[u], lg = Math.hypot(...g); if (lg > 1e-14 && (g[0] * f[0] + g[1] * f[1] + g[2] * f[2]) / (lg * l) >= cosD(40)) for (let c = 0; c < 3; c++) s[c] += g[c]; }
      const ls = Math.hypot(...s), n = s.map((c) => c / ls), mk = v + ":" + n.map((c) => Math.round(c * 1e4)).join(",");
      if (!made.has(mk)) { made.set(mk, o.P.length / 3); o.P.push(m.P[v * 3], m.P[v * 3 + 1], m.P[v * 3 + 2]); o.N.push(...n); o.tag.push(m.tag[v]); }
      o.I[t * 3 + k] = made.get(mk); } }
  return made.size ? o : m; }
// the share of a piece's area whose triangles have a corner normal more than 45 degrees off the face (the --check guard: at most 2 %)
function badNormals(P, N, I) { let area = 0, bad = 0; for (let t = 0; t < I.length; t += 3) { const v = [I[t], I[t + 1], I[t + 2]], a = v[0] * 3, b = v[1] * 3, c = v[2] * 3;
    const e1 = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], e2 = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]], f = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...f);
    if (l < 1e-12) continue; area += l; if (v.some((q) => (f[0] * N[q * 3] + f[1] * N[q * 3 + 1] + f[2] * N[q * 3 + 2]) / l < cosD(45))) bad += l; }
  return area ? bad / area : 0; }

// ---------- 2D helpers for the openings: the body's surface charted as (x, round-the-body distance from the top)
const YC = 1.4, RC = 0.55, chart = (x, y, z) => [x, RC * Math.atan2(z, y - YC)];
function polyDist(poly, u, v) { let inside = false, best = 1e9;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > v !== yj > v && u < ((xj - xi) * (v - yi)) / (yj - yi) + xi) inside = !inside;
    const dx = xj - xi, dy = yj - yi, t = Math.max(0, Math.min(1, ((u - xi) * dx + (v - yi) * dy) / (dx * dx + dy * dy || 1))); best = Math.min(best, Math.hypot(u - xi - t * dx, v - yi - t * dy)); }
  return inside ? best : -best; }

// ---------- build
function build() {
  const { nodes, sha, colours } = loadGlb(path.join(ROOT, SRC));
  const NOSE = 0.62 + d("wing.root_le_x"), r6 = (v) => Math.round(v * 1e6) / 1e6, R6 = (a) => a.map(r6);
  const prim = (node, mat) => { const nd = nodes[node]; if (!nd) throw new Error("trial_shell: no node " + node); const p = nd.prims.find((q) => q.mat === mat); if (!p) throw new Error("trial_shell: " + node + " has no " + mat);
    return move(piece(p.P, p.N, p.I), (x, y, z) => [x + nd.t[0], y + nd.t[1], z + nd.t[2]]); };
  // the move into model.js's frame: the spinner's tip on NOSE (the trial model already has +x forward, +y up, +z right)
  const spin0 = prim("Propeller", "stripe_navy"), TX = NOSE - box(spin0)[3], T = (m) => move(m, (x, y, z) => [x + TX, y, z]);
  const get = (node, mat) => T(prim(node, mat)), pivot = (node) => [nodes[node].t[0] + TX, nodes[node].t[1], nodes[node].t[2]];
  const centre = (m) => { const b = box(m); return [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2]; };
  const out = [], put = (part, name, mat, m, err, frame) => { if (!m || !m.I.length) throw new Error("trial_shell: empty piece " + name); out.push({ part, name, mat, frame: frame || null, m: fixCorners(err ? simplify(m, err) : m) }); };

  // the wheels: on the data file's stations (the nose wheel at gear.nose_x, the main wheels one verified wheelbase behind it); sizes and the
  // track stay the trial's
  const NX = NOSE - d("gear.nose_x"), MX = NX - d("gear.wheelbase");
  const gearOf = (node) => { const s = {}; for (const mat of ["paint_white", "metal", "rubber"]) s[mat] = comps(get(node, mat)); return s; };
  const shiftX = (list, dx) => list.map((m) => move(m, (x, y, z) => [x + dx, y, z]));
  const mainG = ["MainGear_R", "MainGear_L"].map(gearOf), noseG = gearOf("NoseGear");
  const wheelOf = (g) => centre(g.rubber[0]), gearMove = [];
  for (const g of mainG) { const dx = MX - wheelOf(g)[0]; for (const k in g) g[k] = shiftX(g[k], dx); gearMove.push(dx); }
  { const dx = NX - wheelOf(noseG)[0]; for (const k in noseG) noseG[k] = shiftX(noseG[k], dx); gearMove.push(dx); }
  const bySize = (list) => list.slice().sort((a, b) => ntri(b) - ntri(a));
  { const pants = [], legs = [], hubs = [], tyres = [];
    for (const g of mainG) { const [pant, leg] = bySize(g.paint_white); pants.push(pant); legs.push(leg); hubs.push(...g.metal); tyres.push(...g.rubber); }
    const [npant, nfair] = bySize(noseG.paint_white), nm = noseG.metal.slice().sort((a, b) => box(b)[4] - box(a)[4]);   // the oleo reaches highest
    put("main_gear_strut", "main_gear_strut_mesh", "paint", merge(legs), 0.0005);
    put("wheel_fairing", "wheel_fairing_mesh", "paint", merge([...pants, npant]), 0.0005);
    put("main_wheel_tire", "main_wheel_tire_mesh", "rubber", merge(tyres), 0.0005);
    put("main_wheel_tire", "main_wheel_hub", "metal", merge(hubs));
    put("nose_gear_strut", "nose_gear_strut_mesh", "metal", nm[0]);
    put("nose_gear_strut", "nose_strut_fairing", "paint", nfair);
    put("nose_wheel_tire", "nose_wheel_tire_mesh", "rubber", merge(noseG.rubber), 0.0005);
    put("nose_wheel_tire", "nose_wheel_hub", "metal", merge(nm.slice(1))); }

  // ---- the glass and the openings under it
  const glass = comps(get("Windows", "glass")).map((m) => ({ m, b: box(m) }));
  const ws = glass.filter((g) => g.b[3] > 0.6 + TX), dwin = glass.filter((g) => g.b[3] <= 0.6 + TX && g.b[0] > -0.6 + TX), rest = glass.filter((g) => g.b[0] <= -0.6 + TX);
  if (ws.length !== 1 || dwin.length !== 2 || rest.length !== 3) throw new Error("trial_shell: the windows are not 1 + 2 + 3 pieces");
  const outline = (m) => { const L = loops(m).sort((a, b) => b.length - a.length)[0]; return L.map((i) => chart(m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2])); };
  let F = get("Fuselage", "paint_white"); const HOLE = 0.012;   // the opening stays this far inside the glass's edge: the glass covers the cut
  glass.forEach((g, k) => { const poly = outline(g.m), u0 = Math.min(...poly.map((p) => p[0])) - 0.05, u1 = Math.max(...poly.map((p) => p[0])) + 0.05;
    F = clip(F, (x, y, z) => { if (x < u0 || x > u1) return -1; const [u, v] = chart(x, y, z); return polyDist(poly, u, v) - HOLE; }, 20 + k)[0]; });
  // the doors: a box in the chart, from the middle of the door's seam lines
  const seams = comps(get("Livery", "seam")), outlineS = seams.filter((m) => box(m)[3] - box(m)[0] > 0.5);
  if (outlineS.length !== 2) throw new Error("trial_shell: expected two door outlines");
  const ob = box(outlineS[0]), rear = seams.filter((m) => box(m)[3] - box(m)[0] < 0.02 && box(m)[4] - box(m)[1] > 0.5);
  const vb = []; for (let i = 0; i < outlineS[0].P.length; i += 3) if (outlineS[0].P[i] < ob[3] - 0.08) vb.push(Math.abs(chart(outlineS[0].P[i], outlineS[0].P[i + 1], outlineS[0].P[i + 2])[1]));   // the top and bottom lines (not the front one)
  const vMid = (Math.min(...vb) + Math.max(...vb)) / 2, band = (lo) => { const s = vb.filter((v) => (lo ? v < vMid : v > vMid)); return (Math.min(...s) + Math.max(...s)) / 2; };
  const frontS = []; for (let i = 0; i < outlineS[0].P.length; i += 3) if (outlineS[0].P[i] > ob[3] - 0.06) frontS.push(outlineS[0].P[i]);
  const DOORBOX = [(box(rear[0])[0] + box(rear[0])[3]) / 2, (Math.min(...frontS) + Math.max(...frontS)) / 2, band(true), band(false)];   // [x rear, x front, chart v top, v bottom]
  const inDoor = (side) => [(x) => DOORBOX[0] - x, (x) => x - DOORBOX[1], (x, y, z) => DOORBOX[2] - Math.abs(chart(x, y, z)[1]), (x, y, z) => Math.abs(chart(x, y, z)[1]) - DOORBOX[3]].map((g) => (x, y, z) => (z * side <= 0 ? 1 : g(x, y, z)));
  // per side: everything outside one of the four bounds belongs to the body
  const doorSplit = (m, tag) => { let body = [], keep = m, door = [];
    for (const side of [1, -1]) { let inside = keep; const outside = []; inDoor(side).forEach((g, k) => { const [a, b] = clip(inside, g, tag + k + (side > 0 ? 0 : 4)); inside = a; outside.push(b); });
      door.push(inside); keep = merge(outside); }
    return [keep, merge(door)]; };
  let [Fb, Fd] = doorSplit(F, 10);
  // simplify the skins first (their open edges stay), then line them
  Fb = simplify(Fb, 0.0003); Fd = simplify(Fd, 0.0003);
  const FW = box(get("Cowling", "paint_white"))[0] + 0.0001, LIN = 0.02;   // the cowl joint (the firewall's face) and the lining's depth
  const RWEND = Math.min(...rest.map((g) => g.b[0])) - 0.08;                // the lining runs back to a little behind the rear windows
  const cab = clip(Fb, (x) => x - RWEND, 30)[1], cabIn = lining(cab, LIN), dIn = lining(Fd, LIN);
  const holeEdge = (a, b, m) => m.tag[a] >= 10 && m.tag[b] >= 10 && m.tag[a] < 30 && m.tag[b] < 30;
  const atFront = (L, m) => L.every((i) => m.P[i * 3] > FW - 0.03), atRear = (L, m) => L.every((i) => m.tag[i] === 30);
  put("fuselage", "fuselage_mesh", "paint", Fb);
  put("fuselage", "cabin_liner", "liner", merge([cabIn, rims(cab, cabIn, holeEdge), caps(cabIn, (L, m) => atFront(L, m) || atRear(L, m))]));
  put("fuselage", "firewall_face", "metal", caps(Fb, atFront));
  put("fuselage", "cabin_windows", "glass", merge(rest.map((g) => g.m)));
  put("cabin_door", "door_skin", "paint", Fd);
  put("cabin_door", "door_liner", "liner", merge([dIn, rims(Fd, dIn, () => true)]));
  put("cabin_door", "door_windows", "glass", merge(dwin.map((g) => g.m)));
  put("cabin_door", "door_seams", "dark", merge(seams));
  put("windshield", "windshield_mesh", "glass", ws[0].m, 0.0002);

  // ---- the livery: on the body, on the doors, on the cowl
  for (const [mat, nm, dn, cn] of [["stripe_navy", "livery_navy", "door_stripe2", "cowl_belly"], ["stripe_red", "livery_red", "door_stripe", "cowl_stripe"]]) {
    const own = mat === "stripe_navy" ? "stripe2" : "stripe", [lb, lc] = clip(get("Livery", mat), (x) => x - FW, 40), [lbody, ldoor] = doorSplit(lb, 50);
    put("fuselage", nm, own, lbody, 0.0003); put("cowling_baffling", cn, own, lc, 0.0003); if (ldoor.I.length) put("cabin_door", dn, own, ldoor, 0.0003); }
  put("cowling_baffling", "cowling_baffling_mesh", "paint", get("Cowling", "paint_white"), 0.0003);
  put("cowling_baffling", "air_inlets", "dark", get("Cowling", "dark"));
  put("tailpipe", "tailpipe_mesh", "exhaust", get("Exhaust", "metal"));

  // ---- the wing: skin to the tip station, the tip beyond it (each cut face capped), the controls on their own hinges
  const TIPY = d("wing.tip_station_y"), wingTag = 60;
  const capCut = (m) => caps(m, (L, q) => L.every((i) => q.tag[i] === wingTag));
  const tips = [];
  for (const [node, S, side] of [["Wing_R", "_r", 1], ["Wing_L", "_l", -1]]) { const [inb, tip] = clip(get(node, "paint_white"), (x, y, z) => z * side - TIPY, wingTag);
    const si = simplify(inb, 0.0003), st = simplify(tip, 0.0003); put("wing_skin", "wing_skin" + S, "paint", merge([si, capCut(si)])); tips.push(st, capCut(st)); }
  put("wingtip", "wingtip_mesh", "paint", merge(tips));
  put("wingtip", "nav_light_r", "light_green", get("NavLight_R", "nav_green"));
  put("wingtip", "nav_light_l", "light_red", get("NavLight_L", "nav_red"));
  put("fuel_filler_cap", "fuel_filler_cap_mesh", "metal", merge([get("Wing_R", "metal"), get("Wing_L", "metal")]));
  const hinges = {};
  // the hinge lines: through each surface's own pivot, along the axis the trial model turns it about (both pointing right, model.js's sign rule)
  const AX = { flap: [0.00995, 0.03764, 0.99924], aileron: [0.0474, 0.03291, 0.99833] };
  for (const [id, node, ax] of [["wing_flaps", "Flap", AX.flap], ["aileron", "Aileron", AX.aileron]]) for (const [S, s] of [["_r", 1], ["_l", -1]]) {
    const nd = node + (s > 0 ? "_R" : "_L"); hinges[id + S] = { p: R6(pivot(nd)), a: R6(s > 0 ? ax : [-ax[0], -ax[1], ax[2]]) };   // the left one mirrored, then turned round to point right
    put(id, id + S + "_mesh", "paint", simplify(get(nd, "paint_white"), 0.0002, SURF_NW), 0, id + S); }
  put("wing_strut", "wing_strut_mesh", "paint", merge([get("Strut_R", "paint_white"), get("Strut_L", "paint_white")]));
  put("pitot_static", "pitot_static_mesh", "metal", get("PitotTube", "metal"));

  // ---- the tail
  put("horizontal_stabilizer", "horizontal_stabilizer_mesh", "paint", get("HStab", "paint_white"), 0.0003);
  hinges.elevator = { p: R6(pivot("Elevator")), a: [0, 0, 1] };
  { const E = get("Elevator", "paint_white"), TT = d("trim_tab.span_y"), TC = d("trim_tab.chord"), tabTag = 70;
    let te = 1e9; for (let i = 0; i < E.P.length; i += 3) if (E.P[i + 2] > TT[0] && E.P[i + 2] < TT[1]) te = Math.min(te, E.P[i]);
    let [rest1, tab] = clip(E, (x, y, z) => z - TT[0], tabTag); let r2; [tab, r2] = clip(tab, (x, y, z) => z - TT[1], tabTag); let r3; [tab, r3] = clip(tab, (x) => x - (te + TC), tabTag);
    const body = merge([rest1, r2, r3]), capT = (m) => caps(m, (L, q) => L.every((i) => q.tag[i] === tabTag));
    const bs = simplify(body, 0.0002, SURF_NW), ts = simplify(tab, 0.0002, SURF_NW);
    put("elevator", "elevator_mesh", "paint", merge([bs, capT(bs)]), 0, "elevator"); put("elevator_trim_tab", "elevator_trim_tab_mesh", "paint", merge([ts, capT(ts)]), 0, "elevator"); }
  put("vertical_stabilizer", "vertical_stabilizer_mesh", "paint", get("VStab", "paint_white"), 0.0003);
  put("vertical_stabilizer", "beacon", "light_red", get("Beacon", "nav_red"));
  hinges.rudder = { p: R6(pivot("Rudder")), a: [-0.05625, 0.99842, 0] };
  put("rudder", "rudder_mesh", "paint", simplify(get("Rudder", "paint_white"), 0.0002, SURF_NW), 0, "rudder");
  put("fuselage", "tail_light", "light_white", get("TailLight", "nav_white"));
  put("fuselage", "antennas_body", "dark", get("Antennas", "dark"), 0.0003);

  // ---- the propeller (its own frame: the hub)
  hinges.prop = { p: R6(pivot("Propeller")), a: [1, 0, 0] };
  put("propeller", "propeller_blades", "prop", get("Propeller", "prop_black"), 0.0002, "prop");
  put("propeller", "propeller_tips", "tip", get("Propeller", "prop_tip"), 0.0002, "prop");
  put("spinner", "spinner_mesh", "stripe2", T(spin0), 0.0002, "prop");

  // ---- landmarks model.js fits its inside parts to (all measured on the trial's own surfaces, in model.js's frame)
  const Fu = merge([get("Fuselage", "paint_white"), get("Cowling", "paint_white")]), sections = [];
  for (let x = Math.round((box(Fu)[3] - 0.05) * 10) / 10; x > box(Fu)[0] + 0.04; x -= 0.1) { let lo = 1e9, hi = -1e9, hw = 0;
    for (let i = 0; i < Fu.P.length; i += 3) if (Math.abs(Fu.P[i] - x) < 0.025) { lo = Math.min(lo, Fu.P[i + 1]); hi = Math.max(hi, Fu.P[i + 1]); hw = Math.max(hw, Math.abs(Fu.P[i + 2])); }
    if (hi > lo) sections.push(R6([x, lo, hi, hw])); }
  const W = merge([get("Wing_R", "paint_white"), get("Flap_R", "paint_white"), get("Aileron_R", "paint_white")]), wing = [];
  for (let z = 0.6; z < TIPY + 0.01; z += 0.2) { let le = -1e9, te = 1e9, yl = 0, yt = 0;
    for (let i = 0; i < W.P.length; i += 3) if (Math.abs(W.P[i + 2] - z) < 0.03) { if (W.P[i] > le) { le = W.P[i]; yl = W.P[i + 1]; } if (W.P[i] < te) { te = W.P[i]; yt = W.P[i + 1]; } }
    wing.push(R6([z, le, te, yl, yt])); }
  const V = get("VStab", "paint_white"), fin = [];
  for (let h = 1.5; h < box(V)[4] - 0.05; h += 0.1) { let le = -1e9; for (let i = 0; i < V.P.length; i += 3) if (Math.abs(V.P[i + 1] - h) < 0.02 && Math.abs(V.P[i + 2]) < 0.1) le = Math.max(le, V.P[i]); fin.push(R6([h, le])); }
  const wsB = ws[0].m; let wsLow = [0, 1e9]; for (let i = 0; i < wsB.P.length; i += 3) if (Math.abs(wsB.P[i + 2]) < 0.03 && wsB.P[i + 1] < wsLow[1]) wsLow = [wsB.P[i], wsB.P[i + 1]];
  const HS = get("HStab", "paint_white"), Ht = box(HS), tyre = (g) => R6(centre(g.rubber[0]));
  const marks = { firewall_x: r6(FW), spinner_back_x: r6(box(spin0)[0] + TX), hub: hinges.prop.p, windshield_base: R6(wsLow), door: R6(DOORBOX), lining_rear_x: r6(RWEND),
    rear_window_x: r6(Math.min(...rest.map((g) => g.b[0]))), htail: R6([Ht[3], (Ht[1] + Ht[4]) / 2]), tail_x: r6(box(Fu)[0]),
    wheels: { main: tyre(mainG[0]), nose: tyre(noseG), main_r: r6((box(mainG[0].rubber[0])[4] - box(mainG[0].rubber[0])[1]) / 2), nose_r: r6((box(noseG.rubber[0])[4] - box(noseG.rubber[0])[1]) / 2) },
    gear_moved_x: R6(gearMove), sections, wing, fin };
  const COL = { paint: colours.paint_white, stripe: colours.stripe_red, stripe2: colours.stripe_navy, glass: colours.glass, rubber: colours.rubber, metal: colours.metal, prop: colours.prop_black, tip: colours.prop_tip, dark: colours.dark };
  return { sha, TX, hinges, marks, colours: COL, out };
}

// ---------- encode
function oct(n) { let [x, y, z] = n; const l = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; x /= l; y /= l; z /= l;
  if (z < 0) { const ox = x; x = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1); y = (1 - Math.abs(ox)) * (y >= 0 ? 1 : -1); } return [Math.round(x * 32767), Math.round(y * 32767)]; }
// positions on one grid shared by every piece: a piece's step is G / 2^k (G = 2^-12 m; k as fine as its size lets 65535 steps span it,
// at most 8) and its box starts on a multiple of G, so every step is a power of two and every decoded position (shell.js: box start +
// q / 65535 × box size, then a Float32Array) is that exact float. A point two pieces share (the cowl's back edge and the fuselage's front
// one, a cut and the part on its other side) is put on the coarser of their two grids first, so both decode it to the very same point:
// no crack opens along a joint (each piece used to be quantised over its own box, up to 0.018 mm apart)
const G = 2 ** -12, KMAX = 8, pkey = (P, i) => P[i * 3] + "," + P[i * 3 + 1] + "," + P[i * 3 + 2];
function grid(out) { const lv = out.map(({ m }) => { const b = box(m), ext = Math.max(b[3] - b[0], b[4] - b[1], b[5] - b[2]) + G; let k = 0; while (k < KMAX && ext <= (65535 * G) / 2 ** (k + 1)) k++;
    if (ext > 65535 * G) throw new Error("trial_shell: a piece is too big for the grid"); return k; });
  const shared = new Map(); out.forEach(({ m }, j) => { const seen = new Set(); for (let i = 0; i < m.P.length / 3; i++) { const key = pkey(m.P, i); if (seen.has(key)) continue; seen.add(key); const s = shared.get(key); shared.set(key, s ? { k: Math.min(s.k, lv[j]), n: s.n + 1 } : { k: lv[j], n: 1 }); } });
  return { lv, at: (P, i, k) => { const s = shared.get(pkey(P, i)); return s && s.n > 1 ? Math.min(k, s.k) : k; } }; }
function encode({ sha, TX, hinges, marks, colours, out }) {
  const blocks = [], head = { v: 1, src: SRC, glb_sha256: sha, tx: Math.round(TX * 1e6) / 1e6, hinges, marks, colours, pieces: [] }, gr = grid(out); let off = 0;
  out.forEach(({ part, name, mat, frame, m }, j) => { const n = m.P.length / 3, big = n > 65535, k = gr.lv[j], st = G / 2 ** k, b0 = box(m).slice(0, 3).map((v) => Math.floor(v / G) * G), b = [...b0, ...b0.map((v) => v + 65535 * st)];
    const pos = new Int16Array(n * 3), nor = new Int16Array(n * 2), idx = big ? new Uint32Array(m.I) : new Uint16Array(m.I);
    for (let i = 0; i < n; i++) { const g = G / 2 ** gr.at(m.P, i, k);
      for (let a = 0; a < 3; a++) { const q = Math.round((Math.round(m.P[i * 3 + a] / g) * g - b[a]) / st) - 32768; if (q < -32768 || q > 32767) throw new Error("trial_shell: " + name + " leaves its grid"); pos[i * 3 + a] = q; }
      const o = oct([m.N[i * 3], m.N[i * 3 + 1], m.N[i * 3 + 2]]); nor[i * 2] = o[0]; nor[i * 2 + 1] = o[1]; }
    const pad = (u8) => { const p = (4 - (u8.length % 4)) % 4; return p ? Buffer.concat([Buffer.from(u8), Buffer.alloc(p)]) : Buffer.from(u8); };
    const bp = pad(new Uint8Array(pos.buffer)), bn = pad(new Uint8Array(nor.buffer)), bi = pad(new Uint8Array(idx.buffer));
    head.pieces.push({ part, name, mat, frame, nv: n, ni: m.I.length, i32: big, box: b, off }); blocks.push(bp, bn, bi); off += bp.length + bn.length + bi.length; });
  let hj = Buffer.from(JSON.stringify(head), "utf8"); const p = (4 - (hj.length % 4)) % 4; if (p) hj = Buffer.concat([hj, Buffer.alloc(p, 0x20)]);
  const top = Buffer.alloc(8); top.write("B7SH", 0, "latin1"); top.writeUInt32LE(hj.length, 4); return Buffer.concat([top, hj, ...blocks]);
}
// what the viewer and the app will read (shell.js): every point two pieces share decodes to one point (no crack), and no piece has more
// than 2 % of its area on triangles with a corner normal 45 degrees off the face (the shading artefacts simplification can leave)
function guard(r, bin) { const SH = decodeShell(new Uint8Array(bin)), bad = [], where = new Map();
  r.out.forEach(({ m, name }, j) => { const D = SH.pieces[j].position; for (let i = 0; i < m.P.length / 3; i++) { const key = pkey(m.P, i), d = D[i * 3] + "," + D[i * 3 + 1] + "," + D[i * 3 + 2];
      if (!where.has(key)) where.set(key, [d, name]); else if (where.get(key)[0] !== d) bad.push(`${where.get(key)[1]} and ${name} decode a shared point apart`); } });
  for (const pc of SH.pieces) { const f = badNormals(pc.position, pc.normal, pc.index); if (f > 0.02) bad.push(`${pc.name}: ${(f * 100).toFixed(1)} % of its area shades off its faces`); }
  if (bad.length) throw new Error("trial_shell: " + [...new Set(bad)].slice(0, 8).join("; ")); }

await MS.ready;
const r = build(), bin = encode(r), file = path.join(ROOT, OUT); guard(r, bin);
if (process.argv.includes("--check")) {
  const now = fs.existsSync(file) ? fs.readFileSync(file) : null;
  if (!now || !now.equals(bin)) { console.error(`trial_shell --check: ${OUT} is not what tools/c172/trial_shell.mjs writes from ${SRC}; run node tools/c172/trial_shell.mjs`); process.exit(1); }
  console.log(`trial_shell --check OK: ${OUT} (${bin.length} bytes)`);
} else {
  fs.writeFileSync(file, bin);
  const tris = r.out.reduce((s, q) => s + ntri(q.m), 0);
  console.log(`trial_shell: ${OUT} ${bin.length} bytes, ${r.out.length} pieces, ${tris} triangles (the GLB's ${SRC} moved ${r.TX.toFixed(4)} m along x)`);
  if (process.argv.includes("-v")) for (const q of r.out) console.log("  ", q.part.padEnd(22), q.name.padEnd(28), q.mat.padEnd(12), ntri(q.m), q.m.P.length / 3);
}
