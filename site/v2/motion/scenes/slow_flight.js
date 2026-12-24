// P089: the altitude is held while the speed goes: the nose and the angle of attack rise, and past the bottom of the curve the slower airplane needs MORE power. Then right rudder, power for a sinking airplane, and the way out.
import { cl, seg, lerp, alpha, mix, split, z1, tags, side, sideAt, sky, wind, arrow, line, disc, box, axes, plot, D2R } from "../draw.js";
const need = (u) => 0.3 + (u < 0.42 ? 3.3 : 1.9) * (u - 0.42) ** 2, CR = 0.82, SL = 0.09;   // the power that holds the altitude at the speed u (a drawing, no scale)
export default {
  id: "slow_flight", kind: "flight", dur: 22,
  labels: { "زاوية الهجوم": "Angle of attack", "الارتفاع المطلوب": "Your altitude", "السرعة": "Airspeed", "القدرة": "Power", "القدرة اللازمة للارتفاع": "Power needed to hold altitude", "قدرتك": "Your power", "الدواسة اليمنى": "Right pedal", "القلابات": "Flaps", "أبطأ": "Slower", "الكرة": "Ball", "الهواء": "Air" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.54), z = z1(W, H), T = tags(g, W, H, C, env), wide = B[0] > 0;
    const out = seg(p, 0.89, 0.97), u = lerp(lerp(CR, SL, seg(p, 0.1, 0.5)), 0.62, out), sink = seg(p, 0.74, 0.79) - seg(p, 0.81, 0.87);
    const pw = lerp(lerp(lerp(need(CR), 0.16, seg(p, 0.08, 0.13)), need(SL), seg(p, 0.42, 0.52)), 0.79, seg(p, 0.87, 0.9)) - 0.2 * (seg(p, 0.735, 0.76) - seg(p, 0.795, 0.82)) - (0.79 - need(0.62)) * seg(p, 0.965, 0.995);
    const aoa = lerp(16, 3, cl((u - SL) / 0.55, 0, 1) ** 0.7), flap = seg(p, 0.34, 0.42) - 0.5 * seg(p, 0.93, 0.96) - 0.5 * seg(p, 0.965, 0.995);
    // the airplane from the side: the air meets it along the held altitude, the wing stands at the angle of attack to it
    sky(g, A[0], A[1], A[2], A[3], C); const x = A[0] + A[2] * (wide ? 0.52 : 0.54), y0 = A[1] + A[3] * 0.44, y = y0 + sink * A[3] * 0.17, len = Math.min(A[2] * (wide ? 0.68 : 0.56), A[3] * 1.35);
    const air = 1500 * (p - 0.42 * p * p) * z; wind(g, A, 0, air, alpha(C.sys, 0.3), { n: 16, len: 10 + 26 * u });
    line(g, [[A[0] + 8, y0], [A[0] + A[2] - 8, y0]], alpha(C.ink, 0.5), 1.4, { dash: [6, 6] }); 
    side(g, x, y, len, aoa - 2, C, { prop: true, turn: { wing_flaps: 30 * flap }, hi: flap > 0.03 && (p < 0.565 || p > 0.91) ? { wing_flaps: C.accent } : {} });
    const w = sideAt("wing", x, y, len, aoa - 2), R = len * 0.62, a = aoa * D2R, q = [w[0] - R * Math.cos(a), w[1] - R * Math.sin(a)]; g.beginPath(); g.moveTo(...w); g.arc(w[0], w[1], R * 0.86, Math.PI, Math.PI + a); g.closePath(); g.fillStyle = alpha(C.accent, 0.4); g.fill();
    line(g, [w, q], C.accent, 2.2); arrow(g, w[0] - R * 1.12, w[1], w[0] - R * 0.5, w[1], C.sys, 2.6, 9); T("زاوية الهجوم", q[0], q[1], { at: "tr", d: 5, c: C.accent });
    if (p < 0.34) T("الهواء", w[0] - R * 1.12, w[1], { at: "lb", d: 5, c: C.sys });
    if (flap > 0.4 && (p < 0.565 || p > 0.91)) { const f = sideAt("wing_flaps", x, y, len, aoa - 2); T("القلابات", f[0], f[1], { at: "tT", d: 14, c: C.accent, lead: true }); }
    T("الارتفاع المطلوب", sink > 0.2 ? A[0] + A[2] - 56 * z : A[0] + 56 * z, y0, { at: sink > 0.2 ? "t" : "bT", d: 5, c: sink > 0.2 ? C.ink : C.muted, w: 500 });
    // the ball and the pedals: high power at a low speed pulls the nose to the left
    const yaw = seg(p, 0.575, 0.61) - seg(p, 0.64, 0.7) + 0.8 * (seg(p, 0.87, 0.9) - seg(p, 0.91, 0.94)), foot = seg(p, 0.63, 0.69) * (1 - 0.5 * out), by = A[1] + A[3] - 20 * z, bw = 74 * z, sx = A[0] + A[2] * 0.42;
    if (p > 0.565) { box(g, sx - bw / 2, by - 8 * z, bw, 16 * z, 8 * z, C.panel, C.muted); for (const s of [-1, 1]) line(g, [[sx + s * 9.5 * z, by - 8 * z], [sx + s * 9.5 * z, by + 8 * z]], C.ink, 1.4); disc(g, sx + yaw * bw * 0.34, by, 6.4 * z, Math.abs(yaw) > 0.3 ? C.accent : C.ink);
      for (const s of [-1, 1]) { const on = s > 0 ? foot : 0; box(g, sx + s * bw * 0.84 - 9 * z, by - 12 * z - on * 5 * z, 18 * z, 24 * z, 4, on > 0.2 ? C.accent : mix(C.panel, C.struct, 0.5), C.muted); } T.keep([sx - bw, by - 18 * z, bw * 2, 32 * z]); if (p < 0.73) { if (foot > 0.3) T("الدواسة اليمنى", sx + bw, by, { at: "r", d: 2, c: C.accent }); else T("الكرة", sx + yaw * bw * 0.34, by - 8 * z, { at: "t", d: 4, c: C.accent }); } }
    // the curve: the power that holds the altitude at each speed, and the power that is set
    line(g, wide ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 1.5); const b = [B[0] + 26 * z, B[1] + (wide ? 44 : 34) * z, B[2] - 52 * z, B[3] - (wide ? 92 : 62) * z], X = axes(g, b, C, { xn: env.t("السرعة"), yn: env.t("القدرة"), s: T.fs - 1 });
    T.keep([b[0] - 6, b[1] - 26, 60 * z, 24]); T.keep([b[0] + b[2] / 2 - 40 * z, b[1] + b[3] + 3, 80 * z, 22]); const c = []; for (let i = 3; i <= 100; i += 2) c.push([X.X(i / 100), X.Y(Math.min(1, need(i / 100)))]); line(g, c, C.ctrl, 3);
    const d = [X.X(u), X.Y(pw)], k = [X.X(u), X.Y(need(u))]; if (Math.abs(d[1] - k[1]) > 5) line(g, [d, k], C.accent, 1.8, { dash: [4, 4] }); T.keep([d[0] - 8, d[1] - 8, 16, 16]); disc(g, ...k, 3.6, C.ctrl); disc(g, ...d, 7 * z, C.accent, C.bg, 2);
    T("القدرة اللازمة للارتفاع", X.X(0.52), X.Y(1.04), { at: "c", c: C.ctrl, mw: b[2] * 0.72 }); T("قدرتك", d[0], d[1], { at: sink > 0.05 || p < 0.09 ? "brt" : "rlb", d: 9, c: C.accent });
    if (p > 0.1 && p < 0.52) { const h = X.Y(0.74); arrow(g, X.X(0.62), h, X.X(0.36), h, C.muted, 2.4, 9); T("أبطأ", X.X(0.62), h, { at: "r", d: 5, c: C.muted, bg: null }); }
  },
};
