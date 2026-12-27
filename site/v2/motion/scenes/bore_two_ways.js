// E216: a worn cylinder in section and in the plane where it is measured. The piston takes most from the top of the wall. A telescoping gauge, put in through the open end, feels the same plane twice at a right angle, then a lower plane;
// each opening it brings back becomes a mark on one line of diameters: the distance inside a plane is out-of-round, the distance between planes is taper, and the largest mark is judged between the new-part limits and the serviceable limit.
import { seg, segLin, lerp, cl, alpha, mix, z1, tags, disc, box, poly, line, arrow, tick, cross, fade, PI2 } from "../draw.js";
const V = { t1: 0.34, t2: 0.82, b1: 0.12, b2: 0.2 }, M = 0.27;
export default {
  id: "bore_two_ways", kind: "diagram", dur: 28,
  labels: { "الجدار الأصلي": "Original wall", "مقياس تلسكوبي": "Telescoping gauge", "مقطع عند الأعلى": "Cut near the top", "مقطع عند الأسفل": "Cut near the bottom", "الخروج عن الاستدارة": "Out-of-round", "الاستدقاق": "Taper", "حدود الجديدة": "New limits", "حد الخدمة": "Serviceable limit", "القطر": "Diameter" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, z = z1(W, H), T = tags(g, W, H, C, env), A = wide ? [0, H * 0.12, W * 0.34, H] : [0, 0, W * 0.48, H * 0.67], B = wide ? [W * 0.32, 0, W * 0.3, H] : [W * 0.47, 0, W * 0.53, H * 0.67], X0 = wide ? W * 0.65 : W * 0.06, X1 = wide ? W * 0.97 : W * 0.94, ay = wide ? H * 0.52 : H * 0.845;
    const steel = mix(C.panel, C.ink, 0.34), dark = mix(C.panel, C.ink, 0.18), one = C.ctrl, two = C.accent, run = p < 0.16 ? segLin(p, 0, 0.15) : segLin(p, 0.885, 0.955), wear = p < 0.16 ? seg(p, 0.02, 0.14) : 1, t2 = V.t2 + 0.34 * seg(p, 0.89, 0.95), bad = seg(p, 0.93, 0.96);
    // where the gauge is: how high, how far turned, how far its arms are out
    const low = seg(p, 0.55, 0.6) * (1 - seg(p, 0.79, 0.82)), inn = seg(p, 0.17, 0.21) * (1 - seg(p, 0.77, 0.8)), turn = p < 0.5 ? seg(p, 0.35, 0.4) : 1 - seg(p, 0.655, 0.685), a = turn * Math.PI / 2;
    const open = Math.max(seg(p, 0.21, 0.235) * (1 - seg(p, 0.33, 0.35)), seg(p, 0.4, 0.425) * (1 - seg(p, 0.53, 0.55)), seg(p, 0.6, 0.62) * (1 - seg(p, 0.64, 0.655)), seg(p, 0.685, 0.705) * (1 - seg(p, 0.75, 0.77)));
    const v1 = lerp(V.t1, V.b1, low) * wear, v2 = lerp(t2, V.b2, low) * wear;
    // the section: closed head above, open end below
    const r = Math.min(A[2] * 0.29, A[3] * 0.215), cx = A[0] + A[2] * 0.52, y0 = A[1] + A[3] * 0.045 + r * 0.55, L = Math.min(r * 3.2, A[3] * 0.94 - r * 1.35), ys = y0 + r * 0.3, yt = y0 + r * 0.55, yb = y0 + L - r * 0.45, R = (y) => r * (1 + M * wear * lerp(V.t1, V.b1, cl((y - ys) / (yb - ys), 0, 1)));
    for (const s of [-1, 1]) {
      for (let i = 0; i < 9; i++) box(g, s < 0 ? cx - r * 1.62 : cx + r * 1.24, y0 - r * 0.42 + i * r * 0.27, r * 0.38, r * 0.11, 0, i < 4 ? dark : steel, C.ink, 0.8);
      poly(g, [[s * r, y0], [s * r, ys], [s * R(ys), ys + 1], [s * R(yb), yb], [s * R(yb), y0 + L], [s * r * 1.27, y0 + L], [s * r * 1.27, y0 + L - r * 0.32], [s * r * 1.5, y0 + L - r * 0.32], [s * r * 1.5, y0 + L - r * 0.5], [s * r * 1.27, y0 + L - r * 0.5], [s * r * 1.27, y0]].map(([x, y]) => [cx + x, y]), steel, C.ink, 1.3);
      line(g, [[cx + s * r, ys], [cx + s * r, y0 + L]], alpha(C.accent, 0.9 * wear), 1.8, { dash: [4, 4] });
    }
    poly(g, [[-1.27, 0.02], [-1.27, -0.3], [-0.8, -0.55], [0.8, -0.55], [1.27, -0.3], [1.27, 0.02], [1, 0.02], [0.7, -0.22], [-0.7, -0.22], [-1, 0.02]].map(([x, y]) => [cx + x * r, y0 + y * r]), dark, C.ink, 1.3);
    if (run > 0 && run < 1) { const y = lerp(ys, yb - r * 0.75, 0.5 - 0.5 * Math.cos(run * PI2 * 3)), q = g.createLinearGradient(0, y0 - r * 0.2, 0, y0 + r); q.addColorStop(0, alpha(C.power, 0.6)); q.addColorStop(1, alpha(C.accent, 0)); g.fillStyle = q; g.fillRect(cx - r, y0, 2 * r, r); box(g, cx - r * 0.97, y, r * 1.94, r * 0.95, 3, mix(C.panel, C.ink, 0.5), C.ink, 1.3); for (let i = 1; i < 4; i++) line(g, [[cx - r, y + i * r * 0.14], [cx + r, y + i * r * 0.14]], C.bg, 2); box(g, cx - r * 0.12, y + r * 0.95, r * 0.24, Math.max(0, y0 + L + r * 0.3 - y - r * 0.95), 0, dark, C.ink, 1); }
    // the same bar in both views: end-on in one when it lies across the other
    const y = lerp(yt, yb, low) + (1 - inn) * r * 2.6, bar = (G, x, yy, half, h, c) => { box(G, x - half, yy - h / 2, 2 * half, h, h / 2, mix(c, C.ink, 0.2), C.ink, 1.2); box(G, x - Math.min(half, h * 1.7), yy - h * 0.62, 2 * Math.min(half, h * 1.7), h * 1.24, 2, dark, C.ink, 1.2); }, col = turn > 0.5 ? two : one;
    fade(g, inn, () => { line(g, [[cx, y], [cx, y0 + L + r * 0.62]], C.ink, 5 * z); line(g, [[cx, y], [cx, y0 + L + r * 0.62]], dark, 2.6 * z); bar(g, cx, y, Math.abs(Math.cos(a)) * lerp(r * 0.62, R(y), open) + r * 0.09 * Math.sin(a), r * 0.17, col); });
    // the plane of the measurement
    const Q = Math.min(B[2] * 0.33, B[3] * 0.31), bx = B[0] + B[2] * 0.52, by = B[1] + B[3] * (wide ? 0.52 : 0.56), sh = seg(p, 0.03, 0.07);
    fade(g, sh, () => { line(g, [[cx + r * 1.65, lerp(yt, yb, low)], [bx - Q * 1.42, by]], C.dim, 1.5, { dash: [2, 5] }); disc(g, bx, by, Q * 1.4, steel, C.ink, 1.3); g.beginPath(); g.ellipse(bx, by, Q * (1 + M * v1), Q * (1 + M * v2), 0, 0, PI2); g.fillStyle = C.bg; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 1.5; g.stroke(); g.setLineDash([4, 3]); disc(g, bx, by, Q, null, C.accent, 1.6); g.setLineDash([]); });
    fade(g, inn, () => { g.save(); g.translate(bx, by); g.rotate(a); bar(g, 0, 0, lerp(Q * 0.62, Q * (1 + M * lerp(v1, v2, turn)), open), Q * 0.15, col); g.restore(); });
    // one line for all diameters: every reading leaves the plane and lands on it
    const X = (v) => lerp(X0, X1, (v + 0.2) / 1.5), rd = 5.5 * z, lim = seg(p, 0.79, 0.84);
    if (lim > 0) { fade(g, lim, () => { box(g, X(-0.12), ay - 11 * z, X(0.08) - X(-0.12), 22 * z, 2, alpha(C.hyd, 0.45), C.hyd, 1.4); line(g, [[X(1), ay - 17 * z], [X(1), ay + 17 * z]], C.power, 3); }); }
    line(g, [[X0, ay], [X1, ay]], C.ink, 2); arrow(g, X1 - 14, ay, X1 + 5, ay, C.ink, 2);
    [["t1", 0.24, one, V.t1], ["t2", 0.43, two, t2], ["b2", 0.62, two, V.b2], ["b1", 0.705, one, V.b1]].forEach(([k, at, c, v]) => { const f = seg(p, at, at + 0.035); if (!f) return; const h = lerp(Q, rd, f); if (f < 1) box(g, lerp(bx, X(v), f) - h, lerp(by, ay, f) - 3, 2 * h, 6, 3, c); else { const red = k === "t2" && bad > 0.5; line(g, [[X(v), ay - 9 * z], [X(v), ay + 9 * z]], C.ink, 1.4); if (k[0] === "t") disc(g, X(v), ay, rd, red ? C.power : c, C.ink, 1.4); else { g.save(); g.translate(X(v), ay); g.rotate(Math.PI / 4); box(g, -rd * 0.8, -rd * 0.8, rd * 1.6, rd * 1.6, 0, c, C.ink, 1.4); g.restore(); } } });
    const br = (u, v, s, k, t) => { if (!k) return; const Y = ay + s * 20 * z; line(g, [[X(u), Y - s * 7 * z], [X(u), Y], [lerp(X(u), X(v), k), Y], [lerp(X(u), X(v), k), Y - s * 7 * z]], C.ink, 1.8); if (k > 0.9) T(t, (X(u) + X(v)) / 2, Y, { at: s < 0 ? "t" : "b", d: 5 }); }, off = p < 0.785;
    if (off) { br(V.t1, t2, -1, seg(p, 0.475, 0.505), "الخروج عن الاستدارة"); br(V.b2, t2, 1, seg(p, 0.735, 0.765), "الاستدقاق"); }
    if (lim > 0.9) { T("حدود الجديدة", X(-0.02), ay + 13 * z, { at: "bB", d: 5 }); T("حد الخدمة", X(1), ay + 17 * z, { at: "b", d: 5, c: C.power }); const s = 11 * z, m = X(bad ? t2 : V.t2); if (bad) fade(g, bad, () => cross(g, m, ay - 28 * z, s, C)); else fade(g, seg(p, 0.845, 0.87) * (1 - seg(p, 0.885, 0.9)), () => tick(g, m, ay - 28 * z, s, C)); }
    if (p < 0.78) T("القطر", X1 - 8 * z, ay, { at: "b", d: 10 * z, c: C.dim });
    if (p > 0.12 && p < 0.2) T("الجدار الأصلي", bx, by - Q, { at: "b", d: 20 * z, c: C.accent, lead: true });
    if (p > 0.235 && p < 0.34) T("مقياس تلسكوبي", bx, by, { at: "b", d: 14 * z });
    if (p > 0.2) T(low > 0.5 ? "مقطع عند الأسفل" : "مقطع عند الأعلى", bx, by - Q * 1.4, { at: "t", d: 5, c: C.dim });
  },
};
