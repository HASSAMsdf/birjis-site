// E127: a tool board on which every tool has its own shadow. Four tools go through the open aft cabin partition into the tailcone of the real aircraft, three come back: the empty shadow says it before the partition is closed. The lamp finds the
// screwdriver by the elevator cable, the lens shows what it would have done between the cable and its pulley, and only a full board closes the partition.
import { seg, segLin, lerp, cl, alpha, mix, split, z1, tags, line, label, poly, disc, box, at, fade, lens, pulley, tick, cross, D2R } from "../draw.js";
const TAIL = ["fuselage", "horizontal_stabilizer", "elevator", "vertical_stabilizer", "rudder"], lay = (W, H) => split(W, H, W / H > 1.35 ? 0.58 : 0.5), J = 0.72, F = 0.87;
// the six tools in the order of the board, one unit high: outlines, then discs [x, y, r, hole]
const TOOL = [
  [[[-0.05, -0.3], [0.05, -0.3], [0.05, 0.27], [0.15, 0.34], [0.13, 0.5], [0.055, 0.5], [0.055, 0.39], [-0.055, 0.39], [-0.055, 0.5], [-0.13, 0.5], [-0.15, 0.34], [-0.05, 0.27]], [0, -0.36, 0.14], [0, -0.36, 0.075, 1]],
  [[[-0.05, -0.25], [0.05, -0.25], [0.04, 0.08], [0.07, 0.13], [0.07, 0.5], [-0.07, 0.5], [-0.07, 0.13], [-0.04, 0.08]], [0, -0.34, 0.15], [0, -0.34, 0.05, 1]],
  [[[-0.085, -0.5], [0.085, -0.5], [0.085, -0.14], [0.03, -0.09], [0.03, 0.42], [0.055, 0.5], [-0.055, 0.5], [-0.03, 0.42], [-0.03, -0.09], [-0.085, -0.14]]],
  [[[-0.02, -0.2], [0.02, -0.2], [0.02, 0.16], [0.055, 0.2], [0.055, 0.5], [-0.055, 0.5], [-0.055, 0.2], [-0.02, 0.16]], [0, -0.32, 0.18], [0, -0.32, 0.135, 1]],
  [1, -1].map((s) => [[-0.2, -0.5], [-0.12, -0.5], [-0.03, -0.02], [0.075, 0.14], [0.05, 0.5], [0.006, 0.5], [0.006, 0.2], [-0.1, 0.03]].map(([x, y]) => [x * s, y])),
  [[[-0.075, -0.12], [-0.15, -0.28], [-0.15, -0.42], [0.15, -0.42], [0.15, -0.28], [0.075, -0.12], [0.075, 0.5], [-0.075, 0.5]]],
];
export default {
  id: "shadow_board", kind: "model", dur: 28, three: "aircraft",
  labels: { "جدار المقصورة الخلفي": "Aft cabin partition", "مخروط الذيل": "Tailcone", "ظل فارغ": "Empty shadow", "لا تغلق": "Do not close", "المفك": "Screwdriver", "دفة الارتفاع": "Elevator", "لو أغلقت": "If you had closed", "حرة": "Free" },
  facts: [],
  rect: (W, H) => lay(W, H)[0],
  view: (p, C) => { const j = seg(p, 0.755, 0.785) * (p < F ? 1 : 1 - seg(p, F, F + 0.01)), u = segLin(p, 0.945, 0.995);
    return { only: TAIL, ghost: ["fuselage"], solid: ["elt", "tailcone_bulkhead", "control_cable", "pulley"], anim: { elevator: 0.5 - 0.14 * j - 0.45 * Math.sin(u * Math.PI * 2) }, glow: { control_cable: C.ctrl, ...(p > 0.19 && p < 0.36 ? { elt: C.accent } : {}), ...(p > J && p < F ? { elevator: C.power } : u > 0 ? { elevator: C.hyd } : {}) }, cam: { fit: ["elt", "elevator"], dir: [0, 0.1, -1], k: 0.96, fov: 24 } }; },
  over(g, W, H, p, C, env) {
    const [A, B] = lay(W, H), z = z1(W, H), T = tags(g, W, H, C, env), wide = B[0] > 0, e = env.at("elt") || [A[2] * 0.2, A[3] / 2], b = env.at("tailcone_bulkhead") || [A[2] * 0.6, A[3] / 2], m = Math.max((b[0] - e[0]) / 1.15, 1), P = (f, u) => [e[0] + (-0.61 - f) * m, e[1] + (1 - u) * m];
    line(g, wide ? [[B[0], 8], [B[0], H - 8]] : [[8, B[1]], [W - 8, B[1]]], C.line, 1.5);
    // the board and its slots
    const c = wide ? 3 : 6, X = B[0] + 12, Y = B[1] + 32, w = B[2] - 24, h = B[3] - 42, sw = w / c, sh = h / (6 / c), S = Math.min(sh * 0.76, sw * 2.3), at0 = (i) => [X + sw * ((i % c) + 0.5), Y + sh * (Math.floor(i / c) + 0.44)];
    box(g, X, Y, w, h, 8, mix(C.panel, C.struct, 0.2), C.muted, 1.4);
    const draw = (i, x, y, s, a, f, k) => at(x, y, a, () => { g.scale(s, s); for (const q of TOOL[i]) if (Array.isArray(q[0])) poly(g, q, f, k, 1.4 / s); else disc(g, q[0], q[1], q[2], q[3] ? (k ? (i === 3 ? alpha(C.sys, 0.6) : C.panel) : null) : f, k, 1.4 / s); }, g);
    // where each tool is: k 0 on the board, 1 at work in the tailcone
    const t0 = [0.2, 0.215, 0.23, 0.245, 0, 0.555], t1 = [0.365, 0.385, F + 0.003, 0.405, 0, F + 0.018], K = (i) => (i === 4 ? 0 : seg(p, t0[i], t0[i] + 0.035) - seg(p, t1[i], t1[i] + 0.035)), work = [[-0.95, 1.12, 1.1], [-0.42, 1.12, -0.5], [-0.78, 0.86, -1.9], [-1.2, 1.0, 0.7], 0, [-0.62, 1.2, 0]], hid = seg(p, 0.36, 0.4), seen = seg(p, 0.655, 0.675);
    const op = seg(p, 0.155, 0.185) - seg(p, 0.92, 0.945), lost = P(-1.5, 0.76), ms = Math.min(S, 0.6 * m);
    const ON = [0, 1, 2, 3, 4, 5].map(K), n = ON.filter((k) => k < 0.05).length, red = p > 0.42 && p < F ? 1 : 0;
    ON.forEach((k, i) => { const [x, y] = at0(i), r = i === 2 && red; draw(i, x, y, S, 0, r ? alpha(C.power, 0.28 + 0.14 * Math.sin(p * 150)) : alpha(C.bg, 0.75), r ? C.power : null); if (k < 0.02 && (p > 0.02 + i * 0.018)) tick(g, x, y + S * 0.5 + 10, 7, C); if (r) cross(g, x, y + S * 0.5 + 10, 7, C); });
    // the partition: a wall behind the baggage, it lies down when it is open
    const wall = (a) => P(-0.32 + Math.sin(a) * 0.74, 0.72 + Math.cos(a) * 0.74); line(g, [P(-0.32, 0.72), wall(op * 1.4)], red ? C.power : op > 0.5 ? C.accent : C.ink, 5 * z);
    // the lamp's beam runs along the floor of the tailcone, from the first bulkhead back
    const sweep = lerp(118, 20, seg(p, 0.6, 0.67)) * D2R, lp = P(-0.62, 1.2);
    if (ON[5] > 0.95 && p > 0.59) { const R = Math.min(1.35, 0.56 / Math.sin(sweep)) * m, d = 0.2; poly(g, [lp, [lp[0] + Math.cos(sweep - d) * R, lp[1] + Math.sin(sweep - d) * R], [lp[0] + Math.cos(sweep + d) * R, lp[1] + Math.sin(sweep + d) * R]], alpha(C.accent, p > J ? 0.1 : 0.26)); }
    // the tools themselves
    ON.forEach((k, i) => { const [x, y] = at0(i); if (i === 4) return draw(i, x, y, S, 0, mix(C.panel, C.ink, 0.6), C.ink); const v = work[i], f = i === 2 ? hid : 0, q = P(lerp(v[0], -1.5, f), lerp(v[1], 0.76, f)), a = i === 5 ? sweep + Math.PI / 2 : lerp(v[2], -1.6, f), o = i === 2 && p > 0.36 && p < J ? 1 - hid + seen : 1;
      if (o > 0.01) fade(g, o, () => draw(i, lerp(x, q[0], k), lerp(y, q[1], k) - Math.sin(k * Math.PI) * 12 * z, lerp(S, ms, k), a * k, i === 2 && p > 0.35 ? mix(C.panel, C.accent, 0.85) : mix(C.panel, C.ink, 0.6), C.ink)); });
    // the lens: the screwdriver goes in between the cable and the pulley
    const o = seg(p, J, J + 0.025) - seg(p, F - 0.012, F); if (o > 0.02) { const cx = B[0] + B[2] / 2, cy = B[1] + B[3] / 2 + (wide ? 0 : 4), r = Math.min(B[2], B[3]) * (wide ? 0.42 : 0.47) * o, pu = P(-1.81, 0.86), k = seg(p, 0.75, 0.785), u = r / 2.4; g.fillStyle = alpha(C.bg, 0.72 * o); g.fillRect(B[0] + 1, B[1] + 1, B[2], B[3]); for (const s of [-1, 1]) line(g, wide ? [pu, [cx, cy + s * r]] : [pu, [cx + s * r, cy]], alpha(C.ink, 0.5), 1.2);
      lens(g, cx, cy, r, C, () => { g.translate(cx, cy + u * 0.45); box(g, -u * 0.2, -4 * u, u * 0.4, 8 * u, 0, mix(C.panel, C.struct, 0.45), C.muted, 1.2); pulley(g, 0, 0, u, k * 0.6, C); const cb = [[-3, -0.7], [-0.3, -1], [0, -1.04], [0.3, -1], [3, -0.35]].map((q) => q.map((v) => v * u)); draw(2, lerp(-2.5, -1.62, k) * u, lerp(-0.12, -0.6, k) * u, 2.1 * u, lerp(-1.75, -1.9, k), mix(C.panel, C.accent, 0.85), C.ink); line(g, cb, C.ctrl, 5 * z); line(g, cb, mix(C.ctrl, C.bg, 0.6), 2 * z, { dash: [7 * z, 7 * z], off: -k * u * 0.6 }); if (k > 0.9) disc(g, -0.62 * u, -0.86 * u, 9 * z, null, C.power, 3 * z); }); disc(g, pu[0], pu[1], 8 * z, null, C.power, 2.4 * z); T.keep([cx - r, cy - r, 2 * r, 2 * r]); }
    if (o < 0.3) { const k = p < 0.14 ? cl(Math.floor((p - 0.02) / 0.018) + 1, 0, 6) : n; label(g, k + " / 6", X + w / 2, B[1] + 16, { s: 16 * z, w: 700, mono: true, c: k === 6 ? C.hyd : red ? C.power : C.accent }); T.keep([X + w / 2 - 34, B[1] + 2, 68, 28]); }
    // the names
    const up = wall(0); if (p < 0.35) T("جدار المقصورة الخلفي", ...up, { at: "tr", d: 12 * z, c: op > 0.5 ? C.accent : C.ink }); if (p > 0.2 && p < 0.35) T("مخروط الذيل", ...P(-1.5, 0.62), { at: "b", d: 8 * z });
    if (red && p < J) { T("لا تغلق", ...up, { at: "tr", d: 12 * z, c: C.power }); if (p < 0.6) { const [x, y] = at0(2); T("ظل فارغ", x, y - S * 0.5, { at: "tb", d: 2, c: C.power }); } }
    if (seen > 0.9 && p < J) T("المفك", ...lost, { at: "b", d: 14 * z, c: C.accent }); const el = env.at("elevator"); if (el && p > 0.785 && p < F) T("دفة الارتفاع", ...el, { at: "b", d: 18 * z, c: C.power }); if (o > 0.95) T("لو أغلقت", B[0] + B[2] * (wide ? 0.5 : 0.17), wide ? B[1] + 4 : B[1] + B[3] * 0.3, { at: "b", d: 2, c: C.power }); if (el && p > 0.955) T("حرة", ...el, { at: "b", d: 20 * z, c: C.hyd });
  },
};
