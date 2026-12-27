// P244: who sends what to whom. One sky with four neighbours, and two displays under it: yours and the controller's. Each neighbour reaches your display by another road: straight from its own broadcast, through the ground station
// that repeats the other link, from the radar that heard a transponder, or not at all (a balloon). Then you go down behind a hill: the roads through the ground close without a word, only the direct one is left. Places are drawn, not measured.
import { cl, seg, lerp, alpha, mix, z1, split, tags, side, plane, line, disc, box, poly, label, sky, land, fade } from "../draw.js";
const N = [[0.13, 0.24], [0.87, 0.19], [0.88, 0.56], [0.61, 0.2]];
export default {
  id: "who_is_heard", kind: "flight", dur: 30,
  labels: { "طائرتك": "Your airplane", "محطة أرضية": "Ground station", "رادار": "Radar", "شاشتك": "Your display", "شاشة المراقب": "Controller's display", "الوصلة نفسها": "Same link", "وصلة أخرى": "Another link", "مرسل مجيب فقط": "Transponder only", "لا بث ولا جواب": "No broadcast, no reply", "خارج التغطية": "Out of coverage" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), [A, B] = split(W, H, 0.62), wide = B[1] === 0, X = (u) => A[0] + u * A[2], Y = (v) => A[1] + v * A[3], gy = Y(0.88), low = seg(p, 0.83, 0.9), lost = seg(p, 0.875, 0.895), k = [seg(p, 0.17, 0.2), seg(p, 0.34, 0.37), seg(p, 0.51, 0.54), seg(p, 0.68, 0.71)], step = p < 0.17 ? 0 : p < 0.34 ? 1 : p < 0.51 ? 2 : p < 0.68 ? 3 : p < 0.84 ? 4 : 5;
    const ou = lerp(0.46, 0.15, low), O = [X(ou), Y(lerp(0.5, 0.74, low))], col = [C.ctrl, C.hyd, C.sys, C.muted], P = N.map(([u, v], i) => [X(u) + (i === 3 ? 0 : (0.5 - p) * 10 * (i ? 1 : -1) * z), Y(v)]), st = [X(0.62), gy - A[3] * 0.2], ra = [X(0.81), gy - 20 * z];
    g.save(); g.beginPath(); g.rect(...A); g.clip(); sky(g, A[0], A[1], A[2], gy - A[1], C, { top: 0.1, low: 0.28 });
    // the messages: rings to every side for a broadcast, a dotted road with a running dot for each path that ends on your display
    const rings = (q, c, a = 1) => { for (let i = 0; i < 3; i++) { const u = (p * 16 + i / 3) % 1; disc(g, ...q, (12 + 66 * u) * z, null, alpha(c, 0.75 * a * (1 - u)), 2); } }, road = (a, b, c, o, n = 0) => { if (o < 0.02) return; line(g, [a, b], alpha(c, 0.75 * o), 2, { dash: [4, 5] }); const u = (p * 18 + n) % 1; disc(g, lerp(a[0], b[0], u), lerp(a[1], b[1], u), 3.6 * z, alpha(c, o)); }, on = (i) => k[i] * (step === i + 1 || step === 5 ? 1 : 0.28), gnd = 1 - lost;
    rings(O, C.accent, step === 0 ? 1 : 0.35); if (k[0]) rings(P[0], col[0], on(0)); if (k[1]) rings(P[1], col[1], on(1));
    road(O, st, C.accent, (step ? 0.4 : 1) * gnd); road(P[0], O, col[0], on(0)); road(P[1], st, col[1], on(1)); road(st, O, col[1], on(1) * gnd, 0.3); road(ra, P[2], col[2], on(2)); road(P[2], ra, col[2], on(2), 0.5); road(st, O, col[2], on(2) * gnd, 0.65);
    // the ground: a hill, the station, the radar
    poly(g, [[X(0.2), gy], [X(0.27), Y(0.76)], [X(0.32), Y(0.64)], [X(0.355), Y(0.61)], [X(0.4), Y(0.66)], [X(0.47), Y(0.8)], [X(0.53), gy]], mix(C.bg, C.hyd, 0.3), mix(C.bg, C.hyd, 0.55), 2); land(g, A[0], gy, A[2], A[1] + A[3] - gy, C);
    road([ra[0], gy + 5 * z], [st[0], gy + 5 * z], col[2], on(2));
    const m = 6 * z; poly(g, [[st[0] - m, gy], [st[0] + m, gy], [st[0], st[1]]], alpha(C.struct, 0.35), C.ink, 1.6); for (const h of [0.3, 0.6]) line(g, [[st[0] - m * (1 - h), lerp(gy, st[1], h)], [st[0] + m * (1 - h), lerp(gy, st[1], h)]], C.ink, 1.3); disc(g, ...st, 3.6 * z, C.accent, C.ink, 1.3);
    line(g, [[ra[0], gy], ra], C.ink, 3); const rw = 15 * z * Math.cos(p * 60); poly(g, [[ra[0] - rw, ra[1] - 5 * z], [ra[0] + rw, ra[1] - 5 * z], [ra[0] + rw * 0.8, ra[1] + 4 * z], [ra[0] - rw * 0.8, ra[1] + 4 * z]], mix(C.panel, C.sys, 0.6), C.sys, 1.6);
    // the four neighbours and you
    const hi = (c) => ({ hi: { fuselage: c, wing: c } }), num = (i) => label(g, String(i + 1), P[i][0] + (i ? 0 : 6) * z, P[i][1] - 17 * z, { s: cl(13 * z, 12, 17), w: 700, mono: true, c: i > 2 ? C.ink : col[i] }), L = A[2] * 0.15;
    for (const i of [0, 1, 2]) { side(g, ...P[i], L, 0, C, { flip: !i, ...hi(k[i] ? col[i] : C.muted) }); num(i); }
    const [bx, by] = P[3], r = 13 * z; poly(g, [[bx - r * 0.8, by + r * 0.55], [bx + r * 0.8, by + r * 0.55], [bx + r * 0.22, by + r * 1.5], [bx - r * 0.22, by + r * 1.5]], mix(C.panel, C.struct, 0.6), C.ink, 1.5); disc(g, bx, by, r, mix(C.panel, C.struct, 0.6), C.ink, 1.5); box(g, bx - r * 0.24, by + r * 1.75, r * 0.48, r * 0.4, 1, C.struct, C.ink, 1.2); label(g, "4", bx, by, { s: cl(13 * z, 12, 17), w: 700, mono: true, c: C.ink });
    if (step === 4) { line(g, [[O[0], O[1] - 8 * z], [bx - r, by + r]], alpha(C.accent, k[3]), 2.2, { dash: [2, 5] }); disc(g, bx, by + r * 0.5, r * 2.1, null, alpha(C.accent, k[3]), 2.2); }
    side(g, ...O, A[2] * 0.19, -9 * low * (1 - seg(p, 0.9, 0.94)), C, hi(C.ink)); g.restore();
    // two displays
    const R = wide ? Math.min(B[2] * 0.4, B[3] * 0.19) : Math.min(B[3] * 0.38, B[2] * 0.2), D = wide ? [[B[0] + B[2] / 2, B[1] + B[3] * 0.28], [B[0] + B[2] / 2, B[1] + B[3] * 0.76]] : [[B[0] + B[2] * 0.25, B[1] + B[3] * 0.58], [B[0] + B[2] * 0.75, B[1] + B[3] * 0.58]];
    D.forEach((c, j) => { box(g, c[0] - R * 1.45, c[1] - R, R * 2.9, R * 2, 8, "#000000", j ? C.muted : C.accent, 2); label(g, env.t(j ? "شاشة المراقب" : "شاشتك"), c[0], c[1] - R - 11 * z, { s: T.fs, w: 700, c: j ? C.ink : C.accent });
      const sym = (u, v, t, col, o) => fade(g, o, () => { const x = c[0] + cl(u, -1.2, 1.2) * R, y = c[1] + v * R, q = 10.5 * z; poly(g, [[x, y - q], [x + q, y], [x, y + q], [x - q, y]], mix("#000000", col, 0.35), col, 1.8); if (t) label(g, t, x, y, { s: cl(11.5 * z, 11, 15), w: 700, mono: true, c: C.ink }); });
      for (const i of [0, 1, 2]) sym((N[i][0] - (j ? 0.5 : ou)) * 2.5, [-0.45, -0.55, 0.45][i], String(i + 1), k[i] ? col[i] : C.muted, j ? lerp(0.5, 1, k[i]) : k[i] * (i ? gnd : 1));
      if (j) { if (gnd > 0.02) fade(g, gnd, () => plane(g, c[0] + (ou - 0.5) * 2.5 * R, c[1] + 0.12 * R, Math.PI, 8 * z, C.accent)); } else plane(g, ...c, Math.PI, 8 * z, C.ink); });
    // names: only what this step speaks about
    if (step === 0) { T("طائرتك", O[0], O[1], { at: "tb", d: 22 * z }); T("محطة أرضية", st[0], gy, { at: "b", d: 2 }); } if (step === 1) T("الوصلة نفسها", ...P[0], { at: "b", d: 14 * z, c: col[0] }); if (step === 2) { T("وصلة أخرى", ...P[1], { at: "b", d: 14 * z, c: col[1] }); T("محطة أرضية", st[0], gy, { at: "b", d: 2 }); }
    if (step === 3) { T("مرسل مجيب فقط", ...P[2], { at: wide ? "l" : "t", d: 25 * z, c: col[2] }); T("رادار", ra[0], gy, { at: "b", d: 4 }); } if (step === 4) T("لا بث ولا جواب", bx, by + r * 2.6, { at: "b", d: 6 * z }); if (step === 5 && lost > 0.5) T("خارج التغطية", O[0], O[1], { at: "tb", d: 20 * z, c: C.caution });
  },
};
