// P218: one runway like a plank that can tilt. Level and paved first; then grass, seen through a lens at the wheel; then uphill, where a share of the weight pulls back along the strip; then downhill, where
// the same share pushes ahead. At the end a landing downhill, the share against the brakes, and the stop is beyond the grey flag of the level strip. A flag marks where the wheels leave the ground; the flag of the level paved strip stays for comparison.
// The tilt is drawn far steeper than a real runway, the lengths are only drawn.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, side, ground, line, arrow, poly, disc, sky, lens, wheel, at, D2R } from "../draw.js";
const TILT = 13, L = [0.44, 0.53, 0.6, 0.34], RUN = [[0.02, 0.12], [0.23, 0.35], [0.45, 0.55], [0.66, 0.73]];
export default {
  id: "tilting_strip", kind: "diagram", dur: 24,
  labels: { "الدفع": "Thrust", "الوزن": "Weight", "جزء من الوزن": "Share of the weight", "تترك الأرض": "Wheels leave", "معبّد ومستوٍ": "Paved, level", "عشب": "Grass", "صاعد": "Uphill", "نازل": "Downhill", "الفرامل": "Brakes", "هنا تقف": "Stops here" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), hw = Math.min(W * 0.47, H * 0.95), cx = W / 2, cy = H * 0.67, len = Math.min(W * 0.21, H * 0.3), gr = seg(p, 0.16, 0.21) * (1 - seg(p, 0.37, 0.41)), a = TILT * (seg(p, 0.38, 0.44) - 2 * seg(p, 0.58, 0.64)), A = a * D2R, S = (x, y) => [cx + x * Math.cos(A) - y * Math.sin(A), cy + x * Math.sin(A) + y * Math.cos(A)];
    const n = p < 0.17 ? 0 : p < 0.38 ? 1 : p < 0.59 ? 2 : p < 0.77 ? 3 : 4, X = (u) => hw * (0.86 - 1.74 * u), u = n < 4 ? segLin(p, ...RUN[n]) : 0, t = segLin(p, 0.8, 0.95), s = n < 4 ? L[n] * u * u : 0.12 + 0.62 * (1 - (1 - t) ** 2), x = X(s), y = -ground(len), up = n < 4 ? seg(u, 0.92, 1) : 0, col = mix(mix(C.panel, C.struct, 0.6), mix(C.bg, C.hyd, 0.6), gr);
    sky(g, 0, 0, W, H, C, { top: 0.05, low: 0.16 });
    // the strip and what stands on it, in its own tilted frame
    at(cx, cy, A, () => {
      poly(g, [[-hw, 0], [hw, 0], [hw * 0.93, 26 * z], [-hw * 0.93, 26 * z]], mix(C.bg, C.hyd, 0.2)); g.fillStyle = col; g.fillRect(-hw, 0, 2 * hw, 7 * z); if (gr > 0.05) for (let i = 0; i < 64; i++) { const q = -hw + (i + 0.5) / 64 * 2 * hw; line(g, [[q, 2], [q + (i % 3 - 1) * 2.6, -(3 + i % 4) * z * gr]], alpha(C.hyd, gr), 1.4); }
      const flag = (v, c, k, h) => { if (k <= 0) return; const q = X(v); g.globalAlpha = k; line(g, [[q, 7 * z], [q, -h]], c, 2.4 * z); poly(g, [[q, -h], [q - 15 * z, -h + 6 * z], [q, -h + 12 * z]], c); g.globalAlpha = 1; };
      if (n < 4) { flag(L[0], n ? C.muted : C.accent, n ? 0.85 : seg(u, 0.92, 1), len * (n ? 0.52 : 0.72)); if (n) flag(L[n], C.accent, seg(u, 0.92, 1), len * 0.72); } else { flag(0.54, C.muted, 0.85 * seg(p, 0.775, 0.8), len * 0.52); flag(0.74, C.accent, seg(t, 0.95, 1), len * 0.72); }
      side(g, x, y, len, (n < 4 ? 5 * up : 0), C, { prop: n < 4, hi: n === 4 ? { main_wheel_tire: C.caution } : {} });
      if (n < 4) arrow(g, x - len * 0.42, y, x - len * 0.42 - 30 * z, y, C.hyd, 4 * z, 11 * z); else arrow(g, x + len * 0.02, 13 * z, x + len * 0.02 + 32 * z, 13 * z, C.caution, 5 * z, 12 * z);
      const sh = Math.sin(A) * 170 * z; if (Math.abs(sh) > 9) arrow(g, x, y - len * 0.27, x + sh, y - len * 0.27, C.sys, 6 * z, 13 * z);
    }, g);
    // through the lens: the wheel on the paved strip, sunk in the grass with a wedge pushed ahead of it, then on the slope with the weight and the share of it that works along the strip
    const R = Math.min(H * 0.17, W * 0.19), lx = W * 0.27, ly = R + 12 * z, slope = n > 1, lk = Math.abs(1 - 2 * seg(p, 0.365, 0.4)); g.globalAlpha = lk; const V = R * 0.78, sl = Math.sin(A) * V * 2.1;
    lens(g, lx, ly, R, C, () => { g.fillStyle = mix(C.bg, C.ctrl, 0.2); g.fillRect(lx - R, ly - R, 2 * R, 2 * R);
      if (!slope) { const r = R * 0.62, k = 0.2 * r * gr, gy = ly + R * 0.55; wheel(g, lx, gy - r + k, r, -s * 60, C); g.fillStyle = col; g.fillRect(lx - R, gy + k, 2 * R, R); if (gr > 0.05) { poly(g, [[lx - R, gy], [lx - r * 0.95, gy - r * 0.3 * gr], [lx - r * 0.55, gy + k], [lx - R, gy + k]], mix(C.bg, C.hyd, 0.75)); poly(g, [[lx + r * 0.7, gy + k], [lx + r * 1.05, gy], [lx + R, gy], [lx + R, gy + k]], col); for (let i = 0; i < 9; i++) line(g, [[lx - R + i * R * 0.09, gy], [lx - R + i * R * 0.09 + (i % 3 - 1) * 3, gy - r * 0.32 * gr]], alpha(C.hyd, gr), 2); } }
      else at(lx, ly - R * 0.12, A, () => { const r = R * 0.4; g.fillStyle = col; g.fillRect(-2 * R, r, 4 * R, 2 * R); wheel(g, 0, 0, r, -s * 60, C); line(g, [[sl, 0], [Math.sin(A) * V, Math.cos(A) * V]], alpha(C.sys, 0.7), 1.3, { dash: [3, 3] }); arrow(g, 0, 0, Math.sin(A) * V, Math.cos(A) * V, C.ink, 4 * z, 11 * z); if (Math.abs(sl) > 6) arrow(g, 0, 0, sl, 0, C.sys, 6 * z, 13 * z); }, g); });
    line(g, [[lx + R * 0.4, ly + R * 0.95], S(x + len * 0.02, 2)], alpha(C.ink, 0.35), 1.2, { dash: [3, 4] }); g.globalAlpha = 1; if (gr > 0.6) T("عشب", lx + R, ly - 4 * z, { at: "r", d: 8, c: C.hyd, w: 700 });
    // the names
    T.keep([lx + R * 0.7, ly + R * 0.7, R * 0.62, R * 0.62]); const o = { w: 700 }, foot = n === 0 ? "معبّد ومستوٍ" : n === 2 && p > 0.43 ? "صاعد" : n > 2 && p > 0.63 ? "نازل" : ""; if (foot) T(foot, W / 2, H - Math.max(17, 13 * z), { at: "c", c: n ? C.ink : C.muted, ...o });
    if (slope && lk > 0.9) { T("الوزن", lx + R, ly + R * 0.3, { at: "r", d: 8, c: C.ink }); if (Math.abs(sl) > 6) T("جزء من الوزن", lx + R, ly - R * 0.5, { at: "r", d: 8, c: C.sys, ...o }); }
    if (n < 4 && u > 0.95) { T("تترك الأرض", ...S(X(L[n]), -len * 0.72), { at: "tr", d: 6, c: C.accent, ...o }); if (n) T("معبّد ومستوٍ", ...S(X(L[0]), 20 * z), { at: "b", d: 4, c: C.muted }); } if (n < 2) T("الدفع", ...S(x - len * 0.42 - 34 * z, y), { at: "lt", d: 3, c: C.hyd });
    if (n === 4 && t > 0.05) { T("الفرامل", ...S(x + len * 0.02 + 18 * z, 20 * z), { at: "b", d: 7, c: C.caution, ...o }); if (t > 0.97) { T("هنا تقف", ...S(X(0.74), -len * 0.72 + 6 * z), { at: "l", d: 19 * z, c: C.accent, ...o }); T("معبّد ومستوٍ", ...S(X(0.54), -len * 0.52 + 6 * z), { at: "r", d: 7, c: C.muted }); } }
  },
};
