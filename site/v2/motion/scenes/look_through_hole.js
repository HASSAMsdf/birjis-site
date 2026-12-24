// E157: what one small opening lets you see. Above, the plates under the left wing of the 172S come off; below, a section through one opening: a closed box, then a narrow cone of sight, then a mirror that bends it to the side, a rag taken out, and the plate back with every screw.
import { seg, ease, lerp, alpha, mix, split, z1, tags, line, poly, disc, box, fade, path, tick, PI2 } from "../draw.js";
const two = (W, H) => split(W, H, W > H * 1.35 ? 0.46 : 0.36), off = (p) => ease(seg(p, 0.2, 0.27)) * (1 - ease(seg(p, 0.84, 0.91)));
export default {
  id: "look_through_hole", kind: "model", dur: 28, three: "aircraft",
  labels: { "أغطية الفحص": "Inspection plates", "الغطاء": "Plate", "القشرة": "Skin", "الذراع الزاوي": "Bellcrank", "الكابل": "Cable", "المرآة": "Mirror", "تآكل": "Corrosion", "خرقة منسية": "Forgotten rag", "المسامير": "Screws" },
  facts: [],
  rect: (W, H) => two(W, H)[0],
  view: (p, C) => { const o = off(p), x = o > 0.6; return { ghost: x ? ["wing_skin"] : [], solid: x ? ["front_spar", "rear_spar", "wing_rib"] : [], glow: { wing_inspection_plate: C.accent, ...(x && { bellcrank: C.sys, control_cable: C.sys }) }, move: { wing_inspection_plate: [0, -0.45 * o, 0] }, cam: { fit: ["aileron", "wing_strut"], side: "L", dir: [0.75, -0.8, -0.35], k: 0.66, fov: 26 } }; },
  over(g, W, H, p, C, env) {
    const [A, B] = two(W, H), z = z1(W, H), T = tags(g, W, H, C, env), o = off(p), s = Math.min(B[2] * 0.46, B[3] * 0.98), cx = B[0] + B[2] / 2, y0 = B[1] + B[3] * 0.56, P = (x, y) => [cx + x * s, y0 + y * s], bg = alpha(C.bg, 0.8), steel = mix(C.panel, C.struct, 0.6), m = ease(seg(p, 0.41, 0.48)) * (1 - ease(seg(p, 0.59, 0.63))), see = o * (1 - seg(p, 0.79, 0.84)), hid = 0.24;
    line(g, B[0] > 0 ? [[B[0], 20], [B[0], H - 12]] : [[12, B[1]], [W - 12, B[1]]], C.line, 1); T("أغطية الفحص", A[0] + 10, A[1] + (B[0] > 0 ? 40 : 22), { at: "r", d: 0, c: C.accent, bg });
    // inside of the box: seen only where the sight falls
    const inside = (k) => { const a = (c) => alpha(c, k); box(g, ...P(-0.96, -0.4), 0.05 * s, 0.4 * s, 1, a(steel)); box(g, ...P(0.86, -0.4), 0.05 * s, 0.4 * s, 1, a(steel)); poly(g, [P(0.72, -0.012), P(0.86, -0.16), P(0.86, -0.012)], a(steel), a(C.ink), 1);
      line(g, [P(-1, -0.17), P(-0.13, -0.17)], a(C.sys), 3.4 * z); line(g, [P(0.13, -0.28), P(1, -0.28)], a(C.sys), 3.4 * z); line(g, [P(-0.13, -0.17), P(0, -0.28), P(0.13, -0.28)], a(C.sys), 9 * z); for (const q of [[-0.13, -0.17], [0, -0.28], [0.13, -0.28]]) disc(g, ...P(...q), 4.5 * z, a(C.bg), a(C.ink), 1.6);
      const rust = seg(p, 0.12, 0.18) * (1 - seg(p, 0.6, 0.65)); if (rust > 0) for (const [x, y, r] of [[0.77, -0.035, 0.02], [0.8, -0.07, 0.026], [0.835, -0.1, 0.018], [0.815, -0.03, 0.022]]) disc(g, ...P(x, y), r * s * rust, a(C.power)); };
    inside(hid);
    const lit = (pts) => { poly(g, pts, alpha(C.accent, 0.2)); g.save(); g.beginPath(); pts.forEach((q, n) => g[n ? "lineTo" : "moveTo"](...q)); g.closePath(); g.clip(); inside(1); g.restore(); }, E = [0, 0.33];
    if (see > 0.6) { if (m < 0.5) lit([P(...E), P(0.115, 0), P(0.255, -0.4), P(-0.255, -0.4), P(-0.115, 0)]); else { poly(g, [P(...E), P(0.05, -0.13), P(-0.05, -0.04)], alpha(C.accent, 0.2)); lit([P(0.05, -0.13), P(0.86, -0.24), P(0.86, -0.012), P(-0.05, -0.04)]); } }
    // skins, the frame round the opening, the plate and its screws
    box(g, ...P(-1, -0.44), 2 * s, 0.035 * s, 1, steel, C.ink, 1.2); for (const d of [-1, 1]) { box(g, ...P(d < 0 ? -1 : 0.115, 0), 0.885 * s, 0.035 * s, 1, steel, C.ink, 1.2); box(g, ...P(d < 0 ? -0.26 : 0.115, -0.03), 0.145 * s, 0.03 * s, 1, mix(steel, C.accent, 0.35), C.ink, 1); }
    const px = 0.62 * o, py = 0.04 + 0.32 * o; box(g, ...P(px - 0.22, py), 0.44 * s, 0.032 * s, 1, C.accent, C.ink, 1.4);
    for (let n = 0; n < 4; n++) { const u = ease(seg(o, 0.05 * n, 0.6 + 0.1 * n)), x = lerp([-0.19, -0.155, 0.155, 0.19][n], -0.74 + 0.1 * n, u), y = lerp(0.074, 0.335, u) - Math.sin(u * Math.PI) * -0.05; box(g, ...P(x - 0.022, y), 0.044 * s, 0.02 * s, 1, C.ink); box(g, ...P(x - 0.008, y - 0.07), 0.016 * s, 0.07 * s, 0, C.ink); }
    if (p > 0.18) { line(g, [P(-0.82, 0.24), P(-0.82, 0.37), P(-0.36, 0.37), P(-0.36, 0.24)], C.muted, 2.4); T("المسامير", ...P(-0.59, 0.37), { at: "b", d: 4, c: C.muted }); if (p > 0.92) T("الغطاء", ...P(0.2, 0.06), { at: "br", d: 16 * z, lead: true, c: C.accent }); }
    // eye, mirror, rag
    if (p < 0.8) { const [ex, ey] = P(0, 0.36), r = 0.085 * s; g.beginPath(); g.moveTo(ex - r * 1.3, ey); g.quadraticCurveTo(ex, ey - r * 1.5, ex + r * 1.3, ey); g.quadraticCurveTo(ex, ey + r * 1.5, ex - r * 1.3, ey); g.fillStyle = mix(C.panel, C.ink, 0.9); g.fill(); disc(g, ex, ey - r * 0.12, r * 0.5, C.ctrl); disc(g, ex, ey - r * 0.2, r * 0.22, C.bg); if (p < 0.18) line(g, [P(0, 0.27), P(0, 0.09)], C.accent, 2.4, { dash: [6, 5] }); }
    if (m > 0.02) { const d = 0.36 * (1 - m), M = (x, y) => P(x, y + d); line(g, [M(-0.03, -0.05), M(-0.075, 0.3)], C.muted, 3); line(g, [M(-0.075, -0.02), M(0.065, -0.145)], C.ink, 6 * z); }
    const rag = path([P(0.42, -0.05), P(0.1, -0.06), P(0.02, 0.06), P(0.24, 0.17)]), ru = ease(seg(p, 0.71, 0.76)); if (p > 0.58 && p < 0.86) { const { x, y } = rag.at(ru), r = 0.07 * s; fade(g, seg(p, 0.6, 0.63) * (1 - seg(p, 0.8, 0.86)), () => poly(g, [[-1.2, 0.5], [-0.7, -0.5], [-0.1, -0.2], [0.3, -0.8], [0.9, -0.2], [1.3, 0.5], [0.4, 0.3], [-0.3, 0.6]].map(([a, b]) => [x + a * r, y + b * r]), C.caution, C.ink, 1.5)); }
    // names
    if (p > 0.24 && p < 0.4) { T("الذراع الزاوي", ...P(0, -0.3), { at: "t", d: 0.2 * s, lead: true, c: C.sys, bg }); }
    if (p < 0.18) T("القشرة", ...P(-0.6, 0.02), { at: "b", d: 14 * z, lead: true });
    if (m > 0.6) { T("المرآة", ...P(-0.06, -0.03), { at: "l", d: 30 * z, lead: true, bg }); T("تآكل", ...P(0.8, -0.1), { at: "t", d: 0.38 * s, lead: true, c: C.power, bg }); }
    if (p > 0.63 && p < 0.8) { T("خرقة منسية", rag.at(ru).x, rag.at(ru).y, { at: ru > 0.6 ? "r" : "b", d: ru > 0.6 ? 14 * z : 0.14 * s, lead: ru < 0.6, bg }); T("الكابل", ...P(0.6, -0.28), { at: "t", d: 0.2 * s, lead: true, c: C.sys, bg }); }
    if (p > 0.94) tick(g, ...P(0.62, 0.3), 0.08 * s, C);
  },
};
