// P122: the weight arrow always hangs straight down while the path tilts. Its part along the path is nothing in level flight, points back in a climb and ahead in a glide; under the aircraft a rope along the path shows that
// the forward and the rearward forces stay equal. At the end the glide path itself: nine lengths ahead for one down, like the lift and the drag.
import { seg, lerp, alpha, mix, split, z1, tags, side, sky, land, hills, line, arrow, poly, box, disc, fade, plunger, D2R } from "../draw.js";
const D = 0.2, SG = 11.54;   // drag as a part of the weight, and the angle whose sine it is: enlarged, so that the eye can see it
export default {
  id: "path_weight", kind: "flight", dur: 26,
  labels: { "الوزن": "Weight", "الرفع": "Lift", "المقاومة": "Drag", "قوة الدفع": "Thrust", "جزء الوزن": "Part of the weight", "إلى الأمام": "Forward", "إلى الخلف": "Rearward", "المسار": "Path", "الخانق": "Throttle", "الارتفاع": "Height", "المسافة": "Distance", "السرعة تهبط": "Speed falls" },
  facts: ["glide.nm_per_1000ft"],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.58), z = z1(W, H), T = tags(g, W, H, C, env), wide = B[0] > 0, end = p > 0.845, col = { w: C.accent, t: C.sys, d: C.ctrl, l: C.hyd };
    const V = (a, e, c, w = 3.6) => arrow(g, ...a, ...e, c, w * z, w * 2.8 * z), cut = () => { g.save(); g.beginPath(); g.rect(...A); g.clip(); };
    if (end) { // the glide path, nine to one
      const u = A[2] * 0.8 / 9, x0 = A[0] + A[2] * 0.96, y0 = A[1] + A[3] * 0.82, e = seg(p, 0.86, 0.96), at = (k) => [x0 - k * u, y0 - u + k * u / 9], a = Math.atan(1 / 9) / D2R, q = at(9 * e), gl = "glide.nm_per_1000ft";
      cut(); sky(g, ...A, C); hills(g, A[0], y0, A[2], A[3] * 0.2, C); land(g, A[0], y0, A[2], A[3], C); poly(g, [at(0), at(9), [x0, y0]], alpha(C.accent, 0.16)); line(g, [at(0), at(9)], C.ink, 1.4, { dash: [5, 5] });
      for (let k = 0; k < 9; k++) if (e * 9 > k + 0.5) box(g, x0 - (k + 1) * u + 1.5, y0 + 5 * z, u - 3, 8 * z, 2, col.l); box(g, x0 + 2, y0 - u + 1, 7 * z, u - 2, 2, col.d); side(g, q[0], q[1] - 17 * z, 74 * z, -a, C, { hi: {} }); g.restore();
      T("الارتفاع", x0 - 4, y0 - u * 0.5, { at: "l", d: 5, c: col.d }); T("المسافة", x0 - 4.5 * u, y0 + 13 * z, { at: "b", d: 5, c: col.l }); if (e > 0.8) T(env.fact(gl), x0 - 4.5 * u, A[1] + A[3] * 0.2, { at: "c", raw: true, c: C.ink });
      const n = Math.min(B[2] * 0.86, 330 * z) / 9, X = B[0] + B[2] / 2 + n * 4.5, Y = B[1] + B[3] * 0.38, G = 40 * z; for (let k = 0; k < 9; k++) if (e * 9 > k + 0.5) box(g, X - (k + 1) * n + 1.5, Y, n - 3, 14 * z, 2, col.l); box(g, X - n + 1.5, Y + G, n - 3, 14 * z, 2, col.d);
      T("الرفع", X, Y, { at: "tl", d: 5, c: col.l }); T("المقاومة", X - n, Y + G + 7 * z, { at: "l", d: 7, c: col.d });
    } else {
      const gm = SG * (seg(p, 0.17, 0.27) - 2 * seg(p, 0.68, 0.78)), r = gm * D2R, off = seg(p, 0.53, 0.57), th = (D + D * seg(p, 0.37, 0.44)) * (1 - off), al = Math.sin(r), x = A[0] + A[2] * 0.52, y = A[1] + A[3] * 0.46, L = Math.min(A[2] * 0.6, A[3] * 1.1), U = A[3] * 0.44, f = [-Math.cos(r), -Math.sin(r)], c = [x - L * 0.03, y + L * 0.02], P = (k, m = 0) => [c[0] + f[0] * k + f[1] * m, c[1] + f[1] * k - f[0] * m];   // P: k ahead along the path, m across it, downward
      cut(); sky(g, ...A, C); hills(g, A[0], A[1] + A[3], A[2], A[3] * 0.2, C, { k: p * 3 }); line(g, [P(L * 0.95), P(-L)], alpha(C.ink, 0.65), 1.5, { dash: [6, 6] }); side(g, x, y, L, gm + 2, C, { prop: p < 0.56 });
      // the weight and its two parts
      const on = Math.abs(al) > 0.03, w = [c[0], c[1] + U], s = P(-al * U), q = P(0, Math.cos(r) * U); if (on) { poly(g, [c, s, w, q], alpha(C.accent, 0.14)); line(g, [s, w], C.accent, 1.3, { dash: [4, 4] }); line(g, [c, q, w], alpha(C.ink, 0.6), 1.3, { dash: [4, 4] }); }
      V(P(0, -L * 0.08), P(0, -U * Math.cos(r) * 0.86), col.l); V(c, w, C.ink); if (on) V(c, s, col.w, 4.6); disc(g, ...c, 3.6 * z, C.bg, C.ink, 1.8); g.restore();
      T("الوزن", c[0], w[1] - 12 * z, { at: gm < 0 ? "r" : "l", d: 8, c: C.ink }); T("الرفع", ...P(0, -U * 0.8), { at: "l", d: 9, c: col.l }); T("المسار", ...P(L * 0.72), { at: "tb", d: 8, c: C.muted }); if (on && Math.abs(al) > 0.12) T("جزء الوزن", ...s, { at: gm < 0 ? "lb" : "rb", d: 7, c: col.w });
      // the rope along the path: forward to the left like the nose, rearward to the right
      const X = B[0] + B[2] / 2, Y = B[1] + B[3] * (wide ? 0.5 : 0.46), K = B[2] * 0.42 / (2 * D), h = 17 * z, bk = Math.max(0, al), fw = Math.max(0, -al) , pc = (a, n, cc, d) => { if (n > 0.004) box(g, d < 0 ? X - (a + n) * K : X + a * K, Y - h / 2, n * K, h, 2, cc); };
      line(g, [[X, Y - h], [X, Y + h]], C.ink, 2); pc(0, th, col.t, -1); pc(th, fw, col.w, -1); pc(0, D, col.d, 1); pc(D, bk, col.w, 1); const lf = (th + fw) * K, rt = (D + bk) * K, eq = Math.abs(lf - rt) < 3; for (const E of [X - lf, X + rt]) line(g, [[E, Y - h * 0.9], [E, Y + h * 0.9]], eq ? C.hyd : C.accent, 2.4);
      for (const k of [-1, 1]) T(k < 0 ? "إلى الأمام" : "إلى الخلف", X + k * B[2] * 0.21, Y - h * 1.1 - 20 * z, { at: "t", d: 4, c: C.muted }); if (th > 0.1) T("قوة الدفع", X - Math.max(th, D * 1.2) * K / 2, Y + h, { at: "b", d: 4, c: col.t }); if (fw > 0.1) T("جزء الوزن", X - (th + fw / 2) * K, Y - h, { at: "t", d: 4, c: col.w }); T("المقاومة", X + D * K / 2, Y + h, { at: "b", d: 4, c: col.d }); if (bk > 0.1) T("جزء الوزن", X + (D + bk / 2) * K, Y - h, { at: "t", d: 4, c: col.w }); if (!eq && p < 0.7) T("السرعة تهبط", A[0] + 10, A[1] + 16 * z, { at: "r", d: 0, c: C.accent });
      const ty = B[1] + B[3] - 20 * z; plunger(g, B[0] + 60 * z, ty, 8 * z, lerp(lerp(0.5, 0.05, seg(p, 0.36, 0.42)), 0.95, off), C, C.accent); T.keep([B[0] + 14 * z, ty - 12 * z, 60 * z, 24 * z]); T("الخانق", B[0] + 70 * z, ty, { at: "r", d: 6, c: C.muted });
    }
    line(g, wide ? [[B[0], 10], [B[0], H - 10]] : [[10, B[1]], [W - 10, B[1]]], C.line, 1.2);
  },
};
