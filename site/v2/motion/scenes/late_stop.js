// P195: one runway drawn three times, the same aircraft, three moments of the decision. Over each runway stands its speed: it grows with the roll and falls with the brakes. Early: a short stop. At the chosen point: it still fits.
// A little later: it runs off the end. Below: the throttle, the two brakes and the speed of the run that is going on. Distances: speed squared; braking needs 0.6 of the roll (the two ground rolls of the lesson).
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, top, line, poly, box, disc, plunger, label, tick, cross, fade, bar } from "../draw.js";
const K = 0.6, RW = 1.72, DEC = [0.3, 1, 1.22], T0 = [0.2, 0.42, 0.64], T1 = [0.4, 0.62, 0.86], FR = 1 / (1 + K);
// u 0..1 of a run -> [how far, speed, braking]
const go = (u, d) => { if (u <= FR) { const t = u / FR; return [d * t * t, Math.sqrt(d) * t, 0]; } const w = (u - FR) / (1 - FR); return [d + K * d * (1 - (1 - w) ** 2), Math.sqrt(d) * (1 - w), 1]; };
export default {
  id: "late_stop", kind: "flight", dur: 24,
  labels: { "نقطة الإلغاء": "Rejection point", "درج الإقلاع": "Takeoff roll", "درج الهبوط": "Landing roll", "مبكراً": "Early", "عند النقطة": "At the point", "متأخراً": "Late", "خارج المدرج": "Off the runway", "الخانق": "Throttle", "الفرامل": "Brakes", "السرعة": "Speed" },
  facts: ["perf.to_ground_roll", "perf.ldg_ground_roll"],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), F = T.fs, foot = Math.min(H * 0.24, 92 * z), top0 = F * 2.1, hh = H - foot - top0, ends = p > 0.875, plan = 1 - seg(p, 0.17, 0.2), x0 = W * 0.1, s1 = W * 0.4, X = (s) => x0 + s * s1, act = p < T0[0] ? 0 : p < T0[1] ? 0 : p < T0[2] ? 1 : p < 0.875 ? 2 : 3;
    g.fillStyle = mix(C.bg, C.hyd, 0.16); g.fillRect(0, 0, W, H); const G = [0, 1, 2].map((i) => { const a = i === 0 ? 1 - seg(p, 0.405, 0.425) : i === 1 ? seg(p, 0.405, 0.425) - seg(p, 0.625, 0.645) : seg(p, 0.625, 0.645) - seg(p, 0.87, 0.89); return 1 + 0.75 * a; }), sum = G[0] + G[1] + G[2]; let y = top0;
    for (let i = 0; i < 3; i++) { const h = hh * G[i] / sum, rw = h * 0.33, ry = y + h - rw - h * 0.11, my = ry + rw / 2, d = DEC[i], u = segLin(p, T0[i], T1[i]), [s, v, b] = go(u, d), tot = d * (1 + K), hump = h * 0.45, on = u > 0, bad = i === 2 && s > 1.1, done = u >= 1;
      g.fillStyle = mix(C.bg, C.struct, 0.34); g.fillRect(X(-0.03), ry, s1 * (RW + 0.03), rw); line(g, [[X(RW), ry], [X(RW), ry + rw]], C.ink, 3); for (let k = 0; k < 17; k++) { g.fillStyle = alpha(C.ink, 0.5); g.fillRect(X(0.02 + k * 0.098), my - 1, s1 * 0.05, 2); }
      const sp = (q) => (q <= d ? Math.sqrt(q) : Math.sqrt(Math.max(0, (tot - q) / K))) / Math.sqrt(1.22), fill = (a, e, c) => { if (e <= a) return; const r = [[X(a), ry]]; for (let k = 0; k <= 24; k++) { const q = lerp(a, e, k / 24); r.push([X(q), ry - sp(q) * hump]); } r.push([X(e), ry]); poly(g, r, alpha(c, 0.4)); line(g, r.slice(1, -1), c, 2.4); };
      if (on) { fill(0, Math.min(s, d), C.hyd); fill(d, s, i === 2 ? C.power : C.accent); }
      if (i === 0 && plan > 0.02) fade(g, plan, () => { const a = seg(p, 0.02, 0.08), c = seg(p, 0.08, 0.14), bh = rw * 0.42, by = ry - bh - 5 * z; box(g, X(0), by, s1 * a, bh, 3, alpha(C.hyd, 0.75)); if (c > 0.02) box(g, X(1) + 2, by, s1 * K * c - 2, bh, 3, alpha(C.accent, 0.8)); if (a > 0.95) { T("درج الإقلاع", X(0.5), by, { at: "t", d: 3, c: C.hyd }); label(g, env.fact("perf.to_ground_roll"), X(0.5), by + bh / 2, { s: Math.min(F, bh), w: 700, c: C.bg }); } if (c > 0.95) { T("درج الهبوط", X(1 + K / 2), by, { at: "t", d: 3, c: C.accent }); label(g, env.fact("perf.ldg_ground_roll"), X(1 + K / 2), by + bh / 2, { s: Math.min(F, bh), w: 700, c: C.bg, mw: s1 * K - 6 }); } });
      const L = Math.min(rw * 1.05, W * 0.18), px = X(s); if (on || i === act || p < 0.2) top(g, px, my, L, 90, C, { fill: mix(C.panel, C.ink, 0.5), edge: bad && s > RW ? C.power : C.ink }); else top(g, px, my, L, 90, C, { fill: mix(C.panel, C.struct, 0.4) });
      if (on || ends) T(["مبكراً", "عند النقطة", "متأخراً"][i], X(0.0) + 2, y + F * 0.85, { at: "r", d: 0, c: i === 2 ? C.power : i ? C.accent : C.hyd, bg: null });
      if (done) { const mx = Math.min(X(s) + L * 0.95, W - 14 * z); (i === 2 ? cross : tick)(g, mx, ry - 11 * z, 9 * z, C); } if (i === 2 && s > RW) T("خارج المدرج", X(RW) - 4, ry - hump * 0.62, { at: "tl", d: 4, c: C.power });
      y += h; }
    // the point chosen before the roll: one line through all three
    const pa = seg(p, 0.1, 0.15); if (pa > 0.02) fade(g, pa, () => { line(g, [[X(1), F * 1.9], [X(1), H - foot]], C.ink, 2.4, { dash: [7, 5] }); T("نقطة الإلغاء", X(1), 3, { at: "b", d: 2, c: C.ink }); });
    // the hands and feet of the run that is going on
    const k = Math.min(act, 2), uu = segLin(p, T0[k], T1[k]), [, v, b] = go(uu, DEC[k]), thr = p < 0.2 ? 1 : cl(1 - uu / 0.05, 0, 1) + seg(uu, FR, FR + 0.03), br = seg(uu, FR + 0.02, FR + 0.08), by = H - foot; g.fillStyle = C.bg; g.fillRect(0, by, W, foot); line(g, [[0, by], [W, by]], C.line, 1.5);
    const cy = by + foot * 0.4, r = foot * 0.13, lab = by + foot * 0.86; plunger(g, W * 0.25, cy, r, cl(thr, 0, 1), C, b ? C.accent : C.ink); label(g, env.t("الخانق"), W * 0.2, lab, { s: F, w: 600, c: b ? C.accent : C.muted });
    for (const s of [-1, 1]) { const fx = W * 0.5 + s * foot * 0.24, w = foot * 0.34; box(g, fx - w / 2, cy - foot * (0.27 + 0.1 * br), w, foot * 0.5, 4, mix(C.panel, C.struct, 0.6), br > 0.1 ? C.accent : C.muted, br > 0.1 ? 3 : 1.5); g.beginPath(); g.ellipse(fx, cy + foot * (0.1 - 0.17 * br), w * 0.32, foot * 0.22, 0, 0, 7); g.fillStyle = mix(C.panel, C.ink, 0.5); g.fill(); } label(g, env.t("الفرامل"), W * 0.5, lab, { s: F, w: 600, c: br > 0.1 ? C.accent : C.muted });
    bar(g, W * 0.68, cy - foot * 0.1, W * 0.26, foot * 0.22, v / Math.sqrt(1.22), C, { c: b ? C.accent : C.hyd }); label(g, env.t("السرعة"), W * 0.81, lab, { s: F, w: 600, c: C.muted });
  },
};
