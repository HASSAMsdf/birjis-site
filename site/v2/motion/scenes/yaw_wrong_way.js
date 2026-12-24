// P119: the aircraft from above, and the same moment through the windshield. The wheel goes right without a pedal: the rising left wing has more drag, the nose swings left and the mountain slides to the right, the ball runs to the low side.
// Again with the right pedal at the same time: the nose follows the turn, the ball stays. Bank set: wheel and pedal back. Out of the turn: wheel and pedal to the left together.
import { cl, seg, lerp, alpha, mix, split, tags, z1, top, topAt, sky, arrow, line, poly, disc, box, at, fade, D2R } from "../draw.js";
const S = (p) => p < 0.41 ? { ail: seg(p, 0.05, 0.1), rud: 0, bank: 16 * seg(p, 0.1, 0.36), hdg: -17 * seg(p, 0.19, 0.34), ball: 0.85 * seg(p, 0.19, 0.33) }
  : { ail: seg(p, 0.45, 0.48) - seg(p, 0.62, 0.66) - seg(p, 0.82, 0.86), rud: seg(p, 0.45, 0.48) - seg(p, 0.62, 0.66) - seg(p, 0.82, 0.86), bank: 24 * seg(p, 0.46, 0.6) - 17 * seg(p, 0.85, 0.99), hdg: 18 * seg(p, 0.47, 0.62) + 16 * seg(p, 0.6, 0.85) + 6 * seg(p, 0.84, 1), ball: 0 };
export default {
  id: "yaw_wrong_way", kind: "flight", dur: 24,
  labels: { "مقاومة أكبر": "More drag", "مقاومة أقل": "Less drag", "الأنف إلى اليسار": "Nose goes left", "الأنف مع الانعطاف": "Nose follows the turn", "الدواسة اليمنى": "Right pedal", "الدواسة اليسرى": "Left pedal", "العجلة": "Wheel", "الكرة": "Ball", "تنزل نحو الجناح المنخفض": "Slips to the low side", "الجبل أمامك": "Mountain ahead" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, W / H > 1.35 ? 0.56 : 0.5), z = z1(W, H), T = tags(g, W, H, C, env), s = S(p), wide = B[0] > 0;
    T.keep(B);
    // from above
    const x = A[0] + A[2] / 2, y = A[1] + A[3] * 0.52, len = Math.min(A[3] * 0.68, A[2] * (W / H > 1.35 ? 0.44 : 0.5)), u = (d, r, h = 0) => [x + Math.sin((s.hdg * h + d) * D2R) * r, y - Math.cos((s.hdg * h + d) * D2R) * r], R = len * 0.62;
    line(g, [[x, y + len * 0.72], [x, y - R - 10 * z]], C.muted, 1.4, { dash: [4, 5] }); if (Math.abs(s.hdg) > 1.5) { const q = [], n = u(0, R, 1); for (let i = 0; i <= 12; i++) q.push(u(s.hdg * i / 12, R)); line(g, q, p < 0.41 ? C.power : C.hyd, 3); const e = q[11]; arrow(g, e[0], e[1], n[0], n[1], p < 0.41 ? C.power : C.hyd, 3, 9); line(g, [u(0, len * 0.4, 1), n], C.ink, 1.4, { dash: [4, 4] }); }
    const lit = Math.abs(s.ail) > 0.05; top(g, x, y, len, s.hdg, C, { hi: { ...(lit ? { aileron: C.accent } : {}), ...(Math.abs(s.rud) > 0.05 ? { rudder: C.hyd } : {}) } });
    const a0 = topAt("aileron", x, y, len, s.hdg, 0), a1 = topAt("aileron", x, y, len, s.hdg, 1), c = Math.cos(s.hdg * D2R), n = Math.sin(s.hdg * D2R), side = (q) => ((q[0] - x) * c + (q[1] - y) * n < 0 ? -1 : 1), on = Math.max(0, Math.min(1, Math.abs(s.ail)));
    for (const q of [a0, a1]) { const k = side(q), D = len * (0.15 - 0.09 * s.ail * k), b = [q[0] - n * 5, q[1] + c * 5], e = [b[0] - n * D, b[1] + c * D], more = s.ail * k < 0; arrow(g, b[0], b[1], e[0], e[1], more && lit ? C.accent : C.muted, more && lit ? 3.6 : 2.4, 8); if (on > 0.7) T(more ? "مقاومة أكبر" : "مقاومة أقل", x + k * (c * len * 0.66 - 6), y + k * n * len * 0.66 + 15 * z, { at: k < 0 ? "lb" : "rb", d: 7, c: more ? C.accent : C.muted }); }
    if (p > 0.27 && p < 0.41) T("الأنف إلى اليسار", ...u(-9, R), { at: "lt", d: 8, c: C.power }); if (p > 0.53 && p < 0.8) T("الأنف مع الانعطاف", ...u(s.hdg * 0.6, R), { at: "rt", d: 9, c: C.hyd });
    line(g, wide ? [[B[0], 10], [B[0], H - 10]] : [[10, B[1]], [W - 10, B[1]]], C.line, 1.2);
    // through the windshield: the nose stays in the middle, the land moves
    const rh = Math.max(T.fs * 1.2 + 34 * z, B[3] * 0.33), v = [B[0] + 10, B[1] + 8, B[2] - 20, B[3] - rh - 14], vx = v[0] + v[2] / 2, vy = v[1] + v[3] * 0.6, k = v[2] / 62, X = (b) => (b - s.hdg) * k;
    g.save(); g.beginPath(); g.rect(...v); g.clip(); at(vx, vy, -s.bank * D2R, () => { const w = v[2] + v[3]; sky(g, -w, -w, 2 * w, w, C); g.fillStyle = mix(C.bg, C.hyd, 0.24); g.fillRect(-w, 0, 2 * w, w); for (const [b, h, m] of [[-34, 0.2, 0], [-20, 0.13, 0], [0, 0.4, 1], [21, 0.16, 0], [38, 0.26, 0], [58, 0.18, 0], [76, 0.24, 0]]) poly(g, [[X(b - 9 * h * 2.6), 0], [X(b), -h * v[3]], [X(b + 9 * h * 2.6), 0]], mix(C.bg, m ? C.accent : C.hyd, m ? 0.55 : 0.36), m ? C.accent : null, 1.6); line(g, [[-w, 0], [w, 0]], mix(C.bg, C.ink, 0.6), 1.6); }, g);
    const cw = v[2] * 0.42, y1 = v[1] + v[3]; poly(g, [[vx - cw, y1], [vx - cw * 0.72, y1 - v[3] * 0.13], [vx, y1 - v[3] * 0.18], [vx + cw * 0.72, y1 - v[3] * 0.13], [vx + cw, y1]], mix(C.panel, C.struct, 0.35), C.muted, 1.6); line(g, [[vx, y1 - v[3] * 0.18], [vx, y1 - v[3] * 0.32]], C.ink, 2.4); g.restore(); box(g, ...v, 8, null, C.muted, 1.6);
    if (p < 0.17) T("الجبل أمامك", vx, vy - v[3] * 0.4, { at: "rl", d: 14, c: C.accent });
    // the wheel, the ball, the pedals
    const ry = B[1] + B[3] - rh + 13 * z, wx = v[0] + v[2] * 0.15, bx = v[0] + v[2] * 0.5, px = v[0] + v[2] * 0.85, r = 13 * z, ly = ry + 14 * z; at(wx, ry, s.ail * 55 * D2R, () => line(g, [[-r, -r * 0.75], [-r * 1.05, r * 0.35], [-r * 0.3, r * 0.5], [r * 0.3, r * 0.5], [r * 1.05, r * 0.35], [r, -r * 0.75]], lit ? C.accent : C.muted, 4 * z), g); T("العجلة", wx, ly, { at: "b", d: 3, c: lit ? C.accent : C.muted });
    const bw = v[2] * 0.13, off = s.ball * bw * 0.8, bad = s.ball > 0.3; box(g, bx - bw, ry - 8 * z, 2 * bw, 16 * z, 8 * z, C.panel, C.muted, 1.5); for (const i of [-1, 1]) line(g, [[bx + i * 9 * z, ry - 8 * z], [bx + i * 9 * z, ry + 8 * z]], C.muted, 1.6); disc(g, bx + off, ry, 6.6 * z, bad ? C.power : C.ink); T("الكرة", bx, ly, { at: "b", d: 3, c: bad ? C.power : C.muted });
    for (const i of [-1, 1]) { const d = Math.max(0, s.rud * i), w = 13 * z, h = 25 * z; box(g, px + i * 11 * z - w / 2, ry - h / 2 + d * 5 * z, w, h - d * 5 * z, 3, d > 0.05 ? alpha(C.hyd, 0.35 + 0.5 * d) : mix(C.panel, C.struct, 0.4), d > 0.05 ? C.hyd : C.muted, 1.8); } T(s.rud > 0.4 || Math.abs(s.rud) <= 0.4 ? "الدواسة اليمنى" : "الدواسة اليسرى", px, ly, { at: "b", d: 3, c: Math.abs(s.rud) > 0.4 ? C.hyd : C.muted });
  },
};
