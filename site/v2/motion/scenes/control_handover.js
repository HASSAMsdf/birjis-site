// P103: the two pilots from above, student on the left, instructor on the right, and under them the time line of who holds the controls. In a good exchange the three phrases pass and the two holds overlap;
// when one lets go without a word nobody holds the wheel, and the aircraft's path sinks until one of them says it and takes over.
import { seg, lerp, alpha, mix, split, fit, z1, tags, label, line, box, disc, poly, curve, badge, side, sky, rr } from "../draw.js";
const L = { "الطالب": "Student", "المدرب": "Instructor", "القيادة معه": "He has it", "لا أحد يقود": "Nobody is flying", "تداخل": "Overlap" }, [STU, INS, HE, NONE, BOTH] = Object.keys(L), YOU = "You have the flight controls", ME = "I have the flight controls";
// from, to, who speaks (0 student, 1 instructor), the number of the phrase, the phrase
const SAY = [[0.12, 0.25, 1, "1", YOU], [0.26, 0.39, 0, "2", ME], [0.4, 0.53, 1, "3", YOU], [0.55, 0.6, 0, "1", YOU], [0.605, 0.66, 1, "2", ME], [0.665, 0.72, 0, "3", YOU], [0.89, 1.01, 1, "", ME]];
const HOLD = [[[0.29, 0.7]], [[0, 0.5], [0.62, 0.76], [0.885, 1.1]]], on = (i, p) => Math.min(1, HOLD[i].reduce((s, [a, b]) => s + (a ? seg(p, a, a + 0.02) : 1) - seg(p, b, b + 0.02), 0));
export default {
  id: "control_handover", kind: "diagram", dur: 30, labels: L, facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.64), wide = B[0] > 0, z = z1(W, H), T = tags(g, W, H, C, env), { s, P } = fit(A, 100, 63, 3), n = (v) => v * s, Q = (l) => l.map((v) => P(...v)), COL = [C.ctrl, C.hyd], hold = [on(0, p), on(1, p)], lost = p > 0.785 && p < 0.885;
    // the panel, the throttle between the seats, the two wheels that move together
    poly(g, Q(curve([[4, 12], [10, 4], [50, 1], [90, 4], [96, 12]], 6)), mix(C.bg, C.panel, 0.9), C.muted); box(g, ...P(44, 12), n(12), n(38), 3, mix(C.bg, C.panel, 0.7), C.line); line(g, Q([[50, 12], [50, 18]]), C.struct, n(1.3)); disc(g, ...P(50, 18.5), n(2), mix(C.panel, C.ink, 0.4), C.muted);
    const wob = lost ? Math.sin(p * 90) * 0.8 : 0;
    [0, 1].forEach((i) => { const x = i ? 74 : 26, m = i ? -1 : 1, h = hold[i], sk = mix(C.panel, C.ink, 0.74), c = COL[i], look = i ? seg(p, 0.42, 0.45) - seg(p, 0.5, 0.53) : seg(p, 0.665, 0.68) - seg(p, 0.7, 0.72);
      box(g, ...P(x - 13, 38), n(26), n(14), n(4), mix(C.panel, C.struct, 0.35), C.muted); for (const d of [-5, 5]) line(g, Q([[x + d, 40], [x + d * 0.9, 12]]), mix(C.panel, C.ink, 0.3), n(5.4));
      line(g, Q([[x, 12], [x, 20 + wob]]), C.struct, n(1.6)); line(g, Q(curve([[x - 8, 17.6 + wob], [x - 7, 20.4 + wob], [x, 20.6 + wob], [x + 7, 20.4 + wob], [x + 8, 17.6 + wob]], 5)), lost ? C.power : h > 0.5 ? c : mix(C.panel, C.ink, 0.5), n(2.5));
      // the outer hand holds the wheel, the inner one the throttle; off the controls both rest on the legs
      const O = [lerp(x - m * 6, x - m * 8, h), lerp(33, 19.5, h)], I = [lerp(x + m * 5, 50 - m * 1.6, h), lerp(33, 19.5, h)]; for (const [k, q, bend] of [[-m, O, -m * 5], [m, I, m * 5]]) { const a = [x + k * 9.5, 43]; line(g, Q(curve([a, [(a[0] + q[0]) / 2 + bend, (a[1] + q[1]) / 2 + 2], q], 6)), mix(C.panel, c, 0.55), n(4.4)); disc(g, ...P(...q), n(2.3), sk); }
      box(g, ...P(x - 12, 39.5), n(24), n(8.5), n(4.2), mix(C.panel, c, 0.6)); disc(g, ...P(x, 42), n(5.6), sk); const a = m * look * 0.9 - Math.PI / 2, X = Math.cos(a), Y = Math.sin(a), hd = (u, v) => P(x + X * u - Y * v, 42 + Y * u + X * v); line(g, [hd(0, -5.8), hd(0, 5.8)], C.bg, n(1.5)); for (const v of [-5.6, 5.6]) disc(g, ...hd(0, v), n(1.9), C.bg, c, 1.5); disc(g, ...hd(5.6, 0), n(1.1), sk);
      if (look > 0.3) line(g, [hd(8, 0), P(i ? 34 : 66, 22)], alpha(C.ink, 0.7 * look), 1.8, { dash: [4, 5] });
      if (p < 0.12) T(i ? INS : STU, ...P(x, 54), { at: "b", d: 2, c }); });
    // the phrases, or the wrong thought
    const bub = (x, t, c, o = {}) => { const fs = Math.min(15, Math.max(12, 13 * z)), m = label(g, t, 0, 0, { s: fs, w: 600, dry: true }), w = m[2] + (o.no ? 32 : 14), h = 25 * z, y = P(0, 53.5)[1], px = P(x, 0)[0], x0 = Math.min(Math.max(px - w / 2, 5), A[2] - w - 5); poly(g, [[px - 6 * z, y + 1], [px, y - 8 * z], [px + 6 * z, y + 1]], c); rr(g, x0, y, w, h, 8); g.fillStyle = o.think ? C.bg : c; g.fill(); if (o.think) line(g, [[x0 + 8, y], [x0 + w - 8, y], [x0 + w, y + 8], [x0 + w, y + h - 8], [x0 + w - 8, y + h], [x0 + 8, y + h], [x0, y + h - 8], [x0, y + 8]], c, 1.6, { dash: [4, 4], close: true }); if (o.no) badge(g, o.no, x0 + 15, y + h / 2, 9, C, C.bg); if (o.no) label(g, o.no, x0 + 15, y + h / 2, { s: 11, w: 700, mono: true, c }); label(g, t, x0 + (o.no ? 27 : 7) + m[2] / 2 - 5 + 5 * !o.no, y + h / 2, { s: fs, w: 600, c: o.think ? c : C.bg }); };
    for (const [a, b, i, no, t] of SAY) if (p >= a && p < b) bub(i ? 74 : 26, t, COL[i], { no }); if (lost) for (const x of [26, 74]) bub(x, env.t(HE), C.power, { think: true });
    // ---- the aircraft's path and who holds it, on one time line
    const [bx, by, bw, bh] = B; g.save(); g.beginPath(); g.rect(...B); g.clip(); sky(g, ...B, C, { top: 0.1, low: 0.2 }); g.restore(); line(g, wide ? [[bx, 0], [bx, H]] : [[0, by], [W, by]], C.line, 2);
    const x0 = bx + 12, xw = bw - 24, X = (u) => x0 + u * xw, sink = (u) => seg(u, 0.775, 0.93), top = by + bh * (wide ? 0.24 : 0.17), Y = (u) => top + sink(u) * bh * 0.2, q = []; for (let i = 0; i <= 80 * p; i++) q.push([X(i / 80), Y(i / 80)]); q.push([X(p), Y(p)]); line(g, [[X(0), top], [X(1), top]], alpha(C.ink, 0.25), 1.4, { dash: [4, 6] }); line(g, q, C.ink, 2.4); if (p > 0.785) line(g, q.filter((v) => v[0] >= X(0.77) && v[0] <= X(0.89)), C.power, 3);
    const sl = seg(p, 0.77, 0.82) - seg(p, 0.89, 0.94); side(g, Math.min(Math.max(X(p), bx + 40 * z), bx + bw - 34 * z), Y(p) - 7 * z, 66 * z, -13 * sl, C, { flip: true, prop: true });
    const rh = Math.min(20 * z, bh * 0.14), r0 = by + bh * (wide ? 0.56 : 0.5), row = (i) => r0 + i * (rh + 5); [0, 1].forEach((i) => { box(g, x0, row(i), xw, rh, 4, alpha(C.panel, 0.9), C.line, 1); for (const [a, b] of HOLD[i]) { const e = Math.min(b, p, 1); if (e > a) box(g, X(a), row(i), (e - a) * xw, rh, 3, alpha(COL[i], 0.8)); } });
    for (const [a, b] of [[0.29, 0.51], [0.62, 0.71]]) if (p > b) box(g, X(a), r0 - 3, (b - a) * xw, 2 * rh + 11, 4, null, C.accent, 2); if (p > 0.78) box(g, X(0.77), r0 - 3, (Math.min(p, 0.89) - 0.77) * xw, 2 * rh + 11, 4, alpha(C.power, 0.3), C.power, 2); line(g, [[X(p), r0 - 6], [X(p), r0 + 2 * rh + 11]], C.ink, 1.6);
    const ty = r0 + 2 * rh + 9; if (p > 0.52 && p < 0.78) T(BOTH, X(0.4), ty, { at: "b", d: 0, c: C.accent }); if (p > 0.82) T(NONE, X(0.83), ty, { at: "b", d: 0, c: C.power }); if (p < 0.5) [STU, INS].forEach((t, i) => label(g, env.t(t), X(0.985), row(i) + rh / 2, { s: Math.max(11, T.fs - 1.5), a: "right", c: COL[i], w: 600 }));
  },
};
