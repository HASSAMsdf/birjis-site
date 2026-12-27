// E253: the smooth part of the shank belongs in the hole and the thread in the nut. One joint cut open, three bolts: two ears of a fitting (above) hold the eye of a strut end (below) between them. The right bolt meets the wall
// with its whole side; the short one meets it with the crests of its thread, which dig in while the load changes direction; the long one stops the nut on the end of its thread, a gap away from the washer, until one more washer
// fills it. The strip shows the same joint enlarged. Grip and washers: FAA-H-8083-30B, ch. 7, p. 7-46 to 7-48; AC 43.13-1B, par. 7-37. Clearances and wear are drawn far larger than they are.
import { seg, segLin, lerp, alpha, mix, z1, tags, box, line, poly, disc, arrow, rr, tick, cross } from "../draw.js";
const { min, max, sin, abs, PI } = Math, YC = 32, PT = 2.4;
export default {
  id: "grip_in_hole", kind: "diagram", dur: 28,
  labels: { "أذنا الوصلة": "Ears of the fitting", "عين الدعامة": "Strut eye", "الجزء الأملس": "Smooth part", "السن": "Thread", "القطع والحلقات": "Thickness", "طول القبضة": "Grip length", "الجدار يستند كله": "The whole wall rests", "القمم تنغرز": "The crests dig in", "فراغ": "Gap", "حلقة ثانية": "Second washer", "الثقب يتسع": "The hole grows" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), wide = W / H > 1.35, A = wide ? [0, 0, W * 0.6, H * 0.76] : [0, 0, W, H * 0.56], S = min(A[2] / 110, A[3] / 63), OX = A[0] + A[2] / 2 - 77 * S, OY = A[3] - 63 * S, met = mix(C.panel, C.struct, 0.8), earC = mix(C.panel, C.struct, 0.42), eyeC = mix(C.panel, C.ctrl, 0.42);
    // which bolt: 0 right, 1 short, 2 long; a bolt leaves to the left and the next one comes in
    const k = p < 0.35 ? 0 : p < 0.655 ? 1 : 2, ge = [93, 55, 99.5][k], inn = [seg(p, 0.02, 0.09), seg(p, 0.35, 0.4), seg(p, 0.655, 0.7)][k] * (1 - [seg(p, 0.32, 0.345), seg(p, 0.632, 0.652), 0][k]), bo = -66 * (1 - inn);
    const w2 = k === 2 ? seg(p, 0.86, 0.9) : 0, back = k === 2 ? seg(p, 0.835, 0.865) * (1 - seg(p, 0.895, 0.94)) : 0, nIn = [seg(p, 0.08, 0.14) * (1 - seg(p, 0.3, 0.325)), seg(p, 0.4, 0.44) * (1 - seg(p, 0.613, 0.632)), seg(p, 0.7, 0.76)][k], stop = k === 2 ? (p > 0.88 ? 100 : 99.5) : 94, nx = lerp(134, stop, nIn * (1 - back)), spinN = nIn * 9 - back * 9, gap = k === 2 && nIn > 0.95 && p < 0.838;
    // the load: down on the eye and back again; how far the hole of the eye has grown
    const cyc = k === 1 ? sin(segLin(p, 0.46, 0.595) * PI * 6.5) * (1 - seg(p, 0.61, 0.622)) : k === 2 ? sin(segLin(p, 0.762, 0.822) * PI * 2.5) * (1 - seg(p, 0.827, 0.84)) : seg(p, 0.19, 0.23) * (1 - seg(p, 0.29, 0.31)), e = k === 1 ? 2.6 * seg(p, 0.46, 0.595) : 0, d = cyc * (0.6 + e), push = abs(d) > 0.55 + e * 0.9;
    // the joint in its own units, at any scale and place: the picture and the enlarged strip are the same drawing
    const sec = (ox, oy, s) => { const X = (x) => ox + x * s, Y = (y) => oy + y * s, R = (x, y, w, h, f, c = C.ink, lw = 1.3) => box(g, X(x), Y(y), w * s, h * s, 0, f, c, lw), tooth = (x) => { const u = ((x % PT) / PT + 1) % 1; return 1 - abs(2 * u - 1); };
      const wall = (y0, x0, x1, dir, grow) => { const q = []; for (let x = x0; x <= x1 + 0.01; x += 0.3) q.push([X(x), Y(y0 + dir * (grow * 0.55 + (x > ge ? grow * 0.45 * tooth(x) : 0)))]); return q; };
      // the two ears and the fitting that joins them, then the eye between them
      R(40, -30, 50, 36, earC); for (const x of [40, 76]) { R(x, -30, 14, YC - 8.6 + 30, earC); R(x, YC + 8.6, 14, 9, earC); } g.fillStyle = earC; g.fillRect(X(40) + 1, Y(-29), 50 * s - 2, 34 * s);
      for (const m of [-1, 1]) { const y0 = YC + m * 8.6 + d, w = wall(y0, 54, 76, m, e), y1 = m < 0 ? YC - 17 + d : 90; poly(g, [...w, [X(76), Y(y1)], [X(54), Y(y1)]], eyeC, C.ink, 1.3); }
      // the bolt: head and its washer, smooth part, thread
      R(36 + bo, YC - 13, 4, 26, mix(met, "#000", 0.15)); poly(g, [[36, -13], [29, -13], [26, -9], [26, 9], [29, 13], [36, 13]].map(([x, y]) => [X(x + bo), Y(YC + y)]), met, C.ink, 1.3); R(36 + bo, YC - 8, ge - 36, 16, mix(met, C.accent, 0.4), C.accent, 1.6); const th = []; for (let x = Math.ceil(ge / PT) * PT; x <= 118; x += PT / 2) th.push([x, 8 - 1.25 * (1 - tooth(x))]); th.unshift([ge, 8]); poly(g, [...th.map(([x, r]) => [X(x + bo), Y(YC - r)]), ...th.reverse().map(([x, r]) => [X(x + bo), Y(YC + r)])], met, C.ink, 1.1);
      // washers and nut, cut open: they stand above and below the bolt
      const ring = (x, w, h, f, c) => { for (const m of [-1, 1]) R(x, m < 0 ? YC - 8.3 - h : YC + 8.3, w, h, f, c); }; ring(lerp(134, 90, k === 2 ? inn : seg(nIn, 0, 0.6)), 4, 5.5, mix(met, "#000", 0.15), C.ink); if (w2 > 0) ring(lerp(134, 94, w2), 6, 5.5, C.accent, C.ink);
      ring(nx, 13, 7.5, met, C.ink); for (const m of [-1, 1]) line(g, [[X(nx + 6.5 + 5 * sin(spinN)), Y(YC + m * 9.4)], [X(nx + 6.5 + 5 * sin(spinN)), Y(YC + m * 15)]], alpha(C.ink, 0.45), 1.2);
      // what carries the load: the whole side, or the crests only
      if (inn > 0.98 && push && k < 2) { const q = d > 0 ? -1 : 1; if (!k) { line(g, [[X(54.5), Y(YC - 8.3)], [X(75.5), Y(YC - 8.3)]], C.hyd, max(3, 0.6 * s)); for (const x of [40.5, 76.5]) line(g, [[X(x), Y(YC + 8.3)], [X(x + 13), Y(YC + 8.3)]], C.hyd, max(3, 0.6 * s)); } else for (let x = Math.ceil(55 / PT) * PT + PT / 2; x < 76; x += PT) disc(g, X(x), Y(YC + q * 8.1), max(2, 0.3 * s), C.power); }
      if (gap) for (const m of [-1, 1]) { g.fillStyle = alpha(C.power, 0.55); g.fillRect(X(94), Y(YC + m * 11.5 - 3.2), (nx - 94) * s, 6.4 * s); } };
    g.save(); g.beginPath(); g.rect(A[0], A[1], A[2], A[3]); g.clip(); sec(OX, OY, S); g.restore(); const X = (x) => OX + x * S, Y = (y) => OY + y * S;
    if (abs(d) > 0.3) { const q = Math.sign(d), y = Y(56); arrow(g, X(65), y - q * 5 * S, X(65), y + q * 5 * S, C.ink, 4 * z, 11 * z); for (const x of [47, 83]) arrow(g, X(x), Y(12) + q * 4 * S, X(x), Y(12) - q * 4 * S, C.ink, 4 * z, 11 * z); }
    // two bars under the parts, to the same scale: what is to be held, and the grip that is there
    const y1 = wide ? H * 0.82 : H * 0.605, hb = 11 * z, y2 = y1 + hb * 1.75, tot = k === 2 ? 94 + 6 * (w2 > 0.99 ? 1 : 0) : 94, G = 36 + (ge - 36) * inn; box(g, X(36), y1 - hb / 2, (tot - 36) * S, hb, 2, mix(C.panel, C.struct, 0.7), C.ink, 1); if (inn > 0.03) box(g, X(36), y2 - hb / 2, (G - 36) * S, hb, 2, C.accent, C.ink, 1);
    if (inn > 0.98) { if (k === 1) box(g, X(ge), y2 - hb / 2, (94 - ge) * S, hb, 2, alpha(C.power, 0.22), C.power, 1.3); if (tot === 94 && k === 2) box(g, X(94), y2 - hb / 2, 5.5 * S, hb, 0, C.power); const m = [X(36) - 20 * z, (y1 + y2) / 2, 10 * z, C]; if (k === 1 || (k === 2 && w2 < 0.99 && nIn > 0.9)) cross(g, ...m); else if (nIn > 0.98 && p < 0.35 || p > 0.94) tick(g, ...m); }
    for (const [n, y, c] of [["القطع والحلقات", y1, C.ink], ["طول القبضة", y2, C.accent]]) T(n, X(100), y, { at: "r", d: 4, c, s: 12 * z });
    // the enlarged strip and where it looks
    const L = wide ? [W * 0.62, 10, W * 0.365, H * 0.76 - 14] : [8, H * 0.725, W - 16, H * 0.275 - 8], M = (wide ? 4 : k === 2 ? 2.9 : 3.3) * S, F = [k === 2 ? 97 : 66, k === 2 ? YC - 11.8 : YC - 7.2], fw = L[2] / M, fh = L[3] / M;
    g.save(); rr(g, L[0], L[1], L[2], L[3], 8); g.fillStyle = C.bg; g.fill(); g.clip(); sec(L[0] + L[2] / 2 - F[0] * M, L[1] + L[3] / 2 - F[1] * M, M); g.restore(); box(g, ...L, 8, null, C.accent, 1.8); box(g, X(F[0] - fw / 2), Y(F[1] - fh / 2), fw * S, fh * S, 3, null, alpha(C.accent, 0.9), 1.3); T.keep(L.map((v, i) => (i < 2 ? v + 2 : v - 4))); const q = (x, y) => [L[0] + L[2] / 2 + (x - F[0]) * M, L[1] + L[3] / 2 + (y - F[1]) * M], N = tags(g, W, H, C, env);
    const n = !k ? push && "الجدار يستند كله" : k === 1 ? p > 0.46 && (e > 1.6 ? "الثقب يتسع" : "القمم تنغرز") : gap ? "فراغ" : w2 > 0.98 && "حلقة ثانية"; if (inn > 0.98 && n) N(n, ...(k < 2 ? [L[0] + L[2] / 2, L[1] + L[3] - 15 * z] : q(w2 && !wide ? 95 : 97, YC - (w2 ? (wide ? 18.5 : 15.6) : 11.4))), { at: "c", c: !k ? C.hyd : w2 ? C.accent : C.power });
    if (p > 0.94) for (const [a, b] of [[23, 38], [116, 101]]) arrow(g, X(a), Y(YC + 21), X(b), Y(YC + 21), C.hyd, 4 * z, 11 * z);
    // names on the joint itself
    if (p > 0.1 && p < 0.185) { T("أذنا الوصلة", X(65), Y(3) + 12, { at: "c" }); T("عين الدعامة", X(65), Y(56), { at: "c" }); } if (inn > 0.98 && (p < 0.185 || (k === 1 && p < 0.46))) { T("الجزء الأملس", X(k ? 46 : 65), Y(YC), { at: "c", c: C.accent, mw: k ? 20 * S : 200 }); T("السن", X(k ? 72 : 110), Y(YC), { at: "c" }); }
  },
};
