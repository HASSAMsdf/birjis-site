// P129: one aircraft, five rulers. It flies from the sea over the coast and the hills. Each altitude starts from its own base: the sea, the ground that passes below, the altimeter's idea of the sea, the level of the standard pressure (under the sea today, a day of low
// pressure), and the air's density, which on this hot day puts the end of its ruler far above the aircraft: that is where it performs.
import { seg, lerp, alpha, mix, z1, tags, side, sky, line, poly, disc, dial, box, sun, fade, label } from "../draw.js";
// the ground under the flight, in shares of the aircraft's height: the sea bed, the coast, a hill, a lower hill
const hill = (d) => lerp(-0.4, 0.06 + 0.035 * Math.sin(d * 23), seg(d, 0.8, 0.96)) + 0.6 * Math.exp(-(((d - 1.28) / 0.13) ** 2)) + 0.26 * Math.exp(-(((d - 1.72) / 0.12) ** 2));
export default {
  id: "five_rulers", kind: "flight", dur: 26,
  labels: { "الحقيقي": "True", "المطلق": "Absolute", "المبين": "Indicated", "الضغطي": "Pressure", "الكثافي": "Density", "سطح البحر": "Sea level", "مستوى الضغط القياسي": "Standard pressure level", "كم الارتفاع؟": "How high?", "كأنها هنا": "As if here", "مقياس الارتفاع": "Altimeter" },
  facts: ["isa.sl_press_inhg"],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), S = (a, b) => seg(p, a, b), wide = W > H * 1.35, ya = H * 0.4, ys = H * 0.8, yd = H * 0.9, up = ys - ya, xa = W * (wide ? 0.2 : 0.19), len = Math.min(W * 0.33, H * 0.42), hot = S(0.78, 0.84), D = (x) => 0.55 + Math.min(p, 0.6) * 1.9 - x / W * 0.55, Y = (x) => ys - up * hill(D(x)) - 1;
    sky(g, 0, 0, W, ys, C); fade(g, hot, () => { g.fillStyle = alpha(C.accent, 0.12); g.fillRect(0, 0, W, ys); sun(g, W * 0.09, H * 0.12, 15 * z, C); });
    g.fillStyle = mix(C.bg, C.ctrl, 0.52); g.fillRect(0, ys, W, H - ys); const ls = [[0, H]]; for (let i = 0; i <= 80; i++) ls.push([W * i / 80, Y(W * i / 80)]); ls.push([W, H]); poly(g, ls, mix(C.bg, C.hyd, 0.24), mix(C.bg, C.hyd, 0.65), 1.8); line(g, [[0, ys], [W, ys]], C.ctrl, 2.4);
    line(g, [[0, ya], [W, ya]], alpha(C.ink, 0.5), 1.3, { dash: [3, 5] });
    // the rulers: [name, x, base, top, when, colour]
    const yi = ya + 9 * z, yh = H * 0.13, now = p < 0.13 ? -1 : p < 0.29 ? 0 : p < 0.47 ? 1 : p < 0.61 ? 2 : p < 0.77 ? 3 : 4, R = [["الحقيقي", 0.42, ys, ya, 0.14, C.ctrl], ["المطلق", 0, Y(xa), ya, 0.3, C.hyd], ["المبين", 0.57, ys, yi, 0.48, C.ink], ["الضغطي", 0.73, yd, yi, 0.62, C.sys], ["الكثافي", 0.89, yd, yh, 0.8, C.accent]];
    fade(g, S(0.62, 0.66), () => line(g, [[0, yd], [W, yd]], C.sys, 2.2, { dash: [8, 5] }));
    R.forEach(([t, u, b, e, a, c], i) => { const k = S(a, a + 0.07); if (k <= 0) return; const x = i === 1 ? xa : u * W, y = lerp(b, e, k), w = (i === now ? 9 : 6) * z, c1 = i === now ? c : alpha(c, 0.55); box(g, x - w / 2, y, w, b - y, 2, i === now ? alpha(c, 0.45) : alpha(c, 0.18), c1, 1.5); for (let n = 1, q = b - 11 * z; q > y + 3; q -= 11 * z, n++) line(g, [[x - w / 2, q], [x - w / 2 + w * (n % 5 ? 0.45 : 0.95), q]], c1, 1.2); for (const q of [b, y]) line(g, [[x - 9 * z, q], [x + 9 * z, q]], c1, 2.4);
      if (k > 0.9) T(t, x, i === 1 && now === 1 ? lerp(e, b, 0.68) : lerp(ya, ys, 0.5), { at: i === 1 ? "lr" : "c", d: 9 * z, c: i === now ? c : C.muted, bg: alpha(C.bg, 0.9) }); });
    side(g, xa, ya, len, 0, C, { prop: true });
    // the altimeter: with today's pressure, then with the standard one
    const da = S(0.48, 0.52) * (1 - S(0.77, 0.8)); fade(g, da, () => { const r = Math.min(ya * 0.4, 46 * z), x = W * 0.65, y = ya * 0.47, s = S(0.63, 0.69); dial(g, x, y, r, lerp(0.5, 0.63, s), C, { ticks: 10, c: s > 0 ? C.sys : C.ink }); s > 0.8 ? T(env.fact("isa.sl_press_inhg"), x - r, y, { at: "l", d: 7, raw: true, c: C.sys }) : s < 0.05 && T("مقياس الارتفاع", x - r, y, { at: "l", d: 7, c: C.ink }); });
    if (p < 0.135) T("كم الارتفاع؟", W * 0.65, ya, { at: "t", d: 12, c: C.ink, s: 15 }); if (p < 0.61) T("سطح البحر", W * 0.87, ys, { at: "b", d: 4, c: C.ctrl }); else if (p < 0.79) T("مستوى الضغط القياسي", W * 0.3, yd, { at: "b", d: 2, c: C.sys });
    fade(g, S(0.87, 0.9), () => { const l = len * 0.62, x = 0.89 * W - l * 0.5; line(g, [[x - l * 0.4, yh], [W, yh]], C.accent, 1.5, { dash: [4, 4] }); side(g, 0.89 * W - l * 0.75, yh, l, 0, C, { ghost: true, edge: C.accent, fill: alpha(C.accent, 0.15) }); T("كأنها هنا", 0.89 * W - l * 0.75, yh + l * 0.17, { at: "b", d: 3, c: C.accent }); });
  },
};
