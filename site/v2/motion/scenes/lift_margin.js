// P137: what the lights of an angle-of-attack indicator stand for: the place of the wing on its own lift curve (PHAK ch. 5, fig. 5-42). The point climbs the curve as the aircraft slows down; in a turn at the same angle the
// speed is higher and the lights stay; when the speed falls back in the turn the angle reaches the critical one. Then frost: the peak comes earlier, but the lights know nothing of it. Lights and scales are our own simple drawing.
import { cl, seg, lerp, alpha, mix, z1, tags, line, arrow, poly, box, disc, dial, rear, wind, label, D2R } from "../draw.js";
const AC = 16, CF = 11.2, K = 0.0705;   // degrees on the drawn curve, not the aircraft's
const lift = (a, m) => { const top = m === AC ? 1 : 0.74, b = m * 0.55, w = m - b, u = (a - b) / w, d = a - m; return a <= b ? K * a : a <= m ? K * b * (1 + u * u * (2 * u - 3)) + K * w * u * (1 - u) * (1 - u) + top * u * u * (3 - 2 * u) : top - 0.4 * d * d / (d * d + 7); };
const inv = (c) => { let a = 0; while (a < AC && lift(a, AC) < c) a += 0.05; return a; };
const st = (p) => { const f = p > 0.805, sl = seg(p, 0.16, 0.32), bk = f ? 0 : 45 * (seg(p, 0.41, 0.48) - seg(p, 0.76, 0.795)), n = 1 / Math.cos(bk * D2R), dn = seg(p, 0.6, 0.69), up = seg(p, 0.725, 0.77); let c = lerp(0.2, 0.68, sl); if (f) c = 0.68; else if (p > 0.6) c = lerp(lerp(0.68, 1, dn), 0.6, up); const a = p > 0.69 && p < 0.725 ? AC : inv(c); return { f, bk, a, c, v: Math.sqrt(n / c) * 0.4 - 0.12, ice: seg(p, 0.83, 0.9) }; };
export default {
  id: "lift_margin", kind: "diagram", dur: 30,
  labels: { "الرفع": "Lift", "زاوية الهجوم": "Angle of attack", "الهامش": "Margin", "الحرجة": "Critical", "السرعة": "Airspeed", "صقيع": "Frost", "انهيار": "Stall", "الأضواء": "Lights", "قمة أبكر": "Earlier peak" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), s = st(p), wide = W / H > 1.35, y0 = H * (wide ? 0.62 : 0.58), x0 = 26 * z, x1 = W - (wide ? 150 : 92) * z, yt = 34 * z, X = (a) => x0 + a / 21 * (x1 - x0), Y = (c) => y0 - c / 1.05 * (y0 - yt), crit = lerp(AC, CF, s.ice), cy = (a) => lerp(lift(a, AC), lift(a, CF), s.ice);
    // the curve, the margin that is left, the point where the wing works
    const stall = s.a >= crit - 0.45; g.fillStyle = alpha(stall ? C.power : C.hyd, 0.17); if (crit > s.a) g.fillRect(X(s.a), yt, X(crit) - X(s.a), y0 - yt); arrow(g, x0, y0, x1 + 6, y0, C.muted, 1.8, 7); arrow(g, x0, y0, x0, yt - 14 * z, C.muted, 1.8, 7);
    const cv = (f, c, w, o) => { const q = []; for (let a = 0; a <= 20; a += 0.25) q.push([X(a), Y(f(a))]); line(g, q, c, w, o); }; if (s.ice > 0.02) cv((a) => lift(a, AC), alpha(C.muted, 0.6), 1.8, { dash: [4, 5] }); cv(cy, C.ctrl, 3.2 * z); line(g, [[X(crit), y0], [X(crit), yt - 4 * z]], C.power, 1.8, { dash: [5, 4] });
    label(g, env.t("الرفع"), x0 + 6, yt - 12 * z, { s: 12, c: C.muted, a: "left" }); label(g, env.t("زاوية الهجوم"), (x0 + x1) / 2, y0 + 12 * z, { s: 12, c: C.muted }); label(g, env.t("الحرجة"), X(crit), yt - 13 * z, { s: 12, c: C.power, w: 700 });
    line(g, [[X(s.a), y0], [X(s.a), Y(cy(s.a))]], C.accent, 1.6, { dash: [3, 3] }); disc(g, X(s.a), Y(cy(s.a)), 7 * z, C.accent, C.bg, 2);
    if (stall) T("انهيار", X(s.a), Y(cy(s.a)), { at: "blr", d: 12 * z, c: C.power, w: 700 }); else if (X(crit) - X(s.a) > 62 * z) { const yy = y0 - 15 * z; arrow(g, X(s.a) + 4, yy, X(crit) - 3, yy, C.hyd, 2, 7); arrow(g, X(crit) - 4, yy, X(s.a) + 3, yy, C.hyd, 2, 7); T("الهامش", (X(s.a) + X(crit)) / 2, yy, { at: "t", d: 5 * z, c: C.hyd, w: 700 }); }
    // the lights: a ladder that follows the angle alone
    const lx = W - (wide ? 84 : 58) * z, lw = 30 * z, n = 8, lh = (y0 - yt) / n, on = Math.min(n, Math.floor(s.a / AC * n + 0.06)); box(g, lx - 6 * z, yt - 6 * z, lw + 12 * z, n * lh + 10 * z, 7, mix(C.panel, C.bg, 0.4), C.line, 1.4); for (let i = 0; i < n; i++) { const c = i < 5 ? C.hyd : i < 7 ? C.caution : C.power, lit = i < Math.max(1, on); box(g, lx, yt + (n - 1 - i) * lh, lw, lh - 5 * z, 3, lit ? c : alpha(c, 0.13), lit ? c : C.line, 1); } label(g, env.t("الأضواء"), lx + lw / 2, y0 + 12 * z, { s: 12, c: C.muted });
    // below: the wing in its air, the aircraft from behind, the airspeed
    const by = y0 + 26 * z, bh = H - by - 4, my = by + bh * 0.52, L = Math.min(bh * 1.25, W * 0.33), wx = Math.max(L * 0.58 + 6, W * 0.2), aw = s.a * 1.15; box(g, 4, by, W - 8, bh, 8, mix(C.bg, C.panel, 0.5), C.line, 1); wind(g, [6, by + 2, W * 0.4 - 6, bh - 4], 0, p * 26 * (0.5 + s.v), alpha(C.ctrl, 0.5), { n: 9, len: 20 * z, w: 1.5 });
    g.save(); g.translate(wx, my); g.rotate(aw * D2R); const up = [], lo = [], th = (u) => 0.6 * (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u ** 3 - 0.1015 * u ** 4); for (let i = 0; i <= 24; i++) { const u = (i / 24) ** 1.5, m = 0.08 * u * (1 - u); up.push([(u - 0.4) * L, -(th(u) + m) * L]); lo.unshift([(u - 0.4) * L, (th(u) - m) * L * 0.75]); } poly(g, [...up, ...lo], mix(C.panel, C.struct, 0.7), C.ink, 1.8);
    if (s.ice > 0.02) for (let i = 1; i < 19; i++) disc(g, up[i][0], up[i][1] - 1.5, (1.3 + (i * 7 % 3) * 0.7) * s.ice * z, "#DCEBF5"); if (stall) for (let i = 0; i < 4; i++) { const q = up[13 + i * 3], r = (4 + 2.2 * i) * z; g.beginPath(); g.arc(q[0], q[1] - r - 1, r, p * 60 + i, p * 60 + i + 4.5); g.strokeStyle = C.power; g.lineWidth = 1.8; g.stroke(); } g.restore(); if (s.ice > 0.6) T("صقيع", wx - L * 0.12, my - L * 0.14, { at: "tr", d: 9 * z, c: C.ink });
    rear(g, W * 0.56, my + 2, Math.min(W * 0.27, bh * 1.12), s.bk, C); const R = Math.min(bh * 0.42, W * 0.12); dial(g, W * 0.84, my, R, cl(s.v, 0.04, 0.96), C, { ticks: 7, name: env.t("السرعة") });
    const v = cl(1 - Math.abs(p - 0.805) / 0.016, 0, 1); if (v > 0.02) { g.fillStyle = alpha(C.bg, v); g.fillRect(0, 0, W, H); }
  },
};
