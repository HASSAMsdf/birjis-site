// E256: where metal touches metal. The upper half of each joint is cut open, the lower half is seen from outside. The nut turns and draws the sleeve; the flare is squeezed on the cone over its whole face;
// a car tool's wider flare touches the same cone only at its root and weeps; the flareless sleeve is narrowed by the body and its edge bites a straight tube.
import { seg, alpha, mix, split, fit, z1, tags, poly, line, box, disc, arrow, fade, PI2, D2R } from "../draw.js";
const flare = (a, e, L = 9) => { const S = Math.sin(a), K = Math.cos(a); return [[e, -6], [0, -6], [-L * K, -6 - L * S], [-L * K + 1.6 * S, -6 - L * S - 1.6 * K], [1.6 * Math.tan(a / 2), -7.6], [e, -7.6]]; };
const teeth = (x1, x2, r) => { const p = []; for (let i = 0, n = Math.round(Math.abs(x2 - x1) / 0.8); i <= n; i++) p.push([x1 + (x2 - x1) * i / n, -(r - (i % 2) * 0.8)]); return p; };
// the joint in its own units: k 0 a flare that fits, 1 a wider flare, 2 flareless; d how far the nut is still back, t its turn, pr the pressure
function joint(g, F, k, d, t, pr, C, lw) {
  const m = (p, x = 0) => p.map(([a, b]) => F.P(a + x, b)), body = mix(C.panel, C.struct, 0.5), steel = mix(C.panel, C.struct, 0.85), tube = mix(C.panel, C.ink, 0.72), sl = mix(C.panel, C.accent, 0.8), a = (k === 1 ? 45 : 37) * D2R, e = k === 1 ? 2.06 : k === 2 ? 9 : 0, n = d + e, r = (x, y, w, h, c, q) => box(g, F.X(x), F.Y(y), w * F.s, h * F.s, q || 0, c, C.ink, lw), bite = k === 2 ? 0.8 * (1 - d / 7) ** 2 : 0, tx = k === 2 ? 0 : d;
  // outside, the lower half: the body with its threads and its hexagon, the tube, the nut with the flats that pass as it turns
  r(-42, 0, 22, 14, body); r(-30, 0, 10, 20, body); line(g, m([[-30, 9], [-20, 9]]), C.ink, lw); const be = k === 2 ? 3 : -11; r(-20, 0, be + 20, 15.5, body); for (let x = -19; x < be; x += 1.6) line(g, m([[x - 0.5, 0], [x, 15.5]]), alpha(C.ink, 0.5), lw * 0.8);
  r(17 + n, 0, 35 - n, 7.6, tube); poly(g, m([[9, 0], [9, 17], [17, 11.5], [17, 0]], n), steel, C.ink, lw); r(-19 + n, 0, 28, 20, steel, 3); for (let i = 0; i < 6; i++) { const q = -t + i * PI2 / 6; if (Math.cos(q) > 0 && Math.sin(q) > 0.03) line(g, m([[-18.4, 20 * Math.sin(q)], [8.4, 20 * Math.sin(q)]], n), alpha(C.ink, 0.75), lw); }
  // the cut half: the fluid in the bore, the body, the tube, the sleeve, the nut
  g.fillStyle = C.bg; g.fillRect(F.X(-42), F.Y(-6), 94 * F.s, 6 * F.s); if (pr > 0) { g.fillStyle = alpha(C.fuel, 0.55 * pr); g.fillRect(F.X(-42), F.Y(-6), 94 * F.s, 6 * F.s); if (k === 1) g.fillRect(F.X(-12), F.Y(-16.3), 20 * F.s, 10.3 * F.s); }
  poly(g, m(k === 2 ? [[-42, -5], [-14, -5], [-14, -7.7], [-5, -7.8], [3, -11.2], [3.5, -13.8], ...teeth(2.8, -20, 15.5), [-20, -20], [-30, -20], [-30, -14], [-42, -14]] : [[-42, -5], [0, -5], [0, -6], [-9.9, -13.46], [-10.6, -13.6], ...teeth(-11.2, -20, 15.5), [-20, -20], [-30, -20], [-30, -14], [-42, -14]]), body, C.ink, lw);
  poly(g, m(k === 2 ? [[52, -6], [-1, -6], [-4.4, -6 + bite * 0.5], [-7, -6], [-14, -6], [-14, -7.6], [-6, -7.6], [-4.7, -7.6 + bite], [-2.4, -7.6], [52, -7.6]] : flare(a, 52 - tx), tx), tube, C.ink, lw);
  const top = (x) => -Math.min(9.3, 7.6 + Math.max(0, x + 5) * 0.425);
  poly(g, m(k === 2 ? [[-4.7 + d, -7.65 + bite], [-4.9 + d, top(-4.9 + d) + 0.15], [-1 + d, top(-1 + d)], [6 + d, -10.3], [7.6 + d, -13.8], [13 + d, -13.8], [15 + d, -10], [15 + d, -7.7], [1 + d, -7.7], [-2.6 + d, -8.2]] : [[0.54, -7.7], [-6.8, -13.3], [-5.8, -14.2], [4.8, -14.2], [6.4, -10.3], [20, -10.3], [20, -7.7]].map(([x, y]) => [x + n, y])), sl, C.ink, lw);
  poly(g, m([[-19, -20], [9, -20], [17, -12.5], [17, -10.5], [6.8, -10.5], [5.2, -14.4], [5.2, -16.2], [-8, -16.2], ...teeth(-8, -19, 16)], n), steel, C.ink, lw);
  line(g, m([[-44, 0], [54, 0]]), alpha(C.ink, 0.45), lw * 0.8, { dash: [9, 4, 2, 4] });
  if (pr > 0) line(g, m(k === 2 ? [[-5.6, -7.6], [-4.7, -7.6 + bite], [-2.8, -7.8]] : k ? [[0.3, -5.9], [-0.5, -6.5]] : [[0, -6], [-7.1, -11.4]]), alpha(k === 1 ? C.power : C.hyd, pr), lw * 3);
}
export default {
  id: "flare_and_bite", kind: "diagram", dur: 24,
  labels: { "الجسم": "Body", "الصامولة": "Nut", "الجلبة": "Sleeve", "البوق": "Flare", "المخروط": "Cone", "تماس كامل": "Full contact", "تماس عند الأصل فقط": "Contact at the root only", "فراغ": "Gap", "رشح": "Weep", "أنبوب مستقيم": "Straight tube", "حافة قاطعة": "Cutting edge", "عضة": "Bite" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.6), z = z1(W, H), T = tags(g, W, H, C, env), wide = B[0] > 0, k = p < 0.345 ? 0 : p < 0.55 ? 1 : 2, d = 7 * (1 - (k === 0 ? seg(p, 0.16, 0.27) : k === 1 ? seg(p, 0.37, 0.45) : seg(p, 0.71, 0.87))), t = 2.6 * (1 - d / 7), pr = k === 0 ? seg(p, 0.27, 0.31) : k === 1 ? seg(p, 0.45, 0.5) : seg(p, 0.88, 0.94), on = Math.min(1, Math.abs(p - 0.345) / 0.014, Math.abs(p - 0.55) / 0.014);
    const F = fit([A[0], A[1] + 18 * z, A[2], A[3] - 20 * z], 98, 46, 4), J = { s: F.s, X: (x) => F.X(x + 44), Y: (y) => F.Y(y + 23), P: (x, y) => F.P(x + 44, y + 23) };
    // the near view: where the two metals meet
    const cx = B[0] + B[2] / 2, cy = B[1] + B[3] / 2, R = Math.min(B[2] * 0.46, B[3] * 0.47), foc = k === 2 ? [-2.5 + d * 0.55, -9.3] : [-1.8 + d * 0.3, -9.6], u = R / (k === 2 ? 8 : 9.6), L = { s: u, X: (x) => cx + (x - foc[0]) * u, Y: (y) => cy + (y - foc[1]) * u, P: (x, y) => [cx + (x - foc[0]) * u, cy + (y - foc[1]) * u] };
    fade(g, on, () => {
      joint(g, J, k, d, t, pr, C, 1.2 * z); const c = J.P(...foc), r = R / u * J.s;
      line(g, wide ? [[c[0] + r * 0.5, c[1] - r * 0.86], [cx - R * 0.2, cy - R * 0.98]] : [[c[0] - r, c[1]], [cx - R, cy]], alpha(C.ink, 0.45), 1.2); line(g, wide ? [[c[0] + r * 0.5, c[1] + r * 0.86], [cx - R * 0.5, cy + R * 0.86]] : [[c[0] + r, c[1]], [cx + R, cy]], alpha(C.ink, 0.45), 1.2); disc(g, ...c, r, null, C.ink, 1.8);
      if (k === 1 && pr > 0.4) for (let i = 0; i < 3; i++) { const v = (p * 30 + i / 3) % 1; disc(g, J.X(-19), J.Y(17 + v * 11), 1.3 * J.s * (1 - v * 0.3), C.fuel); }
      if (d > 0.1 && d < 6.9) { arrow(g, ...J.P(-5 + d + (k === 2 ? 9 : 0), 17), ...J.P(-5 + d + (k === 2 ? 9 : 0), 4), C.accent, 3 * z, 9 * z); arrow(g, ...J.P(36, 13), ...J.P(27, 13), C.accent, 3 * z, 9 * z); }
      g.save(); g.beginPath(); g.arc(cx, cy, R, 0, PI2); g.clip(); g.fillStyle = C.bg; g.fillRect(cx - R, cy - R, 2 * R, 2 * R); joint(g, L, k, d, t, pr, C, 1.8 * z); g.restore(); disc(g, cx, cy, R, null, C.ink, 2.6);
    });
    if (on < 0.9) return;
    T.keep([J.X(-42), J.Y(-20), 94 * J.s, 26 * J.s]); const e = k === 2 ? 9 : 0;
    T("الجسم", ...J.P(-25, -20), { at: "t", d: 3, c: C.muted }); T("الصامولة", ...J.P(-5 + d + e, -20), { at: "t", d: 3, c: C.muted }); if (k === 2) T("أنبوب مستقيم", ...J.P(42, -7.6), { at: "t", d: 5, c: C.muted });
    const N = (s, x, y, o) => T(s, ...L.P(x, y), { lead: true, d: 2 * u, at: "b", ...o });
    if (k === 2) N("الجلبة", 4.5 + d * 0.7, -9, { at: "rb", d: 4 * u, c: C.accent }); else T("الجلبة", ...L.P(3.8 + k + d * 0.4, -11.6), { at: "c", bg: null, c: C.bg });
    if (k === 0 && pr < 0.3) { N("المخروط", -7.2, -8.2, { at: "l", d: 5 * u }); N("البوق", d - 2.5, -8, {}); }
    if (k === 0 && pr > 0.3) N("تماس كامل", -2.5, -7.9, { c: C.hyd }); if (k === 1 && pr > 0.3) { N("تماس عند الأصل فقط", 0, -6.2, { c: C.power }); N("فراغ", -5.5, -11.3, { at: "l", d: 5 * u, c: C.fuel }); T("رشح", J.X(-19), J.Y(24), { at: "l", d: 8, c: C.fuel }); }
    if (k === 2 && pr < 0.2) N("حافة قاطعة", -4.7 + d, -7.7, {}); if (k === 2 && pr > 0.3) N("عضة", -4.7, -7, { c: C.hyd });
  },
};
