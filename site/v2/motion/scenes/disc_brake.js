// E060: the foot's push goes through the fluid to the wheel. The master cylinder's piston first covers the compensating port, then pressure builds; the caliper's piston brings one lining to the disc,
// the caliper then slides on its anchor bolt and brings the other. Released, the port opens again; with the port blocked the pressure stays and the linings drag.
import { cl, seg, alpha, mix, z1, tags, line, arrow, disc, box, poly, at, pipe, spring, rr, tank, D2R } from "../draw.js";
const push = (p) => 0.55 * seg(p, 0.15, 0.2) + 0.15 * seg(p, 0.23, 0.3) + 0.15 * seg(p, 0.35, 0.42) + 0.15 * seg(p, 0.5, 0.57) - seg(p, 0.68, 0.76) + seg(p, 0.835, 0.87) - 0.97 * seg(p, 0.9, 0.95);
const ext = (p) => seg(p, 0.35, 0.42) - seg(p, 0.7, 0.75) + seg(p, 0.845, 0.86), slide = (p) => seg(p, 0.5, 0.57) - seg(p, 0.69, 0.74) + seg(p, 0.855, 0.87), pres = (p) => seg(p, 0.2, 0.3) - seg(p, 0.68, 0.73) + seg(p, 0.84, 0.87);
const turn = (p) => (1 - 0.8 * seg(p, 0.52, 0.62)) + 0.8 * seg(p, 0.7, 0.76) - 0.6 * seg(p, 0.85, 0.88);
export default {
  id: "disc_brake", kind: "flow", dur: 24,
  labels: { "أعلى الدواسة": "Top of the pedal", "الخزان": "Reservoir", "فتحة التعويض": "Compensating port", "الفتحة مغلقة": "Port closed", "الفتحة مسدودة": "Port blocked", "القرص": "Disc", "البطانة": "Lining", "الكالبر": "Caliper", "الكالبر ينزلق": "Caliper slides", "مسمار التثبيت": "Anchor bolt", "العجلة": "Wheel", "ضغط محبوس": "Trapped pressure" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const T = tags(g, W, H, C, env), z = z1(W, H), aw = W * (W / H > 1.35 ? 0.4 : 0.42), u = Math.min(aw / 152, H / 300), ox = (aw - 150 * u) / 2, oy = (H - 292 * u) / 2, v = Math.min((W - aw) / 208, H / 290), qx = aw + (W - aw - 206 * v) / 2, qy = (H - 282 * v) / 2;
    const M = (x, y) => [ox + x * u, oy + y * u], B = (x, y) => [qx + x * v, qy + y * v], mb = (x, y, w, h, r, f, e, l) => box(g, ...M(x, y), w * u, h * u, r, f, e, l), bb = (x, y, w, h, r, f, e, l) => box(g, ...B(x, y), w * v, h * v, r, f, e, l);
    const q = push(p), a = ext(p), s = slide(p), P = cl(pres(p), 0, 1), stuck = seg(p, 0.82, 0.84), steel = mix(C.panel, C.struct, 0.6), oil = C.hyd, wet = (k) => alpha(oil, 0.3 + 0.5 * k), heat = 0.35 * (seg(p, 0.54, 0.64) - seg(p, 0.72, 0.8)) + seg(p, 0.87, 0.98);
    // the line from the master cylinder to the caliper: its drops move only as much as the piston moves
    const hose = [M(32, 262), M(32, 280), [qx + 4 * v, M(32, 280)[1]], [qx + 4 * v, B(0, 126)[1]], B(24 - 9 * s, 126)]; pipe(g, hose, C, oil, 1, (a + s) * 22 * v, { w: 7 * z, gap: 20 }); if (P > 0.02) line(g, hose, alpha(oil, 0.55 * P), 7 * z);
    // master cylinder: reservoir beside it, the port between them, the piston on its spring
    const py = 146 + 32 * q; mb(10, 100, 44, 162, 4, C.panel, C.muted, 1.8); g.fillStyle = wet(P); g.fillRect(...M(12, py), 40 * u, (260 - py) * u); tank(g, ...M(66, 106), 34 * u, 62 * u, 0.72 - 0.06 * q, C, oil, { r: 4 }); g.fillStyle = wet(0); g.fillRect(...M(53, 154), 14 * u, 9 * u); for (const y of [153, 164]) line(g, [M(54, y), M(66, y)], C.muted, 1.5);
    spring(g, ...M(32, py), ...M(32, 258), 6, 12 * u, mix(C.panel, C.ink, 0.5), 1.8); mb(12.5, py - 42, 39, 42, 3, mix(C.panel, C.ink, 0.5), C.ink, 1.4); for (const y of [6, 36]) line(g, [M(13, py - 42 + y), M(51, py - 42 + y)], C.bg, 2.4);
    if (q > 0.5 && !stuck) line(g, [M(54, 153), M(54, 164)], C.accent, 5 * z, { cap: "butt" }); if (stuck) box(g, ...M(55, 153), 10 * u, 11 * u, 2, alpha(C.power, stuck));
    // the pedal turns about its foot: the top goes forward (left), its arm pushes the rod down
    const pv = M(98, 74), an = -Math.asin(cl(32 * q / 66, 0, 0.9)), E = [pv[0] - Math.cos(an) * 66 * u, pv[1] - Math.sin(an) * 66 * u]; line(g, [E, M(32, py - 42)], C.struct, 6 * z); at(...pv, an, () => { line(g, [[-66 * u, 0], [0, 0]], C.struct, 7 * z); line(g, [[0, 0], [0, -58 * u]], q > 0.05 ? C.accent : mix(C.panel, C.ink, 0.6), 9 * z); }, g); disc(g, ...pv, 5 * z, C.ink); disc(g, ...E, 3.4 * z, C.ink);
    const tip = [pv[0] + Math.sin(an) * 50 * u, pv[1] - Math.cos(an) * 50 * u], down = seg(p, 0.12, 0.16) - seg(p, 0.66, 0.69) + seg(p, 0.82, 0.84) - seg(p, 0.89, 0.91); if (down > 0.1) arrow(g, tip[0] + 40 * u, tip[1], tip[0] + 9 * u, tip[1], C.accent, 4 * z, 12 * z);
    // the wheel: the tire and hub turn with the disc; the torque plate stands on the axle
    bb(2, 254, 204, 14, 3, steel, C.muted); bb(140, 8, 62, 68, 14, mix(C.bg, C.struct, 0.34), C.muted, 1.6); bb(147, 76, 48, 9, 2, steel, C.muted, 1.2); bb(180, 85, 7, 156, 1, steel, C.muted, 1.2); bb(130, 236, 60, 16, 3, steel, C.muted, 1.2);
    const go = turned(p) * 260 * v, marks = (x, y, w, h, n, c, d) => { g.save(); rr(g, ...B(x, y), w * v, h * v, 3); g.clip(); const [X, Y] = B(x, y), k = h * v / n; for (let i = -1; i < n; i++) line(g, [[X, Y + i * k + go % k], [X + w * v, Y + i * k + go % k + d]], c, 2.2); g.restore(); }; marks(146, 9, 50, 66, 5, alpha(C.ink, 0.22), 0);
    const hot = mix(mix(C.panel, C.ink, 0.55), C.power, cl(heat, 0, 1)); if (heat > 0.05) bb(107, 103, 20, 60, 6, alpha(C.power, 0.28 * cl(heat, 0, 1))); bb(112, 106, 10, 146, 2, hot, C.ink, 1.2); bb(122, 238, 10, 12, 1, steel, C.muted, 1); marks(112, 106, 10, 146, 8, alpha(C.bg, 0.6), 4);
    bb(72, 160, 9, 94, 1, mix(C.panel, C.struct, 0.35), C.muted, 1.4);
    // the caliper: body and back plate are one piece, on a bolt that slides through the torque plate; the piston carries the other lining
    const bd = -10 * s, cal = mix(C.panel, C.ctrl, s > 0.02 && s < 0.98 ? 0.75 : 0.5), pad = (p > 0.34 && p < 0.66) || p > 0.84 ? C.accent : mix(C.panel, C.accent, 0.45), px = 12 * a; line(g, [B(30 + bd, 168), B(100 + bd, 168)], C.ink, 5 * v, { cap: "butt" }); bb(69, 162, 15, 12, 2, null, C.ink, 1.5);
    poly(g, [[26, 90], [148, 90], [148, 150], [142, 150], [142, 98], [74, 98], [74, 110], [40, 110], [40, 144], [74, 144], [74, 152], [40, 152], [40, 176], [26, 176]].map(([x, y]) => B(x + bd, y)), cal, C.ctrl, 1.6); g.fillStyle = wet(P); g.fillRect(...B(40 + bd, 111), (14 + px - bd) * v, 32 * v);
    bb(54 + px, 111, 30, 32, 2, mix(C.panel, C.ink, 0.5), C.ink, 1.3); bb(84 + px, 106, 5, 42, 1, steel, C.muted, 1); bb(89 + px, 107, 11, 40, 1, alpha(pad, 0.85), pad, 1); bb(132 + bd, 107, 10, 40, 1, alpha(pad, 0.85), pad, 1);
    const m = Math.max(0, seg(p, 0.35, 0.37) - seg(p, 0.46, 0.49)); if (m > 0.3) arrow(g, ...B(50, 127), ...B(80 + px, 127), C.accent, 4 * z, 11 * z); if (s > 0.02 && p < 0.67) arrow(g, ...B(90, 80), ...B(48, 80), C.ctrl, 4 * z, 11 * z);
    // names
    for (const b of [[...M(8, 100), 94 * u, 70 * u], [...M(8, 170), 47 * u, 92 * u], [...B(16, 88), 134 * v, 90 * v], [...B(140, 8), 62 * v, 68 * v], [...B(0, 252), 206 * v, 16 * v]]) T.keep(b); const name = (t, x, y, o) => T(t, x, y, { d: 5, ...o });
    if (p > 0.1 && p < 0.34) name("أعلى الدواسة", M(84, 0)[0], M(0, 12)[1], { at: "tc", c: C.accent, mw: aw }); if (p < 0.34 || p > 0.66) { const c = stuck > 0.5 ? C.power : C.accent; line(g, [M(60, 166), M(66, 180)], c, 1.6); name(stuck > 0.5 ? "الفتحة مسدودة" : q > 0.5 ? "الفتحة مغلقة" : "فتحة التعويض", ...M(57, 190), { at: "r", d: 2, c, mw: aw - 60 * u }); }
    if (p < 0.14) name("الخزان", ...M(100, 128), { at: "r", d: 3, c: C.hyd }); if (p < 0.34 || p > 0.84) name("القرص", ...B(117, 200), { at: "l", d: 10 * z, c: heat > 0.5 ? C.power : C.ink }); if (p < 0.14) name("العجلة", ...B(150, 40), { at: "l" });
    if (p > 0.34 && p < 0.48) name("البطانة", ...B(94 + px, 88), { at: "t", c: C.accent }); if (p > 0.48 && p < 0.66) { name("الكالبر ينزلق", ...B(72, 74), { at: "t", c: C.ctrl }); name("مسمار التثبيت", ...B(48, 178), { at: "b", c: C.ink }); } if (p > 0.66 && p < 0.82) name("الكالبر", ...B(60, 88), { at: "t", c: C.ctrl }); if (p > 0.95) name("ضغط محبوس", ...B(60, 88), { at: "t", c: C.hyd });
  },
};
const turned = (p) => { let s = 0; const n = Math.floor(p * 100); for (let i = 0; i < n; i++) s += turn((i + 0.5) / 100); return (s + turn(p) * (p * 100 - n)) / 10; };
