// P015: a sudden full pull, three times, on the chart of airspeed and load, with the wing beside it. Below the maneuvering speed the wing stalls first and the load falls; above it the load passes the limit;
// a lighter aircraft stalls at a lower speed, so its maneuvering speed is lower and the old one no longer protects it.
import { cl, seg, segLin, lerp, alpha, mix, split, z1, tags, axes, arrow, line, poly, disc, box, path, fade } from "../draw.js";
const LIM = 3.8, TOP = 5.4, LT = 90 / 105;
export default {
  id: "va_relief", kind: "diagram", dur: 22,
  labels: { "السرعة": "Airspeed", "معامل الحمل": "Load factor", "سرعة المناورة": "Maneuvering speed", "الحد": "Limit", "هنا ينهار الجناح": "Wing stalls here", "الجناح ينهار": "Wing stalls", "فوق الحد": "Past the limit", "طائرة أخف": "Lighter airplane", "الرفع": "Lift" },
  facts: ["load.normal_pos_flaps_up", "speed.va_2550", "speed.va_1900"],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, W / H > 1.35 ? 0.56 : 0.6), z = z1(W, H), T = tags(g, W, H, C, env), li = seg(p, 0.78, 0.86), k = lerp(1, LT, li), b = [A[0] + 22, A[1] + 34, A[2] - 48, A[3] - 72], X = axes(g, b, C, { xn: "", yn: env.t("معامل الحمل") }), x = (v) => X.X(v / 1.5), y = (n) => X.Y(n / TOP), f = (v) => LIM * (v / k) ** 2;
    T.keep([b[0] - 6, 6, 92 * z, 24]);
    // the flight: speed (1 = the maneuvering speed at maximum weight) and load
    const V = lerp(lerp(lerp(0.55, 0.93, seg(p, 0.02, 0.14)), 1.24, seg(p, 0.48, 0.57)), 0.93, seg(p, 0.76, 0.84)) - 0.1 * seg(p, 0.34, 0.44) * (1 - seg(p, 0.48, 0.57)), n1 = LIM * 0.93 ** 2, n = 1 + (n1 - 1) * (seg(p, 0.2, 0.3) - seg(p, 0.35, 0.42)) + 3.55 * (seg(p, 0.6, 0.69) - seg(p, 0.75, 0.79)) + 3.3 * seg(p, 0.89, 0.97), stall = seg(p, 0.29, 0.32) * (1 - seg(p, 0.42, 0.47)), over = seg(n, LIM, LIM + 0.25);
    // where the wing cannot go, the limit, the forbidden part
    const cv = []; for (let i = 0; i <= 30; i++) { const v = i / 30 * k * Math.sqrt(TOP / LIM); cv.push([x(v), y(f(v))]); } poly(g, [...cv, [x(0), y(TOP)]], alpha(C.struct, 0.22)); const cap = [x(k), y(LIM)]; poly(g, [cap, [x(1.5), y(LIM)], [x(1.5), y(TOP)], ...cv.filter((q) => q[1] < y(LIM)).reverse()], alpha(C.power, 0.16 + 0.2 * over)); line(g, cv, C.ink, 3); if (li > 0.05) line(g, cv.map((q, i) => { const v = i / 30 * Math.sqrt(TOP / LIM); return [x(v), q[1]]; }), alpha(C.ink, 0.45), 1.6, { dash: [4, 6] });
    line(g, [[x(0), y(LIM)], [x(1.5), y(LIM)]], C.power, 2.2, { dash: [7, 5] }); line(g, [cap, [cap[0], y(0)]], C.sys, 2.4, { dash: [5, 5] }); if (li > 0.05) line(g, [[x(1), y(LIM)], [x(1), y(0)]], alpha(C.sys, 0.75), 1.8, { dash: [3, 6] });
    // the trace of this pull, and where it is now
    const from = p < 0.47 ? 0.93 : V, D = [x(V), y(n)]; if (n > 1.05) line(g, [[x(p < 0.47 ? 0.93 : V), y(1)], p > 0.34 && p < 0.47 ? [x(0.93), y(n1)] : D], C.accent, 3); if (p > 0.34 && p < 0.47) line(g, [[x(0.93), y(n1)], D], C.accent, 2, { dash: [4, 4] }); disc(g, ...D, 8 * z, over > 0.4 ? C.power : C.accent, C.ink, 1.6);
    T.keep([D[0] - 12, D[1] - 12, 24, 24]); label2(T, env, x, y, cap, li, z, C, over, p, A[0] + A[2] - cap[0] - 18);
    T("السرعة", b[0] + b[2], y(0), { at: "b", d: 3, c: C.muted, w: 500 });
    // the wing under that load, seen from the front
    const wide = B[0] > 0; line(g, wide ? [[B[0], 12], [B[0], H - 12]] : [[12, B[1]], [W - 12, B[1]]], C.line, 1); const cx = B[0] + B[2] * 0.5, s = Math.min(B[2] * 0.45, B[3] * (wide ? 0.7 : 0.95)), cy = B[1] + B[3] * (wide ? 0.55 : 0.64), nn = n * (1 - 0.55 * stall), bend = s * 0.055 * (nn - 1), al = wide ? 0.125 : 0.085, w = (u) => cy - bend * u * u - s * 0.03 * Math.abs(u), wc = over > 0.4 ? C.power : C.struct, fl = mix(C.panel, C.struct, 0.5), ed = mix(C.panel, C.ink, 0.6);
    for (const q of [-1, 1]) { line(g, [[cx + q * s * 0.07, cy + s * 0.2], [cx + q * s * 0.44, w(0.44) + 3]], ed, 3.4 * z); line(g, [[cx + q * s * 0.06, cy + s * 0.24], [cx + q * s * 0.2, cy + s * 0.31]], ed, 4 * z); disc(g, cx + q * s * 0.205, cy + s * 0.33, s * 0.035, fl, ed); }
    poly(g, [[cx - s * 0.085, cy], [cx + s * 0.085, cy], [cx + s * 0.095, cy + s * 0.15], [cx + s * 0.06, cy + s * 0.26], [cx - s * 0.06, cy + s * 0.26], [cx - s * 0.095, cy + s * 0.15]], fl, ed); const up = [], dn = []; for (let i = -14; i <= 14; i++) { const u = i / 14, t = s * 0.032 * (1.1 - Math.abs(u) * 0.6); up.push([cx + u * s, w(u) - t]); dn.unshift([cx + u * s, w(u) + t]); } poly(g, [...up, ...dn], mix(fl, C.power, 0.55 * over), over > 0.4 ? C.power : ed, 1.8);
    for (const u of [-0.88, -0.56, -0.26, 0.26, 0.56, 0.88]) { const L = s * al * nn; arrow(g, cx + u * s, w(u) - s * 0.05, cx + u * s, w(u) - s * 0.05 - L, C.hyd, 3 * z, 9); }
    if (stall > 0.05) for (const u of [-0.72, -0.42, 0.42, 0.72]) { const q = [], R = s * 0.055; for (let i = 0; i <= 14; i++) { const h = i / 14 * 5.4 + p * 60; q.push([cx + u * s + Math.cos(h) * R * (1 - i / 24), w(u) - s * 0.13 + Math.sin(h) * R * (1 - i / 24)]); } line(g, q, alpha(C.accent, stall), 2.2); }
    if (over > 0.3) for (const q of [-1, 1]) { const X0 = cx + q * s * 0.46, Y0 = w(0.46); line(g, [[X0 - 4, Y0 - s * 0.05], [X0 + 3, Y0 - s * 0.015], [X0 - 3, Y0 + s * 0.015], [X0 + 4, Y0 + s * 0.05]], alpha(C.power, over), 2.6); }
    T.keep([cx - s, cy - s * 0.32, s * 2, s * 0.62]); if (stall > 0.5) T("الجناح ينهار", cx, B[1] + 8, { at: "b", d: 2, c: C.accent }); else if (over > 0.5) T("فوق الحد", cx, B[1] + 8, { at: "b", d: 2, c: C.power }); else T("الرفع", cx + s * 0.88, w(0.88) - s * 0.05 - s * al * nn, { at: "tT", d: 4, c: C.hyd });
  },
};
function label2(T, env, x, y, cap, li, z, C, over, p, mw) {
  T(env.fact("load.normal_pos_flaps_up"), x(1.5) - 4, y(LIM), { raw: true, at: "tb", d: 4, c: C.power }); T(li > 0.5 ? env.fact("speed.va_1900") : env.fact("speed.va_2550"), cap[0], y(0), { raw: true, at: "b", d: 4, c: C.sys }); T("سرعة المناورة", cap[0], y(0.45), { at: li > 0.5 ? "lr" : "rl", d: 8, c: C.sys, mw: li > 0.5 ? 200 : mw }); if (li < 0.5) T("هنا ينهار الجناح", x(0.42), y(3.1), { at: "c", c: C.ink }); else T("طائرة أخف", x(LT * Math.sqrt(4.7 / LIM)), y(4.7), { at: "l", d: 10, c: C.ink });
}
