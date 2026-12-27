// E247: one O-ring cut through and drawn large (FAA-H-8083-31B, pp. 12-35 to 12-37). Free it is higher than its groove is deep; the wall slides over it and squeezes it; the fluid pushes it to the far side and
// it seals harder; more pressure presses the rubber into the gap, which nibbles it; a backup ring on the side away from the pressure shuts that gap. Last, the same ring goes over a bare thread and over a sleeve.
// The gap between piston and wall is drawn many times too wide.
import { cl, seg, lerp, alpha, mix, split, fit, z1, tags, fade, poly, disc, box, line, arrow, dial, tick, cross, rr, PI2 } from "../draw.js";
export default {
  id: "ring_squeeze", kind: "diagram", dur: 24,
  labels: { "جدار الأسطوانة": "Cylinder wall", "المكبس": "Piston", "أخدود": "Groove", "الحلقة": "O-ring", "السائل": "Fluid", "الضغط": "Pressure", "الفراغ": "Gap", "تسرب": "Leak", "حلقة إسناد": "Backup ring", "سن عارية": "Bare thread", "كم رقيق": "Thin sleeve" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W > H * 1.35, z = z1(W, H), T = tags(g, W, H, C, env), fit2 = seg(p, 0.8, 0.84), rub = mix(C.panel, C.accent, 0.5), wallC = mix(C.panel, C.struct, 0.62), pisC = mix(C.panel, C.struct, 0.34);
    if (fit2 < 0.99) fade(g, 1 - fit2, () => {
      const [A, B] = wide ? [[0, 0, W * 0.29, H], [W * 0.29, 0, W * 0.71, H]] : split(W, H, 0.34), F = fit(B, 340, 210, wide ? 14 : 4), M = F.P, u = F.s;
      const on = seg(p, 0.16, 0.27), P = 0.45 * seg(p, 0.33, 0.44) + 0.5 * seg(p, 0.5, 0.6) - 0.5 * (seg(p, 0.655, 0.67) - seg(p, 0.72, 0.77)), ex = seg(p, 0.53, 0.62) * (1 - seg(p, 0.655, 0.67)), bk = seg(p, 0.655, 0.7);
      const hatch = (x, y, w, h, d) => { g.save(); g.beginPath(); g.rect(...M(x, y), w * u, h * u); g.clip(); for (let i = -h; i < w; i += 13) line(g, [M(x + i, y + (d > 0 ? h : 0)), M(x + i + h, y + (d > 0 ? 0 : h))], alpha(C.ink, 0.13), 1); g.restore(); };
      // the piston with its groove, the wall that slides over it from the right
      const wx = lerp(300, 0, on), edge = wx + 26; poly(g, [[0, 74], [102, 74], [102, 150], [240, 150], [240, 74], [340, 74], [340, 210], [0, 210]].map((q) => M(...q)), pisC, C.muted, 1.6); hatch(0, 150, 340, 60, 1);
      const fl = seg(p, 0.29, 0.34); if (fl > 0) { const q = alpha(C.hyd, 0.3 + 0.5 * P); g.fillStyle = q; g.fillRect(...M(0, 62), 102 * fl * u, 12 * u); if (fl > 0.9) g.fillRect(...M(102, 62), 74 * u, 88 * u); }
      poly(g, [[wx, 46], [edge, 62], [340, 62], [340, 0], [wx, 0]].map((q) => M(...q)), wallC, C.muted, 1.6); hatch(edge, 0, 340 - edge, 62, -1);
      // the ring: round when free, squeezed under the wall, flat against the far side under pressure
      const sq = cl((171 + 40 - edge) / 60, 0, 1), h = lerp(102, 88, sq), w = lerp(102, 111, sq) - 3 * P, far = 240 - 25 * bk, cx = lerp(171, far - w / 2, cl(P * 3, 0, 1)), cy = 150 - h / 2, pts = [];
      for (let i = 0; i < 72; i++) { const a = i / 72 * PI2, c = Math.cos(a), s = Math.sin(a), n = 2 / lerp(2, c > 0 ? 7 : 3, Math.max(sq * 0.35, cl(P * 1.6, 0, 1))); pts.push(M(cx + Math.sign(c) * Math.abs(c) ** n * w / 2, cy + Math.sign(s) * Math.abs(s) ** n * h / 2)); }
      if (ex > 0) { const L = 240 + 40 * ex; poly(g, [[230, 62.5], [L - 6, 62.5], [L, 68], [L - 6, 73.5], [230, 73.5]].map((q) => M(...q)), rub, C.power, 2); }
      poly(g, pts, rub, C.accent, 2.6); if (ex > 0) { g.fillStyle = rub; g.fillRect(...M(226, 64), 16 * u, 8 * u); }
      if (bk > 0) fade(g, seg(p, 0.685, 0.71), () => box(g, ...M(216, 62.5), 23 * u, 86.5 * u, 2, mix(C.panel, C.ink, 0.82), C.ink, 1.4));
      if (P > 0.05) for (const y of [92, 112, 132]) arrow(g, ...M(cx - w / 2 - 6 - 30 * P, y), ...M(cx - w / 2 + 2, y), C.hyd, 2 + 2.5 * P * z, 8 * z);
      if (ex > 0.35) for (let i = 0; i < 4; i++) { const q = (p * 26 + i / 4) % 1; fade(g, (1 - q) * ex, () => disc(g, ...M(284 + 52 * q, 68), (i % 2 ? 3.4 : 2.6) * u, i % 2 ? rub : C.hyd, i % 2 ? C.power : null, 1)); }
      // where this is: the whole piston in its cylinder, the square is what the large picture shows; the gauge reads the fluid
      const G = fit(wide ? [A[0], H * 0.08, A[2], H * 0.4] : [0, 0, W * 0.6, A[3]], 190, 96, 8), Q = G.P, k = G.s, on2 = 150 - 150 * on; for (const y of [8, 76]) box(g, ...Q(10 + on2 * 0.6, y), (172 - on2 * 0.6) * k, 12 * k, 2, wallC, C.muted, 1.2); if (fl > 0) { g.fillStyle = alpha(C.hyd, 0.3 + 0.5 * P); g.fillRect(...Q(10, 20), 70 * fl * k, 56 * k); }
      box(g, ...Q(80, 22), 46 * k, 52 * k, 2, pisC, C.muted, 1.4); box(g, ...Q(126, 40), 60 * k, 16 * k, 1, pisC, C.muted, 1.2); for (const y of [20, 69]) box(g, ...Q(98, y), 9 * k, 7 * k, 3 * k, rub, C.accent, 1.4); box(g, ...Q(84, 6), 38 * k, 26 * k, 3, null, C.ink, 1.8);
      const r = wide ? Math.min(A[2] * 0.26, H * 0.17) : A[3] * 0.33, dx = wide ? A[2] * 0.5 : W * 0.8, dy = wide ? H * 0.69 : A[3] * 0.45; dial(g, dx, dy, r, P, C, { c: P > 0.7 ? C.accent : C.hyd }); T.keep([dx - r, dy - r, 2 * r, 2 * r]); T("الضغط", dx, dy + r, { at: "b", d: 3, c: C.muted });
      T.keep([...M(98, 40), 146 * u, 112 * u]);
      const inW = M(W, 0), nm = (t, x, y, o) => T(t, ...M(x, y), { d: 0, at: "c", bg: null, ...o }); if (inW && on > 0.95) nm("جدار الأسطوانة", 262, 30); nm("المكبس", 60, 184); if (p < 0.3) nm("أخدود", 171, 172, { c: C.muted }); if (on > 0.95 && p < 0.5) { line(g, [M(292, 68), M(292, 82)], C.muted, 1.4); nm("الفراغ", 292, 93, { c: C.muted }); } if (p < 0.14) T("الحلقة", ...M(118, 74), { at: "l", d: 10 * z, c: C.accent }); if (fl > 0.9 && ex < 0.2 && bk < 0.1) { line(g, [M(48, 69), M(48, 84)], C.hyd, 1.4); nm("السائل", 48, 95, { c: C.hyd }); } if (ex > 0.7) { nm("تسرب", 296, 92, { c: C.power, w: 700 }); } if (bk > 0.95) { line(g, [M(236, 143), M(262, 172)], C.ink, 1.4); nm("حلقة إسناد", 276, 184, { w: 700 }); }
    });
    if (fit2 > 0.01) fade(g, fit2, () => [0, 1].forEach((n) => {
      // the ring goes over the threaded end into its groove: the bare thread cuts it, the sleeve carries it over
      const F = fit([0, H * n / 2, W, H / 2], 340, 150, wide ? 10 : 2), M = F.P, u = F.s, t = seg(p, 0.85, 0.95), x = lerp(16, 236, t), cut = n ? 0 : seg(p, 0.875, 0.915), met = mix(C.panel, C.struct, 0.5);
      const th = [[40, 60]]; for (let i = 0; i < 9; i++) th.push([46 + i * 12, 52], [52 + i * 12, 60]); th.push([160, 60], [160, 50], [228, 50], [228, 58], [246, 58], [246, 50], [330, 50], [330, 110], [246, 110], [246, 102], [228, 102], [228, 110], [160, 110], [160, 100]); for (let i = 8; i >= 0; i--) th.push([52 + i * 12, 100], [46 + i * 12, 108]); th.push([40, 100]); poly(g, th.map((q) => M(...q)), met, C.ink, 1.5); for (let i = 0; i < 9; i++) line(g, [M(46 + i * 12, 53), M(52 + i * 12, 107)], alpha(C.ink, 0.35), 1.1);
      if (n) poly(g, [[26, 58], [42, 46], [168, 46], [168, 114], [42, 114], [26, 102]].map((q) => M(...q)), alpha(mix(C.panel, C.ink, 0.86), 0.92), C.ink, 1.4);
      const hh = lerp(34, 27, seg(p, 0.935, 0.95)), jig = n || t <= 0.12 || t > 0.6 ? 0 : Math.sin(t * 90) * 2; box(g, ...M(x - 8, 80 - hh - 3 + jig), 16 * u, (2 * hh + 6) * u, 7 * u, rub, C.accent, 2.4);
      if (cut > 0) { for (const y of [80 - hh + 3, 80 + 4, 80 + hh - 9]) poly(g, [[x - 9, y - 4], [x - 9 + 11 * cut, y + 1], [x - 9, y + 5]].map((q) => M(q[0], q[1] + jig)), C.bg, C.power, 1.8); for (let i = 0; i < 3; i++) disc(g, ...M(76 + i * 30, 120 + (i % 2) * 7), 3 * u * cut, rub, C.power, 1.3); }
      T.keep([...M(26, 40), 304 * u, 88 * u]); T(n ? "كم رقيق" : "سن عارية", ...M(100, 42), { at: "t", d: 5 * u, c: n ? C.ink : C.power, w: 700 }); if (p > 0.95) (n ? tick : cross)(g, ...M(290, 80), 17 * u, C);
    }));
  },
};
