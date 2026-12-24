// P143: an approach through a level where the headwind stops (PHAK p. 12-11; AWH 19.2.4 p. 19-7 to 19-8, 22.7.3.3 to 22.7.3.4.1 p. 22-16 to 22-18). Under the picture one bar holds the sum: the speed over the ground plus the headwind is the airspeed.
// The headwind goes in a moment, the speed over the ground cannot follow, so the airspeed drops first; then lift, nose and path. Full power and the nose kept at its place, up and away. Last the opposite case: the headwind grows and the airspeed jumps.
// The aircraft flies to the left, the wind blows to the right. The angles, the two marks on the bar and the lengths are a drawing, not the numbers of the 172S.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, split, sky, land, run, side, ground, tree, line, arrow, box, fade, label } from "../draw.js";
export default {
  id: "headwind_drop", kind: "flight", dur: 32,
  labels: { "ريح أمامية قوية": "Strong headwind", "ريح ضعيفة": "Weak wind", "السرعة الجوية": "Airspeed", "السرعة الأرضية": "Groundspeed", "ريح أمامية": "Headwind", "المطلوبة": "Target", "الانهيار": "Stall", "تغوص تحت المسار": "Sinks below the path", "قدرة كاملة": "Full power", "فوق المسار": "Above the path" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), wide = W / H > 1.35, [A, B] = split(W, H, wide ? 0.57 : 0.66), rev = p > 0.775, gy = A[1] + A[3] * 0.93, by = A[1] + A[3] * 0.44, X = (u) => A[0] + u * A[2], L = Math.min(A[2] * 0.23, A[3] * 0.38), gr = ground(L), x0 = 0.9, path = (u) => gy - gr - (u - 0.12) * A[3] * 0.82, uc = 0.12 + (gy - gr - by) / (A[3] * 0.82);
    // where it is: u along the way (1 far out), off the path (+ above), the pitch, the wind it meets, the speed over the ground
    let u, off = 0, pit = -3, hw, gs, pw = 0.35;
    if (!rev) { u = p < 0.2 ? lerp(x0, uc + 0.07, segLin(p, 0.02, 0.2)) : lerp(uc + 0.07, uc - 0.05, segLin(p, 0.23, 0.36)) - 0.13 * segLin(p, 0.39, 0.54); hw = lerp(0.28, 0.04, seg(p, 0.265, 0.33)); const s = seg(p, 0.4, 0.54), up = seg(p, 0.6, 0.755); off = -0.11 * s; pit = -3 - 7 * seg(p, 0.38, 0.47) + 13 * seg(p, 0.565, 0.62); pw = lerp(0.35, 1, seg(p, 0.56, 0.59)); gs = 0.42 + 0.05 * s + 0.2 * seg(p, 0.57, 0.74); u -= 0.11 * segLin(p, 0.57, 0.755); off += up * 0.29; }
    else { u = lerp(x0, uc - 0.19, segLin(p, 0.79, 0.98)); const s = seg(uc - u, 0, 0.055); hw = lerp(0.04, 0.28, s); gs = 0.66; off = 0.095 * seg(uc - u, 0.03, 0.17); pit = -3 + 6 * seg(uc - u, 0.02, 0.09); }
    const x = X(u), y = path(u) - off * A[3], va = gs + hw;
    g.save(); g.beginPath(); g.rect(...A); g.clip(); sky(g, A[0], A[1], A[2], gy - A[1], C); land(g, A[0], gy, A[2], A[1] + A[3] - gy, C); run(g, X(0.0), gy, A[2] * 0.24, C, 6 * z); for (const i of [0.52, 0.56, 0.86]) tree(g, X(i), gy, 17 * z, C);
    const strong = rev ? [by, gy] : [A[1], by]; g.fillStyle = alpha(C.sys, 0.11); g.fillRect(A[0], strong[0], A[2], strong[1] - strong[0]); line(g, [[A[0], by], [A[0] + A[2], by]], alpha(C.sys, 0.8), 1.6, { dash: [7, 6] });
    for (let j = 0; j < 6; j++) { const Y = lerp(A[1] + 14 * z, gy - 12 * z, j / 5), up = Y < by, s = up !== rev, len = (s ? 25 : 8) * z, n = 5; for (let i = 0; i < n; i++) { const q = ((i / n + j * 0.29 + p * (s ? 7 : 1.6)) % 1) * (A[2] + 50 * z) - 30 * z; arrow(g, A[0] + q, Y, A[0] + q + len, Y, alpha(C.sys, s ? 0.95 : 0.5), (s ? 2.4 : 1.5) * z, (s ? 8 : 5) * z); } }
    line(g, [[X(0.08), path(0.08) + gr], [X(1), path(1) + gr]].map(([a, b]) => [a, Math.min(b, gy)]), C.hyd, 1.8, { dash: [6, 6] }); T.keep([x - L * 0.42, y - L * 0.22, L * 1.08, L * 0.45]);
    fade(g, seg(p, 0, 0.02) * (rev ? seg(p, 0.775, 0.795) : 1 - seg(p, 0.755, 0.775)), () => { side(g, x, y, L, pit, C, { prop: true, hi: pw > 0.8 ? { spinner: C.accent } : {} });
      if (!rev && p > 0.44 && p < 0.565) { line(g, [[x, y + gr], [x, path(u) + gr]], C.caution, 2.2 * z, { dash: [3, 4] }); } });
    g.restore();
    if (!rev && p < 0.38) { T("ريح أمامية قوية", X(0.27), A[1] + 20 * z, { at: "c", c: C.sys, w: 700 }); T("ريح ضعيفة", X(0.34), by + 22 * z, { at: "c", c: C.muted }); }
    if (!rev && p > 0.45 && p < 0.565) T("تغوص تحت المسار", x, y + gr * 0.6, { at: "brl", d: 8 * z, c: C.caution, w: 700, mw: A[2] * 0.42 }); if (!rev && p > 0.6 && p < 0.765) T("قدرة كاملة", x - L * 0.2, y + gr, { at: "bt", d: 8 * z, c: C.accent, w: 700 });
    if (rev) { T("ريح ضعيفة", X(0.3), A[1] + 20 * z, { at: "c", c: C.muted }); T("ريح أمامية قوية", X(0.72), gy - 40 * z, { at: "cb", d: 4, c: C.sys, w: 700 }); if (p > 0.93) T("فوق المسار", x, y - L * 0.2, { at: "tr", d: 8 * z, c: C.caution, w: 700 }); }
    // the sum: speed over the ground + headwind = airspeed
    g.fillStyle = C.bg; g.fillRect(...B); line(g, wide ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 1.4); const m = 14 * z, w = B[2] - 2 * m, h = Math.min((wide ? 46 : 34) * z, B[3] * 0.3), Y = B[1] + B[3] * 0.46, S = (v) => B[0] + m + v * w, low = va < 0.6, vc = low ? C.power : va > 0.78 ? C.caution : C.ink;
    box(g, S(0), Y, w, h, 4, mix(C.panel, C.bg, 0.3), C.line, 1.2); g.fillStyle = mix(C.bg, C.struct, 0.75); g.fillRect(S(0), Y, gs * w, h); g.fillStyle = alpha(C.sys, 0.8); g.fillRect(S(gs), Y, hw * w, h);
    label(g, env.t("السرعة الأرضية"), S(gs / 2), Y + h / 2, { s: 12.5, w: 700, c: C.ink, mw: gs * w - 8 }); if (hw > 0.18) label(g, env.t("ريح أمامية"), S(gs + hw / 2), Y + h / 2, { s: 12.5, w: 700, c: C.bg, mw: hw * w - 6 });
    line(g, [[S(0), Y - 5 * z], [S(0), Y - 12 * z], [S(va), Y - 12 * z], [S(va), Y - 5 * z]], vc, 2.4 * z); label(g, env.t("السرعة الجوية"), S(cl(va / 2, 0.2, 0.5)), Y - 25 * z, { s: 13.5, w: 700, c: vc });
    for (const [v, k, c] of [[0.7, "المطلوبة", C.hyd], [0.43, "الانهيار", C.power]]) { line(g, [[S(v), Y - 6 * z], [S(v), Y + 3 * z]], c, 2.4); line(g, [[S(v), Y + h - 3 * z], [S(v), Y + h + 7 * z]], c, 2.4); label(g, env.t(k), S(v), Y + h + 17 * z, { s: 12, w: 600, c }); }
  },
};
