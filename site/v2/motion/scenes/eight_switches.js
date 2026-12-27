// E274: eight switches in a row, each worth twice its right-hand neighbour (GEN Figures 3-34 and 3-35, the book's own number 10110011 = 179). Every length in the bar is true to scale: 128 is half of it, 64 a quarter.
// First the switches that are on lay their lengths end to end; then the length 179 is filled from the largest value down, and a piece that sticks out goes back; last the same eight states run along a noisy wire, one under each switch.
import { seg, lerp, alpha, mix, z1, tags, line, box, rocker, label, fade } from "../draw.js";
const V = [128, 64, 32, 16, 8, 4, 2, 1], B = [1, 0, 1, 1, 0, 0, 1, 1], ON = [0.07, 0, 0.12, 0.17, 0, 0, 0.22, 0.27], T0 = 0.42, TD = 0.045;
export default {
  id: "eight_switches", kind: "diagram", dur: 24,
  labels: { "المجموع": "Total", "الباقي": "Left", "أكبر من الباقي": "Too large", "تشويش": "Noise" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), m = W * 0.045, cw = (W - 2 * m) / 8, X = (i) => m + (i + 0.5) * cw, k = (W - 2 * m) / 255, yv = H * 0.075, ys = H * 0.225, hs = H * 0.2, yd = H * 0.4, yb = H * 0.5, hb = H * 0.13, yn = H * 0.86;
    const back = p > 0.4, wire = seg(p, 0.82, 0.86), clear = seg(p, 0.375, 0.41), G = C.hyd, F = Math.max(1, z), t = (i) => T0 + i * TD, scan = seg(p, 0.87, 0.97);
    const fitOf = (i) => back ? (B[i] ? seg(p, t(i) + 0.022, t(i) + 0.034) : 0) : B[i] ? seg(p, ON[i], ON[i] + 0.045) * (1 - clear) : 0;
    let placed = 0, sum = 0; V.forEach((v, i) => { const on = fitOf(i); if (on > 0.6) sum += v; });
    // the bar: a groove with the marks of its halves; the length to fill
    fade(g, 1 - wire, () => {
      box(g, m, yb, W - 2 * m, hb, 4, mix(C.bg, C.panel, 0.8), C.muted, 1.3); for (const v of [64, 128, 192]) line(g, [[m + v * k, yb + hb], [m + v * k, yb + hb + 6]], C.muted, 1.4);
      if (p > 0.32) { const a = seg(p, 0.33, 0.36); box(g, m, yb - 3, 179 * k, hb + 6, 5, alpha(C.accent, 0.1 * a), alpha(C.accent, a), 2.4); }
      V.forEach((v, i) => {
        const q = fitOf(i), w = Math.max(2, v * k), x0 = m + placed * k, piece = (x, y, c, a, h = hb - 6) => { box(g, x, y, w - (w > 5 ? 1.5 : 0), h, Math.min(3, w / 3), alpha(c, a), c, w > 5 ? 1.3 : 0.8); if (w > 30) label(g, String(v), x + w / 2, y + h / 2, { s: 13 * F, w: 700, mono: true, c: C.ink }); };
        if (!back && q > 0.01) { piece(lerp(X(i) - w / 2, x0, q), lerp(yd, yb + 3, q), G, 0.45); placed += v; return; }
        if (!back) return; const s = seg(p, t(i), t(i) + 0.016), gone = B[i] ? 0 : seg(p, t(i) + 0.03, t(i) + TD); if (s < 0.01) return;
        if (B[i]) { piece(x0, lerp(yb + hb + 14 * z, yb + 3, seg(p, t(i) + 0.014, t(i) + 0.026)), G, 0.45 * s); placed += v; } else if (gone < 0.98) { const y = yb + hb + 10 * z; fade(g, s * (1 - gone), () => { piece(x0, y, C.power, 0.3, hb * 0.62); line(g, [[m + 179 * k, yb - 5], [m + 179 * k, y + hb * 0.62 + 4]], C.power, 2.6); }); }
      });
    });
    // the same states on the wire: voltage under a 1, none under a 0, both with noise
    fade(g, wire, () => { const hi = yb, lo = yb + hb * 1.2, mid = (hi + lo) / 2, pt = [], amp = (lo - hi) * 0.15; line(g, [[m, mid], [W - m, mid]], C.accent, 1.8, { dash: [6, 5] });
      for (let x = 0; x <= W - 2 * m; x += 1.6) { const j = Math.min(7, x / cw | 0), u = x / cw - j, prev = j ? B[j - 1] : 0, f = lerp(prev, B[j], seg(u, 0, 0.09)), n = Math.sin(x * 0.9 + p * 260) * 0.5 + Math.sin(x * 0.37 - p * 190) * 0.6 + Math.sin(x * 1.9 + p * 90) * 0.35; pt.push([m + x, lerp(lo, hi, f) + n * amp * 0.75]); } line(g, pt, C.sys, 2.2 * F);
      for (let i = 0; i <= 8; i++) line(g, [[m + i * cw, hi - 6], [m + i * cw, lo + 6]], alpha(C.muted, 0.45), 1); const sx = m + scan * (W - 2 * m); if (scan > 0 && scan < 1) line(g, [[sx, hi - 9], [sx, lo + 9]], C.ink, 2.2);
      V.forEach((v, i) => { if (scan * 8 > i + 0.6) label(g, String(B[i]), X(i), lo + 17 * F, { s: 15 * F, w: 700, mono: true, c: B[i] ? G : C.muted }); });
    });
    // the switches with their values and their lamps
    V.forEach((v, i) => { const on = fitOf(i), x = X(i), now = back && p < 0.79 && p >= t(i) && p < t(i) + TD; if (now) box(g, x - cw * 0.46, yv - 12 * F, cw * 0.92, yd - yv + 25 * F, 6, alpha(C.accent, 0.14), C.accent, 1.5); label(g, String(v), x, yv, { s: Math.min(15 * F, cw * 0.42), w: 700, mono: true, c: on > 0.5 ? C.ink : C.muted }); rocker(g, x, ys, hs, on, C, G); label(g, on > 0.5 ? "1" : "0", x, yd, { s: 21 * F, w: 700, mono: true, c: on > 0.5 ? G : C.muted }); });
    // the number
    let n = back ? 179 - sum : sum; if (wire > 0.5) { n = 0; V.forEach((v, i) => { if (scan * 8 > i + 0.6) n += v * B[i]; }); } const sw = 92 * z, sh = 42 * z; box(g, W / 2 - sw / 2, yn - sh / 2, sw, sh, 6, C.bg, back && wire < 0.5 ? C.accent : C.ink, 2); label(g, String(n), W / 2, yn, { s: 26 * z, w: 700, mono: true, c: back && wire < 0.5 ? C.accent : C.ink });
    T.keep([W / 2 - sw / 2, yn - sh / 2, sw, sh]); T(back && wire < 0.5 ? "الباقي" : "المجموع", W / 2 - sw / 2, yn, { at: "l", d: 8 });
    const bad = back && V.findIndex((v, i) => !B[i] && p > t(i) + 0.008 && p < t(i) + 0.036); if (back && bad >= 0) T("أكبر من الباقي", W / 2 + sw / 2, yn, { at: "r", d: 8, c: C.power }); if (wire > 0.5) T("تشويش", W / 2 + sw / 2, yn, { at: "r", d: 8, c: C.sys });
  },
};
