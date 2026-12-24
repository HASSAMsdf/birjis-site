// P126: four tails, one above the other, pulled up by the same hand. Each has its own way with the hand's load: a trim tab that a wheel sets, a balance tab whose rod sends it the other way, an anti-servo tab whose rod
// crosses to the other side and sends it the same way, and a tail without any tab whose whole stabilizer turns on a jackscrew. The row that is told about is the tall one; the bar at its end is the load on the hand.
import { seg, lerp, alpha, mix, tags, line, arrow, poly, disc, box, fade, curve, D2R } from "../draw.js";
const rot = ([x, y], [a, b], d) => [a + (x - a) * Math.cos(d) - (y - b) * Math.sin(d), b + (x - a) * Math.sin(d) + (y - b) * Math.cos(d)];
const STAB = curve([[0.46, -0.052], [0.3, -0.056], [0.1, -0.042], [0.015, -0.018], [0, 0], [0.015, 0.018], [0.1, 0.042], [0.3, 0.056], [0.46, 0.052]], 4), ELEV = [[0.485, -0.036], [0.5, -0.048], [0.8, -0.021], [0.8, 0.021], [0.5, 0.048], [0.485, 0.036]], ONE = curve([[0.8, -0.021], [0.5, -0.05], [0.3, -0.058], [0.1, -0.044], [0.015, -0.018], [0, 0], [0.015, 0.018], [0.1, 0.044], [0.3, 0.058], [0.5, 0.05], [0.8, 0.021]], 4), TAB = [[0.81, -0.018], [1, 0], [0.81, 0.018]];
export default {
  id: "tab_family", kind: "diagram", dur: 24,
  labels: { "لسان الموازنة": "Trim tab", "لسان معادل": "Balance tab", "لسان معاكس": "Anti-servo tab", "مثبت قابل للضبط": "Adjustable stabilizer", "شدّ يدك": "Your pull", "بلا لسان": "Without a tab", "سيسنا 172S": "Cessna 172S", "برغي رافع": "Jackscrew", "قضيب": "Rod" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const T = tags(g, W, H, C, env), wide = W > H * 1.3, AT = [0.14, 0.33, 0.51, 0.69], NAME = ["لسان الموازنة", "لسان معادل", "لسان معاكس", "مثبت قابل للضبط"], end = seg(p, 0.86, 0.9), wt = AT.map((a, i) => 1 + 1.9 * seg(p, a - 0.02, a + 0.02) * (1 - seg(p, i < 3 ? AT[i + 1] - 0.02 : 0.86, i < 3 ? AT[i + 1] + 0.02 : 0.9)) + (i ? 0 : 1.1 * end)), sum = wt.reduce((a, b) => a + b), all = 1 - seg(p, 0.1, 0.13) + end;
    let y0 = 4;
    for (let i = 0; i < 4; i++) {
      const h = (H - 8) * wt[i] / sum, big = seg(wt[i], 1.3, 2.4), y = y0 + h / 2, a = AT[i], me = p > a - 0.02 && p < (AT[i + 1] || 0.88), k = p < 0.13 ? seg(p, 0.03, 0.09) : p > 0.88 ? 1 : p < a + 0.02 ? lerp(1, 0, seg(p, a - 0.03, a)) + seg(p, a + 0.02, a + 0.07) : 1, tr = p < 0.13 ? 0 : p > 0.88 ? 1 : seg(p, a + 0.09, a + 0.15);
      y0 += h; box(g, 5, y - h / 2 + 2, W - 10, h - 4, 7, big > 0.3 ? mix(C.panel, C.accent, 0.1 * big) : mix(C.panel, C.bg, 0.5), big > 0.5 ? C.accent : C.line, 1.4);
      const c = Math.min(W * (wide ? 0.42 : 0.56), h * 2.45), ox = W * (wide ? 0.33 : 0.12), M = ([u, v]) => [ox + u * c, y + (v + (big > 0.3 ? 0.02 : 0.045)) * c], e = -20 * D2R * k, hg = [0.475, 0], th = [0.805, 0], gy = mix(C.panel, C.struct, 0.62), w = lerp(1.2, 2, big);
      // the turn of each piece: st the stabilizer, el the elevator, tb the tab on it (+ is trailing edge down)
      const st = i === 3 ? -9 * D2R * tr : 0, el = i === 3 ? e * (1 - tr * 0.55) : i === 2 ? e * 0.55 : e, tb = i === 0 ? 27 * D2R * tr : i === 1 ? -e * 1.25 : i === 2 ? e * 0.95 : 0, piv = i === 2 ? [0.3, 0] : hg, load = i === 0 ? 0.6 * k * (1 - tr) : i === 1 ? 0.27 * k : i === 2 ? 0.95 * k : 0.6 * k * (1 - tr);
      const E = (q) => rot(q, piv, el), Q = (q) => E(rot(q, th, tb)), ln = (l) => l.map(M);
      if (i === 2) poly(g, ln(ONE.map(E)), gy, C.ink, w); else { poly(g, ln(STAB.map((q) => rot(q, hg, st))), i === 3 ? mix(gy, C.accent, 0.5 * Math.max(tr, all > 0.5 ? 0.6 : 0)) : gy, i === 3 ? C.accent : C.ink, w); poly(g, ln(ELEV.map(E)), gy, C.ink, w); }
      if (i < 3) poly(g, ln(TAB.map(Q)), alpha(C.accent, 0.8), C.accent, w); else poly(g, ln([[0.795, -0.021], [1, 0], [0.795, 0.021]].map(E)), gy, C.ink, w);
      disc(g, ...M(piv), w * 1.7, C.bg, C.ink, 1.3);
      // what moves it: the rod with its horn, or the screw at the front
      const F = i === 0 ? [0.4, 0.028] : i === 1 ? [0.42, -0.095] : [0.34, -0.1], horn = i === 0 ? [0.82, 0.07] : i === 1 ? [0.82, -0.085] : [0.82, 0.09];
      if (i < 3) { const n = Q(horn), n0 = Q([0.82, 0]); line(g, ln([n0, n]), C.ctrl, w); if (i) line(g, ln([[F[0], i === 1 ? -0.04 : -0.13], F]), C.ctrl, w); line(g, ln(i === 2 ? [F, E([0.6, -0.002]), n] : [F, n]), C.ctrl, w * 1.2); for (const q of [F, n]) disc(g, ...M(q), w * 1.5, C.ctrl); if (i === 0) { const m = M(F); g.save(); g.translate(...m); g.rotate(tr * 9); for (let j = 0; j < 3; j++) { g.rotate(Math.PI / 3); line(g, [[-w * 3.4, 0], [w * 3.4, 0]], C.ctrl, 1.4); } g.restore(); } if (i && me && big > 0.8) T("قضيب", ...M(lerp2(F, n)), { at: i === 1 ? "t" : "b", d: (i === 1 ? 0.03 : 0.17) * c, c: C.ctrl, lead: true }); }
      else { const n = rot([0.05, 0], hg, st), m = M(n); line(g, [[m[0], M([0, -0.15])[1]], [m[0], M([0, 0.15])[1]]], C.ctrl, w * 1.6, { dash: [2.5, 2] }); disc(g, ...m, w * 2.1, C.ctrl); if (big > 0.8) T("برغي رافع", m[0], M([0, 0.13])[1], { at: "r", d: 8, c: C.ctrl }); }
      // the air on the tab
      if (i < 3 && big > 0.6) fade(g, i === 0 ? tr : k, () => { const q = M(Q([0.93, 0])), up = i === 2 ? -1 : 1; arrow(g, q[0], q[1] + up * 0.2 * c, q[0], q[1] + up * 0.045 * c, C.sys, 3, 9); });
      // the load on the hand
      const bx = W * (wide ? 0.8 : 0.76), bw = W * (wide ? 0.16 : 0.19), bh = lerp(7, 15, big), by = y - bh / 2 + (big > 0.5 ? 4 : 5); box(g, bx, by, bw, bh, 3, mix(C.panel, C.bg, 0.6), C.muted, 1.1); g.fillStyle = i === 2 ? C.accent : C.hyd; g.fillRect(bx + 2, by + 2, (bw - 4) * load, bh - 4); line(g, [[bx + bw * 0.6, by - 4], [bx + bw * 0.6, by + bh + 4]], C.ink, 1.6, { dash: [3, 2] });
      if (big > 0.8 && end < 0.5) { T("شدّ يدك", bx + bw / 2, by, { at: "t", d: 7, c: C.ink }); T("بلا لسان", bx + bw * 0.6, by + bh + 4, { at: "b", d: 3, c: C.muted }); }
      if (big < 0.2 || big > 0.8) { if (wide) T(NAME[i], W * 0.155, y, { at: "c", c: big > 0.5 ? C.accent : C.ink }); else if (big > 0.5) T(NAME[i], W * 0.5, y - h / 2 + 4, { at: "b", d: 0, c: C.accent, s: 14 }); else T(NAME[i], bx + bw / 2, by, { at: "t", d: 3, c: C.ink }); }
      if (!i && end > 0.7) T("سيسنا 172S", wide ? bx + bw / 2 : W * 0.5, wide ? by + bh : y + h / 2 - 4, { at: wide ? "b" : "t", d: wide ? 6 : 0, c: C.accent });
    }
  },
};
function lerp2(a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
