// E016: an antenna on the cabin roof looks sound from outside. A section through its base: the wave comes down the mast, the coaxial cable takes it to the unit. Water gets in where the sealant is missing,
// the joint between base and skin corrodes, the connector has worked loose: the unit hears little (FAA AC 43.13-2B 307e, AC 43.13-1B 12-9b). The hand goes inside: base, screws, connector, cable; then the unit is tried.
import { seg, lerp, alpha, mix, split, z1, tags, fit, sky, line, arrow, disc, box, poly, tick, path, rain, radio } from "../draw.js";
const eye = (c, s, { dir: d, k, fov }, b) => { const h = Math.tan(fov * Math.PI / 360), A = b[2] / b[3], m = Math.hypot(...d), n = d.map((v) => v / m), q = Math.hypot(n[0], n[2]), r = Math.max(s[1] / 2 / h, Math.max(s[0], s[2]) / 2 / h / A, Math.hypot(...s) * 0.42 / h / Math.max(1, A)) * k + Math.min(s[0], s[2]) / 2;
  return (f, u, t) => { const w = [f - c[0], u - c[1], t - c[2]], z = (r - w[0] * n[0] - w[1] * n[1] - w[2] * n[2]) * h; return [b[0] + b[2] * (0.5 + (w[0] * n[2] - w[2] * n[0]) / q / z / A / 2), b[1] + b[3] * (0.5 - (w[1] * q - (w[0] * n[0] + w[2] * n[2]) * n[1] / q) / z / 2)]; }; };
const parts = (W, H) => (W / H > 2 ? split(W, H, 0.4) : [[0, 0, W, H * 0.42], [0, H * 0.42, W, H * 0.58]]), sight = (W, H) => { const a = parts(W, H)[0]; return a[2] < W ? a : [0, 0, W, a[3] * 1.2]; };
const cam = () => ({ fit: ["cabin_door", "windshield"], dir: [1, 0.5, -0.7], k: 2.4, fov: 28 }), rot = (p) => (0.5 * seg(p, 0.26, 0.38) + 0.5 * seg(p, 0.42, 0.5)) * (1 - seg(p, 0.8, 0.85)), slack = (p) => seg(p, 0.42, 0.5) * (1 - seg(p, 0.85, 0.89)), good = (p) => 1 - 0.55 * rot(p) - 0.3 * slack(p);
export default {
  id: "antenna_inside", kind: "model", dur: 24, three: "aircraft",
  labels: { "هوائي": "Antenna", "القاعدة": "Base", "مانع تسرب تالف": "Failed sealant", "القشرة": "Skin", "الكابل المحوري": "Coaxial cable", "المقبس": "Connector", "الجهاز": "Radio unit", "تآكل": "Corrosion", "مقبس مرتخٍ": "Loose connector", "من الخارج": "Outside", "من الداخل": "Inside" },
  facts: [],
  rect: sight,
  view: () => ({ cam: cam() }),
  over(g, W, H, p, C, env) {
    const B = parts(W, H)[1], z = z1(W, H), T = tags(g, W, H, C, env), wide = B[0] > 0, met = mix(C.panel, C.struct, 0.85), P = eye([1.927, 1.296, 0], [1.498, 1.227, 1.117], cam(), sight(W, H)), a = P(1.431, 2.4, -0.24), rust = mix(C.power, C.accent, 0.35), r = rot(p), sl = slack(p), q = good(p);
    disc(g, a[0], a[1], 15 * z, null, C.accent, 2.6); if (p < 0.24) { radio(g, a[0], a[1], 34 * z, (p * 9) % 1, C.sys, -1.1); radio(g, a[0], a[1], 34 * z, (p * 9) % 1, C.sys, -2.1); } T("هوائي", a[0], a[1], { at: "rl", d: 20 * z, c: C.accent });
    const F = fit(B, 190, 112, 3), s = F.s, X = F.X, Y = F.Y, sk = 58; g.save(); g.beginPath(); g.rect(...B); g.clip(); sky(g, B[0], B[1], B[2], Y(sk) - B[1], C); g.fillStyle = C.bg; g.fillRect(B[0], Y(sk), B[2], H); if (p > 0.2 && p < 0.46) rain(g, [B[0], B[1], B[2], Y(sk) - B[1]], p * 5200 * z, alpha(C.ctrl, 0.8), { n: 34, len: 10 }); g.restore();
    line(g, wide ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 1.5);
    // skin and backing plate, then the unit on its rack
    g.fillStyle = met; g.fillRect(B[0], Y(sk), B[2], 5.5 * s); line(g, [[B[0], Y(sk)], [B[0] + B[2], Y(sk)]], C.ink, 1.4); box(g, X(38), Y(sk + 5.5), 68 * s, 3.6 * s, 1, mix(C.panel, C.struct, 0.6), C.muted, 1);
    box(g, X(140), Y(76), 44 * s, 26 * s, 3, mix(C.panel, C.struct, 0.35), C.muted, 1.6); line(g, [[X(136), Y(104)], [X(188), Y(104)]], C.muted, 3); for (let i = 0; i < 5; i++) { const h = (4 + i * 3.4) * s, on = q * 5 > i + 0.3; box(g, X(149 + i * 5.8), Y(98) - h, 4 * s, h, 1, on ? (q > 0.7 ? C.hyd : C.power) : alpha(C.muted, 0.28)); }
    // the mast, its base, the screws, the sealant bead (missing on the left once it has failed)
    poly(g, [[X(62), Y(51)], [X(66), Y(13)], [X(72), Y(9)], [X(80), Y(12)], [X(88), Y(51)]], mix(C.panel, C.ink, 0.5), C.ink, 1.6); box(g, X(44), Y(51), 56 * s, 6.6 * s, 2, mix(C.panel, C.ink, 0.38), C.ink, 1.4); for (const x of [51, 93]) { line(g, [[X(x), Y(52)], [X(x), Y(68.5)]], C.struct, 3.2 * z); disc(g, X(x), Y(51), 2.8 * s, C.struct, C.bg, 1); }
    const bead = (x, k) => poly(g, [[X(x), Y(51.5)], [X(x + k * 6), Y(sk)], [X(x), Y(sk)]], C.accent); bead(100, 1); if (p < 0.2 || p > 0.84) bead(44, -1); else poly(g, [[X(44), Y(55.6)], [X(41), Y(sk)], [X(44), Y(sk)]], alpha(C.accent, 0.45));
    if (p > 0.23 && p < 0.84) { const u = seg(p, 0.23, 0.32) * (1 - seg(p, 0.79, 0.83)); line(g, [[X(34), Y(sk - 0.8)], [X(lerp(38, 74, u)), Y(sk - 0.8)]], alpha(C.ctrl, 0.95 * u), 3.2 * z); }
    if (r > 0.02) for (let i = 0; i < 13; i++) { const k = Math.min(1, Math.max(0, r * 1.9 - i * 0.075)); if (k > 0) disc(g, X(45 + i * 2.7), Y(sk + (i * 7 % 3) * 0.7 - 0.4), (1.3 + (i * 5 % 4) * 0.55) * k * s, rust); }
    // connector and coaxial cable: a loose one hangs a little below its socket
    const dy = sl * 5, cx = 75; line(g, [[X(cx), Y(40)], [X(cx), Y(68)]], C.sys, 2.6 * z); box(g, X(cx - 4), Y(sk + 9), 8 * s, 5 * s, 1, C.struct, C.ink, 1); const w = [[X(cx), Y(76 + dy)], [X(cx), Y(88 + dy * 0.4)], [X(cx + 5), Y(94)], [X(cx + 14), Y(96)], [X(124), Y(96)], [X(133), Y(93)], [X(140), Y(89)]]; line(g, w, C.line, 7.5 * z); line(g, w, C.sys, 2.4 * z); box(g, X(cx - 5.5), Y(sk + 12.5 + dy), 11 * s, 8 * s, 1.5, sl > 0.3 ? C.power : p > 0.89 ? C.hyd : C.struct, C.ink, 1.2);
    const wire = path([[X(cx), Y(14)], [X(cx), Y(76)], ...w]), n = 9; for (let i = 0; i < n; i++) { const t = (i / n + p * 7) % 1, e = wire.at(t), x = e.x === undefined ? e[0] : e.x, y = e.y === undefined ? e[1] : e.y; if (t < 0.33 || i / n < q - 0.02) disc(g, x, y, 2.9 * z, C.ink); }
    for (const [d, k] of [[0, 1], [22, 0]]) { const t = (p * 7 + d / 44) % 1, x = X(lerp(12, 60, t)); g.beginPath(); g.arc(X(-30), Y(26), x - X(-30), -0.24, 0.24); g.strokeStyle = alpha(C.sys, 0.9 * (1 - t * 0.5)); g.lineWidth = 2.4 * z; g.stroke(); }
    T.keep([X(136), Y(72), 52 * s, 34 * s]); if (p < 0.2) { T("الكابل المحوري", X(112), Y(96), { at: "tb", d: 8 * z, c: C.sys }); T("الجهاز", X(162), Y(76), { at: "t", d: 7 * z, c: C.ink }); T("القاعدة", X(100), Y(53), { at: "r", d: 16 * z, c: C.ink }); }
    if (p > 0.2 && p < 0.42) T("مانع تسرب تالف", X(42), Y(55), { at: "tl", d: 11 * z, c: C.accent }); if (p > 0.3 && p < 0.84) T("تآكل", X(44), Y(sk + 1), { at: "bl", d: 13 * z, c: C.power }); if (p > 0.44 && p < 0.752) T("مقبس مرتخٍ", X(cx + (p > 0.62 ? 14 : 6)), Y(81), { at: "rl", d: 7 * z, c: C.power, mw: 42 * s });
    if (p > 0.42 && p < 0.62) { tick(g, X(98), Y(24), 8 * z, C); T("من الخارج", X(98), Y(24), { at: "r", d: 14 * z, c: C.hyd }); }
    // the inspection goes on inside: a light walks base, screws, connector, cable
    if (p > 0.62 && p < 0.8) { const k = [[52, 58], [93, 60], [75, 79], [104, 95]], i = Math.min(3, Math.floor((p - 0.62) / 0.045)), f = seg(p, 0.62 + i * 0.045, 0.62 + i * 0.045 + 0.02), m = k[Math.max(0, i - 1)], o = k[i]; disc(g, X(lerp(m[0], o[0], f)), Y(lerp(m[1], o[1], f)), 13 * s, alpha(C.accent, 0.16), C.ink, 2.6); T("من الداخل", X(16), Y(92), { at: "rb", d: 0, c: C.accent }); }
    if (p > 0.89) { for (const [x, y] of [[36, 51], [93, 80]]) tick(g, X(x), Y(y), 7.5 * z, C); tick(g, X(184), Y(76), 8 * z, C); }
  },
};
