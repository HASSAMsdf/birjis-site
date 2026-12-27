// E223: one lead-acid cell in section, a plate of each kind. On discharge the sulfate leaves the acid for both plates and water forms; on charge it goes back, and at the end the current splits water.
import { cl, seg, lerp, alpha, mix, z1, tags, label, line, arrow, pipe, lamp, box, disc, bar, fade } from "../draw.js";
export default {
  id: "battery_cell_ions", kind: "diagram", dur: 22,
  labels: { "اللوح الموجب": "Positive plate", "اللوح السالب": "Negative plate", "الفاصل": "Separator", "الكهرل": "Electrolyte", "قوة الحمض": "Acid", "إلكترونات": "Electrons", "كبريتات": "Sulfate", "ماء": "Water", "الشاحن": "Charger", "أكسجين": "Oxygen", "هيدروجين": "Hydrogen" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const T = tags(g, W, H, C, env), z = z1(W, H), cx = W * 0.47, cw = Math.min(W * 0.6, H * 1.25), y0 = H * 0.34, y1 = H * 0.89, ch = y1 - y0, yw = H * 0.13, x0 = cx - cw / 2;
    const q = seg(p, 0.17, 0.42) - seg(p, 0.6, 0.82), on = seg(p, 0.15, 0.18) - seg(p, 0.53, 0.55), chg = seg(p, 0.57, 0.6), gas = seg(p, 0.84, 0.88);
    const pw = cw * 0.17, lx = x0 + cw * 0.06, rx = x0 + cw * 0.77, pt = y0 + ch * 0.2, pb = y1 - ch * 0.1, sf = y0 + ch * 0.11, fl = lx + pw, fr = rx, sw = cw * 0.035, white = mix(C.panel, C.ink, 0.62);
    // the case, the liquid, the plates with their grid
    box(g, x0, y0, cw, ch, 6, mix(C.bg, C.panel, 0.6), C.muted, 2); g.fillStyle = mix(C.bg, mix(C.sys, C.ctrl, q * 0.6), 0.5 - 0.3 * q); g.fillRect(x0 + 2, sf, cw - 4, y1 - sf - 2); line(g, [[x0 + 2, sf], [x0 + cw - 2, sf]], C.sys, 1.5);
    const plate = (x, c) => { box(g, x, pt, pw, pb - pt, 2, mix(c, white, 0.75 * Math.max(0, q)), C.ink, 1.2); for (let i = 1; i < 7; i++) line(g, [[x + 2, lerp(pt, pb, i / 7)], [x + pw - 2, lerp(pt, pb, i / 7)]], alpha(C.bg, 0.5), 1.2); for (const i of [1, 2, 3]) line(g, [[x + pw * i / 4, pt + 2], [x + pw * i / 4, pb - 2]], alpha(C.bg, 0.35), 1); line(g, [[x + pw / 2, pt], [x + pw / 2, y0 - 8]], C.struct, 6 * z, { cap: "butt" }); };
    plate(lx, mix(C.panel, C.accent, 0.5)); plate(rx, mix(C.panel, C.struct, 0.72));
    // the separator: a porous wall, its ribs toward the positive plate (left)
    box(g, cx - sw / 2, pt - 6, sw, pb - pt + 10, 1, mix(C.panel, C.ink, 0.35), C.muted, 1); for (let i = 0; i < 9; i++) { disc(g, cx, lerp(pt, pb, (i + 0.5) / 9), 1.3, C.bg); } for (const k of [1, 2]) line(g, [[cx - sw / 2 - k * 4 * z, pt - 2], [cx - sw / 2 - k * 4 * z, pb]], alpha(C.muted, 0.55), 1.3);
    // sulfate: free in the acid, or bound on the nearer plate; water: from the positive plate out into the liquid
    const r = cw * 0.018, gl = [fl + r * 2, cx - sw - 8 * z - r], gr = [cx + sw + r, fr - r * 2];
    for (let i = 0; i < 16; i++) { const L = i < 8, j = i % 8, G = L ? gl : gr, u = cl(q * 1.4 - j * 0.05, 0, 1), ax = lerp(G[0], G[1], ((j * 5) % 8) / 7), ay = lerp(pt + 4, pb - 4, (j + (j % 2) * 0.4) / 7.4), bx = L ? fl + r * 0.7 : fr - r * 0.7, by = lerp(pt + r * 1.4, pb - r * 1.4, j / 7); disc(g, lerp(ax, bx, u), lerp(ay, by, u), r, C.ink, C.bg, 1); }
    for (let i = 0; i < 8; i++) { const u = cl(q * 1.5 - i * 0.06, 0, 1), G = i % 2 ? gr : gl, ex = lerp(G[0] + r, G[1], ((i * 3) % 8) / 7), ey = lerp(pt + 10, pb - 8, i / 7); if (u > 0.03) disc(g, lerp(fl + r, ex, u), lerp(pt + (pb - pt) * (i + 0.5) / 8, ey, u), r * 0.95, alpha(C.ctrl, Math.min(1, u * 2)), C.bg, 1); }
    // the outside road: the electrons leave the negative plate through the lamp; the charger drives them back
    const A = [lx + pw / 2, y0 - 8], B = [rx + pw / 2, y0 - 8], road = [B, [B[0], yw], [A[0], yw], A], k = p * 900; pipe(g, road, C, C.accent, Math.max(on, chg), k, { w: 4 * z, gap: 18 * z, back: chg > 0.5 });
    if (on > 0.4 || chg > 0.4) for (const s of [-1, 1]) { const X = cx + s * cw * 0.21; arrow(g, X + (chg > 0.5 ? -11 : 11) * z, yw + 13 * z, X + (chg > 0.5 ? 11 : -11) * z, yw + 13 * z, C.accent, 2.4, 8); }
    if (chg < 0.5) { disc(g, cx, yw, 15 * z, C.bg); lamp(g, cx, yw, 12 * z, C.accent, on * (1 - 0.8 * q), C); for (const s of [-1, 1]) line(g, [[cx - 8 * z, yw - 8 * z * s], [cx + 8 * z, yw + 8 * z * s]], C.ink, 1.4); }
    else { box(g, cx - 24 * z, yw - 14 * z, 48 * z, 28 * z, 5, C.panel, C.ink, 1.8); label(g, "+", cx - 13 * z, yw, { s: 17 * z, w: 700, c: C.ink }); label(g, "−", cx + 13 * z, yw, { s: 17 * z, w: 700, c: C.ink }); }
    // the vent cap, and the gas at the end of the charge
    box(g, cx - 9 * z, y0 - 9 * z, 18 * z, 11 * z, 3, C.struct, C.ink, 1.2);
    fade(g, gas, () => { for (let i = 0; i < 14; i++) { const L = i % 2, v = (p * 14 + i * 0.37) % 1, X = L ? fl + r * (1.6 + (i % 4)) : fr - r * (1.6 + (i % 4)), y = lerp(pb - 4, sf, v); disc(g, X, y, r * (L ? 0.95 : 0.7), alpha(C.bg, 0.35), L ? C.accent : C.sys, 1.8); } for (let i = 0; i < 4; i++) { const v = (p * 9 + i / 4) % 1; disc(g, cx + (i % 2 ? 1 : -1) * v * 7 * z, y0 - 12 * z - v * 24 * z, r * 0.75, null, alpha(i % 2 ? C.accent : C.sys, 1 - v), 1.6); } });
    // the acid's strength
    const bx = W * 0.905; bar(g, bx - 8 * z, sf, 16 * z, pb - sf, lerp(0.9, 0.25, q), C, { up: true, c: C.sys });
    const nm = (t, x, o = {}) => T.keep(label(g, env.t(t), x, y1 + (H - y1) * 0.5, { s: T.fs, w: 600, c: C.ink, mw: cw * 0.37, ...o })); nm("اللوح الموجب", A[0]); nm("اللوح السالب", B[0]); nm("الفاصل", cx, { mw: cw * 0.24, c: C.muted }); nm("قوة الحمض", bx, { mw: W * 0.185, c: C.sys });
    const over = (t, x, c, tx, ty) => { line(g, [[x, y0 - 14 * z], [tx, ty]], alpha(c, 0.7), 1.2); T.keep(label(g, env.t(t), x, y0 - 14 * z, { s: T.fs, w: 700, c, bg: C.bg })); };
    if (p < 0.15) { over("الكهرل", (B[0] + W) / 2, C.sys, x0 + cw * 0.97, sf + 9 * z); over("كبريتات", (A[0] + cx) / 2, C.ink, gl[0], pt + 4 - r); }
    if (on > 0.5 && p < 0.44) T("إلكترونات", B[0], yw, { at: "tr", d: 8, c: C.accent });
    if (q > 0.55 && p < 0.62) { T("كبريتات", x0, lerp(pt, pb, 0.3), { at: "l", d: 4, mw: x0 - 14 }); line(g, [[x0 - 2, lerp(pt, pb, 0.3)], [fl, lerp(pt, pb, 0.3)]], alpha(C.ink, 0.6), 1.2); over("ماء", (B[0] + cx) / 2, C.ctrl, lerp(gr[0] + r, gr[1], 3 / 7), lerp(pt + 10, pb - 8, 1 / 7) - r); }
    if (chg > 0.5) T("الشاحن", cx, yw - 14 * z, { at: "t", d: 1 });
    if (gas > 0.4) for (const [t, x, c] of [["أكسجين", (A[0] + cx) / 2, C.accent], ["هيدروجين", (B[0] + cx) / 2, C.sys]]) T.keep(label(g, env.t(t), x, y0 - 14 * z, { s: T.fs, w: 700, c, mw: cw * 0.25 }));
  },
};
