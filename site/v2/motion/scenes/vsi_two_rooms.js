// P130: the inside of the vertical speed indicator. One static line feeds two rooms: the capsule through a wide pipe, the case through one narrow leak. The aircraft in the strip begins a climb: the
// capsule loses air at once and the case does not, so the case squeezes the capsule and the needle leaves zero (the trend). When the leak keeps step the needle stands on the amber mark, which is what
// the aircraft does now (the rate). Level again, the needle still shows a climb for a while. Last, a pilot who follows the needle with the yoke draws a wave.
import { seg, segLin, lerp, cl, alpha, mix, tags, side, sky, hills, line, poly, disc, box, arrow, pipe, fade } from "../draw.js";
// stepped along the run: r what the aircraft does (+ a climb), d what the case holds above the outside, which is what the needle shows; a the height won, b the air gone through the leak
const N = 500, TAU = 0.03, CH = 0.62, R = (p) => (p < CH ? 0.62 * (seg(p, 0.12, 0.155) - seg(p, 0.395, 0.42)) : Math.sin((p - CH) * 24.8) * segLin(p, CH, CH + 0.1));
const run = (p) => { let d = 0, a = 0, b = 0; const T = [[0, 0, 0, 0, 0]]; for (let i = 1; i / N <= p + 1e-9; i++) { const q = i / N, r = R(q); d += (r - d) / N / TAU; a += r / N; b += d / N; T.push([q, r, d, a, b]); } return T; };
const rnd = (i) => { const s = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return s - Math.floor(s); };
export default {
  id: "vsi_two_rooms", kind: "flow", dur: 26,
  labels: { "الكبسولة": "Capsule", "العلبة": "Case", "فتحة معايرة": "Calibrated leak", "الطائرة الآن": "Aircraft now", "الميل": "Trend", "المعدل": "Rate", "الإبرة متأخرة": "The needle is late", "مطاردة الإبرة": "Chasing the needle" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const T = run(p), [, r, d, a, b] = T[T.length - 1], flat = W > H * 2, I = flat ? [0, 0, W * 0.62, H] : [0, 0, W, H * 0.6], S = flat ? [W * 0.62, 0, W * 0.38, H] : [0, H * 0.6, W, H * 0.4], u = I[3] / 215, tag = tags(g, W, H, C, env);
    // ---- the strip: the way flown, amber while the needle is not yet right
    const X = (q) => S[0] + S[2] * lerp(0.9, 0.14, q), Y = (h) => S[1] + S[3] * 0.76 - h * Math.min(S[3] * 1.75, S[2] * 0.9), len = Math.min(S[2] * 0.19, S[3] * 0.5); sky(g, ...S, C); hills(g, S[0], S[1] + S[3], S[2], S[3] * 0.16, C);
    if (p > CH) line(g, [[X(CH), Y(T[CH * N][3])], [S[0] + 8, Y(T[CH * N][3])]], C.hyd, 1.8, { dash: [5, 5] });
    for (let i = 4; i < T.length; i += 4) { const [q, x, y, h] = T[i], w = T[i - 4]; line(g, [[X(w[0]), Y(w[3])], [X(q), Y(h)]], q > CH || Math.abs(x - y) > 0.08 ? C.accent : C.hyd, 3.4); }
    side(g, X(p), Y(a), len, R(p + 0.01) * 17, C, { prop: true });
    // ---- the instrument: the case in section, its face turned to us. P the pressure outside and in the capsule, Q the pressure in the case
    const P = 0.27 + 0.73 * Math.exp(-15 * a), Pc = cl(P + 0.5 * d, 0.1, 1), x0 = I[2] * 0.07, x1 = I[2] * 0.6, y0 = 11 * u, y1 = I[3] - 11 * u, yp = y1 - 34 * u, cx = lerp(x0, x1, 0.62), cw = (x1 - x0) * 0.27, rd = Math.min(I[2] * 0.18, I[3] * 0.34), dx = I[2] * 0.805, dy = I[3] * 0.4, lx = lerp(x0, x1, 0.17), shade = (q) => mix(C.bg, C.sys, 0.08 + 0.52 * q);
    g.fillStyle = C.bg; g.fillRect(...I); box(g, x0, y0, x1 - x0, y1 - y0, 14 * u, shade(Pc), C.muted, 2.5);
    const base = yp - 12 * u, hc = 56 * u * (1 - 0.6 * d), tp = base - hc, dots = (n, f, bx, sk) => { for (let i = 0; i < n; i++) { const m = [bx[0] + rnd(i) * bx[2], bx[1] + rnd(i + 71) * bx[3]]; if (sk && Math.abs(m[0] - cx) < cw + 7 * u && m[1] > tp - 6 * u) continue; fade(g, cl(f * n - i, 0, 1), () => disc(g, ...m, 1.9 * u, mix(C.sys, C.ink, 0.5))); } };
    dots(70, Pc, [x0 + 8 * u, y0 + 8 * u, x1 - x0 - 16 * u, yp - y0 - 22 * u], true);
    // the capsule: two leaves on the wide pipe
    pipe(g, [[cx, base], [cx, yp], [0, yp]], C, C.sys, 1, a * 1500 * u, { w: 12 * u, gap: 17 * u, r: 1.9 * u });
    for (const i of [0, 1]) { const m = base - hc * (i + 0.5) / 2, q = hc / 4; poly(g, [[cx - cw, m], [cx - cw * 0.8, m - q], [cx + cw * 0.8, m - q], [cx + cw, m], [cx + cw * 0.8, m + q], [cx - cw * 0.8, m + q]], shade(P), C.accent, 2.2); }
    dots(16, P, [cx - cw * 0.76, tp + 5 * u, cw * 1.52, hc - 10 * u]);
    // the leak: a stub on the pipe, open to the case, with a throat in it; and the drops that pass
    for (const s of [-1, 1]) { line(g, [[lx + s * 10 * u, yp - 33 * u], [lx + s * 10 * u, yp - 6 * u]], C.ctrl, 2.2); poly(g, [[lx + s * 10 * u, yp - 30 * u], [lx + s * 2.4 * u, yp - 21 * u], [lx + s * 2.4 * u, yp - 17 * u], [lx + s * 10 * u, yp - 8 * u]], C.ctrl); }
    pipe(g, [[lx, yp - 42 * u], [lx, yp - 1]], C, C.sys, 1, b * 900 * u, { w: 1.4, gap: 12 * u, r: 1.8 * u, bare: true });
    // the squeeze (or the swelling), then the rod, the arm and the shaft that turn the needle
    const ps = Math.abs(d) * 34 * u, h0 = tp - 3 * u; if (ps > 4 * u) for (const s of [-0.58, 0.58]) d > 0 ? arrow(g, cx + s * cw, h0 - ps, cx + s * cw, h0, C.accent, 3, 8 * u) : arrow(g, cx + s * cw, h0, cx + s * cw, h0 - ps, C.accent, 3, 8 * u);
    line(g, [[cx + 24 * u, dy], [dx, dy]], C.struct, 6 * u, { cap: "butt" }); line(g, [[cx, tp], [cx, dy + d * 14 * u], [cx + 24 * u, dy]], C.ink, 2.4); disc(g, cx + 24 * u, dy, 4.5 * u, C.struct, C.ink, 1.4);
    // the face: zero at nine o'clock, a climb upward; the amber mark is the aircraft's own rate
    const A = (q) => Math.PI + q * 1.45, F = (q, m) => [dx + Math.cos(A(q)) * rd * m, dy + Math.sin(A(q)) * rd * m]; disc(g, dx, dy, rd, "#0b0b0d", C.muted, 3); for (let i = -8; i <= 8; i++) line(g, [F(i * 0.24, i % 2 ? 0.86 : 0.78), F(i * 0.24, 0.94)], C.ink, i % 2 ? 1.2 : 2);
    if (Math.abs(r - d) > 0.02) { g.beginPath(); g.moveTo(dx, dy); g.arc(dx, dy, rd * 0.74, A(Math.min(r, d)), A(Math.max(r, d))); g.closePath(); g.fillStyle = alpha(C.accent, 0.35); g.fill(); }
    for (const s of [-1, 1]) poly(g, [[dx - rd * 0.1, dy + s * rd * 0.36], [dx + rd * 0.1, dy + s * rd * 0.36], [dx, dy + s * rd * 0.54]], alpha(C.ink, 0.5)); line(g, [F(d, -0.16), F(d, 0.8)], C.ink, 4 * u); disc(g, dx, dy, 5 * u, C.struct, C.ink);
    const m = F(r, 0.97), e = (s) => [m[0] + Math.cos(A(r) + s * 0.42) * 16 * u, m[1] + Math.sin(A(r) + s * 0.42) * 16 * u]; poly(g, [m, e(-1), e(1)], C.accent, C.bg, 1);
    // names
    const st = p > CH + 0.05 ? ["مطاردة الإبرة", C.accent] : p > 0.13 && p < 0.21 ? ["الميل", C.accent] : p > 0.26 && p < 0.39 ? ["المعدل", C.hyd] : p > 0.4 && p < 0.47 ? ["الإبرة متأخرة", C.accent] : null; if (st) tag(st[0], dx, dy + rd, { at: "b", d: 12 * u, c: st[1], s: 16 });
    if (p > 0.14 && p < 0.21) tag("الطائرة الآن", e(0)[0], e(0)[1], { at: "tl", d: 3, c: C.accent });
    if (p < 0.39) { tag("العلبة", x0 + 32 * u, y0 + 4 * u, { at: "b", d: 2, c: C.ink }); tag("الكبسولة", cx, yp + 6 * u, { at: "b", d: 2, c: C.accent }); } if (p < 0.12 || (p > 0.21 && p < 0.39)) tag("فتحة معايرة", lx + 2 * u, yp - 42 * u, { at: "t", d: 2, c: C.ctrl });
  },
};
