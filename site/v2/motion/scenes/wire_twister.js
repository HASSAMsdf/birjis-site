// E121: safety-wire pliers at work between two drilled bolt heads seen from above: grip and lock, pull the knob (the tool spins, the twist grows), the second head and the pigtail,
// cut and bend, and why neither bolt can loosen. The wire leaves the top of the first head and meets the bottom of the second, so it pulls both clockwise. Unit r: the radius of a head.
import { seg, segLin, lerp, alpha, mix, tags, line, arrow, disc, poly, fade, label, at, curve, path, nut, box, hand, D2R, PI2 } from "../draw.js";
const P = (x, y, r, d) => [x + r * Math.cos(d * D2R), y + r * Math.sin(d * D2R)];
export default {
  id: "wire_twister", kind: "diagram", dur: 24,
  labels: { "الفكان": "Jaws", "الجلبة تقفل": "Sleeve locks", "اسحب المقبض": "Pull the knob", "جدل منتظم": "Even twist", "الرأس الثاني": "Second head", "الذيل": "Pigtail", "قص": "Cut", "القصاصة": "Clipping", "يحاول أن يرتخي": "Tries to loosen", "السلك يمنعه": "The wire stops it" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const zm = seg(p, 0.455, 0.49), r = lerp(Math.min(W / 13.2, H / 7.4), Math.min(W / 10.4, H / 6.6), zm), x0 = (W - lerp(13.2, 10.4, zm) * r) / 2, cy = H * lerp(0.5, 0.57, zm), A = [x0 + 1.7 * r, cy], B = [x0 + 6.3 * r, cy], T = tags(g, W, H, C, env), st = mix(C.panel, C.struct, 0.72), ed = mix(C.panel, C.ink, 0.8), w1 = mix(C.sys, C.ink, 0.25), w2 = C.sys, lw = Math.max(2.4, r * 0.12), am = C.accent;
    const j = 0.045 * Math.sin(segLin(p, 0.86, 1) * PI2 * 3) * (p > 0.86 ? 1 : 0);   // the first bolt's try to turn back
    const lock = seg(p, 0.1, 0.16), pull = p < 0.2 ? 0 : p < 0.46 ? (1 - Math.cos(segLin(p, 0.215, 0.4) * PI2 * 2)) / 2 : 0, tw = segLin(p, 0.215, 0.4), two = seg(p, 0.47, 0.54), pig = seg(p, 0.55, 0.62), cutt = seg(p, 0.67, 0.73), bend = seg(p, 0.76, 0.82), tool = 1 - seg(p, 0.425, 0.455);
    // the part under the bolts, and the two heads with their drilled holes
    box(g, x0 + 0.3 * r, cy - 1.75 * r, 7.5 * r, 3.5 * r, 10, mix(C.bg, C.panel, 0.8), C.line, 1.5);
    const exA = P(...A, 0.92 * r, -40), inA = P(...A, 0.92 * r, 140), inB = P(...B, 0.92 * r, 140), exB = P(...B, 0.92 * r, -40);
    for (const [q, a] of [[A, j], [B, 0]]) { nut(g, q[0], q[1], r, 0.35 + a, C, C.struct); disc(g, q[0], q[1], r * 0.5, st, alpha(C.ink, 0.5), 1.2); }
    for (const [a, b] of [[inA, exA], [inB, exB]]) line(g, [a, b], alpha(C.ink, 0.45), 1.2, { dash: [3, 4] });
    const loop = (q, a, b) => { const o = []; for (let i = 0; i <= 14; i++) o.push(P(...q, r * 1.02, lerp(a, b, i / 14))); return o; };
    line(g, loop(A, 140, 320), w2, lw);
    // the pair of ends from the first head to e: n half turns so far, both drawn as waves about the straight line
    const pair = (s, e, n, c1 = w1, c2 = w2, m = 1) => { const L = Math.hypot(e[0] - s[0], e[1] - s[1]), a = Math.atan2(e[1] - s[1], e[0] - s[0]), N = 60; for (const k of [1, -1]) { const q = []; for (let i = 0; i <= N; i++) { const u = i / N, y = k * r * 0.15 * m * Math.cos(Math.PI * n * u) * (1 - 0.25 * u); q.push([s[0] + Math.cos(a) * L * u - Math.sin(a) * y, s[1] + Math.sin(a) * L * u + Math.cos(a) * y]); } line(g, q, k > 0 ? c1 : c2, lw); } };
    const tip = [B[0] - 1.35 * r, cy + 0.28 * r], n1 = 11 * tw; pair(exA, two > 0 ? [lerp(tip[0], inB[0], two), lerp(tip[1], inB[1], two)] : tip, n1);
    if (tool > 0) fade(g, tool, () => { const a = Math.atan2(tip[1] - exA[1], tip[0] - exA[0]), spin = pull > 0 || p > 0.21 ? Math.cos(tw * Math.PI * 11) : 1, open = 1 - seg(p, 0.02, 0.08);
      at(tip[0] + r * 1.6 * open, tip[1] + r * 0.2 * open, a, () => { const s = r, h = (y) => y * s * (0.18 + 0.82 * Math.abs(spin)), sg = spin < 0 ? -1 : 1, hc = mix(C.panel, C.ctrl, 0.55);
        const k = 1.9 + 1.0 * pull; line(g, [[2.6 * s, 0], [(5.1 + k) * s, 0]], ed, s * 0.13); for (let i = 0; i < 16; i++) { const X = 3.1 + i * 0.27; if (X < 5.0 + k) line(g, [[X * s, -0.13 * s], [(X + 0.14) * s, 0.13 * s]], ed, 1.4); }
        for (const y of [-1, 1]) { const q = curve([[1.35, y * 0.28], [2.2, y * 0.86], [3.7, y * 0.98], [5.2, y * 0.8], [6.0, y * 0.42]].map(([X, Y]) => [X * s, h(Y)]), 5); line(g, q, y * sg > 0 ? hc : mix(hc, C.bg, 0.3), s * 0.3); }
        for (const y of [-1, 1]) poly(g, [[-0.15, y * 0.03 + y * open * 0.3], [0.1, y * 0.24 + y * open * 0.3], [1.2, y * 0.55], [1.75, y * 0.42], [1.75, 0], [1.1, 0]].map(([X, Y]) => [X * s, h(Y)]), st, ed, 1.5); disc(g, 1.4 * s, 0, s * 0.17, ed);
        const X = (3.0 + 0.95 * lock) * s; box(g, X, -0.26 * s, 1.15 * s, 0.52 * s, 4, p > 0.09 && p < 0.2 ? am : st, ed, 1.4); disc(g, (5.2 + k) * s, 0, s * 0.33, p > 0.2 ? am : st, ed, 1.6); }, g);
      const K = (x, y = 0) => [tip[0] + (x * Math.cos(a) - y * Math.sin(a)) * r, tip[1] + (x * Math.sin(a) + y * Math.cos(a)) * r];
      if (p < 0.2) { const q = K(3.0 + 0.95 * lock + 0.55, -0.9); if (p > 0.09) T("الجلبة تقفل", q[0], q[1] - r * 0.35, { at: "t", d: 6, c: am }); else { const e = K(0.9, -0.6); T("الفكان", e[0], e[1], { at: "t", d: r * 0.75 }); } }
      else { const q = K(6.0, -1.2), e = K(7.9, -1.2); arrow(g, q[0], q[1], e[0], e[1], am, 3.4, 10); T("اسحب المقبض", (q[0] + e[0]) / 2, q[1], { at: "t", d: 6, c: am }); const f = K(3.4), R = 1.45 * r; const c = []; for (let i = 0; i <= 14; i++) { const t = lerp(-1.9, 1.5, i / 14); c.push([f[0] + 0.42 * r * Math.cos(t), f[1] + R * Math.sin(t)]); } line(g, c, C.ctrl, 2.6); arrow(g, ...c[12], ...c[14], C.ctrl, 2.6, 9); } });
    if (p > 0.24 && p < 0.47) T("جدل منتظم", (exA[0] + tip[0]) / 2, cy - 1.75 * r, { at: "t", d: 7, c: C.sys });
    // the second head and the pigtail
    if (two > 0) { line(g, [inB, [lerp(inB[0], exB[0], two), lerp(inB[1], exB[1], two)]], alpha(w1, 0.55), lw); const q = loop(B, 140, -40), m = path(q); line(g, m.part(0, two), w2, lw); }
    if (two > 0.9) { const L = 1.7, bent = bend * 100, d0 = -40, e1 = P(...exB, L * r, d0 + bent), far = P(...exB, (L + 1.9) * r, d0);
      if (cutt < 0.98) { const c = P(...exB, L * r, d0); pair(exB, c, 5 * pig, w1, w2); if (p > 0.665) hand(g, far[0], far[1], r * 0.9, C); line(g, [[c[0] - 2, c[1] - 2], far], w1, lw); line(g, [[c[0] + 2, c[1] + 2], [far[0] + 5, far[1] + 6]], w2, lw); }
      else { pair(exB, e1, 5, w1, w2); if (p < 0.84) fade(g, 1 - seg(p, 0.8, 0.835), () => { const c = P(...exB, (L + 0.35) * r, d0), k = seg(p, 0.73, 0.79); const o = [k * r * 0.3, -k * r * 0.25]; line(g, [[c[0] + o[0], c[1] + o[1]], [far[0] + o[0], far[1] + o[1]]], w1, lw); line(g, [[c[0] + 4 + o[0], c[1] + 4 + o[1]], [far[0] + 5 + o[0], far[1] + 6 + o[1]]], w2, lw); hand(g, far[0] + o[0], far[1] + o[1], r * 0.9, C); T("القصاصة", far[0] + o[0] - r * 0.6, far[1] + o[1], { at: "ltb", d: 8 }); }); }
      if (p > 0.645 && p < 0.77) fade(g, segLin(p, 0.645, 0.665) * (1 - segLin(p, 0.745, 0.765)), () => { const c = P(...exB, L * r, d0), o = 1 - cutt; at(c[0], c[1], (d0 + 112) * D2R, () => { for (const y of [-1, 1]) at(0.42 * r, 0, y * 0.38 * o, () => { poly(g, [[-1.15 * r, 0], [-0.7 * r, y * 0.42 * r], [0.1 * r, y * 0.4 * r], [0.25 * r, 0]], st, ed, 1.5); line(g, curve([[0.1 * r, -y * 0.15 * r], [1.2 * r, -y * 0.62 * r], [2.9 * r, -y * 0.5 * r]], 6), mix(C.panel, C.ctrl, 0.55), r * 0.28); }, g); disc(g, 0.42 * r, 0, r * 0.15, ed); }, g); T("قص", c[0], c[1], { at: "l", d: r * 0.8, c: am }); });
      if (p > 0.57 && p < 0.645) T("الذيل", ...P(...exB, L * 0.5 * r, d0), { at: "lt", d: 14, c: am }); if (p < 0.66) T("الرأس الثاني", B[0], B[1] + 1.75 * r, { at: "b", d: 7 }); if (bend > 0.7 && p < 0.845) T("الذيل", e1[0], e1[1], { at: "rb", d: 8, c: am }); }
    // it tries to loosen
    if (p > 0.84) fade(g, seg(p, 0.845, 0.875), () => { const arc = (q, a, b, c, R) => { const o = []; for (let i = 0; i <= 12; i++) o.push(P(...q, R * r, lerp(a, b, i / 12))); line(g, o, c, 3.4); arrow(g, ...o[10], ...o[12], c, 3.4, 10); }; arc(A, 250, 165, C.power, 1.42); arc(B, 205, 290, C.hyd, 1.42); pair(exA, inB, 11, am, am);
      T("يحاول أن يرتخي", A[0] + r * 0.4, A[1] - 1.75 * r, { at: "t", d: 7, c: C.power }); T("السلك يمنعه", (exA[0] + inB[0]) / 2, cy + 1.75 * r, { at: "b", d: 7, c: am }); });
  },
};
