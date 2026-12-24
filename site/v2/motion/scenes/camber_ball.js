// P113: the wing of the aircraft cut from front to back, and its words drawn one by one. A ball rolls inside the section, touching the upper and the lower skin all the way: its centre draws the mean camber line.
// The chord line is straight, the mean line bends away from it, and the gap between them is the camber. The flap goes down and both lines are drawn again: the gap grows.
import { cl, lerp, seg, alpha, mix, D2R, split, z1, tags, side, sideAt, line, poly, disc, arrow, fade } from "../draw.js";
const M = 0.055, TH = 0.17, HG = 0.72;   // a drawn section (the camber is larger than life), and where the flap begins
const yc = (s) => (s < 0.4 ? M / 0.16 * (0.8 * s - s * s) : M / 0.36 * (0.2 + 0.8 * s - s * s)), yt = (s) => TH * 5 * (0.2969 * Math.sqrt(s) - 0.126 * s - 0.3516 * s * s + 0.2843 * s ** 3 - 0.1036 * s ** 4);
export default {
  id: "camber_ball", kind: "diagram", dur: 24,
  labels: { "الحافة الأمامية": "Leading edge", "الحافة الخلفية": "Trailing edge", "خط الوتر": "Chord line", "خط التقوس الوسطي": "Mean camber line", "التقوس": "Camber", "السطح العلوي": "Upper surface", "السطح السفلي": "Lower surface", "القلّابة": "Flap", "من هنا المقطع": "The section is cut here" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = W > H * 1.9 ? split(W, H, 0.36) : [[0, 0, W, H * 0.36], [0, H * 0.36, W, H * 0.64]], z = z1(W, H), T = tags(g, W, H, C, env), c = Math.min(B[2] * 0.84, B[3] * 1.75), x0 = B[0] + (B[2] - c) / 2, y0 = B[1] + B[3] * 0.5, fl = 26 * seg(p, 0.83, 0.9), hx = HG, hy = -yc(HG);
    const P = (s, y) => { let X = s, Y = -y; if (s > HG && fl) { const a = fl * D2R, u = X - hx, v = Y - hy; X = hx + u * Math.cos(a) - v * Math.sin(a); Y = hy + u * Math.sin(a) + v * Math.cos(a); } return [x0 + X * c, y0 + Y * c]; };
    const S = (a, b, f, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const s = a + (b - a) * (i / n) ** (a ? 1 : 1.8); return P(s, f(s)); }), up = (s) => yc(s) + yt(s), lo = (s) => yc(s) - yt(s), mean = (u) => S(0, u, yc);
    // ---- the aircraft, and the cut through its wing
    const len = Math.min(A[2] * 0.86, A[3] * 1.9), ax = A[0] + A[2] / 2, ay = A[1] + A[3] * 0.52; side(g, ax, ay, len, 0, C, { hi: { wing: C.accent } }); const w = sideAt("wing", ax, ay, len), hw = len * 0.1, zo = seg(p, 0.02, 0.12);
    for (const s of [-1, 1]) { const q = A[2] < W ? [x0 - 0.02 * c, y0 + s * 0.15 * c] : [x0 + (s + 1) / 2 * c, y0 - 0.06 * c], o = A[2] < W ? [w[0] + hw, w[1]] : [w[0] + s * hw, w[1]]; line(g, [o, [lerp(o[0], q[0], zo), lerp(o[1], q[1], zo)]], alpha(C.accent, p < 0.17 ? 0.6 : 0.28), 1.3, { dash: [4, 5] }); }
    // ---- the section
    const out = seg(p, 0.06, 0.15); fade(g, out, () => { const b = HG, f = mix(C.panel, C.struct, 0.34); poly(g, [...S(0, b, up), ...S(0, b, lo).reverse()], f, C.ink, 2); poly(g, [...S(b, 1, up, 14), ...S(b, 1, lo, 14).reverse()], p > 0.8 ? mix(f, C.ctrl, 0.45) : f, C.ink, 2); });
    const LE = P(0, 0), TE = P(1, 0), k = seg(p, 0.27, 0.35), re = p > 0.8, ball = p > 0.4 && p < 0.625, u = cl((p - 0.41) / 0.19, 0, 1), gap = seg(p, 0.66, 0.72);
    if (gap > 0) fade(g, gap, () => poly(g, [...mean(1), LE], alpha(C.hyd, 0.5))); if (k > 0) line(g, [LE, [lerp(LE[0], TE[0], k), lerp(LE[1], TE[1], k)]], C.accent, 2.8);
    if (u > 0) line(g, mean(Math.max(u, 0.02)), C.sys, 3); if (ball) { const s = lerp(0.03, 0.97, u), q = P(s, yc(s)); disc(g, ...q, yt(s) * c, alpha(C.sys, 0.18), C.sys, 1.8); disc(g, ...q, 3.4, C.ink); }
    const e = seg(p, 0.18, 0.22); fade(g, e, () => { disc(g, ...LE, 4.5, C.accent, C.ink); disc(g, ...TE, 4.5, C.accent, C.ink); });
    if (gap > 0.5) { const s = 0.42, a = P(s, yc(s)), t = (a[0] - LE[0]) / (TE[0] - LE[0]), b = [a[0], lerp(LE[1], TE[1], t)]; if (b[1] - a[1] > 9) arrow(g, ...b, ...a, C.ink, 2, 6); }
    // ---- the names
    const mid = [lerp(LE[0], TE[0], 0.62), lerp(LE[1], TE[1], 0.62)], top = P(0.4, up(0.4)), bot = P(0.4, lo(0.4)); T.keep([x0, top[1], c, bot[1] - top[1]]);
    if (p < 0.17) T("من هنا المقطع", ax, w[1] - len * 0.03, { at: "t", d: 5, c: C.accent }); if (e > 0.5 && p < 0.4) { T("الحافة الأمامية", LE[0], y0 + 0.02 * c, { at: "b", d: 0.07 * c, lead: true }); T("الحافة الخلفية", TE[0], TE[1], { at: "b", d: 0.07 * c, lead: true }); if (k > 0.9) T("خط الوتر", ...mid, { at: "t", d: 0.13 * c, c: C.accent, lead: true }); }
    if (p > 0.44 && p < 0.65) T("خط التقوس الوسطي", ...P(0.5, yc(0.5)), { at: "b", d: 0.16 * c, c: C.sys, lead: u > 0.5 });
    if (p >= 0.65 && !re) { T("السطح العلوي", top[0], top[1], { at: "t", d: 8 }); T("السطح السفلي", bot[0] + c * 0.3, bot[1], { at: "b", d: 10 }); T("التقوس", bot[0] - c * 0.12, bot[1], { at: "b", d: 10, c: C.hyd }); }
    if (re) { T("القلّابة", ...P(0.86, -0.04), { at: "bB", d: 0.12 * c, c: C.ctrl }); if (fl > 24) { T("التقوس", top[0], top[1], { at: "t", d: 8, c: C.hyd }); T("خط الوتر", ...P(0.3, lo(0.3)), { at: "b", d: 10, c: C.accent }); } }
  },
};
