// E184: four bearings, cut open, take the same two loads one after the other: a push across the shaft and a push along it. The balls and rollers that carry a load light up in amber: only the lower ones for the load across, all of them for the load along. Under the push along, the shaft slides out of the plain one and out of the straight rollers.
// The half shell is the model's own main bearing shell and the tapered cone with its rollers is the model's own wheel bearing (GL, in the app's axes; its cup is drawn from the model's own section); the ball and the straight roller bearing are drawn here after PP p. 1-23, Figure 1-33. In a wheel the axle stands still and the outer ring turns. Without the app (the tests in Node) only the drawn ones show.
import { cl, seg, lerp, PI2, arrow } from "../kit.js";
import { tags, head, tick, cross, z1 } from "../draw.js";
const real = (id) => { const B = typeof GL !== "undefined" && GL.dbg && GL.dbg(); return B && B.root ? B.root.children.filter((m) => m.isMesh && m.userData.id === "c7_" + id) : []; };
const HALF = (k) => (k ? 0.034 : 0.05), NAME = ["محمل عادي", "محمل كروي", "بكرات أسطوانية", "بكرات مخروطية"], STEEL = 0x76808c, LIT = 0xffa01e, BRASS = 0xb08d4a, now = (p) => { const k = Math.min(3, Math.floor(p * 4)); return [k, p * 4 - k]; };
export default {
  id: "bearing_loads", kind: "model", dur: 46, three: "prop",
  labels: { "محمل عادي": "Plain bearing", "محمل كروي": "Ball bearing", "بكرات أسطوانية": "Straight rollers", "بكرات مخروطية": "Tapered rollers", "حمل قطري": "Radial load", "حمل محوري": "Thrust load", "غشاء الزيت": "Oil film" },
  facts: [],
  build(THREE) {
    const root = new THREE.Group(), kinds = [], at = {}, mat = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.25, side: THREE.DoubleSide, ...o }), steel = mat(STEEL), dark = mat(0x59626d), face = mat(BRASS), white = mat(0xd8dee6);
    const add = (g, m, to, o = [0, 0, 0]) => { const q = new THREE.Mesh(g, m); q.position.set(...o); to.add(q); return q; }, groove = (s, r) => Array.from({ length: 9 }, (_, i) => { const x = (i - 4) * 0.00085; return [0.0248 + s * Math.sqrt(0.0041 ** 2 - x * x), x * r]; });
    // the model's rollers have few sides: one normal for all the triangles that meet at a corner makes them look round
    const smooth = (g) => { const P = g.attributes.position, N = g.attributes.normal, s = {}, key = (i) => [P.getX(i), P.getY(i), P.getZ(i)].map((v) => v.toFixed(5)).join(), V = () => new THREE.Vector3(); for (const w of [0, 1]) for (let i = 0; i < P.count; i++) { const q = s[key(i)] = s[key(i)] || V(); w ? N.setXYZ(i, q.normalize().x, q.y, q.z) : q.add(V().fromBufferAttribute(N, i)); } return g; };
    // a ring turned from its section [radius, along]: whole, or its far half with the cut faces shown
    const ring = (s, to, half) => { const g = new THREE.LatheGeometry([...s, s[0]].map(([r, x]) => new THREE.Vector2(r, x)), 48, half ? Math.PI / 2 : 0, half ? Math.PI : PI2); g.rotateZ(-Math.PI / 2); add(g, steel, to); if (half) for (const y of [1, -1]) add(new THREE.ShapeGeometry(new THREE.Shape(s.map(([r, x]) => new THREE.Vector2(x, y * r)))), face, to); };
    for (let k = 0; k < 4; k++) { const G = new THREE.Group(), sh = new THREE.Group(), orb = new THREE.Group(), R = k ? 0.0187 : 0.0294, el = [], E = (g, a, o) => { const m = mat(STEEL); el.push([m, a]); return add(g, m, orb, o); }; root.add(G); G.add(sh, orb);
      const e = HALF(k) * 2, c = new THREE.CylinderGeometry(R, R, e, 48); c.rotateZ(Math.PI / 2); add(c, dark, sh); for (const a of [0, 2.1, 4.2]) add(new THREE.BoxGeometry(e + 0.0002, 0.0012, 0.0022), white, sh, [0, Math.cos(a) * R, Math.sin(a) * R]).rotation.x = a;
      const w = 0.0075, box = (a, b) => [[a, -w], [b, -w], [b, w], [a, w]];
      if (k === 1) { ring([[0.0188, -w], [0.0228, -w], ...groove(-1, 1), [0.0228, w], [0.0188, w]], sh); ring([[0.0305, w], [0.0268, w], ...groove(1, -1), [0.0268, -w], [0.0305, -w]], G, 1); } if (k === 2) { ring(box(0.0188, 0.0212), sh); ring(box(0.0284, 0.0305), G, 1); }
      if (k === 1 || k === 2) for (let i = 0; i < 12; i++) { const a = i / 12 * PI2, g = k === 1 ? new THREE.SphereGeometry(0.004, 24, 16) : new THREE.CylinderGeometry(0.0036, 0.0036, 0.013, 20); g.rotateZ(Math.PI / 2); E(g, a, [0, Math.cos(a) * 0.0248, Math.sin(a) * 0.0248]); }
      let film; if (!k) { film = mat(0xf09413, { transparent: true, opacity: 0.85 }); const g = new THREE.CylinderGeometry(0.0302, 0.0302, 0.052, 40, 1, true, -1.1, 2.2); g.rotateZ(Math.PI / 2); g.rotateX(Math.PI / 2); add(g, film, G); for (const m of real("main_bearing").slice(1)) { const P = m.geometry.attributes.position.array, q = []; for (let i = 0; i < P.length; i += 9) if (Math.abs((P[i + 2] + P[i + 5] + P[i + 8]) / 3 + 3.3761) < 0.05) for (let j = 0; j < 9; j += 3) q.push(-P[i + j + 2] - 3.3761, P[i + j + 1] - 1.37, P[i + j]); const h = new THREE.BufferGeometry(); h.setAttribute("position", new THREE.Float32BufferAttribute(q, 3)); h.computeVertexNormals(); add(h, face, G); } }
      if (k === 3) { ring([[0.0305, 0.0067], [0.0305, -0.0069], [0.0299, -w], [0.0271, -w], [0.0291, w], [0.0298, w]], G, 1); for (const m of real("wheel_bearing").slice(0, 1)) { const P = m.geometry.attributes.position.array, N = m.geometry.attributes.normal.array, by = {}; for (let i = 0; i < P.length; i += 9) { const y = P[i + 1] + P[i + 4] + P[i + 7] - 0.6675, z = P[i + 2] + P[i + 5] + P[i + 8] + 4.6053, u = [0, 3, 6].every((j) => Math.abs(P[i + j] - 1.3455) > 0.00845) ? "c" : Math.round(Math.atan2(z, y) / PI2 * 12 + 12) % 12, b = by[u] = by[u] || [[], []]; for (let j = 0; j < 9; j++) { b[0].push(P[i + j] - [1.3455, 0.2225, -1.5351][j % 3]); b[1].push(N[i + j]); } }
        for (const u in by) { const g = new THREE.BufferGeometry(); ["position", "normal"].forEach((n, i) => g.setAttribute(n, new THREE.Float32BufferAttribute(by[u][i], 3))); u === "c" ? add(g, steel, sh) : E(smooth(g), u / 12 * PI2); } } }
      kinds.push({ G, sh, orb, el, film }); }
    for (const k of ["top", "up", "end", "far", "film"]) root.add(at[k] = new THREE.Object3D()); at.film.position.set(-0.012, -0.0302, 0);
    return { root, at, kinds, base: new THREE.Color(STEEL), lit: new THREE.Color(LIT) };
  },
  pose(o, p) {
    const [k, u] = now(p), ra = seg(u, 0.12, 0.2) * (1 - seg(u, 0.48, 0.54)), th = seg(u, 0.58, 0.66), turn = p * 60, slip = k % 2 ? 0 : -0.026 * seg(u, 0.62, 0.92), e = HALF(k), y = k ? 0.0187 : 0.0294; for (const [n, x, h] of [["top", e - 0.011, y], ["up", e - 0.011, k ? 0.037 : 0.049], ["end", e + 0.002 + slip, 0], ["far", e + (k ? 0.026 : 0.034) + slip, 0]]) o.at[n].position.set(x, h, 0);
    o.kinds.forEach((q, i) => { q.G.visible = i === k; q.sh.rotation.x = i === 3 ? 0 : turn; const s = i === 3 ? 0.55 : 0.43; q.orb.rotation.x = turn * s;
      q.sh.position.x = i % 2 ? 0 : slip; if (q.film) q.film.opacity = 0.25 + 0.6 * ra;
      for (const [m, a] of q.el) m.color.copy(o.base).lerp(o.lit, cl(Math.max(ra * Math.max(0, -Math.cos(a + turn * s)) * 1.15, k === 2 ? 0 : th * 0.85), 0, 1)); });
    return { pos: [0.17, 0.09, 0.36], target: k ? [0.008, 0.003, 0] : [0.014, 0.005, 0], fov: k ? 11.6 : 14.6 };
  },
  over(g, W, H, p, C, env) {
    const [k, u] = now(p), T = tags(g, W, H, C, env), s = z1(W, H), ra = u > 0.12 && u < 0.54, A = env.at(ra ? "up" : "far"), B = env.at(ra ? "top" : "end"); head(g, env.t(NAME[k]), W, C); if (u < 0.12 || (u >= 0.54 && u < 0.58)) return;
    arrow(g, ...A, ...B, C.accent, 6 * s, 15 * s); T(ra ? "حمل قطري" : "حمل محوري", A[0], A[1], { d: (ra ? 16 : 24) * s, at: ra ? "rt" : "tb", c: C.accent });
    if (ra ? u > 0.24 : u > 0.76) (ra || k % 2 ? tick : cross)(g, 28 * s, H - 28 * s, 14 * s, C); if (ra && !k) { const f = env.at("film"); T("غشاء الزيت", f[0], f[1], { d: 26 * s, lead: true, at: "bl" }); }
  },
};
