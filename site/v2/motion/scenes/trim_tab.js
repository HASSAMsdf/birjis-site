// E049: the elevator is held up by the hand, then by the tab: trim wheel toward nose-up, tab down, the air lifts the tab and holds the elevator's trailing edge up, and the load leaves the hand.
// At the end the same turn with the tab assembled the wrong way round: the load grows. The aircraft's nose is to the left in every picture here.
import { cl, seg, lerp, alpha, mix, split, tags, fit, line, arrow, curve, poly, disc, bar, side, path, tick, at, D2R } from "../draw.js";
export default {
  id: "trim_tab", kind: "diagram", dur: 22,
  labels: { "المثبت الأفقي": "Stabilizer", "دفة الارتفاع": "Elevator", "اللسان": "Tab", "قوة الذيل": "Tail force", "الهواء": "Air", "عجلة الموازنة": "Trim wheel", "الحمل على يدك": "Load on your hand", "رفع الأنف": "Nose-up", "لسان معكوس": "Reversed tab" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.57), wide = B[0] > 0, T = tags(g, W, H, C, env), F = fit(A, 104, 58, 4), { s, P } = F, bad = p > 0.64;
    const e = 17 * (seg(p, 0.04, 0.16) - seg(p, 0.58, 0.64) + seg(p, 0.66, 0.74)) * D2R, tr = seg(p, 0.25, 0.4) - seg(p, 0.58, 0.64) + seg(p, 0.79, 0.92), t = (bad ? -1 : 1) * 24 * tr * D2R, load = cl(0.62 * e / (17 * D2R) - (bad ? -0.34 : 0.62) * tr, 0, 1);
    // the air: lines that follow the surfaces, less the farther they are from them; the hinge is at (47, 27), + e is trailing edge up
    const h0 = 47, y0 = 27, mid = (x) => (x < h0 ? 0 : x < h0 + 31 ? -(x - h0) * Math.tan(e) : -31 * Math.tan(e) + Math.min(x - h0 - 31, 14) * Math.tan(t - e)), smooth = (x) => (mid(x - 6) + mid(x - 2) + mid(x + 2) + mid(x + 6)) / 4;
    const top = Math.floor((A[3] / 2 / s - 11) / 6) * 6 + 8.6, ds = []; for (let d = 8.6; d <= Math.max(20.6, top); d += 6) ds.push(-d, d);
    for (const d of ds) { const q = []; for (let i = 0; i <= 26; i++) { const x = i * 4; q.push(P(x, y0 + d + smooth(x) * Math.max(0.15, 1 - Math.abs(d) / 40) - Math.sign(d) * (x < 8 ? (8 - x) * 0.35 : 0))); } line(g, q, alpha(C.sys, 0.4), 1.5); const k = path(q); for (let i = 0; i < 5; i++) { const m = k.at((i / 5 + p * 5 + (d + 60) * 0.037) % 1); disc(g, m.x, m.y, 2, C.sys); } }
    // the stabilizer, the elevator on its hinge, the tab on the elevator
    const body = mix(C.panel, C.struct, 0.55), pp = (l) => l.map((v) => [v[0] * s, v[1] * s]); poly(g, curve([[44, 21.8], [30, 21], [14, 22.6], [6, 25], [4, 27], [6, 29], [14, 31.4], [30, 33], [44, 32.2]], 5).map((v) => P(...v)), body, C.ink, 1.6);
    const lit = p > 0.2 && p < 0.58 || p > 0.76; at(...P(h0, y0), -e, () => { poly(g, pp([[0, -5], [30, -1.4], [30, 1.4], [0, 5], [-2.6, 3.8], [-3.7, 0], [-2.6, -3.8]]), alpha(C.accent, lit ? 0.22 : 0.5), lit ? C.muted : C.accent, 2); at(31 * s, 0, t, () => { poly(g, pp([[0, -1.4], [14, -0.3], [14, 0.3], [0, 1.4]]), lit ? alpha(bad ? C.power : C.accent, 0.8) : body, lit ? (bad ? C.power : C.accent) : C.ink, 2); disc(g, 0, 0, 1.1 * s, C.ink); }, g); disc(g, 0, 0, 1.3 * s, C.ink); }, g);
    const tip = (u, d = 0) => { const a = -e, x = 31 + u * Math.cos(t) - d * Math.sin(t), y = u * Math.sin(t) + d * Math.cos(t); return P(h0 + x * Math.cos(a) - y * Math.sin(a), y0 + x * Math.sin(a) + y * Math.cos(a)); };
    // the force on the tail (down when the elevator is up), and the air that presses on the turned tab
    if (e > 0.05) { const L = e / (17 * D2R) * 15, a = P(26, 35), b = P(26, 35 + L); arrow(g, ...a, ...b, C.hyd, 4, 12); T("قوة الذيل", a[0], (a[1] + b[1]) / 2, { at: "lr", d: 10, c: C.hyd }); }
    if (tr > 0.1) for (const u of [4, 9]) { const k = bad ? -1 : 1, a = tip(u, k * (3 + 9 * tr)), b = tip(u, k * 1.8); arrow(g, ...a, ...b, bad ? C.power : C.accent, 3, 9); }
    const tp = tip(8); T.keep([tp[0] - 9 * s, tp[1] - 6 * s, 15 * s, 12 * s]);
    if (p < 0.2) T("المثبت الأفقي", ...P(20, 20), { at: "t", d: 8, c: C.muted }); if (p < 0.24 || p > 0.4 && p < 0.58) T("دفة الارتفاع", ...P(60, 20 - e * 20), { at: "t", d: 8, c: C.accent }); if (p < 0.2 || lit && !bad) T("اللسان", ...tp, { at: p < 0.2 ? "bT" : "tT", d: 22, c: lit ? C.accent : C.muted }); if (bad && tr > 0.3) { T("لسان معكوس", ...tp, { at: "bB", d: 20, c: C.power }); }
    // below (or beside): the aircraft's attitude, the trim wheel, the load that the hand carries
    line(g, wide ? [[B[0], 12], [B[0], H - 12]] : [[12, B[1]], [W - 12, B[1]]], C.line, 1);
    const [aq, wq, bq] = wide ? [[B[0] + B[2] * 0.5 - Math.min(B[2] * 0.84, H * 0.62) * 0.14, H * 0.24], [B[0] + B[2] * 0.3, H * 0.66], [B[0] + B[2] * 0.72, H * 0.66]] : [[10 + W * 0.42 * 0.37, B[1] + B[3] * 0.44], [W * 0.61, B[1] + B[3] * 0.44], [W * 0.86, B[1] + B[3] * 0.44]], len = wide ? Math.min(B[2] * 0.84, H * 0.62) : W * 0.42;
    side(g, ...aq, len, 13 * e / (17 * D2R), C, { hi: { elevator: C.accent }, turn: { elevator: -e / D2R }, prop: true, gear: true });
    // aft (to the right here) over the top is nose-up
    const r = Math.min(B[3] * 0.24, B[2] * (wide ? 0.17 : 0.13)); disc(g, ...wq, r, mix(C.panel, C.struct, 0.5), C.ink, 2); at(...wq, tr * 2.6, () => { for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832; line(g, [[Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86], [Math.cos(a) * r, Math.sin(a) * r]], C.ink, 1.6); } line(g, [[0, -r * 0.2], [0, -r * 0.8]], C.accent, 3); }, g); disc(g, ...wq, r * 0.14, C.ink);
    const ro = seg(p, 0.22, 0.25) - seg(p, 0.42, 0.46) + seg(p, 0.76, 0.79); if (ro > 0) { const q = []; for (let i = 0; i <= 14; i++) { const a = -2.5 + i / 14 * 1.7; q.push([wq[0] + Math.cos(a) * r * 1.28, wq[1] + Math.sin(a) * r * 1.28]); } g.save(); g.globalAlpha = ro; line(g, q.slice(0, 13), C.accent, 2.6); arrow(g, ...q[11], ...q[14], C.accent, 2.6, 10); g.restore(); }
    const bh = B[3] * (wide ? 0.4 : 0.56); bar(g, bq[0] - 11, bq[1] - bh / 2, 22, bh, load, C, { up: true, c: load > 0.8 ? C.power : C.accent }); const free = seg(p, 0.42, 0.46) - seg(p, 0.57, 0.6); if (free > 0.02) { g.save(); g.globalAlpha = free; tick(g, ...bq, 9, C); g.restore(); }
    T.keep([wq[0] - r * 1.35, wq[1] - r * 1.35, r * 2.7, r * 2.4]); T.keep([bq[0] - 12, bq[1] - bh / 2, 24, bh]); T("عجلة الموازنة", wq[0], wq[1] + r, { at: "b", d: 6, c: C.ink, mw: W * 0.28 }); T("الحمل على يدك", bq[0], bq[1] + bh / 2, { at: "bB", d: 5, c: C.ink, mw: wide ? B[2] * 0.5 : W * 0.27 });
    if (ro > 0.5) T("رفع الأنف", wq[0], wq[1] - r * 1.3, { at: "t", d: 1, c: C.accent });
  },
};
