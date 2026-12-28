// E284: one compartment and one temperature, felt by three detectors cut open (AF pp. 17-2 to 17-4): a thermal switch that closes at its limit; a thermocouple, whose open junction must run ahead of the one hidden between insulators;
// and a continuous loop, a tube with a wire in a core that conducts where it is hot. Slow overheating, then a sudden fire, then a fire in a far corner. Last the 172S, which has none of them. No scale, no numbers.
import { cl, seg, lerp, fit, tags, box, disc, poly, line, pipe, lamp, side, bar, axes, alpha, mix, curve, PI2 } from "../draw.js";
const NAMES = { "المفتاح الحراري": "Thermal switch", "المزدوج الحراري": "Thermocouple", "الحلقة المستمرة": "Continuous loop", "الوصلة الساخنة": "Hot junction", "الوصلة المرجعية": "Reference junction", "الحد": "Limit", "الحرارة": "Temperature", "ركن بعيد": "Far corner", "رائحة ودخان": "Smell and smoke", "مؤشرات المحرك": "Engine indications", "سيسنا 172S": "Cessna 172S", "حرارة الرؤوس": "Head temperature", "حرارة الزيت": "Oil temperature" }, K = Object.keys(NAMES);
const LIM = 0.68, key = (Q) => (p) => { let i = 1; while (i < Q.length - 1 && p > Q[i][0]) i++; const [a, u] = Q[i - 1], [b, v] = Q[i]; return lerp(u, v, cl((p - a) / (b - a), 0, 1)); };
const heat = key([[0.02, 0.08], [0.13, 0.38], [0.19, 0.38], [0.33, 0.84], [0.375, 0.84], [0.45, 0.28], [0.52, 0.28], [0.545, 0.95], [0.575, 0.95], [0.62, 0.28], [1, 0.28]]), far = key([[0.65, 0.28], [0.68, 0.95], [1, 0.95]]);
// the hidden junction follows the open one late
const REF = [heat(0)]; for (let i = 1; i <= 1000; i++) REF.push(REF[i - 1] + (heat(i / 1000) - REF[i - 1]) * 0.031); const ref = (p) => REF[Math.round(cl(p, 0, 1) * 1000)];
export default {
  id: "three_detectors", kind: "diagram", dur: 30, labels: NAMES, facts: [],
  draw(g, W, Hh, p, C, env) {
    const T = tags(g, W, Hh, C, env), wide = W / Hh > 2, A = wide ? [0, 0, W * 0.62, Hh] : [0, 0, W, Hh * 0.64], G = wide ? [A[2], 0, W - A[2], Hh] : [0, A[3], W, Hh - A[3]], U = cl(212 * A[2] / A[3], 344, 520), f = fit(A, U, 212, 4), h = heat(p), r = ref(p), hot = (v) => mix(mix(C.panel, C.struct, 0.35), C.accent, seg(v, 0.3, 0.95)), F = (i, x, y, at, o) => T(K[i], f.X(x), f.Y(y), { at, d: 6, s: 12, ...o }), k = p * 1500, last = p > 0.84;
    const flame = (x, y, s) => { for (const [c, m] of [[C.power, 1], [C.accent, 0.6]]) { const w = Math.sin(p * 420 + m * 3) * 2.5; poly(g, curve([[x - 13 * s * m, y], [x - 9 * s * m, y - 16 * s * m], [x + w, y - 40 * s * m], [x + 9 * s * m, y - 15 * s * m], [x + 13 * s * m, y], [x, y + 5 * s * m], [x - 13 * s * m, y]], 6), alpha(c, 0.9)); } };
    if (last) {
      const q = seg(p, 0.86, 0.96), x = A[0] + A[2] * 0.46, y = A[1] + A[3] * 0.52, L = Math.min(A[2] * 0.8, A[3] * 1.9); for (let i = 0; i < 16 * q; i++) { const u = (i / 16 + p * 7) % 1; disc(g, x - L * (0.3 - 0.75 * u), y - L * (0.03 + 0.13 * u) + Math.sin(i * 2.4) * 6 * u, L * (0.012 + 0.035 * u), alpha(C.muted, 0.6 * (1 - u) * q)); }
      side(g, x, y, L, 0, C, { hi: { cowl_upper: C.power, cowl_lower: C.power }, prop: true }); T(K[10], x + L * 0.12, y + L * 0.2, { at: "c", w: 700 }); T(K[8], x - L * 0.1, y - L * 0.2, { at: "t", d: 4, c: C.accent });
      const w = Math.min(G[2] * 0.7, 420), X = G[0] + (G[2] - w) / 2; for (const i of [0, 1]) { const Y = G[1] + G[3] * (0.44 + i * 0.32), c = i ? C.ctrl : C.accent; bar(g, X, Y, w, 14, 0.42 + [0.46, 0.38][i] * q, C, { red: 0.9, c }); T(K[11 + i], X + w / 2, Y, { at: "t", d: 3, c, s: 12 }); } T(K[9], X + w / 2, G[1] + G[3] * 0.2, { at: "t", d: 4, w: 700 }); return;
    }
    const sx = U * 0.15, tx = U * 0.46, lx = U * 0.8, cx = U - 14, on1 = h >= LIM, on2 = h - r > 0.22, d3 = p > 0.65, on3 = on1 || d3 && far(p) > LIM, fire = p > 0.52 && p < 0.585, col = p > 0.5 ? C.power : C.caution, one = [C.power, col, col];   // the switch has one level only, the loop two
    g.save(); g.translate(f.ox, f.oy); g.scale(f.s, f.s); g.fillStyle = alpha(C.accent, 0.26 * seg(h, 0.2, 1)); g.fillRect(0, 48, U, 158);
    // the loop: from its unit right round the compartment, under the other two
    const P = [[lx, 60], [cx, 60], [cx, 178], [12, 178], [12, 158]], seen = (x, y) => Math.max(h, d3 ? far(p) * cl(1.35 - Math.hypot(x - cx, y - 140) / 52, 0, 1) : 0); line(g, P, C.ink, 17); line(g, P, mix(C.panel, C.struct, 0.75), 14);
    for (let j = 1; j < P.length; j++) { const [a, b] = [P[j - 1], P[j]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9), q = (i) => [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]; for (let i = 0; i < n; i++) { const m = q(i + 0.5), v = seen(...m); line(g, [q(i), q(i + 1)], hot(v), 9); if (v > LIM && i % 2) { const u = (p * 160 + i * 0.37) % 1 * 7, vx = b[1] === a[1] ? 0 : 1; for (const e of [-u, u]) disc(g, m[0] + e * vx, m[1] + e * (1 - vx), 1.7, C.ink); } } } line(g, P, C.ink, 2);
    // the thermal switch
    line(g, [[sx - 16, 24], [sx - 16, 92]], C.muted, 3); line(g, [[sx + 16, 24], [sx + 16, 92]], C.muted, 3); box(g, sx - 28, 66, 56, 56, 6, C.bg, C.ink, 2.4); line(g, [[sx - 16, 66], [sx - 16, 104]], C.struct, 5); line(g, [[sx + 16, 66], [sx + 16, 90]], C.struct, 5);
    const gap = 20 * (1 - cl(h / LIM, 0, 1)); line(g, [[sx - 16, 104], [sx + 16, 96 + gap]], hot(h), 6); disc(g, sx + 16, 91, 4, C.ink); disc(g, sx + 15, 97 + gap, 4, C.ink); if (on1) pipe(g, [[sx - 16, 24], [sx - 16, 104], [sx + 16, 97], [sx + 16, 24]], C, C.power, 1, k, { w: 3, gap: 13, r: 2.4, bare: true });
    // the thermocouple: two metals, one junction hidden, one open in its cage; its relay above
    const jy = 142; box(g, tx - 30, 64, 60, 15, 3, mix(C.panel, C.muted, 0.35), C.muted, 1.3); box(g, tx - 30, 91, 60, 15, 3, mix(C.panel, C.muted, 0.35), C.muted, 1.3); line(g, [[tx - 9, 24], [tx - 9, 85], [tx - 13, 112], [tx, jy]], C.sys, 3.4); line(g, [[tx + 9, 24], [tx + 9, 85], [tx + 13, 112], [tx, jy]], C.caution, 3.4); line(g, [[tx - 9, 85], [tx + 9, 85]], C.muted, 2);
    for (let i = 0; i < 7; i++) { const a = Math.PI * i / 6; disc(g, tx + 21 * Math.cos(a), jy - 2 + 15 * Math.sin(a), 1.8, C.muted); } disc(g, tx, 85, 7, hot(r), C.ink, 1.6); disc(g, tx, jy, 7.5, hot(h), C.ink, 1.6); if (on2) pipe(g, [[tx, jy], [tx - 13, 112], [tx - 9, 85], [tx - 9, 24]], C, col, 1, k, { w: 3, gap: 13, r: 2.6, bare: true });
    // the lamps, and the loop's unit
    box(g, lx - 15, 44, 30, 32, 5, C.panel, C.ink, 2); line(g, [[lx, 24], [lx, 44]], C.muted, 3); [[sx, on1], [tx, on2], [lx, on3]].forEach(([x, o], i) => lamp(g, x, 18, 11, one[i], o ? 1 : 0, C));
    if (fire) flame((sx + tx) / 2, 164, 1.25); if (d3) flame(cx - 30, 160, 1.1 * seg(p, 0.65, 0.67)); g.restore(); if (d3) F(7, cx - 44, 150, "l", { c: C.power });
    const nm = (i, x, o) => F(i, x, 190, "b", { d: 2, w: 700, c: o ? one[i] : C.ink, s: 12 }); if (p < 0.16) { nm(0, sx, 0); nm(1, tx, 0); nm(2, lx, 0); } else { if (on1 || p > 0.36) nm(0, sx, on1); if (p > 0.16) nm(1, tx, on2); nm(2, lx, on3); }
    if (p > 0.16 && p < 0.36 || p > 0.5 && p < 0.61) { F(4, tx + 30, 85, "r", { c: C.muted, s: 11 }); F(3, tx + 20, jy - 2, "r", { c: C.accent, s: 11 }); }
    // the temperature in time; dashed, the hidden junction
    const q = axes(g, [G[0] + 14, G[1] + 24, G[2] - 30, G[3] - 34], C, { yn: env.t(K[6]) }), tr = (fn, a, c, o) => { const z = []; for (let u = a; u <= p; u += 0.004) z.push([q.X(u / 0.84), q.Y(fn(u) * 0.92)]); if (z.length > 1) { line(g, z, c, 3, o); disc(g, ...z[z.length - 1], 4.5, c); } };
    line(g, [[q.X(0), q.Y(LIM * 0.92)], [q.X(1), q.Y(LIM * 0.92)]], C.power, 1.8, { dash: [6, 6] }); T(K[5], q.X(1), q.Y(LIM * 0.92), { at: "tl", d: 2, c: C.power, s: 12 }); tr(ref, 0, C.sys, { dash: [4, 5] }); tr(heat, 0, C.accent); if (d3) { tr(far, 0.65, C.power); }
  },
};
