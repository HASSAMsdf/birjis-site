// P025: the horn goes by the angle, not by the airspeed. The same aircraft slows down three times until its wing needs a large angle of attack: flaps up; full flaps (a lower speed); a steep turn (a higher
// speed). Each time the horn leaves its mark on the airspeed scale, whose green and white arcs come from the manual. Lower the nose and the horn stops.
import { cl, seg, lerp, alpha, z1, tags, side, sideAt, rear, wind, line, disc, radio, poly, box, arrow, D2R } from "../draw.js";
const FL = (p) => seg(p, 0.29, 0.35) - seg(p, 0.53, 0.57), BK = (p) => 45 * (seg(p, 0.58, 0.64) - seg(p, 0.86, 0.95));
export default {
  id: "horn_speeds", kind: "flight", dur: 22,
  labels: { "زاوية الهجوم": "Angle of attack", "الهواء القادم": "Relative wind", "الصفّارة": "Horn", "قلابات مرفوعة": "Flaps up", "قلابات كاملة": "Full flaps", "انعطاف حاد": "Steep turn", "أبطأ": "Slower", "أسرع": "Faster", "القوس الأخضر": "Green arc", "القوس الأبيض": "White arc" },
  facts: ["speed.arc_white", "speed.arc_green"],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, z = z1(W, H), T = tags(g, W, H, C, env), n = (k) => (env.fact(k).match(/\d+/g) || [40, 85]).map(Number), [w0, w1] = n("speed.arc_white"), g0 = n("speed.arc_green")[0], fl = FL(p), bk = BK(p), m = 6;
    // the speed at which the horn sounds: a little above the stall; in the turn the wing carries more, so the stall speed grows with the root of the load
    const s1 = g0 + m, s2 = w0 + m, s3 = g0 / Math.sqrt(Math.cos(45 * D2R)) + m, v = p < 0.28 ? lerp(88, s1, seg(p, 0.02, 0.18)) : p < 0.52 ? lerp(lerp(s1, 80, seg(p, 0.28, 0.33)), s2, seg(p, 0.35, 0.46)) : lerp(lerp(lerp(s2, 100, seg(p, 0.52, 0.6)), s3, seg(p, 0.62, 0.72)), 78, seg(p, 0.86, 1));
    const vs = lerp(lerp(g0, w0, fl) / Math.sqrt(Math.cos(bk * D2R)) + m, 1, 0), a0 = lerp(15, 13, fl), aoa = cl(a0 * (vs / v) ** 2, 2, 15) * (1 - 0.72 * seg(p, 0.8, 0.86)) + 1.5 * seg(p, 0.8, 0.86), on = cl((aoa - a0 * 0.93) / 0.6, 0, 1), top = H * (wide ? 0.6 : 0.58);
    // from the side, the air coming level from the left; from behind, the bank and the flaps
    wind(g, [0, -20, W, top + 40], 0, p * 60 * z * 30, alpha(C.sys, 0.3), { n: 16, len: 20 * z }); const A1 = W * 0.64, len = Math.min(A1 * 0.97, top * 1.45), x = 5 + (A1 - len) / 2 + len * 0.37, y = top * 0.58; side(g, x, y, len, aoa, C, { prop: true, turn: { wing_flaps: 30 * fl }, hi: fl > 0.03 ? { wing_flaps: C.accent } : {} });
    const e = sideAt("wing", x, y, len, aoa), R = len * 0.27, q = [e[0] - Math.cos(aoa * D2R) * R, e[1] - Math.sin(aoa * D2R) * R]; line(g, [e, [e[0] - R, e[1]]], C.sys, 2 * z, { dash: [5, 4] }); line(g, [e, q], C.accent, 2.4 * z); poly(g, [e, [e[0] - R * 0.86, e[1]], [e[0] - Math.cos(aoa * D2R) * R * 0.86, e[1] - Math.sin(aoa * D2R) * R * 0.86]], alpha(on > 0.5 ? C.power : C.accent, 0.4)); disc(g, ...e, 3 * z, C.ink);
    if (on > 0.03) { g.save(); g.globalAlpha = on; radio(g, e[0] + len * 0.05, e[1] - len * 0.02, 34 * z, p * 26, C.power, -Math.PI / 2); g.restore(); }
    const rx = W * 0.83, span = Math.min(W * 0.31, top * 0.95); rear(g, rx, top * 0.52, span, bk, C, { flaps: fl });
    T.keep([x - len * 0.36, y - len * 0.1, len, len * 0.28]); T("زاوية الهجوم", ...q, { at: "tl", d: 5, c: C.accent }); if (on > 0.5) T("الصفّارة", e[0] + len * 0.05 + 30 * z, e[1] - len * 0.02 - 22 * z, { at: "r", d: 4, c: C.power }); else if (p < 0.12 || p > 0.86) T("الهواء القادم", 58 * z, top * 0.9, { at: "r", d: 7, c: C.sys }); arrow(g, 12 * z, top * 0.9, 56 * z, top * 0.9, C.sys, 2.6 * z, 10 * z);
    // the airspeed scale
    const x0 = 16 * z, x1 = W - 16 * z, lo = w0 - 6, hi = 108, X = (k) => lerp(x0, x1, (k - lo) / (hi - lo)), yb = H - 20 * z - T.fs * 1.25; g.fillStyle = C.bg; g.fillRect(0, top, W, H - top); line(g, [[0, top], [W, top]], C.line, 1.5); box(g, x0, yb, x1 - x0, 15 * z, 3, C.panel, C.muted, 1.2); g.fillStyle = C.hyd; g.fillRect(X(g0), yb + 2, x1 - X(g0) - 2, 5 * z); g.fillStyle = C.ink; g.fillRect(X(w0), yb + 8.5 * z, X(w1) - X(w0), 4.5 * z);
    for (let k = lo + 4; k < hi; k += 10) line(g, [[X(k), yb + 15 * z], [X(k), yb + 19 * z]], C.muted, 1.2); poly(g, [[X(v) - 7 * z, yb + 24 * z], [X(v) + 7 * z, yb + 24 * z], [X(v), yb + 11 * z]], on > 0.5 ? C.power : C.accent, C.bg, 1.5);
    // the marks the horn leaves, the slowest highest
    const now = p < 0.27 ? 0 : p < 0.51 ? 1 : 2; [[s1, "قلابات مرفوعة", 0.16, 2], [s2, "قلابات كاملة", 0.44, 3], [s3, "انعطاف حاد", 0.7, 1]].forEach(([k, t, at, row], i) => { if (p < at) return; const ty = yb - row * (top + 22 * z < yb - 66 * z ? 24 : 22) * z, c = i === now && p < 0.8 ? C.power : C.ink; line(g, [[X(k), yb], [X(k), ty]], c, 2.4 * z); disc(g, X(k), ty, 4.5 * z, c); T(t, X(k), ty, { at: "r", d: 9 * z, c }); });
    T("أبطأ", x0, H - T.fs * 0.72, { at: "r", d: 0, c: C.muted, w: 500 }); T("أسرع", x1, H - T.fs * 0.72, { at: "l", d: 0, c: C.muted, w: 500 }); if (p < 0.51) T(p < 0.28 ? "القوس الأخضر" : "القوس الأبيض", X(p < 0.28 ? 98 : 80), yb, { at: "t", d: 3, c: p < 0.28 ? C.hyd : C.ink });
  },
};
