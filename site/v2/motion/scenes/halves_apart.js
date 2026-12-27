// E251: a split wheel cut through its axle, seen from ahead (FAA-H-8083-31B, pp. 13-37, 13-84, 13-85). The air pushes the halves apart and the tie bolts hold them; with broken bolts only the axle nut is left, and when it is loosened
// the outer half flies along the axle. Then the job in its order: air out and the core after it, the bead broken with the bolts still tight, bearings, bolts, and the halves come apart by hand. Our own drawing, not a part drawing.
import { seg, segLin, lerp, alpha, mix, z1, tags, fade, poly, disc, line, arrow, tick, cross, curve } from "../draw.js";
export default {
  id: "halves_apart", kind: "explode", dur: 26,
  labels: { "الهواء": "Air", "براغي الربط": "Tie bolts", "النصف الداخلي": "Inboard half", "النصف الخارجي": "Outboard half", "برغي مكسور": "Broken bolt", "صامولة المحور": "Axle nut", "الخطر هنا": "Danger here", "قلب الصمام": "Valve core", "البراغي مشدودة": "Bolts still tight", "المكبس": "Press" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const s = Math.min(W / 204, H / 174), z = z1(W, H), T = tags(g, W, H, C, env), Y0 = H - 40 * s, two = p > 0.5, M = (x, r) => [W / 2 + x * s, Y0 - r * s], R = (a, d = 0, m = 1) => a.map(([x, r]) => M(x + d, r * m)), metal = mix(C.panel, C.struct, 0.62), rub = mix(C.bg, C.struct, 0.38), light = mix(C.panel, C.ink, 0.7);
    const crack = two ? 0 : seg(p, 0.18, 0.21), e = two ? 0 : seg(p, 0.375, 0.42), air = two ? 1 - segLin(p, 0.545, 0.61) : 1 - e, off = seg(p, 0.68, 0.72), b = seg(p, 0.74, 0.79), brg = seg(p, 0.82, 0.85), un = seg(p, 0.86, 0.895), c = seg(p, 0.9, 0.95), fly = Math.min(90, W / 2 / s - 42);
    const xo = e * fly + c * 30, xi = -e * 8 - c * 30, xt = e * fly * 0.42, loose = two ? 0 : seg(p, 0.335, 0.37) * 3, hot = two ? 0 : seg(p, 0.23, 0.27);
    fade(g, 1 - seg(p, 0.485, 0.499) + seg(p, 0.501, 0.515), () => {
      if (e > 0) for (const k of [0, 1]) { g.fillStyle = alpha(C.power, 0.17 * e); g.fillRect(k ? W / 2 + 54 * s : 0, 0, W / 2 - 54 * s, H); }
      // the leg, the axle and its nut
      fade(g, 1 - off, () => { const d = -40 * off; line(g, R([[-66, 0], [-90, 92]], d), metal, 11 * s); poly(g, R([[-70, 7], [50, 7], [50, -7], [-70, -7]], d), light, C.muted); poly(g, R([[-43, 14], [-35, 14], [-35, -14], [-43, -14]], d), metal, C.muted); });
      // the tyre with its bead, and the tube with its valve
      const half = [[35 - 10 * b, 57], [36 - 7 * b, 66], [44 - 9 * b, 74], [51 - 3 * b, 92], [43, 114], [24, 124]], out = curve([...half.map(([x, r]) => [-x, r]), [0, 127], ...half.reverse()]), n = out.length, inn = out.map((q, i) => { const A = out[Math.max(0, i - 5)], B = out[Math.min(n - 1, i + 5)], d = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, t = 7 + 4 * seg(q[1], 100, 122); return [q[0] + (B[1] - A[1]) / d * t, q[1] - (B[0] - A[0]) / d * t]; }), body = R(inn, xt);
      poly(g, body, alpha(C.sys, 0.08 + 0.3 * air), C.sys, 1.8); poly(g, [...R(out, xt), ...body.reverse()], rub, C.ink, 1.6); for (const k of [-1, 1]) disc(g, ...M(k * (31 - 10 * b) + xt, 60), 2.6 * s, light, C.ink, 1);
      if (air > 0.04) for (let i = 0; i < 16; i++) { const a = i * 2.4 + p * 30, q = M(Math.cos(a) * (8 + (i % 5) * 5), 80 + Math.sin(a * 1.3) * (5 + (i % 4) * 4)); disc(g, q[0] + xt * s, q[1], 1.5 * s, alpha(C.sys, 0.9 * air)); }
      for (const m of [1, -1]) {
        // each half: hub, web, seat for the bead and flange; the disc of the brake is on the inboard one
        for (const k of [-1, 1]) { const d = k > 0 ? xo : xi; poly(g, R([[0, 14], [34, 14], [34, 24], [10, 24], [10, 48], [42, 48], [42, 68], [37, 68], [36, 56], [0, 56]].map(([x, r]) => [x * k, r]), d, m), k > 0 ? metal : mix(C.panel, C.struct, 0.42), C.ink, 1.4); if (k < 0) poly(g, R([[-34, 24], [-52, 24], [-52, 46], [-47, 46], [-47, 19], [-34, 19]], d, m), light, C.muted, 1); fade(g, 1 - brg, () => poly(g, R([[20 * k, 7.5], [32 * k, 9], [32 * k, 14], [20 * k, 14]], d + k * 26 * brg, m), C.ctrl, C.muted, 1)); }
        // the tie bolts: whole, or in two pieces that leave with the halves
        const bc = mix(two || !crack ? C.accent : light, light, two ? 1 - 0.8 * b * (1 - un) : 0); fade(g, 1 - un, () => { for (const k of [-1, 1]) { const d = (k > 0 ? xo : xi) + un * 44, g0 = 1.6 * crack; poly(g, R([[g0 * k, 40], [10 * k, 40], [10 * k, 43], [17 * k, 43], [17 * k, 31], [10 * k, 31], [10 * k, 34], [g0 * k * 2, 34]], d, m), bc, C.bg, 1); } }); if (crack > 0 && !e) for (const k of [-1, 1]) line(g, R([[-3, 37 + 5 * k], [3, 37 - 5 * k]], 0, m), C.power, 2.6);
      }
      // the valve goes through the outboard half; its core comes out when the air has gone
      const st = R([[20, 58], [29, 46], [30, 43], [50, 43]], xt + (xo - xt) * (e ? 1 : 0)), core = two ? seg(p, 0.615, 0.64) : 0, gone = seg(p, 0.675, 0.695); line(g, st, C.sys, 4 * s); if (gone < 1) fade(g, 1 - gone, () => line(g, R([[46, 43], [55, 43]], xo + core * 26), C.ink, 2.4 * s));
      if (two && air > 0 && air < 1) for (let i = 0; i < 9; i++) { const u = (p * 34 + i / 9) % 1; disc(g, ...M(56 + u * 34, 43 + (i % 3 - 1) * u * 16), (1.4 + u * 1.6) * s, alpha(C.sys, (1 - u) * 0.9)); }
      fade(g, 1 - seg(p, 0.675, 0.695), () => poly(g, R([[35, 15], [46, 15], [46, -15], [35, -15]], e * fly * 1.1 + loose + 26 * seg(p, 0.675, 0.695)), hot ? mix(light, C.accent, hot) : light, C.ink, 1.4));
      // the push of the air on the halves, and the grip that holds them
      const f = air * seg(p, 0.03, 0.09) * (e ? 0 : 1); if (f > 0.05) for (const k of [-1, 1]) for (const r of [66, 78, 90]) arrow(g, ...M(12 * k, r), ...M((12 + 22 * f) * k, r), C.sys, 3.4, 9 * z);
      if (hot && !e) for (const k of [-1, 1]) arrow(g, ...M(k > 0 ? 66 : -62, 0), ...M(k > 0 ? 49 : -46, 0), C.accent, 4, 10 * z);
      const pr = seg(p, 0.72, 0.74) - seg(p, 0.8, 0.82); fade(g, pr, () => { for (const k of [-1, 1]) { const x = lerp(62, 45, b); poly(g, R([[x, 72], [x, 86], [x + 7, 86], [x + 7, 82], [x + 30, 82], [x + 30, 76], [x + 7, 76], [x + 7, 72]].map(([u, r]) => [u * k, r])), C.hyd, C.bg, 1); } });
      if (e > 0) for (let i = 0; i < 9; i++) { const a = 0.5 + i * 0.27, q = M(xi + 8 + xt * 0.5, 62); line(g, [[q[0] + Math.cos(a) * 14 * s, q[1] - Math.sin(a) * 14 * s], [q[0] + Math.cos(a) * (18 + 24 * e) * s, q[1] - Math.sin(a) * (18 + 24 * e) * s]], alpha(C.power, 0.8), 2.4); }
      T.keep([...M(-52, 127), 104 * s, 127 * s]); const nm = (t, x, r, k, o) => T(t, ...M(x, r), { at: k > 0 ? "r" : "l", d: 9 * z, lead: true, mw: W * 0.2, ...o });
      if (p < 0.16) { T("الهواء", ...M(0, 107), { at: "c", c: C.sys, bg: null, w: 700 }); nm("براغي الربط", 17, 37, 1, { c: C.accent, d: 42 * s }); if (p < 0.14) { nm("النصف الخارجي", 34, -19, 1); nm("النصف الداخلي", -52, -30, -1); } }
      if (crack > 0.5 && p < 0.33) { nm("برغي مكسور", 4, 37, 1, { c: C.power, d: 52 * s }); if (hot > 0.5) nm("صامولة المحور", 46, 14, 1, { c: C.accent }); }
      if (e > 0.9) for (const k of [-1, 1]) T("الخطر هنا", W / 2 + k * (W / 2 - 8), 16 * z, { at: k > 0 ? "l" : "r", d: 0, c: C.power, w: 700 });
      if (p > 0.53 && p < 0.675) nm("قلب الصمام", 52 + core * 26, 43, 1, { at: "b", d: 14 * z }); if (p > 0.735 && p < 0.8) { T("البراغي مشدودة", ...M(0, 0), { at: "c", c: C.accent, bg: null }); T("المكبس", ...M(74, 86), { at: "t", d: 6 * z, c: C.hyd }); }
      if (p > 0.955) tick(g, W - 22 * z, 22 * z, 13 * z, C); if (e > 0.95) cross(g, W / 2, 20 * z, 13 * z, C);
    });
  },
};
