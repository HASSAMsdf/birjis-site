// P208: five things the pilot feels, written on one moving tape below (beside) the airplane: a gentle slowing down to the full stall, the same with the pull eased at the horn, then a sudden pull at speed.
// The hand and the ear follow the airspeed; the horn and the buffet follow the angle of attack (AFH pp. 5-11 to 5-15). Shapes only, no scale.
import { cl, seg, lerp, alpha, mix, split, z1, tags, side, sideAt, sky, cloud, wind, line, label, arrow, D2R, PI2 } from "../draw.js";
const tr = (q, ...k) => { let v = k[1]; for (let i = 2; i < k.length; i += 2) v = lerp(v, k[i + 1], seg(q, k[i - 2], k[i])); return v; };
const aoa = (q) => tr(q, 0, 0.25, 0.09, 0.25, 0.28, 0.8, 0.41, 0.93, 0.51, 1.02, 0.585, 1.1, 0.64, 0.3, 0.69, 0.3, 0.765, 0.84, 0.795, 0.4, 0.85, 0.28, 0.9, 0.28, 0.985, 0.98);
const spd = (q) => tr(q, 0, 1, 0.09, 1, 0.28, 0.6, 0.41, 0.5, 0.51, 0.43, 0.59, 0.42, 0.65, 0.78, 0.69, 0.8, 0.765, 0.58, 0.8, 0.66, 0.87, 1, 0.9, 1, 1, 0.88);
const nose = (q) => tr(q, 0, 2, 0.09, 2, 0.28, 9, 0.41, 13, 0.52, 17, 0.585, -11, 0.64, -3, 0.69, 2, 0.765, 10, 0.795, 1, 0.85, 2, 0.9, 2, 0.985, 18);
const horn = (q) => aoa(q) >= 0.8, buff = (q) => aoa(q) >= 0.93;
export default {
  id: "stall_recorder", kind: "diagram", dur: 24,
  labels: { "حركة المقود": "Wheel travel", "صوت الهواء": "Air sound", "المنبه": "Stall horn", "الارتجاج": "Buffet", "الأنف": "Nose" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const BU = mix(C.caution, C.power, 0.5), [A, B] = split(W, H, W / H > 1.35 ? 0.42 : 0.4), wide = B[0] > 0, z = z1(W, H), a = aoa(p), v = spd(p), th = nose(p), h = horn(p), b = buff(p), stall = p > 0.515 && p < 0.61;
    // ---- the airplane: the wind it meets, the broken air over the wing root, the horn, the wheel through the elevator
    sky(g, ...A, C); g.save(); g.beginPath(); g.rect(...A); g.clip(); const roll = tr(p, 0, 0, 0.09, 900, 0.28, 2300, 0.51, 3500, 0.65, 4300, 0.9, 6600, 1, 7600) * z * 0.6; for (let i = 0; i < 4; i++) cloud(g, A[0] + ((((i * 0.31 * A[2] - roll * 0.25) % (A[2] * 1.3)) + A[2] * 1.3) % (A[2] * 1.3)) - A[2] * 0.12, A[1] + A[3] * [0.2, 0.86, 0.12, 0.8][i], 46 * z, C, { c: mix(C.bg, C.ink, 0.2) });
    const sink = seg(p, 0.52, 0.6) - seg(p, 0.65, 0.71), len = Math.min(A[2] * (wide ? 0.78 : 0.66), A[3] * 1.35), sh = b ? Math.sin(p * 2600) * 2.2 * z : 0, x = A[0] + A[2] * (wide ? 0.57 : 0.55), y = A[1] + A[3] * (0.5 + 0.13 * sink) + sh, ga = -13 * sink * seg(p, 0.52, 0.55);
    wind(g, A, Math.PI + ga * D2R * -1, roll, alpha(C.sys, 0.42), { n: 16, len: 8 + 24 * v });
    const el = -22 * tr(p, 0, 0.1, 0.09, 0.1, 0.28, 0.5, 0.41, 0.72, 0.5, 1, 0.59, 1, 0.62, -0.6, 0.67, 0.1, 0.765, 0.55, 0.785, -0.35, 0.83, 0.1, 0.9, 0.1, 0.94, 0.85);
    side(g, x, y, len, th, C, { flip: true, prop: true, edge: stall ? C.power : undefined, turn: { elevator: el }, hi: { elevator: C.ctrl } });
    const w = sideAt("wing", x, y, len, th, true), br = cl((a - 0.84) / 0.22, 0, 1), t = -th * D2R; if (br > 0) for (let i = 0; i < 5; i++) { const pts = []; for (let k = 0; k <= 26; k++) { const u = k / 26, d = -len * (0.02 + u * (0.05 + 0.58 * br)), o = -len * (0.03 + 0.022 * i) + Math.sin(u * 13 + i * 1.7 - p * 260) * len * 0.03 * (0.3 + u) * (0.5 + br); pts.push([w[0] + d * Math.cos(t) - o * Math.sin(t), w[1] + d * Math.sin(t) + o * Math.cos(t)]); } line(g, pts, stall ? C.power : BU, 1.8); }
    if (h) for (let i = 0; i < 3; i++) { const r = len * (0.1 + 0.07 * ((i + p * 60) % 3)); g.beginPath(); g.arc(w[0] + len * 0.1 * Math.cos(t), w[1] + len * 0.1 * Math.sin(t), r, t - 1.05, t + 0.15); g.strokeStyle = C.accent; g.lineWidth = 2.6; g.stroke(); }
    if (stall) { const q = [x + len * (wide ? 0.44 : 0.52), y - len * 0.02]; arrow(g, q[0], q[1] - len * 0.16, q[0], q[1] + len * 0.14, C.power, 3, 10); } g.restore();
    // ---- the tape: five lanes, the pen at the right edge, half of the run on the paper
    g.fillStyle = mix(C.bg, C.panel, 0.6); g.fillRect(...B); const nw = (env.lang === "en" ? 100 : 84) * Math.min(1.15, Math.max(1, z)), x0 = B[0] + nw, x1 = B[0] + B[2] - 14 * z, top = B[1] + 8 * z, lh = (B[3] - 16 * z) / 5, X = (q) => x1 - (p - q) * (x1 - x0) / 0.5, N = Math.round((x1 - x0) / 1.6), q0 = p - 0.5, am = lh * 0.36, Y = (i) => top + lh * (i + 0.5);
    ["حركة المقود", "صوت الهواء", "المنبه", "الارتجاج", "الأنف"].forEach((n, i) => { const on = [p > 0.1, p > 0.1, h, b, stall][i], c = [C.ctrl, C.sys, C.accent, BU, stall ? C.power : C.ink][i]; g.fillStyle = alpha(C.ink, i % 2 ? 0 : 0.05); g.fillRect(B[0], top + lh * i, B[2], lh); label(g, env.t(n), B[0] + nw - 8, Y(i), { s: Math.min(14, 12.5 * z), w: on ? 700 : 500, c: on ? c : C.muted, a: "right", bg: null }); line(g, [[x0, Y(i)], [x1, Y(i)]], C.line, 1); });
    for (let q = Math.ceil(q0 / 0.025) * 0.025; q <= p; q += 0.025) line(g, [[X(q), top], [X(q), top + lh * 5]], alpha(C.ink, 0.07), 1);
    const run = (i, f, c, w0) => { let s = []; const end = () => { if (s.length > 1) line(g, s, c, w0); s = []; }; for (let k = 0; k <= N; k++) { const q = lerp(q0, p, k / N), o = f(q); if (o == null) end(); else s.push([X(q), Y(i) - o * am]); } end(); };
    run(0, (q) => Math.sin(q * PI2 * 34) * (0.13 + 0.87 * cl((1 - spd(q)) / 0.58, 0, 1) ** 1.2), C.ctrl, 2.2);
    g.fillStyle = C.sys; for (let k = Math.ceil(q0 / 0.0068); k * 0.0068 <= p; k++) { const q = k * 0.0068, o = am * cl((spd(q) - 0.38) / 0.6, 0.05, 1) * (0.55 + 0.45 * Math.abs(Math.sin(k * 2.4))); g.fillRect(X(q) - 0.9, Y(1) - o, 1.8, 2 * o); }
    for (const [i, f, c] of [[2, horn, C.accent], [3, buff, BU]]) { run(i, (q) => (f(q) ? null : 0), C.muted, 1.6); let s = null; for (let k = 0; k <= N + 1; k++) { const q = lerp(q0, p, Math.min(1, k / N)), o = k <= N && f(q); if (o && s == null) s = q; if (!o && s != null) { g.fillStyle = alpha(c, 0.22); g.fillRect(X(s), Y(i) - am * 1.12, Math.max(2, X(q) - X(s)), am * 2.24); s = null; } } run(i, (q) => (f(q) ? (i === 2 ? Math.sin(q * PI2 * 92) * 0.8 : ((Math.round(q * 260) % 2) * 2 - 1) * (0.5 + 0.45 * Math.sin(q * 911))) : null), c, 2); }
    const fall = (q) => q > 0.518 && q < 0.592; run(4, (q) => (fall(q) ? null : nose(q) / 17), C.ink, 2.4); run(4, (q) => (q > 0.514 && q < 0.596 ? nose(q) / 17 : null), C.power, 3.4);
    line(g, [[x1, top - 2], [x1, top + lh * 5 + 2]], C.ink, 2); line(g, wide ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 1.5);
  },
};
