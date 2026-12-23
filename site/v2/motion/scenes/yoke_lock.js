// E054: turning the wheel turns its tube and draws the aileron cables, pulling and pushing slides it and swings the arm of the elevator cables; one rod through the hole of the tube and the hole of the
// collar stops both, but not the rudder, which the wind still swings; the rod comes out before the engine starts. Our own drawing of the idea, not the aircraft's part drawings.
import { seg, alpha, tags, rear, side, line, wind, arrow, D2R } from "../draw.js";
const turn = (p) => seg(p, 0.02, 0.07) - 2 * seg(p, 0.09, 0.145) + seg(p, 0.17, 0.2) + seg(p, 0.89, 0.92) - 2 * seg(p, 0.93, 0.96);   // the wheel, + right
const pull = (p) => seg(p, 0.22, 0.27) - 2 * seg(p, 0.29, 0.35) + 0.8 * seg(p, 0.37, 0.42) + 1.2 * seg(p, 0.955, 0.99);             // + aft; it is locked a little forward of the middle
const lock = (p) => seg(p, 0.47, 0.55) - seg(p, 0.83, 0.88);
export default {
  id: "yoke_lock", kind: "model", dur: 24, three: "prop",
  labels: { "الجنيحان": "Ailerons", "دفة الارتفاع": "Elevator", "دفة الاتجاه": "Rudder", "الريح": "Wind", "قضيب القفل": "Lock rod", "العلم الأحمر": "Red flag", "الثقبان": "The two holes", "مفتاح الإشعال": "Ignition switch", "كابلا الجنيحين": "Aileron cables", "كابلات دفة الارتفاع": "Elevator cables" },
  facts: [],
  rect: (W, H) => (W / H > 1.35 ? [0, 0, W * 0.6, H] : [0, 0, W, H * 0.62]),
  // x to the right, y up, z towards the pilot; the panel stands at z = 0
  build(THREE) {
    const root = new THREE.Group(), at = {}, P = {}, mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0.2, side: THREE.DoubleSide, ...o }), steel = mat(0x8d969f), dark = mat(0x343a41), blue = mat(0x1d6fc4), green = mat(0x159a5c), red = mat(0xa00500, { metalness: 0 }), amber = mat(0xf08a00);
    const mesh = (geo, m, par, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); par.add(o); return o; }, V = (a) => a.map((q) => new THREE.Vector3(...q)), tube = (pts, r, m, par) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(V(pts)), 40, r, 10), m, par), cylZ = (r, l, m, par, x, y, z, n = 24) => { const o = mesh(new THREE.CylinderGeometry(r, r, l, n), m, par, x, y, z); o.rotation.x = Math.PI / 2; return o; }, mark = (k, par, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); par.add(o); at[k] = o; };
    mesh(new THREE.BoxGeometry(2.7, 1.55, 0.05), mat(0x20252b, { transparent: true, opacity: 0.3, depthWrite: false }), root, 0.1, 0, 0); for (const y of [-0.775, 0.775]) mesh(new THREE.BoxGeometry(2.7, 0.03, 0.07), dark, root, 0.1, y, 0); for (const x of [-1.25, 1.45]) mesh(new THREE.BoxGeometry(0.03, 1.55, 0.07), dark, root, x, 0, 0);
    // the collar on the panel, with its hole at the top; the ignition switch beside it
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.3, 28, 1, true), dark); col.rotation.x = Math.PI / 2; col.position.z = 0.17; root.add(col); mesh(new THREE.RingGeometry(0.13, 0.21, 28), dark, root, 0, 0, 0.32); const ho = mesh(new THREE.TorusGeometry(0.045, 0.016, 8, 20), amber, root, 0, 0.215, 0.17); ho.rotation.x = Math.PI / 2; mark("hole", root, 0, 0.22, 0.17);
    cylZ(0.1, 0.06, steel, root, -0.72, -0.28, 0.05); mesh(new THREE.BoxGeometry(0.035, 0.15, 0.07), dark, root, -0.72, -0.28, 0.1);
    // what slides (S) and what also turns (R)
    const S = (P.S = new THREE.Group()), R = (P.R = new THREE.Group()); root.add(S); S.add(R); cylZ(0.12, 3.1, steel, R, 0, 0, 0.05); const h2 = mesh(new THREE.TorusGeometry(0.036, 0.014, 8, 20), amber, R, 0, 0.122, 0.206); h2.rotation.x = Math.PI / 2;
    tube([[-0.5, 0.46, 1.62], [-0.68, 0.3, 1.64], [-0.7, 0.02, 1.64], [-0.5, -0.2, 1.62], [-0.2, -0.17, 1.6], [0, -0.13, 1.6], [0.2, -0.17, 1.6], [0.5, -0.2, 1.62], [0.7, 0.02, 1.64], [0.68, 0.3, 1.64], [0.5, 0.46, 1.62]], 0.062, dark, R); mesh(new THREE.BoxGeometry(0.42, 0.3, 0.1), dark, R, 0, -0.04, 1.6);
    cylZ(0.3, 0.12, blue, R, 0, 0, -0.75); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; mesh(new THREE.BoxGeometry(0.06, 0.06, 0.15), steel, R, Math.cos(a) * 0.2, Math.sin(a) * 0.2, -0.75); }
    P.bead = []; for (const s of [-1, 1]) { mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.25, 8), blue, S, s * 0.31, -0.62, -0.75); for (let i = 0; i < 3; i++) P.bead.push([mesh(new THREE.SphereGeometry(0.06, 12, 8), blue, S, s * 0.31, 0, -0.75), s, i]); } mark("ail", S, 0, -1.25, -0.75);
    // the arm of the elevator: it stands on its pivot, its top follows the tube
    const L = (P.L = new THREE.Group()); L.position.set(0, -1.2, -1.42); root.add(L); mesh(new THREE.BoxGeometry(0.09, 1.2, 0.09), green, L, 0, 0.6, 0); const pv = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.4, 16), dark, root, 0, -1.2, -1.42); pv.rotation.z = Math.PI / 2; mark("elv", L, 0, 0, -0.3);
    P.ec = [-1, 1].map((s) => { const o = cylZ(0.028, 1.5, green, L, 0, 0.2 * s, -0.75, 8); return o; });
    // the lock: a bent rod with its flag, which hangs before the ignition switch
    const K = (P.K = new THREE.Group()); root.add(K); tube([[0, -0.1, 0.17], [0, 0.2, 0.17], [0, 0.42, 0.18], [-0.12, 0.53, 0.22], [-0.45, 0.5, 0.26], [-0.68, 0.36, 0.28], [-0.72, 0.1, 0.28]], 0.03, steel, K); mesh(new THREE.BoxGeometry(0.46, 0.56, 0.03), red, K, -0.72, -0.18, 0.28); mark("flag", K, -0.72, -0.46, 0.3); mark("ign", root, -0.72, -0.38, 0.05); mark("rod", K, 0, 0.45, 0.18);
    return { root, at, P };
  },
  pose(o, p) {
    const { S, R, L, K, bead } = o.P, z = 0.18 * pull(p), a = 0.6 * turn(p), k = lock(p); S.position.z = z; R.rotation.z = -a; L.rotation.x = Math.atan2(z, 1.2); for (const [m, s, i] of bead) m.position.y = -1.05 + i * 0.4 - s * a * 0.31;
    K.visible = k > 0.01; K.position.y = 0.95 * (1 - k); return { pos: [-3.3, 1.55, 3.9], target: [0.02, -0.2, 0.12], fov: 29 };
  },
  over(g, W, H, p, C, env) {
    const wide = W / H > 1.35, B = wide ? [W * 0.6, 0, W * 0.4, H] : [0, H * 0.62, W, H * 0.38], T = tags(g, W, H, C, env), a = turn(p), e = pull(p), gust = p > 0.61 && p < 0.82, rud = seg(p, 0.63, 0.66) - 2 * seg(p, 0.67, 0.71) + 2 * seg(p, 0.72, 0.76) - seg(p, 0.8, 0.83) + seg(p, 0.89, 0.92) - 2 * seg(p, 0.93, 0.96) + 2 * seg(p, 0.965, 0.99), k = lock(p), M = (id) => env.at(id);
    line(g, wide ? [[B[0], 12], [B[0], H - 12]] : [[12, B[1]], [W - 12, B[1]]], C.line, 1); const b1 = wide ? [B[0], 0, B[2], H * 0.52] : [0, B[1], W * 0.5, B[3]], b2 = wide ? [B[0], H * 0.52, B[2], H * 0.48] : [W * 0.5, B[1], W * 0.5, B[3]];
    if (gust) for (const b of [b1, b2]) wind(g, [b[0] + 4, b[1] + 6, b[2] - 8, b[3] - 12], 0, p * 2600, alpha(C.sys, 0.45), { n: 9, len: 16 });
    const span = Math.min(b1[2] * 0.86, b1[3] * 1.7), x1 = b1[0] + b1[2] / 2, y1 = b1[1] + b1[3] * 0.38; rear(g, x1, y1, span, 0, C, { ail: a, rud, hi: { ail: C.ctrl, rud: C.accent } });
    const len = Math.min(b2[2] * 0.84, b2[3] * 1.7), x2 = b2[0] + b2[2] / 2 - len * 0.14, y2 = b2[1] + b2[3] * 0.4; side(g, x2, y2, len, 0, C, { hi: { elevator: C.hyd, ...(gust ? { rudder: C.accent } : {}) }, turn: { elevator: -20 * e } });
    const l1 = y1 + span * 0.17, l2 = y2 + len * 0.17; T("الجنيحان", x1, gust ? y1 - span * 0.12 : l1, { at: gust ? "t" : "b", d: gust ? 0 : 2, c: C.ctrl }); T("دفة الارتفاع", x2 + len * 0.2, l2, { at: "b", d: 2, c: C.hyd }); if (gust) { T("دفة الاتجاه", x1, l1, { at: "b", d: 2, c: C.accent }); T("الريح", b2[0] + 30, b2[1] + 6, { at: "b", d: 0, c: C.sys }); }
    if (p < 0.21) T("كابلا الجنيحين", ...M("ail"), { at: "br", d: 6, c: C.ctrl }); else if (p < 0.43) T("كابلات دفة الارتفاع", ...M("elv"), { at: "lb", d: 12, c: C.hyd }); if (p > 0.43 && p < 0.54) T("الثقبان", ...M("hole"), { at: "r", d: 26, c: C.accent, lead: true }); if (k > 0.9) { T("قضيب القفل", ...M("rod"), { at: "tr", d: 12, c: C.ink }); T("العلم الأحمر", ...M("flag"), { at: "bl", d: 10, c: C.ink }); } else if (p > 0.89) T("مفتاح الإشعال", ...M("ign"), { at: "bl", d: 10, c: C.muted });
  },
};
