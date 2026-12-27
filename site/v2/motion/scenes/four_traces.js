// E269: four of the twelve factors leave four different traces behind the same small plate. A cut through the lower skin of the 172's wing: the plate with its two screws, and above it the aileron cable bending under its pulley.
// The row of twelve is the book's own order; a factor lights when its trace is made. On the bad day all four are there, and from outside only one loose edge shows; then each is named and put right.
// The factors: FAA-H-8083-30B, ch. 14, p. 14-2 and 14-13 to 14-29. The distances behind the plate are drawn for clarity.
import { seg, segLin, lerp, alpha, mix, z1, tags, fade, line, poly, disc, box, at, doc, tick, pulley, radio, label } from "../draw.js";
const { min, max, sin, cos, PI } = Math, win = (p, a, b, c, d) => seg(p, a, b) * (1 - seg(p, c, d)), LIT = [2, 4, 6, 7];
export default {
  id: "four_traces", kind: "diagram", dur: 28,
  labels: { "كابل الجنيح": "Aileron cable", "البكرة": "Pulley", "الغطاء": "Plate", "بلا فتح": "Not opened", "التراخي": "Complacency", "التشتت": "Distraction", "الإرهاق": "Fatigue", "نقص الموارد": "Lack of resources", "من الخارج": "From outside" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), rtl = env.lang !== "en", top = 34 * max(1, z * 0.9), S = min(W / 164, (H - top) / 104), X = (x) => W / 2 + (x - 100) * S, Y = (y) => top + (H - top) * 0.61 + y * S, P = (q) => q.map(([x, y]) => [X(x), Y(y)]), metal = mix(C.panel, C.struct, 0.75);
    // what is there now
    const all = p > 0.7, open = win(p, 0.015, 0.045, 0.085, 0.11) + win(p, 0.295, 0.31, 0.325, 0.345) + win(p, 0.435, 0.455, 0.49, 0.515) + win(p, 0.565, 0.585, 0.605, 0.63) + win(p, 0.835, 0.86, 0.925, 0.945);
    const fray = win(p, 0.15, 0.165, 0.28, 0.292) + win(p, 0.7, 0.715, 0.862, 0.875), loose = win(p, 0.345, 0.35, 0.422, 0.434) + win(p, 0.7, 0.715, 0.925, 0.94), mir = win(p, 0.462, 0.48, 0.552, 0.564) + win(p, 0.7, 0.715, 0.875, 0.893), long = (p > 0.585 && p < 0.694) || (p > 0.7 && p < 0.9) ? 1 : 0, touch = long * (1 - open) * (p > 0.63 ? 1 : 0), dim = win(p, 0.755, 0.775, 0.815, 0.835);
    // ---- inside the wing: a rib behind, the pulley on its bracket, the cable
    g.fillStyle = mix(C.bg, C.struct, 0.14); g.fillRect(0, 0, W, Y(0)); for (const x of [-20, 30, 80, 170, 220]) disc(g, X(x), Y(-38), 14 * S, mix(C.bg, C.struct, 0.05), alpha(C.struct, 0.35), 1.2);
    const pull = p < 0.08 ? 6 * sin(segLin(p, 0.045, 0.08) * PI * 2) : 0, lift = touch * 1.6, cab = [[-200, -13], [44, -13], [58, -13 - lift], [74, -13]]; for (let a = 90; a >= 45; a -= 9) cab.push([128 + 13 * cos(a * PI / 180), -26 + 13 * sin(a * PI / 180)]); cab.push([128 + 13 * 0.707 + 60, -26 + 13 * 0.707 - 60]);
    poly(g, P([[121, -61], [135, -61], [131, -24], [125, -24]]), mix(C.panel, C.struct, 0.35), alpha(C.ink, 0.5), 1.2); pulley(g, X(128), Y(-26), 12 * S, pull * 0.08, C, C.struct); line(g, P(cab), C.ink, 3.4 * S); line(g, P(cab), mix(C.panel, C.struct, 0.95), 2.5 * S);
    for (let x = -60; x < 122; x += 2.6) line(g, P([[x + pull * 0.4, -12.2], [x + 1.2 + pull * 0.4, -13.8]]), alpha(C.bg, 0.75), 1);
    fade(g, fray, () => { disc(g, X(121), Y(-13), 8 * S, alpha(C.power, 0.16)); [[-6, 5], [-4, 6.5], [-2, 4.5], [0.5, 6.8], [2.5, 5], [-5, -4.6], [-1.5, -5.4]].forEach(([d, h], i) => line(g, P([[121 + d, -13], [121 + d + (i % 2 ? 1.4 : -1.2), -13 + h * 0.6], [121 + d + (i % 2 ? 3.4 : -3.2), -13 + h]]), C.power, max(1.4, 0.7 * S))); });
    const mirror = (k, y, c) => fade(g, k, () => { line(g, P([[177, y + 4.4], [158, y + 3]]), c, 1.6 * S); at(X(154), Y(y), 0.75, () => { g.beginPath(); g.ellipse(0, 0, 6 * S, 2.3 * S, 0, 0, 7); g.fillStyle = mix(C.ctrl, C.ink, 0.6); g.fill(); g.strokeStyle = c; g.lineWidth = 0.9 * S; g.stroke(); }, g); }); mirror(mir, -6, C.accent); mirror(seg(p, 0.893, 0.91), 24, C.hyd);
    // ---- the skin cut open, its thicker edge and the anchor nuts; the light from below
    const beam = max(win(p, 0.0, 0.02, 0.09, 0.12), win(p, 0.155, 0.18, 0.28, 0.295), win(p, 0.45, 0.46, 0.49, 0.5), win(p, 0.845, 0.86, 0.915, 0.93)), up = open > 0.8, ty = up ? 14 : 29; fade(g, beam, () => { const h = up ? -46 : 5, w = up ? 34 : 24; poly(g, P([[97, ty - 5], [103, ty - 5], [100 + w, h], [100 - w, h]]), alpha(C.caution, up ? 0.2 : 0.24)); at(X(100), Y(ty), 0, () => { box(g, -3 * S, -5 * S, 6 * S, 4 * S, 2, C.caution); box(g, -2 * S, -1 * S, 4 * S, 11 * S, 2, metal, C.ink, 1.2); }, g); });
    for (const [a, b] of [[-200, 64], [136, 400]]) { box(g, X(a), Y(0), (b - a) * S, 3 * S, 0, metal, C.ink, 1.3); const i = a < 0 ? 48 : 136; box(g, X(i), Y(-2.4), 16 * S, 2.4 * S, 0, mix(C.panel, C.struct, 0.5), C.ink, 1.1); poly(g, P([[i + 5.2, -2.4], [i + 6.4, -7], [i + 9.6, -7], [i + 10.8, -2.4]]), metal, C.ink, 1.1); }
    // ---- the plate and its two screws: they come down together, turn home, or stay out
    const dy = open * 21, sag = loose * 6.5 * (1 - open), ang = Math.atan2(sag, 84), sc = (x, out, len, c, turn) => { const y0 = 5 + out; const f = c === C.struct ? metal : mix(C.panel, c, 0.75); box(g, X(x - 1.5), Y(y0 - len), 3 * S, len * S, 0, f, C.ink, 1.1); for (let k = 1.5; k < len - 1; k += 1.7) line(g, P([[x - 1.5, y0 - k], [x + 1.5, y0 - k - 0.8]]), alpha(C.ink, 0.6), 1); poly(g, P([[x - 4, y0], [x + 4, y0], [x + 3, y0 + 2.8], [x - 3, y0 + 2.8]]), f, C.ink, 1.3);
      if (turn) at(X(x), Y(y0 + 3), 0, () => { box(g, -0.9 * S, 0, 1.8 * S, 13 * S, 0, metal, C.ink, 1); box(g, -2.6 * S, 12 * S, 5.2 * S, 13 * S, 3, mix(C.panel, C.ctrl, 0.8), C.ink, 1.2); line(g, [[2 * sin(turn) * S, 14 * S], [2 * sin(turn) * S, 23 * S]], C.ink, 1.3); }, g); };
    const drv = (a, b) => (p > a && p < b ? 0.01 + segLin(p, a, b) * 26 : 0), turn = (d, e) => max(...[0.11, 0.345, 0.515, 0.636, 0.945].map((t) => drv(t + d, t + e)));
    sc(58, dy + open * 9, long ? 19.5 : 9.5, long ? C.power : C.struct, turn(0, 0.012)); sc(142, dy + open * 9 + sag, 9.5, sag > 1 ? C.power : C.struct, turn(0.012, 0.024));
    at(X(58), Y(3 + dy), ang, () => box(g, -6 * S, 0.1 * S, 96 * S, 2.1 * S, 1, mix(C.panel, C.accent, 0.55), C.accent, 1.4), g); if (sag > 3) poly(g, P([[136, 3.3], [148, 3.3], [148, 4 + sag], [136, 3.2 + sag * 0.9]]), alpha(C.power, 0.35));
    // from outside: what is above the skin is dark
    if (dim) { g.fillStyle = alpha(C.bg, 0.8 * dim); g.fillRect(0, 0, W, Y(-0.4)); }
    // the item on the card: signed or not
    const sg = seg(p, 0.97, 0.98) + [[0.137, 0.152], [0.2, 0.283], [0.392, 0.424], [0.541, 0.556], [0.664, 0.835]].reduce((a, [b, c]) => a + win(p, b, b + 0.008, c, c + 0.008), 0); doc(g, X(24), Y(13), 21 * S, 25 * S, C, { lines: 4, w: 1 }); if (sg) fade(g, sg, () => tick(g, X(40), Y(33), 4.4 * S, C, p > 0.15 && p < 0.96 ? C.muted : C.hyd));
    const ring = win(p, 0.362, 0.367, 0.415, 0.43); fade(g, ring, () => { const j = sin(p * 900) * 1.2; box(g, X(158) + j, Y(15), 11 * S, 19 * S, 4, C.panel, C.accent, 2); box(g, X(159.6) + j, Y(17.5), 7.8 * S, 12.5 * S, 1, alpha(C.accent, 0.5)); radio(g, X(171) + j, Y(24), 13 * S, p * 40, C.accent); });
    // ---- the twelve, in the book's order
    const n = min(W - 12, 460 * max(1, z * 0.8)) / 12, x0 = W / 2 + (rtl ? 1 : -1) * n * 5.5, on = [win(p, 0.165, 0.18, 0.28, 0.295), win(p, 0.367, 0.38, 0.42, 0.434), win(p, 0.475, 0.49, 0.552, 0.565), win(p, 0.59, 0.605, 0.69, 0.7)], done = [0.87, 0.94, 0.888, 0.905].map((t) => seg(p, t, t + 0.012)), h = min(24, top * 0.72);
    for (let i = 1; i <= 12; i++) { const x = x0 + (rtl ? -1 : 1) * n * (i - 1), k = LIT.indexOf(i), v = k < 0 ? 0 : max(on[k], all ? 1 : 0), c = k >= 0 && done[k] > 0.5 ? C.hyd : C.accent; box(g, x - n / 2 + 1.5, 5, n - 3, h, 5, v > 0.05 ? mix(C.panel, c, v) : C.panel, v > 0.05 ? c : C.line, 1.4); label(g, String(i), x, 5 + h / 2 + 0.5, { s: 12.5, w: 700, mono: true, c: v > 0.5 ? C.bg : C.muted }); } T.keep([0, 0, W, h + 8]);
    // ---- names
    const tag = (t, x, y, o) => T(t, X(x), Y(y), o); if (p > 0.045 && p < 0.088) { tag("كابل الجنيح", 58, -15, { at: "t", d: 5 }); tag("البكرة", 128, -26, { at: "r", d: 14 * S }); tag("الغطاء", 100, 5 + dy, { at: "b", d: 5, c: C.accent }); }
    if (p > 0.2 && p < 0.283) tag("بلا فتح", 100, 8, { at: "b", d: 2, c: C.caution }); const see = !dim, F = { c: C.accent, s: T.fs + 0.5, w: 700 };
    if (see) { if ((p > 0.18 && p < 0.283) || (all && p < 0.862)) tag("التراخي", 118, -21, { at: "l", d: 6, ...F }); if ((p > 0.375 && p < 0.424) || (all && p < 0.83)) tag("التشتت", 142, 14 + sag, { at: "b", d: 6, ...F }); if ((p > 0.49 && p < 0.552) || (all && p < 0.88)) tag("الإرهاق", 165, -12, { at: "t", d: 2, ...F }); if (long && p > 0.605 && p < 0.84) tag("نقص الموارد", 58, all ? -27 : -17, { at: "t", d: 5, ...F }); }
    if (dim > 0.6) { tag("من الخارج", 98, 23, { at: "c" }); disc(g, X(145), Y(8), 12 * S, null, C.power, 2.5); }
    if (p > 0.975) tick(g, X(100), Y(20), 7 * S, C);
  },
};
