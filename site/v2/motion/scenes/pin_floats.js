// E185: the front right cylinder's real piston, pin, plugs, rod end and bushing go together; the pin turns freely in the piston and in the rod; it slides sideways until a soft plug touches the wall; then we look down on the crown: a cold piston is a little oval, narrow along its pin, and becomes round as it warms up.
// The meshes are the app's own (GL, x right, y up, the nose to -z; the pin lies along z). The oval is PP p. 1-12, drawn far larger than it is. Without the app (the tests in Node) only the marks and the stripes of the pin move.
import { seg, lerp, line, alpha } from "../kit.js";
import { tags, head, z1, disc } from "../draw.js";
const real = (id) => { const B = typeof GL !== "undefined" && GL.dbg && GL.dbg(); return B && B.root ? B.root.children.filter((m) => m.isMesh && m.userData.id === "c7_" + id) : []; };
const STEEL = 0x76808c, ALLOY = 0x8b949e, HOT = 0xf09413, O = [0.185, 1.37, -3.4461], TILT = Math.atan2(0.035, 0.185);
export default {
  id: "pin_floats", kind: "explode", dur: 38, three: "prop",
  labels: { "المكبس": "Piston", "مسمار المكبس": "Piston pin", "سدادة لينة": "Soft plug", "الجلبة": "Bushing", "ذراع التوصيل": "Connecting rod", "حر الدوران": "Free to turn", "جدار الأسطوانة": "Cylinder wall", "بارد: بيضوي": "Cold: oval", "حار: دائري": "Hot: round", "اتجاه المسمار": "Line of the pin" },
  facts: [],
  build(THREE) {
    const root = new THREE.Group(), M = {}, G = {}, at = {}; for (const k of ["piston", "rod", "pin", "p1", "p2", "wall"]) root.add(G[k] = new THREE.Group()); G.pin.add(G.p1, G.p2);
    const put = (k, ids, color, to, side) => { M[k] = M[k] || new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.25, transparent: true, side: THREE.DoubleSide }); for (const m of ids.flatMap(real)) { let g = m.geometry; g.computeBoundingBox(); const b = g.boundingBox; if (Math.abs((b.min.z + b.max.z) / 2 - O[2]) > 0.03) continue;
      if (side) { const h = new THREE.BufferGeometry(); for (const n of ["position", "normal"]) h.setAttribute(n, new THREE.Float32BufferAttribute(g.attributes[n].array.filter((_, i) => (g.attributes.position.array[i - i % 9 + 2] - O[2]) * side > 0), 3)); g = h; }
      const q = new THREE.Mesh(g, M[k]); q.position.set(-O[0], -O[1], -O[2]); q.renderOrder = k === "piston" ? 2 : k === "wall" ? 3 : 0; to.add(q); } };
    put("piston", ["piston_rings"], ALLOY, G.piston); put("rod", ["connecting_rod", "rod_cap"], STEEL, G.rod); put("bush", ["piston_pin_bushing"], 0xb08d4a, G.rod); put("pin", ["piston_pin"], HOT, G.pin); for (const s of [1, -1]) put("plug", ["piston_pin_plug"], 0x3f8fe0, G[s > 0 ? "p1" : "p2"], s); put("wall", ["cylinder_barrel"], STEEL, G.wall);
    M.mark = new THREE.MeshStandardMaterial({ color: 0xe8ecf2, transparent: true }); for (let i = 0; i < 3; i++) { const q = new THREE.Mesh(new THREE.BoxGeometry(0.0018, 0.0018, 0.1), M.mark), a = i * 2.094; q.position.set(Math.cos(a) * 0.0113, Math.sin(a) * 0.0113, 0); G.pin.add(q); }
    for (const k of ["crown", "pin", "plug", "rod", "bush", "wall", "a", "b", "t1", "t2"]) root.add(at[k] = new THREE.Object3D());
    return { root, M, G, at, cold: new THREE.Color(ALLOY), warm: new THREE.Color(HOT) };
  },
  pose(o, p) {
    const { M, G, at } = o, out = 1 - seg(p, 0.13, 0.24), far = 1 - seg(p, 0.23, 0.31), end = seg(p, 0.53, 0.59), top = seg(p, 0.73, 0.8), heat = seg(p, 0.86, 0.95), glass = seg(p, 0.3, 0.35), show = (k, a) => { M[k].opacity = a; M[k].visible = a > 0.02; M[k].depthWrite = a > 0.6; };
    // the pin and its plugs are shown a little short, so that their play against the wall can be seen
    const k = lerp(1, 0.93, end), slide = 0.0053 * (seg(p, 0.6, 0.635) - 2 * seg(p, 0.65, 0.69) + seg(p, 0.7, 0.73)), swing = Math.sin(Math.max(0, p - 0.31) * 45) * 0.19 * (1 - seg(p, 0.5, 0.55));
    G.rod.rotation.z = swing - TILT; G.pin.position.z = 0.115 * out + slide; G.pin.scale.z = k; G.pin.rotation.z = Math.max(0, p - 0.31) * 24; G.p1.position.z = 0.045 * far; G.p2.position.z = -0.19 * far; G.piston.scale.z = lerp(1, lerp(0.91, 1, heat), top);
    show("piston", lerp(lerp(1, 0.3, glass), 1, top)); for (const n of ["pin", "plug", "mark"]) show(n, 1 - top); for (const n of ["rod", "bush"]) show(n, 1 - lerp(0.85 * end, 1, top)); show("wall", 0.3 * end + 0.1 * top); M.piston.color.copy(o.cold).lerp(o.warm, heat * 0.8);
    const z = 0.115 * out + slide; for (const [n, x, y, d] of [["crown", 0.045, 0.045, -0.02], ["pin", 0, 0.0112, z + (p < 0.3 ? 0.03 : -0.038)], ["plug", 0, 0.008, z + 0.045 * far + 0.058 * k], ["rod", -0.1, 0.012 - 0.1 * swing, 0.008], ["bush", -0.012, 0.012, 0.012], ["wall", 0, 0.045, 0.055], ["a", 0.052, 0, -0.09], ["b", 0.052, 0, 0.09], ["t1", 0, 0, 0.0655], ["t2", 0, 0, -0.0655]]) at[n].position.set(x, y, d);
    // from below the skirt; then straight up into it; then round to the other side and straight down on the crown
    const a = lerp(lerp(2.33, Math.PI, end), 0, top), h = 0.42 * (1 - end), c = 0.045 * out; return { pos: [Math.cos(a) * 0.9, h, Math.sin(a) * 0.9 + c], target: [lerp(-0.034, 0, end), 0, c], fov: lerp(lerp(lerp(12.4, 14.6, out), 11.4, end), 13, top) };
  },
  over(g, W, H, p, C, env) {
    const T = tags(g, W, H, C, env), s = z1(W, H), L = (k, t, a = "tb", c = C.ink, d = 40) => { const q = env.at(k); T(t, q[0], q[1], { d: d * s, lead: true, at: a, c }); };
    if (p < 0.3) { L("crown", "المكبس"); L("pin", "مسمار المكبس", "bt", C.accent, 46); L("plug", "سدادة لينة", "tb", C.ctrl); }
    else if (p < 0.53) { L("pin", "حر الدوران", "tb", C.accent, 60); L("bush", "الجلبة", "bt"); L("rod", "ذراع التوصيل", "bt", C.ink, 34); }
    else if (p > 0.59 && p < 0.73) { L("plug", "سدادة لينة", "bt", C.ctrl, 70); L("wall", "جدار الأسطوانة", "tb", C.ink, 40); const t = env.at(p < 0.67 ? "t1" : "t2"); if ((p > 0.628 && p < 0.658) || (p > 0.683 && p < 0.707)) disc(g, t[0], t[1], 19 * s, null, C.accent, 3.5); }
    else if (p > 0.8) { head(g, env.t(p < 0.9 ? "بارد: بيضوي" : "حار: دائري"), W, C, { c: p < 0.9 ? C.ctrl : C.accent }); const a = env.at("a"), b = env.at("b"); line(g, [a, b], alpha(C.ink, 0.75), 1.6, { dash: [7, 5] }); T("اتجاه المسمار", b[0], b[1], { d: 18 * s, at: "bt" }); }
  },
};
