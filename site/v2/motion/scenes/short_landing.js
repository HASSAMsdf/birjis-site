// P082: two landings over the same trees, seen from above with their shadows (the shadow comes nearer as the aircraft comes down). The one at the exact speed touches on the chosen
// point, raises its flaps and stops; the one that is a little faster floats past the point and goes around at the decision line.
import { seg, lerp, alpha, mix, z1, tags, top, line, disc, poly, rr, label, tick, fade, wheel, arrow, D2R } from "../draw.js";
const kf = (p, k) => { let i = 0; while (i < k.length - 2 && p > k[i + 1][0]) i++; return lerp(k[i][1], k[i + 1][1], seg(p, k[i][0], k[i + 1][0])); };
const PT = 0.47, DEC = 0.66, lin = (p, k) => { let i = 0; while (i < k.length - 2 && p > k[i + 1][0]) i++; const [a, b] = [k[i], k[i + 1]]; return lerp(a[1], b[1], Math.min(1, Math.max(0, (p - a[0]) / (b[0] - a[0])))); };
export default {
  id: "short_landing", kind: "flight", dur: 22,
  labels: { "السرعة الدقيقة": "Exact speed", "أسرع قليلاً": "A little faster", "النقطة المختارة": "Chosen point", "نقطة القرار": "Decision point", "يطفو": "Floating", "إعادة المحاولة": "Go-around", "الحمل على العجلات": "Load on the wheels", "العائق": "Obstacle", "سحب القلابات": "Flaps up", "العجلة غير مقفلة": "Wheel not locked" },
  facts: ["speed.short_approach"],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), wide = W / H > 1.35, N = wide ? W : H, D = wide ? H / 2 : W / 2, len = Math.min(N * 0.17, D * 0.42), rw = D * 0.27, hdg = wide ? 90 : 0;
    // one lane each: u along the way (0 far out, 1 the end), v across it
    const P = (i, u, v) => (wide ? [u * N, D * (i + 0.5) + v] : [D * (i + 0.5) + v, H - u * N]); g.fillStyle = mix(C.bg, C.hyd, 0.2); g.fillRect(0, 0, W, H);
    const quad = (i, u0, u1, v, c) => poly(g, [P(i, u0, -v), P(i, u1, -v), P(i, u1, v), P(i, u0, v)], c);
    for (const i of [0, 1]) { quad(i, 0.3, 0.985, rw / 2, mix(C.panel, C.struct, 0.5)); for (let k = 0; k < 9; k++) quad(i, 0.4 + k * 0.066, 0.43 + k * 0.066, 1.3, alpha(C.ink, 0.6)); for (let k = -2; k <= 2; k++) poly(g, [P(i, 0.31, (k - 0.28) * rw * 0.18), P(i, 0.345, (k - 0.28) * rw * 0.18), P(i, 0.345, (k + 0.28) * rw * 0.18), P(i, 0.31, (k + 0.28) * rw * 0.18)], alpha(C.ink, 0.85));
      for (let k = 0; k < 7; k++) disc(g, ...P(i, 0.125 + (k % 2) * 0.03, (k - 3) * D * 0.125), D * 0.075, mix(C.bg, C.hyd, 0.42 + (k % 3) * 0.08), alpha(C.bg, 0.6)); quad(i, PT - 0.007, PT + 0.007, rw / 2, C.accent); line(g, [P(i, DEC, -rw * 0.72), P(i, DEC, rw * 0.72)], C.caution, 2.6, { dash: [6, 4] }); }
    line(g, [P(0, 0, D / 2), P(0, 1, D / 2)], C.bg, 4);
    // how far each has come and how high it is
    const ua = lin(p, [[0, 0.05], [0.2, 0.3], [0.32, PT], [0.5, 0.58], [0.68, 0.68], [0.74, 0.7], [1, 0.79]]), ub = lin(p, [[0, 0.05], [0.2, 0.33], [0.32, 0.52], [0.44, 0.655], [0.56, 0.78], [0.74, 1.05], [1, 1.4]]), ha = kf(p, [[0, 1], [0.12, 0.8], [0.28, 0.12], [0.32, 0]]), hb = kf(p, [[0, 1], [0.12, 0.85], [0.28, 0.16], [0.46, 0.13], [0.74, 1], [1, 1.2]]), fl = 30 * (1 - seg(p, 0.54, 0.64));
    const one = (i, u, h, o) => { const c = P(i, u, 0), d = h * 30 * z, l = len * (1 + 0.12 * h); if (u > 1.12) return c; g.save(); g.globalAlpha *= 0.5; top(g, c[0] + d * 0.8, c[1] + d, len, hdg, C, { fill: "#000000", edge: "#000000" }); g.restore(); top(g, c[0], c[1], l, hdg, C, o); return c; };
    if (p > 0.32) { for (const s of [-1, 1]) line(g, [P(0, PT, s * len * 0.15), P(0, ua - 0.01, s * len * 0.15)], alpha(C.ink, 0.45), 1.3 * z, { dash: [2, 4] }); }
    const a = one(0, ua, ha, { hi: fl > 1 ? { wing_flaps: C.accent } : {} }), b = one(1, ub, hb, { edge: p > 0.36 ? C.caution : undefined, hi: { wing_flaps: C.accent } });
    // the names: each lane's speed, the point, the line
    const e = wide ? 0.012 : 0.02, nm = (i, t, c, x) => { const q = P(i, e, 0); return label(g, t, wide ? 8 : q[0], wide ? D * i + 14 * z : H - 13 * z, { s: T.fs, w: 700, c, a: wide ? "left" : "center", bg: alpha(C.bg, 0.8), mw: D - 10 }); }; T.keep(nm(0, wide ? env.t("السرعة الدقيقة") + " · " + env.fact("speed.short_approach") : env.fact("speed.short_approach"), C.hyd)); T.keep(nm(1, env.t("أسرع قليلاً"), C.caution));
    const mid = (u, t, c) => { const q = P(0, u, D / 2); T(t, q[0], q[1], { at: "c", c }); }, tail = (i, q, t, c) => T(t, q[0], q[1], { at: wide ? "lb" : "bl", d: len * 0.74, c, mw: D - 16 });   // a name for both lanes, or behind one aircraft
    if (p > 0.18 && p < 0.52) mid(PT, "النقطة المختارة", C.accent); if (p > 0.34 && p < 0.76) mid(DEC, "نقطة القرار", C.caution); if (p < 0.18) mid(0.14, "العائق", C.ink);
    if (p > 0.29 && p < 0.42) tail(1, b, "يطفو", C.caution); if (p > 0.45 && p < 0.72) tail(1, [Math.min(b[0], W - 10), Math.max(b[1], 10)], "إعادة المحاولة", C.accent); if (p > 0.53 && p < 0.7) tail(0, a, "سحب القلابات", C.accent); if (p > 0.95) tick(g, ...P(0, ua + 0.12, 0), 10 * z, C);
    // the brakes: hard, but the wheel goes on turning as long as the aircraft rolls
    const br = seg(p, 0.7, 0.74); if (br > 0.02) fade(g, br, () => { const r = Math.min(D * 0.11, 30 * z), q = P(0, wide ? 0.36 : 0.585, wide ? D * 0.3 : -D * 0.315), t = (ua - PT) * 60; wheel(g, q[0], q[1], r, t, C); disc(g, q[0], q[1], r * 0.36, alpha(C.accent, 0.75), C.accent, 1.4); line(g, [q, [q[0] + Math.cos(t) * r * 0.9, q[1] + Math.sin(t) * r * 0.9]], C.ink, 2.4);
      const n = [0, 1, 2, 3, 4, 5, 6].map((i) => { const k = (-150 + i * 17) * D2R; return [q[0] + Math.cos(k) * r * 1.25, q[1] + Math.sin(k) * r * 1.25]; }); fade(g, 1 - seg(p, 0.94, 0.98), () => { line(g, n.slice(0, 6), C.accent, 2.6); arrow(g, ...n[4], ...n[6], C.accent, 2.6, 8); }); T("العجلة غير مقفلة", q[0], q[1] + r, { at: wide ? "rb" : "b", d: wide ? r + 6 : 3, c: C.accent, mw: D * 0.42 }); });
    // the load on its wheels once it is down: more when the flaps are up
    const on = seg(p, 0.5, 0.54); if (on > 0.02) fade(g, on, () => { const bw = wide ? W * 0.26 : D - 20, x = wide ? W * 0.62 : 10, y = wide ? D - 20 * z : H * 0.775, h = 11 * z; T.keep(label(g, env.t("الحمل على العجلات"), x + bw / 2, y - 11 * z, { s: T.fs, w: 600, c: C.hyd, bg: alpha(C.bg, 0.8), mw: bw })); rr(g, x, y, bw, h, 4); g.fillStyle = C.bg; g.fill(); rr(g, x, y, bw * lerp(0.35, 0.9, 1 - fl / 30), h, 4); g.fillStyle = C.hyd; g.fill(); });
  },
};
