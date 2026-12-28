// E281: a pressurized cabin as a leaking balloon (AF pp. 16-23 to 16-33, PHAK Figure 7-40): a compressor in the nose pushes air in at a constant rate, the outflow valve in the rear bulkhead sets what leaves.
// Below, the two altitudes in time: the airplane's and the cabin's; first the cabin altitude is held, then the difference. The outflow valve sticks and the safety valve opens. Last the 172S, open to the air round it. No scale, no numbers.
import { cl, seg, lerp, fit, tags, poly, disc, line, arrow, pipe, curve, dial, side, axes, cog, cross, alpha, mix } from "../draw.js";
const key = (K) => (p) => { let v = K[0][1]; for (let i = 1; i < K.length; i++) v = lerp(v, K[i][1], seg(p, K[i - 1][0], K[i][0])); return v; };
const R = (i, k) => (0.5 + i * k) % 1, RX = 0.754878, RY = 0.569840;   // points spread evenly
// altitudes as shares of the graph; the air's pressure at one; the difference held near its limit, and past it when the valve is stuck
const plane = key([[0, 0], [0.15, 0], [0.33, 0.48], [0.48, 0.48], [0.62, 0.85], [1, 0.85]]), P = (h) => Math.exp(-1.5 * h), extra = (p) => 0.085 * seg(p, 0.67, 0.75), cabin = (p) => Math.max(p < 0.64 ? 0.18 * seg(p, 0.15, 0.36) : 0, -Math.log(Math.min(1, P(plane(p)) + 0.325 + extra(p))) / 1.5);
const out = key([[0, 1], [0.15, 1], [0.21, 0.3], [0.36, 0.45], [0.48, 0.45], [0.51, 0.4], [0.58, 0.68], [0.64, 0.68], [0.66, 0], [1, 0]]);
const NAMES = { "صمام خروج الهواء": "Outflow valve", "صمام الأمان": "Safety valve", "الضاغط": "Compressor", "الضغط التفاضلي": "Differential pressure", "الطائرة": "Airplane", "المقصورة": "Cabin", "ارتفاع واحد": "One altitude", "الحيز المضغوط": "Pressure vessel", "الارتفاع": "Altitude", "علق مغلقاً": "Stuck closed", "فتحة التهوية": "Air vent" }, K = Object.keys(NAMES);
export default {
  id: "leaking_cabin", kind: "flow", dur: 28, labels: NAMES, facts: [],
  draw(g, W, Hh, p, C, env) {
    const wide = W / Hh > 1.9, u0 = wide ? W * 0.62 : Hh * 0.6, A = wide ? [0, 0, u0, Hh] : [0, 0, W, u0], B = wide ? [u0, 0, W - u0, Hh] : [0, u0, W, Hh - u0], T = tags(g, W, Hh, C, env), f = fit(A, 352, 190, 6), s = f.s, last = p > 0.85, a = last ? 0.32 * seg(p, 0.87, 0.96) : plane(p), c = last ? a : cabin(p), d = P(c) - P(a), N = (i, x, y, o, q) => T(K[i], x, y, { at: o, d: 9, ...q }), F = (i, x, y, o, q) => N(i, f.X(x), f.Y(y), o, q);
    const airDots = (n, q) => { for (let i = 0; i < n * P(q); i++) disc(g, A[0] + R(i, RX) * A[2], A[1] + R(i, RY) * A[3], 1.7, alpha(C.ctrl, 0.8)); };
    if (last) {
      const x = f.X(150), y = f.Y(96), L = 300 * s; side(g, x, y, L, a > 0.01 && a < 0.315 ? 4 : 0, C, { ghost: true, hi: { cabin_door: C.hyd }, prop: true }); airDots(130, a);
      const X = (u) => x + u * L, Y = (v) => y + v * L; arrow(g, X(-0.27), Y(-0.1), X(-0.12), Y(-0.07), C.ctrl, 3); arrow(g, X(-0.02), Y(0.02), X(0.14), Y(0.02), C.ctrl, 3); N(10, X(-0.27), Y(-0.1), "t", { c: C.ctrl });
    } else {
      airDots(130, a); g.save(); g.translate(f.ox, f.oy); g.scale(s, s); g.translate(176, 100); g.rotate(-0.09 * (seg(p, 0.15, 0.19) * (1 - seg(p, 0.31, 0.35)) + seg(p, 0.48, 0.52) * (1 - seg(p, 0.59, 0.63)))); g.translate(-176, -100);
      const skin = mix(C.bg, C.struct, 0.3), V = (q, e, w, x) => poly(g, curve(q, 8), e, w, x), o = out(p), z = seg(p, 0.75, 0.79), k = p * 900;
      poly(g, [[286, 74], [316, 18], [338, 18], [340, 88]], skin, C.muted); V([[18, 98], [26, 84], [60, 76], [96, 70], [120, 44], [152, 35], [215, 37], [264, 52], [338, 84], [338, 96], [264, 124], [200, 141], [120, 143], [60, 132], [26, 114], [18, 98]], skin, C.muted, 1.5); line(g, [[15, 62], [15, 134]], C.muted, 3);
      // the vessel: more air in it than outside
      V([[94, 82], [120, 52], [150, 43], [212, 45], [248, 58], [260, 90], [248, 118], [200, 132], [120, 134], [97, 124], [94, 82]], mix(C.bg, C.ctrl, 0.12 + 0.3 * P(c)), mix(C.struct, C.ink, 0.35), 4);
      for (const x of [128, 170, 210]) { line(g, [[x - 4, 122], [x + 15, 120], [x + 21, 92]], C.muted, 5); line(g, [[x + 12, 112], [x + 15, 90]], mix(C.panel, C.ink, 0.6), 11); disc(g, x + 14, 74, 8, mix(C.panel, C.ink, 0.6)); }
      for (let i = 0, n = 0; n < 74 * P(c) && i < 200; i++) { const x = 100 + R(i, RX) * 154, y = 48 + R(i, RY) * 80; if (((x - 176) / 78) ** 2 + ((y - 90) / 40) ** 4 < 0.9) { disc(g, x, y, 1.8, C.ink); n++; } }
      // in at a constant rate, out as the valves allow
      pipe(g, [[64, 100], [82, 116], [104, 127], [196, 127]], C, C.ctrl, 1, k, { w: 6, gap: 14, r: 2.3 }); cog(g, 58, 98, 13, k / 9, 7, C, C.ctrl);
      const way = (y, e, v, col) => { line(g, [[256, y - 9], [256, y + 9]], C.bg, 6); if (v > 0.03) pipe(g, curve([[238, y], [258, y], [e < 0 ? 270 : 284, y + e * 0.4], [e < 0 ? 276 : 306, y + e]], 6), C, C.ctrl, 1, k, { w: 2 + 7 * v, gap: 14, r: 2.3, bare: true }); line(g, [[255, y - 11], [255 + 13 * v, y - 11 + 4 * v]], C.muted, 1.5); line(g, [[256 + 13 * v, y - 10], [256 + 13 * v, y + 10]], col, 5); };
      way(106, 40, o, p > 0.66 ? C.caution : C.accent); way(74, -56, z, z > 0.05 ? C.hyd : C.muted); if (p > 0.66) cross(g, 276, 108, 8, C, C.caution);
      if (p > 0.34) for (const [x, y, u, v] of [[122, 48, -0.5, -1], [180, 42, 0, -1], [232, 50, 0.4, -1], [230, 126, 0.3, 1], [160, 136, 0, 1]]) { const l = d * 64 * seg(p, 0.35, 0.39); if (l > 4) arrow(g, x, y, x + u * l, y + v * l, C.accent, 3, 8); }
      g.restore();
      dial(g, f.X(38), f.Y(32), 26 * s, cl(d / 0.46, 0, 1), C, { ticks: 6, red: 0.89, c: C.ink });
      if (p < 0.15) { F(2, 58, 118, "b"); F(0, 262, 112, "br", { c: C.accent, d: 14 }); }
      else if (p < 0.34) F(0, 262, 116, "b", { c: C.accent, d: 14 });
      else if (p < 0.48) F(7, 176, 34, "t", { d: 14 });
      else if (p < 0.65) F(0, 262, 116, "b", { c: C.accent, d: 14 });
      else { F(9, 268, 122, "b", { c: C.caution }); if (z > 0.3) F(1, 262, 60, "t", { c: C.hyd, d: 16 }); }
      if (p > 0.3 && p < 0.84) F(3, 38, 62, "b", { d: 3, s: 12 });
    }
    // the two altitudes in time
    const q = axes(g, [B[0] + 22, B[1] + 20 + B[3] * 0.06, B[2] - 38 - T.fs * 4.6, B[3] * 0.94 - 34], C, { yn: env.t(K[8]) }), t = (u) => q.X(u), h0 = last ? (u) => 0.32 * seg(0.86 + u * 0.14, 0.87, 0.96) : (u) => plane(u * 0.84), h1 = last ? h0 : (u) => cabin(u * 0.84), e = last ? (p - 0.86) / 0.14 : p / 0.84, U = [], D = []; for (let i = 0; i <= 60 * cl(e, 0, 1); i++) { U.push([t(i / 60), q.Y(h0(i / 60))]); D.push([t(i / 60), q.Y(h1(i / 60))]); }
    if (U.length > 1) { poly(g, [...U, ...[...D].reverse()], alpha(C.ctrl, 0.16)); line(g, U, C.accent, 3.4); line(g, D, C.hyd, 3.4, last ? { dash: [8, 9] } : {}); const [x, y] = U[U.length - 1], y1 = D[D.length - 1][1]; disc(g, x, y, 5, C.accent); disc(g, x, y1, last ? 3 : 5, C.hyd); if (last) N(6, x, y, "tr"); else { N(4, x, y, Math.abs(y - y1) < 20 ? "t" : "r", { c: C.accent }); N(5, x, y1, "r", { c: C.hyd }); } }
  },
};
