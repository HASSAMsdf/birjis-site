// E233: one switch cut open that grows step by step: a blade and one contact (SPST), a second throw (SPDT), the center OFF, a second pole on the same bar (DPDT); then the bar is cut into the two halves of MASTER, tied so that ALT never stands without BAT; at last the STBY BATT switch with its spring at TEST.
// Everything follows from the levers' positions sA, sB (+1 up, 0 center, -1 down): the bar, the blades, which contact is met, which lamp lights.
import { cl, seg, lerp, mix, z1, tags, line, box, disc, lamp, fade, spring, hand, label } from "../draw.js";
export default {
  id: "pole_throw", kind: "diagram", dur: 25,
  labels: { "القطب": "Pole", "الرمية": "Throw", "رمية ثانية": "Second throw", "لا يلمس شيئاً": "Touches nothing", "قطب ثانٍ": "Second pole", "وصلة عازلة": "Insulated link", "رباط": "Tie", "نابض": "Spring" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), u = Math.min(W / 15.6, H / 12.6), X = (x) => W / 2 + (x - 7.5) * u, Y = (y) => H / 2 + (y + 0.2) * u, cu = "#B8652A", met = mix(C.panel, C.struct, 0.7);
    const L = (q, c, w, o) => line(g, q.map(([x, y]) => [X(x), Y(y)]), c, w * u, o), B = (x, y, w, h, f, e, r = 0.12) => box(g, X(x), Y(y), w * u, h * u, r * u, f, e, 1.2);
    const s = (...k) => k.reduce((v, [a, b, to]) => lerp(v, to, seg(p, a, b)), -1);
    const end = seg(p, 0.82, 0.86), sep = seg(p, 0.46, 0.52) * (1 - end), split = seg(p, 0.64, 0.68) * (1 - end), two = seg(p, 0.16, 0.2) * (1 - split);
    const sB = s([0.05, 0.08, 1], [0.215, 0.24, -1], [0.28, 0.3, 1], [0.34, 0.37, 0], [0.54, 0.56, 1], [0.61, 0.63, -1], [0.645, 0.68, 1], [0.79, 0.81, -1], [0.82, 0.85, 0], [0.88, 0.9, -1], [0.95, 0.96, 0], [0.968, 0.985, 1]);
    const sA = Math.min(sB, p > 0.68 && p < 0.79 ? 1 - 2 * seg(p, 0.7, 0.72) + 2 * seg(p, 0.755, 0.775) : 1), dy = (v) => 2 * Math.sin(0.61 * v), rows = [[-2.6 * sep, sA, C.accent, 1], [2.6 * sep, sB, C.sys, sep]];
    // the body, behind the panel
    B(3, -2.2 - 2.6 * sep, 8, 4.4 + 5.2 * sep, mix(C.bg, C.panel, 0.75), C.line, 0.25);
    fade(g, end, () => spring(g, X(5), Y(-2.15), X(5), Y(Math.min(-0.55, dy(sB) - 0.4)), 4, 0.32 * u, C.ctrl, 2.2 * z));
    for (const [y, v, col, a] of rows) fade(g, a, () => {
      const c = p > 0.86 ? (v < 0 ? C.hyd : C.accent) : col;
      for (const k of [1, -1]) fade(g, k > 0 ? 1 : two + end, () => { const on = v * k > 0.9, Yk = y + 1.42 * k; L([[6.4, Yk], [13.2, Yk]], C.struct, 0.13); if (on) L([[6.4, Yk], [13.2, Yk]], c, 0.13, { dash: [0.4 * u, 0.3 * u], off: -p * 900 }); B(5.9, Yk - 0.17, 1, 0.34, cu, C.ink, 0.06); lamp(g, X(13.6), Y(Yk), 0.55 * u, c, on, C); });
      const tip = [5, y + dy(v)], on = Math.abs(v) > 0.9 && (v > 0 || two + end > 0.5); L([[10, y], [11.6, y]], C.struct, 0.13); if (on) L([[11.6, y], [10, y]], c, 0.13, { dash: [0.4 * u, 0.3 * u], off: -p * 900 });
      L([[10, y], tip], C.ink, 0.44); L([[10, y], tip], cu, 0.32); if (on) L([[10, y], [lerp(10, 5, 0.75), lerp(y, tip[1], 0.75)]], c, 0.13, { dash: [0.4 * u, 0.3 * u], off: -p * 900 }); disc(g, X(10), Y(y), 0.3 * u, met, C.ink); disc(g, X(11.7), Y(y), 0.38 * u, C.panel, C.power); label(g, "+", X(11.7), Y(y), { s: 0.7 * u, w: 700, c: C.power });
    });
    // the insulated bar that joins the blades, and the levers through the panel
    const y1 = rows[0][0], y2 = rows[1][0]; fade(g, 1 - split, () => L([[5, y1 + dy(sB) - 0.3], [5, y2 + dy(sB) + 0.3]], C.ctrl, 0.42)); if (split > 0) rows.forEach(([y, v]) => fade(g, split, () => L([[5, y + dy(v) - 0.3], [5, y + dy(v) + 0.3]], C.ctrl, 0.42)));
    B(2.72, -4.95, 0.4, 9.9, met, C.ink, 0.05); const tips = rows.map(([y, v], i) => { const h = (i ? 2.6 : -2.6) * split, t = 0.61 * (i ? sB : lerp(sB, sA, split)), q = (r) => [2.92 - r * Math.cos(t), h - r * Math.sin(t)]; L([[4.95, h + 2.03 * Math.sin(t)], q(2.3)], C.ink, 0.5); L([[4.95, h + 2.03 * Math.sin(t)], q(2.3)], met, 0.34); disc(g, X(2.92), Y(h), 0.42 * u, met, C.ink); disc(g, ...[X(q(2.3)[0]), Y(q(2.3)[1])], 0.36 * u, C.ink); return q; });
    if (split > 0.5) fade(g, split, () => { const a = tips[0](1.5), b = [a[0], a[1] + 5.2 + 0.42]; L([a, b, [b[0] - 0.7, b[1]]], C.caution, 0.2); disc(g, X(a[0]), Y(a[1]), 0.17 * u, C.caution); });
    const tp = tips[1](2.3); if (p > 0.875 && p < 0.952) hand(g, X(tp[0]), Y(tp[1]), 1.6 * u, C);
    // names
    T.keep([X(2.6), Y(-2.2 - 2.6 * sep), 8.6 * u, (4.4 + 5.2 * sep) * u]); const d = 5 * z, N = (t, x, y, at, c, o) => T(t, X(x), Y(y), { at, d, c, ...o }), R = { raw: true, mono: true, w: 700 }, type = p < 0.16 ? "SPST" : p < 0.46 ? "SPDT" : p < 0.64 ? "DPDT" : p < 0.82 ? "MASTER" : "STBY BATT";
    label(g, type, X(7), Y(-5.65), { s: 1.05 * u, w: 700, mono: true, c: C.accent, bg: C.bg });
    if (p < 0.31) { N("القطب", 8.4, -2.2, "t", cu); N("الرمية", 6.4, 2.2, "b", cu); }
    if (two > 0.9 && p < 0.33) N("رمية ثانية", 5.4, -2.2, "t", cu, { d: d + (p < 0.31 ? 20 * z : 0) });
    if (p > 0.37 && p < 0.46) { N("OFF", 0.5, -0.4, "tr", C.ink, R); N("لا يلمس شيئاً", 6, 2.2, "b", C.muted); }
    if (sep > 0.9 && p < 0.64) { N("قطب ثانٍ", 9.6, 4.8, "b", cu, { d: 2 * z }); N("وصلة عازلة", 4.6, 4.8, "b", C.ctrl, { d: 2 * z }); }
    if (split > 0.9) { N("ALT", 1.1, -4.1, "t", C.accent, { ...R, d: 0 }); N("BAT", 1.1, 4.1, "b", C.sys, { ...R, d: 0 }); N("رباط", 1.7, 0, "lr", C.caution); }
    if (p > 0.86) { N("ARM", 0.9, -2.1, "t", sB > 0.9 ? C.accent : C.muted, R); N("OFF", -0.1, 0, sB ? "r" : "t", Math.abs(sB) < 0.1 ? C.ink : C.muted, R); N("TEST", 0.9, 2.1, "b", sB < -0.9 ? C.hyd : C.muted, R); N("نابض", 5, -2.2, "t", C.ctrl); }
  },
};
