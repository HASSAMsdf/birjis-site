// E146: the combustion chamber seen along the cylinder (two valves, a plug above and one below), the piston beside it, and the pressure against the crank angle. Normal: two fronts from the plugs. Detonation: the same start, then the end gas at the
// two sides goes off at once. Preignition: a hot spot at the exhaust valve lights the charge while the piston still rises; the spark comes late. Last: the order of events of the three on one line. Curves are drawn, not measured.
import { cl, seg, lerp, alpha, mix, tags, cylinder, line, arrow, disc, box, bolt, cross, poly, PI2 } from "../draw.js";
const S = [0, 0.2, 0.38, 0.58, 0.8], q = (a) => ((a = cl(a, 0, 1)), a * a * (3 - 2 * a)), B = (a) => 0.24 / (1 + (a / 38) ** 2), SP = -25;
const F = [(a) => B(a) + (0.4 * q((a + 24) / 40)) / (1 + (Math.max(0, a - 10) / 42) ** 2), (a) => F[0](a) + (a > 4 ? 0.52 * Math.exp((4 - a) / 9) * (0.55 + 0.45 * Math.cos((a - 4) * 1.5)) : 0), (a) => B(a) + (0.5 * q((a + 62) / 54)) / (1 + (Math.max(0, a + 8) / 36) ** 2)];
export default {
  id: "three_flames", kind: "diagram", dur: 28,
  labels: { "الضغط": "Pressure", "القمة": "Top", "شمعة": "Plug", "آخر الشحنة": "End gas", "نقطة ساخنة": "Hot spot", "طبيعي": "Normal", "تفجر": "Detonation", "اشتعال مسبق": "Preignition", "الشرارة": "Spark" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, i = S.filter((s) => p >= s).length - 1, T = tags(g, W, H, C, env), { accent, ctrl, ink, muted, bg, power } = C, k = i < 3 ? (i ? 1 : 0) : 2;
    const a = [lerp(-70, 13, seg(p, 0.02, 0.15)), lerp(-42, 3, seg(p, 0.22, 0.35)), p < 0.44 ? 3 + 2 * seg(p, 0.38, 0.41) : lerp(5, 26, seg(p, 0.47, 0.56)), lerp(-78, -11, seg(p, 0.6, 0.75)), 60][i];
    // the pressure curve
    const G = wide ? [W * 0.62, 34, W * 0.38 - 16, H - 74] : [44, H * 0.63, W - 60, H * 0.37 - 24], X = (t) => G[0] + ((t + 80) / 145) * G[2], Y = (v) => G[1] + G[3] * (1 - v), run = (f, to, col, w, o) => { const Q = []; for (let t = -80; t < to; t += 1.5) Q.push([X(t), Y(F[f](t))]); Q.push([X(to), Y(F[f](to))]); line(g, Q, col, w, o); };
    line(g, [[G[0], G[1] - 6], [G[0], Y(0)], [G[0] + G[2], Y(0)]], muted, 1.6); line(g, [[X(0), G[1] - 4], [X(0), Y(0) + 5]], muted, 1.3, { dash: [4, 4] }); T("القمة", X(0), Y(0) + 3, { at: "b", d: 2, c: muted }); if (i < 4) T("الضغط", G[0] + (wide ? 22 : 24), G[1] + 4, { at: "c", c: muted });
    line(g, [[X(SP), Y(0) - 7], [X(SP), Y(0) + 7]], accent, 2.5); T("الشرارة", X(SP), Y(0) + 3, { at: "b", d: 2, c: accent, mw: X(0) - X(SP) - 2 }); const cols = [ctrl, power, C.hyd];
    if (i === 4) [0, 1, 2].forEach((f) => run(f, 60, cols[f], 3)); else { if (k) run(0, 60, alpha(ctrl, 0.55), 2, { dash: [5, 5] }); const c = i === 1 ? ctrl : cols[k]; run(k, a, c, 3.4); disc(g, X(a), Y(F[k](a)), 5.5, c, ink, 1.3); }
    const A = wide ? [0, 0, W * 0.6, H] : [0, 0, W, H * 0.59];
    if (i === 4) { // the order of events, one line each, on the crank angle
      const L = wide ? 16 : G[0], R = wide ? A[2] - 24 : G[0] + G[2], x = (t) => lerp(L, R, (t + 80) / 145), rh = A[3] / 3.25, n = ["طبيعي", "تفجر", "اشتعال مسبق"]; line(g, [[x(0), 12], [x(0), A[3] - 6]], muted, 1.3, { dash: [4, 4] });
      for (let r = 0; r < 3; r++) { const on = seg(p, 0.805 + r * 0.045, 0.84 + r * 0.045), y = rh * (r + 0.86), h = Math.min(20, rh * 0.36), f0 = r === 2 ? -62 : SP, f1 = [16, 4, -11][r]; if (on <= 0) continue; line(g, [[L, y], [R, y]], C.line, 1.5); const e = lerp(-80, 60, on); if (e > f0) box(g, x(f0), y - h / 2, x(Math.min(e, f1)) - x(f0), h, h / 2, alpha(accent, 0.75)); if (r === 2) disc(g, x(f0), y, h * 0.42, power, ink, 1.2); if (e > SP) bolt(g, x(SP), y - h * 0.8, h * 1.6, r === 2 ? muted : ink); if (r === 1 && e > 6) star(g, x(10), y, h * 1.05, power, ink); T(n[r], x(42), y - h / 2 - 1, { at: "t", d: 3, c: cols[r] }); T.keep([L, y - h / 2, R - L, h]); }
      return; }
    // the chamber along the cylinder
    const r = Math.min(A[3] * 0.36, A[2] * 0.25), cx = A[0] + A[2] * (wide ? 0.33 : 0.32), cy = A[3] * (wide ? 0.5 : 0.52), P = [[cx, cy - r], [cx, cy + r]], hs = [cx + 0.34 * r, cy - 0.2 * r], fr = k === 2 ? 1.75 * r * q((a + 62) / 50) : 1.42 * r * Math.pow(cl((a + 25) / 40, 0, 1), 0.85), boom = i === 2 || (i === 1 && a > 4), src = k === 2 ? [hs] : P;
    box(g, cx - r * 1.13, cy - r * 1.13, r * 2.26, r * 2.26, r * 1.13, mix(C.panel, C.struct, 0.55), muted, 1.4); g.save(); g.beginPath(); g.arc(cx, cy, r, 0, PI2); g.clip(); const tight = cl((a + 80) / 80, 0, 1); g.fillStyle = mix(bg, ctrl, 0.25 + 0.4 * tight); g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
    for (let j = 0; j < 90; j++) { const u = Math.sqrt((j + 0.5) / 90) * r, w = j * 2.4; disc(g, cx + u * Math.cos(w), cy + u * Math.sin(w), 1.6, alpha(ink, 0.7)); }
    if (boom) { g.fillStyle = power; g.fillRect(cx - r, cy - r, 2 * r, 2 * r); } for (const s of src) if (fr > 1) disc(g, s[0], s[1], fr, mix(bg, accent, 0.72)); if (fr > 1) for (const s of src) for (const m of [1, 0.72, 0.44]) { g.save(); if (src.length > 1) { g.beginPath(); g.rect(cx - r, s[1] < cy ? cy - r : cy, 2 * r, r); g.clip(); } disc(g, s[0], s[1], fr * m, null, alpha(ink, m), m * 3.2); g.restore(); }
    for (const [vx, vr] of [[-0.45, 0.4], [0.45, 0.34]]) disc(g, cx + vx * r, cy, vr * r, alpha(bg, 0.28), alpha(ink, 0.55), 1.5);
    if (boom) for (const m of [-1, 1]) { star(g, cx + m * r * 0.86, cy, r * 0.3, power, ink); if (i === 2) for (let j = 0; j < 3; j++) { const w = ((p * 24 + j / 3) % 1) * r * 1.5; disc(g, cx + m * r * 0.9, cy, w, null, alpha(ink, 0.6 * (1 - w / r / 1.5)), 2); } } g.restore();
    if (k === 2) { disc(g, ...hs, r * 0.13, power, ink, 1.6); line(g, [[hs[0] + r * 0.1, hs[1] - r * 0.1], [cx + r * 0.86, cy - r * 1.06]], power, 1.8); }
    const fire = a > SP && a < SP + 14, late = k === 2 && a > SP; for (const s of P) { const m = s[1] < cy ? -1 : 1; line(g, [[s[0], s[1] + m * r * 0.3], [s[0], s[1] - m * 2]], ink, 7); line(g, [[s[0], s[1] - m * 2], [s[0], s[1] - m * r * 0.09]], C.struct, 3); if (fire || late) bolt(g, s[0] + r * 0.2, s[1] - (m < 0 ? 0.02 : 0.3) * r, r * 0.34, late ? muted : ink); }
    // the piston beside it
    const s = Math.min((A[3] - 34) / 2.98, A[2] * 0.21), x = A[0] + A[2] * (wide ? 0.8 : 0.82), y = A[3] / 2 + s * 0.78, full = fr > r, c = cylinder(g, x, y, s, a, C, { fill: boom ? power : mix(bg, ctrl, 0.7), fire: a > (k === 2 ? -62 : SP) && !boom ? cl(fr / r, 0.15, 1) : 0 }), top = c.topY, crown = c.py - s * 0.24, push = F[k](a);
    if (full || i > 0) { const col = k ? power : accent, ay = c.py + s * 0.2; if (a > -40) arrow(g, x, crown - 2 - s * 0.14 * 0, x, crown + s * (0.12 + 0.5 * push), i === 1 ? accent : col, 3 + 4 * push, 11); } if (i > 0 && a < 0) for (const m of [-1, 1]) arrow(g, x + m * s * 0.75, y - s * 0.55, x + m * s * 0.75, y - s * 1.0, ink, 2.4, 8); if (i === 2) for (const m of [-0.3, 0.28]) cross(g, x + m * s, crown + 3, s * 0.07, power);
    T.keep([cx - r * 1.15, cy - r * 1.3, r * 2.3, r * 2.6]); T.keep([x - s * 0.8, top - s * 0.3, s * 1.6, s * 2.98]);
    if (i === 0) T("شمعة", cx - r * 0.16, cy - r * 1.32, { at: "l", d: 2, c: muted }); if (i === 1) T("آخر الشحنة", cx - r * 0.95, cy + r * 1.2, { at: "c", c: ctrl }); if (i === 2) T("آخر الشحنة", cx - r * 0.95, cy + r * 1.2, { at: "c", c: power }); if (k === 2) T("نقطة ساخنة", cx + r * 1.0, cy - r * 1.2, { at: "c", c: power });
  },
};
const star = (g, x, y, r, f, e) => poly(g, Array.from({ length: 18 }, (_, k) => { const m = k % 2 ? 0.55 : 1, a = (k * Math.PI) / 9; return [x + Math.cos(a) * r * m, y + Math.sin(a) * r * m]; }), f, e, 1.3);
