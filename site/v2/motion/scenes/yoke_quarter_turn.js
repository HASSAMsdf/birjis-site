// E217: a magnetic yoke on a welded steel tube, seen twice: the surface as the eye sees it, and the tube's wall cut along it below. With the feet along the tube the field crosses the crack at the
// edge of the weld, part of it leaks out, two poles gather the particles into a sharp line. A quarter turn and the field runs with the crack: nothing. A flaw a little under the surface shows
// fainter, a deep one not at all. Then the field reverses and fades until the needle rests (FAA-H-8083-30B, ch. 10; AC 43.13-1B, ch. 5). The wall is drawn much thicker than it is.
import { cl, seg, lerp, alpha, mix, z1, tags, line, arrow, disc, box, poly, curve, dial, PI2 } from "../draw.js";
const { sin, cos, min, max, abs } = Math, rnd = (i) => { const v = sin(i * 127.1 + 3.7) * 43758.5; return v - Math.floor(v); }, XF = [0.7, 0.44, 0.2], D = [[0, 0.36], [0.1, 0.36], [0.54, 0.3]];   // three flaws: place, top and height in the wall
const N = 8, t0 = (i) => 0.07 + i * 0.12, up = D.map(([d, h]) => Math.ceil((d + 0.6 * h - 0.07) / 0.12));
// where line i passes flaw k: crowded over it or under it. Over the surface (under 0) it leaks
const pass = (k, i) => (i < up[k] ? min(t0(i), D[k][0] - 0.055 * (up[k] - i - 0.3) * (k ? 1 : 2)) : max(t0(i), D[k][0] + D[k][1] + 0.055 * (i - up[k]) + 0.07));
export default {
  id: "yoke_quarter_turn", kind: "diagram", dur: 26,
  labels: { "ما تراه العين": "What the eye sees", "مقطع في الجدار": "Cut through the wall", "اللحام": "Weld", "شق": "Crack", "النير المغناطيسي": "Magnetic yoke", "خطوط المجال": "Field lines", "تسرب المجال": "Flux leakage", "جسيمات حديدية": "Iron particles", "لا إشارة": "No indication", "إشارة حادة": "Sharp", "إشارة خافتة": "Faint", "المجال يوازي الشق": "Field runs with the crack", "مؤشر المجال": "Field indicator" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), X = (u) => u * W, nm = (a, b) => p > a && p < b, off = seg(p, 0.83, 0.86), yk = seg(p, 0.14, 0.2) * (1 - off), turn = seg(p, 0.5, 0.57) * (1 - seg(p, 0.66, 0.71)), dem = seg(p, 0.87, 0.98), wv = cos(dem * 22) * (1 - dem), two = seg(p, 0.69, 0.74);
    const along = 1 - seg(turn, 0.1, 0.4), pull = p < 0.86 ? yk * along : abs(wv) * 0.8, dust = seg(p, 0.33, 0.37) * (1 - off), hit = p < 0.5 ? seg(p, 0.38, 0.45) : p < 0.62 ? 1 - seg(turn, 0.1, 0.5) : seg(p, 0.71, 0.77), gain = [hit, hit * two];
    const st = mix(C.panel, C.struct, 0.72), cy = H * 0.225, r = min(H * 0.125, W * 0.13), y0 = H * 0.6, th = H * 0.34, xa = X(XF[0]), xw = xa + 6 * z, bw = 30 * z, hm = H * 0.455, foot = mix(C.panel, C.ctrl, 0.75), bead = mix(st, C.accent, 0.2);
    // above: the welded tubes, the bead, the crack (hardly to be seen)
    const bx = xw + bw * 0.6; poly(g, [[bx - r * 0.5, cy], [bx + r * 0.8, cy], [bx + r * 0.8 + hm - cy, hm], [bx - r * 0.5 + hm - cy, hm]], mix(st, C.bg, 0.25), C.muted, 1.2);
    const gr = g.createLinearGradient(0, cy - r, 0, cy + r); [[0, C.bg], [0.32, C.ink], [1, C.bg]].forEach(([k, c]) => gr.addColorStop(k, mix(st, c, 0.42))); g.fillStyle = gr; g.fillRect(0, cy - r, W, 2 * r);
    for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(xw + bw / 2, cy + (i / 4 - 1) * 0.95 * r, bw * 0.56, r * 0.16, -0.12, 0, PI2); g.fillStyle = bead; g.fill(); g.strokeStyle = alpha(C.bg, 0.6); g.stroke(); }
    line(g, [[xa, cy - r * 0.6], [xa + 2 * z, cy], [xa, cy + r * 0.6]], alpha(C.bg, 0.5), 1);
    // the particles: loose, or drawn to a flaw (every fifth to the shallow one)
    for (let i = 0; i < 260 * dust; i++) { const k = i % 5 < 2 ? 0 : i % 5 === 2 ? 1 : 2, h = gain[k] || 0, v = (rnd(i + 300) - 0.5) * 1.8; if (k > 1 && i % 3 && hit > 0.5) continue; disc(g, lerp(X(0.09 + rnd(i) * 0.58), X(XF[k]) + (rnd(i + 90) - 0.5) * (k ? 26 : 5) * z, h), cy + v * r * lerp(1, 0.7, h), 1.7 * z, h > 0.5 ? alpha(C.accent, k ? 0.75 : 1) : alpha(C.ink, 0.5));
      if (i < 40 && k < 2 && gain[k] > 0.1) { const u = 2 * rnd(i + 40) - 1; disc(g, X(XF[k]) + u * (k ? 24 : 9) * z, y0 - 1.5 - rnd(i + 70) * (k ? 5 : 15) * z * (1 - u * u), 1.8 * z, alpha(C.accent, gain[k])); } }
    // below: the wall cut along the tube, the bead on it, the flaws
    g.fillStyle = mix(st, C.bg, 0.28); g.fillRect(0, y0, W, th); for (const y of [hm, y0, y0 + th]) line(g, [[0, y], [W, y]], y === hm ? C.line : C.muted, 1.5); poly(g, curve([[xw - 2, y0], [xw + bw * 0.7, y0 - 12 * z], [xw + bw * 1.4, y0]]), bead, C.muted, 1.2);
    D.forEach(([d, h], k) => line(g, [0, 0.4, 0.7, 1].map((v, j) => [X(XF[k]) + (j % 2 ? 1.6 : -1) * z, y0 + th * (d + h * v)]), alpha(C.bg, k ? two : 1), 4.5 * z));
    // the field along the tube, moved aside by the flaws; or across it: it comes straight at us, so its lines are points
    const xl = X(0.07), xr = X(0.93), dir = wv < 0 ? -1 : 1, Y = (i, x) => { let t = t0(i); for (let k = 0; k < (two > 0.02 ? 3 : 1); k++) t += (k ? two : 1) * (pass(k, i) - t0(i)) * Math.exp(-(((x - X(XF[k])) / (0.05 * W + 6)) ** 2)); return lerp(y0, y0 + t * th, sin(cl(min(x - xl, xr - x) / ((12 + i * 4) * z), 0, 1) * 1.57)); };
    for (let i = 0; i < N; i++) { if (pull > 0.02) { line(g, Array.from({ length: 91 }, (_, k) => { const x = lerp(xl, xr, k / 90); return [x, Y(i, x)]; }), alpha(C.sys, pull), 1.7 * z); const x = X(0.32), d = dir * 6 * z; if (i % 2) arrow(g, x - d, Y(i, x - d), x + d, Y(i, x + d), alpha(C.sys, pull), 1.7 * z, 8 * z); }
      const ac = yk * seg(turn, 0.6, 0.95); if (ac > 0.02) for (let k = i % 2; k < 34; k += 2) { const x = X(0.03 + k * 0.029); if (abs(x - xa) > 6 * z || i > 2) for (const q of [3.4, 0.9]) disc(g, x, y0 + t0(i) * th, q * z, null, alpha(C.sys, ac), 1.4 * z); } }
    // the yoke: from above two feet and the arch between them, leaning away; in the cut its feet, standing on the wall
    if (yk > 0.02) { g.save(); g.globalAlpha = yk; const an = turn * 1.571, c = lerp(W / 2, xa, turn), u = min(1, turn * 2), a = lerp(W * 0.43, r + 13 * z, u), b = lerp(cy - 10 * z, min(r + 60 * z, W - xa - 14 * z), u), R = (x, y) => [c + x * cos(an) - y * sin(an), cy + x * sin(an) + y * cos(an)];
      line(g, curve([R(-a, 0), R(-a * 0.93, -b * 0.7), R(-a * 0.6, -b), R(a * 0.6, -b), R(a * 0.93, -b * 0.7), R(a, 0)]), alpha(C.ctrl, 0.42), 14 * z);
      for (const s of [-1, 1]) { const [x, y] = R(s * a, 0); box(g, x - 10 * z, y - 10 * z, 20 * z, 20 * z, 3, foot, C.ink, 1.4); if (along > 0.9) { box(g, X(0.5 + s * 0.43) - 11 * z, y0 - 28 * z, 22 * z, 28 * z, 2, foot, C.ink, 1.4); T(s < 0 ? "N" : "S", X(0.5 + s * 0.43), y0 - 14 * z, { raw: true, at: "c", bg: null }); } }
      g.restore(); if (nm(0.19, 0.32)) T("النير المغناطيسي", X(0.4), cy - b + 7 * z, { at: "b", d: 3, c: C.ctrl }); }
    // the names
    const mid = [X(0.3), y0 + th * 0.62, { at: "c", c: C.sys }], under = (t, u, c) => T(t, X(u), cy + r, { at: "b", d: 6, c }); if (p < 0.32) T("ما تراه العين", 8, hm - 16 * z, { at: "r", d: 0, c: C.muted }); if (p < 0.14) T("مقطع في الجدار", 8, hm + 17 * z, { at: "r", d: 0, c: C.muted });
    if (p < 0.14) { T("اللحام", xw + bw / 2, cy - r, { at: "t", d: 6 }); T("شق", xa, y0 + th * 0.2, { at: "l", d: 9 * z, c: C.accent }); }
    if (nm(0.2, 0.49)) { for (const [t, at] of [["N", "l"], ["S", "r"]]) T(t, xa, y0 - 8 * z, { raw: true, at, d: 12 * z, c: C.sys }); if (p < 0.32) { T("تسرب المجال", xa, y0 - 22 * z, { at: "t", d: 6, c: C.sys }); T("خطوط المجال", ...mid); } }
    if (nm(0.39, 0.49)) under("جسيمات حديدية", 0.3, C.ink); if (nm(0.4, 0.49) || nm(0.775, 0.83)) under("إشارة حادة", XF[0], C.accent); if (nm(0.58, 0.655)) { under("لا إشارة", 0.55, C.ink); T("المجال يوازي الشق", ...mid); } if (nm(0.775, 0.83)) { under("إشارة خافتة", XF[1], C.accent); under("لا إشارة", XF[2], C.muted); }
    // the field indicator, while the field reverses and fades
    if (off > 0.02) { const R = min(H * 0.11, 46 * z), x = X(0.4); g.save(); g.globalAlpha = off; dial(g, x, cy, R, 0.5 + wv * 0.4, C, { arcs: [[0.44, 0.56, C.hyd]], c: dem > 0.97 ? C.hyd : C.accent }); for (let k = 0; k < min(7, dem * 7); k++) { const a = (k % 2 ? -1 : 1) * (1 - k / 7) * 1.9; line(g, [0.25, 0.7].map((q) => [x + sin(a) * R * q, cy - cos(a) * R * q]), alpha(C.accent, 0.45), 2 * z); } g.restore(); if (off > 0.8) T("مؤشر المجال", x - R, cy, { at: "l", d: 6 }); }
  },
};
