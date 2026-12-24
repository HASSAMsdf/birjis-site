// E117: a dial indicator in front of a turning shaft (true, then bent) and then in line with a shaft that is pushed and pulled. One dial division is one step of the drawing: the hand always shows the drawn movement.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, label, line, box, poly, disc, arrow, fade, PI2, D2R } from "../draw.js";
const DIV = 15;                                                                // degrees of the dial for one division
export default {
  id: "dial_runout", kind: "diagram", dur: 26,
  labels: { "المجس": "Probe", "كتلة V": "V-block", "طرف ثابت": "Fixed end", "الانحراف الكلي": "Total run-out", "إزاحة المركز": "Centre offset", "الخلوص المحوري": "End play", "ادفع": "Push", "اسحب": "Pull" },
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), wide = W / H > 1.35, T = tags(g, W, H, C, env), R = wide ? Math.min(H * 0.285, W * 0.15) : H * 0.18, r = wide ? R * 0.97 : H * 0.165, st = R * 0.62, u1 = R * 0.052, D = R + st + r, P = wide ? [W * 0.05 + R * 1.5, H * 0.46] : [W * 0.5, H - R * 1.74], turn = wide ? 0 : -90 * D2R, G = (x, y) => [P[0] + x * Math.cos(turn) - y * Math.sin(turn), P[1] + x * Math.sin(turn) + y * Math.cos(turn)], Q = G(D, 0);
    const end = p > 0.765, bent = seg(p, 0.335, 0.37), phi = p < 0.335 ? 360 * segLin(p, 0.145, 0.295) : 90 + 270 * segLin(p, 0.38, 0.555) + 180 * segLin(p, 0.605, 0.69), a = phi * D2R, e = 3 * bent, ex = bent > 0 ? e * Math.cos(a) : 0, ey = e * Math.sin(a), play = end ? 4 * (1 - seg(p, 0.8, 0.84)) * (p < 0.86 ? 1 : 0) + 4 * seg(p, 0.885, 0.94) : 0;
    const v = end ? play : ex, set = 32 * D2R * (1 - seg(p, 0.03, 0.09)), steel = mix(C.panel, C.ink, 0.32), dark = mix(C.panel, C.ink, 0.16), V = [[0.464, -0.95], [1.414, 0], [0.464, 0.95], [1.68, 0.95], [1.68, -0.95]];
    const contact = R + (end ? play : ex) * u1;
    g.save(); g.translate(P[0], P[1]); g.rotate(turn);
    if (!end) { poly(g, V.map(([d, w]) => (wide ? [w * R, d * R] : [-d * R, w * R])), dark, C.muted, 1.6);   // the block is always under the shaft; its faces touch a true shaft
      const cx = ex * u1, cy = ey * u1; if (bent > 0.01) disc(g, 0, 0, R, mix(C.panel, C.ink, 0.42), C.ink, 1.8);   // the end journal of the bent shaft: it never leaves the V, only the middle section in front of it circles
      disc(g, cx, cy, R, alpha(mix(C.panel, bent > 0.5 ? C.accent : C.hyd, 0.24), 1 - 0.28 * bent), bent > 0.5 ? C.accent : C.hyd, 2.4);
      for (let i = 0; i < 6; i++) { const t = a + i * PI2 / 6; line(g, [[cx + Math.cos(t) * R * 0.72, cy + Math.sin(t) * R * 0.72], [cx + Math.cos(t) * R * 0.88, cy + Math.sin(t) * R * 0.88]], i ? C.muted : C.ink, i ? 2 : 4); }
      if (bent > 0.3) { g.beginPath(); g.arc(0, 0, e * u1, 0, PI2); g.strokeStyle = C.ink; g.lineWidth = 1.2; g.stroke(); disc(g, cx, cy, 4, C.accent); } line(g, [[-9, 0], [9, 0]], C.ink, 1.8); line(g, [[0, -9], [0, 9]], C.ink, 1.8);
    } else { const s = play * u1, hw = R * 0.34, g0 = -R * 0.62, t = R * 0.3, cw = R * 0.34;               // the collar of the shaft between two fixed walls
      box(g, -R * 1.34 + s, -hw, R * 2.34, 2 * hw, 3, mix(C.panel, C.hyd, 0.3), C.hyd, 2); box(g, g0 + s, -R * 0.66, cw, R * 1.32, 2, mix(C.panel, C.hyd, 0.45), C.hyd, 2);
      for (const k of [-1, 1]) for (const x of [g0 - t, g0 + cw + 4 * u1]) { box(g, x, k > 0 ? hw + 3 : -R * 1.05, t, R * 1.05 - hw - 3, 2, dark, C.ink, 1.6); }
      if (play > 0.1) for (const k of [-1, 1]) box(g, g0, k > 0 ? hw + 3 : -R * 0.66, s, R * 0.66 - hw - 3, 0, C.accent, null); }
    // the plunger from the surface to the dial
    box(g, contact + 5, -3.5, D - contact - 5, 7, 2, C.ink); disc(g, contact + 4.5, 0, 4.5, C.accent, C.ink, 1); box(g, D - r - st * 0.42, -7, st * 0.46, 14, 2, steel, C.ink, 1.4); g.restore();
    // the dial
    const A = (d) => (d * DIV - 90) * D2R, q = (d, k, off = 0) => [Q[0] + Math.cos(A(d) + off) * r * k, Q[1] + Math.sin(A(d) + off) * r * k], fo = -set; disc(g, Q[0], Q[1], r, mix(C.panel, C.ink, 0.12), C.ink, 3); disc(g, Q[0], Q[1], r * 0.93, mix(C.bg, C.ink, 0.07), C.muted, 1);
    for (let d = -10; d <= 10; d++) line(g, [q(d, 0.9, fo), q(d, d % 5 ? 0.8 : 0.72, fo)], C.ink, d % 5 ? 1.3 : 2.2); const num = (d) => { const k = q(d, 0.55, fo); label(g, String(Math.abs(d)), k[0], k[1], { s: Math.max(12, r * 0.2), w: 700, mono: true, c: d ? C.muted : C.ink, bg: d ? null : mix(C.bg, C.ink, 0.07) }); }; [-10, -5, 5, 10].forEach(num);
    const lo = end || bent < 1 ? 0 : phi < 180 ? Math.min(0, ex) : -3, hi = end ? (p > 0.86 ? play : 0) : bent < 1 || phi < 270 ? 0 : phi < 360 ? Math.max(0, ex) : 3; if (hi - lo > 0.05) { g.beginPath(); g.arc(Q[0], Q[1], r * 1.09, A(lo), A(hi)); g.strokeStyle = C.accent; g.lineWidth = 5; g.stroke(); for (const d of [lo, hi]) line(g, [q(d, 0.92), q(d, 1.2)], C.accent, 3); }
    line(g, [q(v, -0.18), q(v, 0.84)], C.accent, 3.4); num(0); disc(g, Q[0], Q[1], r * 0.09, C.accent);
    // words
    const xr = wide ? Q[0] + r + (W - Q[0] - r) / 2 : (Q[0] + r * 1.2 + W) / 2, yr = Q[1], mw = wide ? W - Q[0] - r * 1.25 - 8 : W - Q[0] - r * 1.22 - 6, big = Math.min(46, 36 * z), say = (k, t, n) => fade(g, k, () => { label(g, n, xr, yr - big * 0.35, { s: big, w: 700, mono: true, c: C.accent }); label(g, env.t(t), xr, yr + big * 0.5, { s: T.fs, w: 700, c: C.accent, mw }); });
    const pr = G(R + st * 0.3, 0), bx = P[0] + R * 0.95 + 9, by = P[1] + R * 1.4; if (p < 0.13) { T("المجس", wide ? pr[0] : pr[0] + 34 * z, wide ? pr[1] - T.fs * 1.4 : pr[1], { at: "c", w: 700, bg: null }); T("كتلة V", bx, by, { at: "l", w: 600, bg: null }); }
    fade(g, seg(p, 0.375, 0.395) * (1 - seg(p, 0.6, 0.63)), () => { const q = [P[0] + R * 0.8, P[1] + R * 0.6], k = [P[0] + R * 1.25, P[1] + R * 1.12]; line(g, [q, k], C.ink, 1.4); disc(g, q[0], q[1], 3, C.ink); label(g, env.t("طرف ثابت"), k[0] + 4, k[1] + T.fs * 0.3, { s: T.fs, w: 700, c: C.ink, a: "left" }); });
    if (!end) { say(seg(p, 0.7, 0.73), "الانحراف الكلي", "6"); const k = seg(p, 0.71, 0.74); fade(g, k, () => { const o = G(ex * u1, ey * u1); const x = wide ? P[0] : P[0] - R - (P[0] - R) / 2; if (wide) { label(g, "3", bx, by, { s: big * 0.7, w: 700, mono: true, c: C.ink, a: "left" }); label(g, env.t("إزاحة المركز"), bx + big * 0.62, by, { s: T.fs, w: 700, c: C.ink, a: "left" }); } else { label(g, "3", x, P[1] - T.fs * 0.6, { s: big * 0.7, w: 700, mono: true, c: C.ink }); label(g, env.t("إزاحة المركز"), x, P[1] + T.fs * 1.1, { s: T.fs, w: 700, c: C.ink, mw: P[0] - R - 8 }); line(g, [[P[0] - R - 6, P[1]], [o[0] - 8, o[1]]], C.ink, 1.4, { dash: [3, 3] }); } }); }
    else { say(seg(p, 0.935, 0.955), "الخلوص المحوري", "4"); const pull = p > 0.875, L = R * 0.55, on = pull ? 1 : 1 - seg(p, 0.85, 0.87); fade(g, on * seg(p, 0.785, 0.8), () => { const x0 = pull ? -R * 0.35 : R * 0.2, y = R * 1.05 + 15, A0 = G(pull ? -L : L, y), A1 = G(pull ? L : -L, y); arrow(g, A0[0], A0[1], A1[0], A1[1], C.sys, 4, 13); const m = G(0, y); label(g, env.t(pull ? "اسحب" : "ادفع"), wide ? m[0] : m[0] + 30 * z, wide ? m[1] + T.fs * 1.15 : m[1], { s: T.fs, w: 700, c: C.sys }); }); }
  },
};
