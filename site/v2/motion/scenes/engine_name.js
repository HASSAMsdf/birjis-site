// E063: the engine's name read on the engine itself. The cowling becomes see-through, then each part of the name lights what it stands for: I the injection (the divider and its nozzles), O the opposed cylinders,
// the number the volume the pistons sweep, and the end of the name the build of the accessories at the rear. The name comes from the fact, letter by letter.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, label, arrow, box, disc, pipe } from "../draw.js";
const EN = ["crankcase", "cylinder_assembly", "rocker_box_cover", "crankshaft", "oil_sump_screen"], AT = [0, 0.2, 0.4, 0.6, 0.8], step = (p) => AT.filter((a) => p >= a).length - 1;
const DIR = [[0.9, 0.35, 0.75, 1.9], [0.45, 1, 0.3, 1.04], [1, 0.42, 0.12, 1], [0.55, 0.9, 0.35, 1.08], [-0.9, 0.6, 0.5, 0.9]], cam = (p) => { let q = DIR[0]; for (let i = 1; i < 5; i++) { const t = seg(p, i === 1 ? 0.1 : AT[i] - 0.005, AT[i] + 0.07); q = q.map((v, j) => lerp(v, DIR[i][j], t)); } return q; };
let far = 1;   // a low wide stage: the camera stands further back (rect runs before view in every picture, so this depends on the stage alone)
export default {
  id: "engine_name", kind: "model", dur: 24, three: "aircraft",
  labels: { "الغطاء": "Cowling", "المحرك": "Engine", "صمام توزيع الوقود": "Fuel distribution valve", "حقن الوقود": "Fuel injection", "اثنتان هنا": "Two here", "واثنتان هنا": "And two here", "متقابلة أفقياً": "Horizontally opposed", "ما تكنسه المكابس الأربعة": "Swept by the four pistons", "المغانيط": "Magnetos", "علبة الملحقات": "Accessory housing" },
  facts: ["engine.model", "engine.displacement"],
  rect: (W, H) => ((far = Math.max(1, W / H / 1.75)), [0, H * 0.14, W, H * 0.86]),
  view(p, C) {
    const s = step(p), q = cam(p), A = C.accent, base = { cam: { fit: ["cylinder_assembly", "crankshaft"], dir: q.slice(0, 3), k: q[3] * far, fov: 28 }, anim: { propeller: 0.13 } };
    if (p < 0.13) return { ...base, ghost: ["cowling_baffling"], solid: EN, glow: p > 0.05 ? { cylinder_assembly: A, crankcase: C.struct } : {} };
    if (s < 2) return { ...base, only: [...EN, "fuel_distribution_valve", "fuel_injection_nozzle"], ghost: ["crankcase"], glow: s ? { fuel_distribution_valve: A, fuel_injection_nozzle: A } : { cylinder_assembly: A } };
    if (s === 2) return { ...base, only: EN, glow: { cylinder_assembly: A, rocker_box_cover: A, crankcase: C.struct } };
    if (s === 3) return { ...base, only: [...EN, "piston_rings", "connecting_rod"], ghost: EN.slice(0, 3), glow: { piston_rings: A } };
    return { ...base, only: [...EN, "magnetos", "accessory_housing", "oil_filter"], glow: { magnetos: A, accessory_housing: C.sys, crankcase: C.struct } };
  },
  over(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), s = step(p), name = String(env.fact("engine.model")).replace(/[^\w-]/g, ""), S = Math.min(H * 0.115, W * 0.1), cw = S * 0.66, x0 = W / 2 - name.length * cw / 2, y0 = H * 0.078, d1 = name.indexOf("-"), d2 = name.lastIndexOf("-"), on = [[0, name.length], [0, 1], [1, 2], [d1 + 1, d2], [d2 + 1, name.length]][s];
    // the name, one letter at a time: the lit part is the one the engine shows below
    const u = s ? seg(p, AT[s], AT[s] + 0.03) : seg(p, 0.05, 0.09); if (u > 0) box(g, x0 + on[0] * cw - 3, y0 - S * 0.62, (on[1] - on[0]) * cw + 6, S * 1.24, 7, alpha(C.accent, 0.16 * u), alpha(C.accent, u), 1.8); [...name].forEach((c, i) => label(g, c, x0 + (i + 0.5) * cw, y0 + 1, { s: S, w: 700, mono: true, c: i >= on[0] && i < on[1] && u > 0.5 ? C.accent : C.muted })); T.keep([x0, 0, name.length * cw, y0 + S * 0.7]);
    const c = env.at("crankshaft") || [W / 2, H / 2], tag = (k, t, o) => { const q = env.at(k); if (q) T(t, q[0], q[1], { d: 26 * z, lead: true, ...o }); };
    if (p < 0.13 && p > 0.03) { tag("cylinder_assembly", "المحرك", { at: "b", d: 60 * z, c: C.accent }); }
    if (s === 1) { // a line to each nozzle: its place on the picture from the camera's own direction (nozzles: forward, up, right of the crank, m)
      const [f, h, r] = cam(p), n = Math.hypot(f, h, r), m = Math.hypot(f, r), v = env.at("fuel_distribution_valve"), a = env.at("accessory_housing"), F2 = [r / m, (f * h) / (m * n)], R2 = [-f / m, (r * h) / (m * n)], k = v && a ? Math.hypot(c[0] - a[0], c[1] - a[1]) / 0.36 / Math.hypot(...F2) : 0, e = seg(p, 0.27, 0.32);
      if (k) for (const [x, y] of [[-0.24, 0.36], [0.03, 0.36], [-0.11, -0.36], [0.16, -0.36]]) { const q = [c[0] + k * (x * F2[0] + y * R2[0]), c[1] + k * (x * F2[1] + y * R2[1] - (0.05 * m) / n)]; pipe(g, [v, q], C, C.fuel, e, p * 700 * z, { bare: true, w: 3 * z, gap: 15 * z }); disc(g, ...q, 5 * z * e, C.accent, C.bg, 1); } }
    if (s === 1 && u > 0.6) { tag("fuel_distribution_valve", "صمام توزيع الوقود", { at: "tr", d: 60 * z, c: C.accent }); T("حقن الوقود", W * 0.2, H * 0.24, { at: "c", c: C.accent }); }
    if (s === 2) { const e = seg(p, 0.46, 0.52), a = Math.min(W * 0.36, H * 0.5); if (e > 0.02) for (const m of [-1, 1]) arrow(g, c[0] + m * a * 0.32, H * 0.86, c[0] + m * a * lerp(0.32, 1, e), H * 0.86, C.accent, 4 * z, 13 * z); if (e > 0.6) { T("اثنتان هنا", c[0] - a * 0.72, H * 0.86, { at: "b", d: 6 * z }); T("واثنتان هنا", c[0] + a * 0.72, H * 0.86, { at: "b", d: 6 * z }); T("متقابلة أفقياً", c[0], H * 0.24, { at: "c", c: C.accent }); } }
    // the displacement: what the four pistons sweep, added up
    if (s === 3) { const bw = Math.min(W * 0.115, 58 * z), bh = bw * 0.72, y = H - bh - 14 * z, x = W / 2 - bw * 3.55, e = seg(p, 0.64, 0.75); box(g, x - 8, y - 22 * z, bw * 7.1 + 16, bh + 32 * z, 8, alpha(C.bg, 0.86), C.line, 1); for (let i = 0; i < 4; i++) { const X = x + i * bw * 1.08, v = segLin(e, i * 0.22, i * 0.22 + 0.34); g.fillStyle = alpha(C.accent, 0.5); g.fillRect(X + 2, y + 2, (bw * 0.74) * v, bh - 4); box(g, X, y, bw, bh, 3, null, C.muted, 1.6); box(g, X + 2 + bw * 0.74 * v, y + 2, bw * 0.2, bh - 4, 2, mix(C.panel, C.ink, 0.6), C.ink, 1); }
      T.keep([x, y, bw * 4.3, bh]); T("ما تكنسه المكابس الأربعة", W / 2, y - 10 * z, { at: "c", mw: bw * 7 }); if (e > 0.9) { label(g, "≈", x + bw * 4.65, y + bh / 2, { s: 20 * z, w: 700, c: C.ink }); label(g, env.fact("engine.displacement"), x + bw * 6, y + bh / 2, { s: cl(16 * z, 13, 19), w: 700, c: C.accent, mw: bw * 2.2 }); } }
    if (s === 4 && u > 0.6) { tag("magnetos", "المغانيط", { at: "bl", d: 44 * z, c: C.accent }); tag("accessory_housing", "علبة الملحقات", { at: "tl", d: 60 * z, c: C.sys }); }
  },
};
