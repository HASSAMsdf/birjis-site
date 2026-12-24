// E119: one nut seen from above and the wrenches that turn it: too wide (rounds the corners), open end (two corners), box end (six), the open end turned over in a tight space,
// the adjustable one with its fixed jaw on the hand's side. The handle is pulled down, so the nut turns clockwise. Unit: half the distance across the flats.
import { seg, segLin, lerp, alpha, mix, tags, line, arrow, disc, poly, fade, label, D2R, PI2 } from "../draw.js";
const hx = (d) => 1 / Math.cos((((d % 60) + 60) % 60 - 30) * D2R), rot = (x, y, d) => [x * Math.cos(d * D2R) - y * Math.sin(d * D2R), x * Math.sin(d * D2R) + y * Math.cos(d * D2R)];
export default {
  id: "wrench_grip", kind: "diagram", dur: 24,
  labels: { "أوسع من اللازم": "Too wide", "ركن مأكول": "Rounded corner", "مفتاح مفتوح": "Open end", "ركنان": "Two corners", "مفتاح حلقي": "Box end", "ستة أركان": "Six corners", "مكان ضيق": "Tight space", "أنبوب": "Pipe", "اقلبه": "Turn it over", "اليد": "Hand", "القابل للضبط": "Adjustable", "الفك الثابت": "Fixed jaw", "الفك المتحرك": "Movable jaw" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const u = Math.min(W / 7.9, H / 7.2), cx = W * 0.5 - u * 1.72, cy = H * 0.5 + 8, T = tags(g, W, H, C, env), steel = mix(C.panel, C.struct, 0.72), edge = mix(C.panel, C.ink, 0.75), A = C.accent;
    const S = (q, d) => { const r = rot(q[0], q[1], d); return [cx + r[0] * u, cy + r[1] * u]; };
    // the nut: turned by n degrees, its corners cut to the radius k
    const nut = (n, k = 2, c) => { const q = []; for (let i = 0; i < 360; i += 3) { const r = Math.min(hx(i), k); q.push(S([r * Math.cos(i * D2R), r * Math.sin(i * D2R)], n)); } poly(g, q, c || mix(C.panel, C.ink, 0.42), C.ink, 2); disc(g, cx, cy, u * 0.6, steel, C.ink, 1.6); for (const r of [0.44, 0.52]) disc(g, cx, cy, u * r, null, alpha(C.ink, 0.45), 1); const m = S([0, -0.83], n); disc(g, m[0], m[1], 2.6, C.ink); };
    // an open end about the nut: jaws open to the left along the axis a, handle at a + f*15; w half the opening; out slid off, m its mirror -1..1
    const open = (a, w, f, out = 0, m = 1) => { const q = [[-1.15, -w], [1.0, -w], [1.28, -w * 0.5], [1.28, w * 0.5], [1.0, w], [-1.15, w], [-1.35, w + 0.34], [-0.9, w + 0.86], [0.3, w + 1.06], [1.5, w + 0.72], ...[[2.5, 0.42], [5.1, 0.42]].map(([x, y]) => rot(x, y, 15)), rot(5.35, 0, 15), ...[[5.1, -0.42], [2.5, -0.42]].map(([x, y]) => rot(x, y, 15)), [1.7, -w - 0.42], [0.5, -w - 0.98], [-0.8, -w - 0.82], [-1.35, -w - 0.34]]; poly(g, q.map(([x, y]) => S([x + out, y * m * f], a)), steel, edge, 2); };
    const press = (x, y, a, n, k, c = A) => { const s = S([x, y], a), t = S([x + n[0] * k, y + n[1] * k], a); arrow(g, t[0], t[1], s[0], s[1], c, 3.6, 10); disc(g, s[0], s[1], 4.6, c); };
    const pull = (h, x = 4) => { const s = S([x, -1.7], h), e = S([x, -0.5], h); arrow(g, s[0], s[1], e[0], e[1], C.ctrl, 4, 12); T("اليد", s[0], s[1], { at: "trlb", d: 6, c: C.ctrl }); };
    const hd = (t, c) => T.keep(label(g, env.t(t), W / 2, 18, { s: 15, w: 700, c: c || C.ink }));
    const ph = (a, b) => Math.min(a ? segLin(p, a + 0.008, a + 0.018) : 1, 1 - segLin(p, b, b + 0.01)); let v;
    // 1 too wide: free for 12 degrees, then it rides over the corners
    if ((v = ph(0, 0.22)) > 0) fade(g, v, () => { hd("أوسع من اللازم", C.power); const f = seg(p, 0.02, 0.07) * 12.3, s = seg(p, 0.08, 0.185) * 26, a = f + s, k = s > 0.5 ? lerp(1.155, 1.1, Math.min(1, s / 17)) : 2; nut(0, k); open(a - 15 - 6, 1.1, 1);
      if (f > 11) for (const d of [-60, 120]) { const q = S([1.12 * Math.cos(d * D2R), 1.12 * Math.sin(d * D2R)], 0); disc(g, q[0], q[1], 5.5, alpha(C.power, 0.9)); if (s > 3) for (let i = 0; i < 5; i++) { const r = 1.14 + 0.16 * i * Math.min(1, s / 25); const e = S([r * Math.cos((d + 7 * i - 8) * D2R), r * Math.sin((d + 7 * i - 8) * D2R)], 0); disc(g, e[0], e[1], 2.1, C.power); } }
      if (s > 20) { const q = S([-0.56, 0.97], 0); T("ركن مأكول", q[0], q[1] + u * 1.5, { at: "bl", d: 4, c: C.power }); } pull(a - 6); });
    // 2 the right size
    if ((v = ph(0.22, 0.4)) > 0) fade(g, v, () => { hd("مفتاح مفتوح"); const a = -30 + 30 * seg(p, 0.26, 0.37); nut(a); open(a, 1.02, 1); press(0.5, -1, a, [0, -1], 0.95); press(-0.5, 1, a, [0, 1], 0.95); pull(a + 15); const q = S([0.5, -2.15], a); T("ركنان", q[0], q[1], { at: "tr", d: 6, c: A }); });
    // 3 the box end: twelve points
    if ((v = ph(0.4, 0.56)) > 0) fade(g, v, () => { hd("مفتاح حلقي"); const a = -18 + 34 * seg(p, 0.43, 0.53), q = []; poly(g, [[1.4, -0.42], [5.1, -0.42], [5.35, 0], [5.1, 0.42], [1.4, 0.42]].map((e) => S(e, a)), steel, edge, 2); disc(g, cx, cy, u * 1.86, steel, edge, 2); poly(g, [[1.3, -0.4], [2.2, -0.4], [2.2, 0.4], [1.3, 0.4]].map((e) => S(e, a)), steel); for (let i = 0; i < 360; i += 3) { const r = Math.max(hx(i), hx(i + 30)) * 1.02; q.push(S([r * Math.cos(i * D2R), r * Math.sin(i * D2R)], a)); } poly(g, q, C.bg, edge, 1.6); nut(a);
      for (let i = 0; i < 6; i++) { const d = i * 60 - 7, r = hx(d); const s = S([r * Math.cos(d * D2R), r * Math.sin(d * D2R)], a), n = i * 60 - 30, t = S([r * Math.cos(d * D2R) + 0.62 * Math.cos(n * D2R), r * Math.sin(d * D2R) + 0.62 * Math.sin(n * D2R)], a); arrow(g, t[0], t[1], s[0], s[1], A, 3, 8); disc(g, s[0], s[1], 3.6, A); } pull(a); T("ستة أركان", cx, cy + u * 1.9, { at: "b", d: 8, c: A }); });
    // 4 a narrow space: swing, off, over, on, swing
    if ((v = ph(0.56, 0.8)) > 0) fade(g, v, () => { const s1 = seg(p, 0.585, 0.63), o = seg(p, 0.64, 0.665) * (1 - seg(p, 0.705, 0.73)), m0 = 1 - 2 * seg(p, 0.668, 0.702), m = m0 < 0 ? Math.min(m0, -0.13) : Math.max(m0, 0.13), s2 = seg(p, 0.735, 0.785), a = -30 + 30 * s1 + 30 * s2;
      for (const s of [-1, 1]) { const w = [[2.75, 1.42], [6.2, 2.34], [6.2, 2.97], [2.75, 2.05]].map(([x, y]) => S([x, y * s], 0)); poly(g, w, mix(C.panel, C.sys, 0.3), C.sys, 1.6); }
      nut(a); if (m < 0) line(g, [2, 5.2].map((x) => S(rot(x, 0, 15), 0)), C.muted, 2, { dash: [6, 6] }); open(a, 1.02, 1, o * 3.1, m); hd(o > 0.3 ? "اقلبه" : "مكان ضيق", o > 0.3 && A); if (o < 0.05) { press(0.5, -1, a, [0, -1], 0.8); press(-0.5, 1, a, [0, 1], 0.8); } const q = S([4.2, -2.4], 0); T("أنبوب", q[0], q[1], { at: "tl", d: 8, c: C.sys }); });
    // 5 the adjustable wrench: the fixed jaw above, in one piece with the handle
    if ((v = ph(0.8, 2)) > 0) fade(g, v, () => { hd("القابل للضبط"); const h = -7 + 19 * seg(p, 0.84, 0.95), a = h - 22.5, L = (x, y) => rot(x, y, 22.5), fx = [[-1.3, -1.01], [1.25, -1.01], [1.25, 1.35], [1.9, 2.0], L(3.1, 0.5), L(5.1, 0.5), L(5.35, 0), L(5.1, -0.5), L(3.0, -0.5), [1.9, -1.75], [0.4, -2.1], [-1.0, -1.75], [-1.5, -1.35]];
      poly(g, fx.map((q) => S(q, a)), mix(C.panel, C.struct, 0.85), edge, 2); poly(g, [[-1.05, 1.01], [1.2, 1.01], [1.2, 1.62], [2.25, 1.62], [2.25, 1.95], [0.5, 2.0], [-0.75, 1.72], [-1.2, 1.35]].map((q) => S(q, a)), mix(C.panel, C.ctrl, 0.55), C.ctrl, 2); poly(g, [[1.42, 0.72], [2.12, 0.72], [2.12, 1.55], [1.42, 1.55]].map((q) => S(q, a)), C.bg, edge, 1.5); for (let i = 0; i < 4; i++) line(g, [S([1.45, 0.86 + i * 0.18], a), S([2.09, 0.8 + i * 0.18], a)], edge, 1.6);
      nut(a); press(0.5, -1, a, [0, -1], 1.15); press(-0.5, 1, a, [0, 1], 0.75); pull(h); let q = S([-0.75, -2.2], a); T("الفك الثابت", q[0], q[1], { at: "tl", d: 7, c: C.ink }); q = S([-0.4, 1.9], a); T("الفك المتحرك", q[0], q[1], { at: "bl", d: 10, c: C.ctrl }); });
  },
};
