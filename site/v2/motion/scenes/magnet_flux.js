// E200: the magnet turning inside a magneto. On the aircraft first: the housing turns to glass, the magnet and the coil above it are lit, and the camera goes round to look along the shaft. Then the same
// magnet in section between its two pole shoes: the field goes up through the core, takes the short way at neutral, comes back the other way round, and is held past neutral by the coil's own current until the
// points open. Sizes are the 3D model's (a two-pole magnet; the handbook's Figure 4-3 draws four poles, the idea is the same).
import { cl, seg, lerp, alpha, mix, tags, fade, line, poly, disc, arrow, label, curve, split, fit, z1, D2R } from "../draw.js";
const R = 13.6, K = ["magneto_rotor", "magneto_coil"];
// degrees turned since the N pole stood at the top (neutral): 90 full register, 180 neutral, 270 full register the other way, 372 a little past neutral
const turn = (p) => 90 * seg(p, 0.23, 0.33) + 90 * seg(p, 0.4, 0.5) + 90 * seg(p, 0.57, 0.67) + 102 * seg(p, 0.76, 0.87), own = (t) => Math.sin(t * D2R), held = (t) => (t < 270 ? own(t) : -1 + 0.2 * ((t - 270) / 102) ** 2);
export default {
  id: "magnet_flux", kind: "model", dur: 28, three: "aircraft",
  labels: { "المغناطيس الدوّار": "Rotating magnet", "الملف": "Coil", "حذاء القطب": "Pole shoe", "القلب الحديدي": "Iron core", "المجال في القلب": "Field in the core", "التعادل": "Neutral", "مواجهة كاملة": "Full register", "فجوة E": "E-gap", "تيار الملف يمسك المجال": "The coil's current holds the field", "فتحت النقاط": "The points have opened", "القلب فارغ": "The core is empty", "انعكس الاتجاه": "The direction has reversed" },
  facts: [],
  view(p, C) {
    const z = seg(p, 0.03, 0.12), t = seg(p, 0.14, 0.2);
    return { only: K, ghost: ["magnetos", "accessory_housing"], glow: { [K[0]]: C.ctrl, [K[1]]: C.accent }, cam: { fit: K, dir: [-1, lerp(lerp(0.55, 0.42, z), 0.04, t), lerp(-0.95, -0.02, t)], k: lerp(2.4, 1.28, z), fov: 26 } };
  },
  over(g, W, H, p, C, env) {
    const T = tags(g, W, H, C, env), z = z1(W, H), flat = seg(p, 0.18, 0.22), O = C.accent;
    if (flat < 0.5) fade(g, 1 - 2 * flat, () => { const [a, b] = K.map((k) => env.at(k) || [0, 0]); if (p > 0.07 && p < 0.16) { T("المغناطيس الدوّار", ...a, { at: "bl", d: 78 * z, lead: true, c: C.ctrl }); T("الملف", ...b, { at: "tr", d: 62 * z, lead: true, c: O }); } });
    if (flat <= 0) return; g.fillStyle = alpha(C.bg, flat); g.fillRect(0, 0, W, H);
    fade(g, seg(p, 0.195, 0.23), () => {
      const [A, B] = split(W, H, W / H > 1.35 ? 0.58 : 0.69), wide = B[0] > 0, F = fit(A, 53, 51.5, 5 * z), s = F.s, P = (x, y) => F.P(x + 26.5, 31 - y), M = (q) => q.map((v) => P(...v)), t = turn(p), hold = p > 0.755, open = p > 0.94, st = own(t), f = hold ? (open ? lerp(held(t), st, seg(p, 0.94, 0.96)) : held(t)) : st, n = Math.abs(f), iron = mix(C.panel, C.struct, 0.5), on = seg(p, 0.735, 0.76) * (1 - seg(p, 0.94, 0.95)), fc = on > 0.4 ? C.sys : O;
      // the two pole shoes with the core laid across them, and the coil cut open round the core
      for (const e of [-1, 1]) { const q = [[e * 25, -12], [e * 25, 19.4], [e * 17, 19.4], [e * 17, 13.5]]; for (let a = 48; a >= -48; a -= 8) q.push([e * Math.cos(a * D2R) * (R + 0.9), Math.sin(a * D2R) * (R + 0.9)]); poly(g, M(q), iron, C.muted, 1.3); } poly(g, M([[-25.6, 19.4], [25.6, 19.4], [25.6, 25], [-25.6, 25]]), iron, C.muted, 1.3);
      for (const [y0, y1, k] of [[14.6, 19, 1], [25.4, 30, 0]]) { poly(g, M([[-15, y0], [15, y0], [15, y1], [-15, y1]]), mix(C.panel, O, 0.12), alpha(O, 0.6), 1.2); for (let i = 0; i < 8; i++) disc(g, ...P(-12.6 + i * 3.6, k ? 17.6 : 26.8), 1.15 * s, on ? mix(C.panel, C.sys, 0.3 + 0.7 * on) : mix(C.panel, O, 0.5)); for (let i = 0; i < 26; i++) disc(g, ...P(-13.8 + i * 1.1, k ? 15.4 : 29.1), 0.42 * s, mix(C.panel, O, 0.65)); }
      // the magnet: N up at the start, turning with the clock
      const an = (90 - t) * D2R, ro = (d, r) => P(Math.cos(an + d * D2R) * r, Math.sin(an + d * D2R) * r); for (const [d, c, w] of [[0, C.ctrl, "N"], [180, C.struct, "S"]]) { const arc = (a, r) => { const q = []; for (let i = -a; i <= a; i += 9) q.push(ro(d + i, r)); return q; }; poly(g, arc(90, 11.3), mix(C.panel, c, 0.62), C.ink, 1.1); poly(g, [...arc(54, R), ...arc(54, 11.3).reverse()], mix(C.panel, c, 0.9), C.ink, 1.1); label(g, w, ...ro(d, 6.6), { s: Math.max(13, 5 * s), w: 700, mono: true, c: C.ink }); } disc(g, ...P(0, 0), 2.2 * s, C.panel, C.ink);
      // the field: four loops through the core (as many as the flux), and the short way down the ends of the shoes when a pole stands between them
      const lw = 0.55 * s, free = hold && !open, near = (540 - t) % 180 - 90, ang = (e, i) => cl(e * (free ? 0 : near) + (1.5 - i) * 17, -43, 43) * D2R, rad = (e, a, r) => [e * Math.cos(a) * r, Math.sin(a) * r];
      for (let i = 0; i < 4; i++) { const a = cl(n * 4.2 - i, 0, 1), x = 18.6 + i * 1.7, y = 20.3 + i * 1.25; if (a < 0.02) continue; const q = []; for (const e of [1, -1]) { const w = ang(e, i), u = [rad(e, w, free ? 10.6 : R - 0.5), rad(e, w, R + 2.6), [e * x, cl(Math.sin(w) * 20 + 4, 9.5, 14)], [e * x, y - 1.2], [e * (x - 1), y], [e * (x - 5), y]]; q.push(...(e > 0 ? u : u.reverse())); } line(g, M(curve(q, 6)), alpha(fc, a), lw); }
      const sh = (1 - seg(Math.abs(st), 0.1, 0.75)) * (on > 0.4 ? 0.35 : 1), up = Math.cos(t * D2R) < 0; if (sh > 0.02) for (const e of [-1, 1]) for (const r of [16.4, 18.4]) { const q = [rad(e, 44 * D2R, R - 0.6)]; for (let a = 36; a >= -36; a -= 6) q.push(rad(e, a * D2R, r)); q.push(rad(e, -44 * D2R, R - 0.6)); line(g, M(q), alpha(O, sh), lw); const y = up ? 1 : -1; if (r > 17) arrow(g, ...P(e * r, -4 * y), ...P(e * r, 4 * y), alpha(O, sh), lw, 3.4 * s); }
      if (n > 0.12) { const d = f > 0 ? -1 : 1; arrow(g, ...P(-10 * d, 22.2), ...P(12 * d, 22.2), alpha(fc, cl(n * 2, 0, 1)), 1.7 * s, 6 * s); }
      if (t > 361) { const c = P(0, 0), e = P(0, -20); line(g, [c, e], C.ink, 1.6, { dash: [4, 4] }); line(g, [c, ro(180, 20)], O, 2.4); g.beginPath(); g.arc(...c, 18.4 * s, 90 * D2R, (90 + t - 360) * D2R); g.strokeStyle = O; g.lineWidth = 3; g.stroke(); T("فجوة E", ...P(-3, -17), { at: "l", d: 5 * z, c: O, w: 700 }); }
      T.keep([...P(-25.6, 30), 51.2 * s, 30 * s]); if (p < 0.37) { T("القلب الحديدي", (P(16, 0)[0] + A[0] + A[2]) / 2, P(0, 28.4)[1], { at: "c", c: C.muted }); T("حذاء القطب", ...P(-14, -13), { at: "bl", d: 5 * z, c: C.muted }); }
      // the curve of the field in the core against the turn: thin the magnet alone, thick with the coil's current, until the points open
      const b = wide ? [B[0] + 14, H * 0.3, B[2] - 38, H * 0.4] : [22, B[1] + 22 * z, W - 48, B[3] - 49 * z], X = (d) => b[0] + b[2] * d / 400, Y = (v) => b[1] + b[3] * (0.5 - 0.46 * v), cv = (h, a, e) => { const q = []; for (let d = a; d < e; d += 6) q.push([X(d), Y(h(d))]); q.push([X(e), Y(h(e))]); return q; };
      line(g, [[X(0), Y(0)], [X(400), Y(0)]], C.muted, 1.4); T("المجال في القلب", b[0], b[1] - 14 * z, { at: "r", d: 0, c: C.muted, w: 500 });
      line(g, cv(own, 0, Math.min(t, 270)), O, 3); if (t > 270) { line(g, cv(own, 270, t), alpha(O, 0.75), 2, { dash: [5, 5] }); line(g, cv(held, 270, t), C.sys, 3.4); if (open) line(g, [[X(t), Y(held(t))], [X(t), Y(f)]], O, 4.5); } disc(g, X(t), Y(f), 5.5 * z, fc, C.ink, 1.3);
      if (p > 0.49 && p < 0.57) T("القلب فارغ", ...P(0, 22.2), { at: "c" }); const w = p < 0.32 ? 0 : p < 0.4 ? "مواجهة كاملة" : p < 0.49 ? 0 : p < 0.57 ? "التعادل" : p < 0.66 ? 0 : p < 0.74 ? "انعكس الاتجاه" : p < 0.81 ? 0 : open ? "فتحت النقاط" : "تيار الملف يمسك المجال"; if (w) T(w, X(Math.min(t, 290)), b[1] + b[3] + 3 * z, { at: "b", d: 0, c: free ? C.sys : O });
    });
  },
};
