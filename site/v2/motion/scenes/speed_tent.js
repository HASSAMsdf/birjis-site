// P219: two airplanes start together, one at the best angle, one at the best rate. With trees ahead the fast one gets there first and too low; without them, after the same time, it is the higher one.
// The paths keep the ratios of the example in the lesson (forward 3 and 6, up 1 and 1.5 in one time); the heights are stretched, both by the same factor.
// Then the two speeds as the two walls of a tent: they lean towards each other with altitude and meet where nothing is left to climb with. The straight walls go through the two points the handbook gives for each speed.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, side, line, arrow, poly, disc, sky, land, run, tree, fade, cross, ground, PI2 } from "../draw.js";
const TOP = 12 / 0.7, VX = (h) => 62 + 0.5 * h, VY = (h) => 74 - 0.2 * h;   // h in thousands of feet
export default {
  id: "speed_tent", kind: "flight", dur: 24,
  labels: { "أفضل زاوية": "Best angle", "أفضل معدل": "Best rate", "الزمن نفسه": "Same time", "السقف المطلق": "Absolute ceiling", "مستوى البحر": "Sea level", "السرعة تزيد": "More airspeed" },
  facts: ["speed.vx_sl", "speed.vy_sl", "speed.vx_10000", "speed.vy_10000"],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), cA = C.accent, cR = C.sys, b = seg(p, 0.485, 0.525), o = { w: 700 };
    sky(g, 0, 0, W, H, C, { top: 0.08, low: 0.2 });
    if (b < 1) fade(g, 1 - b, () => {
      const y0 = H * 0.86, x0 = W * 0.9, kx = Math.min(W * 0.78 / 6, H * 0.34), ky = Math.min(kx * 1.5, H * 0.62 / 1.5), len = Math.min(58 * z, kx * 1.1), two = p > 0.26, t = two ? segLin(p, 0.29, 0.42) : segLin(p, 0.02, 0.17), P = (f, u, q) => [x0 - f * q * kx, y0 - u * q * ky], a = (f, u) => Math.atan2(u * ky, f * kx) * 180 / Math.PI, gy = ground(len);
      land(g, 0, y0, W, H - y0, C); run(g, x0 - kx * 0.6, y0, W - x0 + kx * 0.6, C, 6 * z);
      const tk = 1 - seg(p, 0.25, 0.28); if (tk > 0) fade(g, tk, () => { for (const [d, k] of [[3, 0.86], [3.18, 0.78], [2.84, 0.74]]) tree(g, x0 - d * kx, y0, k * ky, C); });
      const hit = !two && t > 0.44, vis = 1 - seg(t, 0.4, 0.47) * (two ? 0 : 1), A = P(3, 1, t), R = P(6, 1.5, two ? t : Math.min(t, 0.47));
      line(g, [[x0, y0], A], cA, 2.6 * z); line(g, [[x0, y0], R], cR, 2.6 * z, two ? {} : { dash: [6, 4] });
      if (two && t >= 1) { const k = seg(p, 0.42, 0.445); fade(g, k, () => { for (const [q, c] of [[A, cA], [R, cR]]) line(g, [[q[0], q[1] + gy], [q[0], y0]], alpha(c, 0.9), 1.6, { dash: [3, 4] }); line(g, [A, [R[0], A[1]]], alpha(C.ink, 0.5), 1.3, { dash: [3, 4] }); arrow(g, R[0] - 9 * z, A[1], R[0] - 9 * z, R[1] + gy, C.ink, 3 * z, 8 * z); }); }
      side(g, A[0], A[1] - gy, len, a(3, 1) * cl(t * 9, 0, 1), C, { prop: true, hi: { wing: cA } }); if (vis > 0.02) fade(g, vis, () => side(g, R[0], R[1] - gy, len, a(6, 1.5) * cl(t * 9, 0, 1), C, { prop: true, hi: { wing: cR } }));
      if (hit) cross(g, ...P(6, 1.5, 0.485), 9 * z, C);
      const r = 17 * z, cx = W * 0.5, cy = r + 12 * z; disc(g, cx, cy, r, C.panel, C.ink, 2); g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r * 0.8, -PI2 / 4, -PI2 / 4 + PI2 * Math.min(t, 0.9999) * 0.75); g.closePath(); g.fillStyle = alpha(C.ink, 0.5); g.fill();
      if (b < 0.3) { if (two && t >= 1) T("الزمن نفسه", cx + r, cy, { at: "r", d: 6, c: C.ink, ...o }); if (t > 0.25) { T("أفضل زاوية", A[0], A[1] - len * 0.42, { at: "tr", d: 4, c: cA, ...o }); if (vis > 0.5) T("أفضل معدل", R[0], R[1] - len * 0.42, { at: two && t > 0.5 ? "tr" : "tl", d: 4, c: cR, ...o }); if (hit) T("أفضل معدل", ...P(6, 1.5, 0.27), { at: "bl", d: 5, c: cR, ...o }); } }
    });
    if (b > 0) fade(g, b, () => {
      const y0 = H - 34 * z, yT = Math.max(34, 40 * z), ks = Math.min(W * 0.4, H * 0.75) / 12, X = (v) => W / 2 + (v - 68.8) * ks, Y = (h) => lerp(y0, yT, h / TOP), h = 10 * segLin(p, 0.585, 0.7) + (TOP - 10) * segLin(p, 0.76, 0.92), left = 1 - h / TOP, len = 40 * z, apex = [X(VX(TOP)), yT];
      land(g, 0, y0, W, H - y0, C); poly(g, [[X(62), y0], apex, [X(74), y0]], alpha(C.ink, 0.06)); line(g, [[X(62), y0], apex], alpha(cA, 0.35), 2 * z); line(g, [[X(74), y0], apex], alpha(cR, 0.35), 2 * z);
      line(g, [[X(62), y0], [X(VX(h)), Y(h)]], cA, 3.4 * z); line(g, [[X(74), y0], [X(VY(h)), Y(h)]], cR, 3.4 * z);
      line(g, [[W * 0.12, yT], [W * 0.88, yT]], alpha(C.ink, 0.7), 1.6, { dash: [7, 5] });
      const mark = (q, k) => { if (k > 0) fade(g, k, () => { line(g, [[X(VX(q)), Y(q)], [X(VY(q)), Y(q)]], C.ink, 1.6 * z); disc(g, X(VX(q)), Y(q), 4 * z, cA); disc(g, X(VY(q)), Y(q), 4 * z, cR); }); }; mark(0, 1); mark(10, seg(p, 0.695, 0.715));
      const one = seg(h / TOP, 0.9, 1), UP = 38 * z * left; for (const [V, c, a, s, k] of [[VX, cA, 13, -1, 0.7], [VY, cR, 9, 1, 1]]) { const up = UP * k; const x = X(V(h)) + s * len * 0.62 * (1 - one), y = Y(h) - ground(len) * (1 - seg(h, 0, 0.8)); if (up > 7 * z) arrow(g, x, y - len * 0.2, x, y - len * 0.2 - up, C.hyd, 4 * z, 9 * z); side(g, x, y, len, a * left, C, { prop: true, hi: { wing: c } }); }
      arrow(g, X(62) + 8, y0 + 17 * z, X(74) - 8, y0 + 17 * z, C.muted, 1.6, 7); T("السقف المطلق", X(64), yT, { at: "t", d: 5, c: C.ink, ...o });
      if (b > 0.7) { const F = (k) => env.fact(k); T(F("speed.vx_sl"), X(62), y0 + 17 * z, { at: "l", d: 8, c: cA, ...o }); T(F("speed.vy_sl"), X(74), y0 + 17 * z, { at: "r", d: 8, c: cR, ...o }); const aw = len * 1.25 * (1 - seg(h, 10, 12)); if (p > 0.7) { T(F("speed.vx_10000"), X(67) - aw, Y(10), { at: "l", d: 8, c: cA, ...o }); T(F("speed.vy_10000"), X(72) + aw, Y(10), { at: "r", d: 8, c: cR, ...o }); } T("السرعة تزيد", X(68), y0 + 17 * z, { at: "c", c: C.muted }); if (h < 6) { const q = Y(h) - len * 0.2 - UP; T("أفضل زاوية", X(VX(h)) - len * 0.62, q + UP * 0.3, { at: "t", d: 4, c: cA, ...o }); T("أفضل معدل", X(VY(h)) + len * 0.62, q, { at: "t", d: 4, c: cR, ...o }); } }
    });
  },
};
