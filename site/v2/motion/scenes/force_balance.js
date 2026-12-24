// P010: the four forces on the aircraft, and beside it the same four arrows laid head to tail. They close in steady level flight; more thrust opens the figure; in the climb a part of the
// weight acts rearward and closes it again, with a lift a little shorter than the weight; less thrust gives a steady descent, where a part of the weight acts forward.
import { cl, seg, lerp, alpha, z1, tags, side, sideAt, sky, wind, arrow, line, plunger, disc, D2R } from "../draw.js";
export default {
  id: "force_balance", kind: "flight", dur: 20,
  labels: { "الرفع": "Lift", "الوزن": "Weight", "الدفع": "Thrust", "المقاومة": "Drag", "الخانق": "Throttle", "الأسهم مغلقة: توازن": "Closed: in balance", "فائض الدفع": "Excess thrust", "جزء الوزن إلى الخلف": "Rearward part of weight", "جزء الوزن إلى الأمام": "Forward part of weight", "الرفع أقصر من الوزن": "Lift shorter than weight" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, z = z1(W, H), T = tags(g, W, H, C, env), aw = W * (wide ? 0.6 : 0.63), A = [0, 0, aw, H], B = [aw, 0, W - aw, H];
    const up = seg(p, 0.24, 0.34), dn = seg(p, 0.82, 0.88), gm = 15 * seg(p, 0.46, 0.6) - 25 * seg(p, 0.86, 0.94), a = gm * D2R, D = 0.3, sn = Math.sin(a), Th = lerp(lerp(D, D + Math.sin(15 * D2R), up), D - Math.sin(10 * D2R), dn), Lf = Math.cos(a);
    const f = [-Math.cos(a), -sn], u = [sn, -Math.cos(a)], c = { L: C.hyd, W: C.ink, T: C.accent, D: C.ctrl };
    sky(g, A[0], A[1], A[2], A[3], C); g.save(); g.beginPath(); g.rect(...A); g.clip(); wind(g, A, a, (p * 700 + 500 * (up - dn * 0.5) * p) * z, alpha(C.ink, 0.16), { n: 16, len: 26 }); g.restore();
    // the aircraft and its forces, all on one scale
    const len = aw * 0.56, x = aw * 0.49, y = H * 0.47, U = Math.min(H * 0.3, len * 0.95), hw = 3.4 * Math.min(z, 1.4), pt = (q, v, k) => [q[0] + v[0] * U * k, q[1] + v[1] * U * k], pitch = gm + 2;
    side(g, x, y, len, pitch, C, { prop: true }); const n = sideAt("spinner", x, y, len, pitch), t = sideAt("rudder", x, y, len, pitch), cg = [x - len * 0.03, y + len * 0.02], cl0 = [x + len * 0.015, y - len * 0.1], n1 = [n[0] - 6, n[1]], t1 = [t[0] + len * 0.07, t[1] + len * 0.05];
    const E = { L: pt(cl0, u, Lf), W: pt(cg, [0, 1], 1), T: pt(n1, f, Th), D: pt(t1, f, -D) }; arrow(g, ...cl0, ...E.L, c.L, hw, 11); arrow(g, ...cg, ...E.W, c.W, hw, 11); arrow(g, ...n1, ...E.T, c.T, hw, 11); arrow(g, ...t1, ...E.D, c.D, hw, 11); disc(g, ...cg, 3.5, C.ink);
    line(g, [[aw, 14], [aw, H - 14]], C.line, 1.2);
    // the same arrows head to tail: weight, thrust, lift, drag
    const cmp = seg(p, 0.68, 0.74) - seg(p, 0.8, 0.83), R = Math.min(H * 0.6, H - 108, B[2] * 1.22), go = (q, v, k) => [q[0] + v[0] * R * k, q[1] + v[1] * R * k], X4 = [0, f[0] * Th, f[0] * Th + u[0] * Lf, f[0] * (Th - D) + u[0] * Lf, Math.max(0, -sn), (32 * z / R) * cmp], O = [B[0] + B[2] / 2 - (Math.min(...X4) + Math.max(...X4)) / 2 * R, H * 0.48 - R / 2], P1 = go(O, [0, 1], 1), P2 = go(P1, f, Th), P3 = go(P2, u, Lf), P4 = go(P3, f, -D), closed = Math.hypot(P4[0] - O[0], P4[1] - O[1]) < R * 0.03;
    const sh = (k) => seg(p, 0.02 + k * 0.035, 0.06 + k * 0.035), put = (q, r, col, k) => { const e = sh(k); arrow(g, q[0], q[1], lerp(q[0], r[0], e), lerp(q[1], r[1], e), col, hw, 11); };
    if (closed && p > 0.16) { g.beginPath(); [O, P1, P2, P3].forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.closePath(); g.fillStyle = alpha(C.hyd, 0.16); g.fill(); }
    // the weight's part along the path
    if (Math.abs(sn) > 0.06) { const F = go(P1, f, sn), o = [-u[0] * 9 * z, -u[1] * 9 * z]; line(g, [O, F], alpha(C.ink, 0.55), 1.4, { dash: [4, 4] }); arrow(g, F[0] + o[0], F[1] + o[1], P1[0] + o[0], P1[1] + o[1], C.muted, hw * 0.8, 8); T.keep([Math.min(P2[0], P1[0]) - 6, Math.min(P1[1], P2[1]) - 6, Math.abs(P1[0] - P2[0]) + 12, Math.abs(P1[1] - P2[1]) + 24]); if (cmp < 0.3) T(sn > 0 ? "جزء الوزن إلى الخلف" : "جزء الوزن إلى الأمام", B[0] + B[2] / 2, Math.max(F[1], P1[1]) + 12 * z, { at: "bB", d: 4, c: C.muted, mw: B[2] - 14 }); }
    put(O, P1, c.W, 0); put(P1, P2, c.T, 1); put(P2, P3, c.L, 2); put(P3, P4, c.D, 3);
    if (!closed && p < 0.6) { arrow(g, ...O, ...P4, alpha(C.accent, 0.9), 2.4, 9); }
    // lift laid beside the weight
    if (cmp > 0.02) { const X = O[0] + 14 * z, b = [X, O[1] + R], e = [X, b[1] - R * Lf]; g.save(); g.globalAlpha = cl(cmp, 0, 1); arrow(g, ...b, ...e, c.L, hw, 11); line(g, [[O[0] - 6, O[1]], [X + 16 * z, O[1]]], C.accent, 1.6, { dash: [3, 3] }); line(g, [[X - 8, e[1]], [X + 16 * z, e[1]]], C.accent, 1.6, { dash: [3, 3] }); g.restore(); T.keep([O[0], O[1], 30 * z, R]); }
    // the throttle: in is more
    const ty = H - 24 * z, tx = 60 * z; plunger(g, tx, ty, 8 * z, lerp(lerp(0.5, 0.05, up), 0.95, dn), C, C.accent); T.keep([tx - 44 * z, ty - 12 * z, 56 * z, 24 * z]); T("الخانق", tx + 8 * z, ty, { at: "r", d: 6, c: C.muted });
    for (const q of [[cg[0] - 5, cg[1], 10, U], [cl0[0] - 5, E.L[1], 12, U]]) T.keep(q);
    T("الرفع", ...E.L, { at: "tr", d: 4, c: c.L }); T("الوزن", ...E.W, { at: "br", d: 4, c: c.W }); T("الدفع", (n1[0] + E.T[0]) / 2, Math.min(n1[1], E.T[1]), { at: "tb", d: 9, c: c.T }); T("المقاومة", Math.min(E.D[0] - 8, aw - 38 * z), E.D[1], { at: gm < -2 ? "tb" : "bt", d: gm < -2 ? 19 * z : 10, c: c.D });
    const top = O[1] - R * 0.05, mx = B[0] + B[2] / 2; if (p > 0.16 && closed && cmp < 0.3) T("الأسهم مغلقة: توازن", mx, Math.min(top, P3[1]) - 6, { at: "t", d: 6, c: C.hyd, mw: B[2] - 12 }); else if (up > 0.4 && p < 0.5) T("فائض الدفع", (O[0] + P4[0]) / 2, Math.min(O[1], P4[1]), { at: "t", d: 10, c: C.accent, mw: B[2] - 12 }); if (cmp > 0.3) T("الرفع أقصر من الوزن", mx, top - 6, { at: "t", d: 6, c: C.accent, mw: B[2] - 12 });
  },
};
