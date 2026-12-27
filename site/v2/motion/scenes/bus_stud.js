// E272: the stud where the alternator, the cable to the buses and the way to the battery meet (NAV3-IM Figure 7-7, p. 7-45), close up. A stream's width is its current.
// What enters the stud is as long a bar as what leaves it, always: more loads, more from the alternator; no alternator, and the battery's stream turns round, and with it the needle's sign.
import { seg, lerp, alpha, mix, z1, tags, line, poly, disc, box, lamp, label, cross, nut, path, arrow } from "../draw.js";
const LA = 5, LB = 6, CH = 3, on = (p) => seg(p, 0.25, 0.31) - seg(p, 0.79, 0.85), run = (p) => 1 - seg(p, 0.5, 0.63);
const I = (p) => { const l = LA + LB * on(p), a = run(p) * (l + CH); return { l, a, b: a - l }; };
const sum = (p, f) => { let s = 0; for (let i = 0; i < 90; i++) s += f(p * (i + 0.5) / 90) * p / 90; return s; };
export default {
  id: "bus_stud", kind: "flow", dur: 20,
  labels: { "المولد": "Alternator", "البطارية": "Battery", "الأحمال": "Loads", "نقطة الالتقاء": "Junction", "يدخل": "In", "يخرج": "Out", "تُشحن": "Charging", "تُفرَّغ": "Discharging" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), n = I(p), J = [W * 0.42, H * 0.3], xa = 40 * z, by = H - 44 * z, sy = lerp(J[1] + 40 * z, by - 26 * z, 0.5), xb = W * 0.66, xl = W - 30 * z, Y = [H * 0.13, H * 0.3, H * 0.47], V = 900 * z, cu = "#C27A3E";
    const cA = C.accent, cL = C.ctrl, cB = C.sys, kf = sum(p, () => 1) * V, ka = sum(p, (q) => (run(q) > 0.03 ? 1 : 0)) * V, kb = sum(p, (q) => Math.max(-1, Math.min(1, I(q).b / 2))) * V;
    // a cable cut open: the insulation, and in it the stream with its charges
    const cable = (pts, w, c, k, th = 20) => { g.lineJoin = "round"; line(g, pts, mix(C.bg, C.struct, 0.75), th * z); line(g, pts, C.bg, (th - 5) * z); if (w < 0.25) return; line(g, pts, c, w * z); const q = path(pts), m = Math.max(1, Math.round(q.len / (17 * z))); for (let j = 0; j < m; j++) { const e = q.at((((j / m + k / q.len) % 1) + 1) % 1); disc(g, e.x, e.y, Math.min(w * 0.32, 2.7) * z, C.bg); } };
    disc(g, J[0], J[1], 52 * z, mix(C.panel, C.struct, 0.16), C.line, 2); disc(g, J[0], J[1], 45 * z, null, C.line, 1.2);
    cable([[xa, J[1]], J], n.a, cA, ka); cable([J, [xb, J[1]]], n.l, cL, kf); cable([J, [J[0], by]], Math.abs(n.b), cB, kb);
    // the bus and its three branches: displays, landing light, pitot heat
    const s = on(p), br = [LA, LB / 2 * s, LB / 2 * s]; Y.forEach((y, i) => cable([[xb, y], [xl - 14 * z, y]], br[i], cL, kf, 13)); box(g, xb - 7 * z, Y[0] - 14 * z, 14 * z, Y[2] - Y[0] + 28 * z, 3, mix(C.panel, cu, 0.55), cu, 1.6);
    box(g, xl - 19 * z, Y[0] - 14 * z, 38 * z, 28 * z, 4, mix(C.panel, C.struct, 0.4), C.muted, 1.3); box(g, xl - 15 * z, Y[0] - 10 * z, 30 * z, 10 * z, 1, mix("#000000", C.ctrl, 0.75)); box(g, xl - 15 * z, Y[0], 30 * z, 10 * z, 1, mix("#000000", cu, 0.6));
    if (s > 0.05) poly(g, [[xl + 6 * z, Y[1] - 9 * z], [W, Y[1] - 24 * z], [W, Y[1] + 24 * z], [xl + 6 * z, Y[1] + 9 * z]], alpha(C.accent, 0.28 * s)); lamp(g, xl, Y[1], 13 * z, C.accent, s, C);
    const hot = mix(C.struct, C.accent, s * 0.85); line(g, [[xl - 10 * z, Y[2] - 12 * z], [xl - 10 * z, Y[2] + 8 * z], [xl + 20 * z, Y[2] + 8 * z]], hot, 8 * z); line(g, [[xl + 12 * z, Y[2] + 8 * z], [xl + 22 * z, Y[2] + 8 * z]], C.bg, 2 * z);
    // alternator: case with cooling slots, pulley turning
    const live = run(p) > 0.03, r = 30 * z; disc(g, xa, J[1], r, mix(C.panel, C.struct, 0.45), live ? cA : C.muted, 2.2); g.save(); g.translate(xa, J[1]); for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); line(g, [[r * 0.72, 0], [r * 0.9, 0]], C.bg, 3.4 * z); } g.rotate(sum(p, run) * 170); disc(g, 0, 0, r * 0.55, mix(C.panel, C.ink, 0.35), C.ink, 1.4); for (let i = 0; i < 3; i++) { g.rotate(2.0944); line(g, [[r * 0.16, 0], [r * 0.44, 0]], C.bg, 5 * z); } disc(g, 0, 0, 3.4 * z, C.ink); g.restore(); if (!live) cross(g, xa + r * 0.75, J[1] - r * 0.8, 10 * z, C);
    // ring terminals under one nut
    for (const a of [Math.PI, 0, Math.PI / 2]) { g.save(); g.translate(J[0], J[1]); g.rotate(a); box(g, 24 * z, -8 * z, 20 * z, 16 * z, 3, mix(C.panel, cu, 0.7), cu, 1.4); for (const x of [30, 37]) line(g, [[x * z, -7 * z], [x * z, 7 * z]], alpha(C.bg, 0.6), 1.6 * z); disc(g, 0, 0, 25 * z, mix(C.panel, cu, 0.7), cu, 1.6); g.restore(); }
    disc(g, J[0], J[1], 19 * z, mix(C.panel, C.ink, 0.45), C.muted, 1.2); nut(g, J[0], J[1], 15 * z, 0.2, C); disc(g, J[0], J[1], 7 * z, C.struct, C.ink, 1.2);
    // the shunt in the battery's way: two blocks and thin strips, two fine wires to the needle
    const q = J[0], dx = q - 82 * z, R = 27 * z; for (const d of [-1, 1]) line(g, [[q, sy + d * 13 * z], [dx + 14 * z, sy + d * 13 * z], [dx + 14 * z, sy + d * 5 * z]], C.ink, 1.5); box(g, q - 13 * z, sy - 12 * z, 26 * z, 24 * z, 0, mix(C.bg, C.struct, 0.3)); for (const x of [-8, 0, 8]) line(g, [[q + x * z, sy - 12 * z], [q + x * z, sy + 12 * z]], cu, 2.4 * z); for (const d of [-1, 1]) box(g, q - 15 * z, sy + d * 14 * z - 5 * z, 30 * z, 10 * z, 2, mix(C.panel, cu, 0.7), cu, 1.4);
    const v = Math.max(-1, Math.min(1, n.b / 9)), A = -Math.PI / 2 + v * 1.15; disc(g, dx, sy, R, mix(C.panel, C.bg, 0.5), C.muted, 2); for (let i = -2; i <= 2; i++) { const a = -Math.PI / 2 + i * 0.55; line(g, [[dx + Math.cos(a) * R * 0.74, sy + Math.sin(a) * R * 0.74], [dx + Math.cos(a) * R * 0.92, sy + Math.sin(a) * R * 0.92]], i ? C.muted : C.ink, i ? 1.4 : 2.4); }
    label(g, "−", dx - R * 0.52, sy + R * 0.36, { s: 17 * Math.max(1, z), w: 700, c: n.b < -0.2 ? C.caution : C.muted }); label(g, "+", dx + R * 0.52, sy + R * 0.36, { s: 17 * Math.max(1, z), w: 700, c: n.b > 0.2 ? C.ink : C.muted }); line(g, [[dx, sy + R * 0.2], [dx + Math.cos(A) * R * 0.78, sy + R * 0.2 + Math.sin(A) * R * 0.88]], cB, 3 * z); disc(g, dx, sy + R * 0.2, 3.4 * z, C.ink);
    // which way the battery's current goes, and the alternator's
    const d = n.b > 0 ? 1 : -1, ay = lerp(sy + 20 * z, by - 8 * z, 0.5), al = 13 * z; if (Math.abs(n.b) > 0.4) arrow(g, q + 22 * z, ay - d * al, q + 22 * z, ay + d * al, cB, 3 * z, 10 * z); if (live) arrow(g, (xa + q) / 2 - 16 * z, J[1] - 19 * z, (xa + q) / 2 + 12 * z, J[1] - 19 * z, cA, 3 * z, 10 * z); arrow(g, q + 50 * z, J[1] + 21 * z, q + 76 * z, J[1] + 21 * z, cL, 3 * z, 10 * z);
    // battery
    box(g, q - 34 * z, by, 68 * z, 36 * z, 4, mix(C.panel, C.struct, 0.3), cB, 1.8); box(g, q - 34 * z, by, 68 * z, 9 * z, 3, mix(C.panel, C.struct, 0.6), cB, 1.2); box(g, q - 7 * z, by - 7 * z, 14 * z, 8 * z, 2, cu, C.ink, 1); box(g, q - 28 * z, by - 7 * z, 12 * z, 8 * z, 2, C.struct, C.ink, 1); label(g, "+", q, by + 22 * z, { s: 16 * Math.max(1, z), w: 700, c: C.ink });
    // what enters, what leaves
    const x0 = q + 52 * z, x1 = W - 12 * z, h = 17 * z, u = (x1 - x0) / (LA + LB + CH), b1 = H * 0.68, b2 = H - 32 * z, seg2 = (y, a) => { box(g, x0, y, x1 - x0, h, 3, mix(C.bg, C.panel, 0.8), C.line, 1); let x = x0; for (const [w, c] of a) if (w > 0.05) { box(g, x, y, w * u, h, 2, c); x += w * u; } return x; };
    const e1 = seg2(b1, [[n.a, cA], [Math.max(0, -n.b), cB]]), e2 = seg2(b2, [[n.l, cL], [Math.max(0, n.b), cB]]); line(g, [[e1, b1 - 5 * z], [e2, b2 + h + 5 * z]], C.ink, 1.6, { dash: [4, 4] });
    for (const b of [[xa - r, J[1] - r, 2 * r, 2 * r], [q - 34 * z, by - 7 * z, 68 * z, 44 * z], [dx - R, sy - R, 2 * R, 2 * R], [x0, b1, x1 - x0, h], [x0, b2, x1 - x0, h], [xb - 7 * z, Y[0] - 14 * z, W - xb, Y[2] - Y[0] + 30 * z], [q - 26 * z, J[1] - 26 * z, 52 * z, 52 * z]]) T.keep(b);
    T("يدخل", x0 + 18 * z, b1, { at: "t", d: 5 }); T("يخرج", x0 + 18 * z, b2, { at: "t", d: 5 }); T("المولد", xa, J[1] + r, { at: "bt", d: 5, c: live ? cA : C.power }); T("البطارية", q - 36 * z, by + 20 * z, { at: "l", d: 5, c: cB });
    T(n.b >= 0 ? "تُشحن" : "تُفرَّغ", dx, sy - R, { at: "tb", d: 4, c: n.b >= 0 ? C.ink : C.caution }); if (p < 0.24) { T("نقطة الالتقاء", q, J[1] - 52 * z, { at: "t", d: 3 }); T("الأحمال", xl, Y[2] + 16 * z, { at: "b", d: 4, c: cL }); }
  },
};
