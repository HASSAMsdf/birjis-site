// P205: an S-turn across a road with the wind across it, seen from above; under it the bank along the same path, crossing for crossing (left bank above the zero line, right bank below it).
// The bank is steepest beside the downwind crossings, shallow beside the upwind one and zero over the road each time. Then the same flight with one constant bank: the air's circles, carried downwind.
import { seg, segLin, lerp, alpha, mix, D2R, z1, tags, top, rear, arrow, line, poly, disc, label, fade, wind } from "../draw.js";
const W0 = 0.25, K = 0.9 / 1.5625, PI = Math.PI, RI = 0.1;   // the wind as a share of the airspeed; the steepest bank's tangent; the share of a half circle spent rolling
const crab = (a) => Math.asin(W0 * Math.sin(a)), gs = (a) => W0 * Math.cos(a) + Math.cos(crab(a)), bk = (a) => Math.atan(K * gs(a) ** 2 / Math.cos(crab(a))) / D2R;
const roll = (u) => Math.min(1, segLin(u, 0, RI), 1 - segLin(u, 1 - RI, 1)), bank = (s) => (s < 1 ? -bk(s * PI) * roll(s) : bk((2 - s) * PI) * roll(s - 1));   // s 0..2 along the two half circles, + right
const F2 = 2.4746;   // where the second constant-bank circle meets the road again: sin f = W0 f
export default {
  id: "road_crossing", kind: "flight", dur: 24,
  labels: { "الريح": "Wind", "الميلان": "Bank", "يسار": "Left", "يمين": "Right", "صفر فوق الطريق": "Zero over the road", "ميلان ثابت": "Constant bank", "أكبر ميلان": "Steepest bank", "ميلان خفيف": "Shallow bank" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), Ah = H * (W / H > 1.35 ? 0.71 : 0.66), R = Math.min((W - 64 * z) / 4, (Ah - 50 * z) / 2.42), xa = (W - 4 * R) / 2, yr = Ah - 1.42 * R - 10 * z, len = Math.min(42 * z, R * 0.55), bad = seg(p, 0.8, 0.83), X = (s) => xa + s * 2 * R;
    // ---- the land, the road, the crossings carried down to the bank's line
    g.save(); g.beginPath(); g.rect(0, 0, W, Ah); g.clip(); g.fillStyle = mix(C.bg, C.hyd, 0.18); g.fillRect(0, 0, W, Ah); for (const [a, b, c, d, k] of [[0, yr, 0.36, Ah, 0.24], [0.62, yr, 0.4, Ah, 0.13], [0.3, 0, 0.3, yr, 0.25]]) { g.fillStyle = mix(C.bg, C.hyd, k); g.fillRect(a * W, b, c * W, d - b); }
    wind(g, [0, 0, W, Ah], PI / 2, p * 700 * z, alpha(C.sys, 0.35), { n: 14, len: 16 }); g.fillStyle = mix(C.panel, C.struct, 0.6); g.fillRect(0, yr - 7 * z, W, 14 * z); line(g, [[0, yr], [W, yr]], alpha(C.ink, 0.7), 1.4, { dash: [10, 9] });
    const on = (s) => { const i = s < 1 ? 0 : 1, a = (s - i) * PI; return i ? [X(1) + R - Math.cos(a) * R, yr - Math.sin(a) * R] : [X(0) + R - Math.cos(a) * R, yr + Math.sin(a) * R]; }, hd = (s) => { const a = s < 1 ? s * PI : (2 - s) * PI; return (PI - a - crab(a)) / D2R; };   // heading: down, left round to up, then right round to down
    const st = p < 0.11 ? -1 : p < 0.45 ? segLin(p, 0.11, 0.45) : 1 + segLin(p, 0.45, 0.79), y0 = 16 * z, c = st < 0 ? [X(0), lerp(y0, yr, p / 0.11)] : on(Math.min(2, st)), q = [[X(0), 0], [X(0), st < 0 ? c[1] : yr]], full = []; for (let i = 0; i <= 80; i++) { const s = i / 40; full.push(on(s)); if (s <= st) q.push(on(s)); } if (st > 0) q.push(c);
    line(g, full, alpha(C.ink, 0.35), 1.5, { dash: [4, 5] }); line(g, q, alpha(C.hyd, 1 - 0.55 * bad), 3.4); g.restore();
    const B = [xa, Ah + 24 * z, 4 * R, H - Ah - 44 * z], ym = B[1] + B[3] / 2, k = B[3] / 2 / 46, Y = (b) => ym + b * k;
    // ---- the bank along the path
    g.fillStyle = C.bg; g.fillRect(0, Ah, W, H - Ah); for (let i = 0; i < 3; i++) line(g, [[X(i), yr], [X(i), B[1] + B[3] + 4]], alpha(C.ink, 0.45), 1.3, { dash: [3, 5] });
    line(g, [[B[0] - 14 * z, ym], [B[0] + B[2] + 14 * z, ym]], C.muted, 1.6); const cv = [], cf = []; for (let i = 0; i <= 120; i++) { const s = i / 60; cf.push([X(s), Y(bank(s))]); if (s <= st) cv.push([X(s), Y(bank(s))]); }
    fade(g, 1 - 0.65 * bad, () => { line(g, cf, alpha(C.accent, 0.25), 1.6); if (cv.length > 1) { poly(g, [[X(0), ym], ...cv, [cv[cv.length - 1][0], ym]], alpha(C.accent, 0.25)); line(g, cv, C.accent, 3.2); } });
    label(g, env.t("الميلان"), W / 2, Ah + 13 * z, { s: T.fs, w: 700, c: C.accent }); T.keep([W / 2 - 40, Ah + 2, 80, 22 * z]); label(g, env.t("يسار"), B[0] - 14 * z, B[1] + 2 * z, { s: 12, c: C.muted, a: "left" }); label(g, env.t("يمين"), B[0] - 14 * z, B[1] + B[3] - 2 * z, { s: 12, c: C.muted, a: "left" });
    // ---- the aircraft from above and from behind
    const b = st < 0 ? 0 : bank(Math.min(2, st)), hs = Math.min(R * 0.74, yr * 0.62), rx = X(0) + R * 1.03, ry = yr * 0.44;
    fade(g, 1 - bad, () => { top(g, c[0], c[1], len, st < 0 ? 180 : hd(Math.min(2, st)), C); if (st >= 0) disc(g, X(st), Y(b), 5 * z, C.ink); line(g, [[rx - hs, ry], [rx + hs, ry]], alpha(C.ink, 0.5), 1.3, { dash: [5, 5] }); rear(g, rx, ry, hs * 1.9, b, C, { edge: Math.abs(b) > 1 ? C.accent : undefined }); });
    T.keep([c[0] - len * 0.7, c[1] - len * 0.7, len * 1.4, len * 1.4]);
    { const x = W - 24 * z, y = 12 * z; arrow(g, x, y, x, y + 40 * z, C.sys, 4.5, 12); T.keep([x - 8, y, 16, 40 * z]); T("الريح", x, y + 20 * z, { at: "l", d: 12, c: C.sys }); }
    if (bad < 0.5) { if (st > 0.03 && st < 0.4) T("أكبر ميلان", X(0.12), Y(-42), { at: "r", d: 14 * z, c: C.accent }); if (Math.abs(st - 1) < 0.06) T("صفر فوق الطريق", X(1), ym + 2, { at: "b", d: 10 * z, c: C.ink }); if (st > 1.08 && st < 1.55) T("ميلان خفيف", X(1.2), Y(14), { at: "b", d: 14 * z, c: C.accent }); if (st > 1.72) T("أكبر ميلان", X(1.88), Y(38), { at: "l", d: 20 * z, c: C.accent }); }
    // ---- one constant bank: circles in the air, slid downwind
    fade(g, bad, () => { const r = R * 0.94, e = segLin(p, 0.83, 0.985), tt = PI + 0.25 * PI / 0.75 + F2, t = e * tt, t1 = PI + 0.25 * PI / 0.75, w = (t) => { if (t < PI) return [X(0) + r * (1 - Math.cos(t)), yr + r * (Math.sin(t) + W0 * t), PI - t]; if (t < t1) return [X(0) + 2 * r, yr + r * (W0 * PI - 0.75 * (t - PI)), 0]; const f = t - t1; return [X(0) + 2 * r + r * (1 - Math.cos(f)), yr - r * (Math.sin(f) - W0 * f), f]; }, m = []; for (let i = 0; i <= 90; i++) m.push(w(t * i / 90)); const n = m[90]; line(g, m, C.power, 3.4); top(g, n[0], n[1], len, n[2] / D2R, C, { edge: C.power });
      const x1 = X(0) + 2 * r, x2 = x1 + r * (1 - Math.cos(F2)), bb = 30, z0 = [[X(0), -bb], [x1, -bb], [x1, bb], [x2, bb], [x2, 0]], xe = t < t1 ? lerp(X(0), x1, Math.min(1, t / PI)) : lerp(x1, x2, (t - t1) / F2); g.save(); g.beginPath(); g.rect(0, Ah, xe + 1, H); g.clip(); line(g, [[X(0), ym], ...z0.map(([x, v]) => [x, Y(v)])], C.power, 3.2); g.restore(); if (e > 0.3) T("ميلان ثابت", (X(0) + x1) / 2, Y(-bb), { at: "b", d: 6, c: C.power }); });
  },
};
