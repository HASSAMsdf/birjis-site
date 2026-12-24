// P120: the right half of a wing from above (nose up), three shapes of the same span and area. The angle of attack grows and the stall spreads as in PHAK fig. 5-33: the rectangle from the root, the ellipse almost all at once,
// the strong taper from the outer part, where the aileron is. Beside it the wing is cut at the root and at the tip. Then the tip section is turned nose down (washout), the angle grows again, and the root stalls first.
import { cl, lerp, seg, alpha, mix, D2R, split, z1, tags, head, line, poly, disc, tick, cross, bar, fade } from "../draw.js";
const HG = 0.75, TW = 7, CRIT = 0.78;   // the aileron's hinge, the drawn twist (degrees, not the aircraft's), the critical angle on the bar
const U = Array.from({ length: 41 }, (_, i) => i / 40), up = (p) => [[0.03, 0.15, 0.185], [0.25, 0.34, 0.375], [0.45, 0.54, 0.585], [0.79, 0.93, 2]].reduce((s, [a, b, c]) => s + seg(p, a, b) - seg(p, c, c + 0.025), 0);
// leading edge and chord at the share u of the half span, in mean chords (every shape has the area 1)
const shape = (p, u) => { const e = seg(p, 0.2, 0.24), t = seg(p, 0.395, 0.435), q = Math.sqrt(1 - u * u); return [lerp(0.45 * (1 - q) * e, 0.56 * u, t), Math.max(0.02, lerp(lerp(1, 1.273 * q, e), 1.56 - 1.12 * u, t))]; };
// how much of the chord the air has left, from the trailing edge
const lost = (p, u) => { const a = p > 0.62 ? cl(up(p) * 2.5 - 1.5, 0, 1) : up(p); return cl(p < 0.21 || p > 0.62 ? 1.1 * a - 2.05 * u : p < 0.41 ? 0.74 * a - 0.12 * Math.abs(u - 0.4) : 1.05 * a - 1.5 * Math.abs(u - 0.8), 0, 0.82) * cl(a * 3, 0, 1); };
const swirl = (g, x, y, r, h, C) => { g.beginPath(); g.arc(x, y, r, h, h + 4.6); g.strokeStyle = C.power; g.lineWidth = 1.8; g.stroke(); };
// the wing cut from front to back, nose left, with the air over it: d its angle, s 0..1 how much of the upper side the air has left
function cut(g, x, y, L, d, s, k, C, b, ail) {
  g.save(); g.beginPath(); g.rect(...b); g.clip(); g.translate(x, y); g.rotate(d * D2R); const t = Math.tan(d * D2R), top = (v) => (v <= 0 || v >= 1 ? 0 : 0.29 * Math.sqrt(v) * (1 - v)), us = 1 - s * 0.9, off = s > 0.05, X = (v) => (v - 0.4) * L;
  for (let n = 0; n < 4; n++) { const q = []; for (let i = 0; i <= 50; i++) { const v = i / 24 - 0.55, e = Math.max(0, v - us); q.push([X(v), L * (-top(Math.min(v, us)) * (1 - n * 0.18) - 0.05 - n * 0.085 - t * Math.min(0, v) * 0.9 - t * e * (off ? 0.7 : 0.25) + (off ? Math.sin(v * 24 - k + n) * e * 0.05 * s : 0))]); } line(g, q, alpha(C.sys, 0.8), 1.8); for (let j = 0; j < 4; j++) disc(g, ...q[Math.floor((k * 1.7 + j * 12.7 + n * 5) % 50)], 2, C.ink); }
  if (off) for (let j = 0; j < 4; j++) { const v = us + (1.02 - us) * (j + 0.5) / 4, r = L * (0.022 + 0.028 * j) * Math.min(1, s * 1.5); swirl(g, X(v), -top(v) * L - r, r, k * 0.6 + j, C); }
  const P = (q) => [...q.map((v) => [X(v), -top(v) * L]), ...q.slice().reverse().map((v) => [X(v), top(v) * 0.42 * L])], f = mix(C.panel, C.struct, 0.6), Q = U.map((v) => v * v);
  poly(g, P(Q), f, C.ink, 1.7); if (ail) poly(g, P(Q.filter((v) => v > HG)), mix(C.panel, C.ctrl, 0.65), C.ctrl, 1.7); g.restore();
}
export default {
  id: "stall_spread", kind: "diagram", dur: 26,
  labels: { "جناح مستطيل": "Rectangular wing", "جناح بيضوي": "Elliptical wing", "جناح يضيق كثيراً": "Strongly tapered wing", "الجناح نفسه مع الالتواء": "The same wing with washout", "الجذر": "Root", "الطرف": "Tip", "الجنيح": "Aileron", "انهيار": "Stall", "الالتواء": "Washout", "الحرجة": "Critical", "زاوية الهجوم": "Angle of attack" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, [A, B] = split(W, H, wide ? 0.56 : 0.53), AR = wide ? 2.8 : 3.75, z = z1(W, H), T = tags(g, W, H, C, env), k = p * 150, a = up(p), w = seg(p, 0.63, 0.71), m = seg(p, 0.6, 0.66);
    // ---- the wing from above
    const SP = Math.min(A[2] - 58 * z, (A[3] - 60 * z) / 1.56 * AR), mc = SP / AR, x0 = (A[2] - SP) / 2 + 8 * z, y0 = 34 * z + Math.max(0, (A[3] - 60 * z - mc * 1.56) / 2), bx = x0 - 17 * z, F = (u, v) => { const [l, c] = shape(p, u); return [x0 + u * SP, y0 + (l + c * v) * mc]; }, strip = (q, f, h, c, e, n) => poly(g, [...q.map((u) => F(u, f(u))), ...q.slice().reverse().map((u) => F(u, h(u)))], c, e, n), one = () => 1, hng = () => HG;
    poly(g, [[bx - 17 * z, 0], [bx + 6 * z, 0], [bx + 17 * z, 22 * z], [bx + 17 * z, A[3] - 4], [bx - 17 * z, A[3] - 4]], mix(C.panel, C.struct, 0.3), mix(C.panel, C.ink, 0.45));
    strip(U, () => 0, one, mix(C.panel, C.struct, 0.55), C.ink, 2); const dead = lost(p, 0.76) > 0.2, fr = (u) => 1 - lost(p, u), R = U.filter((u) => fr(u) < 0.996);
    strip(U.filter((u) => u > 0.54 && u < 0.96), hng, one, mix(C.panel, C.ctrl, dead ? 0.2 : 0.65), dead ? C.muted : C.ctrl, 1.7); if (R.length > 1) { strip(R, fr, one, alpha(C.power, 0.3)); line(g, R.map((u) => F(u, fr(u))), C.power, 2.4); }
    for (let i = 0; i < 12; i++) { const u = 0.045 + i * 0.081, s = lost(p, u), x = F(u, 0)[0], y1 = F(u, 0)[1] - 13 * z, y2 = F(u, 1 - s)[1] + (s > 0.02 ? 0 : 13 * z); line(g, [[x, y1], [x, y2]], alpha(C.sys, 0.75), 1.6); for (const j of [0, 0.5]) disc(g, x, y1 + (k * 1.3 + u * 170 + j * (y2 - y1)) % (y2 - y1), 2, C.ink); for (let v = 0.12; v < s; v += 0.2) if (i < 11) swirl(g, ...F(u + 0.04, 1 - v + 0.04), 4.4 * z, k * 0.35 + i + v * 9, C); }
    const cc = [[0.1, "الجذر"], [0.86, "الطرف"]]; for (const [u] of cc) line(g, [F(u, -0.08), F(u, 1.1)], C.accent, 2.2, { dash: [6, 4] });
    head(g, env.t(w > 0.5 ? "الجناح نفسه مع الالتواء" : p > 0.415 ? "جناح يضيق كثيراً" : p > 0.22 ? "جناح بيضوي" : "جناح مستطيل"), A[2], C, { s: T.fs + 2, y: Math.max(14, 14 * z) });
    const lb = T("الجنيح", ...F(0.72, 1), { at: "b", d: 7 * z, c: dead ? C.muted : C.ctrl }); if (a > 0.75) (dead ? cross : tick)(g, lb[0] - 11 * z, lb[1] + lb[3] / 2, 8 * z, C);
    // ---- the two cuts: one angle for both, until the tip is twisted
    const dg = 3 + 14 * a + 7 * m * (1 - a), h9 = 9 * z, Y0 = H - h9 - 24; line(g, wide ? [[B[0], 10], [B[0], H - 10]] : [[10, B[1]], [W - 10, B[1]]], C.line, 1.2);
    fade(g, 1 - m, () => { const x = B[0] + B[2] * 0.27; bar(g, x, Y0, B[2] * 0.46, h9, dg / 20, C); if (m < 0.4) T("زاوية الهجوم", x + B[2] * 0.23, Y0 + h9, { at: "b", d: 3, c: C.accent }); });
    cc.forEach(([u, nm], i) => { const b = wide ? [B[0] + 4, i * H * 0.46, B[2] - 4, H * (0.46 + i * 0.08 * m)] : [i * W / 2, B[1] + 2, W / 2, B[3] - 2], L = Math.min(b[2] * (wide ? 0.6 : 0.68), b[3] * (wide ? 1.15 : 0.95)), x = b[0] + b[2] * 0.43, y = b[1] + b[3] * (wide ? 0.55 : 0.53), d = dg - i * TW * w, s = lost(p, u) / 0.82;
      cut(g, x, y, L, d, s, k * 0.25, C, b, i); T.keep([x - L * 0.42, y - L * 0.2, L, L * 0.4]); if (i) line(g, wide ? [[b[0] + 8, b[1]], [W - 8, b[1]]] : [[b[0], b[1] + 8], [b[0], Y0 - 8]], C.line, 1.2);
      T(nm, b[0] + (wide ? 34 * z : b[2] / 2), b[1] + 4, { at: "b", d: 3, c: C.accent, w: 700 }); if (s > 0.35) T("انهيار", x + L * 0.42, y - L * 0.26, { at: "tr", d: 4, c: C.power });
      if (i && w > 0.05 && p < 0.78) { const q = (e, r) => [x - Math.cos(e * D2R) * r, y - Math.sin(e * D2R) * r]; line(g, [q(dg, L * 0.6), q(dg, -L * 0.62)], C.muted, 1.6, { dash: [5, 4] }); line(g, [q(d, L * 0.6), q(d, -L * 0.62)], C.accent, 2); if (w > 0.9) T("الالتواء", ...q(d, L * 0.5), { at: "bt", d: 20 * z, c: C.accent }); }
      fade(g, m, () => { const bw = b[2] * (wide ? 0.46 : 0.62), X0 = b[0] + (b[2] - bw) / 2, Y = b[1] + b[3] - h9 - 24; bar(g, X0, Y, bw, h9, d / 20, C, { c: d > CRIT * 20 ? C.power : C.hyd, red: CRIT }); if (m > 0.6) { T("زاوية الهجوم", X0 + bw / 2, Y + h9, { at: "b", d: 3, c: C.muted, s: 11.5 }); T("الحرجة", X0 + bw * CRIT, Y, { at: "t", d: 4, c: C.power, s: 11.5 }); } }); });
  },
};
