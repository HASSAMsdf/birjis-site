// P132: a wheel in two rings, and the two laws it follows (PHAK ch. 8, IFH ch. 5). Rigidity: the stand leans to the side and forward, the wheel stays level. Precession: a push down on the rim makes the wheel go down
// a quarter turn further on in the direction of rotation. The tilt is worked out from the push (axis change = r x F), not drawn by hand. The same push on a slow wheel tilts it further; and a slow wheel is carried
// away when the stand leans. Three trials: a short veil parts them. The sizes are only drawn.
import { cl, seg, segLin, alpha, z1, tags, arrow, line, disc, D2R, PI2 } from "../draw.js";
const A = 34 * D2R, push = (p) => seg(p, 0.37, 0.39) - seg(p, 0.52, 0.535) + seg(p, 0.62, 0.64) - seg(p, 0.755, 0.77), slow = (p) => p > 0.57;
const tip = (p) => 11 * segLin(p, 0.38, 0.52) * (p < 0.57) + 33 * segLin(p, 0.63, 0.755) * (p > 0.57 && p < 0.8), lean = (p) => seg(p, 0.13, 0.19) - seg(p, 0.27, 0.32), back = (p) => seg(p, 0.2, 0.26) - seg(p, 0.27, 0.32), late = (p) => (p > 0.8) * seg(p, 0.83, 0.95);
const veil = (p) => cl(1 - Math.min(Math.abs(p - 0.57), Math.abs(p - 0.8)) / 0.018, 0, 1);
export default {
  id: "gyro_quarter", kind: "model", dur: 26, three: "prop",
  labels: { "القرص": "Rotor", "حلقتا التعليق": "Gimbals", "القاعدة تميل": "The base leans", "القرص يبقى مستوياً": "The rotor stays level", "الدفعة": "The push", "ينزل هنا": "It goes down here", "ربع دورة": "Quarter turn", "يدور بسرعة": "Spinning fast", "يدور ببطء": "Spinning slowly", "الدفعة نفسها": "The same push", "مال مع القاعدة": "Carried by the base" },
  facts: [],
  build(THREE) {
    const root = new THREE.Group(), at = {}, mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.2, side: THREE.DoubleSide, ...o }), M = { steel: mat(0x8b949d), rim: mat(0x69737e), blue: mat(0x2f78c4), teal: mat(0x1c8f91), dark: mat(0x30363c), amber: mat(0xe88f0c) };
    const G = () => new THREE.Group(), mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; }, ring = (r, t, m) => mesh(new THREE.TorusGeometry(r, t, 12, 72), m), rod = (r, l, m, ax) => { const o = mesh(new THREE.CylinderGeometry(r, r, l, 14), m); if (ax === "x") o.rotation.z = Math.PI / 2; if (ax === "z") o.rotation.x = Math.PI / 2; return o; };
    // the stand: a plate and two posts that carry the outer ring on pins, front and back
    const stand = G(), outer = G(), inner = G(), wheel = G(); stand.add(mesh(new THREE.BoxGeometry(1.7, 0.1, 3.1), M.dark, 0, -1.4, 0)); for (const s of [-1, 1]) { stand.add(mesh(new THREE.BoxGeometry(0.13, 1.5, 0.09), M.steel, 0, -0.65, s * 1.5)); const q = rod(0.045, 0.24, M.steel, "z"); q.position.z = s * 1.42; stand.add(q); }
    const o1 = ring(1.33, 0.05, M.blue); o1.rotation.x = Math.PI / 2; outer.add(o1); for (const s of [-1, 1]) { const q = rod(0.04, 0.2, M.steel, "x"); q.position.x = s * 1.24; outer.add(q); }
    inner.add(ring(1.15, 0.045, M.teal)); inner.add(rod(0.045, 2.26, M.steel));
    // the wheel: a heavy rim, a thin web with holes seen as spokes, one of them coloured
    const prof = [[0.7, -0.13], [0.95, -0.13], [0.95, 0.13], [0.7, 0.13], [0.7, -0.13]].map((q) => new THREE.Vector2(...q)); wheel.add(mesh(new THREE.LatheGeometry(prof, 56), M.rim)); wheel.add(mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.24, 24), M.steel)); for (let i = 0; i < 6; i++) { const s = mesh(new THREE.BoxGeometry(0.62, 0.07, 0.13), i ? M.steel : M.amber); s.position.x = 0.43; const h = G(); h.rotation.y = i * PI2 / 6; h.add(s); if (!i) { const t = mesh(new THREE.BoxGeometry(0.27, 0.275, 0.16), M.amber, 0.825); h.add(t); } wheel.add(h); }
    inner.add(wheel); outer.add(inner); root.add(stand, outer);
    const mark = (k, o, x, y, z) => { const e = new THREE.Object3D(); e.position.set(x, y, z); o.add(e); at[k] = e; }, f = [Math.sin(A), Math.cos(A)], q = [Math.cos(A), -Math.sin(A)];
    mark("f", inner, f[0] * 0.86, 0.15, f[1] * 0.86); mark("f0", inner, f[0] * 0.86, 0.75, f[1] * 0.86); mark("q0", inner, q[0] * 0.86, 0.72, q[1] * 0.86); mark("q", inner, q[0] * 0.86, 0.15, q[1] * 0.86); for (let i = 0; i <= 8; i++) { const a = A + i / 8 * Math.PI / 2; mark("a" + i, inner, Math.sin(a) * 0.86, 0.17, Math.cos(a) * 0.86); }
    mark("wheel", inner, -0.6, 0.14, 0.55); mark("o", outer, -0.94, 0, 0.94);
    return { root, at, stand, outer, inner, wheel };
  },
  pose(o, p) {
    // the stand leans about z and then about x: the outer ring takes back the first, the inner ring the second
    const roll = -24 * D2R * lean(p) - 24 * D2R * late(p), pit = 13 * D2R * back(p), t = tip(p) * D2R, w = 15 * D2R * late(p); o.stand.rotation.set(pit, 0, roll, "XYZ"); o.outer.rotation.set(pit, 0, -Math.asin(Math.sin(t) * Math.cos(A)) - w, "XYZ"); o.inner.rotation.set(-pit - Math.asin(Math.sin(t) * Math.sin(A)) + w * 0.5, 0, 0);
    o.wheel.rotation.y = slow(p) ? p * 34 : p * 150; return { pos: [1.78, 1.8, 5.05], target: [0, -0.33, 0], fov: 34 };
  },
  over(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), a = (k) => env.at(k), f = push(p), ti = Math.max(0, tip(p)), v = veil(p);
    if (f > 0.05) { const s = a("f0"), e = a("f"); arrow(g, ...s, ...e, C.accent, 5 * z, 13 * z); T(slow(p) ? "الدفعة نفسها" : "الدفعة", ...s, { at: "lt", d: 8, c: C.accent, w: 700 }); if (ti > 2.5) { const q = []; for (let i = 0; i <= 8; i++) q.push(a("a" + i)); line(g, q, C.ink, 2.6 * z, { dash: [6, 5] }); const s2 = a("q0"), e2 = a("q"); arrow(g, ...s2, ...e2, C.sys, 5 * z, 13 * z); T("ينزل هنا", ...s2, { at: "rt", d: 8, c: C.sys, w: 700 }); T("ربع دورة", ...q[4], { at: "b", d: 13 }); } }
    else if (p < 0.12) { T("القرص", ...a("wheel"), { at: "tl", d: 26 * z, lead: true }); T("حلقتا التعليق", ...a("o"), { at: "bl", d: 16 * z, lead: true }); }
    else if (p > 0.15 && p < 0.3) { T("القاعدة تميل", 8, H - 14 * z, { at: "r", d: 0 }); T("القرص يبقى مستوياً", 8, 16 * z, { at: "r", d: 0, c: C.hyd, w: 700 }); } else if (late(p) > 0.5) { T("مال مع القاعدة", 8, 16 * z, { at: "r", d: 0, c: C.caution, w: 700 }); }
    T(slow(p) ? "يدور ببطء" : "يدور بسرعة", W - 8, H - 14 * z, { at: "l", d: 0, c: slow(p) ? C.caution : C.muted });
    if (v > 0.02) { g.fillStyle = alpha(C.bg, v); g.fillRect(0, 0, W, H); }
  },
};
