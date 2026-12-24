// P047: the same push given to a bubble of air on both sides. On the left (stable) it finds itself colder than the air round it and goes back down; on the right (unstable) it stays warmer and goes up by
// itself, swelling and cooling to the dew point, where the cloud begins and builds. Then one airplane crosses both: bumps, showers and a clear view, then smooth air and a view shut by haze.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, side, sky, line, arrow, disc, cloud, rain, tower, tree, house, hills, PI2 } from "../draw.js";
const hal = (i, b) => { let f = 1, r = 0; for (i++; i > 0; i = Math.floor(i / b)) { f /= b; r += f * (i % b); } return r; };
export default {
  id: "air_stability", kind: "flight", dur: 24,
  labels: { "هواء مستقر": "Stable air", "غير مستقر": "Unstable air", "دفعة": "Push", "أبرد": "Colder", "أدفأ": "Warmer", "نقطة الندى": "Dew point", "طبقية": "Stratus", "ركامية": "Cumulus", "غبار ودخان": "Dust and smoke", "زخّة": "Shower" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), hw = W / 2, gy = H * 0.9, top = 26 * z, Y = (v) => lerp(gy, top, v), L = hw / 2, R = hw * 1.5, r0 = Math.min(H * 0.052, hw * 0.1), D = 0.5, SB = 0.56, push = seg(p, 0.03, 0.14), late = seg(p, 0.42, 0.58), fly = segLin(p, 0.62, 0.98);
    sky(g, 0, 0, W, gy, C, { top: 0.04, low: 0.22 });
    // the far ground: sharp on the right, lost in the haze on the left
    const far = seg(p, 0.79, 0.86); hills(g, hw, gy, hw, H * 0.1, C); hills(g, 0, gy, hw, H * 0.1, C); g.fillStyle = mix(C.bg, C.hyd, 0.3); g.fillRect(0, gy, W, H); for (const o of [0, hw]) { tower(g, o + hw * 0.84, gy, H * 0.14, C); house(g, o + hw * 0.68, gy, 14 * z, C); house(g, o + hw * 0.3, gy, 17 * z, C); for (const [x, k] of [[0.08, 26], [0.17, 20]]) tree(g, o + hw * x, gy + 2, k * z, C); }
    // the clouds: flat and wide on the left, heaped and still growing on the right
    if (late > 0) { g.save(); g.beginPath(); g.rect(0, 0, hw, H); g.clip(); g.fillStyle = mix(C.bg, C.ink, 0.5); for (let i = 0; i < 9; i++) { const x = lerp(L, (i + 0.5) / 9 * hw, late), h = (11 + 3 * Math.sin(i * 2.2)) * z; g.beginPath(); g.ellipse(x, Y(SB), hw * 0.11, h * late, 0, 0, PI2); g.fill(); } g.fillRect(lerp(L, 0, late), Y(SB), hw * late, 9 * z * late); g.restore(); }
    const grow = seg(p, 0.34, 0.66), cw = hw * 0.6, hh = Math.min(cw, H * 0.44); g.save(); g.beginPath(); g.rect(hw, 0, hw, H); g.clip(); [[0, 0, 1], [-0.2, 0.2, 0.6], [0.17, 0.27, 0.66], [-0.05, 0.42, 0.62], [0.12, 0.56, 0.44]].forEach(([dx, dy, s], i) => { const k = cl(grow * 4 - i * 0.75, 0, 1); if (k > 0) { const w = cw * s * (0.4 + 0.6 * k); cloud(g, R + dx * cw, Y(D) - w * 0.19 - dy * hh * k, w, C, { c: mix(C.bg, C.ink, 0.46 + i * 0.045) }); } }); g.restore();
    const wet = seg(p, 0.6, 0.68); if (wet > 0) rain(g, [R - cw * 0.3, Y(D), cw * 0.6, gy - Y(D)], p * 1500 * z, alpha(C.ctrl, 0.85 * wet), { n: 60, len: 11 });
    line(g, [[hw + 4, Y(D)], [W - 4, Y(D)]], alpha(C.ctrl, p > 0.36 ? 0.9 : 0.35), 1.6, { dash: [5, 5] });
    // the two bubbles
    const ls = 0.13 + (p < 0.18 ? 0.19 * push : 0.19 * (1 - seg(p, 0.19, 0.37))), us = p < 0.18 ? 0.13 + 0.19 * push : lerp(0.32, D + 0.03, seg(p, 0.18, 0.4)), old = 1 - seg(p, 0.56, 0.62);
    const bub = (x, v, a, c, m) => { if (a < 0.02) return; const r = r0 * (1 + Math.max(0, v - 0.13) * 1.7); g.save(); g.globalAlpha = a; disc(g, x, Y(v), r, alpha(c, 0.18), c, 2.2); for (let i = 0; i < 16; i++) { const q = Math.sqrt(hal(i, 2)) * r * 0.85, b = hal(i, 3) * PI2; disc(g, x + Math.cos(b) * q, Y(v) + Math.sin(b) * q, 1.4 * z, C.ink); } g.restore(); T.keep([x - r, Y(v) - r, 2 * r, 2 * r]); return r; };
    line(g, [[L - hw * 0.2, Y(0.13)], [L + hw * 0.2, Y(0.13)]], alpha(C.muted, old), 1.4, { dash: [3, 4] }); line(g, [[R - hw * 0.2, Y(0.13)], [R + hw * 0.2, Y(0.13)]], alpha(C.muted, old), 1.4, { dash: [3, 4] });
    const cold = p > 0.18, a2 = 1 - seg(p, 0.37, 0.43); bub(L, ls, old, cold ? C.ctrl : C.ink); bub(R, us, a2, cold ? C.accent : C.ink); if (p > 0.4 && p < 0.62) for (let i = 0; i < 3; i++) { const u = (p * 7 + i / 3) % 1; bub(R + (i - 1) * hw * 0.11, lerp(0.14, D, u), Math.sin(u * Math.PI) * old, C.accent); }
    if (p > 0.03 && p < 0.18) for (const x of [L, R]) arrow(g, x, gy - 2, x, Y(p < 0.18 ? 0.13 + 0.19 * push : 0.3) + r0 * 1.5, C.ink, 5 * z, 13 * z); const s = seg(p, 0.18, 0.2) * a2, am = 26 * z; if (s > 0.05) { const x1 = L + r0 * 2, x2 = R - r0 * 2.1; g.save(); g.globalAlpha = s; if (p < 0.33) arrow(g, x1, Y(ls) - am / 2, x1, Y(ls) + am / 2, C.ctrl, 4.5 * z, 12 * z); arrow(g, x2, Y(us) + am / 2, x2, Y(us) - am / 2, C.accent, 4.5 * z, 12 * z); g.restore(); }
    // dust and smoke kept near the ground
    const hz = far; if (hz > 0) { const q = g.createLinearGradient(0, Y(0.42), 0, gy); q.addColorStop(0, alpha(C.caution, 0)); q.addColorStop(0.35, alpha(mix(C.caution, C.struct, 0.55), 0.72 * hz)); q.addColorStop(1, alpha(mix(C.caution, C.struct, 0.55), 0.9 * hz)); g.fillStyle = q; g.fillRect(0, Y(0.42), hw - 1, H - Y(0.42)); }
    line(g, [[hw, 0], [hw, H]], C.line, 2);
    // one airplane through both
    if (fly > 0) { const len = Math.min(hw * 0.36, H * 0.22), x0 = W + len * 0.4, X = (u) => lerp(x0, hw * 0.32, u), b = (x) => cl((x - hw * 1.02) / (hw * 0.1), 0, 1) * cl((W - x) / (hw * 0.15), 0, 1), al = (x) => Y(0.31) + b(x) * (Math.sin(x / hw * 25) * 8 + Math.sin(x / hw * 41) * 5) * z, u = 0.44 * segLin(p, 0.62, 0.78) + 0.56 * segLin(p, 0.83, 0.98), q = []; for (let i = 0; i <= 90; i++) { const x = X(u * i / 90); q.push([x, al(x)]); } line(g, q, C.accent, 2.4 * z); const x = X(u), pt = (al(x - 3) - al(x + 3)) * 5; side(g, x, al(x), len, cl(pt, -14, 14), C, { prop: true }); T.keep([x - len * 0.4, al(x) - len * 0.24, len, len * 0.45]); }
    T("هواء مستقر", L, 13 * z, { at: "c", c: C.ctrl, w: 700 }); T("غير مستقر", R, 13 * z, { at: "c", c: C.accent, w: 700 });
    if (p > 0.06 && p < 0.18) for (const x of [L, R]) T("دفعة", x, gy - 14 * z, { at: "rl", d: 10 }); if (p > 0.19 && p < 0.3) T("أبرد", L - r0, Y(ls), { at: "l", d: 8, c: C.ctrl }); if (p > 0.19 && p < 0.37) T("أدفأ", R + r0, Y(us), { at: "r", d: 10, c: C.accent }); if (p > 0.36 && p < 0.62) T("نقطة الندى", W - 4, Y(D), { at: "bl", d: 5, c: C.ctrl }); if (late > 0.9) { T("طبقية", L, Y(SB) - 15 * z, { at: "t", d: 4 }); } if (grow > 0.6) T("ركامية", hw + 6, Y(0.78), { at: "r", d: 2, mw: hw * 0.4 }); if (hz > 0.9) T("غبار ودخان", L, gy - 8 * z, { at: "tb", d: 0, c: C.caution }); if (wet > 0.9) T("زخّة", R + cw * 0.2, Y(0.42), { at: "r", d: 5, c: C.ctrl });
  },
};
