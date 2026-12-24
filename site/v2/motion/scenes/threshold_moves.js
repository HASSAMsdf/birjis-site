// P155: one runway in profile above and in plan below, on the same scale across. The threshold slides inward because of the trees, and the touchdown with it; the part with the white arrows still serves a takeoff and the roll from the
// other side. Then the yellow marks that forbid: chevrons, and the crosses of a closed runway. Colours and shapes as in AIM figures 2-3-4, 2-3-6 and 2-3-22; the slope is drawn too steep, not to scale.
import { cl, seg, segLin, lerp, alpha, mix, tags, top, side, ground, line, poly, sky, land, label, at, fade, tree, tick, cross } from "../draw.js";
const WH = "#FFFFFF", YE = "#F7CB15", AS = "#3C4248";
export default {
  id: "threshold_moves", kind: "diagram", dur: 28, facts: [],
  labels: { "العتبة": "Threshold", "شريط العتبة": "Threshold bar", "أسهم بيضاء": "White arrows", "أصفر: ليس مدرجاً": "Yellow: not runway", "مغلق": "Closed", "إقلاع": "Takeoff", "دحرجة": "Roll-out" },
  draw(g, W, H, p, C, env) {
    const z = Math.min(W / 358, H / 300), T = tags(g, W, H, C, env), gy = H * 0.45, x0 = W * 0.3, x1 = W * 0.97, D = W * 0.21, k = seg(p, 0.215, 0.28), late = seg(p, 0.69, 0.73), xb = x0 + D * k, rw = Math.min(84 * z, H * 0.3), cy = lerp(gy, H, 0.5), closed = seg(p, 0.83, 0.87);
    sky(g, 0, 0, W, gy, C); land(g, 0, gy, W, H - gy, C); g.fillStyle = AS; g.fillRect(x0, gy, x1 - x0, 6 * z);
    const tk = seg(p, 0.165, 0.2), th = 58 * z, xt = W * 0.16; if (tk) for (const [d, q] of [[-20, 0.8], [0, 1], [19, 0.86]]) { tree(g, xt + d * z, gy + 1, th * q * tk, C); tree(g, xt + d * z, cy + (q - 0.9) * 260 * z, 26 * z * tk, C); }
    // ---- the plan
    const box = [x0, cy - rw / 2, x1 - x0, rw], fill = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }; fill(AS, ...box);
    for (const s of [-1, 1]) fill(WH, late > 0.5 ? xb : x0, cy + s * (rw / 2 - 3 * z) - 1, x1 - (late > 0.5 ? xb : x0), 2); const st = (x, s) => { for (let i = 0; i < 8; i++) fill(WH, x + (s < 0 ? -26 * z : 0), cy + (i - 3.5) * rw * 0.108 - rw * 0.03 + (i > 3 ? 1 : -1) * rw * 0.02, 26 * z, rw * 0.06); };
    st(xb + 9 * z, 1); st(x1 - 6 * z, -1); for (const [x, t, r] of [[xb + 50 * z, "10", 1], [x1 - 47 * z, "28", -1]]) at(x, cy, r * Math.PI / 2, () => label(g, t, 0, 0, { s: 24 * z, w: 700, mono: true, c: WH }), g); for (let x = xb + 72 * z; x < x1 - 72 * z; x += 24 * z) fill(WH, x, cy - 1.2, 14 * z, 2.4);
    if (k > 0.02) fill(WH, xb, cy - rw / 2 + 3 * z, 4.5 * z, rw - 6 * z);
    if (k > 0.9 && late < 1) fade(g, (k - 0.9) * 10 * (1 - late), () => { const e = xb - 5 * z; for (let i = 0; i < 4; i++) { const y = cy + (i - 1.5) * rw * 0.21; line(g, [[e - 9 * z, y - 5 * z], [e, y], [e - 9 * z, y + 5 * z]], WH, 2.6 * z, { cap: "butt" }); } for (const u of [0.06, 0.45]) { const a = lerp(x0, e - 14 * z, u), b = a + 21 * z; line(g, [[a, cy], [b, cy]], WH, 2.4 * z); line(g, [[b - 7 * z, cy - 5 * z], [b, cy], [b - 7 * z, cy + 5 * z]], WH, 2.4 * z); } });
    if (late > 0.02) fade(g, late, () => { g.save(); g.beginPath(); g.rect(x0, cy - rw / 2, D - 6 * z, rw); g.clip(); for (let i = 0; i < 4; i++) { const e = xb - 14 * z - i * 19 * z; line(g, [[e - rw * 0.5, cy - rw * 0.5], [e, cy], [e - rw * 0.5, cy + rw * 0.5]], YE, 4 * z, { cap: "butt" }); } g.restore(); });
    if (closed) fade(g, closed, () => { for (const x of [xb + 50 * z, x1 - 47 * z]) for (const s of [-1, 1]) line(g, [[x - 21 * z, cy - s * rw * 0.36], [x + 21 * z, cy + s * rw * 0.36]], YE, 9 * z, { cap: "butt" }); });
    // ---- the way down: always to a point just beyond the threshold
    const m = 0.5, L = 58 * z, hg = ground(L), Y = (x, a) => gy - hg - Math.max(0, (a - x) * m), aim = xb + 26 * z, way = (a, c, q) => fade(g, q, () => line(g, [[0, gy - a * m], [a, gy]], c, 2.2, { dash: [7, 5] })), fly = (x, y, pitch, flip, q = 1) => { if (q > 0.01) fade(g, q, () => { side(g, x, y, L, pitch, C, { flip: !flip, prop: true, fill: "#E9EDF0", edge: "#59626B" }); top(g, x, cy, 44 * z, flip ? -90 : 90, C, { fill: "#E9EDF0", edge: "#59626B" }); }); };
    const hit = tk > 0.5 && k < 0.6; if (p < 0.37) way(aim, hit ? C.power : C.accent, 1 - seg(p, 0.35, 0.37)); if (p > 0.83) way(aim, C.power, 0.75 * closed);
    if (p < 0.17) { const x = lerp(W * 0.02, aim + W * 0.12, segLin(p, 0, 0.15)); fly(x, Y(x, aim), x < aim ? -4 : 1, 0, 1 - seg(p, 0.14, 0.165)); }
    else if (p < 0.38) { const x = lerp(W * 0.02, aim + W * 0.09, seg(p, 0.25, 0.345)); fly(x, Y(x, aim), x < aim ? -4 : 1, 0, seg(p, 0.24, 0.26) * (1 - seg(p, 0.36, 0.38))); }
    else if (p < 0.53) { const v = segLin(p, 0.425, 0.53) ** 1.6, x = lerp(x0 + 30 * z, W * 1.05, v), up = Math.max(0, x - W * 0.72); fly(x, gy - hg - up * 0.35, up ? 8 : 0, 0, seg(p, 0.385, 0.4)); }
    else if (p < 0.71) { const v = seg(p, 0.53, 0.66), x = lerp(W * 1.02, x0 + 32 * z, 1 - (1 - v) ** 1.5), a = x1 - 60 * z; fly(x, gy - hg - Math.max(0, (x - a) * m), x > a ? -4 : 0, 1, 1 - seg(p, 0.69, 0.71)); }
    else if (p > 0.83) { const v = segLin(p, 0.84, 1), x = lerp(W * 0.02, W * 0.62, v), b = W * 0.3, y = x < b ? Y(x, aim) : Y(b, aim) - (x - b) * 0.42 + Math.min(1, (x - b) / 40) * 2; fly(x, y, x < b ? -4 : 9, 0); }
    // ---- names
    T.keep([x0, cy - rw / 2, x1 - x0, rw]); const nm = (a, b, t, x, y, o) => { if (p >= a && p < b) T(t, x, y, o); }, yb = cy + rw / 2, X = x0 + D / 2; nm(0, 0.2, "العتبة", xb + 8 * z, yb, { at: "b", d: 8, lead: true }); nm(0.285, 0.38, "شريط العتبة", xb + 2, yb, { at: "b", d: 8, lead: true, c: C.accent }); nm(0.38, 0.53, "أسهم بيضاء", X, yb, { at: "bt", d: 8 }); nm(0.4, 0.5, "إقلاع", W * 0.8, 20 * z, { at: "c", d: 0, s: 15 }); nm(0.55, 0.69, "دحرجة", W * 0.8, 20 * z, { at: "c", d: 0, s: 15 });
    nm(0.73, 0.83, "أصفر: ليس مدرجاً", X, yb, { at: "b", d: 8, c: YE }); nm(0.87, 2, "مغلق", (xb + x1) / 2, cy, { at: "c", d: 0, s: 17, c: YE, w: 700 }); const ok = (a, b, f) => { if (p > a && p < b) f(g, W * 0.8 + 44 * z, 20 * z, 10 * z, C); }; ok(0.4, 0.5, tick); ok(0.62, 0.69, tick); if (p > 0.75 && p < 0.83) cross(g, X, cy, 15 * z, C);
  },
};
