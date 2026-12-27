// P169: one nose, three numbers. The example of PHAK p. 16-20: true heading 028, variation 7 E, deviation +2, so 028 - 7 = 021 and 021 + 2 = 023.
// The aircraft stands still; the rose turns from true north to magnetic north (7 to the right), then to the compass's own north (2 back, 5 from true). Last: the sign turned round, 028 + 7 + 2 = 037, the nose is 14 off.
import { cl, seg, lerp, alpha, mix, z1, split, tags, label, line, poly, disc, box, arrow, top, tick, cross, fade, D2R } from "../draw.js";
const d3 = (v) => String(Math.round(v)).padStart(3, "0");
export default {
  id: "three_norths", kind: "diagram", dur: 24,
  labels: { "الشمال الحقيقي": "True north", "الشمال المغناطيسي": "Magnetic north", "شمال البوصلة": "Compass north", "حقيقي": "True", "مغناطيسي": "Magnetic", "بوصلة": "Compass", "الاختلاف": "Variation", "الانحراف": "Deviation", "خطك": "Your line" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), up = W / H <= 1.35, [A, B] = split(W, H, up ? 0.74 : 0.68), cx = A[0] + A[2] * 0.36, R = Math.min((A[3] - 38) / 1.46, A[2] * 0.78), cy = A[1] + A[3] - 8 - R * 0.3, bad = seg(p, 0.77, 0.86);
    const v = 7 * seg(p, 0.19, 0.3) - 2 * seg(p, 0.41, 0.49), h = 28 + 14 * bad, P = (d, k) => [cx + R * k * Math.sin(d * D2R), cy - R * k * Math.cos(d * D2R)], M = C.sys, K = C.accent, N = C.ink, now = p < 0.18 ? N : p < 0.4 ? M : K;
    const arc = (a, b, k, c, w) => { const q = []; for (let i = 0; i <= 30; i++) q.push(P(lerp(a, b, i / 30), k)); line(g, q, c, w); return q; };
    // the rose: a wide arc round the aircraft, its marks fixed to the north it is set to
    const band = [], a0 = -22, a1 = 66; for (let i = 0; i <= 40; i++) band.push(P(lerp(a0, a1, i / 40), 1.015)); for (let i = 40; i >= 0; i--) band.push(P(lerp(a0, a1, i / 40), 0.84)); poly(g, band, mix(C.bg, C.panel, 0.85), alpha(now, 0.8), 1.8);
    for (let d = -60; d <= 80; d += 2) { const e = d + v; if (e < a0 + 1 || e > a1 - 1) continue; const t = d % 10 === 0; line(g, [P(e, 1.01), P(e, t ? 0.955 : 0.98)], alpha(C.ink, t ? 0.9 : 0.5), t ? 1.8 : 1); if (t && e > a0 + 4 && e < a1 - 4) { const q = P(e, 0.9); label(g, d === 0 ? "N" : String(((d + 360) % 360) / 10), ...q, { s: cl(13 * z, 12, 17), w: 700, mono: true, c: d === 0 ? now : C.ink }); } }
    // the norths: lines from the aircraft past the rose
    const no = (d, c, k, o, dash) => { if (o > 0.02) fade(g, o, () => { line(g, [P(d, 0.12), P(d, 0.83)], alpha(c, 0.75), 1.8, dash ? { dash: [6, 5] } : {}); arrow(g, ...P(d, 1.02), ...P(d, k), c, 3 * z, 9 * z); }); };
    const s2 = seg(p, 0.18, 0.24), s3 = seg(p, 0.41, 0.47), c5 = 1 - bad; no(0, N, 1.13, 1, 1); no(7, M, 1.13, s2); no(5, K, 1.13, s3);
    // the angles, each from its own north to the nose
    const an = (a, k, c, o) => { if (o > 0.02) fade(g, o, () => { const q = arc(a, h, k, c, 3.4 * z), e = q[30], f = q[26]; arrow(g, f[0], f[1], e[0], e[1], c, 3.4 * z, 9 * z); }); };
    const f1 = p > 0.59 ? 1 : 1 - seg(p, 0.19, 0.24) * 0.75, f2 = p > 0.59 ? 1 : s2 * (1 - 0.75 * seg(p, 0.41, 0.46)); an(0, 0.44, N, f1 * c5); an(7, 0.58, M, f2 * c5); an(5, 0.72, K, s3 * c5);
    // the nose line and the aircraft
    const L = R * 0.42; if (bad > 0.02) { line(g, [P(28, 0.12), P(28, 1.12)], alpha(C.hyd, 0.95), 2.6 * z, { dash: [8, 6] }); fade(g, bad, () => { const q = [P(0, 0)]; for (let i = 0; i <= 14; i++) q.push(P(28 + 14 * bad * i / 14, 0.8)); poly(g, q, alpha(C.power, 0.2)); }); }
    line(g, [P(h, 0.1), P(h, 1.03)], bad > 0.5 ? C.power : C.ink, 3 * z); const tip = P(h, 1.03); poly(g, [P(h, 0.965), P(h - 1.8, 1.05), P(h + 1.8, 1.05)], bad > 0.5 ? C.power : C.ink); top(g, ...P(h, 0.02), L, h, C, { fill: bad > 0.5 ? mix(C.power, C.panel, 0.3) : C.struct });
    { const q = P(h, 1.14), w = label(g, d3(bad > 0.5 ? h - 5 : 28 - v), q[0] + 14 * z, q[1], { s: cl(20 * z, 17, 28), w: 700, mono: true, c: bad > 0.5 ? C.power : now, bg: alpha(C.bg, 0.85) }); T.keep(w); }
    const at = (d) => P(d, 1.14); if (p < 0.17 || (p > 0.59 && p < 0.74)) T("الشمال الحقيقي", ...at(0), { at: "lt", d: 6 * z, c: N }); if (p > 0.25 && p < 0.39) T("الشمال المغناطيسي", ...at(7), { at: "Tt", d: 7 * z, c: M }); if (p > 0.46 && p < 0.58) T("شمال البوصلة", ...at(5), { at: "Tt", d: 7 * z, c: K }); if (bad > 0.7) T("خطك", ...P(28, 1.13), { at: "Tt", d: 6 * z, c: C.hyd });
    // the chain: true, variation, magnetic, deviation, compass
    const w3 = bad > 0.5, X = [["028", "حقيقي", N, 1], [w3 ? "035" : "021", "مغناطيسي", M, seg(p, 0.29, 0.33)], [w3 ? "037" : "023", "بوصلة", K, seg(p, 0.48, 0.52)]], O = [[w3 ? "+7" : "−7", "الاختلاف", s2], ["+2", "الانحراف", s3]];
    const cw = up ? B[2] * 0.235 : Math.min(B[2] * 0.72, 130 * z), ch = up ? 34 * z : Math.min(B[3] * 0.15, 44 * z), gp = up ? (B[2] - 3 * cw - 16) / 2 : (B[3] - 3 * ch - 60 * z) / 2;
    X.forEach(([t, n, c, o], i) => { const x = up ? B[0] + 8 + i * (cw + gp) : B[0] + (B[2] - cw) / 2, y = up ? B[1] + 14 * z : B[1] + 14 * z + i * (ch + gp), r = w3 && i > 0; fade(g, 0.35 + 0.65 * o, () => box(g, x, y, cw, ch, 6, mix(C.bg, C.panel, 0.8), r ? C.power : o > 0.5 ? c : C.muted, 2.2)); if (o > 0.5) label(g, t, x + cw / 2, y + ch / 2, { s: cl(ch * 0.55, 15, 24), w: 700, mono: true, c: r ? C.power : c }); label(g, env.t(n), x + cw / 2, y + ch + 11 * z, { s: T.fs, w: 600, c: o > 0.5 ? c : C.muted, mw: cw + gp * 0.7 });
      if (i < 2) { const [e, , q] = O[i], m = up ? [x + cw + gp / 2, y + ch / 2] : [x + cw / 2, y + ch + gp / 2 + 11 * z]; fade(g, 0.25 + 0.75 * q, () => label(g, e, m[0], m[1], { s: cl(15 * z, 13, 20), w: 700, mono: true, c: w3 && !i ? C.power : C.ink })); } });
  },
};
