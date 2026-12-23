// P055: the wind pushes the aircraft off its course, the three vectors close into a triangle, the nose turns into the wind, then the wind
// itself turns to ahead and to behind while the ground speed bar shortens and grows. Shares only: no speed is written.
import { cl, seg, lerp, alpha, label, line, arrow, plane, rr, PI2 } from "../kit.js";
const T = 1, WS = 0.36;   // the wind as a share of the true airspeed, drawn strong so that the angles are easy to see
export default {
  id: "wind_triangle", kind: "diagram", dur: 20,
  labels: { "المسار المطلوب": "Desired course", "الهواء": "Air", "الريح": "Wind", "الأرض": "Ground", "زاوية الانجراف": "Drift angle", "زاوية تصحيح الريح": "Wind correction angle", "السرعة الحقيقية": "True airspeed", "السرعة الأرضية": "Groundspeed" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, z = Math.min(W / 358, H / 330), fs = cl(13 * z, 12, 16), barH = H * 0.2, K = (H - barH) * 0.62, ox = wide ? W * 0.42 : W * 0.44, oy = H - barH - 14 * z;
    const ws = WS * seg(p, 0.14, 0.26);
    // the way the wind pushes, from the course (0: along it, a quarter turn: to the right of it): from the left, then from ahead, then from behind
    const w = Math.PI / 2 + (Math.PI / 2) * seg(p, 0.72, 0.8) - Math.PI * seg(p, 0.87, 0.96), wx = ws * Math.sin(w), wy = ws * Math.cos(w);
    const full = -Math.asin(cl(wx / T, -1, 1)), h = full * seg(p, 0.5, 0.64), ax = T * Math.sin(h), ay = T * Math.cos(h), gx = ax + wx, gy = ay + wy, gs = Math.hypot(gx, gy);
    const P = (x, y) => [ox + x * K, oy - y * K], O = P(0, 0), G = P(gx, gy);
    // with the wind along the course the three lie on one line: the air and wind vectors are drawn beside the ground vector
    const tri = seg(p, 0.3, 0.4), sd = -15 * z * (1 - cl(Math.abs(wx) / WS * 2.2, 0, 1)) * tri, O1 = [O[0] + sd, O[1]], A = [ox + ax * K + sd, oy - ay * K], G1 = [G[0] + sd, G[1]];
    // moving air: streaks that drift with the wind
    if (ws > 0.02) { g.save(); g.beginPath(); g.rect(0, 0, W, H - barH); g.clip(); const n = 26, dx = Math.sin(w), dy = -Math.cos(w), L = 16 * z, k = p * 900 * z; for (let i = 0; i < n; i++) { const m = (v, q) => ((v % q) + q) % q, x = m(i * 97.3 * z + dx * k, W + 40) - 20, y = m(i * 61.7 * z + dy * k, H - barH + 40) - 20; line(g, [[x, y], [x + dx * L, y + dy * L]], alpha(C.sys, 0.34 * ws / WS), 1.6); } g.restore(); }
    line(g, [P(0, 0), P(0, 1.42)], alpha(C.muted, 0.9), 2, { dash: [7, 6] }); label(g, env.t("المسار المطلوب"), O[0] + 10, P(0, 1.42)[1] + 8, { s: fs, c: C.muted, a: "left", bg: alpha(C.bg, 0.8), mw: W - ox - 20 });
    // the aircraft goes along the ground vector with its nose on the heading
    const u = p < 0.98 ? (p * 5) % 1 : 0.45, F = P(gx * 1.3 * u, gy * 1.3 * u); line(g, [O, F], alpha(C.accent, 0.35), 4); 
    if (tri > 0) { g.globalAlpha = tri; arrow(g, O1[0], O1[1], A[0], A[1], C.ctrl, 3, 11); arrow(g, A[0] + (sd < -4 ? sd * 0.55 : 0), A[1], G1[0] + (sd < -4 ? sd * 0.55 : 0), G1[1], C.sys, 3, 10); } arrow(g, O[0], O[1], G[0], G[1], C.accent, 3.4, 12);
    if (tri > 0) { const nm = (t, a, b, s, c) => { const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; label(g, env.t(t), x + s * 12 * z, y, { s: fs, w: 600, c, a: s > 0 ? "left" : "right", bg: alpha(C.bg, 0.8) }); }; const across = Math.abs(wx) / WS > 0.4;
      if (across) { nm("الهواء", O, A, -1, C.ctrl); const x = (A[0] + G[0]) / 2, y = Math.min(A[1], G[1]) - 14 * z; label(g, env.t("الريح"), x, y, { s: fs, w: 600, c: C.sys, bg: alpha(C.bg, 0.8) }); nm("الأرض", P(gx * 0.7, gy * 0.7), P(gx * 0.7, gy * 0.7), 1, C.accent); }
      else { nm("الهواء", O1, [A[0], O[1] - K * 0.5], -1, C.ctrl); nm("الريح", [A[0] + sd * 0.55, A[1]], [G1[0] + sd * 0.55, G1[1]], -1, C.sys); nm("الأرض", O, P(gx * 0.8, gy * 0.8), 1, C.accent); }
      g.globalAlpha = 1; }
    // the drift: between the nose and the ground track; then the correction: between the nose and the desired course
    const fix = p >= 0.5, th = Math.atan2(ax, ay), tg = fix ? 0 : Math.atan2(gx, gy), d = Math.abs(th - tg); if (d > 0.06 && tri > 0.5) { const R = K * 0.42; g.beginPath(); g.arc(O[0], O[1], R, -Math.PI / 2 + Math.min(th, tg), -Math.PI / 2 + Math.max(th, tg)); g.lineWidth = 2.4; g.strokeStyle = C.ink; g.stroke(); const m = (th + tg) / 2, q = [O[0] + Math.sin(m) * R, O[1] - Math.cos(m) * R]; const lx = ox + K * 0.34, ly = H < 260 ? Math.max(q[1] + 12 * z, O[1] - 10 * z) : q[1] + 12 * z; line(g, [[q[0] + 4, q[1]], [lx - 4, ly - 2 * z]], alpha(C.ink, 0.6), 1.2); label(g, env.t(fix ? "زاوية تصحيح الريح" : "زاوية الانجراف"), lx, ly, { s: fs, w: 600, c: C.ink, a: "left", bg: alpha(C.bg, 0.8), mw: W - lx - 8 }); }
    plane(g, F[0], F[1], -Math.PI / 2 + h, 17 * z, C.ink, C.bg);
    // the two speeds, one under the other
    const by = H - barH + 6 * z, x0 = W * 0.36, full1 = (W * 0.94 - x0) / (1 + WS), row = (barH - 12 * z) / 2; line(g, [[12, H - barH], [W - 12, H - barH]], C.line, 1);
    [["السرعة الحقيقية", 1, C.ctrl], ["السرعة الأرضية", gs, C.accent]].forEach(([t, v, c], i) => { const y = by + row * (i + 0.5); label(g, env.t(t), x0 - 10, y, { s: Math.max(11, fs - 0.5), c: C.ink, a: "right", mw: x0 - 18 }); rr(g, x0, y - row * 0.24, full1 * v, row * 0.48, 4); g.fillStyle = alpha(c, 0.85); g.fill(); });
    line(g, [[x0 + full1, by], [x0 + full1, H - 6]], alpha(C.muted, 0.7), 1.2, { dash: [3, 4] });
  },
};
