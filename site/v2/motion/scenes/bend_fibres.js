// E242: what a bend does inside the sheet (FAA-H-8083-31B, ch. 4, p. 4-58 to 4-64; AC 43.13-1B, p. 4-13). A sheet in a bending machine, seen on its edge, with a marked piece: the outer face grows, the inner
// one shrinks, the neutral line keeps its length. A sharper nose stretches the outer face past what the metal takes and it cracks. Then the outer face from the front: the pull goes round the bend, along the
// grains when the bend line crosses them and between them when it runs with them. Unit: the thickness of the sheet. The limit mark is only an idea: no number.
import { seg, lerp, alpha, mix, z1, tags, line, arrow, disc, box, poly, fade } from "../draw.js";
const { sin, cos, PI, min, max } = Math, HP = PI / 2, S0 = 0.1, ML = 1.5;
// a point of the sheet: s along the neutral line, n across (+ to the outer face), bent by th over the length L from s = 0
const pos = (s, n, th, L) => { if (th < 1e-3 || s <= 0) return [s, n]; const r = L / th, f = min(s, L) / r, k = max(0, s - L); return [sin(f) * (r + n) + cos(f) * k, cos(f) * (r + n) - r - sin(f) * k]; };
export default {
  id: "bend_fibres", kind: "diagram", dur: 26,
  labels: { "الوجه الخارجي": "Outer face", "الخط المحايد": "Neutral line", "الوجه الداخلي": "Inner face", "نصف القطر": "Radius", "أنف الآلة": "Machine's nose", "حد المعدن": "Metal's limit", "شق": "Crack", "يقطع الحبيبات": "Across the grain", "يوازي الحبيبات": "Along the grain", "خط الثني": "Bend line" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), wide = W / H > 1.35, last = seg(p, 0.79, 0.83), al = mix(C.panel, C.struct, 0.7), tool = mix(C.panel, C.ink, 0.28), nm = (a, b) => p > a && p < b;
    fade(g, 1 - last, () => {
      const two = p > 0.47, R = two ? 0.6 : 3, L = HP * (R + 0.5), S1 = L + 2.5, th = HP * (two ? 0.58 * seg(p, 0.5, 0.6) + 0.42 * seg(p, 0.66, 0.74) : seg(p, 0.17, 0.34)), vis = two ? seg(p, 0.47, 0.5) : 1 - seg(p, 0.43, 0.47), e = th / L / 2, lim = 0.27, over = seg(e, lim, 0.42);
      const A = wide ? [0, 0, W * 0.56, H] : [0, 0, W, H * 0.68], u = min(A[2] / 11.9, A[3] / 7.9), ox = A[0] + 3.6 * u + (A[2] - 11.9 * u) / 2, oy = A[1] + A[3] - 1.75 * u - (A[3] - 7.9 * u) / 2, P = (x, y) => [ox + x * u, oy + y * u], at = (s, n) => P(...pos(s, n, th, L));
      const run = (n, a, b) => { const q = [], k = Math.ceil((b - a) * 8); for (let i = 0; i <= k; i++) q.push(at(lerp(a, b, i / k), n)); return q; };
      // the machine: bed, nose with its radius, and the leaf that lifts the sheet
      box(g, ...P(-3.4, 0.5), 3.3 * u, 0.95 * u, 3, tool, C.muted, 1.2);
      fade(g, vis, () => {
        const ns = []; for (let i = 0; i <= 14; i++) { const f = HP * i / 14; ns.push(P(R * sin(f), R * cos(f) - R - 0.5)); } poly(g, [P(-3.4, -0.5), ...ns, P(R, -5.7), P(R - 1.7, -5.7), P(-3.4, -1.5)], tool, C.muted, 1.4);
        poly(g, [at(L + 0.15, 0.56), at(S1, 0.56), at(S1, 1.2), at(L + 0.15, 1.2)], tool, C.muted, 1.2);
        // the sheet, in small squares; amber where it is stretched, blue where it is pressed
        poly(g, [...run(-0.5, -3.2, S1), ...run(0.5, -3.2, S1).reverse()], al, C.ink, 1.6);
        for (let s = S0; s < L - 0.05; s += 0.5) for (const k of [-1, 1]) poly(g, [at(s, 0), at(min(L, s + 0.5), 0), at(min(L, s + 0.5), k * 0.5), at(s, k * 0.5)], alpha(k > 0 ? (over > 0.05 ? C.power : C.accent) : C.ctrl, min(0.75, e * 2.2)));
        for (let s = S0 - 3; s < S1; s += 0.5) line(g, [at(s, -0.5), at(s, 0.5)], alpha(C.ink, 0.5), 1); line(g, run(0, -3.2, S1), alpha(C.sys, 0.9), 1.4);
        for (const [n, c] of [[0.5, over > 0.05 ? C.power : C.accent], [0, C.sys], [-0.5, C.ctrl]]) line(g, run(n, S0, S0 + ML), c, 4.5 * z);
        // the crack, from the outer face inward
        const ck = seg(over, 0.1, 1); if (ck > 0) { const m = S0 + ML / 2, w = 0.19 * ck; poly(g, [at(m - w, 0.56), at(m - w * 0.35, 0.5 - 0.24 * ck), at(m + 0.03, 0.5 - 0.55 * ck), at(m + w * 0.5, 0.5 - 0.2 * ck), at(m + w, 0.56)], C.bg, C.ink, 1.2); if (ck > 0.6) T("شق", ...at(m, 0.6), { at: "br", d: 14 * z, c: C.power }); }
        const c0 = P(0, -R - 0.5), c1 = P(R * sin(0.8), R * cos(0.8) - R - 0.5); if (p > 0.1) { disc(g, ...c0, 2.6 * z, C.ink); arrow(g, ...c0, ...c1, C.ink, 2 * z, 7 * z); T("نصف القطر", c0[0], c0[1], { at: two ? "t" : "tl", d: 9 * z }); }
        if (p < 0.1) T("أنف الآلة", ...P(0.6, -4.6), { at: "c", d: 6 });
      });
      // the marked piece measured: its three lines laid straight, one under the other
      const B = wide ? [W * 0.56, H * 0.5 - 62 * z, W * 0.44, 124 * z] : [0, H * 0.69, W, H * 0.31], x0 = B[0] + 100 * z, bw = (B[0] + B[2] - 10 - x0) / 1.47, ys = [0.2, 0.52, 0.84].map((v) => B[1] + B[3] * v), h = 9 * z;
      line(g, [[x0 + bw, ys[0] - 15 * z], [x0 + bw, ys[2] + 11 * z]], alpha(C.ink, 0.6), 1.2, { dash: [4, 4] });
      [["الوجه الخارجي", e, over > 0.05 ? C.power : C.accent], ["الخط المحايد", 0, C.sys], ["الوجه الداخلي", -e, C.ctrl]].forEach(([t, k, c], i) => { box(g, x0, ys[i] - h / 2, bw * (1 + k * vis), h, 3, c); T(t, x0, ys[i], { at: "l", d: 7, c }); });
      const xl = x0 + bw * (1 + lim); if (p > 0.47) { line(g, [[xl, ys[0] - 13 * z], [xl, ys[0] + 13 * z]], C.power, 2.4 * z); T("حد المعدن", xl, ys[0] + 12 * z, { at: "b", d: 2, c: C.power }); }
    });
    // the outer face from the front: grains across the bend line, and grains along it
    fade(g, last, () => [0, 1].forEach((i) => {
      const k = min(W * 0.38, H * 0.56) / 5.4, m = wide ? 0 : 1.9, cx = W * (i ? 0.72 : 0.23), th = HP * 0.97 * seg(p, 0.84, 0.93), L = 1.9, top = -3 - m, end = L + 2.7 + m, oy = H * 0.41, Q = (x, s) => { const [d, h] = pos(s, 0.5, th, L); return [cx + (x - 0.15 * (d - 1.2)) * k, oy + (0.62 * d - 0.86 * h) * k]; };
      const edge = (x) => { const q = []; for (let j = 0; j <= 30; j++) q.push(Q(x, lerp(top, end, j / 30))); return q; }; poly(g, [...edge(-2.7), ...edge(2.7).reverse()], mix(C.bg, C.struct, 0.22), C.ink, 1.6);
      const gr = (a, b, c, w = 0.24) => line(g, [0, 1, 2, 3].map((j) => Q(lerp(a[0], b[0], j / 3), lerp(a[1], b[1], j / 3))), c, w * k), inb = (s) => th > 0.2 && s > 0 && s < L;
      if (!i) for (let x = -2.4, c = 0; x < 2.6; x += 0.48, c++) for (let s = top + 0.25 + (c % 2) * 0.5; s < end - 0.8; s += 1.08) gr([x, s], [x, s + 0.8], inb(s + 0.4) ? C.accent : al);
      else for (let s = 0.2 - 0.5 * Math.floor((0.05 - top) / 0.5), c = 0; s < end - 0.1; s += 0.5, c++) { for (let x = -2.45 + (c % 2) * 0.5; x < 1.7; x += 1.1) gr([x, s], [min(2.5, x + 0.85), s], al, 0.2); if (inb(s + 0.25)) gr([-2.6, s + 0.25], [2.6, s + 0.25], C.power, 0.1); }
      const a = seg(p, 0.86, 0.92), M = Q(2.98, L * 0.5), up = Q(2.98, -1.3), dn = Q(2.98, L + 1.3); if (a > 0) for (const e of [up, dn]) arrow(g, ...M, lerp(M[0], e[0], a), lerp(M[1], e[1], a), C.accent, 3 * z, 9 * z);
      T(i ? "يوازي الحبيبات" : "يقطع الحبيبات", Q(0, end)[0], min(Q(0, end)[1] + 18 * z, H - T.fs), { at: "c", c: i ? C.caution : C.hyd });
      line(g, [Q(-2.95, L / 2), Q(-2.5, L / 2)], C.ink, 2.4 * z); line(g, [Q(2.5, L / 2), Q(2.8, L / 2)], C.ink, 2.4 * z); if (a < 0.5) { line(g, [Q(-2.95, L / 2), Q(2.8, L / 2)], C.ink, 1.6, { dash: [6, 4] }); T("خط الثني", ...Q(0, L / 2), { at: "t", d: 8 }); }
    }));
  },
};
