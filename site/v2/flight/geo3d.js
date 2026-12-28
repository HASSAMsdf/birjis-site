// Geometry helpers of the 3D cockpit (cockpit3d.js, cabin3d.js, parts3d.js, nose3d.js): a small triangle builder with colours and
// uv, three's primitives painted per vertex, and the 4x4 matrices. Pure three.js: no DOM, no numbers about the aircraft.
import * as THREE from "three";

export const D2R = Math.PI / 180;
export const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
export const num = (x, d = 0) => (typeof x === "number" && Number.isFinite(x) ? x : d);
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// ---------------------------------------------------------------------------------------------------- geometry builder
// Non-indexed triangles with flat normals from the winding; colour (linear) and uv optional. Polygons are triangulated in
// their own plane, and every triangle is wound to agree with the polygon's normal (so DoubleSide lighting is right).
export class GB {
  constructor({ uv = false, color = true } = {}) { this.P = []; this.N = []; this.C = color ? [] : null; this.U = uv ? [] : null; }
  tri(a, b, c, col, ua, ub, uc) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(n[0], n[1], n[2]);
    if (l < 1e-14) return;
    for (const p of [a, b, c]) { this.P.push(p[0], p[1], p[2]); this.N.push(n[0] / l, n[1] / l, n[2] / l); }
    if (this.C) { const k = col || [1, 1, 1]; for (let i = 0; i < 3; i++) this.C.push(k[0], k[1], k[2]); }
    if (this.U) this.U.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
  }
  quad(a, b, c, d, col, uv) { const u = uv || [[0, 0], [0, 0], [0, 0], [0, 0]]; this.tri(a, b, c, col, u[0], u[1], u[2]); this.tri(a, c, d, col, u[0], u[2], u[3]); }
  poly(pts, col, uvs) {
    const n = [0, 0, 0];
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); }
    const ax = Math.abs(n[0]) >= Math.abs(n[1]) && Math.abs(n[0]) >= Math.abs(n[2]) ? 0 : Math.abs(n[1]) >= Math.abs(n[2]) ? 1 : 2;
    const [i0, i1] = ax === 0 ? [1, 2] : ax === 1 ? [2, 0] : [0, 1];
    const tris = THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(p[i0], p[i1])), []);
    for (const [i, j, k] of tris) {
      const a = pts[i], b = pts[j], c = pts[k];
      const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const d = (e1[1] * e2[2] - e1[2] * e2[1]) * n[0] + (e1[2] * e2[0] - e1[0] * e2[2]) * n[1] + (e1[0] * e2[1] - e1[1] * e2[0]) * n[2];
      const uv = (q) => (uvs ? uvs[q] : [0, 0]);
      if (d >= 0) this.tri(a, b, c, col, uv(i), uv(j), uv(k)); else this.tri(a, c, b, col, uv(i), uv(k), uv(j));
    }
  }
  // a box: centre, size, colour, optional orientation (3 unit axes)
  box(c, sz, col, ax = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) {
    const P = (sx, sy, sz2) => [0, 1, 2].map((i) => c[i] + ax[0][i] * sx * sz[0] / 2 + ax[1][i] * sy * sz[1] / 2 + ax[2][i] * sz2 * sz[2] / 2);
    const f = [[[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]],
      [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]];
    for (const q of f) this.quad(...q.map((v) => P(...v)), col);
  }
  // a square beam from a to b
  beam(a, b, t, col) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), z = d.map((x) => x / L);
    let x = Math.abs(z[1]) < 0.9 ? [z[2], 0, -z[0]] : [1, 0, 0]; const lx = Math.hypot(...x); x = x.map((q) => q / lx);
    const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    this.box([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [t, t, L], col, [x, y, z]);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.N, 3));
    if (this.C) g.setAttribute("color", new THREE.Float32BufferAttribute(this.C, 3));
    if (this.U) g.setAttribute("uv", new THREE.Float32BufferAttribute(this.U, 2));
    return g;
  }
}

// three's primitives as non-indexed, no uv, with a colour attribute painted by a function of (triangle centroid, normal)
export function prim(g, paint) {
  const n = g.toNonIndexed(); g.dispose(); n.deleteAttribute("uv");
  const p = n.attributes.position, nr = n.attributes.normal, col = new Float32Array(p.count * 3);
  for (let t = 0; t < p.count; t += 3) {
    const c = [0, 1, 2].map((i) => (p.getComponent(t, i) + p.getComponent(t + 1, i) + p.getComponent(t + 2, i)) / 3);
    const nn = [0, 1, 2].map((i) => (nr.getComponent(t, i) + nr.getComponent(t + 1, i) + nr.getComponent(t + 2, i)) / 3);
    const k = paint ? paint(c, nn, t / 3) : 1, kk = Array.isArray(k) ? k : [k, k, k];
    for (let i = 0; i < 3; i++) col.set(kk, (t + i) * 3);
  }
  n.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return n;
}
// matrices
export const M = () => new THREE.Matrix4();
export const T = (x, y, z) => M().makeTranslation(x, y, z);
export const S = (x, y, z) => M().makeScale(Math.max(x, 1e-6), Math.max(y, 1e-6), Math.max(z, 1e-6));
export const RX = (a) => M().makeRotationX(a);
export const RZ = (a) => M().makeRotationZ(a);
export const mul = (...ms) => ms.reduce((a, b) => a.multiply(b), M());
export const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
export const basisM = (f) => { const m = M().makeBasis(new THREE.Vector3(...f.right), new THREE.Vector3(...f.up), new THREE.Vector3(...f.n)); m.setPosition(f.p[0], f.p[1], f.p[2]); return m; };


// ---------------------------------------------------------------------------------------------------- smooth shapes
// Outlines in the x-y plane (counter-clockwise seen from +z): a polygon with rounded corners, and an outline moved inwards by `d`.
export function roundPoly(pts, r, seg = 4) {
  const out = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], rr = Array.isArray(r) ? r[i] : r;
    const u = [a[0] - p[0], a[1] - p[1]], w = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u), lw = Math.hypot(...w);
    const half = Math.acos(clamp((u[0] * w[0] + u[1] * w[1]) / (lu * lw), -1, 1)) / 2, t = Math.min(rr / Math.tan(half), lu * 0.5, lw * 0.5), rad = t * Math.tan(half);
    if (rad < 1e-9) { out.push([p[0], p[1]]); continue; }
    const bis = [u[0] / lu + w[0] / lw, u[1] / lu + w[1] / lw], lb = Math.hypot(...bis) || 1, d = rad / Math.sin(half), c = [p[0] + (bis[0] / lb) * d, p[1] + (bis[1] / lb) * d];
    const p0 = [p[0] + (u[0] / lu) * t, p[1] + (u[1] / lu) * t], p1 = [p[0] + (w[0] / lw) * t, p[1] + (w[1] / lw) * t];
    const a0 = Math.atan2(p0[1] - c[1], p0[0] - c[0]); let da = Math.atan2(p1[1] - c[1], p1[0] - c[0]) - a0; while (da < 0) da += 2 * Math.PI; if (da > Math.PI) da -= 2 * Math.PI;
    for (let j = 0; j <= seg; j++) { const q = a0 + (da * j) / seg; out.push([c[0] + Math.cos(q) * rad, c[1] + Math.sin(q) * rad]); }
  }
  return out;
}
export function inset(pts, d) {
  const n = pts.length;
  return pts.map((p, i) => {
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], e = [p[0] - a[0], p[1] - a[1]], f = [b[0] - p[0], b[1] - p[1]], le = Math.hypot(...e) || 1, lf = Math.hypot(...f) || 1;
    const m = [-(e[1] / le + f[1] / lf), e[0] / le + f[0] / lf], lm = Math.hypot(...m) || 1, k = d / Math.max(0.5, lm / 2);
    return [p[0] + (m[0] / lm) * k, p[1] + (m[1] / lm) * k];
  });
}
// an outline that keeps its rounded corners when it is moved inwards: a function of the distance, always the same number of points (SB.layers)
export const softPoly = (pts, r, seg = 4) => (d) => roundPoly(inset(pts, d), pts.map((_, i) => { const x = Array.isArray(r) ? r[i] : r; return Math.max(x - d, x * 0.25); }), seg);
// A builder for curved shapes beside GB's flat ones: every surface is a grid of points whose normals are averaged over the grid, so
// it is soft inside one surface and has a hard edge against the next. The windings face outwards (the parts are drawn one-sided).
//   grid(rows, col)      rows: rings of points; ring after ring along the surface, counter-clockwise seen from the end it goes to
//   lathe(profile, col)  a profile [[radius, z], ...] turned about z; o.ripple = (j) → factor of the radius (knurls and ribs)
//   tube(path, col)      a round or squarish section { p, a, b, e } carried along a smooth curve through the stations
//   layers(outline, zs)  an outline (its points, or softPoly) raised along z: [{ z, in }] (in = how far inwards), closed at both ends
//   at(matrix, fn)       what fn builds, moved by the matrix
// col: [r, g, b] or (ring, j, point) → [r, g, b]
export class SB extends GB {
  constructor(o) { super(o); }
  grid(rows, col, { wrap = true, uv = null } = {}) {
    const m = rows.length, n = rows[0].length, last = wrap ? n : n - 1, N = rows.map((r) => r.map(() => [0, 0, 0])), tris = [];
    const add = (a, b, c) => {
      const A = rows[a[0]][a[1]], B = rows[b[0]][b[1]], C = rows[c[0]][c[1]], e = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], f = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      const x = e[1] * f[2] - e[2] * f[1], y = e[2] * f[0] - e[0] * f[2], z = e[0] * f[1] - e[1] * f[0]; if (Math.hypot(x, y, z) < 1e-16) return;
      for (const q of [a, b, c]) { const k = N[q[0]][q[1]]; k[0] += x; k[1] += y; k[2] += z; } tris.push([a, b, c]);
    };
    for (let i = 0; i < m - 1; i++) for (let j = 0; j < last; j++) { const k = (j + 1) % n; add([i, j], [i, k], [i + 1, k]); add([i, j], [i + 1, k], [i + 1, j]); }
    rows.forEach((r, i) => {   // a ring drawn together into one point: one normal
      if (!r.every((p) => Math.abs(p[0] - r[0][0]) + Math.abs(p[1] - r[0][1]) + Math.abs(p[2] - r[0][2]) < 1e-9)) return;
      const t = N[i].reduce((q, v) => [q[0] + v[0], q[1] + v[1], q[2] + v[2]], [0, 0, 0]); N[i] = N[i].map(() => t);
    });
    for (const t of tris) for (const [i, j] of t) {
      const p = rows[i][j], v = N[i][j], l = Math.hypot(...v) || 1; this.P.push(p[0], p[1], p[2]); this.N.push(v[0] / l, v[1] / l, v[2] / l);
      if (this.C) { const k = typeof col === "function" ? col(i, j, p) : col || [1, 1, 1]; this.C.push(k[0], k[1], k[2]); }
      if (this.U) { const q = uv ? uv(p, i, j) : [0, 0]; this.U.push(q[0], q[1]); }
    }
    return this;
  }
  lathe(profile, col, { seg = 24, crease = 35, ripple = null, uv = null } = {}) {
    const ring = ([r, z], i) => Array.from({ length: seg }, (_, j) => { const a = (2 * Math.PI * j) / seg, k = ripple ? ripple(j, i) : 1; return [Math.cos(a) * r * k, Math.sin(a) * r * k, z]; });
    const dir = (i) => Math.atan2(profile[i + 1][1] - profile[i][1], profile[i + 1][0] - profile[i][0]);
    let i0 = 0;   // a new surface where the profile turns by more than `crease` degrees
    for (let i = 1; i < profile.length; i++) {
      let turn = i < profile.length - 1 ? Math.abs(dir(i) - dir(i - 1)) : 999; if (turn > Math.PI && turn < 999) turn = 2 * Math.PI - turn;
      if (turn <= crease * D2R) continue;
      const from = i0; this.grid(profile.slice(i0, i + 1).map((p, k) => ring(p, from + k)), typeof col === "function" ? (a, j, p) => col(from + a, j, p) : col, { uv }); i0 = i;
    }
    return this;
  }
  tube(path, col, { seg = 12, steps = 6, up = [0, 0, 1], caps = [true, true] } = {}) {
    const n = path.length, cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), st = [];
    const val = (k, i, t) => { const q = (x) => path[clamp(x, 0, n - 1)], f = (x) => (k < 3 ? q(x).p[k] : k === 3 ? q(x).a : k === 4 ? q(x).b ?? q(x).a : q(x).e ?? 2); return cr(f(i - 1), f(i), f(i + 1), f(i + 2), t); };
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < steps + (i === n - 2 ? 1 : 0); j++) st.push([0, 1, 2, 3, 4, 5].map((k) => val(k, i, j / steps)));
    const rows = st.map((q, i) => {
      const a = st[Math.max(0, i - 1)], b = st[Math.min(st.length - 1, i + 1)], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], lt = Math.hypot(...t) || 1; for (const k of [0, 1, 2]) t[k] /= lt;
      const d = up[0] * t[0] + up[1] * t[1] + up[2] * t[2], y = [up[0] - d * t[0], up[1] - d * t[1], up[2] - d * t[2]], ly = Math.hypot(...y) || 1; for (const k of [0, 1, 2]) y[k] /= ly;
      const x = [y[1] * t[2] - y[2] * t[1], y[2] * t[0] - y[0] * t[2], y[0] * t[1] - y[1] * t[0]], e = 2 / q[5];
      return Array.from({ length: seg }, (_, j) => { const w = (2 * Math.PI * j) / seg, c = Math.cos(w), s = Math.sin(w), u = q[3] * Math.sign(c) * Math.abs(c) ** e, v = q[4] * Math.sign(s) * Math.abs(s) ** e; return [0, 1, 2].map((k) => q[k] + x[k] * u + y[k] * v); });
    });
    const pole = (r) => { const c = [0, 1, 2].map((k) => r.reduce((a, p) => a + p[k], 0) / r.length); return r.map(() => c); }, last = rows.length - 1, C = typeof col === "function" ? col : () => col;
    this.grid(rows, C);
    if (caps[0]) this.grid([pole(rows[0]), rows[0]], (i, j, p) => C(0, j, p)); if (caps[1]) this.grid([rows[last], pole(rows[last])], (i, j, p) => C(last, j, p));
    return this;
  }
  layers(outline, zs, col, { uv = null, caps = [true, true] } = {}) {
    const at = typeof outline === "function" ? outline : (d) => inset(outline, d), o = at(0), c = o.reduce((a, p) => [a[0] + p[0] / o.length, a[1] + p[1] / o.length], [0, 0]);
    const rows = zs.map((l) => at(l.in || 0).map((p) => [p[0], p[1], l.z]));
    const C = typeof col === "function" ? col : () => col, n = zs.length - 1, mid = (z) => o.map(() => [c[0], c[1], z]);
    if (caps[0]) this.grid([mid(zs[0].z), rows[0]], (i, j, p) => C(0, j, p), { uv }); if (caps[1]) this.grid([rows[n], mid(zs[n].z)], (i, j, p) => C(n, j, p), { uv });   // the flat ends
    return this.grid(rows, C, { uv });
  }
  // a box with rounded edges (radius r) around the origin
  rbox(sx, sy, sz, r, col, seg = 2, o = {}) {
    const q = roundPoly([[sx / 2, -sy / 2], [sx / 2, sy / 2], [-sx / 2, sy / 2], [-sx / 2, -sy / 2]], r, seg), zs = [], n = Math.max(1, seg);
    for (let i = 0; i <= n; i++) { const a = (Math.PI / 2) * (i / n); zs.push({ z: -sz / 2 + r * (1 - Math.sin(a)), in: r * (1 - Math.cos(a)) }); }
    zs.reverse(); const up = zs.map((l) => ({ z: -l.z, in: l.in })).reverse(); return this.layers(q, [...zs, ...up], col, o);
  }
  at(m, fn) {
    const i0 = this.P.length; fn(this); const p = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m);
    for (let i = i0; i < this.P.length; i += 3) { p.fromArray(this.P, i).applyMatrix4(m).toArray(this.P, i); p.fromArray(this.N, i).applyMatrix3(nm).normalize().toArray(this.N, i); }
    return this;
  }
}
// the matrix that carries a unit shape along z (0..1) from point a to point b, sx × sy across it (up: which way its y looks)
export function linkM(a, b, sx, sy = sx, up = [0, 1, 0]) {
  const z = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = z.length() || 1e-6, u = new THREE.Vector3(...up); z.divideScalar(l);
  const x = new THREE.Vector3().crossVectors(u, z); if (x.lengthSq() < 1e-8) x.set(1, 0, 0); x.normalize(); const y = new THREE.Vector3().crossVectors(z, x), m = M().makeBasis(x.multiplyScalar(sx), y.multiplyScalar(sy), z.multiplyScalar(l));
  m.setPosition(a[0], a[1], a[2]); return m;
}
