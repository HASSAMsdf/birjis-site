// E129: one piece of wire on a bench, the same push all the time, an ammeter and a bar for the resistance. The wire gets twice as long (the current halves), then twice the section (the current comes
// back), then hot (it falls a little), then cold again with a corroded joint in it: one narrow place holds back the current everywhere.
import { cl, seg, lerp, alpha, mix, z1, tags, line, poly, disc, box, arrow, dial, pipe, fade, label } from "../draw.js";
const long = (p) => seg(p, 0.2, 0.3), thick = (p) => seg(p, 0.4, 0.49), hot = (p) => seg(p, 0.6, 0.69) - seg(p, 0.79, 0.83), bad = (p) => seg(p, 0.84, 0.92);
const R = (p) => (1 + long(p)) / (1 + thick(p)) * (1 + 0.3 * hot(p)) + 1.3 * bad(p), cur = (p) => 0.72 / R(p);
export default {
  id: "wire_bench", kind: "diagram", dur: 22,
  labels: { "السلك": "Wire", "ضعف الطول": "Twice the length", "ضعف المقطع": "Twice the section", "السلك ساخن": "Hot wire", "وصلة متآكلة": "Corroded joint", "المقاومة": "Resistance", "التيار": "Current", "الجهد نفسه": "Same voltage", "المقطع": "Section" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), I = cur(p), r = R(p), L = long(p), A = thick(p), h = hot(p), b = bad(p), cu = "#B8652A";
    let k = 0; for (let i = 0; i < 80; i++) k += cur(p * (i + 0.5) / 80) * p / 80; k *= 1500 * z;
    // the bench, its two clamps and the wire between them
    const x0 = 34 * z, full = W - 34 * z - x0, wl = full * (0.5 + 0.5 * L), x1 = x0 + wl, y = H * 0.27, rw = 13 * z * Math.sqrt(1 + A), by = y + 46 * z;
    box(g, 12 * z, by, W - 24 * z, 9 * z, 3, mix(C.panel, C.struct, 0.5), C.muted, 1.2); const n = 12; for (let i = 0; i <= n; i++) line(g, [[x0 + full * i / n, by + 9 * z], [x0 + full * i / n, by + (i % 6 ? 14 : 19) * z]], C.muted, 1.3);
    // leads: from the plus of the battery to the left clamp, from the right clamp through the ammeter back to the minus
    const ly = H - 60 * z, bx = 28 * z, bw = 62 * z, bh = 44 * z, dx = W * 0.5, dr = Math.min(52 * z, (H - by - 40 * z) * 0.4), dy = by + 34 * z + dr, low = H - 16 * z, thin = { w: 4 * z, gap: 22 * z, bare: true }, pl = [[bx + bw * 0.22, ly - 6 * z], [bx + bw * 0.22, by + 30 * z], [x0 - 18 * z, by + 30 * z], [x0 - 18 * z, y], [x0, y]], pr = [[x1, y], [x1 + 18 * z, y], [x1 + 18 * z, by + 30 * z], [dx + dr + 26 * z, by + 30 * z], [dx + dr + 26 * z, dy], [dx + dr, dy]], pb = [[dx - dr, dy], [dx - dr - 16 * z, dy], [dx - dr - 16 * z, low], [bx + bw * 0.78, low], [bx + bw * 0.78, ly - 6 * z]];
    for (const q of [pl, pr, pb]) { line(g, q, C.struct, 4 * z); pipe(g, q, C, C.accent, 1, k, thin); }
    for (const x of [x0, x1]) { box(g, x - 9 * z, y - 24 * z, 18 * z, by - y + 24 * z, 3, mix(C.panel, C.struct, 0.6), C.muted, 1.4); disc(g, x, y - 24 * z, 6 * z, C.struct, C.ink, 1.2); }
    // the wire: a tube with its section drawn at the right end; the heat is a glow, the joint a green-white waist
    const heat = mix(cu, C.accent, h * 0.75); if (h > 0.02) for (let i = 3; i > 0; i--) line(g, [[x0 + 12 * z, y], [x1 - 12 * z, y]], alpha(C.accent, 0.09 * h), 2 * rw + i * 9 * z); T.keep([x0 - 9 * z, y - Math.max(rw, 24 * z), wl + 18 * z, 2 * Math.max(rw, 24 * z)]);
    const xj = x0 + wl * 0.5, up = [], dn = []; for (let i = 0; i <= 60; i++) { const x = lerp(x0 + 9 * z, x1 - 9 * z, i / 60), w = rw * (1 - 0.72 * b * Math.exp(-(((x - xj) / (15 * z)) ** 2))); up.push([x, y - w]); dn.unshift([x, y + w]); } poly(g, [...up, ...dn], mix(C.bg, heat, 0.55), heat, 2);
    if (b > 0.02) fade(g, b, () => { for (let i = 0; i < 22; i++) { const a = i * 2.4, q = Math.sqrt(i / 22) * 19 * z; const X = xj + Math.cos(a) * q, Y = y + Math.sin(a) * q * 0.95; if (Math.abs(Y - y) > rw * 0.34) disc(g, X, Y, (3.4 + (i % 3)) * z, mix(C.sys, C.ink, 0.45)); } });
    // what moves in it: conventional current, left (plus) to right; the same number of drops, faster or slower
    const m = Math.round(wl / (24 * z)), rows = 1 + (A > 0.5 ? 1 : 0); for (let q = 0; q < rows; q++) for (let i = 0; i < m; i++) { const u = ((i + q * 0.5) / m + k * (rows > 1 ? 0.5 : 1) / wl) % 1, x = x0 + 9 * z + u * (wl - 18 * z), w = 1 - 0.72 * b * Math.exp(-(((x - xj) / (15 * z)) ** 2)); disc(g, x, y + (rows > 1 ? (q - 0.5) * rw * 0.9 * w : 0), 4.2 * z, C.accent); }
    // the section beside the wire's name, the battery, the two gauges
    const cx = W - 34 * z, cy = 26 * z; disc(g, cx, cy, rw, mix(C.bg, heat, 0.7), heat, 2); T.keep([cx - rw, cy - rw, 2 * rw, 2 * rw]); T("المقطع", cx - rw, cy, { at: "l", d: 5, c: C.muted });
    box(g, bx, ly, bw, bh, 4, mix(C.panel, C.hyd, 0.35), C.muted, 1.8); for (const [t, q] of [["+", 0.22], ["−", 0.78]]) { box(g, bx + bw * q - 4 * z, ly - 6 * z, 8 * z, 6 * z, 1, C.muted); label(g, t, bx + bw * q, ly + 13 * z, { s: 15 * z, w: 700, c: C.ink }); }
    dial(g, dx, dy, dr, cl(I, 0, 1), C, { c: C.accent }); const a = (135 + 270 * 0.72) * Math.PI / 180; fade(g, seg(p, 0.2, 0.24), () => line(g, [[dx + Math.cos(a) * dr * 0.62, dy + Math.sin(a) * dr * 0.62], [dx + Math.cos(a) * dr * 1.12, dy + Math.sin(a) * dr * 1.12]], C.ink, 2.4, { dash: [4, 3] }));
    T.keep([dx - dr, dy - dr, 2 * dr, 2 * dr]); T.keep([bx - 4, ly - 8 * z, bw + 8, bh + 8 * z]); T("التيار", dx, dy + dr, { at: "b", d: 2, c: C.accent });
    const gx = W - 52 * z, gh = 2 * dr, gy = dy - dr + 8 * z, gw = 24 * z; box(g, gx, gy, gw, gh, 5, mix(C.panel, C.bg, 0.4), C.muted, 1.4); const v = cl(r / 2.6, 0, 1); g.fillStyle = b > 0.5 ? C.power : C.sys; g.fillRect(gx + 3, gy + gh - 3 - (gh - 6) * v, gw - 6, (gh - 6) * v); line(g, [[gx - 6 * z, gy + gh - 3 - (gh - 6) / 2.6], [gx + gw + 6 * z, gy + gh - 3 - (gh - 6) / 2.6]], C.ink, 2, { dash: [4, 3] }); T.keep([gx, gy, gw, gh]); T("المقاومة", gx + gw / 2, gy + gh, { at: "b", d: 2, c: b > 0.5 ? C.power : C.sys });
    // what changed
    const say = (t, c) => T(t, x0 + wl / 2, y - Math.max(rw, 14 * z), { at: "t", d: 12 * z, c }); if (p < 0.2) say("السلك", C.ink); else if (p < 0.4) { say("ضعف الطول", C.accent); arrow(g, x0 + wl * 0.5 + 70 * z, y - 33 * z, x1, y - 33 * z, C.accent, 2.4, 9); arrow(g, x0 + wl * 0.5 - 70 * z, y - 33 * z, x0, y - 33 * z, C.accent, 2.4, 9); } else if (p < 0.6) say("ضعف المقطع", C.accent); else if (p < 0.8) say("السلك ساخن", C.accent); else if (b > 0.3) say("وصلة متآكلة", C.power);
    T("الجهد نفسه", bx + bw / 2, ly - 8 * z, { at: "t", d: 8 * z, c: C.hyd });
  },
};
