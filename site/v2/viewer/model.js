// Procedural Cessna 172S for Birjis (original geometry written in code: no third-party model, no logos, no registration marks).
// Every teaching part of content/catalog/parts.json is an Object3D named with its part_id
// (userData: {part_id, system, explode:[x,y,z], schematic, detail}). The first 100 are built here; the later ones, small things mounted on them
// (hinges, lights, handles, switches), in site/v2/viewer/parts/ (docs/PARTS-3D-HOWTO.md): `detail` parts, drawn only when they are big enough on the screen. Internal parts (spars, ribs, cables, engine internals, fuel lines…)
// are schematic and hidden until X-ray / systems / cutaway / the engine lab. Units: metres, +X forward, +Y up, +Z right.
// Every dimension of the aircraft is read from data/c172s-training-values.json (training values: most are estimates or measured
// off a drawing, see `verified` there); only the look (how square a section is, where the paint lines run, how fine the mesh is)
// is decided here. The data file's frame: X metres aft of the spinner tip, H above the ground, Y from the centreline.
// The same code runs on the app's older three.js (tools/legacy/c172_gen.mjs): geometries are plain position + normal, no canvas.
import * as THREE from "three";
import { mergeGeometries } from "three-v2/examples/jsm/utils/BufferGeometryUtils.js";
import TV from "../../../data/c172s-training-values.json";
import { DETAILS } from "./parts/index.js";

export const SYS = { structure: "#8A9BA7", cabin: "#C9B48A", tail: "#8A9BA7", controls: "#5FA4EA", gear: "#A98AE0", engine: "#9AA3AD", oil: "#D9822B", fuel: "#E0A642", induction: "#3CC4C6", ignition: "#F0705F", prop: "#B8BEC6", electrical: "#6FA8FF", instruments: "#52C28A" };
const GROUP_SYS = { A: "structure", B: "cabin", C: "tail", D: "controls", E: "gear", F: "engine", G: "oil", H: "fuel", I: "induction", J: "ignition", K: "prop", L: "electrical", M: "instruments", N: "structure", O: "structure", Q: "tail", R: "gear", S: "cabin", T: "instruments" };

export function materials() {
  const lamp = (name, color, emissive, k) => new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: k, roughness: 0.25, metalness: 0, name });
  const m = {
    paint: new THREE.MeshStandardMaterial({ color: 0xf4f5f7, roughness: 0.32, metalness: 0.05, name: "paint" }),
    stripe: new THREE.MeshStandardMaterial({ color: 0xffb23e, roughness: 0.35, metalness: 0.05, name: "stripe" }),
    stripe2: new THREE.MeshStandardMaterial({ color: 0x1b2433, roughness: 0.4, metalness: 0.05, name: "stripe2" }),
    glass: new THREE.MeshStandardMaterial({ color: 0x223040, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.38, depthWrite: false, name: "glass" }),
    metal: new THREE.MeshStandardMaterial({ color: 0xc3c8ce, roughness: 0.3, metalness: 1, name: "metal" }),                 // bare aluminium and steel
    plate: new THREE.MeshStandardMaterial({ color: 0xe2e5e9, roughness: 0.45, metalness: 0.1, name: "plate" }),               // small covers and fairings in the body colour (they are not on the painted skin's detail sheet)
    pale: new THREE.MeshStandardMaterial({ color: 0xe2e5e9, roughness: 0.45, metalness: 0.1, name: "pale" }),                 // the same on a part inside: the inside view turns the body colour to glass, and this stays solid
    dark: new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.55, metalness: 0.3, name: "dark" }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x121214, roughness: 0.93, metalness: 0, name: "rubber" }),              // tyres
    interior: new THREE.MeshStandardMaterial({ color: 0x4a4f57, roughness: 0.8, metalness: 0.05, name: "interior" }),
    liner: new THREE.MeshStandardMaterial({ color: 0x8f9296, roughness: 0.9, metalness: 0, name: "liner" }),                 // the cabin's inside walls, seen through the windows
    seat: new THREE.MeshStandardMaterial({ color: 0x857a6e, roughness: 0.85, name: "seat" }),                                  // grey-tan upholstery: it has to read through the tinted glass
    panel: new THREE.MeshStandardMaterial({ color: 0x1d2024, roughness: 0.6, metalness: 0.2, name: "panel" }),
    screen: new THREE.MeshStandardMaterial({ color: 0x0b1a2a, emissive: 0x0d3b66, emissiveIntensity: 0.6, roughness: 0.2, name: "screen" }),
    prop: new THREE.MeshStandardMaterial({ color: 0xa7adb5, roughness: 0.36, metalness: 0.9, name: "prop" }),                // the propeller: brushed aluminium
    exhaust: new THREE.MeshStandardMaterial({ color: 0x7a6a5c, roughness: 0.48, metalness: 0.9, name: "exhaust" }),          // heat-stained steel
    tip: new THREE.MeshStandardMaterial({ color: 0xf0705f, roughness: 0.4, name: "tip" }),
    light_red: lamp("light_red", 0x5a1512, 0xff2a1c, 1.6), light_green: lamp("light_green", 0x0f4a26, 0x1cff6a, 1.4), light_white: lamp("light_white", 0xd8d8d0, 0xfff4dc, 1.8),   // position lights, beacon, landing lights
  };
  for (const [k, c] of Object.entries(SYS)) m["sys_" + k] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.35, name: "sys_" + k });
  return m;
}

// ---- the numbers (data/c172s-training-values.json)
const D = {}; for (const v of TV.values) D[v.id] = v.value;
const d = (id) => { if (!(id in D)) throw new Error("c172 model: no training value " + id); return D[id]; };
const HP = Math.PI / 2, rad = (g) => (g * Math.PI) / 180, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
// a table of rows [x, v1, v2…] read at x (straight lines between rows)
const tab = (T, x, col = 1) => { if (x <= T[0][0]) return T[0][col]; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { const a = T[i - 1], b = T[i]; return lerp(a[col], b[col], (x - a[0]) / (b[0] - a[0])); } return T[T.length - 1][col]; };
// the same table as a smooth curve through its rows (it never overshoots a row); at the X of `corners` the curve keeps its corner
function curve(T, col = 1, corners = []) { const n = T.length, x = T.map((r) => r[0]), y = T.map((r) => r[col]), h = [], dl = [], cut = x.map((v) => corners.some((c) => Math.abs(c - v) < 1e-9));
  for (let i = 0; i < n - 1; i++) { h.push(x[i + 1] - x[i]); dl.push((y[i + 1] - y[i]) / h[i]); }
  // the slope at a row, seen from the span on its left (side 0) or its right (side 1): one value unless the row is a corner or an end
  const m = (i, side) => { if (i === 0) return dl[0]; if (i === n - 1) return dl[n - 2]; if (cut[i]) return dl[side ? i : i - 1]; const a = dl[i - 1], b = dl[i]; if (a * b <= 0) return 0; const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1]; return (w1 + w2) / (w1 / a + w2 / b); };
  return (v) => { if (v <= x[0]) return y[0]; if (v >= x[n - 1]) return y[n - 1]; let i = 0; while (v > x[i + 1]) i++; const t = (v - x[i]) / h[i], t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * y[i] + (t3 - 2 * t2 + t) * h[i] * m(i, 1) + (-2 * t3 + 3 * t2) * y[i + 1] + (t3 - t2) * h[i] * m(i + 1, 0); }; }
const NOSE = 0.62 + d("wing.root_le_x"), mx = (X) => NOSE - X;   // model x of the spinner tip: the wing root's leading edge stays at x = 0.62
/** the angles the viewer's «play» swings the surfaces through (radians), from the data file */
export const TRAVEL = { aileron: rad(d("anim.aileron_deg")), elevator: rad(d("anim.elevator_deg")), rudder: rad(d("anim.rudder_deg")), flaps: rad(d("flaps.max_deg")) };

// ---- geometry helpers: triangle soups (9 numbers a triangle), shaded once at the end
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const tri = (T, a, b, c) => { T.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); };
const quad = (T, a, b, c, e) => { tri(T, a, b, c); tri(T, a, c, e); };
const flip = (T) => { for (let o = 0; o < T.length; o += 9) for (let k = 3; k < 6; k++) { const t = T[o + k]; T[o + k] = T[o + k + 3]; T[o + k + 3] = t; } return T; };
// does a (nearly) closed shell face outward? the sign of its volume about its own middle
const facesOut = (T) => { let cx = 0, cy = 0, cz = 0, v = 0; const n = T.length / 3; for (let o = 0; o < T.length; o += 3) { cx += T[o] / n; cy += T[o + 1] / n; cz += T[o + 2] / n; }
  for (let o = 0; o < T.length; o += 9) { const ax = T[o] - cx, ay = T[o + 1] - cy, az = T[o + 2] - cz, bx = T[o + 3] - cx, by = T[o + 4] - cy, bz = T[o + 5] - cz, ex = T[o + 6] - cx, ey = T[o + 7] - cy, ez = T[o + 8] - cz;
    v += ax * (by * ez - bz * ey) - ay * (bx * ez - bz * ex) + az * (bx * ey - by * ex); }
  return v >= 0; };
const outward = (T) => (facesOut(T) ? T : flip(T));
// geometries (position + normal, not indexed) from soups that share one surface: a corner's normal is the mean of the faces around
// that point which lie within `crease` degrees of its own face, so curved skin is smooth and real edges stay sharp
function solids(soups, crease = 40) {
  const cosC = Math.cos(rad(crease)); let m = 0; for (const T of soups) m += T.length / 9;
  const pos = new Float32Array(m * 9), A = new Float32Array(m * 3), U = new Float32Array(m * 3), cnt = []; let n = 0;
  for (const T of soups) { const n0 = n; for (let o = 0; o < T.length; o += 9) { const ax = T[o + 3] - T[o], ay = T[o + 4] - T[o + 1], az = T[o + 5] - T[o + 2], bx = T[o + 6] - T[o], by = T[o + 7] - T[o + 1], bz = T[o + 8] - T[o + 2];
      const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.hypot(x, y, z); if (l < 1e-9) continue;   // a collapsed triangle
      for (let k = 0; k < 9; k++) pos[n * 9 + k] = T[o + k]; A[n * 3] = x; A[n * 3 + 1] = y; A[n * 3 + 2] = z; U[n * 3] = x / l; U[n * 3 + 1] = y / l; U[n * 3 + 2] = z / l; n++; } cnt.push(n - n0); }
  const at = new Map(), key = new Float64Array(n * 3), q = (v) => Math.round(v * 4000) + 32768;
  for (let c = 0; c < n * 3; c++) { const o = c * 3, k = q(pos[o]) + q(pos[o + 1]) * 65536 + q(pos[o + 2]) * 4294967296; key[c] = k; const a = at.get(k); if (a) a.push((c / 3) | 0); else at.set(k, [(c / 3) | 0]); }
  const nor = new Float32Array(n * 9);
  for (let c = 0; c < n * 3; c++) { const f = (c / 3) | 0, ux = U[f * 3], uy = U[f * 3 + 1], uz = U[f * 3 + 2]; let x = 0, y = 0, z = 0;
    for (const g of at.get(key[c])) if (ux * U[g * 3] + uy * U[g * 3 + 1] + uz * U[g * 3 + 2] >= cosC) { x += A[g * 3]; y += A[g * 3 + 1]; z += A[g * 3 + 2]; }
    const l = Math.hypot(x, y, z) || 1; nor[c * 3] = x / l; nor[c * 3 + 1] = y / l; nor[c * 3 + 2] = z / l; }
  let o = 0; return cnt.map((k) => { if (!k) return null; const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos.slice(o * 9, (o + k) * 9), 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor.slice(o * 9, (o + k) * 9), 3)); o += k; return g; });
}
const solid = (T, crease) => solids([T], crease)[0];
// the skin between rings of points (every ring a closed loop of the same length), with fan caps on its two ends
function ringSoup(rings, capA = true, capB = true) { const T = [], R = rings[0].length, mid = (r) => r.reduce((c, p) => [c[0] + p[0] / R, c[1] + p[1] / R, c[2] + p[2] / R], [0, 0, 0]);
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < R; j++) quad(T, rings[i][j], rings[i][(j + 1) % R], rings[i + 1][(j + 1) % R], rings[i + 1][j]);
  if (capA) { const r = rings[0], c = mid(r); for (let j = 0; j < R; j++) tri(T, c, r[(j + 1) % R], r[j]); }
  if (capB) { const r = rings[rings.length - 1], c = mid(r); for (let j = 0; j < R; j++) tri(T, c, r[j], r[(j + 1) % R]); }
  return T; }
// a body section: half-width hw at height wy, crown at top, keel at bot; how square it is above (et) and below (eb) its widest line (2 = an ellipse)
const secPt = (s, a) => { const c = Math.cos(a), n = Math.sin(a), up = n >= 0, e = up ? s.et : s.eb; return [s.x, s.wy + Math.sign(n) * Math.abs(n) ** (2 / e) * (up ? s.top - s.wy : s.wy - s.bot), Math.sign(c) * Math.abs(c) ** (2 / e) * s.hw]; };
const halfAt = (s, y) => (y >= s.wy ? s.hw * (1 - clamp((y - s.wy) / (s.top - s.wy), 0, 1) ** s.et) ** (1 / s.et) : s.hw * (1 - clamp((s.wy - y) / (s.wy - s.bot), 0, 1) ** s.eb) ** (1 / s.eb));
const sec = (x, hw, top, bot, e = 2.4, k = 0.5) => ({ x, hw, top, bot, wy: bot + (top - bot) * k, et: e, eb: e });
const body = (S, seg = 16, capA = true, capB = true, crease = 40) => solid(outward(ringSoup(S.map((s) => Array.from({ length: seg }, (_, j) => secPt(s, -HP + (j / seg) * 2 * Math.PI))), capA, capB)), crease);
// an elliptical tube along a path: half-sizes [a, b] at each point (a along `ref`, squared to the path; b across); size may be a function of 0..1
function sweep(path, size, ref = [1, 0, 0], seg = 10, caps = true) { const L = path.length;
  return solid(outward(ringSoup(path.map((p, i) => { const q0 = path[Math.max(0, i - 1)], q1 = path[Math.min(L - 1, i + 1)], t = V(q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2]).normalize();
    const e1 = V(ref[0], ref[1], ref[2]); e1.addScaledVector(t, -e1.dot(t)).normalize(); const e2 = new THREE.Vector3().crossVectors(t, e1), [a, b] = typeof size === "function" ? size(i / (L - 1)) : size;
    return Array.from({ length: seg }, (_, k) => { const g = (k / seg) * 2 * Math.PI, c = Math.cos(g) * a, s = Math.sin(g) * b; return [p[0] + e1.x * c + e2.x * s, p[1] + e1.y * c + e2.y * s, p[2] + e1.z * c + e2.z * s]; }); }), caps, caps)), 50); }
// a turned shape: profile [radius, place along the axis] spun about x, y or z
function lathe(prof, seg = 20, axis = "x", crease = 40) { const put = { x: (r, h, c, s) => [h, r * c, r * s], y: (r, h, c, s) => [r * c, h, r * s], z: (r, h, c, s) => [r * c, r * s, h] }[axis];
  return solid(outward(ringSoup(prof.map(([r, h]) => Array.from({ length: seg }, (_, k) => { const a = (k / seg) * 2 * Math.PI; return put(r, h, Math.cos(a), Math.sin(a)); })), false, false)), crease); }
// NACA four-digit section: half thickness and camber line at chord fraction x
const nacaT = (x, t) => 5 * t * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
const nacaC = (x, m, p) => (!m ? 0 : x < p ? (m / (p * p)) * (2 * p * x - x * x) : (m / ((1 - p) ** 2)) * (1 - 2 * p + 2 * p * x - x * x));
// a wing-like solid through stations {p: the leading edge of the whole chord, c: the chord, u: chord direction, v: thickness direction, t, m, pc,
// c0..c1: the part of the chord it covers}. nose: a rounded front, for a control surface behind its hinge gap
function foilRing(s, n, nose) { const c0 = s.c0 || 0, c1 = s.c1 === undefined ? 1 : s.c1, m = s.m || 0, pc = s.pc || 0.4, r = nose ? nacaT(c0, s.t) : 0, a0 = c0 + r;
  const P = (x, y) => [s.p[0] + (s.u[0] * x + s.v[0] * y) * s.c, s.p[1] + (s.u[1] * x + s.v[1] * y) * s.c, s.p[2] + (s.u[2] * x + s.v[2] * y) * s.c];
  const xs = (k) => (c0 === 0 ? c1 * k ** 1.9 : lerp(a0, c1, k)), ring = [];   // from the leading edge: close steps round the nose
  for (let i = 0; i <= n; i++) { const x = xs(i / n); ring.push(P(x, nacaC(x, m, pc) + nacaT(x, s.t))); }
  for (let i = n; i >= (c0 === 0 ? 1 : 0); i--) { const x = xs(i / n); ring.push(P(x, nacaC(x, m, pc) - nacaT(x, s.t))); }
  if (nose) { const yc = nacaC(a0, m, pc); for (const g of [225, 180, 135]) ring.push(P(a0 + r * Math.cos(rad(g)), yc + r * Math.sin(rad(g)))); }
  return ring; }
const foil = (st, { n = 12, nose = false, capA = true, capB = true } = {}) => solid(outward(ringSoup(st.map((s) => foilRing(s, n, nose)), capA, capB)), 60);
// a flat strip of width w along points on a skin (with the skin's outward normals), lifted a little off it: seams and seals
function ribbon(T, pts, nrm, w = 0.012, lift = 0.003) { const L = pts.length, e = [];
  for (let k = 0; k < L; k++) { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(L - 1, k + 1)], t = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), n = V(nrm[k][0], nrm[k][1], nrm[k][2]);
    const s = new THREE.Vector3().crossVectors(t, n).normalize().multiplyScalar(w / 2), o = V(pts[k][0], pts[k][1], pts[k][2]).addScaledVector(n, lift); e.push([[o.x - s.x, o.y - s.y, o.z - s.z], [o.x + s.x, o.y + s.y, o.z + s.z]]); }
  for (let k = 0; k < L - 1; k++) quad(T, e[k][0], e[k][1], e[k + 1][1], e[k + 1][0]); return T; }
const box = (w, h, dp) => new THREE.BoxGeometry(w, h, dp);
// a cushion: a box whose edges are rounded off (radius r) and shaded smooth all over
function pad(l, h, w, r) { const g = new THREE.BoxGeometry(l, h, w, 2, 2, 2), P = g.attributes.position, N = g.attributes.normal, p = V(0, 0, 0), q = V(0, 0, 0);
  for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); q.set(clamp(p.x, r - l / 2, l / 2 - r), clamp(p.y, r - h / 2, h / 2 - r), clamp(p.z, r - w / 2, w / 2 - r)); p.sub(q).normalize(); N.setXYZ(i, p.x, p.y, p.z); P.setXYZ(i, q.x + p.x * r, q.y + p.y * r, q.z + p.z * r); }
  return g; }
const cyl = (r1, r2, h, s = 16) => new THREE.CylinderGeometry(r1, r2, h, s);
const ball = (rx, ry, rz, x, y, z, s = 12) => at(new THREE.SphereGeometry(1, s, Math.max(6, s - 4)), x, y, z, 0, 0, 0, rx, ry, rz);
const tube = (pts, r = 0.012, s = 48) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), s, r, 8, false);
const at = (g, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz)); return g.clone().applyMatrix4(m); };
const merge = (gs) => { const ok = gs.filter(Boolean).map((g) => (g.index ? g.toNonIndexed() : g)); ok.forEach((g) => { for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k); if (!g.attributes.normal) g.computeVertexNormals(); }); return mergeGeometries(ok, false); };

// ---- the body: its sections come from the two tables of the data file (side profile, half width seen from above)
const SIDE = d("fuselage.side_profile"), PLAN = d("fuselage.plan_half_width"), CF = d("cowl.front_x"), FW = d("firewall.x"), HUB = d("prop.hub_h"), TAILX = SIDE[SIDE.length - 1][0];
// the crown keeps three real corners: the windshield's base, the roof's end at the rear window, the rear window's base
const TOP = curve(SIDE, 1, [d("windshield.base")[0], d("window.rear_x")[0], d("window.rear_x")[1]]), BOT = curve(SIDE, 2), HWX = curve(PLAN, 1);
// the look of a section along X: the height of its widest line (a fraction of its depth above the keel), how square above and below that line
const STYLE = [[0.5, 0.5, 2.6, 2.8], [1.33, 0.48, 2.8, 3.2], [1.53, 0.46, 2.8, 3.4], [1.75, 0.44, 2.3, 3.8], [2.0, 0.42, 2.5, 4], [2.13, 0.42, 3.4, 4], [3.6, 0.42, 3.4, 4], [4.15, 0.5, 2.8, 3.4], [5.5, 0.5, 2.5, 2.8], [7.7, 0.5, 2.2, 2.2]];
/** the body's section at data X (shrink: the same section a little inside the skin, for the cabin lining) */
const LIP = 0.06;   // the depth of the nose bowl's rounded lip
export function sectionAt(X, shrink = 0) { let top = TOP(X), bot = BOT(X), hw = HWX(X);
  if (X < CF + LIP) { const k = 0.8 + 0.2 * Math.sqrt(Math.max(0, 1 - (1 - (X - CF) / LIP) ** 2)); top = HUB + (top - HUB) * k; bot = HUB - (HUB - bot) * k; hw *= k; }   // the rounded lip of the nose bowl, drawn in about the propeller's axis
  top -= shrink; bot += shrink; hw -= shrink; return { x: mx(X), hw, top, bot, wy: bot + (top - bot) * tab(STYLE, X, 1), et: tab(STYLE, X, 2), eb: tab(STYLE, X, 3) }; }
const WS0 = d("windshield.base"), WS1 = d("windshield.top"), WSC = d("windshield.side_corner_h"), DOOR = d("door.box"), SILL = d("door.window_sill_h"), RSW = d("window.rear_side_box"), RWX = d("window.rear_x");
const RW0 = RSW[1] - 0.08, RW1 = RWX[1] - 0.05, rwDrop = (X) => lerp(0.16, 0.1, clamp((X - RW0) / (RW1 - RW0), 0, 1));   // the rear window's glass and how far it comes down the side
// a ring has 7 bands up each side, split by 6 lines that run the length of the body: keel | belly paint | stripe | stripe top..widest |
// widest..sill | sill..window top | window top..rear-window edge | ..crown. Windows, the door and the paint are whole cells between lines.
const NB = [5, 1, 2, 2, 3, 2, 4], JB = [0, 5, 6, 8, 10, 13, 15, 19], PS = 19, RING = 38, BAND = []; NB.forEach((k, b) => { for (let i = 0; i < k; i++) BAND.push(b); });
const angUp = (s, h) => Math.asin(clamp((h - s.wy) / (s.top - s.wy), 0, 1) ** (s.et / 2)), angDn = (s, h) => -Math.asin(clamp((s.wy - h) / (s.wy - s.bot), 0, 1) ** (s.eb / 2));
// the paint: a dark belly up to the door's lower edge and an amber stripe above it, both drawn as smooth lines in the side view
// [X, top of the belly colour, top of the stripe]: they start behind the nose bowl's lip (the lip and the face stay in the body colour) and close at the tail
const PW = 0.11, PAINT = [[CF + LIP, 1.0, 1.06], [0.85, 0.845, 0.915], [FW, 0.735, 0.84], [DOOR[0], DOOR[2], DOOR[2] + PW], [DOOR[1], DOOR[2], DOOR[2] + PW],
  [4.15, 0.7, 0.81], [5.5, 0.73, 0.815], [6.3, 0.75, 0.815], [7.13, 0.76, 0.79], [TAILX, 0.825, 0.845]], H1 = curve(PAINT, 1), H2 = curve(PAINT, 2);
const WSA = Math.acos(clamp(d("windshield.base_half_y") / HWX(WS0[0]), 0, 1) ** (tab(STYLE, WS0[0], 2) / 2));   // where the windshield's lower edge starts on its first section
const ROWS = { 4: [0, 0.17, 0.83] };   // the rows of the window band: thin ones at the sill and the top, so the windows' cut corners are small
const GAPS = [[FW, WS0[0]], [WS1[0], DOOR[0]], [DOOR[1], RSW[0]], [RW1, RWX[1]]];   // between two zones the lines run straight from one to the next
function keyAngles(X, s) { const E = 1e-6, rest = (a, k = 0.45) => a + (HP - a) * k, sp = X < CF + LIP ? sectionAt(CF + LIP) : s;   // on the lip the lines keep the angles they have behind it
  const a1 = Math.min(-0.06, angDn(sp, H1(X))), a2 = clamp(angDn(sp, H2(X)), a1 + 0.02, -0.03);
  if (X <= FW + E || X >= RWX[1] - E) return [-HP, a1, a2, 0, 0.3, 0.75, 1.05, HP];
  if (X <= WS1[0] + E) { const t = clamp((X - WS0[0]) / (WS1[0] - WS0[0]), 0, 1), a = lerp(WSA, angUp(sectionAt(WS1[0]), WSC), t);   // the windshield: everything above its lower edge, which is wide across the cowl's top and runs down to the door post
    return [-HP, a1, a2, 0, a * lerp(0.4, 0.85, t), a, rest(a, lerp(0.4, 0.62, t)), HP]; }
  if (X <= DOOR[1] + E) { const a = angUp(s, DOOR[3]); return [-HP, a1, a2, 0, angUp(s, SILL), a, rest(a), HP]; }
  if (X <= RSW[1] + E) { const a = angUp(s, RSW[3]); return [-HP, a1, a2, 0, angUp(s, RSW[2]), a, X >= RW0 - E ? Math.max(a + 0.06, angUp(s, s.top - rwDrop(X))) : rest(a), HP]; }
  const a = angUp(s, s.top - rwDrop(X)); return [-HP, a1, a2, 0, a * 0.3, a * 0.62, a, HP]; }
// the angles of half a ring at X, from the keel up to the crown
function ringAngles(X, shrink = 0) { const E = 1e-6;
  for (const [a, b] of GAPS) if (X > a + E && X < b - E) { const A0 = ringAngles(a, shrink), A1 = ringAngles(b, shrink), t = (X - a) / (b - a); return A0.map((v, k) => lerp(v, A1[k], t)); }
  const K = keyAngles(X, sectionAt(X, shrink)), win = X >= DOOR[0] - E && X <= RSW[1] + E, A = [];
  for (let b = 0; b < NB.length; b++) for (let k = 0; k < NB[b]; k++) A.push(lerp(K[b], K[b + 1], win && ROWS[b] ? ROWS[b][k] : k / NB[b]));
  A.push(HP); return A; }
// the rings of a body at the stations XS: up the right side from the keel to the crown, then down the left side
function bodyGrid(XS, shrink = 0) { return XS.map((X) => { const s = sectionAt(X, shrink), A = ringAngles(X, shrink), P = A.map((a) => secPt(s, a)); for (let j = PS - 1; j >= 1; j--) P.push(secPt(s, Math.PI - A[j])); return P; }); }
// the cells of a grid sorted into soups by cls(x of the cell's middle, band, side); a glass cell at a window's corner is cut across, its outer
// half going to frame[class], so windows have cut corners; capA / capB: the class of an end cap (true: each sliver takes its cell's class)
function shellSoups(XS, P, cls, glass, frame, capA, capB) { const out = {}, n = XS.length, put = (c, a, b, e) => tri(out[c] || (out[c] = []), a, b, e);
  const C = (i, jr, side) => (i < 0 || i > n - 2 || jr < 0 ? "" : jr >= PS ? C(i, PS - 1, -side) : cls((XS[i] + XS[i + 1]) / 2, BAND[jr], side));
  const mid = (r) => r.reduce((c, p) => [c[0] + p[0] / RING, c[1] + p[1] / RING, c[2] + p[2] / RING], [0, 0, 0]);
  for (let j = 0; j < RING; j++) { const side = j < PS ? 1 : -1, jr = side > 0 ? j : RING - j - 1, j1 = (j + 1) % RING;
    for (let i = 0; i < n - 1; i++) { const c = C(i, jr, side), Q = [P[i][j], P[i][j1], P[i + 1][j1], P[i + 1][j]]; let k = -1;
      if (glass(c)) { const f = !glass(C(i - 1, jr, side)), r = !glass(C(i + 1, jr, side)), lo = !glass(C(i, jr - 1, side)), hi = !glass(C(i, jr + 1, side));
        const hit = [f && lo && "LF", f && hi && "UF", r && hi && "UR", r && lo && "LR"].filter(Boolean); if (hit.length === 1) k = (side > 0 ? ["LF", "UF", "UR", "LR"] : ["UF", "LF", "LR", "UR"]).indexOf(hit[0]); }
      if (k < 0) { put(c, Q[0], Q[1], Q[2]); put(c, Q[0], Q[2], Q[3]); } else { put(frame[c], Q[k], Q[(k + 1) % 4], Q[(k + 3) % 4]); put(c, Q[(k + 1) % 4], Q[(k + 2) % 4], Q[(k + 3) % 4]); } }
    if (capA) put(capA === true ? C(0, jr, side) : capA, mid(P[0]), P[0][j1], P[0][j]);
    if (capB) put(capB === true ? C(n - 2, jr, side) : capB, mid(P[n - 1]), P[n - 1][j], P[n - 1][j1]); }
  if (!facesOut([].concat(...Object.values(out)))) Object.values(out).forEach(flip);
  return out; }
// a point on the body's skin at data X and height H on one side (1 right, -1 left), and the skin's outward normal there
const skinA = (s, H, side) => { const a = H >= s.wy ? angUp(s, H) : angDn(s, H); return side > 0 ? a : Math.PI - a; };
const skinP = (X, H, side) => { const s = sectionAt(X); return secPt(s, skinA(s, H, side)); };
const skinN = (X, H, side) => { const s = sectionAt(X), a = skinA(s, H, side), p = secPt(s, a), p0 = skinP(X - 0.02, H, side), p1 = skinP(X + 0.02, H, side), u0 = secPt(s, a - 0.03), u1 = secPt(s, a + 0.03);
  const n = new THREE.Vector3().crossVectors(V(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]), V(u1[0] - u0[0], u1[1] - u0[1], u1[2] - u0[2])).normalize(); if (n.y * (p[1] - s.wy) + n.z * p[2] < 0) n.negate(); return [n.x, n.y, n.z]; };
// a closed line of seam on the skin round a box [X0, X1, H0, H1] of one side
function seamBox(T, [x0, x1, h0, h1], side, w) { const run = (f) => { const pts = [], nr = []; for (let k = 0; k <= 8; k++) { const [X, H] = f(k / 8); pts.push(skinP(X, H, side)); nr.push(skinN(X, H, side)); } ribbon(T, pts, nr, w); };
  run((t) => [lerp(x0, x1, t), h0]); run((t) => [lerp(x0, x1, t), h1]); run((t) => [x0, lerp(h0, h1, t)]); run((t) => [x1, lerp(h0, h1, t)]); return T; }

// ---- the wing: planform, dihedral and twist from the data file, a NACA section
const WX = mx(d("wing.root_le_x")), WY = d("wing.chord_line_h"), ZR = d("fuselage.width_max") / 2, ZT = d("wing.taper_start_y"), ZE = d("wing.tip_station_y");
const AF = { t: d("wing.thickness_ratio"), m: d("wing.camber_ratio"), pc: d("wing.camber_position") };
const wingAt = (z) => { z = Math.abs(z); const k = clamp((z - ZT) / (ZE - ZT), 0, 1), c = lerp(d("wing.chord_root"), d("wing.chord_tip"), k);
  return { z, c, xle: WX - d("wing.le_taper_back") * k, y: WY + Math.tan(rad(d("wing.dihedral_deg"))) * Math.max(0, z - ZR), inc: rad(lerp(d("wing.incidence_root_deg"), d("wing.incidence_tip_deg"), clamp((z - ZR) / (ZE - ZR), 0, 1))) }; };
// the wing's section at z as a foil station (side 1 right, -1 left): turned by its incidence about 40 % of the chord
const wingSt = (z, side, o) => { const w = wingAt(z), cs = Math.cos(w.inc), sn = Math.sin(w.inc); return { p: [w.xle - 0.4 * w.c + 0.4 * w.c * cs, w.y + 0.4 * w.c * sn, z * side], c: w.c, u: [-cs, -sn, 0], v: [-sn, cs, 0], ...AF, ...o }; };
// a point of the wing at z (signed): chord fraction u; s = 1 the upper skin, -1 the lower, 0 the camber line; off: lifted off the skin
const wingPt = (z, u, s = 0, off = 0) => { const st = wingSt(Math.abs(z), z < 0 ? -1 : 1), y = nacaC(u, AF.m, AF.pc) + s * nacaT(u, AF.t); return [0, 1, 2].map((k) => st.p[k] + (st.u[k] * u + st.v[k] * y) * st.c + st.v[k] * off * s); };
// a hinged surface: a fixed group turned so that its local axis (z, or y for the rudder) lies along the real hinge line a -> b; the pivot inside it
// keeps the old convention (rotation.z or rotation.y), and the mesh is handed over in the pivot's own frame
function hinge(parent, piv, a, b, axis) { const w = new THREE.Group(); w.name = piv.name + "_hinge"; w.position.set(a[0], a[1], a[2]);
  w.quaternion.setFromUnitVectors(axis === "y" ? V(0, 1, 0) : V(0, 0, 1), V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()); w.updateMatrix(); parent.add(w); w.add(piv);
  const inv = w.matrix.clone().invert(); return (g) => g.applyMatrix4(inv); }

export const CYL = [[-0.2, 1], [-0.07, -1], [0.07, 1], [0.2, -1]];   // engine cylinders [x, side]: horizontally opposed, staggered
/** which of the small parts are drawn in this picture (both viewers ask before each one). rows: {n: its meshes, z: the size of one piece in metres, at: its place in the world, near: it
    or what carries it is chosen}; k = pixels of one metre seen from one metre away. A part is drawn when it is chosen, or at least 9 pixels across; of the parts far from the camera only
    the biggest, up to 4 meshes, and of the close ones in the picture up to 40, so the drawing stays as light with hundreds of parts as it was with none */
export function chooseSmall(rows, cam, k, v) { cam.updateWorldMatrix(true, false);   // the choice is made before the picture is drawn: where the camera stands now, not where it stood in the picture before
  const L = []; for (const r of rows) { r.on = r.near; if (r.near) continue; const d = Math.max(0.1, cam.position.distanceTo(r.at)); if ((r.z * k) / d < 9) continue; const far = d > 5; if (!far) { v.copy(r.at).project(cam); if (Math.abs(v.x) > 1.15 || Math.abs(v.y) > 1.15 || v.z > 1) continue; } L.push([r, far, far ? r.z : r.z / d]); }
  const left = [40, 4]; for (const [r, far] of L.sort((a, b) => b[2] - a[2])) { const q = far ? 1 : 0; if (left[q] >= r.n) { left[q] -= r.n; r.on = true; } } }
/** where to stand to look at one of the small parts (site/v2/viewer/parts/): {pos, target} in model axes, off = how far the part has moved out. The side: the part's own
    `look`, else the side it comes off to */
export function closeUp(g, off = [0, 0, 0]) { const [x, y, z, s] = g.userData.focus, e = g.userData.explode, l = Math.hypot(...e) || 1, k = g.userData.look || [e[0] / l + 0.45, e[1] / l + 0.2, e[2] / l + (z < -0.02 ? -0.5 : 0.5)], n = Math.hypot(...k), r = Math.max(0.42, s * 2.3), t = [x + off[0], y + off[1], z + off[2]];
  return { pos: t.map((v, i) => v + (k[i] / n) * r), target: t, r }; }
/** where the inside view stands and looks (model axes), from the data file's panel and seats */
export const CABIN = { eye: [0.12, 1.5, -0.27], look: [mx(d("panel.x")), 1.36, -0.2] };

/** the aircraft; detail false: without the small parts of site/v2/viewer/parts/ (the flight pages draw it from outside) */
export function buildC172({ detail = true } = {}) {
  const M = materials(), root = new THREE.Group(); root.name = "c172";
  const parts = new Map();
  const part = (id, meshes, o = {}) => {
    const g = new THREE.Group(); g.name = id; g.userData = { part_id: id, system: o.system, explode: o.explode || [0, 0, 0], schematic: !!o.schematic, internal: !!o.internal, seen: !!o.seen, ...(o.look ? { look: o.look } : {}) };   // seen: an inside part that shows through the windows
    for (const [geo, mat, name] of meshes) { if (!geo) continue; const me = new THREE.Mesh(geo, mat); me.name = name || id + "_mesh"; me.castShadow = !o.internal; g.add(me); }
    if (o.pos) g.position.set(...o.pos); (o.parent || root).add(g); parts.set(id, g); return g; };
  const sys = (id) => M["sys_" + id], named = (geo, mat, name) => Object.assign(new THREE.Mesh(geo, mat), { name });

  // ===== A. airframe: the body, with real openings for the windshield, the windows and the doors
  const isGlass = (c) => c === "ws" || c === "dwin" || c === "win" || c === "winR";
  const fuseX = [FW, 1.43, WS0[0], 1.64, 1.75, 1.87, WS1[0], (WS1[0] + DOOR[0]) / 2, DOOR[0], DOOR[0] + 0.08, 2.43, 2.72, DOOR[1] - 0.08, DOOR[1], RSW[0], RSW[0] + 0.08, 3.43, RW0, RSW[1], 3.86, 3.96, 4.04, RW1, RWX[1], 4.35, 4.6, 5.05, 5.5, 5.9, 6.3, 6.71, 7.13, 7.45, TAILX];
  const fcls = (xm, b, side) => { if (xm > WS0[0] && xm < WS1[0] && b >= 5) return "ws";
    if (xm > DOOR[0] && xm < DOOR[1] && b >= 1 && b <= 4) return b === 4 ? "dwin" : b === 1 ? "doorStripe" : "door";
    if (xm > RSW[0] && xm < RSW[1] && b === 4) return "win"; if (xm > RW0 && xm < RW1 && b === 6) return "winR";
    return b === 0 ? "belly" : b === 1 ? (side > 0 ? "stripeR" : "stripeL") : "skin"; };
  const FG = bodyGrid(fuseX), FS = shellSoups(fuseX, FG, fcls, isGlass, { ws: "skin", dwin: "door", win: "skin", winR: "skin" }, "fw", "skin");
  // the cabin lining: the same cells a little inside the skin, facing in, with a floor and two end walls (what shows through the glass)
  const cabX = [FW + 0.02, ...fuseX.filter((X) => X > FW + 0.03 && X <= RWX[1] + 1e-6)], LG = bodyGrid(cabX, 0.02);
  const LS = shellSoups(cabX, LG, (xm, b, side) => { const c = fcls(xm, b, side); return isGlass(c) ? c : c === "door" || c === "doorStripe" ? "doorIn" : "in"; }, isGlass, { ws: "in", dwin: "doorIn", win: "in", winR: "in" }, "in", "in");
  for (const k of ["in", "doorIn"]) flip(LS[k]);
  const FLOOR = d("cabin.floor_h"); cabX.forEach((X, i) => { if (!i) return; const a = sectionAt(cabX[i - 1], 0.02), b = sectionAt(X, 0.02), za = halfAt(a, FLOOR), zb = halfAt(b, FLOOR); quad(LS.in, [a.x, FLOOR, za], [a.x, FLOOR, -za], [b.x, FLOOR, -zb], [b.x, FLOOR, zb]); });
  const [gSkin, gBelly, gSR, gSL, gFw, gWs, gDoor, gDoorS, gDwin, gWin, gWinR] = solids(["skin", "belly", "stripeR", "stripeL", "fw", "ws", "door", "doorStripe", "dwin", "win", "winR"].map((k) => FS[k] || []), 40), [gIn, gDoorIn] = solids([LS.in, LS.doorIn], 40);
  // seams: the door's outline along its own cells, the baggage door's on the left side
  const gridN = (i, j) => { const P = FG, a = P[i][(j + RING - 1) % RING], b = P[i][(j + 1) % RING], c = P[Math.max(0, i - 1)][j], e = P[Math.min(P.length - 1, i + 1)][j], p = P[i][j], s = sectionAt(fuseX[i]);
    const n = new THREE.Vector3().crossVectors(V(b[0] - a[0], b[1] - a[1], b[2] - a[2]), V(e[0] - c[0], e[1] - c[1], e[2] - c[2])).normalize(); if (n.y * (p[1] - s.wy) + n.z * p[2] < 0) n.negate(); return [n.x, n.y, n.z]; };
  const iD0 = fuseX.indexOf(DOOR[0]), iD1 = fuseX.indexOf(DOOR[1]), doorSeam = [];
  for (const side of [1, -1]) { const gj = (m) => (side > 0 ? m : RING - m), line = (cells) => ribbon(doorSeam, cells.map(([i, m]) => FG[i][gj(m)]), cells.map(([i, m]) => gridN(i, gj(m))), 0.014);
    const rows = Array.from({ length: JB[5] - JB[1] + 1 }, (_, k) => JB[1] + k), cols = Array.from({ length: iD1 - iD0 + 1 }, (_, k) => iD0 + k);
    line(rows.map((m) => [iD0, m])); line(rows.map((m) => [iD1, m])); line(cols.map((i) => [i, JB[1]])); line(cols.map((i) => [i, JB[5]])); line(cols.map((i) => [i, JB[4]])); }
  part("fuselage", [[gSkin, M.paint], [gBelly, M.stripe2, "belly_stripe"], [merge([gSR, gSL]), M.stripe, "side_stripe"], [gFw, M.metal, "firewall_face"], [gWin, M.glass, "cabin_windows"], [gWinR, M.glass, "rear_window_glass"], [gIn, M.liner, "cabin_liner"],
    [solid(seamBox([], d("baggage_door.box"), -1, 0.012), 60), M.dark, "fuselage_seams"],
    [ball(0.05, 0.016, 0.05, -0.05, sectionAt(2.67).bot - 0.004, 0.12), M.dark, "antennas_body"], [sweep([[mx(4.5), TOP(4.5) - 0.01, 0.1], [mx(4.62), TOP(4.5) + 0.16, 0.1], [mx(4.85), TOP(4.5) + 0.42, 0.1]], [0.005, 0.005], [0, 0, 1], 6), M.dark, "elt_whip"]],   // a belly antenna and the emergency transmitter's whip
    { system: "structure", explode: [0, 0, 0] });

  // the wing: one piece from the centreline to each tip, the cabin roof under its middle
  const FL = d("flap.span_y"), AL = d("aileron.span_y"), GAP = 0.006, fc0 = (z) => 1 - d("flap.chord") / wingAt(z).c, ac0 = (z) => 1 - d("aileron.chord") / wingAt(z).c;
  const TIPZ = d("wing.tip_end_y"), wingParts = [];
  for (const side of [1, -1]) { const st = (zz, f) => zz.map((z) => wingSt(z, side, f ? { c1: f(z) - GAP / wingAt(z).c } : undefined));
    wingParts.push(merge([foil(st(steps(0, FL[0] + 0.01, 2))), foil(st(steps(FL[0] + 0.01, FL[1] - 0.012, 2), fc0)), foil(st([FL[1] - 0.012, AL[0] + 0.012])), foil(st(steps(AL[0] + 0.012, AL[1], 4), ac0)), foil(st([AL[1], ZE]))])); }
  const wing = part("wing", [], { system: "structure", explode: [0, 0.35, 0] });
  const comA = (z) => { const b = wingPt(z, 0.42, 1), h = d("antenna.com_height"); return foil([0, 0.5, 1].map((k) => ({ p: [b[0] - 0.14 * k, b[1] - 0.01 + h * k, z], c: lerp(0.075, 0.035, k), u: [-1, 0, 0], v: [0, 0, 1], t: 0.16 })), { n: 5 }); };
  const landing = d("light.landing_y").map((z) => { const p = wingPt(-z, 0, 0); return ball(0.045, 0.03, 0.055, p[0] - 0.034, p[1], p[2]); });
  part("wing_skin", [[merge(wingParts), M.paint, "wing_skin_mesh"], [merge([comA(0.24), comA(-0.24)]), M.paint, "antennas_top"], [ball(0.055, 0.02, 0.055, ...wingPt(0.001, 0.24, 1)), M.dark, "gps_antenna"], [merge(landing), M.light_white, "landing_lights"]], { system: "structure", parent: wing });
  // spars, ribs (schematic, inside the wing)
  const sparG = (frac, h) => merge([1, -1].map((s) => tube([wingPt(0.6 * s, frac), wingPt(ZT * s, frac), wingPt(5.2 * s, frac)], h, 16)));
  part("front_spar", [[sparG(0.24, 0.035), sys("structure")]], { system: "structure", schematic: true, internal: true, parent: wing });
  part("rear_spar", [[sparG(0.66, 0.026), sys("structure")]], { system: "structure", schematic: true, internal: true, parent: wing });
  const ribs = []; for (const s of [1, -1]) for (let z = 0.8; z < 5.2; z += 0.42) ribs.push(foil([z - 0.006, z + 0.006].map((q) => wingSt(q, s, { c0: 0.03, c1: 0.74, t: AF.t * 0.86 })), { n: 6 }));
  part("wing_rib", [[merge(ribs), sys("structure")]], { system: "structure", schematic: true, internal: true, parent: wing });
  // the tips: a rounded cap, the position light (red left, green right) and the strobe on each
  const tipSt = (z, k, kt, side) => { const s = wingSt(ZE, side), w = wingAt(z); return { ...s, p: [s.p[0] + s.u[0] * s.c * (1 - k) * 0.45, w.y + (s.p[1] - wingAt(ZE).y) + s.u[1] * s.c * (1 - k) * 0.45, z * side], c: s.c * k, t: AF.t * kt }; };
  const tipG = (side) => foil([[ZE, 1, 1], [lerp(ZE, TIPZ, 0.45), 0.97, 0.86], [lerp(ZE, TIPZ, 0.8), 0.88, 0.55], [TIPZ, 0.72, 0.18]].map(([z, k, kt]) => tipSt(z, k, kt, side)), { capA: false });
  const HALF = d("wing.span") / 2, tipL = (side, back) => { const p = wingPt(ZE * side, 0.2 + back, 0); return ball(0.04, 0.022, (HALF - TIPZ + 0.03) / 2, p[0], wingAt(TIPZ).y + 0.01, ((TIPZ - 0.03 + HALF) / 2) * side); };
  part("wingtip", [[merge([tipG(1), tipG(-1)]), M.paint], [tipL(1, 0), M.light_green, "nav_light_r"], [tipL(-1, 0), M.light_red, "nav_light_l"], [merge([tipL(1, 0.2), tipL(-1, 0.2)]), M.light_white, "strobes"]], { system: "structure", explode: [0, 0, 0.3], parent: wing });
  // struts: from the lower side of the body to the wing's underside, a streamlined section with a fairing at each end
  const onSkin = (g, s) => { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const z = halfAt(sectionAt(mx(0) - P.getX(i)), P.getY(i)); if (P.getZ(i) * s < z) P.setZ(i, z * s); } return g; };   // nothing of it stands inside the cabin: it starts at the skin
  const ST = d("strut.top"), SB = d("strut.bottom"), strutG = (s) => { const a = [mx(SB[0]) - 0.02, SB[2], SB[1] * s], b = wingPt(ST[1] * s, (WX - mx(ST[0])) / wingAt(ST[1]).c, -1, -0.01), e = [d("strut.chord") / 2, d("strut.thickness") / 2];
    return onSkin(merge([sweep(steps(0, 1, 4).map((k) => [0, 1, 2].map((i) => lerp(a[i], b[i], k))), e, [1, 0, 0], 12), ball(0.1, 0.04, 0.05, a[0], a[1] + 0.01, a[2] + 0.02 * s), ball(0.1, 0.035, 0.05, b[0], b[1] + 0.01, b[2])]), s); };
  part("wing_strut", [[merge([strutG(1), strutG(-1)]), M.paint]], { system: "structure", explode: [0, -0.2, 0] });
  const ringAt = (X, k = 0.96) => { const s = sectionAt(X); return at(new THREE.TorusGeometry(1, 0.03 / Math.max(s.hw, 0.1), 6, 24), s.x, (s.top + s.bot) / 2, 0, 0, HP, 0, s.hw * k, ((s.top - s.bot) / 2) * k, 1); };
  part("tailcone_bulkhead", [[merge([4.9, 5.9, 6.9].map((X) => ringAt(X, 0.9))), sys("structure")]], { system: "structure", schematic: true, internal: true });
  part("stringer", [[merge([0.6, 1.4, 2.2, 3.0, 3.8, 4.6, 5.4].map((a) => tube(steps(4.3, 7.5, 8).map((X) => secPt(sectionAt(X, 0.03), a)), 0.008, 32))), sys("structure")]], { system: "structure", schematic: true, internal: true });
  const fwS = sectionAt(FW);
  part("firewall", [[at(new THREE.CircleGeometry(1, 28), fwS.x + 0.012, (fwS.top + fwS.bot) / 2, 0, 0, HP, 0, fwS.hw * 0.9, ((fwS.top - fwS.bot) / 2) * 0.9, 1), sys("structure")]], { system: "structure", internal: true, explode: [0.2, 0, 0] });
  // the engine sits on the propeller's axis inside the cowl (its parts keep their own layout round this point)
  const EX = mx(d("engine.center_x")), EY = HUB;
  const mountT = []; for (const y of [EY - 0.24, EY + 0.14]) for (const z of [-0.3, 0.3]) mountT.push(tube([[fwS.x + 0.02, y, z], [EX - 0.3, EY - 0.04, z * 0.6]], 0.012, 6));
  part("engine_mount", [[merge(mountT), sys("engine")]], { system: "engine", internal: true, explode: [0.6, 0, 0] });

  // ===== B. doors, windows, cabin
  part("windshield", [[gWs, M.glass, "windshield_mesh"]], { system: "cabin", explode: [0.25, 0.25, 0] });
  part("cabin_door", [[gDoor, M.paint, "door_skin"], [gDoorS, M.stripe, "door_stripe"], [gDwin, M.glass, "door_windows"], [solid(doorSeam, 60), M.dark, "door_seams"], [gDoorIn, M.liner, "door_liner"]], { system: "cabin", explode: [0, 0, 0.35] });
  part("baggage_compartment", [[at(box(0.52, 0.5, 0.64), -1.335, 0.9, 0), sys("cabin")]], { system: "cabin", internal: true, explode: [-0.2, 0.3, 0] });
  // the seats (they show through the windows): a cushion, a back that leans aft and, in front, a head rest; rounded pads on a plain base
  const CT = d("seat.cushion_top_h"), LEAN = 0.2, backH = (d("seat.back_top_h") - CT + 0.03) / Math.cos(LEAN), headH = d("seat.headrest_top_h") - d("seat.back_top_h") + 0.02;
  const seat = (x, z, w, head) => { const up = (k) => [x - 0.21 - Math.sin(LEAN) * k, CT - 0.03 + Math.cos(LEAN) * k], b = up(backH / 2), h = up(backH + headH / 2 - 0.03), baseH = CT - 0.11 - FLOOR - 0.03;
    return merge([at(pad(0.46, 0.12, w, 0.045), x, CT - 0.06, z, 0, 0, 0.05), at(pad(0.1, backH, w - 0.03, 0.045), b[0], b[1], z, 0, 0, LEAN), head && at(pad(0.085, headH, 0.24, 0.035), h[0], h[1], z, 0, 0, LEAN),
      at(box(0.34, baseH, w - 0.1), x, FLOOR + 0.03 + baseH / 2, z)]); };
  const SFX = mx(d("seat.front_x")), SFY = d("seat.front_y"), SW = d("seat.width");
  part("seats_rails", [[seat(SFX, -SFY, SW, true), M.seat, "seat_left"], [seat(SFX, SFY, SW, true), M.seat, "seat_right"], [seat(mx(d("seat.rear_x")), 0, d("seat.rear_width"), false), M.seat, "seat_rear"], [merge([at(box(0.7, 0.025, 0.03), SFX + 0.05, FLOOR + 0.03, -SFY), at(box(0.7, 0.025, 0.03), SFX + 0.05, FLOOR + 0.03, SFY)]), M.seat]], { system: "cabin", internal: true, seen: true, explode: [0, 0.4, 0] });
  part("safety_belts", [[merge([-0.26, 0.26].map((z) => merge([tube([[-0.06, 1.46, z - 0.15], [0.05, 1.16, z], [0.1, 0.96, z + 0.16]], 0.012, 10), tube([[0.08, 0.94, z - 0.2], [0.08, 0.94, z + 0.2]], 0.01, 6)]))), sys("cabin")]], { system: "cabin", internal: true, explode: [0, 0.45, 0] });
  // instrument panel area (cockpit parts live on it)
  const panelX = mx(d("panel.x")), [PB, PT] = d("panel.box_h"), PW = d("panel.width"), PY = (PB + PT) / 2;
  root.add(named(at(box(0.06, PT - PB, PW), panelX, PY, 0), M.panel, "panel_body"));
  // the glare shield: the dark deck from the foot of the windshield back over the instrument panel, ending in a lip that shades the instruments
  { const GS = [[WS0[0] + 0.03, WS0[1] - 0.045], [(WS0[0] + d("panel.x")) / 2 + 0.02, PT + 0.045], [d("panel.x"), PT + 0.03], [d("panel.x") + d("glareshield.lip"), PT + 0.02]];
    const rings = GS.map(([X, H], i) => { const hw = Math.min(halfAt(sectionAt(X, 0.035), H), i < 2 ? 9 : PW / 2 + 0.07), x = mx(X); return [[x, H, -hw], [x, H, hw], [x, H - 0.03, hw], [x, H - 0.03, -hw]]; });
    parts.get("fuselage").add(named(solid(outward(ringSoup(rings)), 40), M.panel, "glareshield")); }
  part("g1000_displays_gi275", [[merge([at(box(0.012, 0.21, 0.28), panelX - 0.035, PY + 0.04, -0.24), at(box(0.012, 0.21, 0.28), panelX - 0.035, PY + 0.04, 0.17), at(box(0.012, 0.08, 0.08), panelX - 0.035, PY + 0.04, -0.035)]), M.screen]], { system: "instruments", explode: [-0.3, 0.2, 0] });
  part("control_lock", [[at(box(0.18, 0.025, 0.025), panelX - 0.1, PY - 0.06, -0.3), M.tip]], { system: "controls", internal: true, explode: [-0.3, 0, 0] });
  part("cabin_heat_air_controls", [[merge([0.06, 0.12].map((z) => at(cyl(0.012, 0.012, 0.04, 8), panelX - 0.05, PB + 0.04, z, 0, 0, HP))), M.metal]], { system: "cabin", internal: true });
  part("defroster_outlets", [[merge([-0.22, 0.22].map((z) => at(box(0.04, 0.012, 0.18), panelX + 0.07, PT + 0.015, z))), M.dark]], { system: "cabin", internal: true });

  // ===== C. tail: a swept fin with a long low dorsal, a tailplane with a swept leading edge and a straight trailing edge
  const tail = new THREE.Group(); tail.name = "tail_group"; root.add(tail);
  const HTY = d("htail.h"), HTS = d("tail.h_span") / 2, HLE = mx(d("htail.root_le_x")), HTE = mx(d("htail.te_x")), HTIP = HTE + d("htail.tip_chord"), EH = HTE + d("elevator.chord"), HORN = d("htail.horn_start_y"), EIN = d("elevator.inboard_y");
  const htSt = (z, side, o) => { const xle = lerp(HLE, HTIP, z / HTS), c = xle - HTE; return { p: [xle, HTY, z * side], c, u: [-1, 0, 0], v: [0, 1, 0], t: d("htail.thickness_ratio"), ...o(xle, c) }; };
  const stab = (side) => foil(steps(0, HORN, 3).map((z) => htSt(z, side, (xle, c) => ({ c1: (xle - EH - GAP) / c }))), { capA: false });
  part("horizontal_stabilizer", [[merge([stab(1), stab(-1)]), M.paint]], { system: "tail", explode: [-0.4, 0, 0], parent: tail });
  // elevator: hinged at the tailplane's rear (pivot group on the hinge line), a balance horn at each tip, the trim tab on the right half
  const TT = d("trim_tab.span_y"), TC = d("trim_tab.chord"), elev = part("elevator", [], { system: "tail", explode: [-0.7, 0, 0], parent: tail, pos: [EH, HTY, 0] }), eC0 = (xle, c) => ({ c0: (xle - EH) / c });
  const eMain = (side, z0, z1, tab_) => foil([z0, z1].map((z) => htSt(z, side, (xle, c) => ({ ...eC0(xle, c), c1: tab_ ? 1 - (TC + 0.004) / c : 1 }))), { nose: true });
  const eHorn = (side) => foil([[HORN + 0.012, 1, 1], [HTS - 0.05, 1, 1], [HTS, 0.9, 0.5]].map(([z, k, kt]) => { const s = htSt(z, side, () => ({})); return { ...s, p: [s.p[0] - s.c * (1 - k) * 0.4, HTY, s.p[2]], c: s.c * k, t: s.t * kt }; }));
  const eGeo = merge([eMain(1, EIN, TT[0] - 0.005), eMain(1, TT[0] - 0.005, TT[1] + 0.005, true), eMain(1, TT[1] + 0.005, HORN + 0.006), eHorn(1), eMain(-1, EIN, HORN + 0.006), eHorn(-1)]).translate(-EH, -HTY, 0);
  elev.add(named(eGeo, M.paint, "elevator_mesh")); elev.userData.hinge = "z";
  part("elevator_trim_tab", [[foil(TT.map((z) => htSt(z, 1, (xle, c) => ({ c0: 1 - TC / c })))).translate(-EH, -HTY, 0), M.paint]], { system: "controls", explode: [-0.2, 0, 0.1], parent: elev });
  // fin and rudder: one symmetric section from the fin's leading edge to the rudder's trailing edge, cut at the swept hinge line
  const FB = d("fin.le_base"), FT = d("fin.tip"), RH0 = d("rudder.hinge_bottom"), RH1 = d("rudder.hinge_top"), RT0 = d("rudder.te_bottom"), RT1 = d("rudder.te_top"), RBOT = d("rudder.bottom_h"), FTOP = FT[1];
  const finLE = (h) => (h >= FB[1] ? lerp(FB[0], FT[0], (h - FB[1]) / (FT[1] - FB[1])) : FB[0] - (FB[1] - h) * 0.35), hingeX = (h) => RH0[0] + ((RH1[0] - RH0[0]) * (h - RH0[1])) / (RH1[1] - RH0[1]);
  const rudTE = (h) => (h <= RT0[1] ? lerp(RT0[0] - 0.22, RT0[0], (h - RBOT) / (RT0[1] - RBOT)) : h <= RT1[1] ? lerp(RT0[0], RT1[0], (h - RT0[1]) / (RT1[1] - RT0[1])) : lerp(RT1[0], hingeX(FTOP) + 0.07, (h - RT1[1]) / (FTOP - RT1[1])));
  const vSt = (h, o) => { const le = finLE(h), c = rudTE(h) - le; return { p: [mx(le), h, 0], c, u: [-1, 0, 0], v: [0, 0, 1], t: d("fin.thickness_ratio"), ...o(le, c, h) }; };
  const finG = foil([RT0[1], 1.25, FB[1], 1.9, 2.2, FTOP].map((h) => vSt(h, (le, c) => ({ c1: (hingeX(h) - GAP - le) / c }))), { capA: false });
  const DT = d("dorsal.top_line"), dorsal = body([DT[0][0], 4.6, 5.5, DT[1][0], DT[2][0], DT[2][0] + 0.2].map((X, i) => { const t = X <= DT[2][0] ? tab(DT, X) : DT[2][1] + ((X - DT[2][0]) * (FT[1] - FB[1])) / (FT[0] - FB[0]) - 0.03; return sec(mx(X), lerp(0.012, 0.04, i / 5), t, TOP(X) - 0.05, 2, 0.35); }), 10);
  const beaconX = mx(hingeX(FTOP) - 0.16), vor = (s) => sweep([[mx(finLE(2.05)) - 0.3, 2.05, 0.02 * s], [mx(finLE(2.05)) - 0.52, 2.05, 0.3 * s]], [0.006, 0.006], [0, 1, 0], 6);
  part("vertical_stabilizer", [[merge([finG, dorsal, vor(1), vor(-1)]), M.paint], [merge([at(cyl(0.03, 0.036, 0.02, 12), beaconX, FTOP + 0.008, 0), ball(0.03, d("beacon.top_h") - FTOP - 0.014, 0.03, beaconX, FTOP + 0.016, 0)]), M.light_red, "beacon"]], { system: "tail", explode: [-0.4, 0.3, 0], parent: tail });
  const rud = part("rudder", [], { system: "tail", explode: [-0.7, 0.3, 0] }); rud.userData.hinge = "y";
  const toRud = hinge(tail, rud, [mx(RH0[0]), RH0[1], 0], [mx(RH1[0]), RH1[1], 0], "y"), SH = [1.92, 2.08];   // the amber band across the rudder
  const rudG = (hs, capA, capB) => toRud(foil(hs.map((h) => vSt(h, (le, c) => ({ c0: (hingeX(h) - le) / c }))), { nose: true, capA, capB }));
  rud.add(named(merge([rudG([RBOT, 0.86, RT0[1], 1.35, 1.7, SH[0]], true, false), rudG([SH[1], RT1[1], 2.25, FTOP], false, true)]), M.paint, "rudder_mesh"), named(rudG(SH, false, false), M.stripe, "rudder_stripe"),
    named(toRud(ball(0.026, 0.024, 0.013, mx(rudTE(RT1[1] - 0.05)) - 0.01, RT1[1] - 0.05, 0)), M.light_white, "tail_light"));   // the tail navigation light: at the top of the rudder, looking back

  // ===== D. flight controls: each surface behind a visible gap, turning about its own hinge line
  for (const [id, z0, z1, c0f] of [["aileron", AL[0] + 0.018, AL[1] - 0.006, ac0], ["wing_flaps", FL[0] + 0.016, FL[1] - 0.018, fc0]]) {
    const grp = part(id, [], { system: "controls", explode: id === "aileron" ? [-0.3, 0, 0.2] : [-0.35, -0.12, 0], parent: wing });
    for (const side of [1, -1]) { const S = side > 0 ? "_r" : "_l", piv = new THREE.Group(); piv.name = id + S; piv.userData = { hinge: "z", side };
      // the aileron turns about the middle of its rounded nose; the flap about a point under its nose, so it also moves back as it comes down
      const hp = (z) => { const c0 = c0f(z), r = nacaT(c0, AF.t); return id === "aileron" ? wingPt(z * side, c0 + r, 0) : wingPt(z * side, c0 + 0.02, -1, 0.045); }, a = hp(z0), b = hp(z1);
      const to = side > 0 ? hinge(grp, piv, a, b, "z") : hinge(grp, piv, b, a, "z");   // both pivots' axes point to the right, so +rotation.z lowers both trailing edges
      piv.add(named(to(foil(steps(z0, z1, id === "aileron" ? 4 : 2).map((z) => wingSt(z, side, { c0: c0f(z) })), { nose: true })), M.paint, id + S + "_mesh")); }
  }
  const yoke = (z) => merge([at(new THREE.TorusGeometry(0.11, 0.014, 8, 20, Math.PI), panelX - 0.2, PY - 0.04, z, 0, HP, Math.PI), at(cyl(0.016, 0.016, 0.22, 8), panelX - 0.1, PY - 0.04, z, 0, 0, HP)]);
  part("control_wheel", [[merge([yoke(-0.27), yoke(0.27)]), M.dark]], { system: "controls", internal: true, seen: true, explode: [-0.3, 0.2, 0] });
  const pedX = fwS.x - 0.17;
  part("rudder_pedals", [[merge([-0.36, -0.18, 0.18, 0.36].map((z) => at(box(0.05, 0.16, 0.09), pedX, 0.8, z, 0, 0, 0.5))), M.metal]], { system: "controls", internal: true, explode: [0.2, -0.2, 0] });
  part("flap_switch_indicator", [[at(box(0.02, 0.06, 0.03), panelX - 0.04, PB + 0.06, 0.08), M.metal]], { system: "controls", internal: true });
  part("trim_wheel_indicator", [[at(cyl(0.07, 0.07, 0.02, 20), panelX - 0.24, 0.88, 0, HP, 0, 0), M.dark]], { system: "controls", internal: true, explode: [0, 0.3, 0] });
  const bcZ = 3.85, bc = (s) => wingPt(bcZ * s, 0.66), ailC = (s) => tube([[panelX - 0.2, 0.95, 0.27 * s], [0.5, 1.82, 0.44 * s], wingPt(1.6 * s, 0.4), wingPt(3.2 * s, 0.45), bc(s)], 0.007, 40);
  const elvC = [[panelX - 0.2, 0.58, -0.05], [-1.0, 0.58, -0.05], [-3.4, 0.86, -0.05], [EH + 0.1, HTY, -0.05]], rudC = [[pedX, 0.72, 0.3], [0.5, 0.58, 0.12], [-3.0, 0.82, 0.08], [mx(RH0[0]) + 0.12, RH0[1], 0.04]];
  part("control_cable", [[merge([ailC(-1), ailC(1), tube(elvC, 0.007, 40), tube(rudC, 0.007, 40)]), sys("controls")]], { system: "controls", schematic: true, internal: true });
  part("pulley", [[merge([[0.5, 1.82, -0.44], [0.5, 1.82, 0.44], elvC[1], elvC[2], rudC[1]].map((p) => at(cyl(0.045, 0.045, 0.02, 14), ...p, HP, 0, 0))), M.metal]], { system: "controls", schematic: true, internal: true });
  part("bellcrank", [[merge([1, -1].map((s) => at(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 3), ...bc(s), 0, 0, 0))), M.metal]], { system: "controls", schematic: true, internal: true });
  part("turnbuckle", [[merge([wingPt(-2.4, 0.43), wingPt(2.4, 0.43), [-2.2, 0.72, -0.05], [-2.2, 0.73, 0.1]].map((p) => at(cyl(0.012, 0.012, 0.09, 8), ...p, 0, 0, HP))), M.tip]], { system: "controls", schematic: true, internal: true });

  // ===== E. landing gear: tubular main legs, an oleo nose strut, a fairing over each wheel
  const gearG = new THREE.Group(); gearG.name = "gear_group"; root.add(gearG);
  const RM = d("tire.main_diameter") / 2, WM = d("tire.main_width"), RN = d("tire.nose_diameter") / 2, WN = d("tire.nose_width"), NX = mx(d("gear.nose_x")), MX = NX - d("gear.wheelbase"), MZ = d("gear.track") / 2, LT = d("gear.main_leg_top");
  const wheel = (R, w) => lathe([[0, -0.3], [0.5, -0.3], [0.55, -0.38], [0.8, -0.5], [0.95, -0.4], [1, -0.18], [1, 0.18], [0.95, 0.4], [0.8, 0.5], [0.55, 0.38], [0.5, 0.3], [0, 0.3]].map(([r, h]) => [r * R, h * w]), 24, "z");
  part("main_gear_strut", [[merge([1, -1].map((s) => sweep([[mx(LT[0]), LT[2], LT[1] * s], [MX + 0.01, 0.5, (MZ - 0.55) * s], [MX, 0.33, (MZ - 0.2) * s], [MX, RM + 0.03, (MZ - 0.09) * s]], (k) => [lerp(0.075, 0.045, k), lerp(0.024, 0.02, k)], [1, 0, 0], 10))), M.paint]], { system: "gear", explode: [0, -0.35, 0], parent: gearG });
  part("main_wheel_tire", [[merge([1, -1].map((s) => wheel(RM, WM).translate(MX, RM, MZ * s))), M.rubber]], { system: "gear", explode: [0, -0.45, 0], parent: gearG });
  const NT = d("gear.nose_strut_top"), nTop = [mx(NT[0]), NT[1] + 0.05, 0], nAx = [NX, RN, 0], nMid = [lerp(nTop[0], nAx[0], 0.4), lerp(nTop[1], nAx[1], 0.4), 0], shown = d("gear.nose_strut_showing"), nDir = V(nAx[0] - nTop[0], nAx[1] - nTop[1], 0).normalize(), nLow = [nMid[0] + nDir.x * shown, nMid[1] + nDir.y * shown, 0];
  part("nose_gear_strut", [[merge([sweep([nTop, nMid], [0.034, 0.034], [0, 0, 1], 12), sweep([nMid, nLow], [0.021, 0.021], [0, 0, 1], 10), ...(detail ? [] : [sweep([[nMid[0] - 0.02, nMid[1] + 0.02, 0], [nMid[0] - 0.09, nMid[1] - 0.04, 0], [nLow[0] - 0.02, nLow[1] - 0.03, 0]], [0.012, 0.02], [0, 0, 1], 6)])]), M.metal]], { system: "gear", explode: [0.2, -0.35, 0], parent: gearG });
  part("nose_gear_fork", [[merge([sweep([nLow, [nLow[0] + nDir.x * 0.05, nLow[1] + nDir.y * 0.05, 0]], [0.03, 0.05], [0, 0, 1], 10), ...[-1, 1].map((s) => sweep([[nLow[0] + nDir.x * 0.04, nLow[1] + nDir.y * 0.04, 0.03 * s], [lerp(nLow[0], NX, 0.65), lerp(nLow[1], RN, 0.61), (WN / 2 + 0.018) * s], [NX, RN, (WN / 2 + 0.018) * s]], [0.022, 0.009], [1, 0, 0], 8))]), M.metal]], { system: "gear", explode: [0.2, -0.45, 0], parent: gearG });
  part("nose_wheel_tire", [[wheel(RN, WN).translate(NX, RN, 0), M.rubber]], { system: "gear", explode: [0.2, -0.55, 0], parent: gearG });
  part("steering_bungee", [[merge([-0.12, 0.12].map((z) => tube([[nTop[0] - 0.04, nTop[1] + 0.02, z], [pedX + 0.05, 0.72, z * 1.6]], 0.012, 6))), sys("gear")]], { system: "gear", internal: true, explode: [0.3, -0.2, 0], parent: gearG });
  part("shimmy_damper", [[at(cyl(0.016, 0.016, 0.18, 10), nMid[0] + 0.03, nMid[1] + 0.03, 0.07, 0, 0, Math.PI / 2.4), sys("gear")]], { system: "gear", explode: [0.4, -0.3, 0.1], parent: gearG });
  // (with the small parts of parts/gear.js the torque links and the nose wheel's fairing are shapes of their own, so the plain ones are left out here)
  // a fairing: a teardrop along x over the wheel (round nose, widest a third of the way back, a pointed tail a little higher), the tyre showing under it
  const pant = (x, z, L, H, W, b) => body(steps(0, 1, 13).map((t) => { const u = t ** 1.5, um = 0.36, k = u <= um ? Math.max(0.07, Math.sin((HP * u) / um) ** 0.7) : Math.max(0.05, Math.cos((HP * (u - um)) / (1 - um)) ** 0.85), c = 0.46 + 0.16 * (u - um);
    return sec(x + (0.4 - u) * L, (W / 2) * k, b + H * (c + (1 - 0.46) * k), b + H * (c - 0.46 * k), 2.6, 0.5); }), 16).translate(0, 0, z);
  part("wheel_fairing", [[merge([...[1, -1].map((s) => pant(MX, MZ * s, d("fairing.main_length"), d("fairing.main_height"), d("fairing.main_width"), d("fairing.main_bottom_h"))), ...(detail ? [] : [pant(NX, 0, d("fairing.nose_length"), d("fairing.nose_height"), d("fairing.nose_width"), d("fairing.nose_bottom_h"))])]), M.paint]], { system: "gear", explode: [0, -0.25, 0], parent: gearG });
  part("disc_brake", [[merge([1, -1].map((s) => merge([...(detail ? [] : [at(cyl(0.085, 0.085, 0.012, 16), MX, RM, (MZ - WM / 2 - 0.012) * s, HP, 0, 0)]), at(box(0.05, 0.07, 0.04), MX + 0.06, RM + 0.03, (MZ - WM / 2 - 0.015) * s)]))), M.tip]], { system: "gear", internal: true, explode: [0, -0.5, 0], parent: gearG });
  part("brake_master_cylinder", [[merge([-0.36, -0.18].map((z) => at(cyl(0.014, 0.014, 0.12, 8), pedX - 0.02, 0.88, z, 0, 0, 0.5))), sys("gear")]], { system: "gear", internal: true, explode: [0.2, -0.1, 0], parent: gearG });

  // ===== F. engine (inside the cowl; scaled up in the engine lab)
  const eng = part("engine_io360", [], { system: "engine", internal: true, explode: [0.9, 0, 0], pos: [EX, EY, 0] });
  part("crankcase", [[at(box(0.62, 0.3, 0.24), 0, 0, 0), M.metal]], { system: "engine", internal: true, schematic: true, parent: eng });
  const crank = part("crankshaft", [[merge([at(cyl(0.025, 0.025, d("engine.crank_length"), 10), 0, 0, 0, 0, 0, HP), ...[-0.2, -0.07, 0.07, 0.2].map((x, i) => at(box(0.03, 0.1, 0.05), x, 0.03 * (i % 2 ? 1 : -1), 0))]), sys("engine")]], { system: "engine", internal: true, schematic: true, parent: eng });
  crank.userData.spin = "x";
  const cam = part("camshaft", [[at(cyl(0.012, 0.012, 0.6, 8), 0, 0.1, 0, 0, 0, HP), sys("oil")]], { system: "engine", internal: true, schematic: true, parent: eng }); cam.userData.spin = "x";
  part("cylinder_assembly", [[merge(CYL.map(([x, s]) => merge([at(cyl(0.075, 0.075, 0.24, 16), x, 0, 0.27 * s, HP, 0, 0), ...[0, 1, 2, 3, 4].map((k) => at(cyl(0.088, 0.088, 0.008, 16), x, 0, (0.19 + k * 0.035) * s, HP, 0, 0))]))), M.metal]], { system: "engine", internal: true, schematic: true, parent: eng });
  part("piston_rings", CYL.map(([x, s], i) => [at(cyl(0.065, 0.065, 0.07, 16), x, 0, 0.21 * s, HP, 0, 0), sys("ignition"), "piston_" + (i + 1)]), { system: "engine", internal: true, schematic: true, parent: eng });
  part("connecting_rod", CYL.map(([x, s], i) => [at(box(0.02, 0.02, 0.17), x, 0, 0.1 * s), sys("engine"), "rod_" + (i + 1)]), { system: "engine", internal: true, schematic: true, parent: eng });
  part("valves", [[merge(CYL.flatMap(([x, s]) => [-0.03, 0.03].map((o) => at(cyl(0.006, 0.006, 0.08, 6), x + o, 0.03, 0.42 * s, HP, 0, 0)))), sys("induction")]], { system: "engine", internal: true, schematic: true, parent: eng });
  part("rocker_box_cover", [[merge(CYL.map(([x, s]) => at(box(0.12, 0.05, 0.08), x, 0.06, 0.43 * s))), M.dark]], { system: "engine", internal: true, parent: eng });
  part("intercylinder_baffle", [[merge([-0.135, 0.135].flatMap((x) => [1, -1].map((s) => at(box(0.012, 0.16, 0.2), x, 0.0, 0.28 * s)))), sys("induction")]], { system: "engine", internal: true, parent: eng });
  part("intake_pipe", [[merge(CYL.map(([x, s]) => tube([[x, -0.05, 0.36 * s], [x * 0.5, -0.2, 0.2 * s], [0, -0.26, 0.05 * s]], 0.016, 10))), sys("induction")]], { system: "induction", internal: true, parent: eng });
  part("accessory_housing", [[at(box(0.1, 0.24, 0.22), -0.36, 0, 0), M.metal]], { system: "engine", internal: true, parent: eng });
  part("tach_drive", [[at(cyl(0.015, 0.015, 0.05, 8), -0.425, 0.02, 0.06, 0, 0, HP), sys("instruments")]], { system: "engine", internal: true, parent: eng });

  // ===== G. oil
  part("oil_pump", [[at(box(0.05, 0.06, 0.06), -0.425, -0.08, 0), sys("oil")]], { system: "oil", internal: true, parent: eng });
  part("oil_sump_screen", [[at(box(0.4, 0.1, 0.2), 0.02, -0.21, 0), sys("oil")]], { system: "oil", internal: true, parent: eng });
  part("oil_filler_dipstick", [[at(cyl(0.012, 0.012, 0.2, 8), -0.28, 0.07, 0.1, -0.4, 0, 0.3), sys("oil")]], { system: "oil", internal: true, parent: eng });
  part("oil_filter", [[at(cyl(0.035, 0.035, 0.07, 12), -0.42, 0.07, -0.06, 0, 0, HP), sys("oil")]], { system: "oil", internal: true, parent: eng });
  part("oil_cooler", [[at(box(0.03, 0.14, 0.2), -0.43, 0.06, 0.28), sys("oil")]], { system: "oil", internal: true, parent: eng });
  part("oil_cooler_bypass_valve", [[at(cyl(0.015, 0.015, 0.05, 8), -0.4, 0.1, 0.2), sys("oil")]], { system: "oil", internal: true, parent: eng });

  // ===== H. fuel (tanks in the wings, lines to the engine). How far out the tank bay reaches and where the filler cap is: measured on Figure 1-1 of the NAV III manual (p. 1-3, seen from above)
  const tankG = (s) => foil(steps(0.64, 1.83, 2).map((z) => wingSt(z, s, { c0: 0.27, c1: 0.62, t: AF.t * 0.8 })), { n: 5 });
  part("fuel_tank", [[merge([tankG(1), tankG(-1)]), sys("fuel")]], { system: "fuel", internal: true, explode: [0, 0.5, 0] });
  part("fuel_filler_cap", [[merge([1, -1].map((s) => at(cyl(0.04, 0.04, 0.016, 14), ...wingPt(0.88 * s, 0.25, 1, 0.004)))), M.metal]], { system: "fuel", explode: [0, 0.6, 0] });
  const ventP = wingPt(-2.29, 0.46, -1);   // behind the top of the strut (IM section 7: near the wing strut; its place across is measured on Figure 1-1)
  part("fuel_vent_line", [[tube([[ventP[0], ventP[1] + 0.03, ventP[2]], [ventP[0] + 0.02, ventP[1] - 0.06, ventP[2]], [ventP[0] + 0.1, ventP[1] - 0.12, ventP[2]]], 0.008, 8), sys("fuel")]], { system: "fuel", explode: [0, 0.4, -0.2] });
  const strainer = [fwS.x + 0.07, 0.8, -0.2];
  part("fuel_sampler_drain", [[merge([...[1, -1].map((s) => at(cyl(0.012, 0.012, 0.03, 8), ...wingPt(0.9 * s, 0.45, -1, 0.012))), at(cyl(0.012, 0.012, 0.03, 8), strainer[0], sectionAt(FW - 0.07).bot - 0.012, -0.12)]), M.metal]], { system: "fuel", explode: [0, -0.3, 0] });
  const selector = [0.55, FLOOR + 0.03, 0], reservoir = [0.38, FLOOR - 0.06, 0], shutoff = [fwS.x - 0.12, FLOOR - 0.03, 0.06], auxPump = [fwS.x - 0.24, FLOOR - 0.06, 0.12];   // the order: reservoir, pump, shutoff valve, strainer (IM section 7, fuel system). The pump is 9.5 in aft of the firewall (NAV III manual, section 6, item 28-01-R); the valve between it and the firewall is an estimate (TODO-VERIFY)
  part("fuel_selector_valve", [[at(box(0.08, 0.03, 0.08), ...selector), sys("fuel")]], { system: "fuel", internal: true, explode: [0, 0.3, 0] });
  part("fuel_shutoff_valve", [[at(cyl(0.02, 0.02, 0.05, 10), ...shutoff), sys("fuel")]], { system: "fuel", internal: true });
  part("fuel_reservoir_tank", [[at(box(0.16, 0.07, 0.14), ...reservoir), sys("fuel")]], { system: "fuel", internal: true });
  part("fuel_strainer", [[at(cyl(0.03, 0.03, 0.08, 10), ...strainer), sys("fuel")]], { system: "fuel", internal: true });
  part("aux_fuel_pump", [[at(cyl(0.035, 0.035, 0.12, 12), ...auxPump, 0, 0, HP), sys("fuel")]], { system: "fuel", internal: true });
  part("engine_fuel_pump", [[at(box(0.05, 0.06, 0.06), -0.425, -0.08, -0.08), sys("fuel")]], { system: "fuel", internal: true, parent: eng });
  part("fuel_air_control_unit", [[at(box(0.1, 0.07, 0.1), 0.05, -0.27, 0), sys("fuel")]], { system: "fuel", internal: true, parent: eng });
  part("fuel_distribution_valve", [[at(cyl(0.025, 0.025, 0.04, 10), 0.0, 0.15, 0), sys("fuel")]], { system: "fuel", internal: true, parent: eng });
  part("fuel_injection_nozzle", [[merge(CYL.map(([x, s]) => at(cyl(0.008, 0.008, 0.03, 6), x - 0.04, 0.05, 0.36 * s))), sys("fuel")]], { system: "fuel", internal: true, parent: eng });
  // the fuel path (used by the fuel tour's flowing line): tanks -> selector -> reservoir -> auxiliary pump -> shutoff -> strainer -> engine pump -> FCU -> manifold -> nozzles
  const fuelPath = [wingPt(-1.4, 0.45), [0.5, 1.8, -0.46], selector, reservoir, auxPump, shutoff, strainer, [EX - 0.425, EY - 0.08, -0.08], [EX + 0.05, EY - 0.27, 0], [EX, EY + 0.15, 0]];
  const fuelPath2 = [wingPt(1.4, 0.45), [0.5, 1.8, 0.46], selector];   // the other tank meets it at the selector
  const fl = new THREE.Mesh(merge([tube(fuelPath, 0.011, 120), tube(fuelPath2, 0.011, 40)]), sys("fuel")); fl.name = "fuel_lines"; fl.userData.flowPath = fuelPath; parts.get("fuel_tank").add(fl);

  // ===== I. induction, exhaust, cowl: the nose bowl with its two cooling inlets and the induction inlet under the spinner
  const cowlX = [...[0, 25, 50, 70, 90].map((g) => CF + LIP * (1 - Math.cos(rad(g)))), 0.62, 0.68, 0.74, 0.81, 0.88, 0.95, 1.02, 1.09, 1.15, 1.21, 1.27, FW], CG = bodyGrid(cowlX);
  const CS = shellSoups(cowlX, CG, (xm, b) => (xm < CF + LIP ? "skin" : b === 0 ? "belly" : b === 1 ? "stripe" : "skin"), () => false, {}, "skin", "skin"), [gCowl, gCowlB, gCowlS] = solids([CS.skin, CS.belly, CS.stripe], 40);
  const faceX = mx(CF) + 0.004, cowlSeam = [];
  const inlet = (y, z, hy, hz) => { const T = [], n = 24, pt = (k) => { const a = (k / n) * 2 * Math.PI, c = Math.cos(a), q = Math.sin(a); return [faceX, y + Math.sign(q) * Math.abs(q) ** 0.6 * hy, z + Math.sign(c) * Math.abs(c) ** 0.6 * hz]; };
    for (let k = 0; k < n; k++) tri(T, [faceX, y, z], pt(k + 1), pt(k)); return solid(T, 30); };   // a rounded opening drawn on the nose bowl's face
  for (const s of [1, -1]) { const X = steps(CF + 0.07, FW - 0.01, 8), H = (x) => sectionAt(x).wy + 0.02; ribbon(cowlSeam, X.map((x) => skinP(x, H(x), s)), X.map((x) => skinN(x, H(x), s)), 0.01); }
  { const J = Array.from({ length: RING + 1 }, (_, j) => j % RING); ribbon(cowlSeam, J.map((j) => FG[0][j]), J.map((j) => gridN(0, j)), 0.012); }   // the joint between the cowl and the body, all the way round
  part("cowling_baffling", [[gCowl, M.paint], [gCowlB, M.stripe2, "cowl_belly"], [gCowlS, M.stripe, "cowl_stripe"],
    [merge([inlet(HUB + 0.012, 0.235, 0.05, 0.09), inlet(HUB + 0.012, -0.235, 0.05, 0.09), inlet(HUB - 0.24, 0, 0.032, 0.1), at(cyl(0.07, 0.07, 0.1, 14), mx(CF) + 0.05, HUB, 0, 0, 0, HP), solid(cowlSeam, 60)]), M.dark, "air_inlets"]], { system: "induction", explode: [0.5, 0.45, 0] });
  const chin = [mx(CF) - 0.07, HUB - 0.25, 0];
  part("induction_air_filter", [[at(box(0.03, 0.08, 0.2), ...chin), sys("induction")]], { system: "induction", internal: true });
  part("air_box", [[at(box(0.2, 0.12, 0.22), chin[0] - 0.14, chin[1] - 0.02, 0), sys("induction")]], { system: "induction", internal: true });
  part("alternate_air_door", [[at(box(0.02, 0.06, 0.08), chin[0] - 0.25, chin[1] - 0.02, 0.12), M.tip]], { system: "induction", internal: true });
  part("exhaust_riser", [[merge(CYL.map(([x, s]) => tube([[EX + x, EY - 0.05, 0.3 * s], [EX + x, EY - 0.25, 0.22 * s], [EX + x * 0.5, EY - 0.36, 0.12 * s]], 0.018, 10))), sys("ignition")]], { system: "induction", internal: true });
  part("muffler_heat_shroud", [[at(cyl(0.07, 0.07, 0.36, 14), EX - 0.02, EY - 0.41, 0, 0, 0, HP), M.metal]], { system: "induction", internal: true });
  const pipeX = EX - 0.2, pipeB = sectionAt(mx(pipeX)).bot;
  part("tailpipe", [[sweep([[pipeX + 0.08, pipeB + 0.16, 0.19], [pipeX, pipeB + 0.02, 0.19], [pipeX - 0.05, pipeB - 0.1, 0.19]], [0.028, 0.028], [0, 0, 1], 10, false), M.exhaust]], { system: "induction", explode: [0.2, -0.2, 0.1] });

  // ===== J. ignition and start
  part("magnetos", [[merge([-0.08, 0.08].map((z) => at(cyl(0.035, 0.035, 0.07, 12), -0.425, 0.1, z, 0, 0, HP))), sys("ignition")]], { system: "ignition", internal: true, parent: eng });
  part("ignition_harness", [[merge(CYL.map(([x, s]) => tube([[-0.42, 0.12, 0.05 * s], [x, 0.16, 0.2 * s], [x, 0.06, 0.38 * s]], 0.006, 12))), sys("ignition")]], { system: "ignition", internal: true, parent: eng });
  part("spark_plug", [[merge(CYL.flatMap(([x, s]) => [0.04, -0.04].map((o) => at(cyl(0.008, 0.008, 0.04, 6), x, o, 0.4 * s, HP, 0, 0)))), M.metal]], { system: "ignition", internal: true, parent: eng });
  part("ignition_switch", [[at(cyl(0.02, 0.02, 0.02, 12), panelX - 0.05, PB + 0.04, -0.37, 0, 0, HP), M.metal]], { system: "ignition", internal: true });
  part("starter_motor", [[at(cyl(0.045, 0.045, 0.16, 12), 0.3, -0.13, 0.08, 0, 0, HP), sys("electrical")]], { system: "ignition", internal: true, parent: eng });

  // ===== K. propeller: two twisted blades on the hub, the spinner over it
  const PR = d("prop.diameter") / 2, prop = part("propeller", [], { system: "prop", explode: [0.9, 0, 0], pos: [mx(d("prop.plane_x")), HUB, 0] });
  const bladeSt = (r) => { const k = r / PR, c = d("prop.blade_chord_max") * tab([[0.1, 0.6], [0.25, 0.86], [0.45, 1], [0.7, 0.9], [0.9, 0.62], [1, 0.3]], k), b = rad(tab([[0.1, d("prop.pitch_root_deg")], [0.3, 34], [0.5, 25], [0.75, 18], [1, d("prop.pitch_tip_deg")]], k)), sn = Math.sin(b), cs = Math.cos(b);
    return { p: [sn * c * 0.4, r, cs * c * 0.4], c, u: [-sn, 0, -cs], v: [cs, 0, -sn], t: tab([[0.1, 0.34], [0.3, 0.16], [0.6, 0.085], [1, 0.06]], k), m: 0.03 }; };
  // at rest the blades lie 20 degrees off level: the propeller then shows in the plan view as a long sliver across the nose (the app's 2D
  // drawing gives that sliver its tap pads) and still shows in the side view
  const REST = rad(70), two = (g) => merge([g.clone().rotateX(REST), g.clone().rotateX(REST + Math.PI)]), TIP = 0.07;
  prop.add(named(two(foil([0.1, 0.16, 0.25, 0.36, 0.5, 0.64, 0.78, PR - TIP].map(bladeSt), { n: 6, capB: false })), M.prop, "propeller_blades"), named(two(foil([PR - TIP, PR - 0.03, PR - 0.006].map(bladeSt), { n: 6, capA: false })), M.tip, "propeller_tips"),
    named(at(cyl(0.05, 0.05, 0.07, 12), 0.01, 0, 0, 0, 0, HP), M.metal, "propeller_hub")); prop.userData.spin = "x";   // the hub stays inside the spinner; the crankshaft reaches the spinner's back plate (its mesh stays centred on the engine: the app's lab reads the throws from it)
  const SL = d("spinner.length"), SR = d("spinner.base_diameter") / 2, sBase = d("prop.plane_x") - SL;   // the back plate's place ahead of the blades' plane (negative: behind it)
  part("spinner", [[lathe([[0, sBase], [SR, sBase], [SR, sBase + 0.02], ...steps(0, 1, 9).slice(1).map((u) => [SR * (1 - u ** 1.5) ** 0.75, sBase + 0.02 + (SL - 0.02) * u])], 24, "x"), M.paint]], { system: "prop", explode: [0.7, 0, 0], parent: prop });

  // ===== L. electrical
  part("battery", [[at(box(0.18, 0.16, 0.12), fwS.x + 0.11, EY - 0.04, -0.3), sys("electrical")]], { system: "electrical", internal: true, explode: [0.3, 0.4, 0.2] });
  part("alternator_belt", [[merge([at(cyl(0.05, 0.05, 0.08, 14), 0.37, -0.06, -0.14, 0, 0, HP), at(new THREE.TorusGeometry(0.09, 0.008, 6, 20), 0.42, 0.02, -0.08, 0, HP, 0)]), sys("electrical")]], { system: "electrical", internal: true, parent: eng });
  part("alternator_control_unit", [[at(box(0.04, 0.08, 0.1), fwS.x + 0.04, EY - 0.1, -0.3), sys("electrical")]], { system: "electrical", internal: true });
  part("power_distribution_jbox", [[at(box(0.06, 0.16, 0.16), fwS.x + 0.05, EY - 0.26, 0.3), sys("electrical")]], { system: "electrical", internal: true });
  part("master_avionics_switches", [[at(box(0.02, 0.05, 0.07), panelX - 0.04, PB + 0.04, -0.29), M.tip]], { system: "electrical", internal: true });
  { const X = FW - 0.2, H = 0.98, p = skinP(X, H, -1), n = skinN(X, H, -1), q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), V(...n)), g = box(0.09, 0.08, 0.008).applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q)).translate(p[0] + n[0] * 0.003, p[1] + n[1] * 0.003, p[2] + n[2] * 0.003);
    part("external_power_receptacle", [[g, M.dark]], { system: "electrical", explode: [0, 0, -0.3] }); }

  // ===== M. instruments and safety: the pitot tube under the left wing, the static port on the left side of the body
  const PZ = -d("pitot.station_y"), pa = wingPt(PZ, 0.22, -1), pb = [pa[0] + 0.02, pa[1] - d("pitot.drop"), PZ], sp = skinP(FW + 0.14, 1.02, -1), sn = skinN(FW + 0.14, 1.02, -1);
  part("pitot_static", [[merge([sweep([[pa[0], pa[1] + 0.02, PZ], pb], [0.03, 0.009], [1, 0, 0], 8), sweep([[pb[0] - 0.04, pb[1], PZ], [pb[0] + d("pitot.length"), pb[1], PZ]], (k) => [lerp(0.012, 0.008, k), lerp(0.012, 0.008, k)], [0, 1, 0], 8),
    cyl(0.02, 0.02, 0.006, 12).applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(...sn)))).translate(sp[0], sp[1], sp[2])]), M.metal]], { system: "instruments", explode: [0, -0.3, -0.2] });
  part("elt", [[at(box(0.18, 0.1, 0.1), -2.2, 1.0, 0), M.tip]], { system: "instruments", internal: true, explode: [0, 0.4, 0] });

  // stall-warning inlet (the brief's alternate parts list) stays a mesh of the wing skin, not a numbered part
  wing.add(named(at(box(0.012, 0.02, 0.06), ...wingPt(-1.6, 0.004, -1, 0.002)), M.dark, "stall_warning_inlet"));

  // the small parts, each on the part that carries it (site/v2/viewer/parts/)
  const twins = [];
  if (detail) addDetails({ part, parts, root, M, sys, twins, wing, tail, gearG, eng, prop, FL, AL, fc0, ac0, TIPZ, ST, SB, FLOOR, panelX, PB, PT, PW, PY, HTY, HTS, HLE, HTE, HTIP, EH, HORN, EIN, TT, TC, htSt, FB, FT, FTOP, RH0, RH1, RT0, RT1, RBOT, finLE, hingeX, rudTE, vSt, beaconX, pedX, fwS, EX, EY, RM, WM, RN, WN, NX, MX, MZ, LT, nTop, nAx, nMid, nLow, nDir, SFX, SFY, SW, CT, LEAN, backH, headH });

  // tag systems, record every part
  const cat = {}; for (const [id, g] of parts) { cat[id] = g; g.traverse((o) => { if (o.isMesh) o.userData.part = id; }); }
  for (const [g, t] of twins) t.traverse((o) => { if (o.isMesh) o.userData.part = g.userData.part_id; });
  return { root, parts: cat, twins, materials: M, groups: { wing, tail, gear: gearG, engine: eng, prop }, sys: GROUP_SYS };
}

// ---- the small parts (site/v2/viewer/parts/*.js). Their geometry is written in the aircraft's own axes and metres, wherever they are mounted
function addDetails(A) {
  const { part, parts, root, twins } = A, find = (n) => root.getObjectByName(n), G = (p) => (typeof p === "string" ? parts.get(p) || find(p) : p);
  root.updateMatrixWorld(true);
  const toFrame = (o) => { const inv = o.matrixWorld.clone().invert(); return (g) => g.applyMatrix4(inv); };
  const put = (g, meshes, to) => { for (const [geo, mat, name] of meshes) { if (!geo) continue; const me = new THREE.Mesh(to(geo), g.userData.internal && mat === A.M.plate ? A.M.pale : mat); me.name = name || g.name + "_mesh"; me.castShadow = !g.userData.internal; g.add(me); } g.updateMatrixWorld(true); return g; };
  // a new part mounted on `on` (a part id, or the name of a group such as the pivot "aileron_r"). always: big enough to be drawn in every view
  const detail = (id, on, meshes, o = {}) => { const host = G(on); if (!host) throw new Error(`parts: ${id} is mounted on ${on}, which is not there`);
    const g = part(id, [], { ...o, parent: host }); g.userData.detail = !o.always; g.updateMatrixWorld(true); return put(g, meshes, toFrame(g)); };
  // the same part on both sides of a moving surface: `ons` = [right, left] pivots, mk(side) its meshes on that side (1 right, -1 left). One part, two nodes: the left one follows the right one
  const pair = (id, ons, mk, o = {}) => { const g = detail(id, ons[0], mk(1), o), t = new THREE.Group(); t.name = id + "_l"; t.userData = { ...g.userData, twin: true }; G(ons[1]).add(t); t.updateMatrixWorld(true); put(t, mk(-1), toFrame(t)); twins.push([g, t]); return g; };
  // a shape the model already has (a mesh of the part `from`) becomes a part of its own, in the same place
  const adopt = (id, from, names, o = {}) => { const host = G(from), g = part(id, [], { ...o, parent: host }); g.userData.detail = !o.always;
    for (const n of names) { const me = host.getObjectByName(n); if (!me) throw new Error(`parts: ${id}: no mesh ${n} in ${from}`); g.add(me); } g.updateMatrixWorld(true); return g; };
  // a shape drawn with +Y out of the skin and +X forward, set on the body's side (X, H from the data file's frame, side 1 right, -1 left) or on the wing (z signed, chord fraction u, s 1 upper, -1 lower)
  const frame = (n, x) => { const y = V(...n).normalize(), z = new THREE.Vector3().crossVectors(V(...x), y).normalize(), x1 = new THREE.Vector3().crossVectors(y, z); return new THREE.Matrix4().makeBasis(x1, y, z); };
  const onBody = (g, X, H, side, lift = 0) => { const p = skinP(X, H, side), n = skinN(X, H, side); return g.clone().applyMatrix4(frame(n, [1, 0, 0]).setPosition(p[0] + n[0] * lift, p[1] + n[1] * lift, p[2] + n[2] * lift)); };
  const onWing = (g, z, u, s, lift = 0) => { const a = wingPt(z, Math.max(0.001, u - 0.02), s), b = wingPt(z, u + 0.02, s), t = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], p = wingPt(z, u, s), n = new THREE.Vector3().crossVectors(V(0, 0, 1), V(...t)).normalize(); if (n.y * s < 0) n.negate();
    return g.clone().applyMatrix4(frame([n.x, n.y, n.z], t).setPosition(p[0] + n.x * lift, p[1] + n.y * lift, p[2] + n.z * lift)); };
  // a better shape for a part the model drew as a plain body: geo in the aircraft's axes, put on the mesh that is there (same mesh, name, material and origin: what turns or slides keeps its centre)
  const redraw = (id, geo, name = id + "_mesh") => { const host = G(id), me = host && host.children.find((o) => o.isMesh && o.name === name); if (!me) throw new Error(`parts: redraw ${id}: no mesh ${name}`); me.updateMatrixWorld(true); me.geometry.dispose(); me.geometry = toFrame(me)(geo); me.userData.redrawn = true; return me; };
  const both = (f) => merge([f(1), f(-1)]), under = (o, g) => { for (let q = o; q; q = q.parent) if (q.userData.part_id) return q === g; return false; };   // o is a shape of g itself, not of a part mounted on g
  const K = { ...A, THREE, V, HP, rad, lerp, clamp, steps, tab, solid, solids, sec, body, sweep, lathe, foil, ribbon, ringSoup, outward, box, pad, cyl, ball, tube, at, merge, seamBox, wingAt, wingSt, wingPt, skinP, skinN, sectionAt, halfAt, mx, HUB, FW, TAILX, ZR, ZT, ZE, AF, DOOR, SILL, RSW, RWX, WS0, WS1, TOP, BOT, nacaT, nacaC, CYL, find, detail, pair, adopt, redraw, onBody, onWing, both };
  for (const f of DETAILS) f(K);
  // where to look at a part and how big one piece of it is: [x, y, z, diagonal] of one of its pieces (a part may be several alike along the wing), on the right side when it has one
  root.updateMatrixWorld(true);
  for (const g of parts.values()) { if (g.userData.detail === undefined) continue; let T = []; const v = V(0, 0, 0);
    g.traverse((o) => { if (!o.isMesh || !under(o, g)) return; const P = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : P.count; for (let i = 0; i < n; i += 3) { const b = new THREE.Box3(); for (let k = 0; k < 3; k++) b.expandByPoint(v.fromBufferAttribute(P, ix ? ix.getX(i + k) : i + k).applyMatrix4(o.matrixWorld)); T.push(b); } });
    for (const [ax, gap] of [["z", 0.1], ["x", 0.15], ["y", 0.15]]) { T.sort((a, b) => a.min[ax] - b.min[ax]); const C = []; let end = -Infinity; for (const b of T) { if (b.min[ax] > end + gap) C.push([]); C[C.length - 1].push(b); end = Math.max(end, b.max[ax]); } const R = ax === "z" && C.length > 1 ? C.filter((c) => c[0].max.z > 0) : C; T = R[(R.length / 2) | 0] || T; }
    const b = new THREE.Box3(); T.forEach((q) => b.union(q)); const c = b.getCenter(V(0, 0, 0)); g.userData.focus = [c.x, c.y, c.z, b.getSize(V(0, 0, 0)).length()]; }
}
