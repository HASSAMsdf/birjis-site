// E044: the pull in a skin runs through the metal like a stream (AC 43.13-1B, 4-38). A crack makes it crowd at the tips, a cutout with rounded corners calms it but it still has to go round, a patch of the right data takes it across:
// skin, rivets, patch, rivets, skin. A much stiffer patch draws the load to its own edges. Above: the skin from outside; below: the same cut through.
import { cl, seg, lerp, alpha, mix, split, z1, tags, line, arrow, disc, box, pipe, fade } from "../draw.js";
const HX = [-3.7, -2.8, 2.8, 3.7];
export default {
  id: "patch_load", kind: "diagram", dur: 24,
  labels: { "الحمل": "Load", "القشرة": "Skin", "شق": "Crack", "شق جديد": "New crack", "زاوية مدوّرة": "Rounded corner", "الرقعة": "Patch", "برشام": "Rivets", "تركيز الإجهاد": "Stress concentration", "منظر من الخارج": "From outside", "مقطع": "Cut through", "رقعة أصلب بكثير": "Much stiffer patch", "الحمل يعبر": "The load crosses" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W > H * 2, [A, B] = wide ? split(W, H, 0.6) : [[0, 0, W, H * 0.64], [0, H * 0.64, W, H * 0.36]], z = z1(W, H), T = tags(g, W, H, C, env);
    const hole = seg(p, 0.13, 0.18), crack = seg(p, 0.17, 0.27) * (1 - seg(p, 0.33, 0.38)), cut = seg(p, 0.33, 0.4), pt = seg(p, 0.5, 0.57), rv = seg(p, 0.57, 0.63), stiff = seg(p, 0.81, 0.87), on = seg(p, 0.6, 0.68);
    // x and y in units of the skin: the hole is at 0, the patch 4.6 to each side; both pictures share the same x
    const s = Math.min(A[2] / 15, (A[3] - 34 * z) / 8.2), cx = A[0] + A[2] / 2, cy = A[1] + A[3] / 2 + 8 * z, X = (x) => cx + x * s, Y = (y) => cy + y * s, hw = A[2] / s / 2 - 0.35, skin = mix(C.panel, C.struct, 0.42);
    box(g, X(-hw), Y(-4), 2 * hw * s, 8 * s, 3, skin, C.muted, 1.4); T.keep([X(-3), Y(-2), 6 * s, 4 * s]);
    // the patch, behind the skin; seen through it
    const pw = 4.6, ph = 3.4, thick = lerp(0.42, 1.15, stiff); if (pt > 0) fade(g, pt, () => box(g, X(-pw), Y(-ph) + (1 - pt) * 14, 2 * pw * s, 2 * ph * s, 5, alpha(C.sys, 0.24 + 0.22 * stiff), C.sys, 1.6 + 2 * stiff));
    // the opening: a small torn hole with a crack across the load, then a regular cutout with rounded corners
    const R = lerp(0.75 * hole + 1.35 * crack, 1.75, cut); if (cut < 0.02) { if (hole > 0) { g.beginPath(); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, r = s * 0.62 * hole * (i % 2 ? 1.18 : 0.88); g.lineTo(X(0) + Math.cos(a) * r, Y(0) + Math.sin(a) * r); } g.closePath(); g.fillStyle = C.bg; g.fill(); } } else box(g, X(-1.5 * cut), Y(-1.7 * cut), 3 * cut * s, 3.4 * cut * s, 0.75 * s, pt > 0.5 ? mix(C.bg, C.sys, 0.42) : C.bg, C.ink, 1.6);
    const ck = 2.1 * crack; if (crack > 0.02) for (const k of [-1, 1]) line(g, [[X(0), Y(k * 0.5)], [X(0.12), Y(k * lerp(0.5, ck, 0.4))], [X(-0.1), Y(k * lerp(0.5, ck, 0.7))], [X(0.04), Y(k * Math.max(0.5, ck))]], C.bg, 4 * z);
    // the load: lines that go round the opening (streamlines round a circle), straight once the patch carries them, drawn together by a stiff one
    const lineAt = (y0, x) => { const k = R * R * (1 - on), a = Math.abs(y0); let lo = Math.max(a, Math.sqrt(Math.max(0, k - x * x))), hi = a + Math.sqrt(k) + 0.01; for (let i = 0; i < 13; i++) { const m = (lo + hi) / 2; if (m - k * m / (x * x + m * m) < a) lo = m; else hi = m; }
      return Math.sign(y0) * (a + (lo - a) * (1 - 0.6 * (a / 4) ** 2)) * (1 - 0.3 * stiff * on * Math.max(0, 1 - Math.max(0, Math.abs(x) - pw + 0.3) / 2.6)); };
    const run = seg(p, 0.02, 0.1), N = 5; for (let j = 0; j < 2 * N; j++) { const y0 = (j - N + 0.5) * 0.72, q = []; for (let i = 0; i <= 56; i++) { const x = lerp(-hw, hw * (2 * run - 1), i / 56); q.push([X(x), Y(lineAt(y0, x))]); }
      const inn = pt > 0.5 && Math.abs(y0) < ph, near = Math.abs(y0) < 1.2; pipe(g, q, C, C.accent, 1, p * 420 * z, { w: 2 * z, gap: 30 * z, r: 2.2 * z, bare: true }); if (on > 0 && inn) { const m = q.filter((v) => v[0] > X(-HX[3]) && v[0] < X(HX[3])); fade(g, on, () => line(g, m, C.sys, 2.6 * z)); } }
    // where it crowds: red at the crack's tips and at the edges of a stiff patch, calmer round the cutout
    const glow = (x, y, r, c, a) => { if (a > 0.02) for (const k of [1, 0.66, 0.33]) disc(g, X(x), Y(y), r * s * k, alpha(c, 0.24 * a)); }; for (const k of [-1, 1]) { glow(0, k * Math.max(ck, 0.6), 0.85, C.power, crack); glow(0, k * 1.85, 0.7, C.accent, cut * (1 - on) * 0.55); if (stiff) for (const y of [-2.6, 0, 2.6]) glow(k * pw, y, 0.85, C.power, stiff); }
    // the new crack in the skin, along the edge of the stiff patch
    const nc = seg(p, 0.9, 0.97), nx = pw + 0.22; if (nc > 0) line(g, [[X(nx), Y(0)], [X(nx + 0.14), Y(0.5 * nc)], [X(nx - 0.08), Y(1.1 * nc)], [X(nx + 0.08), Y(1.7 * nc)]], C.bg, 5 * z), line(g, [[X(nx), Y(0)], [X(nx + 0.14), Y(0.5 * nc)], [X(nx - 0.08), Y(1.1 * nc)], [X(nx + 0.08), Y(1.7 * nc)]], C.power, 2.4 * z);
    // the rivets: two rows on each side, more of them on the stiff patch
    const RX = stiff > 0.5 ? [-4.1, -3.4, -2.7, -2, 2, 2.7, 3.4, 4.1] : HX, ry = stiff > 0.5 ? 9 : 5; if (rv > 0) RX.forEach((x) => { for (let i = 0; i < ry; i++) disc(g, X(x), Y(lerp(-2.8, 2.8, i / (ry - 1))), 0.22 * s * rv, mix(C.panel, C.ink, 0.75), C.bg, 1); });
    for (const k of [-1, 1]) arrow(g, X(k * (hw - 1.4)), Y(-4) - 9 * z, X(k * hw), Y(-4) - 9 * z, C.accent, 3 * z, 9 * z); T("الحمل", X(hw - 1.5), Y(-4) - 10 * z, { at: "l", d: 5, c: C.accent });
    // below: the same cut through; the skin, the patch under it, the rivets, and the way of the load
    const b = wide ? Math.min(B[2] / 13, B[3] / 6) : s, bx = B[0] + B[2] / 2, by = B[1] + B[3] * (wide ? 0.42 : 0.36), U = (x) => bx + x * b, bw = wide ? 6.2 : hw, t = Math.max(0.42 * b, 8 * z), V = (y) => by + y * t, th = t * (1 + 1.6 * stiff), gapx = Math.max(0.62 * hole, 1.5 * cut); line(g, wide ? [[B[0], 10], [B[0], H - 10]] : [[10, B[1]], [W - 10, B[1]]], C.line, 1);
    const drop = (1 - pt) * 22 * z; for (const k of [-1, 1]) { const x0 = k < 0 ? U(-bw) : U(gapx); box(g, x0, V(0), (bw - gapx) * b, t, 1, skin, C.muted, 1.3); } if (pt > 0) fade(g, pt, () => box(g, U(-pw), V(1) + 1 + drop, 2 * pw * b, th, 2, alpha(C.sys, 0.6), C.sys, 1.4));
    if (rv > 0) RX.forEach((x) => { box(g, U(x) - 0.16 * b, V(0), 0.32 * b, (t + th + 1) * rv, 0, mix(C.panel, C.ink, 0.75)); if (rv > 0.9) { box(g, U(x) - 0.34 * b, V(0) - 0.24 * b, 0.68 * b, 0.26 * b, 3, mix(C.panel, C.ink, 0.75)); box(g, U(x) - 0.32 * b, V(1) + 1 + th, 0.64 * b, 0.26 * b, 2, mix(C.panel, C.ink, 0.75)); } });
    const ym = V(0.5), yp = V(1) + 1 + th / 2, k = p * 420 * z, w = { w: 3.4 * z, gap: 20 * z, bare: true }; if (on > 0.3) { for (const i of stiff > 0.5 ? [0] : [1, 0]) { const a = RX[i], c = -a; pipe(g, [[U(-bw), ym], [U(a), ym], [U(a), yp], [U(c), yp], [U(c), ym], [U(bw), ym]], C, C.accent, seg(p, 0.61, 0.7), k, w); } } else for (const m of [-1, 1]) { const u = run * (1 - hole); pipe(g, m < 0 ? [[U(-bw), ym], [U(-gapx), ym]] : [[U(gapx), ym], [U(bw), ym]], C, C.accent, m < 0 ? cl(run * 2, 0, 1) : cl(run * 2 - 1, 0, 1), k, w); }
    if (hole > 0.5 && p < 0.5) for (const m of [-1, 1]) line(g, [[U(m * gapx), V(-0.5)], [U(m * gapx), V(1.5)]], cut > 0.5 ? C.accent : C.power, 2 * z); if (nc > 0) line(g, [[U(nx), V(-0.1)], [U(nx + 0.1), V(0.35)], [U(nx - 0.08), V(0.65)], [U(nx), V(1.1)]], C.power, 2.6 * z);
    T("منظر من الخارج", X(0), Y(-4), { at: "t", d: 5 * z, c: C.muted, w: 500 }); if (p < 0.5) T("مقطع", U(0), V(1), { at: "b", d: 12 * z, c: C.muted, w: 500 });
    if (p < 0.13) T("القشرة", U(-3), V(1), { at: "b", d: 10 * z, c: C.muted }); if (crack > 0.6) { T("شق", X(0.3), Y(1.4), { at: "r", d: 10, c: C.power }); T("تركيز الإجهاد", X(0.6), Y(-2.2), { at: "r", d: 8, c: C.power }); } if (cut > 0.8 && p < 0.5) T("زاوية مدوّرة", X(1.4), Y(-1.6), { at: "r", d: 12 * z, c: C.accent });
    if (p >= 0.5 && p < 0.81) { T("الرقعة", U(0), V(1) + th, { at: "b", d: 12 * z, c: C.sys }); if (rv > 0.6) T("برشام", U(HX[3]), V(1) + th + 0.3 * b, { at: "b", d: 6 * z, c: C.ink }); if (on > 0.9) T("الحمل يعبر", U(0), V(0), { at: "t", d: 8 * z, c: C.accent }); }
    if (stiff > 0.6) { T("رقعة أصلب بكثير", U(0), V(1) + th, { at: "b", d: 10 * z, c: C.sys }); T("تركيز الإجهاد", X(pw), Y(3), { at: "bt", d: 6, c: C.power }); if (nc > 0.9) T("شق جديد", U(nx), V(0), { at: "t", d: 12 * z, c: C.power }); }
  },
};
