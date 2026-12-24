// P134: the outside air temperature against altitude, read by a climbing aircraft (AWH ch. 5 and 20, PHAK ch. 8). The picture and the chart share one height, so the aircraft and its reading stay on one line.
// Dashed: the standard atmosphere (the two facts). Solid: a cold clear morning with an inversion at the ground; it meets freezing much lower than the standard line does. At the end the afternoon has warmed only the lowest air.
import { cl, seg, lerp, alpha, mix, z1, tags, line, arrow, disc, label, side, sideAt, ground, land, cloud, box } from "../draw.js";
const STD = (a) => 15 - 20 * a, AM = (a) => (a < 0.1 ? 1 + 50 * a : 6 - 22 * (a - 0.1)), PM = (a) => (a < 0.24 ? AM(0.24) + 38 * (0.24 - a) : AM(a)), F0 = 0.3727, F1 = 0.75;
const alt = (p) => 0.012 + 0.1 * seg(p, 0.17, 0.29) + (F0 - 0.112) * seg(p, 0.33, 0.5) + 0.185 * seg(p, 0.55, 0.63) - 0.27 * seg(p, 0.755, 0.835) - 0.2757 * seg(p, 0.86, 0.95);
export default {
  id: "sounding_climb", kind: "diagram", dur: 30,
  labels: { "الجو القياسي": "Standard", "هواء اليوم": "Today's air", "الارتفاع": "Altitude", "الحرارة": "Temperature", "مستوى التجمد": "Freezing level", "أدفأ من الأرض": "Warmer than the ground", "غيمة تحت الصفر: جليد": "Cloud below zero: ice", "هواء أدفأ": "Warmer air", "بعد الظهر": "Afternoon", "المجس": "Probe" },
  facts: ["isa.sl_temp_c", "temp.water_freeze_c"],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), xm = Math.round(W * 0.47), top = 26 * z, y0 = H - 34 * z, a = alt(p), Y = (v) => y0 - v * (y0 - top), b = [xm + 14 * z, top, W - xm - 26 * z, y0 - top], X = (t) => b[0] + (t + 16) / 36 * b[2], pm = seg(p, 0.87, 0.95), now = (v) => lerp(AM(v), PM(v), pm), t = now(a), frz = t < -0.2, cold = seg(p, 0.6, 0.63) * (1 - seg(p, 0.77, 0.8));
    // the air: its colour is its temperature; the ground; the cloud that sits below zero
    for (let i = 0; i < 40; i++) { const v = i / 40, q = now(v + 0.0125); g.fillStyle = q > 0 ? mix(C.bg, C.accent, 0.05 + q * 0.016) : mix(C.bg, C.ctrl, 0.08 - q * 0.013); g.fillRect(0, Y(v + 0.025) - 0.5, xm, (y0 - top) / 40 + 1); } g.fillStyle = mix(C.bg, C.ctrl, 0.08 - now(1) * 0.013); g.fillRect(0, 0, xm, top);
    land(g, 0, y0, xm, H - y0, C); const L = Math.min(xm * 0.6, 150 * z), px = xm * 0.44, gr = ground(L), py = Y(a) - gr * 0.96 - 0; const mv = ((p * 5) % 1) * xm * 1.7;
    cloud(g, xm * 0.42, Y(0.6), xm * 0.95, C, { c: alpha(mix(C.bg, C.ink, 0.6), 0.5) }); cloud(g, xm * 0.7, Y(0.52), xm * 0.6, C, { c: alpha(mix(C.bg, C.ink, 0.6), 0.4) });
    const pit = 8 * (seg(p, 0.17, 0.2) - seg(p, 0.27, 0.3) + seg(p, 0.33, 0.36) - seg(p, 0.48, 0.51) + seg(p, 0.55, 0.57) - seg(p, 0.61, 0.64)) - 5 * (seg(p, 0.755, 0.775) - seg(p, 0.815, 0.84) + seg(p, 0.86, 0.88) - seg(p, 0.93, 0.95)); side(g, px, py, L, pit, C, { prop: true });
    const at0 = (id, n) => sideAt(id, px, py, L, pit, false, n || 0), w = at0("wing"), s = at0("windshield"), pr = [w[0] - L * 0.015, w[1] - L * 0.03]; line(g, [pr, [pr[0] + 1, pr[1] - 8 * z]], C.accent, 3 * z);
    if (cold > 0) { const ice = (x, y, r) => { g.beginPath(); g.ellipse(x + r, y, r, r * 1.15, 0, Math.PI * 0.55, Math.PI * 1.45); g.strokeStyle = alpha(mix(C.ink, C.ctrl, 0.2), cold); g.lineWidth = 3.2 * z; g.lineCap = "round"; g.stroke(); }, n = at0("spinner"), h = at0("horizontal_stabilizer"); ice(w[0] - L * 0.106, w[1], L * 0.018); ice(n[0] - L * 0.03, n[1], L * 0.02); ice(h[0] - L * 0.066, h[1], L * 0.014); }
    // the chart
    box(g, b[0], b[1], b[2], b[3], 2, C.panel); g.fillStyle = alpha(C.ctrl, 0.14); g.fillRect(b[0], b[1], X(0) - b[0], b[3]); arrow(g, b[0], y0, b[0], top - 8 * z, C.muted, 1.8, 7); arrow(g, b[0], y0, b[0] + b[2] + 6, y0, C.muted, 1.8, 7); label(g, env.t("الارتفاع"), b[0] + 5, top - 13 * z, { s: 12, c: C.muted, a: "left" }); label(g, env.t("الحرارة"), b[0] + b[2], y0 + 22 * z, { s: 12, c: C.muted, a: "right" });
    line(g, [[X(0), y0], [X(0), top]], C.ctrl, 1.5); label(g, env.fact("temp.water_freeze_c"), X(0), y0 + 10 * z, { s: 11, c: C.ctrl, w: 700 });
    line(g, [[X(STD(0)), Y(0)], [X(STD(1)), Y(1)]], C.ink, 1.8, { dash: [5, 5] }); label(g, env.fact("isa.sl_temp_c"), X(15), y0 + 10 * z, { s: 11, c: C.ink, w: 700 });
    // today's line as far as it has been flown, then whole; the afternoon's bend near the ground
    const hi = p < 0.63 ? a : alt(0.64), pts = (f, u) => { const q = []; for (let i = 0; i <= 60; i++) q.push([X(f(u * i / 60)), Y(u * i / 60)]); return q; }; if (pm > 0.02) line(g, pts(AM, 0.24), alpha(C.sys, 0.4), 2); line(g, pts(now, hi), pm > 0.5 ? C.accent : C.sys, 3.4 * z);
    const f0 = seg(p, 0.485, 0.51); if (f0 > 0) { line(g, [[0, Y(F0)], [X(0), Y(F0)]], alpha(C.ctrl, f0), 1.6, { dash: [3, 4] }); disc(g, X(0), Y(F0), 5 * z, alpha(C.ctrl, f0)); disc(g, X(0), Y(F1), 4.5 * z, null, alpha(C.ink, f0), 1.8); }
    line(g, [[Math.min(px + L * 0.6, xm - 4), Y(a) - 0], [X(t), Y(a)]], alpha(C.accent, 0.8), 1.5, { dash: [2, 4] }); disc(g, X(t), Y(a), 6 * z, frz ? C.ctrl : C.accent, C.bg, 1.5);
    const m = "c"; if (p < 0.2) { T("المجس", ...pr, { at: "tr", d: 10 * z, c: C.accent }); } T("الجو القياسي", X(STD(0.86)), Y(0.86), { at: "rl", d: 10 }); if (p > 0.3 && p < 0.86) T("هواء اليوم", X(AM(0.2)), Y(0.2), { at: "rl", d: 8, c: C.sys }); if (p > 0.27 && p < 0.34) T("أدفأ من الأرض", xm * 0.5, py - L * 0.36, { at: m }); if (f0 > 0.5 && p < 0.76) T("مستوى التجمد", xm * 0.5, Y(F0) + 13 * z + (p < 0.56 ? gr * 0.6 : 0), { at: m, c: C.ctrl, w: 700 });
    if (cold > 0.5) T("غيمة تحت الصفر: جليد", xm * 0.5, Y(0.8), { at: m, c: C.caution, w: 700, mw: xm - 14 }); if (p > 0.835 && p < 0.87) T("هواء أدفأ", xm * 0.5, py - L * 0.36, { at: m, c: C.hyd, w: 700 }); if (pm > 0.5) T("بعد الظهر", X(13.6), Y(0.36), { at: "c", c: C.accent, w: 700 });
  },
};
