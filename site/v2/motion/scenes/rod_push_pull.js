// E183: the front right cylinder's real piston, rod, cap, bolts and bearing shells close round their crankpin; then the crank turns: the small end draws a straight line, the big end a circle, the middle an oval; the rod leans most near the middle of the stroke and, as it pushes the piston outwards there, it also presses it against the lower wall; on the power stroke it is pushed, at the end of the exhaust stroke it is pulled and the cap and its bolts carry the pull.
// The meshes are the app's own (GL, x right, y up, the nose to -z), moved by the geometry of the model: throw R, rod L. Which half of the bearing is loaded follows from the direction of the force. Without the app (the tests in Node) only the marks and the traces move.
import { cl, seg, lerp, PI2, line, arrow, alpha } from "../kit.js";
import { tags, z1 } from "../draw.js";
const real = (id) => { const B = typeof GL !== "undefined" && GL.dbg && GL.dbg(); return B && B.root ? B.root.children.filter((m) => m.isMesh && m.userData.id === "c7_" + id) : []; };
const R = 0.035, X0 = 0.185, L = Math.hypot(X0, R), CZ = -3.3761, Z = CZ - 0.07, Y = 1.37, A0 = Math.atan2(-R, -X0), STEEL = 0x76808c, HOT = 0xf09413, COOL = 0x3f8fe0, BRASS = 0xb08d4a, PIN = 0.025, PI = Math.PI;
// the crank's angle from the top of the stroke, in half turns
const turn = (p) => 1 + 4 * cl((p - 0.21) / 0.3, 0, 1) + 0.5 * seg(p, 0.52, 0.56) + 0.5 * seg(p, 0.64, 0.68) + seg(p, 0.69, 0.82) + 0.86 * seg(p, 0.82, 0.88) + 0.3 * seg(p, 0.88, 0.99);
const place = (f) => { const x = R * Math.cos(f), y = -R * Math.sin(f); return { x, y, s: x + Math.sqrt(L * L - y * y) }; }, on = (p, a, b) => seg(p, a, a + 0.03) * (1 - seg(p, b - 0.03, b));
export default {
  id: "rod_push_pull", kind: "model", dur: 38, three: "prop",
  labels: { "ذراع التوصيل": "Connecting rod", "الغطاء": "Cap", "المرفق": "Crankpin", "خط مستقيم": "Straight line", "بيضوي": "Oval", "دائرة": "Circle", "ميل الذراع": "Tilt of the rod", "ضغط جانبي": "Side pressure", "دفع": "Push", "سحب": "Pull", "الغطاء والبراغي": "Cap and bolts" },
  facts: [],
  build(THREE) {
    const G = () => new THREE.Group(), root = G(), rod = G(), cap = G(), bolts = G(), pis = G(), crank = G(), at = {}, M = {}, tr = [], small = [-X0, -Y, -Z], mid = [0, -Y, -Z];
    root.add(rod, pis, crank); rod.add(cap); cap.add(bolts); for (const k of ["small", "mid", "big", "c", "axis", "rodL", "capL"]) root.add(at[k] = new THREE.Object3D());
    // a real mesh, or the triangles of it that `keep` wants (their middle's x, y, how far forward, and the share of their normal along the shaft)
    const put = (k, c, id, to, o, keep) => { M[k] = M[k] || new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.25, transparent: true, side: 2, depthWrite: k !== "wall" && k !== "cheek" }); M[k].base = new THREE.Color(c);
      for (const m of real(id)) { let g = m.geometry; g.computeBoundingBox(); const b = g.boundingBox; if (id !== "crankshaft" && Math.abs((b.min.z + b.max.z) / 2 - Z) > 0.03) continue;
        if (keep) { const q = [[], []], s = ["position", "normal"].map((n) => g.attributes[n].array), v = (i, j) => (s[0][i + j] + s[0][i + j + 3] + s[0][i + j + 6]) / 3; for (let i = 0; i < s[0].length; i += 9) if (keep(v(i, 0), v(i, 1), CZ - v(i, 2), Math.abs(s[1][i + 2]))) for (let j = 0; j < 9; j++) q.forEach((l, n) => l.push(s[n][i + j])); g = new THREE.BufferGeometry(); q.forEach((l, n) => g.setAttribute(["position", "normal"][n], new THREE.Float32BufferAttribute(l, 3))); }
        const q = new THREE.Mesh(g, M[k]); q.position.set(...o); to.add(q); } };
    const up = (x, y) => x * X0 + (y - Y + R) * R > 0;   // the half of the big end on the piston's side
    put("rod", STEEL, "connecting_rod", rod, small); put("bush", BRASS, "piston_pin_bushing", rod, small); put("cap", STEEL, "rod_cap", cap, small); put("bolt", 0x59626d, "rod_bolt", bolts, small); put("up", BRASS, "rod_bearing", rod, small, up); put("low", BRASS, "rod_bearing", cap, small, (x, y) => !up(x, y));
    put("piston", 0x8b949e, "piston_rings", pis, small); put("bolt", 0x59626d, "piston_pin", pis, small); put("wall", STEEL, "cylinder_barrel", root, mid); put("neck", HOT, "crankshaft", crank, mid, (x, y, f, n) => Math.abs(f - 0.07) < 0.0146 && n < 0.5); put("cheek", STEEL, "crankshaft", crank, mid, (x, y, f) => f > 0.02 && f < 0.0556);
    const end = new THREE.Mesh(new THREE.CircleGeometry(PIN, 32), M.neck); end.position.set(0, -R, 0.0144); crank.add(end);
    // the traces of three points, as dots that stay
    const ball = new THREE.SphereGeometry(1, 12, 8), m4 = new THREE.Matrix4(); [HOT, 0x52c28a, COOL].forEach((color, k) => { const m = new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false }), I = new THREE.InstancedMesh(ball, m, 60), b = new THREE.Mesh(ball, m); for (let i = 0; i < 60; i++) { const q = place(PI + i / 60 * PI2); I.setMatrixAt(i, m4.makeScale(0.0014, 0.0014, 0.0014).setPosition(lerp(q.s, q.x, k / 2), q.y * k / 2, 0.04)); } I.frustumCulled = false; b.scale.setScalar(0.0044); I.renderOrder = b.renderOrder = 5; root.add(I, b); tr.push({ I, b, m }); });
    return { root, rod, cap, bolts, pis, crank, at, M, tr };
  },
  pose(o, p) {
    const { M, at } = o, f = turn(p) * PI, q = place(f), open = 1 - seg(p, 0.07, 0.15), un = 1 - seg(p, 0.13, 0.19), g = Math.atan2(q.y, q.x - q.s), ux = Math.cos(g), uy = Math.sin(g), away = 0.05 * open;
    const push = on(p, 0.69, 0.82), pull = on(p, 0.86, 1.05), run = seg(p, 0.19, 0.23), tint = (k, c, u) => { M[k].color.copy(M[k].base).lerp(new M[k].base.constructor(c), u); };
    o.rod.position.x = o.pis.position.x = q.s + away; o.rod.rotation.z = g - A0; o.crank.rotation.z = PI / 2 - f; o.cap.position.set(-X0, -R, 0).multiplyScalar(0.4 * open); o.bolts.position.set(-X0, -R, 0).multiplyScalar(0.2 * un);
    tint("rod", pull ? COOL : HOT, pull || push); tint("up", HOT, push); tint("neck", STEEL, push); for (const k of ["cap", "bolt", "low"]) tint(k, COOL, pull); M.wall.opacity = 0.16 * run; M.cheek.opacity = 0.28; M.piston.opacity = 1 - run / 2;
    o.tr.forEach((r, k) => { r.m.opacity = on(p, 0.21, 0.525); r.I.visible = r.b.visible = r.m.opacity > 0.02; r.I.count = Math.max(1, Math.min(60, Math.round((p - 0.21) * 400))); r.b.position.set(lerp(q.s, q.x, k / 2), q.y * k / 2, 0.041); });
    const c = 0.03 + 0.02 * open; for (const [k, x, y] of [["small", q.s, 0], ["big", q.x, q.y], ["mid", (q.s + q.x) / 2, q.y / 2], ["axis", 0.27, 0], ["rodL", q.s + away + ux * 0.08, uy * 0.08 + 0.008], ["capL", q.x + ux * c, q.y + uy * c]]) at[k].position.set(x, y, 0);
    const k = seg(p, 0.16, 0.24); return { pos: [0.11 + lerp(-0.5, 0.09, k), lerp(0.46, 0.18, k), lerp(0.74, 0.98, k)], target: [lerp(0.094, 0.112, k), 0, 0], fov: lerp(15.6, 14.4, k) };
  },
  over(g, W, H, p, C, env) {
    const T = tags(g, W, H, C, env), s = z1(W, H), Q = env.at, Lb = (k, t, at = "tb", c = C.ink, d = 34) => { const q = Q(k); T(t, q[0], q[1], { d: d * s, lead: true, at, c }); };
    if (p < 0.2) { Lb("rodL", "ذراع التوصيل"); Lb("capL", "الغطاء"); if (p < 0.13) Lb("big", "المرفق", "bt", C.accent, 60); return; }
    if (p > 0.23 && p < 0.515) { Lb("small", "خط مستقيم", "bt", C.accent, 58); Lb("mid", "بيضوي", "tb", C.hyd, 46); Lb("big", "دائرة", "tb", C.ctrl, 60); return; }
    const a = Q("small"), b = Q("big"); const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, ex = dx / n, ey = dy / n;
    if (p > 0.54 && p < 0.65) { line(g, [Q("c"), Q("axis")], alpha(C.ink, 0.7), 1.5, { dash: [7, 5] }); line(g, [a, b], C.accent, 2.4); T("ميل الذراع", a[0] + dx / 2, a[1] + dy / 2, { d: 46 * s, lead: true, at: "tb", c: C.accent }); arrow(g, a[0], a[1] + 9 * s, a[0], a[1] + 82 * s, C.ctrl, 5 * s, 13 * s); T("ضغط جانبي", a[0], a[1] + 84 * s, { d: 10 * s, at: "b", c: C.ctrl }); return; }
    const pu = p > 0.7 && p < 0.82; if (!pu && p < 0.88) return;
    // two arrows beside the rod: towards each other when it is pushed, away from each other when it is pulled
    const c = pu ? C.accent : C.ctrl, o = -44 * s, u = [a[0] + dx * 0.5 - ey * o, a[1] + dy * 0.5 + ex * o], l = 40 * s; for (const k of [-1, 1]) { const A = [u[0] + ex * k * l, u[1] + ey * k * l], B = [u[0] + ex * k * 7 * s, u[1] + ey * k * 7 * s]; pu ? arrow(g, ...A, ...B, c, 4.5 * s, 12 * s) : arrow(g, ...B, ...A, c, 4.5 * s, 12 * s); }
    T(pu ? "دفع" : "سحب", u[0], u[1], { d: 14 * s, at: "tb", c }); if (!pu) Lb("capL", "الغطاء والبراغي", "bt", C.ctrl, 62);
  },
};
