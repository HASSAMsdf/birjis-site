// P131: what the small airplane of the turn coordinator answers to. Its gyro sits on a tilted axis, so it feels rolling and turning together (PHAK ch. 8, IFH ch. 5): the picture adds the two.
// A quick roll into a bank: the symbol leans hard although the bank is still small. The roll stops: only the turn is left, and the wing comes to the mark. Slower at the same bank: a faster turn, so the symbol
// passes the mark and the bank has not changed. Less bank: back on the mark. The rate of turn follows the bank and the speed (tan of the bank over the speed); the sizes are only drawn.
import { seg, alpha, mix, D2R, split, z1, tags, rear, top, sky, line, arrow, poly, disc, box, at, cl } from "../draw.js";
const bank = (p) => 27 * seg(p, 0.12, 0.25) - 7.9 * seg(p, 0.7, 0.77) - 19.1 * seg(p, 0.86, 0.96), spd = (p) => 1 - 0.32 * seg(p, 0.47, 0.58);
const rate = (p) => Math.tan(bank(p) * D2R) / spd(p) / Math.tan(27 * D2R), roll = (p) => (bank(p + 0.004) - bank(p - 0.004)) / 0.008 / 330;   // 1 = the turn at the mark; the roll in the same units
const white = "#F4F6F8";
export default {
  id: "canted_gyro", kind: "cockpit", dur: 24,
  labels: { "الميلان": "Bank", "السرعة": "Speed", "معدل الانعطاف": "Rate of turn", "الدحرجة": "Roll", "الانعطاف": "Turn", "منسق الانعطاف": "Turn coordinator", "المعدل القياسي": "Standard rate", "من الخلف": "From behind", "من فوق": "From above", "الميلان لم يتغير": "Same bank" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.5), z = z1(W, H), T = tags(g, W, H, C, env), wide = B[0] > 0, b = bank(p), r = rate(p), ro = roll(p), v = spd(p), slow = seg(p, 0.47, 0.52);
    // ---- the aircraft: from behind (the bank), and from above (its speed and how fast the nose goes round)
    const up = A[3] > A[2] * 0.95, P1 = up ? [A[0], A[1], A[2], A[3] * 0.46] : [A[0], A[1], A[2] * 0.5, A[3]], P2 = up ? [A[0], A[1] + A[3] * 0.46, A[2], A[3] * 0.54] : [A[0] + A[2] * 0.5, A[1], A[2] * 0.5, A[3]];
    sky(g, ...P1, C); g.fillStyle = mix(C.bg, C.hyd, 0.12); g.fillRect(...P2);
    const x1 = P1[0] + P1[2] / 2, y1 = P1[1] + P1[3] * 0.56, sp = Math.min(P1[2] * 0.82, P1[3] * 1.5); line(g, [[P1[0] + 6, y1], [P1[0] + P1[2] - 6, y1]], alpha(C.ink, 0.5), 1.3, { dash: [6, 5] });
    if (Math.abs(b) > 2) { const q = [[x1, y1]]; for (let i = 0; i <= 10; i++) q.push([x1 + Math.cos(b * i / 10 * D2R) * sp * 0.44, y1 + Math.sin(b * i / 10 * D2R) * sp * 0.44]); poly(g, q, alpha(C.sys, 0.3)); }
    rear(g, x1, y1, sp, b, C); T("من الخلف", P1[0] + 6, P1[1] + 13 * z, { at: "r", d: 0, c: C.muted, s: T.fs - 1 });
    if (Math.abs(b) > 9) { const k = p > 0.56 && p < 0.69 ? "الميلان لم يتغير" : "الميلان"; if (up) T(k, x1 + Math.cos(b * 0.5 * D2R) * sp * 0.44, y1 + Math.sin(b * 0.5 * D2R) * sp * 0.44 + 4 * z, { at: "bT", d: 16 * z, c: C.sys }); else T(k, P1[0] + P1[2] - 6, P1[1] + P1[3] - 23 * z, { at: "l", d: 0, c: C.sys }); }
    let h = 0; for (let i = 0; i < 60; i++) h += rate(p * (i + 0.5) / 60) * p / 60 * 210; const x2 = P2[0] + P2[2] / 2, y2 = P2[1] + P2[3] * 0.5, L = Math.min(P2[2], P2[3] - 26 * z) * 0.4, R = L * 1.0, dir = (d, k) => [x2 + Math.sin(d * D2R) * R * k, y2 - Math.cos(d * D2R) * R * k], hd = h - 60;
    disc(g, x2, y2, R * 1.06, null, alpha(C.ink, 0.25), 1.4); for (let d = 0; d < 360; d += 30) line(g, [dir(d, 1.0), dir(d, 1.12)], alpha(C.ink, 0.4), 1.6);
    top(g, x2, y2, L, hd, C); arrow(g, ...dir(hd, 0.36), ...dir(hd, 0.36 + 0.6 * v), slow ? C.sys : C.ink, 3 * z, 9 * z);
    if (r > 0.08) { const q = []; for (let i = 0; i <= 12; i++) q.push(dir(hd + 6 + 62 * r * i / 12, 1.06)); line(g, q, C.accent, 4.5 * z); arrow(g, ...q[11], ...q[12], C.accent, 4.5 * z, 12 * z); }
    T("من فوق", P2[0] + 6, P2[1] + 13 * z, { at: "r", d: 0, c: C.muted, s: T.fs - 1 }); const yb = P2[1] + P2[3] - 11 * z; if (r > 0.2) T("معدل الانعطاف", P2[0] + 6, yb, { at: "r", d: 0, c: C.accent }); if (slow > 0.5 && p < 0.97) T("السرعة", P2[0] + P2[2] - 6, yb, { at: "l", d: 0, c: C.sys });
    // ---- the instrument, and the two things its gyro feels
    line(g, wide ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 2);
    const side = !wide, D = side ? Math.min(B[3] * 0.43, B[2] * 0.25) : Math.min(B[2] * 0.34, B[3] * 0.3), cx = side ? B[0] + B[2] * 0.29 : B[0] + B[2] / 2, cy = side ? B[1] + B[3] * 0.53 : B[1] + B[3] * 0.4, y0 = cy - D * 0.08, a = cl(20 * r + 20 * ro, -34, 34), good = Math.abs(a - 20) < 1.6;
    T("منسق الانعطاف", cx, cy - D - 2, { at: "t", d: 3, c: C.muted }); disc(g, cx, cy, D, "#0B0C0E", C.muted, 3);
    for (const m of [0, 180]) at(cx, y0, m * D2R, () => line(g, [[D * 0.76, 0], [D * 0.92, 0]], white, 3), g); for (const m of [20, 160]) at(cx, y0, m * D2R, () => line(g, [[D * 0.76, 0], [D * 0.94, 0]], good && m === 20 ? C.hyd : white, m === 20 && good ? 5 : 3), g);
    at(cx, y0, a * D2R, () => { line(g, [[-D * 0.72, 0], [D * 0.72, 0]], white, 4 * z); line(g, [[-D * 0.2, -D * 0.15], [D * 0.2, -D * 0.15]], white, 2.6 * z); line(g, [[0, 0], [0, -D * 0.24]], white, 2.6 * z); disc(g, 0, 0, D * 0.09, white); }, g);
    { const q = []; for (let i = -6; i <= 6; i++) q.push([cx + D * 1.3 * Math.sin(i * 3.4 * D2R), cy + D * (0.6 - 1.3) + D * 1.3 * Math.cos(i * 3.4 * D2R)]); line(g, q, C.muted, D * 0.23); line(g, q, "#22272D", D * 0.19); disc(g, cx, cy + D * 0.6, D * 0.08, white); for (const s of [-1, 1]) line(g, [[cx + s * D * 0.12, cy + D * 0.5], [cx + s * D * 0.12, cy + D * 0.7]], white, 1.5); }
    if (good && p < 0.86) T("المعدل القياسي", cx, y0 - D * 0.6, { at: "c", c: C.hyd, bg: null, w: 700 });
    // the two bars: one length each from the middle line, to the right = the right wing down
    const bx = side ? B[0] + B[2] * 0.6 : B[0] + 14 * z, bw = side ? B[2] * 0.37 : B[2] - 28 * z, bh = 15 * z, by = side ? B[1] + B[3] * 0.27 : cy + D + (B[1] + B[3] - cy - D) * 0.34, gap = side ? B[3] * 0.4 : (B[1] + B[3] - cy - D) * 0.44, m = bx + bw * 0.38, k = bw * 0.36;
    [["الدحرجة", ro, C.sys], ["الانعطاف", r, C.accent]].forEach(([t, u, c], i) => { const y = by + gap * i; box(g, bx, y - bh / 2, bw, bh, 4, mix(C.panel, C.bg, 0.4), C.muted, 1.3); const w = cl(u, -0.95, 1.66) * k; if (Math.abs(w) > 1) { g.fillStyle = c; g.fillRect(Math.min(m, m + w), y - bh / 2 + 2, Math.abs(w), bh - 4); } line(g, [[m, y - bh * 0.75], [m, y + bh * 0.75]], C.ink, 1.8); T(t, m, y - bh / 2, { at: "t", d: 5, c: Math.abs(u) > 0.08 ? c : C.muted, w: 700 }); });
  },
};
