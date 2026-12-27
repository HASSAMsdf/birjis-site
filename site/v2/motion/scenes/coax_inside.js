// E278: the antenna cable taken apart and then cut along its length (AF p. 11-40, Figure 11-94; p. 9-95; p. 11-75). The layers step back one by one: jacket, braid, insulator, stranded core. In the cut, the signal lives in the insulator, between core and braid;
// noise from outside ends in the braid. A sharp bend moves the core towards the braid: part of the signal turns back, and the jacket shows nothing. Water in the end connector takes the rest. The round picture is a slice at the dashed line. Our own model: the sizes are exaggerated.
import { cl, seg, lerp, split, line, arrow, poly, disc, fade, tags, mix, alpha, PI2, D2R } from "../draw.js";
const { sin, cos, exp, abs, min, max } = Math, N = 96, R = 9, U0 = 0.5, LAY = [["الغلاف", 0.3, 9], ["الضفيرة", 0.5, 7.4], ["العازل", 0.7, 6], ["النواة", 0.9, 1.7]];
const off = (i, p) => seg(p, 0.04 + 0.055 * i, 0.09 + 0.055 * i) * (1 - seg(p, 0.27, 0.32)), bent = (p) => seg(p, 0.53, 0.6) * (1 - seg(p, 0.76, 0.81)), wet = (p) => seg(p, 0.86, 0.91), bell = (u) => exp(-(((u - U0) / 0.1) ** 2)), wrap = (v) => v - Math.floor(v);
export default {
  id: "coax_inside", kind: "explode", dur: 30,
  labels: { "الغلاف": "Jacket", "الضفيرة": "Braid", "العازل": "Insulator", "النواة": "Core", "الإشارة": "Signal", "تشويش": "Noise", "جزء يرتد": "Part returns", "الغلاف سليم": "Jacket looks fine", "النواة تحركت": "Core has moved", "ماء في الوصلة": "Water in the connector", "مقطع": "Slice" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, cut = seg(p, 0.31, 0.36), [b, d] = split(W, H, wide ? 0.7 : 0.64), B = [b[0], b[1], lerp(W, b[2], cut), lerp(H, b[3], cut)], q = bent(p), T = tags(g, W, H, C, env), con = seg(p, 0.79, 0.84), wt = wet(p);
    const K = { jk: mix(C.panel, C.struct, 0.34), br: C.struct, ins: mix(C.panel, C.ink, 0.3), core: mix(C.accent, C.ink, 0.12) };
    // the centre line: straight, or an angle with a short curve at U0; put in the middle of its box
    const w = 0.2, th = 112 * D2R * q, pt = [[0, 0]]; for (let i = 0; i < N; i++) { const a = -th / 2 + th * seg((i + 0.5) / N, U0 - w / 2, U0 + w / 2), z = pt[i]; pt.push([z[0] + 100 / N * cos(a), z[1] + 100 / N * sin(a)]); }
    const xs = pt.map((v) => v[0]), ys = pt.map((v) => v[1]), x0 = min(...xs), x1 = max(...xs), y0 = min(...ys), y1 = max(...ys), s = min((B[2] + 8 * (1 - q)) / (x1 - x0 + 14 * q), (B[3] - 40) / (y1 - y0 + 26), B[3] / 46) * (1 + 0.45 * (1 - cut)), ox = B[0] + B[2] / 2 - (x0 + x1) / 2 * s - 12 * s * con, oy = B[1] + B[3] / 2 + 8 * q - (y0 + y1) / 2 * s;
    const P = (u, r) => { const f = cl(u, 0, 1) * N, i = min(N - 1, f | 0), k = f - i, A = pt[i], Z = pt[i + 1], a = -th / 2 + th * seg(u, U0 - w / 2, U0 + w / 2); return [ox + (lerp(A[0], Z[0], k) - sin(a) * r) * s, oy + (lerp(A[1], Z[1], k) + cos(a) * r) * s]; }, sh = (u) => 2.6 * q * bell(u);
    const band = (r0, r1, c, a = 0, z = 1) => { const n = q > 0.01 ? 60 : 2, E = []; for (let i = 0; i <= n; i++) E.push(P(lerp(a, z, i / n), r0(lerp(a, z, i / n)))); for (let i = n; i >= 0; i--) E.push(P(lerp(a, z, i / n), r1(lerp(a, z, i / n)))); poly(g, E, c); }, k = (v) => () => v;
    // 1. whole, from outside: four round layers, each a shaded cylinder
    fade(g, 1 - cut, () => { for (let i = 3; i >= 0; i--) { const [, e, r] = LAY[i], h = r * s, X = lerp(W + 20, W * e, i < 3 ? off(i, p) : off(2, p)), c = [K.jk, K.br, mix(C.panel, C.ink, 0.62), K.core][i], G = g.createLinearGradient(0, oy - h, 0, oy + h); G.addColorStop(0, mix(c, C.bg, 0.5)); G.addColorStop(0.32, mix(c, C.ink, 0.28)); G.addColorStop(1, mix(c, C.bg, 0.68)); g.fillStyle = G; g.fillRect(-5, oy - h, X + 5, 2 * h); g.beginPath(); g.ellipse(X, oy, h * 0.28, h, 0, 0, PI2); g.fillStyle = mix(c, C.bg, 0.25); g.fill();
      if (i === 1 && off(0, p) > 0) { g.save(); g.beginPath(); g.rect(0, oy - h, X, 2 * h); g.clip(); for (let x = -2 * h; x < X + 2 * h; x += h * 0.3) for (const m of [-1, 1]) { const l = []; for (let j = 0; j <= 8; j++) l.push([x + m * h * (j / 8 - 0.5) * 1.5, oy - h * cos(j / 8 * Math.PI)]); line(g, l, alpha(m > 0 ? C.bg : C.ink, 0.5), h * 0.07); } g.restore(); }
      if (i === 3) for (const m of [-0.4, 0.35]) line(g, [[W * 0.7, oy + m * h], [X, oy + m * h * 0.8]], alpha(C.bg, 0.4), 1.5); } });
    if (p < 0.27) LAY.forEach(([t, e], i) => { const a = i < 3 ? off(i, p) : off(2, p), l = i ? LAY[i - 1][1] : 0.06; if (a > 0.75) T(t, W * (l + e) / 2, oy - LAY[i][2] * s, { at: "t", d: 16, lead: true }); });
    // 2. cut along its length
    const F = 1 - 0.55 * q, sig = (u, v, A, c) => { for (let i = -7; i < 7; i++) { const a = v + i * 0.011, z = a + 0.0112, m = A * exp(-(((i + 0.5) / 4) ** 2)); if (a < 0 || z > 1 || m < 0.03) continue; for (const e of [-1, 1]) band((y) => sh(y) + e * 1.6, k(e * 5.5), alpha(c, 0.95 * m), a, z); } };
    const u0 = 0.93, pulses = [0, 1, 2].map((i) => wrap(p * 12 + i / 3) * 1.3 - 0.15);
    fade(g, cut, () => {
      band(k(-R), k(R), K.jk); band(k(-7), k(7), K.br); band(k(-5.6), k(5.6), K.ins); for (const e of [-1, 1]) for (let i = 0; i < 70; i++) line(g, [P(i / 70, e * 5.6), P((i + 0.7) / 70, e * 7)], alpha(C.bg, 0.55), 1);
      if (p > 0.34) for (const v of pulses) { const A = v > U0 ? F : 1; if (con > 0.5 && v > u0 - 0.04) { sig(v, v, A * (1 - 0.85 * wt), C.ctrl); continue; } sig(v, v, A, C.ctrl); if (q > 0.5 && v > U0) sig(v, 2 * U0 - v, 0.75 * q, C.accent); }
      band((u) => sh(u) - 1.5, (u) => sh(u) + 1.5, K.core);
      // the connector at the end: a shell that carries the braid on, a pin for the core
      if (con > 0.01) { const X = (1 - con) * 26, m = (a, z, r0, r1, c, y) => poly(g, [[a, r0], [z, r0], [z, r1], [a, r1]].map((v) => [ox + (v[0] + X) * s, oy + v[1] * s]), c, y, 1.2); for (const e of [-1, 1]) { m(80, 108, e * 7, e * 12, C.struct, C.bg); for (let i = 0; i < 8; i++) m(83 + i * 2, 84 + i * 2, e * 10.6, e * 12, C.bg); } if (wt > 0) { m(86, 108, -5.6, 5.6, alpha(C.sys, 0.75 * wt)); for (let i = 0; i < 3; i++) disc(g, ox + (90 + i * 4) * s, oy + (i % 2 ? 3.6 : -3.6) * s, 0.9 * s, alpha(C.ink, 0.35 * wt)); } m(84, 108, -2.2, 2.2, mix(K.core, C.ink, 0.25), C.bg); }
      // noise comes from outside and ends in the braid
      const nz = seg(p, 0.41, 0.43) * (1 - seg(p, 0.515, 0.53)); if (nz > 0) fade(g, nz, () => { for (let i = 0; i < 4; i++) { const f = wrap(p * 14 + i * 0.37), u = 0.2 + i * 0.2, up = i % 2 ? 1 : -1, r = lerp(23, 7, min(1, f * 1.35)), l = []; for (let j = 0; j <= 8; j++) l.push(P(u + (j % 2 ? 0.012 : -0.012) * (j < 8), up * (r + j * 0.9))); if (f < 0.74) line(g, l, C.caution, 2.6); else band(k(up * 5.6), k(up * 7), alpha(C.caution, 0.95 * (1 - (f - 0.74) / 0.26)), u - (f - 0.7) * 0.4, u + (f - 0.7) * 0.4); } });
    });
    // 3. the slice at the dashed line
    if (cut > 0.3) fade(g, cut, () => { const uc = p > 0.8 ? lerp(0.5, 0.94, con) : p > 0.53 ? U0 : 0.32, r = min(d[2] * 0.4, d[3] * 0.42), cx = d[0] + d[2] / 2 - (wide ? 6 : 0), cy = d[1] + d[3] / 2 - (wide ? 0 : 2), m = r / R, y = sh(uc) * m, S = pulses.reduce((a, v) => max(a, exp(-(((v - uc) / 0.06) ** 2)) * (uc > 0.9 ? 1 - 0.85 * wt : 1)), 0);
      line(g, [P(uc, -R - 3.5 - 2 * con), P(uc, R + 3.5 + 2 * con)], C.ink, 1.5, { dash: [5, 4] }); disc(g, cx, cy, r, con > 0.5 ? C.struct : K.jk, C.muted, 1); disc(g, cx, cy, 7 * m, K.br); for (let i = 0; i < 40; i++) disc(g, cx + cos(i / 40 * PI2) * 6.3 * m, cy + sin(i / 40 * PI2) * 6.3 * m, 0.36 * m, mix(K.br, i % 2 ? C.ink : C.bg, 0.5)); disc(g, cx, cy, 5.6 * m, K.ins); if (con > 0.5) disc(g, cx, cy, 5.6 * m, alpha(C.sys, 0.75 * wt));
      for (let i = 0; i < 12; i++) { const a = i / 12 * PI2, e = [cx + cos(a) * 5.4 * m, cy + sin(a) * 5.4 * m], f = [cx + cos(a) * 1.9 * m, y + cy + sin(a) * 1.9 * m]; if (S > 0.12) fade(g, S, () => arrow(g, ...f, ...e, C.ctrl, 2, 6)); } for (let i = 0; i < 7; i++) disc(g, cx + (i ? cos(i / 6 * PI2) * 1.05 * m : 0), cy + y + (i ? sin(i / 6 * PI2) * 1.05 * m : 0), 0.56 * m, K.core, mix(K.core, C.bg, 0.45), 1);
      T("مقطع", cx - (wide ? 0 : r * 1.55), wide ? cy - r - 14 : cy, { at: "c", c: C.muted }); });
    const M = P(U0, 0); if (p > 0.36 && p < 0.42) T("الإشارة", ...P(0.6, -R), { at: "t", d: 8, c: C.ctrl }); if (p > 0.43 && p < 0.52) T("تشويش", ...P(0.5, -19), { at: "t", d: 4, c: C.caution });
    if (q > 0.9) { T("الغلاف سليم", M[0], M[1] - R * s, { at: "t", d: 6 }); T("النواة تحركت", M[0], M[1] + R * s, { at: "b", d: 14, lead: true }); const e = P(0.25, -R), z = min(W / 358, H / 330); T("جزء يرتد", max(50 * z, e[0] - 50 * z), e[1] - 10 * z, { at: "c", c: C.accent }); }
    if (wt > 0.6) T("ماء في الوصلة", ...P(0.86, -12), { at: "t", d: 8, c: C.sys });
  },
};
