// E225: inside the alternator. The real parts part on their shaft (what turns is lit); then the rotor from the left side (nose to the left): the field current goes in by one brush and ring, round the one winding and out by the other,
// and the iron fingers of its two sides become N and S in turn; then from the front: the fingers pass the standing windings and a needle swings both ways; then three windings, six diodes and the loads: at each moment the current leaves the
// highest winding and returns to the lowest; last the field current is cut: the rotor still turns, the battery alone feeds the loads and the diodes let nothing back.
// Seen from the front it turns against the clock. v x B: a north finger passing a slot pushes the current out of the page there, so slot k (10 degrees apart, 6 pole pairs) has cos(60k - 6a): slots 0, 1, 2 are phases A, -C, B. The numbers of fingers and slots are the picture's.
import { cl, seg, lerp, alpha, mix, tags, fade, line, poly, disc, box, arrow, lamp, spring, cell, label, path, z1, PI2 } from "../draw.js";
const { cos, sin, PI, min, max, abs, sqrt, round } = Math, ID = ["pulley", "rotor", "stator", "diodes", "brushes"].map((k) => "alternator_" + k), NM = ["البكرة", "الدوّار", "الثابت", "الدايودات", "الفحمتان"], CU = "#B8652A", R3 = [0, 1, 2];
export default {
  id: "claws_to_dc", kind: "model", dur: 28, three: "aircraft",
  labels: { "البكرة": "Pulley", "الدوّار": "Rotor", "الثابت": "Stator", "الدايودات": "Diodes", "الفحمتان": "Brushes", "حلقتا الانزلاق": "Slip rings", "ملف المجال": "Field winding", "تيار المجال": "Field current", "انقطع التيار": "Current cut", "التيار ينعكس": "Current reverses", "الأحمال": "Loads", "البطارية": "Battery" },
  facts: [],
  view(p, C) {
    const x = seg(p, 0.03, 0.12), o = p > 0.03, B = "alternator_belt";
    return { only: o ? ID : [B], ghost: o ? [B] : [], glow: p > 0.1 ? { [ID[0]]: C.accent, [ID[1]]: C.accent } : {}, move: Object.fromEntries(ID.map((k, i) => [k, [[0.07, 0.015, -0.03, -0.075, -0.11][i] * x, 0, 0]])), cam: { fit: [ID[3]], dir: [-0.7, 0.35, -1], k: lerp(4.8, 3.1, x), fov: 26 } };
  },
  over(g, W, H, p, C, env) {
    const T = tags(g, W, H, C, env), z = z1(W, H), f = seg(p, 0.16, 0.2), K = [C.accent, C.sys, C.hyd], a = (p - 0.4) / 0.17 * PI / 3 + 0.1, on = 1 - seg(p, 0.84, 0.87), ink = C.ink, G = C.muted, N = mix(C.panel, C.ctrl, 0.72 * on), S = mix(C.panel, C.struct, 0.85), dk = mix(C.bg, C.struct, 0.3), wire = mix(C.panel, CU, 0.3 + 0.7 * on);
    if (p > 0.09) fade(g, 1 - 2 * f, () => ID.forEach((k, i) => { const q = env.at(k), d = i % 2; if (q) T(NM[i], q[0], q[1] + (d ? 58 : -58) * z, { at: d ? "b" : "t", d: 4, c: i < 2 ? C.accent : ink }); }));
    if (f <= 0) return; g.fillStyle = alpha(C.bg, f); g.fillRect(0, 0, W, H);
    const dots = (l) => { const w = path(l), m = max(1, round(w.len / 19 / z)); for (let i = 0; i < m; i++) { const q = w.at(((i + p * 26) / m) % 1); disc(g, q.x, q.y, 2.9 * z, ink); } };
    // two whole rings on the shaft, each with its brush, spring and wire
    const rings = (m, y, R) => { const b = 0.3 * R, t = y - 1.12 * R; [m - 0.21 * R, m + 0.21 * R].forEach((x, i) => { box(g, x - 0.12 * R, y - b, 0.24 * R, 2 * b, 2, CU, ink, 1.2); box(g, x - 0.09 * R, y - 2 * b, 0.18 * R, b, 1, C.line, G, 1.4); spring(g, x, y - 2 * b, x, t, 4, 0.06 * R, G, 1.5); if (on > 0.5) { dots(i ? [[x, t], [x, y - b]] : [[x, y - b], [x, t]]); arrow(g, x, t - (i ? 20 : 0) * z, x, t - (i ? 0 : 20) * z, ink, 2.4 * z, 9 * z); } });
      T(on < 0.5 ? "انقطع التيار" : "تيار المجال", m, t - 21 * z, { at: "t", d: 2, c: on < 0.5 ? C.caution : ink, w: 700 }); T("حلقتا الانزلاق", m, y + b, { at: "b", d: 7 * z, c: G }); };
    const u = seg(p, 0.575, 0.625), s2 = seg(p, 0.375, 0.405);
    fade(g, f * (1 - s2), () => {   // from the left side
      const R = min(W / 3.95, H / 2.95), x = W / 2, y = H * 0.55, X = (v) => x + v * R, Y = (t) => y - R * sin(t);
      box(g, X(-1.75), y - 0.11 * R, 3.55 * R, 0.22 * R, 2, dk, G, 1); poly(g, [[-1.72, 0.8], [-1.5, 0.55], [-1.28, 0.8], [-1.28, -0.8], [-1.5, -0.55], [-1.72, -0.8]].map(([u, v]) => [X(u), y + v * R]), dk, G);
      box(g, X(-0.62), y - 0.8 * R, 1.24 * R, 1.6 * R, 3, wire, CU, 1.4); for (let i = 1; i < 9; i++) line(g, [-0.8, 0.8].map((v) => [X(-0.62 + i * 0.138), y + v * R]), alpha(C.bg, 0.45), 1.4);
      for (const s of [-1, 1]) { const c = s < 0 ? N : S; for (let i = -3; i < 5; i++) { const t = a + (i + (s > 0 ? 0.5 : 0)) * PI / 3; if (abs(t) > 1.5) continue; poly(g, [[-0.7, 0.27], [0.55, 0.13], [0.55, -0.13], [-0.7, -0.27]].map(([u, h]) => [X(-u * s), Y(cl(t + h, -1.57, 1.57))]), c, ink); if (abs(t) < 1) label(g, s < 0 ? "N" : "S", X(s * 0.32), Y(t), { s: max(12, 0.2 * R), c: ink }); } box(g, X(s > 0 ? 0.62 : -0.76), y - 0.99 * R, 0.14 * R, 1.98 * R, 2, c, ink, 1.2); }
      rings(X(1.29), y, R); T("ملف المجال", x, y + R, { at: "b", d: 5 * z, c: CU }); });
    fade(g, s2, () => {   // from the front: the ring with its slots, the fingers inside
      const R2 = min(W * 0.23, H * 0.25), R = lerp(min(W * 0.46, H * 0.385), R2, u), x = lerp(W / 2, W * 0.27, u), y = R + 8, q = (r, t) => [x + r * R * cos(t), y - r * R * sin(t)], e = R3.map((k) => cos(6 * a - k * PI2 / 3));
      fade(g, 1 - 2 * u, () => { const r = 0.095 * H, yy = H - r - 4; for (const m of [-1, 1]) line(g, [[x + m * R * 0.3, y + R * 0.9], [x + m * R * 0.3, yy], [x + m * r, yy]], K[0], 3 * z); disc(g, x, yy, r, C.panel, ink, 1.8); const t = e[0] * 0.95; line(g, [[x, yy + r * 0.4], [x + r * 1.15 * sin(t), yy + r * (0.4 - 1.15 * cos(t))]], K[0], 3 * z); T("التيار ينعكس", x + R * 0.32, yy, { at: "r", d: 8 * z, c: K[0] }); });
      for (const [k, c] of [[1, dk], [0.665, C.bg]]) disc(g, x, y, k * R, c, G);
      for (let k = 0; k < 36; k++) { const j = [0, 2, 1][k % 3], l = j ? u : 1, v = l > 0.5 ? cos(k * PI / 3 - 6 * a) * on : 0, c = mix(C.struct, K[j], l), [X, Y] = q(0.76, k * PI / 18), r = 0.056 * R, d = r * 0.55 * v; disc(g, X, Y, r, mix(C.bg, c, 0.28), c, 1.3); if (v > 0.25) disc(g, X, Y, d, ink); else if (v < -0.25) for (const m of [-1, 1]) line(g, [[X + d, Y + m * d], [X - d, Y - m * d]], ink, 1.6); }
      disc(g, x, y, 0.42 * R, wire, CU); for (let i = 0; i < 12; i++) { const t = a + i * PI / 6, m = i % 2, c = m ? S : N, w = (r, d) => q(r, t + d); if (!m) poly(g, [w(0.2, -0.6), w(0.55, -0.13), w(0.55, 0.13), w(0.2, 0.6)], c); poly(g, [w(0.63, -0.2), w(0.64, 0), w(0.63, 0.2), w(0.49, 0.2), w(0.49, -0.2)], c, ink); if (on * R > 100) label(g, m ? "S" : "N", ...w(0.558, 0), { s: 0.105 * R, w: 700, c: ink }); }
      disc(g, x, y, 0.2 * R, N); disc(g, x, y, 0.09 * R, dk);
      fade(g, u * 2.5 - 1.5, () => {   // three windings, six diodes, the loads
        const r = min(W * 0.16, R2 * 0.8), off = on < 0.5, y0 = y + R + 24 * z, y1 = H - 10, ym = (y0 + y1) / 2, X = [-0.62, 0.08, 0.78].map((v) => x + v * R), w = X.map((v) => v - 0.3 * R), XB = W * 0.7, XL = W * 0.88, hi = e.indexOf(max(...e)), lo = e.indexOf(min(...e)), d = min(10 * z, (y1 - y0) * 0.13), h = 18 * z, way = (i) => [[w[i], y + sqrt(R * R - (w[i] - x) ** 2) - 3], [w[i], ym], [X[i], ym]];
        rings(W * 0.76, y + r * 0.45, r); for (const v of [y0, y1]) line(g, [[X[0], v], [XL, v]], G, 3 * z);
        R3.forEach((i) => { const v = X[i], l = way(i); line(g, l, C.bg, 8 * z); line(g, l, K[i], 3 * z); line(g, [[v, y0], [v, y1]], G, 2 * z); for (const [yy, k] of [[(y0 + ym) / 2, hi], [(ym + y1) / 2, lo]]) { const o = !off && k === i, c = o ? K[i] : C.struct, b = d * 0.85; disc(g, v, yy, d * 1.5, mix(C.bg, c, o ? 0.35 : 0), o ? c : C.line, 1.6); poly(g, [[v - b, yy + b], [v + b, yy + b], [v, yy - b]], c); line(g, [[v - b, yy - b], [v + b, yy - b]], c, 2.6 * z); } });
        for (const v of [XB, XL]) line(g, [[v, y0], [v, y1]], G, 2.6 * z);
        if (!off) dots([[XB, y0], [XB, y1]]); dots([...(off ? [[XB, ym], [XB, y0]] : [...way(hi), [X[hi], y0]]), [XL, y0], [XL, ym]]); dots([[XL, ym], [XL, y1], ...(off ? [[XB, y1], [XB, ym]] : [[X[lo], y1], ...way(lo).reverse()])]);
        cell(g, XB - h, ym - h * 0.8, 2 * h, h * 1.8, 0.7, C); lamp(g, XL, ym, 13 * z, C.accent, off ? 0.55 : 1, C);
        T("البطارية", XB, ym + h, { at: "b", d: 3 * z, c: off ? C.caution : ink }); T("الأحمال", XL, ym + h, { at: "b", d: 3 * z }); if (!off) T("الدايودات", X[2] + d * 1.6, (ym + y0) / 2, { at: "r", d: 5 * z });
      });
    });
  },
};
