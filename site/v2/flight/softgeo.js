// A builder for the soft shapes of the cabin (cabin3d.js): padded rolls, cushions, frames, straps. One indexed geometry with averaged
// normals, a colour and a `surf` (how the surface looks: mats3d.js SURF) per vertex, so everything is one draw call. Pure three.js.
//   const g = new Soft(k)                k: 1, or less for fewer segments (g.n(12) → the count to use)
//   g.paint("#rrggbb", surf)             the colour and the surface of what follows
//   g.rows(rows, { wrap, from, to, tint })  rows of points; normals point away from `from`, or towards `to`; tint(p, i, j) → a factor
//   g.pill(c, half, { e, ax, warp })     a cushion: a box whose edges are as round as e says (0.1 hard … 1 an ellipsoid)
//   g.tube(path, [a, b], { up, seg })    an oval section (a across, b along up) carried along a line of points, its ends closed
//   g.lathe(c, d, prof)                  a turned shape: a vent, a knob
//   g.disc(c, r, n), g.poly(points, to)  flat pieces
import * as THREE from "three";
import { lin } from "./geo3d.js";

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const pw = (x, e) => Math.sign(x) * Math.abs(x) ** e;
const AX = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
export const range = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n, i));

export class Soft {
  constructor(k = 1) { this.k = k; this.P = []; this.N = []; this.C = []; this.S = []; this.I = []; this.c = [1, 1, 1]; this.s = [1, 0, 0, 0]; }
  n(x) { return Math.max(3, Math.round(x * this.k)); }
  paint(hex, surf) { this.c = lin(hex); if (surf) this.s = surf; return this; }
  rows(rows, { wrap = false, from = null, to = null, tint = null, sign = 0 } = {}) {
    const m = rows.length, n = rows[0].length, base = this.P.length / 3, N = new Float64Array(m * n * 3), tris = [];
    const add = (a, b, c) => {
      const A = rows[(a / n) | 0][a % n], v = cross(sub(rows[(b / n) | 0][b % n], A), sub(rows[(c / n) | 0][c % n], A)); if (Math.hypot(...v) < 1e-13) return;
      for (const q of [a, b, c]) for (let k = 0; k < 3; k++) N[q * 3 + k] += v[k]; tris.push(a, b, c);
    };
    for (let i = 0; i < m - 1; i++) for (let j = 0; j < (wrap ? n : n - 1); j++) { const a = i * n + j, b = i * n + ((j + 1) % n); add(a, b, b + n); add(a, b + n, a + n); }
    // a row drawn together into one point has one normal; which side is out: away from `from`, or towards `to`
    rows.forEach((r, i) => { if (!r.every((p) => Math.hypot(...sub(p, r[0])) < 1e-7)) return; for (let k = 0; k < 3; k++) { let s = 0; for (let j = 0; j < n; j++) s += N[(i * n + j) * 3 + k]; for (let j = 0; j < n; j++) N[(i * n + j) * 3 + k] = s; } });
    let side = 0; const ref = from || to, at = (q) => rows[(q / n) | 0][q % n];
    if (ref) for (let q = 0; q < m * n; q++) side += dot([N[q * 3], N[q * 3 + 1], N[q * 3 + 2]], sub(at(q), ref)); if (to) side = -side;
    const f = (sign || side) < 0 ? -1 : 1;
    for (let q = 0; q < m * n; q++) {
      const p = at(q), v = unit([N[q * 3] * f, N[q * 3 + 1] * f, N[q * 3 + 2] * f]), t = tint ? tint(p, (q / n) | 0, q % n) : 1;
      this.P.push(...p); this.N.push(...v); this.C.push(this.c[0] * t, this.c[1] * t, this.c[2] * t); this.S.push(...this.s);
    }
    for (let i = 0; i < tris.length; i += 3) this.I.push(base + tris[i], base + tris[i + (f > 0 ? 1 : 2)], base + tris[i + (f > 0 ? 2 : 1)]);
    return this;
  }
  pill(c, h, { e = [0.35, 0.35], ax = AX, warp = null, seg = [24, 10], tint = null } = {}) {
    const [nu, nv] = seg.map((x) => this.n(x)), rows = range(nv, (v) => Array.from({ length: nu }, (_, j) => {
      const a = (v - 0.5) * Math.PI, b = (2 * Math.PI * (j + 0.5)) / nu, r = pw(Math.cos(a), e[0]); let q = [r * pw(Math.cos(b), e[1]), pw(Math.sin(a), e[0]), r * pw(Math.sin(b), e[1])];
      if (v === 0 || v === 1) q = [0, v ? 1 : -1, 0];
      q = q.map((x, k) => x * h[k]); if (warp) q = warp(q);
      return [0, 1, 2].map((k) => c[k] + ax[0][k] * q[0] + ax[1][k] * q[1] + ax[2][k] * q[2]);
    }));
    return this.rows(rows, { wrap: true, from: c, tint });
  }
  tube(path, [a, b], { up = [0, 1, 0], seg = 10, caps = true, e = 1 } = {}) {
    const n = this.n(seg), rows = path.map((p, i) => {
      const t = unit(sub(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)])), x = unit(cross(typeof up === "function" ? up(p) : up, t)), y = cross(t, x);
      return Array.from({ length: n }, (_, j) => { const w = (2 * Math.PI * (j + 0.5)) / n, u = a * pw(Math.cos(w), e), v = b * pw(Math.sin(w), e); return [0, 1, 2].map((k) => p[k] + x[k] * u + y[k] * v); });
    });
    // which way is out is asked of one ring (the line may bend round any point)
    const mid = path[path.length >> 1], ring = rows[rows.length >> 1], next = rows[(rows.length >> 1) - 1] || rows[1], nn = cross(sub(ring[1], ring[0]), sub(next[0], ring[0]));
    if (dot(nn, sub(ring[0], mid)) > 0) rows.reverse();
    this.rows(rows, { wrap: true });
    if (caps) for (const [r, c] of [[rows[0], rows[1]], [rows[rows.length - 1], rows[rows.length - 2]]]) { const o = r.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n, s[2] + p[2] / n], [0, 0, 0]), q = c.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n, s[2] + p[2] / n], [0, 0, 0]); this.rows([r, r.map(() => o)], { wrap: true, from: q }); }
    return this;
  }
  disc(c, r, n, seg = 20, tint = null) {
    const z = unit(n), x = unit(cross(Math.abs(z[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], z)), y = cross(z, x), k = this.n(seg), ring = Array.from({ length: k }, (_, j) => { const w = (2 * Math.PI * j) / k; return [0, 1, 2].map((i) => c[i] + (x[i] * Math.cos(w) + y[i] * Math.sin(w)) * r); });
    return this.rows([ring, ring.map(() => c)], { wrap: true, to: [c[0] + z[0], c[1] + z[1], c[2] + z[2]], tint });
  }
  // a shape turned round the line from c along d: prof = [[radius, height], …] from the outside at the foot up, over and down the inside
  lathe(c, d, prof, seg = 20, tint = null) {
    const z = unit(d), x = unit(cross(Math.abs(z[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], z)), y = cross(z, x), k = this.n(seg);
    return this.rows(prof.map(([r, h]) => Array.from({ length: k }, (_, j) => { const w = (2 * Math.PI * j) / k; return [0, 1, 2].map((i) => c[i] + z[i] * h + (x[i] * Math.cos(w) + y[i] * Math.sin(w)) * r); })), { wrap: true, sign: 1, tint });
  }
  // a flat polygon (its points in one plane), facing `to`
  poly(pts, to) {
    let n = [0, 0, 0]; for (let i = 0; i < pts.length; i++) { const c = cross(sub(pts[i], pts[0]), sub(pts[(i + 1) % pts.length], pts[0])); n = n.map((v, k) => v + c[k]); } n = unit(n);
    const ax = n.map(Math.abs), k = ax[0] >= ax[1] && ax[0] >= ax[2] ? [1, 2] : ax[1] >= ax[2] ? [2, 0] : [0, 1], base = this.P.length / 3;
    if (dot(n, sub(to, pts[0])) < 0) n = n.map((v) => -v);
    for (const p of pts) { this.P.push(...p); this.N.push(...n); this.C.push(...this.c); this.S.push(...this.s); }
    for (const t of THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(p[k[0]], p[k[1]])), [])) { const w = dot(cross(sub(pts[t[1]], pts[t[0]]), sub(pts[t[2]], pts[t[0]])), n); this.I.push(base + t[0], base + t[w > 0 ? 1 : 2], base + t[w > 0 ? 2 : 1]); }
    return this;
  }
  geometry() {
    const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute("position", F(this.P, 3)); g.setAttribute("normal", F(this.N, 3)); g.setAttribute("color", F(this.C, 3));
    g.setAttribute("surf", new THREE.BufferAttribute(Uint8Array.from(this.S, (x) => Math.round(x * 255)), 4, true)); g.setIndex(this.I);
    return g;
  }
}
// the outline of a polygon with rounded corners, and points along its straight sides no further apart than `step`
export function outline(pts, r, step = 0.08, seg = 5) {
  const out = [], n = pts.length;
  const arcs = pts.map((p, i) => {
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], u = [a[0] - p[0], a[1] - p[1]], w = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u), lw = Math.hypot(...w);
    const h = Math.acos((u[0] * w[0] + u[1] * w[1]) / (lu * lw)) / 2, t = Math.min(r / Math.tan(h), lu * 0.48, lw * 0.48);
    const A = [p[0] + (u[0] / lu) * t, p[1] + (u[1] / lu) * t], B = [p[0] + (w[0] / lw) * t, p[1] + (w[1] / lw) * t];
    return range(seg, (k) => [0, 1].map((q) => (1 - k) ** 2 * A[q] + 2 * k * (1 - k) * (0.828 * p[q] + 0.086 * (A[q] + B[q])) + k * k * B[q]));   // close to a circle's arc for the corners here
  });
  arcs.forEach((q, i) => { out.push(...q); const a = q[q.length - 1], b = arcs[(i + 1) % n][0], m = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step); for (let k = 1; k < m; k++) out.push([a[0] + ((b[0] - a[0]) * k) / m, a[1] + ((b[1] - a[1]) * k) / m]); });
  return out;
}
