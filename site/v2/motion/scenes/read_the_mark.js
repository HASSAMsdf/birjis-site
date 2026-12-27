// E235: the mark on a sheet read as a sentence. The first digit rolls through the families and the added atoms change with it; the next digits are only a name; T3 is what was done to the sheet: furnace,
// water, cold rolls; H14 is rolls alone, half way up the scale; and the word before it all is seen on the sheet's edge, where the pure layer gives itself at a scratch (FAA-H-8083-30B, ch. 7, p. 7-7,
// 7-8 and 7-21). The thickness of the clad layers and the number of added atoms are drawn larger than they are.
import { cl, seg, lerp, alpha, mix, z1, tags, line, disc, box, poly, label, fade } from "../draw.js";
const { sin, cos, min, floor } = Math, rnd = (i) => { const v = sin(i * 127.1 + 3.7) * 43758.5; return v - floor(v); };
// the names; the first seven are the partners of the families 1 to 7
const NM = { "ألومنيوم نقي": "Pure aluminum", "نحاس": "Copper", "منغنيز": "Manganese", "سيليكون": "Silicon", "مغنيسيوم": "Magnesium", "مغنيسيوم وسيليكون": "Magnesium and silicon", "زنك ومغنيسيوم": "Zinc and magnesium", "اسم لا نسبة": "A name, not a percentage", "فرن": "Furnace", "ماء": "Water", "درفلة على البارد": "Cold rolling", "لين": "Soft", "أقسى": "Hardest", "كسوة نقية": "Pure cladding", "القلب": "Core", "الكسوة تتآكل بدلاً منه": "The cladding corrodes instead" }, FAM = Object.keys(NM);
export default {
  id: "read_the_mark", kind: "diagram", dur: 30,
  labels: NM,
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), nm = (a, b) => p > a && p < b, al = mix(C.panel, C.struct, 0.72), hot = mix(C.power, C.accent, 0.55), vis = (a, b) => seg(p, a, a + 0.02) * (1 - seg(p, b - 0.02, b));
    const h14 = p > 0.665 && p < 0.835, roll = seg(p, 0.15, 0.28), d1 = h14 ? 3 : roll > 0 && roll < 1 ? [3, 4, 5, 6, 7, 1, 2][min(6, floor(roll * 7))] : 2, chars = [String(d1), ...(h14 ? "003-H14" : roll > 0 && roll < 1 ? "xxx   " : "024-T3")], cw = min(W / 9.5, 62 * z, H * 0.125), y = H * 0.17, clad = seg(p, 0.835, 0.86), x0 = W / 2 - (chars.length - 1) * cw / 2;
    // the sheet with the mark on it, in rows, one of them large
    g.fillStyle = al; g.fillRect(0, 0, W, H * 0.33); const cols = floor(W / (150 * z)); for (const k of clad ? [-1] : [-1, 1]) for (let i = 0; i < cols; i++) label(g, (h14 ? "" : "ALCLAD ") + chars.join(""), (i + 0.5) * W / cols, y + k * (cw * 0.72 + 10 * z), { s: 11 * z, c: alpha(C.bg, 0.6), mono: true }); line(g, [[0, H * 0.33], [W, H * 0.33]], C.ink, 1.6);
    const lit = p < 0.15 ? () => 1 : p < 0.31 ? (i) => i === 0 : p < 0.46 ? (i) => i > 0 && i < 4 : p < 0.835 ? (i) => i > 4 : () => 0;
    box(g, x0 - cw * 0.75, y - cw * 0.72, (chars.length + 0.5) * cw, cw * 1.44, 6, alpha(C.bg, 0.88)); chars.forEach((c, i) => label(g, c, x0 + i * cw, y, { s: cw * 1.25, w: 700, mono: true, c: lit(i) ? C.accent : alpha(C.ink, 0.45) })); if (clad) label(g, "ALCLAD", W / 2, y + cw * 0.72 + 12 * z, { s: 16 * z, w: 700, mono: true, c: C.accent, bg: alpha(C.bg, 0.88) });
    // the metal under a strong glass: aluminum atoms, and the few of the partner among them
    const mid = H * 0.665;
    fade(g, 1 - seg(p, 0.45, 0.47), () => {
      const s = 26 * z, n = Math.ceil(W / s) + 1, m = Math.ceil(H * 0.62 / (s * 0.87)), col = [0, 0, "#D9824A", C.hyd, C.ctrl, C.sys, C.sys, C.power][d1]; g.save(); g.beginPath(); g.rect(0, H * 0.34, W, H); g.clip();
      for (let r = 0; r < m; r++) for (let q = 0; q < n; q++) { const i = r * 31 + q, odd = p > 0.15 && d1 > 1 && rnd(i) < 0.075, c = odd ? (d1 > 5 && rnd(i + 9) > 0.55 ? (d1 === 6 ? C.ctrl : C.sys) : col) : al; disc(g, (q + (r % 2) * 0.5) * s, H * 0.375 + r * s * 0.87, (odd ? 11.5 : 12) * z, c, alpha(C.ink, odd ? 0.9 : 0.25), 1.2); } g.restore();
      if (p > 0.15 && p < 0.315) T(FAM[d1 - 1], W / 2, H * 0.7, { at: "c", s: 17, c: C.ink }); if (nm(0.33, 0.455)) T("اسم لا نسبة", W / 2, H * 0.7, { at: "c", s: 17, c: C.accent });
    });
    // what was done to the sheet: heat, water and rolls, or rolls alone
    const rolls = (x, y, r, a) => { for (const s of [-1, 1]) { const Y = y + s * (r + 3.5 * z), b = s * a; disc(g, x, Y, r, mix(C.panel, C.ink, 0.3), C.ink, 1.5); line(g, [[x - cos(b) * r * 0.8, Y - sin(b) * r * 0.8], [x + cos(b) * r * 0.8, Y + sin(b) * r * 0.8]], C.muted, 2); } };
    fade(g, vis(0.465, 0.665), () => {
      const f = seg(p, 0.48, 0.63), a = seg(f, 0, 0.12), b = seg(f, 0.4, 0.47), c = seg(f, 0.62, 1), fx = W * 0.2, wx = W * 0.5, rx = W * 0.8, yy = H * 0.6, warm = seg(f, 0.08, 0.32) * (1 - seg(f, 0.47, 0.53)), l = W * 0.075, x = f < 0.4 ? fx : f < 0.62 ? lerp(fx, wx, b) : lerp(wx, W * 0.86, c), dip = seg(f, 0.44, 0.5) * (1 - seg(f, 0.6, 0.66)), ys = lerp(yy, H * 0.72, dip) - sin(b * 3.14) * H * 0.05 * (1 - dip), long = lerp(l, l * 1.5, seg(x, rx - l, rx + l)), hh = lerp(9, 6, seg(x, rx - l, rx + l)) * z;
      box(g, fx - W * 0.12, H * 0.45, W * 0.24, H * 0.3, 8, mix(C.bg, hot, 0.2 + 0.25 * a), C.ink, 1.8); for (let i = 0; i < 6; i++) { const X = fx + (i - 2.5) * W * 0.036, k = (6 + 5 * sin(p * 260 + i * 2)) * z; poly(g, [[X - 5 * z, H * 0.74], [X, H * 0.74 - 13 * z - k], [X + 5 * z, H * 0.74]], alpha(hot, a)); }
      g.fillStyle = alpha(C.ctrl, 0.4); g.fillRect(wx - W * 0.11, H * 0.66, W * 0.22, H * 0.13); line(g, [[wx - W * 0.11, H * 0.6], [wx - W * 0.11, H * 0.79], [wx + W * 0.11, H * 0.79], [wx + W * 0.11, H * 0.6]], C.ink, 2); if (dip) for (let i = 0; i < 9; i++) { const u = (p * 40 + rnd(i)) % 1; disc(g, wx + (rnd(i + 20) - 0.5) * W * 0.18, H * (0.76 - 0.13 * u), (2 + 2 * rnd(i + 5)) * z, null, alpha(C.ink, dip * (1 - u)), 1.2); }
      box(g, x - long, ys - hh / 2, 2 * long, hh, 2, mix(al, hot, warm), C.ink, 1.3); rolls(rx, yy, H * 0.065, c * 14);
      T("فرن", fx, H * 0.8, { at: "b", d: 2, c: hot }); if (f > 0.44) T("ماء", wx, H * 0.8, { at: "b", d: 2, c: C.ctrl }); if (f > 0.7) T("درفلة على البارد", rx, H * 0.8, { at: "b", d: 2, c: C.ink, mw: W * 0.36 });
    });
    fade(g, vis(0.665, 0.835), () => {
      const f = seg(p, 0.685, 0.79), k = f * 4, n = min(3, floor(k)), u = cl(k - n, 0, 1), x = W / 2 + (n % 2 ? 1 - 2 * u : 2 * u - 1) * W * 0.2, h = lerp(14, 7, f) * z, l = lerp(0.13, 0.2, f) * W, yy = H * 0.54; box(g, x - l, yy - h / 2, 2 * l, h, 2, al, C.ink, 1.3); rolls(W / 2, yy, H * 0.075, (n % 2 ? 1 - u : u) * 9);
      const a = W * 0.14, w = W * 0.72, by = H * 0.79; line(g, [[a, by], [a + w, by]], C.muted, 3 * z); for (let i = 0; i < 9; i++) { const X = a + i * w / 8; line(g, [[X, by - 6 * z], [X, by + 6 * z]], C.muted, 1.6); label(g, String(i), X, by + 17 * z, { s: 13, mono: true, w: i === 4 && f === 1 ? 700 : 400, c: i === 4 && f === 1 ? C.accent : C.muted }); } const X = a + w * f / 2; line(g, [[a, by], [X, by]], C.accent, 5 * z); disc(g, X, by, 7 * z, C.accent, C.bg, 1.5);
      T("درفلة على البارد", W / 2 + H * 0.08, yy - H * 0.1, { at: "r", d: 8, c: C.ink }); T("لين", a, by - 8 * z, { at: "t", d: 3, c: C.muted }); T("أقسى", a + w, by - 8 * z, { at: "t", d: 3, c: C.muted });
    });
    // the edge of a clad sheet: a scratch through the layer, and which metal is eaten
    fade(g, clad, () => {
      const a = H * 0.44, b = H * 0.93, t = H * 0.085, pure = mix(C.ink, C.ctrl, 0.12), cx = W * 0.5, sc = seg(p, 0.88, 0.91), eat = seg(p, 0.92, 0.985), w = 13 * z, e = w + eat * 26 * z; g.fillStyle = mix(C.panel, C.struct, 0.5); g.fillRect(0, a, W, b - a); for (let i = 0; i < 70; i++) disc(g, rnd(i) * W, a + (b - a) * (0.24 + 0.52 * rnd(i + 90)), 3 * z, "#D9824A"); g.fillStyle = pure; g.fillRect(0, a, W, t); g.fillRect(0, b - t, W, t);
      if (sc) { const d = t + 9 * z; poly(g, [[cx - e, a - 2], [cx - lerp(w * 0.5, e * 0.8, eat), a + t], [cx - w * 0.45, a + t], [cx, a + d * sc], [cx + w * 0.45, a + t], [cx + lerp(w * 0.5, e * 0.8, eat), a + t], [cx + e, a - 2]], C.bg); line(g, [[cx - w * 0.45, a + t], [cx, a + d * sc], [cx + w * 0.45, a + t]], C.ink, 1.6); for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1; disc(g, cx + s * (e + (rnd(i) - 0.4) * 10 * z), a + rnd(i + 40) * t * 0.9, (1.5 + 2.5 * rnd(i + 8)) * z, alpha(C.caution, eat)); } }
      if (sc && sc < 1) line(g, [[cx, a + (t + 9 * z) * sc], [cx + 40 * z, a - 46 * z + 9 * z * sc]], C.ink, 3 * z); T("القلب", W / 2, H * 0.71, { at: "c", s: 16, c: C.ink }); T("كسوة نقية", W * 0.2, a, { at: "t", d: 5, c: C.ink }); if (eat > 0.5) T("الكسوة تتآكل بدلاً منه", cx + W * 0.08, a + t, { at: "b", d: 16 * z, c: C.caution, mw: W * 0.7 });
    });
  },
};
