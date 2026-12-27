// E198: air that comes in after the fuel servo. Two opposite cylinders seen from the front, fed by one servo under the sump: every ball of air from the servo is measured, and each port gets the same fuel. At the right port the gasket has shrunk:
// at idle the pressure in the pipe is far below the outside air's, which is pushed in through the gap; at high power the pipe is nearly at the outside pressure and the same gap adds a small share. Then the search, engine stopped: a gentle pressure inside, soapy water outside.
// Our own drawing after the places of the aircraft's parts (site/v2/viewer/parts/powerplant.js: the ports, the pipes, the control unit; centimetres); the pipes are drawn a little wide. Shares and pressures show the idea, they are not measurements.
import { seg, segLin, lerp, alpha, tags, label, box, line, arrow } from "../draw.js";
const EX = "هواء غير مقيس", LEAN = "خليط فقير", OKAY = "خليط سليم", AIR = "هواء مقيس", FUEL = "وقود", UNIT = "وحدة التحكم", PLATE = "قرص الخانق", PIPE = "أنبوب السحب", HEAD = "رأس الأسطوانة", SHR = "حشية منكمشة", BUB = "فقاعات", SOFT = "ضغط لطيف من الداخل", POUT = "ضغط الخارج", PIN = "ضغط الأنبوب", power = (p) => seg(p, 0.61, 0.68), way = (p) => segLin(p, 0, 0.61) * 2.4 + segLin(p, 0.61, 0.83) * 2.2;   // way: how far the air has gone
export default {
  id: "unmeasured_air", kind: "flow", dur: 26, three: "prop",
  labels: { [UNIT]: "Control unit", [PLATE]: "Throttle plate", [PIPE]: "Intake pipe", [HEAD]: "Cylinder head", [SHR]: "Shrunken gasket", [EX]: "Unmeasured air", [BUB]: "Bubbles", [SOFT]: "Gentle pressure inside", [POUT]: "Outside", [FUEL]: "Fuel", [AIR]: "Measured air", [OKAY]: "Right mixture", [LEAN]: "Lean mixture", [PIN]: "In the pipe" },
  facts: [],
  rect: (W, H) => (W / H > 1.35 ? [0, 0, W * 0.68, H] : [0, 0, W, H * 0.64]),
  build(THREE) {
    const root = new THREE.Group(), at = {}, P = Math.PI, mat = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.2, side: 2, ...o }), curve = (s) => new THREE.CatmullRomCurve3(s.split(" ").map((q) => new THREE.Vector3(...q.split(",").map(Number)))), sides = [], ball = new THREE.SphereGeometry(1, 12, 9);
    const glass = { transparent: true, opacity: 0.2, depthWrite: false }, alu = mat(0x9aa4ae, glass), pipe = mat(0x9aa4ae, { ...glass, opacity: 0.36 }), steel = mat(0x8b949d), gold = mat(0xb98a2a), mid = "10,-19,0 21,-19,0 29.5,-18.4,0 33.4,-16.4,0 34.6,-13.2,0 34.6,-11.8,0", end = " 34.6,-9,0 33.6,-5,0 29,-2.6,0 23,-1.6,0 15,-1,0";
    const add = (g, m, par, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); par.add(o); return o; }, slab = (w, h, d, ...q) => add(new THREE.BoxGeometry(w, h, d), alu, ...q), rod = (r, l, r2 = r) => new THREE.CylinderGeometry(r, r2, l, 28).rotateZ(P / 2), tube = (s, G) => add(new THREE.TubeGeometry(curve(s), 50, 2, 20), pipe, G);
    const ring = (depth) => { const q = new THREE.Shape().absellipse(0, 0, 5, 3, 0, 2 * P); q.holes.push(new THREE.Path().absarc(0, 0, 2, 0, 2 * P)); return new THREE.ExtrudeGeometry(q, { depth, bevelEnabled: false }).rotateX(-P / 2); };
    root.scale.setScalar(0.05); slab(19, 15, 24, root, 0, 0, -4); slab(20, 8, 24, root, 0, -17.5, -4); add(rod(3.4, 9).rotateY(P / 2), pipe, root, 0, -27, 3); const plate = add(rod(3.1, 0.3).rotateY(P / 2), gold, root, 0, -27, 6);
    for (const s of [1, -1]) {
      const G = new THREE.Group(); G.scale.x = s; root.add(G); tube(mid, G); tube("34.6,-10.6,0" + end.slice(0, 30), G); add(rod(2.6, 4), steel, G, 11, -19); add(ring(0.9), steel, G, 34.6, -12.9); const gask = add(ring(0.9), mat(0xc2602a), G, 34.6, -12);
      // the head with its fins, the barrel, the intake valve, the nozzle
      slab(14, 21, 17, G, 33, -0.6, -1); for (let i = 0; i < 5; i++) { slab(0.35, 23, 19, G, 28 + i * 2.5, 0.6, -1); add(rod(8.4, 0.35), alu, G, 13 + i * 2.6, 0, -1); } add(rod(2.5, 1.1, 0.5), steel, G, 24.6, -2); add(rod(0.42, 17), steel, G, 33, -2); add(rod(0.6, 4), gold, G, 40.6, -5.5, 2.3);
      const set = (path, n, c, r) => ({ path: curve(path), r, m: Array.from({ length: n }, () => add(ball, mat(c, { emissive: c, emissiveIntensity: 0.35 }), G)) });
      sides.push({ s, gask, S: [set("0,-27,9 0,-27,1 0.8,-23,-3 3,-19,-1 " + mid + end, 30, 0x2ec0c4, 0.72), set("38.6,-5.4,2.2 35.6,-5.2,0.8 33,-4.4,0 29,-2.6,0 23,-2.8,0 15,-3,0", 8, 0x3f7fe0, 0.6), set("47,-15,7 41,-12.6,3.5 36.8,-11.5,0.9" + end, 9, 0xe88f0c, 0.8)] });
    }
    const soap = mat(0xdff2ff, { transparent: true, opacity: 0.5 }), bub = Array.from({ length: 11 }, () => add(ball, soap, root));
    for (const [k, ...q] of [["servo", 0, -30.4, 7], ["pipe", -21, -21, 0], ["inner", 27, -20.5, 0], ["head", 33, 11, 6], ["gask", 38, -11.6, 2.4], ["in", 43, -14, 5], ["c1", 18, 7, 0], ["c0", -18, 7, 0]]) { at[k] = new THREE.Group(); at[k].position.set(...q); root.add(at[k]); }
    return { root, at, sides, plate, bub };
  },
  pose(o, p) {
    const e = power(p), g = seg(p, 0.2, 0.27), k = way(p), run = 1 - seg(p, 0.8, 0.83), t = seg(p, 0.87, 0.91), put = (m, S, u, a) => { m.visible = a > 0.02; m.position.copy(S.path.getPointAt(u)); m.scale.setScalar(S.r * a || 1e-4); }; o.plate.rotation.x = lerp(0.16, 1.42, e) * run;
    for (const { s, gask, S } of o.sides) {
      if (s > 0) { gask.scale.set(1 - 0.25 * g, 1 - 0.55 * g, 1 - 0.25 * g); gask.position.x = 34.6 - 1.2 * g; }
      S.forEach((q, j) => q.m.forEach((m, i) => { const u = (i / q.m.length + k * (j > 1 ? 0.62 : 0.3)) % 1; put(m, q, u, [i % 3 ? e : 1, i % 2 ? e : 1, s < 0 ? 0 : seg(p, 0.32, 0.36) * (i % 3 ? 1 - e : 1)][j] * seg(u, 0, 0.05) * (1 - seg(u, 0.93, 1)) * run); }));
    }
    const M = o.sides[0].S[0]; if (t) M.m.forEach((m, i) => put(m, M, 0.36 + ((i / 30 + p * 2.4) % 1) * 0.3, i % 2 ? 0 : 0.8 * t));
    o.bub.forEach((m, i) => { const a = i * 1.5 % 3.3 - 0.6, r = (0.3 + 1.1 * ((i * 0.381 + p * 9) % 1)) * t; m.position.set(34.6 + 4.8 * Math.cos(a), -11.4 - 0.7 * r, 3 * Math.sin(a) + 0.6 * r); m.scale.setScalar(r || 1e-4); });
    // all of it; close on the port; the right half with the throttle; all of it; the right half; the port again
    const Q = [[0, -11, 112, 0.08, 0.02], [35.4, -11.6, 27, 0.5, -0.12], [22, -13.5, 74, 0.14, -0.06]]; let c = Q[0]; for (const [a, i, j] of [[0.13, 0, 1], [0.29, 1, 2], [0.46, 2, 0], [0.6, 0, 2], [0.8, 2, 1]]) if (p > a) c = Q[i].map((v, n) => lerp(v, Q[j][n], seg(p, a, a + 0.06)));
    const h = 0.05 * c[2], x = c[0] * 0.05, y = c[1] * 0.05; return { pos: [x + h * c[3], y + h * c[4], h], target: [x, y, 0], fov: 30 };
  },
  over(g, W, H, p, C, env) {
    const w = W / H > 1.35, T = tags(g, W, H, C, env), e = power(p), bad = seg(p, 0.47, 0.52), n = (k, s, a, d, c) => T(s, ...env.at(k), { at: a, d, lead: true, ...(c && { c, w: 700 }) }), L = (s, x, y, o) => label(g, env.t(s), x, y, { s: Math.max(11, T.fs - 1.5), w: 600, ...o }), R = (c, ...q) => { g.fillStyle = c; g.fillRect(...q); };
    const X = w ? W * 0.68 : 0, y0 = w ? 0 : H * 0.64, O = C.accent; R(C.panel, ...T.keep([X, y0, W - X, H - y0]));
    // the pressure in the pipe against the outside air's
    const cx = w ? W * 0.84 - 15 : W - 62, cy = w ? H * 0.62 : y0 + 26, ch = w ? H * 0.27 : H - y0 - 46, v = lerp(lerp(0.3, 0.72, e), 0.8, seg(p, 0.8, 0.83)) + 0.1 * seg(p, 0.87, 0.91), Y = (q) => cy + ch * (1 - q), c = v > 0.8 ? C.hyd : C.sys;
    box(g, cx, cy, 30, ch, 2, C.bg, C.muted); R(alpha(c, 0.7), cx, Y(v), 30, ch * v); line(g, [[cx - 8, Y(0.8)], [cx + 38, Y(0.8)]], O, 2.2); L(PIN, cx + 15, cy + ch + 11, { c }); L(POUT, cx + 15, cy - 11, { c: O }); if (p > 0.32 && e < 0.1) arrow(g, cx + 15, Y(0.77), cx + 15, Y(0.36), O, 3, 8);
    // what each of the two cylinders gets: the same fuel, the same measured air, and the air that nobody measured
    const x0 = X + (w ? W * 0.02 : 12), u = (w ? W * 0.21 : W - 100) / 100, D = [[FUEL, C.fuel, 14], [AIR, C.sys, 62], [EX, O, lerp(26, 4, e)]];
    if (p < 0.81) { [OKAY, LEAN].forEach((s, i) => { let x = x0; const y = w ? H * (0.1 + 0.13 * i) : y0 + 14 + i * 28; D.slice(0, 2 + i).forEach(([, k, b], j) => { b *= u * (j > 1 ? bad : lerp(0.5, 1, e)); R(alpha(k, 0.8), x, y, b, 18); x += b; }); if (p > 0.53 && p < 0.6) L(s, x + 7, y + 9, { a: "left", c: i ? O : C.hyd }); });
      D.slice(0, 2 + (bad > 0)).forEach(([s, k], i) => { const y = w ? H * (0.4 + 0.055 * i) : y0 + 78 + 16 * i; R(k, x0, y - 4, 8, 8); L(s, x0 + 13, y, { a: "left" }); }); }
    if (p < 0.12) { n("servo", UNIT, "r", 26); n("pipe", PIPE, "b", 12); n("head", HEAD, "b", 22); } else if (p > 0.19 && p < 0.29) n("gask", SHR, "b", 40, O); else if (p > 0.53 && p < 0.6) { n("c0", OKAY, "t", 16, C.hyd); n("c1", LEAN, "t", 16, O); }
    else if (p > 0.35 && p < 0.8 && (p < 0.46 || p > 0.67)) { n("in", EX, "b", 18, O); n("servo", PLATE, "b", 10); } else if (p > 0.9) { n("gask", BUB, "b", 40, O); n("inner", SOFT, "b", 14, C.hyd); }
  },
};
