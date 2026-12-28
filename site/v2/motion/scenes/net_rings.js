// P279: the baggage space cut open behind the rear seat, on the real aircraft's outline, and the same space from above with its six rings. A loose bag jumps in a bump and lands farther aft; the net holds it when it is tied to the rings
// that belong to its place: area 1 low, area 1 high, area 2 (a shelf behind the FS 107 rings: the net closes its mouth), both areas. Places: the rings of the model (FS 90 and 107), the areas of the manual; the net's path is ours.
import { seg, segLin, lerp, alpha, mix, split, z1, tags, side, sideAt, line, arrow, box, disc, poly, fade } from "../draw.js";
const R = "baggage_tiedown_ring", SH = 11, TOP = 21.3, hop = (p, a, b) => Math.sin(Math.PI * segLin(p, a, b));
const ST = [0, 0.16, 0.37, 0.54, 0.69, 0.85], at = (p) => { let i = 0; while (i < 5 && p >= ST[i + 1]) i++; return i; };
export default {
  id: "net_rings", kind: "diagram", dur: 24,
  labels: { "المنطقة 1": "Area 1", "المنطقة 2": "Area 2", "الاثنتان معاً": "Both together", "هزة": "Bump", "حقيبة سائبة": "Loose bag", "مركز الثقل": "Center of gravity", "من الأعلى": "From above", "ست حلقات": "Six rings", "أربع حلقات": "Four rings", "المقعد الخلفي": "Rear seat", "أمامية": "Forward pair", "خلفية": "Aft pair", "تحت النافذة": "Window pair", "توقف مفاجئ": "Sudden stop" },
  facts: ["bag.area1_max", "bag.area2_max", "bag.total_max"],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.63), z = z1(W, H), T = tags(g, W, H, C, env), wide = B[0] > 0, i = at(p), K = Math.min(A[2] / 84, A[3] / 47);
    // the aircraft's own outline, so large that 17 inches between its two floor rings are 17 K
    const a0 = sideAt(R, 0, 0, 1000, 0, false, 0), f0 = sideAt(R, 0, 0, 1000, 0, false, 1), len = 1000 * 17 * K / (a0[0] - f0[0]), q = len / 1000, X0 = A[0] + A[2] / 2 - 104 * K, X = (f) => X0 + f * K, b0 = i === 1 ? 0.2 : 0.44, by = i === 1 || i === 2 ? hop(p, b0, b0 + 0.04) - 0.7 * hop(p, b0 + 0.022, b0 + 0.055) : 0, Y0 = A[1] + A[3] * 0.79 - by * 1.7 * K, Y = (h) => Y0 - h * K;
    const stop = i === 4 ? seg(p, 0.76, 0.785) * (1 - seg(p, 0.82, 0.845)) : 0;
    g.save(); g.beginPath(); g.rect(...A); g.clip(); side(g, X(90) - f0[0] * q, Y(0) - f0[1] * q, len, 0, C, { gear: false, ghost: true, hi: { rear_seat: C.struct } });
    // the floor of area 1, the raised shelf of area 2, the wall between
    const met = mix(C.panel, C.ink, 0.5), hl = i ? 0 : 0.2; const to = (n) => n.map(([f, h]) => [X(f), Y(h)]), S2 = [[108, SH], [142, SH], [142, TOP], [108, TOP]]; poly(g, to([[82, -0.6], [108, -0.6], [108, 25], [93, 27], [86, 9]]), alpha(C.sys, 0.13 + hl)); poly(g, to(S2), alpha(C.ctrl, 0.15 + hl)); line(g, to([[82, -0.6], [108, -0.6], ...S2, [108, 27]]), met, 2.6);
    // the bags
    const lift = i === 1 ? hop(p, 0.2, 0.285) * 9 : i === 2 ? hop(p, 0.44, 0.475) * 0.6 : 0, aft = i === 1 ? seg(p, 0.205, 0.285) * 10.2 : i === 2 ? 3.2 : 0, tall = i === 3, one = i < 4 || i === 5, two = i === 0 || i > 3;
    const bag = (f, h, w, t, c, r = 0) => { g.save(); g.translate(X(f + w / 2), Y(h + t / 2)); g.rotate(r); g.scale(K, K); box(g, -w / 2, -t / 2, w, t, 1.4, mix(C.panel, c, 0.55), c, 1.6 / K); line(g, [[-w / 2, -t * 0.12], [w / 2, -t * 0.12]], alpha(C.ink, 0.5), 1.2 / K); line(g, [[-1.8, -t / 2], [-1.3, -t / 2 - 1.3], [1.3, -t / 2 - 1.3], [1.8, -t / 2]], c, 1.6 / K); g.restore(); };
    const b1 = [87.4 + aft + (i > 1 ? 3.4 : 0), lift, i > 1 ? 12 : 10, tall ? 20 : 9], b2 = [116 - 10.7 * stop, SH, 12, 7.6]; if (i === 1 && p > 0.29) fade(g, 0.3, () => bag(87.4, 0, 10, 9, C.sys)); if (one) bag(...b1, i === 1 ? C.accent : C.sys, i === 1 ? 0.5 * hop(p, 0.21, 0.28) : 0); if (two) bag(...b2, C.ctrl);
    // the net: from ring to ring round the bag, crossed threads over its side; before area 2 it is seen edge on. The rings that it uses are lit
    const mesh = (P, cx, cy, m) => { g.save(); g.beginPath(); P.forEach((v) => g.lineTo(...v)); g.clip(); for (let j = -2 * m; j < 2 * m; j += 2.7 * K) for (const s of [m, -m]) line(g, [[cx + j - m, cy - s], [cx + j + m, cy + s]], alpha(C.accent, 0.5), 1); g.restore(); };
    const F = [90, 0.9], L = [107, 0.9], U = [107, 24.3], on = seg(p, ST[i] + 0.015, ST[i] + 0.06), e = 106.7 - 1.9 * stop, n1 = i > 1 && i !== 4, n2 = i > 3, top = tall ? 20.6 : 9.5;
    if (i > 1) fade(g, on, () => { if (n1) { const P = to([F, [b1[0] - 0.4, top], [b1[0] + 12.4, top], tall ? U : L]); mesh([...P, [X(107), Y(0.9)]], X(98), Y(10), 14 * K); line(g, P, C.accent, 3.2); } if (n2) { line(g, to([L, [e, 11.5], [e, 19], U]), C.accent, 3.2); for (let k = 3; k < 22; k += 2.4) line(g, to([[e - 0.6, k + 1], [e + 0.6, k]]), C.accent, 1.4); } });
    const lit = [n1, i > 1 && !tall, i > 2], ring = (x, y, k) => { const c = lit[k] ? C.accent : C.muted; if (lit[k]) disc(g, x, y, 7 * z * on, alpha(c, 0.25)); disc(g, x, y, 3.6 * z, mix(C.bg, c, lit[k] ? 0.5 : 0), c, 1.8 * z); }; [F, L, U].forEach((v, k) => ring(X(v[0]), Y(v[1]), k)); g.restore();
    // names and arrows
    const two2 = (t, k, f, h, c) => { T(t, X(f), Y(h), { at: "c", c }); T(env.fact(k), X(f), Y(h) - 23 * z, { raw: true, at: "c", w: 700 }); };
    if (i === 0) { T("المقعد الخلفي", X(76), Y(33), { at: "t", d: 6 * z, c: C.muted }); two2("المنطقة 1", "bag.area1_max", 99, 13, C.sys); two2("المنطقة 2", "bag.area2_max", 125, TOP + 4, C.ctrl); }
    if (i === 1) { if (p > 0.195 && p < 0.27) { arrow(g, X(74), Y(4), X(74), Y(15), C.power, 3.4, 11); T("هزة", X(74), Y(16), { at: "t", d: 4, c: C.power }); } T("حقيبة سائبة", X(103), Y(23), { at: "t", d: 8 * z, c: C.accent }); if (p > 0.285) { arrow(g, X(92), Y(-5.4), X(104), Y(-5.4), C.accent, 3, 10); arrow(g, X(66), Y(33), X(78), Y(33), C.power, 3.4, 11); T("مركز الثقل", X(72), Y(33), { at: "t", d: 9 * z, c: C.power }); } }
    if (i === 4 && stop > 0.2) { arrow(g, X(128), Y(TOP + 6), X(114), Y(TOP + 6), C.power, 3.4, 11); T("توقف مفاجئ", X(121), Y(TOP + 6), { at: "t", d: 8 * z, c: C.power }); }
    if (i === 5) two2("الاثنتان معاً", "bag.total_max", 122, TOP + 5, C.accent);
    if (i > 1 && i < 5) { const nm = (t, v, s) => T(t, X(v[0]), Y(v[1]), { at: s, d: 10 * z, c: C.accent }); if (n1) nm("أمامية", F, "b"); if (!tall) nm("خلفية", L, "br"); if (i > 2 && !stop) nm("تحت النافذة", U, "rt"); }
    // from above: the floor that narrows aft, the six rings, the net over the same place
    line(g, wide ? [[B[0], 8], [B[0], H - 8]] : [[8, B[1]], [W - 8, B[1]]], C.line, 1.4); const k = Math.min((B[2] - (wide ? 16 : 118 * z)) / 62, (B[3] - (wide ? 60 * z : 18)) / 38), px = (f) => B[0] + 8 + (f - 81) * k, cy = B[1] + B[3] * (wide ? 0.55 : 0.5), py = (v) => cy + v * k, w = (f) => lerp(17.6, 11.6, (f - 82) / 60);
    for (const [a, b, c] of [[82, 108, C.sys], [108, 142, C.ctrl]]) poly(g, [[px(a), py(-w(a))], [px(b), py(-w(b))], [px(b), py(w(b))], [px(a), py(w(a))]], alpha(c, 0.17), met, 2);
    for (const [on, b, c] of [[one, b1, i === 1 ? C.accent : C.sys], [two, b2, C.ctrl]]) if (on) box(g, px(b[0]), py(-8), b[2] * k, 16 * k, 4, mix(C.panel, c, 0.55), c, 1.6);
    if (i > 1) fade(g, on, () => { const v = tall ? 14.8 : 11.4, P = [[90, -15], [107, -v], [107, v], [90, 15], [90, -15]].map((q) => [px(q[0]), py(q[1])]); if (n1) { mesh(P, px(98), cy, 20 * k); line(g, P, C.accent, 2.2); } if (n2) line(g, [[107, -14.8], [e - 0.7, -8], [e - 0.7, 8], [107, 14.8]].map((q) => [px(q[0]), py(q[1])]), C.accent, 4); });
    for (const s of [-1, 1]) [[90, 15], [107, 11.4], [107, 14.8]].forEach(([f, v], k) => ring(px(f), py(v * s), k));
    const tx = wide ? B[0] + B[2] / 2 : (px(142) + W) / 2, ty = wide ? B[1] + 16 * z : cy; T("من الأعلى", tx, wide ? ty : ty - 13 * z, { at: "c", c: C.muted, w: 500 }); T(i > 1 && i < 5 ? "أربع حلقات" : "ست حلقات", tx, wide ? B[1] + B[3] - 16 * z : ty + 13 * z, { at: "c", c: C.ink });
  },
};
