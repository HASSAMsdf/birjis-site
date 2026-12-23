// E050: the right pedal moves the rudder's trailing edge right and, through the steering bungee, turns the nosewheel a little; right braking turns the wheel further than the pedal asked and the bungee
// stretches; in the air the cam holds the wheel straight, and the pedals move the rudder alone. Seen from above, the nose at the top; the link is drawn simply, not as the aircraft's own part.
import { seg, lerp, alpha, mix, tags, fit, line, arrow, poly, box, disc, spring, curve, side, ground, land, pipe, at, D2R } from "../draw.js";
const ped = (p) => seg(p, 0.04, 0.16) - seg(p, 0.45, 0.54) + seg(p, 0.77, 0.84) - 2 * seg(p, 0.87, 0.95), brk = (p) => seg(p, 0.23, 0.27) - seg(p, 0.43, 0.46), air = (p) => seg(p, 0.6, 0.7);
export default {
  id: "pedal_steering", kind: "model", dur: 20, three: "aircraft",
  labels: { "دفة الاتجاه": "Rudder", "العجلة الأمامية": "Nosewheel", "نابض التوجيه": "Steering bungee", "الدواستان": "Pedals", "مكبح اليمنى": "Right brake", "حدبة التوسيط": "Centering cam", "على الأرض": "On the ground", "في الجو": "In the air" },
  facts: ["steer.bungee_deg", "steer.diff_brake_deg"],
  rect: (W, H) => [0, 0, W * 0.42, H * 0.68],
  view: (p, C) => ({ anim: { rudder: 0.5 + 0.5 * ped(p) }, solid: ["horizontal_stabilizer", "elevator", "vertical_stabilizer", "fuselage"], ghost: "rest", glow: { rudder: C.accent }, cam: { fit: ["rudder", "elevator"], dir: [-1, 0.62, 0], k: 0.98, fov: 30 } }),
  over(g, W, H, p, C, env) {
    const x0 = W * 0.42, B = [x0, 0, W - x0, H], T = tags(g, W, H, C, env), F = fit(B, 62, 92, 6), { s, P } = F, d = ped(p), b = brk(p), up = air(p), pull = d * 10, wheel = lerp(pull + 20 * b, 0, up);
    line(g, [[x0, 10], [x0, H - 10]], C.line, 1); const cx = 31, cy = 24, on = (x, y, a, X, Y) => [X + x * Math.cos(a) - y * Math.sin(a), Y + x * Math.sin(a) + y * Math.cos(a)], a = wheel * D2R, be = -d * 16 * D2R;
    // the outline of the nose and the cabin, faint
    const hull = [[31, 1], [41, 5], [46, 16], [49, 40], [49, 70], [46, 91]]; for (const k of [1, -1]) line(g, curve(hull.map(([x, y]) => P(31 + (x - 31) * k, y)), 6), alpha(C.struct, 0.45), 1.5);
    // how far the wheel turns: with the pedals alone, and with the brake
    if (up < 0.5) for (const [v, k, i] of [[10, "steer.bungee_deg", d > 0.9 && b < 0.3], [30, "steer.diff_brake_deg", b > 0.9]]) for (const m of [-1, 1]) { const u = v * m * D2R, q = [cx + Math.sin(u) * 20, cy - Math.cos(u) * 20]; line(g, [P(cx, cy), P(...q)], alpha(C.ink, i && m > 0 ? 0.9 : 0.3), 1.4, { dash: [4, 4] }); if (i && m > 0) T(env.fact(k), ...P(...q), { raw: true, at: "rt", d: 5, c: C.accent }); }
    else line(g, [P(cx, cy), P(cx, cy - 20)], alpha(C.ink, 0.6), 1.4, { dash: [4, 4] });
    at(...P(cx, cy), a, () => { box(g, -4 * s, -13 * s, 8 * s, 26 * s, 3.4 * s, mix(C.bg, C.struct, 0.4), C.ink, 1.8); for (let i = -2; i < 3; i++) line(g, [[-2.6 * s, i * 4.4 * s], [2.6 * s, i * 4.4 * s]], alpha(C.ink, 0.35), 1.4); line(g, [[-13 * s, 0], [0, 0]], C.ctrl, 2.4 * s); }, g);
    // the collar that turns with the wheel, with its notch: when the strut extends, the cam drops into the notch and holds the wheel straight
    at(...P(cx, cy), a, () => { disc(g, 0, 0, 4.6 * s, mix(C.panel, C.struct, 0.6), C.ink, 1.6); poly(g, [[-2 * s, -4.9 * s], [2 * s, -4.9 * s], [0, -1.4 * s]], C.bg, C.ink, 1.4); }, g); if (up > 0.02) { const y = cy - 1.7 - 7 * (1 - seg(up, 0.3, 1)); g.save(); g.globalAlpha = Math.min(1, up * 3); poly(g, [P(cx - 1.8, y - 3.3), P(cx + 1.8, y - 3.3), P(cx, y)], C.accent, C.accent, 1); box(g, ...P(cx - 1.8, y - 8), 3.6 * s, 4.8 * s, 1, C.accent); g.restore(); }
    // the pedals: one goes forward as the other comes back; the right toe brake and its wheel
    const py = 61, pr = on(14, 0, be, cx, py), pl = on(-14, 0, be, cx, py); line(g, [P(...pl), P(...pr)], C.struct, 1.8 * s); disc(g, ...P(cx, py), 1.8 * s, C.ink);
    pipe(g, [P(pr[0] + 5, pr[1] - 1), P(56, pr[1] - 1), P(56, 77)], C, C.hyd, b, p * 500, { w: 3, gap: 14 }); for (const [x, lit] of [[6, 0], [56, b]]) box(g, ...P(x - 3.4, 76), 6.8 * s, 14 * s, 2.6 * s, mix(mix(C.bg, C.struct, 0.4), C.hyd, 0.7 * lit), lit > 0.5 ? C.hyd : C.muted, 1.6);
    for (const [q, h] of [[pl, d < -0.3], [pr, d > 0.3]]) box(g, ...P(q[0] - 5, q[1] - 3), 10 * s, 6 * s, 1.6 * s, h ? alpha(C.accent, 0.75) : mix(C.panel, C.struct, 0.6), h ? C.accent : C.ink, 1.7);
    // the bungee: a spring in a cylinder, between the pedal bar and the arm on the wheel
    const e1 = P(...on(-13, 0, a, cx, cy)), e2 = P(...on(9, 0, be, cx, py)), L = Math.hypot(e2[0] - e1[0], e2[1] - e1[1]), L0 = Math.hypot(22, 37) * s, ex = (L - L0) / s, ux = (e2[0] - e1[0]) / L, uy = (e2[1] - e1[1]) / L, at0 = (k) => [e1[0] + ux * k, e1[1] + uy * k], m1 = 9 * s, m2 = L - 9 * s, hot = Math.abs(ex) > 1.4 ? C.accent : C.sys;
    line(g, [e1, at0(m1)], C.ink, 1.4 * s); line(g, [at0(m2), e2], C.ink, 1.4 * s); at(...at0(m1 - 2 * s), Math.atan2(uy, ux), () => box(g, 0, -3.6 * s, L0 - 14 * s, 7.2 * s, 2 * s, alpha(hot, 0.16), hot, 1.6), g); spring(g, ...at0(m1), ...at0(m2), 7, 2.7 * s, hot, 2.2); for (const e of [e1, e2]) disc(g, ...e, 1.5 * s, C.bg, C.ink, 1.6);
    if (Math.abs(ex) > 1.4) { const n = [-uy * 7 * s, ux * 7 * s], c = at0(L / 2); for (const k of [-1, 1]) { const u = [c[0] + n[0] + ux * k * 3 * s, c[1] + n[1] + uy * k * 3 * s], v = [c[0] + n[0] + ux * k * 12 * s, c[1] + n[1] + uy * k * 12 * s]; ex > 0 ? arrow(g, ...u, ...v, C.accent, 2.4, 8) : arrow(g, ...v, ...u, C.accent, 2.4, 8); } }
    // the aircraft on the ground, then off it
    const S = [8, H * 0.76, x0 - 16, H * 0.24 - 6], len = Math.min(S[2] * 0.86, S[3] * 2.2), gy = S[1] + S[3] - 8, ay = gy - ground(len) - up * S[3] * 0.24; land(g, S[0], gy, S[2], 6, C); side(g, S[0] + S[2] * 0.46, ay, len, 4 * up, C, { prop: true, hi: { nose_wheel_tire: C.ctrl } });
    T.keep([...P(cx - 14, cy - 13), 22 * s, 26 * s]); T.keep([...P(cx - 20, py - 7), 40 * s, 14 * s]); T.keep([Math.min(e1[0], e2[0]), e1[1], Math.abs(e2[0] - e1[0]), e2[1] - e1[1]]); T.keep([S[0], ay - len * 0.18, S[2], len * 0.36]);
    T(up > 0.5 ? "في الجو" : "على الأرض", S[0] + S[2] / 2, S[1] - 2, { at: "btT", d: 0, c: up > 0.5 ? C.sys : C.muted }); const R = env.at("rudder"); if (R) T("دفة الاتجاه", ...R, { at: "bltr", d: Math.max(26, x0 * 0.26), c: C.accent, mw: x0 - 14 });
    if (p < 0.6) T("العجلة الأمامية", ...P(cx + 6, cy + 3), { at: "r", d: 6, c: C.ctrl, mw: 21 * s }); T("نابض التوجيه", ...P(cx + 3, 43), { at: "r", d: 7, c: hot, mw: 25 * s }); if (b > 0.5) T("مكبح اليمنى", ...P(52, 84), { at: "l", d: 5, c: C.hyd }); else T("الدواستان", ...P(cx, py + 5), { at: "bB", d: 5, c: C.ink });
    if (up > 0.6) T("حدبة التوسيط", ...P(cx + 4, cy - 5), { at: "r", d: 7, c: C.accent, mw: 23 * s });
  },
};
