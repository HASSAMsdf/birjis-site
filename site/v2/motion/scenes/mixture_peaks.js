// E147: the mixture knob is pulled out; a point walks along two curves (power, exhaust temperature) from rich to lean, and in the cylinder the dots of fuel left over become empty circles of air.
import { cl, seg, lerp, alpha, mix, split, z1, tags, axes, plot, line, box, disc, plunger, fade } from "../draw.js";
const R0 = 0.05, R1 = 0.102, pw = (r) => (r < 0.0725 ? 1 - 0.62 * ((0.0725 - r) / 0.0225) ** 1.7 : r > 0.08 ? 1 - 0.3 * ((r - 0.08) / 0.022) ** 1.5 : 1), hot = (r) => 1 - 0.5 * Math.abs((r - 0.067) / 0.035) ** 1.5;
export default {
  id: "mixture_peaks", kind: "diagram", dur: 20,
  labels: { "القدرة": "Power", "حرارة العادم": "Exhaust temperature", "غني": "Rich", "فقير": "Lean", "وقود زائد": "Fuel left over", "هواء زائد": "Air left over", "لا زيادة": "Nothing left over", "ممنوع بالدليل": "Not approved", "الخليط": "Mixture", "ضبط الدليل": "Manual's setting", "ينقص الوقود": "Less fuel" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.55), z = z1(W, H), T = tags(g, W, H, C, env), S = [[0, 0.1], [0.2, 0.32, 0.0768], [0.42, 0.54, 0.067], [0.62, 0.72, 0.058], [0.82, 0.93, 0.0715]];
    let r = 0.1; for (let i = 1; i < 5; i++) r = lerp(r, S[i][2], seg(p, S[i][0], S[i][1]));
    // the chart: rich on the right, lean on the left
    const b = [A[0] + 16 * z, A[1] + Math.max(26, 34 * z), A[2] - 32 * z, A[3] - Math.max(26, 34 * z) - Math.max(24, 28 * z)], X = axes(g, b, C), u = (q) => (q - R0) / (R1 - R0), f = (k) => (v) => 0.06 + 0.86 * ((k ? hot : pw)(R0 + v * (R1 - R0)) - 0.3) / 0.7, zone = seg(p, 0.6, 0.66);
    fade(g, 0.25 + 0.75 * zone, () => { g.fillStyle = alpha(C.power, 0.13); g.fillRect(X.X(0), X.Y(1), X.X(u(0.0665)) - X.X(0), X.Y(0) - X.Y(1)); line(g, [[X.X(u(0.0665)), X.Y(0)], [X.X(u(0.0665)), X.Y(1)]], alpha(C.power, 0.7), 1.4, { dash: [5, 4] }); });
    plot(g, X, f(1), 1, C.sys, { dot: false, w: 3 }); plot(g, X, f(0), 1, C.accent, { dot: false, w: 3 });
    const v = u(r), px = X.X(v), Y = [X.Y(f(0)(v)), X.Y(f(1)(v))]; line(g, [[px, X.Y(0)], [px, X.Y(1) - 4]], alpha(C.ink, 0.6), 1.5); disc(g, px, Y[0], 6 * z, C.accent, C.bg, 2); disc(g, px, Y[1], 6 * z, C.sys, C.bg, 2);
    T.keep([px - 9 * z, Math.min(...Y) - 8 * z, 18 * z, Math.abs(Y[0] - Y[1]) + 16 * z]); T("القدرة", X.X(0.86), X.Y(f(0)(0.86)), { at: "t", d: 7, c: C.accent }); T("حرارة العادم", X.X(0.84), X.Y(f(1)(0.84)), { at: "b", d: 9, c: C.sys });
    T("غني", X.X(1), X.Y(0), { at: "b", d: 5, c: C.muted }); T("فقير", X.X(0), X.Y(0), { at: "b", d: 5, c: C.muted }); if (zone > 0.5 && p < 0.84) T("ممنوع بالدليل", X.X(u(0.0585)), X.Y(0.16), { at: "c", c: C.power });
    if (p > 0.92) T("ضبط الدليل", px, X.Y(1) - 4, { at: "t", d: 4, c: C.ink });
    // the cylinder: fifteen circles of air, always the same; the fuel dots change with the ratio
    const n = 15 * r / 0.067, bw = Math.min(B[2] * 0.66, 300 * z), bh = Math.min(B[3] - 48 * z, bw * 0.52), bx = B[0] + B[2] * 0.06, by = B[1] + (B[3] - bh) / 2 - 6 * z, d = Math.min(bw / 9.2, bh / 3.7), warm = cl((hot(r) - 0.5) / 0.5, 0, 1);
    box(g, bx, by, bw, bh, 8, mix(C.panel, C.accent, 0.05 + 0.3 * warm), C.struct, 3);
    for (let i = 0; i < 15; i++) { const c = [bx + d * 0.95 + (i % 5) * d * 1.12, by + bh / 2 + (((i / 5) | 0) - 1) * d * 1.12], k = cl(n - i, 0, 1); disc(g, ...c, d * 0.46, alpha(C.ink, 0.1), k < 0.5 ? C.ink : alpha(C.ink, 0.55), k < 0.5 ? 2.6 : 1.6); if (k > 0) disc(g, ...c, d * 0.24 * k, C.fuel); }
    for (let i = 0; i < 9; i++) { const k = cl(n - 15 - i, 0, 1); if (k > 0) disc(g, bx + d * (6.75 + 0.8 * ((i / 3) | 0)), by + bh / 2 + ((i % 3) - 1) * d * 1.12, d * 0.24 * k, C.fuel, C.ink, 1.2); }
    const ov = n - 15, nm = ov > 0.8 ? "وقود زائد" : ov < -0.8 ? "هواء زائد" : "لا زيادة"; T.keep([bx, by, bw, bh]); T(nm, ov > 0.8 ? bx + d * 7.5 : bx + d * 3.2, by + bh, { at: "b", d: 6, c: ov > 0.8 ? C.fuel : C.ink });
    // the red knob
    const kx = bx + bw + (B[0] + B[2] - bx - bw) * 0.82, ky = by + bh / 2, kr = 13 * z, pull = cl((0.1 - r) / 0.055, 0, 1); plunger(g, kx, ky, kr, 0.08 + pull * 0.8, C, C.power); T("الخليط", kx - kr * 1.4, ky + kr * 1.3, { at: "b", d: 6, c: C.muted });
  },
};
