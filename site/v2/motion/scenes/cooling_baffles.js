// E070: the nose cut from the side. Air is trapped above the cylinders by the cowling, the baffles and their seal, is pushed down through the fins and leaves at the bottom rear;
// the seal on the rear baffle bends towards the high pressure (the air shuts it) or away from it (the air opens it, leaks past, and the cylinder heats up).
import { seg, lerp, alpha, mix, split, fit, z1, tags, path, line, curve, poly, disc, box, bar, arrow, D2R } from "../draw.js";
const arc = (x, y, r, a, b) => [0, 1, 2, 3, 4, 5, 6].map((i) => { const t = lerp(a, b, i / 6) * D2R; return [x + Math.cos(t) * r, y + Math.sin(t) * r]; });
export default {
  id: "cooling_baffles", kind: "flow", dur: 20,
  labels: { "ضغط عالٍ": "High pressure", "ضغط أقل": "Lower pressure", "الغطاء": "Cowling", "الحاجز": "Baffle", "المانع": "Seal", "حرارة الأسطوانة": "Cylinder heat", "المخرج": "Air exit", "المدخل": "Air inlet", "تسرب": "Leak" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, [A, B] = split(W, H, wide ? 0.71 : 0.62), z = z1(W, H), T = tags(g, W, H, C, env), F = fit(A, 116, 74, 8), { P, s } = F, Q = (q) => q.map((v) => P(...v)), k = p * 1500;
    const fill = seg(p, 0.02, 0.2), down = seg(p, 0.2, 0.32), out = seg(p, 0.7, 0.78), leak = seg(p, 0.77, 0.83), heat = seg(p, 0.8, 0.97), cy = [[42, 38], [68, 38]], R = 10, wall = mix(C.panel, C.struct, 0.75);
    // the seal: from the baffle's top edge to the cowling; o -1 bent forward (into the high pressure), +1 bent aft, pushed off the cowling by `gap`
    const seal = (o, gap) => curve([[0, 0], [o * 0.8, -3.4], [o * 3.6, -6.2 + gap], [o * 8, -6.9 + gap * 1.5]], 6), o = lerp(-1, 1, out);
    // the two zones and the shell of the cowling, the firewall behind it
    const up = [[4, 17], [12, 9], [30, 6.5], [81, 6], [81, 38], [28, 38], [6, 34]], low = [[28, 38], [82, 38], [84, 14], [98, 6], [98, 58], [104, 72], [84, 69], [34, 64], [12, 52], [8, 37]];
    poly(g, Q(low), alpha(C.sys, 0.05 + 0.05 * down)); poly(g, Q(up), alpha(C.sys, 0.08 + 0.34 * fill - 0.1 * leak));
    const L = 2.6 * s; line(g, Q(curve([[4, 17], [6, 12], [14, 8], [30, 6], [98, 6], [114, 9]])), wall, L); line(g, Q(curve([[4, 34], [6, 46], [16, 56], [36, 64], [84, 69]])), wall, L); line(g, Q([[98, 6], [98, 58], [114, 61]]), wall, L);
    // moving air: streaks along a path given in the drawing's units
    const flow = (pts, a, c, w = 2.1) => { if (a < 0.03) return; const q = path(Q(curve(pts, 6))), n = Math.max(2, Math.round(q.len / 24)); for (let i = 0; i < n; i++) { const u = (i / n + (k * z / q.len) / 3) % 1, m = q.part(u, Math.min(1, u + 9 * z / q.len)); line(g, m, alpha(c, a * Math.min(1, 6 * u, 7 * (1 - u))), w * z); } };
    const a = Math.max(0.12, down) * fill; for (const [i, [x, y]] of cy.entries()) for (const d of [-1, 1]) flow([[-2, 20 + i * 5 + d * 2], [18, 18 + i * 1.5 + d], [x + d * 7, 20 + d], [x + d * 11.6, 32], ...arc(x, y, 11.6, d < 0 ? 180 : 0, 90 - d * 14).slice(1), [x + 4, 56], [82, 63], [94, 67], [108, 76]], a * (i ? 1 - 0.75 * leak : 1), C.sys);
    flow([[-2, 17], [20, 13], [60, 11], [80, 9], [86, 8.6], [91, 14], [92, 36], [92, 58], [97, 68], [108, 77]], leak, C.accent, 3);
    if (p < 0.24) for (const y of [22, 28]) flow([[-2, y], [20, y - 6], [50, y - 7], [76, y - 6]], 1 - down, C.sys);
    // the cylinders seen from their heads, with their fins, and the sheet metal wrapped round them
    for (const [i, [x, y]] of cy.entries()) { const [X, Y] = P(x, y), h = i ? heat : 0, c = mix(mix(C.panel, C.struct, 0.8), C.power, h); for (let j = 0; j < 28; j++) { const t = j / 28 * 360 * D2R; line(g, [[X + Math.cos(t) * 5 * s, Y + Math.sin(t) * 5 * s], [X + Math.cos(t) * R * s, Y + Math.sin(t) * R * s]], c, 1.1 * s, { cap: "butt" }); } disc(g, X, Y, 5.6 * s, mix(C.panel, c, 0.55), c, 1.2);
      for (const [u, v] of [[178, 118], [2, 62]]) line(g, Q(arc(x, y, 13, u, v)), C.ink, 1.1 * s); }
    line(g, Q([[5, 35], [29, 38]]), C.ink, 1.1 * s); const bx = 82, sl = (X, Y, m, w) => line(g, seal(o, leak * 2.4).map(([u, v]) => [X + u * m, Y + v * m]), C.accent, w); line(g, Q([[81, 38], [bx, 36], [bx, 14.4]]), C.ink, 1.1 * s); sl(...P(bx, 14.4), s, 1.7 * s);
    // the seal, near: the cowling above, the baffle below, the high pressure on the left
    const G = wide ? [B[0] + 4, H * 0.1, B[2] - 14, Math.min(B[2] * 0.98, H * 0.5)] : [W * 0.35, B[1] + 6, W * 0.62, B[3] - 14], m = Math.min(G[2] / 30, G[3] / 19), X = G[0] + G[2] / 2, Y0 = G[1] + 2.6 * m, Yb = Y0 + 7.4 * m;
    const zp = P(bx, 9); line(g, [zp, [wide ? G[0] : G[0] + G[2] * 0.62, wide ? G[1] + G[3] * 0.35 : G[1]]], alpha(C.accent, 0.5), 1.2, { dash: [3, 4] }); disc(g, ...zp, 7.6 * s, null, C.accent, 1.5);
    box(g, ...G, 9, C.bg, C.muted, 1.4); g.save(); g.beginPath(); g.rect(...G); g.clip(); g.fillStyle = alpha(C.sys, 0.3 * fill); g.fillRect(G[0], Y0, G[2] / 2, G[3]); g.fillStyle = wall; g.fillRect(G[0], G[1], G[2], 2 * m); line(g, [[X, Yb], [X, G[1] + G[3]]], C.ink, 1.3 * m); sl(X, Yb, m, 1.5 * m);
    // the push of the air on the seal: up against the cowling, or off it
    const push = seg(p, 0.46, 0.54); if (push > 0.05) for (const j of [0.35, 0.62, 0.9]) { const e = seal(o, leak * 2.4), q = e[Math.floor(j * (e.length - 1))], x = X + q[0] * m, y = Yb + q[1] * m, dx = o < 0 ? 0.25 : 0.55, dy = o < 0 ? -1 : 0.85; arrow(g, x - dx * 5 * m, y - dy * (o < 0 ? 5 : 3) * m, x - dx * 0.9 * m, y - dy * 0.9 * m, alpha(C.sys, push * Math.abs(o)), 2.4, 8); }
    if (leak > 0.05) { const q = path(curve([[X - 13 * m, Y0 + 1.6 * m], [X - 4 * m, Y0 + 0.9 * m], [X + 4 * m, Y0 + 0.7 * m], [X + 10 * m, Y0 + 1.4 * m], [X + 13 * m, Y0 + 5 * m]])); for (let i = 0; i < 6; i++) { const u = (i / 6 + k / 900) % 1; line(g, q.part(u, Math.min(1, u + 0.09)), alpha(C.accent, leak), 3 * z); } } g.restore();
    T.keep([G[0], G[1], G[2], 2 * m]); T.keep([X - 1.5 * m, Y0, 3 * m, G[3] - 3 * m]);
    // names, and the heat of the rear cylinder
    const bh = wide ? H * 0.2 : B[3] * 0.56, bxx = wide ? G[0] + G[2] * 0.5 : W * 0.17, by = wide ? H * 0.68 : B[1] + 10; bar(g, bxx - 9 * z, by, 18 * z, bh, 0.42 + 0.48 * heat, C, { up: true, c: heat > 0.3 ? C.power : C.hyd }); T.keep([bxx - 12 * z, by, 24 * z, bh]); T("حرارة الأسطوانة", bxx, by + bh, { at: "b", d: 4, c: heat > 0.3 ? C.power : C.muted, mw: W * 0.3 });
    T("الحاجز", X + m, G[1] + G[3] - 11 * z, { at: "r", d: 6 }); T("المانع", X, G[1] + G[3] - 11 * z, { at: "l", d: 12, c: C.accent });
    if (p < 0.46) { if (fill > 0.6) T("ضغط عالٍ", ...P(24, 17), { at: "c", c: C.sys }); if (down > 0.6) { T("ضغط أقل", ...P(24, 53), { at: "c", c: C.muted }); T("المخرج", ...P(84, 73), { at: "lt", d: 4, c: C.muted }); } if (p < 0.217) T("المدخل", ...P(6, 26), { at: "r", d: 2, c: C.muted }); } if (leak > 0.6) T("تسرب", ...P(92, 28), { at: "rl", d: 10, c: C.accent });
  },
};
