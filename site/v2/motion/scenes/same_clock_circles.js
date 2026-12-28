// P293: from above, two 172s turn about the same centre at the standard rate, the outer one at twice the speed. One spoke from the centre passes through both all the time: the same degrees in the same seconds, whatever
// the speed; the second hand goes round twice and both circles close together. What differs is the size of the circle and the bank (true angles, tan bank = speed x rate / g, for the approach and the cruise of a 172S).
// Then the fast one is given the bank of the slow one: half the rate, and a quarter of a turn where the other has made a half.
import { seg, segLin, lerp, alpha, mix, split, z1, tags, top, rear, line, disc, box, label, fade, D2R } from "../draw.js";
const LOW = 9.7, HIGH = 18.9, A = 0.1, B = 0.5, D = 0.62, E = 0.81;
export default {
  id: "same_clock_circles", kind: "flight", dur: 26,
  labels: { "بطيئة": "Slow", "سريعة": "Fast", "المعدل القياسي": "Standard rate", "نصف المعدل": "Half the rate", "ميلان البطيئة": "The slow one's bank", "هنا يجب أن تكون": "Where it should be" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [M, N] = split(W, H, 0.67), wide = N[0] > 0, z = z1(W, H), T = tags(g, W, H, C, env), r = Math.min(M[2] / 7.1, (M[3] - 8) / 5), ox = M[0] + M[2] / 2 - r, oy = M[1] + (M[3] - 4 * r) / 2, Y = [oy + 2 * r, oy + 2 * r], col = [C.sys, C.accent], L = r * 0.6;
    const second = p > 0.56, a1 = 360 * segLin(p, A, B), a2 = 180 * segLin(p, D, E), late = seg(p, 0.56, D);
    g.save(); g.beginPath(); g.roundRect(M[0] + 4, M[1] + 4, M[2] - 8, M[3] - 6, 8); g.clip(); g.fillStyle = mix(C.bg, C.hyd, 0.13); g.fillRect(...M);
    for (let i = 0; i < 14; i++) { g.fillStyle = alpha(i % 3 ? C.hyd : C.muted, 0.1); g.fillRect(M[0] + M[2] * ((i * 0.37) % 0.94), M[1] + M[3] * ((i * 0.61) % 0.9), r * (0.7 + (i % 3) * 0.3), r * 0.6); }
    // the two circles about one centre, and the way already flown
    const cy = Y[0], P = (R, a, y0 = cy) => [ox + R * Math.sin(a * D2R), y0 - R * Math.cos(a * D2R)], arc = (R, a, y0, n = 60) => Array.from({ length: n + 1 }, (_, i) => P(R, a * i / n, y0));
    for (const i of [0, 1]) line(g, arc(r * (i + 1), 360, cy), alpha(C.ink, 0.22), 1.3, { dash: [4, 5] });
    const pos = [0, 1].map((i) => { const R = r * (i + 1), wrong = i && second; if (p < A) return [ox - (A - p) / A * r * (i + 1), cy - R, 90]; if (!second) { line(g, arc(R, a1, cy), alpha(col[i], 0.9), 2.8 * z); return [...P(R, a1), 90 + a1]; }
      if (wrong) { const q = P(4 * r, a2 / 2, oy + 4 * r); line(g, arc(4 * r, a2 / 2, oy + 4 * r), C.power, 2.8 * z); return [...q, 90 + a2 / 2]; } line(g, arc(R, a2, cy), col[i], 2.8 * z); return [...P(R, a2), 90 + a2]; });
    const sp = second ? a2 : a1; if (p >= A) { line(g, [[ox, cy], P(2 * r, sp)], alpha(C.ink, 0.75), 1.8); disc(g, ox, cy, 4 * z, C.ink); }
    if (!second) for (const q of [90, 180, 270]) if (a1 > q) for (const i of [0, 1]) disc(g, ...P(r * (i + 1), q), 3.6 * z, col[i], C.bg, 1.2);
    if (second && a2 > 20) fade(g, 0.4, () => top(g, ...P(2 * r, a2), L, 90 + a2, C));
    pos.forEach((q) => top(g, q[0], q[1], L, q[2], C)); if (p > 0.84) T("هنا يجب أن تكون", ...P(2 * r, 180), { at: "r", d: L * 0.75, c: C.ink });
    // the clock: the second hand, and a lamp for every time that it has been round
    const kx = ox + 3.78 * r, ky = oy + 0.32 * r, kr = r * 0.62, t = second ? a2 / 180 : a1 / 180; disc(g, kx, ky, kr, C.panel, C.muted, 2); for (let i = 0; i < 12; i++) { const s = Math.sin(i * 30 * D2R), c = Math.cos(i * 30 * D2R); line(g, [[kx + s * kr * 0.8, ky - c * kr * 0.8], [kx + s * kr * 0.92, ky - c * kr * 0.92]], C.muted, i % 3 ? 1 : 2); }
    const h = (t % 1) * 2 * Math.PI, full = t > 0 && t % 1 === 0; line(g, [[kx - Math.sin(h) * kr * 0.18, ky + Math.cos(h) * kr * 0.18], [kx + Math.sin(h) * kr * 0.74, ky - Math.cos(h) * kr * 0.74]], C.ink, 2.4 * z); disc(g, kx, ky, 3 * z, C.ink); for (const i of [0, 1]) disc(g, kx - kr - 9 * z, ky - 7 * z + i * 14 * z, 4.4 * z, t >= i + 1 ? C.hyd : C.panel, C.muted, 1.4);
    g.restore();
    // the two from behind, with the bank and the rate line of the display: it stretches to the mark
    [0, 1].forEach((i) => {
      const w = wide ? N[2] : N[2] / 2, hh = wide ? N[3] / 2 : N[3], x = N[0] + (wide ? 0 : i * w) + w / 2, y = N[1] + (wide ? i * hh : 0), roll = seg(p, A - 0.03, A + 0.03), low = i && second, bank = (i ? lerp(HIGH, LOW, late) : LOW) * roll, S = Math.min(w * 0.62, hh * 1.05), ry = y + hh * (wide ? 0.45 : 0.4), m = Math.min(w * 0.32, 66 * z), by = y + hh * (wide ? 0.76 : 0.7), k = roll * (i ? lerp(1, 0.5, late) : 1), c = low ? C.power : col[i];
      label(g, env.t(i ? "سريعة" : "بطيئة"), x, y + 13 * z, { s: T.fs, w: 700, c: col[i] }); line(g, [[x - S * 0.56, ry], [x + S * 0.56, ry]], alpha(C.ink, 0.45), 1.3, { dash: [5, 5] });
      g.beginPath(); g.moveTo(x, ry); g.arc(x, ry, S * 0.54, 0, bank * D2R); g.closePath(); g.fillStyle = alpha(c, 0.5); g.fill(); rear(g, x, ry, S, bank, C);
      line(g, [[x - m, by], [x + m, by]], C.line, 2); for (const q of [-1, -0.5, 0, 0.5, 1]) line(g, [[x + q * m, by - (q % 1 ? 4 : 7) * z], [x + q * m, by + (q % 1 ? 4 : 7) * z]], q ? C.ink : C.muted, q % 1 ? 1.4 : 2.4); line(g, [[x, by], [x + m * k, by]], c, 5 * z);
      if (!i && p < 0.5 && p > 0.02) T("المعدل القياسي", x + m, by + 7 * z, { at: "b", d: 2, c: C.ink }); if (low && p > 0.6) T(p < 0.8 ? "ميلان البطيئة" : "نصف المعدل", x + (p < 0.8 ? 0 : m * 0.5), by + 7 * z, { at: "b", d: 2, c });
    });
  },
};
