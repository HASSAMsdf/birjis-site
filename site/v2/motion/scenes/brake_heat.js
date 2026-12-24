// P026: two taxi runs to the same holding position. Above, too much power and the feet kept on the brakes: the disc gets hotter and hotter, the brake weakens and the aircraft rolls past the line.
// Below, little power, a walking pace and short presses: the disc cools between them and the aircraft stops at the line.
import { cl, seg, lerp, alpha, mix, z1, tags, side, ground, land, line, disc, box, bar, cross, tick, person, PI2 } from "../draw.js";
const test = (p) => seg(p, 0.05, 0.07) - seg(p, 0.1, 0.12);
const RUN = [ // place 0..1 of the way (the line is at 0.8), brake 0..1, power, heat 0..1
  { x: (p) => lerp(0, 0.72, cl((p - 0.03) / 0.5, 0, 1) ** 1.15) + 0.28 * seg(p, 0.5, 0.78) * 0.98, b: (p) => test(p) * 0.4 + 0.6 * seg(p, 0.18, 0.22) + 0.4 * seg(p, 0.5, 0.54), t: (p) => 0.25 + 0.5 * seg(p, 0.14, 0.2) - 0.7 * seg(p, 0.56, 0.6), h: (p) => 0.08 * test(p) + seg(p, 0.18, 0.56), },
  { x: (p) => 0.78 * (0.9 * cl((p - 0.03) / 0.85, 0, 1) + 0.1 * seg(p, 0.6, 0.9)), b: (p) => 0.4 * test(p) + 0.6 * (seg(p, 0.38, 0.4) - seg(p, 0.44, 0.46)) + 0.75 * seg(p, 0.8, 0.84), t: (p) => 0.25 - 0.19 * seg(p, 0.74, 0.8), h: (p) => 0.08 * test(p) + 0.2 * (seg(p, 0.38, 0.45) - seg(p, 0.46, 0.66)) + 0.2 * (seg(p, 0.8, 0.88) - 0.4 * seg(p, 0.9, 1)), },
];
export default {
  id: "brake_heat", kind: "diagram", dur: 20,
  labels: { "مكبح مستمر": "Brake kept on", "ضغطات قصيرة": "Short presses", "الخانق": "Throttle", "المكبح": "Brake", "القرص": "Disc", "نقطة الانتظار": "Holding position", "ضعف المكبح": "Brake fade" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, z = z1(W, H), T = tags(g, W, H, C, env), h = H / 2;
    RUN.forEach((r, i) => {
      const y0 = i * h, gy = y0 + h - 14 * z, x = r.x(p), b = r.b(p), t = r.t(p), q = r.h(p), len = Math.min(W * 0.42, h * 0.98), XL = W * 0.2, X = lerp(W - len * 0.66, XL + len * 0.36 - len * 0.045, x / 0.8);
      g.fillStyle = mix(C.bg, C.hyd, 0.12); g.fillRect(0, gy, W, y0 + h - gy); g.fillStyle = mix(C.panel, C.struct, 0.5); g.fillRect(0, gy, W, 7 * z); line(g, [[XL, gy + 3.5 * z], [XL, gy - 30 * z]], C.accent, 2.4 * z, { dash: [5, 4] }); line(g, [[XL - 5 * z, gy + 3.5 * z], [XL + 5 * z, gy + 3.5 * z]], C.accent, 6 * z, { cap: "butt" });
      side(g, X, gy - ground(len), len, i ? 0 : -1.2 * seg(p, 0.52, 0.56), C, { prop: true }); if (i) { person(g, X + len * 0.36, gy + 5 * z, len * 0.23, C, { face: -1, walk: x * 60, c: C.ink }); line(g, [[0, y0], [W, y0]], C.line, 2); }
      // the disc, close up: hotter, brighter; its pads close on it with the pedal
      const hot = q < 0.5 ? mix(C.struct, C.accent, q * 2) : mix(C.accent, C.power, q * 2 - 1), R = Math.min(h * 0.2, 34 * z), dx = W - R * 1.7, dy = y0 + R * 1.42, a = x * 34; if (q > 0.12) for (const k of [1.35, 1.18]) disc(g, dx, dy, R * k, alpha(hot, 0.2 * q)); disc(g, dx, dy, R, mix(C.panel, hot, 0.35 + 0.6 * q), C.ink, 1.5); disc(g, dx, dy, R * 0.45, C.panel, C.ink, 1.3); for (let k = 0; k < 6; k++) { const u = a + k * PI2 / 6; disc(g, dx + Math.cos(u) * R * 0.72, dy + Math.sin(u) * R * 0.72, R * 0.08, C.bg); }
      const gap = R * 0.14 * (1 - cl(b * 3, 0, 1)); box(g, dx - R * 1.24 - gap, dy - R * 0.42, R * 0.7, R * 0.84, 4, b > 0.05 ? C.hyd : mix(C.panel, C.struct, 0.8), C.ink, 1.5); line(g, [[dx - R * 1.24 - gap, dy], [dx - R * 1.6 - gap, dy]], b > 0.05 ? C.hyd : C.muted, 3 * z);
      // throttle and brake, as much as the pilot gives
      const bw = W * (wide ? 0.2 : 0.23), bx = W * 0.3, by = y0 + R * 0.95; [["الخانق", t, C.accent], ["المكبح", b, C.hyd]].forEach(([n, v, c], k) => { const Y = by + k * 21 * z; bar(g, bx, Y, bw, 11 * z, v, C, { c }); T(n, bx, Y + 5.5 * z, { at: "l", d: 5, c: C.ink }); });
      T.keep([dx - R * 1.3, dy - R * 1.1, R * 2.4, R * 2.2]); T(i ? "ضغطات قصيرة" : "مكبح مستمر", bx + bw / 2, by - 13 * z, { at: "c", c: i ? C.hyd : C.accent, w: 700 }); if (i === 0) { T(p > 0.56 ? "ضعف المكبح" : "القرص", dx, dy + R, { at: "b", d: 4, c: p > 0.56 ? C.power : C.muted }); if (p < 0.5) T("نقطة الانتظار", XL, gy - 30 * z, { at: "t", d: 3, c: C.accent }); }
      if (i === 0 && p > 0.72) cross(g, XL * 0.42, y0 + 20 * z, 11 * z, C); if (i && p > 0.9) tick(g, XL * 0.42, y0 + 20 * z, 11 * z, C);
    });
  },
};
