// E210: two ways to put a filter in the oil's way. First the real element comes out of its can. Then a cut along the filter, twice: above, a bypass (part-flow) system: most of the oil goes straight to the bearing and a little
// passes the paper and falls to the sump; below, full flow: all the oil passes the paper. The hours load the paper: above the cleaning just ends, below the difference of pressure lifts the valve; then a new filter.
import { cl, seg, lerp, alpha, mix, tags, fade, line, disc, box, arrow, path, spring, bar, label, z1, PI2 } from "../draw.js";
const LOAD = (p) => seg(p, 0.5, 0.7) * (1 - seg(p, 0.88, 0.91)), CX = 168;
export default {
  id: "filter_two_ways", kind: "flow", dur: 30, three: "aircraft",
  labels: { "عنصر المرشح": "Filter element", "جزئي": "Bypass", "كامل": "Full flow", "المحمل": "Bearing", "المضخة": "Pump", "إلى الحوض": "To the sump", "فرق الضغط": "Pressure difference", "صمام التجاوز": "Bypass valve", "الورق": "Paper", "الورق مسدود": "Paper blocked", "مرشح جديد": "New filter" },
  facts: [],
  view(p, C) { const z = seg(p, 0, 0.13), F = "oil_filter", s = p < 0.04; return { only: ["oil_filter_element", ...(s ? [F] : [])], ghost: ["accessory_housing", ...(s ? [] : [F])], move: { oil_filter_element: [-0.05 * seg(p, 0.05, 0.13), 0, 0] }, cam: { fit: [F], dir: [lerp(-0.5, -0.2, z), 0.35, 1], k: lerp(3, 1.9, z), fov: 26 } }; },
  over(g, W, H, p, C, env) {
    const T = tags(g, W, H, C, env), z = z1(W, H), f = seg(p, 0.15, 0.19), sx = Math.min(W / 358, z * 1.3);
    if (f < 0.6 && p > 0.06) { const a = env.at("oil_filter_element"); if (a) fade(g, 1 - f * 1.7, () => T("عنصر المرشح", ...a, { at: "b", d: 78 * z, lead: true, w: 700 })); }
    if (f <= 0) return; g.fillStyle = alpha(C.bg, f); g.fillRect(0, 0, W, H);
    const L = LOAD(p), open = seg(p, 0.66, 0.72) * (1 - seg(p, 0.87, 0.89)), t = p * 30, X = (x) => W / 2 + (x - 179) * sx, dirty = mix(C.bg, C.accent, 0.42), clean = mix(C.bg, C.accent, 0.75), metal = mix(C.panel, C.struct, 0.6), w = 11 * z;
    const row = (y0, full, a) => fade(g, f * a, () => {
      const Y = (y) => H / 2 + (y0 + y - 165) * z, duct = (q, c, b = w) => { line(g, q, C.struct, b + 3.5 * z, { cap: "butt" }); line(g, q, c, b, { cap: "butt" }); }, x = (d) => X(CX) + d * z, my = full ? 38 : 6, pas = full ? 1 - open : 1 - L;
      // drops along a way: every third one carries dirt, where the oil is not yet clean
      const flow = (pts, gap, v, grit, al) => { if (al < 0.03) return; const q = path(pts), n = Math.max(1, Math.round(q.len / (gap * z))); for (let i = 0; i < n; i++) { const m = q.at(((i + t * v) / n) % 1), k = grit && Math.floor((i + t * v) / n * 7 + i) % 3 === 0; k ? box(g, m.x - 2.6 * z, m.y - 2.6 * z, 5.2 * z, 5.2 * z, 0, alpha(C.power, al)) : disc(g, m.x, m.y, 2 * z, alpha(C.ink, al)); } };
      // lines: to the bearing, and (above) the small branch and the way to the sump
      const Bx = X(318), By = Y(52), end = [[Bx, Y(full ? 22 : 6)], [Bx, By]];
      if (full) { duct([[X(34), Y(38)], [x(-30), Y(38)]], dirty); duct([[x(0), Y(48)], [x(0), Y(22)], ...end], open > 0.5 ? dirty : clean); }
      else { duct([[X(34), Y(6)], ...end], dirty); duct([[X(98), Y(6)], [X(98), Y(38)], [x(-30), Y(38)]], dirty, 5 * z); duct([[x(0), Y(48)], [x(0), Y(22)], [X(244), Y(22)], [X(244), Y(122)]], clean, 5 * z); }
      // the filter cut along its axis: base with its holes, can, paper on both sides of the middle tube; full flow has a bypass valve at the closed end
      box(g, x(-41), Y(29), 82 * z, 101 * z, 8 * z, metal, C.struct); box(g, x(-36), Y(33), 72 * z, 10 * z, 2, dirty); box(g, x(-36), Y(48), 72 * z, 77 * z, 5 * z, dirty); for (const k of [-1, 1]) box(g, x(k * 31) - 4 * z, Y(42), 8 * z, 8 * z, 0, dirty);
      const pc = mix(mix(C.panel, C.ink, 0.72), C.power, 0.5 * L); for (const k of [-1, 1]) { box(g, x(k > 0 ? 8 : -25), Y(53), 17 * z, 58 * z, 1, pc); for (let i = 0; i < 4; i++) line(g, [[x(k * (10.5 + i * 4)), Y(54)], [x(k * (10.5 + i * 4)), Y(110)]], C.bg, 1.2 * z); for (let i = 0; i < 9; i++) if (L * 9 > (i * 4) % 9) box(g, x(k * 27.4) - 2.4 * z, Y(54 + i * 6.3), 4.8 * z, 4.8 * z, 0, C.power); }
      box(g, x(-6), Y(38), 12 * z, 74 * z, 0, open > 0.5 && full ? dirty : clean); box(g, x(-26), Y(49), 18 * z, 4 * z, 0, C.struct); box(g, x(8), Y(49), 18 * z, 4 * z, 0, C.struct); for (const k of [-1, 1]) line(g, [[x(k * 6), Y(34)], [x(k * 6), Y(112)]], C.struct, 1.6 * z, k ? { dash: [3 * z, 3 * z] } : {});
      box(g, x(-26), Y(111), (full ? 20 : 52) * z, 4 * z, 0, C.struct); if (full) { box(g, x(6), Y(111), 20 * z, 4 * z, 0, C.struct); const vy = 113 - 9 * open; spring(g, x(0), Y(vy - 2), x(0), Y(92), 3, 4 * z, C.ink, 1.4 * z); box(g, x(-8), Y(vy - 1), 16 * z, 4.5 * z, 1, C.sys, C.ink, 1); }
      // what flows
      if (!full) flow([[X(48), Y(6)], ...end], 15, 14, true, 1); else flow([[X(48), Y(38)], [x(-31), Y(38)]], 15, 5, true, 1);
      if (!full) flow([[X(98), Y(8)], [X(98), Y(38)], [x(-31), Y(38)], [x(-31), Y(70)]], 34, 1.4, true, pas);
      for (const k of [-1, 1]) { flow([[x(k * 31), Y(40)], [x(k * 31), Y(82)], [x(k * 26), Y(82)]], full ? 18 : 40, full ? 2 : 0.7, true, pas); flow([[x(k * 25), Y(82)], [x(0), Y(82)], [x(0), Y(24)]], full ? 18 : 40, full ? 3 : 1, false, pas); if (full) flow([[x(k * 31), Y(40)], [x(k * 31), Y(119)], [x(0), Y(119)], [x(0), Y(24)]], 16, 9, true, open); }
      if (full) { flow([[x(0), Y(22)], ...end], 15, 10, false, 1 - open); flow([[x(0), Y(22)], ...end], 15, 10, true, open); } else { flow([[x(0), Y(22)], [X(244), Y(22)], [X(244), Y(120)]], 34, 3, false, pas); arrow(g, X(244), Y(120), X(244), Y(140), C.accent, 3 * z, 9 * z); }
      // pump and bearing
      box(g, X(34) - 13 * z, Y(my) - 18 * z, 26 * z, 36 * z, 12 * z, metal, C.struct); for (const k of [-1, 1]) { const c = [X(34), Y(my) + k * 7.5 * z]; disc(g, ...c, 7 * z, C.panel, C.ink, 1.3); const u = -k * t * 1.7; line(g, [c, [c[0] + Math.cos(u) * 6 * z, c[1] + Math.sin(u) * 6 * z]], C.ink, 1.6 * z); }
      disc(g, Bx, By, 25 * z, metal, C.struct); disc(g, Bx, By, 19 * z, full && open < 0.5 ? clean : dirty); disc(g, Bx, By, 15.5 * z, C.panel, C.ink, 1.4); line(g, [[Bx, By], [Bx + Math.cos(t * 2) * 13 * z, By + Math.sin(t * 2) * 13 * z]], C.ink, 2 * z);
      const n = full ? 5 * seg(p, 0.7, 0.86) * (1 - seg(p, 0.91, 0.96)) : 3 + 5 * seg(p, 0.2, 0.86); for (let i = 0; i < Math.floor(n); i++) { const u = i * 2.4 + t * 1.4; box(g, Bx + Math.cos(u) * 17.3 * z - 2.2 * z, By + Math.sin(u) * 17.3 * z - 2.2 * z, 4.4 * z, 4.4 * z, 0, C.power); }
      T.keep([x(-41), Y(29), 82 * z, 101 * z]); label(g, env.t(full ? "كامل" : "جزئي"), X(52), Y(86), { s: Math.max(14, 16 * z), w: 700, c: C.accent }); T("المحمل", Bx, Y(90), { at: "c", c: C.muted });
      if (full) { bar(g, X(250), Y(124), 80 * sx, 8 * z, lerp(0.12, 0.8, L), C, { c: L > 0.9 ? C.caution : C.accent }); line(g, [[X(250) + 80 * sx * 0.78, Y(119)], [X(250) + 80 * sx * 0.78, Y(137)]], C.sys, 3 * z); T("فرق الضغط", X(290), Y(110), { at: "c" }); if (p > 0.6 && p < 0.88) T("صمام التجاوز", x(0), Y(117), { at: "b", d: 20 * z, c: C.sys, lead: true }); }
      else if (a > 0.7) { T("إلى الحوض", X(244), Y(146), { at: "r", d: 10 * z, c: C.muted }); if (p < 0.34) T("المضخة", X(34), Y(28), { at: "b", d: 6 * z, c: C.muted }); if (L > 0.8) T("الورق مسدود", x(0), Y(130), { at: "b", d: 7 * z, c: C.power }); }
      if (p > 0.9) T("مرشح جديد", x(0), Y(130), { at: "b", d: 7 * z, c: C.hyd });
    });
    row(14, 0, 1 - 0.75 * (seg(p, 0.33, 0.36) - seg(p, 0.49, 0.52))); row(176, 1, 0.25 + 0.75 * seg(p, 0.33, 0.36));
  },
};
