// E042: water gets into the elevator, a thin closed surface. With the drain hole open it leaves; with the hole painted over it stays at the bottom, and corrosion starts where the skin meets the spar and the ribs and at the bolt of another metal.
// Outside nothing shows: the borescope finds it, and at the root the torque tube's adapters need a light and a mirror. The section and the root are our own drawings of the idea.
import { seg, lerp, alpha, mix, split, fit, z1, tags, line, disc, poly, box, rain, path, fade, curve, lens } from "../draw.js";
const two = (W, H) => (W > H * 2 ? split(W, H, 0.42) : [[0, 0, W, H * 0.37], [0, H * 0.37, W, H * 0.63]]), ROOT = 0.855, D = "دفة الارتفاع", HG = "المفصلة", AD = "المحوّل", yb = (x) => 1.7 * (9.4 - x) / 8.2;
export default {
  id: "elevator_water", kind: "model", dur: 24, three: "aircraft",
  labels: { [D]: "Elevator", "العارضة": "Spar", "فتحة التصريف": "Drain hole", "مسدودة بالطلاء": "Blocked by paint", "الماء باقٍ": "Water stays", [HG]: "Hinge", "مسحوق التآكل": "Corrosion powder", "المنظار الداخلي": "Borescope", "أنبوب الالتواء": "Torque tube", [AD]: "Adapter", "مرآة الفحص": "Inspection mirror", "ضوء": "Light", "ضلع": "Rib" },
  facts: [],
  rect: (W, H) => two(W, H)[0],
  view: (p, C) => { const G = ["fuselage", "vertical_stabilizer", "rudder"], h = "horizontal_stabilizer"; return { only: [...G, h, "elevator"], ghost: p > ROOT ? [...G, h] : G, glow: { elevator: C.accent }, cam: { fit: ["elevator", h], dir: [-1, 0.62, 0.55], k: lerp(0.84, 0.45, seg(p, ROOT - 0.01, ROOT + 0.05)), fov: 26 } }; },
  over(g, W, H, p, C, env) {
    const B = two(W, H)[1], z = z1(W, H), T = tags(g, W, H, C, env), edge = mix(C.panel, C.ink, 0.65), root = p >= ROOT, F = root ? fit(B, 12, 6.6, 6) : fit(B, 12.2, 6.7, 6), s = F.s, P = (x, y) => (root ? F.P(x + 6, y + 3.3) : F.P(x + 2.5, y + 3.1));
    const E = (q, c = edge, w = 3.4, o) => line(g, q.map((v) => P(...v)), c, w * z, o), O = (x, y, r, f, e, w) => disc(g, ...P(x, y), s * r, f, e, w), N = (t, x, y, at, d, c = C.muted) => T(t, ...P(x, y), { at, d, c }), Q = (x, y, w, h, f, e = C.ink) => box(g, ...P(x, y), s * w, s * h, 3, f, e, 1.3);
    const powder = (x, y, r, u) => { for (let i = 0; i < 16; i++) { const a = i * 2.4, q = r * Math.sqrt(i / 16) * u; O(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.7, r * 0.15 * (0.7 + 0.25 * (i % 3)), i % 3 ? C.ink : C.sys); } };
    line(g, B[0] ? [[B[0], 10], [B[0], H - 10]] : [[10, B[1]], [W - 10, B[1]]], C.line, 1);
    if (!root) {
      // the section, nose to the left: the stabilizer's trailing end, the hinge, the elevator with its spar, one rib and the drain hole at its lowest place
      const wet = seg(p, 0.02, 0.17), out = seg(p, 0.21, 0.35), again = seg(p, 0.41, 0.51), lvl = Math.max(0.6 * wet * (1 - out), 0.75 * again), bo = seg(p, 0.71, 0.77), y0 = 1.7 - lvl * 1.35;
      E([[-2.5, -1.75], [-0.75, -1.6], [-0.75, 1.6], [-2.5, 1.75]], edge, 3); poly(g, [P(1.2, -1.7), P(9.4, 0), P(1.2, 1.7)], alpha(C.struct, 0.2)); for (const x of [2.7, 4.6, 6.2]) O(x, 0, yb(x) * 0.5, C.bg, C.line);
      if (lvl > 0.01) { poly(g, [P(1.2, y0), P(9.4 - y0 * 8.2 / 1.7, y0), P(1.2, 1.7)], alpha(C.fuel, 0.65)); E([[1.2, y0], [9.4 - y0 * 8.2 / 1.7, y0]], C.fuel, 2); }
      E([[1.2, -1.7], [9.4, 0], [2.75, yb(2.75)]]); E([[2.1, yb(2.1)], [1.2, 1.7], [0.2, 1.35], [-0.25, 0.6], [-0.25, -0.6], [0.2, -1.35], [1.2, -1.7]]); E([[1.2, -1.25], [1.2, 1.7]], C.struct, 5); E([[-0.75, 0], [1.2, 0]], C.struct, 5); O(0.1, 0, 0.3, C.caution, C.ink);
      // rain on the top, in through the gap at the hinge, down behind the spar
      const rn = Math.max(1 - seg(p, 0.2, 0.24), seg(p, 0.4, 0.43) * (1 - seg(p, 0.53, 0.56))); fade(g, rn, () => { rain(g, [B[0], P(0, -3.1)[1], B[2], s * 1.35], p * 1500 * z, alpha(C.fuel, 0.8), { n: 70 });
        const q = path([[-2.4, -1.95], [-0.72, -1.8], [-0.5, -1.2], [0.25, -1.15], [1.5, -1.42], [1.55, 1]]); for (let i = 0; i < 9; i++) { const m = q.at((i / 9 + p * 9) % 1); O(m.x, m.y, 0.1, C.fuel); } });
      if (out > 0 && out < 1) for (let i = 0; i < 4; i++) O(2.42, yb(2.42) + ((i / 4 + p * 22) % 1) * 1.6, 0.11, C.fuel);
      fade(g, seg(p, 0.365, 0.4), () => E([[1.85, yb(1.85) + 0.2], [3, yb(3) + 0.2]], C.accent, 6));
      [[1.5, 1.42], [1.4, 0.7], [4, 0.94], [5.7, 0.63], [0.1, -0.5]].forEach(([x, y], i) => { const u = seg(p, 0.55 + i * 0.02, 0.61 + i * 0.02); if (u > 0) powder(x, y, i < 2 ? 0.4 : 0.28, u); });
      if (p < 0.2) { N(D, 5.4, 0.85, "b", 10, C.accent); N(HG, -0.3, 1.5, "b", 12); }
      if (p >= 0.2 && p < 0.37) N("فتحة التصريف", 2.42, 1.9, "r", 14, C.accent); if (p >= 0.38 && p < 0.54) { N("مسدودة بالطلاء", 2.2, 1.8, "b", 6, C.accent); N("الماء باقٍ", 6.6, 0.6, "b", 12, C.fuel); }
      if (p >= 0.55 && p < 0.7) { N("العارضة", 1.2, -1.7, "t", 8); N("ضلع", 4.6, -1, "t", 8); N("مسحوق التآكل", 4.6, 1, "b", 14, C.accent); N(HG, 0.1, 1.4, "b", 12); }
      if (bo > 0) { // the scope goes in through an opening; the round picture is what it sees
        const c = P(8, 2), r = s * 1.5, tip = [lerp(5.4, 3.2, bo), lerp(yb(5.4), 0.6, bo)], tube = curve([[6.5, 2], [5.6, 1.9], [5.35, yb(5.35)], ...(bo > 0.4 ? [[4.6, 0.45]] : []), tip], 8); if (bo > 0.95) poly(g, [P(...tip), P(1.3, -0.2), P(1.3, 1.6)], alpha(C.accent, 0.34)); E(tube, C.ink, 5.4); E(tube, C.panel, 2); O(...tip, 0.13, C.accent);
        lens(g, ...c, r, C, () => { if (bo < 0.9) return; Q(6.5, 0.5, 1.2, 3, C.struct); Q(6.5, 2.7, 3, 1.5, C.struct); powder(7.8, 2.6, 0.85, 1); powder(7.3, 1.4, 0.45, 1); }); T.keep([c[0] - r, c[1] - r, 2 * r, 2 * r]); N("المنظار الداخلي", 5.5, 1.9, "lb", 12, C.ink); }
      return;
    }
    // the root: the two halves joined by the tube (from above, trailing edge down), and the adapter seen end-on with the light and the mirror
    const u = seg(p, 0.9, 0.95), v = seg(p, 0.94, 0.985), tube = mix(C.panel, C.struct, 0.8), M = [0.7, -1.15], L = [5.4, -1.45], S = [1.8, 0.75], to = (a, b, t) => [a, [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]];
    for (const k of [-1, 1]) { const q = [[2.5, 1.9], [0.85, 1.9], [0.85, -1.7], [2.5, -1.7]].map(([x, y]) => [k * x - 3.3, y]); poly(g, [...q, [2.3, -1.1], [2.6, -0.5], [2.3, 0.1], [2.6, 0.7], [2.3, 1.3]].map(([x, y], i) => P(i < 4 ? x : k * x - 3.3, y)), alpha(C.accent, 0.3)); E(q, C.accent, 2.6); } Q(-4.75, -1.35, 2.9, 0.62, tube); for (const k of [-1, 1]) Q(k * 1.25 - 3.65, -1.58, 0.7, 1.08, C.sys);
    O(3, 0.6, 1.25, alpha(C.sys, 0.55), C.sys, 2 * z); O(3, 0.6, 0.85, tube, C.ink); O(3, 0.6, 0.6, C.bg, C.muted); E([L, [4.05, -0.2]], C.muted, 1.6, { dash: [4, 4] });
    E([[0.37, -0.48], [1.03, -1.82], [1.55, -2.1]], C.muted, 2.4); E([[0.37, -0.48], [1.03, -1.82]], C.ink, 4.6); if (u) E(to(L, M, u), C.accent, 3); if (v) E(to(M, S, v), C.accent, 3); powder(...S, 0.42, 1); if (v > 0.9) O(...S, 0.55, null, C.accent, 2.4 * z); Q(5.2, -1.7, 0.7, 0.5, C.accent);
    T.keep([...P(1, -1.5), s * 4.2, s * 3.3]); T.keep([...P(-5.8, -1.7), s * 5, s * 1.2]); N("أنبوب الالتواء", -3.3, -1.5, "t", 10, C.ink); N(AD, -3.3, -0.4, "b", 4, C.sys); N(D, -3.3, 1.9, "b", 6, C.accent); N("مرآة الفحص", 0.9, -2.1, "t", 5, C.ink); N("ضوء", 5.2, -1.9, "t", 5, C.accent); N(AD, 3, 1.85, "b", 5, C.sys);
  },
};
