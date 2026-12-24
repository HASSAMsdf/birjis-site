// E145: the crank angle as a clock (clockwise, two turns, drawn as a spiral from the inside out: intake, compression, power, exhaust) beside the same moment in the cylinder. The arcs of the open valves are those of the handbook's example
// chart (PP Figure 1-37: intake 50 before top to 30 after bottom, exhaust 30 before bottom to 25 after top); no number is printed. At the end the spiral is unrolled into the two lift curves that cross in the overlap.
import { cl, seg, lerp, alpha, mix, tags, cylinder, line, arrow, disc, box, bolt, poly, label, D2R } from "../draw.js";
const S = [0, 0.19, 0.38, 0.58, 0.78], q = (a) => ((a = cl(a, 0, 1)), a * a * (3 - 2 * a)), IO = -50, IC = 210, EO = 510, EC = 745, lift = (t, a, b) => (t > a && t < b ? Math.sin((Math.PI * (t - a)) / (b - a)) ** 0.8 : 0);
const TH = (p) => (p < 0.19 ? lerp(-78, -4, q((p - 0.02) / 0.13)) : p < 0.38 ? lerp(-4, 216, q((p - 0.2) / 0.14)) : p < 0.58 ? lerp(216, 526, q((p - 0.39) / 0.15)) : p < 0.78 ? (p < 0.68 ? lerp(526, 714, q((p - 0.59) / 0.09)) : lerp(714, 764, q((p - 0.71) / 0.06))) : lerp(370, 712, q((p - 0.83) / 0.15)));
export default {
  id: "valve_clock", kind: "diagram", dur: 26,
  labels: { "القمة": "Top", "الأسفل": "Bottom", "السحب": "Intake", "العادم": "Exhaust", "التراكب": "Overlap", "القدرة": "Power", "الانضغاط": "Compression", "شوط السحب": "Intake stroke", "شوط الانضغاط": "Compression stroke", "شوط القدرة": "Power stroke", "شوط العادم": "Exhaust stroke" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, i = S.filter((s) => p >= s).length - 1, T = tags(g, W, H, C, env), th = TH(p), blue = C.ctrl, green = C.hyd, wk = wide ? W * 0.6 : W * 0.68, inl = Math.max(lift(th, IO, IC), lift(th, IO + 720, IC + 720)), exh = Math.max(lift(th, EO, EC), lift(th, EO - 720, EC - 720));
    // the cylinder at the same crank angle
    const s = Math.min((H - 64) / 2.98, (W - wk) / 1.5), x = wk + (W - wk) / 2 - 2, y = H / 2 + s * 0.98, burn = th > 340 && th < 700 ? cl(1 - (th - 350) / 260, 0.12, 1) : 0, gas = th < 180 ? alpha(blue, 0.7) : th < 335 ? alpha(blue, 0.7 + 0.3 * cl((th - 180) / 150, 0, 1)) : th > 700 ? alpha(blue, 0.45) : mix(C.bg, C.struct, 0.8);
    const c = cylinder(g, x, y, s, th, C, { inl, exh, fill: gas, fire: burn }), top = c.topY;
    if (exh > 0.05) line(g, [[x + s * 0.08, top + exh * s * 0.16 + 1], [x + s * 0.38, top + exh * s * 0.16 + 1]], green, 4.5); if (inl > 0.05) line(g, [[x - s * 0.38, top + inl * s * 0.16 + 1], [x - s * 0.08, top + inl * s * 0.16 + 1]], blue, 4.5);
    const fl = (p * 30) % 1; if (inl > 0.12) for (let k = 0; k < 3; k++) { const m = (k + fl) / 3; disc(g, x - s * 0.62 + m * s * 0.3, top - s * 0.36 + m * s * 0.42, 2.6, blue); } if (exh > 0.12) for (let k = 0; k < 3; k++) { const m = (k + fl) / 3; disc(g, x + s * 0.3 + m * s * 0.34, top + s * 0.08 - m * s * 0.42, 2.6, green); }
    if (inl > 0.05 && exh > 0.05 && i > 0) { const Q = []; for (let k = 0; k <= 14; k++) { const m = k / 14; Q.push([x + (m - 0.5) * s * 0.62, top + s * (0.13 + 0.16 * Math.sin(m * Math.PI))]); } line(g, Q, C.accent, 2.6); arrow(g, ...Q[13], Q[14][0] + 3, Q[14][1] - 4, C.accent, 2.6, 8); }
    if (th > 332 && th < 372) bolt(g, x, top + s * 0.1, s * 0.4, C.accent);
    T.keep([x - s * 0.8, top - s * 0.45, s * 1.6, s * 2.98]); T("السحب", x - s * 0.36, top - s * 0.4, { at: "t", d: 4, c: inl > 0.03 ? blue : C.muted, mw: s * 0.72 }); T("العادم", x + s * 0.36, top - s * 0.4, { at: "t", d: 4, c: exh > 0.03 ? green : C.muted, mw: s * 0.72 }); T("شوط " + ["العادم", "السحب", "الانضغاط", "القدرة"][Math.floor((th + 180) / 180) % 4], x, H - 14, { at: "c", c: C.ink, mw: W - wk + 30 });
    if (i < 4) { // the spiral
      const R = Math.min(wk / 2 - 12, H / 2 - 30), cx = wk / 2 + 4, cy = H / 2, r = (t) => R * lerp(0.42, 1, (t + 90) / 860), P = (t, d = 0) => [cx + Math.sin(t * D2R) * (r(t) + d), cy - Math.cos(t * D2R) * (r(t) + d)], arc = (a, b, col, w, d = 0) => { if (b <= a) return; const Q = []; for (let t = a; t < b; t += 5) Q.push(P(t, d)); Q.push(P(b, d)); line(g, Q, col, w); };
      line(g, [[cx, cy - R - 6], [cx, cy + R + 6]], C.muted, 1.3, { dash: [5, 5] }); arc(-90, 770, mix(C.bg, C.struct, 0.45), 3); const w = R * 0.085;
      // open valves so far; the exhaust of the cycle before is still open at the start
      const vis = (a, b, col) => arc(a, Math.min(b, th), col, w); if (i === 0) vis(-90, EC - 720, alpha(green, 0.55)); vis(IO, IC, blue); vis(EO, EC, green); if (th > 670) arc(670, Math.min(th, 768), blue, w, -w * 1.05);
      const mark = (t, col) => { const a = P(t, -w * 1.3), b = P(t, w * 1.3); line(g, [a, b], col, 3); };
      if (th > IO) mark(IO, blue); if (th > IC) mark(IC, blue); if (th > 335) { const a = P(335); bolt(g, a[0], a[1], R * 0.2, C.accent); } if (th > EO) mark(EO, green); if (th > EC) mark(EC, green);
      if (i === 3 && th > 672) { const e = Math.min(th, EC), Q = [[cx, cy]]; for (let t = 670; t < e; t += 4) Q.push(P(t, w * 1.5)); Q.push(P(e, w * 1.5)); poly(g, Q, alpha(C.accent, 0.28), alpha(C.accent, 0.8), 1.4); }
      const h = P(th); line(g, [[cx, cy], h], C.ink, 3.4); disc(g, cx, cy, 6, C.struct, C.ink); disc(g, h[0], h[1], 5.5, C.ink, C.bg, 1.5); const ta = [cx + Math.sin((th + 26) * D2R) * R * 0.24, cy - Math.cos((th + 26) * D2R) * R * 0.24], tb = [cx + Math.sin((th + 60) * D2R) * R * 0.24, cy - Math.cos((th + 60) * D2R) * R * 0.24]; arrow(g, ...ta, ...tb, C.ink, 2, 8);
      T.keep([cx - R, cy - R, 2 * R, 2 * R]); T("القمة", cx, cy - R - 4, { at: "t", d: 2, c: C.muted }); T("الأسفل", cx, cy + R + 4, { at: "b", d: 2, c: C.muted }); return; }
    // the two lift curves over the same two turns, from the power stroke to the end of compression
    const m = wide ? 26 : 14, X = (t) => m + ((t - 360) / 720) * (wk - m - 12), yb = H * 0.66, hh = Math.min(H * 0.4, wk * 0.62), Y = (v) => yb - v * hh, on = q((p - 0.79) / 0.06);
    [0, 1, 2, 3].forEach((k) => { if (k % 2) box(g, X(360 + k * 180), Y(1.12), X(540) - X(360), yb - Y(1.12), 0, alpha(C.struct, 0.16)); }); for (let k = 0; k <= 4; k++) line(g, [[X(360 + k * 180), Y(1.12)], [X(360 + k * 180), yb + 6]], C.muted, 1.2, { dash: [4, 5] }); line(g, [[X(360), yb], [X(1080), yb]], C.muted, 1.8);
    const hump = (a, b, col) => { const Q = []; for (let k = 0; k <= 60; k++) { const t = a + ((b - a) * k) / 60; Q.push([X(t), Y(lift(t, a, b) * on)]); } poly(g, Q, alpha(col, 0.22)); line(g, Q, col, 3.2); }; hump(EO, EC, green); hump(IO + 720, IC + 720, blue);
    const L = [[X(670), yb]]; for (let t = 670; t <= 745; t += 3) L.push([X(t), Y(Math.min(lift(t, EO, EC), lift(t, 670, 930)) * on)]); L.push([X(745), yb]); poly(g, L, alpha(C.accent, 0.85)); T.keep([X(EO), Y(1), X(930) - X(EO), hh]);
    const px = X(th); line(g, [[px, Y(1.12)], [px, yb]], C.ink, 2.2); disc(g, px, yb, 5, C.ink, C.bg, 1.5);
    T("القدرة", X(444), Y(0.55), { at: "c", c: C.muted, mw: X(530) - X(360) }); T("الانضغاط", X(1002), Y(0.55), { at: "c", c: C.muted, mw: X(1070) - X(910) }); T("العادم", X(610), Y(1), { at: "t", d: 3, c: green }); T("السحب", X(822), Y(1), { at: "t", d: 3, c: blue }); ["الأسفل", "القمة", "الأسفل"].forEach((n, k) => T(n, X(540 + k * 180), yb + 6, { at: "b", d: 2, c: C.muted })); line(g, [[X(707), yb + 27], [X(707), yb + 42]], C.accent, 1.6); T("التراكب", X(707), yb + 42, { at: "b", d: 2, c: C.accent });
  },
};
