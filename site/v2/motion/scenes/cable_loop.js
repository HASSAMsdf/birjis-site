// E047: a cable only pulls. With one cable the aileron rises and stays there when the wheel goes back (the cable goes slack); the second cable closes the loop, and the wheel
// now moves the aileron both ways, through the pulleys that turn the cable and the bellcrank that turns its pull into the push of a rod, as far as the stop.
import { seg, alpha, mix, split, tags, fit, line, arrow, curve, poly, box, disc, pulley, path, at, D2R } from "../draw.js";
const turn = (p) => 0.8 * seg(p, 0.04, 0.15) - 0.9 * seg(p, 0.22, 0.32) + 0.9 * seg(p, 0.38, 0.43) - 1.6 * seg(p, 0.5, 0.6) + 1.4 * seg(p, 0.66, 0.78) + 0.4 * seg(p, 0.86, 0.93);   // the wheel, + right
const real = (p) => (p < 0.44 ? 0.8 * seg(p, 0.04, 0.15) : turn(p));                                                                                                             // the aileron, + up
// the wing above the drawing; beside it only on a very wide, low stage
const lay = (W, H) => (W / H > 2.2 ? split(W, H, 0.5) : [[0, 0, W, H * 0.4], [0, H * 0.4, W, H * 0.6]]);
export default {
  id: "cable_loop", kind: "model", dur: 20, three: "aircraft",
  labels: { "عجلة التحكم": "Control wheel", "كابل يسحب": "Cable pulls", "مرتخٍ": "Slack", "الكابل الثاني": "Second cable", "بكرة": "Pulley", "الذراع الزاوي": "Bellcrank", "القضيب": "Rod", "المصدّ": "Stop", "الجنيح الأيمن": "Right aileron" },
  facts: [],
  rect: (W, H) => lay(W, H)[0],
  view: (p, C) => ({ anim: { aileron: 0.5 - 0.5 * real(p) }, ghost: "rest", solid: ["control_wheel"], glow: { aileron: C.accent, control_cable: C.ctrl, bellcrank: C.accent, pulley: C.ink }, cam: { fit: ["aileron"], side: "R", dir: [-0.8, 0.3, 0.75], k: 1.25, fov: 28 } }),
  over(g, W, H, p, C, env) {
    const [A, B] = lay(W, H), T = tags(g, W, H, C, env), wide = B[0] > 0, F = fit(B, 101, 61, 6), { s, P } = F, w = turn(p), r = real(p), slack = r - w, two = seg(p, 0.42, 0.5);
    line(g, wide ? [[B[0], 12], [B[0], H - 12]] : [[12, B[1]], [W - 12, B[1]]], C.line, 1);
    const ph = 0.386 * r, rot = (x, y, a, cx, cy) => [cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a)], bc = (x, y) => rot(x, y, ph, 50, 24), L = bc(-7, 0), R = bc(7, 0), U = bc(0, -8), dl = Math.asin(8 * Math.sin(ph) / 7.5), q = (l) => l.map((e) => P(...e));
    // the wing in section, its spars, and the aileron on its hinge
    const wing = mix(C.bg, C.struct, 0.24), top = [[78.4, 5.4], [56, 2.4], [34, 1.6], [16, 5], [5, 11.5], [2.5, 17], [6, 22.5], [16, 27.5], [34, 31], [54, 29.8], [75, 19.4]]; poly(g, [...curve(q(top), 6), P(77, 11)], wing, C.muted, 1.4); for (const [x, a, b] of [[25, 3, 29.4], [70, 4.6, 21.8]]) line(g, [P(x, a), P(x, b)], alpha(C.struct, 0.5), 2); poly(g, q([[0, -2.6], [19, 0.3], [19, 1.3], [0, 9.8], [-1.6, 4]].map(([x, y]) => rot(x, y, -dl, 80, 8))), alpha(C.accent, 0.5), C.accent, 2);
    // the two cables: from the bottom of the drum to the right arm, from its top to the left arm
    const arc = (cx, cy) => [0.25, 0.5, 0.75].map((u) => [cx + 4 * Math.sin(u * 1.571), cy + 4 * Math.cos(u * 1.571)]), sag = (y) => [0, 0.25, 0.5, 0.75, 1].map((u) => [13 + (49.4 + 3.6 - 13) * u, y + slack * 7 * Math.sin(u * 3.1416)]);
    const c2 = [...(slack > 0.01 ? curve(sag(50.5), 5) : [[13, 50.5], [53, 50.5]]), ...arc(53, 46.5), [57, 46.5], [57 + slack * 1.6, 36], R], c1 = [[13, 41.5], [39, 41.5], ...arc(39, 37.5), [43, 37.5], L];
    const rope = (pts, c, off, u) => { const k = path(q(pts)).part(0, u); if (k.length < 2) return; line(g, k, c, 3.4); line(g, k, alpha(C.bg, 0.6), 1.6, { dash: [2, 5], off }); }, tr = 2.7 * s, right = w > 0.02 && slack < 0.02 && p > 0.02;
    const act2 = p < 0.2 || p > 0.63, act1 = p > 0.5 && p < 0.63; if (two > 0) rope(c1, act1 ? C.accent : C.ctrl, -w * tr, two); rope(c2, act2 && right ? C.accent : C.ctrl, w * tr, 1);
    pulley(g, ...P(53, 46.5), 4 * s, -r * 0.68, C, p > 0.63 && p < 0.84 ? C.accent : C.struct); if (two > 0.5) pulley(g, ...P(39, 37.5), 4 * s, r * 0.68, C, p > 0.63 && p < 0.84 ? C.accent : C.struct);
    // the rod, the stops, the bellcrank
    const horn = rot(0, 7.5, -dl, 80, 8), hot = p > 0.63 && p < 0.84; line(g, q([U, horn]), hot ? C.accent : C.ink, 1.3 * s); for (const e of [U, horn]) disc(g, ...P(...e), 1.1 * s, C.bg, C.ink, 1.5);
    const hit = seg(p, 0.91, 0.94); for (const k of [-1, 1]) box(g, ...P(50 + k * 4.4 - 1.3, 24 + 2.75), 2.6 * s, 3 * s, 2, k > 0 && hit ? mix(C.struct, C.accent, hit) : C.struct, C.ink, 1.1);
    poly(g, q([L, U, R].map((e) => e)), alpha(hot ? C.accent : C.ink, 0.28), hot ? C.accent : C.ink, 2); disc(g, ...P(50, 24), 1.4 * s, C.ink); for (const e of [L, R]) disc(g, ...P(...e), 1 * s, C.bg, C.ink, 1.5);
    // the drum and the wheel on it
    const D = P(13, 46), z = s; disc(g, ...D, 4.5 * s, mix(C.panel, C.struct, 0.6), C.ink, 1.5); at(D[0], D[1], 0.6 * w, () => { line(g, [[-8, -6], [-8.6, 2], [-3, 3], [3, 3], [8.6, 2], [8, -6]].map((e) => [e[0] * z, e[1] * z]), C.ink, 1.7 * z); disc(g, 0, 0, 1.4 * z, C.ink); }, g);
    // who pulls
    const pull = (y, u) => { const a = P(33, y), b = P(23, y); arrow(g, a[0], a[1], b[0], b[1], C.accent, 2.6, 9); }; T.keep([...P(2, 38), 22 * s, 15 * s]); T.keep([...P(41, 14), 18 * s, 14 * s]); T.keep([...P(79, 3), 20 * s, 9 * s]);
    if (act2 && right) pull(54); if (act1 && p > 0.52) pull(38);
    T("عجلة التحكم", ...P(wide ? 14 : 9, 53), { at: "b", d: 4, c: C.muted });
    if (act2 && p < 0.2 && p > 0.03) T("كابل يسحب", ...P(wide ? 42 : 38, 55), { at: "b", d: 3, c: C.accent }); if (slack > 0.3) T("مرتخٍ", ...P(33, 51 + slack * 7), { at: "tb", d: 5, c: C.ctrl });
    if (two > 0.3 && p < 0.63) T("الكابل الثاني", ...P(34.5, 46), { at: "c", d: 0, c: p > 0.5 ? C.accent : C.ctrl });
    if (p < 0.63 || p > 0.84) T("الجنيح الأيمن", ...P(88, 18), { at: "b", d: 4, c: C.accent });
    if (hot) { T("بكرة", ...P(57, 47), { at: "r", d: 8, c: C.accent }); T("الذراع الزاوي", ...P(57, 25), { at: "r", d: 12, c: C.accent }); T("القضيب", ...P(65, 15.5), { at: "tT", d: 6, c: C.accent }); }
    if (p > 0.86) T("المصدّ", ...P(56, 28), { at: "r", d: 14, c: C.accent, lead: true });
  },
};
