// E221: everything that turns with the propeller, on one line: blades, flange, crankshaft, the gears at the back and the two magnetos (gears with the right number of teeth, in mesh). A blade meets a raised edge and the line stops in less than a turn;
// the shock runs back along it; then the closed engine looks whole, the case is seen through, and at the end all of it lies apart for inspection. The bend and the crack are much enlarged. Our own drawing, not the maker's parts.
import { seg, lerp, z1, tags, line, disc } from "../draw.js";
const PS = 0.24, D = [0.62, Math.PI - 0.62], U = [1.83, Math.PI - 1.83], TAU = Math.PI * 2;
export default {
  id: "shock_path", kind: "explode", dur: 28, three: "prop",
  labels: { "المروحة": "Propeller", "شفة العمود": "Crankshaft flange", "عمود المرفق": "Crankshaft", "تروس الملحقات": "Accessory gears", "المغناطيسان": "Magnetos", "شق في سن": "Cracked tooth", "انحناء": "Bend", "يبدو سليماً": "Looks whole" },
  facts: [],
  build(THREE) {
    const root = new THREE.Group(), at = {}, mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0.2, side: THREE.DoubleSide, ...o });
    const M = { prop: mat(0x30363d), front: mat(0x9aa2ab), crank: mat(0x9aa2ab), gear: mat(0x6d757e), mag: mat(0x1a56a0), hull: mat(0x454c54, { transparent: true }), edge: mat(0x4d4434), red: mat(0xff1a0a, { emissive: 0xff1a0a }) };
    const grp = (par = root, x = 0, y = 0, z = 0) => { const o = new THREE.Group(); o.position.set(x, y, z); par.add(o); return o; }, add = (geo, m, par, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); par.add(o); return o; }, bx = (w, h, d) => new THREE.BoxGeometry(w, h, d), cz = (r, l) => { const q = new THREE.CylinderGeometry(r, r, l, 28); q.rotateX(Math.PI / 2); return q; }, mark = (k, o, x, y, z) => { at[k] = grp(o, x, y, z); };
    const gear = (n, r) => { const s = new THREE.Shape(); for (let i = 0; i < n * 4; i++) { const a = ((i - 0.5) / (n * 4)) * TAU, q = i % 4 < 2 ? r * 1.0 + 0.022 : r - 0.028; s[i ? "lineTo" : "moveTo"](q * Math.cos(a), q * Math.sin(a)); } return new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: false }); };
    // propeller: two blades, the outer end of one of them can bend back
    const prop = grp(root, 0, 0, 1.24), tip = grp(prop, 0, -0.78, 0); add(cz(0.17, 0.12), M.prop, prop); for (const s of [1, -1]) { const b = add(bx(0.19, 0.72, 0.035), M.prop, prop, 0, s * 0.44); b.rotation.y = 0.42 * s; } const e = add(bx(0.19, 0.34, 0.035), M.prop, prop, 0, 0.94); e.rotation.y = 0.42; const f = add(bx(0.19, 0.34, 0.035), M.prop, tip, 0, -0.14); f.rotation.y = -0.42;
    // crankshaft: the front end is a piece of its own, so that it can show a bend
    const crank = grp(), front = grp(crank, 0, 0, 0.62); add(cz(0.075, 0.55), M.front, front, 0, 0, 0.27); add(cz(0.21, 0.05), M.front, front, 0, 0, 0.54); for (const [a, b] of [[0.31, 0.62], [-0.09, 0.09], [-0.44, -0.31], [-0.86, -0.66]]) add(cz(0.06, b - a), M.crank, crank, 0, 0, (a + b) / 2);
    [0.55, 0.2, -0.2, -0.55].forEach((z, i) => { const y = i % 3 ? -0.14 : 0.14; add(cz(0.05, 0.16), M.crank, crank, 0, y, z); for (const q of [-0.09, 0.09]) add(bx(0.1, 0.32, 0.05), M.crank, crank, 0, y * 0.45, z + q); }); add(gear(16, 0.16), M.gear, crank, 0, 0, -0.92);
    const idl = D.map((d) => { const o = grp(root, 0.48 * Math.cos(d), 0.48 * Math.sin(d), -0.92); add(gear(32, 0.32), M.gear, o); add(cz(0.06, 0.2), M.crank, o); return o; }), mags = U.map((u, i) => { const x = idl[i].position.x + 0.48 * Math.cos(u), y = idl[i].position.y + 0.48 * Math.sin(u), o = grp(root, x, y, -0.92), b = grp(root, x, y, -1.16); add(gear(16, 0.16), M.gear, o); add(cz(0.035, 0.24), M.crank, o, 0, 0, -0.1); add(cz(0.14, 0.24), M.mag, b); add(bx(0.17, 0.17, 0.12), M.mag, b, 0, 0, -0.17); return { o, b }; });
    const crack = add(bx(0.035, 0.085, 0.1), M.red, idl[0], 0.305 * Math.cos(-3.5), 0.305 * Math.sin(-3.5), 0.043), hull = grp(); add(bx(0.62, 0.72, 1.5), M.hull, hull, 0, 0.05); crack.rotation.z = -3.5; add(bx(1.5, 1.24, 0.26), M.hull, hull, 0, 0.38, -0.88); for (const [s, z] of [[1, 0.5], [-1, 0.2], [1, -0.2], [-1, -0.5]]) for (let i = 0; i < 7; i++) add(new THREE.CylinderGeometry(0.2, 0.2, 0.035, 24).rotateZ(Math.PI / 2), M.hull, hull, s * (0.36 + i * 0.075), 0, z);
    const edge = grp(root, 0, -1.2, 1.24); add(bx(2.4, 0.06, 1.1), M.edge, edge, 0.2, -0.1, 0.1); add(bx(0.5, 0.24, 0.5), M.edge, edge, -0.36, 0.05);
    mark("prop", prop, 0, 0.8, 0); mark("flange", front, 0, 0.2, 0.54); mark("crank", crank, 0, 0, 0.05); mark("gear", idl[0], 0.2, -0.2, 0); mark("mag", mags[0].b, 0, 0.14, -0.1); mark("crack", crack, 0, 0, 0); mark("hull", hull, 0, 0.42, 0.3); mark("ax0", root, 0, 0, 0.5); mark("ax1", root, 0, 0, 1.75);
    const base = {}; for (const k in M) base[k] = M[k].color.clone(); return { root, at, prop, tip, crank, front, idl, mags, crack, hull, edge, M, base, hot: new THREE.Color(0xd81400) };
  },
  pose(o, p) {
    // one turn a second until the blade meets the edge; the last degrees go into the bend
    const f = p < PS ? (p - PS) * 28 * TAU * 0.8 : 0, ap = seg(p, 0.82, 0.92), shut = seg(p, 0.55, 0.6) * (1 - seg(p, 0.68, 0.73));
    o.prop.rotation.z = o.crank.rotation.z = f; D.forEach((d, i) => { const b = d + Math.PI - Math.PI / 32 + (d - f) / 2, g = U[i] + Math.PI - Math.PI / 16 + (U[i] - b) * 2; o.idl[i].rotation.z = b; o.mags[i].o.rotation.z = g; o.mags[i].o.position.z = -0.92 - 0.42 * ap; o.mags[i].b.position.z = -1.16 - 0.62 * ap; o.idl[i].position.z = -0.92 - 0.22 * ap; });
    const hit = seg(p, PS, PS + 0.02); o.tip.rotation.x = 0.75 * hit; o.front.rotation.x = 0.15 * seg(p, 0.34, 0.38); const bd = seg(p, 0.34, 0.38) * (1 - ap); o.prop.rotation.x = 0.13 * bd; o.prop.position.y = -0.08 * bd; o.prop.position.z = 1.24 + 0.55 * ap; o.crack.visible = p > 0.42;
    o.edge.position.z = 1.24 + 1.5 * (1 - seg(p, 0.12, 0.23)); o.edge.visible = p > 0.12 && p < 0.55;
    o.M.hull.opacity = lerp(lerp(0.13, 1, shut), 0, ap); o.M.hull.depthWrite = shut > 0.5; o.hull.visible = ap < 0.95;
    // the shock: a wave of red that runs back along the line and leaves every part it met tinted
    const w = seg(p, PS, 0.265) - 1 + 5.6 * seg(p, 0.3, 0.49); ["prop", "front", "crank", "gear", "mag"].forEach((k, i) => { const v = p < PS ? 0 : Math.max(Math.exp(-((w - i) ** 2) * 2.2), w > i ? 0.45 : 0) * (1 - 0.7 * ap) * (i ? 1 - shut : 1); o.M[k].color.copy(o.base[k]).lerp(o.hot, v); });
    const back = seg(p, 0.3, 0.44) - 0.55 * seg(p, 0.55, 0.62) + 0.55 * seg(p, 0.68, 0.74) - 0.4 * ap, an = lerp(0.85, 2.35, back), d = lerp(5.1, 4, seg(p, 0.3, 0.44)) - 0.5 * seg(p, 0.68, 0.74) + 1.5 * ap + 0.2 * shut, tz = lerp(0.35, -0.35, back) - 0.2 * ap; return { pos: [Math.sin(an) * d, 0.3 * d, tz + Math.cos(an) * d], target: [0, lerp(-0.06, 0.02, back), tz], fov: 30 };
  },
  over(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), n = (k, t, o) => { const q = env.at(k); if (q) T(t, q[0], q[1], { lead: true, d: 26 * z, ...o }); };
    if (p < 0.12 || p > 0.93) { n("prop", "المروحة", { at: "rltb" }); n("crank", "عمود المرفق", { at: "bt", d: 44 * z }); n("gear", "تروس الملحقات", { at: "br" }); n("mag", "المغناطيسان", { at: "tr" }); }
    if (p > 0.44 && p < 0.55) { n("flange", "شفة العمود", { at: "tr", c: C.power }); n("gear", "تروس الملحقات", { at: "br", c: C.power }); n("mag", "المغناطيسان", { at: "tl", c: C.power }); }
    if (p > 0.61 && p < 0.68) n("hull", "يبدو سليماً", { at: "t" });
    if (p > 0.74 && p < 0.82) { const a = env.at("ax0"), b = env.at("ax1"), q = env.at("crack"); if (a && b && q) { line(g, [a, b], C.hyd, 2, { dash: [5, 5] }); disc(g, q[0], q[1], 11 * z, null, C.power, 2.5); } n("crack", "شق في سن", { at: "br", c: C.power, d: 30 * z }); n("flange", "انحناء", { at: "bl", c: C.power }); }
  },
};
