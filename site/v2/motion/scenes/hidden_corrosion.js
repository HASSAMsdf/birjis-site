// E018: the same wing from outside and under its skin. The annual look from outside finds nothing while corrosion grows in hidden places: the carry-through spar in the cabin roof, the strut fittings. The curve
// below shows the damage over the years and the visits that find it: hard use (training, salty damp air) grows faster, so the interval of normal use comes too late and the shorter one finds it small.
import { seg, lerp, cl, alpha, mix, split, z1, tags, line, disc, box, axes, tick, cross } from "../draw.js";
const eye = (c, s, { dir: d, k, fov }, b) => { const h = Math.tan(fov * Math.PI / 360), A = b[2] / b[3], m = Math.hypot(...d), n = d.map((v) => v / m), q = Math.hypot(n[0], n[2]), r = Math.max(s[1] / 2 / h, Math.max(s[0], s[2]) / 2 / h / A, Math.hypot(...s) * 0.42 / h / Math.max(1, A)) * k + Math.min(s[0], s[2]) / 2;
  return (f, u, t) => { const w = [f - c[0], u - c[1], t - c[2]], z = (r - w[0] * n[0] - w[1] * n[1] - w[2] * n[2]) * h; return [b[0] + b[2] * (0.5 + (w[0] * n[2] - w[2] * n[0]) / q / z / A / 2), b[1] + b[3] * (0.5 - (w[1] * q - (w[0] * n[0] + w[2] * n[2]) * n[1] / q) / z / 2)]; }; };
const parts = (W, H) => (W / H > 2 ? split(W, H, 0.56) : [[0, 0, W, H * 0.5], [0, H * 0.5, W, H * 0.5]]);
const cam = () => ({ fit: ["cabin_door", "windshield"], dir: [1, 0.45, 0.6], k: 2.4, fov: 28 }), xr = (p) => p > 0.2;
const slow = (u) => 0.045 * (Math.exp(3.0 * u) - 1), fast = (u) => 0.075 * (Math.exp(3.6 * u) - 1), LIM = 0.72;
export default {
  id: "hidden_corrosion", kind: "model", dur: 26, three: "aircraft",
  labels: { "العارضة العابرة": "Carry-through spar", "وصلة الدعامة": "Strut fitting", "الضرر": "Damage", "الزمن": "Time", "حد الإصلاح الهيكلي": "Structural repair limit", "استعمال عادي": "Normal use", "استعمال شديد": "Severe use", "فات الأوان": "Too late", "كُشف في وقته": "Found in time", "لا شيء ظاهر": "Nothing to see" },
  facts: [],
  rect: (W, H) => parts(W, H)[0],
  view: (p, C) => (xr(p) ? { ghost: "rest", solid: ["front_spar", "rear_spar", "wing_strut"], cam: cam() } : { cam: cam() }),
  over(g, W, H, p, C, env) {
    const [A, B] = parts(W, H), z = z1(W, H), T = tags(g, W, H, C, env), wide = B[0] > 0, P = eye([1.927, 1.296, 0], [1.498, 1.227, 1.117], cam(), A), rust = mix(C.power, C.accent, 0.35), late = p > 0.6, fix = seg(p, 0.86, 0.92);
    if (xr(p)) { const k = p < 0.795 ? seg(p, 0.22, 0.38) : 0.35 * (1 - fix), c = [P(1.82, 2.03, -0.62), P(1.82, 2.03, 0.62)], n = [P(1.62, 1.92, 2.5), P(1.62, 1.92, -2.5)]; line(g, c, C.struct, 6 * z); for (let i = 0; i < 9; i++) { const u = 0.2 + i * 0.075, q = cl(k * 1.8 - Math.abs(i - 4) * 0.16, 0, 1); disc(g, lerp(c[0][0], c[1][0], u), lerp(c[0][1], c[1][1], u) + ((i * 5) % 3 - 1) * 1.4 * z, (1.6 + (i * 3 % 4) * 0.7) * q * z, rust); }
      const m = [(c[0][0] + c[1][0]) / 2, (c[0][1] + c[1][1]) / 2]; for (const [q, r] of [[m, 21], [n[0], 12], [n[1], 12]]) if (q[0] > A[0] && q[0] < A[0] + A[2]) { if (r < 20) disc(g, q[0], q[1], 3.4 * k * z, rust); disc(g, q[0], q[1], r * z, null, fix > 0.5 ? C.hyd : C.accent, 2.6); }
      T("العارضة العابرة", m[0], m[1], { at: "tT", d: 25 * z, c: fix > 0.5 ? C.hyd : C.accent }); if (p < 0.42) T("وصلة الدعامة", Math.min(n[1][0], A[0] + A[2] - 56 * z), n[1][1], { at: "bl", d: 16 * z, c: C.accent }); }
    else { const u = seg(p, 0.03, 0.17), q = P(lerp(2.6, -1.5, u), 1.3, 0.55); disc(g, q[0], q[1], 24 * z, alpha(C.accent, 0.12), C.ink, 2.6); if (p > 0.1) T("لا شيء ظاهر", A[0] + A[2] / 2, A[1] + A[3], { at: "t", d: 5, c: C.hyd }); }
    // the damage over the years; the visits stand on the time line
    const m = 22 * z, b = [B[0] + m, B[1] + (wide ? 60 : 28) * z, B[2] - m * 1.8, B[3] - (wide ? 100 : 50) * z]; g.fillStyle = C.bg; g.fillRect(...B); line(g, wide ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 1.5); const { X, Y } = axes(g, b, C, { xn: env.t("الزمن"), yn: env.t("الضرر") });
    g.fillStyle = alpha(C.power, 0.12); g.fillRect(X(0), Y(1), X(1) - X(0), Y(LIM) - Y(1)); line(g, [[X(0), Y(LIM)], [X(1), Y(LIM)]], C.power, 2, { dash: [7, 5] }); T("حد الإصلاح الهيكلي", X(0.32), Y(LIM), { at: "t", d: 4, c: C.power, mw: b[2] * 0.7 });
    const curve = (f, u, c, w) => { const q = []; for (let i = 0; i <= 40; i++) { const v = u * i / 40; if (f(v) > 1) break; q.push([X(v), Y(f(v))]); } line(g, q, c, w); return q[q.length - 1]; };
    const un = seg(p, 0.04, 0.17) * 0.2 + seg(p, 0.22, 0.4) * 0.2 + seg(p, 0.43, 0.56) * 0.6, uf = seg(p, 0.61, 0.73), pre = seg(p, 0.8, 0.86) * 0.44, visit = (u, f, s) => { const x = X(u), y = Y(f(u)); line(g, [[x, Y(0)], [x, y]], alpha(C.ink, 0.6), 1.6, { dash: [3, 4] }); box(g, x - 4 * z, Y(0) - 4 * z, 8 * z, 8 * z, 1, C.ink); if (s) (s > 0 ? tick : cross)(g, x, y, 9 * z, C); };
    curve(slow, un, late ? alpha(C.sys, 0.35) : C.sys, 3.4 * z); if (un > 0.8 && !late) T("استعمال عادي", X(0.66), Y(slow(0.66)), { at: "br", d: 12 * z, c: C.sys });
    if (!late) { if (un > 0.79) visit(0.8, slow, 1); if (un > 0.79) T("كُشف في وقته", X(0.8), Y(slow(0.8)), { at: "l", d: 13 * z, c: C.hyd }); }
    else if (p < 0.79) { curve(fast, Math.min(uf, 0.735), C.accent, 3.4 * z); T("استعمال شديد", X(0.42), Y(fast(0.42)), { at: "l", d: 10 * z, c: C.accent }); line(g, [[X(0.8), Y(0)], [X(0.8), Y(1)]], alpha(C.ink, 0.6), 1.6, { dash: [3, 4] }); box(g, X(0.8) - 4 * z, Y(0) - 4 * z, 8 * z, 8 * z, 1, C.ink); if (uf > 0.72) { cross(g, X(0.8), Y(0.95), 9 * z, C); T("فات الأوان", X(0.8), Y(0.95), { at: "rb", d: 12 * z, c: C.power }); } }
    else { // shorter visits: found small, treated, protected; it starts again from almost nothing
      curve(fast, pre, C.accent, 3.4 * z); const k = seg(p, 0.87, 0.99); if (pre > 0.43) { visit(0.44, fast, 1); if (fix > 0) { line(g, [[X(0.44), Y(fast(0.44))], [X(0.44), Y(lerp(fast(0.44), 0.01, fix))]], C.hyd, 3 * z); const q = []; for (let i = 0; i <= 30 * k; i++) { const v = i / 30 * 0.44; q.push([X(0.44 + v), Y(fast(v) + 0.01)]); } if (q.length > 1) line(g, q, C.accent, 3.4 * z); } if (k > 0.98) { line(g, [[X(0.88), Y(0)], [X(0.88), Y(fast(0.44))]], alpha(C.ink, 0.6), 1.6, { dash: [3, 4] }); tick(g, X(0.88), Y(fast(0.44)), 9 * z, C); } T("كُشف في وقته", X(0.44), Y(fast(0.44)), { at: "t", d: 12 * z, c: C.hyd }); } for (const u of [0.44, 0.88]) box(g, X(u) - 4 * z, Y(0) - 4 * z, 8 * z, 8 * z, 1, C.ink); }
  },
};
