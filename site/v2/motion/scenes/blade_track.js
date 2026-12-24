// E090: the path of the two blade tips. A speck between the propeller and the crankshaft flange tilts the whole propeller (drawn larger than life), so the tips pass a fixed pointer at two places;
// cleaned and seated they pass at one. Then the other half of a vibration, mass: the heavier side pulls the engine once a turn, and a weight on the rear spinner bulkhead balances it.
import { seg, lerp, alpha, mix, z1, tags, line, arrow, disc, box, poly, PI2 } from "../draw.js";
const { cos, sin } = Math;
const cut = (W, H) => Math.min(H * 0.6, W * 0.47), tilt = (p) => 1 - seg(p, 0.5, 0.58), RUN = 0.66, HV = 2.2, ph = (p) => (p > RUN ? (p - RUN) * PI2 * 26 : 0);
// the turn: by hand from tip A to tip B, and once more when it is seated; then the engine runs. Clockwise seen from the cabin.
const turn = (p) => Math.PI * (1 + seg(p, 0.12, 0.26) + seg(p, 0.59, 0.635)) + ph(p), shake = (p) => seg(p, RUN, 0.69) * (1 - 0.94 * seg(p, 0.885, 0.93));
export default {
  id: "blade_track", kind: "model", dur: 26, three: "prop",
  labels: { "مؤشر ثابت": "Fixed pointer", "الطرف الأول": "First tip", "الطرف الثاني": "Second tip", "فرق التتبع": "Track difference", "الشفة": "Flange", "المروحة": "Propeller", "جسم غريب": "Foreign object", "المسار نفسه": "Same path", "الجهة الأثقل": "Heavier side", "الاهتزاز": "Vibration", "مرور العلامة": "Mark passes", "ثقل": "Weight" },
  facts: [],
  rect: (W, H) => [0, 0, cut(W, H), H],
  build(THREE) {
    const root = new THREE.Group(), at = {}, mat = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0.2, side: THREE.DoubleSide, ...o }), add = (geo, m, par, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); par.add(o); return o; }, cyl = (a, b, l, x, m, par) => add(new THREE.CylinderGeometry(a, b, l, 28).rotateZ(-Math.PI / 2), m, par, x), G = (par) => add(undefined, undefined, par), M = [0xffb23e, 0x5fa4ea].map((c) => mat(c)), steel = mat(0xb9c0c8), dark = mat(0x4b5057);
    // x forward, y up, z right. The engine's nose stays; the shaft with its flange turns; the propeller sits on the flange and may tilt on it
    const eng = G(root), shaft = G(eng), prop = G(shaft); cyl(0.17, 0.32, 0.7, -0.6, dark, eng); cyl(0.07, 0.07, 0.3, -0.18, steel, shaft); cyl(0.17, 0.17, 0.05, -0.035, steel, shaft); cyl(0.13, 0.13, 0.15, 0.085, steel, prop); cyl(0.25, 0.25, 0.02, 0.02, dark, prop); cyl(0.05, 0.24, 0.34, 0.21, mat(0xe6e8ed, { transparent: true, opacity: 0.25, depthWrite: false }), prop);
    // one blade: sections along the radius, each a cambered shape set at its blade angle, steep at the root and flat at the tip; the leading edge goes first in the turn
    [1, -1].forEach((s, i) => { const n = 14, m = 12, v = [], ix = []; for (let i = 0; i <= n; i++) { const u = i / n, r = lerp(0.1, 1, u), c = 0.085 * (1 - 0.35 * u) * (i < n ? 1 : 0.4), b = lerp(0.95, 0.24, u ** 0.6), t = lerp(0.05, 0.012, u); for (let j = 0; j < m; j++) { const a = j / m * PI2, e = cos(a) * c, h = sin(a) * t * (j < 6 ? 1 : 0.35), k = i * m + j, l = i * m + (j + 1) % m; v.push(0.085 + sin(b) * e + cos(b) * h, s * r, s * (cos(b) * e - sin(b) * h)); if (i < n) ix.push(k, l, k + m, l, l + m, k + m); } }
      const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); q.setIndex(ix); q.computeVertexNormals(); add(q, mat(0x6b727b), prop); add(new THREE.SphereGeometry(0.03, 12, 8), M[i], prop, 0.085, s); });
    const rings = M.map((m) => add(new THREE.TorusGeometry(1, 0.007, 6, 70).rotateY(Math.PI / 2), m, root)), st = add(new THREE.BoxGeometry(0.4, 0.05, 0.3), dark, root, 0.085, -1.18), white = mat(0xffffff); add(new THREE.ConeGeometry(0.03, 0.12, 12), white, st, 0, 0.08); add(new THREE.BoxGeometry(0.02, 0.09, 0.12), white, prop, 0.11, 0.55);
    // the heavier side and the weight opposite to it: where each sits, and how far its pull is drawn
    for (const [k, r] of [["h", 0.25], ["H", 0.8], ["w", -0.25], ["W", -0.8]]) { (at[k] = G(prop)).position.set(0.03, cos(HV) * r, sin(HV) * r); }
    return { root, at, eng, shaft, prop, rings, st };
  },
  pose(o, p) {
    const f = turn(p), q = 0.1 * tilt(p), on = p > RUN, k = seg(p, 0.655, 0.7); o.shaft.rotation.x = f; o.prop.rotation.z = -q; o.prop.position.x = 0.13 * Math.tan(q); o.st.visible = !on; o.eng.position.y = -cos(ph(p) + HV) * 0.022 * shake(p);
    o.rings.forEach((r, i) => { r.position.x = 0.085 + o.prop.position.x + (i ? -1 : 1) * sin(q); r.visible = !on && p > (i ? 0.2 : 0.05); });
    return { pos: [lerp(0.4, 1.25, k), 0, lerp(-1.62, -1.1, k)], target: [0, -0.06, 0], fov: 32 };
  },
  over(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), x0 = cut(W, H) + 6, w = W - x0 - 8, f = turn(p), q = tilt(p), blu = C.ctrl, amb = C.accent, cx = x0 + w / 2, bx = (y, h) => box(g, x0, y, w, h, 9, mix(C.bg, C.panel, 0.8), C.line, 1.3), h1 = H * 0.46, y2 = h1 + 20, h2 = H - y2 - 10;
    if (p <= RUN) {
      // the pointer close up: where each tip goes by (nose to the left)
      const gap = Math.min(w * 0.26, h2 * 0.4) * q, base = y2 + h2 * 0.74, t = Math.min(17 * z, w * 0.09), metal = mix(C.panel, C.struct, 0.75), clip = (y, h) => { bx(y, h); g.save(); g.beginPath(); g.rect(x0, y, w, h); g.clip(); }; clip(y2, h2); poly(g, [[cx - 7 * z, base], [cx + 7 * z, base], [cx, base - h2 * 0.2]], C.ink); line(g, [[x0 + 14, base], [x0 + w - 14, base]], C.muted, 5 * z);
      for (const i of [0, 1]) { const s = i ? 1 : -1, X = cx + s * gap, low = (1 - s * cos(f)) * h2 * 6, m = X + (q < 0.1 ? 4 * s : 0), c = i ? blu : amb; if (!i || p > 0.25) line(g, [[m, base], [m, base + 13 * z]], c, 4 * z); if (low < h2) box(g, X - t, y2 - 60 - low, 2 * t, h2 * 0.5 + 60, t, metal, c, 2.6); }
      g.restore(); if (p > 0.26 && gap > 8) { const y = base + 20 * z; line(g, [[cx - gap, y - 5 * z], [cx - gap, y], [cx + gap, y], [cx + gap, y - 5 * z]], C.power, 2.6 * z); }
      // the hub close up: the flange on the right, the propeller on the left, what is between them
      const cy = 10 + h1 * 0.52, s = Math.min(h1 * 0.34, w * 0.3), up = cos(f) > 0 ? 1 : -1, x = cx + w * 0.04, gp = s * 0.15 * q, see = p > 0.31; clip(10, h1); box(g, x, cy - s, s * 0.34, 2 * s, 3, C.struct, C.ink, 1.4); box(g, x + s * 0.34, cy - s * 0.42, w, s * 0.84, 0, metal, C.muted, 1.2);
      g.translate(x - gp, cy); g.rotate(-0.17 * q * up); box(g, -s * 0.95, -s * 0.8, s * 0.94, s * 1.6, 5, mix(C.panel, C.struct, 0.4), C.ink, 1.8); for (const k of [-1, 1]) poly(g, [[-s * 0.75, k * s * 0.8], [-s * 0.28, k * s * 0.8], [-s * 0.36, k * h1], [-s * 0.6, k * h1]], metal, k * up > 0 ? blu : amb, 1.8); g.restore();
      const e = [x - s * 0.13, cy - up * s * 0.76]; if (q > 0.5) disc(g, ...e, s * 0.13, see ? C.power : C.muted, C.bg, 1); if (see && p < 0.5) T("جسم غريب", ...e, { at: "tT", d: 16 * z, lead: true, c: C.power, mw: w - 10 }); if (see) { T("الشفة", x + s * 0.5, cy, { at: "c", mw: w * 0.3 }); T("المروحة", x - s * 0.52, cy, { at: "c", mw: s * 1.1 }); }
      const n = (a, X, at, c, d = 3) => T(a, X, at.length > 1 ? y2 + h2 * 0.2 : base + 20 * z, { at: at[0], d, c, mw: at.length > 1 ? w * 0.5 : w - 12 }); if (p < 0.12) { n("مؤشر ثابت", cx, "b", C.ink); n("الطرف الأول", cx - gap + t, "r1", amb, 8); } if (p > 0.26 && p < 0.5) { n("فرق التتبع", cx, "b", C.power); if (!see) n("الطرف الثاني", cx + gap - t, "l1", blu, 8); } if (p > 0.63) n("المسار نفسه", cx, "b", C.hyd);
    } else {
      // the pulls on the real thing, and what the two sensors draw: a tick each time the reflective mark goes by, and the vibration
      const v = shake(p), fix = p > 0.88, c = v > 0.4 ? C.power : C.hyd, P = ["h", "H", "w", "W"].map((k) => env.at(k)); arrow(g, ...P[0], ...P[1], C.power, 3.6 * z, 12 * z); T("الجهة الأثقل", x0 / 2, 8, { at: "b", c: C.power }); if (fix) { arrow(g, ...P[2], ...P[3], C.hyd, 3.6 * z, 12 * z); box(g, P[2][0] - 7 * z, P[2][1] - 7 * z, 14 * z, 14 * z, 3, C.hyd, C.bg); T("ثقل", x0 / 2, H - 8, { at: "t", c: C.hyd }); }
      bx(10, H - 20); const X = (u) => x0 + 10 + u * (w - 20), k = 5 * Math.PI, now = ph(p), Ym = H * 0.32; line(g, [[X(0), Ym], [X(1), Ym]], alpha(C.ink, 0.35), 1.2); for (let i = 0; i < 9; i++) { const u = 1 - (now - i * PI2) / k; if (u > 0 && u < 1) line(g, [[X(u), Ym], [X(u), Ym - H * 0.11]], C.ink, 3.4 * z); }
      line(g, Array.from({ length: 91 }, (_, i) => { const e = now - (1 - i / 90) * k; return [X(i / 90), H * 0.65 + cos(e + HV) * H * 0.12 * v * seg(e, 0, 3)]; }), c, 3 * z); T("مرور العلامة", cx, Ym, { at: "b", d: 5, mw: w - 12 }); T("الاهتزاز", cx, H * 0.8, { at: "b", d: 5, c, mw: w - 12 });
    }
  },
};
