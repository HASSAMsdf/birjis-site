// P265: another airplane at night. Above, what the eye has: one or two coloured points, then the real airplane behind them; its lights show by the angle it is seen from. Below, the same moment from above:
// you, the other airplane and the three sectors of its lights, and where the point stands in your windshield. Red crosses to the left, green to the right, both come at you, both turn right, white goes away,
// and a red point that keeps its place while it grows.
import { seg, segLin, lerp, cl, alpha, z1, fit, tags, top, disc, line, label, D2R } from "../draw.js";
const ST = [0, 0.16, 0.31, 0.47, 0.64, 0.79, 1.01], BRG = (a, b) => Math.atan2(b[0] - a[0], a[1] - b[1]) / D2R, N = (a) => ((a + 540) % 360) - 180;
// the two airplanes on the map at p: [x, y, heading], me first, and the step
function where(p) {
  let i = 0; while (p >= ST[i + 1]) i++; const t = segLin(p, ST[i], Math.min(1, ST[i + 1]));
  if (i === 0) return [[50, 60, 0], [lerp(84, 36, t), 24, 270], i]; if (i === 1) return [[50, 60, 0], [lerp(16, 64, t), 24, 90], i];
  if (i === 2) return [[50, lerp(65, 60, t), 0], [50, lerp(17, 22, t), 180], i];
  if (i === 3) { const a = 48 * seg(t, 0.05, 0.4), s = t * 20, c = seg(t, 0.05, 0.6); return [[50 + s * 0.75 * c, 60 - s * (1 - 0.3 * c), a], [50 - s * 0.75 * c, 22 + s * (1 - 0.3 * c), 180 + a], i]; }
  if (i === 4) return [[50, 60, 0], [50, lerp(38, 18, t), 0], i];
  const u = Math.min(t, 0.68) / 0.68 * 0.5, e = segLin(t, 0.68, 1); return [[50 + 18 * e * e + 2 * e, 62 - 38 * u - 9 * e + 4 * e * e, 72 * seg(t, 0.68, 0.9)], [88 - 38 * u - 17 * e, 24, 270], i];
}
const look = (p) => { const [m, o, i] = where(p), q = N(BRG(o, m) - o[2]); return { m, o, i, q, r: Math.hypot(m[0] - o[0], m[1] - o[1]), b: N(BRG(m, o) - m[2]), body: i === 3 ? 1 : seg(p, ST[i] + 0.05, ST[i] + 0.085) }; };
const two = (W, H) => (W / H > 1.35 ? [[0, 0, W * 0.55, H], [W * 0.55, 0, W * 0.45, H]] : [[0, 0, W, H * 0.5], [0, H * 0.5, W, H * 0.5]]);
export default {
  id: "which_way_lights", kind: "model", dur: 24, three: "aircraft",
  labels: { "أنت": "You", "الجانب الأيسر": "Its left side", "الجانب الأيمن": "Its right side", "وجهه إليك": "Facing you", "ذيله إليك": "Its tail", "مكانه في زجاجك": "Its place in your windshield", "مكان ثابت": "Same place" },
  facts: [],
  rect: (W, H) => two(W, H)[0],
  view: (p) => { const s = look(p), a = s.q * D2R; return { anim: { propeller: p * 40 }, cam: { fit: ["navigation_lights", "spinner", "rudder", "main_wheel_tire"], dir: [Math.cos(a), 0.05, Math.sin(a)], k: s.i === 5 ? lerp(1.7, 1, segLin(s.r, 53, 27)) : 1.02, fov: 24 } }; },
  over(g, W, H, p, C, env) {
    const [A, B] = two(W, H), z = z1(W, H), T = tags(g, W, H, C, env), s = look(p), { m, o, q } = s, red = q > -112 && q < 4, grn = q > -4 && q < 112, wht = Math.abs(q) > 110, both = red && grn, hue = both ? C.ink : red ? C.power : grn ? C.hyd : C.ink;
    // ---- the night in front of the airplane, and its lights
    g.fillStyle = alpha("#000000", 0.96 - 0.42 * s.body); g.fillRect(...A); const R = (s.i === 5 ? lerp(3.4, 6.5, segLin(s.r, 53, 27)) : 5) * z, lit = (e, c) => { if (!e) return; disc(g, e[0], e[1], R * 2.6, alpha(c, 0.22)); disc(g, e[0], e[1], R, c); };
    if (red) lit(env.at("navigation_lights", "L"), C.power); if (grn) lit(env.at("navigation_lights", "R"), C.hyd); if (wht) { const u = env.at("rudder"), v = env.at("beacon_light"); if (u && v) lit([u[0], lerp(u[1], v[1], 0.75)], C.ink); }   // the tail light sits high on the rudder, a little under the beacon
    if (s.body > 0.6 && s.i < 5) { const n = wht ? "ذيله إليك" : red && grn ? "وجهه إليك" : red ? "الجانب الأيسر" : "الجانب الأيمن"; label(g, env.t(n), A[0] + A[2] / 2, A[1] + 18 * z, { s: T.fs + 1, w: 700, c: hue, bg: alpha("#000000", 0.6) }); }
    // where the point stands in the windshield
    const y = A[1] + A[3] - 14 * z, w = A[2] * 0.4, x0 = A[0] + A[2] / 2, X = x0 + w * cl(s.b / 55, -1, 1); line(g, [[x0 - w, y], [x0 + w, y]], alpha(C.muted, 0.7), 2); for (const k of [-1, 0, 1]) line(g, [[x0 + k * w, y - 5 * z], [x0 + k * w, y + 5 * z]], C.muted, 1.5);
    if (both) { disc(g, X - 6 * z, y, 5 * z, C.hyd, "#000000", 1.5); disc(g, X + 6 * z, y, 5 * z, C.power, "#000000", 1.5); } else disc(g, X, y, 5.5 * z, hue, "#000000", 1.5); const same = s.i === 5 && p > 0.86 && p < 0.936; label(g, env.t(same ? "مكان ثابت" : "مكانه في زجاجك"), x0, y - 15 * z, { s: T.fs - 1, w: same ? 700 : 500, c: same ? C.accent : C.muted, bg: alpha("#000000", 0.6) });
    // ---- from above: the sectors of its lights, the line of sight, the two airplanes
    g.save(); g.beginPath(); g.rect(...B); g.clip(); g.fillStyle = C.bg; g.fillRect(...B); const F = fit(B, 100, 72, 2), L = 13 * F.s, P = F.P(o[0], o[1]), M = F.P(m[0], m[1]), r = 17 * F.s;
    const wedge = (a, b, c, on) => { g.beginPath(); g.moveTo(...P); g.arc(P[0], P[1], r, (o[2] + a - 90) * D2R, (o[2] + b - 90) * D2R); g.closePath(); g.fillStyle = alpha(c, on ? 0.42 : 0.14); g.fill(); }; wedge(-110, 0, C.power, red); wedge(0, 110, C.hyd, grn); wedge(110, 250, C.ink, wht);
    line(g, [M, P], hue, 1.8, { dash: [5, 6] }); if (s.i === 5) for (const [a, b] of [[M, [50, 24]], [P, [50, 24]]]) line(g, [a, F.P(...b)], alpha(C.accent, 0.8 * (1 - seg(p, 0.935, 0.95))), 1.6, { dash: [3, 5] });
    top(g, P[0], P[1], L, o[2], C); top(g, M[0], M[1], L, m[2], C, { edge: C.accent, fill: alpha(C.accent, 0.35) }); g.restore(); line(g, B[0] > 0 ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 1);
    T.keep([P[0] - r * 0.6, P[1] - r * 0.6, r * 1.2, r * 1.2]); T("أنت", M[0], M[1], { at: "rl", d: L * 0.8, c: C.accent });
  },
};
