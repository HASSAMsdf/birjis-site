// E255: how a quarter-turn fastener holds. A panel with its stud (kept in it by a grommet) above, a frame with a wire spring riveted under it below, both cut open in front. The mouth of the slot in the stud takes the wire; as the
// stud turns, the slot, which climbs around the shank, draws the stud down on the wire and bends the wire up; at the end of the quarter turn the wire drops into the hole at the end of the slot and stays there. Stopped on the slope, it
// holds nothing and the head stands proud. FAA-H-8083-30B, ch. 7, p. 7-64 to 7-65, Fig. 7-58. Our own model: the parts are to the shape of that figure, not to its sizes.
import { seg, segLin, lerp, mix, z1, tags, disc, line, tick, cross, arrow } from "../draw.js";
const { sin, cos, PI, hypot, max, min, ceil } = Math, R = 0.5, W2 = 0.115, Q = PI / 2, T0 = 0.26;
// where the wire stands in the shank, up from its end, after u of the quarter turn: along the slope, over its top, down into the hole
const cam = (u) => T0 + 0.52 * seg(u, 0.04, 0.84) - 0.1 * seg(u, 0.86, 1), rise = (u) => cam(u) - T0, GAP = 0.3;
const turn = (p) => 0.42 * seg(p, 0.35, 0.41) * (1 - seg(p, 0.455, 0.54)) + segLin(p, 0.58, 0.68), gap = (p) => 1.15 * (1 - seg(p, 0.18, 0.26));
export default {
  id: "quarter_turn_cam", kind: "model", dur: 27, three: "prop",
  labels: { "مسمار المثبت": "Stud", "الحلقة": "Grommet", "المجرى المائل": "Cam slot", "النابض": "Spring", "اللوح": "Panel", "الهيكل": "Frame", "الرأس بارز": "Head stands proud", "الرأس مستوٍ": "Head flush", "ربع لفة": "Quarter turn", "يستقر في التجويف": "Rests in the hole" },
  facts: [],
  build(THREE) {
    const root = new THREE.Group(), at = {}, P = {}, mat = (c, side = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.42, metalness: 0.25, side }), add = (o, g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); o.add(e); return e; }, mark = (k, o, x, y, z) => { const e = new THREE.Object3D(); e.position.set(x, y, z); o.add(e); at[k] = e; };
    const M = { panel: mat(0x274766), frame: mat(0x39414b), steel: mat(0x78838f, THREE.DoubleSide), head: mat(0x9a6a18), wire: mat(0x1d8a50), ring: mat(0x8d959e), dark: mat(0) };
    // a plate behind the cut (z < 0), with half a hole; a ring is the same with a round edge
    const half = (o, r, r2, th, y, m) => { const s = new THREE.Shape(); if (r2) s.absarc(0, 0, r2, 0, PI, false); else { s.moveTo(2.1, 0); s.lineTo(2.1, 1.6); s.lineTo(-2.1, 1.6); s.lineTo(-2.1, 0); } s.absarc(0, 0, r, PI, 0, true); const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false, curveSegments: 28 }); g.rotateX(-PI / 2); return add(o, g, m, 0, y, 0); };
    const top = P.top = new THREE.Group(), stud = P.stud = new THREE.Group(); root.add(top); half(top, 0.6, 0, 0.14, 0.02, M.panel); half(top, 0.52, 0.72, 0.18, -0.16, M.ring); top.add(stud);
    half(root, 0.76, 0, 0.14, -0.2, M.frame); for (const x of [-1.6, 1.6]) { add(root, new THREE.CylinderGeometry(0.1, 0.1, 0.5, 16), M.ring, x, -0.27, 0); const c = add(root, new THREE.TorusGeometry(0.17, 0.065, 10, 24), M.wire, x, -0.36, 0); c.rotation.x = Q; }
    const w = P.wire = new THREE.Group(); w.position.y = -0.36; root.add(w); add(w, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-1.46, 0], [-1.15, -0.32], [-0.7, -0.9], [-0.3, -1], [0.3, -1], [0.7, -0.9], [1.15, -0.32], [1.46, 0]].map(([x, y]) => new THREE.Vector3(x, y, 0))), 60, 0.07, 10), M.wire);
    // the stud: a domed head with its slot, a neck, and the shank with two slots cut through it (a fine grid without the cells that the slot takes)
    const dome = (m, x, y, z) => add(stud, new THREE.SphereGeometry(1, 40, 12, 0, 2 * PI, 0, Q), m).scale.set(x, y, z); dome(M.head, 0.86, 0.22, 0.86); dome(M.dark, 0.8, 0.236, 0.07); add(stud, new THREE.CylinderGeometry(0.86, 0.86, 0.05, 40), M.head, 0, -0.02, 0);
    const L = 1.55, way = []; for (let t = -0.2; t < T0; t += 0.02) way.push([0, t]); for (let u = 0; u <= 1.001; u += 0.02) way.push([u * Q * R, cam(u)]);
    const n = 176, m = 78, da = 2 * PI / n, dy = L / m, V = [], ok = [], X = []; const spot = (i, j) => { let a = i * da, y = j * dy, b = 9, q; const half2 = ceil((a - 0.7) / PI) * PI, s = (half2 - a) * R; for (const c of way) { const d = hypot(c[0] - s, c[1] - y); if (d < b) { b = d; q = c; } } const r = q[0] > 0.74 && q[1] < 0.72 ? W2 * 1.15 : W2; if (Math.abs(b - r) < 0.6 * dy) { const k = r / b; a = half2 - (q[0] + (s - q[0]) * k) / R; y = max(0, q[1] + (y - q[1]) * k); b = r; } return [a, y, b >= r - 1e-6]; };
    for (let i = 0; i <= n; i++) { V.push([]); for (let j = 0; j <= m; j++) V[i].push(spot(i % n + (i === n ? n : 0), j)); }
    const pt = (v, r) => X.push(r * cos(v[0]), v[1] - L, r * sin(v[0])), quad = (a, b, c, d, r1, r2) => { pt(a, r1); pt(b, r1); pt(c, r2); pt(a, r1); pt(c, r2); pt(d, r2); };
    const sol = (i, j) => { const a = V[(i + n) % n], b = V[(i + n) % n + 1]; return j >= 0 && j < m && a[j][2] && b[j][2] && b[j + 1][2] && a[j + 1][2]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if (sol(i, j)) { const a = V[i][j], b = V[i + 1][j], c = V[i + 1][j + 1], d = V[i][j + 1]; quad(a, b, c, d, R, R); for (const [k, l, e, f] of [[i - 1, j, d, a], [i + 1, j, b, c], [i, j - 1, a, b], [i, j + 1, c, d]]) if (l < m && !sol(k, l)) quad(e, f, f, e, R, 0.2); }
    const G = new THREE.BufferGeometry(); G.setAttribute("position", new THREE.Float32BufferAttribute(X, 3)); G.computeVertexNormals(); add(stud, G, M.steel);
    const drv = P.drv = new THREE.Group(); add(drv, new THREE.BoxGeometry(1.1, 0.5, 0.09), M.ring, 0, 0.42, 0); add(drv, new THREE.CylinderGeometry(0.14, 0.14, 2, 20), M.ring, 0, 1.6, 0); stud.add(drv);
    mark("head", stud, -0.6, 0.12, 0.3); mark("slot", stud, 0, cam(0.75) - L, R); mark("ring", top, -0.75, 0, 0); mark("panel", top, 1.7, 0.1, 0); mark("frame", root, 1.9, -0.13, 0); mark("wire", root, 0.95, -0.8, 0); mark("hole", root, -R, -0.8, 0);
    return { root, at, P };
  },
  pose(o, p) {
    const P = o.P, u = turn(p), k = rise(u), g = gap(p), drop = min(k, GAP), shake = p > 0.8 && p < 0.93 ? 0.012 * sin((p - 0.8) * 700) : 0;
    // the shank's end stands T0 below the wire; the head is seated when the slot has drawn it down by GAP, and then the wire gives
    const flex = max(0, k - GAP); P.top.position.y = g + shake; P.stud.rotation.y = -u * Q; P.stud.position.y = 0.18 + GAP - drop; P.wire.scale.y = 0.55 - flex; P.drv.position.y = 1.6 * (1 - seg(p, 0.32, 0.345) + seg(p, 0.43, 0.45) - seg(p, 0.55, 0.575) + seg(p, 0.7, 0.72)); P.drv.visible = P.drv.position.y < 1.59;
    const c = seg(p, 0.74, 0.8), e = seg(p, 0.18, 0.28), a = -0.36 - 0.76 * c, d = 5.8 - e - 0.7 * c; return { pos: [sin(a) * d, 1.5 - 0.8 * e - 1.2 * c, cos(a) * d], target: [0, 0.2 - 0.5 * e - 0.25 * c, 0], fov: 32 };
  },
  over(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), q = (k) => env.at(k), u = turn(p), L = (n, k, at, d, c) => { const v = q(k); if (v) T(n, v[0], v[1], { at, d: d * z, c: c || C.ink, lead: true }); };
    // the head from above: how much of the quarter turn is done
    const r = 30 * z, x = W - r - 14, y = r + 19, B = (a, k) => [x + sin(a * Q) * r * k, y - cos(a * Q) * r * k]; if (p > 0.3) { disc(g, x, y, r * 0.8, mix(C.panel, C.accent, 0.35), C.accent, 2); g.beginPath(); g.arc(x, y, r * 1.08, -Q, 0); g.strokeStyle = C.muted; g.lineWidth = 3 * z; g.stroke(); if (u > 0.02) { g.beginPath(); g.arc(x, y, r * 1.08, -Q, -Q + u * Q); g.strokeStyle = u > 0.97 ? C.hyd : C.accent; g.lineWidth = 5 * z; g.stroke(); } line(g, [B(u, 0.7), B(u + 2, 0.7)], C.ink, 5 * z); disc(g, ...B(1, 1.08), 4 * z, C.muted); T("ربع لفة", x, y + r, { at: "b", d: 8 * z }); }
    if (p < 0.16) { L("مسمار المثبت", "head", "tl", 16); L("المجرى المائل", "slot", "l", 70, C.accent); L("الحلقة", "ring", "l", 34); L("النابض", "wire", "b", 22, C.hyd); } if (p < 0.31) { const v = q("panel"), f = q("frame"); if (v && f) { T("اللوح", v[0], v[1], { at: "t", d: 14 * z }); T("الهيكل", f[0], f[1], { at: "b", d: 22 * z }); } }
    if ((p > 0.27 && p < 0.33) || (p > 0.41 && p < 0.56)) L("الرأس بارز", "head", "t", 30, p > 0.4 ? C.power : C.ink); if (p > 0.72 && p < 0.75) L("الرأس مستوٍ", "head", "t", 30, C.hyd);
    if (p > 0.8) { const v = q("hole"); if (v) { disc(g, v[0], v[1], 26 * z, null, C.hyd, 2.4); T("يستقر في التجويف", v[0], v[1] + 26 * z, { at: "b", d: 10, c: C.hyd }); } }
    const m = [x - r * 1.9, y, 11 * z, C]; if (p > 0.45 && p < 0.56) { cross(g, ...m); arrow(g, ...B(u + 0.3, 1.4), ...B(u - 0.3, 1.4), C.power, 3 * z, 9 * z); } if (p > 0.7) tick(g, ...m);
  },
};
