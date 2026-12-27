// P196: the ground through the windshield on final. Every tuft on the ground leaves a streak: those short of the end of the path run down under the nose, those beyond it climb to the horizon, and one place stands still.
// First it is the chosen mark; with less power the path steepens and the still place falls short of the runway while the mark creeps to the horizon; power and nose bring it back. True perspective, angles enlarged a little.
import { cl, seg, segLin, lerp, alpha, mix, split, z1, tags, side, sky, line, poly, disc, arrow, plunger, tick, cross, fade } from "../draw.js";
const G = 0.062, pts = []; { let r = 7; const n = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 230; i++) { const q = 0.96 - 2.5 * (i / 230) ** 1.3, k = 0.05 + 0.22 * (0.85 - q); pts.push([q, (n() - 0.5) * 2 * Math.max(k, 0.03)]); } }
// x: how far before the mark, h: the height in units of the right path, m: the slope of the path now, th: pitch
const at = (p) => { let u;
  if (p < 0.38) { u = segLin(p, 0.1, 0.37); const x = lerp(1, 0.66, u); return [x, x, 1, -2]; }
  if (p < 0.575) { u = segLin(p, 0.4, 0.565); const x = lerp(0.66, 0.44, u), a = seg(p, 0.4, 0.43); return [x, lerp(0.66, 0.306, u), 1 + 0.61 * a, -2 - 3 * a]; }
  if (p < 0.725) { u = segLin(p, 0.6, 0.715); const a = seg(p, 0.6, 0.63); return [lerp(0.44, 0.306, u), 0.306, lerp(1.61, 0.0, a), -5 + 9 * a - 6 * seg(p, 0.705, 0.725)]; }
  if (p < 0.87) { u = segLin(p, 0.735, 0.87); const x = lerp(0.306, 0.07, u), a = seg(p, 0.725, 0.745); return [x, x, a, -2]; }
  u = segLin(p, 0.87, 0.97); return [lerp(0.07, -0.13, u), 0.07 * (1 - u) ** 2.4, 0, -2 + 9 * seg(p, 0.87, 0.94)]; };
export default {
  id: "still_point", kind: "flight", dur: 24,
  labels: { "علامتك": "Your mark", "هنا ينتهي مسارك": "Your path ends here", "الأفق": "Horizon", "الخانق": "Throttle", "مكان اللمس": "Touchdown", "تمر تحتك": "Passes beneath you", "تصعد نحو الأفق": "Climbs to the horizon" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, W / H > 1.35 ? 0.58 : 0.6), z = z1(W, H), T = tags(g, W, H, C, env), [x, h, m, th] = at(p), q0 = m > 0.05 ? x - h / m : -9, off = q0 > 0.02 && p > 0.41 && p < 0.61, level = p >= 0.6 && p < 0.735, end = seg(p, 0.87, 0.9), moving = p > 0.1 && (p < 0.375 || p > 0.4), grass = mix(C.bg, C.hyd, 0.2);
    // the windshield
    g.save(); g.beginPath(); g.rect(...A); g.clip(); const cx = A[0] + A[2] / 2, hy = A[1] + A[3] * (0.17 + 0.16 * end), F = A[3] * 0.4 / G, eh = h + 0.02 * end, Y = (q) => hy + F * G * eh / Math.max(x - q, 0.004), X = (q, l) => cx + F * l * 0.8 / Math.max(x - q, 0.004); sky(g, A[0], A[1], A[2], A[3], C); g.fillStyle = grass; g.fillRect(A[0], hy, A[2], A[3]);
    const hw = 0.0135, Q = (a, b, k0, k1) => [[X(a, hw * k0), Y(a)], [X(a, hw * k1), Y(a)], [X(b, hw * k1), Y(b)], [X(b, hw * k0), Y(b)]], n0 = Math.min(0.1, x - 0.005); if (n0 > -0.75) poly(g, Q(n0, -0.75, -1, 1), mix(C.panel, C.struct, 0.55), alpha(C.ink, 0.75), 1.4);
    for (let i = 0; i < 7; i++) { const a = -0.06 - i * 0.095; if (a < x - 0.03) poly(g, Q(a, a - 0.05, -0.04, 0.04), alpha(C.ink, 0.85)); } if (x > 0.115) for (const k of [-0.82, -0.54, -0.26, 0.12, 0.4, 0.68]) poly(g, Q(0.092, 0.066, k, k + 0.15), alpha(C.ink, 0.85));
    if (x > 0.05) for (const k of [-0.55, 0.27]) poly(g, Q(0.013, -0.022, k, k + 0.28), C.ink);
    // the ground and its streaks: where each tuft was a moment ago on this path
    const dl = 0.05 * (moving ? 1 : 0.0001) * Math.min(1, x / 0.5 + 0.25); for (const [q, l] of pts) { const D = x - q; if (D < 0.05 || Math.abs(l) < hw * 1.5 && q < 0.13 && q > -0.8) continue; const px = X(q, l), py = Y(q), D1 = D + dl, py1 = hy + F * G * (eh + dl * m) / D1, px1 = cx + F * l * 0.8 / D1, c = q > q0 ? C.accent : C.hyd; if (py > A[1] + A[3] + 40 || Math.abs(px - cx) > A[2]) continue; const s = cl(2.1 * z / Math.sqrt(D), 1.5, 6 * z); line(g, [[px1, py1], [px, py]], alpha(c, 0.55), Math.max(1.4, s * 0.8), { cap: "round" }); disc(g, px, py, s, c); }
    line(g, [[A[0], hy], [A[0] + A[2], hy]], C.ink, 2); const ym = Y(0), fl = 1 - end, vis = x > 0.06 && fl > 0.1;
    // the distance mark-horizon, with its first length kept beside it
    if (vis) fade(g, fl, () => { const mx = cx + Math.max(A[2] * 0.15, F * hw * 0.8 / x + 16 * z), y1 = hy + F * G, c = Math.abs(ym - y1) < 4 ? C.ink : C.caution; line(g, [[mx + 9 * z, hy], [mx + 9 * z, y1]], alpha(C.ink, 0.35), 5); line(g, [[mx + 2, y1], [mx + 17 * z, y1]], alpha(C.ink, 0.5), 2); line(g, [[cx + F * hw * 0.8 / x, ym], [mx, ym]], alpha(c, 0.8), 1.5, { dash: [4, 4] }); arrow(g, mx, (hy + ym) / 2, mx, hy + 1, c, 2.6); arrow(g, mx, (hy + ym) / 2, mx, ym, c, 2.6); });
    const star = (sx, sy, r, c) => { disc(g, sx, sy, r, null, C.bg, 6); disc(g, sx, sy, r, null, c, 3.2); disc(g, sx, sy, r * 0.28, c); }, still = p > 0.17 && !level && fl > 0.5 && q0 < x - 0.02, ys = Y(q0), sc = off ? C.power : C.hyd; if (still) star(cx, ys, 11 * z, off ? C.power : C.ink);
    poly(g, [[A[0], A[1] + A[3]], [A[0], A[1] + A[3] * 0.95], [cx - A[2] * 0.22, A[1] + A[3] * 0.9], [cx + A[2] * 0.22, A[1] + A[3] * 0.9], [A[0] + A[2], A[1] + A[3] * 0.95], [A[0] + A[2], A[1] + A[3]]], mix(C.panel, C.struct, 0.35), C.muted); g.restore();
    // from the side: the same path, the mark and the place where the path meets the ground
    g.save(); g.beginPath(); g.rect(...B); g.clip(); sky(g, B[0], B[1], B[2], B[3], C, { top: 0.08, low: 0.2 }); const st = B[0] === 0, gd = Math.max(25 * z, T.fs * 1.5 + 9 * z), gy = B[1] + B[3] - gd, bx = B[0] + B[2] * 0.3, K = B[2] * 0.54, V = Math.min(B[3] - gd - 34 * z, B[2] * 0.5), XB = (q) => bx + q * K, YB = (v) => gy - v * V * 0.86; g.fillStyle = grass; g.fillRect(B[0], gy, B[2], B[3]); g.fillStyle = mix(C.panel, C.struct, 0.75); g.fillRect(B[0], gy, XB(0.1) - B[0], 7 * z); g.fillStyle = C.ink; g.fillRect(XB(-0.022), gy, K * 0.035, 7 * z);
    const L = Math.min(B[2] * 0.21, B[3] * 0.42), r = L * 0.0266, wy = 0.13 * L, ay = YB(h) - wy; line(g, [[XB(1), YB(1)], [XB(0), gy]], alpha(C.ink, 0.35), 1.6, { dash: [3, 5] });
    if (!level && end < 0.5) line(g, [[XB(x), YB(h)], [XB(q0), gy]], off ? C.power : C.ink, 2.4, { dash: [8, 5] }); if (level) arrow(g, XB(x) - L * 0.5, YB(h), XB(x) - L * 0.5 - 30 * z, YB(h), C.hyd, 2.6); if (still) { disc(g, XB(q0), gy, 6 * z, sc, C.ink, 1.5); }
    side(g, XB(x) + 0.1 * L, ay, L, th * (st ? 1.2 : 1.2), C, { prop: true, turn: { wing_flaps: 25, elevator: -14 * end + (level ? -5 : 0) } });
    const pull = 0.42 + 0.34 * (seg(p, 0.4, 0.43) - seg(p, 0.6, 0.625)) - 0.28 * (seg(p, 0.6, 0.625) - seg(p, 0.715, 0.735)) + 0.58 * seg(p, 0.87, 0.92), tx = B[0] + 48 * z, ty = B[1] + 18 * z; plunger(g, tx, ty, 7 * z, pull, C, off ? C.power : level ? C.hyd : C.struct); g.restore();
    T.keep([tx - 36 * z, ty - 12 * z, 46 * z, 24 * z]); T("الخانق", tx - 12 * z, ty + 10 * z, { at: "b", d: 2, c: C.muted, bg: null });
    T("الأفق", A[0] + 8, hy, { at: "tr", d: 3, c: C.ink, bg: null });
    if (vis && (p < 0.17 || off)) T("علامتك", cx - F * hw * 0.8 / x - 4, ym, { at: "l", d: 5, c: C.ink });
    if (still && (off || p < 0.38 || p > 0.745)) T("هنا ينتهي مسارك", off ? cx - 11 * z : cx, off ? ys : p > 0.7 ? ys + 11 * z : Y(n0), { at: off ? "lb" : "b", d: 6, c: off ? C.power : C.ink });
    if (p > 0.12 && p < 0.38) { T("تصعد نحو الأفق", A[0] + 6, hy + F * G * 0.36, { at: "r", d: 0, c: C.hyd }); T("تمر تحتك", A[0] + 6, hy + F * G * 1.55, { at: "r", d: 0, c: C.accent }); }
    if (p > 0.955) { disc(g, XB(-0.13), gy, 6 * z, C.hyd, C.ink, 1.5); disc(g, XB(0), gy, 5 * z, null, C.ink, 2); T("مكان اللمس", XB(-0.13), gy + 5 * z, { at: "b", d: 2, c: C.hyd }); const lx = XB(0.42), ly = gy - 13 * z; line(g, [[lx, ly], [XB(0) + 6 * z, gy - 2]], C.ink, 1.6); T("علامتك", lx, ly, { at: "r", d: 0, c: C.ink }); }
  },
};
