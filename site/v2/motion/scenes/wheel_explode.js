// E058: a split main wheel comes off its axle and apart, piece by piece in the order of the lesson, then goes back in the reverse order.
// Our own drawing of the idea (a light aircraft's split wheel): the shapes are not the aircraft's part drawings.
import { cl, seg, lerp, alpha, label, line, boxes } from "../kit.js";
// where each piece goes (along the axle, + is outboard), when it leaves and when it comes back: the way back is the way out in reverse
// (the air is the exception: out before the axle nut is touched, back in once the bolts are tight and before the wheel goes on the axle)
const GO = { fairing: [2.6, 0.05, 0.115, 0.98, 0.997], air: [1, 0.15, 0.2, 0.918, 0.934], brake: [1, 0.275, 0.325, 0.97, 0.982], pin: [1.0, 0.375, 0.415, 0.962, 0.971], nut: [0.95, 0.415, 0.465, 0.951, 0.963], wheel: [0.86, 0.475, 0.545, 0.936, 0.952], bolts: [0.75, 0.575, 0.625, 0.9, 0.915], outer: [0.6, 0.635, 0.7, 0.88, 0.9], tyre: [0, 0.635, 0.7, 0.88, 0.9], inner: [-0.5, 0.635, 0.7, 0.88, 0.9], coneO: [0.42, 0.73, 0.8, 0.86, 0.88], sealO: [0.66, 0.73, 0.8, 0.86, 0.88], coneI: [-0.36, 0.73, 0.8, 0.86, 0.88], sealI: [-0.56, 0.73, 0.8, 0.86, 0.88] };
const on = (k, p) => seg(p, GO[k][1], GO[k][2]) * (1 - seg(p, GO[k][3], GO[k][4])), off = (k, p) => GO[k][0] * on(k, p);
export default {
  id: "wheel_explode", kind: "explode", dur: 30, three: "prop",
  labels: { "غطاء العجلة": "Wheel fairing", "المكبح": "Brake", "الهواء يطلع أولاً": "Air out first", "المسمار الفاصل": "Cotter pin", "صامولة المحور": "Axle nut", "المحور": "Axle", "براغي الربط": "Through bolts", "النصف الخارجي": "Outer half", "النصف الداخلي": "Inner half", "الإطار": "Tyre", "الأنبوب الداخلي": "Inner tube", "مخروط المحمل": "Bearing cone", "الحلقة الخارجية": "Bearing cup", "مانع التسرب": "Seal" },
  facts: [],
  build(THREE) {
    const root = new THREE.Group(), at = {}, P = {}, mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.15, side: THREE.DoubleSide, ...o });
    const M = { alloy: mat(0xb9c0c8), dark: mat(0x8b939c), rubber: mat(0x23262b, { roughness: 0.92, metalness: 0 }), steel: mat(0xd6dbe0, { roughness: 0.35 }), tube: mat(0x6a5a63, { roughness: 0.85, metalness: 0 }), cup: mat(0x5fa4ea, { roughness: 0.4 }), cone: mat(0xffb23e, { roughness: 0.4 }), seal: mat(0x3cc4c6, { roughness: 0.8, metalness: 0 }), paint: mat(0xe9ecef, { transparent: true, opacity: 0.34, depthWrite: false }), brake: mat(0x6d747c) };
    // a ring turned about the axle (x): profile [x, radius]
    const lathe = (pts, m, n = 44) => { const g = new THREE.LatheGeometry(pts.map((q) => new THREE.Vector2(q[1], q[0])), n); g.rotateZ(-Math.PI / 2); return new THREE.Mesh(g, m); };
    const cyl = (r, l, m, n = 20) => { const g = new THREE.CylinderGeometry(r, r, l, n); g.rotateZ(-Math.PI / 2); return new THREE.Mesh(g, m); };
    const add = (k, ...ms) => { const o = P[k] = new THREE.Group(); ms.forEach((m) => o.add(m)); root.add(o); return o; };
    const mark = (k, o, x, y, z) => { const e = new THREE.Object3D(); e.position.set(x, y, z); o.add(e); at[k] = e; };
    // the axle on its leg: it stays
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 1.3, 18), M.dark); leg.position.set(-0.78, 0.55, 0); leg.rotation.z = 0.42; const flange = cyl(0.17, 0.05, M.dark, 28); flange.position.x = -0.42; const axle = cyl(0.062, 0.98, M.steel, 24); axle.position.x = 0.02; const thr = cyl(0.05, 0.16, M.dark, 18); thr.position.x = 0.5; const ax = add("axle", leg, flange, axle, thr); mark("axle", ax, 0.02, 0.06, 0);
    // the two halves: hub, web, flange for the tyre bead
    const half = (s) => lathe([[0.0, 0.3], [s * 0.2, 0.3], [s * 0.25, 0.31], [s * 0.285, 0.385], [s * 0.31, 0.385], [s * 0.285, 0.29], [s * 0.2, 0.265], [s * 0.06, 0.255], [s * 0.05, 0.17], [s * 0.17, 0.158], [s * 0.225, 0.15], [s * 0.225, 0.122], [s * 0.15, 0.122], [s * 0.15, 0.1], [0.0, 0.1], [0.0, 0.3]], M.alloy);
    const cup = (s) => lathe([[s * 0.152, 0.121], [s * 0.222, 0.121], [s * 0.222, 0.113], [s * 0.152, 0.101], [s * 0.152, 0.121]], M.cup);
    const wheel = root;   // the pieces of the wheel move as one while it slides off, then one from another: see pose()
    const cupO = cup(1), cupI = cup(-1); add("outer", half(1), cupO); add("inner", half(-1), cupI); mark("outer", P.outer, 0.28, 0.38, 0); mark("inner", P.inner, -0.28, 0.38, 0); mark("cup", P.outer, 0.2, -0.11, 0.05);
    // the brake disc turns with the inner half; the caliper stays on the flange until it is taken off
    P.inner.add(lathe([[-0.3, 0.15], [-0.3, 0.3], [-0.325, 0.3], [-0.325, 0.15], [-0.3, 0.15]], M.steel)); const cal = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.13, 0.22), M.brake); cal.position.set(-0.32, 0, 0.27); const cal2 = cyl(0.05, 0.07, M.dark); cal2.position.set(-0.43, 0, 0.27); add("brake", cal, cal2); mark("brake", P.brake, -0.36, 0.06, 0.32);
    const ty = lathe([[-0.27, 0.32], [-0.29, 0.4], [-0.315, 0.55], [-0.3, 0.7], [-0.24, 0.8], [-0.13, 0.862], [0, 0.875], [0.13, 0.862], [0.24, 0.8], [0.3, 0.7], [0.315, 0.55], [0.29, 0.4], [0.27, 0.32], [0.22, 0.33], [0.25, 0.42], [0.26, 0.6], [0.2, 0.74], [0, 0.8], [-0.2, 0.74], [-0.26, 0.6], [-0.25, 0.42], [-0.22, 0.33], [-0.27, 0.32]], M.rubber, 56); add("tyre", ty); for (const x of [-0.13, -0.045, 0.045, 0.13]) { const r = Math.abs(x) > 0.1 ? 0.864 : 0.873, gr = lathe([[x - 0.008, r], [x + 0.008, r]], mat(0x101114, { roughness: 1, metalness: 0 }), 56); ty.add(gr); gr.scale.set(1, 1.003, 1.003); } mark("tyre", P.tyre, 0, 0.87, 0);
    // the inner tube, inside the tyre: seen once the halves have parted
    const tg = new THREE.TorusGeometry(0.565, 0.17, 14, 48); tg.rotateY(Math.PI / 2); const tube = new THREE.Mesh(tg, M.tube); add("tube", tube); mark("tube", P.tube, 0.17, 0.565, 0);
    const bolts = add("bolts"); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + 0.5, b = cyl(0.014, 0.42, M.steel, 10), h = cyl(0.028, 0.03, M.steel, 6); b.position.set(0, Math.cos(a) * 0.205, Math.sin(a) * 0.205); h.position.set(0.21, Math.cos(a) * 0.205, Math.sin(a) * 0.205); bolts.add(b, h); } mark("bolts", bolts, 0.2, 0.205, 0.05);
    // a bearing cone: the inner ring with its rollers
    const cone = (s) => { const o = new THREE.Group(), g = new THREE.CylinderGeometry(0.0125, 0.0155, 0.052, 10); g.rotateZ(-Math.PI / 2 * s); o.add(lathe([[s * 0.15, 0.064], [s * 0.235, 0.064], [s * 0.235, 0.094], [s * 0.15, 0.08], [s * 0.15, 0.064]], M.cone)); for (let i = 0; i < 15; i++) { const a = i / 15 * Math.PI * 2, m = new THREE.Mesh(g, M.steel); m.position.set(s * 0.188, Math.cos(a) * 0.099, Math.sin(a) * 0.099); o.add(m); } return o; };
    P.coneO = add("coneO", cone(1)); P.coneI = add("coneI", cone(-1)); mark("coneO", P.coneO, 0.19, 0.1, 0); mark("coneI", P.coneI, -0.19, 0.1, 0);
    const seal = (s) => lathe([[s * 0.24, 0.066], [s * 0.24, 0.12], [s * 0.255, 0.12], [s * 0.255, 0.066], [s * 0.24, 0.066]], M.seal); add("sealO", seal(1)); add("sealI", seal(-1)); mark("sealO", P.sealO, 0.25, 0.12, 0); mark("sealI", P.sealI, -0.25, 0.12, 0);
    const nut = cyl(0.1, 0.07, M.steel, 6); nut.position.x = 0.31; add("nut", nut); mark("nut", P.nut, 0.31, 0.1, 0); const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.24, 8), M.cone); pin.position.x = 0.37; add("pin", pin); mark("pin", P.pin, 0.37, 0.12, 0);
    // the wheel fairing: a see-through teardrop, open below where the tyre comes out
    const fg = new THREE.SphereGeometry(1, 40, 26), q = fg.attributes.position; for (let i = 0; i < q.count; i++) { const z = q.getZ(i), tail = z < 0 ? 1 - 0.45 * z * z : 1; q.setXYZ(i, q.getX(i) * 0.5 * tail, Math.max(-0.38, 0.04 + q.getY(i) * 1.02 * tail), z * (z < 0 ? 1.75 : 1.12)); } fg.computeVertexNormals(); add("fairing", new THREE.Mesh(fg, M.paint)); mark("fairing", P.fairing, 0.1, 0.86, -0.6);
    return { root, at, P };
  },
  pose(o, p) {
    const P = o.P, w = off("wheel", p), set = (k, x, y = 0, z = 0) => P[k].position.set(x, y, z);
    // tightened again or not: before the halves part, all of the wheel rides on the same slide
    set("outer", w + off("outer", p)); set("inner", w + off("inner", p)); set("tyre", w + off("tyre", p)); set("tube", w + 0.3 * on("outer", p)); P.tube.visible = on("outer", p) > 0.3; set("bolts", w + off("bolts", p)); set("coneO", w + off("outer", p) + off("coneO", p)); set("sealO", w + off("outer", p) + off("sealO", p)); set("coneI", w + off("inner", p) + off("coneI", p)); set("sealI", w + off("inner", p) + off("sealI", p));
    // small pieces fly clear and leave the picture; they come back in time to be fitted again
    const nt = on("nut", p), pn = on("pin", p); set("nut", off("nut", p)); P.nut.rotation.x = nt * 9; P.nut.visible = nt < 0.99; set("pin", 0.0, pn * 0.55, 0); P.pin.visible = pn < 0.99;
    const b = on("brake", p); set("brake", -b * 0.3, 0, b * 0.75); P.brake.visible = b < 0.99;
    const f = off("fairing", p); set("fairing", f * 0.4, f * 0.35, 0); P.fairing.visible = f < 2.5; P.fairing.children[0].material.opacity = 0.34 * (1 - cl(f / 2.5, 0, 1));
    // the air goes out before the nut and the bolts are touched
    const flat = on("air", p); P.tyre.children[0].scale.set(1 - 0.16 * flat, 1 - 0.06 * flat, 1 - 0.06 * flat); P.tube.children[0].scale.set(0.7, 0.94, 0.94);
    // the camera goes round to the inner side for the brake, then looks along the row of parts from the front
    const open = seg(p, 0.475, 0.565) * (1 - seg(p, 0.93, 0.955)), wide = seg(p, 0.635, 0.7) * (1 - seg(p, 0.88, 0.91)), inb = seg(p, 0.23, 0.27) * (1 - seg(p, 0.32, 0.365));
    const k = 4.0 + 0.5 * open + 0.55 * wide, tx = 0.02 + 0.6 * open + 0.2 * wide, an = 0.8 - 1.5 * inb - 0.36 * open; return { pos: [tx + Math.sin(an) * k, 0.95 + 0.2 * open, Math.cos(an) * k], target: [tx, 0.1, 0], fov: 32 };
  },
  over(g, W, H, p, C, env) {
    const z = Math.min(W / 358, H / 330), fs = cl(13 * z, 12, 16), free = boxes(W, H);
    const show = p < 0.09 ? [["fairing", "غطاء العجلة"], ["tyre", "الإطار"]] : p > 0.135 && p < 0.228 ? [["tyre", "الهواء يطلع أولاً"]] : p > 0.265 && p < 0.32 ? [["brake", "المكبح"]] : p > 0.358 && p < 0.405 ? [["pin", "المسمار الفاصل"], ["nut", "صامولة المحور"]] : p >= 0.405 && p < 0.455 ? [["nut", "صامولة المحور"]] : p > 0.505 && p < 0.562 ? [["axle", "المحور"]] : p >= 0.562 && p < 0.625 ? [["bolts", "براغي الربط"]] : p >= 0.665 && p < 0.73 ? [["outer", "النصف الخارجي"], ["inner", "النصف الداخلي"], ["tube", "الأنبوب الداخلي"]] : p >= 0.765 && p < 0.86 ? [["coneO", "مخروط المحمل"], ["cup", "الحلقة الخارجية"], ["sealO", "مانع التسرب"]] : [];
    for (const [k, t] of show) { const q = env.at(k); if (!q || q[0] < 4 || q[0] > W - 4) continue; const down = k === "cup" || k === "axle" || k === "tube", low = k === "sealO"; let y = q[1] + (down ? 52 : low ? -58 : -34) * z, x = cl(q[0] + (low ? 34 : k === "cup" ? -10 : 0) * z, 52 * z, W - 52 * z); y = cl(y, 14, H - 14);
      for (let i = 0; i < 5; i++) { if (free([x - 46 * z, y - 11 * z, 92 * z, 22 * z])) break; y += (down ? 1 : -1) * 22 * z; if (y < 12) { y = q[1] + 40 * z; } }
      line(g, [q, [x, y + (y < q[1] ? 9 : -9) * z]], C.ink, 1.4); g.beginPath(); g.arc(q[0], q[1], 2.6 * z, 0, 7); g.fillStyle = C.ink; g.fill(); label(g, env.t(t), x, y, { s: fs, w: 600, c: C.ink, bg: alpha(C.bg, 0.86) }); }
  },
};
