// P123: the turn seen from an eye that flies behind the aircraft, a little above it: the ground turns under it and the centre of the circle stays on its right. The aircraft is a real plate in space (its plan view set at
// its bank): banked without a pull, the upright part of the lift is shorter than the weight and it sinks; pulled, that part reaches the weight again; the level part always points at the centre, and with level wings it is gone.
import { seg, lerp, alpha, mix, z1, tags, top, line, arrow, poly, disc, D2R } from "../draw.js";
const E = 30 * D2R, SE = Math.sin(E), CE = Math.cos(E), BANK = 40;
export default {
  id: "turn_center", kind: "flight", dur: 26,
  labels: { "الرفع": "Lift", "الوزن": "Weight", "الجزء الرأسي": "Vertical part", "الجزء الأفقي": "Horizontal part", "مركز الدائرة": "Center of the circle", "ما يحتاجه الوزن": "What the weight needs", "خط مستقيم": "Straight line" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const k = Math.min(W / 345, H / 330), T = tags(g, W, H, C, env), z = z1(W, H), R = 150 * k, V = (a, e, c, w = 4) => arrow(g, ...a, ...e, c, w * z, w * 2.7 * z);
    // where it is over the ground: straight in, round to the right about the origin, straight out
    const A0 = 180, A1 = -24, u = (p - 0.17) / 0.68, inn = u < 0, out = u > 1, th = (inn ? A0 : out ? A1 : lerp(A0, A1, u)) * D2R, w = (A0 - A1) * D2R / 0.68, run = inn ? (p - 0.17) * R * w : out ? (p - 0.85) * R * w : 0, f = [Math.sin(th), -Math.cos(th)], r = [-Math.cos(th), -Math.sin(th)], pg = [R * Math.cos(th) + f[0] * run, R * Math.sin(th) + f[1] * run];
    const h = lerp(lerp(98, 46, seg(p, 0.2, 0.35)), 54, seg(p, 0.38, 0.5)) * k, O = [W / 2 - 60 * k, H * 0.74], S = (X, Y, Z = 0) => { const a = X - pg[0], b = Y - pg[1]; return [O[0] + a * r[0] + b * r[1], O[1] - (a * f[0] + b * f[1]) * SE - Z * CE]; };
    g.fillStyle = mix(C.bg, C.hyd, 0.13); g.fillRect(0, 0, W, H); const G = 70 * k; for (let i = -14; i <= 14; i++) for (const q of [[[i * G, -14 * G], [i * G, 14 * G]], [[-14 * G, i * G], [14 * G, i * G]]]) line(g, q.map((v) => S(...v)), alpha(C.hyd, 0.15), 1);
    for (const [a, b, c] of [[-2.7, 1.2, 0], [-1.3, 0.9, 1], [0.6, 1.4, 0], [1.3, -1.3, 1], [-0.7, -1.2, 0], [2.9, 0.4, 1], [0.4, 3.1, 0], [-2.6, -1.4, 1], [2.2, -3.2, 0], [-0.4, -3, 1], [3.4, -1.9, 0]]) poly(g, [[a, b], [a + 0.8, b], [a + 0.8, b + 0.6], [a, b + 0.6]].map((v) => S(v[0] * G, v[1] * G)), mix(C.bg, c ? C.hyd : C.accent, 0.24));
    // the circle, its centre, the way that has been flown, and the same arrow at places it has passed
    const cir = (a, b) => { const q = []; for (let i = 0; i <= 30; i++) { const t = lerp(a, b, i / 30) * D2R; q.push(S(R * Math.cos(t), R * Math.sin(t))); } return q; }, deg = th / D2R, on = p > 0.19 && p < 0.86, str = p > 0.52; if (p > 0.15) line(g, cir(0, 360), alpha(C.ink, 0.28), 1.4, { dash: [4, 6] }); if (p < 0.6) line(g, [S(-R, -R * 2), S(-R, Math.min(0, pg[1]))], C.ink, 1.8); if (!inn) line(g, [...cir(A0, deg), O], C.ink, 1.8);
    if (p > 0.5) for (const d of [168, 128, 88, 48, 8]) if (deg < d - 24) { const n = [Math.cos(d * D2R) * R, Math.sin(d * D2R) * R]; V(S(...n), S(n[0] * 0.55, n[1] * 0.55), alpha(C.accent, 0.75), 2.6); }
    if (p > 0.15 && p < 0.97) { const c = S(0, 0); disc(g, ...c, 5 * z, C.accent, C.bg, 1.5); if (p < 0.86) T("مركز الدائرة", ...c, { at: "br", d: 9, c: C.accent }); } if (out) { const e = S(pg[0] + f[0] * R * 1.1, pg[1] + f[1] * R * 1.1); line(g, [O, e], C.ink, 1.8, { dash: [6, 5] }); T("خط مستقيم", O[0], O[1] + 40 * k, { at: "r", d: 12, c: C.ink }); }
    // the aircraft over its shadow; from here on the measures are its own: to its right, up
    const b = BANK * (seg(p, 0.16, 0.21) - seg(p, 0.83, 0.87)) * D2R, pull = seg(p, 0.37, 0.43) * (1 - seg(p, 0.83, 0.87)), U = 98 * k, L = U * lerp(1, 1 / Math.cos(BANK * D2R), pull), s = [O[0], O[1] - h * CE], q = (x, y) => [s[0] + x, s[1] - y * CE], len = 122 * k, cs = Math.cos(b), sn = Math.sin(b);
    g.save(); g.translate(...O); g.transform(1, 0, 0, SE, 0, 0); g.globalAlpha = 0.35; top(g, 0, 0, len, 0, C, { fill: C.bg, edge: C.bg }); g.restore(); line(g, [O, s], alpha(C.ink, 0.55), 1.3, { dash: [3, 4] });
    g.save(); g.translate(...s); g.transform(cs, sn * CE, 0, SE, 0, 0); top(g, 0, 0, len, 0, C, { fill: mix(C.panel, C.ink, 0.34), edge: C.ink }); g.restore(); const F = (y, v) => [s[0] + sn * v * len, s[1] + y * len * SE - cs * v * len * CE]; poly(g, [F(0.38, 0.02), F(0.58, 0.19), F(0.67, 0.19), F(0.62, 0.02)], mix(C.panel, C.struct, 0.6), C.ink, 1.3);
    const tl = q(L * sn, L * cs), v = q(0, L * cs), hz = q(L * sn, 0), wt = q(0, -U), need = q(0, U), low = pull < 0.9; V(s, wt, C.ink); if (on) { poly(g, [s, v, tl, hz], alpha(C.accent, 0.12)); line(g, [v, tl, hz], alpha(C.ink, 0.7), 1.3, { dash: [4, 4] }); if (str) { const e = S(0, 0, h); line(g, [S(0, 0), e], C.accent, 1.6); line(g, [hz, e], C.accent, 1.8, { dash: [5, 4] }); disc(g, ...e, 3 * z, C.accent); } V(s, hz, C.accent, 4.8); V(s, v, C.sys, 3.4); line(g, [[need[0] - 17 * z, need[1]], [need[0] + 17 * z, need[1]]], low ? C.accent : C.sys, 2.6); if (low) line(g, [v, need], C.accent, 1.6, { dash: [2, 3] }); }
    V(s, tl, C.hyd, 4.4); disc(g, ...s, 3.8 * z, C.bg, C.ink, 1.8);
    T("الرفع", ...tl, { at: "rt", d: 7, c: C.hyd }); T("الوزن", wt[0], wt[1] - 8 * z, { at: "l", d: 9, c: C.ink }); if (on) { T("الجزء الأفقي", ...hz, { at: str ? "br" : "rb", d: 8, c: C.accent }); if (!str) T("الجزء الرأسي", v[0], (s[1] + v[1]) / 2 - 8 * z, { at: "l", d: 8, c: C.sys }); if (low && p > 0.24 && !str) T("ما يحتاجه الوزن", need[0], need[1], { at: "tl", d: 7, c: C.accent }); }
  },
};
