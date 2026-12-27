// P235: the wave behind a mountain, in one long cut from the side with the wind from the left (AWH 16.2.1, p. 16-2 and Figure 16-1; trapped lee waves, pp. 16-8 to 16-10; rotor, pp. 16-10 to 16-11; Figure 16-15, p. 16-16;
// PHAK Figure 12-16, p. 12-10; AIM 7-6-7, p. 7-6-6). First one piece of air swings after the top, then the clouds stand at the wave tops, then the rotor turns below the first of them, then a close look: the airplane flies
// toward the mountain from the lee side and the air sinks faster than it climbs. Last it turns back early. Heights and lengths are a drawing; the only number is the climb of the 172S.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, sky, run, side, house, cloud, line, arrow, disc, poly, box, label, curve, path, fade } from "../draw.js";
const TOP = 0.2, LEN = 0.36, R = 0.3, ex = Math.exp, land = (x) => R * ex(-(((x - TOP) / (x < TOP ? 0.085 : 0.1)) ** 2));
// the height of the air line that ran at height b before the mountain: lifted by it, then a wave that dies out; it never goes below the ground
const air = (x, b) => { const a = R * ex(-0.9 * b), d = x - TOP, y = b + (d < 0 ? a * ex(-((d / 0.11) ** 2)) : a * Math.cos(6.283 * d / LEN) * ex(-d / 1.1)), f = land(x) + 0.02 + b * 0.3; return (y + f + Math.hypot(y - f, 0.05)) / 2; };
const L = { "الريح": "Wind", "أثقل مما حوله": "Heavier than around", "أخف مما حوله": "Lighter than around", "هواء صاعد": "Rising air", "هواء هابط": "Sinking air", "غيمة عدسية": "Lenticular cloud", "الدوامة الأفقية": "Rotor", "المتوقع": "Expected", "صعود الطائرة": "Airplane's climb", "يستدير مبكراً": "Turns back early" };
const [WIND, HEAVY, LIGHT, UP, DOWN, LENS, ROTOR, HOPE, CLIMB, BACK] = Object.keys(L);
export default {
  id: "ridge_wave", kind: "flight", dur: 27, labels: L, facts: ["perf.roc_sl"],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), k = seg(p, 0.585, 0.63) - seg(p, 0.8, 0.84), s = 1 + 0.9 * k, X = (x) => W / 2 + (x - lerp(0.5, 0.36, k)) * W * s, Y = (h) => H * lerp(0.45, 0.47, k) + (lerp(0.45, 0.26, k) - h) * H * s, trace = (f, a, b, n = 40) => { const q = []; for (let i = 0; i <= n; i++) { const x = lerp(a, b, i / n); q.push([X(x), Y(f(x))]); } return q; };
    sky(g, 0, 0, W, H, C, { top: 0.16, low: 0.3 }); const rise = (x, b) => (air(x + 0.01, b) - air(x - 0.01, b)) * 50, tint = (v) => mix(C.ctrl, v > 0 ? C.hyd : C.accent, cl(Math.abs(v) * 1.1, 0, 1)), col = seg(p, 0.2, 0.25);
    const lens = (x, h, w, t) => { const q = []; for (let i = 0; i <= 40; i++) { const a = i / 20 - 1, u = i <= 20 ? a * 2 + 1 : 3 - (a + 1) * 2, e = Math.max(0, 1 - u * u); q.push([X(x + u * w), Y(h + (i <= 20 ? e ** 0.8 * t : -e * t * 0.3))]); } poly(g, q, alpha(mix(C.bg, C.ink, 0.86), 0.92)); };
    const cw = seg(p, 0.23, 0.33); fade(g, cw * (1 - 0.35 * k), () => { lens(TOP, 0.36, 0.1 * cw, 0.075); lens(TOP + LEN, 0.4, 0.11 * cw, 0.09); lens(TOP + LEN, 0.53, 0.075 * cw, 0.055); lens(TOP + 2 * LEN, 0.33, 0.09 * cw, 0.07); });
    // the air: faint lines, and streaks that run along them, green where the air rises and amber where it sinks
    for (const b of [0.04, 0.16, 0.29, 0.43, 0.58]) { line(g, trace((x) => air(x, b), 0, 1, 70), alpha(C.ctrl, 0.3), 1.4 * z); for (let i = 0; i < 9; i++) { const x = (i / 9 + b * 1.7 + p * 5) % 1.06 - 0.03; line(g, trace((q) => air(q, b), x - 0.045, x, 6), mix(C.ctrl, tint(rise(x - 0.02, b)), col), 2.6 * z); } }
    // the ground, a runway in the valley, and the rotor over it
    poly(g, [...trace(land, -0.02, 1.02, 80), [W + 9, H + 9], [-9, H + 9]], mix(C.bg, C.struct, 0.5)); line(g, trace(land, -0.02, 1.02, 80), C.struct, 2 * z); run(g, X(0.5), Y(0), W * 0.17 * s, C, 5 * z); house(g, X(0.72), Y(0), 24 * z * s, C);
    const ro = seg(p, 0.42, 0.5), cx = X(TOP + LEN), cy = Y(0.125), rr = 0.088 * H * s * ro; fade(g, ro * (1 - 0.8 * k), () => { cloud(g, cx, cy - rr * 0.75, rr * 2.6, C, { c: alpha(mix(C.bg, C.ink, 0.6), 0.6) }); for (const [q, w] of [[1, 3], [0.6, 2.4]]) for (let i = 0; i < 3; i++) { const a = p * 95 + i * 2.094 + q, m = []; for (let j = 0; j <= 10; j++) m.push([cx + 1.35 * rr * q * Math.cos(a + j * 0.14), cy + rr * q * Math.sin(a + j * 0.14)]); line(g, m, C.power, w * z); arrow(g, ...m[8], ...m[10], C.power, w * z, 12 * z); } });
    if (p < 0.21) { // one piece of air
      const x = lerp(0.02, 0.8, segLin(p, 0.01, 0.17)), f = (q) => air(q, 0.16); line(g, trace(f, 0.02, x), C.ink, 2.4 * z); disc(g, X(x), Y(f(x)), 7 * z, C.ink); T(WIND, X(0.09), Y(0.76), { at: "c", w: 700, c: C.ctrl }); arrow(g, X(0.02), Y(0.69), X(0.17), Y(0.69), C.ctrl, 4 * z, 11 * z);
      for (const [q, d, t, c] of [[TOP, 1, HEAVY, C.accent], [TOP + LEN / 2, -1, LIGHT, C.hyd], [TOP + LEN, 1, HEAVY, C.accent]]) if (x > q) { const y = Y(f(q)); disc(g, X(q), y, 6 * z, c); arrow(g, X(q), y, X(q), y + d * 30 * z, c, 3 * z, 9 * z); if (q < 0.5) T(t, X(q), y, { at: d > 0 ? "t" : "b", d: 11 * z, c, w: 700 }); } }
    if (p > 0.27 && p < 0.41) { T(LENS, X(TOP + LEN), Y(0.6), { at: "t", d: 3, w: 700 }); T(UP, X(0.1), Y(0.14), { at: "c", c: C.hyd, w: 700 }); T(DOWN, X(0.36), Y(0.2), { at: "c", c: C.accent, w: 700 }); }
    if (p > 0.46 && p < 0.585) T(ROTOR, cx + rr * 1.5, cy, { at: "r", d: 6, c: C.power, w: 700 });
    const len = Math.min(W * lerp(0.19, 0.3, k), H * lerp(0.36, 0.5, k));
    if (k > 0.4) fade(g, seg(k, 0.4, 1), () => { // the close look: full throttle, nose up, and still down; at the right the two rates side by side
      const way = (x) => 0.46 - 0.2 * seg(0.43 - x, 0, 0.14), x = lerp(0.46, 0.295, segLin(p, 0.63, 0.75)), h = way(x), a = seg(p, 0.69, 0.74); line(g, [[X(0.43), Y(0.46)], [X(0.12), Y(0.46)]], C.hyd, 2, { dash: [6, 5] }); line(g, trace(way, x, 0.47), C.accent, 2.6 * z);
      T.keep([X(x) - len * 0.4, Y(h) - len * 0.2, len, len * 0.42]); side(g, X(x), Y(h), len, lerp(2, 9, a), C, { prop: true }); if (x < 0.4) T(HOPE, X(0.2), Y(0.46), { at: "t", d: 4, c: C.hyd });
      if (a > 0) fade(g, a, () => { const u = H * 0.15, y = H * 0.36, l = W * 0.775, m = W * 0.907; box(g, W * 0.66, H * 0.05, W * 0.335, H * 0.8, 8, C.panel, C.line, 1.5); line(g, [[W * 0.69, y], [W * 0.97, y]], C.ink, 1.6); arrow(g, l, y, l, y - u * a, C.hyd, 7 * z, 15 * z); arrow(g, m, y, m, y + 2.3 * u * a, C.accent, 7 * z, 15 * z);
        label(g, env.t(CLIMB), l, y - u - 12 * z, { s: 12.5, w: 700, c: C.hyd, mw: W * 0.2 }); label(g, env.fact("perf.roc_sl"), l, y + 13 * z, { s: 12.5, w: 700, c: C.hyd, mw: W * 0.18 }); label(g, env.t(DOWN), m, y + 2.3 * u + 14 * z, { s: 12.5, w: 700, c: C.accent, mw: W * 0.15 }); }); });
    if (p > 0.83) { // the good decision: seen from far away, turned early and high; the way in below, the way out above
      const U = [[1.04, 0.6], [0.86, 0.6], [0.74, 0.61], [0.7, 0.66], [0.74, 0.71], [0.86, 0.72], [1.04, 0.72]].map(([a, b]) => [X(a), Y(b)]), q = path(curve(U)), v = 0.76 * seg(p, 0.835, 0.98), e = q.at(v), m = Math.cos(seg(v, 0.42, 0.62) * Math.PI); line(g, q.part(0, 1), alpha(C.hyd, 0.35), 2, { dash: [5, 6] }); line(g, q.part(0, v), C.hyd, 2.6 * z);
      g.save(); g.translate(e.x, e.y); g.scale(Math.abs(m) < 0.15 ? 0.15 : m, 1); side(g, 0, 0, len, 0, C, { prop: true }); g.restore(); if (v > 0.6) T(BACK, X(0.69), Y(0.7), { at: "l", d: 4, c: C.hyd, w: 700 }); }
  },
};
