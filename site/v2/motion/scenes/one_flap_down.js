// P259: from behind. The flap lever goes one setting down and only the right flap follows: more lift and drag on that side, so the aircraft rolls to the left, toward the wing
// with less flap. The lever goes back to the previous setting: both sides are equal again. If the flap does not come back: wheel to the right (the ailerons balance the lift), left pedal, and a flat landing
// without a wind from the side of the lowered flap.
import { cl, seg, lerp, alpha, mix, D2R, split, z1, tags, rear, sky, land, run, wind, arrow, line, poly, box, disc, cross, at } from "../draw.js";
export default {
  id: "one_flap_down", kind: "flight", dur: 22,
  labels: { "ذراع القلابات": "Flap lever", "المقود": "Wheel", "الدواستان": "Pedals", "رفع ومقاومة أكثر": "More lift and drag", "لم تتبعها": "Did not follow", "بقيت نازلة": "Stays down", "الريح": "Wind", "الجنيحان": "Ailerons" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.63), wide = B[0] > 0, z = z1(W, H), T = tags(g, W, H, C, env);
    const lev = 1 + seg(p, 0.15, 0.2) - seg(p, 0.36, 0.41) + seg(p, 0.585, 0.615) - seg(p, 0.635, 0.665), fl = 0.34, more = seg(p, 0.17, 0.25) - seg(p, 0.385, 0.46) + seg(p, 0.6, 0.65);
    const roll = -25 * (seg(p, 0.2, 0.32) - seg(p, 0.4, 0.52)) - 13 * (seg(p, 0.62, 0.68) - seg(p, 0.69, 0.76)), ail = 0.3 * (seg(p, 0.36, 0.4) - seg(p, 0.48, 0.53)) + 0.86 * seg(p, 0.67, 0.74), foot = 0.25 * (seg(p, 0.36, 0.4) - seg(p, 0.48, 0.53)) + 0.9 * seg(p, 0.68, 0.75), down = seg(p, 0.8, 0.95);
    // ---- the aircraft from behind, over the horizon
    g.save(); g.beginPath(); g.rect(...A); g.clip(); const hy = A[1] + A[3] * lerp(0.9, 0.72, down); sky(g, A[0], A[1], A[2], hy - A[1], C); land(g, A[0], hy, A[2], A[1] + A[3] - hy, C); if (down > 0) poly(g, [[A[0] + A[2] * 0.36, A[1] + A[3]], [A[0] + A[2] * 0.64, A[1] + A[3]], [A[0] + A[2] * 0.52, hy], [A[0] + A[2] * 0.48, hy]], alpha(mix(C.panel, C.struct, 0.6), down), alpha(C.ink, 0.4 * down));
    const span = Math.min(A[2] * 0.8, A[3] * 1.5), u = span / 11, x = A[0] + A[2] * 0.5, gy = A[1] + A[3] * 0.93, y = lerp(A[1] + A[3] * 0.5, gy - 1.96 * u, down), b = roll * D2R, q = (X, Y) => [x + (X * Math.cos(b) - Y * Math.sin(b)) * u, y + (X * Math.sin(b) + Y * Math.cos(b)) * u];
    rear(g, x, y, span, roll, C, { ail, rud: -foot, hi: { ail: C.ink, rud: C.ink } });
    const F = [fl, fl + 0.62 * more]; [-1, 1].forEach((s, i) => { const h = F[i] * 0.95; poly(g, [q(s * 0.6, 0.08), q(s * 2.8, -0.05), q(s * 2.8, -0.05 + h), q(s * 0.6, 0.08 + h)], alpha(C.accent, 0.85), C.accent, 1.3); });
    // the lift of each half of the wing
    [-1, 1].forEach((s, i) => { const L = 1.25 + (i ? 1.15 * more : 0), a = q(s * 1.9, -0.32), e = q(s * 1.9, -0.32 - L); arrow(g, a[0], a[1], e[0], e[1], C.sys, 3.4 * z, 10 * z); });
    // the ailerons that balance it: the left one lifts its wing, the right one takes lift away
    if (ail > 0.2) { const k = 1.5 * ail, a = [q(-4.1, -0.55), q(-4.1, -0.55 - k), q(4.1, -0.65 - k), q(4.1, -0.65)]; arrow(g, ...a[0], ...a[1], C.ink, 2.6 * z, 8 * z); arrow(g, ...a[2], ...a[3], C.ink, 2.6 * z, 8 * z); if (p > 0.66 && p < 0.8) T("الجنيحان", ...a[1], { at: "t", d: 6 }); }
    const big = (p > 0.17 && p < 0.42) || p > 0.62, t = q(2.7, 1.05); T.keep([x - 0.6 * u, y - 0.2 * u, 1.2 * u, 1.8 * u]);
    // the roll that nobody asked for
    if (roll < -6) { const n = [], r = 4.4 * u, a0 = -52 * D2R, a1 = a0 + roll * 1.5 * D2R; for (let k = 0; k <= 14; k++) { const a = lerp(a0, a1, k / 14); n.push([x + Math.cos(a) * r, y + Math.sin(a) * r * 0.86]); } line(g, n.slice(0, -1), C.caution, 3); arrow(g, ...n[12], ...n[14], C.caution, 3, 10); }
    if (big && p < 0.42) { T("رفع ومقاومة أكثر", ...t, { at: "brB", d: 14 * z, c: C.accent }); if (p > 0.24) T("لم تتبعها", ...q(-2.2, 0.55), { at: "bB", d: 10 }); }
    if (p > 0.64) T("بقيت نازلة", ...t, { at: "brB", d: 5, c: C.accent });
    if (p > 0.84) { const Y = A[1] + 30 * z, X = A[0] + A[2] - 20 * z; wind(g, [x + span * 0.22, A[1] + 48 * z, A[2], A[3] * 0.2], Math.PI, p * 900 * z, alpha(C.sys, 0.4), { n: 7, len: 18 }); arrow(g, X, Y, X - 54 * z, Y, C.sys, 3.4, 11); T("الريح", X - 26 * z, Y, { at: "b", d: 6, c: C.sys }); cross(g, X - 72 * z, Y, 10 * z, C); }
    g.restore();
    // ---- what the hands and the feet do
    g.fillStyle = C.bg; g.fillRect(...B); line(g, wide ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 1.5);
    const tall = B[3] > B[2] * 1.3, cw = tall ? B[2] : B[2] / 3, ch = tall ? B[3] / 3 : B[3], R = Math.min(cw * 0.33, ch * 0.26), Y = (i) => B[1] + ch * ((tall ? i : 0) + 0.44), X = (i) => B[0] + cw * ((tall ? 0 : i) + 0.5), now = (v) => (v ? C.accent : mix(C.panel, C.struct, 0.75));
    let cy = Y(0); const lx = X(0), sl = R * 2.1, ly = (n) => cy - sl / 2 + sl * (0.08 + 0.28 * n), on = (p > 0.14 && p < 0.22) || (p > 0.35 && p < 0.575) || (p > 0.58 && p < 0.68); box(g, lx - R * 0.16, cy - sl / 2, R * 0.32, sl, 5, C.panel, C.muted, 1.4); for (let n = 0; n < 4; n++) line(g, [[lx - R * 0.62, ly(n)], [lx - R * 0.26, ly(n)]], n === 1 ? C.ink : C.muted, n === 1 ? 2.6 : 1.6);
    if (p > 0.35 && p < 0.575) arrow(g, lx + R * 0.75, ly(2), lx + R * 0.75, ly(1), C.accent, 2.6, 9); if (p > 0.14 && p < 0.35) arrow(g, lx + R * 0.75, ly(1), lx + R * 0.75, ly(2), C.accent, 2.6, 9); box(g, lx - R * 0.4, ly(lev) - R * 0.14, R * 0.8, R * 0.28, 4, now(on), C.ink, 1.5);
    const wx = X(1); cy = Y(1); for (const s of [-1, 1]) line(g, [[wx + s * Math.sin(82 * D2R) * R * 1.12, cy - Math.cos(82 * D2R) * R * 1.12], [wx + s * Math.sin(82 * D2R) * R * 1.32, cy - Math.cos(82 * D2R) * R * 1.32]], C.muted, 2.4); disc(g, wx, cy, R * 0.2, C.panel, C.muted);
    at(wx, cy, ail * 80 * D2R, () => { line(g, [[-R * 0.86, -R * 0.62], [-R * 0.94, 0], [-R * 0.7, R * 0.34], [0, R * 0.12], [R * 0.7, R * 0.34], [R * 0.94, 0], [R * 0.86, -R * 0.62]], now(ail > 0.05), R * 0.24, { cap: "round" }); disc(g, 0, -R * 1.02, 2.6, C.ink); }, g);
    const f = cl(foot, 0, 1); cy = Y(2); [-1, 1].forEach((s) => { const k = s < 0 ? f : -f * 0.6, w = R * 0.62, h = R * 1.05, px = X(2) + s * R * 0.52, py = cy - k * R * 0.34; box(g, px - w / 2, py - h / 2, w, h, 5, now(s < 0 && f > 0.05), C.ink, 1.4); line(g, [[px - w * 0.28, py - h * 0.2], [px + w * 0.28, py - h * 0.2]], C.bg, 2); line(g, [[px - w * 0.28, py + h * 0.1], [px + w * 0.28, py + h * 0.1]], C.bg, 2); });
    ["ذراع القلابات", "المقود", "الدواستان"].forEach((t, i) => T(t, X(i), Y(i) + R * 1.18, { at: "b", d: 5, c: [on, ail > 0.05, f > 0.05][i] ? C.accent : C.muted, mw: cw - 6 }));
  },
};
