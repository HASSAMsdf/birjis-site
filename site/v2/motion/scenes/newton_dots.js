// P115: the aircraft drops a dot at equal times, so the dots show how its speed changes. First law: thrust and drag are equal and the dots stand at equal distances. Second law: the same push on a light and on a loaded aircraft, the dots open out,
// and the loaded one stays behind (its acceleration is the light one's times the weight ratio of the two manual tables). Third law: two pairs of forces, each on two different bodies: the propeller and the air, the wing and the air.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, side, sideAt, ground, sky, run, line, disc, arrow, badge, box, fade } from "../draw.js";
const ML = 2200 / 2550;
export default {
  id: "newton_dots", kind: "flight", dur: 26,
  labels: { "الدفع": "Thrust", "المقاومة": "Drag", "نقطة كل زمن متساوٍ": "A dot at equal times", "خفيفة": "Light", "محمّلة": "Loaded", "المروحة تدفع الهواء": "Propeller pushes the air", "الهواء يدفع المروحة": "Air pushes the propeller", "الجناح يدفع الهواء": "Wing pushes the air", "الهواء يدفع الجناح": "Air pushes the wing" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), n = p < 0.29 ? 1 : p < 0.61 ? 2 : 3, w = 4 * Math.min(z, 1.5), pr = { prop: true }; sky(g, 0, 0, W, H, C); badge(g, String(n), W - 20 * z, 20 * z, 12 * z, C);
    const dots = (f, u, x0, L, y, c) => { for (let i = 0; i <= 10; i++) if (i / 10 <= u + 1e-6) disc(g, x0 - f(i / 10) * L, y, 3.6 * Math.min(z, 1.5), c); };
    if (n === 1) {
      const u = segLin(p, 0.015, 0.275), len = Math.min(W * 0.32, H * 0.6), L = W - len * 1.5, x0 = W - len * 0.6, x = x0 - u * L, y = H * 0.44, yd = y + len * 0.36, k = len * 0.42;
      dots((t) => t, u, x0, L, yd, C.accent); side(g, x, y, len, 1, C, pr); const a = sideAt("spinner", x, y, len), b = [x + len * 0.62, y];
      arrow(g, a[0] - 6, a[1], a[0] - 6 - k, a[1], C.hyd, w, 11); arrow(g, b[0], a[1], b[0] + k, a[1], C.power, w, 11); T.keep([x - len * 0.55, y - len * 0.2, len * 1.1, len * 0.4]);
      T("الدفع", a[0] - k * 0.6, a[1], { at: "t", d: 9, c: C.hyd }); T("المقاومة", Math.min(b[0] + k * 0.6, W - 6), a[1], { at: "t", d: 9, c: C.power }); T("نقطة كل زمن متساوٍ", W * 0.5, yd, { at: "b", d: 12, c: C.accent });
    } else if (n === 2) {
      const u = segLin(p, 0.32, 0.575), len = Math.min(W * 0.27, H * 0.4), x0 = W - len * 0.58, L = W - len * 1.5;
      [[H * 0.42, 1, "خفيفة", 1], [H * 0.86, ML, "محمّلة", 3]].forEach(([gy, a, t, m]) => { const s = (v) => a * v * v, x = x0 - s(u) * L, y = gy - ground(len), h = 9 * z; run(g, 0, gy, W, C, 9 * z); dots(s, u, x0, L, gy + 19 * z, C.accent); side(g, x, y, len, 0, C, pr);
        for (let i = 0; i < m; i++) box(g, x + len * 0.02 + (i % 2) * h * 1.1, y - len * 0.02 - Math.floor(i / 2) * h * 1.08, h, h, 1.5, C.fuel, C.ink, 1); const q = sideAt("spinner", x, y, len), k = len * 0.34; arrow(g, q[0] - 5, q[1], q[0] - 5 - k, q[1], C.hyd, w, 10); T.keep([x - len * 0.52, y - len * 0.2, len * 1.04, len * 0.42]);
        T(t, x, y - len * 0.2, { at: "t", d: 5, c: m > 1 ? C.fuel : C.ink }); if (m === 1 && p < 0.36) T("الدفع", q[0] - k * 0.6, q[1], { at: "t", d: 9, c: C.hyd }); });
      const e = seg(p, 0.575, 0.59); if (e > 0) fade(g, e, () => { const X = x0 - L, X2 = x0 - ML * L; line(g, [[X, H * 0.42], [X, H * 0.86]], alpha(C.ink, 0.6), 1.4, { dash: [4, 4] }); arrow(g, X2 - 8, H * 0.86 + 19 * z, X + 2, H * 0.86 + 19 * z, C.power, 3, 8); });
    } else {
      const len = Math.min(W * 0.62, H * 0.95), x = W * 0.54, y = H * 0.5, q = sideAt("propeller", x, y, len), wg = sideAt("wing", x, y, len), wing = p > 0.81, R = len * 0.17, k = p * 26;
      for (let i = 0; i < 48; i++) { const r = ((i % 3) - 1) * 0.62 + ((i * 0.37) % 0.25), t = (i * 0.6180339 + k * 0.22) % 1, far = t * t * 0.55 + t * 0.45, X = lerp(-20, W + 20, far), in1 = cl((X - q[0]) / (len * 0.12), 0, 1), dn = cl((X - wg[0]) / (len * 0.7), 0, 1), Y = q[1] + r * R * (1 - 0.12 * in1) + dn * dn * len * 0.16, l = lerp(8, 24, in1) * z; line(g, [[X, Y], [X + l, Y + dn * l * 0.4]], alpha(C.sys, 0.8), 2.2); }
      side(g, x, y, len, 2, C, { prop: true, hi: wing ? { wing: C.accent } : {} }); T.keep([x - len * 0.42, y - len * 0.12, len * 0.94, len * 0.3]); const L = Math.min(len * 0.24, H * 0.15), a1 = seg(p, 0.64, 0.68) * (1 - seg(p, 0.8, 0.815)), a2 = seg(p, 0.7, 0.74) * (1 - seg(p, 0.8, 0.815)), b1 = seg(p, 0.83, 0.86), b2 = seg(p, 0.88, 0.91);
      if (a1 > 0) fade(g, a1, () => { arrow(g, q[0] + 4, q[1] + R * 1.5, q[0] + 4 + L, q[1] + R * 1.5, C.accent, w + 1, 12); T("المروحة تدفع الهواء", q[0] + L * 0.5, q[1] + R * 1.5, { at: "b", d: 11, c: C.accent }); }); if (a2 > 0) fade(g, a2, () => { arrow(g, q[0] - 4, q[1] - R * 1.4, q[0] - 4 - L * 0.9, q[1] - R * 1.4, C.hyd, w + 1, 12); T("الهواء يدفع المروحة", q[0], q[1] - R * 1.4, { at: "t", d: 11, c: C.hyd }); });
      if (b1 > 0) { const X = x + len * 0.3; fade(g, b1, () => { arrow(g, X, y + len * 0.2, X, y + len * 0.2 + L, C.accent, w + 1, 12); T("الجناح يدفع الهواء", X, y + len * 0.2 + L, { at: "b", d: 8, c: C.accent }); }); } if (b2 > 0) fade(g, b2, () => { arrow(g, wg[0], wg[1] - 6, wg[0], wg[1] - 6 - L, C.hyd, w + 1, 12); T("الهواء يدفع الجناح", wg[0], wg[1] - 6 - L, { at: "t", d: 8, c: C.hyd }); });
    }
  },
};
