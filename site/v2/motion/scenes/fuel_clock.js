// P174: the usable fuel turned into time on a clock face: climb, cruise, margin, reserve (the shares of the 172S example, true to scale at its cruise flow), with the same layers in the tank beside it. The hand flies, the level falls.
// Then a richer mixture: the margin shrinks, the reserve keeps its time and needs more fuel. Then a headwind pushes the destination past the mark "on the ground before this": land at a closer airport.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, top, runTop, line, arrow, disc, box, label, fade, tick, cross, rr, PI2, D2R } from "../draw.js";
const USE = 53, START = 1.4, UP = 2.6, TUP = 0.22, CR = 3.2, RES = 0.75, A0 = Math.PI;
export default {
  id: "fuel_clock", kind: "diagram", dur: 26,
  labels: { "الصعود": "Climb", "الطيران المستوي": "Cruise", "الهامش": "Margin", "الاحتياطي": "Reserve", "الإقلاع": "Takeoff", "الوجهة": "Destination", "اهبط قبل هذا": "Land before this", "خليط غني": "Rich mixture", "ريح أمامية": "Headwind", "مطار أقرب": "Closer airport", "التشغيل": "Start" },
  facts: ["fuel.usable"],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), wide = W / H > 1.35, tw = wide ? Math.min(W * 0.13, 92 * z) : 66 * z, th = H - 62 * z, tx = W - tw - 14 * z, ty = 44 * z, R = Math.min((tx - 24 * z) / 2.3, H * 0.4), cx = (tx - 6 * z) / 2, cy = H / 2 + 4 * z;
    const r = lerp(8.9, 11.2, seg(p, 0.55, 0.63) * (1 - seg(p, 0.71, 0.75))), cr = lerp(CR, 5, seg(p, 0.77, 0.84)), all = (USE - START - UP) / r + TUP, lim = all - RES, dest = TUP + cr, near = 4.15;
    const t = p < 0.53 ? dest * segLin(p, 0.2, 0.46) * (1 - seg(p, 0.505, 0.53)) : near * segLin(p, 0.87, 0.965), fly = (p > 0.2 && p < 0.46) || (p > 0.87 && p < 0.965), A = (h) => A0 + h / 12 * PI2, at = (h, k) => [cx + Math.cos(A(h)) * R * k, cy + Math.sin(A(h)) * R * k];
    const left = USE - START * seg(p, 0.17, 0.2) * (p < 0.53 ? 1 - seg(p, 0.505, 0.53) : 0) - (p > 0.86 ? START * seg(p, 0.85, 0.87) : 0) - UP * Math.min(1, t / TUP) - r * Math.max(0, t - TUP);
    const S = [["الصعود", 0, TUP, C.struct, 0.02], ["الطيران المستوي", TUP, dest, C.fuel, 0.045], ["الهامش", dest, lim, C.accent, 0.085], ["الاحتياطي", Math.max(lim, dest), all, C.hyd, 0.12]];
    // the clock face
    disc(g, cx, cy, R * 1.03, C.panel, C.ink, 2.8); for (let i = 0; i < 60; i++) { const a = i / 60 * PI2, q = i % 5 ? 0.98 : 0.93; line(g, [[cx + Math.cos(a) * R * q, cy + Math.sin(a) * R * q], [cx + Math.cos(a) * R, cy + Math.sin(a) * R]], i % 5 ? C.muted : C.ink, i % 5 ? 1 : 2.4); }
    const ring = (a, b, c, al, k0 = 0.62, k1 = 0.9) => { if (b - a < 0.005) return; g.beginPath(); g.arc(cx, cy, R * k1, A(a), A(b)); g.arc(cx, cy, R * k0, A(b), A(a), true); g.closePath(); g.fillStyle = alpha(c, al); g.fill(); g.lineWidth = 1.6; g.strokeStyle = c; g.stroke(); };
    for (const [n, a, b, c, on] of S) { const u = seg(p, on, on + 0.04); if (u > 0) { ring(a, a + (b - a) * u, c, 0.22); ring(a, Math.min(a + (b - a) * u, t), c, 0.6); } }
    const over = dest - lim; if (over > 0) ring(lim, Math.min(dest, all), C.power, 0.6);
    // take-off, the destination, the last moment
    const mark = (h, w) => { const q = at(h, 1.12); runTop(g, q[0], q[1], w * z, 11 * z, A(h) / D2R, C, { bars: false }); return q; }, q0 = mark(0, 32), qd = p > 0.06 ? mark(dest, 32) : null, m1 = at(lim, 0.52), m2 = at(lim, 1.06); if (p > 0.13) { line(g, [m1, m2], C.bg, 7); line(g, [m1, m2], C.ink, 3.4); }
    const close = seg(p, 0.85, 0.87), qn = close > 0.5 ? mark(near, 32) : null;
    // the hand, and the airplane at its end
    const h = at(t, 0.9); line(g, [[cx, cy], h], C.ink, 4 * z); disc(g, cx, cy, 6 * z, C.ink); top(g, h[0], h[1], 34 * z, A(t) / D2R + 180, C, { hi: { wing: C.ink, fuselage: C.ink } });
    // the tank: the same shares as layers, the reserve at the bottom
    rr(g, tx, ty, tw, th, 8 * z); g.fillStyle = C.bg; g.fill(); g.save(); g.clip(); const Y = (v) => ty + th - th * v / USE, L = [["الاحتياطي", 0, RES * r, C.hyd, 0.12], ["الهامش", RES * r, Math.max(RES * r, USE - START - UP - cr * r), C.accent, 0.085], ["الطيران المستوي", Math.max(RES * r, USE - START - UP - cr * r), USE - START - UP, C.fuel, 0.045], ["الصعود", USE - START - UP, USE, C.struct, 0.02]];
    for (const [, a, b, c, on] of L) { const u = seg(p, on, on + 0.04); fade(g, u, () => { g.fillStyle = alpha(c, 0.13); g.fillRect(tx, Y(b), tw, Y(a) - Y(b)); const f = Math.min(b, left); if (f > a) { g.fillStyle = alpha(c, 0.62); g.fillRect(tx, Y(f), tw, Y(a) - Y(f)); } line(g, [[tx, Y(b)], [tx + tw, Y(b)]], alpha(C.bg, 0.8), 1.6); }); }
    g.restore(); box(g, tx, ty, tw, th, 8 * z, null, C.ink, 2.4); box(g, tx + tw / 2 - 11 * z, ty - 7 * z, 22 * z, 7 * z, 2, C.struct); line(g, [[tx - 5 * z, Y(left)], [tx + tw + 5 * z, Y(left)]], C.ink, 2.4); if (p > 0.13) line(g, [[tx - 7 * z, Y(RES * r)], [tx + tw + 7 * z, Y(RES * r)]], C.hyd, 3);
    if (r > 9) line(g, [[tx + 3, Y(RES * 8.9)], [tx + tw - 3, Y(RES * 8.9)]], C.ink, 1.4, { dash: [4, 4] });
    label(g, env.fact("fuel.usable"), tx + tw / 2, ty - 21 * z, { s: T.fs + 1, w: 700, mono: true, c: C.fuel });
    // names
    T.keep([h[0] - 15 * z, h[1] - 15 * z, 30 * z, 30 * z]); const nm = (n, a, b, c, k = 0.42) => { const q = at((a + b) / 2, k); T(n, q[0], q[1], { at: "c", c, w: 700 }); }; if (p < 0.2) { T("الإقلاع", q0[0], q0[1], { at: "b", d: 34 * z }); if (p > 0.085) nm("الطيران المستوي", 0.3, 2, C.fuel, 0.3); }
    if (p > 0.13 && p < 0.9) T("الاحتياطي", tx - 9 * z, Y(RES * r * 0.5), { at: "l", d: 2, c: C.hyd, w: 700 }); if (p > 0.1 && p < 0.77) nm("الهامش", dest, lim, C.accent, lim - dest > 0.8 ? 0.44 : 0.4); if (qd && ((p > 0.46 && p < 0.52) || (p > 0.8 && p < 0.86))) T("الوجهة", qd[0], qd[1], { at: wide ? "rl" : "tb", d: (wide ? 19 : 11) * z });
    const mid = (t2, c) => label(g, env.t(t2), cx, cy + R * 0.55, { s: T.fs + 2, w: 700, c, bg: alpha(C.bg, 0.75), mw: R * 1.5 }); if (p > 0.55 && p < 0.72) mid("خليط غني", C.fuel); if (p > 0.77 && p < 0.86) mid("ريح أمامية", C.sys); if (p > 0.14 && p < 0.2) mid("اهبط قبل هذا", C.ink); if (p > 0.14 && p < 0.2) arrow(g, cx + R * 0.25, cy + R * 0.42, at(lim, 0.46)[0], at(lim, 0.46)[1], C.ink, 2, 8);
    if (over > 0 && p < 0.86) cross(g, ...at(lim + 0.32, 0.5), 9 * z, C); if (qn) T("مطار أقرب", qn[0], qn[1], { at: "trl", d: 11 * z, w: 700 }); if (p > 0.965) tick(g, ...at(near, 0.5), 10 * z, C); if (p > 0.46 && p < 0.505) tick(g, ...at(dest, 0.5), 10 * z, C);
  },
};
