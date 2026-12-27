// P222: the 172S cruise table as it is laid out: groups of rows by altitude, a row for each engine speed, three temperature blocks with three columns each. A ruler finds the group, then the row; a frame finds the block.
// The six numbers read there go down to three sliders, and an aircraft between the two altitudes moves all three together: interpolation.
import { cl, seg, lerp, alpha, mix, z1, tags, side, line, disc, box, arrow, fade } from "../draw.js";
const V = [["القدرة", "pct_bhp", "hyd"], ["السرعة الحقيقية", "ktas", "sys"], ["تدفق الوقود", "gph", "fuel"]], LO = "perf.cruise_8000_2700_", HI = "perf.cruise_10000_2700_";
export default {
  id: "table_crosshair", kind: "diagram", dur: 24,
  labels: { "الارتفاع": "Altitude", "الدورات": "RPM", "أبرد": "Colder", "قياسية": "Standard", "أدفأ": "Warmer", "الأدنى": "Lower", "الأعلى": "Higher", "القدرة": "Power", "السرعة الحقيقية": "True airspeed", "تدفق الوقود": "Fuel flow", "ارتفاعك": "Your altitude" },
  facts: V.flatMap(([, k]) => [LO + k, HI + k]).concat("engine.power_rpm"),
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), wide = W / H > 1.35, B = wide ? [6, 6, W * 0.52 - 10, H - 12] : [6, 6, W - 12, H * 0.55], R = wide ? [W * 0.52 + 4, 6, W * 0.48 - 12, H - 12] : [8, H * 0.55 + 12, W - 16, H * 0.45 - 18], hh = Math.max(20, T.fs * 1.7);
    const rh = (B[3] - hh) / 8, ca = B[2] * 0.19, cr = B[2] * 0.19, bw = (B[2] - ca - cr) / 3, xa = B[0], xr = xa + ca, xb = xr + cr, yy = (i) => B[1] + hh + rh * i, hv = seg(p, 0.6, 0.67), grp = seg(p, 0.03, 0.14), row = seg(p, 0.21, 0.28), win = seg(p, 0.36, 0.4);
    const wx = p < 0.42 ? 0 : p < 0.48 ? lerp(0, 2, seg(p, 0.42, 0.48)) : lerp(2, 1, seg(p, 0.49, 0.53)), got = [seg(p, 0.52, 0.545), seg(p, 0.665, 0.69)];
    box(g, ...B, 5, mix(C.panel, C.ink, 0.05), C.line, 1.4); g.fillStyle = mix(C.panel, C.ink, 0.14); g.fillRect(B[0] + 1, B[1] + 1, B[2] - 2, hh - 1);
    for (const i of [0, 1]) if (i) { g.fillStyle = alpha(C.ink, 0.045); g.fillRect(B[0] + 1, yy(4), B[2] - 2, rh * 4 - 1); }
    for (const x of [xr, xb, xb + bw, xb + 2 * bw]) line(g, [[x, B[1]], [x, B[1] + B[3]]], C.line, 1.3); for (const y of [yy(0), yy(4)]) line(g, [[B[0], y], [B[0] + B[2], y]], C.muted, 1.3);
    // the engine speeds as bars, the values as short dashes
    for (let i = 0; i < 8; i++) { const y = yy(i) + rh / 2; box(g, xr + 5 * z, y - rh * 0.17, (cr - 10 * z) * (1 - 0.17 * (i % 4)), rh * 0.34, 2, alpha(C.accent, 0.4)); for (let b = 0; b < 3; b++) for (let c = 0; c < 3; c++) { const x = xb + bw * (b + (c + 0.5) / 3); line(g, [[x - bw * 0.1, y], [x + bw * 0.1, y]], alpha(C.muted, 0.55), 2.2); } }
    // the ruler and the frame
    const y0 = p < 0.2 ? lerp(yy(4), yy(0), grp) : lerp(yy(0), yy(4), hv), h0 = p < 0.6 ? lerp(4, 1, row) * rh : rh; if (grp > 0) fade(g, cl(grp * 5, 0, 1), () => box(g, B[0] + 2, y0 + 1, B[2] - 4, h0 - 2, 3, alpha(C.accent, 0.16), C.accent, 2.2));
    if (win > 0) fade(g, win, () => box(g, xb + bw * wx + 2, B[1] + 2, bw - 4, B[3] - 4, 4, alpha(C.sys, 0.13), C.sys, 2.2));
    V.forEach(([, , c], j) => { for (const i of [0, 1]) if (got[i] > 0) { const x = xb + bw * (1 + (j + 0.5) / 3), y = yy(i * 4) + rh / 2; box(g, x - bw * 0.14, y - rh * 0.34, bw * 0.28, rh * 0.68, 2, alpha(C[c], 0.9 * got[i])); } });
    const hy = B[1] + hh / 2, o = { at: "c", w: 700, bg: "rgba(0,0,0,0)" }; T("الارتفاع", xa + ca / 2, hy, { ...o, mw: ca - 4 }); T("الدورات", xr + cr / 2, hy, { ...o, mw: cr - 4, c: C.accent }); ["أبرد", "قياسية", "أدفأ"].forEach((n, i) => T(n, xb + bw * (i + 0.5), hy, { ...o, mw: bw - 4, c: C.sys }));
    T("الأدنى", xa + ca / 2, yy(2), { ...o, mw: ca - 4 }); T("الأعلى", xa + ca / 2, yy(6), { ...o, mw: ca - 4 });
    // three sliders between the two rows
    const mv = p < 0.75 ? 0 : p < 0.84 ? seg(p, 0.76, 0.84) : lerp(1, 0.5, seg(p, 0.86, 0.94)), s0 = R[0] + 78 * Math.max(1, z * 0.95), s1 = R[0] + R[2] - 78 * Math.max(1, z * 0.95), top = R[3] * 0.2, sh = (R[3] - top) / 3, X = (u) => lerp(s0, s1, u), on = seg(p, 0.72, 0.76), len = Math.min(R[2] * 0.17, top * 2.1);
    line(g, [[s0, R[1] + top * 0.88], [s1, R[1] + top * 0.88]], alpha(C.accent, 0.25 + 0.6 * on), 2); for (const x of [s0, s1]) line(g, [[x, R[1] + top * 0.88 - 5], [x, R[1] + R[3] - sh * 0.2]], alpha(C.muted, 0.6), 1.2, { dash: [3, 4] });
    if (on > 0) { line(g, [[X(mv), R[1] + top * 0.88], [X(mv), R[1] + R[3] - sh * 0.3]], alpha(C.accent, on), 2, { dash: [4, 4] }); fade(g, on, () => side(g, X(mv) + len * 0.14, R[1] + top * 0.4, len, 0, C, { flip: true, prop: true })); }
    V.forEach(([n, k, c], j) => { const y = R[1] + top + sh * (j + 0.68); line(g, [[s0, y], [s1, y]], C.line, 6 * z); line(g, [[s0, y], [s1, y]], alpha(C[c], 0.3 + 0.4 * got[1]), 3 * z); for (const i of [0, 1]) if (got[i] > 0.05) { disc(g, X(i), y, 5 * z, C[c]); T(env.fact((i ? HI : LO) + k), X(i), y, { raw: true, at: i ? "r" : "l", d: 7, c: C[c], w: 700, s: Math.min(T.fs, 13), mw: 64 * Math.max(1, z * 0.95) }); } if (on > 0) disc(g, X(mv), y, 7 * z, C[c], C.ink, 1.8);
      T(n, (s0 + s1) / 2, y - 3 * z, { at: "t", d: 4, c: C[c] }); });
    T("الأدنى", R[0], R[1] + top * 0.6, { at: "r", d: 2, c: C.muted }); T("الأعلى", R[0] + R[2], R[1] + top * 0.6, { at: "l", d: 2, c: C.muted });
  },
};
