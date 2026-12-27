// E166: one jet of water at three places. It cleans the skin, but runs into a bare static port; a cover sends it past. At a wheel it drives the grease out of the bearing, so a cloth goes there instead. At a moving joint
// new grease pushes the old grease and its water out; at the end the covers come off and are counted. On the real aircraft the place, under it (or beside it) a section through that place, outside on the left.
import { seg, lerp, alpha, mix, split, z1, tags, line, poly, disc, box, fade, path, dial, cross, tick } from "../draw.js";
const OPEN = ["pitot_mast", "static_port", "stall_warning_inlet", "cooling_air_inlet"], PORT = "static_port", TIRE = "main_wheel_tire", LINK = "torque_links";
const N = Object.entries({ "فتحة الضغط الساكن": "Static port", "ماء محبوس": "Trapped water", "غطاء": "Cover", "الأنبوب جاف": "The tube is dry", "الشحم يخرج": "Grease goes out", "الماء يدخل": "Water goes in", "قماش وصابون": "Cloth and soap", "الشحم باقٍ": "Grease stays", "شحم جديد": "New grease", "القديم وماؤه": "Old grease and water", "نقطة التشحيم": "Grease fitting", "مفتوحة ونظيفة": "Open and clean", "العجلة": "Wheel", "وصلة متحركة": "Moving joint" });
const cut = (W, H) => split(W, H, W > H * 1.35 ? 0.52 : 0.47), part = (p) => (p < 0.36 ? 0 : p < 0.7 ? 1 : p < 0.885 ? 2 : 3), done = (p, i) => seg(p, 0.9 + i * 0.018, 0.92 + i * 0.018);
export default {
  id: "wash_jet", kind: "model", dur: 26, three: "aircraft", labels: Object.fromEntries(N), facts: [],
  rect: (W, H) => cut(W, H)[0],
  view: (p, C) => { const k = part(p), g = {}; (k === 1 ? [TIRE] : k === 2 ? [LINK] : k || p > 0.17 ? OPEN : [PORT]).forEach((i, n) => (g[i] = k > 2 && done(p, n) > 0.5 ? C.hyd : C.accent)); return { glow: g, cam: { fit: ["cowl_lower", TIRE, "wing_strut", "pitot_mast"], side: "L", dir: [0.62, 0.02, -1], k: 0.86, fov: 28 } }; },
  over(g, W, H, p, C, env) {
    const [A, B] = cut(W, H), z = z1(W, H), T = tags(g, W, H, C, env), k = part(p), s = (B[2] - 16) / 100, h = Math.min((B[3] - 14) / s, 84), X = (x) => B[0] + 8 + x * s, Y = (y) => B[1] + (B[3] - h * s) / 2 + y * s, q = h / 2, K = Math.min(h / 56, 1.4), wet = C.ctrl, tg = [];
    const P = (pts, f, e = C.ink) => poly(g, pts.map(([x, y]) => [X(x), Y(y)]), f, e, 1.2), R = (x, y, w, t, f, e) => P([[x, y], [x + w, y], [x + w, y + t], [x, y + t]], f, e), D = (x, y, r, c) => disc(g, X(x), Y(y), r * s, c), metal = mix(C.panel, C.struct, 0.6), old = mix(C.bg, C.accent, 0.42), pale = mix(C.panel, C.ink, 0.7), rod = mix(C.panel, C.struct, 0.88), say = (...a) => tg.push(a);
    // the jet: from its nozzle at the height a to the place (x, b) and the splash falling from it
    const jet = (a, x, b, on) => fade(g, on, () => { P([[-1, a - 3], [7, a - 1.6], [7, a + 1.6], [-1, a + 3]], C.muted); P([[7, a - 0.8], [x, b - 4], [x, b + 4], [7, a + 0.8]], alpha(wet, 0.32), 0); for (let i = 0; i < 24; i++) { const u = (i / 24 + p * 14) % 1, r = (i * 0.37) % 1; i % 2 ? D(lerp(7, x, u), lerp(a, b + (r - 0.5) * 7, u), 0.6, wet) : D(x - 1 - r * 5, b + 4 + u * h * 0.6, 0.5, alpha(wet, 0.8)); } });
    box(g, X(0), Y(0), 100 * s, h * s, 8, mix(C.bg, C.panel, 0.7), C.line, 1.3); g.save(); g.beginPath(); g.rect(X(0), Y(0), 100 * s, h * s); g.clip();
    if (k % 3 === 0) {
      // the skin with the port, its tube down to the lowest point and up to the instrument
      const end = k > 2, two = p > 0.17, y = h * 0.4, low = h * 0.8, m = two ? seg(p, 0.215, 0.32) : seg(p, 0.005, 0.12), c = end ? 1 - done(p, 1) : two ? seg(p, 0.18, 0.21) : 0, v = two ? 0 : seg(p, 0.05, 0.13), r = Math.min(11, h * 0.3), t = path([[33, y], [47, y], [47, low], [68, low], [68, h * 0.36], [76, h * 0.36]].map(([a, b]) => [X(a), Y(b)]));
      line(g, t.part(0, 1), C.muted, 6.4 * s); line(g, t.part(0, 1), mix(C.bg, C.panel, 0.4), 4.6 * s);
      if (v) line(g, t.part(0.02, lerp(0.03, t.u(3) + 0.1, v)), wet, 4.4 * s, { cap: "butt" });
      R(29, -2, 4, y, metal); R(29, y + 2, 4, h, metal); dial(g, X(86), Y(h * 0.36), r * s, 0.3, C, { c: v > 0.6 ? C.power : C.ink });
      if (!end) for (let i = 0; i < 26; i++) { const u = (i + 0.5) / 26; u > m && Math.abs(u * h - y) > 2.6 && D(28.2 - (i * 0.43) % 1, u * h, 1.5 + (i * 0.7) % 1.1, old); }
      fade(g, c, () => { const x = lerp(12, 26.4, c); R(x, y - 5, 2.8, 10, C.accent); P([[x, y + 1], [x - 7, y + 11], [x - 4.4, y + 12], [x + 1, y + 4]], C.accent, 0); }); if (!end) jet(lerp(3, h - 5, m), 28, lerp(3, h - 5, m), seg(m, 0, 0.04) * (1 - seg(m, 0.95, 1)));
      if (v > 0.6) { cross(g, X(57.5), Y(low), 8 * z, C); say(1, 57.5, low, "tb", wet, 13); } if (two && !end && m > 0.6) say(3, 57.5, low, "tb", C.hyd, 12); if (c > 0.8) say(2, 24, y - 5, "t", C.accent, 8); if (end && c < 0.1) { tick(g, X(18), Y(y), 9 * z, C); say(11, 18, y, "bt", C.hyd, 16); }
    } else if (k < 2) {
      // half a wheel hub on its axle: the seal, the tapered bearing in its grease, the same above and below
      const cloth = p > 0.55, m = cloth ? 0 : seg(p, 0.41, 0.52), w = seg(p, 0.58, 0.67), on = cloth ? 0 : seg(p, 0.375, 0.4) * (1 - seg(p, 0.535, 0.55)), a = lerp(34, 74, m), cy = lerp(q - 24 * K, q + 17 * K, w);
      for (const d of [-1, 1]) { const Q = (pts, f, e) => P(pts.map(([x, y]) => [x, q + d * y * K]), f, e), bar = (x, y, x2, y2, f, e) => Q([[x, y], [x2, y], [x2, y2], [x, y2]], f, e); bar(34, 4, 80, 16.5, alpha(C.accent, 0.62), 0); if (m) bar(34, 4, a, 16.5, mix(C.bg, wet, 0.75), 0);
        Q([[44, 4], [68, 4], [68, 6.4], [44, 9]], metal); Q([[46, 9.2], [66, 7], [66.6, 12.2], [46.6, 14]], pale); Q([[44, 14.4], [68, 12.6], [68, 16.5], [44, 16.5]], metal); bar(28, 16.5, 101, 23, metal); bar(31, 4.6, 34, 16.5, mix(C.bg, C.ink, 0.35));
        for (let i = 0; i < 4; i++) { const y = q + d * (18 + i * 1.5) * K; if (!cloth || y > cy + 6) D(27.3 - (i % 2), y, 1.7, old); } }
      R(22, q - 3.8 * K, 90, 7.6 * K, rod); if (m) for (let i = 0; i < 9; i++) { const u = (i / 9 + p * 14) % 1; D(31 - u * 15, q + (i % 2 ? 8 : -8) * K + u * u * h * 0.32, 1, C.accent); } jet(q - 7 * K, 31, q - 7 * K, on);
      if (cloth) { box(g, X(13), Y(cy - 9), 14 * s, 18 * s, 5 * s, pale, C.ink, 1.3); for (let i = 0; i < 9; i++) D(27 + (i * 0.7) % 2, cy + ((i * 0.37) % 1 - 0.5) * 16, 0.6, C.ink); w > 0.9 && say(6, 14, cy - 9, "t", C.ink, 9); say(7, 57, q - 20 * K, "tb", C.accent, 1); }
      else { m > 0.3 && say(4, 21, q + 12 * K, "b", C.accent, 10); m > 0.55 && say(5, 57, q - 20 * K, "tb", wet, 1); }
    } else {
      // a pin in its bush: old grease with water in it, the fitting above, new grease from the gun
      const m = seg(p, 0.76, 0.83), top = q - 16 * K, a = 32 * seg(m, 0.25, 1), out = 1 - seg(p, 0.865, 0.88), n = top - 5 - 12 * (1 - seg(p, 0.71, 0.75)) - 14 * (1 - out), e = seg(m, 0.45, 0.8) * out; R(18, top, 64, 32 * K, metal); R(18, q - 8 * K, 64, 16 * K, old, 0); for (let i = 0; i < 9; i++) Math.abs(i * 7 - 28) > a && D(22 + i * 7, q + (i % 2 ? 6.5 : -6.5) * K, 1.2, wet);
      R(50 - a, q - 8 * K, 2 * a, 16 * K, C.accent, 0); R(47.6, top, 4.8, 8 * K, m ? C.accent : old, 0); R(6, q - 5 * K, 88, 10 * K, rod); P([[46, top], [54, top], [52.4, top - 5], [47.6, top - 5]], metal); P([[45, n - 20], [55, n - 20], [54, n], [46, n]], pale);
      if (e > 0) for (const x of [-1, 1]) for (const y of [-1, 1]) for (let i = 0; i < 3; i++) { D(50 + x * (34 + i * 2.2), q + y * (6.6 + i) * K + i * e * 3, (2.6 - i * 0.5) * e, old); D(50 + x * (36 + i * 2.2), q + y * (7 + i) * K + i * e * 3, e, wet); }
      if (e > 0.5) say(9, 80, q + 16 * K, "b", C.ink, 9); m > 0.4 ? say(8, 34, q + 16 * K, "b", C.accent, 9) : say(10, 54, top - 4, "r", C.ink, 10);
    }
    g.restore();
    // on the aircraft: the same jet comes to the lit place, from the viewer's side (the two tires are one mesh with its middle under the belly, so the left one is found from the height between the port and the wheels)
    const nm = (id, n, on) => { const o = env.at(PORT, "L"), t = env.at(id, "L"); if (!o || !t) return; if (n === 12) { const d = t[1] - o[1]; t[0] += d * 0.95; t[1] += d * 0.22; } fade(g, on, () => { const a = t[0] - 66 * z, b = t[1] + 18 * z; line(g, [[a - 10 * z, b + 2.7 * z], [a, b]], C.muted, 6 * z); line(g, [[a, b], t], alpha(wet, 0.5), 4 * z); for (let i = 0; i < 9; i++) { const u = (i / 9 + p * 14) % 1; disc(g, lerp(a, t[0], u), lerp(b, t[1], u) + ((i * 0.37) % 1 - 0.5) * 9 * z * u, 1.8 * z, wet); } disc(g, ...t, 10 * z, null, C.ink, 1.6); }); T(N[n][0], ...t, { at: W > H ? "br" : "rb", d: 24 * z, c: C.accent, lead: true }); };
    if (!k) nm(PORT, 0, p < 0.17 ? 1 - seg(p, 0.15, 0.17) : seg(p, 0.215, 0.23) * (1 - seg(p, 0.33, 0.35))); if (k === 1) nm(TIRE, 12, p > 0.55 ? 0 : seg(p, 0.375, 0.4) * (1 - seg(p, 0.535, 0.55))); if (k === 2) nm(LINK, 13, 0);
    if (k > 2) OPEN.forEach((id, i) => { const v = env.at(id, "L"); v && fade(g, done(p, i), () => tick(g, v[0] + 12 * z, v[1] - 10 * z, 7 * z, C)); });
    for (const [n, x, y, at, c, d] of tg) T(N[n][0], X(x), Y(y), { at, c, d });
  },
};
