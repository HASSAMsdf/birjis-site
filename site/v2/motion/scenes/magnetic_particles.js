// E034: why a steel part is magnetized in two directions. A crack shows only where it cuts across the field: with the coil the lines run along the part and the crosswise crack draws the iron particles,
// with the current through the part they run round it and the lengthwise crack does. Then the part must lose its magnetism, or it pulls a compass near it. The lens looks straight at the surface.
import { seg, lerp, alpha, mix, split, z1, tags, line, arrow, disc, curve, poly, PI2 } from "../draw.js";
const row = (n, f) => Array.from({ length: n }, (_, j) => f(j)), rnd = (i) => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5; return v - Math.floor(v); };
export default {
  id: "magnetic_particles", kind: "diagram", dur: 24,
  labels: { "الشق العرضي": "Crosswise crack", "الشق الطولي": "Lengthwise crack", "ملف": "Coil", "تيار": "Current", "خطوط المجال": "Field lines", "جسيمات حديدية": "Iron particles", "لا يظهر": "Not shown", "مغنطة متبقية": "Residual magnetism", "البوصلة": "Compass", "مجال ينعكس ويضعف": "Field reverses and fades" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = W / H > 2 ? split(W, H, 0.54) : [[0, 0, W, H / 2], [0, H / 2, W, H / 2]], z = z1(W, H), T = tags(g, W, H, C, env);
    // f1: the field along the part (coil), f2: round it (current through it), rs: what stays in the part, dm: taking it out
    const f1 = seg(p, 0.17, 0.24) - seg(p, 0.38, 0.42), f2 = seg(p, 0.43, 0.5) - seg(p, 0.65, 0.68), g1 = seg(p, 0.24, 0.33) * (1 - seg(p, 0.38, 0.42)), g2 = seg(p, 0.5, 0.59) * (1 - seg(p, 0.65, 0.68)), rs = seg(p, 0.67, 0.72), dm = seg(p, 0.83, 0.97), late = seg(p, 0.66, 0.7), wv = Math.sin(dm * 26) * (1 - dm), left = rs * (1 - dm);
    const y = A[1] + A[3] * 0.53, r = Math.min(A[3] * 0.24, A[2] * 0.13), x0 = A[0] + A[2] * 0.1, x1 = A[0] + A[2] * 0.88, X = (u) => lerp(x0, x1, u), e = r * 0.34, st = mix(C.panel, C.struct, 0.72);
    const arc = (cx, a, b) => row(15, (j) => [cx + Math.sin(Math.PI * j / 14) * a, y - Math.cos(Math.PI * j / 14) * b]);
    // the coil behind the part, the part, the coil before it
    const cu = Math.max(f1, p > 0.8 ? seg(p, 0.81, 0.85) : 0), coil = (s) => { if (cu < 0.02) return; for (let i = 0; i < 4; i++) { const q = arc(X(0.43 + i * 0.035), s * e * 1.35, r * 1.32); line(g, q, alpha(s > 0 ? C.accent : mix(C.accent, C.bg, 0.55), cu), 3.4 * z); if (s > 0 && i === 3 && f1 > 0.5) arrow(g, ...q[5], ...q[9], C.accent, 3.4 * z, 11 * z); } };
    const far = (k, a) => { for (const s of [-1, 1]) line(g, curve([[x1 + 2, y + s * r * 0.3], [x1 + r * 0.75, y + s * r * 0.95], [X(0.72), y + s * r * (1.5 + k)], [X(0.28), y + s * r * (1.5 + k)], [x0 - r * 0.55, y + s * r * 0.95], [x0 - 2, y + s * r * 0.3]], 8), alpha(C.sys, a), 1.5); };
    const lo = Math.max(f1, left * 0.55, p > 0.82 ? Math.abs(wv) : 0); far(0.05, lo * 0.7); far(0.28, lo * 0.4); coil(-1);
    const gr = g.createLinearGradient(0, y - r, 0, y + r); [[0, C.bg], [0.35, C.ink], [1, C.bg]].forEach(([k, c]) => gr.addColorStop(k, mix(st, c, 0.35))); poly(g, [...arc(x0, -e, r), [x1, y + r], [x1, y - r]], gr); poly(g, [...arc(x1, e, r), ...arc(x1, -e, r).reverse()], mix(st, C.ink, 0.18), C.muted);
    // the lines on the near side: along the part, or round it (current to the right: down on this side)
    for (const k of [-0.62, -0.22, 0.2, 0.6]) { line(g, [[x0 - e * 0.7, y + k * r], [x1 - e, y + k * r]], alpha(C.sys, lo), 1.8 * z); if (f1 > 0.5) arrow(g, X(0.12), y + k * r, X(0.2), y + k * r, C.sys, 1.8 * z, 8 * z); }
    for (let i = 0; i < 9; i++) { const q = arc(X(0.05 + i * 0.105) + e * 0.4, -0.9 * e, r); line(g, q, alpha(C.sys, f2), 1.8 * z); if (f2 > 0.5) arrow(g, ...q[6], ...q[9], C.sys, 1.8 * z, 8 * z); }
    coil(1); for (const [a, b] of [[A[0] + 4, x0 - e - 2], [x1 + e + 2, A[0] + A[2] - 4]]) arrow(g, a, y, b, y, alpha(C.accent, f2), 5 * z, 12 * z);
    // the two cracks: hidden from the eye until the particles draw them
    const kx = X(0.27), k2 = X(0.72), ck = (c, w, a, i) => line(g, row(9, (j) => { const v = j / 8 - 0.5, n = (rnd(j + i * 9) - 0.5) * r * 0.13; return i ? [k2 + v * r * 1.6, y + r * 0.02 + n] : [kx + n, y + v * r * 1.15]; }), alpha(c, a), w); for (const i of [0, 1]) { ck(C.bg, 1, 0.28 * (1 - late), i); ck(C.accent, 5 * z, i ? g2 : g1, i); }
    // the lenses
    const R = Math.min(B[2] * 0.2, B[3] * 0.35), ly = B[1] + B[3] * 0.47, L = [0.26, 0.74].map((u) => [B[0] + B[2] * u, ly]), on = 1 - late;
    if (on > 0.02) { g.save(); g.globalAlpha = on; L.forEach(([cx, cy], i) => { const hit = i ? g2 : g1, along = i ? f1 : f2, cut = i ? f2 : f1, V = (a, b) => (i ? [cx + a, cy + b] : [cx + b, cy + a]), J = row(13, (j) => V((j / 12 - 0.5) * 2 * R * 0.72, (rnd(j + 31 + i * 20) - 0.5) * R * 0.14));   // V: a along the crack, b across it
      line(g, i ? [[k2, y + 6], [cx, cy - R]] : [[kx, y + r * 0.6], [cx, cy - R]], alpha(C.ink, 0.45), 1.2); g.save(); g.beginPath(); g.arc(cx, cy, R, 0, PI2); g.clip(); g.fillStyle = mix(st, C.bg, 0.25); g.fillRect(cx - R, cy - R, 2 * R, 2 * R);
      for (let n = -3; n <= 3; n++) { const o = n * R * 0.27; line(g, row(17, (j) => { const a = (j / 8 - 1) * R; return V(a, o + (n ? 0 : R * 0.12 * (1 - (a / R) ** 2))); }), alpha(C.sys, along), 2 * z); for (const s of [-1, 1]) line(g, [V(o, s * R), V(o, s * R * 0.1)], alpha(C.sys, cut), 2 * z); }
      line(g, J, C.bg, 4.5 * z); if (cut > 0.3) for (let n = -2; n <= 2; n++) { const o = n * R * 0.27, q = row(9, (j) => { const t = j / 4 - 1; return V(o - (1 - t * t) * R * 0.13, t * R * 0.2); }); line(g, q, alpha(mix(C.sys, C.ink, 0.5), cut), 1.8 * z); }
      const sh = Math.max(f1, f2), n = 64; for (let j = 0; j < n; j++) { const a = (rnd(j + i * 70) - 0.5) * 1.5 * R, b = (rnd(j + 200 + i * 70) - 0.5) * 1.8 * R, q = V(a * lerp(1, 0.94, hit), lerp(b, (rnd(j + 400) - 0.5) * R * 0.17, hit)); disc(g, ...q, 2 * z, alpha(hit > 0.4 ? C.accent : C.ink, sh * lerp(0.55, 1, hit))); }
      g.restore(); disc(g, cx, cy, R, null, hit > 0.5 ? C.accent : C.ink, 2.6); }); g.restore(); L.forEach(([cx, cy]) => T.keep([cx - R, cy - R, 2 * R, 2 * R])); }
    if (on > 0.6) L.forEach(([cx, cy], i) => { const hit = i ? g2 : g1; T(i ? "الشق الطولي" : "الشق العرضي", cx, cy + R, { at: "b", d: 4, c: hit > 0.5 ? C.accent : C.ink }); if ((i ? f1 : f2) > 0.6) T("لا يظهر", cx, cy - R, { at: "t", d: 2, c: C.muted }); });
    if (f1 > 0.6 && p < 0.4) { T("ملف", X(0.49), y - r * 1.35, { at: "t", d: 3, c: C.accent }); T("خطوط المجال", X(0.8), y - r * 1.6, { at: "tb", d: 3, c: C.sys }); } if (f2 > 0.6) { T("تيار", x1 + e + 8, y - r, { at: "t", d: 1, c: C.accent }); T("خطوط المجال", X(0.42), y - r, { at: "t", d: 6, c: C.sys }); } if (Math.max(g1, g2) > 0.8) T("جسيمات حديدية", B[0] + B[2] * (W > H * 1.3 ? 0.5 + (g2 - g1) * 0.07 : 0.5), ly - R * 0.8, { at: "t", d: 2, c: C.accent });
    if (late < 0.02) return;
    // what stays in the part: filings on it and a compass that looks the wrong way; then a field that reverses and fades
    const cr = Math.min(B[2] * 0.2, B[3] * 0.36), c = [B[0] + B[2] * 0.7, B[1] + B[3] * 0.52]; g.save(); g.globalAlpha = late; for (let i = 0; i < 34; i++) { const d = i % 2 ? 1 : -1, u = (i % 2 ? x1 : x0) + (rnd(i) - 0.3) * d * e, v = y + (rnd(i + 50) - 0.5) * r * 1.7; line(g, [[u, v], [u + d * 7 * z, v + (rnd(i + 80) - 0.5) * 8]], alpha(C.ink, left), 1.8); }
    disc(g, ...c, cr, mix(C.panel, C.bg, 0.4), C.muted, 2.2); const a = -Math.PI / 2 + (0.95 * left + (dm < 1 ? 0.12 * wv : 0)), v = [Math.cos(a) * cr * 0.7, Math.sin(a) * cr * 0.7]; line(g, [[c[0], c[1] - cr * 0.95], [c[0], c[1] - cr * 0.74]], C.hyd, 4 * z);
    line(g, [c, [c[0] - v[0], c[1] - v[1]]], C.muted, 7 * z); arrow(g, ...c, c[0] + v[0], c[1] + v[1], left > 0.2 ? C.power : C.hyd, 7 * z, 20 * z); disc(g, ...c, 5 * z, C.ink); g.restore();
    T.keep([c[0] - cr, c[1] - cr, 2 * cr, 2 * cr]); if (late > 0.7) { T("N", c[0], c[1] - cr, { raw: true, at: "t", d: 1, c: C.hyd }); T("البوصلة", c[0] - cr, c[1] + cr * 0.6, { at: "l", d: 8, c: C.ink }); if (p < 0.83) T("مغنطة متبقية", X(0.5), y - r * 1.25, { at: "t", d: 4, c: C.power }); }
    if (p > 0.82) { const bx = B[0] + B[2] * 0.06, bw = B[2] * 0.36, by = c[1] - cr * 0.15, q = row(91, (i) => { const u = i / 90 * dm; return [bx + bw * u, by - Math.sin(u * 26) * (1 - u) * cr * 0.55]; }); line(g, [[bx, by], [bx + bw, by]], C.muted, 1.4); line(g, q, C.sys, 2.6 * z); disc(g, ...q[90], 4 * z, C.accent); T("مجال ينعكس ويضعف", bx + bw / 2, by - cr * 0.62, { at: "t", d: 2, c: C.sys, mw: bw + 16 }); }
  },
};
