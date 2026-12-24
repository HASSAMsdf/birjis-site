// E089: what the dirt on a propeller blade hides. Cleaned, the leading edge shows a nick near the tip; the lens finds a fine line at its bottom; liquid penetrant says it is a crack.
// In the turning blade the centrifugal pull opens that crack until the tip parts. A nick within the maker's limits is blended; a crack goes to the repair station.
import { seg, lerp, alpha, mix, split, z1, tags, line, arrow, poly, disc, box, tick, cross, lens, fade } from "../draw.js";
const run = (p) => seg(p, 0.66, 0.8), two = (W, H) => split(W, H, W > H * 1.35 ? 0.46 : 0.45), HF = Math.tan(14 * Math.PI / 180);
export default {
  id: "propeller_crack", kind: "model", dur: 24, three: "aircraft",
  labels: { "حشرات وزيت": "Insects and oil", "الحافة الأمامية": "Leading edge", "حزّ": "Nick", "خط رفيع": "Fine line", "السائل النافذ": "Liquid penetrant", "شق": "Crack", "القوة الطاردة": "Centrifugal pull", "الطرف ينفصل": "The tip separates", "تنعيم": "Blending", "محطة إصلاح": "Repair station", "طرف الشفرة": "Blade tip" },
  facts: [],
  rect: (W, H) => two(W, H)[0],
  // a falling share of a turn: clockwise seen from the cabin
  view: (p, C) => ({ anim: { propeller: -7 * run(p) }, cam: { fit: ["propeller"], dir: [1, 0, 0], k: 1.02, fov: 28 } }),
  over(g, W, H, p, C, env) {
    const [A, B] = two(W, H), z = z1(W, H), T = tags(g, W, H, C, env), wide = B[0] > 0, spin = p > 0.665 && p < 0.795;
    // where the blade's outer part is on the real propeller, seen straight from the front (the aircraft's left is on the right)
    const as = A[2] / A[3], px = A[3] / 2 / HF / (Math.max(0.355 / HF, 0.91 / HF / as, 0.82 / HF / Math.max(1, as)) * 1.02 + 0.045), c = env.at("propeller"), f = -0.37 + 14 * Math.PI * run(p), q = [c[0] + Math.cos(f) * 0.72 * px, c[1] - Math.sin(f) * 0.72 * px];
    // the close-up: the outer blade, its leading edge on top, its tip to the right
    const m = 10, ph = Math.min(H - 2 * m, B[2] * 0.8), b = wide ? [B[0] + m, (H - ph) / 2, B[2] - 2 * m, ph] : [m, B[1] + m, W - 2 * m, B[3] - 2 * m], [x, y, w, h] = b, X = x + w * 0.5, Y = y + h * 0.36, u = Math.min(w / 27, h / 16);
    if (!spin) { disc(g, ...q, 15 * z, null, p > 0.8 && p < 0.84 ? C.power : C.accent, 2.4); line(g, wide ? [[q[0] + 13 * z, q[1] + 8 * z], [x, y + h * 0.4]] : [[q[0], q[1] + 15 * z], [q[0], y]], alpha(C.accent, 0.7), 1.4, { dash: [5, 5] }); }
    g.save(); box(g, x, y, w, h, 10, mix(C.bg, C.ctrl, 0.12), null); g.clip();
    const metal = mix(C.panel, C.struct, 0.62), edge = mix(C.panel, C.ink, 0.75), nw = 3 * u, nd = 3.2 * u, notch = [[X - nw, Y], [X - nw * 0.25, Y + nd * 0.55], [X, Y + nd], [X + nw * 0.4, Y + nd * 0.4], [X + nw * 0.9, Y]], end = seg(p, 0.83, 0.86);
    const L = lerp(3.4 * u, y + h - Y - nd + 6, seg(p, 0.68, 0.78)), open = lerp(0, 1.1 * u, seg(p, 0.67, 0.78)), sep = seg(p, 0.775, 0.81) * (1 - seg(p, 0.825, 0.835)), way = (t) => [X + Math.sin(t * 9) * u * 0.5 * (1 - t) + t * u, Y + nd + L * t], N = 9, pts = Array.from({ length: N + 1 }, (_, i) => way(i / N));
    const sheet = (pp) => poly(g, pp, metal);
    if (end < 0.5) {
      const kids = (s) => pts.map((v, i) => [v[0] + s * open * 0.5 * (1 - i / N * (1 - sep)), v[1]]), lf = kids(-1), rt = kids(1), D = sep * 4 * u;
      const half = (s, k) => [[s < 0 ? x - 5 : x + w + 40, Y], ...(s < 0 ? notch.slice(0, 2) : [...notch].reverse().slice(0, 2)), ...k, [k[N][0], y + h + 9], [s < 0 ? x - 5 : x + w + 40, y + h + 9]];
      if (p < 0.665) { sheet([[x - 5, Y], ...notch, [x + w + 5, Y], [x + w + 5, y + h + 5], [x - 5, y + h + 5]]); line(g, [[x - 5, Y], ...notch, [x + w + 5, Y]], edge, 2.4); }
      else { sheet(half(-1, lf)); line(g, half(-1, lf).slice(0, -2), edge, 2.4); g.save(); g.translate(D, D * 0.25); sheet(half(1, rt)); line(g, half(1, rt).slice(0, -2), edge, 2.4); g.restore(); if (!sep) { g.fillStyle = metal; g.fillRect(x, Y + nd + L, w, h); } }
      // the crack itself: a hair that only the lens, then the dye, make plain
      if (p < 0.665) line(g, pts, alpha(C.bg, 0.4), 1.3 * z);
    } else for (const s of [-1, 1]) { const o = X + s * w * 0.25, S = (a) => a.map((v) => [v[0] - X + o, v[1]]), a0 = s < 0 ? x : X + 5, a1 = s < 0 ? X - 5 : x + w; g.save(); g.beginPath(); g.rect(a0, y, a1 - a0, h); g.clip();
      const k = s < 0 ? seg(p, 0.86, 0.93) : 0, hol = Array.from({ length: 21 }, (_, i) => { const t = i / 10 - 1; return [o + t * 6.4 * u, Y + (nd + 0.5 * u) * 0.5 * (1 + Math.cos(t * Math.PI))]; }), top = k > 0.02 ? hol.map((v) => [v[0], lerp(Y, v[1], k)]) : S(notch);
      sheet([[a0, Y], ...top, [a1, Y], [a1, y + h + 5], [a0, y + h + 5]]); line(g, [[a0, Y], ...top, [a1, Y]], s < 0 ? C.hyd : edge, 2.6); if (k > 0.5) line(g, S(notch), alpha(C.ink, 0.55), 1.4, { dash: [3, 4] }); if (s > 0) line(g, S(pts.map((v, i) => [v[0], Y + nd + 3.4 * u * i / N])), C.power, 3 * z);
      g.restore(); (s < 0 ? tick : cross)(g, o, y + h * 0.17, 11 * z, C); T(s < 0 ? "تنعيم" : "محطة إصلاح", o, y + h - 8, { at: "t", d: 6, c: s < 0 ? C.hyd : C.power, mw: w * 0.46 }); }
    // the dirt, and the cloth that takes it off from left to right
    const wp = lerp(x - 40 * z, x + w + 60 * z, seg(p, 0.16, 0.27)); if (p < 0.27) { g.save(); g.beginPath(); g.rect(Math.max(x, wp), y, w, h); g.clip(); const e = (y0, a, k) => Array.from({ length: 25 }, (_, i) => [x + w * i / 24, y0 + a * (Math.sin(i * 0.6 + k) + Math.sin(i))]); poly(g, [...e(Y - 4, 1.5, 0), ...e(Y + h * 0.42, h * 0.05, 2).reverse()], alpha(mix(C.bg, "#7A4F2A", 0.75), 0.95));
      for (let i = 1; i < 22; i++) { const a = x + w * ((i * 0.7549) % 1), d = Y + h * 0.38 * ((i * 0.5698) % 1), r = (3 + (i % 4) * 1.6) * z, c = mix(C.bg, i % 3 ? C.muted : C.caution, 0.6); disc(g, a, d, r, c); for (let v = 0; v < 5; v++) disc(g, a + Math.cos(v * 1.9 + i) * r * 1.9, d + Math.sin(v * 1.9 + i) * r * 1.9, r * 0.32, c); } g.restore(); }
    if (p > 0.16 && p < 0.27) { box(g, wp - 40 * z, Y - 14 * z, 46 * z, h * 0.62, 9, mix(C.panel, C.ink, 0.8), C.ink, 1.4); }
    // the penetrant: over the place, wiped, then the dye that stayed in the crack comes up through the white developer
    const on = seg(p, 0.48, 0.52), off = seg(p, 0.54, 0.57), dev = seg(p, 0.575, 0.6) * (1 - seg(p, 0.655, 0.665)), rise = seg(p, 0.595, 0.63); if (p > 0.48 && p < 0.665) { g.save(); poly(g, [[x, Y], ...notch, [x + w, Y], [x + w, y + h], [x, y + h]]); g.clip(); fade(g, 1 - off, () => { g.beginPath(); g.ellipse(X, Y + nd * 0.8, w * 0.27 * on, h * 0.42 * on, 0, 0, 7); g.fillStyle = alpha(C.power, 0.85); g.fill(); }); fade(g, dev, () => { g.beginPath(); g.ellipse(X, Y + nd * 0.8, w * 0.27, h * 0.42, 0, 0, 7); g.fillStyle = mix(C.panel, C.ink, 0.88); g.fill(); }); fade(g, rise, () => line(g, pts, C.power, (2 + 3.4 * rise) * z)); g.restore(); }
    g.restore();
    const ln = seg(p, 0.33, 0.4) * (1 - seg(p, 0.45, 0.48)); if (ln > 0.01) { const r = Math.min(h * 0.37, w * 0.2), lx = lerp(x + w - r * 0.6, X, ln), ly = lerp(y + h - r * 0.4, Y + nd + 1.5 * u, ln), k = 2; g.save(); box(g, x, y, w, h, 10); g.clip();
      lens(g, lx, ly, r, C, () => { g.fillStyle = mix(C.bg, C.ctrl, 0.12); g.fillRect(lx - r, ly - r, 2 * r, 2 * r); const M = (v) => [lx + (v[0] - lx) * k, ly + (v[1] - ly) * k], s = [[lx - r, Y], ...notch, [lx + r, Y]].map(M); s[0][0] = lx - 3 * r; s[s.length - 1][0] = lx + 3 * r; poly(g, [...s, [lx + 3 * r, ly + 3 * r], [lx - 3 * r, ly + 3 * r]], metal); line(g, s, edge, 3); line(g, pts.map(M), C.bg, 3.4 * z); line(g, pts.map(M), C.accent, 1.8 * z); }); g.restore(); }
    box(g, x, y, w, h, 10, null, C.muted, 1.5);
    // names
    T.keep([X - 6 * u, Y, 12 * u, nd + 3.4 * u]); const n = (t, a, d, c, at = "t") => T(t, a, d, { d: 6, mw: w * 0.36, at, c });
    if (p < 0.158) n("حشرات وزيت", x + w * 0.5, Y - 8, C.accent); if (p > 0.29 && p < 0.34) { n("حزّ", X, Y - 2, C.accent); n("الحافة الأمامية", x + w * 0.19, Y - 4, C.ink); } if (p < 0.34) n("طرف الشفرة", x + w * 0.85, y + h - 4, C.muted);
    if (p > 0.41 && p < 0.455) n("خط رفيع", x + w * 0.16, y + h * 0.8, C.accent, "c"); if (p > 0.505 && p < 0.55) n("السائل النافذ", X, Y - 4, C.power); if (p > 0.61 && p < 0.655) n("شق", X, Y - 4, C.power);
    if (p > 0.67 && p < 0.822) { arrow(g, x + w * 0.66, y + h * 0.17, x + w * 0.93, y + h * 0.17, C.accent, 4 * z, 13 * z); n("القوة الطاردة", x + w * 0.64, y + h * 0.17, C.accent, "l"); if (sep > 0.6) n("الطرف ينفصل", x + w * 0.84, y + h * 0.75, C.power, "c"); }
  },
};
