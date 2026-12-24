// P019: the same fuel in thinner air. Above, a climb, a level stretch and a descent through air that thins with height; below, one cylinder's charge: each drop of fuel with its share of air.
// Climb without touching the mixture and some drops are left without air (too rich); lean, and they go; come down without enriching and there is air left without fuel (too lean).
import { seg, lerp, alpha, mix, split, z1, tags, side, ground, land, sky, box, disc, line, arrow, plunger, bar, PI2 } from "../draw.js";
const up = (p) => seg(p, 0.12, 0.42) - 0.94 * seg(p, 0.64, 0.8), lean = (p) => seg(p, 0.48, 0.6) - seg(p, 0.85, 0.94);
const rnd = (i) => { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); };
export default {
  id: "mixture_climb", kind: "flight", dur: 20,
  labels: { "هواء أكثف": "Denser air", "هواء أقل كثافة": "Thinner air", "الوقود": "Fuel", "الهواء": "Air", "وقود زائد": "Excess fuel", "هواء بلا وقود": "Air without fuel", "الخليط": "Mixture", "الخانق": "Throttle", "القدرة": "Power" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, [A, B] = split(W, H, wide ? 0.42 : 0.43), z = z1(W, H), T = tags(g, W, H, C, env), h = up(p), l = lean(p), dot = alpha(C.ink, 0.8);
    // the air: many dots near the ground, few higher up
    const gy = A[1] + A[3] - 13 * z, top = A[1] + 6; sky(g, A[0], A[1], A[2], A[3], C, { top: 0.05, low: 0.3 }); land(g, A[0], gy, A[2], A[1] + A[3] - gy, C);
    const n = Math.round(A[2] * A[3] / 330); for (let i = 0; i < n; i++) { const u = rnd(i), v = rnd(i + 500), y = gy - 4 - (gy - top) * Math.pow(v, 1.9); disc(g, A[0] + 4 + u * (A[2] - 8), y, 1.25 * z, alpha(C.ink, 0.5)); }
    const len = Math.min(A[2] * (wide ? 0.46 : 0.34), 128 * z), x = A[0] + A[2] * lerp(wide ? 0.68 : 0.8, 0.22, p), y = lerp(gy - ground(len) - 1, top + ground(len) * 0.9 + 28 * z, h), pit = 9 * (seg(p, 0.12, 0.17) - seg(p, 0.38, 0.44)) - 6 * (seg(p, 0.64, 0.68) - seg(p, 0.76, 0.81));
    side(g, x, y, len, pit, C, { prop: true }); T.keep([x - len * 0.4, y - len * 0.16, len, len * 0.34]);
    T("هواء أقل كثافة", A[0] + A[2] * (wide ? 0.5 : 0.8), top + 2, { at: "b", d: 2, c: C.muted }); if (p < 0.93 || wide) T("هواء أكثف", A[0] + A[2] * (wide ? 0.74 : 0.12), gy, { at: "t", d: 4, c: C.muted });
    line(g, wide ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 1.5);
    // the cylinder, lying as it does in this engine: head to the left, piston to the right
    const cw = B[2] * 0.62, ch = B[3] * (wide ? 0.52 : 0.58), x0 = B[0] + 22 * z, y0 = B[1] + (wide ? B[3] * 0.13 : 15 * z), wall = mix(C.panel, C.struct, 0.6), t = 7 * z;
    for (let i = 0; i < 9; i++) for (const Y of [y0 - 4 * z, y0 + ch]) { g.fillStyle = wall; g.fillRect(x0 + cw * (0.04 + i * 0.083), Y, cw * 0.03, 4 * z); }
    box(g, x0 - t, y0, t, ch, 2, wall); for (const Y of [y0, y0 + ch - t * 0.7]) box(g, x0, Y, cw, t * 0.7, 1, wall); g.fillStyle = alpha(C.ctrl, 0.1); g.fillRect(x0, y0 + t * 0.7, cw * 0.86, ch - t * 1.4);
    box(g, x0 + cw * 0.84, y0 + t * 0.7 + 1, cw * 0.13, ch - t * 1.4 - 2, 3, mix(C.panel, C.ink, 0.45), C.ink, 1.3); for (const k of [0.86, 0.885]) line(g, [[x0 + cw * k, y0 + t], [x0 + cw * k, y0 + ch - t]], C.bg, 1.4); line(g, [[x0 + cw * 0.95, y0 + ch / 2], [x0 + cw * 1.1, y0 + ch * 0.62]], mix(C.panel, C.ink, 0.6), 7 * z);
    // six shares: a drop of fuel in the middle of its air
    const iw = cw * 0.84, ih = ch - t * 1.4, R = Math.min(iw / 6.6, ih / 4.3), q = [];
    for (let i = 0; i < 6; i++) { const c = i % 3, r = (i / 3) | 0, X = x0 + iw * (c + 0.5) / 3, Y = y0 + t * 0.7 + ih * (r + 0.5) / 2, last = i === 2 || i === 5, a = last ? 1 - h : 1, f = last ? 1 - l : 1; q.push([X, Y]);
      for (let j = 0; j < 9; j++) { const w = j / 9 * PI2 + (i % 2 ? -1 : 1) * p * 7 + i, k = R * (j % 2 ? 0.92 : 0.68); if (a > 0.02) disc(g, X + Math.cos(w) * k, Y + Math.sin(w) * k, 2.3 * z * a, dot); }
      if (f > 0.02) { disc(g, X, Y, R * 0.3 * f, C.fuel); if (a < 0.5) disc(g, X, Y, R * 0.5, null, alpha(C.accent, (0.5 - a) * 2 * f), 2.4 * z); } else if (a > 0.5) disc(g, X, Y, R * 0.42, null, alpha(C.accent, (a - 0.5) * 2), 2); }
    T.keep([x0 - t, y0, iw + t, ch]);
    if (p < 0.13) { const Y = y0 + ch + 16 * z, a = x0 + 12 * z, b = x0 + cw * 0.5; disc(g, a, Y, 5 * z, C.fuel); T("الوقود", a, Y, { at: "r", d: 9 * z, c: C.fuel }); for (const k of [-1, 0, 1]) disc(g, b + k * 6 * z, Y + (k ? 2 : -3) * z, 2.3 * z, dot); T("الهواء", b, Y, { at: "r", d: 11 * z }); }
    const mid = (q[2][0] + q[5][0]) / 2; if (h > 0.6 && l < 0.4) T("وقود زائد", mid, y0 + ch + 2, { at: "b", d: 4, c: C.accent }); if (h < 0.5 && l > 0.6) T("هواء بلا وقود", mid, y0 + ch + 2, { at: "b", d: 4, c: C.accent });
    // the mixture knob (red in the aircraft) and the power
    const ky = B[1] + B[3] - 24 * z, r = 13 * z; for (const [n, kx, v, c] of [["الخليط", x0 + 58 * z, 0.05 + 0.5 * l, C.power], ["الخانق", x0 + 58 * z + B[2] * 0.42, 0, mix(C.bg, C.struct, 0.35)]]) { plunger(g, kx, ky, r, v, C, c); T(n, kx + r * 0.7, ky, { at: "r", d: 6, c: v && p > 0.47 ? C.accent : C.ink }); }
    const way = seg(p, 0.47, 0.49) - seg(p, 0.62, 0.65) - seg(p, 0.84, 0.86); if (Math.abs(way) > 0.1) { const a = x0 + 50 * z, b = x0 + 22 * z, Y = ky - 21 * z; g.save(); g.globalAlpha = Math.abs(way); way > 0 ? arrow(g, a, Y, b, Y, C.accent, 2.6 * z, 9 * z) : arrow(g, b, Y, a, Y, C.accent, 2.6 * z, 9 * z); g.restore(); }
    const pw = 0.95 - 0.42 * h + 0.17 * h * l - 0.3 * (1 - h) * l, bx = B[0] + B[2] - 44 * z, bh = ch * 0.92; bar(g, bx, y0, 20 * z, bh, pw, C, { up: true, c: pw > 0.9 ? C.hyd : C.accent }); T("القدرة", bx + 10 * z, y0 + bh, { at: "b", d: 5 });
  },
};
