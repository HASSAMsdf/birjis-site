// P203: the three kinds of hydroplaning, at the foot of the main tire. Deep water makes a wedge that lifts the tire; a very thin film stays whole on a smooth surface, while the grains of a rough one pierce it;
// a locked wheel melts its rubber soft and rides on steam. Under it the speed: each kind has its own stretch, and the stretches are only drawn. The airplane goes to the left.
import { lerp, seg, segLin, alpha, mix, z1, tags, label, side, sideAt, sky, line, arrow, poly, disc, box, PI2 } from "../draw.js";
const kf = (p, k) => { let i = 0; while (i < k.length - 2 && p > k[i + 1][0]) i++; return lerp(k[i][1], k[i + 1][1], segLin(p, k[i][0], k[i + 1][0])); };
const E = [0.3, 0.6, 0.86], V = [[0, 2600], [0.3, 2300], [0.301, 1700], [0.6, 1300], [0.601, 1700], [0.86, 900], [1, 420]], GRIP = [[0, 1], [0.1, 1], [0.24, 0.3], [0.3, 0.3], [0.301, 1], [0.43, 1], [0.49, 0.35], [0.6, 0.35], [0.601, 0], [0.88, 0], [0.93, 1], [1, 1]];
const TAB = (() => { const t = [[0, 0]]; for (let i = 0; i < 240; i++) { const q = (i + 0.5) / 240, v = kf(q, V) / 240, l = t[i]; t.push([l[0] + v, l[1] + v * kf(q, GRIP)]); } return t; })(), run2 = (p, j) => { const x = p * 240, i = Math.min(239, Math.floor(x)); return lerp(TAB[i][j], TAB[i + 1][j], x - i); };
export default {
  id: "three_waters", kind: "diagram", dur: 24,
  labels: { "ماء عميق": "Deep water", "طبقة رقيقة": "Thin film", "عجلة مقفلة": "Locked wheel", "أرخيت الفرامل": "Brakes released", "إسفين ماء": "Water wedge", "سطح خشن": "Rough surface", "سطح أملس": "Smooth surface", "بخار": "Steam", "مطاط لان": "Soft rubber", "الإطار يمسك": "Tire grips", "سريع": "Fast", "بطيء": "Slow" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), dry = p > 0.3 && p < 0.43, wide = W / H > 1.35, T = tags(g, W, H, C, env), k = p < E[0] ? 0 : p < E[1] ? 1 : p < E[2] ? 2 : 3, A = wide ? [0, 0, W * 0.36, H] : [0, 0, W, H * 0.29], B = wide ? [W * 0.36, 0, W * 0.64, H] : [0, H * 0.29, W, H * 0.71];
    // the airplane and the place we look at
    g.save(); g.beginPath(); g.rect(...A); g.clip(); const gy = A[1] + A[3] * (wide ? 0.66 : 0.9), L = Math.min(A[2] * 0.8, A[3] * 1.35), ax = A[0] + A[2] * (wide ? 0.46 : 0.4), pit = 3 * seg(p, 0.9, 0.96), y = gy - sideAt("main_wheel_tire", 0, 0, L, pit)[1] - L * 0.0266, mw = sideAt("main_wheel_tire", ax, y, L, pit); sky(g, ...A.slice(0, 3), gy - A[1], C); g.fillStyle = mix(C.panel, C.struct, 0.5); g.fillRect(A[0], gy, A[2], H);
    line(g, [[A[0], gy + 2 * z], [A[0] + A[2], gy + 2 * z]], C.ctrl, 4 * z); if (k === 0) for (const i of [0, 1, 2]) line(g, [[mw[0] + 9 * z, gy - 2], [mw[0] + (20 + 11 * i) * z, gy - (20 - 7 * i) * z]], alpha(C.ctrl, seg(p, 0.04, 0.12)), 2.2 * z);
    side(g, ax, y, L, pit, C, { prop: true, turn: { elevator: k === 3 ? -20 * seg(p, 0.88, 0.94) : 0, wing_flaps: 24 }, hi: k === 3 ? { elevator: C.hyd } : {} }); disc(g, ...mw, 11 * z, null, C.accent, 2.2); g.restore();
    // the foot of the tire, large
    const [bx, by, bw, bh] = B, x1 = bx + bw, ry = by + bh * (wide ? 0.7 : 0.68), cx = bx + bw * 0.5, R = Math.min(bh * 0.92, bw * 0.62), a = R * 0.32, S = run2(p, 0) * z, ph = -run2(p, 1) * z / R, wz = k === 0 ? seg(p, 0.03, 0.14) : 0, up = 25 * z, gF = k === 0 ? up * seg(p, 0.08, 0.17) : k === 2 ? 8 * z : 0, gR = k === 0 ? up * 0.62 * seg(p, 0.15, 0.25) : k === 2 ? 8 * z : 0;
    g.save(); g.beginPath(); g.rect(...B); g.clip(); g.fillStyle = mix(C.bg, C.ctrl, 0.2); g.fillRect(...B);
    const edge = cx - a + S - run2(0.425, 0) * z, rough = (x) => { if (k === 1 && x < edge) return 4 * z; const q = (x - S) / z, m = k === 0 ? 5 : k === 2 ? 4 : 11; return m * z * (1 - 0.6 * Math.abs(Math.sin(q / 9)) - 0.4 * Math.abs(Math.sin(q / 5.3 + 1))); };
    const pts = []; for (let x = bx - 4; x <= x1 + 4; x += 2.5) pts.push([x, ry + rough(x)]); const lvl = (x) => (k === 0 ? ry - 23 * z - 24 * z * wz * Math.exp(-(((x - cx + a + 16 * z) / (22 * z)) ** 2)) + 14 * z * wz * Math.exp(-(((x - cx - a - 26 * z) / (24 * z)) ** 2)) : k === 1 ? (x < edge ? ry : ry + 4.5 * z) : k === 2 ? ry : ry + 4.5 * z);
    poly(g, [...pts.map(([x]) => [x, lvl(x)]), [x1 + 4, ry + 12 * z], [bx - 4, ry + 12 * z]], alpha(C.ctrl, k ? 0.95 : 0.62));
    // the tire: flat at its foot, lifted at the front first
    const cy = ry - (gF + gR) / 2 - Math.sqrt(R * R - a * a), be = (q) => Math.asin((ry - q - cy) / R), tire = () => { g.beginPath(); g.arc(cx, cy, R, Math.PI - be(gF), PI2 + be(gR)); g.closePath(); }; tire(); g.fillStyle = mix(C.bg, C.struct, 0.2); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 2; g.stroke();
    g.save(); tire(); g.clip(); for (let i = 0; i < 36; i++) { const u = ph + i * PI2 / 36, c = Math.cos(u), s = Math.sin(u); line(g, [[cx + c * R * 0.9, cy + s * R * 0.9], [cx + c * R * 1.05, cy + s * R * 1.05]], alpha(C.ink, 0.55), 3 * z); if (i % 6 === 0) line(g, [[cx + c * R * 0.62, cy + s * R * 0.62], [cx + c * R * 0.8, cy + s * R * 0.8]], alpha(C.ink, 0.4), 5 * z); } g.restore();
    disc(g, cx, cy, R * 0.52, mix(C.panel, C.struct, 0.6), C.muted, 1.6); const lock = k === 2 || (k === 3 && p < 0.885); for (let i = 0; i < 5; i++) { const u = ph + i * PI2 / 5; line(g, [[cx + Math.cos(u) * R * 0.2, cy + Math.sin(u) * R * 0.2], [cx + Math.cos(u) * R * 0.46, cy + Math.sin(u) * R * 0.46]], lock ? C.power : C.ink, 4 * z); }
    // steam and the soft rubber of a locked wheel
    if (k === 2) { const on = seg(p, 0.63, 0.7); g.fillStyle = alpha(C.ink, 0.5 * on); g.fillRect(cx - a, ry - 8 * z, a * 2, 9 * z); box(g, cx - a, ry - 8 * z - 7 * z * on, a * 2 + 20 * z * on, 9 * z * on + 1, 3 * z, C.accent); line(g, [[cx + a, ry + 1], [cx + a + (S - run2(0.61, 0) * z), ry + 1]], alpha(C.accent, 0.55), 3 * z); for (let i = 0; i < 9; i++) { const q = (p * 26 + i / 9) % 1; disc(g, cx + a + (6 + 62 * q) * z, ry - (6 + 58 * q * (0.6 + (i % 3) * 0.25)) * z, (5 + 13 * q) * z, alpha(C.ink, 0.55 * (1 - q) * seg(p, 0.66, 0.74))); } }
    poly(g, [...pts, [x1 + 4, H + 4], [bx - 4, H + 4]], mix(C.panel, C.struct, 0.55), C.ink, 1.6);
    if (k === 0 && gR > 4 * z) for (const i of [-0.6, 0, 0.6]) arrow(g, cx + a * i, ry + 27 * z, cx + a * i, ry - 6 * z, C.power, 3.4 * z, 10 * z);
    if ((k === 1 && edge < cx - a) || (k === 3 && p > 0.9)) for (let x = S + 14.1 * z - Math.floor((S - cx + a) / (28.27 * z)) * 28.27 * z - 28.27 * z; x < cx + a; x += 28.27 * z) if (x > cx - a) disc(g, x, ry + 1, 4.2 * z, C.hyd, C.bg, 1);
    if (k === 0 && wz > 0.8) T("إسفين ماء", cx - a - 20 * z, ry + 22 * z, { at: "c", c: C.ctrl });
    if (k === 1 && edge < cx - a - 4) T("سطح خشن", cx, ry + 22 * z, { at: "c", c: C.hyd }); else if (k === 1 && edge > cx + a) T("سطح أملس", cx, ry + 22 * z, { at: "c", c: C.power });
    if (k === 2 && p > 0.68) { T("مطاط لان", cx, ry + 22 * z, { at: "c", c: C.accent }); T("بخار", cx + a + 40 * z, ry - 62 * z, { at: "t", d: 6, c: C.ink }); } if (k === 3 && p > 0.92) T("الإطار يمسك", cx, ry + 22 * z, { at: "c", c: C.hyd });
    // the speeds
    const sy = by + bh - 17 * z, l = bx + 58 * z, w = bw - 116 * z, SP = [[0, 0.5], !dry && [0, 0.8], [0, 0.93]][k], m = k === 0 ? lerp(0.02, 0.18, p / 0.3) : k === 1 ? lerp(0.4, 0.62, segLin(p, 0.3, 0.6)) : k === 2 ? lerp(0.4, 0.84, segLin(p, 0.6, 0.86)) : lerp(0.84, 0.98, segLin(p, 0.86, 1)), col = k === 3 || dry ? C.hyd : C.power;
    box(g, l, sy - 4 * z, w, 8 * z, 4 * z, alpha(C.ink, 0.22)); if (SP) { const gr = g.createLinearGradient(l, 0, l + w * SP[1], 0); gr.addColorStop(0, C.power); gr.addColorStop(0.7, C.power); gr.addColorStop(1, alpha(C.power, 0)); box(g, l, sy - 4 * z, w * SP[1], 8 * z, 4 * z, gr); } disc(g, l + w * m, sy, 7.5 * z, C.ink, C.bg, 2);
    label(g, env.t("سريع"), bx + 30 * z, sy, { s: 13, c: C.muted }); label(g, env.t("بطيء"), x1 - 30 * z, sy, { s: 13, c: C.muted }); g.restore();
    line(g, wide ? [[bx, 0], [bx, H]] : [[0, by], [W, by]], C.accent, 2.2); line(g, wide ? [[mw[0] + 11 * z, mw[1]], [bx, mw[1]]] : [[mw[0], mw[1] + 11 * z], [mw[0], by]], C.accent, 2);
    label(g, env.t(["ماء عميق", "طبقة رقيقة", "عجلة مقفلة", "أرخيت الفرامل"][k]), wide ? A[0] + A[2] / 2 : W - 62 * z, wide ? 20 * z : 18 * z, { s: 14, w: 700, c: col, bg: alpha(C.bg, 0.8) });
  },
};
