// E212: the cutter parts the filter can from its plate, the pleated paper unfolds and shows what it held, a magnet takes the ferrous bits, a lens sorts the rest, and today's find is laid beside last time's.
import { cl, seg, lerp, alpha, mix, z1, tags, disc, poly, line, box, lens, fade, label } from "../draw.js";
// the bits caught in the paper: place on the unfolded sheet, kind
const BITS = Array.from({ length: 30 }, (_, i) => [0.04 + 0.92 * ((i * 0.7549 + 0.2) % 1), 0.1 + 0.8 * ((i * 0.5698 + 0.4) % 1), i % 3 === 0 ? "fe" : i % 5 === 1 ? "c" : "nf", i]);
const bit = (g, x, y, t, s, i, C) => { if (t === "fe") { const a = i * 1.3; line(g, [[x - Math.cos(a) * 3.4 * s, y - Math.sin(a) * 3.4 * s], [x + Math.cos(a) * 3.4 * s, y + Math.sin(a) * 3.4 * s]], C.ink, 2.4 * s); }
  else if (t === "nf") { disc(g, x, y, 1.7 * s, C.accent); line(g, [[x - 3.2 * s, y], [x + 3.2 * s, y]], alpha(C.accent, 0.7), 0.9 * s); line(g, [[x, y - 3.2 * s], [x, y + 3.2 * s]], alpha(C.accent, 0.7), 0.9 * s); }
  else poly(g, [0, 1, 2, 3, 4].map((k) => { const a = k * 1.257 + i, r = (k % 2 ? 3.4 : 4.6) * s; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; }), C.bg, C.muted, 0.9 * s); };
export default {
  id: "filter_unfolds", kind: "diagram", dur: 20,
  labels: { "شفرة القطع": "Cutting blade", "القاعدة": "Mounting plate", "ورق مطوي": "Folded paper", "ورق مفرود": "Unfolded paper", "المغناطيس": "Magnet", "معدن حديدي": "Ferrous metal", "معدن غير حديدي": "Nonferrous metal", "كربون": "Carbon", "المرة السابقة": "Last time", "هذه المرة": "This time" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), cx = W / 2, cw = Math.min(W * 0.4, H * 0.46), ch = cw * 1.12, y0 = H * 0.5 - ch * 0.4, metal = mix(C.panel, C.struct, 0.62), paper = mix(C.panel, C.struct, 0.5);
    const cut = seg(p, 0.05, 0.14), off = seg(p, 0.145, 0.185), bare = seg(p, 0.2, 0.26), open = seg(p, 0.27, 0.38), end = seg(p, 0.8, 0.84);
    // the paper: a zigzag of pleats that grows from the can's width to the stage's
    if (p > 0.19 && end < 1) fade(g, Math.min(1, bare * 3) * (1 - end), () => {
      const n = 26, w = lerp(cw * 0.86, W * 0.92, open), h = lerp(ch * 0.8, Math.min(H * 0.56, W * 0.6), open), x0 = cx - w / 2, y1 = lerp(y0 + ch * 0.1, H * 0.53 - h / 2, open), am = lerp(7, 1.5, open) * z;
      for (let i = 0; i < n; i++) { const a = i % 2 ? am : 0, b = i % 2 ? 0 : am, xa = x0 + w * i / n, xb = x0 + w * (i + 1) / n + 0.4; poly(g, [[xa, y1 + a], [xb, y1 + b], [xb, y1 + h + b], [xa, y1 + h + a]], i % 2 ? mix(paper, C.bg, lerp(0.5, 0.18, open)) : paper); }
      T.keep([x0, y1, w, h]);
      const mx = lerp(W * 1.06, W * 0.13, seg(p, 0.44, 0.58)), my = y1 + h * 0.06 - 16 * z, on = seg(p, 0.42, 0.45);
      const L = seg(p, 0.64, 0.68), R = Math.min(W * 0.27, H * 0.34), lx = W * 0.5, ly = y1 + h * 0.48;
      BITS.forEach(([u, v, t, i]) => { const X = x0 + w * u, Y = y1 + am + h * v, k = t === "fe" ? Math.max(seg((X - mx) / (W * 0.2), 0.05, 0.75), seg(p, 0.56, 0.595)) : 0; if (open < 0.15) return; g.save(); g.globalAlpha *= seg(open, 0.15, 0.8); bit(g, lerp(X, mx + ((i * 7) % 11 - 5) * 3.6 * z, k), lerp(Y, my + 15 * z + (i % 4) * 2.4 * z, k), t, 1.15 * z, i, C); g.restore(); });
      if (on > 0) { fade(g, on, () => { const m = 26 * z; box(g, mx - m, my - 12 * z, m * 2, 24 * z, 4, mix(C.panel, C.ctrl, 0.75), C.ctrl); box(g, mx + m * 0.45, my - 12 * z, m * 0.55, 24 * z, 3, C.struct); box(g, mx - m, my - 12 * z, m * 0.55, 24 * z, 3, C.struct); }); T.keep([mx - 26 * z, my - 12 * z, 52 * z, 36 * z]); }
      if (L > 0) { fade(g, L, () => lens(g, lx, ly, R, C, () => { g.fillStyle = paper; g.fillRect(lx - R, ly - R, 2 * R, 2 * R); for (let i = -3; i < 4; i++) line(g, [[lx + i * R * 0.42, ly - R], [lx + i * R * 0.42, ly + R]], alpha(C.bg, 0.35), 2); [[-0.5, -0.36, 1], [-0.2, -0.62, 2], [-0.62, 0.1, 4], [-0.26, -0.1, 5], [-0.42, 0.5, 7]].forEach(([a, b, i]) => bit(g, lx + a * R, ly + b * R, "nf", 2.6 * z, i, C)); [[0.36, -0.34, 2], [0.56, 0.16, 5], [0.2, 0.46, 9]].forEach(([a, b, i]) => bit(g, lx + a * R, ly + b * R, "c", 3.4 * z, i, C)); })); T.keep([lx - R, ly - R, 2 * R, 2 * R]); }
      if (p > 0.215 && p < 0.29) T("ورق مطوي", cx + w / 2, y1 + h / 2, { at: "rb", d: 10 }); if (open > 0.9 && p < 0.43) T("ورق مفرود", cx, y1 + h, { at: "b", d: 8, c: C.muted });
      if (p > 0.55 && p < 0.65) { T("المغناطيس", mx, my - 12 * z, { at: "tr", d: 6 }); T("معدن حديدي", mx + 26 * z, my + 18 * z, { at: "r", d: 8, c: C.ink }); }
      if (L > 0.9) { T("معدن غير حديدي", lx - R * 0.5, ly - R * 0.95, { at: "tT", d: 8, c: C.accent, mw: W * 0.46 }); T("كربون", lx + R * 0.2, ly + R * 0.98, { at: "bB", d: 8 }); }
    });
    // the can in the cutter: the plate stays on the tool, the can goes round, the blade follows the seam
    if (p < 0.25) { const drop = bare * ch * 1.15, up = off * 24 * z, s = y0 + ch * 0.1, x0 = cx - cw / 2, a = cut * Math.PI * 2;
      fade(g, 1 - seg(p, 0.215, 0.245), () => { g.save(); g.translate(0, drop); box(g, x0, s, cw, ch * 0.92, 10 * z, metal, C.muted); for (let i = 0; i < 5; i++) { const q = a + i * 1.257, c = Math.cos(q); if (c > 0) { const X = cx + Math.sin(q) * cw * 0.49; line(g, [[X, s + ch * 0.1], [X, s + ch * 0.84]], alpha(C.bg, 0.45 * c), 3 * z); } } box(g, cx - cw * 0.14, s + ch * 0.92, cw * 0.28, ch * 0.08, 2, metal, C.muted); g.restore(); });
      fade(g, 1 - seg(p, 0.2, 0.225), () => { g.save(); g.translate(0, -up); box(g, x0 - 3 * z, y0, cw + 6 * z, ch * 0.1, 4, mix(metal, C.ink, 0.2), C.ink); line(g, [[cx, y0], [cx, y0 - ch * 0.17]], C.struct, 11 * z, { cap: "butt" }); box(g, x0 - cw * 0.34, y0 - ch * 0.24, cw * 1.0, ch * 0.1, 3, mix(C.panel, C.ctrl, 0.5), C.muted); g.restore();
        const bx = x0 - lerp(cw * 0.12, 1, seg(p, 0.015, 0.045)) - off * 8 * z; g.save(); g.translate(0, -up); box(g, x0 - cw * 0.34, y0 - ch * 0.16, cw * 0.1, ch * 0.34, 3, mix(C.panel, C.ctrl, 0.5), C.muted); g.restore(); const by = s; line(g, [[x0 - cw * 0.42, by - up], [bx - 12 * z, by - up]], C.struct, 8 * z, { cap: "butt" }); box(g, x0 - cw * 0.5, by - 13 * z - up, 11 * z, 26 * z, 3, C.struct, C.muted); poly(g, [[bx - 14 * z, by - 9 * z - up], [bx, by - up], [bx - 14 * z, by + 9 * z - up]], C.accent);
        if (cut > 0 && off < 0.1) line(g, [[x0 + cw * 0.01, s], [x0 + cw * cl(cut * 1.02, 0, 1), s]], C.accent, 2.6); T.keep([x0 - cw * 0.5, y0 - ch * 0.26 - up, cw * 1.52, ch * 1.3]);
        T("شفرة القطع", x0 - cw * 0.28, s + 14 * z - up, { at: "bB", d: 10, c: C.accent, lead: true }); if (off > 0.5) T("القاعدة", cx + cw / 2, y0 + ch * 0.05 - up, { at: "r", d: 12 }); }); }
    // the two finds side by side
    if (end > 0) fade(g, end, () => { const wide = W / H > 1.9, m = 12 * z, pw = (W - 3 * m) / 2, top = 30 * z, hh = H - top - m, now = seg(p, 0.86, 0.95);
      ["المرة السابقة", "هذه المرة"].forEach((t, k) => { const X = m + (env.lang === "en" ? k : 1 - k) * (pw + m); label(g, env.t(t), X + pw / 2, top / 2 + 3, { s: T.fs + 1, w: 700, c: k ? C.accent : C.ink }); box(g, X, top, pw, hh, 5, paper, k ? C.accent : C.muted, k ? 2.2 : 1.4); const u = k ? now : 1;
        ["fe", "nf", "c"].forEach((ty, r) => { const Y = top + hh * (r + 0.5) / 3; if (r) line(g, [[X + 6, top + hh * r / 3], [X + pw - 6, top + hh * r / 3]], alpha(C.bg, 0.5), 1.4); const cnt = [k ? 6 : 0, 5, 3][r]; for (let i = 0; i < cnt * u; i++) bit(g, X + pw * (0.17 + 0.66 * ((i * 0.618 + r * 0.2) % 1)), Y - hh * 0.03 + hh * 0.13 * (((i * 0.45) % 1) - 0.5), ty, (ty === "fe" ? 2.5 : 1.8) * z, i, C); if (!cnt) label(g, "0", X + pw / 2, Y - 5, { s: T.fs + 6, w: 700, mono: true, c: alpha(C.ink, 0.6) });
          label(g, env.t(["معدن حديدي", "معدن غير حديدي", "كربون"][r]), X + pw / 2, top + hh * (r + 1) / 3 - 11 * (wide ? 0.95 : 1), { s: wide ? 12 : T.fs, c: C.ink, mw: pw - 10 }); }); }); });
  },
};
