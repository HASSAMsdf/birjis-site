// E035: how a solid part becomes lines on a sheet. Look straight from the front, then from above: each look is one view, the top view over the front view and in line with it. What is hidden is drawn in short
// dashes, a centre in long and short ones. A cutting plane takes the front half away and shows how deep the hole goes. Last, a copy that has stretched: read the written dimension, do not measure the paper.
import { seg, lerp, alpha, mix, tags, z1, line, path, arrow, box, PI2 } from "../draw.js";
const CX = 0.475, R = 0.24, L = [[0, 0], [2, 0], [2, 0.6], [0.95, 0.6], [0.95, 1.5], [0, 1.5]], CUT = [...L.slice(0, 5), [CX + R, 1.5], [CX + R, 0.5], [CX - R, 0.5], [CX - R, 1.5], L[5]];
const DIR = [[0, [0.8, 0.62, 1]], [0.11, [0, 0, 1]], [0.29, [0, 1, 0.012]], [0.47, [0, 0, 1]], [0.64, [0.75, 0.5, 1]]], side = (W, H) => Math.min(W * 0.56, H * 0.66);
export default {
  id: "drawing_views", kind: "explode", dur: 26, three: "prop",
  labels: { "المسقط الأمامي": "Front view", "المسقط العلوي": "Top view", "حافة مرئية": "Visible edge", "حافة مخفية": "Hidden edge", "خط مركز": "Centerline", "خط القطع": "Cutting plane", "المقطع": "Section", "تظليل مائل": "Hatching", "البعد المكتوب": "Written dimension", "المسطرة": "Ruler", "الورقة تمددت": "The paper stretched", "من الأمام": "From the front", "من فوق": "From above" },
  facts: [],
  rect: (W, H) => { const a = side(W, H), w = Math.min(W - a, H * 1.1); return [(W + a - w) / 2, 0, w, H]; },
  build(T) {
    const root = new T.Group(), mat = (c) => new T.MeshStandardMaterial({ color: c, roughness: 0.6, side: T.DoubleSide, transparent: true }), half = (m) => { const o = new T.Group(), bx = (x0, x1, y0, y1) => { const b = new T.Mesh(new T.BoxGeometry(x1 - x0, y1 - y0, 0.6), m); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, -0.3); o.add(b); }, s = new T.Shape(); bx(0, 2, 0, 0.5); bx(0.95, 2, 0.5, 0.6);
      s.moveTo(0, 0); s.lineTo(CX - R, 0); s.absarc(CX, 0, R, Math.PI, 0, true); s.lineTo(0.95, 0); s.lineTo(0.95, 0.6); s.lineTo(0, 0.6); const e = new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); e.rotateX(-Math.PI / 2); e.translate(0, 0.5, 0); o.add(new T.Mesh(e, m)); o.position.set(-1, -0.75, 0); root.add(o); return o; };
    const fm = mat(0x4d5f73), back = half(mat(0x4d5f73)), front = half(fm), c = new T.Mesh(new T.ShapeGeometry(new T.Shape(CUT.map((q) => new T.Vector2(...q)))), mat(0xe07b00)); front.scale.z = -1; c.position.z = 0.003; back.add(c); return { root, at: 0, front, fm, c };
  },
  pose(o, p) {
    let d = DIR[0][1]; for (const [t, v] of DIR) { const u = seg(p, t - (t ? 0.08 : 0), t); d = d.map((a, i) => lerp(a, v[i], t ? u : 1)); } const n = Math.hypot(...d), off = seg(p, 0.66, 0.76);
    o.front.position.z = off * 1.5; o.fm.opacity = 1 - 0.62 * (seg(p, 0.45, 0.5) - seg(p, 0.57, 0.61)) - off; o.front.visible = off < 0.99; o.fm.depthWrite = o.fm.opacity > 0.9; o.c.visible = off > 0.02; return { pos: d.map((a) => a / n * 4.9), target: [0, 0, 0], fov: 20 };
  },
  over(g, W, H, p, C, env) {
    const w = side(W, H), z = z1(W, H), T = tags(g, W, H, C, env), s = Math.min(w / 2.72, H / 4.25), st = seg(p, 0.82, 0.92), ox = w / 2 - 1.06 * s, oy = H / 2 + 1.36 * s, k = 1 + 0.1 * st, X = (u) => ox + u * s * k, Y = (v) => oy - v * s, P = (q) => [X(q[0]), Y(q[1])], up = (z) => 2.02 + z;
    const f = seg(p, 0.12, 0.18), tp = seg(p, 0.3, 0.36), hd = seg(p, 0.49, 0.54), cp = seg(p, 0.6, 0.66), sc = seg(p, 0.7, 0.77), ink = (a, b) => (p > a && p < b ? C.accent : C.ink), draw = (q, u, c, l, o) => { if (u > 0.01) line(g, path(q.map(P)).part(0, u), c, l * z, { cap: "butt", ...o }); };
    // the sheet with its frame and its title block
    box(g, X(-0.26), Y(3.42), 2.52 * s * k, 4.12 * s, 2, mix(C.panel, C.ink, 0.07), C.muted, 1.4); for (const q of [[0.62, -0.38, 0.62, -0.7], [1.3, -0.38, 1.3, -0.7], [-0.26, -0.38, 2.26, -0.38], [0.75, -0.54, 1.15, -0.54], [1.42, -0.54, 2.05, -0.54]]) line(g, [P(q), P(q.slice(2))], alpha(C.muted, 0.5), 1.2);
    // the section: hatched where the plane went through metal
    if (sc > 0) { g.save(); g.beginPath(); CUT.forEach((q, i) => (i ? g.lineTo(...P(q)) : g.moveTo(...P(q)))); g.clip(); g.fillStyle = alpha(C.accent, 0.16 * sc); g.fillRect(X(0), Y(1.5), 2 * s * k * sc, 1.5 * s); for (let i = -10; i < 15; i++) line(g, [P([i * 0.145, 0]), P([i * 0.145 + 1.5, 1.5])], alpha(C.accent, i * 0.145 < 2.1 * sc ? 0.75 : 0), 1.3); g.restore(); }
    // the front view, then the top view in line above it
    draw([...L, L[0]], f, ink(0.1, 0.2), 2.8); draw([[0, up(0)], [2, up(0)], [2, up(1.2)], [0, up(1.2)], [0, up(0)]], tp, ink(0.29, 0.38), 2.8); if (tp > 0.6) { draw([[0.95, up(0)], [0.95, up(1.2)]], 1, ink(0.29, 0.38), 2.8); draw([...Array(33)].map((_, i) => [CX + R * Math.cos(i / 32 * PI2), up(0.6) + R * Math.sin(i / 32 * PI2)]), 1, ink(0.29, 0.38), 2.8); }
    if (tp > 0.02 && p < 0.4) for (const u of [0, 0.95, 2]) draw([[u, u < 1 ? 1.5 : 0.6], [u, up(0)]], tp, C.sys, 1.2, { dash: [2, 4] });
    draw([[CX - R, 1.5], [CX - R, 0.5], [CX + R, 0.5], [CX + R, 1.5]], hd, sc > 0.5 ? C.ink : ink(0.48, 0.57), sc > 0.5 ? 2.8 : 2, sc > 0.5 ? {} : { dash: [6 * z, 4 * z] }); const cl = { dash: [13 * z, 4 * z, 3 * z, 4 * z] }; for (const q of [[[CX, 1.72], [CX, 0.32]], [[CX, up(0.22)], [CX, up(0.98)]], [[CX - 0.38, up(0.6)], [CX + 0.38, up(0.6)]]]) draw(q, hd, C.ctrl, 1.5, cl);
    if (cp > 0) { draw([[-0.14, up(0.6)], [2.14, up(0.6)]], cp, C.hyd, 2.6, { dash: [15 * z, 4 * z, 4 * z, 4 * z] }); if (cp > 0.8) for (const u of [-0.12, 2.12]) arrow(g, ...P([u, up(0.6)]), ...P([u, up(0.9)]), C.hyd, 2.6 * z, 9 * z); }
    // the stretched copy against the ruler, which keeps its length
    if (st > 0) { const a = [0, 2].map((u) => X(u)), y = Y(-0.21); g.globalAlpha = st; for (const u of a) { line(g, [[u, Y(-0.04)], [u, Y(-0.3)]], C.muted, 1.2); arrow(g, X(1), y, u, y, C.hyd, 1.8, 8 * z); } const t = ox + 2 * s; box(g, ox - 0.1 * s, Y(-0.4), 2.36 * s, 0.3 * s, 2, mix(C.panel, C.accent, 0.55), C.ink, 1.2); for (let i = 0; i <= 22; i++) line(g, [[ox + i * 0.1 * s, Y(-0.4)], [ox + i * 0.1 * s, Y(i % 5 ? -0.47 : -0.54)]], C.bg, 1.3); g.fillStyle = C.power; g.fillRect(t, Y(-0.4) - 4 * z, a[1] - t, 4 * z); line(g, [[t, Y(0)], [t, Y(-0.4)]], C.power, 1.6, { dash: [3, 3] }); g.globalAlpha = 1; }
    const V = (t) => T(t, (w + W) / 2, H, { at: "t", d: 6, c: C.accent }); T.keep([X(0), Y(1.5), 0.95 * s, 1.5 * s]);
    if (f > 0.8 && p < 0.28) { V("من الأمام"); T("المسقط الأمامي", X(1), Y(0), { at: "b", d: 6, c: C.accent }); T("حافة مرئية", X(1.5), Y(0.6), { at: "t", d: 8, c: C.ink }); } if (tp > 0.8 && p < 0.42) { V("من فوق"); T("المسقط العلوي", X(1), Y(1.78), { at: "c", c: C.accent }); }
    if (hd > 0.8 && p < 0.6) { T("حافة مخفية", X(CX + R), Y(0.9), { at: "r", d: 0.28 * s, c: C.accent, lead: true }); T("خط مركز", X(CX), Y(1.75), { at: "r", d: 8, c: C.ctrl }); } if (cp > 0.8 && p < 0.82) T("خط القطع", X(1.45), Y(up(0.6)), { at: "t", d: 5, c: C.hyd }); if (sc > 0.9 && p < 0.82) { T("المقطع", X(1), Y(0), { at: "b", d: 6, c: C.accent }); T("تظليل مائل", X(1.5), Y(0.6), { at: "t", d: 7, c: C.accent }); }
    if (st > 0.8) { T("البعد المكتوب", X(1), Y(-0.21), { at: "c", c: C.hyd, bg: C.panel, s: 12 }); T("الورقة تمددت", X(1.33), Y(1.78), { at: "c", c: C.power }); T("المسطرة", X(2.3), Y(-0.55), { at: "r", d: 4, c: C.accent }); }
  },
};
