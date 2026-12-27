// P258: the airplane that flies (green) and the airplane that its instruments describe (amber). The static port is blocked at cruise: the second one stays at that altitude while the first climbs and descends.
// Under them three gauges with two needles, green the truth and amber the reading: airspeed too low above the blockage, too high below it. Then the alternate source, and last a blocked pitot tube, where one gauge lies and not three.
// shown speed squared = true speed squared + k x (altitude of the blockage - altitude); the scale is a drawing, without values.
import { seg, segLin, lerp, cl, alpha, mix, split, z1, tags, label, side, sky, line, poly, disc, box, lens, plunger, cross, tick, curve, D2R } from "../draw.js";
const S = [0, 0.18, 0.41, 0.64, 0.82, 1.01], ONE = curve([[0.09, 0.5], [0.22, 0.5], [0.3, 0.53], [0.42, 0.8], [0.5, 0.87], [0.57, 0.82], [0.78, 0.38], [0.94, 0.16]], 8), TWO = curve([[0.12, 0.24], [0.24, 0.24], [0.34, 0.3], [0.7, 0.78]], 8);
const on = (P, x) => { let i = 1; while (i < P.length - 1 && P[i][0] < x) i++; const a = P[i - 1], b = P[i], s = (b[1] - a[1]) / (b[0] - a[0]); return [a[1] + s * (cl(x, a[0], b[0]) - a[0]), s]; };
export default {
  id: "static_ghost", kind: "flight", dur: 26,
  labels: { "السرعة": "Airspeed", "الارتفاع": "Altitude", "العمودية": "Vertical", "الفتحة الساكنة": "Static port", "أنبوب بيتو": "Pitot tube", "حسب الأجهزة": "By the instruments", "ارتفاع الانسداد": "Blockage altitude" },
  facts: [],
  draw(g, W, H, p, C, env) {
    let s = 0; while (s < 4 && p >= S[s + 1]) s++; const wide = W / H > 1.35, [A, B] = split(W, H, wide ? 0.56 : 0.57), z = z1(W, H), T = tags(g, W, H, C, env), two = s === 4, P = two ? TWO : ONE;
    const x = two ? lerp(0.12, 0.7, segLin(p, 0.845, 0.965)) : lerp(0.09, 0.22, segLin(p, 0, 0.17)) + 0.28 * segLin(p, 0.19, 0.35) + 0.33 * segLin(p, 0.42, 0.58) + 0.09 * segLin(p, 0.65, 0.79), [h, sl] = on(P, x), h0 = two ? 0.24 : 0.5, plug = two ? 1 : seg(p, 0.06, 0.12), valve = two ? 0 : seg(p, 0.665, 0.68), slow = two ? 0 : seg(p, 0.49, 0.56) - seg(p, 0.7, 0.77);
    // ---- the truth and the reading: airspeed, altitude, vertical speed
    const vs = cl(sl / 2.6, -1, 1) * (two ? 1 : seg(p, 0.18, 0.21)), v = 0.52 - 0.17 * slow, e = 0.55 * (h0 - h), real = [v, h, vs], read = two ? [Math.sqrt(v * v - e), h, vs] : [lerp(Math.sqrt(Math.max(0.02, v * v + e * plug)), v + 0.025, valve), lerp(h0, h + 0.02, valve), lerp(0, vs, valve) - 0.6 * valve * (1 - seg(p, 0.685, 0.71))];
    sky(g, ...A, C, { top: 0.2, low: 0.08 }); const X = (u) => A[0] + u * A[2], Y = (u) => A[1] + A[3] * (0.94 - 0.84 * u), y0 = A[1] + A[3]; g.fillStyle = mix(C.bg, C.hyd, 0.3); g.fillRect(A[0], y0 - 7 * z, A[2], 7 * z);
    if (!two) { line(g, [[A[0], Y(h0)], [A[0] + A[2], Y(h0)]], alpha(C.accent, 0.75 * plug), 1.4, { dash: [5, 6] }); } line(g, P.filter((q) => q[0] < x).concat([[x, h]]).map((q) => [X(q[0]), Y(q[1])]), C.hyd, 2.2);
    const L = 58 * z, far = Math.abs(read[1] - h) > 0.07, pit = Math.atan(sl * A[3] * 0.84 / A[2]) / D2R * 0.55 + 14 * slow, q = [X(x), Y(h)], w = [X(x), Y(read[1])];
    if (far) { line(g, [w, q], alpha(C.accent, 0.8), 1.4, { dash: [3, 4] }); side(g, ...w, L, 0, C, { flip: true, gear: false, fill: alpha(C.accent, 0.22), edge: C.accent }); } side(g, ...q, L, pit, C, { flip: true, edge: C.hyd, prop: true }); T.keep([q[0] - L / 2, q[1] - L * 0.2, L, L * 0.4]);
    if (s === 0 || two) { const r = 34 * z, c = [two ? A[0] + r + 14 * z : A[0] + A[2] - r - 16 * z, A[1] + r + 12 * z], k = two ? segLin(p, 0.83, 0.85) : plug, m = mix(C.panel, C.struct, 0.5); lens(g, ...c, r, C, () => { if (two) { box(g, c[0] - r, c[1] - 9 * z, 1.45 * r, 18 * z, 6 * z, m, C.ink); line(g, [[c[0] - r, c[1]], [c[0] + 0.42 * r, c[1]]], C.bg, 6 * z); disc(g, c[0] + 0.5 * r, c[1], 10 * z * k, mix(C.ink, C.sys, 0.3)); disc(g, c[0] - 0.35 * r, c[1] + 9 * z, 4.5 * z * k, mix(C.ink, C.sys, 0.3)); } else { disc(g, ...c, r, m); disc(g, ...c, 13 * z, C.panel, C.ink); disc(g, ...c, 5 * z, C.bg); disc(g, ...c, 9 * z * k, mix(C.ink, C.sys, 0.3)); } }); T(two ? "أنبوب بيتو" : "الفتحة الساكنة", c[0], c[1] + r, { at: "b", d: 5 * z }); }
    if (s === 1) T("ارتفاع الانسداد", X(0.16), Y(h0), { at: "b", d: 6 * z, c: C.accent }); if (far && s === 2) T("حسب الأجهزة", w[0] - 20 * z, w[1], { at: "tb", d: 16 * z, c: C.accent });
    // ---- the gauges and the valve
    g.fillStyle = mix(C.bg, C.panel, 0.5); g.fillRect(...B); line(g, wide ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 1.5);
    const cw = wide ? B[2] / 2 : B[2] / 4, ch = wide ? B[3] / 2 : B[3], R = Math.min(cw * 0.42, ch * 0.33), at = (i) => [B[0] + cw * (wide ? (i % 2) + 0.5 : i + 0.5), B[1] + ch * (wide ? (i >> 1) + 0.44 : 0.43)];
    ["السرعة", "الارتفاع", "العمودية"].forEach((n, i) => { const [a, b] = at(i), an = (u) => (i === 2 ? 180 + 115 * u : 140 + 260 * cl(u, 0, 1)) * D2R, pt = (u, k) => [a + Math.cos(an(u)) * R * k, b + Math.sin(an(u)) * R * k], bad = Math.abs(read[i] - real[i]) > 0.06; disc(g, a, b, R, C.panel, bad ? C.accent : C.muted, bad ? 2.6 : 2);
      if (!i) { g.beginPath(); g.arc(a, b, R * 0.86, an(0), an(0.36)); g.strokeStyle = C.power; g.lineWidth = R * 0.12; g.stroke(); } for (let j = 0; j <= 8; j++) { const u = i === 2 ? j / 4 - 1 : j / 8; line(g, [pt(u, 0.8), pt(u, 0.93)], C.ink, i === 2 && j === 4 ? 3 : 1.3); }
      line(g, [[a, b], pt(real[i], 0.64)], C.hyd, 5 * z); line(g, [[a, b], pt(read[i], 0.8)], bad ? C.accent : C.hyd, 2.8 * z); disc(g, a, b, 3.5 * z, C.ink); T(n, a, b + R, { at: "b", d: 4 * z, c: bad ? C.accent : C.ink }); if (s) (bad ? cross : tick)(g, a + R * 0.78, b - R * 0.8, 8 * z, C, bad ? C.accent : C.hyd); });
    const [a, b] = at(3); plunger(g, a + R * 0.75, b, R * 0.34, valve, C, valve > 0.5 ? C.hyd : C.struct); label(g, "ALT", a, b + R * 0.72, { s: 11.5 * z, w: 700, mono: true, c: valve > 0.5 ? C.hyd : C.muted }); label(g, "STATIC AIR", a, b + R * 0.72 + 15 * z, { s: 11.5 * z, w: 700, mono: true, c: valve > 0.5 ? C.hyd : C.muted });
  },
};
