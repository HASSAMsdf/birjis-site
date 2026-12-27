// E176: a rod whose shank is hollowed on both faces (FAA-H-8083-30B Figure 4-9). The front view shows a groove but not its depth, the side view only dashes. The cutting plane B-B takes the lower piece away and
// the cut face, seen the way the arrows look, is an H. On the sheet the face turns on the view (revolved section), then moves aside, larger (removed section); a second cut at A-A gives a smaller H.
import { seg, lerp, alpha, mix, tags, z1, line, label, arrow, poly, box, PI2 } from "../draw.js";
const { sin, cos, PI, hypot } = Math, Y0 = -1.1, Y1 = 0.75, G0 = -0.93, G1 = 0.56, YA = -0.62, YB = 0.27, BIG = [1.14, 0.48, 0.3, 0.21], SML = [-1.28, 0.25, 0.13, 0.15];
const k = (y) => (y - Y0) / (Y1 - Y0), A = (y) => lerp(0.14, 0.3, k(y)), D = (y) => lerp(0.1, 0.2, k(y));
// the outline of the shank cut at y; solid true: no grooves there
const HH = (y, solid) => { const a = A(y), b = D(y), f = a * 0.68, w = solid ? b : b * 0.24; return [[-a, -b], [-f, -b], [-f, -w], [f, -w], [f, -b], [a, -b], [a, b], [f, b], [f, w], [-f, w], [-f, b], [-a, b]]; };
// the object on the left, the sheet beside it
const lay = (W, H) => { const a = Math.min(W * 0.36, H * 0.46), b = Math.min(W - a, H * 1.25); return [(W - a - b) / 2, a, b]; };
export default {
  id: "rod_sections", kind: "explode", dur: 27, three: "prop",
  labels: { "المسقط الأمامي": "Front view", "المسقط الجانبي": "Side view", "المجرى": "Groove", "حافة مخفية": "Hidden edge", "خط القطع": "Cutting plane", "وجه القطع": "Cut face", "مقطع مُدار": "Revolved section", "مقطع منقول": "Removed section" },
  facts: [],
  rect: (W, H) => { const [x, a] = lay(W, H); return [x, 0, a, H]; },
  build(T) {
    const M = (color) => new T.MeshStandardMaterial({ color, roughness: 0.6, side: 2 }), m = M(0x5b6e84), low = M(0x1c2632), hot = new T.MeshBasicMaterial({ color: 0xcf6300, side: 2 }), root = new T.Group();
    const loft = (g, y0, y1, solid) => { const a = HH(y0, solid), b = HH(y1, solid); a.forEach((q, i) => { const j = (i + 1) % 12, v = [], P = [[q, y0], [a[j], y0], [b[j], y1], [b[i], y1]]; for (const n of [0, 1, 2, 0, 2, 3]) v.push(P[n][0][0], P[n][1], P[n][0][1]); const e = new T.BufferGeometry(); e.setAttribute("position", new T.Float32BufferAttribute(v, 3)); e.computeVertexNormals(); g.add(new T.Mesh(e, !solid && i % 6 === 2 ? low : m)); }); };
    const face = (g, y, solid, c) => { const e = new T.ShapeGeometry(new T.Shape(HH(y, solid).map((q) => new T.Vector2(...q)))); e.rotateX(PI / 2); e.translate(0, y, 0); g.add(new T.Mesh(e, c)); };
    const ring = (g, [y, R, r, d]) => { const s = new T.Shape(); s.absarc(0, 0, R, 0, PI2); const h = new T.Path(); h.absarc(0, 0, r, 0, PI2, true); s.holes.push(h); const e = new T.ExtrudeGeometry(s, { depth: 2 * d, bevelEnabled: false, curveSegments: 40 }); e.translate(0, y, -d); g.add(new T.Mesh(e, m)); };
    const [a, b, c] = [0, 1, 2].map(() => { const g = new T.Group(); root.add(g); return g; });
    ring(a, SML); loft(a, Y0, G0, true); face(a, G0, true, m); loft(a, G0, YA); loft(b, YA, YB); loft(c, YB, G1); face(c, G1, true, m); loft(c, G1, Y1, true); ring(c, BIG); face(b, YA, false, hot); face(c, YB, false, hot);
    const pl = new T.Mesh(new T.PlaneGeometry(1.15, 0.9), new T.MeshBasicMaterial({ color: 0xffb23e, transparent: true, opacity: 0.35, side: 2, depthWrite: false })); pl.rotation.x = PI / 2; root.add(pl); return { root, at: 0, a, b, c, pl };
  },
  pose(o, p) {
    const sd = seg(p, 0.13, 0.19) - seg(p, 0.29, 0.34), cb = seg(p, 0.45, 0.51), ca = seg(p, 0.84, 0.9), bk = seg(p, 0.79, 0.83), dn = cb - bk, lk = cb - bk + ca;
    o.a.position.y = -2.6 * (dn + ca); o.b.position.y = -2.6 * dn; o.a.visible = o.a.position.y > -2.55; o.b.visible = o.b.position.y > -2.55; const y = p > 0.8 ? YA : YB, s = p > 0.8 ? ca : cb; o.pl.position.y = y; o.pl.material.opacity = 0.42 * (p > 0.8 ? seg(p, 0.8, 0.83) : seg(p, 0.34, 0.38)) * (1 - s); o.pl.visible = o.pl.material.opacity > 0.01;
    const d = [lerp(lerp(0.32, 1, sd), 0.16, lk), lerp(0.12 * (1 - sd), -1, lk), lerp(lerp(1, 0.02, sd), 0.36, lk)], n = hypot(...d), r = lerp(2.75, 1.75, lk); return { pos: d.map((v, i) => v / n * r + (i === 1 ? lerp(0, y, lk) : 0)), target: [0, lerp(-0.02, y + 0.1, lk), 0], fov: 20 };
  },
  over(g, W, H, p, C, env) {
    const [xo, rw, w] = lay(W, H), x0 = xo + rw, z = z1(W, H), T = tags(g, W, H, C, env), m = 6 * z, s = Math.min((w - 2 * m) / 3.05, (H - 30 * z) / 3.42), cy = H / 2 + 8 * z, X = (u) => x0 + w * u, FX = X(0.555), SX = X(0.88), CX = X(0.2), Y = (y) => cy - (y - 0.045) * s;
    box(g, x0 + m, m, w - 2 * m, H - 2 * m, 3, mix(C.panel, C.ink, 0.07), C.muted, 1.4);
    const ink = (a, b) => (p > a && p < b ? C.accent : C.ink), arc = (x, [y, R], o = 0, a = 0) => [...Array(41)].map((_, i) => { const t = a + o + (PI2 - 2 * o) * i / 40; return [x + sin(t) * R * s, Y(y) + cos(t) * R * s]; }), L = (q, c, l = 1, o = {}) => line(g, q, c, l * z, { cap: "butt", ...o }), hid = { dash: [5 * z, 3 * z] };
    // the front view: visible edges wide, centerlines thin
    const f = ink(-1, 0.11), tb = Math.asin(A(Y1) / BIG[1]), ts = Math.asin(A(Y0) / SML[1]); L(arc(FX, BIG, tb), f, 2.6); L(arc(FX, SML, ts, PI), f, 2.6); L(arc(FX, [BIG[0], BIG[2]]), f, 2.6); L(arc(FX, [SML[0], SML[2]]), f, 2.6);
    for (const e of [-1, 1]) L([[FX + e * A(Y1) * s, Y(BIG[0] - BIG[1] * cos(tb))], [FX + e * A(Y0) * s, Y(SML[0] + SML[1] * cos(ts))]], f, 2.6); const gr = [[-1, G0], [1, G0], [1, G1], [-1, G1]].map(([e, y]) => [FX + e * A(y) * 0.68 * s, Y(y)]); L(gr, f, 2.2, { close: true });
    L([[FX, Y(1.72)], [FX, Y(-1.63)]], C.muted, 1, { dash: [9 * z, 3 * z, 3 * z, 3 * z] }); if (p < 0.12) T("المجرى", FX + A(0) * s, Y(-0.2), { at: "rl", c: C.accent, d: 9 * z });
    // the side view: the grooves are only dashes
    const v = seg(p, 0.18, 0.23); if (v > 0) { g.save(); g.globalAlpha = v; const c = ink(0.17, 0.33); for (const [y, R, r, d] of [BIG, SML]) { L([[SX - d * s, Y(y - R)], [SX + d * s, Y(y - R)], [SX + d * s, Y(y + R)], [SX - d * s, Y(y + R)]], C.ink, 2.6, { close: true }); for (const e of [-r, r]) L([[SX - d * s, Y(y + e)], [SX + d * s, Y(y + e)]], C.muted, 1.5, hid); }
      for (const e of [-1, 1]) { L([[SX + e * D(Y1) * s, Y(BIG[0] - BIG[1])], [SX + e * D(Y0) * s, Y(SML[0] + SML[1])]], C.ink, 2.6); L([[SX + e * D(G1) * s, Y(G1)], [SX + e * D(G1) * 0.24 * s, Y(G1)], [SX + e * D(G0) * 0.24 * s, Y(G0)], [SX + e * D(G0) * s, Y(G0)]], c, 1.9, hid); } g.restore(); }
    // the cuts: a wide line, two arrows, two letters; then the face turns on the view and moves aside, larger
    const cut = (y, n, a, r0, m0) => { const u = seg(p, a, a + 0.05); if (!u) return; const on = p > 0.8 === (n === "A"), c = on ? C.accent : C.ink, yy = Y(y), hw = 0.52 * s; for (const e of [-1, 1]) { L([[FX + e * hw, yy], [FX + e * lerp(hw, A(y) * s + 3 * z, u), yy]], c, 3.6); arrow(g, FX + e * hw, yy + 1, FX + e * hw, yy - 15 * z * u, c, 3 * z, 9 * z); label(g, n, FX + e * hw, yy + 11 * z, { s: 13 * z, w: 700, mono: true, c }); }
      const r = seg(p, r0, r0 + 0.05), mv = seg(p, m0, m0 + 0.06); if (!r) return; const K = s * lerp(1, 1.62, mv), hx = lerp(FX, CX, mv), hy = yy, P = HH(y).map(([a, b]) => [hx + a * K, hy + b * K * r]); poly(g, P, mix(C.panel, C.accent, 0.3), null); g.save(); g.beginPath(); P.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.clip(); for (let i = -9; i < 10; i++) L([[hx + i * 6 * z - 40 * z, hy + 40 * z], [hx + i * 6 * z + 40 * z, hy - 40 * z]], alpha(C.accent, 0.85), 1.1); g.restore(); poly(g, P, null, c, 2.2 * z);
      if (mv > 0.9) label(g, n + "-" + n, CX, hy + D(y) * K + 13 * z, { s: 13 * z, w: 700, mono: true, c }); };
    cut(YB, "B", 0.35, 0.59, 0.71); cut(YA, "A", 0.8, 0.9, 0.93);
    const t = p < 0.17 ? ["المسقط الأمامي", FX] : p < 0.34 ? ["المسقط الجانبي", SX] : p < 0.45 ? ["خط القطع", FX] : p < 0.58 ? 0 : p < 0.71 ? ["مقطع مُدار", FX] : ["مقطع منقول", CX]; if (t) label(g, env.t(t[0]), Math.min(Math.max(t[1], x0 + 52 * z), x0 + w - 52 * z), 20 * z, { s: Math.min(15, 12.5 * z), w: 700, c: C.accent });
    if (p > 0.24 && p < 0.34) T("حافة مخفية", SX - 14 * z, Y(-1.55), { at: "bl", c: C.accent, d: 6 * z }); if (p > 0.5 && p < 0.8) T("وجه القطع", xo + rw / 2, H * 0.1, { at: "c" });
  },
};
