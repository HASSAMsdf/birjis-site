// The magnetic compass on the glareshield (cockpit3d.js builds it once): a small case on a post, its card a real drum behind a window, so it is read
// with the parallax of the real one from either seat, the fixed line before the card, and the deviation card hanging under it; and the small box of the
// angle of attack indicator beside it. The places and sizes: glaretop.js. The drawings: displays.js (d.compass: the unrolled card above, the deviation
// card below, COMPASS_ATLAS; d.aoa).
//   compassSolids(gb, place, P, lin)  adds the cases to a GB of coloured triangles
//   compassFace(place, P)             → the geometry (position, normal, uv) of what the compass canvas is drawn on: the drum and the paper
import { GB } from "./geo3d.js";
import { COMPASS_ATLAS } from "./glaretop.js";

const CASE = "#1f2023", RIM = "#2c2e32", IN = "#060607", LINE = "#ff8a1c", FOOT = "#0f1011";
const D2R = Math.PI / 180;
// a rounded rectangle about (cx, cy), counter-clockwise from the front, always the same number of points
const round = (cx, cy, w, h, r, n = 4) => [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]].flatMap(([sx, sy, a0]) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (90 * i) / n) * D2R; return [cx + sx * (w / 2 - r) + Math.cos(a) * r, cy + sy * (h / 2 - r) + Math.sin(a) * r]; }));
const strip = (gb, A, za, B, zb, col) => { for (let i = 0; i < A.length; i++) { const j = (i + 1) % A.length; gb.quad([...A[i], za], [...A[j], za], [...B[j], zb], [...B[i], zb], col); } };

export function compassSolids(gb, { compass: c, aoa: a }, P, lin) {
  const [ww, wh] = P.v("ck.compass_window"), [pw, ph, gap] = P.v("ck.compass_card"), k = lin(CASE), rim = lin(RIM), dark = lin(IN), wy = c.y + c.h * 0.09;
  const O = (s, z = 1) => round(c.x, c.y, c.w * s, c.h * s * z, 0.013 * s), W = (e) => round(c.x, wy, ww + 2 * e, wh + 2 * e, 0.006 + e);
  // the front with its window: an outer round edge, the face, the frame of the window and the dark hole behind it
  strip(gb, W(0.0022), c.z, O(0.95), c.z, k); strip(gb, O(0.95), c.z, O(1), c.z - 0.003, rim); strip(gb, W(0), c.z + 0.0012, W(0.0022), c.z, rim); strip(gb, W(0), c.z - 0.02, W(0), c.z + 0.0012, dark);
  strip(gb, O(1), c.z - 0.003, O(1), c.z - c.d * 0.62, k); strip(gb, O(1), c.z - c.d * 0.62, O(0.88), c.z - c.d * 0.86, k); strip(gb, O(0.88), c.z - c.d * 0.86, O(0.6), c.z - c.d, k); gb.poly(O(0.6).map((p) => [...p, c.z - c.d]).reverse(), k);
  gb.box([c.x, wy, c.z - 0.0022], [0.0008, wh, 0.0006], lin(LINE));   // the fixed line
  // the holder of the deviation card, the post and the foot on the glareshield
  const cy = c.y - c.h / 2 - gap - ph / 2, y0 = c.y - c.h / 2 + 0.002;
  gb.box([c.x, cy, c.z - 0.0055], [pw, ph, 0.0025], k); gb.box([c.x, y0 - gap / 2 - 0.001, c.z - 0.006], [0.014, gap + 0.006, 0.003], k);
  gb.box([c.x, (y0 + c.base) / 2, c.z - c.d * 0.55], [0.02, y0 - c.base + 0.006, 0.014], lin(FOOT));
  // the indicator beside it: a small box on the glareshield
  gb.box([a.x, a.y, a.z - a.d / 2], [a.w, a.h, a.d], k); gb.box([a.x, (a.y - a.h / 2 + a.base) / 2, a.z - a.d / 2], [a.w * 0.6, a.y - a.h / 2 - a.base + 0.006, a.d * 0.7], lin(FOOT));
}

export function compassFace({ compass: c }, P) {
  const [ww, wh] = P.v("ck.compass_window"), [pw, ph, gap] = P.v("ck.compass_card"), A = COMPASS_ATLAS, gb = new GB({ uv: true, color: false }), wy = c.y + c.h * 0.09, vs = A.card / A.h;
  const R = (ww / 2) * 1.28, z0 = c.z - 0.0035 - R, hh = wh / 2 + 0.002, N = 20, at = (i) => { const a = (-A.half + (2 * A.half * i) / N) * D2R; return { x: c.x + R * Math.sin(a), z: z0 + R * Math.cos(a), u: i / N, n: [Math.sin(a), 0, Math.cos(a)] }; };
  for (let i = 0; i < N; i++) { const p = at(i), q = at(i + 1); gb.quad([p.x, wy - hh, p.z], [q.x, wy - hh, q.z], [q.x, wy + hh, q.z], [p.x, wy + hh, p.z], null, [[p.u, 1 - vs], [q.u, 1 - vs], [q.u, 1], [p.u, 1]]);
    gb.N.splice(-18, 18, ...[p, q, q, p, q, p].flatMap((e) => e.n)); }   // round, not faceted
  const [x0, y0, x1, y1] = A.paper, cy = c.y - c.h / 2 - gap - ph / 2, w = pw / 2 - 0.0035, h = ph / 2 - 0.003, z = c.z - 0.0040, u = (x) => x / A.w, v = (y) => 1 - y / A.h;
  gb.quad([c.x - w, cy - h, z], [c.x + w, cy - h, z], [c.x + w, cy + h, z], [c.x - w, cy + h, z], null, [[u(x0), v(y1)], [u(x1), v(y1)], [u(x1), v(y0)], [u(x0), v(y0)]]);
  return gb.geometry();
}
