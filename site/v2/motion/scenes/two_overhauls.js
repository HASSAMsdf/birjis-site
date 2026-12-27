// E215: a flat four-cylinder engine opened twice. First only the cylinders come off and the crankcase stays shut; then the case itself parts and everything in it comes out.
// Below it two counts of hours: the total never goes back, the time since overhaul starts again only after the second job. Our own drawing of the idea, not the maker's parts.
import { seg, segLin, lerp, z1, tags, bar, label } from "../draw.js";
const S = [[1, 0.55], [-1, 0.2], [1, -0.2], [-1, -0.55]];   // side and place along the crank of each cylinder
const top = (p) => 1 - seg(p, 0.43, 0.52), maj = (p) => 1 - seg(p, 0.85, 0.93);
export default {
  id: "two_overhauls", kind: "explode", dur: 24, three: "prop",
  labels: { "الأسطوانات": "Cylinders", "المكابس وحلقاتها": "Pistons and rings", "علبة المرفق": "Crankcase", "علبة المرفق مغلقة": "Crankcase closed", "عمود المرفق": "Crankshaft", "عمود الكامات": "Camshaft", "الملحقات": "Accessories", "الساعات الكلية": "Total time", "منذ العَمرة": "Since overhaul" },
  facts: [],
  rect: (W, H) => (W / H > 1.35 ? [0, 0, W * 0.7, H] : [0, 0, W, H * 0.77]),
  build(THREE) {
    const root = new THREE.Group(), at = {}, mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0.2, side: THREE.DoubleSide, ...o });
    const M = { cyl: mat(0x6d757e), pis: mat(0xa9b0b8), core: mat(0xb9c0c8), hull: mat(0x454c54), acc: mat(0x1f63b0), pipe: mat(0x5a4032), brg: mat(0x1c9ea0), dark: mat(0x22262b) };
    const grp = (par = root) => { const o = new THREE.Group(); par.add(o); return o; }, add = (geo, m, par, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); par.add(o); return o; }, bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    const cx = (r, l, n = 30) => { const q = new THREE.CylinderGeometry(r, r, l, n); q.rotateZ(Math.PI / 2); return q; }, cz = (r, l, n = 30, a = 0, b = 6.2832) => { const q = new THREE.CylinderGeometry(r, r, l, n, 1, false, a, b); q.rotateX(Math.PI / 2); return q; }, mark = (k, o, x, y, z) => { const e = new THREE.Object3D(); e.position.set(x, y, z); o.add(e); at[k] = e; };
    // the crankcase: two halves that meet on the crank's own line, webs inside, half of each main bearing in each
    const half = [1, -1].map((s) => { const o = grp(); add(bx(0.06, 0.72, 1.5), M.hull, o, s * 0.29, 0.06); add(bx(0.27, 0.06, 1.5), M.hull, o, s * 0.14, 0.42); add(bx(0.27, 0.06, 1.5), M.hull, o, s * 0.14, -0.3); for (const z of [-0.72, 0, 0.72]) { add(bx(0.29, 0.7, 0.06), M.hull, o, s * 0.145, 0.06, z); add(cz(0.1, 0.1, 20, s > 0 ? 0 : Math.PI, Math.PI), M.brg, o, 0, 0, z); } add(cz(0.16, 0.2, 24, s > 0 ? 0 : Math.PI, Math.PI), M.hull, o, 0, 0, 0.84); return o; });
    const sump = grp(); add(bx(0.5, 0.16, 1.2), M.hull, sump, 0, -0.42);
    // the crank with its four throws, its gear and the flange of the propeller; above it the cam at half its speed
    const crank = grp(); for (const [a, b] of [[0.66, 1.12], [0.31, 0.44], [-0.09, 0.09], [-0.44, -0.31], [-0.92, -0.66]]) add(cz(0.06, b - a), M.core, crank, 0, 0, (a + b) / 2); add(cz(0.2, 0.05), M.core, crank, 0, 0, 1.13); add(cz(0.1, 0.06, 14), M.core, crank, 0, 0, -0.86);
    S.forEach(([, z], i) => { const y = i % 3 ? -0.13 : 0.13; add(cz(0.05, 0.16), M.core, crank, 0, y, z); for (const e of [-0.09, 0.09]) add(bx(0.1, 0.3, 0.05), M.core, crank, 0, y * 0.45, z + e); });
    const cam = grp(); add(cz(0.03, 1.66), M.core, cam, 0, 0.3, -0.05); add(cz(0.2, 0.05, 28), M.core, cam, 0, 0.3, -0.86); for (let i = 0; i < 8; i++) add(cz(0.052, 0.05), M.core, cam, 0, i % 3 ? 0.32 : 0.28, 0.62 - i * 0.18);
    const acc = grp(); add(bx(0.52, 0.88, 0.2), M.hull, acc, 0, 0.11, -1); for (const s of [-1, 1]) { add(cz(0.09, 0.26), M.acc, acc, s * 0.15, 0.26, -1.22); add(bx(0.13, 0.13, 0.1), M.dark, acc, s * 0.15, 0.26, -1.36); } add(cz(0.08, 0.22), M.dark, acc, 0, 0, -1.2);
    // each cylinder: barrel with fins, head, rocker box cover; then its piston with rings; the pipes under it
    const U = S.map(([s, z]) => { const c = grp(), q = grp(), r = grp(), t = grp(); add(cx(0.155, 0.46), M.cyl, c, s * 0.53, 0, z); add(cx(0.2, 0.2), M.cyl, c, s * 0.83, 0, z); for (let i = 0; i < 11; i++) add(cx(i > 6 ? 0.24 : 0.215, 0.018), M.cyl, c, s * (0.4 + i * 0.05), 0, z); add(bx(0.09, 0.26, 0.3), M.cyl, c, s * 0.97, 0, z);
      add(cx(0.14, 0.17), M.pis, q, s * 0.52, 0, z); for (let i = 0; i < 3; i++) add(cx(0.144, 0.012), M.dark, q, s * (0.5 + i * 0.035), 0, z); add(bx(0.4, 0.05, 0.06), M.core, r, s * 0.28, 0, z);
      for (const e of [-0.09, 0.09]) { const k = new THREE.CatmullRomCurve3([[0.84, -0.18, z + e], [0.84, -0.38, z + e], [0.62, -0.5, z * 0.9 + e], [0.24, -0.52, z * 0.8 + e]].map((v) => new THREE.Vector3(v[0] * s, v[1], v[2]))); add(new THREE.TubeGeometry(k, 20, 0.035, 10), e < 0 ? M.pipe : M.core, t); } return { s, c, q, r, t }; });
    mark("cyl", U[1].c, -0.8, 0.22, 0.2); mark("pis", U[0].q, 0.55, -0.12, 0.6); mark("case", half[0], 0.05, 0.45, -0.45); mark("half", half[0], 0.3, 0.1, 0.75); mark("crank", crank, 0, 0, 1.14); mark("cam", cam, 0, 0.33, -0.1); mark("acc", acc, 0.15, 0.3, -1.4);
    const base = {}; for (const k in M) base[k] = M[k].color.clone(); return { root, at, half, sump, crank, cam, acc, U, M, base, hot: new THREE.Color(0xd98200) };
  },
  pose(o, p) {
    const j = p > 0.57, bk = j ? maj(p) : top(p), g = (a, b) => (j ? seg(p, a + 0.45, b + 0.45) : seg(p, a, b)) * bk, pi = g(0.14, 0.19), cy = g(0.18, 0.26), ps = g(0.27, 0.34), sp = j ? seg(p, 0.71, 0.79) * bk : 0, ac = j ? seg(p, 0.66, 0.73) * bk : 0;
    o.U.forEach((u) => { u.t.position.y = -0.36 * pi; u.t.visible = pi < 0.97; u.c.position.x = u.s * (0.72 * cy + 0.62 * sp); u.q.position.x = u.s * (0.3 * ps + 0.62 * sp); u.r.position.x = u.s * 0.5 * sp; });
    o.half.forEach((h, i) => { h.position.x = (i ? -1 : 1) * 0.62 * sp; }); o.sump.position.y = -0.5 * sp; o.cam.position.y = 0.55 * sp; o.acc.position.z = -0.6 * ac; o.crank.position.z = 0.25 * sp;
    // amber: what has been renewed and checked
    const a = seg(p, 0.27, 0.36) * (1 - seg(p, 0.58, 0.63)), b = seg(p, 0.85, 0.95); for (const k in o.M) o.M[k].color.copy(o.base[k]).lerp(o.hot, 0.85 * (k === "cyl" || k === "pis" ? a + b : k === "pipe" || k === "dark" ? 0 : b));
    const w = Math.max(cy, sp), d = 3.4 + 1.1 * w + 1.1 * sp, an = 0.62 - 0.12 * sp; return { pos: [Math.sin(an) * d * 0.86, (0.5 + 0.16 * sp) * d, Math.cos(an) * d * 0.86], target: [0, 0.1 * sp - 0.04, -0.08 - 0.1 * sp], fov: 30 };
  },
  over(g, W, H, p, C, env) {
    const wide = W / H > 1.35, z = z1(W, H), T = tags(g, W, H, C, env), x = wide ? W * 0.72 : 12, w = wide ? W * 0.26 : W - 24, y = wide ? H * 0.5 - 62 * z : H * 0.79, h = 17 * z, n = (k, t, o) => { const q = env.at(k); if (q) T(t, q[0], q[1], { lead: true, d: 26 * z, ...o }); };
    const run = 0.14 * segLin(p, 0.52, 0.57), tot = 0.52 + run + 0.09 * segLin(p, 0.945, 0.99), since = (0.52 + run) * (1 - seg(p, 0.92, 0.945)) + 0.09 * segLin(p, 0.945, 0.99);
    T.keep(wide ? [x, y, w, 130 * z] : [0, y, W, H - y]); [["الساعات الكلية", tot, C.sys], ["منذ العَمرة", since, C.accent]].forEach(([t, v, c], i) => { const Y = y + i * (wide ? 66 * z : 38 * z), lw = 104 * z; if (wide) { label(g, env.t(t), x + w / 2, Y + 8, { s: T.fs, w: 600, mw: w }); bar(g, x, Y + 22, w, h, v, C, { c }); } else { label(g, env.t(t), W - 12 - lw / 2, Y + 14 * z, { s: T.fs, w: 600, mw: lw }); bar(g, x, Y + 14 * z - h / 2, w - lw - 8, h, v, C, { c }); } });
    if (p < 0.13 || (p > 0.3 && p < 0.43)) { n("cyl", "الأسطوانات", { at: "tl", c: p > 0.3 ? C.accent : C.ink }); n("case", p > 0.3 ? "علبة المرفق مغلقة" : "علبة المرفق", { at: "t" }); }
    if (p > 0.33 && p < 0.43) n("pis", "المكابس وحلقاتها", { at: "b", c: C.accent });
    if (p > 0.79 && p < 0.86) { n("half", "علبة المرفق", { at: "b", d: 34 * z }); n("crank", "عمود المرفق", { at: "b" }); n("cam", "عمود الكامات", { at: "t" }); n("acc", "الملحقات", { at: "r" }); }
  },
};
