// P124: one throttle setting holds level flight at two speeds, a slow one and a fast one. The same pull on both: the fast aircraft slows toward the bottom of the curve, needs less than it has, and climbs; the slow one
// slows away from the bottom, needs more than it has, and sinks. The throttle and a lower nose bring the slow one back over the bottom.
import { seg, lerp, alpha, mix, split, z1, tags, side, sky, land, hills, line, arrow, poly, disc, fade, axes, plunger } from "../draw.js";
const need = (v) => (v * v * v + 3 / v) / 4;   // the power for level flight: 1 at the speed 1, where it is least
export default {
  id: "same_pull", kind: "diagram", dur: 26,
  labels: { "القدرة اللازمة": "Power needed", "القدرة": "Power", "السرعة": "Airspeed", "قدرة الخانق": "Power you have", "البطيئة": "Slow", "السريعة": "Fast", "أقل قدرة": "Least power", "فائض": "Extra", "نقص": "Short", "تصعد": "Climbs", "تهبط": "Sinks", "المنطقة المعكوسة": "Reversed region", "الخانق": "Throttle" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.42), z = z1(W, H), T = tags(g, W, H, C, env), wide = B[0] > 0;
    const two = seg(p, 0.19, 0.25), pf = seg(p, 0.37, 0.45), ps = seg(p, 0.57, 0.65), fix = seg(p, 0.79, 0.93), vf = lerp(1.265, 1.07, pf), vs = lerp(lerp(0.757, 0.665, ps), 1.0, fix), av = lerp(1.1, 1.4, seg(p, 0.78, 0.84));
    // above: the two aircraft, one lane each, on one height at the start
    sky(g, ...A, C); g.save(); g.beginPath(); g.rect(...A); g.clip(); hills(g, A[0], A[1] + A[3], A[2], A[3] * 0.2, C, { k: p * 2 }); g.restore(); const y0 = A[1] + A[3] * (wide ? 0.48 : 0.5), up = A[3] * 0.24, hf = up * seg(p, 0.42, 0.54), hs = -up * seg(p, 0.62, 0.75) + up * 0.9 * seg(p, 0.85, 1), len = Math.min(A[2] * 0.36, 150 * z);
    line(g, [[A[0] + 6, y0], [A[0] + A[2] - 6, y0]], alpha(C.ink, 0.5), 1.3, { dash: [5, 5] });
    const craft = (k, x, h, a, nm, on) => fade(g, on, () => { side(g, x, y0 - h, len, a, C, { prop: true }); T(nm, x + len * 0.12, A[1] + 6, { at: "b", d: 0, c: k }); }), xs = A[0] + A[2] * 0.24, xf = A[0] + A[2] * 0.69;
    const e0 = seg(p, 0.01, 0.11), first = seg(p, 0, 0.01) * (1 - seg(p, 0.165, 0.19)); fade(g, first, () => side(g, lerp(xs, xf, e0), y0, len, lerp(18, 0, e0), C, { prop: true }));
    craft(C.accent, xs, hs, 9 + 7 * ps * (1 - fix) - 5 * fix, "البطيئة", two); craft(C.hyd, xf, hf, 1 + 5 * pf, "السريعة", two * (1 - seg(p, 0.77, 0.82) * 0.65));
    const go = (x, h, c, t, on) => { if (on > 0) fade(g, on, () => { arrow(g, x + len * 0.76, y0, x + len * 0.76, y0 - h, c, 4 * z, 11 * z); }); if (on > 0.6) T(t, x + len * 0.76, y0 - h, { at: h > 0 ? "t" : "b", d: 5, c }); };
    go(xf - len * 0.02, up * 0.95, C.hyd, "تصعد", seg(p, 0.43, 0.47) * (1 - seg(p, 0.55, 0.57))); go(xs, -up * 0.95, C.power, "تهبط", seg(p, 0.64, 0.68) * (1 - seg(p, 0.77, 0.79)));
    // below: the power that level flight needs, and the power that the throttle gives
    const b = [B[0] + 34 * z, B[1] + 14 * z, B[2] - 48 * z, B[3] - (wide ? 74 : 40) * z], X = (v) => b[0] + (v - 0.55) / 0.95 * b[2], Y = (w) => b[1] + b[3] - (w - 0.88) / 0.62 * b[3], cv = (a, e) => { const q = []; for (let i = 0; i <= 40; i++) { const v = lerp(a, e, i / 40); q.push([X(v), Y(need(v))]); } return q; };
    fade(g, seg(p, 0.7, 0.74), () => poly(g, [[X(0.6), b[1]], [X(1), b[1]], [X(1), b[1] + b[3]], [X(0.6), b[1] + b[3]]], alpha(C.power, 0.13))); axes(g, b, C); T("السرعة", b[0] + b[2], b[1] + b[3], { at: "bl", d: 7, c: C.muted }); T("القدرة", b[0], b[1] - 2, { at: "r", d: 6, c: C.muted });
    line(g, cv(0.6, lerp(0.61, 1.47, e0)), C.ctrl, 3.4 * z); if (p > 0.11) T("القدرة اللازمة", X(1.45), Y(need(1.45)), { at: "l", d: 9, c: C.ctrl }); if (p > 0.1 && p < 0.35) { disc(g, X(1), Y(1), 4.5 * z, C.ctrl); T("أقل قدرة", X(1), Y(1), { at: "b", d: 8, c: C.ctrl }); }
    fade(g, two, () => line(g, [[b[0], Y(av)], [b[0] + b[2], Y(av)]], C.sys, 2.6)); if (two > 0.6) T("قدرة الخانق", X(1.02), Y(av), { at: "t", d: 5, c: C.sys });
    if (first > 0) fade(g, first, () => { const v = lerp(0.61, 1.47, e0); disc(g, X(v), Y(need(v)), 6.5 * z, C.ink, C.bg, 2); }); const dot = (v, c, on) => fade(g, on, () => { const e = av - need(v), k = e > 0 ? C.hyd : C.power; if (Math.abs(e) > 0.012) line(g, [[X(v), Y(av)], [X(v), Y(need(v))]], k, 7 * z); disc(g, X(v), Y(need(v)), 6.5 * z, c, C.bg, 2); });
    dot(vf, C.hyd, two * (1 - seg(p, 0.77, 0.82) * 0.65)); dot(vs, C.accent, two); const lb = (v, c, t) => T(t, X(v), Y((av + need(v)) / 2), { at: "rl", d: 9, c }); if (pf > 0.8 && p < 0.77) lb(vf, C.hyd, "فائض"); if (ps > 0.8 && p < 0.78) lb(vs, C.power, "نقص"); if (p > 0.95) lb(vs, C.hyd, "فائض");
    if (p > 0.73 && p < 0.86) T("المنطقة المعكوسة", X(0.8), b[1] + b[3], { at: "t", d: 8, c: C.power });
    if (wide) { const ty = H - 20 * z, x = B[0] + 66 * z; plunger(g, x, ty, 8 * z, lerp(0.45, 0.05, seg(p, 0.78, 0.84)), C, C.accent); T.keep([x - 46 * z, ty - 12 * z, 60 * z, 24 * z]); T("الخانق", x + 10 * z, ty, { at: "r", d: 6, c: C.muted }); }
    line(g, wide ? [[B[0], 10], [B[0], H - 10]] : [[10, B[1]], [W - 10, B[1]]], C.line, 1.2);
  },
};
