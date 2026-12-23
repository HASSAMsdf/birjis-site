// E067: the piston stands at the top of its compression stroke, air comes in through the plug hole, and the second gauge drops as the air finds a way out: exhaust valve, intake valve, rings.
import { cl, seg, lerp, alpha, mix, split, z1, tags, dial, pipe, cylinder, label, line, box, arrow, fade } from "../draw.js";
export default {
  id: "compression_test", kind: "diagram", dur: 20,
  labels: { "النقطة الميتة العليا": "Top dead center", "الضغط الداخل": "Air in", "الضغط المحبوس": "Air held", "الفتحة الضيقة": "Orifice", "أنبوب العادم": "Exhaust pipe", "مدخل الهواء": "Air inlet", "متنفس علبة المرفق": "Crankcase breather", "الصمامان مغلقان": "Both valves closed" },
  facts: ["compression.test_pressure"],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.58), z = z1(W, H), T = tags(g, W, H, C, env), s = Math.min(A[3] / 3.15, A[2] / 3.4), x = A[0] + A[2] * 0.5, y = A[1] + A[3] - s * 0.62;
    const inP = seg(p, 0.24, 0.38), ex = seg(p, 0.55, 0.6) - seg(p, 0.69, 0.71), it = seg(p, 0.71, 0.75) - seg(p, 0.84, 0.86), rg = seg(p, 0.86, 0.9), leak = Math.max(ex, it, rg), top = y - s * 1.98;
    const o = cylinder(g, x, y, s, lerp(205, 360, seg(p, 0.02, 0.18)), C, { fill: mix(C.bg, C.sys, 0.2 + 0.6 * inP) });
    // the ways out: the exhaust side (right), the intake side (left), past the rings down into the crankcase
    const k = p * 700, out = (pts, a) => { if (a > 0.02) fade(g, a, () => { pipe(g, pts, C, C.accent, 1, k, { w: 4 * z, gap: 16, bare: true }); const n = pts.length; arrow(g, ...pts[n - 2], ...pts[n - 1], C.accent, 2.4, 9); }); };
    const eX = [x + s * 0.23, top], iX = [x - s * 0.23, top], up = top - s * 0.14; line(g, [[eX[0] + s * 0.12, up], [x + s * 1.15, up]], C.struct, 2); line(g, [[iX[0] - s * 0.12, up], [x - s * 1.15, up]], C.struct, 2);
    out([[eX[0], top + 4], [eX[0] + s * 0.18, up - 6], [x + s * 1.2, up - 6]], ex); out([[iX[0], top + 4], [iX[0] - s * 0.18, up - 6], [x - s * 1.2, up - 6]], it); out([[x + o.bw - 3, o.py - s * 0.3], [x + o.bw - 3, o.py + s * 0.5], [x + s * 0.75, y + s * 0.1], [x + s * 1.25, y + s * 0.1]], rg);
    // the hose from the tester to the plug hole in the middle of the head
    const hx = x, wide = B[0] > 0, r = Math.min(B[2] / 5.2, B[3] / 3), gy = B[1] + B[3] * (wide ? 0.5 : 0.47), g1 = [B[0] + B[2] * 0.76, gy], g2 = [B[0] + B[2] * 0.26, gy];
    const held = inP * (0.985 - 0.32 * ex - 0.26 * it - 0.4 * rg), hose = wide ? [[g2[0], gy - r], [g2[0], top - s * 0.52], [hx, top - s * 0.52], [hx, top]] : [[g2[0], gy - r], [g2[0], A[1] + A[3] + 6], [A[0] + 12, A[1] + A[3] + 6], [A[0] + 12, top - s * 0.52], [hx, top - s * 0.52], [hx, top]];
    pipe(g, [[B[0] + B[2] - 4, gy], [g2[0], gy]], C, C.sys, seg(p, 0.22, 0.3), k, { w: 4 * z }); pipe(g, hose, C, C.sys, seg(p, 0.26, 0.38), k, { w: 4 * z });
    const m = (g1[0] + g2[0]) / 2; box(g, m - 7, gy - 13, 14, 26, 3, C.panel, C.ink, 1.6); line(g, [[m - 3, gy], [m + 3, gy]], C.accent, 2.4);
    dial(g, ...g1, r, inP * 0.8, C, { c: C.sys }); dial(g, ...g2, r, held * 0.8, C, { c: leak > 0.1 ? C.accent : C.sys });
    for (const q of [g1, g2]) T.keep([q[0] - r, q[1] - r, 2 * r, 2 * r]); T.keep([x - s * 0.7, top - s * 0.3, s * 1.4, s * 2.2]);
    T("الضغط الداخل", g1[0], gy + r, { at: "b", d: 5, c: C.muted }); T("الضغط المحبوس", g2[0], gy + r, { at: "b", d: 5, c: leak > 0.1 ? C.accent : C.ink }); T("الفتحة الضيقة", m, gy - 13, { at: "tT", d: r - 8, lead: true, c: C.muted });
    if (inP > 0.98) label(g, env.fact("compression.test_pressure"), g1[0], gy - r * 0.45, { s: Math.max(11, r * 0.27), w: 700, c: C.ink });
    if (p > 0.17 && p < 0.55) T("النقطة الميتة العليا", x + o.bw, o.py, { at: "r", d: s * 0.42, c: C.accent, mw: A[2] / 2 - s * 0.95 }); if (p > 0.17 && p < 0.42) T("الصمامان مغلقان", x + s * 0.4, up - 4, { at: "r", d: 14, mw: A[2] / 2 - s * 0.5 });
    if (ex > 0.5) T("أنبوب العادم", x + s * 1.2, up - 6, { at: "br", c: C.accent }); if (it > 0.5) T("مدخل الهواء", x - s * 1.2, up - 6, { at: "bl", c: C.accent }); if (rg > 0.5) T("متنفس علبة المرفق", x + s * 1.25, y + s * 0.1, { at: "tb", c: C.accent, mw: A[2] / 2 - 12 });
  },
};
