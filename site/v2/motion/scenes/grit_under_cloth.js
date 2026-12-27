// E167: a much enlarged piece of the plastic windshield. A dry cloth drags the grains and each cuts a groove; the rubbing leaves a charge that pulls dust back. On a second piece water floats the
// grains off first, then the wet hand, the damp chamois pressed and lifted, and wax in an old fine groove. Above: what the pilot sees through the surface, with a low sun.
import { cl, lerp, seg, segLin, alpha, mix, z1, tags, line, arrow, poly, disc, box, side, sideAt, sky, land, runEye, sun, lens, fade, rr } from "../draw.js";
const GR = [[0.18, 0.62], [0.3, 0.25], [0.41, 0.8], [0.5, 0.45], [0.62, 0.15], [0.68, 0.68], [0.79, 0.38], [0.86, 0.84], [0.1, 0.33]], OLD = [[0.2, 0.52, 0.34], [0.5, 0.9, 0.7]];
export default {
  id: "grit_under_cloth", kind: "model", dur: 24,
  labels: { "ما يراه الطيار": "What the pilot sees", "حبة رمل": "Grain of sand", "أخدود": "Groove", "قماش جاف": "Dry cloth", "شحنة ساكنة": "Static charge", "ماء أولاً": "Water first", "يد وصابون": "Hand and soap", "شامواه رطب": "Damp chamois", "شمع في الخدش": "Wax in the scratch" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, z = z1(W, H), T = tags(g, W, H, C, env), B = wide ? [0, 0, W * 0.63, H] : [0, H * 0.35, W, H * 0.58], V = wide ? [W * 0.65, 8, W * 0.35 - 8, H * 0.5] : [W * 0.5, 8, W * 0.5 - 8, H * 0.35 - 8], N = wide ? [W * 0.65, H * 0.6, W * 0.35 - 8, H * 0.38] : [6, 8, W * 0.46, H * 0.35 - 8];
    const two = seg(p, 0.455, 0.49), dry = segLin(p, 0.13, 0.29), chg = seg(p, 0.3, 0.36), wat = segLin(p, 0.49, 0.61), soap = seg(p, 0.625, 0.65) * (1 - seg(p, 0.735, 0.76)), rin = segLin(p, 0.735, 0.775), wet = seg(p, 0.5, 0.6) * (1 - seg(p, 0.79, 0.86)), wax = seg(p, 0.9, 0.95), scr = two < 0.5 ? dry : 0.16 * (1 - 0.75 * wax);
    // the piece of the surface: a top face seen from above and in front (u along it, v away from us), and its cut edges
    const uw = B[2] * 0.74, dx = B[2] * 0.17, dy = -B[3] * 0.42, th = B[3] * 0.12, fx = B[0] + (B[2] - uw - dx) / 2, fy = B[1] + B[3] * 0.82, P = (u, v, h = 0) => [fx + uw * u + dx * v, fy + dy * v - h], U = (t) => T(t, ...P(0.5, 0, -th / 2), { at: "c", bg: null }), glass = (a, k) => poly(g, a, mix(C.bg, C.ctrl, k), C.muted, 1.3);
    glass([P(0, 0), P(1, 0), P(1, 0, -th), P(0, 0, -th)], 0.5); glass([P(1, 0), P(1, 1), P(1, 1, -th), P(1, 0, -th)], 0.4); glass([P(0, 0), P(1, 0), P(1, 1), P(0, 1)], 0.24);
    const cut = (a, b, v, c, w) => line(g, [P(a, v), P(b, v)], c, w * z, { cap: "butt" }), groove = (a, b, v) => { if (b - a > 0.01) { cut(a, b, v - 0.02, C.bg, 3); cut(a, b, v + 0.01, C.ink, 1.7); } };
    const grain = (u, v, up = 0) => { const [x, y] = P(u, v, up), r = 6 * z; poly(g, [0, 1, 2, 3, 4].map((i) => [x + Math.cos(u * 40 + i * 1.26) * r, y - r * 0.4 + Math.sin(u * 40 + i * 1.26) * r * (i % 2 ? 0.6 : 0.9)]), mix(C.accent, C.struct, 0.35), C.bg, 1); };
    // a folded cloth, and the hand on it, seen from above
    const pad = (u, c, up = 0) => { const h = 12 * z, e = mix(c, C.ink, 0.35), [a, b, d, f] = [P(u - 0.11, 0.02, up), P(u + 0.11, 0.02, up), P(u + 0.11, 0.97, up), P(u - 0.11, 0.97, up)], q = (k) => [k[0], k[1] - h]; poly(g, [a, b, q(b), q(a)], mix(c, C.bg, 0.25), e, 1.2); poly(g, [b, d, q(d), q(b)], mix(c, C.bg, 0.4), e, 1.2); poly(g, [q(a), q(b), q(d), q(f)], c, e, 1.2); };
    const palm = (u, h) => { const c = mix(C.panel, C.ink, 0.6), e = mix(C.panel, C.ink, 0.85), t = (a, b, w) => { line(g, [a, b], e, w * z); line(g, [a, b], c, (w - 2.4) * z); }; for (let i = 3; i >= 0; i--) t(P(u - 0.1, 0.36 + i * 0.105, h), P(u + 0.05, 0.36 + i * 0.105, h + 5 * z), 11); t(P(u + 0.07, 0.52, h + 7 * z), P(u + 0.3, 0.6, h + 26 * z), 27); };
    // first piece: the dry cloth goes from right to left with the grains under it
    if (two < 1) fade(g, 1 - two, () => {
      const cu = lerp(1.12, 0.1, dry), f = Math.max(0.015, cu - 0.09); for (const [u, v] of GR) groove(f, u, v); for (const [u, v] of GR) grain(Math.min(u, f), v);
      if (chg > 0) { for (let i = 0; i < 26; i++) disc(g, ...P((i * 0.379 + 0.05) % 0.96 + 0.02, (i * 0.617) % 0.95, (1 - seg(p, 0.33 + (i % 7) * 0.008, 0.41)) * B[3] * 0.4), 1.9 * z, alpha(C.accent, chg)); for (let i = 0; i < 8; i++) cut(0.06 + i * 0.12, 0.09 + i * 0.12, 0.5 + 0.34 * Math.sin(i * 2.1), alpha(C.sys, chg), 2.8); U("شحنة ساكنة"); }
      if (dry > 0 && p < 0.33) fade(g, 1 - seg(p, 0.305, 0.33), () => { pad(cu, mix(C.panel, C.struct, 0.85)); palm(cu, 12 * z); T("قماش جاف", ...P(cl(cu, 0.1, 0.9), 1, 30 * z), { at: "tT", d: 6 }); if (p > 0.24) U("أخدود"); });
    });
    // second piece: water, hand and soap, chamois, wax
    if (two > 0) fade(g, two, () => {
      for (const [a, b, v] of OLD) { groove(a, b, v); if (wax > 0) cut(a, lerp(a, b, wax), v, C.accent, 3); }
      const fr = 1.05 - 1.1 * wat, e = Math.max(0, fr); if (wet > 0.02) { poly(g, [P(e, 0), P(e + 0.03, 0.3), P(e, 0.6), P(e + 0.03, 1), P(1, 1), P(1, 0)].map((q) => [Math.min(q[0], P(1, 1)[0]), q[1]]), alpha(C.sys, 0.34 * wet)); if (wat < 1 || rin > 0 && rin < 1) for (let i = 0; i < 12; i++) { const u = 1 - ((i * 0.37 + p * 9) % 1); if (u > e) cut(u, Math.min(1, u + 0.1), (i * 0.29) % 1, alpha(C.ink, 0.45), 1.6); } }
      for (const [u, v] of GR) { const c = Math.max(0, u - fr - 0.03), q = u - c * 1.25; if (q > -0.12 && wat < 1) grain(q, v, c > 0 ? (q > 0 ? 4 : q * 260) * z : 0); }
      if (wat > 0.02 && wat < 0.98 || rin > 0.02 && rin < 0.98) for (let i = 0; i < 5; i++) line(g, [P(1.03, 0.14 + i * 0.2, B[3] * 0.22), P(0.95, 0.14 + i * 0.2)], alpha(C.sys, 0.8), 3.2 * z);
      if (soap > 0.02) fade(g, soap, () => { for (let i = 0; i < 24; i++) disc(g, ...P((i * 0.383) % 0.94 + 0.03, (i * 0.59) % 0.92 + 0.04), (2.2 + (i % 4) * 1.1) * z, null, alpha(C.ink, 0.75), 1.1); palm(0.5 + 0.27 * Math.sin((p - 0.625) * 80), 2 * z); });
      const bl = segLin(p, 0.785, 0.875) * 3, n = Math.floor(bl), k = bl - n; if (bl > 0 && n < 3) { const up = k < 0.3 ? 1 - seg(k, 0, 0.3) : seg(k, 0.68, 1), u = 0.78 - n * 0.28, h = up * B[3] * 0.17, s = P(u - 0.2, 0.1, 4 * z), d = B[3] * 0.13; pad(u, mix(C.accent, C.panel, 0.45), h); palm(u, h + 12 * z); arrow(g, s[0], s[1] - (k > 0.6 ? 0 : d), s[0], s[1] - (k > 0.6 ? d : 0), C.accent, 3 * z, 10 * z); U("شامواه رطب"); }
    });
    // the groove from close by, empty and then filled
    if (p > 0.885) fade(g, seg(p, 0.885, 0.9), () => { const R = Math.min(B[3] * 0.2, B[2] * 0.15), x = B[0] + R + 8 * z, y = B[1] + (wide ? B[3] * 0.24 : R + 4 * z), V3 = (h) => [[x - R * 0.3, y], [x, y + R * 0.5], [x + R * 0.3, y], [x + R, y], [x + R, y + h], [x - R, y + h], [x - R, y]]; line(g, [P(0.28, 0.34), [x + R * 0.5, y + R * 0.86]], alpha(C.ink, 0.6), 1.3); lens(g, x, y, R, C, () => { fade(g, wax, () => box(g, x - R, y - R * 0.09, 2 * R, R * 0.6, 0, C.accent)); poly(g, V3(R), mix(C.bg, C.ctrl, 0.5), C.muted, 1.4); }); T.keep([x - R, y - R, 2 * R, 2 * R]); T("شمع في الخدش", x + R, y, { at: "r", d: 10, c: C.accent }); });
    // which surface this is
    const L = Math.min(N[2] * 1.75, N[3] * 4.2), sx = N[0] + N[2] * 0.62, sy = N[1] + N[3] * 0.56; g.save(); rr(g, ...N, 8); g.clip(); side(g, sx, sy, L, 0, C, { hi: { windshield: C.accent } }); g.restore(); const w = sideAt("windshield", sx, sy, L); disc(g, ...w, 5 * z, null, C.accent, 2); line(g, [w, P(wide ? 1 : 0.12, wide ? 0.92 : 1)], alpha(C.accent, 0.7), 1.4, { dash: [5, 4] });
    // the view through it, with a low sun: scratches light up
    g.save(); rr(g, ...V, 12); g.clip(); const hy = V[1] + V[3] * 0.52, X = V[0] + V[2] * 0.62, Y = V[1] + V[3] * 0.27; sky(g, ...V, C, { top: 0.3, low: 0.7 }); land(g, V[0], hy, V[2], V[3], C); runEye(g, V[0] + V[2] * 0.46, hy, V[1] + V[3], V[2] * 0.3, C); sun(g, X, Y, V[3] * 0.075, C);
    for (let i = 0; i < 30; i++) { const a = i * 2.4, r = V[3] * (0.14 + ((i * 0.37) % 1) * 0.62), l = V[3] * (0.07 + (i % 4) * 0.03), c = Math.cos(a), s = Math.sin(a), x = X + c * r, y = Y + s * r; line(g, [[x - s * l, y + c * l], [x + s * l, y - c * l]], alpha(C.ink, scr * 0.95), 1.5 * z); }
    if (scr > 0.2) { const q = g.createRadialGradient(X, Y, 2, X, Y, V[3] * 0.95); q.addColorStop(0, alpha(C.accent, 0.85 * scr)); q.addColorStop(1, alpha(C.accent, 0)); g.fillStyle = q; g.fillRect(...V); } g.restore(); box(g, ...V, 12, null, C.muted, 2);
    T("ما يراه الطيار", V[0] + V[2] / 2, V[1] + V[3], { at: "b", d: 5, c: C.muted });
    if (p < 0.115) { const q = P(...GR[1]); T("حبة رمل", q[0], q[1] - 8 * z, { at: "tr", d: 16, lead: true, c: C.accent }); } if (p > 0.49 && p < 0.625) U("ماء أولاً"); if (soap > 0.6) U("يد وصابون");
  },
};
