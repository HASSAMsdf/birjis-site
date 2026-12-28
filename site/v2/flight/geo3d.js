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

