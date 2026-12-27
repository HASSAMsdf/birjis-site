// E193: the venturi of the fuel/air control unit as a measuring instrument (PP pp. 2-5, 2-21, 2-22; GEN p. 5-30). Above, the real sleeve and impact tubes come out of the mouth of the unit. Below, a venturi cut open, its throat half the area:
// equal bites of air stretch and hurry through it; a tube of liquid stands between the impact pressure and the throat pressure. Twice the air lifts it four times as high, and the fuel, through its fixed hole, follows the same square rule. The narrowing is drawn stronger than the real one.
import { cl, seg, lerp, alpha, mix, split, z1, tags, line, poly, box, disc, arrow, fade, curve, D2R } from "../draw.js";
const two = (W, H) => split(W, H, W / H > 1.35 ? 0.38 : 0.35), out = (p) => seg(p, 0.03, 0.14), air = (p) => 1 + seg(p, 0.6, 0.7), rad = (u) => 1 - 0.293 * seg(u, 0.1, 0.42) * (1 - seg(u, 0.5, 0.86));
const gone = (p) => { let s = 0; for (let i = 0; i < 40; i++) s += air(p * (i + 0.5) / 40) * p / 40; return s; }, N = 60, TT = [0]; for (let i = 0; i < N; i++) TT.push(TT[i] + rad((i + 0.5) / N) ** 2 / N);   // the air that fits between the mouth and each place
const place = (t) => { if (t <= 0) return 0; for (let i = 0; i < N; i++) if (t < TT[i + 1]) return (i + (t - TT[i]) / (TT[i + 1] - TT[i])) / N; return 1; };
export default {
  id: "throat_times_four", kind: "model", dur: 26, three: "aircraft",
  labels: { "الفنتوري": "Venturi", "أنابيب الصدم": "Impact tubes", "الخصر": "Throat", "السرعة": "Speed", "ضغط أعلى": "Higher pressure", "ضغط أقل": "Lower pressure", "الخانق": "Throttle", "الهواء": "Air", "الفرق": "Difference", "الوقود": "Fuel" },
  facts: [],
  rect: (W, H) => two(W, H)[0],
  view: (p, C) => ({ only: ["servo_venturi", "servo_impact_tubes", "throttle_plate", "fuel_air_control_unit"], ghost: ["fuel_air_control_unit"], glow: { servo_impact_tubes: C.sys }, move: { servo_venturi: [0.07 * out(p), 0, 0], servo_impact_tubes: [0.115 * out(p), 0, 0] }, cam: { fit: ["fuel_air_control_unit", "air_box"], dir: [1, 0.32, -0.62], k: 0.62, fov: 26 } }),
  over(g, W, H, p, C, env) {
    const [A, B] = two(W, H), wide = B[0] > 0, z = z1(W, H), T = tags(g, W, H, C, env), a = air(p), k = gone(p) * 1.9, bg = alpha(C.bg, 0.85), V = env.at("servo_venturi"), I = env.at("servo_impact_tubes");
    line(g, wide ? [[B[0], 12], [B[0], H - 12]] : [[12, B[1]], [W - 12, B[1]]], C.line, 1); if (V && p > 0.1) { T("الفنتوري", V[0], V[1] - A[3] * 0.22, { at: "tT", d: 6, lead: true }); T("أنابيب الصدم", I[0] - (wide ? 0 : 16), I[1] + (wide ? 26 : 0), { at: wide ? "b" : "l", d: wide ? 16 : 10, lead: true, c: C.sys, bg }); }
    // the duct: bites of air of one size
    const bw = 126 * z, x0 = B[0] + 10 * z, L = B[2] - 26 * z - bw * seg(p, 0.375, 0.42), R = 42 * z * (1.4 - 0.4 * seg(p, 0.155, 0.18)), cy = B[1] + R + (wide ? 34 : 14) * z, X = (u) => x0 + u * L, q = (u, d) => [X(u), cy + d * R * rad(u)], us = Array.from({ length: 41 }, (_, i) => i / 40), wall = mix(C.panel, C.struct, 0.75), M = 9, mark = Math.floor(k * M - 0.18 * M);
    for (let i = -1; i <= M * TT[N] + 1; i++) { const t0 = (i + (k * M) % 1) / M, u0 = place(t0), u1 = place(t0 + 0.72 / M); if (u1 - u0 < 0.002 || u0 >= 1) continue; const s = Array.from({ length: 7 }, (_, j) => lerp(u0, u1, j / 6)), id = Math.floor(k * M) - i, hot = p > 0.17 && p < 0.42 && id === 3; poly(g, [...s.map((u) => q(u, -0.93)), ...s.reverse().map((u) => q(u, 0.93))], alpha(hot ? C.accent : C.sys, hot ? 0.75 : 0.34), hot ? C.accent : alpha(C.sys, 0.7), hot ? 2 : 1); }
    for (const d of [-1, 1]) poly(g, [...us.map((u) => q(u, d)), [X(1), cy + d * (R + 7 * z)], [X(0), cy + d * (R + 7 * z)]], wall, C.muted, 1);
    // the throttle plate behind it, and the speed of the air
    const ta = lerp(38, 84, a - 1) * D2R, tx = X(0.78), tr = R * 0.92; line(g, [[tx - Math.sin(ta) * tr, cy - Math.cos(ta) * tr], [tx + Math.sin(ta) * tr, cy + Math.cos(ta) * tr]], p > 0.57 && p < 0.75 ? C.accent : C.ink, 4 * z); disc(g, tx, cy, 4 * z, C.ink);
    if (p > 0.18) fade(g, seg(p, 0.18, 0.22), () => { const s1 = Math.min(11 * z, L * 0.05) * a; for (const [u, m] of [[0.12, 1], [0.46, 2]]) arrow(g, X(u) - s1 * m, cy, X(u) + s1 * m, cy, C.ink, 3 * z, 9 * z); });
    // how fast the air is at each place, drawn under that place
    const sc = seg(p, 0.18, 0.24) * (1 - seg(p, 0.4, 0.43)), gy = B[1] + B[3] - (wide ? 40 : 16) * z, gh = (gy - cy - R - 40 * z) / 2; if (sc > 0) fade(g, sc, () => { line(g, [[X(0), gy], [X(1), gy]], C.muted, 1.4); line(g, us.filter((u) => u <= seg(p, 0.18, 0.36) + 0.01).map((u) => [X(u), gy - gh / rad(u) ** 2]), C.accent, 3 * z); T("السرعة", X(0.72), gy - gh * 0.5, { at: "c", c: C.accent }); });
    // the liquid between the two pressures: the impact tube on the left, the slot at the throat on the right
    const ub = seg(p, 0.42, 0.47), lx = X(0.2), rx = X(0.46), y0 = cy + R + 7 * z, yb = B[1] + B[3] - (wide ? 34 : 24) * z, ym = lerp(y0, yb, 0.62), h1 = (yb - y0) * 0.105, h = h1 * a * a * seg(p, 0.45, 0.52);
    if (ub > 0) fade(g, ub, () => { const w = 9 * z, tip = [X(0.09), cy + R * 0.42]; line(g, [tip, [lx, tip[1]], [lx, y0]], C.sys, 5 * z); line(g, [tip, [tip[0] + 7 * z, tip[1]]], C.bg, 2 * z); line(g, [[rx, cy + R * rad(0.46)], [rx, y0]], C.ctrl, 5 * z);
      line(g, [[lx, y0], [lx, yb], [rx, yb], [rx, y0]], alpha(C.muted, 0.6), w + 3 * z, { cap: "butt" }); line(g, [[lx, y0], [lx, yb], [rx, yb], [rx, y0]], C.bg, w, { cap: "butt" }); line(g, [[lx, ym + h / 2], [lx, yb], [rx, yb], [rx, ym - h / 2]], C.accent, w - z, { cap: "butt" });
      if (h > 3) { const mx = (lx + rx) / 2; for (const [y, x] of [[ym + h / 2, lx], [ym - h / 2, rx]]) line(g, [[x, y], [mx, y]], alpha(C.accent, 0.7), 1.3, { dash: [4, 3] }); if (h > 14 * z) for (const d of [-1, 1]) arrow(g, mx, ym, mx, ym + d * h / 2, C.accent, 2, 7 * z); } });
    // three columns: air, difference, fuel
    const cx = B[0] + B[2] - bw - 4 * z, base = B[1] + B[3] - 12 * z, un = (base - B[1] - 34 * z) / 4, f = 1 + seg(p, 0.82, 0.9), on = [0.46, 0.5, 0.79]; [["الهواء", a, C.sys, 1], ["الفرق", a * a, C.accent, 1], ["الوقود", f, C.fuel, f]].forEach(([t, v, c], i) => { const s = seg(p, on[i], on[i] + 0.04), x = cx + (i + 0.5) * bw / 3; if (s <= 0) return; fade(g, s, () => { const hh = un * v * s; box(g, x - 10 * z, base - hh, 20 * z, hh, 2, alpha(c, 0.85)); for (let j = 1; j < v - 0.02; j++) line(g, [[x - 10 * z, base - un * j], [x + 10 * z, base - un * j]], C.bg, 2); }); T(t, x, base - un * v, { at: "t", d: 3 * z, c }); });
    if (p > 0.47) line(g, [[cx, base], [cx + bw, base]], C.muted, 1.4);
    // names
    T.keep([X(0.36), cy - R * 0.3, L * 0.2, R * 0.6]); if (p > 0.16 && p < 0.42) { T("الخصر", X(0.46), cy + R + 7 * z, { at: "b", d: 4 * z }); }
    if (ub > 0.6 && p < 0.6) { T("ضغط أعلى", lx, yb, { at: "bl", d: 7 * z, c: C.sys }); T("ضغط أقل", rx, y0 + 12 * z, { at: "r", d: 9 * z, c: C.ctrl }); } if (p > 0.58 && p < 0.78) T("الخانق", tx, cy + R + 7 * z, { at: "b", d: 4 * z, c: C.accent });
  },
};
