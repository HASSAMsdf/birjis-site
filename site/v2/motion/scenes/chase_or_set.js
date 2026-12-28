// P292: two pilots, the same small error. The upper one steers by the altimeter: he pulls until it reads right, but his nose is still high then, so he goes through, pushes, goes through again. The lower one sets a small
// change on the attitude indicator, waits, checks, and levels the nose before he arrives. Both lines come out of the same little model (the climb follows the nose late); the sizes are only drawn.
import { cl, seg, lerp, alpha, mix, split, z1, tags, line, disc, box, label, dial, horizon, side, tick } from "../draw.js";
const N = 800, RUN = [0, 1].map((good) => { const Q = [], Y = []; let q = 0, v = 0, y = -1, c = 0, up = 1, last = -1; for (let i = 0; i <= N; i++) { const p = i / N; if (good) c = p < 0.17 ? 0 : p > 0.17 && y < -0.2 ? 3 : 0; else { if (i % 14 === 0) { up = last > 0.03 ? -1 : last < -0.03 ? 1 : up; last = y; } c = p < 0.17 ? 0 : 9.5 * up; } q += (c - q) * 0.05; v += (0.0011 * q - v) * 0.03; y += v; Q.push(q); Y.push(y); } return { Q, Y }; });
const LEVEL = RUN[1].Y.findIndex((v) => v > -0.2) / N;
export default {
  id: "chase_or_set", kind: "flight", dur: 24,
  labels: { "يطارد الإبرة": "Chases the needle", "يضبط وينتظر": "Sets and waits", "تحكم": "Control", "أداء": "Performance", "الارتفاع المطلوب": "Wanted altitude", "اضبط": "Set", "تأكد": "Check", "عدّل": "Adjust" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const cells = split(W, H, 0.5), z = z1(W, H), T = tags(g, W, H, C, env), at = (a, u) => { const x = cl(u, 0, 1) * N, i = Math.min(N - 1, Math.floor(x)); return lerp(a[i], a[i + 1], x - i); };
    line(g, cells[1][0] ? [[W / 2, 8], [W / 2, H - 8]] : [[8, H / 2], [W - 8, H / 2]], C.line, 1.4);
    cells.forEach((b, good) => {
      const { Q, Y } = RUN[good], q = at(Q, p), y = at(Y, p), col = good ? C.hyd : mix(C.caution, C.power, 0.6), top = b[1] + 28 * z, h = b[1] + b[3] - top - 8, r = Math.min(h * 0.212, b[2] * 0.14), ix = b[0] + r + 12 * z, iy = [top + h * 0.25, top + h * 0.76];
      label(g, env.t(good ? "يضبط وينتظر" : "يطارد الإبرة"), b[0] + b[2] / 2, b[1] + 15 * z, { s: T.fs + 1, w: 700, c: col });
      // the two instruments: what the hand sets, and what comes of it; the ring is the eye
      horizon(g, ix - r, iy[0] - r, 2 * r, 2 * r, 1.4 * q, 0, C, { r }); dial(g, ix, iy[1], r, 0.5 + 0.17 * y, C, { a0: -270, a1: 90, c: C.ink, ticks: 10 }); line(g, [[ix, iy[1] - r * 0.72], [ix, iy[1] - r]], col, 3.4);
      const see = !good ? 1 : p < 0.09 ? 1 : p < 0.3 ? 0 : p < 0.36 ? 1 : p < LEVEL - 0.05 ? 0 : p < LEVEL - 0.01 ? 1 : p < LEVEL + 0.12 ? 0 : p < LEVEL + 0.17 ? 1 : 0; disc(g, ix, iy[see], r + 5 * z, null, C.accent, 3.2 * z);
      // the flight: height against time, the aircraft at its end with the nose where the pilot holds it
      const x0 = ix + r + 26 * z, x1 = b[0] + b[2] - 34 * z, X = (u) => lerp(x0, x1, u), Yv = (v) => top + h * 0.46 - Math.min(h * 0.3, b[2] * 0.24) * v, n = Math.max(2, Math.round(p * 160)); line(g, [[x0 - 10, Yv(0)], [b[0] + b[2] - 8, Yv(0)]], C.ink, 1.8, { dash: [7, 6] });
      line(g, Array.from({ length: n + 1 }, (_, i) => [X(p * i / n), Yv(at(Y, p * i / n))]), alpha(col, 0.95), 3 * z); side(g, X(p), Yv(y), Math.min(66 * z, h * 0.5), 1.5 * q, C, { flip: true, prop: true });
      if (p < 0.165) { if (good) { T("تحكم", ix + r, iy[0], { at: "r", d: 9, c: C.ink }); T("أداء", ix + r * 0.8, iy[1] + r * 0.85, { at: "r", d: 9, c: C.ink }); } else T("الارتفاع المطلوب", (x0 + x1) / 2 + 20, Yv(0), { at: "t", d: 5, c: C.ink }); }
      if (good) [[0.17, "اضبط"], [0.33, "تأكد"], [LEVEL, "عدّل"]].forEach(([u, t], i) => { if (p > u + 0.005) { const X1 = X(u), Y1 = Yv(at(Y, u)); disc(g, X1, Y1, 5 * z, C.accent, C.bg, 1.6); line(g, [[X1, Y1 + 6 * z], [X1, Y1 + 20 * z]], C.accent, 1.6); label(g, env.t(t), X1 + (cells[1][0] ? i * 11 * z : 0), Y1 + 28 * z, { s: T.fs, w: 700, c: C.accent }); } });
      if (good && p > 0.86) tick(g, X(1) - 12 * z, Yv(0) - h * 0.32, 11 * z, C);
    });
  },
};
