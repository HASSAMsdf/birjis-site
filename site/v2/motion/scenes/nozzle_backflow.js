// E078: one injection nozzle cut open. Fuel is measured by the calibrated restrictor, air joins it through the bleed holes; dirt on the inlet side starves the cylinder; the nozzle is
// soaked, then clean air is blown through it against the normal flow, so the dirt goes out the way it came in.
import { seg, lerp, alpha, mix, split, fit, z1, tags, path, line, poly, disc, box, bar, arrow, cross, fade } from "../draw.js";
const DIRT = [[37.6, -1.7, 1.5], [39.2, 1.5, 1.3], [38.4, 0.1, 1.1], [36.2, 1.2, 0.9], [40, -0.7, 0.9]];
export default {
  id: "nozzle_backflow", kind: "diagram", dur: 22,
  labels: { "الفتحة المعايَرة": "Calibrated restrictor", "ثقوب الهواء": "Air holes", "رواسب": "Deposits", "هواء نظيف": "Clean air", "التدفق الطبيعي": "Normal flow", "مذيب": "Solvent", "حرارة العادم": "Exhaust temperature", "لا سلك": "No wire", "رأس الأسطوانة": "Cylinder head", "وقود": "Fuel", "قبل": "Before" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, [A, B] = split(W, H, wide ? 0.7 : 0.62), z = z1(W, H), T = tags(g, W, H, C, env), F = fit(A, 124, wide ? 84 : 72, 6), cy = wide ? 42 : 37, { s } = F, P = (x, y) => F.P(x + 2, y + cy), Q = (a) => a.map((v) => P(...v)), c = C.fuel, k = p * 1500 * z;
    const clog = seg(p, 0.24, 0.4), off = seg(p, 0.47, 0.53) - seg(p, 0.86, 0.92), wet = seg(p, 0.53, 0.58) - seg(p, 0.64, 0.68), blow = seg(p, 0.7, 0.74) - seg(p, 0.83, 0.86), gone = seg(p, 0.72, 0.83), run = 1 - seg(p, 0.45, 0.48) + seg(p, 0.92, 0.95), bad = clog * (1 - gone), wall = mix(C.panel, C.struct, 0.62);
    // the cylinder head with the intake port, and the fuel line with its nut: away while the nozzle is on the bench
    fade(g, 1 - off, () => { for (const d of [-1, 1]) poly(g, Q([[80, d * 8.4], [98, d * 8.4], [98, d * 15], [122, d * 24], [122, d * 32], [80, d * 32]]), mix(C.panel, C.struct, 0.34), C.muted, 1.3); g.fillStyle = mix(C.bg, C.sys, 0.13); poly(g, Q([[97, -8], [122, -23], [122, 23], [97, 8]]), mix(C.bg, C.sys, 0.13)); line(g, Q([[-2, 0], [20, 0]]), C.muted, 8.4 * s, { cap: "butt" }); line(g, Q([[-2, 0], [24, 0]]), mix(C.bg, c, 0.35), 5.4 * s, { cap: "butt" }); box(g, ...P(12, -11), 13 * s, 22 * s, 3, mix(C.panel, C.struct, 0.8), C.ink, 1.3); line(g, Q([[12, 0], [25, 0]]), mix(C.bg, c, 0.35), 5.4 * s, { cap: "butt" }); });
    if (wet > 0.02) { const h = 29.4 * wet; g.fillStyle = alpha(C.sys, 0.3); g.fillRect(...P(6, 17 - h), 104 * s, h * s); line(g, Q([[6, 17 - h], [110, 17 - h]]), C.sys, 2); line(g, Q([[6, -15], [6, 17], [110, 17], [110, -15]]), C.muted, 2.4); }
    // the body: inlet bore, restrictor, air chamber with its holes and their screen, the thread and the outlet
    for (const d of [-1, 1]) { poly(g, Q([[20, d * 3], [34, d * 3], [42, d * 1], [47, d * 1], [50, d * 4.6], [84, d * 4.6], [90, d * 2.6], [97, d * 2.6], [97, d * 8], [76, d * 8], [76, d * 10.4], [66, d * 10.4], [66, d * 8.6], [30, d * 8.6], [30, d * 7], [20, d * 7]]), wall, C.ink, 1.4); for (let i = 0; i < 7; i++) line(g, Q([[78 + i * 2.6, d * 8], [79.6 + i * 2.6, d * 9.2]]), C.ink, 1.1); for (const x of [54.5, 60.5]) { g.fillStyle = C.bg; g.fillRect(...P(x - 1, d > 0 ? 4 : -9), 2 * s, 5 * s); } line(g, Q([[51.5, d * 12], [63.5, d * 12]]), C.muted, 2, { dash: [2, 3] }); line(g, Q([[51, d * 9], [51, d * 12]]), C.muted, 1.5); line(g, Q([[64, d * 9], [64, d * 12]]), C.muted, 1.5); }
    // flows: fuel to the right, air in through the holes, the spray; then the cleaning air to the left
    const flow = (pts, a, col, w, gap, back) => { if (a < 0.03) return; const q = path(Q(pts)), n = Math.max(1, Math.round(q.len / (gap * z))); for (let i = 0; i < n; i++) { let u = (i / n + k / q.len) % 1; if (back) u = 1 - u; const v = q.at(u); disc(g, v.x, v.y, w * z, alpha(col, a)); } }, drop = mix(c, C.ink, 0.35), f = run * (1 - 0.72 * bad);
    for (const y of [-1.5, 0, 1.5]) flow([[-2, y], [33, y], [bad > 0.5 ? 35.5 : 41, y * 0.5], [41, 0]], run * (y ? 1 - 0.75 * bad : 1), drop, 2.1, 17); flow([[41, 0], [48, 0], [58, 0], [96, 0]], f, drop, 2.2 - 0.7 * bad, 13 + 12 * bad);
    for (const d of [-1, 1]) for (const x of [54.5, 60.5]) flow([[x, d * 20], [x, d * 5], [x + 9, d * 2.6], [95, d * 1.4]], run * 0.9, C.sys, 1.5, 15);
    const sp = 0.42 * (1 - 0.6 * bad); for (let j = -4; j <= 4; j++) { const a = j / 4 * sp, L = 25 * (1 - 0.35 * bad); for (let i = 0; i < 4; i++) { const t = (k / 60 / z + i / 4 + (j & 1) * 0.13) % 1; if (run > 0.03 && (j % 2 === 0 || bad < 0.6)) disc(g, ...P(97 + Math.cos(a) * L * t, Math.sin(a) * L * t), (2 - 0.7 * t) * z, alpha(drop, run * (1 - t * 0.75) * (1 - 0.35 * bad))); } }
    for (const y of [-1.4, 0, 1.4]) flow([[-2, y * 1.6], [34, y], [44, y * 0.4], [52, y], [120, y * 1.2]], blow, C.hyd, 2, 15, true); if (blow > 0.1) arrow(g, ...P(120, 14.5), ...P(102, 14.5), alpha(C.hyd, blow), 4 * z, 13 * z);
    for (const [x, y, r] of DIRT) { const u = clog, x0 = lerp(4, x, u), X = lerp(x0, -12 - y, gone); if (clog > 0.02 && gone < 0.98) disc(g, ...P(X, y * (0.4 + 0.6 * u)), r * s, C.accent, mix(C.accent, C.bg, 0.5), 1); }
    // the exhaust temperature of the four cylinders
    const bw = Math.min(B[2] / (wide ? 7.6 : 7), 34 * z), bh = B[3] * (wide ? 0.42 : 0.5), sp0 = wide ? 1.15 : 1.45, bx = B[0] + B[2] / 2 - (wide ? 20 : 0), by = B[1] + B[3] * (wide ? 0.27 : 0.2), hot = 0.3 * bad * run; fade(g, 0.7 + 0.3 * run, () => { for (let i = 0; i < 4; i++) { const x = bx + (i - 1.5) * bw * sp0, h = i === 2 ? hot : 0; bar(g, x - bw / 2, by, bw, bh, run * 0.56 + h, C, { up: true, c: h > 0.12 ? C.power : C.hyd }); T(String(i + 1), x, by + bh, { raw: true, at: "b", d: 3, mono: true, c: h > 0.12 ? C.power : C.muted });
        if (p > 0.43) { const Y = by + bh * (i === 2 ? 0.14 : 0.44); line(g, [[x - bw * 0.62, Y], [x + bw * 0.62, Y]], C.accent, 2.4 * z); } }   // what was written down before the work
      if (p > 0.47) T("قبل", bx + bw * (1.5 * sp0 + 0.62), by + bh * 0.44, { at: "r", d: 2, c: C.accent }); T("حرارة العادم", bx, by, { at: "t", d: 5, c: hot > 0.12 ? C.power : C.muted }); });
    // names
    T.keep([...P(22, -10.5), 76 * s, 21 * s]); const lo = (t, x, y, c1, o = {}) => T(t, ...P(x, y), { lead: true, d: 8 * z, c: c1, ...o });
    if (p < 0.23) { lo("الفتحة المعايَرة", 44.5, 8.6, C.accent, { at: "bB" }); lo("ثقوب الهواء", 57.5, -12.6, C.sys, { at: "tT" }); T("وقود", ...P(5, -5), { at: "t", d: 2, c }); T("رأس الأسطوانة", ...P(101, 27), { at: "c", c: C.muted, mw: 40 * s }); }
    else if (bad > 0.4 && p < 0.47) lo("رواسب", 38.5, 8.6, C.accent, { at: "bB" });
    if (wet > 0.5) { T("مذيب", ...P(16, 17), { at: "tb", d: 3, c: C.sys }); line(g, [P(97, -17), P(104, -22), P(112, -20), P(121, -23)], C.struct, 2.6 * z); cross(g, ...P(100, -20), 9 * z, C); T("لا سلك", ...P(100, -21), { at: "l", d: 13 * z, c: C.power }); }
    if (blow > 0.4) { T("هواء نظيف", ...P(110, 16), { at: "bt", d: 4, c: C.hyd }); arrow(g, ...P(20, -15), ...P(42, -15), C.muted, 2.4, 9); T("التدفق الطبيعي", ...P(31, -16), { at: "t", d: 5, c: C.muted }); }
  },
};
