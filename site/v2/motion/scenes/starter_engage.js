// E088: the starter behind the propeller. The key closes the contactor, the pinion comes forward into the ring gear and turns it; the engine overtakes it, the clutch lets go, the pinion goes back.
// Then the fault: the contactor's contacts have welded and the starter stays in. Our own drawing of the idea, not the aircraft's part drawing.
import { cl, seg, segLin, lerp, alpha, mix, tags, line, disc, box, cell, pipe, label, PI2, D2R } from "../draw.js";
const N = 48, n = 8, R = 0.6, r = 0.1, F = 238 * D2R, OUT = 0.7, RET = 0.75;
const ring = (p) => { const f = Math.max(0, p - 0.45), s = 0.04; return PI2 * (0.62 * segLin(p, 0.2, 0.46) + 13 * (f - s * (1 - Math.exp(-f / s)))); }, mesh = (p) => F + Math.PI - Math.PI / n + (F - ring(p)) * N / n;
const spin = (p) => (p < OUT || p > 0.83 ? mesh(p) : mesh(OUT) - PI2 * 13 * N / n * 0.03 * (1 - Math.exp(-(p - OUT) / 0.03)));
const motor = (p) => (p < 0.46 ? mesh(p) : mesh(0.46) - PI2 * 18 * (Math.min(p, RET - 0.03) - 0.46 + Math.max(0, p - 0.83)));
export default {
  id: "starter_engage", kind: "model", dur: 24, three: "prop",
  labels: { "حلقة التروس": "Ring gear", "الترس الصغير": "Pinion", "محرك البادئ": "Starter motor", "المروحة": "Propeller", "القابض أحادي الاتجاه": "Overrunning clutch", "المرحّل": "Contactor", "نقاط ملتحمة": "Welded contacts", "أطفئ المحرك": "Shut down" },
  facts: [],
  rect: (W, H) => [0, 0, W, H * 0.76],
  build(THREE) {
    const root = new THREE.Group(), at = {}, mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0.25, side: THREE.DoubleSide, ...o }), steel = mat(0x9299a1), dark = mat(0x4d545c), blue = mat(0x1f63b0), amber = mat(0xd98200), blade = mat(0x33383f), ink = mat(0x050607);
    const add = (g, m, par, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); par.add(o); return o; }, grp = (par = root) => { const o = new THREE.Group(); par.add(o); return o; }, cyl = (a, l, k = 28) => { const g = new THREE.CylinderGeometry(a, a, l, k); g.rotateZ(Math.PI / 2); return g; }, mark = (k, o, x, y, z) => { const e = new THREE.Object3D(); e.position.set(x, y, z); o.add(e); at[k] = e; };
    // a gear in the plane across the axle, its teeth at the angles the meshing counts on
    const gear = (k, a, h, hole, d) => { const s = new THREE.Shape(), w = PI2 / k; for (let i = 0; i < k; i++) for (const [e, q] of [[-0.29, a - h], [-0.15, a + h], [0.15, a + h], [0.29, a - h]]) { const t = (i + e) * w, x = Math.cos(t) * q, y = Math.sin(t) * q; i || e !== -0.29 ? s.lineTo(x, y) : s.moveTo(x, y); } if (hole) { const c = new THREE.Path(); c.absarc(0, 0, hole, 0, PI2, true); s.holes.push(c); } const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 40 }); g.translate(0, 0, -d / 2); g.rotateY(Math.PI / 2); return g; };
    const prop = grp(); add(gear(N, R, 0.022, 0.5, 0.075), steel, prop); add(cyl(0.5, 0.03, 48), dark, prop, 0.02); for (let i = 0; i < 6; i++) add(cyl(0.03, 0.08), steel, prop, 0, Math.cos(i * PI2 / 6) * 0.3, Math.sin(i * PI2 / 6) * 0.3); add(cyl(0.09, 1.1), dark, prop, -0.5); add(cyl(0.15, 0.3), dark, prop, 0.22);
    for (const e of [0, Math.PI]) { const b = grp(prop); b.rotation.x = e + 0.5; const g = new THREE.SphereGeometry(1, 24, 16); g.scale(0.03, 0.55, 0.13); add(g, blade, b, 0.25, 0.55).rotation.y = 0.45; } mark("ring", root, -0.04, -0.3, 0.05); mark("prop", root, 0.25, 0.7, 0.4);
    // the starter: its motor stays, the shaft turns with it, the pinion and its clutch slide along
    const S = grp(); S.position.set(0, Math.sin(F) * (R + r), -Math.cos(F) * (R + r)); add(cyl(0.17, 0.62, 36), blue, S, -0.83); add(cyl(0.12, 0.1), dark, S, -0.48); mark("motor", S, -0.86, -0.02, -0.16); mark("cable", S, -0.95, -0.17, 0);
    const sh = grp(S); add(cyl(0.05, 0.5), steel, sh, -0.25); add(new THREE.BoxGeometry(0.46, 0.016, 0.03), ink, sh, -0.26, 0.05); const pn = grp(S); add(gear(n, r, 0.022, 0.051, 0.1), amber, pn); add(cyl(0.088, 0.1), dark, pn, -0.1); add(new THREE.BoxGeometry(0.1, 0.02, 0.19), steel, pn, -0.1); mark("pin", S, 0, 0, 0); mark("clutch", S, -0.1, 0, -0.08);
    // the way the propeller turns: over the top to the right, seen from behind
    const ar = grp(), e = 133 * D2R, tg = new THREE.TorusGeometry(0.74, 0.016, 8, 40, 1.4), cg = new THREE.ConeGeometry(0.055, 0.15, 16); tg.rotateZ(0.87); cg.rotateZ(e); cg.translate(Math.cos(e) * 0.74, Math.sin(e) * 0.74, 0); for (const g of [tg, cg]) { g.rotateY(Math.PI / 2); add(g, amber, ar); }
    return { root, at, prop, sh, pn, ar, S };
  },
  pose(o, p) {
    const back = p > 0.83 ? 0 : 1 - seg(p, 0.1, 0.17) + seg(p, OUT, RET), x = -0.24 * back; o.prop.rotation.x = ring(p); o.pn.rotation.x = spin(p); o.sh.rotation.x = motor(p); o.pn.position.x = x; o.at.pin.position.x = x; o.at.clutch.position.x = x - 0.1; o.ar.visible = p > 0.2;
    // close to the pinion while it comes in, back to see the propeller turn, close again for the clutch
    const c = Math.max(seg(p, 0.03, 0.09) * (1 - seg(p, 0.19, 0.24)), seg(p, 0.46, 0.52) * (1 - 0.7 * seg(p, 0.755, 0.785))), d = lerp(3.3, 2.35, c), S = o.S.position, dir = [-0.74, lerp(0.22, 0.26, c), -0.64], t = [lerp(-0.12, -0.22, c), lerp(0.07, S.y + 0.2, c), lerp(0, S.z + 0.1, c)];
    return { pos: [t[0] + dir[0] * d, t[1] + dir[1] * d, t[2] + dir[2] * d], target: t, fov: 32 };
  },
  over(g, W, H, p, C, env) {
    const z = Math.min(W / 358, H / 340, 1.35), y0 = H * 0.76, h = H - y0, T = tags(g, W, H, C, env), bad = p > 0.83, st = bad ? 0 : seg(p, 0.03, 0.07) * (1 - seg(p, 0.655, 0.68)), on = bad ? 1 : seg(p, 0.075, 0.095) * (1 - seg(p, 0.68, 0.7)), q = (k) => env.at(k) || [-99, -99];
    // from the good start to the bad one: the picture goes dark and comes back
    const f = seg(p, 0.8, 0.828) * (1 - segLin(p, 0.832, 0.86)); if (f > 0.01) { g.fillStyle = alpha(C.bg, f); g.fillRect(0, 0, W, y0); }
    box(g, 0, y0, W, h, 0, C.panel); line(g, [[0, y0], [W, y0]], C.line, 1.2); const cy = y0 + h * 0.56, kr = Math.min(h * 0.32, 25 * z), kx = W * 0.15, c = bad ? C.power : C.accent;
    // the key
    disc(g, kx, cy, kr, mix(C.panel, C.struct, 0.35), C.muted, 2); const a = lerp(-62, -18, st) * D2R, e = [Math.cos(a), Math.sin(a)]; line(g, [[kx - e[0] * kr * 0.55, cy - e[1] * kr * 0.55], [kx + e[0] * kr * 0.8, cy + e[1] * kr * 0.8]], st > 0.5 ? C.accent : C.ink, 6 * z); const s = Math.max(11, T.fs - 1), key = (t, x, y, c) => label(g, t, x, y, { s, mono: true, w: 700, c }); key("BOTH", kx + kr * 0.6, cy - kr - 7 * z, st < 0.5 ? C.ink : C.muted); key("START", kx + kr + 24 * z, cy - 8 * z, st > 0.5 ? C.accent : C.muted);
    // the control current, the contactor, the heavy cable to the starter
    const bx = W * 0.44, x1 = W * 0.6, x2 = W * 0.7, yc = cy + h * 0.02, m = q("cable"), xe = cl(m[0], x2 + 20 * z, W - 12), xm = (x1 + x2) / 2, yl = H - 6; line(g, [[kx, cy + kr], [kx, yl], [xm, yl], [xm, yc + 14 * z]], st > 0.5 ? C.sys : C.line, 1.8 * z);
    cell(g, bx - 17 * z, yc - 10 * z, 34 * z, 21 * z, 0.85, C); pipe(g, [[bx + 17 * z, yc], [x1, yc]], C, c, on > 0.5 ? 1 : 0, p * 700, { w: 5 * z }); pipe(g, [[x2, yc], [xe, yc], [xe, Math.min(m[1], y0 - 4)]], C, c, on > 0.5 ? 1 : 0, p * 700, { w: 5 * z });
    box(g, x1 - 5 * z, yc - 15 * z, x2 - x1 + 10 * z, 30 * z, 5, null, bad ? C.power : C.muted, 1.4); for (const x of [x1 + 3 * z, x2 - 3 * z]) disc(g, x, yc, 4 * z, bad ? C.power : C.ink); line(g, [[x1 + 3 * z, yc - 9 * z * (1 - on)], [x2 - 3 * z, yc - 9 * z * (1 - on)]], bad ? C.power : on > 0.5 ? C.accent : C.ink, 4 * z); T.keep([0, y0, W, h]);
    label(g, env.t(bad ? "نقاط ملتحمة" : "المرحّل"), xm, yc - 25 * z, { s, c: bad ? C.power : C.muted });
    const tag = (k, t, o) => { const v = q(k); if (v[0] > 0) T(t, v[0], v[1], { bg: alpha(C.bg, 0.82), ...o }); };
    const pin = (c) => tag("pin", "الترس الصغير", { at: "bl", d: 24 * z, c }), rg = () => tag("ring", "حلقة التروس", { at: "c" }), mot = (c) => tag("motor", "محرك البادئ", { at: "c", c });
    if (p < 0.24) { mot(C.ctrl); pin(C.accent); rg(); } else if (p < 0.45) { rg(); tag("prop", "المروحة", { at: "tlr", d: 14 * z }); pin(C.accent); }
    else if (p < 0.65) { tag("clutch", "القابض أحادي الاتجاه", { at: "b", d: 40 * z, lead: true }); rg(); } else if (p < 0.8) pin(C.accent);
    else if (p > 0.86) { mot(C.power); if (p > 0.92) T("أطفئ المحرك", W * 0.8, 20 * z, { at: "c", c: C.power, w: 700 }); }
  },
};
