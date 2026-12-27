// E258: the identification tape of a fluid line (FAA-H-8083-30B, Figures 9-16 and 9-17). The tape is wrapped round a bare tube and gives a colour, a symbol and a word; dirt over the blue half
// makes the hydraulic band look like the oil band and the symbol decides; where the tape is repeated along a line; a plain red ring is the tube's alloy.
import { seg, mix, fit, z1, tags, line, box, poly, disc, fade } from "../draw.js";
import { label } from "../kit.js";
const RED = "#d8232a", YEL = "#efdc1c", BLU = "#2f96d2", INK = "#101012", Q = Math.PI / 2, K = { fuel: [RED, RED, "FUEL"], oil: [YEL, YEL, "LUBRICATION"], hyd: [BLU, YEL, "HYDRAULIC"] };
// the symbol of one row: shapes in u (across the strip, 0..1) and v (round the tube, in rows)
const star = (n, f, h) => Array.from({ length: n }, (_, i) => [0.5 + Math.cos(i * 4 * Q / n) * f(i), Math.sin(i * 4 * Q / n) * f(i) * h]), sq = (u, v) => [[u, v], [u + 0.5, v], [u + 0.5, v + 0.5], [u, v + 0.5]];
const SYM = { fuel: [star(8, (i) => (i % 2 ? 0.13 : 0.47), 1)], oil: [sq(0, -0.5), sq(0.5, 0)], hyd: [star(14, () => 0.37, 1.1)] };
export default {
  id: "band_three_signs", kind: "diagram", dur: 30,
  labels: { "ماذا في الداخل؟": "What is inside?", "لون": "Color", "رمز": "Symbol", "كلمة": "Word", "وقود": "Fuel", "زيت": "Oil", "هيدروليك": "Hydraulic", "وسخ": "Dirt", "يبدو كالزيت": "Looks like oil", "مربعات": "Squares", "دوائر": "Circles", "طرف الخط": "Line end", "حاجز": "Bulkhead", "في كل حيز": "In every compartment", "بجانب المرشح": "Beside the filter", "لون السبيكة": "Alloy color", "بلا رمز ولا كلمة": "No symbol, no word", "شريط السائل": "Fluid tape" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), wide = W / H > 1.35, E = wide ? 520 : 340, F = fit([0, 0, W, H], E, 322, 4), { s, X, Y, P } = F, st = p < 0.105 ? 0 : p < 0.305 ? 1 : p < 0.475 ? 2 : p < 0.615 ? 3 : p < 0.725 ? 4 : 5, A = (x, y, w, h, q, c, e = C.ink, l = 1.3) => box(g, X(x), Y(y), w * s, h * s, q * s, c, e, l * z), up = (t, x, y, c = C.accent, d = 6) => T(t, X(x), Y(y), { at: "t", d, c }), side = (t, x, y, c = C.ink, at = "r") => T(t, X(x), Y(y), { at, d: 5, c });
    // a cylinder lit from above, then its shaded paint
    const lit = (x, w, y, r, h, stops) => { const q = g.createLinearGradient(0, Y(y - r), 0, Y(y + r)); stops.forEach((c, i) => q.addColorStop([0, 0.27, 0.6, 1][i], c)); g.fillStyle = q; g.fillRect(X(x), Y(y - r), w * s, h * s); };
    const tube = (x0, x1, y, r) => { lit(x0, x1 - x0, y, r, 2 * r, [0.3, 0.95, 0.55, 0.16].map((k) => mix(C.panel, "#c4c9cf", k))); for (const m of [-r, r]) line(g, [P(x0, y + m), P(x1, y + m)], C.ink, 1.3 * z); }, shade = ["rgba(0,0,0,.42)", "rgba(255,255,255,.12)", "rgba(0,0,0,.08)", "rgba(0,0,0,.5)"];
    // the tape: colour part w, symbol strip m, laid on from the top over the near side as c goes 0..1; what is not on the tube yet hangs off it
    const tape = (k, x, y, r, w, m, c) => { if (c <= 0) return; const e = -Q + 2 * Q * c, end = Q + 1.1 * (1 - c), at = (u, v) => { v = Math.max(-Q, Math.min(end, v)); return P(x + u, y + r * (v <= e ? Math.sin(v) : Math.sin(e) + (v - e) * Math.cos(e))); }, q = (u0, u1, f) => poly(g, [at(u0, -Q), at(u1, -Q), at(u1, end), at(u0, end)], f);
      q(0, w / 2 + 0.3, K[k][0]); q(w / 2, w, K[k][1]); q(w, w + m, "#f6f6f4");
      for (let j = -3; j < 5; j++) { const v = j * 0.62, f = Math.cos(Math.min(v, e)); for (const a of SYM[k]) poly(g, a.map(([u, b]) => at(w + u * m, v + b * 0.62)), INK); if (f > 0.3 && v > -1.3 && v < end - 0.2) { g.save(); g.translate(...at(w / 2, v)); g.scale(1, f); label(g, K[k][2], 0, 0, { s: 11.5 * Math.max(1, s), w: 700, c: INK }); g.restore(); } }
      lit(x, w + m, y, r, r + Math.sin(e) * r, shade); line(g, [at(0, -Q), at(0, end), at(w + m, end), at(w + m, -Q)], C.bg, 1.2 * z); };
    const ys = [66, 168, 270], r = 34, bw = 98, bm = 26, x0 = wide ? 200 : 104, x2 = x0 + bw + bm, metal = mix(C.panel, C.struct, 0.75);
    fade(g, 1 - seg(p, 0.71, 0.735), () => {
      for (const y of ys) tube(-60, E + 60, y, r); tape("fuel", x0, 66, r, bw, bm, seg(p, 0.12, 0.23)); tape("oil", x0, 168, r, bw, bm, seg(p, 0.32, 0.38)); tape("hyd", x0, 270, r, bw, bm, seg(p, 0.38, 0.44));
      // dirt creeps over the blue half and most of the word
      const d = seg(p, 0.49, 0.565); if (d > 0) { g.save(); g.beginPath(); g.rect(0, Y(236), W, 68 * s); g.clip(); for (let i = 0; i < 60; i++) { const a = i / 60; if (a < d) disc(g, X(x0 - 2 + a * 53), Y(238 + ((i * 0.618) % 1) * 64), (10 + 4 * Math.sin(i * 2.3)) * s, i % 3 ? "#30271d" : "#3d3225"); } g.restore(); }
      if (st === 0) T("ماذا في الداخل؟", X(E / 2), Y(117), { at: "c", c: C.accent });
      if (st === 1 && p > 0.235) { up("لون", x0 + 24, 32); up("رمز", x2 - bm / 2, 32); T("كلمة", X(x0 + bw / 2), Y(100), { at: "b", d: 5, c: C.accent }); }
      [["وقود", 0.24], ["زيت", 0.38], ["هيدروليك", 0.44]].forEach(([t, a], i) => p > a && side(t, x0 - 8, ys[i], C.ink, "l")); if (st === 3 && d > 0.7) { up("وسخ", x0 + 24, 236, C.power); side("يبدو كالزيت", x2 + 4, 270, C.power); }
      if (st === 4) { for (const y of [168, 270]) A(x2 - bm - 3, y - r - 4, bm + 6, 2 * r + 8, 6, null, C.hyd, 3); side("مربعات", x2 + 6, 168, C.hyd); side("دوائر", x2 + 6, 270, C.hyd); }
    });
    // one long line through two bulkheads to a filter: where the tape is repeated
    fade(g, seg(p, 0.735, 0.76) - seg(p, 0.865, 0.88), () => { const y = 170, q = 21, k = wide ? 1.5 : 1, w = 31 + 6 * (k - 1), m = 11, B = [82, 156]; tube(12, E - 12, y, q); for (const x of [6, E - 20]) A(x, y - q - 5, 14, 2 * q + 10, 2, metal);
      for (const b of B) { A(b * k - 4, 88, 8, 170, 0, metal, C.muted); A(b * k - 7, y - q - 7, 14, 2 * q + 14, 3, mix(C.bg, C.ink, 0.3)); } const fx = 236 * k; A(fx - 15, y - q - 6, 30, 2 * q + 12, 4, metal); A(fx - 12, y + q + 6, 24, 48, 9, mix(C.panel, C.struct, 0.5));
      [45 * k, E - 45 * k, 119 * k, 193 * k].forEach((x, i) => tape("fuel", x - (w + m) / 2, y, q, w, m, seg(p, 0.75 + i * 0.02, 0.775 + i * 0.02))); up("طرف الخط", 45 * k, y - q, C.accent, 9); T("حاجز", X(82 * k), Y(258), { at: "b", d: 6, c: C.muted });
      if (p > 0.8) { line(g, [P(82 * k, 82), P(82 * k, 74), P(156 * k, 74), P(156 * k, 82)], C.accent, 2 * z); up("في كل حيز", 119 * k, 74); } if (p > 0.82) up("بجانب المرشح", 205 * k, y - q, C.accent, 9); });
    // a painted ring near the end of a bare tube, and the tape of a fluid
    fade(g, seg(p, 0.885, 0.905), () => { const x1 = E - 40, x = x1 - 96; tube(-60, x1, 104, r); line(g, [P(x1, 70), P(x1, 138)], C.ink, 2 * z); poly(g, [P(x, 70), P(x + 44, 70), P(x + 44, 138), P(x, 138)], RED); lit(x, 44, 104, r, 2 * r, shade); tube(-60, E + 60, 236, r); tape("fuel", x - 60, 236, r, bw, bm, 1); up("لون السبيكة", x + 22, 70); side("بلا رمز ولا كلمة", x - 6, 104, C.ink, "l"); up("شريط السائل", x + 2, 202, C.hyd); });
  },
};
