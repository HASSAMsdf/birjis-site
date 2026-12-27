// P220: one flight flown twice, light and heavy, with the same engine. The camera pulls back from the runway (two flags where the wheels leave, the ratio of the two table numbers) to the climb over a hill and to the two ceilings;
// then a cut to the glide: the same path for both, the heavy one is only faster on it; then the landing roll. The profiles are only drawn; the glide line is one line for both on purpose.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, side, line, arrow, poly, sky, land, ground, fade } from "../draw.js";
const A = [7.05, 60, 24, 93], B = [9.95, 72, 19, 93.8], TD = 88;   // [wheels leave, length of the climb, ceiling, stop]
const alt = (q, x) => { const u = cl((x - q[0]) / q[1], 0, 1); return q[2] * (1 - (1 - u) ** 2); }, glide = (x) => Math.max(0, (TD - x) * 1.1);
const at0 = (k, p) => { for (let i = 1; i < k.length; i++) if (p <= k[i][0]) { const [a, x, e] = k[i - 1], u = segLin(p, a, k[i][0]); return lerp(x, k[i][1], e === 1 ? u * u : e === 2 ? 1 - (1 - u) ** 2 : u); } return k[k.length - 1][1]; };
const KA = [[0.03, 0, 1], [0.125, 7.05], [0.19, 13], [0.25, 19], [0.4, 41], [0.6, 78], [0.6249, 80], [0.625, 70], [0.78, 77.5], [0.8049, 79], [0.805, 85.4], [0.86, 88, 2], [0.95, 93]], KB = [[0.03, 0, 1], [0.17, 9.95], [0.19, 11], [0.25, 17], [0.4, 40.4], [0.6, 71], [0.6249, 73], [0.625, 70], [0.78, 82], [0.8049, 83.6], [0.805, 84.8], [0.86, 88, 2], [0.95, 93.8]];
const V = [[-1.5, 14.5, 0.35, 9], [-2, 50, 0.8, 25], [-2, 98, 2.4, 26], [67, 91, 0.35, 23], [84, 96, 0.35, 9]];   // the camera's views: from, to, height to width, highest point
export default {
  id: "one_flight_twice", kind: "flight", dur: 24,
  labels: { "خفيفة": "Light", "ثقيلة": "Heavy", "سقفها أوطأ": "Lower ceiling", "المسار نفسه": "Same path", "تل": "Hill", "لمستا هنا": "Both touch here", "الوزن": "Weight" },
  facts: ["perf.sf_roll_light", "perf.sf_roll_heavy"],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), cA = C.accent, cB = C.sys, o = { w: 700 }, k1 = seg(p, 0.195, 0.26), k2 = seg(p, 0.42, 0.5), v = (i) => { const f = (w) => { const kx = W * 0.94 / (w[1] - w[0]); return [w[0], kx, Math.min(H * 0.58 / w[3], kx * w[2])][i]; }; return p < 0.625 ? lerp(lerp(f(V[0]), f(V[1]), k1), f(V[2]), k2) : f(p < 0.805 ? V[3] : V[4]); };
    const x0 = v(0), kx = v(1), ky = v(2), down = p > 0.625, end = p > 0.805, y0 = H * (down ? (end ? 0.62 : 0.8) : lerp(0.62, 0.78, k1)), dy = down && !end ? 0 : 20 * z, X = (x) => W * 0.97 - (x - x0) * kx, Y = (h, b) => y0 + (b ? dy : 0) - h * ky, len = 46 * z, gy = ground(len), cut = Math.min(cl(Math.abs(p - 0.625) / 0.014, 0, 1), cl(Math.abs(p - 0.805) / 0.014, 0, 1));
    sky(g, 0, 0, W, H, C, { top: 0.08, low: 0.2 });
    fade(g, cut, () => {
      if (p > 0.19 && p < 0.625) { const q = []; for (let i = 0; i <= 20; i++) q.push([X(lerp(31, 50, i / 20)), Y(6.2 * Math.sin(i / 20 * Math.PI) ** 1.3)]); poly(g, q, mix(C.bg, C.hyd, 0.34), mix(C.bg, C.hyd, 0.55)); }
      land(g, 0, y0, W, H - y0, C); for (const [a, b] of [down ? [86, 98] : [-3, 15]]) for (const s of [0, dy]) { const l = Math.min(X(a), W), r = Math.max(X(b), 0); if (l > r) { g.fillStyle = mix(C.panel, C.struct, 0.55); g.fillRect(r, y0 + s, l - r, 5 * z); } }
      const kc = down ? 0 : seg(p, 0.5, 0.54); if (kc > 0) fade(g, kc, () => { line(g, [[X(58), Y(24)], [X(97), Y(24)]], alpha(cA, 0.7), 1.6, { dash: [6, 5] }); line(g, [[X(58), Y(19, 1)], [X(97), Y(19, 1)]], alpha(cB, 0.8), 1.6, { dash: [6, 5] }); });
      const flag = (x, b, c, h, k) => { if (k > 0) fade(g, k, () => { line(g, [[X(x), Y(0, b)], [X(x), Y(0, b) - h]], c, 2.2 * z); poly(g, [[X(x), Y(0, b) - h], [X(x) - 13 * z, Y(0, b) - h + 5 * z], [X(x), Y(0, b) - h + 10 * z]], c); }); };
      const near = 1 - seg(p, 0.2, 0.23), xs = [at0(KA, p), at0(KB, p)] ; if (near > 0) { flag(7.05, 0, cA, 52 * z, near * seg(p, 0.115, 0.13)); flag(9.95, 1, cB, 52 * z, near * seg(p, 0.16, 0.175)); } if (end) { line(g, [[X(TD), y0], [X(TD), y0 + dy + 5 * z]], C.ink, 3); }
      [[A, xs[0], cA, 0], [B, xs[1], cB, 1]].forEach(([Q, x, c, b]) => {
        const F = (v) => (down ? glide(v) : alt(Q, v)), s0 = !down ? 0 : end ? 84 : 70, q = []; for (let i = 0; i <= 50; i++) { const s = lerp(s0, x, i / 50); q.push([X(s), Y(F(s), b)]); } if (dy) line(g, q, c, 2.4 * z); else if (!b) line(g, [[X(66), Y(glide(66))], [X(TD), y0]], alpha(C.ink, 0.7), 1.8, { dash: [7, 5] });
        const h = F(x), sl = (F(x + 0.4) - F(x - 0.4)) / 0.8, y = Y(h, b) - gy, up = h > 0.02; arrow(g, X(x), y + len * 0.1, X(x), y + len * 0.1 + (b ? 30 : 17) * z, C.ink, 2.6 * z, 8 * z);
        side(g, X(x), y, len, up ? cl(Math.atan2(sl * ky, kx) * 57.3, -14, 16) : 0, C, { prop: !down, hi: { wing: c } });
        const lf = b && (end || p < 0.196); if (!down || end || p > 0.695) T(b ? "ثقيلة" : "خفيفة", X(x) - (lf ? len * 0.5 : 0), y - (lf ? 0 : len * 0.2), { at: lf ? "l" : dy ? "t" : b ? "tl" : "tr", d: 5, c, ...o });
      });
      if (near > 0.5 && p > 0.175) { T(env.fact("perf.sf_roll_light"), X(7.05) + 8 * z, y0 + dy + 5 * z, { at: "b", d: 5, c: cA, ...o }); T(env.fact("perf.sf_roll_heavy"), X(9.95) + 8 * z, y0 + dy + 5 * z, { at: "b", d: 5, c: cB, ...o }); }
      if (k1 > 0.999 && k2 < 0.1) T("تل", X(45), Y(1.6), { at: "c", c: C.ink }); if (p < 0.2) T("الوزن", X(xs[1]), Y(alt(B, xs[1]), 1) + 24 * z, { at: "l", d: 7, c: C.ink }); if (kc > 0.8) T("سقفها أوطأ", X(86), Y(19, 1), { at: "b", d: 6, c: cB, ...o });
      if (p > 0.66 && p < 0.79) T("المسار نفسه", X(73.5), Y(glide(73.5)), { at: "br", d: 9, c: C.ink, ...o }); if (p > 0.87) T("لمستا هنا", X(TD), y0 + dy + 5 * z, { at: "b", d: 5, c: C.ink });
    });
  },
};
