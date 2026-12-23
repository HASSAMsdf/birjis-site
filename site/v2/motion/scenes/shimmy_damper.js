// E057: the wheel turns slowly and the damper lets it; it shakes quickly and the fluid cannot pass the narrow opening in time, so the shaking dies; with an empty damper it grows; then the causes to look
// for. 3D: what is fixed and what turns with the wheel; below, the inside of the damper and the trace of the wheel's angle. Our own drawing: the places and sizes are not the aircraft's.
import { cl, seg, lerp, alpha, mix, tags, fit, line, arrow, box, disc, D2R, PI2 } from "../draw.js";
const N = 6, th = (p) => { if (p < 0.24) return 17 * Math.sin(PI2 * cl((p - 0.02) / 0.21, 0, 1)); if (p < 0.5) { const u = cl((p - 0.26) / 0.23, 0, 1); return 19 * Math.min(1, u * 14) * Math.exp(-3.4 * u) * Math.sin(PI2 * N * u); } const u = cl((p - 0.53) / 0.23, 0, 1); return 21 * Math.min(1, 0.1 + 1.05 * u) * Math.sin(PI2 * N * u); };
const vel = (p) => (th(p + 0.001) - th(p - 0.001)) / 9;      // about 1 in the quick shaking, 0.1 in the slow turn
export default {
  id: "shimmy_damper", kind: "model", dur: 24, three: "prop",
  labels: { "المخمد": "Damper", "المكبس": "Piston", "الفتحة الضيقة": "Orifice", "مقاومة": "Resistance", "فارغ": "Empty", "ثابت": "Fixed", "يدور مع العجلة": "Turns with the wheel", "يخمد": "Dies out", "يزداد": "Grows", "ذراع منع الدوران": "Torque link", "الإطار": "Tire", "التثبيت": "Mounting" },
  facts: [],
  rect: (W, H) => (W / H > 1.35 ? [0, 0, W * 0.72, H] : [0, 0, W, H * 0.6]),
  // y up, z the nose of the aircraft, x its left side; the strut stands on the y axis
  build(THREE) {
    const root = new THREE.Group(), R = new THREE.Group(), D = new THREE.Group(), at = {}, X = -0.72, Y = 0.24, Z = 0.5, mat = (c, a) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0.2, ...(a ? { transparent: true, opacity: a, depthWrite: false } : {}) }), fix = mat(0x59626b), turn = mat(0x9aa3ac), link = mat(0x9aa3ac), tyre = mat(0x1b1e22), bolt = mat(0x59626b); root.add(R, D);
    const rod = (a, b, r, m, par) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 26), m); o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); par.add(o); return o; }, mark = (k, par, x, y, z) => { par.add((at[k] = new THREE.Object3D())); at[k].position.set(x, y, z); }, across = (x, w, r, m, par, y = Y, z = Z) => rod([x - w / 2, y, z], [x + w / 2, y, z], r, m, par);
    // fixed: the upper cylinder and the bracket that holds one end of the damper
    rod([0, 0.38, 0], [0, 1.52, 0], 0.19, fix, root); rod([0, 1.05, 0.1], [-1.2, 0.74, Z], 0.05, fix, root); rod([-1.2, 0.74, Z], [-1.2, 0.2, Z], 0.05, fix, root); rod([-1.2, Y, 0.39], [-1.2, Y, 0.61], 0.075, bolt, root); mark("fixed", root, -1.2, Y, Z);
    // the damper: a see-through cylinder, its fluid, and the piston on the rod that the arm of the wheel moves
    across(X, 0.86, 0.15, mat(0xbfd6e6, 0.22), root); const oil = across(X, 0.84, 0.135, mat(0x159a5c, 0.5), root); for (const x of [-1.15, -0.29]) across(x, 0.05, 0.16, fix, root); across(X, 0.07, 0.13, mat(0xf08a00), D); across(-0.36, 0.72, 0.032, turn, D); mark("damper", root, X, 0.4, Z);
    // turning: the collar with its arm, the torque link, the piston, the fork and the wheel
    rod([0, 0.15, 0], [0, 0.33, 0], 0.25, turn, R); rod([0, Y, 0], [0, Y, Z], 0.05, turn, R); rod([0, 0.15, Z], [0, 0.33, Z], 0.06, turn, R); mark("arm", R, 0, Y, 0.55); rod([0, -0.47, 0], [0, 0.27, 0], 0.13, mat(0xd2d8dd), R);
    for (const x of [-0.07, 0.07]) { rod([x, 0.22, -0.22], [x / 2, -0.1, -0.62], 0.035, link, R); rod([x / 2, -0.1, -0.62], [x, -0.42, -0.2], 0.035, link, R); } mark("link", R, 0, -0.1, -0.66);
    across(0, 0.56, 0.09, turn, R, -0.46, 0); for (const x of [-0.25, 0.25]) rod([x, -0.45, 0], [x, -1.12, 0], 0.055, turn, R); across(0, 0.62, 0.04, turn, R, -1.12, 0); across(0, 0.16, 0.24, turn, R, -1.12, 0); const t = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.17, 18, 44), tyre); t.position.y = -1.12; t.rotation.y = Math.PI / 2; R.add(t); mark("tyre", R, 0.1, -1.3, 0.45);
    return { root, at, P: { R, D, oil, link, tyre, bolt } };
  },
  pose(o, p) {
    const { R, D, oil, link, tyre, bolt } = o.P, a = th(p) * D2R, tint = (m, u, c) => m.emissive.setHex(c).multiplyScalar(seg(p, u, u + 0.03)); R.rotation.y = a; D.position.x = 0.5 * Math.sin(a); oil.visible = p < 0.51 || p > 0.93; tint(link, 0.8, 0xa04a00); tint(tyre, 0.84, 0x7a3a00); tint(bolt, 0.88, 0xc05a00);
    return { pos: [2.5, 1.55, 4.2], target: [-0.2, -0.25, 0], fov: 30 };
  },
  over(g, W, H, p, C, env) {
    const wide = W / H > 1.35, B = wide ? [W * 0.59, 0, W * 0.41, H] : [0, H * 0.6, W, H * 0.4], T = tags(g, W, H, C, env), M = (k) => env.at(k), v = vel(p), full = p < 0.51 || p > 0.93, force = full ? cl(v * v * 5.6, 0, 1) : 0, sg = Math.sign(v);
    if (wide) { g.fillStyle = C.bg; g.fillRect(B[0], 0, B[2], H); }   // the 3D picture reaches under the drawing
    line(g, wide ? [[B[0], 12], [B[0], H - 12]] : [[12, B[1]], [W - 12, B[1]]], C.line, 1); const b1 = wide ? [B[0], 0, B[2], H * 0.5] : [0, B[1], W * 0.5, B[3]], b2 = wide ? [B[0] + 12, H * 0.52, B[2] - 24, H * 0.42] : [W * 0.52, B[1] + 6, W * 0.46, B[3] - 14];
    // inside the damper
    const F = fit([b1[0], b1[1] + b1[3] * 0.16, b1[2], b1[3] * 0.68], 100, 34, 6), { s, P } = F, x = 40 + th(p) * 0.95, rect = (a, b, c, d, f) => { g.fillStyle = f; g.fillRect(...P(a, b), c * s, d * s); }, oil = (k) => alpha(C.hyd, 0.32 + 0.6 * k);
    if (full) { rect(9, 5, x - 11, 24, oil(sg < 0 ? force : 0)); rect(x + 2, 5, 70 - x, 24, oil(sg > 0 ? force : 0)); rect(x - 2, 9, 4, 5.4, oil(0)); } else rect(9, 26.6, 63, 2.4, oil(0));
    box(g, ...P(9, 5), 63 * s, 24 * s, 3, null, C.ink, 2); line(g, [P(x + 2, 21), P(97, 21)].map((q, i) => (i ? [P(92 + th(p) * 0.35, 0)[0], q[1]] : q)), mix(C.struct, C.ink, 0.5), 3.4 * s, { cap: "butt" }); for (const [y, h] of [[5.4, 3.6], [14.4, 14.2]]) box(g, ...P(x - 2.2, y), 4.4 * s, h * s, 1, C.accent, C.ink, 1.2); line(g, [P(3, 17), P(9, 17)], C.muted, 3 * s, { cap: "butt" }); disc(g, ...P(2.6, 17), 2.6 * s, C.panel, C.muted, 2);
    if (full && Math.abs(v) > 0.04) { const n = force > 0.3 ? 0 : 1; for (let i = -n; i <= n; i++) arrow(g, ...P(x + sg * 5, 11.7 + i * 1.6), ...P(x - sg * (10 + 9 * n), 11.7 + i * 3.4), C.ink, 1.8, 6); } if (force > 0.3) { arrow(g, ...P(x + sg * (6 + 15 * force), 21), ...P(x + sg * 3.4, 21), C.power, 4.4, 12); T("مقاومة", ...P(40, 29), { at: "b", d: 5, c: C.power }); }
    T.keep([...P(9, 5), 63 * s, 24 * s]); if (p < 0.24) { T("الفتحة الضيقة", ...P(40, 5), { at: "t", d: 4, c: C.ink }); T("المكبس", ...P(40, 29), { at: "b", d: 5, c: C.accent }); } if (!full && p < 0.77) T("فارغ", ...P(40, 29), { at: "b", d: 5, c: C.power });
    // the wheel's angle against time: the slow turn, the shaking that dies, the shaking that grows
    const X = (q) => b2[0] + 4 + (b2[2] - 8) * q / 0.77, Y = (d) => b2[1] + b2[3] * 0.46 - d / 24 * b2[3] * 0.32, tr = (a, b, c) => { const e = Math.min(b, p), l = []; if (e <= a) return; const n = Math.ceil((e - a) * 500); for (let i = 0; i <= n; i++) { const q = a + (e - a) * i / n; l.push([X(q), Y(th(q))]); } line(g, l, c, 2.4); disc(g, ...l[l.length - 1], p < b ? 4 : 0, c); };
    line(g, [[X(0), Y(0)], [X(0.77), Y(0)]], C.line, 1.4); for (const q of [0.245, 0.515]) line(g, [[X(q), b2[1] + b2[3] * 0.08], [X(q), b2[1] + b2[3] * 0.84]], C.line, 1.2, { dash: [3, 4] }); tr(0, 0.24, C.ink); tr(0.26, 0.5, C.hyd); tr(0.53, 0.765, C.power); const Q = b2[1] + b2[3] * 0.84; if (p > 0.42) T("يخمد", X(0.38), Q, { at: "b", d: 2, c: C.hyd }); if (p > 0.66) T("يزداد", X(0.64), Q, { at: "b", d: 2, c: C.power });
    if (p < 0.24) { T("ثابت", ...M("fixed"), { at: "lb", d: 14, c: C.ink }); T("يدور مع العجلة", ...M("arm"), { at: "rb", d: 34, c: C.ink, lead: true }); } else if (p < 0.77) T("المخمد", ...M("damper"), { at: "t", d: 12, c: full ? C.ink : C.power }); if (p > 0.82) T("ذراع منع الدوران", ...M("link"), { at: "r", d: 10, c: C.accent }); if (p > 0.86) T("الإطار", ...M("tyre"), { at: "rl", d: wide ? H * 0.15 : 36, c: C.accent }); if (p > 0.9) T("التثبيت", ...M("fixed"), { at: "lb", d: 14, c: C.accent });
  },
};
