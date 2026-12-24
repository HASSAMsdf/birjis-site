// E009: two ways to count. The 100-hour inspection is counted on flown hours: one block of the ruler is the overfly allowance, a tenth of the interval. Past the due point only to reach the shop, and the next
// due point stays where it was; an early inspection starts the count again. The annual inspection is counted on the calendar, to the end of the month, whether the aircraft flies or stands.
import { cl, seg, lerp, alpha, mix, z1, tags, label, line, disc, box, side, ground, hangar, cloud, sky, tick, arrow, fade } from "../draw.js";
const N = 21, late = 10.7, early = 7.5;
export default {
  id: "two_rulers", kind: "diagram", dur: 26,
  labels: { "الموعد": "Due", "الموعد التالي": "Next due", "الورشة": "Shop", "الفحص": "Inspection", "الوقت في الخدمة": "Time in service", "التقويم": "Calendar", "آذار": "March", "آخر الشهر": "End of month", "تُخصم": "Deducted", "لا تُرحَّل": "Not carried over", "شهراً تقويمياً": "calendar months" },
  facts: ["reg.hundred_hour", "reg.hundred_hour_overfly", "reg.annual_months"],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), m = 14 * z, bw = (W - 2 * m) / N, X = (h) => m + h * bw, hy = H * 0.41, bh = 20 * z, B = seg(p, 0.64, 0.68), A = 1 - seg(p, 0.6, 0.64), cal = seg(p, 0.8, 0.84), fs = T.fs, stop = B > 0 ? early : late;
    const fly = B > 0 ? lerp(0, early, seg(p, 0.66, 0.73)) : p < 0.4 ? lerp(0, 10, seg(p, 0.02, 0.17)) + 0.7 * seg(p, 0.22, 0.33) : late, done = B > 0 ? seg(p, 0.73, 0.75) : seg(p, 0.34, 0.38), next = B > 0 ? early + 10 : 20, dueAt = 10;
    // the sky over the hours ruler, the shop at the place of the inspection
    sky(g, 0, 0, W, hy - 6 * z, C, { top: 0.1, low: 0.2 }); cloud(g, W * 0.72, H * 0.09, 46 * z, C, { c: alpha(C.ink, 0.12) }); cloud(g, W * 0.2, H * 0.05, 36 * z, C, { c: alpha(C.ink, 0.1) });
    const gy = hy - 6 * z, vis = B > 0 ? B : A; line(g, [[0, gy], [W, gy]], C.muted, 1.4);
    fade(g, vis, () => { const len = Math.min(112 * z, hy * 0.95), sx = X(stop) + len * 0.4 + 38 * z; hangar(g, sx, gy, 74 * z, 50 * z, C); box(g, sx - 22 * z, gy - 25 * z, 44 * z, 25 * z, 1, alpha(C.accent, 0.35), C.muted, 1); if (p > 0.18) T("الورشة", sx, gy - 50 * z, { at: "tr", d: 3, c: C.muted });
      const up = Math.min(1, fly / 1.5) * (1 - seg(fly, stop - 1.2, stop)), x = Math.max(X(fly), len * 0.42); side(g, x, gy - ground(len) - 44 * z * up, len, 4 * up * (fly > stop - 1.2 ? -1 : 1), C, { flip: true, prop: up > 0.05 }); });
    // the hours ruler
    fade(g, vis, () => { for (let i = 0; i < N; i++) { const f = cl(fly - i, 0, 1), over = i >= dueAt && B === 0; box(g, X(i) + 1, hy, bw - 2, bh, 2, C.panel, i === dueAt && B === 0 && p > 0.18 ? C.accent : C.muted, i === dueAt && B === 0 && p > 0.18 ? 2 : 1); if (f > 0) { g.fillStyle = alpha(over ? C.accent : C.sys, 0.75); g.fillRect(X(i) + 2, hy + 1.5, (bw - 4) * f, bh - 3); } }
      const pin = (h, c, k = 1) => { line(g, [[X(h), hy - 5 * z], [X(h), hy + bh + 7 * z * k]], c, 3); }, y2 = hy + bh + 13 * z, span = (a, b, u, c, t) => { if (u <= 0) return; const e = lerp(a, b, u); line(g, [[X(a), y2 - 5 * z], [X(a), y2 + 5 * z]], c, 2); line(g, [[X(a), y2], [X(e), y2]], c, 2.4); if (u > 0.98) line(g, [[X(b), y2 - 5 * z], [X(b), y2 + 5 * z]], c, 2); if (u > 0.5) label(g, t, X((a + b) / 2), y2, { s: fs, w: 700, c, bg: C.bg }); };
      if (B === 0) { span(0, 10, seg(p, 0.02, 0.17), C.sys, env.fact("reg.hundred_hour")); pin(10, C.ink); if (p > 0.18 && p < 0.4) { label(g, env.fact("reg.hundred_hour_overfly"), X(10) + 3, y2 + 20 * z, { s: fs, w: 700, c: C.accent, a: "left" }); }
        span(10, 20, seg(p, 0.42, 0.52), C.hyd, env.fact("reg.hundred_hour")); if (p > 0.5) { pin(20, C.hyd); T("الموعد التالي", X(20), hy + bh + 20 * z, { at: "b", d: 2, c: C.hyd }); T("تُخصم", X(10) - 2, y2 + 20 * z, { at: "r", d: 0, c: C.accent }); } if (p > 0.15) T("الموعد", X(10) + 2, y2 + 20 * z, { at: "l", d: 4, c: C.ink }); if (p < 0.4) T("الوقت في الخدمة", X(15.8), y2, { at: "c", c: C.muted }); }
      else { const k = seg(p, 0.75, 0.78); for (let i = 8; i < 10; i++) if (k > 0) fade(g, k, () => line(g, [[X(i) + 4, hy + bh - 4], [X(i + 1) - 4, hy + 4]], C.muted, 1.6)); pin(10, alpha(C.muted, 0.8)); pin(early, C.accent); span(early, early + 10, seg(p, 0.75, 0.79), C.hyd, env.fact("reg.hundred_hour")); if (p > 0.77) { pin(early + 10, C.hyd); T("الموعد التالي", X(early + 10), hy + bh + 20 * z, { at: "b", d: 2, c: C.hyd }); T("لا تُرحَّل", X(8.8), hy + bh + 20 * z, { at: "b", d: 2, c: C.muted }); } }
      if (done > 0) tick(g, X(stop), hy + bh / 2, 9 * z * done, C); });
    if (cal > 0) { g.fillStyle = alpha(C.bg, 0.62 * cal); g.fillRect(0, gy + 1, W, H * 0.64 - gy); }   // its turn is over: the calendar leads
    // the calendar ruler: thirteen months, from the middle of the first to the end of the last
    const cy = H * 0.77, ch = 24 * z, cw = (W - 2 * m) / 13, M = (k) => m + k * cw, run = seg(p, 0.83, 0.95), e = lerp(0.5, 13, run); line(g, [[m, H * 0.645], [W - m, H * 0.645]], C.line, 1);
    g.save(); g.globalAlpha *= 0.4 + 0.6 * cal; label(g, env.t("التقويم"), W / 2, H * 0.695, { s: fs, w: 600, c: cal > 0.5 ? C.accent : C.muted });
    for (let i = 0; i < 13; i++) { box(g, M(i) + 1, cy, cw - 2, ch, 3, C.panel, i % 12 ? C.muted : C.ink, i % 12 ? 1 : 1.8); g.fillStyle = alpha(C.ink, 0.4); g.fillRect(M(i) + 2, cy + 1.5, cw - 4, 4 * z); } g.fillStyle = alpha(C.accent, 0.6); g.fillRect(M(0.5), cy + 6 * z, (e - 0.5) * cw, ch - 8 * z);
    line(g, [[M(0.5), cy - 5 * z], [M(0.5), cy + ch + 5 * z]], C.accent, 3); tick(g, M(0.5), cy + ch * 0.6, 8 * z, C); if (run > 0.97) line(g, [[M(13) - 1, cy - 7 * z], [M(13) - 1, cy + ch + 7 * z]], C.hyd, 3.4); g.restore();
    T("آذار", M(0.5), cy + ch, { at: "b", d: 6, c: cal > 0.5 ? C.ink : C.muted }); T("آذار", M(12.5), cy + ch, { at: "b", d: 6, c: cal > 0.5 ? C.ink : C.muted }); if (run > 0.5) label(g, parseInt(env.fact("reg.annual_months")) + " " + env.t("شهراً تقويمياً"), W / 2, cy + ch + 15 * z, { s: fs, w: 700, c: C.accent }); if (run > 0.97) T("آخر الشهر", M(13), cy, { at: "t", d: 8, c: C.hyd });
  },
};
