// E204: timing the magnetos to the engine. On the aircraft first: the marks at the front (the starter ring gear and the starter), the magnetos at the back. Then the work, step by step (PP p. 4-26 to 4-30, Figures 4-43
// and 4-53): the first cylinder comes up twice, and only on the compression stroke does the air push the thumb; the crankshaft is turned on, in its own direction, until the timing mark meets the dot on the starter;
// each magneto is turned in its slots until its points just open and its lamp comes on; at last one blade back and forward again: both lamps come on together, at the mark. The angle between the marks is the picture's.
import { cl, seg, segLin, lerp, alpha, mix, tags, fade, line, poly, disc, box, arrow, lamp, nut, cog, tick, cylinder, fit, z1, at, D2R, PI2 } from "../draw.js";
const R = "starter_ring_gear", S = "starter_motor", M = "magnetos", K = "crankshaft", MK = 330;   // MK: the crankshaft at the timing mark (0 and 360 = the piston at the top; 0 to 360 the intake and compression strokes)
const crank = (p) => (p < 0.44 ? lerp(-175, 290, segLin(p, 0.19, 0.42)) : p < 0.8 ? lerp(290, MK, seg(p, 0.48, 0.56)) : MK - 180 * (seg(p, 0.8, 0.85) - seg(p, 0.86, 0.95)));
const slot = (p, i) => (i ? 20 : 24) * (i ? seg(p, 0.71, 0.77) : seg(p, 0.61, 0.67));   // how far each magneto is turned in its slots
export default {
  id: "mag_timing", kind: "model", dur: 30, three: "aircraft",
  labels: { "علامات التوقيت": "Timing marks", "الماغنيتوان": "Magnetos", "الإبهام": "Thumb", "لا ضغط": "No pressure", "ضغط": "Pressure", "العادم يخرج": "Exhaust leaves", "الصمامان مغلقان": "Valves closed", "علامة التوقيت": "Timing mark", "القمة": "Top", "البادئ": "Starter", "ضوء التوقيت": "Timing light", "الأيسر": "Left", "الأيمن": "Right" },
  facts: [],
  rect: (W, H) => (W / H > 1.35 ? [(W - H) / 2 | 0, 0, H | 0, H] : [0, 0, W, H]),
  view(p, C) { const z = seg(p, 0.02, 0.13); return { only: [R, S, K, M], ghost: ["crankcase"], glow: { [R]: C.accent, [M]: C.sys }, cam: { fit: [R, S, M], dir: [lerp(0.5, 0.75, z), 0.4, lerp(-1.1, -0.8, z)], k: 1.12, fov: 26 } }; },
  over(g, W, H, p, C, env) {
    const T = tags(g, W, H, C, env), z = z1(W, H), flat = seg(p, 0.14, 0.18), A = C.accent, Q = C.sys;
    if (flat < 0.5) fade(g, 1 - 2 * flat, () => { T("علامات التوقيت", ...(env.at(R) || [0, 0]), { at: "b", d: 90 * z, lead: true, c: A }); T("الماغنيتوان", ...(env.at(M) || [0, 0]), { at: "t", d: 80 * z, lead: true, c: Q }); });
    if (flat <= 0) return; g.fillStyle = alpha(C.bg, flat); g.fillRect(0, 0, W, H);
    fade(g, seg(p, 0.16, 0.19), () => {
      const u = lerp(0.9, 0.5, seg(p, 0.57, 0.59)), [U, B] = W / H > 2 ? [[0, 0, W * u, H], [W / 2, 0, W / 2, H]] : [[0, 0, W, H * u], [0, H / 2, W, H / 2]], k = seg(p, 0.43, 0.48), a = crank(p), F = fit(U, 104, 53, 4 * z), s = F.s, P = F.P, st = mix(C.panel, C.struct, 0.6);
      // the first cylinder, with a thumb over the plug hole
      const c0 = P(17, 46), big = Math.min(H * 0.29, W * 0.3), cs = lerp(big, 18 * s, k), x = lerp(W / 2, c0[0], k), y = lerp(H * 0.93, c0[1], k), up = seg(a, 195, 290), o = { exh: 1 - seg(a, -40, 10), inl: seg(a, -10, 35) * (1 - seg(a, 160, 210)) };
      o.fill = a < 5 ? mix(C.bg, C.muted, 0.7) : mix(mix(C.bg, C.ctrl, 0.5), A, up); const c = cylinder(g, x, y, cs, a, C, o), t = c.topY - cs * 0.1;
      g.fillStyle = C.bg; g.fillRect(x - cs * 0.07, t - 1, cs * 0.14, cs * 0.1 + 2);
      fade(g, 1 - k, () => { const d = cs * (0.02 + 0.09 * up), w = cs * 0.15; g.save(); g.translate(x, t - d); g.rotate(-0.12); box(g, -w, -cs * 0.62, 2 * w, cs * 0.62, w, mix(C.ink, A, 0.35), C.ink); box(g, -w * 0.6, -cs * 0.3, w * 1.2, cs * 0.2, w * 0.5, mix(C.ink, A, 0.12)); g.restore();
        if (a < 0 && a > -170) for (const i of [0, 1]) { const u = (p * 40 + i / 2) % 1, X = x + c.bw * 0.95 + u * cs * 0.5, Y = t - cs * (0.05 + 0.3 * u); disc(g, X, Y, cs * (0.05 + 0.05 * u), alpha(C.muted, 1 - u)); }
        if (up) for (const i of [-1, 1]) arrow(g, x + i * cs * 0.24, c.py - cs * 0.3, x + i * cs * 0.06, c.topY + cs * 0.04, A, 2 * z, 7 * z);
        T.keep([x - c.bw * 1.5, t, c.bw * 3, H - t]); T("الإبهام", x - w, t - cs * 0.4, { at: "l", d: 8 * z }); if (a < 0) { T("لا ضغط", x + w, t - cs * 0.45, { at: "r", d: 10 * z, c: C.muted }); T("العادم يخرج", x + c.bw * 1.5, t + cs * 0.3, { at: "r", d: 6, c: C.muted }); } if (up > 0.3) { T("ضغط", x + w, t - cs * 0.45, { at: "r", d: 10 * z, c: A, w: 700 }); T("الصمامان مغلقان", x + c.bw * 1.5, t + cs * 0.3, { at: "r", d: 6 }); } });
      fade(g, k, () => {
        // the ring gear from the front: it turns against the clock; its two marks and the dot on the starter
        const [X, Y] = P(76, 23), r = 21 * s, D = 142, e = (d, q) => [X + Math.cos(d * D2R) * q, Y + Math.sin(d * D2R) * q], m = D - (a - MK), on = (a - MK) % 360 > -1; disc(g, ...e(D, r * 1.28), r * 0.46, st, C.muted); disc(g, ...e(D, r * 1.28), r * 0.13, C.panel, C.muted);
        cog(g, X, Y, r, -a * D2R, 44, C, C.struct); disc(g, X, Y, r * 0.86, mix(C.panel, C.struct, 0.35), C.muted); for (let i = 0; i < 6; i++) disc(g, ...e(m + 30 + i * 60, r * 0.42), r * 0.09, C.bg, C.muted); disc(g, X, Y, r * 0.2, C.struct, C.ink);
        line(g, [e(m, r * 0.62), e(m, r * 0.97)], A, 4 * z); line(g, [e(m + 360 - MK, r * 0.62), e(m + 360 - MK, r * 0.97)], C.ink, 2.4 * z); disc(g, ...e(D, r * 1.1), 3.6 * z, on ? A : C.ink, C.bg);
        const q = []; for (let i = 0; i <= 9; i++) q.push(e(-30 - i * 5, r * 1.12)); const bk = p > 0.8 && p < 0.855; if (bk) q.reverse(); if (p < 0.56 || (p > 0.8 && p < 0.95)) { line(g, q, Q, 2.4 * z); arrow(g, ...q[8], ...e(bk ? -22 : -83, r * 1.12), Q, 2.4 * z, 9 * z); }
        if (p < 0.6 && a > 318) { T("علامة التوقيت", ...e(m, r * 0.6), { at: "r", d: 4, c: A }); T("القمة", ...e(m + 360 - MK, r), { at: "l", d: 5 }); T("البادئ", ...e(D, r * 1.3), { at: "b", d: r * 0.55, c: C.muted }); }
      });
      // the two magnetos from behind: the cam stands with the engine, the housing with its points turns about it; nuts in the slots
      fade(g, seg(p, 0.59, 0.61), () => {
        const G = fit(B, 126, 64, 4 * z), n = G.s, ar = (r, d, w, c, W0) => { g.beginPath(); g.arc(0, 0, r * n, (d - w) * D2R, (d + w) * D2R); g.lineCap = "round"; g.strokeStyle = c; g.lineWidth = W0 * n; g.stroke(); }, L = (q, c, w) => line(g, q.map((e) => [e[0] * n, e[1] * n]), c, w * n);
        line(g, [G.P(47, 32), G.P(79, 32)], C.muted, 2); box(g, ...G.P(53, 25), 20 * n, 14 * n, 5, C.panel, C.muted);
        for (const i of [0, 1]) { const [mx, my] = G.P(i ? 100 : 26, 32), f = slot(p, i), rel = (((a - MK + f - (i ? 18 : 22)) % 180) + 180) % 180, th = (50.5 - rel) * D2R, h = 0.8 * (7.4 + 4.4 * Math.abs(Math.cos(th))), open = rel < 101, gap = open ? 0.9 + (h - 8.16) * 1.3 : 0, c = open ? A : Q;
          lamp(g, ...G.P(i ? 67.8 : 58.2, 32), 3.7 * n, A, open ? 1 : 0, C);
          at(mx, my, -f * D2R, () => { for (const d of [90, 270]) { ar(26, d, 34, C.muted, 10); ar(26, d, 34, st, 9); ar(26, d, 27, C.bg, 4.4); } disc(g, 0, 0, 21 * n, mix(C.bg, C.panel, 0.9), C.muted, 2);
            L([[-12, 6], [-12, 2], [-19, 2]], st, 2.2); L([[14, 11], [0, h + 2.4], [-12, 12.4 + gap]], C.muted, 1.4); disc(g, 14 * n, 11 * n, 2 * n, st, C.muted); box(g, -2.6 * n, h * n, 5.2 * n, 3 * n, 1, mix(C.panel, A, 0.35), C.ink, 1); box(g, -15 * n, 6.6 * n, 6 * n, 2.4 * n, 1, c); box(g, -15 * n, (9 + gap) * n, 6 * n, 2.4 * n, 1, c);
            const cq = []; for (let j = 0; j < 40; j++) { const b = j / 40 * PI2, r = 0.8 * n * (4.4 * Math.abs(Math.cos(b)) + Math.sqrt(54.8 - 19.4 * Math.sin(b) ** 2)); cq.push([Math.sin(b + th) * r, Math.cos(b + th) * r]); } poly(g, cq, mix(C.panel, C.struct, 0.75), C.ink, 1.3); disc(g, 0, 0, 1.8 * n, C.panel, C.ink);
          }, g);
          for (const d of [-26, 26]) nut(g, mx, my + d * n, 3.4 * n, 0.3, C, C.ink);
          if (f > 0.3 && f < (i ? 19.7 : 23.7)) { const w = (d) => [mx + Math.cos(d * D2R) * 23.7 * n, my + Math.sin(d * D2R) * 23.7 * n]; line(g, [25, 15, 5, -5, -15].map(w), A, 3 * z); arrow(g, ...w(-15), ...w(-28), A, 3 * z, 10 * z); }
          T(i ? "الأيمن" : "الأيسر", mx, my - 15 * n, { at: "c", c: C.muted });
        }
        T("ضوء التوقيت", ...G.P(63, 25), { at: "t", d: 5 }); if (p > 0.955) tick(g, ...G.P(63, 46), 4.5 * n, C);
      });
    });
  },
};
