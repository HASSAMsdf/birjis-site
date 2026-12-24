// E046: what a coat of paint can do to an aileron. On its hinge line alone it lies level; paint adds weight mostly behind the hinge and the trailing edge drops (tail-heavy). In flight a gust lifts the wing, the heavy trailing edge lags and hangs down,
// a lowered aileron adds lift, and the push goes the way the wing is already moving: every swing is larger, which is flutter. Balanced again, the aileron keeps with the wing and the movement dies.
// Sources: AC 43.13-1B 1-38 and 4-36, FAA-H-8083-31B ch. 1 and 4. Sizes, times and the coat's thickness are only for the picture.
import { seg, segLin, lerp, alpha, mix, split, fit, z1, tags, line, poly, disc, arrow, box, at, wind, fade, tick, PI2 } from "../draw.js";
const two = (W, H) => (W > H * 2 ? split(W, H, 0.38) : [[0, 0, W, H * 0.33], [0, H * 0.33, W, H * 0.67]]), HEAVY = "ثقيل الحافة الخلفية", ST = 0.355;
const st = (p) => { const u = 0.1 * seg(p, 0.41, 0.48) + 3 * segLin(p, 0.56, 0.74), v = 3.4 * segLin(p, 0.8, 0.94), bal = p > 0.77, t = bal ? v : u, A = bal ? 0.95 * Math.exp(-0.95 * v) : 0.34 * Math.exp(0.36 * u), on = bal ? 1 : seg(p, 0.4, 0.44); return { bal, u, v, y: A * Math.sin(t * PI2) * on, d: bal ? 0 : 0.26 * (1 + A) * Math.cos(t * PI2) * on }; };
export default {
  id: "tail_heavy", kind: "model", dur: 26, three: "aircraft",
  labels: { "الجنيح": "Aileron", "الجناح": "Wing", "خط المفصلة": "Hinge line", "وزن ما خلفها": "Weight behind it", "ثقل الموازنة": "Balance weight", "الحافة الخلفية": "Trailing edge", "طبقات الطلاء": "Layers of paint", [HEAVY]: "Tail-heavy", "هبّة هواء": "Gust", "رفع إضافي": "Extra lift", "رفرفة": "Flutter", "متوازن": "Balanced", "حركة الجناح": "Wing movement" },
  facts: [],
  rect: (W, H) => two(W, H)[0],
  view: (p, C) => ({ ghost: "rest", glow: { aileron: C.accent }, anim: { aileron: 0.5 + (p < ST ? 0 : st(p).d * 0.9) }, cam: { fit: ["aileron"], dir: [-1, 0.5, 0.42], k: 0.98, fov: 26 } }),
  over(g, W, H, p, C, env) {
    const B = two(W, H)[1], z = z1(W, H), T = tags(g, W, H, C, env), skin = mix(C.panel, C.struct, 0.55); line(g, B[0] ? [[B[0], 10], [B[0], H - 10]] : [[10, B[1]], [W - 10, B[1]]], C.line, 1);
    // the aileron in section, turned about its hinge (nose to the left; + is trailing edge down)
    const ail = (o, s, ang, paint, wt, c) => at(o[0], o[1], ang, () => { const q = [[-0.9, -0.35], [-0.6, -0.62], [0, -0.72], [5.4, -0.04], [5.4, 0.04], [0, 0.72], [-0.6, 0.62], [-0.9, 0.35]].map(([x, y]) => [x * s, y * s]); poly(g, q, alpha(c, 0.5), c, 1.6 * z); if (paint > 0) for (const k of [-1, 1]) line(g, [[-0.5, 0.66], [0, 0.76], [5.4 * paint, 0.76 - 0.7 * paint]].map(([x, y]) => [x * s, k * (y * s + 2.5 * z)]), C.ctrl, 5 * z); disc(g, -0.5 * s, 0, wt * s, C.ink, C.bg, 1); disc(g, 0, 0, 0.17 * s, C.bg, C.ink, 2 * z); }, g);
    if (p < ST) {
      const F = fit(B, 11, 7.6, 8), P = (x, y) => F.P(x + 3.2, y + 2.9), s = F.s * 1.28, o = P(0, 0), paint = seg(p, 0.18, 0.27), ang = 0.36 * seg(p, 0.22, 0.32), tip = (x, y) => [o[0] + (x * Math.cos(ang) - y * Math.sin(ang)) * s, o[1] + (x * Math.sin(ang) + y * Math.cos(ang)) * s];
      line(g, [P(-3, 3.2), P(7.6, 3.2)], C.muted, 2); poly(g, [[o[0], o[1] + 0.2 * s], P(-0.9, 3.2), P(0.9, 3.2)], C.panel, C.muted, 1.6); ail(o, s, ang, paint, 0.3, C.accent); line(g, [P(-2.6, 0), P(7.4, 0)], C.muted, 1.2, { dash: [3, 5] });
      const w = tip(-0.5, 0), cg = tip(2.4, 0); arrow(g, w[0], w[1] + 0.75 * s, w[0], w[1] + 1.75 * s, C.ink, 3 * z, 9 * z); const y1 = cg[1] + 0.62 * s; arrow(g, cg[0], y1, cg[0], y1 + (0.5 + 0.75 * paint) * s, paint > 0.02 ? C.ctrl : C.ink, (3 + 1.4 * paint) * z, 9 * z); if (p < 0.18) T("وزن ما خلفها", cg[0], y1 + 0.5 * s, { at: "rb", d: 10, c: C.ink });
      T.keep([o[0], o[1] - 0.7 * s, 4 * s, 1.4 * s]); T("ثقل الموازنة", w[0], w[1] - 0.6 * s, { at: "t", d: 8 * z, lead: true }); if (p < 0.18) { T("خط المفصلة", ...P(0.8, 2.75), { at: "r", d: 8, c: C.muted }); T("الجنيح", ...tip(2.8, -0.5), { at: "t", d: 6, c: C.accent }); } else { if (paint > 0.5) T("طبقات الطلاء", ...P(3.4, -0.6), { at: "t", d: 6, c: C.ctrl }); if (p > 0.31) T(HEAVY, ...P(4.6, 3.2), { at: "bT", d: 6, c: C.accent }); }
      return;
    }
    // in flight: the wing's rear part and the aileron move together, the light outline is the still-air place
    const S = [B[0], B[1], B[2], B[3] * 0.62], lx = -(B[2] / 2) / Math.min((B[2] - 8) / 14, (B[3] * 0.62 - 8) / 6.4) - 1.1, G = [B[0] + 14, B[1] + B[3] * 0.66, B[2] - 28, B[3] * 0.32], F = fit(S, 14, 6.4, 4), s = F.s, P = (x, y) => F.P(x + 7.6, y + 3.4), m = st(p), o = P(0.4, -m.y), fix = seg(p, 0.755, 0.785), dx = -s;
    const wing = (dy, f, e, w) => { const q = [[lx, -1.35 - (-8 - lx) * 0.03], [-4.4, -1.18], [-0.7, -0.8], [-1.15, 0], [-0.7, 0.8], [-4.4, 1.18], [lx, 1.35 + (-8 - lx) * 0.03]].map(([x, y]) => P(x + 0.4, y - dy)); if (f) poly(g, q, f); line(g, q, e, w, f ? {} : { dash: [4, 4] }); }; wing(0, null, C.line, 1.4); line(g, [P(0, -0.72), P(5.8, 0), P(0, 0.72)], C.line, 1.4, { dash: [4, 4] });
    const gu = seg(p, 0.36, 0.4) * (1 - seg(p, 0.5, 0.56)); fade(g, gu, () => { for (let i = 0; i < 4; i++) { const x = -6 + i * 1.6, a = (p * 26 + i * 0.3) % 1; arrow(g, ...P(x, 3 - a * 0.6), ...P(x, 1.9 - a * 0.6), C.ink, 3 * z, 9 * z); } if (gu > 0.9) T("هبّة هواء", ...P(-0.9, 2.4), { at: "r", d: 2, c: C.ink }); });
    wing(m.y, skin, C.muted, 1.6 * z); ail(o, s, m.d, 1, lerp(0.3, 0.42, fix), m.bal ? C.hyd : C.accent);
    const lf = Math.abs(m.d) > 0.04 && p > 0.5 ? Math.sign(m.d) * Math.min(1, Math.abs(m.d) * 4) : 0; if (lf) { const x = 1.6, k = lf > 0 ? -1 : 1; arrow(g, ...P(x, -m.y + k * 0.95), ...P(x, -m.y + k * (1 + 1.4 * Math.abs(lf))), C.sys, 5 * z, 13 * z); if (p > 0.54 && lf > 0) T("رفع إضافي", ...P(x, -m.y - 1.9), { at: "r", d: 14 * z, c: C.sys }); }
    // the way the wing is going: the extra lift points the same way
    if (p > 0.56 && !m.bal) { const v = Math.cos(m.u * PI2), k = v > 0 ? -1 : 1, x = -3.6; if (Math.abs(v) > 0.15) { arrow(g, ...P(x, -m.y + k * 1.4), ...P(x, -m.y + k * (1.45 + 1.1 * Math.abs(v))), C.ink, 4 * z, 11 * z); if (p > 0.7 && k < 0) T("حركة الجناح", ...P(x, -m.y - 1.9), { at: "rl", d: 12 * z, c: C.ink }); } }
    // the wing's movement against time: growing, then the balanced one dying out from the same place
    const X = (t) => G[0] + G[2] * t / 3.5, Yg = (v) => G[1] + G[3] * (0.5 - v * 0.42), trace = (n, f, c, w) => { const q = []; for (let t = 0; t <= n; t += 0.04) q.push([X(t), Yg(f(t))]); if (q.length > 1) { line(g, q, c, w * z); disc(g, ...q[q.length - 1], 3.6 * z, c); } }; box(g, ...[G[0] - 6, G[1], G[2] + 12, G[3]], 6, C.panel, C.line, 1); line(g, [[X(0), Yg(0)], [X(3.5), Yg(0)]], C.muted, 1);
    trace(m.u, (t) => 0.34 * Math.exp(0.36 * t) * Math.sin(t * PI2), m.bal ? alpha(C.power, 0.4) : p < 0.56 ? C.accent : C.power, 2.6); if (m.bal) trace(m.v, (t) => 0.95 * Math.exp(-0.95 * t) * Math.sin(t * PI2), C.hyd, 2.8);
    T.keep([P(-6, 0)[0], P(0, -m.y - 0.8)[1], 11 * s, 1.6 * s]); if (p < 0.56) { T("حركة الجناح", X(3.4), Yg(0.55), { at: "l", d: 2, c: C.muted }); T("الجناح", ...P(-4.6, -1.3 - m.y), { at: "t", d: 6, c: C.muted }); T("الحافة الخلفية", ...P(4.6, 1.5), { at: "b", d: 6, c: C.accent }); } else if (p > 0.66 && !m.bal) T("رفرفة", X(0.6), Yg(0.8), { at: "Tb", d: 0, c: C.power }); if (m.bal) { T("متوازن", ...P(3, 1), { at: "b", d: 8, c: C.hyd }); if (p > 0.94) tick(g, ...P(6, 2.4), 10 * z, C); }
  },
};
