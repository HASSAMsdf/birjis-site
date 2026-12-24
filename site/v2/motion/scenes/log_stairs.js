// P176: the route of P175 above, the time columns of its log below as stairs of bars (true to scale with the handbook's flight: 11, 6, 6, 7 and 5 minutes with the climb in the first leg). Upper bar: the estimate. Lower bar: what happened.
// The second leg takes a quarter longer; every remaining estimate is stretched by a quarter, and the arrival moves.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, top, runTop, house, line, arrow, disc, box, poly, curve, path, tick, badge, label, fade, wind } from "../draw.js";
const K = [0, 0.208, 0.396, 0.594, 0.84, 1], EST = [11, 6, 6, 7, 5], ACT = [11, 7.5, 7.5, 8.75, 6.25], sum = (a, n) => a.slice(0, n).reduce((x, y) => x + y, 0), GO = [0.2, 0.36, 0.52, 0.76, 0.88, 0.965];
export default {
  id: "log_stairs", kind: "diagram", dur: 26,
  labels: { "الجسر": "Bridge", "السد": "Dam", "البلدة": "Town", "المقلع": "Quarry", "الوصول": "Arrival", "المقدر": "Estimated", "الفعلي": "Actual", "ريح أقوى": "Stronger wind" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), wide = W / H > 1.35, mw = wide ? W * 0.4 : W, mh = wide ? H : H * 0.43, P = ([u, v]) => [u * mw, v * mh], D = [0.09, 0.86], E = [0.89, 0.16], on = (k) => [lerp(D[0], E[0], k), lerp(D[1], E[1], k)], L = (q, c, w, o) => line(g, curve(q.map(P), 8), c, w, o), blue = mix(C.bg, C.ctrl, 0.65), Q = K.map((k) => P(on(k)));
    // the land of P175, seen from above
    g.save(); g.beginPath(); g.rect(0, 0, mw, mh); g.clip(); g.fillStyle = mix(C.bg, C.hyd, 0.2); g.fillRect(0, 0, mw, mh);
    const [b1x, b1y] = on(K[1]), [b3x, b3y] = on(K[3]); L([[-0.03, b1y - 0.05], [0.12, b1y - 0.13], [0.19, b1y - 0.02], [b1x, b1y], [0.36, b1y + 0.07], [0.44, b1y + 0.2], [0.5, 1.08]], blue, 6 * z); L([[0.8, -0.06], [0.94, 0.06], [1.05, 0.12]], blue, 9 * z); L([[0.4, 1.06], [0.58, 0.82], [0.82, 0.55], [1.05, 0.36]], C.muted, 5 * z); L([[0.4, 1.06], [0.58, 0.82], [0.82, 0.55], [1.05, 0.36]], mix(C.bg, C.hyd, 0.2), 1.8 * z);
    for (const q of [[[b3x, b3y], [0.68, 0.55], [0.75, 0.62]], [[b3x, b3y], [0.5, 0.25], [0.53, -0.05]], [[b3x, b3y], [0.7, 0.3], [0.72, -0.05]]]) L(q, alpha(C.muted, 0.85), 2.2 * z); const rail = path(curve([[-0.03, b1y + 0.09], [0.1, b1y + 0.06], [b1x, b1y], [0.4, b1y - 0.02], [0.7, b1y + 0.09], [1.03, b1y + 0.05]].map(P), 8)); line(g, rail.part(0, 1), C.ink, 1.6); for (let i = 1; i < 40; i++) { const a = rail.at(i / 40), x = Math.cos(a.a + 1.571) * 3 * z, y = Math.sin(a.a + 1.571) * 3 * z; line(g, [[a.x - x, a.y - y], [a.x + x, a.y + y]], C.ink, 1.1); }
    const [, c1, c2, c3, c4] = Q; g.beginPath(); curve([[0, 8], [-12, 6], [-28, 4], [-34, -10], [-20, -19], [-8, -13], [2, -9]].map(([x, y]) => [c2[0] + x * z, c2[1] + y * z]), 6).forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.fillStyle = blue; g.fill(); line(g, [[c2[0] - 1, c2[1] + 10 * z], [c2[0] + 2 * z, c2[1] - 11 * z]], C.ink, 3.6 * z); for (const [x, y, w] of [[-8, 0, 8], [0, -5, 10], [8, 1, 8], [-3, 6, 8], [6, 8, 7]]) house(g, c3[0] + x * z, c3[1] + y * z, w * z, C); poly(g, curve([[-8, 2], [-4, -7], [6, -6], [9, 3], [2, 7], [-8, 2]].map(([x, y]) => [c4[0] + (x + 6) * z, c4[1] + (y + 4) * z]), 5), mix(C.bg, C.struct, 0.6), C.ink, 1.2);
    const A = Math.atan2(Q[5][1] - Q[0][1], Q[5][0] - Q[0][0]); runTop(g, ...Q[0], 30 * z, 9 * z, A * 57.3 + 90, C); runTop(g, ...Q[5], 30 * z, 9 * z, A * 57.3 + 60, C); line(g, [Q[0], Q[5]], C.ink, 2, { dash: [7, 6] });
    // time flown, and the place it puts the airplane at
    let t = 0, k = 0; for (let i = 0; i < 5; i++) { const s = segLin(p, i === 2 ? 0.68 : GO[i], GO[i + 1]); t += ACT[i] * s; k += (K[i + 1] - K[i]) * s; }
    const w = seg(p, 0.38, 0.42); if (w > 0) fade(g, w * (1 - seg(p, 0.56, 0.6)), () => wind(g, [mw * 0.05, 0, mw * 0.95, mh * 0.8], A + 3.14, p * 900 * z, C.sys, { n: wide ? 11 : 9, len: 24 * z, w: 2 })); g.restore();
    const [ax, ay] = P(on(k)); for (let i = 1; i < 5; i++) badge(g, String(i), Q[i][0] + 12 * z, Q[i][1] + 13 * z, 8 * z, C, k >= K[i] - 1e-6 ? C.hyd : C.struct); top(g, ax, ay, 32 * z, A * 57.3 + 90, C, { hi: { wing: C.accent, fuselage: C.accent } });
    // the log: one stair per leg
    const X = wide ? mw : 0, Y = wide ? 0 : mh, LW = W - X, LH = H - Y; box(g, X, Y, LW, LH, 0, C.panel); line(g, wide ? [[X, 0], [X, H]] : [[0, Y], [W, Y]], C.ink, 2); const n0 = 26 * z, x0 = X + n0 + 8 * z, U = (LW - n0 - 26 * z) / 42, hd = 25 * z, rh = (LH - hd - 8 * z) / 5, y0 = Y + hd, TX = (m) => x0 + m * U;
    const gr = seg(p, 0.56, 0.64), bar = (x, y, w2, h, c, a, edge, o) => { if (w2 > 0.5) box(g, x, y, w2, h, 2, alpha(c, a), edge, 1.5, o); }; let a0 = 0;
    for (let i = 0; i < 5; i++) {
      const y = y0 + i * rh, h1 = rh * 0.36, on1 = seg(p, 0.02 + i * 0.028, 0.045 + i * 0.028), e0 = sum(EST, i), late = i > 1, s0 = late ? lerp(e0, sum(ACT, i), gr) : e0, w1 = late ? lerp(EST[i], ACT[i], gr) : EST[i], done = Math.min(ACT[i], t - sum(ACT, i));
      if (i) line(g, [[X + 4 * z, y], [W - 4 * z, y]], C.line, 1); badge(g, i < 4 ? String(i + 1) : "", X + 14 * z, y + rh / 2, 8.5 * z, C, t >= sum(ACT, i + 1) - 1e-6 ? C.hyd : C.struct); if (i === 4) runTop(g, X + 14 * z, y + rh / 2, 13 * z, 5 * z, 45, C, { bars: false });
      if (late && gr > 0) box(g, TX(e0), y + rh * 0.12, EST[i] * U, h1, 2, null, alpha(C.muted, 0.9), 1.2, { dash: [3, 3] }); bar(TX(s0), y + rh * 0.12, w1 * U * on1, h1, late && gr > 0 ? C.fuel : C.ink, late && gr > 0 ? 0.35 : 0.2, late && gr > 0 ? C.fuel : C.ink);
      if (done > 0) { bar(TX(a0), y + rh * 0.54, Math.min(done, i === 1 ? 6 : 99) * U, h1, C.accent, 0.75, C.accent); if (i === 1 && done > 6) bar(TX(a0 + 6), y + rh * 0.54, (done - 6) * U, h1, C.power, 0.85, C.power); } a0 += ACT[i]; if (t >= sum(ACT, i + 1) - 1e-6 && i !== 1) tick(g, Math.min(TX(a0) + 11 * z, W - 9 * z), y + rh * 0.72, 7 * z, C);
    }
    // now, and the arrival
    if (t > 0 && p < 0.97) line(g, [[TX(t), y0 - 3], [TX(t), Y + LH - 4 * z]], C.accent, 1.8); const old = TX(35), now = TX(lerp(35, 41, gr)), flag = (x, c, d) => { line(g, [[x, y0 - 2 * z], [x, y0 + 5 * rh]], c, d ? 1.4 : 2.4, d ? { dash: [4, 4] } : {}); poly(g, [[x, y0 - 4 * z], [x - 5 * z, y0 - 13 * z], [x + 5 * z, y0 - 13 * z]], c); };
    if (p > 0.16) { if (gr > 0.02) flag(old, C.muted, 1); flag(now, C.fuel); T("الوصول", now - 9 * z, y0 - 11 * z, { at: "l", d: 2, c: C.fuel, w: 700 }); }
    if (p < 0.36) { T("المقدر", TX(11.8), y0 + rh * 0.3, { at: "r", d: 3, w: 700 }); if (p > 0.24) T("الفعلي", TX(12), y0 + rh * 0.76, { at: "r", d: 3, c: C.accent, w: 700 }); }
    if (p < 0.2) { T("الجسر", ...c1, { at: "l", d: 12 * z }); T("السد", c2[0], c2[1], { at: "rb", d: 18 * z }); T("البلدة", ...c3, { at: "l", d: 17 * z }); } if (p > 0.4 && p < 0.55) T("ريح أقوى", ...P([0.32, 0.2]), { at: "c", c: C.sys, w: 700 });
  },
};
