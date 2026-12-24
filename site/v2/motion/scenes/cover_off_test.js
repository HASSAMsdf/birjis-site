// E155: one test for three ways of building. The cover comes off and the load stays on: triangles hold (the 172S engine mount), a can has nothing left, the squares of the tailcone lean until the riveted skin holds their corners again.
import { seg, ease, alpha, mix, split, z1, tags, head, arrow, line, poly, box, disc, fade } from "../draw.js";
const AT = [0, 0.21, 0.41, 0.61, 0.81, 1.2], no = (p) => AT.findIndex((x, k) => p < AT[k + 1]), two = (W, H) => { const [a, b] = split(W, H, W > H * 1.35 ? 0.52 : 0.46); return [[a[0], 30, a[2], a[3] - 30], b[0] > 0 ? [b[0], 30, b[2], b[3] - 30] : b]; };
const COWL = ["cowl_upper", "cowl_lower", "cowling_baffling"], TAIL = ["vertical_stabilizer", "horizontal_stabilizer", "rudder", "elevator"], FR = ["stringer", "tailcone_bulkhead"], ENG = ["crankcase", "cylinder_assembly", "engine_mount", "firewall"];
export default {
  id: "cover_off_test", kind: "model", dur: 26, three: "aircraft",
  labels: { "جملونية": "Truss", "أحادية القشرة": "Monocoque", "شبه أحادية القشرة": "Semi-monocoque", "أي بنية، وأين؟": "Which structure, and where?", "قاعدة المحرك": "Engine mount", "علبة مشروب": "Drink can", "حاجز": "Bulkhead", "مقوٍّ طولي": "Stringer", "القشرة": "Skin", "الغطاء": "Cover", "الحمل": "Load", "جملون": "Truss", "الجسم والجناح والذيل": "Fuselage, wing, tail" },
  facts: [],
  rect: (W, H) => two(W, H)[0],
  view: (p, C) => { const i = no(p), u = ease(seg(p, 0.05, 0.13)), sk = seg(p, 0.64, 0.7) > 0.5; return i === 0 ? { solid: ENG, glow: { engine_mount: C.accent }, ghost: u > 0.9 ? COWL : [], move: Object.fromEntries(COWL.map((c) => [c, [0, (c === "cowl_lower" ? -0.9 : 1) * u, 0]])), cam: { fit: COWL, dir: [0.35, 0.3, -1], k: 1.1, fov: 26, key: 1 } }
    : i === 1 ? { only: ["data_plate"], ghost: "rest", cam: { fit: ["fuselage"], dir: [0, 0, 1], k: 1, key: 2 } }
    : i < 4 ? { only: ["fuselage", ...FR, ...TAIL], ghost: sk ? [] : ["fuselage"], solid: FR, glow: i === 3 && sk ? { fuselage: C.sys } : { stringer: C.accent, tailcone_bulkhead: C.ctrl }, cam: { fit: FR, dir: [-0.35, 0.3, -1], k: 1.05, fov: 26, key: 3 } }
    : { solid: ENG, glow: { fuselage: C.sys, wing_skin: C.sys, wingtip: C.sys, vertical_stabilizer: C.sys, horizontal_stabilizer: C.sys, engine_mount: C.accent }, ghost: COWL, cam: { fit: ["fuselage", "propeller"], dir: [0.55, 0.55, -1], k: 0.92, fov: 28, key: 4 } }; },
  over(g, W, H, p, C, env) {
    const [A, B] = two(W, H), z = z1(W, H), T = tags(g, W, H, C, env), i = no(p), last = i === 4, at = (id, d, l, c, e) => { const q = env.at(id); if (q) T(l, ...q, { at: d, d: e * z, lead: true, c, bg: alpha(C.bg, 0.8) }); };
    head(g, env.t(["جملونية", "أحادية القشرة", "شبه أحادية القشرة", "شبه أحادية القشرة", "أي بنية، وأين؟"][i]), W, C);
    const off = [ease(seg(p, 0.05, 0.13)), ease(seg(p, 0.26, 0.31)), ease(seg(p, 0.42, 0.45)), 1 - ease(seg(p, 0.63, 0.7)), 0][i], sag = i === 2 ? ease(seg(p, 0.46, 0.55)) : i === 3 ? off : 0, fall = i === 1 ? seg(p, 0.305, 0.35) ** 2 : 0, col = [C.accent, C.muted, C.ctrl, C.ctrl][i];
    // one beam from the wall, cx cy its corner, s its length: 0 truss, 1 shell, 2 squares with a skin
    const beam = (kind, x0, y0, s, load) => {
      const h = 0.27, n = kind === 1 ? 1 : 4, P = (x, y) => [x0 + x * s, y0 + (y * h + sag * 0.2 * x) * s], w = 3.4 * z * Math.min(1, s / 200), bar = (a, b, c = C.ink, k = w) => line(g, [P(...a), P(...b)], c, k);
      if (load) { box(g, x0 - 14, y0 - 0.12 * s, 14, 0.52 * s, 2, mix(C.panel, C.line, 0.6)); const q = P(1, 1), f = fall * 0.17 * s; if (kind === 1) { if (off > 0.5) line(g, [P(0, 0), P(1, 0), P(1, 1), P(0, 1), P(0, 0)], C.line, 1.5, { dash: [5, 5] }); line(g, [[q[0], q[1] - 0.27 * s + f], [q[0], q[1] + f]], C.ink, 4); } line(g, [[q[0], q[1] + f], [q[0], q[1] + 0.05 * s + f]], C.muted, 2); box(g, q[0] - 0.075 * s, q[1] + 0.05 * s + f, 0.15 * s, 0.1 * s, 3, mix(C.panel, C.ink, 0.35), C.ink, 1.5); arrow(g, q[0], q[1] + 0.165 * s + f, q[0], q[1] + 0.27 * s + f, C.ink, 3, 10); T("الحمل", q[0] - 0.09 * s, q[1] + 0.1 * s + f, { at: "l", d: 4 }); }
      if (kind !== 1) { for (let k = 0; k < n; k++) { if (!kind) bar([k / n, k % 2], [(k + 1) / n, 1 - k % 2], C.accent); bar([(k + 1) / n, 0], [(k + 1) / n, 1], kind ? C.ctrl : C.accent, w * (kind ? 1.5 : 1)); } for (const y of kind ? [0, 0.33, 0.67, 1] : [0, 1]) bar([0, y], [1, y], C.accent, w * (kind ? 0.8 : 1)); if (!kind) for (let k = 0; k <= n; k++) for (const y of [0, 1]) disc(g, ...P(k / n, y), w * 0.95, C.accent); }
      const o = load ? off : +!kind, tint = kind === 2 ? C.sys : C.muted; if (o < 1) fade(g, 1 - o, () => { g.translate(0, -o * 0.3 * s); poly(g, [P(0, 0), P(1, 0), P(1, 1), P(0, 1)], alpha(mix(C.panel, tint, 0.5), kind === 1 ? 1 : 0.62), tint, 2); if (kind === 2) for (let k = 1; k <= 28; k++) for (const y of [0.05, 0.95]) disc(g, ...P(k / 28.6, y), 1.2, C.ink); if (kind === 1) for (const x of [0.03, 0.97]) bar([x, 0], [x, 1], C.ink, 2); });
      return P;
    };
    const s = Math.min(B[2] * 0.66, B[3] * 1.2), x0 = B[0] + (B[2] - s) / 2, y0 = B[1] + B[3] * 0.5 - 0.33 * s;
    if (!last) { const P = beam([0, 1, 2, 2][i], x0, y0, s, 1); if (i === 0) { at("engine_mount", "b", "قاعدة المحرك", C.accent, 44); if (off < 0.6) T("الغطاء", ...P(0.5, 0), { at: "t", d: 8, c: C.muted }); }
      if (i === 1) { const w = A[3] * 0.4, x = A[0] + A[2] / 2 - w / 2, y = A[1] + A[3] * 0.1, h = A[3] * 0.7; box(g, x, y, w, h, 10, mix(C.panel, C.struct, 0.75), C.ink, 1.6); for (const q of [0.07, 0.93]) line(g, [[x, y + h * q], [x + w, y + h * q]], C.ink, 1.6); box(g, x + w * 0.16, y + 10, w * 0.12, h - 20, 5, alpha(C.ink, 0.35)); T("علبة مشروب", x + w, y + h / 2, { at: "r", d: 10, c: C.muted }); }
      if (i === 2) { at("tailcone_bulkhead", "b", "حاجز", C.ctrl, 46); at("stringer", "t", "مقوٍّ طولي", C.accent, 50); } if (i === 3 && off < 0.3) at("fuselage", "b", "القشرة", C.sys, 40); }
    else [[0, "قاعدة المحرك", C.accent], [2, "الجسم والجناح والذيل", C.sys]].forEach(([k, t, c], j) => { const q = Math.min(B[2] * 0.36, B[3] * 0.8), y = B[1] + B[3] * (0.2 + 0.42 * j); beam(k, B[0] + B[2] * 0.08, y, q); T(t, B[0] + B[2] * 0.08 + q, y + q * 0.135, { at: "r", d: 14, c }); });
    line(g, B[0] > 0 ? [[B[0], 40], [B[0], H - 12]] : [[12, B[1]], [W - 12, B[1]]], C.line, 1);
  },
};
