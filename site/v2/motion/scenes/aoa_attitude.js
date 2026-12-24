// P011: on the left the aircraft with its path, on the right its wing in the air it meets. Nose high in a climb: a moderate angle of attack. Nose near the horizon in a slow descent: the wind comes from below
// and the angle is large; a little more pull and the air leaves the upper surface. Easing the pull closes the angle and the air holds again.
import { cl, seg, lerp, alpha, mix, split, z1, tags, side, sky, arrow, line, pipe, poly, D2R } from "../draw.js";
const K = [[0, 5, 0], [0.18, 5, 0], [0.28, 18, 10], [0.4, 18, 10], [0.5, 3, -12], [0.6, 3, -12], [0.68, 7, -14], [0.82, 7, -14], [0.92, -6, -13], [1, -6, -13]];
const at = (p, i) => { let k = 0; while (k < K.length - 2 && K[k + 1][0] < p) k++; return lerp(K[k][i], K[k + 1][i], seg(p, K[k][0], K[k + 1][0])); }, CR = 18;
export default {
  id: "aoa_attitude", kind: "flight", dur: 20,
  labels: { "الأفق": "Horizon", "مسار الطيران": "Flight path", "خط الوتر": "Chord line", "الريح النسبية": "Relative wind", "زاوية الهجوم": "Angle of attack", "الزاوية الحرجة": "Critical angle", "الرفع": "Lift", "الهواء ينفصل": "Air separates" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, W / H > 1.35 ? 0.46 : 0.44), z = z1(W, H), T = tags(g, W, H, C, env), th = at(p, 1), gm = at(p, 2), al = th - gm, st = seg(al, CR - 0.5, CR + 2.5), hot = st > 0.3 ? C.power : C.accent;
    // the aircraft against the horizon
    sky(g, A[0], A[1], A[2], A[3], C); const x = A[0] + A[2] * 0.5, y = A[1] + A[3] * 0.5, len = Math.min(A[2] * 0.7, A[3] * 1.4), hy = y; g.fillStyle = mix(C.bg, C.hyd, 0.22); g.fillRect(A[0], hy, A[2], A[1] + A[3] - hy); line(g, [[A[0], hy], [A[0] + A[2], hy]], mix(C.bg, C.ink, 0.55), 1.6);
    const r = gm * D2R, pt = (d) => [x - Math.cos(r) * d, y - Math.sin(r) * d]; line(g, [pt(-A[2] * 0.7), pt(len * 0.4)], alpha(C.sys, 0.5), 2, { dash: [6, 6] }); side(g, x, y, len, th, C, { prop: true }); const e = pt(len * 0.42), e2 = pt(len * 0.68); arrow(g, ...e, ...e2, C.sys, 3.6, 12);
    g.fillStyle = C.bg; g.fillRect(...B); T.keep([x - len * 0.36, y - len * 0.16, len, len * 0.3]);
    // the wing's section; in the frame of the wind the air goes along +x and the section is turned by the angle of attack
    const bx = B[0] + B[2] * 0.57, by = B[1] + B[3] * 0.55, c = Math.min(B[2] * 0.58, B[3] * 0.95), co = Math.cos(r), si = Math.sin(r), P = (u, v) => [bx + u * co - v * si, by + u * si + v * co], a = al * D2R, ca = Math.cos(a), sa = Math.sin(a), th0 = (s) => 0.6 * (0.2969 * Math.sqrt(s) - 0.126 * s - 0.3516 * s * s + 0.2843 * s ** 3 - 0.1015 * s ** 4), F = (s, v) => { const X = (s - 0.42) * c, Y = v * c; return [X * ca - Y * sa, X * sa + Y * ca]; };
    const sec = []; for (let i = 0; i <= 20; i++) { const s = (i / 20) ** 1.6; sec.push(F(s, -th0(s) - 0.05 * s * (1 - s) * 4 * 0.5)); } for (let i = 20; i >= 0; i--) { const s = (i / 20) ** 1.6; sec.push(F(s, th0(s) * 0.62 - 0.05 * s * (1 - s) * 2)); }
    g.save(); g.beginPath(); g.rect(...B); g.clip(); const X0 = -B[2] * 0.75, X1 = B[2] * 0.7, gap = c * 0.105, bend = (0.55 - 0.45 * st) * sa;
    const N = B[0] > 0 ? 7 : 4; for (let i = 0; i <= 2 * N; i++) { const j = i - N, top = j <= 0, V = [], m = (top ? -j + 0.55 : j) * gap; for (let k = 0; k <= 44; k++) { const u = lerp(X0, X1, k / 44), s = cl(u / (c * ca) + 0.42, 0, 1), w = Math.exp(-Math.max(0, m - gap) / (c * 0.34)), sf = top ? F(s, -th0(s) - 0.09 * s * (1 - s))[1] : F(s, th0(s) * 0.62)[1]; let v = (top ? -1 : 1) * m;
        const on = u < -0.42 * c ? Math.exp((u + 0.42 * c) / (c * 0.22)) : 1, past = Math.max(0, u - 0.58 * c * ca); v += w * on * (sf + (top ? 0 : 0.02 * c)) + past * bend * w * 1.1; if (top && st > 0) { const lift = seg(s, 0.1, 0.5) * st * w; v = lerp(v, F(0.12, -0.12)[1] - m * 0.95 + Math.sin(u * 0.09 / z + j) * 2.5 * z * s, lift); } V.push([u, v]); }
      for (let r2 = 0; r2 < 3; r2++) for (let k = 1; k < 44; k++) V[k][1] = (V[k - 1][1] + V[k][1] * 2 + V[k + 1][1]) / 4;
      pipe(g, V.map((q) => P(...q)), C, mix(C.sys, C.bg, 0.15), 1, p * 900 * z, { w: 1.7, gap: 34 * z, bare: true, r: 1.9 }); }
    if (st > 0.05) for (const [s, v, R] of [[0.42, -0.17, 0.05], [0.62, -0.2, 0.065], [0.84, -0.2, 0.075], [1.04, -0.16, 0.07]]) { const q = F(s, v), o = P(...q), w = []; for (let i = 0; i <= 16; i++) { const h = i / 16 * 5.4 + p * 40; w.push([o[0] + Math.cos(h) * R * c * (1 - i / 24), o[1] + Math.sin(h) * R * c * (1 - i / 24)]); } line(g, w, alpha(C.power, 0.85 * st), 1.8); }
    g.restore(); poly(g, sec.map((q) => P(...q)), mix(C.panel, C.struct, 0.65), C.ink, 1.6);
    // the angle between the chord line and the relative wind, and the critical one
    const L = c * 0.92, ray = (d, k) => P(-Math.cos(d) * L * k, -Math.sin(d) * L * k); line(g, [P(...F(1, 0)), ray(a, 1)], C.ink, 1.8, { dash: [7, 4] }); line(g, [P(0, 0), ray(0, 1)], C.sys, 1.8, { dash: [7, 4] }); const cr = seg(p, 0.42, 0.5) * (1 - seg(p, 0.86, 0.94)); if (cr > 0.02) line(g, [ray(CR * D2R, 0.3), ray(CR * D2R, 1.06)], alpha(C.power, cr), 1.8, { dash: [4, 4] });
    const arc = [[...P(0, 0)]]; for (let i = 0; i <= 12; i++) arc.push(ray(a * i / 12, 0.84)); g.save(); poly(g, arc, alpha(hot, 0.3)); g.restore(); line(g, arc.slice(1), hot, 3.4);
    const LN = c * 0.36 * (1 - 0.6 * st), l0 = P(...F(0.27, -0.1)), l1 = P(F(0.27, 0)[0], F(0.27, -0.1)[1] - LN); arrow(g, ...l0, ...l1, C.hyd, 3.6, 11);
    T.keep([bx - c * 0.45, by - c * 0.12, c * 0.95, c * 0.26]); const w0 = ray(0, 1), k0 = ray(Math.max(a, cr > 0.5 ? CR * D2R : 0), 1.02); T("الريح النسبية", B[0] + 56 * z, Math.min(B[1] + B[3] - 14 * z, by + c * 0.62), { at: "c", c: C.sys }); T("زاوية الهجوم", Math.max(w0[0] + 8 * z, B[0] + 60 * Math.max(z, 1)), w0[1] + Math.max(0, gm) * z, { at: "bB", d: 4, c: hot });
    if (cr > 0.5) T("الزاوية الحرجة", Math.max(k0[0], B[0] + 60 * Math.max(z, 1)), k0[1], { at: "tT", d: 5, c: C.power }); else T("خط الوتر", ...P(...F(1, 0)), { at: "br", d: 9 }); if (st > 0.5) T("الهواء ينفصل", ...P(...F(0.95, -0.3)), { at: "tr", d: 6, c: C.power }); else T("الرفع", l1[0], l1[1], { at: "rl", d: 7, c: C.hyd });
    T("مسار الطيران", ...e2, { at: gm > 3 ? "tb" : "bt", d: 9, c: C.sys }); T("الأفق", A[0] + A[2] - 30 * z, hy, { at: gm > 3 ? "t" : "b", d: gm > 3 ? 5 : 16, c: C.muted });
  },
};
