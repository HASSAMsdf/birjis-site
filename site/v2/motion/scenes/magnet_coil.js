// E134: a bar magnet, north pole leading, goes into a coil, rests in it, comes out, then moves to and fro fast. The current is worked out from the change of the flux (the slope of a bell-shaped curve), so the meter is at zero whenever the magnet rests.
// Seen from the front: north coming in from the left makes the near face north, the conventional current in the front of the turns flows up; going out makes it south and the current flows down. The small arrow on the magnet is the force that resists the hand.
import { cl, seg, lerp, alpha, mix, z1, tags, line, arrow, poly, disc, box, dial, lamp, label, path } from "../draw.js";
const OUT = -150, D = (p) => (p < 0.62 ? OUT + 150 * seg(p, 0.05, 0.21) - 150 * seg(p, 0.45, 0.61) : OUT + 75 * (1 - Math.cos((p - 0.64 > 0 ? p - 0.64 : 0) * 91.336)));
const F = (d) => (1 + (d / 62) ** 2) ** -1.5, cur = (p) => (F(D(p + 0.0008)) - F(D(p - 0.0008))) / 0.0016;
export default {
  id: "magnet_coil", kind: "diagram", dur: 22,
  labels: { "المغناطيس": "Magnet", "الملف": "Coil", "يقاوم": "Resists", "ساكن: لا تيار": "At rest: no current", "مقياس التيار": "Ammeter", "المصباح": "Lamp" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), cu = "#B8652A", d = D(p), I = cl(cur(p) / 44, -1, 1), A = Math.abs(I), cx = W / 2 + 47 * z, y = H * 0.315, hl = 58 * z, R = Math.min(62 * z, H * 0.2), n = 7, pt = 2 * hl / n, mx = cx + d * z, ml = 60 * z, mh = 17 * z, my = H * 0.775, r = Math.min(50 * z, H * 0.155), lx = cx - 150 * z;
    let k = 0; for (let i = 0; i < 240; i++) k += cl(cur(p * (i + 0.5) / 240) / 44, -1, 1) * p / 240; k *= 1500 * z;
    const e = (t, a, b) => [t + a, y + b];
    // back of the turns
    for (let i = 0; i < n; i++) { const x = cx - hl + pt * (i + 0.5), q = []; for (let j = 0; j <= 12; j++) { const v = j / 12 * Math.PI; q.push([x + pt * 0.5 * v / Math.PI + Math.sin(v) * 13 * z, y - Math.cos(v) * R]); } line(g, q, mix(cu, C.bg, 0.6), 6.5 * z); }
    // wires down to the lamp and the meter
    const L = [cx - hl, y + R], E = [cx + hl, y - R], loop = [E, [E[0] + 22 * z, E[1]], [E[0] + 22 * z, my], [cx - 18 * z + r, my], [lx, my], [lx, y + R + 22 * z], [L[0], y + R + 22 * z], L]; line(g, loop, mix(cu, C.bg, 0.15), 3 * z);
    // magnet with its field
    g.save(); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const a = (74 + i * 26) * z, b = (36 + i * 24) * z, q = []; for (let j = 0; j <= 24; j++) { const v = j / 24 * Math.PI; q.push([mx + Math.cos(v) * a * (1 - 0.18 * Math.sin(v)), y + s * Math.sin(v) * b + s * 6 * z]); } line(g, q, alpha(C.sys, 0.5 - i * 0.14), 1.8 * z); const m = path(q).at(0.5); arrow(g, m.x + 6 * z, m.y, m.x - 7 * z, m.y, alpha(C.sys, 0.8), 2 * z, 8 * z); } g.restore();
    box(g, mx - ml, y - mh, ml, 2 * mh, 3, mix(C.panel, C.struct, 0.8), C.ink, 1.5); box(g, mx, y - mh, ml, 2 * mh, 3, mix(C.panel, C.ctrl, 0.7), C.ink, 1.5); label(g, "S", mx - ml * 0.7, y, { s: 17 * z, w: 700, mono: true, c: C.ink }); label(g, "N", mx + ml * 0.68, y, { s: 17 * z, w: 700, mono: true, c: C.ink });
    // front of the turns with the current on them
    for (let i = 0; i < n; i++) { const x = cx - hl + pt * i, q = []; for (let j = 0; j <= 12; j++) { const v = j / 12 * Math.PI; q.push([x + pt * 0.5 * v / Math.PI - Math.sin(v) * 13 * z, y + Math.cos(v) * R]); } line(g, q, cu, 6.5 * z); if (A > 0.04) { const u = path(q); for (let j = 0; j < 5; j++) { let v = (j / 5 + k / u.len) % 1; if (v < 0) v += 1; const m = u.at(v); disc(g, m.x, m.y, 2.8 * z, alpha(C.accent, cl(A * 4, 0, 1))); } } }
    if (A > 0.08) { const s = I > 0 ? 1 : -1, x = cx + hl + 9 * z; for (const i of [1, 3, 5]) { const X = cx - hl + pt * (i + 0.25) - 13 * z; arrow(g, X, y + s * 15 * z, X, y - s * 17 * z, C.accent, 4.4 * z, 12 * z); } label(g, I > 0 ? "N" : "S", cx - hl - 17 * z, y - R - 2 * z, { s: 19 * z, w: 700, mono: true, c: I > 0 ? C.ctrl : C.ink, bg: C.bg }); label(g, I > 0 ? "S" : "N", x + 1 * z, y - R - 2 * z - 12 * z, { s: 19 * z, w: 700, mono: true, c: I > 0 ? C.ink : C.ctrl, bg: C.bg });
      if (p < 0.62) { const f = -s * (14 + 40 * A) * z, bx = mx - ml * 0.5; arrow(g, bx - f / 2, y + mh + 13 * z, bx + f / 2, y + mh + 13 * z, C.ink, 5 * z, 12 * z); } }
    // to and fro: the path of the hand
    if (p > 0.63) { const a = cx + OUT * z, m = cx + OUT / 2 * z, h = y - R - 30 * z; for (const x of [a, cx]) arrow(g, m, h, x, h, C.ink, 4 * z, 11 * z); }
    if (A > 0.04) { const u = path(loop), m = Math.round(u.len / (22 * z)); for (let i = 0; i < m; i++) { let v = (i / m + k / u.len) % 1; if (v < 0) v += 1; const c = u.at(v); disc(g, c.x, c.y, 2.8 * z, alpha(C.accent, cl(A * 4, 0, 1))); } }
    // lamp and centre-zero meter
    const b = cl((A - 0.25) / 0.6, 0, 1); disc(g, lx, my, 20 * z, C.bg); lamp(g, lx, my, 18 * z, C.accent, b, C); for (const s of [-1, 1]) line(g, [[lx - 10 * z, my - 10 * s * z], [lx + 10 * z, my + 10 * s * z]], b > 0.5 ? C.bg : C.muted, 1.8);
    const gx = cx - 18 * z; dial(g, gx, my, r, 0.5 + 0.44 * I, C, { a0: 180, a1: 360, ticks: 0, c: C.accent }); line(g, [[gx, my - r * 0.78], [gx, my - r * 0.95]], C.ink, 3); label(g, "0", gx, my - r * 0.62, { s: Math.max(11, 12 * z), mono: true, c: C.ink }); label(g, "−", gx - r * 0.6, my + r * 0.12, { s: 14 * z, c: C.muted }); label(g, "+", gx + r * 0.6, my + r * 0.12, { s: 14 * z, c: C.muted });
    const under = (d, c) => (my + r + 24 < H ? [gx, my + r, { at: "b", d, c }] : [gx + r * 0.8, my + r * 0.62, { at: "r", d, c }]); T.keep([gx - r, my - r, 2 * r, 2 * r]); T.keep([cx - hl - 14 * z, y - R, 2 * hl + 28 * z, 2 * R]); T.keep([mx - ml, y - mh, 2 * ml, 2 * mh]); T.keep([lx - 21 * z, my - 21 * z, 42 * z, 42 * z]);
    if (p < 0.055) { T("المغناطيس", mx - 10 * z, y - mh, { at: "t", d: 6 }); T("الملف", cx, y + R, { at: "b", d: 5, c: cu }); T("مقياس التيار", ...under(5)); T("المصباح", lx, my + 20 * z, { at: "b", d: 5 }); }
    if (A > 0.12 && p < 0.62) T("يقاوم", mx - ml * 0.5, y + mh + 19 * z, { at: "b", d: 4 }); if (p > 0.215 && p < 0.45) T("ساكن: لا تيار", ...under(5, C.muted));
  },
};
