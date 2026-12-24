// E109: the air chamber of the nose strut as molecules that hit its walls. Half the space: twice the hits (the rectangle under the curve keeps its area). Then the same space in the sun: faster molecules, and a straight line that starts at absolute zero.
import { seg, lerp, alpha, mix, split, z1, tags, fade, disc, box, line, arrow, dial, wheel, axes, sun } from "../draw.js";
const tri = (x) => { x = ((x % 2) + 2) % 2; return x < 1 ? x : 2 - x; };
const vol = (p) => 1 - 0.5 * (seg(p, 0.2, 0.4) - seg(p, 0.46, 0.51));
export default {
  id: "gas_knocks", kind: "diagram", dur: 24,
  labels: { "هواء": "Air", "زيت": "Oil", "الضغط المطلق": "Absolute pressure", "الحجم": "Volume", "الحرارة المطلقة": "Absolute temperature", "نصف الحجم": "Half the volume", "حرارة ثابتة": "Constant temperature", "حجم ثابت": "Constant volume" },
  facts: ["temp.abs_zero_c"],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.54), z = z1(W, H), T = tags(g, W, H, C, env), V = vol(p), t = 1 + 0.4 * seg(p, 0.56, 0.73), P = t / V, warm = (t - 1) / 0.4, law = p < 0.51;
    // the strut: cylinder, air, oil, piston, wheel; the lengths are ours, not the aircraft's
    const cw = Math.min(A[2] * 0.3, A[3] * 0.42), cx = A[0] + A[2] * 0.38, x0 = cx - cw / 2, y0 = A[1] + A[3] * 0.05, h1 = A[3] * 0.46, oh = A[3] * 0.09, yb = y0 + h1 * V, r = A[3] * 0.1, wy = yb + oh + A[3] * 0.05 + r * 1.6, metal = mix(C.panel, C.struct, 0.62), wall = 7 * z;
    box(g, cx - cw * 0.26, yb + oh, cw * 0.52, wy - yb - oh, 2, mix(C.struct, C.ink, 0.4), C.bg, 1); box(g, x0, yb + oh, cw, A[3] * 0.035, 1, mix(C.struct, C.ink, 0.5), C.ink, 1.2); box(g, x0, yb, cw, oh, 0, alpha(C.hyd, 0.65)); box(g, x0, y0, cw, yb - y0, 0, alpha(mix(C.sys, C.accent, warm), 0.1 + 0.13 * (P - 1)));
    for (const x of [x0 - wall, x0 + cw]) box(g, x, y0 - wall, wall, h1 + oh + wall + A[3] * 0.05, 1, metal, C.ink, 1.2); box(g, x0 - wall, y0 - wall, cw + 2 * wall, wall, 1, metal, C.ink, 1.2); wheel(g, cx, wy, r, 0, C); line(g, [[cx - cw, wy + r], [cx + cw, wy + r]], C.muted, 3);
    // the same twenty molecules all the time; speed follows the root of the temperature
    let up = 0; for (let k = 0; k < 60; k++) up += p * 0.4 / vol(p * k / 60);
    const boost = 5.2 * Math.max(0, p - 0.56) * warm, ph = p * 24 + boost, m = 2.9 * z + 0.6, hy = yb - y0; for (let i = 0; i < 20; i++) { const a = 0.55 + ((i * 0.618) % 1) * 0.75, b = 0.5 + ((i * 0.382 + 0.2) % 1) * 0.8, X = tri(i * 0.37 + ph * a), Y = tri(i * 0.71 + (up + boost) * b), x = x0 + m + X * (cw - 2 * m), y = y0 + m + Y * (hy - 2 * m), c = mix(C.ink, C.accent, warm);
      disc(g, x, y, m, c); const q = 0.06; if (X < q || X > 1 - q) line(g, [[X < q ? x0 - 1 : x0 + cw + 1, y - 7 * z], [X < q ? x0 - 1 : x0 + cw + 1, y + 7 * z]], C.accent, 3.6 * z); if (Y < q) line(g, [[x - 7 * z, y0 - 1], [x + 7 * z, y0 - 1]], C.accent, 3.6 * z); }
    const push = seg(p, 0.2, 0.26) * (1 - seg(p, 0.46, 0.5)); if (push > 0.05) fade(g, push, () => arrow(g, cx - cw * 0.78, wy + r - 2, cx - cw * 0.78, wy - r * 0.7, C.accent, 5 * z, 13 * z)); const sn = seg(p, 0.53, 0.58); if (sn > 0) fade(g, sn, () => sun(g, (A[0] + x0 - wall) / 2, A[1] + A[3] * 0.16, (x0 - wall - A[0]) / 4.6, C));
    T.keep([x0 - wall, y0 - wall, cw + 2 * wall, wy + r - y0]); if (p < 0.5) { T("زيت", x0 - wall, yb + oh / 2, { at: "l", d: 7, c: C.hyd }); T("هواء", x0 - wall, y0 + hy * 0.4, { at: "l", d: 7, c: C.ink }); }
    const dr = Math.min(A[2] * 0.15, A[3] * 0.25), gx = A[0] + A[2] * 0.79, gy = A[1] + A[3] * 0.36; line(g, [[x0 + cw + wall, y0 + 8 * z], [gx, y0 + 8 * z], [gx, gy - dr]], C.muted, 3.5 * z); dial(g, gx, gy, dr, P / 3, C, { c: C.accent }); T("الضغط المطلق", gx, gy + dr, { at: "b", d: 5, c: C.accent, mw: A[2] * 0.4 });
    // the law as a picture
    const wide = B[0] > 0, b = [B[0] + 14 * z, B[1] + B[3] * (wide ? 0.16 : 0.1), B[2] - 34 * z, B[3] * (wide ? 0.66 : 0.72)], Q = axes(g, b, C, {}), base = b[1] + b[3];
    fade(g, law ? 1 - seg(p, 0.485, 0.51) : 0, () => {
      const X = (v) => Q.X(v / 1.35), Y = (q) => Q.Y(q / 2.6), pts = []; for (let v = 0.4; v <= 1.32; v += 0.02) pts.push([X(v), Y(1 / v)]);
      box(g, X(0), Y(P), X(V) - X(0), base - Y(P), 0, alpha(C.accent, 0.28), C.accent, 1.5); line(g, pts, C.ink, 2.6); disc(g, X(V), Y(P), 6 * z, C.accent, C.bg, 1.5);
      T("الحجم", X(1.33), base, { at: "bl", d: 6, c: C.ink }); if (V < 0.52) T("نصف الحجم", X(0.5), base, { at: "b", d: 6, c: C.accent, mw: b[2] * 0.4 }); T("حرارة ثابتة", X(1.3), Y(2.2), { at: "l", d: 0, c: C.muted, mw: b[2] * 0.6 });
    });
    fade(g, seg(p, 0.51, 0.55), () => {
      const X = (v) => Q.X(v / 1.6), Y = (q) => Q.Y(q / 1.75), back = seg(p, 0.78, 0.92), k = lerp(1, 0, back); line(g, [[X(1), Y(1)], [X(t), Y(t)]], C.accent, 4); g.setLineDash([7, 6]); if (back > 0) line(g, [[X(1), Y(1)], [X(k), Y(k)]], C.accent, 3); g.setLineDash([]);
      disc(g, X(1), Y(1), 4 * z, C.ink); disc(g, X(t), Y(t), 6 * z, C.accent, C.bg, 1.5); T("الحرارة المطلقة", X(1.58), base, { at: "bl", d: 6, c: C.ink, mw: b[2] * 0.5 }); T("حجم ثابت", X(0.08), Y(1.5), { at: "r", d: 0, c: C.muted, mw: b[2] * 0.5 });
      if (back > 0.96) { disc(g, X(0), Y(0), 6 * z, C.accent, C.bg, 1.5); T(env.fact("temp.abs_zero_c"), X(0), base, { raw: true, at: "br", d: 6, c: C.accent }); }
    });
  },
};
