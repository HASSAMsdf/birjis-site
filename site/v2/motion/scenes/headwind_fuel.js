// P043: two flights with the same fuel plan and one clock, above in still air, below into a headwind (the airplanes go to the left, the wind blows to the right). The two fuel bars go down together, the
// distances do not: the endurance is the same, the range is not. Then the second flight goes on into its reserve, or lands early with the reserve whole. How much is only drawn.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, side, ground, sky, wind, line, arrow, box, disc, tower, hangar, tick, cross, PI2 } from "../draw.js";
const SEG = [0.3, 1, 0.5], ALL = 1.8, K = 0.72, DIV = 0.62, used = (t) => 0.3 * cl(t / 0.15, 0, 1) + Math.max(0, t - 0.15);
const tau = (p) => (p < 0.79 ? 0.75 * segLin(p, 0.19, 0.42) + 0.4 * segLin(p, 0.44, 0.56) + 0.435 * segLin(p, 0.6, 0.74) : 0.84 + 0.31 * segLin(p, 0.83, 0.98));
export default {
  id: "headwind_fuel", kind: "flight", dur: 24,
  labels: { "بلا ريح": "No wind", "ريح أمامية": "Headwind", "تشغيل وصعود": "Start and climb", "طيران مستوٍ": "Cruise", "الاحتياطي": "Reserve", "الوجهة": "Destination", "الزمن نفسه": "Same time", "مطار قريب": "Nearby airport" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), h = H / 2, bx = 10 * z, bw = W - 2 * bx, len = Math.min(W * 0.2, h * 0.46), x0 = W - len * 0.72, x1 = len * 0.72, X = (u) => lerp(x0, x1, u), again = p > 0.79, t = tau(p), SC = [C.struct, C.fuel, C.hyd], tags2 = [];
    for (const i of [0, 1]) {
      const y0 = i * h, gy = y0 + h * 0.67, by = y0 + h * 0.76, bh = h * 0.13, ti = Math.min(t, i ? (again ? 1 : 9) : 1.15), end = again && i ? DIV : 1, u = again && i ? lerp(0.5207, DIV, segLin(t, 0.84, 1)) : Math.min(1, Math.max(0, (ti - 0.03) / 1.12 * (i ? K : 1))), alt = Math.min(cl(u / 0.13, 0, 1), cl((end - u) / (again && i ? 0.09 : 0.13), 0, 1)), y = gy - ground(len) - alt * (h * 0.4 - ground(len) * 0.6);
      g.save(); g.beginPath(); g.rect(0, y0, W, h); g.clip(); sky(g, 0, y0, W, h, C, { top: 0.03, low: 0.15 }); if (i) wind(g, [0, y0, W, gy - y0], 0, p * 1500 * z, alpha(C.sys, 0.55), { n: 16, len: 20 });
      g.fillStyle = mix(C.bg, C.hyd, 0.16); g.fillRect(0, gy, W, h); g.fillStyle = mix(C.panel, C.struct, 0.6); for (const [a, w] of [[0, 0.2], [1, 0.2], ...(i ? [[DIV, 0.1]] : [])]) g.fillRect(X(a) - W * w / 2, gy, W * w, 4 * z);
      tower(g, 13 * z, gy, h * 0.25, C); if (i) hangar(g, X(DIV) - len * 0.15, gy, len * 0.66, len * 0.42, C); for (const a of [0.22, 0.47, 0.8]) { line(g, [[X(a), gy], [X(a), gy - h * 0.09]], C.muted, 2 * z); disc(g, X(a), gy - h * 0.09, 3 * z, u >= a ? C.accent : C.bg, C.muted, 1.3); }
      // the way flown so far, and the airplane
      if (u > 0) { line(g, [[X(0), gy + 2 * z], [X(u), gy + 2 * z]], C.accent, 4 * z, { cap: "butt" }); } side(g, X(u), y, len, u > 0.01 && u < 0.13 ? 6 : 0, C, { prop: p > 0.17 && (u < end - 0.001) });
      // the fuel: what is left stands at the right, the reserve last; the plan comes in part by part
      const left = ALL - used(ti), S = (v) => bx + bw - bw * v / ALL; let a = ALL; box(g, bx, by, bw, bh, 3, C.bg, C.muted, 1.3); SEG.forEach((s, j) => { const hi = a, lo = a - s; a = lo; const w = Math.min(hi, left) - lo, on = seg(p, 0.01 + j * 0.05, 0.04 + j * 0.05); if (w > 0.002 && on > 0) { g.fillStyle = alpha(SC[j], 0.85 * on); g.fillRect(S(lo + w), by + 1.5, bw * w / ALL, bh - 3); } });
      const eaten = 0.5 - left; if (eaten > 0.004) { g.fillStyle = alpha(C.power, 0.5); g.fillRect(S(0.5), by + 1.5, bw * eaten / ALL, bh - 3); } line(g, [[S(0.5), by - 3 * z], [S(0.5), by + bh + 3 * z]], C.ink, 2); g.restore();
      T.keep([bx, by, bw, bh]); T.keep([X(u) - len * 0.4, y - len * 0.2, len, len * 0.4]);
      tags2.push(() => { if (p > 0.19) T(i ? "ريح أمامية" : "بلا ريح", W / 2, y0 + 13 * z, { at: "c", c: i ? C.sys : C.ink, w: 700 });
        if (!i && p < 0.19) ["تشغيل وصعود", "طيران مستوٍ", "الاحتياطي"].forEach((n, j) => { if (p > 0.03 + j * 0.05) T(n, S([1.65, 1, 0.25][j]), by + bh, { at: "b", d: 2, c: [C.ink, C.fuel, C.hyd][j] }); }); if (!i && p > 0.44 && p < 0.6) { T("الوجهة", 13 * z, gy - h * 0.25, { at: "tr", d: 5 }); }
        if ((p > 0.44 && i === 0 && p < 0.6) || (i && p > 0.62)) T("الاحتياطي", S(0.25), by + bh / 2, { at: "c", s: Math.min(T.fs, bh * 0.72), w: 700, bg: "rgba(0,0,0,0)", c: eaten > 0.02 ? C.ink : C.bg }); if (i && again) T("مطار قريب", X(DIV), gy - h * 0.1, { at: "trl", d: len * 0.32, c: C.accent }); });
      if (i && p > 0.735 && p < 0.785) cross(g, S(0.5) - 14 * z, by + bh / 2, 8 * z, C); if (i ? p > 0.92 : t > 1.149 && p > 0.56) tick(g, S(0.5) - 14 * z, by + bh / 2, 8 * z, C);
    }
    line(g, [[0, h], [W, h]], C.line, 1.5);
    // one clock for both
    if (p < 0.19) return tags2.forEach((f) => f()); const r = Math.min(15 * z, h * 0.12), cx = W - r - 8 * z, cy = h, a = -Math.PI / 2 + t * PI2 * 0.8; disc(g, cx, cy, r, C.bg, C.accent, 2.4); g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r * 0.8, -Math.PI / 2, a); g.closePath(); g.fillStyle = alpha(C.accent, 0.4); g.fill(); line(g, [[cx, cy], [cx + Math.cos(a) * r * 0.75, cy + Math.sin(a) * r * 0.75]], C.ink, 2.4); T.keep([cx - r, cy - r, 2 * r, 2 * r]); if (p > 0.22 && p < 0.44) T("الزمن نفسه", cx - r, cy, { at: "l", d: 5, c: C.accent }); tags2.forEach((f) => f()); const dip = seg(p, 0.775, 0.79) - seg(p, 0.795, 0.815); if (dip > 0.01) { g.fillStyle = alpha(C.bg, 0.9 * dip); g.fillRect(0, h + 1, W, h); }
  },
};
