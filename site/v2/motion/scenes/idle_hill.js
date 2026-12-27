// E197: setting the idle mixture and the idle speed (PP pp. 2-29 to 2-31, figure 2-47, and 10-28). One hill: the RPM against the mixture. Pulling the mixture knob walks the ball to the lean side, and where it started decides what is seen: a small
// rise, a large one, or none. Beside it the real unit and, enlarged, its two adjustments: the wheel of the link moves only the idle valve (fuel), the screw at the throttle's stop moves plate and valve together. Movements and the hill are enlarged.
import { cl, seg, lerp, alpha, mix, split, fit, tags, poly, box, disc, line, arrow, spring, plunger, fade } from "../draw.js";
const PK = 0.42, RIGHT = 0.55, RICH = 0.88, LEAN = 0.36, f = (m) => (m > PK ? 1 - 0.95 * (Math.hypot(m - PK, 0.05) - 0.05) : 1 - 9 * (PK - m) ** 2);
const runs = [[RIGHT, 0.04, 0.23], [RICH, 0.28, 0.45], [LEAN, 0.5, 0.63]], pull = (p, a, b) => seg(p, a, lerp(a, b, 0.72)) * (1 - seg(p, lerp(a, b, 0.78), b)), WHEEL = (p) => seg(p, 0.69, 0.8), SCREW = (p) => seg(p, 0.88, 0.97);
const START = (p) => lerp(lerp(lerp(RIGHT, RICH, seg(p, 0.235, 0.27)), LEAN, seg(p, 0.46, 0.49)), RIGHT, WHEEL(p)), NOW = (p) => runs.reduce((m, [s, a, b]) => (p >= a && p <= b ? lerp(s, 0.2, pull(p, a, b)) : m), START(p));
const lay = (W, H) => { const w = W / H > 1.35, [A, B] = split(W, H, w ? 0.55 : 0.53); return w ? { wide: true, H: A, V: [B[0] + B[2] / 2 - H * 0.18, 6, H * 0.36, H * 0.44], M: [B[0] + 6, H * 0.46, B[2] - 12, H * 0.52], cut: [[B[0], 12], [B[0], H - 12]] } : { H: A, V: [0, B[1] + 2, W * 0.36, H - B[1] - 4], M: [W * 0.36, B[1] + 2, W * 0.63, H - B[1] - 6], cut: [[12, B[1]], [W - 12, B[1]]] }; };
export default {
  id: "idle_hill", kind: "model", dur: 28, three: "aircraft",
  labels: { "الدوران": "RPM", "فقير": "Lean", "غني": "Rich", "مقبض الخليط": "Mixture knob", "ارتفاع صغير": "Small rise", "ارتفاع كبير": "Large rise", "لا ارتفاع": "No rise", "الوصلة": "Link", "صمام الخمول": "Idle valve", "قرص الخانق": "Throttle plate", "برغي السرعة": "Speed screw" },
  facts: [],
  rect: (W, H) => lay(W, H).V,
  view: () => ({ only: ["fuel_air_control_unit"], solid: ["fuel_air_control_unit"], glow: {}, cam: { fit: ["fuel_air_control_unit"], dir: [-0.35, 1, -0.75], k: 1.06, fov: 26 } }),
  over(g, W, H, p, C, env) {
    const L = lay(W, H), T = tags(g, W, H, C, env), [hx, hy, hw, hh] = L.H, x0 = hx + 30, x1 = hx + hw - 16, up = SCREW(p) * 0.17, yb = hy + hh - 44, yt = hy + 30, X = (m) => lerp(x0, x1, (m - 0.12) / 0.86), Y = (v) => lerp(yb, yt, cl(v - 0.13 + up, 0, 1.05)), m = NOW(p), s0 = START(p), top = Y(1); line(g, L.cut, C.line, 1);
    // the hill, its ground from lean to rich, and the height of its top as a dashed line
    const hill = (d, c, w, o) => { const q = []; for (let i = 0; i <= 60; i++) { const u = lerp(0.12, 0.98, i / 60); q.push([X(u), Y(f(u)) + d]); } if (o) poly(g, [...q, [x1, yb], [x0, yb]], alpha(C.ctrl, 0.13)); line(g, q, c, w); };
    hill(0, C.ctrl, 3, true); if (up > 0) { const d = up * (yb - yt); hill(d, alpha(C.ctrl, 0.4), 1.5); arrow(g, X(0.72), Y(f(0.72)) + d - 2, X(0.72), Y(f(0.72)) + 5, C.accent, 2, 6); }
    line(g, [[x0, yb], [x1, yb]], C.muted, 1.5); arrow(g, x0, yb, x0, hy + 14, C.muted, 1.5, 6); line(g, [[x0 + 4, top], [x1, top]], alpha(C.ink, 0.55), 1.2, { dash: [4, 4] });
    // what each of the three trials left: the height between where it started and the top
    for (const [s, a, b] of runs) { const k = seg(p, lerp(a, b, 0.3), lerp(a, b, 0.5)), on = p >= a - 0.02 && p < b + 0.03; if (k <= 0 || p > 0.67) continue; const c = on ? C.accent : alpha(C.accent, 0.5), y = Y(f(s)); if (s > PK) { line(g, [[X(s), y], [X(s), lerp(y, top, k)]], c, 4); line(g, [[X(s) - 6, lerp(y, top, k)], [X(s) + 6, lerp(y, top, k)]], c, 2); } disc(g, X(s), y, 4, C.bg, c, 2); }
    const bx = X(m), by = Y(f(m)); disc(g, bx, by, 7.5, C.accent, C.ink, 1.5); 
    // the mixture knob: every trial starts with it pushed all the way in, and it comes out to the lean side
    const ky = yb + 25, kx = lerp(x1 - 14, X(0.52), runs.reduce((q, [, a, b]) => Math.max(q, p >= a && p <= b ? pull(p, a, b) : 0), 0)); line(g, [[kx, ky], [x1 + 4, ky]], C.struct, 5); box(g, x1 - 2, ky - 11, 8, 22, 2, mix(C.panel, C.struct, 0.6), C.muted, 1); disc(g, kx, ky, 10, C.power, mix(C.power, C.ink, 0.5), 1.5);
    // the two adjustments, enlarged, seen along both shafts: air bore with the throttle plate, idle valve in the fuel line, their arms and the link
    const b = fit(L.M, 214, 126, 4), P = b.P, s = b.s, D = Math.PI / 180, th = lerp(11, 20, SCREW(p)), open = (s0 - LEAN) / (RICH - LEAN), ph = lerp(35, 9, open) - (th - 11) * 0.5, ar = (c, a, l) => [c[0] + Math.sin(a * D) * l, c[1] + Math.cos(a * D) * l], O = [62, 46], V = [168, 46], T1 = ar(O, th, 54), I1 = ar(V, 35 - ph + 3, 54), metal = mix(C.panel, C.struct, 0.75), work = p > 0.66 ? 1 : 0.6;
    // on the real unit, a ring round the link that the drawing enlarges
    { const v = L.V, q = [v[0] + v[2] * 0.53, v[1] + v[3] * 0.5], r = v[2] * 0.2, c = p > 0.66 ? C.accent : C.muted, e = L.wide ? P(98, 6) : P(0, 46), a = Math.atan2(e[1] - q[1], e[0] - q[0]); disc(g, q[0], q[1], r, null, c, 1.8); line(g, [[q[0] + Math.cos(a) * r, q[1] + Math.sin(a) * r], e], c, 1.4); }
    fade(g, work, () => {
      for (const y of [12, 74]) box(g, ...P(4, y), 112 * s, 6 * s, 1, metal, C.muted, 1); poly(g, [P(4, 18), P(116, 18), P(116, 74), P(4, 74)], alpha(C.sys, 0.1)); const e = 27, dx = Math.sin(th * D) * e, dy = Math.cos(th * D) * e; line(g, [P(O[0] - dx, O[1] - dy), P(O[0] + dx, O[1] + dy)], C.ink, 4 * s);
      for (let i = 0; i < 6; i++) { const u = (p * 9 + i / 6) % 1, d = i % 2 ? 1 : -1, near = Math.exp(-(((u * 112 + 4 - O[0]) / 26) ** 2)); disc(g, ...P(4 + u * 112, O[1] + d * lerp(14, 26.6, near)), 1.7 * s, C.sys); }
      // the fuel line through the idle valve: its slot turns with the arm
      const fu = alpha(C.fuel, 0.65), ch = (a, w, h) => box(g, ...P(...a), w * s, h * s, 0, fu); ch([186, 40], 26, 12); ch([131, 40], 20, 12); ch([131, 4], 12, 37); disc(g, ...P(...V), 20 * s, metal, C.muted, 1.4); const c = Math.cos(ph * D), n = -Math.sin(ph * D), sl = (k, h) => P(V[0] + c * k - n * h, V[1] + n * k + c * h); poly(g, [sl(-19.5, -5.5), sl(19.5, -5.5), sl(19.5, 5.5), sl(-19.5, 5.5)], C.fuel);
      const armc = mix(C.struct, C.ink, 0.45); line(g, [P(...O), P(...T1)], armc, 7 * s, { cap: "round" }); line(g, [P(...V), P(...I1)], armc, 7 * s, { cap: "round" }); disc(g, ...P(...O), 5 * s, C.panel, C.ink, 1.3); disc(g, ...P(...V), 5 * s, C.panel, C.ink, 1.3);
      // the link with its wheel: turning the wheel changes its length
      const on = p > 0.67 && p < 0.86, mid = [lerp(T1[0], I1[0], 0.5), lerp(T1[1], I1[1], 0.5)]; line(g, [P(...T1), P(...I1)], on ? C.accent : C.ink, 3 * s); disc(g, ...P(...T1), 3.6 * s, C.bg, C.ink, 1.4); disc(g, ...P(...I1), 3.6 * s, C.bg, C.ink, 1.4); box(g, ...P(mid[0] - 5, mid[1] - 9), 10 * s, 18 * s, 2, on ? C.accent : armc, C.ink, 1); for (let i = 0; i < 4; i++) { const y = ((i / 4 + WHEEL(p) * 2) % 1) * 16 - 8; line(g, [P(mid[0] - 5, mid[1] + y), P(mid[0] + 5, mid[1] + y)], alpha(C.bg, 0.8), 1.2); }
      // the stop: a screw through a fixed lug, its tip against the throttle's arm
      const sy = 88, tx = O[0] + Math.tan(th * D) * (sy - O[1]) - 4, k2 = p > 0.86; line(g, [P(tx - 50, sy), P(tx, sy)], k2 ? C.accent : C.struct, 4.5 * s); box(g, ...P(tx - 55, sy - 7), 6 * s, 14 * s, 1, k2 ? C.accent : armc, C.ink, 1); box(g, ...P(34, 80), 9 * s, 17 * s, 1, metal, C.muted, 1); const h0 = P(tx - 49, sy), h1 = P(34, sy); spring(g, h0[0], h0[1], h1[0], h1[1], 3, 9 * s, C.muted, 1.3);
    });
    // names
    T("الدوران", x0 + 4, hy + 16, { at: "r", d: 4, c: C.muted }); T("فقير", x0 + 2, yb - 9, { at: "r", d: 2, c: C.muted }); T("غني", x1 - 2, yb - 9, { at: "l", d: 2, c: C.muted });
    if (p < 0.24) T("مقبض الخليط", X(0.52), ky, { at: "l", d: 16 }); const say = [["ارتفاع صغير", 0.09, 0.235, RIGHT], ["ارتفاع كبير", 0.33, 0.46, RICH], ["لا ارتفاع", 0.53, 0.66, LEAN]].find((q) => p >= q[1] && p < q[2]); if (say) T(say[0], X(say[3]), top, { at: "t", d: 7, c: C.accent });
    if (p > 0.67) { if (p < 0.86) T("الوصلة", ...P((T1[0] + I1[0]) / 2, 100), { at: "b", d: 12 * s, c: C.accent }); T("صمام الخمول", ...P(V[0], 26), { at: "t", d: 4 }); T("قرص الخانق", ...P(O[0], 14), { at: "t", d: 2 }); if (p > 0.86) T("برغي السرعة", ...P(40, 98), { at: "b", d: 6, c: C.accent }); }
  },
};
