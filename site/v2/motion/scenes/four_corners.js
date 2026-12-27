// P204: a left-hand rectangular course round a field in a wind. The four corners are the same on the ground, but each has its own bank (seen from behind, kept beside its corner: the dashed line is the bank
// at the start of the corner) and its own amount of turn (the wedge, against a right angle). Track, heading, groundspeed and bank are worked out from one wind. Then the turns of exactly a right angle, which drift.
import { seg, segLin, lerp, alpha, mix, D2R, z1, tags, top, rear, arrow, line, bar, label, fade, wind } from "../draw.js";
const W0 = 0.25, K = 0.9 / 1.5625, PI = Math.PI;   // the wind as a share of the airspeed; the steepest bank's tangent
// a: how far the track has turned from downwind
const crab = (a) => Math.asin(W0 * Math.sin(a)), gs = (a) => W0 * Math.cos(a) + Math.cos(crab(a)), bk = (a) => Math.atan(K * gs(a) ** 2 / Math.cos(crab(a))) / D2R, hdg = (a) => (PI - a - crab(a)) / D2R;
const KN = [0, 0.1, 0.24, 0.34, 0.48, 0.53, 0.65, 0.7, 0.8, 0.84], IN = [0.12, 0.2, 0.45, 0.2];
export default {
  id: "four_corners", kind: "flight", dur: 24,
  labels: { "الريح": "Wind", "السرعة الأرضية": "Groundspeed", "أكبر ميلان": "Steepest bank", "أخف ميلان": "Shallowest bank", "الضلع الموازي": "Downwind leg", "الضلع الأساسي": "Base leg", "الضلع العكسي": "Upwind leg", "الضلع المستعرض": "Crosswind leg", "بلا تصحيح": "No correction" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), len = 40 * z, x0 = 34 * z, x1 = W - 34 * z, y0 = 33 * z, y1 = H - 72 * z, r = 40 * z, bad = seg(p, 0.82, 0.86), in0 = 41 * z;
    g.fillStyle = mix(C.bg, C.hyd, 0.16); g.fillRect(0, 0, W, H);
    // ---- the field inside its roads
    const f = [x0 + in0, y0 + in0, x1 - x0 - 2 * in0, y1 - y0 - 2 * in0]; g.fillStyle = mix(C.bg, C.hyd, 0.3); g.fillRect(...f); for (let i = 1; i < 9; i++) line(g, [[f[0] + f[2] * i / 9, f[1]], [f[0] + f[2] * i / 9, f[1] + f[3]]], mix(C.bg, C.hyd, 0.23), 3 * z, { cap: "butt" }); g.strokeStyle = mix(C.panel, C.struct, 0.75); g.lineWidth = 5 * z; g.strokeRect(...f);
    wind(g, [0, 0, W, H], PI / 2, p * 700 * z, alpha(C.sys, 0.3), { n: 12, len: 16 });
    // ---- the course: legs and corners; k the stretch, u how far through it
    const cn = [[x0 + r, y1 - r], [x1 - r, y1 - r], [x1 - r, y0 + r], [x0 + r, y0 + r]], on = (i, a) => [cn[i][0] - Math.cos(a) * r, cn[i][1] + Math.sin(a) * r], legs = [0, 1, 2, 3, 4].map((i) => { const a = i * PI / 2; return [i ? on(i - 1, a) : on(3, 2 * PI), i < 4 ? on(i, a) : lerpP(on(3, 2 * PI), on(0, 0), 0.25)]; });
    const pos = (k, u) => { const i = k >> 1; if (k & 1) { const a = (i + u) * PI / 2; return [...on(i, a), a]; } const [q, w] = legs[i]; return [...lerpP(q, w, u), i * PI / 2]; };
    let k = 0; while (k < 8 && p > KN[k + 1]) k++; const u = segLin(p, KN[k], KN[k + 1]), q = [], full = []; for (let j = 0; j < 9; j++) for (let i = 0; i <= 14; i++) { const v = pos(j, i / 14); full.push(v); if (j < k || (j === k && i / 14 < u)) q.push(v); } const c = pos(k, u); q.push(c);
    line(g, full, alpha(C.ink, 0.35), 1.6, { dash: [4, 5] }); line(g, q, alpha(C.hyd, 1 - 0.45 * bad), 3.4);
    // ---- each corner: the wedge of its turn against a right angle, and its bank from behind
    const cx = f[0] + f[2] / 2, sp = Math.min(f[2] / 2 - 24 * z, f[3] * 0.68, 150 * z);
    for (let i = 0; i < 4; i++) { const j = 2 * i + 1; if (k < j) continue; const v = k > j ? 1 : u, a0 = i * PI / 2, [mx, my] = cn[i], h0 = (hdg(a0) - 90) * D2R, h1 = (hdg(a0 + v * PI / 2) - 90) * D2R, R = 27 * z, live = k === j || k === j + 1, D = (h, l) => [mx + Math.cos(h) * l, my + Math.sin(h) * l];
      fade(g, (live ? 1 : 0.6) * (1 - bad), () => { g.beginPath(); g.moveTo(mx, my); g.arc(mx, my, R, h1, h0); g.closePath(); g.fillStyle = alpha(C.accent, 0.5); g.fill(); line(g, [D(h0 - PI / 2, R * 1.12), [mx, my], D(h0, R * 1.12)], C.ink, 1.6); arrow(g, mx, my, ...D(h1, R * 1.25), C.accent, 2.6, 8); });
      const b = bk(a0 + v * PI / 2) * Math.min(1, v / IN[i]), b0 = bk(a0 + 0.001), X = i === 0 || i === 3 ? (f[0] + cx - 18 * z) / 2 : (f[0] + f[2] + cx + 18 * z) / 2, Y = f[1] + f[3] * (i < 2 ? 0.72 : 0.24), hs = sp * 0.53, A = (d, s) => [X + s * Math.cos(-d * D2R) * hs, Y + s * Math.sin(-d * D2R) * hs];
      fade(g, (live ? 1 : 0.75) * (1 - bad), () => { line(g, [[X - hs, Y], [X + hs, Y]], alpha(C.ink, 0.4), 1.2); if (v > IN[i]) line(g, [A(b0, -1), A(b0, 1)], C.accent, 1.8, { dash: [4, 4] }); rear(g, X, Y, sp, -b, C, k === j ? { edge: C.accent } : {}); const w = []; for (let n = 0; n <= 10; n++) w.push(A(b * n / 10, -1)); line(g, w, C.accent, live ? 4 : 3); });
      if (k === j && (i === 0 || i === 2) && v > 0.1 && v < 1) T(i ? "أخف ميلان" : "أكبر ميلان", X, Y + (i ? sp * 0.2 : -sp * 0.36), { at: i ? "b" : "t", d: 5, c: C.accent }); }
    if (bad < 1) fade(g, 1 - bad, () => { arrow(g, cx, f[1] + f[3] * 0.3, cx, f[1] + f[3] * 0.8, C.sys, 6 * z, 15 * z); T("الريح", cx, f[1] + f[3] * 0.3, { at: "t", d: 4, c: C.sys }); });
    // ---- the aircraft: where the nose points, and where it goes
    fade(g, 1 - bad, () => { const h = (hdg(c[2]) - 90) * D2R, t = PI / 2 - c[2]; if (!(k & 1) && Math.abs(Math.sin(c[2])) > 0.5) { const L = 62 * z; line(g, [[c[0], c[1]], [c[0] + Math.cos(t) * L, c[1] + Math.sin(t) * L]], C.ink, 1.8, { dash: [5, 4] }); arrow(g, c[0], c[1], c[0] + Math.cos(h) * L, c[1] + Math.sin(h) * L, C.accent, 2.4, 9); } top(g, c[0], c[1], len, hdg(c[2]), C); });
    if (bad > 0.02) fade(g, bad, () => { const e = segLin(p, 0.86, 0.99), go = Math.min(legs[1][1][0] - legs[1][0][0], (H - y1 - 31 * z) / W0) * e; for (const [s, d, h] of [[legs[1][0], 1, 90], [legs[3][0], -1, 270]]) { const n = [s[0] + d * go, s[1] + go * W0]; line(g, [s, n], C.power, 3.2); arrow(g, n[0], s[1], n[0], n[1] - 5 * z, C.sys, 2.6, 8); top(g, n[0], n[1], len, h, C, { edge: C.power }); T.keep([n[0] - 24 * z, n[1] - 27 * z, 48 * z, 54 * z]); if (d < 0) T("بلا تصحيح", n[0], n[1] + 26 * z, { at: "blr", d: 4, c: C.power }); else if (e > 0.6) T("الريح", n[0], (s[1] + n[1]) / 2 - 8 * z, { at: "r", d: 8, c: C.sys }); } });
    // ---- the strip below: the leg, and the groundspeed
    fade(g, 1 - bad, () => { const y = H - 21 * z, nm = ["الضلع الموازي", "الضلع الأساسي", "الضلع العكسي", "الضلع المستعرض", "الضلع الموازي"][(k + (k & 1 && u > 0.5 ? 1 : 0)) >> 1], bw = Math.min(W * 0.3, 190 * z); g.fillStyle = alpha(C.bg, 0.86); g.fillRect(0, H - 38 * z, W, 38 * z); label(g, env.t(nm), W * 0.8, y, { s: T.fs + 1, w: 700, c: C.ink, mw: W * 0.36 }); const q = label(g, env.t("السرعة الأرضية"), 12 * z, y, { s: T.fs, w: 600, c: C.ctrl, a: "left" }); bar(g, q[0] + q[2] + 6, y - 6 * z, Math.min(bw, W * 0.62 - q[2] - 24 * z), 12 * z, (gs(c[2]) - 0.6) / 0.7, C, { c: C.ctrl }); });
  },
};
function lerpP(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; }
