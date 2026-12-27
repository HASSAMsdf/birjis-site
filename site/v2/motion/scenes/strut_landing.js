// E249: inside an air/oil strut. The real nose strut turns to glass and its piston slides up and back; then a landing in section: the wheel stands, the aircraft still sinks, the fluid is pushed up through the orifice (seen close by) and warms,
// the gas is squeezed and pushes back, the fluid returns slowly, and at rest the gas alone holds the weight; last one bump under three struts: sound, without gas, and with a leaking seal.
// The landing is worked out once, in units of the drawing: a mass on a gas spring (exponent 1.2, at rest 1.2 in) and a hole whose resistance grows with the square of the flow, greater on the way out. No metering pin: whether this aircraft has one is not proved.
import { cl, seg, segLin, lerp, alpha, mix, tags, fade, line, poly, disc, box, arrow, bar, lens, wheel, z1 } from "../draw.js";
const { min, abs } = Math, G = (x) => 0.578 * (3.26 / (3.26 - x)) ** 1.2, SIM = [];
{ let x = 0, v = 2, q = 0, e = 0; for (let i = 0; i <= 1400; i++) { if (i % 5 === 0) SIM.push([x, v, q, e]); v += (1 - G(x) - (v > 0 ? 0.5 : 5) * v * abs(v) - 0.2 * v) * 0.01; x += v * 0.01; q += ((v > 0 ? 0.5 : 5) * abs(v) ** 3 + 0.2 * v * v) * 0.01; e += G(x) * v * 0.01; } }
const now = (p) => { const t = (segLin(p, 0.36, 0.49) * 2.3 + segLin(p, 0.52, 0.65) * 3.2 + segLin(p, 0.65, 0.72) * 8.5) * 20, i = min(279, t | 0); return SIM[i].map((a, k) => lerp(a, SIM[i + 1][k], t - i)); };
export default {
  id: "strut_landing", kind: "model", dur: 28, three: "aircraft",
  labels: { "المكبس": "Piston", "الفتحة": "Orifice", "الحشوة": "Packing", "الصمام": "Valve", "الغاز": "Gas", "السائل": "Fluid", "الحركة": "Motion", "الحرارة": "Heat", "وزن الأنف": "Weight of the nose", "سليمة": "Sound", "بلا غاز": "No gas", "سائل يتسرب": "Fluid leaks", "إلى الهيكل": "To the airframe" },
  facts: [],
  view(p, C) {
    const o = p > 0.03, S = "nose_gear_strut", u = 0.032 * (seg(p, 0.05, 0.085) - seg(p, 0.09, 0.125)), M = ["nose_strut_piston", "nose_gear_fork", "nose_wheel_tire"];
    return { only: o ? [M[1], M[2], "strut_orifice", "strut_seal", "nose_strut_valve"] : [S, ...M], ghost: o ? [S, M[0]] : [], glow: o ? { strut_orifice: C.accent, strut_seal: C.sys, nose_strut_valve: C.ink } : {}, move: Object.fromEntries(M.map((k) => [k, [-0.22 * u, u, 0]])), cam: { fit: [S], dir: [0.5, 0.1, -1], k: 1.32, fov: 24 } };
  },
  over(g, W, H, p, C, env) {
    const T = tags(g, W, H, C, env), z = z1(W, H), ink = C.ink, f = seg(p, 0.155, 0.195), w = H * 0.95 / 12.7, gy = H - 7, dk = mix(C.bg, C.struct, 0.45);
    if (p > 0.04) /* the hole is at the foot of its tube */ fade(g, 1 - 2 * f, () => [["nose_strut_valve", "الصمام", ink, "r"], ["strut_orifice", "الفتحة", C.accent, "l"], ["strut_seal", "الحشوة", C.sys, "r"], ["nose_strut_piston", "المكبس", ink, "l"]].forEach(([k, n, c, s], i) => { let q = env.at(k); const b = env.at("strut_seal"); if (q && b && i === 1) q = q.map((v, j) => lerp(v, b[j], 0.3)); if (q) T(n, ...q, { at: s, d: 62 * z, lead: true, c }); }));
    if (f <= 0) return; g.fillStyle = alpha(C.bg, f); g.fillRect(0, 0, W, H);
    // one strut in section, its wheel's axle at wy, pushed in by x: gas = how much gas is in it, low = fluid that is missing
    const strut = (cx, wy, x, gas = 1, low = 0) => {
      const y0 = wy - (10.05 - x) * w, X = (u) => cx + u * w, Y = (v) => y0 + v * w, yp = 3 - x, yf = yp + 0.7 + low, B = (u, v, a, b, c, e, r = 0) => { for (const s of [-1, 1]) box(g, min(X(s * u), X(s * a)), Y(v), (a - u) * w, (b - v) * w, r, c, e, 1.2); }, F = (u, v, b, c) => { g.fillStyle = c; g.fillRect(X(-u), Y(v), 2 * u * w, (b - v) * w); };
      box(g, X(-0.3), Y(yp + 5.3), 0.6 * w, 1.75 * w, 2, dk, C.muted); const air = alpha(C.ctrl, 0.05 + gas * (0.07 + 0.36 * (G(x) - 0.5))); F(1, 0.4, yp, air); F(0.66, yp, yf, air); F(0.66, yf, yp + 5.2, alpha(C.hyd, 0.62));
      line(g, [[X(-0.66), Y(yf)], [X(0.66), Y(yf)]], C.hyd, 2); for (const s of [-0.34, 0.34]) line(g, [[X(s), Y(0.4)], [X(s), Y(4.2)]], C.muted, 0.07 * w, { cap: "butt" }); B(0.09, 4.2, 0.62, 4.4, C.accent);
      B(0.66, yp, 0.8, yp + 5.35, C.struct, ink); B(0.66, yp, 0.97, yp + 0.4, C.struct, ink); box(g, X(-0.8), Y(yp + 5.2), 1.6 * w, 0.2 * w, 1, C.struct, ink, 1.2); B(1, 0, 1.17, 6.2, dk, C.muted); box(g, X(-1.17), Y(-0.17), 2.34 * w, 0.57 * w, 1, dk, C.muted, 1.2); box(g, X(-0.14), Y(-0.75), 0.28 * w, 0.58 * w, 2, dk, C.muted, 1.2); B(0.8, 5.75, 1, 6.15, C.sys, ink, 3);
      wheel(g, cx, wy, 1.25 * w, 0, C); return { X, Y, yp, yf };
    };
    const R = 1.25 * w, end = seg(p, 0.77, 0.8); line(g, [[0, gy], [W, gy]], C.muted, 2);
    fade(g, f * (1 - end), () => {
      const [x, v, q, e] = now(p), cx = W * 0.27, S = strut(cx, gy - R - 0.55 * w * (1 - segLin(p, 0.22, 0.36)), x), lx = W * 0.73, r = min(H * 0.26, W * 0.24), ly = r + 10, hot = min(1, abs(v) * (p > 0.36 && p < 0.72 ? 1 : 0) * (v < 0 ? 1.6 : 0.8)), k = r / 0.85;
      line(g, [[S.X(0.1), S.Y(4.3)], [lx - r, ly]], alpha(ink, 0.45), 1.3);
      lens(g, lx, ly, r, C, () => { g.fillStyle = mix(C.bg, mix(C.hyd, C.accent, 0.5 * hot), 0.55); g.fillRect(lx - r, ly - r, 2 * r, 2 * r); disc(g, lx, ly - Math.sign(v) * 0.1 * k, 0.32 * k, alpha(C.accent, 0.5 * hot));
        for (let i = 0; i < 45; i++) { const s = ((i * 0.618 + x * 1.7) % 1) * 2 - 1, n = ((i * 5) % 9 - 4) / 4 * lerp(0.07, 0.75, min(1, abs(s) * 1.5)), l = 0.16 * hot * (1.3 - abs(s)); line(g, [[lx + n * k, ly - s * k - l * k], [lx + n * k, ly - s * k + l * k + 1]], alpha(ink, 0.85), 2.6 * z); }
        if (hot > 0.2) arrow(g, lx, ly + Math.sign(v) * 0.5 * k, lx, ly - Math.sign(v) * 0.5 * k, ink, 5 * z, 15 * z);
        for (const s of [-1, 1]) box(g, min(lx + s * 0.11 * k, lx + s * k), ly - 0.09 * k, 0.89 * k, 0.18 * k, 2, C.accent, ink); });
      if (hot > 0.2) { const d = Math.sign(v) * 0.8 * w; arrow(g, S.X(-1.7), S.Y(2) - d, S.X(-1.7), S.Y(2) + d, ink, 5 * z, 14 * z); } const by = ly + r + 18 * z, bh = H - by - 38 * z; [["الحركة", p < 0.36 ? 1 : v * v / 4, ink], ["الغاز", e / 2.6, C.ctrl], ["الحرارة", q / 2.6, C.accent]].forEach(([n, a, c], i) => { const bx = lx + (i - 1) * 54 * z; bar(g, bx - 11 * z, by, 22 * z, bh, a, C, { up: true, c }); T(n, bx, by + bh, { at: "b", d: 5 * z, c }); });
      if (p > 0.665) { for (const s of [-0.62, 0.62]) arrow(g, S.X(s), S.Y(S.yp - 0.15), S.X(s), S.Y(0.45), ink, 2.6 * z, 9 * z); const t = S.Y(-0.25); arrow(g, S.X(-0.75), t - 1.25 * w, S.X(-0.75), t, ink, 4 * z, 11 * z); T("وزن الأنف", S.X(-0.75), t - 1.25 * w, { at: "t", d: 4 * z, w: 700 }); }
      if (p < 0.36) { T("الغاز", S.X(-1.2), S.Y(1.4), { at: "l", d: 5 * z, c: C.ctrl, w: 700 }); T("السائل", S.X(-1.2), S.Y(5.2), { at: "l", d: 5 * z, c: C.hyd, w: 700 }); } T("الفتحة", lx, ly + r, { at: "c", c: C.accent, w: 700 });
    });
    fade(g, end, () => { const b = 0.6 * seg(p, 0.87, 0.95); [["سليمة", 1.2, 1, 0], ["بلا غاز", 2.45, 0, 0], ["سائل يتسرب", 1.55, 0.4, 1.4]].forEach(([n, x, gas, low], i) => {
      const cx = W * (2 * i + 1) / 6, wy = gy - R - b * w, S = strut(cx, wy, i === 1 ? x : x + b, gas, low); poly(g, [[cx - 2 * w, gy], [cx - 0.6 * w, gy - b * w], [cx + 0.6 * w, gy - b * w], [cx + 2 * w, gy]], C.struct, C.muted); T(n, cx, 13 * z, { at: "c", c: i ? C.caution : C.hyd, w: 700 });
      if (i === 1 && b > 0.1) { const t = S.Y(-0.9); arrow(g, cx, t, cx, t - 1.5 * w, C.power, 5 * z, 13 * z); T("إلى الهيكل", cx, t - 0.8 * w, { at: "r", d: 8 * z, c: C.power }); }
      if (i === 2) for (let j = 0; j < 5; j++) { const s = (j / 5 + p * 5) % 1; disc(g, S.X(0.9), lerp(S.Y(6.2), gy - 3, s * s), 3.4 * z, C.hyd); } }); });
  },
};
