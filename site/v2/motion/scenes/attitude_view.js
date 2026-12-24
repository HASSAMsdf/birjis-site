// P086: what the pilot sees over the cowling, and below it a strip that writes who moves first: nose, power, airspeed, trim. In a climb the nose goes first and the
// power follows; in levelling off the power waits for the airspeed; in a descent the power goes first. The trim is always the last.
import { seg, lerp, alpha, mix, D2R, z1, tags, line, poly, arrow, label, badge, sky, disc, tree, tower, hills, at } from "../draw.js";
const kf = (p, k) => { let i = 0; while (i < k.length - 2 && p > k[i + 1][0]) i++; return lerp(k[i][1], k[i + 1][1], seg(p, k[i][0], k[i + 1][0])); };
const PIT = [[0.18, 0], [0.24, 2.8], [0.29, 2.8], [0.34, 0], [0.38, 0], [0.43, 8], [0.575, 8], [0.62, 0], [0.82, 0], [0.87, -5]], POW = [[0.425, 0.6], [0.47, 0.95], [0.685, 0.95], [0.72, 0.6], [0.755, 0.6], [0.8, 0.2]], SPD = [[0.4, 0.78], [0.5, 0.35], [0.6, 0.35], [0.68, 0.78], [0.775, 0.78], [0.83, 0.5]];
const ROW = [["الأنف", (p) => kf(p, PIT) / 16 + 0.45, "accent"], ["القدرة", (p) => kf(p, POW), "fuel"], ["السرعة", (p) => kf(p, SPD), "sys"], ["الموازنة", null, "ink"]], TRIM = [0.525, 0.735, 0.93];
const WHO = [[0.385, 0, 1], [0.43, 1, 2], [0.58, 0, 1], [0.61, 2, 2], [0.69, 1, 3], [0.76, 1, 1], [0.785, 2, 2], [0.825, 0, 3]], CUT = [0.16, 0.36, 0.56, 0.745];
const bank = (p) => -24 * (seg(p, 0.17, 0.22) - seg(p, 0.29, 0.35)), turn = (p) => { let s = 0; for (let q = 0.16; q < Math.min(p, 0.36); q += 0.004) s += bank(q) * 0.004; return s; };
export default {
  id: "attitude_view", kind: "cockpit", dur: 24,
  labels: { "الأفق": "Horizon", "غطاء المحرك": "Engine cowling", "الأنف": "Nose", "القدرة": "Power", "السرعة": "Airspeed", "الموازنة": "Trim" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 2, z = z1(W, H), T = tags(g, W, H, C, env), A = wide ? [0, 0, W * 0.5, H] : [0, 0, W, H * 0.56], B = wide ? [W * 0.5, 0, W * 0.5, H] : [0, H * 0.56, W, H * 0.44];
    // ---- out of the windshield
    const cx = A[0] + A[2] / 2, h0 = A[1] + A[3] * 0.42, top = A[1] + A[3] * 0.66, pit = kf(p, PIT), b = bank(p), k = A[3] * 0.026, R = A[2] + A[3], hy = pit * k; g.save(); g.beginPath(); g.rect(...A); g.clip();
    at(cx, h0, -b * D2R, () => { sky(g, -R, hy - R, 2 * R, R, C, { top: 0.12, low: 0.42 }); g.fillStyle = mix(C.bg, C.hyd, 0.3); g.fillRect(-R, hy, 2 * R, R); const dx = -turn(p) * A[2] * 0.26, N = A[2] * 1.7; hills(g, -R + ((dx * 0.7) % 40), hy + 1, 2 * R, A[3] * 0.13, C, { c: mix(C.bg, C.hyd, 0.42) });
      for (let i = 0; i < 9; i++) { const X = ((i * 0.137 * N + dx + N * 40) % N) - N / 2, d = 6 + (i % 3) * 9; tree(g, X, hy + d * z, (6 + d * 0.8) * z, C); } tower(g, dx, hy + 3, A[3] * 0.17, C); line(g, [[-R, hy], [R, hy]], C.ink, 2); }, g);
    const c = []; for (let i = 0; i <= 24; i++) { const u = i / 12 - 1; c.push([cx + u * A[2] * 0.4, top + (A[3] * 0.38) * Math.abs(u) ** 2.6]); } poly(g, [...c, [cx + A[2] * 0.4, A[1] + A[3]], [cx - A[2] * 0.4, A[1] + A[3]]], mix(C.panel, C.struct, 0.42), mix(C.panel, C.ink, 0.7), 2); line(g, [[cx, top + 4], [cx, A[1] + A[3]]], alpha(C.ink, 0.25), 1.5); g.fillStyle = mix(C.bg, C.panel, 0.6); g.fillRect(A[0], A[1] + A[3] * 0.93, A[2], A[3] * 0.07);
    for (const s of [-1, 1]) poly(g, [[cx + s * A[2] * 0.5, A[1]], [cx + s * A[2] * 0.43, A[1]], [cx + s * A[2] * 0.49, A[1] + A[3]], [cx + s * A[2] * 0.5, A[1] + A[3]]], C.panel, C.muted, 1.4); g.restore();
    // how far the horizon stands over the cowling: that is the attitude
    const ax = cx + A[2] * 0.2, th = -b * D2R, yh = h0 + hy * Math.cos(th) + (ax - cx + hy * Math.sin(th)) * Math.tan(th), yc = top + A[3] * 0.38 * 0.5 ** 2.6; if (Math.abs(b) < 2 && Math.abs(yc - yh) > 10) { arrow(g, ax, (yh + yc) / 2, ax, yh, C.accent, 2.6, 8); arrow(g, ax, (yh + yc) / 2, ax, yc, C.accent, 2.6, 8); }
    if (p < 0.16) { T("الأفق", A[0] + A[2] * 0.2, h0 + hy, { at: "b", d: 4 }); T("غطاء المحرك", cx, top + A[3] * 0.14, { at: "c" }); }
    // ---- the strip: time runs to the right
    g.fillStyle = C.bg; g.fillRect(...B); line(g, wide ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 2); const nx = B[0] + 64 * z, X = (u) => nx + 6 + u * (B[2] - 64 * z - 18), rh = (B[3] - 10) / 4, y0 = B[1] + 5, n = CUT.filter((q) => p >= q).length, a = [0, ...CUT, 1]; g.fillStyle = alpha(C.accent, 0.09); g.fillRect(X(a[n]), y0, X(a[n + 1]) - X(a[n]), B[3] - 10);
    for (const q of CUT) line(g, [[X(q), y0], [X(q), y0 + rh * 4]], C.line, 1.2, { dash: [3, 4] }); const r = Math.max(9.8, Math.min(10.5 * z, rh * 0.36)), Y = (i, v) => y0 + rh * (i + 0.86 - 0.72 * v);
    ROW.forEach(([t, f, c], i) => { if (i) line(g, [[B[0] + 8, y0 + rh * i], [B[0] + B[2] - 8, y0 + rh * i]], alpha(C.line, 0.8), 1); label(g, env.t(t), nx - 4, y0 + rh * (i + 0.5), { s: T.fs - 0.5, w: 600, c: C[c], a: "right", mw: 58 * z }); if (!f) return; const q = []; for (let j = 0; j <= 100; j++) { const u = Math.min(p, j / 100); q.push([X(u), Y(i, f(u))]); if (u >= p) break; } line(g, q, C[c], 2.8); disc(g, ...q[q.length - 1], 4, C[c]); });
    for (const q of TRIM) if (p > q) disc(g, X(q), y0 + rh * 3.5, 6 * z, C.ink, null); line(g, [[X(p), y0], [X(p), y0 + rh * 4]], alpha(C.ink, 0.55), 1.4);
    for (const [q, i, m] of WHO) if (p > q) badge(g, String(m), X(q) - r * 0.4, Y(i, ROW[i][1](q)) + (ROW[i][1](q) > 0.5 ? r * 1.15 : -r * 1.15), r, C, C[ROW[i][2]]);
  },
};
