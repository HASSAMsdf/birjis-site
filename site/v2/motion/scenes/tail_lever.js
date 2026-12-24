// E103: the aircraft on its main wheels is a lever: the weight a little ahead of them, a hand on the tailcone far behind; under it the same lever as a bar, at the same places.
import { seg, lerp, alpha, z1, tags, fade, side, ground, sideAt, person, arrow, line, poly, disc, box, cross, D2R } from "../draw.js";
export default {
  id: "tail_lever", kind: "diagram", dur: 18,
  labels: { "المرتكز": "Fulcrum", "الوزن": "Weight", "قوتك": "Your force", "ذراع قصيرة": "Short arm", "ذراع طويلة": "Long arm", "نصف الذراع": "Half the arm", "المثبت الأفقي": "Horizontal stabilizer", "القوة": "Force", "المسافة": "Distance" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), len = Math.min(W * 0.93, H * 1.25), gy = H * 0.53, x = W / 2 - len * 0.13, y = gy - ground(len);
    const press = seg(p, 0.27, 0.42), half = seg(p, 0.78, 0.86), down = press * (1 - seg(p, 0.7, 0.76)) + seg(p, 0.87, 0.97), a = 8.5 * down, R = a * D2R;
    // the axle of the main wheels is the fulcrum: the aircraft turns about it
    const m0 = sideAt("main_wheel_tire", x, y, len), n0 = sideAt("nose_wheel_tire", x, y, len), k = (m0[0] - n0[0]) / 1.65, dx = m0[0] - x, dy = m0[1] - y, X = m0[0] - (dx * Math.cos(R) - dy * Math.sin(R)), Y = m0[1] - (dx * Math.sin(R) + dy * Math.cos(R));
    const P = (f, u) => { const q = [(1.54 - f) * k, (0.22 - u) * k]; return [m0[0] + q[0] * Math.cos(R) - q[1] * Math.sin(R), m0[1] + q[0] * Math.sin(R) + q[1] * Math.cos(R)]; };
    line(g, [[4, gy], [W - 4, gy]], C.muted, 2.5); if (down > 0.05) fade(g, 0.3, () => side(g, x, y, len, 0, C, { ghost: true })); side(g, X, Y, len, a, C, { edge: C.ink, hi: { horizontal_stabilizer: C.struct } });
    const f0 = lerp(-1.95, -0.2, half), h0 = P(f0, lerp(1.13, 1.42, half)), cg = P(1.85, 1.25), on = p > 0.24 ? 1 : 0, need = lerp(0.075, 0.15, half) * H;
    // the forces on the aircraft
    disc(g, ...cg, 6 * z, C.bg, C.ctrl, 2.4); arrow(g, ...cg, cg[0], cg[1] + H * 0.2, C.ctrl, 5 * z, 13 * z);
    if (on) { arrow(g, h0[0], h0[1] - need - 4, h0[0], h0[1] - 3, C.accent, 5 * z, 12 * z); }
    poly(g, [[m0[0], gy + 1], [m0[0] - 9 * z, gy + 15 * z], [m0[0] + 9 * z, gy + 15 * z]], C.sys, C.ink, 1.2);
    const trade = seg(p, 0.46, 0.51) - seg(p, 0.69, 0.73); if (on) { const q = P(half > 0.02 ? f0 + 0.45 : -1.5, 0), ph = 1.75 * k; person(g, q[0], gy, ph, C, { face: 1, reach: [h0[0], h0[1] - 2] }); }
    // the same lever as a bar
    if (trade < 1) fade(g, 1 - trade, () => {
    const by = H * 0.78, B = (f) => { const d = (1.54 - f) * k; return [m0[0] + d * Math.cos(R), by + d * Math.sin(R)]; }, w = B(1.85), e = B(f0), l = B(3.6), r = B(-2.3);
    for (const [q, b] of [[cg, w], [h0, e], [m0, [m0[0], by]]]) if (b !== e || on) line(g, [[b[0], gy + 6], [b[0], b[1] - 6]], alpha(C.muted, 0.55), 1.2, { dash: [3, 5] });
    line(g, [l, r], C.struct, 7 * z); line(g, [w, [m0[0], by]], C.ctrl, 7 * z, { cap: "butt" }); if (on) line(g, [[m0[0], by], e], C.accent, 7 * z, { cap: "butt" });
    poly(g, [[m0[0], by + 3 * z], [m0[0] - 13 * z, by + 26 * z], [m0[0] + 13 * z, by + 26 * z]], C.sys, C.ink, 1.5); const s = 22 * z; box(g, w[0] - s * 0.75, w[1] - s - 3 * z, s, s, 2, alpha(C.ctrl, 0.5), C.ctrl, 2);
    if (on) arrow(g, e[0], e[1] - need, e[0], e[1] - 5 * z, C.accent, 5 * z, 12 * z);
    T.keep([w[0] - s, w[1] - s * 1.3, s * 2.2, s * 1.4]); T("المرتكز", m0[0], by + 26 * z, { at: "b", d: 5, c: C.sys }); if (p < 0.24) T("ذراع قصيرة", (w[0] + m0[0]) / 2, by, { at: "l", d: 24 * z, c: C.ctrl }); if (on) T(half > 0.5 ? "نصف الذراع" : "ذراع طويلة", e[0], e[1], { at: "b", d: 14 * z, c: C.accent });
    });
    // what is paid for what: the force and the distance of the hand and of the weight, in their true ratio
    fade(g, trade, () => { const w0 = Math.min(W * 0.4, 230 * z), h1 = 12 * z, yy = H * 0.7; ["القوة", "المسافة"].forEach((n, i) => { const x0 = W / 2 + (i ? W * 0.05 : -W * 0.05 - w0), v = i ? [1, 0.09] : [0.09, 1]; T(n, x0 + w0 / 2, yy, { at: "t", d: 6 * z }); v.forEach((u, j) => box(g, x0, yy + 8 * z + j * h1 * 1.7, Math.max(4, w0 * u), h1, 2, j ? C.ctrl : C.accent)); }); });
    if (p < 0.24 || p > 0.46) T("الوزن", cg[0], cg[1] - 5, { at: "tl", d: 26 * z, lead: true, c: C.ctrl }); if (on) T("قوتك", h0[0], h0[1] - need * 0.8, { at: "rt", d: 8, c: C.accent });
    if (p > 0.24 && p < 0.46) { const c = P(-2.75, 0.95); cross(g, c[0], c[1], 9 * z, C, C.power); T("المثبت الأفقي", c[0], c[1], { at: "b", d: 15 * z, c: C.power }); }
  },
};
