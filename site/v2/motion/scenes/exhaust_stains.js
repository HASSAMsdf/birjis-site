// E199: reading what a leaking exhaust has written on itself. The riser of the front right cylinder, the muffler and its shroud: soot spreading from a failed gasket, a flat grey streak at a badly aligned joint, a stain with no joint near it
// (a crack), then the shroud off and the stain that it was hiding, and the way from there into the cabin. Each stain starts at the opening the gas comes out of and fades away from it.
// Its X is the right wing side and its Z the nose, so the whole is turned over (scale -X) and the camera counts X the other way: without that the picture would be a mirror image.
// Built from the numbers of the aircraft's own parts (site/v2/viewer/parts/powerplant.js: the ports, the four risers, the can; exhaust.js: the shroud and its outlet; centimetres). Where the leaks are and how the stains look is our example.
import { seg, lerp, tags, label, arrow } from "../draw.js";
const N = ["حشية العادم", "أنبوب العادم الصاعد", "غلاف التسخين", "إلى المقصورة", "شق", "سخام عند حشية", "رمادي عند وصلة", "أثر بلا وصلة", "أثر تحت الغلاف", "حشية تالفة", "وصلة مائلة", "شق في المعدن", "عادم في التدفئة"], EN = "Exhaust gasket,Exhaust riser,Heat shroud,To the cabin,Crack,Soot at a gasket,Grey streak at a joint,Stain far from joints,Stain under the shroud,Failed gasket,Tilted joint,Crack in the metal,Exhaust in the heating".split(","), T0 = [0.13, 0.31, 0.47, 0.64, 2], INK = ["#0a0908", "#6c7277"];
export default {
  id: "exhaust_stains", kind: "model", dur: 26, three: "prop", labels: Object.fromEntries(N.map((k, i) => [k, EN[i]])), facts: [],
  rect: (W, H) => (W / H > 1.35 ? [0, 0, W * 0.64, H] : [0, 0, W, H * 0.66]),
  build(THREE) {
    const root = new THREE.Group(), at = {}, P = Math.PI, near = (v) => Math.max(0, v), mat = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.2, side: 2, ...o }), add = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); root.add(o); return o; };
    const curve = (q) => new THREE.CatmullRomCurve3(q.map((a) => new THREE.Vector3(...a))), hose = (q, r) => new THREE.TubeGeometry(curve(q), 80, r, 28), rod = (r, l, n = 28) => new THREE.CylinderGeometry(r, r, l, n), can = (r, l, a = 0, b = 2 * P) => new THREE.CylinderGeometry(r, r, l, 40, 24, b < 6, a, b).rotateX(P / 2);
    const pipe = mat(0x5a4336), steel = mat(0x8b949d), skin = mat(0xb9c1c8, { transparent: true }), O = mat(0xf0a030, { emissive: 0x7a4a10 }), S = []; root.scale.set(-0.05, 0.05, 0.05);
    // a stain on a surface: f(u, x, y, z) gives how far a point is from the leak (0 to 1) and how much of it faces the leak
    const stain = (geo, color, f) => { const q = geo.attributes.position, D = [], C = new THREE.BufferAttribute(new Float32Array(q.count * 4).fill(1), 4); for (let i = 0; i < q.count; i++) D.push(f(geo.attributes.uv.getX(i), q.getX(i), q.getY(i), q.getZ(i))); geo.setAttribute("color", C); add(geo, mat(color, { vertexColors: true, transparent: true, depthWrite: false, side: 0 })); S.push({ D, C }); };
    const riser = (x, e, s) => [[30 * s, -11.5, x], [30 * s, -16.6, x], [28 * s, -25, lerp(x, e, 0.3)], [20 * s, -33.2, lerp(x, e, 0.8)], [9.5 * s, -36.8, e], [5 * s, -38.8, e]], R = riser(20, 10.5, 1), tail = [[1.8, -44, -17.6], [7, -46.8, -16.6], [14, -50, -13.3], [19, -53, -11], [19, -56, -11.6]];
    for (const [x, e, s] of [[20, 10.5, 1], [-7, -5.5, 1], [7, 7, -1], [-20, -12.5, -1]]) {
      add(hose(riser(x, e, s), 1.78), pipe); add(rod(3.1, 0.65).scale(1, 1, 1.45), steel, 29.9 * s, -11.8, x); add(new THREE.BoxGeometry(15, 5, 12), steel, 31 * s, -8.5, x);
      add(rod(2.35, 2.4), steel, 9.5 * s, -36.8, e).rotation.z = -s * (x > 19 ? 1.42 : 1.15); for (const k of [-3.2, 3.2]) add(rod(0.6, 1.6, 6), steel, 29.9 * s, -12.4, x + k);
    }
    add(can(5.85, 32), pipe, 0, -41, -1.8); add(hose(tail, 2.55), pipe); const up = add(can(7, 25.7, P * 0.63, P), skin), low = add(can(7, 25.7, P * 1.63, P), skin); add(hose([[3, -36, -6], [7, -29, -6], [10, -25, -14], [12, -26, -27]], 2.4), skin);
    // the four stains: below the flange, above the joint, round the crack of the tailpipe, on the can under the shroud
    const c = curve(R); stain(hose(R, 1.84), INK[0], (u, x, y, z) => [(u - 0.015) / 0.3, near((x - 29.4) * 0.5 + (z - 20) * 0.45 + 0.1)]); stain(hose(R, 1.86), INK[1], (u, x, y, z) => { const o = c.getPointAt(u); return [(0.85 - u) / 0.24, near((x - o.x) * 0.3 + (z - o.z) * 0.6 - 0.3)]; });
    stain(hose(tail, 2.62), INK[0], (u) => [Math.abs(u - 0.52) / 0.22, 0.8]); stain(can(5.95, 25).translate(0, -41, -1), INK[0], (u, x, y, z) => [Math.hypot((z - 1) / 8, (Math.atan2(y + 41, x) + 0.2) / 0.8), 1]);
    const K = [[[10.9, -47.3, -12.4], [11.9, -49.2, -11.3], [10.3, -49.7, -12.2], [11.8, -51.5, -12.3]], [[5.8, -42.6, -2], [5.9, -41.6, 0.6], [5.7, -43, 1.8], [5.8, -42, 4]]].map((q) => add(hose(q, 0.15), O));
    const jet = (n, m, ...q) => { const path = curve(q); return Array.from({ length: n }, (_, i) => ({ i: i / n, path, m: add(new THREE.SphereGeometry(1, 16, 9), m) })); };
    const J = [jet(5, O, [31, -11.4, 21], [33, -13, 24], [36, -17, 29]), jet(5, O, [10.8, -36.4, 12.6], [14, -36, 17], [18, -37, 22]), jet(5, O, [11, -49.5, -11.7], [7, -53, -8], [1, -56, -7]), jet(18, mat(0xe04030, { emissive: 0x802018 }), [6.4, -42, 1], [6.6, -39.5, -2], [4, -35, -5.6], [6, -30, -6], [9, -25.6, -10], [12, -26, -27])];
    Object.entries({ gk: [31, -12, 22], rs: [28.5, -23, 17], sh: [4, -46.5, 8], ck: [11.9, -49.2, -11.3], ck2: [5.9, -42.4, 3.6], cab: [12, -26, -24] }).forEach(([k, q]) => { at[k] = add(rod(0, 0), O, ...q); }); return { root, at, S, J, K, skin, up, low };
  },
  pose(o, p) {
    const off = seg(p, 0.63, 0.7), a = off * (1 - seg(p, 0.79, 0.85)); o.up.position.set(-3 * a, -41 + 11 * a, -1); o.low.position.set(-3 * a, -41 - 13 * a, -1); o.skin.opacity = 1 - 0.72 * off; o.skin.depthWrite = !off; o.K[0].visible = p > 0.46; o.K[1].visible = off > 0;
    o.S.forEach(({ D, C }, k) => { const g = seg(p, T0[k] + 0.05, T0[k] + 0.15) * 1.3; D.forEach(([d, w], i) => { C.array[i * 4 + 3] = d < -0.02 ? 0 : Math.min(0.96, Math.max(0, g - d) * w * 2.6 * (0.75 + 0.25 * Math.sin(i * 1.7))); }); C.needsUpdate = true; });
    o.J.forEach((L, k) => L.forEach(({ i, path, m }) => { const u = (i + p * (k > 2 ? 6 : 14)) % 1; m.visible = k > 2 ? p > 0.86 : p > T0[k] + 0.05 && p < T0[k + 1]; m.position.copy(path.getPointAt(u)); m.scale.setScalar((k > 2 ? 0.7 : 0.2 + 0.4 * u) * (1.01 - seg(u, 0.85, 1))); }));
    const Q = [[-6, -30, 0, 92, -0.75, -0.1, 0.9], [-30, -15.5, 20, 25, -0.75, -0.35, 1], [-14.5, -34, 12, 25, -0.2, 0.2, 1], [-11, -49, -12, 34, -0.2, -0.35, 1], [-4, -41, -1, 56, -1, -0.12, 0.5], [-6, -36, -6, 62, -1, 0.02, 0.42]]; let c = Q[0]; [0.11, 0.29, 0.45, 0.61, 0.79].forEach((t, i) => { c = c.map((v, n) => lerp(v, Q[i + 1][n], seg(p, t, t + 0.07))); });
    const h = c[3] / Math.hypot(...c.slice(4)); return { pos: [0, 1, 2].map((i) => (c[i] + h * c[4 + i]) * 0.05), target: c.slice(0, 3).map((v) => v * 0.05), fov: 30 };
  },
  over(g, W, H, p, C, env) {
    const w = W / H > 1.35, T = tags(g, W, H, C, env), n = (k, i, a, d, c) => T(N[i], ...env.at(k), { at: a, d, lead: true, ...(c && { c, w: 700 }) }), en = env.lang === "en", X = w ? W * 0.64 : 0, y0 = w ? 0 : H * 0.66, b = W - X, s = Math.max(11, T.fs - 1), x = (u) => (en ? X + u : W - u); g.fillStyle = C.panel; g.fillRect(...T.keep([X, y0, b, H - y0]));
    // what you see, and what it says
    T0.slice(0, 4).forEach((t, i) => { const y = y0 + ((H - y0) / 4) * (i + (w ? 0.36 : 0.5)), now = p < T0[i + 1], c = i > 2 ? C.power : C.accent, o = { s, a: en ? "left" : "right", w: now ? 700 : 500, c: C.ink }; g.globalAlpha = seg(p, t + 0.06, t + 0.1) * (now ? 1 : 0.65);
      g.fillStyle = "#5a4336"; g.fillRect(x(17) - 9, y - 8, 18, 16); g.fillStyle = INK[+(i === 1)]; g.fillRect(x(17) - 9, y - 4, 18, 8); label(g, env.t(N[5 + i]), x(34), y, o); label(g, env.t(N[9 + i]), x(w ? 34 : b * 0.56), y + (w ? s * 1.7 : 0), { ...o, c }); w || arrow(g, x(b * 0.49), y, x(b * 0.53), y, c, 1.8, 5); g.globalAlpha = 1; });
    if (p < 0.11) { n("rs", 1, "l", 20); n("sh", 2, "b", 26); } else if (p > 0.2 && p < 0.29) n("gk", 0, "l", 40); else if (p > 0.53 && p < 0.61) n("ck", 4, "b", 34, C.accent); else if (p > 0.71 && p < 0.79) n("ck2", 4, "b", 40, C.accent); else if (p > 0.88) { n("cab", 3, "t", 26, C.power); n("sh", 2, "b", 24); }
  },
};
