// E118: three blades are tried in the side clearance above a piston ring (drawn 4 steps wide): 3 is loose, 5 stops at the edge, 4 drags. Then a split ball expands in a narrow hole, comes out unchanged and is measured by a micrometer.
import { seg, segLin, lerp, alpha, mix, z1, tags, label, line, box, poly, disc, rr, fade, PI2 } from "../draw.js";
export default {
  id: "feeler_gap", kind: "diagram", dur: 26,
  labels: { "المكبس": "Piston", "الحلقة": "Ring", "رخوة": "Loose", "لا تدخل": "Does not enter", "احتكاك خفيف": "Light drag", "كرة مشقوقة": "Split ball", "ميكرومتر": "Micrometer" },
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), hole = p > 0.545, xo = W * 0.52, cy = H * 0.44, u = Math.min(H * 0.02, W * 0.02), steel = mix(C.panel, C.ink, 0.3), cut = mix(C.panel, C.struct, 0.42), big = Math.min(48, 38 * z);
    // a cut piece of metal with hatching
    const metal = (pts, c = cut, edge = C.ink) => { g.save(); poly(g, pts, c, null); g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.clip(); for (let x = -H; x < W; x += 13) line(g, [[x, H], [x + H, 0]], alpha(C.ink, 0.09), 1.4); g.restore(); poly(g, pts, null, edge, 2); };
    if (!hole) fade(g, 1 - seg(p, 0.525, 0.545), () => {
      const gap = 4 * u, rh = 8 * u, dep = (W - xo) * 0.62, top = cy - gap / 2, bot = cy + gap / 2;
      metal([[xo, H * 0.07], [W + 4, H * 0.07], [W + 4, H * 0.93], [xo, H * 0.93], [xo, bot + rh], [xo + dep, bot + rh], [xo + dep, top], [xo, top]]); box(g, xo - 1.5 * u, bot, dep * 0.86, rh, 2, mix(C.panel, C.hyd, 0.45), C.hyd, 2);
      T("المكبس", xo + (W - xo) / 2, H * 0.17, { at: "c", w: 700, bg: null }); T("الحلقة", xo + dep * 0.4, bot + rh / 2, { at: "c", w: 700, bg: null });
      // [blade, in from, home, out from, out]
      const say = (n, w, k, c) => fade(g, k, () => { label(g, String(n), W * 0.25, H * 0.71, { s: big, w: 700, mono: true, c }); label(g, env.t(w), W * 0.25, H * 0.71 + big * 0.85, { s: T.fs + 1, w: 700, c, mw: W * 0.44 }); });
      for (const [n, a, b, c, d] of [[3, 0, 0.06, 0.155, 0.19], [5, 0.185, 0.235, 0.33, 0.36], [4, 0.355, 0.46, 0.6, 0.7]]) { if (p < a - 0.001 || p > d) continue;
        const t = n * u, stop = n === 5 ? xo - 1.5 * u - 2 : xo + dep * 0.78, off = n === 5 ? xo : xo, tip = lerp(off - W * 0.62, stop, seg(p, a - (n === 3 ? 0.03 : 0), b)) - W * 0.7 * seg(p, c, d), wig = n === 3 ? Math.sin(segLin(p, 0.07, 0.125) * PI2 * 2.5) * (gap - t) / 2 : 0, y = (n === 5 ? cy : n === 3 ? bot - t / 2 - (gap - t) / 2 + wig + (p > 0.125 ? (gap - t) / 2 : 0) : cy), L = W * 0.3, h0 = tip - L;
        const inn = n !== 5 && tip > xo, on = n === 4 && p > 0.45; if (inn && n === 3 && p > 0.06) { g.fillStyle = alpha(C.accent, 0.28); g.fillRect(xo, top, stop - xo, gap); }
        for (const [q, r] of [[1.1, 0.75], [1.6, 0.8], [-1.35, 0.8]]) { g.save(); g.translate(h0 - 8, y); g.rotate(-q); box(g, -4, -u * 0.8, W * 0.17 * r, u * 1.6, 1, mix(C.panel, C.ink, 0.2), C.muted, 1); g.restore(); }
        box(g, h0 - 10, y - t / 2, L + 10, t, 1.5, on ? mix(C.panel, C.accent, 0.62) : mix(C.panel, C.ink, 0.62), on ? C.accent : C.ink, 1.4); box(g, h0 - W * 0.155, y - 4.4 * u, W * 0.155, 8.8 * u, 5, mix(C.bg, C.struct, 0.5), C.ink, 1.6); disc(g, h0 - 8, y, 1.4 * u, C.muted, C.ink, 1.2);
        if (n === 5 && p > 0.235) for (const s of [-1, 1]) line(g, [[stop + 3, cy + s * (gap / 2 + 1)], [stop - 9, cy + s * (gap / 2 + 1)]], C.caution, 3); if (on) for (let i = 0; i < 9; i++) { const x = lerp(xo + 3, stop - 5, i / 8) + ((p * 260) % 5); if (x < stop) for (const s of [-1, 1]) line(g, [[x, cy + s * gap / 2], [x - 4, cy + s * (gap / 2 - 3.5)]], C.bg, 1.6); } }
      say(3, "رخوة", seg(p, 0.09, 0.12) * (1 - seg(p, 0.16, 0.18)), C.ink); say(5, "لا تدخل", seg(p, 0.24, 0.27) * (1 - seg(p, 0.335, 0.355)), C.caution); say(4, "احتكاك خفيف", seg(p, 0.46, 0.49), C.accent); });
    if (hole) fade(g, seg(p, 0.545, 0.565), () => {
      const cy = H * 0.5, D = Math.min(H * 0.26, W * 0.2), y1 = cy - D / 2, y2 = cy + D / 2, open = seg(p, 0.65, 0.72), out = seg(p, 0.785, 0.85), grip = seg(p, 0.87, 0.92), bx = lerp(lerp(xo - W * 0.3, xo + (W - xo) * 0.5, seg(p, 0.565, 0.63)), W * 0.335, out), rb = D * 0.38, s = (D / 2 - rb) * open, L = W * 0.19;
      metal([[xo, y1 - D * 1.2], [W + 4, y1 - D * 1.2], [W + 4, y1], [xo, y1]]); metal([[xo, y2], [W + 4, y2], [W + 4, y2 + D * 1.2], [xo, y2 + D * 1.2]]);
      // the gauge: split ball, two springy legs, sleeve, turning knob
      for (const k of [-1, 1]) { poly(g, [[bx - rb * 0.5, cy + k * s], [bx - L * 0.86, cy + k * 1], [bx - L * 0.86, cy + k * D * 0.14], [bx - rb * 0.5, cy + k * (s + D * 0.17)]], steel, C.ink, 1.3); g.beginPath(); g.arc(bx, cy + k * s, rb, k > 0 ? 0 : Math.PI, k > 0 ? Math.PI : PI2); g.closePath(); g.fillStyle = mix(C.panel, C.accent, 0.5); g.fill(); g.strokeStyle = C.accent; g.lineWidth = 2; g.stroke(); }
      const kx = bx - L * 0.86 - W * 0.08; box(g, kx, cy - D * 0.19, W * 0.085, D * 0.38, 2, steel, C.ink, 1.5); rr(g, kx - W * 0.075, cy - D * 0.27, W * 0.08, D * 0.54, 3); g.fillStyle = mix(C.bg, C.struct, 0.55); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 1.5; g.stroke(); for (let i = 0; i < 10; i++) { const a = i / 10 * PI2 + open * 7; if (Math.cos(a) > 0) line(g, [[kx - W * 0.07, cy + Math.sin(a) * D * 0.25], [kx, cy + Math.sin(a) * D * 0.25]], C.muted, 1.5); }
      if (open > 0.97 && out < 0.02) for (const k of [-1, 1]) line(g, [[bx - rb * 0.5, cy + k * D / 2], [bx + rb * 0.5, cy + k * D / 2]], C.accent, 5);
      if (p < 0.77) T("كرة مشقوقة", bx, y2 + D * 0.48, { at: "c", w: 700, c: C.accent, bg: null });
      // the micrometer closes on the ball: its faces stand level with the walls of the hole
      if (p > 0.85) fade(g, seg(p, 0.85, 0.87), () => { const f = D * 0.17, gx = bx + D * 0.55, y0 = lerp(y1 - D * 0.35, y1, grip); g.beginPath(); g.moveTo(bx - f * 0.6, y2 + f * 2); g.lineTo(gx - f, y2 + f * 2); g.quadraticCurveTo(gx + f, y2 + f * 2, gx + f, cy); g.quadraticCurveTo(gx + f, y1 - f * 2.2, gx - f, y1 - f * 2.2); g.lineTo(bx - f * 0.6, y1 - f * 2.2); g.strokeStyle = C.ink; g.lineWidth = f * 1.7; g.lineCap = "butt"; g.stroke(); g.strokeStyle = steel; g.lineWidth = f * 1.7 - 2.6; g.stroke();
        box(g, bx - f * 0.8, y2, f * 1.6, f * 1.3, 1, C.ink); box(g, bx - f * 0.8, y1 - f * 3.2 - (y1 - y0) * 0, f * 1.6, y0 - y1 + f * 3.2, 1, C.ink); box(g, bx - f * 1.2, y1 - f * 5.2, f * 2.4, f * 2.3, 2, steel, C.ink, 1.3); box(g, bx - f * 1.6, y0 - f * 7.6 + (y1 - y0) * 0, f * 3.2, f * 3.4, 3, mix(C.panel, C.ink, 0.17), C.accent, 1.8);
        if (grip > 0.98) { for (const y of [y1, y2]) line(g, [[bx + f, y], [W - 6, y]], C.accent, 2, { dash: [6, 5] }); const X = xo + (W - xo) * 0.5; line(g, [[X, y1 + 3], [X, y2 - 3]], C.accent, 3); for (const [a, b] of [[y1 + 2, 7], [y2 - 2, -7]]) line(g, [[X - 5, a + b], [X, a], [X + 5, a + b]], C.accent, 3); }
        T("ميكرومتر", bx, y2 + f * 2 + T.fs * 1.7, { at: "c", w: 700, bg: null }); }); });
  },
};
