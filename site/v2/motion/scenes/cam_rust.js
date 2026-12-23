// E065: from an airplane that sits to metal in the filter. The crank turns the cam at half its speed, the other way (two gears that mesh); oil wets both. Weeks without running: the oil drains to the sump,
// water condenses, rust starts on the cam and the lifters; the engine runs again, the surface spalls, and the oil carries the particles to the filter. The section and the lens are our own drawing of the idea.
import { seg, segLin, lerp, alpha, mix, z1, tags, cog, line, arrow, disc, box, poly, pipe, lens, fade, fit, D2R, PI2 } from "../draw.js";
const ST = 0.62, turn = (p) => 900 * segLin(p, 0, 0.19) + 1500 * segLin(p, ST, 1), film = (p) => 1 - seg(p, 0.21, 0.36) + seg(p, ST, ST + 0.05), rnd = (i) => (Math.sin(i * 91.7) * 437.5 + 1000) % 1;
const chip = (g, x, y, r, i, C) => poly(g, [0, 1.7, 3.5, 4.9].map((u) => [x + Math.cos(u + i) * r, y + Math.sin(u + i) * r * 0.7]), C.ink, C.accent, 1);
export default {
  id: "cam_rust", kind: "model", dur: 26, three: "aircraft",
  labels: { "عمود الكامات": "Camshaft", "عمود المرفق": "Crankshaft", "حوض الزيت": "Oil sump", "نصف السرعة": "Half speed", "أسابيع بلا تشغيل": "Weeks not run", "الزيت ينزل": "Oil drains", "ماء متكثف": "Water drops", "صدأ": "Rust", "تقشّر السطح": "Spalling", "برادة": "Metal particles", "المرشح": "Filter", "عنصر المرشح": "Filter element" },
  facts: [],
  rect: (W, H) => { const w = Math.min(W * 0.43, H * 0.8); return W / H > 1.35 ? [W * 0.22 - w / 2, 0, w, H * 0.52] : [0, 0, W * 0.52, H * 0.42]; },
  view: (p, C) => ({ only: ["crankcase", "crankshaft", "camshaft", "oil_sump_screen"], ghost: ["crankcase"], glow: { camshaft: p > 0.5 ? C.power : C.accent, crankshaft: C.sys, oil_sump_screen: C.struct }, cam: { fit: ["crankshaft", "crankcase", "oil_sump_screen"], dir: [lerp(0.75, 1.1, p), 0.35, 1], k: 0.98, fov: 28 } }),
  over(g, W, H, p, C, env) {
    const wide = W / H > 1.35, z = z1(W, H), T = tags(g, W, H, C, env), F = fit(wide ? [W * 0.5, 0, W * 0.5, H] : [W * 0.04, H * 0.42, W * 0.96, H * 0.58], wide ? 250 : 212, 212, 4), k = F.s, P = F.P, A = turn(p), run = p < 0.19 || p > ST, f = film(p), wet = seg(p, 0.41, 0.49) * (1 - seg(p, ST, ST + 0.04)), rust = seg(p, 0.47, 0.58), sp = seg(p, 0.65, 0.76), oil = C.caution, st = mix(C.panel, C.struct, 0.75), bad = mix(st, C.power, 0.75 * rust), act = (a, b) => p > a && p < b;
    // crankcase, sump and its oil; the pipe through the filter and back to the top
    box(g, ...P(25, 4), 130 * k, 156 * k, 8, mix(C.bg, C.struct, 0.12), C.muted, 2); const lv = 0.42 + 0.22 * (1 - f); box(g, ...P(40, 160), 100 * k, 46 * k, 5, C.bg, C.muted, 2); g.fillStyle = alpha(oil, 0.5); g.fillRect(...P(42, 204 - 42 * lv), 96 * k, 42 * lv * k);
    for (const q of [[[140, 196], [186, 196], [186, 150]], [[186, 74], [186, 22], [150, 22]]]) pipe(g, q.map((e) => P(...e)), C, oil, run ? 1 : 0, A * 0.35 * k, { w: 5 * k, gap: 16 * k });
    // two gears that mesh: the small one on the crank, the big one on the cam
    const cam = [90, 50], cr = [90, 110]; g.save(); g.globalAlpha *= 0.4; cog(g, ...P(...cr), 21.5 * k, -A * D2R, 12, C, C.sys); cog(g, ...P(...cam), 41.5 * k, (A / 2 + 7.5) * D2R, 24, C); g.restore();
    const a = -A * D2R, pin = [cr[0] + 24 * Math.cos(a), cr[1] + 24 * Math.sin(a)]; line(g, [P(...pin), P(cr[0] - 17 * Math.cos(a), cr[1] - 17 * Math.sin(a))], C.sys, 15 * k); disc(g, ...P(...cr), 11 * k, st, C.ink); disc(g, ...P(...pin), 7 * k, C.ink);
    // the cam pushes the lifters out, one side then the other
    const t = A / 2 * D2R, bump = (u) => { const d = Math.atan2(Math.sin(u), Math.cos(u)); return Math.abs(d) < 1.05 ? Math.cos(d / 1.05 * Math.PI / 2) ** 2 : 0; }, q = []; for (const m of [-1, 1]) { const mv = 11 * bump(t - (m > 0 ? 0 : Math.PI)), x = cam[0] + m * (14.5 + mv); box(g, ...P(m > 0 ? x : x - 26, 41), 26 * k, 18 * k, 3, bad, f > 0.1 ? mix(C.muted, oil, f) : C.muted, 1 + 2 * f); line(g, [P(x + m * 26, 50), P(cam[0] + m * 84, 50)], C.muted, 4 * k); }
    for (let i = 0; i < 60; i++) { const u = i / 60 * PI2, R = 14 + 11 * bump(u - t); q.push(P(cam[0] + Math.cos(u) * R, cam[1] + Math.sin(u) * R)); } poly(g, q, bad, f > 0.1 ? mix(C.ink, oil, f) : C.ink, 1.2 + 2.4 * f); disc(g, ...P(...cam), 5 * k, C.bg, C.ink, 1.2);
    // oil running off, water beads on the cold walls, particles falling into the sump and carried to the filter
    if (act(0.2, 0.42)) for (let i = 0; i < 9; i++) { const v = segLin(p, 0.2 + i * 0.013, 0.31 + i * 0.013); if (v > 0 && v < 1) disc(g, ...P(62 + rnd(i) * 56, lerp(62, 176, v * v)), 2.6 * k, oil); }
    if (wet > 0.02) for (let i = 0; i < 15; i++) disc(g, ...P(33 + i * 8, 9 + 30 * rnd(i * 3) ** 6), (1.6 + rnd(i) * 1.8) * k * wet, C.ctrl);
    if (sp > 0) for (let i = 0; i < 10; i++) { const v = segLin(p, 0.66 + i * 0.012, 0.75 + i * 0.012), t = 0.78 + i * 0.012, b = segLin(p, t + 0.05, t + 0.08); if (v > 0) chip(g, ...P(lerp(70 + rnd(i) * 48, 186, segLin(p, t, t + 0.05)) + (rnd(i + 4) - 0.5) * 20 * b, lerp(lerp(66, 196, v * v), 80 + rnd(i) * 62, b)), 3 * k, i, C); }
    box(g, ...P(171, 74), 30 * k, 76 * k, 5, alpha(oil, p > 0.8 ? 0.22 : 0.08), p > 0.8 ? C.accent : C.muted, 2); for (let i = 1; i < 5; i++) line(g, [P(171 + i * 6, 80), P(171 + i * 6, 144)], alpha(C.ink, 0.3), 1);
    // the lens: the cam's face under the lifter, then the opened filter element
    const r = H * (wide ? 0.21 : 0.175), lx = W * (wide ? 0.24 : 0.76), ly = H * (wide ? 0.76 : 0.2), el = seg(p, 0.86, 0.9), src = el > 0.5 ? P(171, 110) : P(wide ? 66 : 104, 48); line(g, [src, wide ? [lx + r, ly] : [lx, ly + r]], alpha(C.accent, 0.5), 1.4, { dash: [4, 4] });
    lens(g, lx, ly, r, C, () => {
      const Y = ly + r * 0.12, sh = (A / 900 * r * 5) % (r * 2.4); g.fillStyle = mix(C.panel, C.struct, 0.55); g.fillRect(lx - r, ly - r, 2 * r, r * 0.86); g.fillStyle = st; g.fillRect(lx - r, Y, 2 * r, r); g.fillStyle = alpha(oil, 0.75); g.fillRect(lx - r, Y - r * 0.26 * f, 2 * r, r * 0.26 * f);
      for (let i = 0; i < 12; i++) { const x = lx - r * 1.2 + ((i * 0.2 * r + sh) % (r * 2.4)), n = r * (0.07 + 0.08 * rnd(i)); if (rust > 0) { disc(g, x, Y + 1, n * rust, C.power); if (i % 3 === 0) disc(g, lx - r + i * r * 0.17, ly - r * 0.14, n * rust, C.power); } if (sp > 0 && i % 2) poly(g, [[x - n * 1.6 * sp, Y - 1], [x + n * 1.6 * sp, Y - 1], [x + n * 0.5, Y + n * 2.2 * sp], [x - n * 0.7, Y + n * 1.7 * sp]], C.bg, C.power, 1.2); if (wet > 0.02) { g.beginPath(); g.arc(lx - r + (i + 0.4) * r * 0.17, Y, r * (0.05 + 0.05 * rnd(i + 5)) * wet, Math.PI, 0); g.fillStyle = C.ctrl; g.fill(); } if (sp > 0.1) { const v = (p * 14 + rnd(i)) % 1; chip(g, lx + (rnd(i + 7) - 0.5) * r * 1.6, Y - r * (0.05 + 0.2 * Math.sin(v * 3.1)), r * 0.05, i, C); } }
      fade(g, el, () => { g.fillStyle = mix(C.panel, oil, 0.45); g.fillRect(lx - r, ly - r, 2 * r, 2 * r); for (let i = -6; i < 7; i++) line(g, [[lx + i * r * 0.16, ly - r], [lx + i * r * 0.16, ly + r]], alpha(C.ink, 0.35), 2); for (let i = 0; i < 16; i++) chip(g, lx + (rnd(i) - 0.5) * r * 1.5, ly + (rnd(i + 20) - 0.5) * r * 1.4, r * (0.05 + 0.05 * rnd(i + 9)), i, C); });
    });
    // names
    T.keep([lx - r, ly - r, 2 * r, 2 * r]); const n = (t, x, y, o) => T(t, ...P(x, y), { d: 5, ...o }), L = (t, c) => (wide ? T(t, lx + r, ly + r * 0.35, { at: "r", c }) : T(t, lx, ly + r + 10, { at: "br", d: 3, c }));
    if (p < 0.2) { for (const [k, t, a, c] of [["camshaft", "عمود الكامات", "t", C.accent], ["crankshaft", "عمود المرفق", "b", C.sys]]) { const e = env.at(k); if (e) T(t, ...e, { at: a, c }); } n("نصف السرعة", 56, 30, { at: "l", d: 36 * k, lead: true, c: C.accent }); } if (p < 0.41) n(p < 0.2 ? "حوض الزيت" : "الزيت ينزل", 40, 184, { at: "l", c: oil }); if (act(0.2, 0.41)) n("أسابيع بلا تشغيل", 90, 148, { at: "c" });
    if (act(0.43, ST)) { n("ماء متكثف", 25, 32, { at: "l", c: C.ctrl }); if (rust > 0.6) L("صدأ", C.power); } if (act(0.67, 0.86)) { L("تقشّر السطح", C.power); n("برادة", 90, 174, { at: "c" }); } if (p > 0.82) n("المرشح", 201, 110, { at: "r", c: C.accent }); if (el > 0.8) L("عنصر المرشح", C.accent);
  },
};
