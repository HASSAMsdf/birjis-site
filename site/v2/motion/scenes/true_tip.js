// E244: one crack in a skin, twice (FAA-H-8083-31B, ch. 4, p. 4-89 to 4-96; AC 43.13-1B, p. 4-40). Drilled where the eye loses it, the crack runs on past the hole as the load repeats. Drilled at the real end that
// the penetrant draws, it stops, but its edges still part at each pull. Only the riveted patch carries the pull across. The gap is drawn wider than life; the glass shows the tip.
import { seg, segLin, lerp, alpha, mix, z1, tags, line, arrow, disc, box, poly, fade, lens, PI2 } from "../draw.js";
const { sin, cos, sqrt, max, min } = Math, YB = 2.7, EYE = -0.5, TIP = -1.9, FAR = -3.4, CX = (y) => -1.75 + 0.2 * sin(y * 2.1 + 0.4) + 0.08 * sin(y * 6);
const PULL = [[0.03, 0.13, 3], [0.23, 0.33, 4], [0.55, 0.68, 4], [0.87, 0.97, 4]], pull = (p) => { for (const [a, b, n] of PULL) if (p > a && p < b) return 0.5 - 0.5 * cos((p - a) / (b - a) * n * PI2); return 0; };
export default {
  id: "true_tip", kind: "diagram", dur: 30,
  labels: { "شق": "Crack", "تفقده العين": "Eye loses it", "ثقب مبكر": "Drilled too soon", "الشق يكمل": "Runs on", "الطرف الحقيقي": "The real end", "يقف هنا": "It stops here", "الحافتان تتباعدان": "Edges part", "الرقعة": "Patch", "لا تتباعدان": "They stay together", "الحمل": "Load" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), u = min(W / 11, H / 9.4), X = (x) => W / 2 + x * u, Y = (y) => H / 2 + y * u, P = (x, y) => [X(x), Y(y)], two = p > 0.365, skin = mix(C.panel, C.struct, 0.5), dark = mix(C.panel, C.ink, 0.62);
    const f = pull(p), pt = seg(p, 0.71, 0.77), rv = segLin(p, 0.77, 0.86), h0 = two ? 0 : seg(p, 0.19, 0.21), h1 = two ? seg(p, 0.475, 0.493) : 0, grow = two ? 0 : segLin(p, 0.24, 0.33), top = two ? TIP : lerp(TIP, FAR, grow), see = two ? lerp(EYE, TIP, h1) : lerp(EYE, top, seg(p, 0.23, 0.26)), open = 0.045 + 0.17 * f * (1 - (rv >= 1 ? 1 : 0));
    // the skin with its crack: drawn once on the stage and once more, larger, in the glass
    const pic = () => {
      g.fillStyle = skin; g.fillRect(-W, -H, 3 * W, 3 * H); for (const y of [-4.05, 4.05]) { g.fillStyle = alpha(C.ink, 0.06); g.fillRect(-W, Y(y - 0.42), 3 * W, 0.84 * u); for (let x = -8.5; x < 9; x += 1.15) disc(g, X(x), Y(y), 0.17 * u, dark, alpha(C.bg, 0.6), 1); }
      const dye = two ? seg(p, 0.4, 0.43) * (1 - seg(p, 0.5, 0.53)) : 0; fade(g, dye * 0.9, () => box(g, X(-3), Y(-2.95), 2.5 * u, 6.5 * u, 0.3 * u, mix(C.bg, C.ink, 0.85)));
      // where the pull crowds: at the sharp tip, or spread round a hole
      const hot = (y, r, c, a) => { for (const k of [1, 0.66, 0.36]) disc(g, X(CX(y)), Y(y), r * u * k, alpha(c, a * (0.25 + 0.75 * f) * 0.26)); }; if (rv < 1 && p > 0.17) for (const y of [top, YB]) (two && h1 > 0.5) || (y === YB && h0 > 0.5) ? hot(y, 0.8, C.accent, 0.8) : hot(y, 0.72, C.power, 1);
      const L = [], Q = [], mid = (see + YB) / 2, hf = (YB - see) / 2; for (let i = 0; i <= 40; i++) { const y = lerp(see, YB, i / 40), w = open * sqrt(max(0, 1 - ((y - mid) / hf) ** 2)); L.push(P(CX(y) - w, y)); Q.push(P(CX(y) + w, y)); } poly(g, [...L, ...Q.reverse()], C.bg);
      const cut = (a, b, c, w) => { const q = []; for (let i = 0; i <= 24; i++) { const y = lerp(a, b, i / 24); q.push(P(CX(y), y)); } line(g, q, c, w); }; cut(see, YB, C.bg, 1.7); if (see > top) cut(top, see, alpha(C.bg, 0.8), 0.8);
      if (dye > 0) cut(YB, lerp(YB, TIP, seg(p, 0.42, 0.46)), alpha(C.power, dye), 3.2);
      for (const [y, a] of two ? [[TIP, h1], [YB, h1]] : [[EYE, h0], [YB, h0]]) disc(g, X(CX(y)), Y(y), 0.24 * u * a, C.bg, a > 0.1 ? C.ink : null, 1.4);
      fade(g, pt, () => { box(g, X(-4.05) - (1 - pt) * 60 * z, Y(-2.95), 4.6 * u, 6.7 * u, 0.5 * u, alpha(C.sys, 0.42), C.sys, 2); let i = 0; for (const [x, y] of [-3.6, -3.05, -0.5, 0.05].flatMap((x) => [-2.4, -1.45, -0.5, 0.45, 1.4, 2.35, 3.2].map((v) => [x, v]))) if (rv * 28 >= ++i) disc(g, X(x), Y(y), 0.16 * u, C.accent, C.bg, 1); });
    };
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); pic(); g.restore();
    // the pull at the two sides, longer when it is stronger
    for (const s of [-1, 1]) { const x = W * (s < 0 ? 0.065 : 0.935), l = (0.3 + 0.85 * f) * u; for (const y of [2, 3]) arrow(g, x - s * l * 0.5, Y(y), x + s * l * 0.5, Y(y), C.accent, 3 * z, 9 * z); } T("الحمل", 0.93 * W, Y(2.5), { at: "l", d: 0.9 * u, c: C.accent });
    // the drill: in and out
    const bit = (y, a, b, v = 1) => { const k = seg(p, a, a + 0.02) - seg(p, b, b + 0.02); if (k < 0.02) return; const [x0, y0] = P(CX(y), y), d = (1 - k) * 2.2 * u, q = (t, n) => [x0 - (t * 0.8 + n * 0.6 * v) * u - d * 0.8, y0 - (t * 0.6 * v - n * 0.8) * u - d * 0.6 * v]; fade(g, k, () => { poly(g, [q(0, 0), q(0.25, 0.2), q(2, 0.2), q(2, -0.2), q(0.25, -0.2)], mix(C.panel, C.ink, 0.8), C.bg, 1); for (let i = 0; i < 5; i++) { const t = 0.35 + (i + (p * 90) % 1) * 0.33; line(g, [q(t, 0.2), q(t + 0.2, -0.2)], C.bg, 1.6); } poly(g, [q(2, 0.42), q(3.4, 0.42), q(3.4, -0.42), q(2, -0.42)], mix(C.panel, C.ink, 0.4), C.ink, 1.2); }); };
    if (!two) bit(EYE, 0.17, 0.205); else { bit(TIP, 0.455, 0.5, -1); }
    // the glass, over the end that matters now
    const fy = two ? (p < 0.46 ? lerp(EYE, TIP, seg(p, 0.42, 0.46)) : TIP) : p < 0.24 ? EYE - 0.5 : top, m = 2.5, r = 1.95 * u, gx = X(3.05), gy = Y(-1.7), a = [CX(fy), fy]; line(g, [P(a[0] + 0.62, a[1]), [gx - r, gy]], alpha(C.ink, 0.5), 1.2, { dash: [4, 4] }); disc(g, ...P(...a), r / m, null, alpha(C.ink, 0.7), 1.4);
    lens(g, gx, gy, r, C, () => { g.translate(gx, gy); g.scale(m, m); g.translate(-X(a[0]), -Y(a[1])); pic(); }); T.keep([gx - r, gy - r, 2 * r, 2 * r]);
    const tag = (t, y, o) => T(t, X(CX(y)), Y(y), { d: 0.5 * u, ...o });
    if (p < 0.15) { tag("شق", 1.2, { at: "l", c: C.power }); tag("تفقده العين", EYE, { at: "l", d: 0.75 * u, c: C.ink }); } if (!two && h0 > 0.9) { tag("ثقب مبكر", EYE, { at: "l", c: C.caution }); if (grow > 0.25) tag("الشق يكمل", top, { at: "l", c: C.power }); }
    if (p > 0.45 && p < 0.545) tag("الطرف الحقيقي", TIP, { at: "t", d: 0.95 * u, c: C.power }); if (p > 0.57 && p < 0.7) { tag("يقف هنا", TIP, { at: "t", d: 0.95 * u, c: C.hyd }); tag("الحافتان تتباعدان", 1, { at: "l", c: C.caution }); }
    if (pt > 0.8) T("الرقعة", X(-1.75), Y(-2.95), { at: "t", d: 5, c: C.sys }); if (p > 0.88) T("لا تتباعدان", gx, gy + r, { at: "b", d: 7, c: C.hyd });
  },
};
