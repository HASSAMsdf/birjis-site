// P179: how a Maximum Elevation Figure is made. Two quadrangles of land as a block: a sheet comes down on the first until it touches the highest thing in it, rises by the allowances (a possible error, obstacles too short to be
// charted) and then to the next hundred on the stake; on the second a tower is the highest, so one allowance is missing. Last, an airplane exactly at the figure, then with its own margin. Heights are in hundreds of feet, invented; no number is shown.
import { cl, seg, lerp, alpha, mix, z1, tags, side, sky, line, arrow, disc, poly, label, fade } from "../draw.js";
const K = 0.052, bump = (x, y, a, b, h, w) => h * Math.exp(-((x - a) ** 2 + (y - b) ** 2 * 0.55) / w), el = (x, y) => 2 + bump(x, y, 0.52, 0.42, 8.24, 0.021) + bump(x, y, 0.2, 0.75, 3, 0.012) + bump(x, y, 0.83, 0.2, 1.6, 0.012) + bump(x, y, 1.3, 0.62, 2.2, 0.02) + bump(x, y, 1.82, 0.3, 1.2, 0.012);
const Q = [[0.52, 0.42], [1.58, 0.45]], TOP = [el(...Q[0]), 9.24], UP = [Math.ceil(TOP[0] + 3), Math.ceil(TOP[1] + 1)];
const F = [[0.7, 0.44, 1], [0.86, 0.68, 1.95], [0.78, 0.55, 1.3], [1.74, 0.44, 1.08], [1.74, 0.55, 0.96]];
export default {
  id: "mef_built", kind: "diagram", dur: 30,
  labels: { "أعلى نقطة": "Highest point", "سطح البحر": "Sea level", "خطأ محتمل": "Possible error", "عائق غير مرسوم": "Uncharted obstacle", "المئة التالية": "Next hundred", "آلاف": "Thousands", "مئات": "Hundreds", "البرج هو الأعلى": "The tower is highest", "هامش أصغر": "Smaller margin", "على الرقم تماماً": "Exactly at the figure", "هامشك أنت": "Your own margin" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), f = [0, 1, 2].map((i) => [0.18, 0.4, 0.58, 0.78].reduce((v, a, n) => lerp(v, F[n + 1][i], seg(p, a, a + 0.06)), F[0][i])), s = Math.min(W * 0.66, H * 0.84) * f[2];
    const P = (x, y, h) => [W / 2 + (x + 0.42 * y - f[0]) * s, H / 2 - (0.26 * y + K * h - f[1]) * s], br = "#8A5A30";
    sky(g, 0, 0, W, H, C, { top: 0.06, low: 0.2 });
    // the land, in slices from the back to the front, green low and brown high
    for (let j = 0; j <= 14; j++) { const y = 1 - j / 14, a = [P(0, y, 0)]; for (let i = 0; i <= 100; i++) a.push(P(i / 50, y, el(i / 50, y))); a.push(P(2, y, 0)); const q = g.createLinearGradient(0, P(0, y, 1.6)[1], 0, P(0, y, 10)[1]); q.addColorStop(0, mix(C.bg, C.hyd, 0.36)); q.addColorStop(0.3, mix(C.bg, "#A8A24A", 0.5)); q.addColorStop(1, mix(C.bg, br, 0.95)); poly(g, a, q); line(g, a.slice(1, -1), alpha(C.ink, 0.28), 1); }
    poly(g, [P(2, 0, 0), P(2, 1, 0), P(2, 1, 2), P(2, 0, 2)], mix(C.bg, C.hyd, 0.24)); line(g, [P(0, 0, 0), P(2, 0, 0), P(2, 1, 0)], C.sys, 2.6);
    // the ticked lines round each quadrangle
    const on = (x, y) => P(x, y, el(x, y)), rule = (a, b) => { const q = []; for (let i = 0; i <= 20; i++) { const v = on(lerp(a[0], b[0], i / 20), lerp(a[1], b[1], i / 20)); q.push(v); line(g, [[v[0], v[1] - 3], [v[0], v[1] + 3]], alpha(C.ink, 0.7), 1.1); } line(g, q, alpha(C.ink, 0.85), 1.6); };
    for (const x of [0, 1, 2]) rule([x, 0], [x, 1]); for (const x of [0, 1]) rule([x, 0], [x + 1, 0]);
    // the tower, with its wires
    const tb = on(...Q[1]), tt = P(...Q[1], TOP[1]), w = 4 * z; for (const d of [-1, 1]) line(g, [[tb[0] + d * 0.12 * s, tb[1] + 3], [tt[0], lerp(tb[1], tt[1], 0.8)]], alpha(C.ink, 0.35), 1); line(g, [[tb[0] - w, tb[1]], tt, [tb[0] + w, tb[1]]], C.ink, 2.2); disc(g, ...tt, 3 * z, C.power);
    // the two sheets and what each one is made of
    const st = [[[0.03, 0.12], [0.24, 0.27], [0.31, 0.35], [0.46, 0.51]], [[0.64, 0.68], [0.69, 0.71], [2, 3], [0.72, 0.745]]], add = [1, 2];
    const S = [0, 1].map((q) => { const t = st[q].map((a) => seg(p, ...a)), e = TOP[q] + 1 + (q ? 0 : 2), h = lerp(15.5, TOP[q], t[0]) + t[1] + 2 * t[2] + (UP[q] - e) * t[3], see = q ? seg(p, 0.62, 0.64) : 1 - 0.65 * seg(p, 0.58, 0.63); return { q, t, e, h, see }; });
    for (const { q, t, e, h, see } of S) fade(g, see, () => {
      const [x, y] = Q[q], sx = x + (q ? 0.2 : 0.26), y0 = P(sx, y, el(sx, y)), bar = (a, b, c) => line(g, [P(sx, y, a), P(sx, y, b)], c, 8 * z, { cap: "butt" }), top = P(x, y, TOP[q]);
      const m = TOP[q]; fade(g, q ? t[0] * (1 - seg(p, 0.78, 0.8)) : seg(p, 0.18, 0.22), () => { line(g, [y0, P(sx, y, 15)], C.ink, 2); for (let i = 3; i <= 15; i++) { const v = P(sx, y, i); line(g, [v, [v[0] + 9 * z, v[1]]], C.ink, 1.6); } line(g, [top, P(sx, y, m)], alpha(C.ink, 0.7), 1.4, { dash: [3, 4] }); bar(m, m + t[1], C.accent); bar(m + 1, m + 1 + 2 * t[2], C.sys); bar(e, lerp(e, UP[q], t[3]), C.ink); if (t[3] > 0.9) { const v = P(sx, y, UP[q]); line(g, [[v[0] - 9 * z, v[1]], [v[0] + 14 * z, v[1]]], C.ink, 3); } });
      if (!q && t[2] > 0.02) line(g, [top, P(x, y, m + 1.7 * t[2])], C.sys, 3);
      poly(g, [P(q, 0, h), P(q + 1, 0, h), P(q + 1, 1, h), P(q, 1, h)], alpha(C.ctrl, 0.2), C.ctrl, 2); disc(g, ...P(sx, y, h), 4 * z * (q ? 1 - seg(p, 0.78, 0.8) : seg(p, 0.18, 0.22)), C.ctrl, C.ink); if (t[0] > 0.95 && p < (q ? 0.7 : 0.2)) disc(g, ...top, 9 * z, null, C.ink, 2);
      fade(g, t[3] * (1 - (q ? seg(p, 0.78, 0.8) : seg(p, 0.58, 0.6))), () => { const v = P(q + (q ? 0.14 : 0.36), 0.78, h), u = 15 * z * Math.sqrt(f[2]); const b = label(g, env.t("آلاف"), v[0], v[1], { s: u, w: 700, c: C.ink }); label(g, env.t("مئات"), v[0] + b[2] / 2 + 3, v[1] - u * 0.55, { s: u * 0.66, w: 700, c: C.ink, a: "left" }); T.keep([v[0] - b[2] / 2, v[1] - u, b[2] + u * 2.4, u * 1.6]); });
    });
    // your airplane: at the figure, then above it by your own margin
    const [x, y] = Q[1], L = 0.4 * s, k = seg(p, 0.9, 0.96), at = (u, h, o) => { const v = P(u, y, h); side(g, ...v, L, 0, C, { flip: true, prop: true, ...o }); return v; };
    const in5 = seg(p, 0.79, 0.87), a0 = P(x, y, UP[1]); fade(g, k * 0.5, () => at(x, UP[1], { edge: C.power })); const a1 = in5 > 0 ? at(lerp(0.4, x, in5), UP[1] + 6 * k) : a0; if (k > 0.8) arrow(g, a0[0], a0[1] - L * 0.17, a0[0], a1[1] + L * 0.2, C.hyd, 4, 11);
    // names
    const N = (t, q, at, d, c = C.ink) => T(t, q[0], q[1], { at, d: d * z, c, w: 700 }), J = (q, h) => { const v = P(Q[q][0] + (q ? 0.2 : 0.26), Q[q][1], h); return [v[0] + 6 * z, v[1]]; };
    if (p < 0.17) N("سطح البحر", P(0.5, 0, 0), "b", 3, C.sys); if (p > 0.11 && p < 0.2) N("أعلى نقطة", P(...Q[0], TOP[0]), "tlr", 10);
    if (p > 0.26 && p < 0.42) N("خطأ محتمل", J(0, TOP[0] + 0.5), "r", 10, C.accent); if (p > 0.34 && p < 0.42) N("عائق غير مرسوم", P(...Q[0], TOP[0] + 1.2), "lb", 8, C.sys);
    if (p > 0.5 && p < 0.59) N("المئة التالية", J(0, UP[0]), "tr", 10); if (p > 0.67 && p < 0.79) N("البرج هو الأعلى", tb, "b", 8); if (p > 0.74 && p < 0.79) N("هامش أصغر", J(1, TOP[1] + 0.9), "r", 10, C.accent);
    if (k > 0.9) { N("على الرقم تماماً", [a0[0] + L * 0.36, a0[1]], "rb", 8, C.power); N("هامشك أنت", [a0[0], (a0[1] + a1[1]) / 2], "rl", 10, C.hyd); }
  },
};
