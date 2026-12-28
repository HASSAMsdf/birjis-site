// E283: three things in the same cold cloud. A heated pitot tube, on which the drops never freeze (prevention); a leading edge with a rubber boot, whose tubes swell, crack the ice and are sucked flat again (removal, AF Figure 15-17);
// and the bare leading edge of the 172S, where the ice only grows. The graph draws the thickness of the ice on each in time. Sections; thicknesses are only drawn.
import { cl, seg, lerp, tags, box, disc, poly, line, pipe, axes, alpha, mix, fade } from "../draw.js";
const NAMES = { "أنبوب بيتو المسخن": "Heated pitot tube", "الغشاء المطاطي": "Rubber boot", "جناح 172S": "172S wing", "ماء": "Water", "جليد": "Ice", "هواء مضغوط": "Air pressure", "تفريغ": "Suction", "سماكة الجليد": "Ice thickness", "غيمة باردة": "Cold cloud", "هواء أدفأ": "Warmer air", "السلك": "Heater wire" }, K = Object.keys(NAMES);
const CY = [[0.18, 0.365], [0.53, 0.66]], R = (i, k) => (0.5 + i * k) % 1;
// the ice grows at one rate on both wings, and melts at the end
const melt = (p) => 1 - seg(p, 0.9, 0.98);
// the boot: ice on it, how far the tubes are blown up, how far the broken pieces have flown (0..1); and the ice on the bare wing
const bootIce = (p) => CY.reduce((s, [a, b]) => s + (p >= a && p < b + 0.018 ? 3.8 * (Math.min(p, b) - a) : 0), 0) + 3.8 * cl(p - 0.79, 0, 0.09) * melt(p), blow = (p) => CY.reduce((s, [, b]) => s + seg(p, b, b + 0.025) - seg(p, b + 0.095, b + 0.135), 0), bare = (p) => 3.8 * cl(p - 0.18, 0, 0.7) * melt(p);
// a leading edge seen in section, the nose at (0, 0), a long and b half as thick; q from -1 (below) to 1 (above): the skin and its outward normal
const E = (q, a, b) => { const t = q * 1.45; return [a * (1 - Math.cos(t)), -b * Math.sin(t), -Math.cos(t) * b, -Math.sin(t) * a]; }, out = (q, a, b, d) => { const e = E(q, a, b), l = Math.hypot(e[2], e[3]); return [e[0] + e[2] / l * d, e[1] + e[3] / l * d]; };
const span = (u, v, n, f) => Array.from({ length: n + 1 }, (_, i) => f(lerp(u, v, i / n), i / n));
export default {
  id: "ice_two_ways", kind: "model", dur: 30, labels: NAMES, facts: [],
  draw(g, W, Hh, p, C, env) {
    const T = tags(g, W, Hh, C, env), wide = W / Hh > 1.35, A = wide ? [0, 0, W * 0.52, Hh] : [0, 0, W, Hh * 0.46], Y1 = wide ? 0 : A[3], H1 = wide ? Hh * 0.46 : Hh * 0.27, X1 = wide ? A[2] : 0, w2 = (W - X1) / 2, B = [X1, Y1, w2, H1], D = [X1 + w2, Y1, w2, H1], G = [X1, Y1 + H1, W - X1, Hh - Y1 - H1];
    const cloud = seg(p, 0.16, 0.2) - seg(p, 0.87, 0.91), k = p * 5200, ice = mix(C.ctrl, C.ink, 0.72), metal = mix(C.panel, C.struct, 0.7), inner = mix(C.bg, C.struct, 0.22), t = bootIce(p), f = blow(p);
    // cloud and drops in the three pictures
    for (const [q, n, z] of [[A, 60, 1], [B, 22, 0.8], [D, 22, 0.8]]) { g.save(); g.beginPath(); g.rect(...q); g.clip(); if (cloud > 0) { g.fillStyle = alpha(C.ctrl, 0.12 * cloud); g.fillRect(...q); for (let i = 0; i < n; i++) disc(g, q[0] + (R(i, 0.7549) * (q[2] + 30) + k * z) % (q[2] + 30) - 15, q[1] + R(i, 0.5698) * q[3], 2 * z + 0.4, alpha(C.ctrl, 0.95 * cloud)); } g.restore(); }
    // a wing's nose in one of them
    const nose = (q, s, boot) => {
      g.save(); g.beginPath(); g.rect(...q); g.clip(); g.translate(q[0] + q[2] * 0.3, q[1] + q[3] * 0.52); const a = q[2] * 0.95, b = q[3] * s, skin = span(-1, 1, 60, (u) => E(u, a, b).slice(0, 2)); poly(g, skin, inner); line(g, skin, C.muted, 4);
      const n = boot ? 9 : 24, U = boot ? 0.5 : 0.42, th = q[3] * 0.045;
      if (boot) for (let i = 0; i < n; i++) { const u = lerp(-U, U, i / n), v = lerp(-U, U, (i + 1) / n), h = 4 + f * q[3] * 0.075, top = span(u, v, 10, (w, r) => out(w, a, b, 4 + (h - 4) * Math.sqrt(Math.max(0, 1 - (2 * r - 1) ** 2)))); poly(g, [...top, ...span(v, u, 6, (w) => E(w, a, b).slice(0, 2))], f > 0.05 ? mix(C.bg, C.hyd, 0.3 + 0.45 * f) : mix(C.bg, C.ink, 0.35), C.hyd, 2); }
      const lift = boot ? 5 + f * q[3] * 0.075 : 2, ti = boot ? t : bare(p); if (ti > 0.02) { if (boot) for (let i = 0; i < n; i++) piece(i, 0, a, b, U, n, lift, ti * th * 1.9); else poly(g, [...span(-U, U, 40, (w) => out(w, a, b, 2)), ...span(U, -U, 40, (w) => out(w, a, b, 2 + ti * th * 1.9 * Math.exp(-((w / (U * 0.86)) ** 4)) * (1 + 0.09 * Math.sin(w * 60))))], ice, C.ink, 1.2); }
      if (boot) for (let j = 0; j < 2; j++) { const e = CY[j][1], m = seg(p, e + 0.018, e + 0.1); if (m > 0 && m < 1) for (let i = 0; i < n; i++) piece(i, m, a, b, U, n, lift, 3.8 * (e - CY[j][0]) * th * 1.9); }
      g.restore(); return [q[0] + q[2] * 0.3, q[1] + q[3] * 0.52, a, b];
    };
    // one piece of ice, thrown off by m
    const piece = (i, m, a, b, U, n, d, h) => { const u = lerp(-U, U, i / n), v = lerp(-U, U, (i + 1) / n), c = out((u + v) / 2, a, b, d), o = out((u + v) / 2, a, b, d + 1), dx = (o[0] - c[0]) * 60 * m + 330 * m * m * W / 700, dy = (o[1] - c[1]) * 46 * m + (i - (n - 1) / 2) * 9 * m, r = m * (i % 2 ? 3 : -2.4), Q = (w, e) => { const z = out(w, a, b, e), x = z[0] - c[0], y = z[1] - c[1]; return [c[0] + dx + x * Math.cos(r) - y * Math.sin(r), c[1] + dy + x * Math.sin(r) + y * Math.cos(r)]; }; fade(g, 1 - m * m, () => poly(g, [...span(u, v, 5, (w) => Q(w, d)), ...span(v, u, 5, (w) => Q(w, d + h))], ice, C.ink, 1.2)); };
    const N = nose(A, 0.3, 1), M = nose(D, 0.36, 0);
    // the air line inside the wing: pressure, then suction
    const L = [[N[0] + N[2] * 0.7, N[1]], [N[0] + 16, N[1]]], suck = CY.some(([, e]) => p > e + 0.1 && p < e + 0.17), push = f > 0.02 && !suck; pipe(g, L, C, push ? C.hyd : C.sys, push || suck ? 1 : 0, k * 0.5, { w: 8, gap: 18, r: 3, back: suck });
    // the heated tube
    { const s = Math.min(B[2] / 170, B[3] / 92), x = B[0] + B[2] / 2 - 62 * s, y = B[1] + B[3] * 0.5; g.save(); g.translate(x, y); g.scale(s, s); poly(g, [[70, -10], [118, -10], [112, -42], [84, -42]], metal, C.muted, 1.3); poly(g, [[0, -9], [14, -14], [128, -14], [134, 0], [128, 14], [14, 14], [0, 9]], metal, C.ink, 1.5); box(g, -2, -5, 112, 10, 2, C.bg); line(g, Array.from({ length: 27 }, (_, i) => [8 + i * 4, i % 2 ? -7 : -12]), C.accent, 2.4); line(g, Array.from({ length: 27 }, (_, i) => [8 + i * 4, i % 2 ? 7 : 12]), C.accent, 2.4); if (cloud > 0.1) for (let i = 0; i < 12; i++) { const u = (i / 12 + p * 9) % 1; for (const e of [-1, 1]) disc(g, u * 150 - 2, e * (17 + 14 * Math.max(0, u - 0.86) * 4), 3.4 * (1 - u * 0.45), alpha(C.ctrl, cloud)); } g.restore(); T(K[0], B[0] + B[2] / 2, y + 26 * s, { at: "b", d: 4, c: C.accent, s: 12, mw: B[2] - 6 }); if (p < 0.16) T(K[10], x + 30 * s, y - 13 * s, { at: "t", d: 8, s: 11 }); else if (cloud > 0.5 && p < 0.34) T(K[3], x + 26 * s, y - 20 * s, { at: "t", d: 5, c: C.ctrl, s: 12 }); }
    T(K[2], D[0] + D[2] * 0.68, M[1], { at: "c", c: bare(p) > 0.25 ? C.power : C.ink, s: 12 });
    if (p < 0.16) T(K[1], ...[0.4].map((u) => out(u, N[2], N[3], 6)).map((q) => [N[0] + q[0], N[1] + q[1]])[0], { at: "t", d: 12, c: C.hyd }); else if (push || suck) T(K[suck ? 6 : 5], (L[0][0] + L[1][0]) / 2 + 14, N[1] - 6, { at: "t", d: 4, c: suck ? C.sys : C.hyd }); else if (t > 0.2) T(K[4], N[0] - 12, N[1], { at: "l", d: 8 });
    T(env.t(K[p > 0.89 ? 9 : 8]), A[0] + 8, A[1] + 12, { at: "r", d: 0, s: 12, c: p > 0.89 ? C.accent : cloud > 0.3 ? C.ctrl : C.muted, raw: 1 });
    // the thickness on each in time
    const q = axes(g, [G[0] + 14, G[1] + 24, G[2] - 32, G[3] - 36], C, { yn: env.t(K[7]) }), draw = (fn, c) => { const o = []; for (let i = 0; i <= 200 * p; i++) o.push([q.X(i / 200), q.Y(0.03 + fn(i / 200) * 0.35)]); if (o.length > 1) { line(g, o, c, 3); disc(g, ...o[o.length - 1], 4.5, c); } };
    draw(bare, C.power); draw((u) => bootIce(u), C.hyd); draw(() => 0, C.accent);
  },
};
