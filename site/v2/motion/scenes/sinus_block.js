// P182: the air-filled spaces of the face from the front. One side is clear, the other swollen by a cold. In the climb the air leaves on both sides; in the descent the swollen openings plug, the pressure inside stays
// low while the cabin's rises, and the pain sits above the eyebrow and in the cheek. Levelling off stops the difference, a slow descent lets it close.
import { cl, seg, segLin, lerp, alpha, mix, split, z1, tags, line, disc, arrow, poly, box, curve, side, land, sky } from "../draw.js";
const ALT = (p) => seg(p, 0.12, 0.32) - 0.55 * segLin(p, 0.4, 0.62) - 0.33 * segLin(p, 0.78, 1), OUTP = (p) => 1 - 0.62 * ALT(p);
const INP = (p) => (p < 0.4 ? OUTP(Math.max(0, p - 0.03)) : lerp(OUTP(0.4), OUTP(p), 0.93 * seg(p, 0.7, 1)));
export default {
  id: "sinus_block", kind: "diagram", dur: 24,
  labels: { "الجيب الجبهي": "Frontal sinus", "الجيب الفكي": "Maxillary sinus", "سالك": "Clear", "محتقن من الزكام": "Swollen by a cold", "الفتحة انسدت": "Opening plugged", "ضغط المقصورة": "Cabin pressure", "ضغط الجيب": "Sinus pressure", "النزول يتوقف": "Descent stops", "نزول أبطأ": "Slower descent" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, [A, B] = split(W, H, wide ? 0.6 : 0.64), z = z1(W, H), T = tags(g, W, H, C, env), s = Math.min(A[2] / 212, (A[3] - 4 * z) / 222), X = (x) => A[0] + A[2] / 2 + x * s, Y = (y) => A[1] + A[3] - (224 - y) * s, Q = (l) => curve(l.map(([x, y]) => [X(x), Y(y)]), 7), out = OUTP(p), inn = INP(p), gap = out - inn, hurt = seg(gap, 0.07, 0.26), shut = seg(p, 0.4, 0.44) - 0.8 * seg(p, 0.74, 0.84), swell = seg(p, 0.1, 0.14);
    const flesh = mix(C.panel, C.struct, 0.42), wall = mix(C.panel, C.struct, 0.95), air = mix(C.bg, C.sys, 0.2);
    g.save(); g.beginPath(); g.rect(...A); g.clip();
    // the face
    const face = [[0, 8], [44, 14], [72, 48], [76, 96], [68, 140], [48, 184], [24, 208], [0, 212]], both = (l, f, e, w) => poly(g, [...Q(l), ...Q(l.map(([x, y]) => [-x, y])).reverse()], f, e, w); both(face, flesh, wall, 2.5);
    g.strokeStyle = C.ink; g.lineWidth = 6 * s; g.beginPath(); g.ellipse(X(0), Y(94), 82 * s, 90 * s, 0, Math.PI * 1.06, Math.PI * 1.94); g.stroke(); for (const k of [-1, 1]) { box(g, X(k * 82) - 12 * s, Y(76), 24 * s, 48 * s, 9 * s, mix(C.panel, C.hyd, 0.45), C.ink, 2); disc(g, X(k * 33), Y(88), 4.6 * s, C.ink); line(g, Q([[k * 18, 76], [k * 33, 71], [k * 50, 76]]), wall, 4 * s); } line(g, Q([[-24, 182], [0, 188 - 7 * hurt], [24, 182]]), C.ink, 3.4 * s);
    // the nose: the way out to the open air
    both([[0, 72], [7, 82], [8, 112], [17, 146], [10, 156], [0, 152]], air, wall, 2);
    // two pairs of sinuses: k = 1 the swollen side
    const SHAPES = [[[14, 40], [32, 32], [50, 40], [52, 56], [34, 60], [16, 62]], [[24, 116], [44, 108], [62, 116], [58, 138], [42, 158], [28, 144]]], DOOR = [[[15, 60], [7, 80]], [[25, 124], [11, 122]]], MID = [[33, 47], [43, 130]], RAD = [[17, 11], [16, 20]];
    for (const k of [-1, 1]) SHAPES.forEach((sh, n) => { const bad = k > 0, pr = bad ? inn : out, pain = bad ? hurt : 0, l = [...sh, sh[0]].map(([x, y]) => [k * x, y]); if (pain > 0.05) for (const w of [22, 13]) line(g, Q(l), alpha(C.power, 0.17 * pain * (0.85 + 0.15 * Math.sin(p * 110))), w * s); poly(g, Q(l), air, mix(wall, C.power, pain), 3);
      const d = DOOR[n].map(([x, y]) => [X(k * x), Y(y)]), open = bad ? lerp(5.5, 0, cl(0.45 * swell + shut, 0, 1)) : 6.5; line(g, d, bad ? mix(wall, C.power, 0.35 * swell) : wall, (11 + (bad ? 5 * swell : 0)) * s, { cap: "butt" }); if (open > 0.4) line(g, d, mix(C.bg, C.sys, 0.12), open * s, { cap: "butt" });
      const N = Math.round((n ? 22 : 17) * pr); for (let i = 0; i < N; i++) { const a = i * 2.39996 + n, r = Math.sqrt((i + 0.5) / (n ? 22 : 17)) * 0.95, j = Math.sin(p * 60 + i * 2.1) * 1.3; disc(g, X(k * MID[n][0] + Math.cos(a) * r * RAD[n][0] + j), Y(MID[n][1] + Math.sin(a) * r * RAD[n][1] - j), 2.2 * s, bad ? C.accent : C.sys); }
      // air on its way through the opening
      const v = p > 0.12 && p < 0.33 ? 1 : (p > 0.4 && p < 0.62) || p > 0.78 ? -1 : 0; if (v && open > 1.2) for (let i = 0; i < 3; i++) { const u = (((i / 3 + v * p * 14) % 1) + 1) % 1; disc(g, lerp(d[0][0], d[1][0], u), lerp(d[0][1], d[1][1], u), 2.2 * s, bad ? C.accent : C.sys); }
      if (bad && shut > 0.6) { const m = [(d[0][0] + d[1][0]) / 2, (d[0][1] + d[1][1]) / 2], e = [d[1][0] - d[0][0], d[1][1] - d[0][1]], q = Math.hypot(...e), nx = -e[1] / q * 9 * s, ny = e[0] / q * 9 * s; line(g, [[m[0] - nx, m[1] - ny], [m[0] + nx, m[1] + ny]], C.power, 4.5 * s); } });
    g.restore(); T.keep([X(-54), Y(30), 108 * s, 130 * s]);
    if (p < 0.11) { T("الجيب الجبهي", X(50), Y(46), { at: "r", d: 30 * s, lead: true }); T("الجيب الفكي", X(58), Y(134), { at: "r", d: 24 * s, lead: true }); }
    else { T("سالك", X(-40), Y(200), { at: "l", d: 5 * s, c: C.sys }); T(shut > 0.6 ? "الفتحة انسدت" : "محتقن من الزكام", wide ? A[0] + A[2] - 6 * z : X(38), Y(wide ? 206 : 200), { at: wide ? "l" : "r", d: wide ? 0 : 5 * s, c: shut > 0.6 ? C.power : C.accent, mw: 100 * z }); }
    // the flight and the two pressures
    line(g, wide ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 1.5); const m = 12 * z, bx = B[0] + m, bw = B[2] - 2 * m, pw = wide ? bw : bw * 0.5, a = [bx, B[1] + 4 * z, wide ? bw : bw * 0.47, wide ? B[3] * 0.42 : B[3] - 8 * z], c = wide ? [bx, B[1] + B[3] * 0.56, bw, B[3] * 0.36 - 14 * z] : [bx + bw * 0.53, B[1] + 24 * z, bw * 0.47, B[3] - 50 * z];
    g.save(); g.beginPath(); g.rect(...a); g.clip(); sky(g, ...a, C); const gy = a[1] + a[3] - 8 * z; land(g, a[0], gy, a[2], 10 * z, C); const px = (q) => a[0] + a[2] * (0.22 + 0.57 * q), py = (q) => gy - 11 * z - ALT(q) * a[3] * 0.52, L = []; for (let i = 0; i <= 50; i++) L.push([px(i / 50), py(i / 50)]); line(g, L, alpha(C.ink, 0.35), 1.6, { dash: [4, 5] }); const dv = ALT(p + 0.01) - ALT(p - 0.01); side(g, px(p), py(p) - 3 * z, Math.min(62 * z, a[2] * 0.36), cl(dv * 130, -8, 10), C, { flip: true, prop: true, fill: C.ink, edge: C.bg }); g.restore();
    const cx = (q) => c[0] + c[2] * q, cy = (v) => c[1] + c[3] * (1 - (v - 0.34) / 0.7), O = [], I = []; for (let i = 0; i <= 90; i++) { const q = i / 90 * p; O.push([cx(q), cy(OUTP(q))]); I.push([cx(q), cy(INP(q))]); } line(g, [[c[0], c[1] + c[3]], [c[0] + c[2], c[1] + c[3]]], C.line, 1.5); if (p > 0.4) poly(g, [...O.filter((_, i) => i / 90 * p >= 0.4), ...I.filter((_, i) => i / 90 * p >= 0.4).reverse()], alpha(C.power, 0.3)); line(g, I, C.accent, 3); line(g, O, C.sys, 2.6); disc(g, ...O.at(-1), 4.5 * z, C.sys); disc(g, ...I.at(-1), 4.5 * z, C.accent);
    T("ضغط المقصورة", c[0] + c[2] / 2, c[1], { at: "t", d: 2 * z, c: C.sys }); if (p > 0.45) T("ضغط الجيب", c[0] + c[2] / 2, c[1] + c[3], { at: "b", d: 3 * z, c: C.accent });
    if (p > 0.64) T(p < 0.78 ? "النزول يتوقف" : "نزول أبطأ", a[0] + a[2] / 2, a[1], { at: "b", d: 3 * z, c: C.hyd });
  },
};
