// P117: the real aircraft from behind, and under it a cut of the wing. High pressure below, low above: near the tips the air slips out, up and in, and rolls into two vortices (seen from behind: counterclockwise at the right tip, clockwise at the left).
// Between them the air goes down, the wind that the wing meets is bent, the lift leans back and its backward part is the induced drag. Slow: strong vortices, a great lean. Twice the speed: one quarter.
import { cl, seg, segLin, lerp, alpha, mix, split, tags, z1, line, arrow, poly, disc, bar, box, fade, at, PI2, D2R } from "../draw.js";
const fast = (p) => seg(p, 0.86, 0.95), slow = (p) => seg(p, 0.66, 0.76) * (1 - fast(p)), Q = (p) => lerp(lerp(0.55, 1, slow(p)), 0.25, fast(p)), FOIL = [[-0.5, 0], [-0.47, -0.055], [-0.36, -0.1], [-0.18, -0.122], [0.05, -0.1], [0.28, -0.055], [0.5, 0], [0.2, 0.012], [-0.15, 0.03], [-0.4, 0.035]];
export default {
  id: "induced_lean", kind: "model", dur: 24, three: "aircraft",
  labels: { "ضغط أعلى": "Higher pressure", "ضغط أقل": "Lower pressure", "دوامة": "Vortex", "التيار الهابط": "Downwash", "الرفع": "Lift", "المقاومة المستحثة": "Induced drag", "الريح التي يلقاها الجناح": "Wind the wing meets", "السرعة": "Airspeed", "منظر من الخلف": "Seen from behind" },
  facts: [],
  rect: (W, H) => split(W, H, 0.5)[0],
  view: (p, C) => ({ anim: { propeller: p * 60 }, glow: p < 0.4 ? { wingtip: C.accent } : {}, cam: { fit: ["wing_skin"], dir: [-1, 0.16, 0], k: 1.12, fov: 24 } }),
  over(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.5), z = z1(W, H), T = tags(g, W, H, C, env), q = Q(p), k = p * 16, L = env.at("wingtip", "L") || [A[0] + A[2] * 0.12, A[1] + A[3] / 2], R = env.at("wingtip", "R") || [A[0] + A[2] * 0.88, L[1]], [a, b] = L[0] < R[0] ? [L, R] : [R, L], half = (b[0] - a[0]) / 2, h = 11 * z, v = seg(p, 0.2, 0.3), V = [[a, -1], [b, 1]];
    const wide = B[0] > 0; g.save(); g.beginPath(); g.rect(...A); g.clip(); T.keep([a[0], a[1] - 4, half * 2, 8]);
    // the air under the wing slips out, round the tip and in over the top
    fade(g, 1 - v, () => { for (const [t, s] of V) for (let i = 0; i < 7; i++) { const u = (i / 7 + k * 0.05) % 1, X = u < 0.45 ? [t[0] - s * half * 0.55 * (1 - u / 0.45), t[1] + h] : u < 0.6 ? [t[0] + s * h * Math.sin((u - 0.45) / 0.15 * Math.PI), t[1] + h * Math.cos((u - 0.45) / 0.15 * Math.PI)] : [t[0] - s * half * 0.5 * (u - 0.6) / 0.4, t[1] - h]; disc(g, X[0], X[1], 2.7 * z, alpha(C.sys, Math.min(1, u * 8, (1 - u) * 8))); } });
    if (v < 0.5) for (let i = 0; i < 5; i++) { const x = lerp(a[0], b[0], (i + 1) / 6), y = lerp(a[1], b[1], 0.5); arrow(g, x, y + 34 * z, x, y + 19 * z, C.accent, 2.4, 6); }
    if (v < 0.3) { T("ضغط أعلى", lerp(a[0], b[0], 0.26), a[1] + 36 * z, { at: "b", d: 3, c: C.accent }); T("ضغط أقل", lerp(a[0], b[0], 0.26), a[1] - 14 * z, { at: "t", d: 3, c: C.muted }); }
    // the two vortices
    fade(g, v, () => { for (const [t, s] of V) { const r = Math.min(A[3] * 0.34, half * 0.4) * Math.sqrt(q) * 1.02, cx = cl(t[0], A[0] + r * 0.9, A[0] + A[2] - r * 0.9); for (let j = 0; j < 3; j++) { const w = []; for (let i = 0; i <= 30; i++) { const u = i / 30, n = -s * (k * (0.5 + q) + j * PI2 / 3 - u * 4.6); w.push([cx + Math.cos(n) * r * (0.12 + 0.88 * (1 - u)), t[1] + Math.sin(n) * r * (0.12 + 0.88 * (1 - u))]); } w.reverse(); line(g, w, alpha(C.sys, 0.35 + 0.6 * q), 1.4 + 1.8 * q); const e = w[30], f = w[28]; arrow(g, f[0], f[1], e[0], e[1], alpha(C.sys, 0.5 + 0.5 * q), 1.6 + 1.6 * q, 7); }
      if (v > 0.6) T("دوامة", cx, t[1] + r, { at: "bt", d: 4, c: C.sys }); } });
    const d = seg(p, 0.34, 0.42); fade(g, d, () => { for (let i = 0; i < 4; i++) { const x = lerp(a[0], b[0], 0.32 + 0.12 * i), l = A[3] * 0.34 * q, u = (k * 0.12 + i * 0.3) % 1 * 5; arrow(g, x, a[1] + 8 * z + u, x, a[1] + 12 * z + u + l, C.ctrl, 2.6, 8); } }); T(d > 0.5 ? "التيار الهابط" : "منظر من الخلف", A[0] + A[2] / 2, d > 0.5 ? a[1] - 30 * z : A[1] + 4, { at: "b", d: 2, c: d > 0.5 ? C.ctrl : C.muted, w: d > 0.5 ? 600 : 500 });
    g.restore(); line(g, wide ? [[B[0], 10], [B[0], H - 10]] : [[10, B[1]], [W - 10, B[1]]], C.line, 1.2);
    // the cut of the wing
    const c = Math.min(B[2] * 0.36, B[3] * 0.62), cx = B[0] + B[2] * 0.44, cy = B[1] + B[3] * 0.57, aoa = lerp(lerp(6.5, 11, slow(p)), 3, fast(p)), e = d * 21 * q, S = Math.sin(e * D2R), K = Math.cos(e * D2R), sp = lerp(lerp(0.68, 0.5, slow(p)), 1, fast(p));
    for (let j = 0; j < 5; j++) for (let i = 0; i < 9; i++) { const y = (j - 2) * c * 0.17, X = -c * 1.3 + ((i / 9 + p * 5 * sp + j * 0.21) % 1) * c * 3, f = (x) => y - (Math.abs(y) < c * 0.3 ? Math.exp(-((x / (c * 0.45)) ** 2)) * c * (y < 0 ? 0.12 : y > 0 ? -0.03 : 0.16) : 0) + Math.max(0, x + c * 0.4) * S * 0.62, l = (0.07 + 0.09 * sp) * c; if (X < c * 1.55) line(g, [[cx + X, cy + f(X)], [cx + X + l, cy + f(X + l)]], alpha(C.sys, 0.6), 1.7); }
    at(cx, cy, aoa * D2R, () => poly(g, FOIL.map(([x, y]) => [x * c, y * c]), mix(C.panel, C.struct, 0.6), C.ink, 2), g); T.keep([cx - c / 2, cy - c * 0.13, c, c * 0.22]);
    const F = B[3] * 0.36, x0 = cx - c * 0.17, y0 = cy - c * 0.11, x1 = x0 + F * S, y1 = y0 - F * K; if (e > 2) line(g, [[x0, y0], [x0, y0 - F]], C.muted, 1.4, { dash: [4, 4] }); arrow(g, x0, y0, x1, y1, C.hyd, 3.6, 10); T("الرفع", (x0 + x1) / 2, (y0 + y1) / 2, { at: "r", d: 9, c: C.hyd });
    if (e > 2) { arrow(g, x0, y1, x1, y1, C.accent, 3.6, Math.min(8, F * S * 0.7)); if (p > 0.48) T("المقاومة المستحثة", x1, y1, { at: "r", d: 7, c: C.accent }); const m = cy + c * 0.36; if (p < 0.66 && p > 0.45) { arrow(g, cx - c * 0.45, m - c * 0.5 * S, cx + c * 0.45, m + c * 0.4 * S, C.ctrl, 2.6, 8); T("الريح التي يلقاها الجناح", cx, m + 4, { at: "b", d: 5, c: C.ctrl }); } }
    const s4 = seg(p, 0.64, 0.68); fade(g, s4, () => { const x = B[0] + B[2] * 0.4, w = B[2] * 0.54, y = B[1] + B[3] - 33 * z; bar(g, x, y, w, 9 * z, lerp(0.45, 0.9, fast(p)), C, { c: C.sys }); bar(g, x, y + 17 * z, w, 9 * z, lerp(lerp(0.5, 0.92, slow(p)), 0.23, fast(p)), C, { c: C.accent }); if (s4 > 0.5) { T("السرعة", x, y + 4.5 * z, { at: "l", d: 6, c: C.sys }); T("المقاومة المستحثة", x, y + 21.5 * z, { at: "l", d: 6, c: C.accent }); } });
  },
};
