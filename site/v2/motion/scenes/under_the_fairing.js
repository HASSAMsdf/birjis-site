// E156: what a fairing gives and what it hides, at the upper end of the 172S strut. Above, the real place; below, a section through the joint seen from under the wing: swirls, then smooth air, then water and dirt that stay inside, then the cover off again.
import { seg, ease, alpha, mix, split, z1, tags, line, poly, disc, box, fade, PI2 } from "../draw.js";
const two = (W, H) => { const [a, b] = split(W, H, W > H * 1.35 ? 0.46 : 0.42); return [a, b]; }, on = (p) => ease(seg(p, 0.24, 0.32)) * (1 - ease(seg(p, 0.76, 0.83)));
const TH = (x) => (x <= 0 || x >= 1 ? 0 : 1.9 * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4));
export default {
  id: "under_the_fairing", kind: "model", dur: 26, three: "aircraft",
  labels: { "وصلة الدعامة": "Strut joint", "الغطاء الانسيابي": "Fairing", "الهواء": "Air", "دوامات": "Swirls", "ماء وتراب": "Water and dirt", "تآكل": "Corrosion", "الجناح": "Wing", "الدعامة": "Strut" },
  facts: [],
  rect: (W, H) => two(W, H)[0],
  view: (p, C) => { const c = on(p); return { glow: { strut_fairing_upper: C.accent }, move: { strut_fairing_upper: [-0.62 * (1 - c), -0.16 * (1 - c), 0.06 * (1 - c)] }, cam: { fit: ["fuel_vent_line"], dir: [0.5, -0.45, -1], k: 8.5, fov: 28 } }; },
  over(g, W, H, p, C, env) {
    const [A, B] = two(W, H), z = z1(W, H), T = tags(g, W, H, C, env), c = on(p), months = seg(p, 0.45, 0.66), open = seg(p, 0.76, 0.83), air = 1 - seg(p, 0.71, 0.76), near = ease(seg(p, 0.83, 0.92)), s = Math.min(B[2] * 0.62, B[3] * 1.35) * (1 + 0.8 * near), x0 = B[0] + B[2] * 0.17 * (1 - near) + near * (B[2] / 2 - 0.31 * s), y0 = B[1] + B[3] * 0.5, P = (x, y) => [x0 + x * s, y0 + y * s], steel = mix(C.panel, C.struct, 0.65);
    const q = env.at("fuel_vent_line"); if (q) T("الغطاء الانسيابي", q[0] + A[3] * (0.18 - 0.41 * c), q[1] + A[3] * (0.06 - 0.22 * c), { at: "b", d: 30 * z, lead: true, c: C.accent, bg: alpha(C.bg, 0.8) });
    line(g, B[0] > 0 ? [[B[0], 20], [B[0], H - 12]] : [[12, B[1]], [W - 12, B[1]]], C.line, 1);
    // air: it opens round the joint; with the fairing it closes behind the tail, without it the gap stays full of swirls
    const X0 = (B[0] - x0) / s + 0.03, X1 = (B[0] + B[2] - x0) / s - 0.03, way = (y, x) => { const bare = 0.17 * seg(x, -0.16, 0.12) * (1 - 0.45 * seg(x, 0.55, 1.3)), smooth = TH(x) * 1.1 + 0.02 * seg(x, -0.1, 0.05) * (1 - seg(x, 0.9, 1.1)); return y + Math.sign(y) * (bare * (1 - c) + smooth * c) * Math.exp(-(Math.abs(y) - 0.02) * 3.2); };
    for (const y of [-0.31, -0.22, -0.13, -0.05, 0.05, 0.13, 0.22, 0.31]) { const l = []; for (let n = 0; n <= 60; n++) { const x = X0 + (X1 - X0) * n / 60; l.push(P(x, way(y, x))); } line(g, l, alpha(C.ctrl, 0.45 * air), 1.8); for (let k = 0; k < 3; k++) { const x = X0 + (X1 - X0) * ((p * 7 + k / 3 + Math.abs(y) * 2.7) % 1); if (air > 0) disc(g, ...P(x, way(y, x)), 2.6 * z * air, C.ctrl); } }
    if (c < 0.9 && p < 0.5) fade(g, 1 - c, () => { for (const [x, y, r] of [[0.6, -0.06, 0.055], [0.74, 0.06, 0.065], [0.9, -0.04, 0.06]]) { const l = [], a0 = p * 50 * (y < 0 ? 1 : -1); for (let n = 0; n <= 26; n++) { const a = a0 + n / 26 * PI2 * 1.6 * (y < 0 ? 1 : -1), R = r * (1 - n / 34); l.push(P(x + R * Math.cos(a), y + R * Math.sin(a))); } line(g, l, C.ink, 2); } });
    // the joint: two lugs of the wing, the strut end between them, one bolt through all
    const bar = (x, y, w, h, f) => box(g, ...P(x, y), w * s, h * s, 3, f, C.ink, 1.6), rust = months * 0.9;
    bar(0.12, -0.095, 0.38, 0.05, steel); bar(0.12, 0.045, 0.38, 0.05, steel); bar(0.16, -0.036, 0.3, 0.072, mix(steel, C.accent, 0.35)); bar(0.285, -0.13, 0.05, 0.26, mix(steel, C.ink, 0.35)); bar(0.265, -0.155, 0.09, 0.034, mix(steel, C.ink, 0.35)); bar(0.265, 0.121, 0.09, 0.034, mix(steel, C.ink, 0.35));
    if (rust > 0) for (let k = 0; k < 15; k++) { const u = (k * 0.618) % 1, v = (k * 0.271) % 1; disc(g, ...P(0.4 + 0.09 * u, (k % 3 ? 0.05 : -0.09) + 0.04 * v), (0.004 + 0.014 * rust * (1 - v * 0.5)) * s, alpha(C.power, 0.8)); }
    // water and dirt, inside only
    const wet = months * (1 - seg(p, 0.85, 0.92)); for (let k = 0; k < 34; k++) if (wet * 34 > k) { const u = (k * 0.618) % 1, v = (k * 0.271) % 1, x = 0.5 + 0.3 * u, y = (v - 0.35) * TH(x) * 1.15; disc(g, ...P(x, y), (k % 3 ? 2.2 : 3) * z, k % 3 ? mix(C.struct, C.accent, 0.55) : C.ctrl); }
    if (c > 0.02 || open > 0 && open < 1) fade(g, c, () => { const k = 1 + 0.35 * (1 - c), l = []; for (let n = 0; n <= 40; n++) { const x = (n / 40) ** 2; l.push(P(0.4 + (x - 0.4) * k, TH(x) * k)); } const f = [...l, ...l.map(([x, y]) => [x, 2 * y0 - y]).reverse()]; poly(g, f, alpha(C.accent, months > 0 ? 0.1 : 0.16)); line(g, f, C.accent, 4 * z); });
    if (air) T("الهواء", ...P(X0, -0.31), { at: "r", d: 2, c: C.ctrl, bg: C.bg });
    if (p < 0.24) { T("وصلة الدعامة", ...P(0.31, 0.155), { at: "b", d: 26 * z, lead: true, bg: alpha(C.bg, 0.8) }); T("دوامات", ...P(0.78, -0.12), { at: "t", d: 14 * z, bg: alpha(C.bg, 0.8) }); }
    if (months > 0.6 && open < 0.1) T("ماء وتراب", ...P(0.66, 0.05), { at: "b", d: 48 * z, lead: true, bg: alpha(C.bg, 0.8) });
    if (p > 0.86) { const l = P(0.445, 0.07); g.beginPath(); g.arc(l[0], l[1], 0.105 * s, 0, PI2); g.strokeStyle = C.ink; g.lineWidth = 3; g.stroke(); T("تآكل", l[0], l[1] + 0.105 * s, { at: "b", d: 5, c: C.power, bg: alpha(C.bg, 0.8) }); }
  },
};
