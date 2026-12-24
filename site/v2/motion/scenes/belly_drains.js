// E160: the belly as a shallow basin. Water runs to the lowest point and out; the airplane stands on a slope and the lowest point is somewhere else; dirt plugs the hole, oil floats over the water and hides it, the metal under it corrodes; the hole is opened and the water leaves.
import { seg, ease, lerp, alpha, mix, split, fit, z1, tags, line, poly, disc, box, path, fade, side, ground, land, at, tick, D2R } from "../draw.js";
const HOLES = [0, 0.86], yB = (x) => 0.1 * (1 - Math.abs(x));                 // the skin of the belly: deepest in the middle when level
export default {
  id: "belly_drains", kind: "flow", dur: 30,
  labels: { "الماء": "Water", "فتحة تصريف": "Drain hole", "أوساخ": "Dirt", "زيت فوق الماء": "Oil over the water", "تآكل": "Corrosion", "أخفض نقطة": "Lowest point", "أخفض نقطة الآن": "Lowest point now", "البطن من الداخل": "Inside the belly", "إطار": "Frame" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, W > H * 1.35 ? 0.36 : 0.36), z = z1(W, H), T = tags(g, W, H, C, env), steel = mix(C.panel, C.struct, 0.62), wide = B[0] > 0;
    const tilt = 7.5 * (seg(p, 0.22, 0.28) - seg(p, 0.41, 0.47)), plug = seg(p, 0.47, 0.51) * (1 - seg(p, 0.82, 0.86)), w0 = B[2], s = Math.min((B[2] - 20) / 2.1, (B[3] - 30) / 1.0), cx = B[0] + w0 / 2, cy = B[1] + B[3] * (wide ? 0.55 : 0.62), a = tilt * D2R;
    const P = (x, y) => [cx + (x * Math.cos(a) - y * Math.sin(a)) * s, cy + (x * Math.sin(a) + y * Math.cos(a)) * s];
    line(g, wide ? [[B[0], 14], [B[0], H - 12]] : [[12, B[1]], [W - 12, B[1]]], C.line, 1);
    // the airplane on its ground
    { const L = Math.min(A[2] * 0.86, A[3] * 1.9), ax = A[0] + A[2] / 2 - L * 0.14, ay = A[1] + A[3] * (wide ? 0.5 : 0.5), gy = ground(L); g.save(); g.beginPath(); g.rect(...A); g.clip(); at(ax, ay, a, () => land(g, -A[2], gy, 2 * A[2], A[3], C), g); side(g, ax, ay, L, tilt, C, { hi: { fuselage: C.sys } }); g.restore(); }
    // how deep the water is under its level, and where it is
    const f1 = seg(p, 0.03, 0.1), d = 0.024 * f1 * (1 - seg(p, 0.44, 0.47)) + seg(p, 0.5, 0.62) * 0.08 * (1 - seg(p, 0.85, 0.95)), oil = seg(p, 0.55, 0.62) * (1 - seg(p, 0.87, 0.93));
    const N = 80, X = (i) => -1 + 2 * i / N; let low = -1e9, xl = 0; for (let i = 0; i <= N; i++) { const q = P(X(i), yB(X(i)))[1]; if (q > low) { low = q; xl = X(i); } }
    const lev = low - d * s, inW = []; for (let i = 0; i <= N; i++) { const q = P(X(i), yB(X(i))); if (q[1] > lev) inW.push(q); }
    // corrosion marks the metal where the water stood
    const rust = seg(p, 0.64, 0.74) * (1 - seg(p, 0.94, 0.98));
    if (inW.length > 1) { poly(g, [...inW, [inW[inW.length - 1][0], lev], [inW[0][0], lev]], alpha(C.ctrl, 0.75)); if (oil > 0) { g.save(); g.globalAlpha = oil; box(g, inW[0][0], lev - 5 * z, inW[inW.length - 1][0] - inW[0][0], 7 * z, 3, mix(C.bg, C.accent, 0.62), C.ink, 0.8); g.restore(); } }
    // stringers and frames: each has a notch at the bottom for the water to pass
    for (const x of [-0.98, -0.62, -0.3, 0.3, 0.62, 0.98]) { const end = Math.abs(x) > 0.9; line(g, [P(x, -0.42), P(x, yB(x) - (end ? 0 : 0.03))], steel, 7 * z, { cap: "butt" }); if (!end) line(g, [P(x - 0.05, -0.42), P(x + 0.05, -0.42)], steel, 5 * z, { cap: "butt" }); }
    const sk = []; for (let i = 0; i <= 20; i++) sk.push(P(-1 + i / 10, yB(-1 + i / 10) + 0.022)); 
    line(g, sk, C.ink, 9 * z, { cap: "butt" }); line(g, sk, steel, 7 * z, { cap: "butt" });
    for (const x of HOLES) { const q = P(x, yB(x) + 0.022); at(q[0], q[1], a, () => { g.fillStyle = C.bg; g.fillRect(-8 * z, -6 * z, 16 * z, 12 * z); for (const k of [-1, 1]) line(g, [[k * 8 * z, -5 * z], [k * 8 * z, 5 * z]], C.sys, 2.4); }, g); }
    if (rust > 0) for (const [x, r] of [[-0.3, 5], [-0.24, 4], [-0.15, 5.5], [0.13, 5], [0.22, 4.4], [0.31, 5.6], [-0.36, 3.8]]) disc(g, ...P(x, yB(x) + 0.008), r * z * rust, C.power);
    if (plug > 0) { const q = P(0, yB(0) + 0.01); for (const [x, y, r] of [[-5, 0, 6], [4, -3, 7], [1, 4, 6], [8, 2, 4], [-9, 3, 4]]) disc(g, q[0] + x * z, q[1] + (y - 26 * (1 - Math.min(1, plug * 1.4))) * z, r * z * Math.min(1, plug * 2), C.muted, C.ink, 0.8); }
    // water coming in at the left, running along the skin to the lowest point, and drops leaving
    const inn = f1 * (1 - seg(p, 0.18, 0.21)) + seg(p, 0.5, 0.53) * (1 - seg(p, 0.6, 0.63)); if (inn > 0) { const q = path([P(-0.86, -0.4), P(-0.86, yB(-0.86) - 0.014), P(-0.5, yB(-0.5) - 0.014), P(0, yB(0) - 0.014)]); line(g, q.part(0, f1), alpha(C.ctrl, 0.7 * inn), 3 * z); for (let i = 0; i < 7; i++) { const v = (i / 7 + p * 9) % 1; if (v < f1) { const m = q.at(v); disc(g, m.x, m.y, 3.4 * z, alpha(C.ctrl, inn), C.ink, 0.7); } } }
    if (tilt > 0.3 && p < 0.46) { const q = path([P(0, yB(0) - 0.014), P(0.46, yB(0.46) - 0.014), P(0.86, yB(0.86) - 0.014)]), u = seg(p, 0.25, 0.32); line(g, q.part(0, u), alpha(C.ctrl, 0.6 * (1 - seg(p, 0.41, 0.44))), 3 * z); for (let i = 0; i < 4; i++) { const m = q.at((i / 4 + p * 7) % 1 * u); disc(g, m.x, m.y, 3.4 * z, C.ctrl, C.ink, 0.7); } }
    const out = (x, k) => { if (k > 0) { const q = P(x, yB(x) + 0.04); for (let i = 0; i < 4; i++) { const v = (i / 4 + p * 14) % 1; disc(g, q[0], q[1] + v * 0.26 * s, 3.8 * z, alpha(C.ctrl, k * (1 - v * 0.6)), C.ink, 0.7); } } };
    out(0, seg(p, 0.1, 0.13) * (1 - seg(p, 0.24, 0.27))); out(0.86, seg(p, 0.31, 0.33) * (1 - seg(p, 0.42, 0.45))); out(0, seg(p, 0.85, 0.87) * (1 - seg(p, 0.95, 0.98)));
    // names
    T("البطن من الداخل", cx, B[1] + 14, { at: "c", c: C.muted, w: 500 });
    if (p < 0.2) { T("الماء", ...P(-0.86, -0.25), { at: "r", d: 10 * z, c: C.ctrl }); T("إطار", ...P(0.62, -0.3), { at: "r", d: 10 * z, c: C.muted }); if (p > 0.1) T("أخفض نقطة", ...P(0, 0.23), { at: "r", d: 16 * z, c: C.accent }); }
    if (p > 0.3 && p < 0.42) { T("أخفض نقطة الآن", ...P(0.86, 0.24), { at: "l", d: 16 * z, c: C.accent }); }
    if (p > 0.5 && p < 0.8) { if (p < 0.66) T("أوساخ", ...P(0, 0.11), { at: "b", d: 14 * z, lead: true, c: C.muted }); if (p > 0.6 && p < 0.66) T("زيت فوق الماء", P(0, 0)[0], lev, { at: "t", d: 22 * z, lead: true, c: C.accent }); if (p > 0.68) T("تآكل", ...P(0.22, yB(0.22)), { at: "b", d: 26 * z, lead: true, c: C.power }); }
    if (p > 0.86) { T("فتحة تصريف", ...P(0, 0.23), { at: "r", d: 16 * z, c: C.sys }); if (p > 0.97) tick(g, ...P(-0.2, 0.22), 9 * z, C); }
  },
};
