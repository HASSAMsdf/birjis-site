// E207: inside the starter. On the aircraft: its housing turns to glass, the armature takes the current and the pinion comes forward into the ring gear. Then the same three parts from the front and from the
// side: the small gear turns many times for one turn of the ring; the engine fires, the ring leads, and the pinion runs back along its screw. The teeth's numbers are the 3D model's, a choice of the picture.
import { cl, seg, lerp, alpha, mix, tags, fade, line, poly, disc, box, arrow, label, z1, PI2 } from "../draw.js";
const N = 48, n = 10, K = N / n, A0 = 0.46, FIRE = 0.67, KEY = 0.81, W1 = 0.8 / (FIRE - A0), W2 = 20, TA = 0.08, OUT = 2;
// turns of the ring, of the starter's shaft and of the pinion; the pinion meshes until it has gained OUT turns on its shaft, then it stands at the back of its thread
const ring = (p) => { const u = Math.max(0, p - FIRE); return W1 * Math.max(0, Math.min(p, FIRE) - A0) + W2 * u - (W2 - W1) * TA * (1 - Math.exp(-u / TA)); };
const shaft = (p) => K * W1 * (Math.min(p, KEY) - A0 + 0.04 * (1 - Math.exp(-Math.max(0, p - KEY) / 0.04))), gain = (p) => K * ring(p) - shaft(p);
let LET = FIRE; while (gain(LET) < OUT) LET += 1e-4;
const gear = (g, x, y, r, h, k, a, f, e, c) => { const q = []; for (let i = 0; i < k; i++) for (const [d, u] of [[-0.3, -h], [-0.14, h], [0.14, h], [0.3, -h]]) { const t = a + (i + d) / k * PI2; q.push([x + Math.cos(t) * (r + u), y + Math.sin(t) * (r + u)]); } poly(g, q, f, e, 1.3); poly(g, q.slice(0, 4), c, c); };
export default {
  id: "starter_inside", kind: "model", dur: 25, three: "aircraft",
  labels: { "العضو الدوّار": "Armature", "الترس الصغير": "Pinion", "حلقة التروس": "Ring gear", "المبدّل": "Commutator", "اللولب": "Screw thread", "من الأمام": "From the front", "من الجنب": "From the side", "السرعة": "Speed", "العزم": "Torque", "الحلقة تسبق": "The ring leads", "التيار": "Current", "انقطع التيار": "Current off", "جسم البادئ": "Starter housing" },
  facts: [],
  view(p, C) {
    const z = seg(p, 0.05, 0.17), gl = p > 0.045, S = "starter_motor", A = "starter_armature", P = "starter_pinion", R = "starter_ring_gear";
    return { only: gl ? [A, P, R] : [S, R], ghost: gl ? [S, "propeller"] : ["propeller"], glow: { [R]: C.struct, ...(gl && { [P]: C.accent }), ...(p > 0.2 && { [A]: C.fuel }) }, move: { [P]: [0.0135 * seg(p, 0.27, 0.36), 0, 0] },
      cam: { fit: [S, P], dir: [lerp(0.7, 0.34, z), lerp(0.3, 0.16, z), 1], k: lerp(2.9, 1.42, z), fov: 26 } };
  },
  over(g, W, H, p, C, env) {
    const T = tags(g, W, H, C, env), z = z1(W, H), flat = seg(p, 0.41, 0.455), q = (id) => env.at("starter_" + id) || [-99, -99], s = Math.max(11, T.fs - 1), pc = C.accent;
    if (flat < 0.5) { const a = q("armature"), b = q("pinion"), r = q("ring_gear"); fade(g, 1 - flat * 2, () => {
      if (p < 0.045) T("جسم البادئ", ...q("motor"), { at: "bl", d: 36 * z }); else if (p > 0.1) { T("العضو الدوّار", ...a, { at: "bt", d: 46 * z, lead: true, c: p > 0.2 ? C.fuel : C.ink }); T("الترس الصغير", ...b, { at: "br", d: 46 * z, lead: true, c: pc }); }
      T("حلقة التروس", cl(r[0] + 30 * z, 60, W - 60), Math.max(r[1], 34 * z), { at: "c" }); if (p > 0.19) { T("التيار", a[0] - 92 * z, a[1], { at: "T", d: 5 * z, c: C.fuel }); for (let i = 0; i < 3; i++) { const t = (i + (p * 27) % 1) / 3; disc(g, a[0] - (128 - t * 72) * z, a[1], 4 * z, C.ink); } arrow(g, a[0] + 16 * z, a[1] + 26 * z, a[0] + 16 * z, a[1] - 26 * z, C.ink, 4 * z, 13 * z); } }); }
    if (flat <= 0) return; g.fillStyle = alpha(C.bg, flat); g.fillRect(0, 0, W, H);
    fade(g, seg(p, 0.43, 0.47), () => {
      const h1 = H * 0.6, h2 = H - h1, fires = p > FIRE + 0.01, out = p < LET ? cl(gain(p) / OUT, 0, 1) : 1, pin = p < LET ? K * ring(p) : shaft(p) + OUT, off = p > KEY, rc = fires ? C.sys : C.struct, st = mix(C.panel, rc, 0.55), pf = mix(C.panel, pc, out > 0.45 ? 0.35 : 0.72);
      // ---- from the front: the ring turns against the clock, as the propeller does seen from there
      const r = h1 * 0.155, R = r * K, h = r * 0.13, x = W / 2, y = h1 * 0.74, Y = y - r - R, a = Math.PI / 2 - ring(p) * PI2, e = (t, d) => [x + Math.cos(t) * d, Y + Math.sin(t) * d];
      const small = () => { gear(g, x, y, r, h, n, Math.PI / n - Math.PI / 2 + pin * PI2, pf, pc, C.ink); disc(g, x, y, r * 0.42, C.panel, pc); }; if (out > 0.45) small();
      gear(g, x, Y, R, h, N, a, out > 0.45 ? alpha(rc, 0.62) : st, rc, C.ink); disc(g, x, Y, R * 0.86, C.bg, rc); for (let i = 0; i < 6; i++) { const t = a + i / 6 * PI2; line(g, [e(t, 0), e(t, R * 0.86)], i ? st : C.ink, (i ? 9 : 5) * z); } if (out <= 0.45) small();
      T.keep([x - r * 1.2, y - r * 1.3, r * 2.4, r * 2.5]); T("من الأمام", 44 * z, 15 * z, { at: "c", c: C.muted, s, w: 500 }); T("حلقة التروس", x, h1 * 0.27, { at: "c" });
      // what each gear has: much speed and little torque, and the other way round
      const v = seg(p, 0.52, 0.6) * (1 - seg(p, FIRE - 0.02, FIRE + 0.02)), bw = 52 * z; if (v > 0.01) fade(g, v, () => { for (const [k, c, ...m] of [[-1, pc, 1, 0.25], [1, C.muted, 0.25, 1]]) m.forEach((u, i) => { const X = x + k * (r * 1.3 + 14 * z + bw), yy = y + r * 0.1 + i * (s * 1.5 + 9 * z); label(g, env.t(i ? "العزم" : "السرعة"), X, yy, { s, c: C.muted }); for (const [w, f] of [[1, C.line], [u * v, c]]) box(g, X - bw, yy + s * 0.8, bw * 2 * w, 5 * z, 2, f); }); });
      if (fires) { if (!off) T("الحلقة تسبق", x - r * 3.2, y, { at: "c", c: C.sys, w: 700 }); const d = R * 0.93; line(g, [e(2.12, d), e(2.06, d), e(2, d)], C.ink, 4 * z); arrow(g, ...e(2, d), ...e(1.88, d), C.ink, 4 * z, 13 * z); }
      // ---- from the side, forward to the right: the commutator and its brushes, the armature, the screw with the pinion on it, the ring's rim above
      box(g, 0, h1, W, h2, 0, C.panel); line(g, [[0, h1], [W, h1]], C.line, 1.2); const u = Math.min(W / 330, h2 / 135), X = (v) => W / 2 + (v - 165) * u, V = (v) => h1 + h2 * 0.55 + v * u, turn = shaft(p), ec = off ? C.struct : C.fuel;
      const band = (x0, x1, hh, k, c, e, an) => { box(g, X(x0), V(-hh), (x1 - x0) * u, 2 * hh * u, 3, c, e, 1.4); for (let i = 0; i < k; i++) { const t = (an + i / k) * PI2; if (Math.cos(t) > 0.05) line(g, [[X(x0 + 1), V(hh * Math.sin(t))], [X(x1 - 1), V(hh * Math.sin(t))]], i ? e : C.ink, (i ? 1.6 : 3) * u); } };
      box(g, X(20), V(-4), 292 * u, 8 * u, 2, C.line, C.struct, 1.2); band(36, 62, 15, 11, mix(C.panel, pc, 0.4), mix(C.panel, pc, 0.8), -turn); band(72, 160, 29, 12, mix(C.panel, ec, 0.45), ec, -turn);
      for (const k of [-1, 1]) { const y0 = V(k * 23); box(g, X(43), V(k > 0 ? 16 : -30), 12 * u, 14 * u, 2, C.muted, C.ink, 1); line(g, [[X(43), y0], [X(8), y0]], off ? C.line : C.fuel, 3 * u); if (!off) for (let i = 0; i < 2; i++) { const t = (p * 24 + i / 2) % 1; disc(g, X(8 + 35 * (k < 0 ? t : 1 - t)), y0, 2.6 * u, C.ink); } }
      for (let i = 0; i < 13; i++) { const v = 166 + (i + turn * 3 + 39) % 13 * 31 / 3; line(g, [[X(v), V(-6)], [X(v + 9), V(6)]], C.ink, 2 * u); } const px = lerp(262, 200, out), top = h1 + 2;
      box(g, X(263), top, 22 * u, V(-20) - top, 2, st, rc, 1.4); for (let i = 0; i < 8; i++) { const v = V(-20 - (i + (ring(p) * N) % 1) * 9); if (v > top + 3) line(g, [[X(265), v], [X(283), v]], rc, 1.8 * u); }
      band(px, px + 24, 22, n, pf, pc, -pin); if (out > 0.3 && out < 0.98) arrow(g, X(px + 12), V(33), X(px - 26), V(33), C.ink, 3.4 * u, 11 * u);
      T.keep([X(20), V(-30), 292 * u, 60 * u]); T("من الجنب", 44 * z, h1 + 14 * z, { at: "c", c: C.muted, s, w: 500 }); T("العضو الدوّار", X(116), V(29), { at: "b", d: 6 * z, c: off ? C.muted : C.fuel }); T("الترس الصغير", X(px + 12), V(out > 0.3 ? -22 : 22), { at: out > 0.3 ? "t" : "b", d: 9 * z, c: pc });
      T(off ? "انقطع التيار" : "المبدّل", X(46), V(30), { at: "b", d: 6 * z, c: C.muted }); if (out > 0.6) T("اللولب", X(265), V(8), { at: "b", d: 25 * u, c: C.muted });
    });
  },
};
