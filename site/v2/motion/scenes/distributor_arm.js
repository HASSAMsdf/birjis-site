// E202: the distributor. On the aircraft first: the block with its four sockets, then the block lifted off and the gear with its arm behind it. Then the same from behind to the model's measure: the small gear on the
// magnet's shaft turns with the crankshaft, the distributor's gear (twice the teeth) at half that speed the other way, the arm passes four posts and the leads take the sparks to cylinders 1, 3, 2, 4. At the end the
// block near: a wet surface leads the spark to the neighbour's post (flashover) and leaves a line of carbon that still conducts when the block is dry (PP p. 4-7).
import { seg, lerp, alpha, mix, tags, fade, line, poly, disc, box, bolt, label, split, fit, z1, D2R, PI2 } from "../draw.js";
const R = "magneto_rotor", G = "distributor_gear", B = "distributor_block", O = [1, 3, 2, 4], S = [0.24, 0.38, 0.5, 0.62, 0.71];
const phi = (p) => -120 + 120 * seg(p, 0.19, S[0]) + [1, 2, 3, 4].reduce((a, i) => a + 180 * seg(p, S[i - 1] + 0.05, S[i]), 0);   // the crankshaft's angle since number 1 fired
const gear = (g, x, y, r0, r1, n, a, f, e) => { const q = []; for (let i = 0; i < n; i++) for (const [d, r] of [[-0.3, r0], [-0.14, r1], [0.14, r1], [0.3, r0]]) { const t = a * D2R + (i + d) / n * PI2; q.push([x + Math.cos(t) * r, y + Math.sin(t) * r]); } poly(g, q, f, e, 1.4); };
export default {
  id: "distributor_arm", kind: "model", dur: 27, three: "aircraft",
  labels: { "كتلة الموزّع": "Distributor block", "ترس الموزّع": "Distributor gear", "الذراع": "Arm", "الترس الصغير": "Small gear", "سرعة عمود المرفق": "Crankshaft speed", "نصف السرعة": "Half the speed", "القطب": "Post", "الأسطوانة": "Cylinder", "رطوبة": "Moisture", "مسار كربون": "Carbon track", "إلى سلك غير سلكها": "To the wrong lead" },
  facts: [],
  rect: (W, H) => (W / H > 1.35 ? [(W - H) / 2 | 0, 0, H | 0, H] : [0, 0, W, H]),
  view(p, C) { const z = seg(p, 0.06, 0.15); return { only: [R, G, B], ghost: ["magnetos"], glow: { [B]: C.sys, [G]: C.accent }, move: { [B]: [-0.012 * z, 0.03 * z, 0] }, cam: { fit: [G, R], dir: [-1, lerp(0.5, 0.12, z), lerp(-0.9, -0.25, z)], k: lerp(1.55, 1.95, z), fov: 26, key: "a" } }; },
  over(g, W, H, p, C, env) {
    const T = tags(g, W, H, C, env), z = z1(W, H), flat = seg(p, 0.165, 0.2), A = C.accent, Q = C.sys, end = seg(p, 0.745, 0.775);
    if (flat < 0.5) fade(g, 1 - 2 * flat, () => { const at = (k) => env.at(k) || [0, 0]; T("كتلة الموزّع", ...at(B), { at: "lb", d: 100 * z, lead: true, c: Q }); if (p > 0.11) { T("ترس الموزّع", ...at(G), { at: "l", d: 90 * z, lead: true, c: A }); T("الترس الصغير", ...at(R), { at: "b", d: 70 * z, lead: true }); } });
    if (flat <= 0) return; g.fillStyle = alpha(C.bg, flat); g.fillRect(0, 0, W, H);
    const F0 = phi(p), n = Math.round(F0 / 180), lit = Math.abs(F0 - n * 180) < 4 && n >= 0;
    fade(g, seg(p, 0.18, 0.21) * (1 - end), () => {
      const [a, b] = split(W, H, W / H > 1.35 ? 0.7 : 0.78), wide = b[0] > 0, F = fit(a, 64, 44, 6 * z), s = F.s, P = F.P, cx = 32, cy = 15.5, th = 45 - F0 / 2, e = (d, r) => P(cx + Math.cos(d * D2R) * r, cy + Math.sin(d * D2R) * r);
      gear(g, ...P(cx, cy + 18), 5.1 * s, 6.7 * s, 10, F0, mix(C.panel, C.struct, 0.75), C.ink); disc(g, ...P(cx, cy + 18), 2 * s, C.panel, C.ink); { const t = F0 * D2R, q = (r) => P(cx + Math.cos(t) * r, cy + 18 + Math.sin(t) * r); line(g, [q(2), q(4.8)], C.ink, 0.8 * s); }
      gear(g, ...P(cx, cy), 11.2 * s, 12.6 * s, 20, th + 9, mix(C.panel, A, 0.4), A); disc(g, ...P(cx, cy), 9.6 * s, C.bg, Q, 2);
      // the leads, from the posts to the cylinders seen from above, front at the top
      const cyl = { 1: [52, 2], 3: [52, 18], 2: [1, 2], 4: [1, 18] }; [0, 2, 3, 1].forEach((i) => { const on = lit && n % 4 === i, k = O[i], [x, y] = cyl[k], d = 45 - 90 * i, c = on ? A : mix(C.panel, Q, 0.75), xe = x > 30 ? x : x + 11, q = [e(d, 9.8), e(d, 19), P(lerp(xe, cx, 0.22), y + 6.5), P(xe, y + 6.5)], m = []; for (let j = 0; j <= 20; j++) { const t = j / 20, u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; m.push([0, 1].map((v) => w.reduce((h, W0, l) => h + W0 * q[l][v], 0))); }
        line(g, m, C.bg, 2 * s); line(g, m, c, 1.3 * s); for (let j = 0; j < 4; j++) box(g, ...P(x + 1 + j * 2.5, y - 1), 1.3 * s, 15 * s, 1, mix(C.panel, C.struct, 0.6)); box(g, ...P(x, y), 11 * s, 13 * s, 2 * s, on ? mix(C.panel, A, 0.55) : C.panel, on ? A : C.muted, 1.6); label(g, k, ...P(x + 5.5, y + 6.5), { s: 4.6 * s, w: 700, mono: true, c: C.ink }); if (on) bolt(g, ...P(xe + (x > 30 ? 1.4 : -1.4), y + 2), 9 * s, A);
        const r = e(d, 9.3); g.save(); g.translate(...r); g.rotate(d * D2R); box(g, -0.7 * s, -1.4 * s, 1.6 * s, 2.8 * s, 1, on ? A : C.ink); g.restore(); label(g, i + 1, ...e(d - 26, 7.2), { s: Math.max(11, 2.6 * s), mono: true, c: C.muted }); });
      line(g, [e(th, 1), e(th, 7.7)], C.ink, 2.4 * s, { cap: "butt" }); disc(g, ...P(cx, cy), 2.4 * s, A, C.ink); if (lit) bolt(g, ...e(th, 8.3), 3.6 * s, A);
      T.keep([...P(cx - 7, cy + 11), 14 * s, 14 * s]); T.keep([...P(cx - 14, 0), 28 * s, 28 * s]); line(g, [P(cx - 7.6, cy + 10.6), P(cx - 10, cy + 18.4)], A, 1.4); T("نصف السرعة", ...P(cx - 9, cy + 20), { at: "l", d: 0, c: A }); T("سرعة عمود المرفق", ...P(cx + 7.5, cy + 20), { at: "r", d: 0, c: C.ink });
      // which post, which cylinder
      const ch = Math.min((b[2] - 24) / 5.6, b[3] / 2.15, 54 * z), w = ch * 5.6, X = b[0] + (b[2] - w) / 2, Y = b[1] + b[3] / 2 - (wide ? 1.05 : 0.95) * ch; const ar = env.lang !== "en"; ["القطب", "الأسطوانة"].forEach((t, r) => { const y = Y + r * ch; label(g, env.t(t), X + (ar ? 4.85 : 0.75) * ch, y + ch * 0.45, { s: Math.max(11, T.fs - 1), c: C.muted, mw: ch * 1.55 }); O.forEach((k, i) => { const on = F0 >= i * 180 - 4, x = X + (ar ? 3 - i : i + 1.6) * ch; box(g, x + 2, y + 2, ch - 4, ch * 0.86, 5, on && r ? mix(C.panel, A, 0.5) : C.panel, on ? (r ? A : Q) : C.line, 1.5); if (on || !r) label(g, r ? k : i + 1, x + ch / 2, y + ch * 0.46, { s: ch * 0.46, w: 700, mono: true, c: on ? C.ink : C.muted }); }); });
    });
    // the block near: from the arm to its own post, or over the wet surface to the neighbour's
    fade(g, end, () => {
      const r = Math.min(W * 0.38, H * 0.6), cx = W / 2, cy = H / 2 + r * 0.62, e = (d, k) => [cx + Math.cos(d * D2R) * r * k, cy + Math.sin(d * D2R) * r * k], dry = seg(p, 0.87, 0.9), arc = (k0, d0, d1, j = 0) => { const q = []; for (let i = 0; i <= 40; i++) { const d = lerp(d0, d1, i / 40); q.push(e(d, k0 + j * Math.sin(i * 2.7 + p * 500))); } return q; };
      line(g, arc(1.13, -200, 20), mix(C.panel, Q, 0.55), 0.26 * r, { cap: "butt" }); line(g, arc(1, -200, 20), Q, 2); const tr = seg(p, 0.79, 0.86); line(g, arc(1.14, -52, lerp(-52, -128, tr)), C.bg, 0.085 * r);
      for (const [d, k] of [[-45, 1], [-135, 2]]) { const on = p > 0.8; g.save(); g.translate(...e(d, 1.02)); g.rotate(d * D2R); box(g, -0.09 * r, -0.13 * r, 0.42 * r, 0.26 * r, 3, on === (k > 1) ? (on ? C.power : A) : C.ink); g.restore(); label(g, k, ...e(d, 1.17), { s: 0.13 * r, w: 700, mono: true, c: C.bg }); }
      line(g, [e(-45, 0), e(-45, 0.8)], C.ink, 0.2 * r, { cap: "butt" }); disc(g, cx, cy, 0.24 * r, A, C.ink, 1.5); bolt(g, ...e(-45, 0.87), 0.16 * r, A);
      if (dry < 1) for (let i = 0; i < 9; i++) disc(g, ...e(-58 - i * 8, 1.13 + 0.05 * Math.sin(i * 4)), (0.035 + 0.012 * Math.sin(i * 7)) * r, alpha(C.fuel, 1 - dry)); if (p > 0.8) line(g, arc(1.14, -52, lerp(-52, -128, tr), 0.02), C.power, 2.2);
      T.keep([cx - r, cy - r * 1.3, 2 * r, r * 1.3]); T(dry > 0.5 ? "مسار كربون" : "رطوبة", ...e(-90, 1.26), { at: "t", d: 6, c: dry > 0.5 ? C.ink : C.fuel }); T("الذراع", ...e(-45, 0.5), { at: "r", d: r * 0.14 + 13, c: C.ink }); if (p > 0.82) T("إلى سلك غير سلكها", ...e(-135, 1.3), { at: "tT", d: 14 * z, c: C.power });
    });
  },
};
