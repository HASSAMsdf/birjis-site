// P068: why the aircraft that will hit you does not move on the glass. From above, the line of sight to it keeps the same angle at every moment while it gets shorter; the other one's lines turn, and it slides off the glass.
// The size on the glass is 1 / distance: small for long, then all at once. At the end the same meeting with an early turn behind it (it is on the right and has the right of way).
import { cl, seg, segLin, lerp, alpha, mix, split, z1, tags, top, side, plane, arrow, line, disc, sky, land, hills, poly, fade, D2R } from "../draw.js";
const TH = [0.6, 1.04], T0 = 0.38, OK = (t) => [-0.1 - 0.8 * t, 1.2], HIT = (t) => [TH[0] * (1 - t), 1.04 - 0.04 * t];
const time = (p) => (p < 0.66 ? 0.5 * segLin(p, 0.05, 0.3) + 0.1 * segLin(p, 0.32, 0.48) + 0.3 * segLin(p, 0.5, 0.64) : p < 0.74 ? lerp(0.9, T0, seg(p, 0.67, 0.73)) : T0 + 0.29 * segLin(p, 0.75, 0.97));
// me: straight up the picture; in the last part I turn right from T0 on
const me = (p) => { const t = time(p); if (p < 0.74) return [0, t, 0]; const h = 46 * seg(p, 0.75, 0.85), n = 12; let x = 0, y = T0; for (let i = 0; i < n; i++) { const q = 0.74 + (p - 0.74) * (i + 0.5) / n, a = 46 * seg(q, 0.75, 0.85) * D2R, d = (t - T0) / n; x += Math.sin(a) * d; y += Math.cos(a) * d; } return [x, y, h]; };
export default {
  id: "fixed_spot", kind: "flight", dur: 24,
  labels: { "أنت": "You", "تتحرك في الزجاج": "Moves on the glass", "ثابتة في مكانها": "Stays in place", "مسار تصادم": "Collision course", "خط النظر": "Line of sight", "تنعطف خلفها": "You turn behind it", "تغادر مكانها": "It leaves its place" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, W / H > 1.35 ? 0.46 : 0.55), z = z1(W, H), T = tags(g, W, H, C, env), wide = B[0] > 0, t = time(p), M = me(p), s = Math.min(A[2] / 1.5, A[3] / 1.46), P = (q) => [A[0] + A[2] * 0.5 + q[0] * s, A[1] + (A[3] + 1.2 * s) / 2 - (q[1] - 0.01) * s], turn = p > 0.74, last = seg(p, 0.5, 0.64) * (1 - seg(p, 0.67, 0.7)), c = last > 0.3 ? C.power : C.accent;
    // from above
    g.fillStyle = mix(C.bg, C.hyd, 0.1); g.fillRect(...A); const m = P(M), a = P(OK(t)), b = P(HIT(t));
    line(g, [P([0, 0]), P([0, 1.02])], alpha(C.ink, 0.35), 1.3, { dash: [4, 6] }); line(g, [P(HIT(0)), P([-0.35, 0.98])], alpha(c, 0.4), 1.3, { dash: [4, 6] });
    if (turn) { const h = 46 * D2R, e = [M[0] + Math.sin(h) * 0.62, M[1] + Math.cos(h) * 0.62]; if (p > 0.84) line(g, [m, P(e)], C.hyd, 2.2, { dash: [5, 5] }); }
    // the lines of sight at equal moments: the harmless one's turn, the dangerous one's stay parallel
    const n = Math.floor(Math.min(t, 0.62) / 0.1 + 1e-6); if (!turn) for (let i = 0; i <= n; i++) { const u = i * 0.1, f = 0.28 + 0.4 * i / 6, o = P([0, u]); if (p < 0.5) line(g, [o, P(OK(u))], alpha(C.sys, f), 1.5); line(g, [o, P(HIT(u))], alpha(c, f + 0.15), 1.8); disc(g, ...o, 2 * z, alpha(C.ink, 0.6)); }
    line(g, [m, b], c, 2.4); if (p < 0.5) line(g, [m, a], C.sys, 2.2);
    if (last > 0.6) disc(g, ...P([0, 1]), 11 * z, alpha(C.power, 0.25), C.power, 1.6);
    const L = 0.16 * s; if (t < 0.8 && !turn) plane(g, ...a, Math.PI, L * 0.62, C.sys); plane(g, ...b, Math.PI, L * 0.62, c); top(g, ...m, L * 1.35, M[2], C, { fill: C.ink }); T.keep([m[0] - L * 0.7, m[1] - L * 0.7, L * 1.4, L * 1.4]); T.keep([b[0] - L * 0.6, b[1] - L * 0.6, L * 1.2, L * 1.2]);
    if (p < 0.3) T("أنت", ...m, { at: "lb", d: L * 0.8 }); if (p > 0.3 && p < 0.5) T("خط النظر", (m[0] + b[0]) / 2 + 6, (m[1] + b[1]) / 2 + 6 * z, { at: "rb", d: 8 * z, c }); if (last > 0.6) T("مسار تصادم", ...P([0, 1]), { at: "lt", d: 16 * z, c: C.power }); if (p > 0.87) T("تنعطف خلفها", m[0] + 10 * z, m[1] + 6 * z, { at: "bl", d: 20 * z, c: C.hyd });
    // through the windshield: 110 degrees of it, the same moments
    g.save(); g.beginPath(); g.rect(...B); g.clip(); g.fillStyle = C.panel; g.fillRect(...B); const x0 = B[0] + 10 * z, x1 = B[0] + B[2] - 10 * z, y0 = B[1] + 12 * z, y1 = B[1] + B[3] * 0.76, hy = lerp(y0, y1, 0.56), gw = x1 - x0, X = (d) => (x0 + x1) / 2 + d / 55 * gw / 2, rel = (q) => { let d = Math.atan2(q[0] - M[0], q[1] - M[1]) / D2R - M[2]; return d; }, D = (q) => Math.hypot(q[0] - M[0], q[1] - M[1]);
    g.save(); g.beginPath(); g.moveTo(x0, y1); g.quadraticCurveTo(x0 + 4 * z, y0, x0 + 34 * z, y0); g.lineTo(x1 - 34 * z, y0); g.quadraticCurveTo(x1 - 4 * z, y0, x1, y1); g.closePath(); g.clip();
    sky(g, x0, y0, gw, hy - y0, C, { top: 0.2, low: 0.42 }); land(g, x0, hy, gw, y1 - hy + 4, C); hills(g, X(-140 - M[2]), hy + 1, gw * 4.2, 15 * z, C, { k: 1 });
    const pa = [X(rel(OK(t))), hy - 26 * z], pb = [X(rel(HIT(t))), hy - 26 * z], sz = gw * 0.06, a0 = X(rel0(OK(0))), b0 = X(rel0(HIT(0)));
    if (!turn && t < 0.8) { if (p > 0.09) { line(g, [[a0, pa[1]], pa], C.sys, 2, { dash: [3, 4] }); disc(g, a0, pa[1], 4 * z, null, C.sys, 1.5); } side(g, ...pa, sz / D(OK(t)), 0, C, { fill: C.sys, edge: C.sys }); }
    if (turn) { disc(g, b0, pb[1], 17 * z, null, alpha(C.accent, 0.7), 1.6); if (pb[0] < b0 - 24 * z) arrow(g, b0 - 17 * z, pb[1], pb[0] + sz * 0.7 / D(HIT(t)), pb[1], C.hyd, 2.4, 9); }
    side(g, ...pb, sz / D(HIT(t)), 0, C, { fill: last > 0.3 ? mix(C.ink, C.power, 0.55) : C.ink, edge: last > 0.3 ? C.bg : C.ink }); if (!turn) disc(g, b0, pb[1], 17 * z, null, c, 2);
    g.restore(); g.beginPath(); g.moveTo(x0, y1); g.quadraticCurveTo(x0 + 4 * z, y0, x0 + 34 * z, y0); g.lineTo(x1 - 34 * z, y0); g.quadraticCurveTo(x1 - 4 * z, y0, x1, y1); g.closePath(); g.strokeStyle = C.struct; g.lineWidth = 5 * z; g.stroke();
    g.beginPath(); g.moveTo(B[0], B[1] + B[3]); g.lineTo(B[0], y1); g.quadraticCurveTo((x0 + x1) / 2, y1 - 30 * z, B[0] + B[2], y1); g.lineTo(B[0] + B[2], B[1] + B[3]); g.closePath(); g.fillStyle = mix(C.panel, C.struct, 0.35); g.fill(); g.restore();
    line(g, wide ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 1.5);
    const ly = wide ? y1 + 26 * z : y1 + 18 * z; T.keep([b0 - 18 * z, pb[1] - 18 * z, 36 * z, 36 * z]);
    if (p > 0.1 && p < 0.5) T("تتحرك في الزجاج", Math.max(pa[0], x0 + 64 * z), pa[1] + 10 * z, { at: "bt", d: 12 * z, c: C.sys }); if (p > 0.3 && p < 0.5) T("ثابتة في مكانها", b0, pb[1] + 14 * z, { at: "bt", d: 10 * z, c }); if (p > 0.88) T("تغادر مكانها", (pb[0] + b0) / 2, pb[1] + 6 * z, { at: "b", d: 14 * z, c: C.hyd });
    function rel0(q) { return Math.atan2(q[0], q[1]) / D2R; }
  },
};
