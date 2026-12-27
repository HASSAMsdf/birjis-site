// E206: the firing end of a plug, face on. A clean one sparks; dry soot, wet oil and hard beads of lead each grow over it and carry the voltage to the shell instead; then the electrodes wear away and the gap widens. Beside it the tray of the engine's eight plugs: how many are like this one says where to look.
// The shapes follow AC 43.13-1B Figures 8-6, 8-6a, 8-6b and 8-6d (thick electrodes: two dark hollows above and below) and PP Figures 4-55 to 4-57; the sizes are those of the plug of the aircraft, in millimetres. Which plugs of the tray are fouled is our example.
import { seg, lerp, tags, label, line, disc } from "../draw.js";
const N = ["القطب المركزي", "القطب الأرضي", "أنف العازل", "الجهد يهرب", "فجوة واسعة", "علوية", "سفلية", "طبيعية", "سخام جاف", "زيت مبتل", "حبيبات رصاص", "أقطاب متآكلة", "زيت في الاثنتين", "رواسب خفيفة", "خليط خمول غني", "زيت نزل بعد الإطفاء", "رصاص الوقود", "عمر طويل", "افحص الأسطوانة"], EN = "Center electrode,Ground electrode,Insulator nose,Voltage leaks,A wide gap,Upper,Lower,Normal,Dry soot,Wet oil,Beads of lead,Worn electrodes,Oil on both,Light deposits,Rich idle mixture,Oil drained after shutdown,Lead in the fuel,Long service,Inspect the cylinder".split(",");
const IN = [0, 0.15, 0.34, 0.53, 0.71, 0.87, 2], now = (p) => IN.findIndex((t, i) => p < IN[i + 1]), DOT = ["#b7a88f", "#2b2b2e", "#050505", "#4a4338", "#b7a88f"];
// how far each state has grown: soot, oil, lead, wear
const amt = (p, i) => seg(p, IN[i] + 0.02, IN[i] + 0.1) * (1 - seg(p, IN[i + 1] - 0.012, IN[i + 1] + 0.012)) + (i === 2 ? seg(p, 0.87, 0.9) : 0);
export default {
  id: "plug_faces", kind: "model", dur: 26, three: "prop", labels: Object.fromEntries(N.map((k, i) => [k, EN[i]])), facts: [],
  rect: (W, H) => (W / H > 1.35 ? [0, 0, W * 0.62, H] : [0, 0, W, H * 0.66]),
  build(THREE) {
    const root = new THREE.Group(), at = {}, P = Math.PI, mat = (color, o) => Object.assign(new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.3, side: 2, ...o }), { base: new THREE.Color(color) }); root.scale.setScalar(0.05);
    const M = [mat(0x3f4a53), mat(0xb3a180, { metalness: 0 }), mat(0x6b5a45), mat(0x6b5a45)], lead = mat(0x0d0b08, { roughness: 0.7 }), oil = mat(0x070403, { roughness: 0.12 }), soot = mat(0x030303, { roughness: 1 }), R = (i) => { const v = Math.sin(i * 12.9898) * 43758.5; return v - Math.floor(v); };
    const turn = (g, q, m) => { const o = new THREE.Mesh(new THREE.LatheGeometry(q.flatMap(([r, z]) => [0, 0].map(() => new THREE.Vector2(r, z))), 64).rotateX(P / 2), m); g.add(o); return o; };
    const face = (y) => {
      const g = new THREE.Group(); g.position.y = y; root.add(g); turn(g, [[7, -14], [7, 0], [7.4, 0.3], [8.6, 0.3], [9, -0.2], ...Array.from({ length: 24 }, (_, i) => [i % 2 ? 9 : 8.2, -1 - i * 0.7]), [11, -18], [11, -22]], M[0]); turn(g, [[1.9, 0], [2.9, 0], [3.6, -4], [6, -12], [7, -13]], M[1]);
      const core = turn(g, [[0, 1.2], [1.7, 1.2], [1.9, 1], [1.9, -3]], M[2]), shoes = [0, P].map((a) => { const s = new THREE.Shape(); s.absarc(0, 0, 7.6, -0.62, 0.62); s.absarc(0, 0, 2.7, 0.9, -0.9, true); const o = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 2, bevelEnabled: true, bevelSize: 0.15, bevelThickness: 0.15, bevelSegments: 2, curveSegments: 24 }), M[3]), h = new THREE.Group(); o.position.z = -0.9; h.rotation.z = a; h.add(o); g.add(h); return o; });
      // the deposits: flakes of soot and drops of oil on rim and electrodes, beads in the hollow between nose and shell
      const some = (n, m, k, f) => { const o = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), m, n); g.add(o); o.q = Array.from({ length: n }, (_, i) => f(R(i + 1), 2 * P * R(i + 0.5), R(i * 3 + 7), i / n)); o.k = k; return o; };
      const skin = (z, d) => (u, a, v) => { const r = 8.7 * Math.sqrt(u); return [a, r, r > 7.5 ? 0.35 : 1.2, r > 7.5 || r < 1.6 || (r > 2.9 && Math.abs(Math.sin(a)) < 0.52) ? z + d * v : 0]; };
      return { g, core, shoes, bits: [some(260, soot, 0.5, skin(0.14, 0.24)), some(130, oil, 0.45, skin(0.25, 0.6)), some(150, lead, 1, (u, a, v, i) => [a, 3.2 + 3.5 * u, lerp(-6, 0.6, i), 0.5 + 0.5 * v])] };
    };
    const faces = [face(0), face(22)], tray = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), mat(0x1c2329, { roughness: 1 })); tray.position.z = -22; root.add(tray);
    Object.entries({ core: [0, 0.6, 1.2], shoe: [6, -0.6, 1.2], nose: [-1.4, 2.2, 0], gap: [2.4, 0.7, 1.4], shell: [3.2, 6.4, 0], mid: [1.9, 3.8, 0] }).forEach(([k, q]) => { at[k] = new THREE.Group(); at[k].position.set(...q); root.add(at[k]); }); return { D: new THREE.Object3D(), root, at, M, faces, black: new THREE.Color(0x030304) };
  },
  pose(o, p) {
    const [s, l, b, w] = [1, 2, 3, 4].map((i) => amt(p, i)); o.M.forEach((m) => { m.color.copy(m.base).lerp(o.black, Math.max(s * 0.92, l * 0.97)); m.roughness = 0.5 + 0.5 * s - 0.42 * l; });
    o.faces.forEach(({ g, core, shoes, bits }, i) => { g.visible = !i || p > 0.86; core.scale.x = 1 - 0.35 * w; shoes.forEach((h) => { h.position.x = 1.1 * w; h.scale.z = 1 - 0.4 * w; }); bits.forEach((L, k) => { const v = [s, l, b][k], D = o.D; L.visible = v > 0.01; L.q.forEach(([a, r, z, c], j) => { const e = c * seg(v, (j / L.q.length) * 0.8, (j / L.q.length) * 0.8 + 0.2) + 1e-4; D.position.set(r * Math.cos(a), r * Math.sin(a), z); D.scale.set(e, e, e * L.k); D.updateMatrix(); L.setMatrixAt(j, D.matrix); }); L.instanceMatrix.needsUpdate = true; }); });
    const z = seg(p, 0.87, 0.92), h = lerp(21, 42, z) * 1.87, y = 11 * z; return { pos: [0.24 * h * 0.05, (y + 0.18 * h) * 0.05, h * 0.05], target: [0, y * 0.05, 0], fov: 30 };
  },
  over(g, W, H, p, C, env) {
    const w = W / H > 1.35, k = now(p), T = tags(g, W, H, C, env), n = (key, i, a, d, c) => T(N[i], ...env.at(key), { at: a, d, lead: true, ...(c && { c, w: 700 }) }), X = w ? W * 0.62 : 0, y0 = w ? 0 : H * 0.66, b = W - X, s = Math.max(11, T.fs - 1), en = env.lang === "en"; g.fillStyle = C.panel; g.fillRect(...T.keep([X, y0, b, H - y0]));
    // the spark, or the way the voltage takes when it does not jump
    const c = env.at("core"), q = env.at("gap"), dead = Math.max(amt(p, 1), amt(p, 2), amt(p, 3)), worn = amt(p, 4), beat = Math.floor(p * 170), e = env.at("shoe"), U = (u, j) => [lerp(lerp(c[0], q[0], 0.7), lerp(q[0], e[0], worn * 0.45 + 0.1), u), q[1] + (j ? ((beat * 7 + j * 5) % 9) - 4 : 0)];
    if (dead < 0.6 && (worn > 0.5 ? beat % 5 === 4 : beat % 2 === 0) && k < 5) { const z = [0, 1, 2, 3, 4].map((j) => U(j / 4, j % 4)); line(g, z, C.fuel, 6); line(g, z, "#fff", 2.4); }
    if (dead > 0.9 && k < 5) { line(g, [c, env.at("mid"), env.at("shell")], C.accent, 2.6, { dash: [6, 5], off: -p * 900 }); n("mid", 3, "r", 36, C.accent); }
    if (p < 0.13) { n("core", 0, "l", 58); n("shoe", 1, "b", 60); n("nose", 2, "t", 44); } else if (worn > 0.9) n("gap", 4, "t", 60, C.accent);
    // the tray: four cylinders, an upper and a lower plug each
    const tw = w ? b : W * 0.52, tx = w ? X : 0, th = w ? H * 0.5 : H - y0, R = Math.min(tw / 13, th / 7), hit = (i, r) => (k === 2 ? r : k === 5 ? i === 2 : 1);
    [0, 1].forEach((r) => { const y = y0 + th * (0.32 + 0.38 * r); label(g, env.t(N[5 + r]), tx + 10, y, { s: s - 1, c: C.muted, a: "left" }); for (let i = 0; i < 4; i++) { const x = tx + tw * (0.36 + 0.17 * i), on = hit(i, r); disc(g, x, y, R, DOT[on ? (k === 5 ? 2 : k) : 0], k === 5 && on ? C.power : on && k ? C.accent : C.muted, on && k ? 2.5 : 1.2); disc(g, x, y, R * 0.3, on && k ? null : C.panel, C.muted, 1); if (!r) label(g, String(i + 1), x, y - R - s * 0.75, { s: s - 1, c: C.muted }); } });
    const x = w ? X + b / 2 : W * 0.76, y = w ? H * 0.64 : y0 + (H - y0) * 0.36; label(g, env.t(N[7 + k]), x, y, { s: s + 3, w: 700, c: k === 5 ? C.power : k ? C.accent : C.hyd, mw: (w ? b : W * 0.46) - 12 }); label(g, env.t(N[13 + k]), x, y + s * 2.1, { s: s + 1, c: C.ink, mw: (w ? b : W * 0.46) - 12 });
  },
};
