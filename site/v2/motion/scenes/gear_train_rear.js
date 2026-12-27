// E191: the gears in the accessory housing seen from behind. Every mesh turns the direction round (orange: with the crankshaft, blue: against it), the camshaft's gear has twice the teeth and so half the speed; its mark meets the crankshaft gear's
// painted tooth again after two turns. The teeth really mesh: each gear's angle is worked out from the one that drives it. The camshaft's gear on the crankshaft's own gear is PP Figure 1-28; where the others stand, and how many teeth they
// have, is a choice of the picture (the parts' cards say so).
import { cl, seg, segLin, lerp, alpha, z1, tags, line, D2R, PI2 } from "../draw.js";
const M = 37.04, OR = 0xd04a00, BL = 0x1f5fb0, GR = 0x59616a;   // half a tooth's pitch: radius = teeth * M / 2
// teeth, driven by, in which direction from it (degrees from up toward the right), front end and length, with the crankshaft or against it, when it comes in
const Q = [[18, -1, 0, -210, 270, 1, 0], [36, 0, 0, 0, 60, 0, 0.13], [19, 0, 46.8, -210, 150, 0, 0.39], [19, 0, -46.8, -210, 150, 0, 0.39], [18, 2, 50, -210, 150, 1, 0.43], [18, 3, -50, -210, 150, 1, 0.43], [18, 0, 180, 0, 60, 0, 0.55], [10, -2, 0, -330, 200, 0, 0.55], [10, 7, 180, -330, 200, 1, 0.59]];
const turn = (p) => 360 * (segLin(p, 0, 0.11) + 2 * segLin(p, 0.14, 0.35) + segLin(p, 0.38, 0.53) + segLin(p, 0.55, 0.71)), wrong = (p) => seg(p, 0.79, 0.83) - seg(p, 0.87, 0.91), T = ["ترس عمود المرفق", "ترس عمود الكامات", "ترس وسيط", "ترس المغناطيس", "ترسا مضخة الزيت", "العلامتان", "لا تلتقيان"];
let near = 1;   // a square stage: the camera comes closer, the case is as high as it is wide (rect runs before pose in every picture, so this depends on the stage alone)
export default {
  id: "gear_train_rear", kind: "model", dur: 30, three: "prop", labels: Object.fromEntries(T.map((t, i) => [t, ["Crankshaft gear", "Camshaft gear", "Idler gear", "Magneto gear", "Oil pump gears", "The marks", "They do not meet"][i]])), facts: [],
  rect: (W, H) => ((near = Math.min(1, W / H / 1.6) * Math.max(1, (0.96 * H) / W)), [0, 0, W, H]),
  build(THREE) {
    const root = new THREE.Group(), at = {}, mat = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.25, side: 2, ...o }), glass = mat(0x8a96a3, { transparent: true, opacity: 0.14, depthWrite: false }), add = (g, m, par, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); par.add(o); return o; }, mk = new THREE.MeshBasicMaterial({ color: 0xffffff }), rod = (r, l) => new THREE.CylinderGeometry(r, r, l, 30).rotateZ(Math.PI / 2); root.scale.setScalar(0.001);
    const cut = (s, x0, l) => new THREE.ExtrudeGeometry(s, { depth: l, bevelEnabled: false, curveSegments: 40 }).translate(0, 0, x0).rotateY(Math.PI / 2), G = [];
    Q.forEach(([n, d, dir, x0, l, w, t], i) => {
      const r = n * M / 2, g = new THREE.Group(), s = new THREE.Shape(), m = mat(GR), D = d < 0 ? { y: d < -1 ? G[6].y : 0, z: 0, r: -r } : G[d], y = D.y + Math.cos(dir * D2R) * (D.r + r), z = D.z + Math.sin(dir * D2R) * (D.r + r), h = new THREE.Path();
      for (let k = 0; k < n; k++) for (const [e, a] of [[-0.29, r - 38], [-0.15, r + 30], [0.15, r + 30], [0.29, r - 38]]) { const u = (k + e) / n * PI2, v = [-Math.sin(u) * a, Math.cos(u) * a]; k || a > r || e > 0 ? s.lineTo(...v) : s.moveTo(...v); }
      if (r > 300) for (let k = 0; k < 5; k++) { const c = new THREE.Path(), u = (k + 0.5) / 5 * PI2; c.absarc(Math.sin(u) * r * 0.56, Math.cos(u) * r * 0.56, r * 0.17, 0, PI2); s.holes.push(c); } else { h.absarc(0, 0, 45, 0, PI2); s.holes.push(h); }
      g.position.set(0, y, z); root.add(g); add(cut(s, x0, l), m, g); G.push({ g, m, y, z, r, n, d, dir, w, t }); const e = new THREE.Object3D(); e.position.set(x0, 0, 0); g.add(e); at["g" + i] = e;
      const a = new THREE.Group(), q = w ? 1 : -1, R = r * (r > 300 ? 0.76 : 0.62), k = r > 300 ? 1 : 0.7, b = 0.8; a.position.set(x0 - 25, y, z); for (const v of [new THREE.TorusGeometry(R, 19 * k, 8, 30, 2 * b).rotateZ(Math.PI / 2 - b), new THREE.ConeGeometry(58 * k, 135 * k, 16).rotateZ(-q * (Math.PI / 2 + b)).translate(q * R * Math.sin(b + 0.1), R * Math.cos(b + 0.1), 0)]) add(v.rotateY(-Math.PI / 2), mk, a); root.add(a); G[i].a = a;
    });
    // the painted tooth and the mark on the camshaft's gear; the two shafts going forward; the pump's shaft and case, the housing
    const P = G[0], K = G[1]; add(new THREE.BoxGeometry(290, 30, 42), mk, P.g, -70, P.r + 24); add(new THREE.SphereGeometry(38, 16, 12), mk, K.g, -4, -K.r + 78); for (const [r, i] of [[120, 0], [95, 1]]) add(rod(r, 900), mat(0x7c858e), root, 480, G[i].y); add(rod(45, 420), mat(0x7c858e), root, -100, G[6].y);
    const o = new THREE.Shape(); o.absellipse(0, (G[7].y + G[8].y) / 2, 260, 440, 0, PI2); add(cut(o, -350, 240), glass, root); const h = new THREE.Shape(); h.moveTo(-1450, 1300); h.quadraticCurveTo(0, 2100, 1450, 1300); h.quadraticCurveTo(1350, -300, 560, -1450); h.lineTo(-560, -1450); h.quadraticCurveTo(-1350, -300, -1450, 1300); const cover = add(cut(h, 70, 60), mat(0x59636e, { transparent: true, opacity: 0.35 }), root);
    return { root, at, G, cover };
  },
  pose(o, p) {
    const A = turn(p) * D2R, a = []; o.G.forEach((e, i) => { const W = PI2 / e.n, D = o.G[e.d], d = e.dir * D2R; a[i] = i ? (e.d < 0 ? a[6] : d + Math.PI + ((d - a[e.d]) * D.n / PI2 - 0.5) * W) : A; e.g.rotation.x = a[i] + (i === 1 && p > 0.85 ? -W : 0); e.g.position.x = i === 1 ? 420 * wrong(p) : 0; const on = p > e.t; e.m.color.setHex(on ? (e.w ? OR : BL) : GR); e.a.visible = on && p < 0.73 && (i < 7 || p > 0.55); });
    const u = seg(p, 0.12, 0.17) * (1 - seg(p, 0.36, 0.4)), q = seg(p, 0.53, 0.58) * (1 - seg(p, 0.7, 0.75)), v = seg(p, 0.72, 0.78), w = 1 - Math.max(u, v), k = near * lerp(lerp(lerp(6.6, 5.2, u), 3.5, q), 2.3, v), y = lerp(lerp(lerp(0.2, 0.42, u), -0.62, q), 0.4, v); for (const i of [2, 3, 4, 5]) { const m = o.G[i].m; m.transparent = v > 0; m.opacity = 1 - 0.82 * v; } return { pos: [-k, y + 0.12 * k * w, 0.14 * k * w], target: [0, y, 0], fov: 30 };
  },
  over(g, W, H, p, C, env) {
    const z = z1(W, H), L = tags(g, W, H, C, env), at = (k) => env.at("g" + k) || [0, 0], n = (k, t, dx, dy, c) => { const q = at(k), e = [q[0] + dx * z, q[1] + dy * z]; line(g, [q, e], alpha(c, 0.85), 1.4 * z); L(T[t], ...e, { at: "c", c, w: 700 }); }, O = C.accent, B = C.ctrl;
    if (p < 0.12) n(0, 0, 84, 74, O); else if (p > 0.16 && p < 0.37) { n(0, 0, 100, 70, O); n(1, 1, 96, -88, B); if (p > 0.345) for (const [i, t, c] of [[0, "× 2", O], [1, "× 1", B]]) L(t, ...at(i), { raw: true, at: "c", s: 17 * z, mono: true, c }); }
    else if (p > 0.41 && p < 0.53) { n(2, 2, 34, 118, B); if (p > 0.44) n(5, 3, 14, -76, O); } else if (p > 0.57 && p < 0.71) n(8, 4, -104, 20, O);
    else if (p > 0.77) { const q = at(0), bad = p > 0.92, y = q[1] - 80 * z; L(T[bad ? 6 : 5], W * 0.78, H * 0.5, { at: "c", w: 700, c: bad ? C.power : C.ink }); }
  },
};
