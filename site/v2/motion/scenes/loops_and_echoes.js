// E219: two ways into metal the eye cannot see. First a painted, riveted skin: the coil in the probe drives eddy currents round in the metal; at a crack under the paint the loops cannot cross, they crowd
// round its tip and the needle moves. Then a thick part cut through: a pulse of sound needs couplant to get in, comes back from the far face, sooner from a void, and sooner from a face thinned by
// corrosion. The screen is turned so that its scale runs beside the depth of the part (FAA-H-8083-30B, ch. 10, figures 10-11, 10-12, 10-20 and 10-21; AC 43.13-1B, ch. 5). No number is shown.
import { cl, seg, lerp, alpha, mix, z1, tags, line, disc, box, poly, dial, fade, PI2 } from "../draw.js";
const { sin, cos, min, exp, abs } = Math;
// each place of the sound probe: where on the part, and the echoes it gets back [depth, height]
const ST = [[0.2, [[0, 1], [1, 0.8]]], [0.5, [[0, 1], [0.5, 0.7], [1, 0.35]]], [0.81, [[0, 1], [0.66, 0.55]]]];
export default {
  id: "loops_and_echoes", kind: "diagram", dur: 28,
  labels: { "مجس فيه ملف": "Probe with a coil", "دهان سليم": "Unbroken paint", "تيارات دوامية": "Eddy currents", "شق تحت الدهان": "Crack under the paint", "هواء": "Air", "وسط رابط": "Couplant", "الوجه الأمامي": "Front face", "الوجه الخلفي": "Back face", "فراغ": "Void", "تآكل": "Corrosion", "السماكة الباقية": "Metal left" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), nm = (a, b) => p > a && p < b, metal = mix(C.panel, C.struct, 0.62), el = (x, y, a, b, c, w, f) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, PI2); if (f) { g.fillStyle = f; g.fill(); } if (c) { g.strokeStyle = c; g.lineWidth = w; g.stroke(); } };
    const A = 1 - seg(p, 0.47, 0.488), B = seg(p, 0.482, 0.5);
    if (A) fade(g, A, () => {
      const q = min(W * 0.36, H * 0.36), yr = H * 0.47, ys = yr + q * 0.6, on = seg(p, 0.15, 0.2), mv = seg(p, 0.31, 0.4), xr = W * 0.75, xk = xr - 4 * z, yt = ys - q * 0.2, x = lerp(W * 0.38, xk - q * 0.36, mv), hit = seg(p, 0.37, 0.41), paint = mix(C.ink, C.ctrl, 0.35), cr = q * 0.22, dx = Math.max(W * 0.14, 50 * z), dy = H * 0.17;
      // two skins lapped under a row of rivets
      g.fillStyle = mix(paint, C.bg, 0.62); g.fillRect(0, H * 0.29, W, H); g.fillStyle = mix(paint, C.bg, 0.42); g.fillRect(0, H * 0.375, W, H); line(g, [[0, H * 0.375], [W, H * 0.375]], C.ink, 1.4);
      for (let i = 0; i < 3; i++) { const X = xr + (i - 2) * W * 0.32; el(X, yr + 3 * z, 21 * z, 12 * z, null, 0, alpha(C.bg, 0.5)); el(X, yr, 20 * z, 11 * z, alpha(C.ink, 0.7), 1.2, mix(paint, C.bg, 0.3)); }
      // the currents: closed loops that swing to and fro with the alternating current, and never cross the crack
      const sw = sin(p * 28 * 4) * 7 * z;
      if (on) [0.38, 0.54, 0.7, 0.85, 1].forEach((r, k) => { const yT = yt + (3 + (4 - k) * 3) * z, L = []; for (let i = 0; i <= 72; i++) { const a = i / 72 * PI2, X = x + q * r * cos(a), Y = ys + q * r * 0.5 * sin(a); L.push([X, Y < yT ? lerp(Y, yT, exp(-(((X - xk) / (13 * z)) ** 2)) * hit) : Y]); } g.setLineDash([9 * z, 4 * z]); g.lineDashOffset = sw; line(g, L, alpha(C.sys, on), 2 * z); g.setLineDash([]); });
      if (hit) line(g, [[xr, yr + 11 * z], [xr + 3 * z, lerp(yr, yt, 0.55)], [xk - z, lerp(yr, yt, 0.75)], [xk, yt]], alpha(C.power, hit), 3 * z);
      // the coil just clear of the paint, its handle, the lead to the instrument, and the coil's field
      const yc = ys - 6 * z; g.setLineDash([3 * z, 3 * z]); for (const s of [-1, 1]) for (const k of [1, 1.7]) el(x + s * (cr + 9 * z * k), yc - 6 * z, 10 * z * k, 17 * z * k, alpha(C.accent, 0.9 - 0.5 * on), 1.5); g.setLineDash([]);
      const hy = H * 0.2; g.beginPath(); g.moveTo(x, hy); g.bezierCurveTo(x, H * 0.05, dx + 80 * z, H * 0.04, dx + 20 * z, dy); g.strokeStyle = C.muted; g.lineWidth = 2.4 * z; g.stroke();
      box(g, x - 6 * z, hy, 12 * z, yc - hy - 6 * z, 4, mix(C.panel, C.ink, 0.35), C.ink, 1.3); for (let i = 3; i >= 0; i--) el(x, yc - i * 5 * z, cr, cr * 0.42, C.accent, 2.4 * z, i === 3 ? alpha(C.panel, 0.85) : null);
      dial(g, dx, dy, min(42 * z, H * 0.14), 0.5 + 0.34 * hit + 0.004 * sin(p * 300), C, { arcs: [[0.38, 0.62, C.hyd]], ticks: 10 });
      T.keep([x - cr, hy, 2 * cr, yc - hy]);
      if (p < 0.15) { T("مجس فيه ملف", x + 8 * z, H * 0.29, { at: "r", d: 6, c: C.accent }); T("دهان سليم", W * 0.8, ys + q * 0.3, { at: "c", c: C.ink }); }
      if (nm(0.19, 0.31) || nm(0.42, 0.47)) T("تيارات دوامية", x, ys + q * 0.5, { at: "b", d: 6 * z, c: C.sys }); if (hit > 0.9) T("شق تحت الدهان", xr + 16 * z, yr - 11 * z, { at: "t", d: 5 * z, c: C.power });
    });
    if (B) fade(g, B, () => {
      const b0 = W * 0.04, bw = W * 0.57, y0 = H * 0.33, D = H * 0.55, X = (u) => b0 + u * bw, Y = (v) => y0 + v * D, wet = seg(p, 0.565, 0.585), m2 = seg(p, 0.68, 0.72), m3 = seg(p, 0.84, 0.88), i = m3 > 0.5 ? 2 : m2 > 0.5 ? 1 : 0, x = X(lerp(lerp(ST[0][0], ST[1][0], m2), ST[2][0], m3)), gap = 5 * z, st = [0.59, 0.72, 0.88][i], E = p < 0.585 ? [[0, 1]] : ST[i][1], cyc = (p < 0.585 ? p - 0.525 : p - st) * 28 / 1.5, t = cyc < 0 ? -1 : (cyc % 1) * 2.3, seen = cyc >= 1 ? 1.1 : t / 2, hot = ST[i][1].slice(1);
      // the part cut through: a void inside, and a far face eaten by corrosion
      const cor = (u) => { const d = abs(u - 0.81) / 0.17; return d < 1 ? 1 - 0.34 * min(1, (1 - d) * 2.4) + 0.025 * sin(u * 150) : 1; }, back = []; for (let k = 0; k <= 80; k++) back.push([X(1 - k / 80), Y(cor(1 - k / 80))]);
      poly(g, [[X(0), y0], [X(1), y0], ...back], metal, C.ink, 1.6); line(g, back.slice(3, 29), C.accent, 3 * z); el(X(0.5), Y(0.5), 17 * z, 4 * z, C.ink, 1.4, C.bg);
      // the probe, and what is between it and the metal
      const pb = y0 - gap; if (wet) { const w = 22 * z * wet; g.fillStyle = alpha(C.ctrl, 0.85); g.fillRect(x - w, pb, 2 * w, gap); } line(g, [[x, 0], [x, pb - 24 * z]], C.muted, 2.4 * z); box(g, x - 19 * z, pb - 26 * z, 38 * z, 26 * z, 5, mix(C.panel, C.ink, 0.35), C.ink, 1.4); g.fillStyle = C.accent; g.fillRect(x - 14 * z, pb - 6 * z, 28 * z, 5 * z);
      // the sound: a short train of fronts going down, and the echoes coming back
      const wave = (v, up, a, c) => { for (let k = 0; k < 3; k++) { const vv = v + (up ? 1 : -1) * k * 0.035; if (vv < 0 || vv > 1) continue; const r = (15 + 8 * vv) * z, L = []; for (let n = -6; n <= 6; n++) L.push([x + r * n / 6, Y(vv) - (up ? -1 : 1) * 5 * z * (n / 6) ** 2]); line(g, L, alpha(c, a * (1 - k * 0.28)), 2.6 * z); } };
      if (p > 0.585 && t > 0) { const d1 = hot[0][0], dn = hot[hot.length - 1][0]; if (t < dn) wave(t, 0, t > d1 ? 0.4 : 1, C.sys); hot.forEach(([d, a]) => { if (t > d && t < 2 * d) wave(2 * d - t, 1, 0.3 + a * 0.7, C.accent); }); }
      // the screen, turned so that its scale runs beside the depth
      const s0 = W * 0.67, sw = W * 0.3, bx = s0 + sw * 0.16; box(g, s0, Y(-0.09), sw, D * 1.18, 6, C.bg, C.muted, 1.6); const tr = []; for (let v = -0.05; v <= min(1.05, seen); v += 0.004) tr.push([bx + sw * 0.74 * E.reduce((s, [d, a]) => s + a * exp(-(((v - d) / 0.012) ** 2)), 0), Y(v)]); if (tr.length > 1) line(g, tr, C.hyd, 2.2 * z);
      g.setLineDash([3, 4]); E.forEach(([d]) => { if (seen > d) line(g, [[d && d < 1 ? x + 18 * z : X(1), Y(d)], [bx, Y(d)]], alpha(C.ink, 0.55), 1.2); }); g.setLineDash([]);
      T.keep([x - 19 * z, pb - 26 * z, 38 * z, 26 * z]);
      if (nm(0.525, 0.565)) T("هواء", x + 19 * z, pb - 6 * z, { at: "r", d: 6, c: C.caution }); if (nm(0.58, 0.68)) T("وسط رابط", x + 22 * z, pb - 8 * z, { at: "r", d: 6, c: C.ctrl });
      if (nm(0.61, 0.84)) T("الوجه الخلفي", X(0.3), Y(1), { at: "b", d: 5, c: C.ink }); if (m2 === 1 && !m3) { T("فراغ", X(0.5), Y(0.5), { at: "b", d: 8 * z, c: C.accent }); T("الوجه الأمامي", X(0.62), y0, { at: "tr", d: 8 * z, c: C.ink }); }
      if (m3 === 1) { T("تآكل", X(0.81), Y(0.7), { at: "b", d: 6 * z, c: C.accent }); if (seen > 0.7) { const a = s0 - 7 * z; line(g, [[a, y0], [a, Y(0.66)]], C.accent, 3 * z); T("السماكة الباقية", s0 + sw / 2, Y(-0.09), { at: "t", d: 5, c: C.accent, mw: sw * 1.1 }); } }
    });
  },
};
