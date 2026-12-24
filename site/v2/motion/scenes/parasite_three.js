// P116: three places on the real aircraft, and beside each what the air does there. The bare wheel leaves a wide swirling wake, its fairing closes it (form drag); where strut, wing and body meet two streams collide and swirl,
// a small fairing smooths the corner (interference); over the skin the lowest air sticks and slows the next layers, a clean skin keeps that layer thin (skin friction). At last the speed doubles and the parasite drag becomes four times as great.
import { cl, seg, lerp, alpha, mix, split, tags, z1, line, poly, disc, bar, box, fade, PI2 } from "../draw.js";
const N = (p) => (p < 0.35 ? 0 : p < 0.6 ? 1 : p < 0.84 ? 2 : 3), CUT = [0.17, 0.46, 0.7], fix = (p) => seg(p, CUT[N(p)], CUT[N(p)] + 0.05);
export default {
  id: "parasite_three", kind: "model", dur: 24, three: "aircraft",
  labels: { "مقاومة الشكل": "Form drag", "مقاومة التداخل": "Interference drag", "احتكاك السطح": "Skin friction", "المقاومة": "Drag", "عجلة مكشوفة": "Bare wheel", "غطاء انسيابي": "Fairing", "ركن حاد": "Sharp corner", "ركن مدوّر": "Rounded corner", "سطح متّسخ": "Dirty skin", "سطح نظيف": "Clean skin", "السرعة": "Airspeed", "المقاومة الطفيلية": "Parasite drag" },
  facts: [],
  rect: (W, H) => split(W, H, 0.5)[0],
  view: (p, C) => { const n = N(p); return [{ ghost: fix(p) < 0.5 ? ["wheel_fairing"] : [], glow: fix(p) < 0.5 ? { main_wheel_tire: C.accent } : { wheel_fairing: C.accent }, cam: { fit: ["main_wheel_tire"], side: "R", dir: [0.55, 0.2, 1], k: 1.6 } },
    { glow: { wing_strut: C.accent }, cam: { key: 1, fit: ["wing_strut"], side: "R", dir: [0.9, -0.2, 0.8], k: 1 } }, { glow: { wing_skin: C.accent }, cam: { key: 2, fit: ["wing_skin"], dir: [0.8, 0.8, 0.5], k: 0.9 } },
    { anim: { propeller: p * 60 }, glow: { wheel_fairing: C.accent, wing_strut: C.accent, wing_skin: C.accent }, cam: { key: 3, fit: ["wing_skin", "rudder"], dir: [0.9, 0.3, 0.7], k: 1 } }][n]; },
  over(g, W, H, p, C, env) {
    const B = split(W, H, 0.5)[1], z = z1(W, H), T = tags(g, W, H, C, env), n = N(p), m = n < 3 ? fix(p) : 0, bx = [B[0] + 14, B[1] + B[3] - 25 * z, B[2] - 28, 11 * z], D = [B[0], B[1], B[2], B[3] - 34 * z], cy = D[1] + D[3] * 0.56, k = p * 9;
    g.fillStyle = C.bg; g.fillRect(...B); line(g, B[0] > 0 ? [[B[0], 8], [B[0], H - 8]] : [[8, B[1]], [W - 8, B[1]]], C.line, 1.2); g.save(); g.beginPath(); g.rect(...B); g.clip(); let nx = D[0] + D[2] * 0.5, ny = D[1] + 14 * z, now = "";
    const swirl = (x, y, r, a, o, d = 1) => fade(g, o, () => { const q = []; for (let i = 0; i <= 26; i++) { const t = i / 26, u = a * d + t * 9 * d; q.push([x + Math.cos(u) * r * t, y + Math.sin(u) * r * t]); } line(g, q, C.sys, 1.8); });
    if (n === 0) {   // the wheel, then its fairing
      const r = Math.min(D[3] * 0.24, D[2] * 0.1), x = D[0] + D[2] * 0.32, L = lerp(r, r * 3.6, m), half = (s) => (s < 0 ? r * Math.sqrt(Math.max(0, 1 - (s / r) ** 2)) : r * (1 - (s / L) ** 1.7) ** (m > 0.02 ? lerp(0.5, 1, m) : 0.5));
      for (const s of [-1, 1]) for (const o of [0.25, 1.1, 2]) { const q = []; for (let i = 0; i <= 60; i++) { const X = D[0] - 10 + (D[2] + 20) * i / 60, d = X - x, w = d < 0 ? Math.exp(-((d / (r * 1.7)) ** 2)) : lerp(1, Math.exp(-((d / (L * 0.75)) ** 2)), m); q.push([X, cy + s * (o * r * 0.62 + (r * 1.02 - o * r * 0.14) * w)]); } line(g, q, alpha(C.sys, 0.8), 1.7); }
      for (let i = 0; i < 5; i++) { const t = (i / 5 + k * 0.34) % 1; swirl(x + r * 1.4 + t * D[2] * 0.52, cy + (i % 2 ? 1 : -1) * r * 0.5, r * 0.5, k * 5, (1 - m) * Math.min(1, t * 5) * (1 - t * 0.6), i % 2 ? 1 : -1); }
      const q = []; for (let i = 0; i <= 20; i++) { const s = -r + (r + L) * i / 20; q.push([x + s, cy - half(Math.min(s, L))]); } for (let i = 20; i >= 0; i--) { const s = -r + (r + L) * i / 20; q.push([x + s, cy + half(Math.min(s, L))]); } if (m > 0.02) poly(g, q, alpha(C.accent, 0.35), C.accent, 2); disc(g, x, cy, r * 0.93, mix(C.panel, C.struct, 0.45), m > 0.5 ? C.muted : C.accent, 2); disc(g, x, cy, r * 0.42, mix(C.panel, C.struct, 0.8), C.muted, 1.4); now = m < 0.5 ? "عجلة مكشوفة" : "غطاء انسيابي"; T.keep([x - r, cy - r, r + L, 2 * r]);
    } else if (n === 1) {   // seen from the front: the wing above, the strut or the body beside it
      const x = D[0] + D[2] * 0.62, y = D[1] + D[3] * 0.4, t = D[3] * 0.1, f = m * D[3] * 0.34, w = D[2] * 0.11, st = mix(C.panel, C.struct, 0.5); poly(g, [[D[0] + D[2] * 0.12, y - t], [x + w, y - t], [x + w, D[1] + D[3]], [x, D[1] + D[3]], [x, y], [D[0] + D[2] * 0.12, y]], st, C.ink, 1.8);
      if (f > 1) { g.beginPath(); g.moveTo(x - f, y); g.quadraticCurveTo(x, y, x, y + f); g.lineTo(x, y); g.closePath(); g.fillStyle = alpha(C.accent, 0.6); g.fill(); g.strokeStyle = C.accent; g.lineWidth = 2; g.stroke(); }
      const R = D[3] * 0.19; swirl(x - R * lerp(1.15, 2.1, m), y + R * lerp(1.1, 1.9, m), R * lerp(1, 0.45, m), k * 6, 1 - m * 0.45, 1); swirl(x - R * 2.6, y + R * 0.8, R * 0.6, -k * 6, 1 - m, -1); swirl(x - R * 0.7, y + R * 2.6, R * 0.5, -k * 6, 1 - m, -1); now = m < 0.5 ? "ركن حاد" : "ركن مدوّر"; T.keep([D[0] + D[2] * 0.12, y - t, x + w - D[0] - D[2] * 0.12, t]);
    } else if (n === 2) {   // the layer over the skin: the lowest air is held back
      const y = D[1] + D[3] * 0.93, dl = D[3] * lerp(0.56, 0.24, m), x0 = D[0] + 12, x1 = D[0] + D[2] - 12, st = mix(C.panel, C.struct, 0.5); g.fillStyle = st; g.fillRect(x0, y, x1 - x0, D[1] + D[3] - y); line(g, [[x0, y], [x1, y]], C.ink, 2); for (let i = 0; i < 9; i++) if (m < 0.98) fade(g, 1 - m, () => disc(g, lerp(x0, x1, (i + 0.5) / 9), y - 1, (2.2 + (i % 3)) * z, C.fuel));
      const e = []; for (let i = 0; i <= 30; i++) e.push([lerp(x0, x1, i / 30), y - dl * Math.sqrt(0.12 + 0.88 * i / 30)]); poly(g, [...e, [x1, y], [x0, y]], alpha(C.accent, 0.2)); line(g, e, C.accent, 1.8, { dash: [5, 4] });
      for (let j = 0; j < 6; j++) { const h = D[3] * (0.05 + 0.105 * j), v = Math.min(1, (h / dl) ** 0.6), M = (x1 - x0) / 5; for (let i = 0; i < 6; i++) { const X = x0 + (i * M + j * 17 + k * v * 260) % (M * 6) - M * 0.5, l = 6 + 24 * v; line(g, [[cl(X, x0, x1), y - h], [cl(X + l * z, x0, x1), y - h]], alpha(C.sys, 0.9), 2); } } now = m < 0.5 ? "سطح متّسخ" : "سطح نظيف";
    } else {   // twice the speed, four times the drag
      const v = seg(p, 0.89, 0.94), c = Math.min(D[2] * 0.13, D[3] * 0.24), y = D[1] + D[3] * 0.62; for (let i = 0; i < 2; i++) fade(g, i ? v : 1, () => box(g, D[0] + D[2] * 0.72 + (i - 1) * (c + 3), y - c / 2, c, c, 3, alpha(C.sys, 0.6), C.sys)); for (let i = 0; i < 4; i++) fade(g, i ? v : 1, () => box(g, D[0] + D[2] * 0.26 + ((i % 2) - 1) * (c + 3), y + (i > 1 ? -1 : 0) * (c + 3), c, c, 3, alpha(C.accent, 0.5), C.accent));
      T("السرعة", D[0] + D[2] * 0.72, y + c, { at: "b", d: 6, c: C.sys }); T("المقاومة الطفيلية", D[0] + D[2] * 0.26, y + c, { at: "b", d: 6, c: C.accent }); g.restore(); return;
    }
    g.restore(); T(["مقاومة الشكل", "مقاومة التداخل", "احتكاك السطح"][n], nx, ny, { at: "c", c: C.ink, w: 700 }); T(now, n === 1 ? D[0] + D[2] * 0.3 : nx, n === 1 ? D[1] + D[3] * 0.86 : n === 2 ? ny + 17 * z : D[1] + D[3] * 0.98, { at: n === 0 ? "t" : "c", d: 0, c: C.accent });
    bar(g, bx[0] + 62 * z, bx[1], bx[2] - 62 * z, bx[3], [lerp(0.9, 0.35, m), lerp(0.65, 0.3, m), lerp(0.6, 0.38, m)][n], C, { c: C.accent }); T("المقاومة", bx[0] + 62 * z, bx[1] + bx[3] / 2, { at: "l", d: 6, c: C.accent });
  },
};
