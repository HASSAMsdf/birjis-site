// E240: the hole decides, not the rivet. Three rivets, one drill a little smaller than the shank: to the depth of the head only (the head climbs the drill: stop); too deep (the shank turns with it and tears the metal);
// off centre (the wall is cut). The shanks are driven out with the sheet supported, and a new rivet of the old size fills the first hole only. The damage is enlarged. FAA-H-8083-31B, ch. 4, p. 4-44 to 4-46 (Figure 4-98);
// AC 43.13-1B, p. 4-12.
import { seg, lerp, alpha, mix, z1, tags, box, disc, line, poly, fade, tick, cross, label, PI2 } from "../draw.js";
const { min, max, sin, cos } = Math, RAG = [0.72, 0.58, 0.8, 0.61, 0.7, 0.55, 0.78, 0.6, 0.74, 0.57, 0.68, 0.62];
export default {
  id: "three_holes", kind: "explode", dur: 28,
  labels: { "قف": "Stop", "الساق تدور": "Shank turns", "الجدار مقطوع": "Wall cut", "العلامة منحرفة": "Mark off center", "من فوق": "From above", "سند": "Support", "سليم": "Sound", "ممزق": "Torn" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), cw = W / 3, s = min(cw / 3.05, H / 8.6), y0 = H * 0.375, yb = H - 1.28 * s - max(24, 24 * z), hc = cw / 2 / s + 0.03, met = mix(C.panel, C.ink, 0.62), A = mix(C.panel, C.struct, 0.7), B = mix(C.panel, C.sys, 0.42), dc = mix(C.panel, C.accent, 0.55), S = [[0.16, 0.25, 0.04], [0.34, 0.44, 0.95], [0.52, 0.61, 0.72]];
    const Y = (y) => y0 + y * s, out = seg(p, 0.7, 0.75), sup = seg(p, 0.66, 0.69) * (1 - seg(p, 0.8, 0.83)), pun = seg(p, 0.67, 0.7) * (1 - seg(p, 0.8, 0.83)), nw = seg(p, 0.84, 0.91);
    for (let i = 0; i < 3; i++) {
      const cx = cw * (i + 0.5), X = (x) => cx + x * s, [t0, t1, dep] = S[i], off = i === 2 ? 0.36 : 0, on = seg(p, t0 - 0.02, t0), cut = seg(p, t0, t1), gone = seg(p, t1 + 0.055, t1 + 0.08), tip = lerp(-0.62, dep, cut), rd = 0.41, dmg = i ? seg(p, t0 + (t1 - t0) * 0.5, t1) : 0, busy = p > 0.13 && p < 0.65, act = p > t0 - 0.02 && p < t1 + 0.08;
      g.save(); if (busy) g.globalAlpha = act ? 1 : 0.42;
      // the sheets with the hole as it is now
      const wl = i === 1 ? (y) => 0.5 + dmg * (0.1 + 0.1 * sin(y * 23)) : () => 0.5, wr = i === 2 ? (y) => (y < 0.62 ? lerp(0.5, 0.77, dmg) : 0.5) : wl;
      for (const j of [0, 1]) for (const d of [-1, 1]) { const f = d < 0 ? wl : wr, a = j * 0.55, P = [[X(d * hc), Y(a)]]; for (let k = 0; k <= 8; k++) { const y = a + 0.55 * k / 8; P.push([X(d * f(y)), Y(y)]); } P.push([X(d * hc), Y(a + 0.55)]); poly(g, P, j ? B : A, null); line(g, P.slice(0, 2), j ? C.sys : C.ink, 1.5); line(g, P.slice(-2), j ? C.sys : C.ink, 1.5); line(g, P.slice(1, -1), dmg > 0.3 && (i === 1 || d > 0) ? C.power : C.muted, dmg > 0.3 && (i === 1 || d > 0) ? 2.4 : 1.2); }
      // the old rivet: shank with its shop head, the drilled part taken out
      const dy = out * 2.1, sp = i === 1 && p > t0 + 0.05 && p < t1 + 0.05 ? sin(p * 420) : 0; fade(g, 1 - seg(p, 0.75, 0.785), () => { const D = max(0, tip); poly(g, [[-0.48, 0], [-0.48, 1.12], [-0.76, 1.14], [-0.76, 1.6], [0.76, 1.6], [0.76, 1.14], [0.48, 1.12], [0.48, 0]].map((q) => [X(q[0]), Y(q[1] + dy)]), met, C.ink, 1.4); if (D > 0) { poly(g, [[off - rd, -0.03], [off + rd, -0.03], [off + rd, D - 0.16], [off, D], [off - rd, D - 0.16]].map((q) => [X(min(q[0], 0.77)), Y(q[1] + dy)]), C.bg, null); } if (sp) for (const x of [-0.3, 0, 0.3]) line(g, [[X(x + sp * 0.14), Y(1.18)], [X(x + sp * 0.14), Y(1.56)]], alpha(C.ink, 0.5), 1.6); });
      // the made head, filed flat; it climbs with the drill
      const free = seg(p, t1 - 0.012, t1 + 0.03), hy = i === 1 ? -0.95 * seg(p, t0 + 0.05, t0 + 0.08) : -0.85 * free, hx = 0; fade(g, 1 - gone, () => { const h = [[-1, 0], [-0.93, -0.22], [-0.72, -0.4], [0.72, -0.4], [0.93, -0.22], [1, 0]]; poly(g, h.map((q) => [X(q[0] + hx), Y(q[1] + hy)]), met, C.ink, 1.5); if (tip < -0.36) poly(g, [[off - 0.13, -0.42], [off + 0.13, -0.42], [off, -0.26]].map((q) => [X(q[0]), Y(q[1])]), C.bg, i === 2 ? C.power : C.accent, 1.5); });
      // the drill
      fade(g, on * (1 - gone), () => { const y = tip - 1.6 * gone, tp = -y0 / s - 0.3; poly(g, [[off - rd, tp], [off + rd, tp], [off + rd, y - 0.16], [off, y], [off - rd, y - 0.16]].map((q) => [X(q[0]), Y(q[1])]), dc, C.accent, 1.5); g.save(); g.beginPath(); g.rect(X(off - rd), 0, 2 * rd * s, max(0, Y(y - 0.18))); g.clip(); const k = (p * 60) % 1; for (let q = 0; q < 14; q++) { const v = y - 0.2 - (q + k) * 0.36; line(g, [[X(off - rd), Y(v)], [X(off + rd), Y(v - 0.36)]], alpha(C.bg, 0.85), 2.2); } g.restore(); });
      // support from below, the punch from above
      fade(g, sup, () => { for (const d of [-1, 1]) box(g, X(d * 1.16) - 0.34 * s, Y(1.12), 0.68 * s, 0.9 * s, 3, mix(C.panel, C.hyd, 0.45), C.hyd, 1.5); });
      fade(g, pun, () => { const y = lerp(-0.2, 1.75, out) + (i === 1 ? 0.6 * (1 - out) : i === 2 ? 0.4 * (1 - out) : 0), tp = -y0 / s - 0.3; poly(g, [[-0.34, y], [0.34, y], [0.34, tp], [-0.34, tp]].map((q) => [X(q[0]), Y(q[1])]), mix(C.panel, C.ctrl, 0.5), C.ctrl, 1.5); });
      // a new rivet of the old size
      fade(g, nw, () => { const y = lerp(-1.9, 0, nw), c = i ? C.muted : C.hyd; poly(g, [[-1, 0], [-0.9, -0.24], [-0.5, -0.43], [0.5, -0.43], [0.9, -0.24], [1, 0], [0.49, 0], [0.49, 1.95], [-0.49, 1.95], [-0.49, 0]].map((q) => [X(q[0]), Y(q[1] + y)]), i ? alpha(met, 0.9) : mix(C.panel, C.hyd, 0.5), c, 1.8); });
      // the same place from above
      const R = 1.28 * s, U = (x) => cx + x * s; disc(g, cx, yb, R, A, C.muted, 1.4); const ho = seg(p, 0.75, 0.785); if (ho < 1) { disc(g, cx, yb, 0.5 * s, met, C.ink, 1.3); fade(g, 1 - free, () => { disc(g, cx, yb, s, met, C.ink, 1.5); }); if (tip > -0.4) { g.save(); disc(g, U(off), yb, rd * s, mix(C.bg, met, 0.15), C.bg, 1); g.restore(); } else { line(g, [[U(off - 0.14), yb], [U(off + 0.14), yb]], C.bg, 2.4); line(g, [[U(off), yb - 0.14 * s], [U(off), yb + 0.14 * s]], C.bg, 2.4); } }
      const hole = (f, e, w) => { if (i === 1) { const P = []; for (let k = 0; k < 36; k++) { const a = k * PI2 / 36, r = lerp(0.5, lerp(RAG[k / 3 | 0], RAG[((k / 3 | 0) + 1) % 12], k % 3 / 3), dmg) * s; P.push([cx + cos(a) * r, yb + sin(a) * r]); } poly(g, P, f, e, w); } else { if (i === 2) { disc(g, U(off), yb, rd * s, f, e, w * 2); } disc(g, cx, yb, 0.5 * s, f, i === 2 ? null : e, w); if (i === 2) { g.beginPath(); g.arc(cx, yb, 0.5 * s, 0.98, PI2 - 0.98); g.strokeStyle = e; g.lineWidth = w; g.stroke(); disc(g, U(off), yb, rd * s - w, f, null); } } };
      if (i === 1 && dmg > 0 && ho < 1) { g.globalAlpha *= dmg; hole(null, C.power, 2.4); g.globalAlpha /= dmg; } if (ho > 0) fade(g, ho, () => hole(C.bg, i ? C.power : C.hyd, 2.6)); if (nw > 0.6) fade(g, seg(p, 0.89, 0.92), () => disc(g, cx, yb, 0.49 * s, i ? met : mix(C.panel, C.hyd, 0.5), i ? C.ink : C.hyd, 1.4));
      g.restore();
      label(g, String(i + 1), cx - 1.3 * s, yb + 0.96 * s, { s: 14 * Math.min(z, 1.2), w: 700, c: act && busy ? C.accent : C.muted });
      if (nw > 0.95) (i ? cross : tick)(g, cx + 1.05 * s, yb + 0.95 * s, 10 * z, C);
    }
    const cxi = (i) => cw * (i + 0.5); if (p < 0.13) { T("العلامة منحرفة", cxi(2), Y(-0.5), { at: "t", d: 8, c: C.power }); T("من فوق", cxi(1), yb - 1.28 * s, { at: "t", d: 5, c: C.muted, w: 500 }); }
    if (p > 0.255 && p < 0.33) T("قف", cxi(0) + 1.0 * s, Y(-0.6), { at: "r", d: 8, c: C.accent }); if (p > 0.4 && p < 0.52) T("الساق تدور", cxi(1), Y(1.62), { at: "b", d: 5, c: C.power }); if (p > 0.58 && p < 0.66) T("الجدار مقطوع", cxi(2), Y(1.62), { at: "b", d: 5, c: C.power });
    if (sup > 0.8) T("سند", cxi(0) + 1.16 * s, Y(2.02), { at: "b", d: 3, c: C.hyd }); if (p > 0.77) { T("سليم", cxi(0), yb + 1.28 * s, { at: "b", d: 3, c: C.hyd }); T("ممزق", cxi(1), yb + 1.28 * s, { at: "b", d: 3, c: C.power }); T("الجدار مقطوع", cxi(2), yb + 1.28 * s, { at: "b", d: 3, c: C.power }); }
  },
};
