// E220: one cylinder of a flat engine, lying as it does in the aircraft, with its piston, rod, crank and the propeller that turns them. Oil creeps off the wall of an idle engine and water finds the steel; a preservative film is sprayed on and a plug full of blue grains
// dries the air; then somebody turns the propeller, the rings scrape the film away, moist air comes past the piston and the grains turn pink. Nothing here is to scale but the stroke against the bore.
import { seg, segLin, lerp, alpha, mix, z1, tags, disc, box, poly, line, label, fade, PI2 } from "../draw.js";
const T0 = 2.3, rnd = (i, k) => (i * k + 0.37) % 1;
export default {
  id: "film_scraped", kind: "diagram", dur: 30,
  labels: { "الزيت ينسحب": "Oil drains away", "صدأ": "Rust", "ماء": "Water", "غشاء حافظ": "Preservative film", "سدادة التجفيف": "Desiccant plug", "جاف": "Dry", "رطب": "Moist", "لا تُدِر": "Do not turn", "جدار مكشوف": "Bare wall", "المروحة": "Propeller" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, z = z1(W, H), T = tags(g, W, H, C, env), u = wide ? Math.min(H / 5.7, (W * 0.74) / 7.1) : Math.min(W / 7.1, H / 7.4), ox = wide ? W * 0.03 + 1.5 * u : (W - 7 * u) / 2 + 1.42 * u, oy = wide ? H * 0.58 : H * 0.5, X = (v) => ox + v * u, Y = (v) => oy + v * u;
    const steel = mix(C.panel, C.ink, 0.34), dark = mix(C.panel, C.ink, 0.17), pist = mix(C.panel, C.ink, 0.55), rust = mix(C.power, C.accent, 0.3), wet = C.ctrl, film = C.accent;
    // the crank: where it stands idle, at the bottom of the stroke for the first spray, stopped in between for the second, and one turn by hand
    const th = p < 0.3 ? lerp(1.35, Math.PI, seg(p, 0.2, 0.235)) : lerp(Math.PI, T0, seg(p, 0.33, 0.36)) + PI2 * seg(p, 0.555, 0.665), pin = (t) => 0.85 * Math.cos(t) + Math.sqrt(6.25 - (0.85 * Math.sin(t)) ** 2), px = pin(th), crown = px + 0.75;
    const swept = p > 0.555 ? (th > PI2 ? pin(0) : Math.max(px, pin(T0))) + 0.75 : 0, end = 4.86;
    g.lineJoin = g.lineCap = "round";
    // the propeller behind: the crank's own axis
    g.save(); g.translate(ox, oy); g.rotate(th - T0); fade(g, 0.75, () => { for (const s of [1, -1]) poly(g, [[-0.1, 0], [-0.24, 0.9], [-0.27, 1.9], [-0.16, 2.6], [0.12, 2.62], [0.2, 1.8], [0.13, 0.8], [0.1, 0]].map(([a, b]) => [a * s * u, b * s * u]), dark, C.struct, 1.3); }); g.restore();
    // crankcase, barrel with fins, head
    box(g, X(-1.18), Y(-1.42), 2.62 * u, 2.84 * u, 0.3 * u, alpha(C.panel, 0.85), C.ink, 1.4);
    for (const s of [-1, 1]) { for (let i = 0; i < 13; i++) box(g, X(1.95 + i * 0.245), s < 0 ? Y(i > 8 ? -1.72 : -1.55) : Y(1.2), 0.1 * u, (i > 8 ? 0.52 : 0.35) * u, 0, i > 8 ? dark : steel, C.ink, 0.7); box(g, X(1.2), s < 0 ? Y(-1.24) : Y(1), 3.05 * u, 0.24 * u, 0, steel, C.ink, 1.2); }
    poly(g, [[4.25, -1.24], [5.2, -1.24], [5.3, -1.1], [5.3, 1.1], [5.2, 1.24], [4.25, 1.24], [4.25, 1], [4.72, 1], [4.9, 0.6], [4.9, -0.6], [4.72, -1], [4.25, -1]].map(([a, b]) => [X(a), Y(b)]), dark, C.ink, 1.3); box(g, X(1.45), Y(-0.99), 3.2 * u, 1.98 * u, 0, C.bg);
    box(g, X(4.39), Y(-1.36), 0.3 * u, 0.4 * u, 0, C.bg); box(g, X(4.4), Y(0.98), 0.28 * u, 0.62 * u, 2, dark, C.ink, 1);
    // what lies on the wall: engine oil that creeps away, or the sprayed film that the rings take with them
    const old = p < 0.19 ? 1 - segLin(p, 0.02, 0.11) : 0, f1 = seg(p, 0.255, 0.3), f2 = seg(p, 0.37, 0.41), coat = Math.max(f1, f2);
    const lay = (s, a, b, t) => { if (b > a && t > 0.004) box(g, X(a), s < 0 ? Y(-1) : Y(1 - t), (b - a) * u, t * u, 0, film); };
    lay(-1, 1.5, 4.7, 0.09 * old); lay(1, 1.5, 4.7, p < 0.19 ? 0.09 - 0.05 * (1 - old) : 0);
    if (p > 0.19) for (const s of [-1, 1]) { lay(s, Math.max(crown, swept), 4.7, 0.1 * coat); if (swept && th < PI2) lay(s, crown, Math.min(crown + 0.16, 4.7), 0.2); }
    if (p < 0.19) for (let i = 0; i < 9; i++) { const q = segLin(p, 0.02 + i * 0.009, 0.05 + i * 0.009); if (q > 0 && q < 1) disc(g, X(3.4 + rnd(i, 0.7549) * 1.2), Y(-0.9 + 1.8 * q * q), 0.05 * u, film); }
    // water: left by combustion in the idle engine, taken up by the grains, let in again past the piston
    const drop = (x, y, a) => fade(g, a, () => disc(g, X(x), Y(y), 0.055 * u, wet)), gone = 1 - seg(p, 0.16, 0.19);
    for (let i = 0; i < 16; i++) { const x = 3.15 + rnd(i, 0.7549) * 1.5, y = -0.86 + rnd(i, 0.5698) * 1.72 + 0.03 * Math.sin(p * 60 + i); if (p < 0.19) drop(x, lerp(y, y < 0 ? -0.93 : 0.93, seg(p, 0.05 + i * 0.002, 0.1)), seg(p, 0.0, 0.03) * gone); else if (i < 9) { const q = seg(p, 0.48 + i * 0.003, 0.508 + i * 0.003); drop(lerp(x, 4.54, q), lerp(y, -1.4, q), seg(p, 0.455, 0.475) * (1 - q)); } }
    for (let i = 0; i < 22; i++) { const a = 0.6 + i * 0.004, q = seg(p, a, a + 0.05), x = 2.35 + rnd(i, 0.7549) * 2.3, y = -0.84 + rnd(i, 0.5698) * 1.68, s = i % 2 ? 1 : -1; if (q > 0 && x > crown + 0.08) drop(lerp(crown + 0.05, x, q), lerp(s * 0.9, y, q) + 0.03 * Math.sin(p * 60 + i), q); }
    const pits = (k, a, lo, hi) => { if (k > 0) for (let i = 0; i < 12; i++) { const x = lo + ((i + rnd(i, 0.7549)) / 12.5) * (hi - lo), q = Math.min(1, Math.max(0, k * 2.4 - i * 0.12)); fade(g, a, () => disc(g, X(x), i % 2 ? Y(-1.03) : Y(1.03), (0.035 + 0.055 * rnd(i, 0.5698)) * u * q, rust, mix(rust, C.bg, 0.4), 1)); } };
    pits(seg(p, 0.085, 0.145), gone, 3.2, 4.2); pits(seg(p, 0.82, 0.95), 1, 2.55, 4.1);
    // piston with its rings, rod and crank
    box(g, X(px - 0.55), Y(-0.94), 1.3 * u, 1.88 * u, 3, pist, C.ink, 1.3); for (let i = 0; i < 3; i++) line(g, [[X(crown - 0.13 - i * 0.15), Y(-0.97)], [X(crown - 0.13 - i * 0.15), Y(0.97)]], C.bg, 0.055 * u);
    const kx = 0.85 * Math.cos(th), ky = -0.85 * Math.sin(th); line(g, [[X(kx), Y(ky)], [X(px), Y(0)]], C.ink, 0.3 * u); line(g, [[X(kx), Y(ky)], [X(px), Y(0)]], steel, 0.3 * u - 2.6); line(g, [[X(-kx * 0.45), Y(-ky * 0.45)], [X(kx), Y(ky)]], C.ink, 0.5 * u); line(g, [[X(-kx * 0.45), Y(-ky * 0.45)], [X(kx), Y(ky)]], dark, 0.5 * u - 2.6); for (const [a, b, r] of [[0, 0, 0.2], [kx, ky, 0.17], [px, 0, 0.13]]) disc(g, X(a), Y(b), r * u, steel, C.ink, 1.3);
    // the spray gun, then the clear plug with its grains
    const gun = seg(p, 0.235, 0.25) * (1 - seg(p, 0.415, 0.43)), mist = p < 0.33 ? segLin(p, 0.255, 0.3) : segLin(p, 0.37, 0.41);
    fade(g, gun, () => { box(g, X(4.49), Y(-2.6 - (1 - gun)), 0.1 * u, 1.9 * u, 2, C.ink); box(g, X(4.3), Y(-2.75 - (1 - gun)), 0.48 * u, 0.36 * u, 3, steel, C.ink, 1.2); if (mist > 0 && mist < 1) for (let i = 0; i < 46; i++) { const q = (mist * 5 + rnd(i, 0.7549)) % 1, x = lerp(4.54, crown + 0.1 + rnd(i, 0.5698) * (4.7 - crown), q), y = lerp(-0.75, (rnd(i, 0.57) * 2 - 1) * 0.95, q); fade(g, 1 - q * 0.6, () => disc(g, X(x), Y(y), 0.035 * u, film)); } });
    const inn = seg(p, 0.455, 0.48), h = seg(p, 0.7, 0.93), pink = mix(C.power, C.ink, 0.45), hue = (v) => (v < 0.45 ? mix(C.ctrl, mix(C.ctrl, pink, 0.6), v / 0.45) : mix(mix(C.ctrl, pink, 0.6), pink, Math.min(1, (v - 0.45) / 0.4)));
    fade(g, inn, () => { const y = -2.72 - (1 - inn) * 0.7; box(g, X(4.42), Y(y + 1.25), 0.24 * u, 0.55 * u, 2, steel, C.ink, 1.2); box(g, X(4.2), Y(y), 0.68 * u, 1.3 * u, 0.14 * u, alpha(C.ink, 0.14), C.ink, 1.5); for (let i = 0; i < 21; i++) disc(g, X(4.33 + (i % 3) * 0.21 + (Math.floor(i / 3) % 2 ? 0.04 : -0.03)), Y(y + 0.15 + Math.floor(i / 3) * 0.165), 0.095 * u, hue(h), C.bg, 0.8); });
    // the grains' colours as a scale, from dry to moist
    const sx = wide ? W * 0.8 : W * 0.2, sw = wide ? W * 0.15 : W * 0.6, sy = wide ? H * 0.5 : H * 0.905;
    fade(g, inn, () => { for (let i = 0; i < 24; i++) box(g, sx + (sw * i) / 24, sy, sw / 24 + 0.8, 13 * z, 0, hue(i / 23)); const m = sx + sw * (0.04 + 0.9 * h); poly(g, [[m, sy - 2], [m - 6 * z, sy - 12 * z], [m + 6 * z, sy - 12 * z]], C.ink); label(g, env.t("جاف"), sx, sy + 24 * z, { s: T.fs, w: 600, c: C.ink }); label(g, env.t("رطب"), sx + sw, sy + 24 * z, { s: T.fs, w: 600, c: C.ink }); });
    // the sign that somebody did not read
    const sg = seg(p, 0.425, 0.445) * (1 - seg(p, 0.55, 0.57)); fade(g, sg, () => { const w = 84 * z, x = X(0), y = Y(1.95); line(g, [[x, Y(1.6)], [x, y]], C.ink, 1.4); box(g, x - Math.min(w / 2, x - 3), y, w, 22 * z, 3, C.bg, C.power, 2); label(g, env.t("لا تُدِر"), x - Math.min(w / 2, x - 3) + w / 2, y + 11.5 * z, { s: T.fs, w: 700, c: C.ink }); });
    if (p > 0.03 && p < 0.1) T("الزيت ينسحب", X(3.5), Y(-1.6), { at: "t", c: film }); if (p > 0.12 && p < 0.17) { T("صدأ", X(3.7), Y(-1.6), { at: "t", c: rust }); T("ماء", X(3.7), Y(0), { at: "b", d: 2, c: wet }); }
    if (p > 0.28 && p < 0.33) T("غشاء حافظ", X(3.2), Y(0.9), { at: "t", d: 6, c: film }); if (p > 0.48 && p < 0.56) T("سدادة التجفيف", X(4.2), Y(-2.1), { at: "l", d: 8 });
    if (p > 0.67 && p < 0.78) T("جدار مكشوف", X(3.3), Y(-1.6), { at: "t" }); if (p > 0.57 && p < 0.7) T("المروحة", X(0.2), Y(-2.1), { at: "r", d: 8 }); if (p > 0.95) T("صدأ", X(3.3), Y(-1.6), { at: "t", c: rust });
  },
};
