// E282: one leg that folds, seen from the side (nose to the left) with its trunnion, hinged brace, actuator and squat switch (AF Figures 13-32 to 13-36, 13-39, 13-40), and beside it the fixed spring leg of the 172S in its fairing.
// In flight the fixed leg pays with drag, which grows with the square of the speed; the folding one pays with weight at every speed (AF pp. 13-5 and 13-17). Then the pump fails and the leg falls and locks. No scale, no numbers.
import { cl, seg, lerp, split, fit, tags, box, disc, poly, line, arrow, ground, wheel, wind, lamp, lever, cross, axes, plot, fade, alpha, mix, curve } from "../draw.js";
const NAMES = { "محور الدوران": "Trunnion", "الدعامة": "Brace", "مقفلة": "Locked", "مفتاح الوزن": "Squat switch", "الأسطوانة": "Actuator", "التجويف": "Wheel well", "سيسنا 172S": "Cessna 172S", "المقاومة": "Drag", "ثمن وزن الآلية": "Price of the weight", "السرعة": "Airspeed", "الوزن": "Weight", "المقبض": "Handle", "المضخة معطلة": "Pump failed" }, K = Object.keys(NAMES);
const two = (a, b, L, s) => { const x = b[0] - a[0], y = b[1] - a[1], d = Math.hypot(x, y) || 1, h = Math.sqrt(Math.max(0, L * L - d * d / 4)) * s; return [(a[0] + b[0]) / 2 + y / d * h, (a[1] + b[1]) / 2 - x / d * h]; };
export default {
  id: "gear_fold", kind: "model", dur: 30, labels: NAMES, facts: [],
  draw(g, W, Hh, p, C, env) {
    const [A, B] = split(W, Hh, 0.6), T = tags(g, W, Hh, C, env), f = fit(A, 262, 203, 5), s = f.s, metal = mix(C.panel, C.struct, 0.75), dark = mix(C.bg, C.struct, 0.3);
    const lift = seg(p, 0.31, 0.37) * (1 - seg(p, 0.87, 0.93)), up = seg(p, 0.4, 0.51) * (1 - seg(p, 0.7, 0.8)), fly = seg(p, 0.33, 0.4) * (1 - seg(p, 0.88, 0.94)), v = lerp(0.3, 1, seg(p, 0.53, 0.63)) * (1 - 0.72 * seg(p, 0.66, 0.7)), fail = p > 0.655, drop = fail && p < 0.86, k = p * 2600;
    const F = (i, x, y, at, o) => T(K[i], f.X(x), f.Y(y + 8), { at, d: 10, ...o }), a = up * 1.5, R = (x, y) => [130 + x * Math.cos(a) - y * Math.sin(a), 64 + x * Math.sin(a) + y * Math.cos(a)], sq = 1 - lift;   // the leg turns forward about its trunnion at (130, 64)
    // air, and the ground that falls away
    if (fly > 0.02) fade(g, fly, () => { wind(g, [0, 0, W, Hh], 0, k * v, alpha(C.ctrl, 0.55), { n: 26, len: 10 + 26 * v }); });
    g.save(); g.translate(f.ox, f.oy); g.scale(s, s); g.translate(0, 8);
    const far = alpha(C.muted, cl(1 - lift * 1.7, 0, 1)), G = 185 + 26 * lift; line(g, [[-6, G], [268, G]], far, 3);
    // the belly, cut open: the well in front of the trunnion
    poly(g, [[0, 12], [262, 12], [262, 88], [146, 88], [146, 24], [14, 24], [14, 88], [0, 88]], dark, C.muted, 1.4); box(g, 14, 24, 132, 64, 1, C.bg); line(g, [[14, 88], [14, 24], [146, 24], [146, 88]], C.muted, 1.4);
    // actuator above, brace in front, then the leg
    const E = R(0, -26), H = [226, 40], u = Math.atan2(E[1] - H[1], E[0] - H[0]), L = Math.hypot(E[0] - H[0], E[1] - H[1]), q = (d) => [H[0] + Math.cos(u) * d, H[1] + Math.sin(u) * d], run = p > 0.385 && p < 0.52 ? 1 : 0;
    box(g, 142, 26, 88, 40, 1, C.bg); line(g, [H, q(66)], metal, 15); line(g, [q(4), q(62)], mix(C.bg, C.hyd, 0.28), 9); if (run) line(g, [q(L - 34), q(63)], C.hyd, 9); line(g, [q(L - 34), E], C.ink, 4); line(g, [q(L - 34), q(L - 30)], C.ink, 11); disc(g, H[0], H[1], 4.5, C.ink);
    const J = R(-4, 48), Q = [66, 40], M = two(Q, J, 40.6, up > 0.002 ? 1 : -0.1), hot = p < 0.16 || p > 0.8 && p < 0.86, bc = hot ? C.accent : metal;
    line(g, [Q, M, J], C.ink, 9); line(g, [Q, M, J], bc, 6); for (const z of [Q, M, J]) disc(g, z[0], z[1], 4.5, C.ink); 
    const w = R(0, 100 - 10 * sq), S = R(0, 56), O = R(0, 0); line(g, [S, w], C.ink, 7); line(g, [E, O, S], metal, 15); line(g, [E, O, S], C.struct, 11); wheel(g, w[0], w[1], 21, a, C); disc(g, O[0], O[1], 8, C.panel, C.ink, 3);
    const sw = p > 0.16 && p < 0.4, n = R(9, 50), m = R(9, 64 - 6 * sq), h = R(9, 78 - 10 * sq); line(g, [m, h], C.ink, 2.5); box(g, n[0] - 5, n[1] - 5, 10, 10, 2, sw ? sq > 0.5 ? C.caution : C.hyd : metal, C.ink, 1.2);
    // the door closes under the wheel
    const D = seg(p, 0.5, 0.54) * (1 - seg(p, 0.68, 0.71)), da = (1 - D) * 1.5; line(g, [[14, 88], [14 + 130 * Math.cos(da) * lerp(0.35, 1, D), 88 + 130 * Math.sin(da) * lerp(0.35, 1, D)]], C.struct, 5);
    if (drop && up > 0.02) { arrow(g, w[0], w[1], w[0], w[1] + 40, C.accent, 4, 10); arrow(g, w[0] - 62, w[1] - 2, w[0] - 25, w[1] - 2, C.ctrl, 4, 10); }
    // handle and light
    box(g, 170, 98, 86, 56, 7, C.panel, C.muted); const hv = p > 0.19 && p < 0.29 ? 0.16 * Math.abs(Math.sin((p - 0.19) * 94)) : seg(p, 0.37, 0.39) * (1 - seg(p, 0.66, 0.675)); lever(g, 194, 126, 38, hv, C); disc(g, 194, 145 - 38 * hv, 8, mix(C.bg, C.struct, 0.3), C.ink, 2);
    const mov = up > 0.002 && up < 0.998; lamp(g, 230, 126, 9, mov ? C.caution : C.hyd, up < 0.998 ? 1 : 0, C); if (sw && p < 0.31) cross(g, 212, 112, 7, C, C.caution);
    if (fly * D > 0.05) for (const y of [100, 116]) arrow(g, 20, y, 150, y, alpha(C.ctrl, fly * D), 2.4, 8);
    g.restore();
    if (p < 0.16) { F(0, 130, 64, "r", { d: 16 }); F(1, M[0] - 5, M[1] + 3, "l", { c: C.accent, d: 12 }); F(2, (M[0] + J[0]) / 2 - 4, (M[1] + J[1]) / 2 + 6, "l", { c: C.accent, d: 14, s: 12 }); }
    else if (p < 0.31) { F(3, n[0], n[1], "l", { c: C.caution, d: 26 }); F(11, 213, 154, "b", { d: 8 }); }
    else if (p < 0.4) F(3, n[0], n[1], "l", { c: C.hyd, d: 26 });
    else if (p < 0.53) F(4, 190, 12, "t", { c: C.hyd, d: 4 });
    else if (p < 0.655) F(5, 80, 12, "t", { d: 4 });
    else if (p < 0.86) { F(12, 213, 154, "b", { c: C.caution, d: 8 }); if (up > 0.02 && up < 0.7) F(10, w[0] - 10, w[1] + 20, "l", { c: C.accent, d: 14, s: 12 }); else if (p > 0.8) F(2, M[0], M[1] + 6, "bl", { c: C.accent }); }
    // the fixed leg of the 172S: nothing to move, a fairing round it; drag grows with the square of the speed
    const wide = B[2] < W * 0.9, sh = seg(p, 0.5, 0.55), P = wide ? [B[0], B[1], B[2], B[3] * lerp(1, 0.52, sh)] : [B[0], B[1], B[2] * lerp(1, 0.42, sh), B[3]], Z = wide ? [B[0], B[1] + B[3] * 0.52, B[2], B[3] * 0.48] : [B[0] + B[2] * 0.42, B[1], B[2] * 0.58, B[3]], z = fit([P[0], P[1] + 2, P[2], P[3] - 22], 150, 96, 4);
    g.save(); g.translate(z.ox, z.oy); g.scale(z.s, z.s); line(g, [[4, 95 + lift * 9], [146, 95 + lift * 9]], far, 3);
    poly(g, [[0, 0], [150, 0], [150, 16], [0, 20]], dark, C.muted, 1.4); const y = 3 * sq; poly(g, [[62, 18], [78, 18], [74, 62 - y], [62, 62 - y]], C.struct, C.muted, 1.2); wheel(g, 64, 80, 15, 0, C); poly(g, curve([[34, 74 - y], [44, 60 - y], [66, 55 - y], [100, 62 - y], [134, 74 - y], [100, 84 - y], [60, 87 - y], [40, 84 - y], [34, 74 - y]], 6), mix(C.bg, C.struct, 0.75), p > 0.88 ? C.accent : C.ink, p > 0.88 ? 3 : 1.6);
    if (fly > 0.4 && v > 0.4) arrow(g, 112, 40, 112 + 36 * v * v + 3, 40, C.accent, 4, 9); g.restore();
    T(K[6], z.X(75), z.Y(98), { at: "b", d: 5, w: 700, c: p > 0.88 ? C.accent : C.ink }); if (fly > 0.4 && p > 0.53 && p < 0.625 && v > 0.4) T(K[7], z.X(112), z.Y(40), { at: "t", d: 7, c: C.accent, s: 12 });
    const on = seg(p, 0.53, 0.56);
    if (on > 0) fade(g, on, () => { box(g, ...Z, 0, C.bg); const q = axes(g, [Z[0] + 14, Z[1] + 20, Z[2] - 34, Z[3] - 42], C, { xn: env.t(K[9]) }), t = seg(p, 0.55, 0.63); plot(g, q, (x) => 0.94 * x * x, t, C.accent); plot(g, q, (x) => 0.3 - 0.12 * x, t, C.hyd); if (t > 0.9) { T(K[8], q.X(0.3), q.Y(0.3), { at: "t", d: 6, c: C.hyd, s: 12, mw: Z[2] * 0.56 }); T(K[7], q.X(0.86), q.Y(0.7), { at: "l", d: 8, c: C.accent, s: 12 }); } });
  },
};
