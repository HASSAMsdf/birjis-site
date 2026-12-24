// E122: a stuck pin in a hole, cut open: the center punch spreads its head, the tapered drive punch starts it until its body meets the edge of the hole, the straight pin punch drives it out.
// The hammer is a ball-peen one struck with its flat face. Unit u; the hole's axis is x = 0, the top of the plate y = 0.
import { seg, segLin, lerp, alpha, mix, tags, line, arrow, poly, box, fade, disc, D2R } from "../draw.js";
export default {
  id: "pin_out", kind: "diagram", dur: 22,
  labels: { "سنبك المركز": "Center punch", "السنبك المخروطي": "Drive punch", "السنبك المستقيم": "Pin punch", "الرأس يتسع": "The head spreads", "المسمار": "Pin", "سند مثقوب": "Drilled support", "توقف هنا": "Stop here", "خرج": "Out" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const u = Math.min(H / 10.6, W / 9.6), cx = W * 0.5 - (W > H * 1.3 ? 0 : u * 0.7), cy = H - u * 4.35, T = tags(g, W, H, C, env), st = mix(C.panel, C.struct, 0.72), ed = mix(C.panel, C.ink, 0.8), tl = mix(C.panel, C.ctrl, 0.6), A = C.accent, X = C.power, Q = (x, y) => [cx + x * u, cy + y * u], pl = (q, f, e, w) => poly(g, q.map((k) => Q(...k)), f, e, w);
    // blows: n strokes between a and b; f: how far the last stroke is through its fall (1 = at the punch), k how many have landed
    const blows = (a, b, n) => { const t = segLin(p, a, b) * n, i = Math.min(n - 1, Math.floor(t)), f = t - i, up = f < 0.55 ? f / 0.55 : 1 - Math.min(1, (f - 0.55) / 0.25); return { up: p <= a ? 0.25 : p >= b ? 0.6 : up * up * (3 - 2 * up), k: p >= b ? n : i + (f > 0.8 ? Math.min(1, (f - 0.8) / 0.12) : 0), hit: p > a && p < b && f > 0.8 && f < 0.93 }; };
    // the plate cut open, the block below with its wider hole, the cup
    const wood = mix(C.panel, C.caution, 0.32); for (const s of [-1, 1]) { pl([[s * 0.62, 2.05], [s * 3.4, 2.05], [s * 3.4, 3.5], [s * 0.62, 3.5]], wood, C.muted, 1.5); for (let i = 0; i < 3; i++) line(g, [Q(s * 0.8, 2.4 + i * 0.36), Q(s * 3.2, 2.3 + i * 0.36)], alpha(C.ink, 0.16), 1.2); pl([[s * 0.42, 0], [s * 3.8, 0], [s * 3.8, 2], [s * 0.42, 2]], st, ed, 1.8); for (let i = 0; i < 9; i++) { const x = 0.55 + i * 0.36; line(g, [Q(s * x, 1.98), Q(s * Math.min(3.78, x + 0.75), 1.98 - 1.9 * Math.min(1, (3.78 - x) / 0.75))], alpha(C.bg, 0.35), 1); } }
    line(g, [Q(-3.8, 3.95), Q(3.8, 3.95)], C.muted, 2);
    const pin = (d, sp = 0) => { const t = -0.14 + d, b = 1.9 + d; pl([[-0.4, b], [-0.4, t + 0.75], [-0.4 - 0.1 * sp, t + 0.3], [-0.4 - 0.3 * sp, t], [-0.22 * sp, t], [0, t + 0.34 * sp], [0.22 * sp, t], [0.4 + 0.3 * sp, t], [0.4 + 0.1 * sp, t + 0.3], [0.4, t + 0.75], [0.4, b]], mix(C.panel, A, 0.75), A, 1.8); return t; };
    // a punch with its tip at y, the outline of its right half [[half width, height above the tip] ...]; the hammer stands on its head
    const hit = (y, half, b, name, len) => { const o = [...half.map(([w, h]) => [w, y - h]), ...half.slice().reverse().map(([w, h]) => [-w, y - h])]; pl(o, tl, C.ctrl, 2); const top = y - len, a = -b.up * 21; const R = 6.2, pv = [R, top - 0.75], rot = (x, z) => { const c = Math.cos(-a * D2R), s = Math.sin(-a * D2R), dx = x - pv[0], dy = z - pv[1]; return [pv[0] + dx * c - dy * s, pv[1] + dx * s + dy * c]; };
      line(g, [Q(...rot(0.2, top - 0.75)), Q(...rot(5.4, top - 0.75))], mix(C.panel, C.caution, 0.5), u * 0.34); pl([[-0.62, 0], [0.62, 0], [0.62, -0.32], [0.42, -0.48], [0.42, -1.05], [0.5, -1.3], [0.32, -1.62], [0, -1.74], [-0.32, -1.62], [-0.5, -1.3], [-0.42, -1.05], [-0.42, -0.48], [-0.62, -0.32]].map(([x, z]) => rot(x, top + z)), mix(C.panel, C.struct, 0.88), ed, 2);
      if (b.hit) for (const s of [-1, 1]) for (const [x, z] of [[0.95, -0.15], [0.85, -0.55]]) line(g, [Q(s * x * 0.85, top + z * 0.6), Q(s * x * 1.35, top + z * 1.3)], A, 2.4); const q = Q(-0.7, y - len * 0.62); T(name, q[0], q[1], { at: "l", d: 8 }); };
    const ph = (a, b) => Math.min(a ? segLin(p, a + 0.006, a + 0.018) : 1, 1 - segLin(p, b, b + 0.008)); let v;
    if ((v = ph(0, 0.24)) > 0) fade(g, v, () => { const b = blows(0.03, 0.18, 3), sp = b.k / 3, t = pin(0, sp); hit(t + 0.34 * sp, [[0, 0], [0.42, 0.72], [0.42, 2.7], [0.46, 3.1]], b, "سنبك المركز", 3.1);
      if (sp > 0.3) for (const s of [-1, 1]) { const q = Q(s * 0.52, 0.24), e = Q(s * (0.52 + 0.95 * sp), 0.24); arrow(g, q[0], q[1], e[0], e[1], X, 3.4, 9); } if (sp > 0.6) { const q = Q(1.5, 0.24); T("الرأس يتسع", q[0], q[1], { at: "rt", d: 6, c: X }); } else { const q = Q(0.42, 1.1); T("المسمار", q[0], q[1], { at: "r", d: 8, c: A }); } });
    if ((v = ph(0.24, 0.62)) > 0) fade(g, v, () => { const b = blows(0.28, 0.45, 3), d = 0.92 * b.k / 3, t = pin(d); hit(t, [[0.27, 0], [0.42, 0.78], [0.72, 2.3], [0.72, 3.1]], b, "السنبك المخروطي", 3.1); if (p > 0.455) { for (const s of [-1, 1]) disc(g, ...Q(s * 0.42, 0.0), 5.5, X); const q = Q(0.5, -0.05); fade(g, segLin(p, 0.455, 0.475), () => T("توقف هنا", q[0], q[1], { at: "r", d: 14, c: X })); } });
    if ((v = ph(0.62, 2)) > 0) fade(g, v, () => { const b = blows(0.65, 0.88, 4), d = 0.92 + 1.13 * b.k / 4, f = seg(p, 0.87, 0.93), t = pin(d + f * (3.93 - 1.9 - d)); hit(-0.14 + d, [[0.3, 0], [0.3, 2.35], [0.62, 2.75], [0.62, 4.0]], b, "السنبك المستقيم", 4.0); if (f > 0.8) { const q = Q(0.45, 3.7); T("خرج", q[0], q[1], { at: "r", d: 10, c: C.hyd }); } });
    if (p > 0.64 && p < 0.88) { const q = Q(-2.0, 2.8); T("سند مثقوب", q[0], q[1], { at: "c", c: C.ink }); }
  },
};
