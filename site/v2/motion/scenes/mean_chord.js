// E113: half of the aircraft's own wing from above is cut into a rectangle and a trapezoid, laid under a rectangle of the same span, and the extra at the root fills the gap at the tip.
import { seg, lerp, alpha, mix, z1, tags, label, line, poly, arrow, fade, top } from "../draw.js";
// the 172's own right half, in the units of its outline: leading and trailing edge at the root (0), at the break (KB) and at the tip (1); y down from the leading edge at the root
const KB = 0.475, SP = 185.8, LE = (u) => (u < KB ? 0 : 3.7 * (u - KB) / (1 - KB)), TE = (u) => (u < KB ? 55.2 : lerp(55.2, 42, (u - KB) / (1 - KB)));
const MC = 55.2 * KB + (55.2 + 38.3) / 2 * (1 - KB), U0 = KB + (55.2 - MC) / 16.9 * (1 - KB);   // the mean chord by the two areas; where the wing is exactly that wide
export default {
  id: "mean_chord", kind: "diagram", dur: 20,
  labels: { "وتر الجذر": "Root chord", "وتر الطرف": "Tip chord", "مستطيل": "Rectangle", "شبه منحرف": "Trapezoid", "زيادة": "Extra", "نقص": "Gap", "الوتر المتوسط": "Mean chord", "نصف الباع": "Half span", "الحافة الأمامية": "Leading edge" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 2, a0 = wide ? 0.34 : 0.47, [A, B] = wide ? [[0, 0, W * a0, H], [W * a0, 0, W * (1 - a0), H]] : [[0, 4, W, H * a0], [0, H * a0, W, H * (1 - a0)]], z = z1(W, H), T = tags(g, W, H, C, env);
    // the whole aircraft: the half that we take is lit
    const len = Math.min(A[2] / 1.42, A[3] * (wide ? 0.7 : 0.94)), ax = A[0] + A[2] / 2, ay = A[1] + (wide ? A[3] * 0.4 : A[3] * 0.32), lit = seg(p, 0.83, 0.9);
    g.save(); top(g, ax, ay, len, 0, C, { ghost: true }); g.restore(); g.save(); g.beginPath(); g.rect(lerp(ax + len * 0.055, 0, lit), 0, W, H); g.clip(); top(g, ax, ay, len, 0, C, { hi: { wing: C.accent, wingtip: C.accent, aileron: C.accent, wing_flaps: C.accent } }); g.restore();
    // the half wing, large
    const gap = seg(p, 0.17, 0.25) - seg(p, 0.38, 0.44), mv = seg(p, 0.6, 0.76), s = Math.min((B[2] - 2 * 34 * z - 18) / SP, B[3] * (wide ? 0.42 : 0.56) / 55.2), x0 = B[0] + (B[2] - SP * s) / 2 - (wide ? 10 : 4), y0 = B[1] + (B[3] - 55.2 * s) * (wide ? 0.46 : 0.42), X = (u) => x0 + u * SP * s, Y = (v) => y0 + v * s;
    const skin = mix(C.panel, C.struct, 0.6), edge = mix(C.panel, C.ink, 0.75), d = gap * 22 * z, strip = (a, b, f, h, c, e, dx = 0) => { const P = [], n = 14; for (let i = 0; i <= n; i++) { const u = lerp(a, b, i / n); P.push([X(u) + dx, Y(f(u))]); } for (let i = n; i >= 0; i--) { const u = lerp(a, b, i / n); P.push([X(u) + dx, Y(h(u))]); } poly(g, P, c, e, 1.8); };
    const box1 = seg(p, 0.44, 0.52), te = (u) => lerp(TE(u), Math.min(TE(u), MC), 1), le = (u) => LE(u);
    if (gap > 0.01) { strip(0, KB, LE, TE, mix(C.panel, C.sys, 0.4), C.sys, -d / 2); strip(KB, 1, LE, TE, mix(C.panel, C.ctrl, 0.4), C.ctrl, d / 2); }
    else { strip(0, 1, le, box1 > 0 ? te : TE, skin, edge);
      if (box1 > 0) { fade(g, box1, () => { strip(0, U0, () => MC, (u) => Math.max(MC, lerp(TE(u), MC, mv)), alpha(C.accent, 0.85), null);
          strip(KB, 1, (u) => lerp(LE(u), 0, mv), LE, alpha(C.accent, 0.85), null); strip(U0, 1, TE, (u) => lerp(TE(u), MC, mv), alpha(C.accent, 0.85), null); });
        const e = box1, q = [[X(0), Y(0)], [X(e), Y(0)], [X(e), Y(MC)], [X(0), Y(MC)]]; line(g, q, C.accent, 2.4, { close: true, dash: mv > 0.99 ? null : [6, 4] }); } }
    if (mv > 0.02 && mv < 0.98) fade(g, Math.min(1, 8 * mv * (1 - mv)), () => arrow(g, X(lerp(0.2, 0.5, mv)), Y(MC) + 16 * z, X(lerp(0.4, 0.86, mv)), Y(MC) + 16 * z, C.accent, 3, 10));
    // measures and names
    const meas = (x, a, b, c) => { line(g, [[x, a], [x, b]], c, 2); for (const v of [a, b]) line(g, [[x - 5, v], [x + 5, v]], c, 2); };
    if (p < 0.36) { const a = 1 - seg(p, 0.32, 0.36); fade(g, a, () => { meas(X(0) - d / 2 - 12 * z, Y(0), Y(55.2), C.ink); meas(X(1) + d / 2 + 12 * z, Y(3.7), Y(42), C.ink); }); if (p < 0.16) { T("وتر الجذر", X(0) - 12 * z, Y(55.2) + 4, { at: "b", d: 8 }); T("وتر الطرف", X(1) + 12 * z, Y(55.2) + 4, { at: "b", d: 8 }); T("الحافة الأمامية", X(0.5), Y(0), { at: "t", d: 6, c: C.muted }); } }
    if (gap > 0.9) { label(g, env.t("مستطيل"), X(KB / 2) - d / 2, Y(27), { s: T.fs + 1, w: 700, c: C.ink }); label(g, env.t("شبه منحرف"), X((KB + 1) / 2) + d / 2, Y(24), { s: T.fs + 1, w: 700, c: C.ink }); }
    if (box1 > 0.95 && p < 0.59) { T("زيادة", X(U0 / 2), Y(55.2) + 2, { at: "b", d: 8, c: C.accent }); T("نقص", X(0.86), Y(55.2) + 2, { at: "b", d: 8, c: C.ink }); }
    if (lit > 0.5) { meas(X(0) - 12 * z, Y(0), Y(MC), C.accent); line(g, [[X(0), Y(MC) + 14 * z], [X(1), Y(MC) + 14 * z]], C.sys, 2); for (const u of [0, 1]) line(g, [[X(u), Y(MC) + 9 * z], [X(u), Y(MC) + 19 * z]], C.sys, 2); label(g, env.t("نصف الباع"), X(0.5), Y(MC) + 14 * z + T.fs * 1.3, { s: T.fs, w: 600, c: C.sys }); label(g, env.t("الوتر المتوسط"), X(0.5), Y(MC / 2), { s: T.fs + 2, w: 700, c: C.accent }); arrow(g, X(0.5) - 62 * z, Y(MC / 2), X(0) + 4, Y(MC / 2), C.accent, 2, 8); }
  },
};
