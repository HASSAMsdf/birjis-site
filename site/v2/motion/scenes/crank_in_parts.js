// E182: the 3D engine's own crankshaft turns. Its main journals, its crankpins, its cheeks and its flange light up in turn; then we look along it and see that its four throws lie in one plane; then it turns to glass and shows the drilled ways that take oil from the journals to the crankpins.
// The mesh is the one of the app's 3D view (GL, in its axes: x right, y up, the nose to -z), cut here into its parts by place. Without the app (the tests in Node) there is no mesh, only the marks and the oil move. The oil ways are our drawing of PP p. 6-12, not this engine's own drillings.
import { seg, lerp, PI2, line, alpha } from "../kit.js";
import { tags, head, z1 } from "../draw.js";
const real = (id) => { const B = typeof GL !== "undefined" && GL.dbg && GL.dbg(); return B && B.root ? B.root.children.filter((m) => m.isMesh && m.userData.id === "c7_" + id) : []; };
// metres from the middle of the shaft, forward: its four crankpins with the way each one points, and the oil's ways from a journal's skin to a crankpin's
const PIN = [[-0.2, 1], [-0.07, -1], [0.07, -1], [0.2, 1]], R = 0.035, OIL = [[0.262, 0.2, 1], [0.012, 0.07, -1], [-0.012, -0.07, -1], [-0.262, -0.2, 1]];
const T0 = { journal: 0.13, ends: 0.28, mids: 0.28, cheek: 0.43, flange: 0.56 }, on = (p, a, b) => seg(p, a, a + 0.03) * (1 - seg(p, b - 0.03, b)), STEEL = 0x76808c, HOT = 0xf09413, COOL = 0x3f8fe0;
export default {
  id: "crank_in_parts", kind: "model", dur: 34, three: "prop",
  labels: { "عمود المرفق": "Crankshaft", "الأعناق الرئيسية": "Main journals", "قشرة المحمل": "Bearing shell", "المرافق": "Crankpins", "الأكتاف": "Cheeks", "شفة المروحة": "Propeller flange", "ثنيتا الطرفين": "The end throws", "ثنيتا الوسط": "The middle throws", "مستوى واحد": "One plane", "الزيت يدخل": "Oil goes in", "الزيت يخرج": "Oil comes out" },
  facts: [],
  build(THREE) {
    const root = new THREE.Group(), sh = new THREE.Group(), at = {}, M = {}, G = {}, mat = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.25, transparent: true, side: THREE.DoubleSide, ...o }), V = (f, y) => new THREE.Vector3(0, y, -f), add = (g, m, to = sh) => { const q = new THREE.Mesh(g, m); to.add(q); return q; };
    root.add(sh); for (const [k, f, y, o] of [["mid", 0, 0.028], ["front", 0.31, 0.02], ["ends", 0.2, 0.05], ["mids", 0.07, -0.05], ["cheek", 0.135, 0.01], ["flange", 0.4, 0.045], ["in", 0.262, -0.0295], ["out", 0.2, 0.061], ["shell", -0.28, 0.06, root]]) { at[k] = new THREE.Object3D(); at[k].position.copy(V(f, y)); (o || sh).add(at[k]); }
    // each triangle of the shaft goes to the part it lies on
    for (const k of ["rest", ...Object.keys(T0)]) { G[k] = [[], []]; M[k] = mat(STEEL); M[k].hot = new THREE.Color(k === "mids" ? COOL : HOT); }
    for (const m of real("crankshaft")) { m.geometry.computeBoundingBox(); const c = m.geometry.boundingBox.getCenter(new THREE.Vector3()).toArray(), P = m.geometry.attributes.position.array, N = m.geometry.attributes.normal.array;
      for (let i = 0; i < P.length; i += 9) { const f = c[2] - (P[i + 2] + P[i + 5] + P[i + 8]) / 3, a = Math.abs(f), k = f > 0.3865 ? "flange" : a < 0.0402 || (a > 0.2297 && f > -0.3383) ? "journal" : PIN.some(([x]) => Math.abs(f - x) < 0.0146) ? (a > 0.1 ? "ends" : "mids") : a > 0.3 ? "rest" : "cheek"; for (let j = 0; j < 9; j++) { G[k][0].push(P[i + j] - c[j % 3]); G[k][1].push(N[i + j]); } }
      for (const s of real("main_bearing")) { const q = add(s.geometry, M.shell || (M.shell = mat(0xb08d4a)), root); s.geometry.computeBoundingBox(); q.c = c; q.s = Math.sign(s.geometry.boundingBox.max.x + s.geometry.boundingBox.min.x); } }
    for (const k in G) if (G[k][0].length) { const g = new THREE.BufferGeometry(); ["position", "normal"].forEach((n, i) => g.setAttribute(n, new THREE.Float32BufferAttribute(G[k][i], 3))); add(g, M[k]); }
    // the plane that holds the four throws, the ring that each crankpin draws, the oil's ways and its drops
    M.plane = mat(HOT, { depthWrite: false }); add(new THREE.PlaneGeometry(0.62, 0.19), M.plane).rotation.y = Math.PI / 2; M.ring = mat(HOT, { emissive: HOT }); for (const [x] of PIN) add(new THREE.TorusGeometry(R, 0.0011, 6, 48), M.ring, root).position.z = -x;
    M.way = mat(HOT, { depthWrite: false }); M.drop = mat(HOT, { emissive: 0xa06008 }); const drops = [], ball = new THREE.SphereGeometry(0.0046, 10, 8);
    for (const [a, b, s] of OIL) { const A = V(a, -0.0295 * s), B = V(b, 0.061 * s), w = add(new THREE.CylinderGeometry(0.0034, 0.0034, A.distanceTo(B), 10), M.way); w.position.copy(A).lerp(B, 0.5); w.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); for (let i = 0; i < 4; i++) { const d = add(ball, M.drop); d.u = [A, B, i / 4]; drops.push(d); } }
    return { root, sh, at, M, drops };
  },
  pose(o, p) {
    const { M, sh } = o, end = seg(p, 0.66, 0.73) * (1 - seg(p, 0.835, 0.885)), glass = seg(p, 0.86, 0.91), show = (m, a) => { if (m) { m.opacity = a; m.visible = a > 0.02; } }, steel = M.rest.color.constructor;
    for (const k of ["rest", ...Object.keys(T0)]) { const pin = k === "ends" || k === "mids", lit = Math.max(k === "rest" ? 0 : on(p, T0[k], k === "journal" ? 0.28 : k === "flange" ? 0.67 : T0[k] + 0.15), pin ? end : 0), m = M[k]; m.color.copy(new steel(STEEL)).lerp(k === "mids" && end < 0.02 ? M.ends.hot : m.hot, lit); show(m, lerp(1, pin ? 1 : k === "flange" ? 0.06 : 0.16, end) * lerp(1, 0.2, glass)); m.depthWrite = m.opacity > 0.6; }
    // it turns all the way; it stands upright at the start and at the end of the look along it, and while the oil runs
    sh.rotation.z = -PI2 * (p < 0.66 ? 2 * p / 0.66 : 2 + 0.5 * seg(p, 0.75, 0.82) + 0.5 * seg(p, 0.835, 0.9));
    const open = on(p, 0.15, 0.27); show(M.shell, on(p, 0.13, 0.28)); o.root.children.forEach((q) => { if (q.c) q.position.set(q.s * lerp(0.09, 0.035, open), 0, 0).sub({ x: q.c[0], y: q.c[1], z: q.c[2] }); });
    show(M.ring, on(p, 0.28, 0.43)); show(M.plane, 0.34 * end); show(M.way, 0.5 * glass); show(M.drop, glass); for (const d of o.drops) d.position.copy(d.u[0]).lerp(d.u[1], (d.u[2] + p * 14) % 1);
    // from the front right and above; then along the shaft from behind, so far away that nothing looks nearer than the rest
    const a = lerp(-0.86, Math.PI / 2, end), k = lerp(0.98 - 0.06 * glass, 3, end), h = lerp(0.4, 0, end), f = lerp(0.03, 0, end); return { pos: [Math.cos(a) * k, h, Math.sin(a) * k], target: [0, 0, -f], fov: lerp(28, 3.9, end) };
  },
  over(g, W, H, p, C, env) {
    const T = tags(g, W, H, C, env), L = (k, t, at = "tb", c = C.ink) => { const q = env.at(k); if (q) T(t, q[0], q[1], { d: 40 * z1(W, H), lead: true, at, c }); };
    if (p < 0.12) L("mid", "عمود المرفق"); else if (p < 0.27) { L("front", "الأعناق الرئيسية", "tb", C.accent); if (p > 0.16) L("shell", "قشرة المحمل"); } else if (p < 0.42) L("ends", "المرافق", "tb", C.accent); else if (p < 0.55) L("cheek", "الأكتاف", "tb", C.accent); else if (p < 0.66) L("flange", "شفة المروحة", "tb", C.accent);
    else if (p > 0.73 && p < 0.835) { head(g, env.t("مستوى واحد"), W, C); const a = env.at("ends"), b = env.at("mids"); line(g, [[-0.6, 1.6], [1.6, -0.6]].map(([u, v]) => [a[0] * u + b[0] * v, a[1] * u + b[1] * v]), alpha(C.ink, 0.75), 1.6, { dash: [7, 5] }); L("ends", "ثنيتا الطرفين", "rltb", C.accent); L("mids", "ثنيتا الوسط", "lrbt", C.ctrl); }
    else if (p > 0.9) { L("in", "الزيت يدخل", "btlr"); L("out", "الزيت يخرج", "tblr"); }
  },
};
