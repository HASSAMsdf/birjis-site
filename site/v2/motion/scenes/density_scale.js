// E101: a balance: cubes of one size, lead against aluminum; the aluminum grows until the beam is level; the lead fits in the nose of the aileron, the same weight in aluminum does not; warm fuel takes more room and weighs the same.
import { seg, lerp, alpha, mix, z1, tags, fade, poly, disc, box, line, cross, tick, sun, tank } from "../draw.js";
export default {
  id: "density_scale", kind: "diagram", dur: 18,
  labels: { "رصاص": "Lead", "ألمنيوم": "Aluminum", "الوزن نفسه": "Same weight", "خط المفصلة": "Hinge line", "الجنيح": "Aileron", "وقود بارد": "Cold fuel", "وقود دافئ": "Warm fuel", "الحجم نفسه": "Same volume" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), wide = W / H > 1.35, u = Math.min(W / 3.4, H / 3.1), x0 = W / 2, y0 = H * 0.16, L = Math.min(W * 0.28, u * 1.5), lead = mix(C.struct, C.bg, 0.45), alu = mix(C.struct, C.ink, 0.35);
    const grow = seg(p, 0.26, 0.42), tilt = seg(p, 0.05, 0.18) * (1 - seg(p, 0.27, 0.44)) * 0.24, ail = seg(p, 0.5, 0.56) - seg(p, 0.76, 0.81), fuel = seg(p, 0.79, 0.84), s0 = u * 0.42;
    const cube = (x, y, s, c, a = 1) => { const d = s * 0.32, e = alpha(C.ink, 0.75 * a); poly(g, [[x - s / 2, y - s], [x - s / 2 + d, y - s - d], [x + s / 2 + d, y - s - d], [x + s / 2, y - s]], mix(c, C.ink, 0.25), e, 1.2); poly(g, [[x + s / 2, y], [x + s / 2 + d, y - d], [x + s / 2 + d, y - s - d], [x + s / 2, y - s]], mix(c, C.bg, 0.3), e, 1.2); box(g, x - s / 2, y - s, s, s, 1, c, e, 1.2); };
    // the balance
    fade(g, 1 - ail, () => {
      const by = H * 0.93, drop = H * 0.52; line(g, [[x0, y0], [x0, by]], C.struct, 6 * z); line(g, [[x0 - u * 0.4, by], [x0 + u * 0.4, by]], C.struct, 7 * z);
      const e = [-1, 1].map((k) => [x0 + k * L * Math.cos(tilt), y0 - k * L * Math.sin(tilt)]); line(g, e, C.ink, 5 * z); disc(g, x0, y0, 7 * z, C.panel, C.ink, 2);
      const pw = u * 0.62; e.forEach(([x, y], i) => { const Y = y + drop; line(g, [[x - pw, Y], [x, y], [x + pw, Y]], C.muted, 1.4); line(g, [[x - pw * 1.12, Y], [x + pw * 1.12, Y]], C.ink, 3.5 * z);
        if (p < 0.8) { const s = i ? s0 * lerp(1, 1.616, grow) : s0; cube(x - s * 0.12, Y - 2, s, i ? alu : lead); T(i ? "ألمنيوم" : "رصاص", x, Y, { at: "b", d: 7 * z, c: i && grow > 0.1 ? C.accent : C.ink }); }
        else fade(g, fuel, () => { const hot = i ? 0 : seg(p, 0.85, 0.96), h = u * 0.92, w = u * 0.62, lv = lerp(0.6, 0.74, hot); tank(g, x - w / 2, Y - h - 2, w, h, lv, C, C.fuel); line(g, [[x - w / 2 - 7, Y - 2 - h * 0.6], [x + w / 2 + 7, Y - 2 - h * 0.6]], alpha(C.ink, 0.7), 1.4, { dash: [4, 4] });
          if (!i && hot > 0.02) fade(g, hot, () => sun(g, x, Y + u * 0.27, u * 0.1, C)); T(hot > 0.3 ? "وقود دافئ" : "وقود بارد", x, Y - h, { at: "t", d: 5 * z, c: hot > 0.3 ? C.accent : C.ink, mw: W / 2 - 24 }); }); });
      const lvl = Math.abs(tilt) < 0.01 && (p > 0.43 && p < 0.5 || p > 0.9), t = p > 0.02 && p < 0.25 ? "الحجم نفسه" : lvl ? "الوزن نفسه" : ""; if (t) T(t, x0, y0 + H * 0.17, { at: "c", c: C.accent, mw: 2 * L - 2 * u * 0.2, bg: C.bg });
    });
    // the front of the aileron, cut across: a bar of lead and a bar of aluminum of the same weight and the same length
    fade(g, ail, () => {
      const w = W * (wide ? 0.8 : 0.9), h = Math.min(w * 0.3, H * 0.4), X = (v) => (W - w) / 2 + v * w, cy = H * 0.52, Y = (v) => cy + v * h, up = (v) => -0.5 * Math.sqrt(Math.min(1, v / 0.2)) * (v < 0.2 ? 1 : 1 - (v - 0.2) / 0.82), N = 40, a = [], b = [];
      for (let i = 0; i <= N; i++) { const v = (i / N) ** 1.6; a.push([X(v), Y(up(v))]); b.unshift([X(v), Y(-up(v) * 0.72)]); } poly(g, [...a, ...b], mix(C.panel, C.struct, 0.28), C.ink, 2.2);
      const hx = X(0.25), hy = Y(-0.2), q = h * 0.36, inL = seg(p, 0.56, 0.62), tryA = seg(p, 0.64, 0.7), lx = lerp(X(0.5), X(0.13), inL), ly = lerp(Y(-1.05), Y(-0.02), inL); disc(g, hx, hy, 5 * z, C.panel, C.ink, 2); line(g, [[hx, Y(-0.95)], [hx, Y(0.72)]], alpha(C.ctrl, 0.9), 1.6, { dash: [6, 5] });
      box(g, lx - q / 2, ly - q / 2, q, q, 2, lead, C.accent, 2.4); if (inL > 0.95) tick(g, lx, ly, q * 0.26, C);
      const Q = q * 2.054, ax = X(0.13) + (1 - tryA) * w * 0.55, ay = Y(-0.02) + (1 - tryA) * h * 1.35; if (tryA > 0) fade(g, Math.min(1, tryA * 3), () => { box(g, ax - Q / 2, ay - Q / 2, Q, Q, 2, alpha(alu, 0.22), C.caution, 2.4); if (tryA > 0.95) cross(g, ax + Q / 2, ay + Q / 2, h * 0.12, C, C.caution); });
      T.keep([X(0), Y(-0.55), w * 0.4, h * 1.1]); T("الجنيح", X(0.6), Y(-0.36), { at: "t", d: 6, c: C.ink }); T("خط المفصلة", hx, Y(-0.95), { at: "t", d: 4, c: C.ctrl }); if (inL > 0.9) { if (tryA < 0.1) T("رصاص", lx, Y(0.72), { at: "bB", d: 6, c: C.accent }); else { line(g, [[lx, ly - q / 2], [lx, Y(-0.62)]], alpha(C.accent, 0.8), 1.4); T("رصاص", lx - 6, Y(-0.62), { at: "t", d: 2, c: C.accent }); } } if (tryA > 0.95) T("ألمنيوم", ax, ay + Q / 2, { at: "bB", d: 8 });
    });
  },
};
