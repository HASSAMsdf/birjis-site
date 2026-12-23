// E069: the engine on its mount. The loads that pass through it; rubber between metal; the isolators' axes meet about the engine's centre of gravity, so it rocks about it and little reaches the structure;
// sagged rubber: the engine drops and tilts nose down (drawn larger than life), the gap behind the spinner closes at the bottom and the exhaust touches its opening.
import { seg, alpha, mix, split, fit, z1, tags, path, line, curve, poly, disc, box, arrow, fade, D2R } from "../draw.js";
// the engine's parts and how far each one is ahead of its centre of gravity, m: a small turn is then a rise or fall that grows with the distance
const FWD = { crankcase: 0, cylinder_assembly: 0, rocker_box_cover: 0, oil_sump_screen: 0, accessory_housing: -0.4, intake_pipe: 0, magnetos: -0.4, oil_filter: -0.4, starter_motor: 0.3, intercylinder_baffle: 0, exhaust_riser: 0, muffler_heat_shroud: 0, tailpipe: -0.2, spinner: 0.5, propeller: 0.5 }, ENG = Object.keys(FWD), two = (W, H) => split(W, H, W > H * 1.35 ? 0.42 : 0.5), sagOf = (p) => seg(p, 0.76, 0.9), vib = (p) => seg(p, 0.5, 0.54) - seg(p, 0.7, 0.74), rock = (p) => vib(p) * Math.sin(p * 260);
export default {
  id: "engine_mount", kind: "model", dur: 24, three: "aircraft",
  labels: { "الوزن": "Weight", "الدفع": "Thrust", "رد فعل العزم": "Torque reaction", "المروحة": "Propeller", "مطاط": "Rubber", "معدن": "Metal", "مركز الثقل": "Center of gravity", "المحرك": "Engine", "الهيكل": "Structure", "الفراغ واسع": "Wide gap", "الفراغ ضيق": "Narrow gap", "العادم يلامس": "Exhaust touches" },
  facts: [],
  rect: (W, H) => two(W, H)[0],
  view: (p, C) => ({ only: [...ENG, "engine_mount", "firewall", ...(p > 0.75 ? ["cowling_baffling"] : [])], ghost: p > 0.75 ? ["cowling_baffling"] : [], glow: { engine_mount: C.accent }, move: Object.fromEntries(ENG.map((i) => [i, [0, (0.025 * rock(p) - 0.1 * sagOf(p)) * FWD[i] - 0.06 * sagOf(p), 0]])), cam: { fit: ["propeller", "firewall"], dir: [0.4, 0.18, -1], k: 0.86, fov: 26 } }),
  over(g, W, H, p, C, env) {
    const [, B] = two(W, H), z = z1(W, H), T = tags(g, W, H, C, env), wide = B[0] > 0, sag = sagOf(p), v = vib(p), load = 1 - seg(p, 0.2, 0.25), iso = seg(p, 0.24, 0.29), foc = seg(p, 0.46, 0.51) - seg(p, 0.72, 0.76);
    line(g, wide ? [[B[0], 12], [B[0], H - 12]] : [[12, B[1]], [W - 12, B[1]]], C.line, 1);
    // the loads on the real engine. The propeller turns clockwise seen from the cabin: its near (left) side goes up; the reaction pushes the near side of the engine down
    const cc = env.at("crankcase"), sp = env.at("spinner");
    if (cc && load > 0.02) fade(g, load, () => { const R = Math.hypot(cc[0] - sp[0], cc[1] - sp[1]) * 0.5, ring = (c, r, a, b) => Array.from({ length: 25 }, (_, i) => { const t = (a + (b - a) * i / 24) * D2R; return [c[0] + 0.37 * r * Math.sin(t), c[1] - r * Math.cos(t) + 0.17 * r * Math.sin(t)]; }), arc = (c, r, a, b, col, w) => { line(g, ring(c, r, 0, 360), alpha(col, 0.22), w * 0.6); const q = ring(c, r, a, b), e = q[24], f = q[22]; line(g, q.slice(0, 23), col, w); arrow(g, f[0], f[1], e[0] + (e[0] - f[0]) * 0.4, e[1] + (e[1] - f[1]) * 0.4, col, w, 11 * z); };
      const mid = [cc[0] + R * 0.35, cc[1]], u = seg(p, 0.02, 0.1); arc([sp[0] + R * 0.2, sp[1]], R * 0.72, 165, 165 - 135 * u, C.muted, 2.6 * z); arc(mid, R, 15, 15 + 145 * u, C.accent, 3.6 * z);
      const wy = cc[1] + R * 1.75; arrow(g, cc[0] - R * 0.35, cc[1], cc[0] - R * 0.35, wy, C.ink, 3.6 * z, 12 * z); arrow(g, sp[0] - R * 0.3, sp[1], Math.max(8, sp[0] - R * 1.15), sp[1], C.hyd, 3.6 * z, 12 * z);
      T("الوزن", cc[0] - R * 0.35, wy, { at: "lb", d: 6 }); T("الدفع", sp[0] - R * 0.75, sp[1], { at: "bt", d: 9, c: C.hyd }); T("المروحة", sp[0] + R * 0.2, sp[1] - R * 0.72, { at: "tr", d: 6, c: C.muted }); T("رد فعل العزم", mid[0], mid[1] - R, { at: "rTt", d: 9, c: C.accent }); });
    // the same engine from the side, the mount cut open
    const F = fit(B, 114, 60, 5), { P, s } = F, Q = (a) => a.map((q) => P(...q)), wall = mix(C.panel, C.struct, 0.7), G = [40, 25], r = rock(p) * 2.4 * D2R, th = -5 * sag * D2R, cur = (x, y) => { let X = G[0] + (x - G[0]) * Math.cos(r) - (y - G[1]) * Math.sin(r), Y = G[1] + (x - G[0]) * Math.sin(r) + (y - G[1]) * Math.cos(r); X -= 65; Y -= 25; return [65 + X * Math.cos(th) - Y * Math.sin(th), 25 + X * Math.sin(th) + Y * Math.cos(th)]; }, E = (a) => a.map((q) => P(...cur(...q)));
    poly(g, Q([[90, 3], [112, 6], [112, 48], [90, 48]]), alpha(C.struct, 0.16)); line(g, Q([[90, 3], [90, 48]]), C.ink, 2 * s);
    line(g, Q(curve([[16, 20], [16, 12], [26, 6], [55, 4], [88, 3]], 6)), C.struct, 1.5 * s); line(g, Q(curve([[16, 30], [16, 38], [26, 44], [43.6, 46]], 6)), C.struct, 1.5 * s); line(g, Q([[53, 46.6], [88, 48]]), C.struct, 1.5 * s);
    const tubes = [[[66, 13], [90, 8]], [[66, 37], [90, 43]], [[66, 37], [90, 10]], [[66, 13], [66, 37]]]; tubes.forEach((q) => line(g, Q(q), mix(C.struct, C.accent, load), 1.5 * s)); for (const y of [8, 43]) box(g, ...P(88.4, y - 2), 3.2 * s, 4 * s, 1, C.ink);
    // engine: spinner, propeller, case, two of its cylinders, the exhaust
    const body = mix(C.panel, C.struct, 0.45); line(g, E([[44, 35], [44.5, 41], [48.6, 46], [50.6, 54]]), sag > 0.6 ? C.accent : C.struct, 3 * s); line(g, E([[11, 4], [11, 46]]), C.muted, 1.6 * s); poly(g, E([...curve([[13.6, 14], [8, 16], [3, 21], [1.5, 25], [3, 29], [8, 34], [13.6, 36]], 5)]), mix(C.panel, C.ink, 0.35), C.ink, 1.4); line(g, E([[13.6, 25], [24, 25]]), C.struct, 3 * s);
    poly(g, E([[22, 15], [52, 13], [56, 16], [56, 34], [52, 36], [22, 34]]), body, C.muted, 1.5); for (const x of [31, 45]) disc(g, ...P(...cur(x, 24)), 6.4 * s, mix(C.panel, C.struct, 0.2), C.muted, 1.4);
    // an isolator above and one below: metal, rubber, metal; its axis points at the centre of gravity
    for (const k of [-1, 1]) { const m = [66, 25 + 12 * k], L = Math.hypot(G[0] - m[0], G[1] - m[1]), d = [(G[0] - m[0]) / L, (G[1] - m[1]) / L], n = [-d[1], d[0]], q = (a, b) => [m[0] + d[0] * a + n[0] * b, m[1] + d[1] * a + n[1] * b];
      if (foc > 0.02) fade(g, foc, () => line(g, [P(...q(-9, 0)), P(...cur(...q(L, 0)))], C.ink, 1.6, { dash: [6, 5] }));
      line(g, E([q(9, 0), q(14, 0)]), C.muted, 4 * s); poly(g, [...Q([q(1.5, -5), q(1.5, 5)]), ...E([q(7.5, 4.4), q(7.5, -4.4)])], C.accent, C.bg, 1); line(g, Q([q(0.6, -5.4), q(0.6, 5.4)]), C.ink, 1.8 * s); line(g, E([q(8.4, -5), q(8.4, 5)]), C.ink, 1.8 * s);
      if (load > 0.05) { const w = path([P(...cur(...q(12, 0))), P(...q(0, 0)), P(90, 25 + 17.5 * k)]); for (let i = 0; i < 4; i++) { const h = w.at((p * 9 + i / 4) % 1); disc(g, h.x, h.y, 2.6 * z, alpha(C.ink, load)); } }
      if (iso > 0.5 && p < 0.46 && k > 0) { for (const [t, a, x, c] of [["مطاط", 4.5, 51, C.accent], ["معدن", 0.6, 74, C.ink]]) { const e = P(x, 51); line(g, [P(...q(a, 3.5)), e], c, 1.4); T(t, ...e, { at: "b", d: 2, c }); } } }
    if (foc > 0.02) { const c = P(...cur(...G)); fade(g, foc, () => { disc(g, ...c, 2.4 * s, C.ink); for (const a of [0, Math.PI]) { g.fillStyle = C.bg; g.beginPath(); g.moveTo(...c); g.arc(...c, 1.9 * s, a, a + Math.PI / 2); g.fill(); } }); if (foc > 0.6) T("مركز الثقل", c[0], c[1] - 8 * s, { at: "t", d: 0 }); }
    // what the engine does and what reaches the structure
    if (v > 0.02) fade(g, v, () => { for (const [x, a, c] of [[18, 2.4, C.accent], [90, 0.4, C.hyd]]) line(g, Array.from({ length: 41 }, (_, i) => P(x + i * 0.5, 52 + a * Math.sin(i * 0.95 + p * 260))), c, 2.2 * z); T("المحرك", ...P(28, 55), { at: "b", d: 0, c: C.accent }); T("الهيكل", ...P(100, 55), { at: "b", d: 0, c: C.hyd }); });
    if (sag > 0.7) { const a = cur(13.6, 14); line(g, Q([[a[0] + 0.5, 19], [15.3, 19]]), C.hyd, 1.6 * s); disc(g, ...P(15, 37), 1.5 * s, C.power); disc(g, ...P(53, 46.4), 2 * s, null, C.power, 2.4); T("الفراغ واسع", ...P(19, 13), { at: "r", d: 2, c: C.hyd }); T("الفراغ ضيق", ...P(16, 42), { at: "b", d: 5, c: C.power }); T("العادم يلامس", ...P(56, 50), { at: "b", d: 5, c: C.power }); }
  },
};
