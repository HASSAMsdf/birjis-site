// P012: the same gust three times. Loaded in front: the centre of gravity is well ahead of the centre of lift, the tail pushes down hard and the nose comes back at once. Bags behind: it comes back
// weaker and slower. Past the rear limit: the nose goes on away.
import { cl, seg, lerp, alpha, split, z1, tags, side, sideAt, sky, arrow, line, box, disc, axes, D2R } from "../draw.js";
const f1 = (u) => Math.exp(-4.6 * u) * Math.cos(13 * u), f2 = (u) => Math.exp(-2 * u) * Math.cos(6.4 * u), f3 = (u) => 1 + 1.35 * u * u, G = 0.07, gust = (f, u) => (u <= 0 ? 0 : u < G ? seg(u, 0, G) : f((u - G) / (1 - G)));
const R = [[0.12, 0.3, f1], [0.44, 0.64, f2], [0.78, 0.97, f3]];
export default {
  id: "cg_gust", kind: "flight", dur: 22,
  labels: { "مركز الثقل": "Center of gravity", "مركز الرفع": "Center of lift", "قوة الذيل": "Tail force", "هبّة ريح": "Gust", "الوضع الأصلي": "Original attitude", "حمل أمامي": "Loaded in front", "أمتعة في الخلف": "Bags in the back", "خارج الحد الخلفي": "Past the aft limit", "الزمن": "Time", "ميل الأنف": "Nose attitude" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, W / H > 1.35 ? 0.56 : 0.57), z = z1(W, H), T = tags(g, W, H, C, env), run = p < 0.34 ? 0 : p < 0.68 ? 1 : 2, u = (i) => cl((p - R[i][0]) / (R[i][1] - R[i][0]), 0, 1), back = 1 - (run < 2 ? seg(p, R[run][1] + 0.01, R[run][1] + 0.05) : 0), v = gust(R[run][2], u(run)) * back;
    const m1 = seg(p, 0.35, 0.42), m2 = seg(p, 0.69, 0.76), cg = lerp(lerp(-0.09, -0.012, m1), 0.06, m2), th = v * 7, col = [C.hyd, C.accent, C.power];
    sky(g, A[0], A[1], A[2], A[3], C); const x = A[0] + A[2] * 0.45, y = A[1] + A[3] * 0.52, len = Math.min(A[2] * 0.8, A[3] * 1.5), r = th * D2R, q = (X, Y) => [x + X * len * Math.cos(r) - Y * len * Math.sin(r), y + X * len * Math.sin(r) + Y * len * Math.cos(r)];
    side(g, x, y, len, th, C, { prop: true, ghost: true });
    // the loads: two in front, bags behind the seats
    { const h = q(-0.02, 0), l = len, m = C.muted; disc(g, h[0], h[1] - l * 0.042, l * 0.019, m); line(g, [[h[0] + l * 0.004, h[1] - l * 0.012], [h[0] + l * 0.008, h[1] + l * 0.03], [h[0] - l * 0.035, h[1] + l * 0.034]], m, l * 0.022); line(g, [[h[0], h[1] - l * 0.008], [h[0] - l * 0.035, h[1] + l * 0.008]], m, l * 0.012); }
    const bag = (X, Y, k) => { if (k < 0.02) return; const h = q(X, Y); g.save(); g.globalAlpha = k; box(g, h[0] - len * 0.026, h[1] - len * 0.022 - (1 - k) * 34 * z, len * 0.052, len * 0.044, 3, C.accent, C.ink, 1.2); g.restore(); }; bag(0.13, 0.03, m1); bag(0.19, 0.022, m1); bag(0.13, -0.016, m2); bag(0.19, -0.024, m2);
    // weight at the centre of gravity, lift at the centre of lift (it carries the weight and the tail's push too), the tail's push down
    const U = A[3] * 0.27, tail = lerp(lerp(1, 0.4, m1), 0.08, m2) * (1 - 0.35 * cl(v, 0, 1)), W0 = q(cg, 0.035), L0 = q(0.02, -0.1), t = sideAt("horizontal_stabilizer", x, y, len, th), w = 3.4 * Math.min(z, 1.4); line(g, [q(0.02, -0.1), q(0.02, 0.035)], alpha(C.hyd, 0.6), 1.4, { dash: [3, 3] });
    const LU = U * (1 + 0.24 * tail); arrow(g, ...L0, L0[0], L0[1] - LU, C.hyd, w, 11); arrow(g, ...W0, W0[0], W0[1] + U, C.ink, w, 11); if (tail > 0.12) arrow(g, t[0], t[1], t[0], t[1] + U * 0.85 * tail, C.ctrl, w, 10); disc(g, ...W0, 6 * z, C.ink, run === 2 && m2 > 0.6 ? C.power : C.accent, 2.6);
    const gu = u(run) > 0 && u(run) < 0.16 ? 1 - Math.abs(u(run) - 0.07) / 0.09 : 0; if (gu > 0) { for (const k of [-0.31, -0.25, -0.19]) { const h = q(k, 0.24); arrow(g, h[0], h[1], h[0], h[1] - U * 0.6 * (0.4 + 0.6 * gu), alpha(C.sys, 0.4 + 0.6 * gu), 3, 9); } }
    T.keep([L0[0] - 8, L0[1] - LU, 16, LU]); T.keep([W0[0] - 8, W0[1] - 8, 16, U]); T("مركز الثقل", W0[0], W0[1] + U, { at: "b", d: 4, c: run === 2 && m2 > 0.6 ? C.power : C.ink }); T("مركز الرفع", L0[0], L0[1] - U * 0.8, { at: "rl", d: 10, c: C.hyd }); if (tail > 0.12) T("قوة الذيل", t[0], t[1] + U * 0.85 * tail, { at: "bl", d: 5, c: C.ctrl }); if (gu > 0.2) T("هبّة ريح", ...q(-0.33, 0.18), { at: "l", d: 4, c: C.sys });
    // the nose's attitude after the gust, one line for each loading
    g.fillStyle = C.bg; g.fillRect(...B); const wide = B[0] > 0, b = [B[0] + 16, B[1] + (wide ? B[3] * 0.16 : 26), B[2] - 32, B[3] * (wide ? 0.7 : 1) - (wide ? 0 : 48)], X = axes(g, b, C, { xn: env.t("الزمن"), yn: env.t("ميل الأنف") }), Y = (k) => X.Y((k + 1) / 3.5); T.keep([b[0] - 6, b[1] - 24, 90 * z, 22]);
    line(g, [[b[0], Y(0)], [b[0] + b[2], Y(0)]], alpha(C.ink, 0.6), 1.4, { dash: [6, 5] }); R.forEach(([, , f], i) => { const e = u(i); if (e <= 0) return; const L = []; for (let k = 0; k <= 60 && k / 60 <= e; k++) L.push([X.X(k / 60 * 0.97), Y(gust(f, k / 60))]); L.push([X.X(e * 0.97), Y(gust(f, e))]); line(g, L, i === run ? col[i] : alpha(col[i], 0.55), i === run ? 3.6 : 2.4); if (i === run) disc(g, ...L[L.length - 1], 5, col[i]); });
    T(["حمل أمامي", "أمتعة في الخلف", "خارج الحد الخلفي"][run], X.X(0.48), Y(wide ? 1.9 : 2.1), { at: "c", c: col[run] }); if (p < 0.34) T("الوضع الأصلي", X.X(0.8), Y(0), { at: "bt", d: 6, c: C.muted });
  },
};
