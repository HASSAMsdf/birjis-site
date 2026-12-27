// E277: length, ground plane, direction (AF p. 11-36 to 11-40). A rod half a wave long swings its current from end to end in half a cycle. Cut it in half and stand it on the metal skin: the skin does the work of the missing half (the faint
// mirror below). It radiates all round and nothing off its end. A bad contact under the base takes the lower half away. Then a wave from a far station: field upright, the rod answers; field level, the two rods on the fin answer.
// Our own model of the idea: the wave is drawn to the rod's own scale (four rods to a wave), the shapes and places are not the aircraft's.
import { cl, seg, lerp, tags, PI2, D2R } from "../draw.js";
const { sin, cos, abs, sign, PI } = Math, X0 = 0.3, X1 = 4.7, N = 92, K = 20;
const flat = (p) => seg(p, 0.79, 0.86) * PI / 2, bad = (p) => seg(p, 0.5, 0.55), skin = (p) => seg(p, 0.17, 0.25), all = (p) => seg(p, 0.34, 0.4) * (1 - seg(p, 0.48, 0.51));
export default {
  id: "rod_and_skin", kind: "model", dur: 32, three: "prop",
  labels: { "نصف موجة": "Half a wave", "ربع موجة": "A quarter wave", "الجلد: النصف الآخر": "Skin: the other half", "لا شيء من طرفه": "Nothing off its end", "تآكل تحت القاعدة": "Corrosion under the base", "مجال رأسي": "Upright field", "مجال أفقي": "Level field", "هوائي قائم": "Upright antenna", "قضيبان أفقيان": "Two level rods" },
  facts: [],
  build(THREE) {
    const root = new THREE.Group(), at = {}, P = {}, see = { transparent: true, depthWrite: false, side: THREE.DoubleSide }, std = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...see, ...o }), raw = (c, o) => new THREE.MeshBasicMaterial({ color: c, ...see, ...o }), add = (k, g, m, o = root) => { const e = new THREE.Mesh(g, m); o.add(e); return k ? (P[k] = e) : e; }, mark = (k, ...q) => { const e = new THREE.Object3D(); e.position.set(...q); root.add(e); at[k] = e; }, cyl = (a, b, h, n = 28) => new THREE.CylinderGeometry(a, b, h, n);
    const rod = (L) => cyl(0.028, 0.045, L, 16).translate(0, L / 2, 0), AMB = 0xffb23e, SEA = 0x3cc4c6;
    // a piece of the roof, gently curved, the rod with its lower half, its base, and the fin behind it with its two rods
    const sg = new THREE.PlaneGeometry(4.4, 2.6, 1, 18).rotateX(-PI / 2), q = sg.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, -0.08 * q.getZ(i) ** 2); sg.computeVertexNormals(); add("skin", sg, std(0x6f7a86)).position.x = -0.75;
    add("up", rod(1), raw(AMB, { depthWrite: true })); add("low", rod(1), raw(AMB)).rotation.x = PI; add("base", cyl(0.12, 0.17, 0.06), std(0x8a949f, { depthWrite: true })); add("rust", cyl(0.32, 0.36, 0.01), raw(0xc8642e)).position.y = 0.012;
    const s = new THREE.Shape([[-1.1, 0], [-2.35, 0], [-2.5, 1.3], [-1.95, 1.3]].map((v) => new THREE.Vector2(...v))); add("fin", new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: false }), std(0x6f7a86));
    P.v = [-1, 1].map((d) => { const m = add("", rod(1), raw(SEA)); m.position.set(-2.05, 1.12, 0.035); m.rotation.set(d * PI / 2, 0, d * 0.35, "ZXY"); return m; });
    // the field pattern, a ring round the rod; the wave, a sheet that stands in the plane of its electric field; arrows, the last one the current in the rod
    add("ring", new THREE.TorusGeometry(0.62, 0.52, 20, 60).rotateX(PI / 2), std(0x2f7fd0));
    const wg = new THREE.BufferGeometry(), ix = []; wg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 6 + 6), 3)); for (let i = 0; i < N; i++) ix.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2); wg.setIndex(ix); root.add((P.wave = new THREE.Group())); add("sheet", wg, raw(0x5fa4ea, { opacity: 0.34 }), P.wave).frustumCulled = false;
    const ag = new THREE.BoxGeometry(0.026, 1, 0.026), hg = new THREE.ConeGeometry(0.06, 0.14, 8), am = raw(0xcfe6ff); P.ar = []; for (let i = 0; i <= K; i++) P.ar.push([add("", ag, i < K ? am : raw(0xffffff), i < K ? P.wave : root), add("", hg, i < K ? am : raw(0xffffff), i < K ? P.wave : root)]);
    add("bar", new THREE.BoxGeometry(1, 0.05, 0.05), raw(AMB));
    for (const k of [["top", 0, 1.02, 0], ["bar", 2.6, -1.15, 0], ["bar4", 2.1, -0.5, 0], ["under", 0, -0.62, 0], ["foot", 0.1, 0, 0.36], ["wave", 2.4, 1.2, 0], ["over", 0, 1.3, 0], ["vr", -2.35, 1.12, 0.8]]) mark(...k); return { root, at, P };
  },
  pose(o, p) {
    const P = o.P, w = p * 62, sk = skin(p), b = p < 0.64 ? bad(p) : 0, rx = p > 0.64, a = rx ? flat(p) : 0, I = (rx ? cos(a) : 1 - 0.7 * b) * sin(w), E = rx ? 1 : 1 - 0.7 * b, f = seg(p, 0.64, 0.69), r = all(p), see = (m, v) => { m.visible = v > 0.02; m.material.opacity = v; };
    const e = (x) => E * sin(PI2 / 4 * x + (rx ? w : -w)) * cl((X1 - x) / 0.8, 0, 1), pa = P.sheet.geometry.attributes.position, arr = ([m, h], x, y, v) => { const L = Math.max(0.001, abs(v) - 0.12); m.position.set(x, y + sign(v) * L / 2, 0); m.scale.y = L; h.position.set(x, y + sign(v) * (L + 0.06), 0); h.rotation.x = v < 0 ? PI : 0; h.visible = m.visible = abs(v) > 0.15; };
    for (let i = 0; i <= N; i++) { const x = lerp(X0, X1, i / N); pa.setXYZ(2 * i, x, 0, 0); pa.setXYZ(2 * i + 1, x, e(x), 0); } pa.needsUpdate = true; P.ar.forEach((m, i) => { const x = lerp(X0, X1, (i + 0.5) / K); if (i < K) arr(m, x, 0, e(x)); });
    P.wave.position.y = 0.55 * sk; P.wave.rotation.x = a; P.wave.scale.y = lerp(1, 0.8, sk); P.wave.visible = !(p > 0.335 && p < 0.505) && !(p > 0.63 && p < 0.65);
    // the current: an arrow beside the rod, there and back
    arr(P.ar[K], -0.17, 0.5 * sk - (sk > 0.5 ? 0.42 : 0.85) * I, (sk > 0.5 ? 0.84 : 1.7) * I); for (const m of P.ar[K]) m.visible = m.visible && !r;
    const lit = (m, c, v) => m.material.color.setHex(c).multiplyScalar(0.32 + 0.68 * v); lit(P.up, 0xffb23e, rx ? cos(a) : 1 - 0.7 * b); see(P.low, rx ? 0 : lerp(1, 0.4 * (1 - b), sk));
    P.skin.position.y = -2 * (1 - sk); see(P.skin, 0.7 * sk); P.base.scale.setScalar(Math.max(0.01, sk)); P.base.visible = sk > 0.02; see(P.rust, b); see(P.ring, 0.42 * r); P.ring.scale.setScalar(0.3 + 0.7 * r); see(P.fin, 0.85 * f); P.v.forEach((m) => { see(m, f); lit(m, 0x3cc4c6, sin(a)); });
    const L = sk > 0.5 ? 1 : 2; P.bar.visible = p < 0.33; P.bar.scale.x = L; P.bar.position.set(1.6 + L / 2, sk > 0.5 ? -0.32 : -1.02, 0);
    const g = (x, y, z) => x + (y - x) * r + (z - x) * f, az = g(30, 26, 40) * D2R, el = g(17, 27, 26) * D2R, n = bad(p) - f, d = g(5.7, 4.6, 6.3) - 1.5 * n, t = [g(1.25, 0, 0.35) - 0.4 * n, g(-0.05, 0.15, 0.4), 0]; return { pos: [t[0] + d * sin(az) * cos(el), t[1] + d * sin(el), d * cos(az) * cos(el)], target: t, fov: 34 };
  },
  over(g, W, H, p, C, env) {
    const T = tags(g, W, H, C, env), A = (k, t, o) => { const q = env.at(k); if (q) T(t, q[0], q[1], o); };
    if (p < 0.17) A("bar", "نصف موجة", { at: "b", d: 4, c: C.accent }); else if (p > 0.25 && p < 0.33) { A("under", "الجلد: النصف الآخر", { at: "bl", d: 16, lead: true }); A("bar4", "ربع موجة", { at: "b", d: 0, c: C.accent }); }
    if (p > 0.38 && p < 0.49) A("over", "لا شيء من طرفه", { at: "t", d: 8 }); if (p > 0.53 && p < 0.63) A("foot", "تآكل تحت القاعدة", { at: "b", d: 20, lead: true, c: C.caution });
    if (p > 0.68 && p < 0.79) { A("wave", "مجال رأسي", { at: "t", d: 6, c: C.ctrl }); A("top", "هوائي قائم", { at: "t", d: 8, c: C.accent }); } if (p > 0.85) { A("wave", "مجال أفقي", { at: "t", d: 6, c: C.ctrl }); A("vr", "قضيبان أفقيان", { at: "bt", d: 14, c: C.sys }); }
  },
};
