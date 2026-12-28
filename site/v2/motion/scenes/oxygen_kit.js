// E280: the portable kit of AF Figure 16-11 (p. 16-7) cut open, strapped to the back of a seat: cylinder, valve on its seat, gauge, regulator (spring, diaphragm, poppet), flow indicator, mask with its rebreather bag (Figure 16-14 B).
// The valve opens, the breath goes out and in while the flow never stops, the airplane climbs and the pilot asks for more, the mask is laid aside and the cylinder runs down. No scale: a model of the idea.
import { cl, seg, lerp, fit, tags, poly, disc, box, at, fade, line, arrow, spring, pipe, curve, dial, side, alpha, mix, rr } from "../draw.js";
const key = (K) => (p) => { let v = K[0][1]; for (let i = 1; i < K.length; i++) v = lerp(v, K[i][1], seg(p, K[i - 1][0], K[i][0])); return v; };
const lung = key([[0, 0.55], [0.1, 0.55], [0.2, 0.2], [0.3, 1], [0.32, 1], [0.44, 0.1], [0.49, 0.1], [0.59, 1], [0.64, 1], [0.69, 0.1], [0.71, 0.1], [0.77, 0.9], [0.86, 0.9], [0.92, 0.3], [1, 0.8]]);
const bag = key([[0, 0], [0.24, 0], [0.32, 0.3], [0.44, 1], [0.49, 1], [0.58, 0.12], [0.64, 0.12], [0.69, 1], [0.71, 1], [0.77, 0.3], [0.84, 0.3], [0.9, 0.8], [1, 0.8]]);
const valve = (p) => seg(p, 0.15, 0.22), high = (p) => seg(p, 0.64, 0.76), off = (p) => seg(p, 0.82, 0.88), left = (p) => 0.9 - 0.12 * seg(p, 0.22, 0.8) - 0.62 * seg(p, 0.87, 0.99);
const H = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
const NAMES = { "الأسطوانة": "Cylinder", "الصمام": "Valve", "مقياس الضغط": "Pressure gauge", "منظّم الأكسجين": "Oxygen regulator", "مبيّن الجريان": "Flow indicator", "كيس إعادة التنفس": "Rebreather bag", "زفير": "Breath out", "شهيق": "Breath in", "هواء المقصورة": "Cabin air", "آخر الزفير": "Last of the breath", "هواء أقل": "Less air", "يضيع": "Lost" }, K = Object.keys(NAMES);
export default {
  id: "oxygen_kit", kind: "model", dur: 28, labels: NAMES, facts: [],
  draw(g, W, Hh, p, C, env) {
    const U = cl(344 * W / Hh, 356, 760), D = U - 356, f = fit([0, 0, W, Hh], U, 344, 4), s = f.s, T = tags(g, W, Hh, C, env), O = C.hyd, O2 = (a) => mix(C.bg, O, a), wall = mix(C.panel, C.struct, 0.6), knob = mix(C.struct, C.ink, 0.3), R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, V = (a, c, e, w = 1.5) => poly(g, curve(a, 8), c, e, w);
    const ix = 142 + D * 0.34, hx = D * 0.62, cx = U - 52, q = left(p), op = valve(p), hi = high(p), fl = op * (0.42 + 0.46 * hi), of = off(p), L = lung(p), B = bag(p), k = 520 * (0.42 * Math.max(0, p - 0.18) + 0.46 * Math.max(0, p - 0.7)), ay = lerp(292, 52, hi);
    g.save(); g.translate(f.ox, f.oy); g.scale(s, s);
    // the air outside: thinner with height, the airplane in it
    box(g, cx, 6, 48, 330, 8, mix(C.bg, C.ctrl, 0.1), C.line, 1.2); for (let i = 0; i < 74; i++) { const h = -Math.log(1 - (i + 0.5) / 78) * 0.36; if (h < 1) disc(g, cx + 5 + H(i, 1) * 38, 330 - h * 318, 1.7, C.ctrl); }
    side(g, cx + 20, ay, 40, hi > 0.02 && hi < 0.98 ? 9 : 0, C);
    // the seat's back, the cylinder in section, two straps
    box(g, 26, 40, 52, 22, 9, mix(C.bg, C.struct, 0.24)); box(g, 3, 68, 106, 272, 14, mix(C.bg, C.struct, 0.18), C.line);
    rr(g, 24, 146, 56, 180, 24); g.fillStyle = O2(0.1 + 0.28 * q); g.fill(); g.strokeStyle = O; g.lineWidth = 5; g.stroke(); for (let i = 0; i < 150 * q; i++) disc(g, 30 + H(i, 2) * 44, 154 + H(i, 3) * 166, 1.6, O);
    for (const y of [190, 280]) R(mix(C.bg, C.ink, 0.42), 3, y, 106, 9);
    // valve block: passage, cone on its seat, wheel; the gauge taps the cylinder's side of the seat
    box(g, 36, 104, 32, 42, 4, wall, C.muted, 1.2); R(O2(0.38 * q), 47, 124, 10, 26); R(O2(0.38 * op), 47, 108, 24, 17); const y = -9 * op; line(g, [[52, 84 + y], [52, 114 + y]], C.struct, 3.4); poly(g, [[46, 113 + y], [58, 113 + y], [52, 126 + y]], C.ink); box(g, 38, 80 + y, 28, 7, 3, op > 0.02 && op < 0.98 ? C.accent : knob);
    line(g, [[46, 134], [26, 132]], O2(0.38 * q), 4); dial(g, 17, 130, 15, q, C, { ticks: 6 });
    // regulator: diaphragm, spring over it, knob, the pin under it
    const n = 5 * hi; box(g, 71, 96, 38, 40, 4, wall, C.muted, 1.2); R(O2(0.22 * op), 76, 116, 33, 14); R(O2(0.38 * op), 68, 108, 10, 12); R(C.bg, 78, 99, 24, 14); line(g, [[76, 115], [90, 116 + n * 0.6], [104, 115]], C.accent, 2.4); spring(g, 90, 95 + n, 90, 115 + n * 0.6, 4, 6, C.ink, 1.5); box(g, 80, 84 + n, 20, 10, 3, hi > 0.02 && hi < 0.98 ? C.accent : knob);
    // the person: chest, head, windpipe, lung
    g.save(); g.translate(hx, 0); const skin = mix(C.bg, C.struct, 0.42);
    V([[214, 158], [196, 172], [186, 210], [184, 344], [290, 344], [288, 200], [276, 168], [254, 152], [252, 120]], skin, C.muted); V([[214, 160], [215, 138], [203, 137], [196, 128], [198, 118], [193, 113], [196, 107], [187, 100], [196, 84], [194, 68], [204, 44], [232, 32], [262, 46], [270, 78], [258, 108], [254, 160]], skin, C.muted); disc(g, 207, 78, 2.4, C.ink);
    at(236, 224, 0, () => { g.scale(0.78 + 0.26 * L, 0.84 + 0.18 * L); V([[0, -56], [-26, -28], [-38, 26], [-20, 52], [18, 50], [36, 20], [24, -30], [0, -56]], O2(0.1 + (p > 0.5 && p < 0.86 ? 0.22 * L : 0)), C.muted); }, g);
    for (const e of [[222, 224], [250, 222]]) line(g, curve([[200, 116], [220, 122], [231, 146], [235, 196], e], 8), mix(C.bg, C.ctrl, 0.5), 5);
    // mask and bag, worn or laid aside
    const mx = -14 * of, my = 118 * of, w = 5 + 15 * B; g.translate(mx, my); if (of < 0.3) line(g, [[202, 92], [234, 88], [266, 84]], C.muted, 2.4);
    V([[178, 128], [172 - w * 0.4, 142], [172 - w, 168], [172 - w * 0.8, 192], [174, 200], [176 + w * 0.8, 192], [176 + w, 168], [184, 142], [183, 128]], O2(0.12 + 0.24 * B), C.ink); for (let i = 0; i < 26 * B; i++) disc(g, 174 + (H(i, 5) - 0.5) * w * 1.4, 170 + (H(i, 6) - 0.5) * 40, 1.6, i % 4 ? O : C.ctrl);
    V([[200, 84], [184, 96], [171, 112], [175, 128], [186, 132], [200, 134]], alpha(C.ctrl, 0.25), C.ink, 1.8); for (const y of [101, 107]) line(g, [[177 - (y - 101) * 0.6, y], [180 - (y - 101) * 0.6, y + 3]], C.bg, 3.2); g.restore();
    // hose with the flow indicator in it
    const ex = 173 + hx + mx, ey = 122 + my, u = seg(p, 0.24, 0.3), o = { w: 7, gap: 15, r: 2.4 }, by = lerp(138, 90, fl * u); pipe(g, curve([[109, 123], [122, 126], [ix - 8, 176], [ix, 160], [ix, 146]], 10), C, O, seg(p, 0.2, 0.25), k, o); pipe(g, curve([[ix, 82], [ix + 4, 66], [ix + 16, 72], [lerp(ix + 18, ex - 8, 0.6), lerp(96, ey - 6, 0.7)], [ex, ey]], 10), C, O, u, k, o);
    box(g, ix - 9, 80, 18, 68, 5, O2(0.16 * u), C.ink); poly(g, [[ix - 6, by - 5], [ix + 6, by - 5], [ix + 4, by + 6], [ix - 4, by + 6]], C.accent);
    // the breath, and the oxygen lost from the mask
    const A = (a, x1, y1, x2, y2, c) => fade(g, a, () => arrow(g, x1 + hx, y1, x2 + hx, y2, c, 3)), ot = p < 0.49 ? seg(p, 0.33, 0.36) : 0, inn = p < 0.635 ? seg(p, 0.49, 0.52) : 0;
    A(ot, 236, 200, 230, 152, C.ctrl); A(ot * seg(p, 0.39, 0.42), 172, 102, 152, 88, C.ctrl); A(inn, 230, 152, 236, 202, O); A(inn * seg(p, 0.53, 0.56), 152, 88, 171, 103, C.ctrl);
    if (of > 0.6) for (let i = 0; i < 18; i++) { const v = (H(i, 8) + p * 9) % 1, a = H(i, 9) * 1.5 - 2.6; disc(g, ex + 6 + Math.cos(a) * v * 40, ey - 12 + Math.sin(a) * v * 40, 2.4, alpha(O, 1 - v * 0.8)); }
    g.restore();
    const N = (i, x, y, a, d, c, lead) => T(K[i], f.X(x), f.Y(y), { at: a, d: d * s, c: c || C.ink, lead });
    if (p < 0.145) { N(1, 52, 80, "t", 6); N(2, 14, 115, "t", 84, 0, 1); N(0, 52, 238, "c", 0); }
    else if (p < 0.32) { N(3, 90, 84, "t", 52, 0, 1); if (p > 0.24) N(4, ix, 80, "t", 18, C.accent); }
    else if (p < 0.635) { const i = p < 0.49; N(i ? 6 : 7, 240 + hx, 310, "c", 0, i ? C.ctrl : O); N(5, 172 + hx, 200, "b", 10, O); if (p > (i ? 0.41 : 0.545)) N(i ? 9 : 8, 152 + hx, 86, "t", 32, C.ctrl, 1); }
    else if (p < 0.82) { N(4, ix, 80, "t", 18, C.accent); if (hi > 0.7) N(10, cx + 24, 84, "b", 6, C.ctrl); }
    else if (of > 0.8) { N(11, ex + 4, ey - 50, "t", 2, C.caution); N(2, 14, 115, "t", 84, 0, 1); }
  },
};
