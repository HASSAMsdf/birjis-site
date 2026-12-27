// E222: low oil pressure on the gauge. Nine suspects stand along the one road the pressure travels: oil from the sump through screen, pump, relief valve and bearings, then a thin line, the sensor, the wires, the gauge.
// The dipstick clears the level. The separate OIL PRESS warning is out, so the two witnesses disagree. A gauge known to be good, put in the middle of the road, clears a whole row; the next one, at the plug, half of the other row; a good sensor
// in place of the old one names the cause. The number in the middle counts who is left.
import { seg, lerp, alpha, mix, z1, tags, line, disc, box, poly, dial, lamp, spring, nut, tick, cross, label, at, fade, PI2 } from "../draw.js";
export default {
  id: "nine_suspects", kind: "diagram", dur: 30,
  labels: { "الحوض": "Sump", "المصفاة": "Screen", "المضخة": "Pump", "صمام التنظيم": "Relief valve", "المحامل": "Bearings", "خط رفيع": "Thin line", "الحساس": "Sensor", "الأسلاك": "Wires", "المؤشر": "Gauge", "مقياس معلوم الصحة": "Known-good gauge", "حساس سليم": "Good sensor", "المتبقي": "Suspects left" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), wide = W / H > 2, r = Math.min(W * 0.078, H * 0.112), Y1 = H * 0.215, Y2 = H * (wide ? 0.765 : 0.8), X = (i) => W * (i < 5 ? 0.115 + 0.195 * i : 0.875 - 0.243 * (i - 5)), ym = H * (wide ? 0.49 : 0.515), xr = X(4), k = p * 900, end = seg(p, 0.9, 0.94);
    const steel = mix(C.panel, C.ink, 0.42), dark = mix(C.panel, C.ink, 0.2), oil = C.accent, sig = C.ctrl, up = seg(p, 0.16, 0.2) * (1 - seg(p, 0.285, 0.31));
    // who is cleared, and when
    const out = [0.225, 0.535, 0.545, 0.555, 0.565, 0.84, 0, 0.69, 0.7].map((t) => (t ? seg(p, t, t + 0.025) : 0)), a = (i) => lerp(1, 0.26, out[i] * (1 - end)), good = seg(p, 0.8, 0.835), left = 9 - out.filter((v) => v > 0.5).length;
    g.lineJoin = g.lineCap = "round";
    // the road: oil, then the thin line, then the wires
    const R = (q, w, c, i, o) => fade(g, a(i), () => { line(g, q, mix(C.panel, c, 0.45), w); line(g, q, c, w * 0.42, { dash: [7 * z, 9 * z], off: -k * z, ...o }); });
    for (let i = 0; i < 4; i++) R([[X(i), Y1], [X(i + 1), Y1]], 8 * z, oil, i + 1); R([[xr, Y1], [xr, ym]], 8 * z, oil, 4); R([[xr, ym], [xr, Y2], [X(6), Y2]], 3.4 * z, oil, 5); R([[X(6), Y2], [X(8), Y2]], 3.4 * z, sig, 7);
    const P = (i, x, y, f) => at(x, y, 0, () => { g.scale(r, r); fade(g, 1 - out[i] || 0, () => disc(g, 0, 0, 1.3, alpha(oil, 0.13))); fade(g, a(i), f); }, g), w = 1.4 / r, ink = C.ink;
    P(0, X(0), Y1, () => { poly(g, [[-1, -0.35], [1, -0.35], [0.8, 0.85], [-0.8, 0.85]], C.panel, ink, w); poly(g, [[-0.9, 0.12], [0.9, 0.12], [0.78, 0.8], [-0.78, 0.8]], oil); const y = (wide ? -0.75 : -1.1) * up; line(g, [[0.2, 0.6 + y], [0.2, -0.8 + y]], ink, 0.1); line(g, [[0.2, 0.6 + y], [0.2, 0.12 + y]], oil, 0.13); disc(g, 0.2, -0.85 + y, 0.17, C.fuel, ink, w); });
    P(1, X(1), Y1, () => { box(g, -0.8, -0.5, 1.6, 1, 0.16, C.panel, ink, w); for (let i = -5; i < 6; i++) for (const s of [-1, 1]) line(g, [[i * 0.13 - 0.15 * s, -0.46], [i * 0.13 + 0.15 * s, 0.46]], steel, 0.045); box(g, 0.62, -0.62, 0.3, 1.24, 0.06, steel, ink, w); });
    P(2, X(2), Y1, () => { box(g, -0.72, -1.05, 1.44, 2.1, 0.7, C.panel, ink, w); for (const s of [-1, 1]) at(0, s * 0.43, s * k * 0.02 + (s > 0 ? 0.39 : 0), () => { for (let i = 0; i < 8; i++) at(0, 0, i * PI2 / 8, () => box(g, 0.28, -0.09, 0.23, 0.18, 0.04, steel), g); disc(g, 0, 0, 0.36, steel, ink, w * 0.8); disc(g, 0, 0, 0.1, C.bg); }, g); });
    P(3, X(3), Y1, () => { box(g, -0.42, -1.1, 0.84, 1.5, 0.12, C.panel, ink, w); spring(g, 0, -1, 0, -0.2, 4, 0.22, steel, 0.09); disc(g, 0, 0.02, 0.26, steel, ink, w); for (const s of [-1, 1]) poly(g, [[s * 0.42, 0.4], [s * 0.42, 0.08], [s * 0.16, 0.4]], dark, ink, w * 0.7); });
    P(4, xr, Y1, () => { disc(g, 0, 0, 0.98, steel, ink, w); disc(g, 0, 0, 0.7, oil); at(0.04, 0.05, k * 0.02, () => { disc(g, 0, 0, 0.6, dark, ink, w); disc(g, 0.33, 0, 0.11, oil); }, g); for (const s of [-1, 1]) line(g, [[s * 0.74, 0], [s * 0.95, 0]], ink, 0.05); });
    P(5, X(5), Y2, () => { for (let i = 0; i < 3; i++) { disc(g, -0.36 + i * 0.36, 0, 0.55, null, ink, 0.22); disc(g, -0.36 + i * 0.36, 0, 0.55, null, mix(C.panel, oil, 0.7), 0.13); } });
    // the sensor, and the good one that takes its place
    const sens = (c) => { box(g, 0.5, -0.24, 0.5, 0.48, 0.05, steel, ink, w); for (let i = 0; i < 3; i++) line(g, [[0.62 + i * 0.13, -0.24], [0.62 + i * 0.13, 0.24]], ink, 0.03); box(g, -0.42, -0.62, 0.92, 1.24, 0.12, mix(C.panel, c, 0.6), ink, w); box(g, -0.92, -0.34, 0.5, 0.68, 0.08, dark, ink, w); }, sw = seg(p, 0.755, 0.79), x6 = X(6);
    const ox = lerp(x6, W * 0.76, sw), oy = lerp(Y2, ym, sw); fade(g, 1 - 0.55 * end, () => P(6, ox, oy, () => sens(steel))); if (sw) { at(x6 + (1 - sw) * r * 0.2, Y2 + (1 - sw) * r * 3, 0, () => { g.scale(r, r); sens(C.hyd); }, g); fade(g, good, () => { cross(g, ox + r * 0.85, oy - r * 0.75, 9 * z, C); }); }
    P(7, X(7), Y2, () => { for (const s of [1, -1]) { const q = []; for (let i = 0; i <= 24; i++) q.push([i / 12 - 1, s * 0.3 * Math.sin(i * PI2 / 12)]); line(g, q, ink, 0.24); line(g, q, s > 0 ? sig : C.power, 0.15); } });
    const arcs = [[0, 0.17, C.power], [0.42, 0.75, C.hyd], [0.95, 1, C.power]], low = 0.09 + 0.006 * Math.sin(k * 0.05), ok = 0.6;
    P(8, X(8), Y2, () => {}); fade(g, a(8), () => dial(g, X(8), Y2, r * 1.12, lerp(low, ok, Math.max(good, end)), C, { arcs, ticks: 6, c: ink }));
    // the second witness: its own switch on the oil road, its own light
    const lx = X(0), w2 = seg(p, 0.31, 0.34) * (1 - seg(p, 0.44, 0.47)), hot = seg(p, 0.33, 0.345) * (1 - seg(p, 0.375, 0.39));
    fade(g, 0.4 + 0.6 * Math.max(w2, end), () => { const x = (X(2) + X(3)) / 2; line(g, [[x, Y1], [x, Y1 + r * 1.55], [lx, Y1 + r * 1.55], [lx, ym]], sig, 1.6, { dash: [3, 4] }); box(g, x - r * 0.22, Y1 + r * 0.25, r * 0.44, r * 0.6, 3, steel, ink, 1.2); lamp(g, lx, ym, r * 0.42, C.power, hot, C); });
    // the measuring gauge, first in the middle of the road, then at the plug
    const m1 = seg(p, 0.465, 0.5) * (1 - seg(p, 0.6, 0.625)), m2 = seg(p, 0.63, 0.66) * (1 - seg(p, 0.735, 0.755)), M = (f, x, y, q, v) => fade(g, f, () => { line(g, [[x, y], q], C.hyd, 3 * z); disc(g, ...q, 4.5 * z, C.hyd, ink, 1.2); dial(g, x, y, r * 1.12, v, C, { arcs, ticks: 6, c: ink }); disc(g, x, y, r * 1.2, null, C.hyd, 3 * z); }), mx = W * 0.665;
    M(m1, mx, ym, [xr, ym], lerp(0, ok, seg(p, 0.5, 0.53))); M(m2, W * 0.51, ym + r * 0.05, [(X(6) + X(7)) / 2, Y2], lerp(0, 0.1, seg(p, 0.655, 0.68)));
    // how many are left
    const nx = W * (wide || m2 > 0.02 ? 0.3 : 0.4); if (!end) { label(g, String(left), nx, ym, { s: r * 1.7, w: 700, mono: true, c: oil }); T("المتبقي", nx, ym + r * 0.75, { at: "b", d: 2, c: C.dim }); } else fade(g, end, () => tick(g, W * 0.45, ym, r * 0.8, C));
    out.forEach((v, i) => fade(g, v * (1 - end), () => tick(g, X(i) + r * 0.95, (i < 5 ? Y1 : Y2) - r * 0.95, 7.5 * z, C)));
    const N = (i, t) => T(t, X(i), (i < 5 ? Y1 : Y2) + r * (i < 5 ? -1.1 : 1.1), { at: i < 5 ? "t" : "b", d: 4 });
    if (p < 0.15) ["الحوض", "المصفاة", "المضخة", "صمام التنظيم", "المحامل"].forEach((t, i) => N(i, t));
    else if (p < 0.3 || (p > 0.6 && p < 0.74)) ["خط رفيع", "الحساس", "الأسلاك", "المؤشر"].forEach((t, i) => N(i + 5, t));
    if (w2 > 0.5) T("OIL PRESS", lx, ym, { raw: true, at: "b", d: r * 0.6 });
    if (m1 > 0.5) T("مقياس معلوم الصحة", mx, ym + (wide ? 0 : r * 1.2), { at: wide ? "l" : "b", d: wide ? r * 1.35 : 5, c: C.hyd });
    if (sw > 0.9 && !end) T("حساس سليم", x6, Y2 + r * 0.7, { at: "b", d: 5, c: C.hyd });
  },
};
