// E231: one tie on a wire bundle (AF Figure 9-150): the cord goes round twice and both ends pass under its own slanting part (clove hitch); pulled, it gathers the wires; two half knots of opposite hand lock it (square knot).
// Lengths in units of the bundle's half height R; y down. The layers are the real ones: what lies under is drawn first.
import { cl, seg, lerp, alpha, mix, z1, tags, line, disc, path, curve } from "../draw.js";
export default {
  id: "clove_hitch", kind: "diagram", dur: 24,
  labels: { "اللفة الأولى": "First turn", "اللفة الثانية": "Second turn", "الخيط المائل": "Slanting cord", "تحت المائل": "Under the slanting cord", "عقدة الوتد": "Clove hitch", "نصف عقدة": "Half knot", "العقدة المربعة": "Square knot", "خلف الحزمة": "Behind the bundle" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), tight = seg(p, 0.555, 0.635), zoom = lerp(1, 1.62, seg(p, 0.655, 0.71)), R = Math.min(W * 0.19, H * 0.195) * zoom, X = W / 2, Y = H * 0.5, D = lerp(0.92, 0.44, tight), w = R * 0.145, A = C.sys, B = C.accent;
    const P = ([x, y]) => [X + x * R, Y + y * R], way = (q) => path(curve(q.map(P), 10));
    // the wires: loose at first, gathered at the tie
    const pin = (x) => 1.1 - 0.05 * tight - 0.13 * tight * Math.exp(-(((x - X) / (0.95 * R)) ** 2)) + 0.05 * (1 - tight) * Math.sin(x / (26 * z)), tubes = [-0.78, 0.78, -0.42, 0.42, 0], n = 44;
    // the back halves of the two turns show above and under the bundle, and as a shadow through it
    const c0 = way([[-0.05, 1.95], [-0.08 * D, 1.15], [-0.42 * D, 0], [-0.95 * D, -1.05]]), c1 = way([[-0.95 * D, -1.05], [-0.9 * D, -1.13], [-0.62 * D, 0], [-1.05 * D, 1.13], [-1.12 * D, 1.05]]), c2 = way([[-1.12 * D, 1.05], [-0.72 * D, 0.66], [0, 0], [0.72 * D, -0.66], [1.12 * D, -1.05]]), c3 = way([[1.12 * D, -1.05], [1.05 * D, -1.13], [0.62 * D, 0], [0.9 * D, 1.13], [0.95 * D, 1.05]]), c4 = way([[0.95 * D, 1.05], [0.42 * D, 0], [0.08 * D, -1.15], [0.05, -1.95]]);
    const s0 = seg(p, 0, 0.05), s1 = seg(p, 0.05, 0.15), s2 = seg(p, 0.19, 0.27), s3 = seg(p, 0.27, 0.36), s4 = seg(p, 0.39, 0.51), knot = p > 0.665;
    const cord = (q, c, a = 1) => { if (q.length < 2) return; line(g, q, C.bg, w * 1.42, { cap: "butt" }); line(g, q, mix(c, C.bg, 0.12), w); line(g, q, alpha(C.ink, 0.4 * a), w * 0.25); }, end = (q, c) => { const e = q[q.length - 1]; if (e) { disc(g, e[0], e[1], w * 0.62, C.ink, C.bg, 1.5); } };
    if (s1 > 0) cord(c1.part(0, s1), A); if (s3 > 0) cord(c3.part(0, s3), B);
    tubes.forEach((t, i) => { const q = []; for (let k = 0; k <= n; k++) { const x = -20 + ((W + 40) * k) / n; q.push([x, Y + t * pin(x + i * 23 * (1 - tight)) * R]); } line(g, q, C.bg, R * 0.52, { cap: "butt" }); line(g, q, mix(C.struct, C.bg, i < 2 ? 0.45 : i < 4 ? 0.3 : 0.15), R * 0.46, { cap: "butt" }); line(g, q.map(([a, b]) => [a, b - R * 0.08]), alpha(C.ink, 0.2), R * 0.1, { cap: "butt" }); });
    for (const [c, s, k] of [[c1, s1, A], [c3, s3, B]]) if (s > 0.02) line(g, c.part(0, s), alpha(k, 0.55), 2 * z, { dash: [5 * z, 5 * z] });
    // the front, the under strands first
    const cut = lerp(0, 0.42, seg(p, 0.665, 0.7)); cord(c0.part(knot ? cut : 0, s0), A); if (s4 > 0) cord(c4.part(0, knot ? 1 - cut : s4), B); cord(c2.part(0, s2), B);
    if (s2 > 0 && s2 < 1) end(c2.part(0, s2), B); else if (s0 < 1) end(c0.part(0, s0), A); if (s4 > 0 && s4 < 0.3 || s4 > 0.52 && !knot) end(c4.part(0, s4), B);
    if (knot) {
      // the square knot, lying flat: each cord is a bight round the other one's two legs. In both half knots the first cord passes over, under, over
      const k = lerp(1, 0.86, seg(p, 0.94, 0.985)), a = 0.115 * k, c = 0.315 * k, m = 0.17 * k, h = 0.36 * k, from = [c0.part(cut, 1)[0], c4.part(0, 1 - cut).pop()].map(([x, y]) => [(x - X) / R, (y - Y) / R]), half = (s) => { const f = from[s > 0 ? 0 : 1]; return [f, [(f[0] - a) / 2, s * 0.56], [-a, s * h * 0.95], [-a, s * m], [-c * 0.62, 0], [-c, -s * m], [-c * 0.8, -s * h * 0.92], [0, -s * h * 1.08], [c * 0.8, -s * h * 0.92], [c, -s * m], [c * 0.62, 0], [a, s * m], [a, s * h * 0.95], [a * 1.4, s * 0.62], [a * 2.6, s * 1.35]]; };
      const u = 0.5 * seg(p, 0.7, 0.8) + 0.5 * seg(p, 0.835, 0.925) - 0.115 * seg(p, 0.955, 0.99), ka = way(half(1)), kb = way(half(-1)), qa = ka.part(0, u), qb = kb.part(0, u);
      for (const [q, c] of [[qb, B], [qa, A]]) if (q[0]) { disc(g, ...q[0], w * 0.71, C.bg); disc(g, ...q[0], w * 0.5, mix(c, C.bg, 0.12)); cord(q, c); } const e = curve(half(-1), 10), len = (i) => e.slice(1, i + 1).reduce((v, q, j) => v + Math.hypot(q[0] - e[j][0], q[1] - e[j][1]), 0), L = len(e.length); for (const [i, j] of [[31, 49], [91, 109]]) { const f = len(i) / L; if (u > f) cord(kb.part(f, Math.min(len(j) / L, u)), B); }
      end(qa, A); end(qb, B);
    }
    T.keep([0, Y - R * 0.98, W, 1.96 * R]); const up = Y - R * 1.12, dn = Y + R * 1.12;
    if (p < 0.19 && s1 > 0.3) T("اللفة الأولى", X - 0.95 * R, up, { at: "t", d: 12 * z, c: A }); if (p < 0.36 && s1 > 0.6 && s2 < 0.1) T("خلف الحزمة", X - 1.1 * R, dn, { at: "b", d: 14 * z, c: C.muted });
    if (p > 0.19 && p < 0.39 && s2 > 0.4) { T("الخيط المائل", X - 1.35 * R, dn, { at: "b", d: 12 * z, c: B }); if (s3 > 0.3) T("اللفة الثانية", X + 1.1 * R, up, { at: "t", d: 12 * z, c: B }); }
    if (p > 0.39 && p < 0.54 && s4 > 0.45) T("تحت المائل", X + 1.35 * R, up, { at: "t", d: 12 * z, c: B }); if (p > 0.56 && p < 0.665) T("عقدة الوتد", X + 1.2 * R, up, { at: "t", d: 12 * z, c: C.ink, w: 700 });
    if (p > 0.76 && p < 0.83) T("نصف عقدة", X, up, { at: "t", d: 12 * z, c: C.ink, w: 700 }); if (p > 0.92) T("العقدة المربعة", X, up, { at: "t", d: 14 * z, c: C.hyd, w: 700 });
  },
};
