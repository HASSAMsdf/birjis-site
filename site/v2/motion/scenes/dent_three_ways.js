// E038: the same tail load and the same dent on three ways of building a tailcone (FAA-H-8083-31B, ch. 1). Truss: the tubes carry, the cloth only covers. Monocoque: the skin carries everything, and the
// dent on its pressed lower side folds. Semi-monocoque: the load goes round the dent through stringers, bulkheads and the skin beside it. Then the 172's own tailcone: where the dent is counts, not only its size.
// The tail is pushed down, so the lower side is the compressed one. The bends are drawn larger than life.
import { seg, lerp, alpha, mix, z1, tags, fade, line, arrow, disc, box, poly, side, sideAt, PI2 } from "../draw.js";
const XD = 50, VD = 0.42, rad = (x) => lerp(1, 0.42, x / 100);
export default {
  id: "dent_three_ways", kind: "diagram", dur: 26,
  labels: { "جملونية": "Truss", "أحادية القشرة": "Monocoque", "شبه أحادية القشرة": "Semi-monocoque", "حمل الذيل": "Tail load", "الأنابيب سليمة": "Tubes are sound", "القشرة تنطوي": "The skin folds", "الحمل يلتف حوله": "The load goes round it", "مقوٍّ طولي": "Stringer", "حاجز": "Bulkhead", "الانبعاج": "The dent", "البعد عن الحاجز": "Distance to the bulkhead", "العربة نفسها": "The same cart" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), last = seg(p, 0.79, 0.84), h = H / 3, skin = mix(C.panel, C.struct, 0.6), dn = seg(p, 0.27, 0.3), dent = (x, y, r, c) => { g.save(); g.translate(x, y); g.scale(1.5, 1); [1, 0.7, 0.4].forEach((k, j) => disc(g, 0, (1 - k) * r / 2, r * k, mix(skin, C.bg, 0.35 + j * 0.22), j ? null : c, 2)); g.restore(); }, F = seg(p, 0.02, 0.08);
    fade(g, 1 - last, () => [0, 1, 2].forEach((i) => {
      const y0 = h * (i + 0.57), R = 0.31 * h, X0 = W * 0.05, L = W * 0.76, fold = i === 1 ? seg(p, 0.48, 0.56) : 0, sag = (x) => (0.12 * F * (x / 100) ** 2 + fold * 0.75 * Math.max(0, x - XD) / 50) * R, X = (x) => X0 + x / 100 * L, Y = (x, v) => y0 + rad(x) * v * R * (1 - (v > 0 ? 0.34 * fold * Math.exp(-(((x - XD) / 4) ** 2)) : 0)) + sag(x), P = (x, v) => [X(x), Y(x, v)], on = i === (p < 0.31 ? i : p < 0.46 ? 0 : p < 0.61 ? 1 : 2);
      const run = (f, o = {}) => { const a = []; for (let x = o.a || 0; x <= (o.b || 100); x += 2) a.push(P(x, f(x))); return a; }, ring = (x, c, w) => { g.beginPath(); g.ellipse(X(x), Y(x, 0), rad(x) * R * 0.24, rad(x) * R, 0, 0, PI2); g.strokeStyle = c; g.lineWidth = w; g.stroke(); }, flow = (q, w, c = C.sys) => line(g, q, alpha(c, F), w * z, { dash: [7 * z, 6 * z], off: p * 900 * z, cap: "butt" });
      g.save(); g.globalAlpha *= on ? 1 : 0.38; box(g, X0 - 9, y0 - R * 1.12, 9, R * 2.24, 2, mix(C.panel, C.struct, 0.4), C.muted, 1);
      poly(g, [...run(() => -1), ...run(() => 1).reverse()], i ? skin : mix(C.panel, C.accent, 0.13), i === 1 ? C.ink : C.muted, i === 1 ? 2.4 : 1.2); for (const x of i === 1 ? [0, 30, 70, 100] : [0]) ring(x, C.muted, 1.2);
      if (i === 0) { const n = [0, 36, 70, 100], tb = (q) => { line(g, q, C.ink, 3 * z); flow(q, 3.3); }; tb(run(() => -0.93)); tb(run(() => 0.93)); n.forEach((x, k) => { tb([P(x, -0.93), P(x, 0.93)]); if (k) tb([P(n[k - 1], k % 2 ? 0.93 : -0.93), P(x, k % 2 ? -0.93 : 0.93)]); }); }
      const near = (v, m) => (x) => { const d = v - VD, k = dn * Math.exp(-(((x - XD) / 9) ** 2)); return Math.abs(d) < m ? v + (d < 0 ? -1 : 1) * (m - Math.abs(d)) * k : v; };
      if (i === 1) for (const v of [-0.85, -0.6, -0.32, 0, 0.3, 0.55, 0.85]) { if (dn > 0.5 && Math.abs(v - VD) < 0.2) { flow(run(() => v, { b: 40 }), 1.8, C.power); flow(run(() => v, { a: 60 }), 1.8, C.power); } else flow(run(near(v, 0.2)), 1.8); }
      if (i === 2) { for (const x of [18, 38, 62, 82, 100]) ring(x, mix(skin, C.ink, 0.6), 2.4 * z); for (const v of [-0.72, -0.24, 0.12, 0.76]) { line(g, run(() => v), mix(skin, C.ink, 0.6), 2.6 * z); flow(run(() => v), 2.6); if (Math.abs(v - VD) < 0.4 && p > 0.61) line(g, run(() => v, { a: 36, b: 64 }), alpha(C.accent, seg(p, 0.64, 0.7)), 4.5 * z, { cap: "butt" }); } for (const v of [-0.48, 0.3, 0.55]) flow(run(near(v, 0.26)), 1.5); }
      // the dent, and on the monocoque the fold that starts from it
      if (dn > 0) { const c = P(XD, VD), r = 0.2 * R * dn * (1 + fold * 0.4); dent(...c, r, i === 1 && fold > 0.3 ? C.power : C.accent); if (fold > 0.05) for (const s of [-1, 1]) line(g, [P(XD + s * 4, VD + 0.1), P(XD + s * 3, 0.7), P(XD + s * 0.8, 1)], C.power, 2.4 * z); }
      // the cart comes from the viewer's side, touches the skin and goes back
      const ca = seg(p, 0.2, 0.27) - seg(p, 0.3, 0.35); if (ca > 0.02) { const k = lerp(1.7, 1, ca), [cx, cy] = P(XD, VD), u = R * 0.42 * k; g.save(); g.globalAlpha *= ca * 0.92; box(g, cx - u, cy - u * 0.15, 2 * u, u * 1.05, 3, mix(C.panel, C.ink, 0.5), C.ink, 1.4); line(g, [[cx - u * 0.8, cy + u * 0.4], [cx + u * 0.8, cy + u * 0.4]], C.ink, 1.2); for (const s of [-0.7, 0.7]) disc(g, cx + s * u, cy + u * 1.05, u * 0.2, C.bg, C.ink, 1.6); g.restore(); }
      const e = P(100, 0), ah = 0.34 * h; if (F > 0) arrow(g, e[0] + 9 * z, e[1] - 0.42 * R - ah * F - 2, e[0] + 9 * z, e[1] - 0.42 * R - 2 + 8 * z, C.sys, 4 * z, 12 * z);
      g.restore(); T.keep([X0, y0 - R * 0.95, L * 0.5, R * 1.9]); T(["جملونية", "أحادية القشرة", "شبه أحادية القشرة"][i], X0, y0 - R, { at: "t", d: 4, c: on ? C.ink : C.muted }); if (i === 0 && p > 0.08 && p < 0.2) T("حمل الذيل", e[0], e[1] + R * 0.45, { at: "b", d: 5, c: C.sys });
      if (on && p > 0.33) { const m = [0, ["الأنابيب سليمة", C.hyd], p > 0.55 && ["القشرة تنطوي", C.power], p > 0.64 && ["الحمل يلتف حوله", C.sys]][i + 1]; if (m) T(m[0], X(72), Y(66, -1), { at: "t", d: 6, c: m[1] }); } if (i === 0 && ca > 0.6) T("العربة نفسها", X(XD), y0 - R * 0.8, { at: "t", d: 6, c: C.ink });
    }));
    if (last > 0) fade(g, last, () => {
      const wide = W / H > 1.35, len = wide ? Math.min(W * 0.56, H * 1.7) : W * 0.94, cx = wide ? W * 0.02 + len * 0.36 : W * 0.03 + len * 0.36, cy = wide ? H * 0.5 : H * 0.24, S = (id, n) => sideAt(id, cx, cy, len, 0, false, n || 0); side(g, cx, cy, len, 0, C, { hi: { tailcone_bulkhead: C.accent, stringer: C.ctrl } });
      const b = S("tailcone_bulkhead"), s = S("stringer"), d = [b[0] - len * 0.035, b[1] + len * 0.018], r = wide ? Math.min(H * 0.42, W * 0.18) : H * 0.26, lx = wide ? W - r - 10 : W * 0.5, ly = wide ? H * 0.5 : H - r - 8; disc(g, ...d, 5 * z, null, C.ink, 2); line(g, wide ? [[d[0] + 5 * z, d[1]], [lx - r, ly]] : [[d[0], d[1] + 5 * z], [lx + r * 0.6, ly - r * 0.8]], alpha(C.ink, 0.6), 1.3);
      // the skin seen near: a bulkhead's and two stringers' rivet rows, the dent, and how far it is from them
      g.save(); g.beginPath(); g.arc(lx, ly, r, 0, PI2); g.clip(); g.fillStyle = skin; g.fillRect(lx - r, ly - r, 2 * r, 2 * r); const bx = lx + r * 0.42; g.fillStyle = alpha(C.accent, 0.3); g.fillRect(bx - r * 0.09, ly - r, r * 0.18, 2 * r); g.fillStyle = alpha(C.ctrl, 0.35); for (const v of [-0.52, 0.52]) g.fillRect(lx - r, ly + v * r - r * 0.07, 2 * r, r * 0.14);
      for (let k = -8; k < 9; k++) { disc(g, bx, ly + k * r * 0.125, r * 0.028, C.ink); for (const v of [-0.52, 0.52]) disc(g, lx + k * r * 0.125, ly + v * r, r * 0.028, C.ink); } dent(lx - r * 0.3, ly, r * 0.2, C.accent); g.restore(); disc(g, lx, ly, r, null, C.ink, 2.6);
      const u = seg(p, 0.87, 0.95), a0 = lx, a1 = bx - r * 0.09; if (u > 0) { arrow(g, (a0 + a1) / 2, ly, lerp((a0 + a1) / 2, a0, u), ly, C.ink, 2.4, 8 * z); arrow(g, (a0 + a1) / 2, ly, lerp((a0 + a1) / 2, a1, u), ly, C.ink, 2.4, 8 * z); }
      if (last > 0.8) { T("حاجز", b[0], b[1] - len * 0.03, { at: "t", d: 12 * z, c: C.accent, lead: true }); T("مقوٍّ طولي", s[0], s[1] + len * 0.03, { at: "b", d: 12 * z, c: C.ctrl }); T("الانبعاج", lx - r * 0.3, ly - r * 0.21, { at: "t", d: 0, c: C.accent }); if (u > 0.8) T("البعد عن الحاجز", lx, ly + r * 0.21, { at: "b", d: 0, c: C.ink }); }
    });
  },
};
