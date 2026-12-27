// E227: the wire chart read once. A finger goes from the length across to the slanted line of the current and down between two wires; the thinner one loses too much voltage and the lamp is dim, the thicker one is under the ceiling. Then the length is doubled and the answer moves to a thicker wire, as on the real chart.
// The chart is the real law: the resistance of a wire halves with every three sizes, so the longest run is 2^((10 - n) / 3) times that of size 10. No number is drawn.
import { seg, lerp, cl, alpha, mix, z1, tags, line, box, disc, arrow, lamp, tick, cross, hand, fade } from "../draw.js";
const N0 = 19, N1 = 2, U = (n) => (N0 - n) / (N0 - N1), run = (n, i) => (10 - n) / 3 - 0.01 - i, at0 = 0.333, size = (y) => 10 - 3 * (y + 0.01);   // run: log2 of the length over that of size 10 at the lesson's current; i: log2 of the current over it
export default {
  id: "wire_chart_trace", kind: "diagram", dur: 24,
  labels: { "الطول": "Length", "ضعف الطول": "Twice the length", "تيارك": "Your current", "أرفع": "Thinner", "أغلظ": "Thicker", "السقف": "Ceiling", "الجهد الضائع": "Voltage lost" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const T = tags(g, W, H, C, env), z = z1(W, H), wide = W / H > 1.35, room = seg(p, 0.43, 0.46), a = wide ? [Math.max(58 * z, 62), 24 * z, W * lerp(0.97, 0.6, room) - Math.max(66 * z, 70), H - Math.max(74 * z, 66)] : [60 * z, 22 * z, W - 74 * z, H * 0.52], b = wide ? [W * 0.64, H * 0.12, W * 0.33, H * 0.76] : [14 * z, H * 0.755, W - 28 * z, H * 0.225];
    const Y0 = -2.6, Y1 = 2.4, X = (n) => a[0] + U(n) * a[2], Y = (y) => a[1] + a[3] * (1 - (y - Y0) / (Y1 - Y0)), yb = a[1] + a[3], sy = yb + 17 * z;
    box(g, a[0], a[1], a[2], a[3], 3, mix(C.bg, C.panel, 0.6), C.muted, 1.5);
    for (let i = 1; i < 10; i++) line(g, [[a[0], lerp(a[1], yb, i / 10)], [a[0] + a[2], lerp(a[1], yb, i / 10)]], C.line, 1, { dash: [2, 3] }); for (let n = N0 - 1; n > N1; n -= 2) line(g, [[X(n), a[1]], [X(n), yb]], C.line, 1);
    // the slanted lines, one for each current; the student's own is lit
    const slant = (i, c, w) => { const q = []; for (let k = 0; k <= 60; k++) { const n = lerp(N0, N1, k / 60), y = run(n, i); if (y >= Y0 && y <= Y1) q.push([X(n), Y(y)]); } if (q.length > 1) line(g, q, c, w); };
    for (const i of [-4.3, -3.6, -3, -2.3, -1.6, -1, -0.5, 0.6, 1.3, 1.9, 2.6]) slant(i, alpha(C.struct, 0.55), 1.4); const lit = seg(p, 0.16, 0.2); slant(0, mix(C.struct, C.accent, lit), 1.4 + 2 * lit);
    // the wires along the bottom in section, thin to thick
    const rad = (n) => 2.1 * z * Math.pow(2, (18 - n) / 8.2), wire = (x, y, n, c, k = 1) => { const r = rad(n) * k; disc(g, x, y, r * 1.45, mix(C.panel, c, 0.35), c, 1.1); disc(g, x, y, r, mix(C.panel, C.accent, 0.75)); };
    const two = p > 0.38 && p < 0.77; for (let n = 18; n > N1; n -= 2) wire(X(n), sy, n, two && n === 10 && p > 0.55 ? C.power : two && n === 8 && p > 0.7 ? C.hyd : C.muted);
    // the finger's way: right to the current, down to the wires
    const way = (y, u1, u2, k) => { const n = size(y), x = X(n); fade(g, k, () => { line(g, [[a[0], Y(y)], [lerp(a[0], x, u1), Y(y)]], C.accent, 2.6, { dash: [8, 5] }); if (u1 > 0.99) { line(g, [[x, Y(y)], [x, lerp(Y(y), yb, u2)]], C.accent, 2.6, { dash: [8, 5] }); disc(g, x, Y(y), 4.5 * z, C.bg, C.accent, 2.2); } }); return u2 > 0 ? [x, lerp(Y(y), yb, u2)] : [lerp(a[0], x, u1), Y(y)]; };
    const dbl = seg(p, 0.77, 0.79), f1 = way(at0, seg(p, 0.15, 0.27), seg(p, 0.31, 0.41), 1 - 0.65 * dbl), f2 = dbl > 0 ? way(at0 + 1, seg(p, 0.82, 0.87), seg(p, 0.88, 0.93), dbl) : null; if (dbl > 0) arrow(g, a[0] - 9 * z, Y(at0), a[0] - 9 * z, lerp(Y(at0), Y(at0 + 1), seg(p, 0.78, 0.82)), C.accent, 2.4, 8);
    // what the two wires do: the lamp at the end, and the voltage lost on the way against the ceiling
    const row = (k, n, lost, on) => { const u = seg(p, on, on + 0.06), h = b[3] / 2, y = b[1] + h * (k + 0.5), c = lost > 1 ? C.power : C.hyd, x0 = b[0] + 20 * z, lw = b[2] * 0.36; if (u <= 0) return; fade(g, u, () => {
      if (wide) { const yw = y - h * 0.12, xl = b[0] + b[2] - 20 * z; wire(x0, yw, n, c, 1.5); line(g, [[x0 + rad(n) * 2.2, yw], [xl, yw]], mix(C.panel, C.accent, 0.75), rad(n) * 1.5); lamp(g, xl, yw, 11 * z, C.accent, lost > 1 ? 0.3 : 0.95, C); } else { wire(x0, y, n, c, 1.3); line(g, [[x0 + rad(n) * 2, y], [x0 + lw, y]], mix(C.panel, C.accent, 0.75), rad(n) * 1.5); lamp(g, x0 + lw, y, 9 * z, C.accent, lost > 1 ? 0.3 : 0.95, C); }
      const bx = wide ? b[0] + 4 : x0 + lw + 30 * z, bw = wide ? b[2] - 34 * z : b[0] + b[2] - bx - 28 * z, by = wide ? y + h * 0.16 : y - 6 * z, m = bx + bw * 0.62, v = lost * 0.62 * seg(p, on + 0.03, on + 0.1);
      box(g, bx, by, bw, 12 * z, 3, C.panel, C.muted, 1.2); g.fillStyle = c; g.fillRect(bx + 1, by + 1, bw * v, 12 * z - 2); line(g, [[m, by - 5 * z], [m, by + 17 * z]], C.ink, 2.2); const e = seg(p, on + 0.1, on + 0.12); if (e > 0) (lost > 1 ? cross : tick)(g, bx + bw + 15 * z, by + 6 * z, 9 * z * e, C);
      if (!k) { T("السقف", m, by - 5 * z, { at: "t", d: wide ? 2 : 0 }); T("الجهد الضائع", bx + bw * (wide ? 0.2 : 0.3), wide ? by - 1 : by + 12 * z, { at: wide ? "t" : "b", d: 3, c: wide ? C.muted : C.ink, mw: bw * (wide ? 0.5 : 0.6) }); } }); };
    if (p < 0.77) { row(0, 10, 1.26, 0.45); row(1, 8, 0.7, 0.6); } else fade(g, dbl, () => { const y = b[1] + b[3] / 2, x0 = b[0] + 24 * z, x1 = b[0] + b[2] - 18 * z, u = seg(p, 0.78, 0.84), xm = lerp((x0 + x1) / 2, x1, u), n = lerp(8, 6, seg(p, 0.92, 0.95)); wire(x0, y, n, C.hyd, 1.6); line(g, [[x0 + 14 * z, y], [xm, y]], mix(C.panel, C.accent, 0.75), rad(n) * 1.6); lamp(g, xm, y, 11 * z, C.accent, lerp(0.95, 0.4, u) + 0.55 * seg(p, 0.92, 0.95), C); });
    // names
    T.keep([a[0], Y(at0) - 4, X(9) - a[0], 8]); const big = Y(at0 + (dbl > 0.5 ? 1 : 0)); T(dbl > 0.5 ? "ضعف الطول" : "الطول", a[0] + (dbl > 0.5 ? 6 : -4), dbl > 0.5 ? big : big, dbl > 0.5 ? { at: "t", d: 5, c: C.accent, w: 700 } : { at: "l", d: 4, c: C.accent, w: 700, mw: a[0] - 10 });
    if (lit > 0.5 && p < 0.77) T("تيارك", X(6.1), Y(run(6.1, 0)), { at: "l", d: 16, c: C.accent, w: 700 });
    T("أرفع", X(18), sy + 5 * z, { at: "b", d: 6 * z, c: two ? C.ink : C.muted }); T("أغلظ", X(4), sy + 5 * z, { at: "b", d: 8 * z, c: two ? C.ink : C.muted }); arrow(g, X(14), sy + 18 * z, X(8), sy + 18 * z, C.muted, 1.6, 7);
    const F = f2 && p > 0.8 ? f2 : f1; if (p < 0.45 || (p > 0.8 && p < 0.96)) hand(g, F[0], F[1], 24 * z, C);
  },
};
