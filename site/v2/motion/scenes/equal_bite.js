// E214: stations and blade angle. The real propeller from ahead with a ruler that starts at the middle of its hub; then one turn seen from above and a little ahead (the nose is up, the blade on the left rises over the top): three stations climb by the same pitch on circles
// of different length; the circles are cut and laid out straight, so each path is a ramp of the same height whose slope is the blade angle; one angle for all would part them; the pitch is taken at three quarters. Unit: the radius.
import { cl, seg, segLin, lerp, alpha, mix, tags, fade, line, poly, disc, arrow, z1, PI2 } from "../draw.js";
const { sin, cos, atan, tan } = Math, S = [0.3, 0.75, 1], NM = ["قرب المحور", "ثلاثة أرباع", "الطرف"], B = 1.58, FOV = 24, K3 = 1.12;   // B: the pitch, the way forward in one turn
const beta = (r) => atan(B / (PI2 * Math.max(r, 0.16)));
export default {
  id: "equal_bite", kind: "model", dur: 28, three: "aircraft",
  labels: { "وسط المحور": "Middle of the hub", "قرب المحور": "Near the hub", "ثلاثة أرباع": "Three quarters", "الطرف": "Tip", "خطوة واحدة": "Same pitch", "لفة واحدة": "One turn", "زاوية واحدة": "One angle", "الزاوية هنا": "The angle here", "الخطوة": "Pitch" },
  facts: [],
  view() { return { only: ["propeller", "propeller_tip"], ghost: ["spinner"], cam: { fit: ["propeller"], dir: [1, 0, 0], k: K3, fov: FOV } }; },
  over(g, W, H, p, C, env) {
    const T = tags(g, W, H, C, env), z = z1(W, H), col = [C.ctrl, C.accent, C.hyd], f = seg(p, 0.15, 0.19), ink = C.ink;
    // the ruler on the real blade: pixels in a metre from the way the camera is set; the blade on the right lies 20 degrees below level
    if (f < 1) fade(g, 1 - f, () => {
      const h = tan(FOV * Math.PI / 360), D = Math.max(0.35 / h, 0.85 / h / (W / H), 0.773 / h / Math.max(1, W / H)) * K3 + 0.045, m = H / 2 / (D * h) * 0.965, a = 20 * Math.PI / 180, o = 46 * z, x0 = W / 2, y0 = H / 2, P = (r, d) => [x0 + cos(a) * r * m - sin(a) * d, y0 + sin(a) * r * m + cos(a) * d], on = segLin(p, 0.015, 0.09);
      line(g, [P(0, 0), P(0, o + 6 * z)], ink, 1.6); line(g, [P(0, o), P(on, o)], ink, 2.4 * z); for (let i = 0; i * 0.158 <= on; i++) line(g, [P(i * 0.158, o - 5 * z), P(i * 0.158, o + 5 * z)], ink, 1.8 * z); disc(g, x0, y0, 5 * z, C.bg, ink, 2.4);
      S.forEach((r, i) => { if (on < r) return; line(g, [P(r, -15 * z), P(r, o + 8 * z)], col[i], 3 * z); }); T("وسط المحور", ...P(0, o + 8 * z), { at: "bl", d: 5 * z, c: ink });
      if (on > 0.99) S.forEach((r, i) => { const q = P(r, i === 1 ? o + 10 * z : -17 * z); T(NM[i], ...q, { at: i === 1 ? "b" : "t", d: 4 * z, c: col[i], w: 700 }); });
    });
    if (f <= 0) return; g.fillStyle = alpha(C.bg, f); g.fillRect(0, 0, W, H);
    const u = seg(p, 0.45, 0.57), q = segLin(p, 0.21, 0.38), one = seg(p, 0.76, 0.81) - seg(p, 0.875, 0.91), last = seg(p, 0.91, 0.94), R1 = Math.min(W * 0.34, (H - 34) / 2.3), R2 = Math.min((W - 78) / PI2, (H - 84) / 2.6), R = lerp(R1, R2, u), xc = -(W / 2 - 34) / R2, yb = lerp(H - 14 - 0.34 * R1, H - 38 * Math.max(z, 0.9), u), k = 0.34 * (1 - u), A = lerp(0.94, 1, u);
    const f0 = lerp(-Math.PI / 2, 0, u), at = (r, t, h) => { const s = r * t * PI2, kp = (1 - u) / r, a = f0 + kp * s, x = kp > 1e-4 ? (sin(a) - sin(f0)) / kp : s * cos(f0), n = kp > 1e-4 ? (cos(a) - cos(f0)) / kp : 0; return [W / 2 + (lerp(-r, xc, u) + x) * R, yb + n * k * R - h * A * R]; }, top = (r) => lerp(B, B * r / 0.75, one);
    const run = (r, t, h) => { const l = []; for (let i = 0; i <= 60; i++) l.push(at(r, t * i / 60, h * i / 60)); return l; };
    fade(g, f, () => {
      // the axis and the pitch
      if (u < 1) fade(g, 1 - u, () => { line(g, [[W / 2, yb], [W / 2, yb - B * A * R]], C.muted, 1.4, { dash: [5, 6] }); });
      const hx = lerp(W / 2 + R1 * 1.2, 15, u), hy = yb - B * A * R; if (q >= 1) { arrow(g, hx, yb, hx, hy, ink, 2.4 * z, 9 * z); if (u === 1 || u === 0) line(g, [[u ? 15 : W / 2 - R, hy], [u ? 30 + PI2 * R : hx, hy]], alpha(ink, 0.6), 1.3, { dash: [6, 5] }); }
      // each station: its circle, its path, its ramp
      [2, 1, 0].forEach((i) => { const r = S[i]; fade(g, i === 1 ? 1 : 1 - 0.75 * last, () => {
        line(g, run(r, 1, 0), alpha(col[i], 0.55), 1.8 * z, { dash: u < 1 ? [5, 5] : [] }); const h = top(r), l = run(r, q, h * q); if (q > 0) line(g, l, col[i], 3.6 * z);
        if (u > 0.98) { const a = at(r, 1, 0), b = at(r, 1, h), be = atan(h / (PI2 * r)), O = at(r, 0, 0), ra = [34, 62, 92][i] * z; line(g, [a, b], col[i], 2 * z, { dash: [4, 4] }); fade(g, segLin(p, 0.6, 0.64), () => { g.beginPath(); g.moveTo(...O); g.arc(O[0], O[1], ra, -be, 0); g.closePath(); g.fillStyle = alpha(col[i], i === 1 ? 0.42 : 0.3); g.fill(); g.strokeStyle = col[i]; g.lineWidth = 2; g.stroke(); });
          // the section rides up its ramp, its chord on the ramp, its cambered back towards the nose
          const v = lerp(0.12, [0.86, 0.66, 0.8][i], seg(p, 0.6, 0.71)), M = at(r, v, h * v), L = 17 * z, w = []; for (let n = 0; n <= 12; n++) { const s = 1 - 2 * (n / 12) ** 2, e = 0.6 * (n / 12) ** 0.9 * (1 - (n / 12) ** 2) ** 0.8; w.push([M[0] + (cos(be) * s - sin(be) * e) * L, M[1] - (sin(be) * s + cos(be) * e) * L]); } if (p > 0.59) poly(g, w, C.struct, ink, 1.4);
          if (last < 0.5) T(NM[i], a[0], yb + 5 * z, { at: "b", d: 4 * z, c: col[i], w: 700 });
          if (one > 0.6 && i !== 1) line(g, [b, at(r, 1, B)], ink, 5 * z); }
      }); });
      // the same blade from ahead over the ramps: its radius is as long as the longest base, so each station stands over the end of its own ramp
      const bf = segLin(p, 0.55, 0.58); fade(g, bf, () => { const L = PI2 * R2, x0 = 34, y = hy * 0.5, hc = Math.min(L * 0.1, hy * 0.2), a = [], b = []; for (let n = 0; n <= 24; n++) { const r = n / 24, c = hc * Math.min(1, (1.02 - r) * 9, 0.4 + r * 3) * cos(beta(r)); a.push([x0 + r * L, y - c]); b.unshift([x0 + r * L, y + c]); }
        S.forEach((r, i) => { if (last < 0.5) line(g, [[x0 + r * L, y], at(r, 1, top(r))], alpha(col[i], 0.55), 1.6, { dash: [3, 5] }); }); poly(g, [...a, ...b], mix(C.bg, C.struct, 0.7), ink, 1.4); disc(g, x0, y, 11 * z, C.panel, ink, 2); disc(g, x0, y, 3 * z, ink);
        S.forEach((r, i) => { if (last < 0.5 || i === 1) line(g, [[x0 + r * L, y - hc - 5 * z], [x0 + r * L, y + hc + 5 * z]], col[i], 3.6 * z); });
        if (last > 0.5) { const m = y + hc + 5 * z; line(g, [[x0, y], [x0, m]], ink, 1.6); arrow(g, x0 + L * 0.3, m, x0 + 0.75 * L, m, C.accent, 2.4 * z, 9 * z); arrow(g, x0 + L * 0.3, m, x0, m, C.accent, 2.4 * z, 9 * z); T(NM[1], x0 + 0.375 * L, m, { at: "b", d: 5 * z, c: C.accent, w: 700 }); T("وسط المحور", x0, y - 11 * z, { at: "t", d: 5 * z }); } });
      // the propeller itself, on its way round
      if (u < 0.5) fade(g, 1 - 2 * u, () => { const bl = (o, F) => { const a = [], b = [], Q = (r, s) => { const t = f0 + q * PI2 + o, c = 0.088 * Math.min(1, (1.02 - r) * 9, 0.4 + r * 3), e = beta(r); return [W / 2 + (r * sin(t) + s * c * cos(e) * cos(t)) * R, yb + (r * cos(t) - s * c * cos(e) * sin(t)) * k * R - (q * B + s * c * sin(e)) * A * R]; }; for (let n = 1; n <= 20; n++) { a.push(Q(n / 20, 1)); b.unshift(Q(n / 20, -1)); } poly(g, [...a, ...b], F, ink, 1.3); if (!o) S.forEach((r, i) => { line(g, [Q(r, 1.15), Q(r, -1.15)], col[i], 4 * z); disc(g, ...Q(r, 0), 4.5 * z, col[i], C.bg, 1.2); }); }; bl(Math.PI, mix(C.bg, C.struct, 0.45)); bl(0, C.struct); disc(g, W / 2, yb - q * B * A * R, 8 * z, C.panel, ink, 1.8); });
      if (u === 0 && q >= 1) T("خطوة واحدة", hx, hy, { at: "t", d: 7 * z, w: 700 }); if (u === 0 && q > 0 && q < 1) T("لفة واحدة", W / 2, 14 * z, { at: "c", c: C.muted });
      if (u === 1) { T(last > 0.5 ? "الخطوة" : "خطوة واحدة", 15, hy, { at: "t", d: 5 * z, w: 700 }); if (one > 0.6) T("زاوية واحدة", W * 0.42, 18 * z, { at: "c", w: 700 }); if (last > 0.6) { const O = at(1, 0, 0); T("الزاوية هنا", O[0] + 62 * z, O[1] - 11 * z, { at: "r", d: 8 * z, c: C.accent, w: 700 }); } }
    });
  },
};
