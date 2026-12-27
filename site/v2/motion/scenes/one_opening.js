// E189: one opening of the exhaust valve, followed from the cam's lobe to the valve through two turns of the crankshaft. The front right cylinder's valve gear from the front, built from the same numbers as the aircraft's (CORE, ROCK in
// site/v2/viewer/parts/engine.js; the shapes of valvetrain.js; here in tenths of a millimetre), so the lobe, the lifter, the rod, the arm and the valve move by the true geometry. The lobe here is two circles and their tangents.
// Two dials count the turns, seen from the front like the picture: the crankshaft goes round twice (two rings), the camshaft once, and on them the part of the way on which each valve is open.
import { seg, segLin, lerp, alpha, z1, tags, arrow, line, disc, label, D2R, PI2 } from "../draw.js";
const B = 148, RN = 64, CC = 206, PK = [250, 470], HW = Math.acos((B - RN) / CC) / D2R, A0 = 60, { sin, cos } = Math;
const ang = (p) => [[0, 0.1, 50], [0.1, 0.27, 75], [0.27, 0.41, 20], [0.41, 0.56, 45], [0.56, 0.75, 135], [0.77, 0.98, 395]].reduce((s, [a, b, d]) => s + d * segLin(p, a, b), 0);
const lift = (k, t) => { const d = (t + A0 - PK[k]) / 2; return Math.max(0, CC * cos(d * D2R) + RN - B); }, OR = 0xe88f0c, CS = "عمود الكامات", EV = "صمام العادم";
export default {
  id: "one_opening", kind: "model", dur: 28, three: "prop",
  labels: { [CS]: "Camshaft", "نتوء الكامة": "Cam lobe", "الرافعة": "Lifter", "قضيب الدفع": "Pushrod", "الذراع": "Rocker arm", "المحور": "Shaft", [EV]: "Exhaust valve", "صمام السحب": "Intake valve", "النابضان": "Springs", "عمود المرفق": "Crankshaft" },
  facts: [],
  rect: (W, H) => (W / H > 1.35 ? [0, 0, W * 0.72, H] : [0, 0, W, H * 0.7]),
  build(THREE) {
    const root = new THREE.Group(), at = {}, K = [], mat = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.3, side: 2, ...o }), glass = mat(0x7f8a96, { transparent: true, opacity: 0.16, depthWrite: false }), dark = mat(0x555d66), steel = mat(0x8b949d); root.scale.setScalar(0.001);
    const put = (o, par, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); par.add(o); return o; }, add = (g, m, ...q) => put(new THREE.Mesh(g, m), ...q), grp = (...q) => put(new THREE.Group(), ...q), mark = (k, ...q) => { at[k] = grp(...q); }, two = (q) => q.flatMap((v, i) => (i % 2 ? [] : [new THREE.Vector2(v, q[i + 1])]));
    const lathe = (...q) => new THREE.LatheGeometry(two(q), 30).rotateX(Math.PI / 2), slab = (q, w) => new THREE.ExtrudeGeometry(new THREE.Shape(two(q)), { depth: 2 * w, bevelEnabled: false }).translate(0, 0, -w).rotateY(Math.PI / 2), rod = (r, l) => new THREE.CylinderGeometry(r, r, l, 28).rotateZ(Math.PI / 2);
    const cam = grp(root, 0, 1000); add(rod(112, 1500), steel, cam); add(rod(52, 1070), dark, root, 0, 516, 4155); add(new THREE.BoxGeometry(1180, 820, 770), glass, root, 0, 300, 3340); add(new THREE.BoxGeometry(1180, 420, 260), glass, root, 0, 1000, 560);
    for (const k of [0, 1]) {
      const c = k ? 0x4c7fa6 : 0x99a1a9, m = [0, 1, 2, 3, 4, 5].map(() => mat(c)), x = k ? -300 : 300, r = k ? 235 : 205, f = (90 + PK[k] / 2) * D2R, h = HW * D2R, q = []; for (let j = 0; j < 54; j++) { const a = j < 17 ? f - h + h * j / 8 : f + h + (PI2 - 2 * h) * (j - 17) / 36, n = j < 17; q.push(-(n ? CC * sin(f) + RN * sin(a) : B * sin(a)), n ? CC * cos(f) + RN * cos(a) : B * cos(a)); }
      add(slab(q, 75), m[0], cam, x); const lf = grp(root, x, 1000), pr = grp(root, x, 1000, 745), ar = grp(root, x, 516, 4155), va = grp(root, x, 270), sp = grp(root, x, 270, 3745);
      add(lathe(0, B, 122, B, 122, 184, 98, 198, 98, 738, 0, 738), m[1], lf); add(lathe(0, 0, 36, 0, 36, 3403, 0, 3403), m[2], pr);
      add(slab([-113, -321, -167, -246, -145, -156, -60, -81, -60, 81, -88, 149, -70, 314, -11, 314, -17, 194, 50, 81, 50, -81, -70, -176, -107, -311], 42), m[3], ar); add(rod(95, 230), m[3], ar); add(rod(75, 116), m[3], ar, 0, -246, 145);
      add(lathe(0, 2895, r, 2895, r, 2925, r * 0.8, 2972, r / 2, 3000, 60, 3080, 48, 3140, 48, 4225, 0, 4225), m[4], va); add(lathe(48, 4058, 155, 4075, 155, 4104, 105, 4158, 48, 4158), dark, va); add(lathe(r * 0.8, 2976, r, 2927, r + 32, 2927, r + 32, 3015, r * 0.8, 3015, r * 0.8, 2976), mat(0x2a9a9c), root, x, 270); add(lathe(52, 3180, 75, 3180, 75, 3800, 52, 3800), mat(0xa8842f), root, x, 270);
      for (const R of [131, 88]) add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 57 }, (_, j) => new THREE.Vector3(R * cos(j / 14 * PI2), R * sin(j / 14 * PI2), 317 * j / 56))), 96, 14, 6), m[5], sp);
      K[k] = { m, c, lf, pr, ar, va, sp }; mark("valve" + k, va, 0, 0, 2910); if (!k) { mark("lobe", cam, 380); mark("lift", lf, 98, 0, 480); mark("rod", pr, 40, 0, 1700); mark("arm", ar, 40, 180, 40); mark("axis", root, 530, 516, 4155); mark("spring", sp, 130, 0, 160); mark("t0", ar, 60, 250, 100); mark("t1", ar, 60, 250, 340); mark("b0", root, x, 270, 2850); mark("b1", root, x, 270, 2580); }
    } mark("shaft", cam, -600);
    return { root, at, cam, K };
  },
  pose(o, p) {
    const t = ang(p); o.cam.rotation.x = -(t + A0) / 2 * D2R;
    o.K.forEach((e, k) => { const h = lift(k, t), q = Math.asin(h / 256), v = 145 * cos(q) - 246 * sin(q) - 145; e.lf.position.z = h; e.pr.position.z = 745 + h; e.pr.rotation.x = 0.067 + 0.075 * (1 - cos(q)); e.ar.rotation.x = q; e.va.position.z = v; e.sp.scale.z = 1 + v / 317; if (!k) [[0.1, 0.27], [0.12, 0.27], [0.28, 0.41], [0.42, 0.57], [0.44, 0.57], [0.58, 0.75]].forEach(([a, b], i) => e.m[i].color.setHex(p > a && p < b ? OR : e.c)); });
    // close to the cam, along the rod to the head, then back to see it all: what it looks at, from how far, from which side
    const V = [[0, 0.62, 2.05, 6.1, 0.77, 0.62, 0.15], [0.25, 0.98, 0.42, 2.5, 0.77, 0.48, 0.41], [0.2, 0.8, 2.3, 4.6, 0.74, 0.64, 0.21], [0.15, 0.42, 3.62, 3.2, 0.74, 0.52, -0.43]]; let c = V[0]; for (const [a, b, i, j] of [[0.02, 0.09, 0, 1], [0.27, 0.32, 1, 2], [0.38, 0.44, 2, 3], [0.74, 0.8, 3, 0]]) if (p > a) c = V[i].map((v, n) => lerp(v, V[j][n], seg(p, a, b)));
    return { pos: [0, 1, 2].map((i) => c[i] + c[3] * c[4 + i]), target: c.slice(0, 3), fov: 30 };
  },
  over(g, W, H, p, C, env) {
    const w = W / H > 1.35, z = z1(W, H), G = tags(g, W, H, C, env), t = ang(p), at = (k) => env.at(k) || [0, 0], n = (k, s, a, d, c) => G(s, ...at(k), { at: a, d: d * z, lead: true, ...(c && { c, w: 700 }) }), ar = (a, b, c) => arrow(g, ...at(a), ...at(b), c, 3.4 * z, 9 * z), O = C.accent;
    const box = w ? [W * 0.72, 0, W * 0.28, H] : [0, H * 0.7, W, H * 0.3], R = w ? Math.min(W * 0.09, H * 0.16) : H * 0.105; g.fillStyle = C.panel; g.fillRect(...G.keep(box));
    [[1, "عمود المرفق", 2], [-1, CS, 1]].forEach(([dir, name, turns], i) => {
      const x = W * (w ? 0.86 : i ? 0.72 : 0.28), y = H * (w ? 0.28 + 0.46 * i : 0.87), f = turns / 2, rr = (a) => R - (a >= 360 ? 9 * z : 0), arc = (a, b, c) => { for (const o of [0, 360]) { const s = Math.max(a * f, o) - o, e = Math.min(b * f, o + 360) - o; if (e <= s) continue; g.strokeStyle = c; g.lineWidth = 6 * z; g.beginPath(); g.arc(x, y, rr(o), -dir * s * D2R - Math.PI / 2, -dir * e * D2R - Math.PI / 2, dir > 0); g.stroke(); } };
      arc(0, 720, C.line); for (const [k, c] of [[1, C.ctrl], [0, O]]) { const a = PK[k] - 2 * HW - A0, b = a + 4 * HW; arc(a, b, alpha(c, 0.3)); arc(a, Math.min(b, t), c); }
      const a = t * f, r = rr(a), e = [x - dir * sin(a * D2R) * r, y - cos(a * D2R) * r]; line(g, [[x, y], e], C.ink, 3 * z); disc(g, ...e, 4.5 * z, C.ink); label(g, env.t(name), x, y - R - 14 * z, { s: Math.max(11, G.fs - 1), w: 700 }); if (p > 0.97) label(g, "× " + turns, x, y + R * 0.45, { s: 15 * z, w: 700, mono: true, c: O });
    });
    if (p > 0.08 && p < 0.27) { n("lobe", "نتوء الكامة", "b", 48, p > 0.1 && O); n("lift", "الرافعة", "b", 62, p > 0.12 && O); n("shaft", CS, "t", 22); }
    if (p > 0.32 && p < 0.39) n("rod", "قضيب الدفع", "b", 60, O);
    if (p > 0.44 && p < 0.745) { const u = p < 0.58; n("valve0", EV, "b", 42, u && O); if (u) { n("arm", "الذراع", "t", 40, O); n("axis", "المحور", "l", 26); if (p < 0.565) { ar("t0", "t1", O); ar("b0", "b1", O); } } else { n("spring", "النابضان", "t", 62, O); ar("t1", "t0", C.hyd); ar("b1", "b0", C.hyd); } }
    if (p > 0.81) { n("valve0", EV, "b", 34, O); n("valve1", "صمام السحب", "t", 40, C.ctrl); }
  },
};
