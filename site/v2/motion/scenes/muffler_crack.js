// E080: the muffler with its heat shroud. Closed it looks sound; inside it outside air warms on the muffler's wall, and a crack in that wall puts exhaust into the cabin's air.
// The shroud comes off cold, the deposits show the crack, the soap test shows its bubbles. Our own drawing of the idea, not the aircraft's part drawing.
import { seg, lerp, alpha, tags } from "../draw.js";
export default {
  id: "muffler_crack", kind: "explode", dur: 24, three: "prop",
  labels: { "من الأسطوانات": "From the cylinders", "غلاف التسخين": "Heat shroud", "أنبوب العادم الخلفي": "Tailpipe", "هواء خارجي": "Outside air", "إلى المقصورة": "To the cabin", "جدار الكاتم": "Muffler wall", "شق": "Crack", "أول أكسيد الكربون": "Carbon monoxide", "ترسبات رمادية فاتحة": "Light gray deposits", "هواء بضغط منخفض": "Low-pressure air", "فقاعات": "Bubbles" },
  facts: [],
  build(THREE) {
    const root = new THREE.Group(), at = {}, mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.2, side: THREE.DoubleSide, ...o }), add = (g, m, par = root) => { const o = new THREE.Mesh(g, m); par.add(o); return o; }, V = (q) => new THREE.Vector3(...q), mark = (k, x, y, z, par = root) => { const e = new THREE.Object3D(); e.position.set(x, y, z); par.add(e); at[k] = e; };
    const hot = mat(0x474543), tube = (q, r, m) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q.map(V)), 40, r, 16), m);
    // the muffler, its four risers and the tailpipe
    const mg = new THREE.LatheGeometry([[-0.98, 0.001], [-0.97, 0.16], [-0.9, 0.27], [-0.8, 0.3], [0.8, 0.3], [0.9, 0.27], [0.97, 0.16], [0.98, 0.001]].map((v) => new THREE.Vector2(v[1], v[0])), 44); mg.rotateZ(-Math.PI / 2); add(mg, hot); for (const s of [-1, 1]) for (const z of [-1, 1]) { const x = s * 0.88, y = 0.72, w = z * 0.4; tube([[s * 0.76, 0.1, z * 0.12], [s * 0.76, 0.36, z * 0.16], [s * 0.84, 0.54, z * 0.32], [x, y, w]], 0.085, hot); add(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 24), hot).position.set(x, y, w); }
    tube([[0.9, 0, 0], [1.1, -0.02, 0], [1.24, -0.18, 0], [1.26, -0.4, 0], [1.26, -0.68, 0]], 0.115, hot);
    // the shroud: an upper half with the outlet to the cabin, a lower half with the inlet
    const skin = mat(0x8f969e, { transparent: true }), half = (s) => { const o = new THREE.Group(), g = new THREE.CylinderGeometry(0.44, 0.44, 1.12, 40, 1, true, s > 0 ? 0 : Math.PI, Math.PI); g.rotateZ(Math.PI / 2); add(g, skin, o); for (const x of [-0.56, 0.56]) { const e = new THREE.RingGeometry(0.31, 0.44, 40, 1, s > 0 ? 0 : Math.PI, Math.PI); e.rotateY(Math.PI / 2); e.translate(x, 0, 0); add(e, skin, o); } const st = new THREE.CylinderGeometry(0.1, 0.1, 0.34, 24, 1, true); st.translate(s * 0.34, s * 0.58, 0); add(st, skin, o); root.add(o); return o; };
    const up = half(1), low = half(-1); mark("shroud", 0, 0, 0.44, up); mark("out", 0.34, 0.75, 0, up); mark("in", -0.34, -0.75, 0, low);
    // the crack in the wall under the shroud, with what the leaking gas has left round it
    const ck = tube([[-0.17, 0.42], [-0.1, 0.32], [-0.05, 0.4], [0.02, 0.28], [0.08, 0.34], [0.15, 0.22]].map(([x, a]) => [x, Math.sin(a) * 0.31, Math.cos(a) * 0.31]), 0.012, mat(0x0a0605)), dg = new THREE.SphereGeometry(1, 40, 24); dg.scale(0.55, 0.16, 0.11); dg.translate(0, 0, 0.2); dg.rotateX(-0.32); const dep = add(dg, mat(0xd2d5d0, { roughness: 1, transparent: true }));
    mark("crack", 0, 0.1, 0.29); mark("wall", -0.4, 0.1, 0.28); mark("tail", 1.26, -0.62, 0); mark("riser", -0.84, 0.54, 0.32);
    // the air's drops: cold outside, warm along the wall, red once exhaust is in them
    const M = [0x2f7fd6, 0xe08a10, 0xd92a1c].map((c) => mat(c, { emissive: c, emissiveIntensity: 0.4 })), ball = new THREE.SphereGeometry(1, 12, 9), drops = [], gas = [], bub = [], push = (n, a, m) => { for (let i = 0; i < n; i++) a.push(add(ball, m)); }; push(42, drops, M[0]); push(14, gas, M[2]); push(9, bub, mat(0xdff2ff, { transparent: true, opacity: 0.7, roughness: 0.1 }));
    return { root, at, up, low, skin, hot, M, drops, gas, bub, ck, dep };
  },
  pose(o, p) {
    const run = seg(p, 0.02, 0.06) * (1 - seg(p, 0.6, 0.63)), see = seg(p, 0.17, 0.23), off = seg(p, 0.64, 0.73), leak = p > 0.42 && p < 0.61, test = p > 0.84, k = p * 9;
    o.up.position.set(0, off, -off * 0.5); o.low.position.set(0, -off, -off * 0.3); o.up.visible = o.low.visible = off < 0.985; o.skin.opacity = (1 - 0.78 * see) * (1 - seg(p, 0.7, 0.73)); o.hot.emissive.setHex(0xb83000); o.hot.emissiveIntensity = 0.6 * run;
    // where a drop is on its way: up through the inlet, round the muffler inside the shroud, out by the outlet
    const way = (u, d) => { if (u < 0.24) return [d - 0.34, lerp(-0.9, -0.37, u / 0.24), d]; if (u < 0.76) { const t = (u - 0.24) / 0.52, a = lerp(-Math.PI / 2, Math.PI / 2, t); return [lerp(-0.34, 0.34, t) + d + d * 2 * Math.cos(a), Math.sin(a) * 0.37, Math.cos(a) * 0.37]; } return [d + 0.34, lerp(0.37, 0.9, (u - 0.76) / 0.24), d]; };
    o.drops.forEach((m, i) => { const l = i % 3 - 1, u = (Math.floor(i / 3) / 14 + k * 0.42 + l * 0.02) % 1, a = seg(p, 0.19, 0.24); m.visible = p > 0.19 && p < 0.62; m.position.set(...way(u, l * 0.045)); m.scale.setScalar(0.026 * a); m.material = o.M[u < 0.42 ? 0 : 1]; });
    // the exhaust: out at the crack, into the air of the shroud and on to the cabin
    o.gas.forEach((m, i) => { const u = (i / 14 + k * 0.42) % 1, t = 0.5 + 0.5 * u, w = way(t, (i % 3 - 1) * 0.04), b = seg(u, 0, 0.16), c = [0.02 + ((i * 5) % 7 - 3) * 0.035, 0.1, 0.29]; m.visible = leak; m.position.set(lerp(c[0], w[0], b), lerp(c[1], w[1], b), lerp(c[2], w[2], b)); m.scale.setScalar(0.033 * seg(p, 0.42, 0.46)); });
    // the test: air pushed in at the tailpipe, soap on the crack
    const s = seg(p, 0.84, 0.88); o.bub.forEach((m, i) => { const u = (i * 0.381 + p * 6) % 1, x = -0.2 + ((i * 4) % 9) * 0.05, a = 0.33 - x * 0.6 + (i % 2 ? 0.12 : -0.12); m.visible = test; const r = (0.02 + 0.055 * u) * s; m.position.set(x, Math.sin(a) * (0.3 + r * 0.9), Math.cos(a) * (0.3 + r * 0.9)); m.scale.setScalar(Math.max(r, 1e-4)); });
    if (test) o.drops.slice(0, 8).forEach((m, i) => { const u = (i / 8 + p * 5) % 1; m.visible = true; m.material = o.M[0]; m.position.set(1.26, lerp(-0.9, -0.62, u), 0); m.scale.setScalar(0.03 * s); });
    o.ck.visible = p > 0.41; o.dep.visible = off > 0.1; o.dep.material.opacity = off * (test ? 0.3 : 0.75);
    const back = seg(p, 0.84, 0.88), n = seg(p, 0.7, 0.78) * (1 - back), d = lerp(3.35, 2.35, n), a = lerp(0.3, 0.1, n), tx = lerp(0.16, 0.05, n); return { pos: [tx + Math.sin(a) * d, 0.45, Math.cos(a) * d], target: [tx, lerp(0, 0.05, n) - 0.1 * back, 0], fov: 32 };
  },
  over(g, W, H, p, C, env) {
    const T = tags(g, W, H, C, env), n = (k, t, o) => { const v = env.at(k); if (v) T(t, ...v, { bg: alpha(C.bg, 0.8), ...o }); };
    const ck = (at, d) => n("crack", "شق", { at, d }), out = (t, c) => n("out", t, { at: "l", d: 20, c });
    if (p < 0.17) { n("shroud", "غلاف التسخين", { at: "c" }); n("riser", "من الأسطوانات", { at: "r", d: 16 }); n("tail", "أنبوب العادم الخلفي", { at: "l", d: 24 }); }
    else if (p < 0.44) { n("in", "هواء خارجي", { at: "l", d: 20, c: C.fuel }); out("إلى المقصورة", C.accent); if (p > 0.24) n("wall", "جدار الكاتم", { at: "c" }); }
    else if (p < 0.61) { ck("b", 26); out("أول أكسيد الكربون", C.power); } else if (p > 0.75 && p < 0.84) { n("crack", "ترسبات رمادية فاتحة", { at: "b", d: 58 }); ck("t", 44); }
    else if (p > 0.87) { n("crack", "فقاعات", { at: "b", d: 36 }); n("tail", "هواء بضغط منخفض", { at: "l", d: 26, c: C.fuel }); }
  },
};
