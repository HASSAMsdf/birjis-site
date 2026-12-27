// E186: the front right cylinder's real piston and its three real rings, crown up. The rings open over the crown and close in their grooves; with their gaps in line the gas runs straight down; with the gaps spread it has to go round the piston between one ring and the next.
// Then the edge of the piston in section, greatly enlarged: heat goes from the crown through the rings into the wall, the gas holds the rings on the lower side of their grooves (PP p. 10-40), and on the way down the oil ring scrapes the wall and sends the oil back through the holes of its groove (PP p. 1-12 - 1-13).
import { seg, segLin, lerp, cl, alpha, mix, arrow, path } from "../kit.js";
import { tags, head, z1, poly, disc, box, fade, D2R as D } from "../draw.js";
const real = (id) => { const B = typeof GL !== "undefined" && GL.dbg && GL.dbg(); return B && B.root ? B.root.children.filter((m) => m.isMesh && m.userData.id === "c7_" + id) : []; };
const O = [0.185, 1.37, -3.4461], N = 60, GAP = 0.0065, R = 0.0664, CUT = 0.6;
// each ring: its height above the pin, where the model draws its gap, where the gap stands when the gaps are spread, how high it waits above the crown
const RING = [[0.0425, 141.5, 35, 0.085], [0.0335, -38.5, -85, 0.062], [0.0225, 38.5, -205, 0.039]];
export default {
  id: "ring_gaps", kind: "explode", dur: 40, three: "prop",
  labels: { "حلقة انضغاط": "Compression ring", "حلقة الزيت": "Oil ring", "المكبس": "Piston", "الفتحة": "Gap", "الفتحات على خط واحد": "Gaps in line", "الفتحات موزعة": "Gaps spread", "الحرارة إلى الجدار": "Heat to the wall", "كشط الزيت": "Scraping the oil", "الجدار": "Wall", "ثقب الرجوع": "Return hole" },
  facts: [],
  build(THREE) {
    const root = new THREE.Group(), up = new THREE.Group(), at = {}, rings = RING.map(() => new THREE.Group()), dots = []; up.rotation.z = Math.PI / 2; root.add(up);
    const mat = (color) => new THREE.MeshStandardMaterial({ color, side: 2 });
    const put = (id, m, to, keep) => { for (const q of real(id)) { const g = q.geometry; g.computeBoundingSphere(); if (Math.abs(g.boundingSphere.center.z - O[2]) > 0.03) continue; const h = new THREE.BufferGeometry(), P = g.attributes.position.array;
      for (const n of ["position", "normal"]) h.setAttribute(n, new THREE.Float32BufferAttribute(g.attributes[n].array.filter((_, i) => { const k = i - i % 9; return keep([0, 3, 6].map((j) => [P[k + j] - O[0], Math.hypot(P[k + j + 1] - O[1], P[k + j + 2] - O[2])])); }), 3)); const e = new THREE.Mesh(h, m); e.position.set(-O[0], -O[1], -O[2]); to.add(e); } };
    put("piston_rings", mat(0x8b949e), up, () => true); const comp = mat(0xf09413), oil = mat(0x3f8fe0); RING.forEach(([x], i) => { up.add(rings[i]); put(i < 2 ? "compression_ring" : "oil_control_ring", i < 2 ? comp : oil, rings[i], (t) => t.every((v) => Math.abs(v[0] - x) < 0.004)); });
    const glass = mat(0x76808c); glass.transparent = true; glass.depthWrite = false; put("cylinder_barrel", glass, up, (t) => t.every((v) => v[1] < 0.0657));
    const ball = new THREE.SphereGeometry(0.0024, 8, 6), gas = new THREE.MeshBasicMaterial({ color: 0xc8200c }); for (let i = 0; i < N; i++) { const m = new THREE.Mesh(ball, gas); up.add(m); dots.push(m); }
    for (const k of ["r0", "r1", "r2", "gap", "pis"]) up.add(at[k] = new THREE.Object3D());
    return { root, at, rings, dots, glass };
  },
  pose(o, p) {
    const spread = seg(p, 0.38, 0.45), first = seg(p, 0.2, 0.25), A = []; o.root.visible = p < CUT;
    RING.forEach(([x, a0, a1, hi], i) => { const t = seg(p, 0.03 + (2 - i) * 0.05, 0.1 + (2 - i) * 0.05), G = o.rings[i], up = hi * (1 - t), a = lerp(lerp([20, -25, -5][i], 0, first), a1, spread), w = 1 + 0.09 * cl(up / 0.02, 0, 1); A[i] = a; G.position.x = up; G.scale.set(1, w, w); G.rotation.x = (a0 - a) * D;
      o.at["r" + i].position.set(x + up, 0.0406 * w, 0.052 * w); });
    o.at.pis.position.set(-0.012, 0.03, 0.057); o.at.gap.position.set(RING[0][0], R * Math.sin(A[0] * D), R * Math.cos(A[0] * D));
    // the way of the gas: down through a gap, round to the next one, down again
    const way = path([[0.07, A[0]], [0.038, A[0]], [0.038, A[1]], [0.028, A[1]], [0.028, A[2]], [-0.03, A[2]]].map(([x, a]) => [x, a * D * R])), run = p < 0.38 ? segLin(p, 0.28, 0.3) : segLin(p, 0.45, 0.57);
    o.dots.forEach((m, i) => { const d = (i * GAP + p * (p < 0.38 ? 4 : 1.6)) % (N * GAP), q = way.at(d / way.len), a = q.y / R; m.visible = run > 0 && d < run * way.len; m.position.set(q.x, R * Math.sin(a), R * Math.cos(a)); });
    o.glass.opacity = 0.13 * seg(p, 0.19, 0.24);
    const c = lerp(0, 105, seg(p, 0.47, 0.57)) * D, low = seg(p, 0.16, 0.24), y = lerp(0.045, 0.022, low); return { pos: [Math.sin(c) * 0.9, y + lerp(0.36, 0.2, low), Math.cos(c) * 0.9], target: [0, y, 0], fov: lerp(12.5, 7.8, low) };
  },
  over(g, W, H, p, C, env) {
    const T = tags(g, W, H, C, env), s = z1(W, H);
    if (p < CUT) { const L = (k, t, a, c, d = 60) => { const q = env.at(k); T(t, q[0], q[1], { d: d * s, lead: true, at: a, c }); };
      if (p < 0.2) { L("r0", "حلقة انضغاط", "lt", C.accent, 40); L("r2", "حلقة الزيت", "lt", C.ctrl, 40); L("pis", "المكبس", "lb", C.ink, 40); } else { const ok = p > 0.42; head(g, env.t(ok ? "الفتحات موزعة" : "الفتحات على خط واحد"), W, C, { c: ok ? C.hyd : C.power }); if (p < 0.28) L("gap", "الفتحة", "tb", C.ink); } return; }
    // the section: u to the right from the crown's edge, v down; the wall stands still and the piston moves
    const k = Math.min(W / 358, H / 358), heat = 1 - seg(p, 0.79, 0.82), oil = 1 - heat, x0 = W / 2 - 165 * k, my = H / 2 - 92 * k + (p > 0.8 ? lerp(-46, 34, seg(p, 0.82, 0.98)) : -8) * k, X = (u) => x0 + u * k, Y = (v) => my + v * k, xw = X(232), GV = [40, 82, 132], m = (c, a) => mix(C.panel, c, a), wall = m(C.struct, 0.6);
    fade(g, seg(p, CUT, CUT + 0.02), () => {
      g.fillStyle = alpha(C.caution, 0.16); g.fillRect(0, 0, xw, Y(0)); box(g, xw, -5, 34 * k, H + 10, 0, wall, C.struct); for (let i = 0; i < 9; i++) box(g, xw + 34 * k, (14 + i * 42) * k, 52 * k, 13 * k, 2, wall, C.struct);
      const yo = Y(GV[2] + 13); fade(g, oil, () => { g.fillStyle = C.accent; g.fillRect(xw - 2 * k, 0, 2 * k, yo); g.fillRect(xw - 8 * k, yo, 8 * k, H); });
      const e = [[-200, 0], [224, 0]]; for (const v of GV) e.push([224, v - 12], [186, v - 12], [186, v + 12], [224, v + 12]); e.push([224, 420], [150, 420], [150, 66], [118, 40], [-200, 40]); const q = e.map(([u, v]) => [X(u), Y(v)]); poly(g, q, m(C.struct, 0.35), C.muted); const f = g.createLinearGradient(0, Y(0), 0, Y(190)); f.addColorStop(0, alpha(C.accent, 0.55 * heat)); f.addColorStop(1, alpha(C.accent, 0)); poly(g, q, f);
      GV.forEach((z, i) => { const v = z + 2 - 4 * oil, c = i < 2 ? C.accent : C.ctrl; if (i < 2) box(g, X(190), Y(v - 10), 39 * k, 20 * k, 2, m(c, 0.75), c); else { box(g, X(150), Y(z - 4), 38 * k, 8 * k, 0, C.bg); poly(g, [[190, -10], [228, -10], [228, -4], [214, -4], [214, 4], [228, 4], [228, 10], [190, 10]].map(([u, d]) => [X(u), Y(v + d)]), m(c, 0.75), c); } });
      fade(g, heat, () => { for (let i = 0; i < 27; i++) { const r = i % 3, u = (i / 27 + p * 4.5) % 1, q = path([[30, 14], [150 + r * 10, 22 + r * 4], [168, GV[r]], [312, GV[r]]]).at(u); disc(g, X(q.x), Y(q.y), 4.2 * k, mix(C.accent, C.ctrl, u), C.bg); } });
      fade(g, oil, () => { for (let i = 0; i < 12; i++) { const u = (i / 12 + p * 7) % 1, a = cl(u / 0.55, 0, 1), b = cl((u - 0.55) / 0.45, 0, 1); disc(g, X(lerp(222, 128, a) - 6 * b), Y(GV[2] + 90 * b * b), 4 * k, C.accent); } arrow(g, X(110), Y(-62), X(110), Y(-14), C.ink, 3.5); });
      head(g, env.t(p < 0.8 ? "الحرارة إلى الجدار" : "كشط الزيت"), W, C, { c: C.accent });
      T("الجدار", xw + 17 * k, H - 24, { at: "c" }); T("المكبس", X(186), Y(200), { at: "c" });
      if (p > 0.8) T("ثقب الرجوع", X(76), Y(GV[2]), { at: "c", c: C.ctrl });
    });
  },
};
