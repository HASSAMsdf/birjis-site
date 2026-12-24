// E015: the wing under a skin that is seen through: spars, ribs, the strut, and the cabin roof where the wings meet. Then one wing from the front: lift bends it up and pulls the strut; over the limit the
// bending is greatest at the strut's fitting and the top skin wrinkles there; the load goes, the wrinkle stays, and it leads to the opened panel and the spar under it. The bend is exaggerated to be seen.
import { seg, lerp, alpha, mix, z1, tags, fit, sky, land, wind, line, arrow, disc, box, poly, rr } from "../draw.js";
const load = (p) => 0.42 * seg(p, 0.2, 0.3) + 0.58 * seg(p, 0.43, 0.5) - seg(p, 0.61, 0.69), wr = (p) => seg(p, 0.46, 0.51) * (1 - 0.3 * seg(p, 0.61, 0.69));
const parts = (W, H) => (W / H > 2 ? [[0, 0, W * 0.44, H], [W * 0.44, 0, W * 0.56, H]] : [[0, 0, W, H * 0.47], [0, H * 0.47, W, H * 0.53]]);
export default {
  id: "wing_wrinkle", kind: "model", dur: 24, three: "aircraft",
  labels: { "العارضتان والأضلاع": "Spars and ribs", "الدعامة": "Wing strut", "القسم الأوسط": "Center section", "الرفع": "Lift", "شد": "Tension", "تجعّد القشرة": "Skin wrinkle", "وصلة الدعامة": "Strut fitting", "لوح الفحص": "Inspection panel", "شق في العارضة": "Crack in the spar", "مطب شديد": "Severe turbulence" },
  facts: [],
  rect: (W, H) => { const b = parts(W, H)[0], w = Math.min(b[2], b[3] * 2.15); return [(b[2] - w) / 2, 0, w, b[3]]; },
  view: (p, C) => ({ ghost: "rest", solid: ["rear_spar", "wing_rib", "front_spar"], glow: { wing_strut: p > 0.2 && p < 0.61 ? C.accent : "#8A8F98" }, cam: { fit: ["wing_skin"], dir: [1, 0.42, 0.3], k: 1.02, fov: 14 } }),
  over(g, W, H, p, C, env) {
    const [A, B] = parts(W, H), z = z1(W, H), T = tags(g, W, H, C, env), wide = B[0] > 0, met = mix(C.panel, C.struct, 0.8), F = fit(B, 200, 100, 2), s = F.s, L = load(p), w = wr(p), gr = seg(p, 0.62, 0.7);
    if (p < 0.2) { T("القسم الأوسط", A[0] + A[2] * 0.5, A[1] + A[3] * 0.4, { at: "tT", d: 24 * z, c: C.accent, lead: true }); let q = env.at("wing_strut", "R"); q && T("الدعامة", q[0], q[1], { at: "bl", d: 12, c: C.ink }); q = env.at("wing_rib", "L"); q && T("العارضتان والأضلاع", q[0], q[1], { at: "tb", d: 16 * z, c: C.ink }); }
    g.save(); g.beginPath(); g.rect(...B); g.clip(); sky(g, ...B, C); if (p > 0.42 && p < 0.61) wind(g, B, -1.57, p * 2600 * z, alpha(C.sys, 0.5), { n: 22, len: 26 }); if (gr > 0) land(g, B[0], F.Y(96) + (1 - gr) * 40, B[2], B[3], C); g.restore(); line(g, wide ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 1.5);
    // the wing: x in units from the root (30) to the tip (195); y rises with the load, most beyond the strut
    const us = 0.46, def = (u) => (u < us ? 2 * Math.sin(Math.PI * u / us) : -(13.6 * (u - us) + 44 * (u - us) ** 2)) * L, up = (u) => 37 + def(u) - 4 * u, th = (u) => lerp(10, 6.5, u), bump = (u) => -w * 2.4 * Math.abs(Math.sin((u - us) * 105)) * Math.exp(-(((u - us) / 0.05) ** 2)), X = (u) => F.X(26 + 168 * u), N = 60, a = [], b = [];
    for (let i = 0; i <= N; i++) { const u = i / N; a.push([X(u), F.Y(up(u))]); b.unshift([X(u), F.Y(up(u) + th(u))]); }
    const fx = X(us), fy = F.Y(up(us) + th(us)), sx = F.X(27), sy = F.Y(86);
    line(g, [[sx, sy], [fx, fy + 1]], C.bg, 8 * z); line(g, [[sx, sy], [fx, fy + 1]], p > 0.2 && p < 0.61 ? C.accent : met, lerp(4, 5.5, L) * z);
    poly(g, [...a, ...b], met, C.muted, 1.3); line(g, a.map((q, i) => [q[0], q[1] + F.s * 3]), alpha(C.bg, 0.5), 1.4);
    if (w > 0.02) { const c = []; for (let i = 0; i <= 50; i++) { const u = us - 0.09 + 0.18 * i / 50; c.push([X(u), F.Y(up(u) + bump(u)) - 1]); } line(g, c, C.power, 2.8); }
    // the cabin with its roof: the wing goes through it (the centre section)
    poly(g, [[B[0] - 5, F.Y(32)], [F.X(24), F.Y(32)], [F.X(29), F.Y(48)], [F.X(28), F.Y(92)], [B[0] - 5, F.Y(92)]], mix(C.panel, C.struct, 0.42), C.muted, 1.4); poly(g, [[B[0] + 3, F.Y(47)], [F.X(23), F.Y(47)], [F.X(25), F.Y(66)], [B[0] + 3, F.Y(66)]], mix(C.bg, C.ctrl, 0.3)); box(g, B[0], F.Y(35), F.X(27) - B[0], 8 * s, 1, p < 0.2 ? alpha(C.accent, 0.7) : met, C.muted, 1);
    if (L > 0.05) { for (let i = 0; i < 7; i++) { const u = 0.12 + i * 0.135, y = F.Y(up(u)) - 3; arrow(g, X(u), y, X(u), y - (6 + 9 * L) * s * 0.9, C.hyd, 2.6 * z, 8 * z); } }
    if (p > 0.24 && p < 0.42) { T("الرفع", X(0.12), F.Y(up(0.12)) - 9 * s, { at: "l", d: 8 * z, c: C.hyd }); }
    if (p > 0.24 && p < 0.61) { const m = [lerp(fx, sx, 0.2), lerp(fy, sy, 0.2)], n = [lerp(fx, sx, 0.62), lerp(fy, sy, 0.62)]; arrow(g, m[0] + 9 * z, m[1] + 7 * z, n[0] + 9 * z, n[1] + 7 * z, C.accent, 3 * z, 10 * z); if (p < 0.47) T("شد", n[0] + 12 * z, n[1] + 6 * z, { at: "rb", d: 8 * z, c: C.accent }); } if (p > 0.45 && p < 0.61) T("مطب شديد", B[0] + B[2] * 0.5, B[1], { at: "b", d: 2, c: C.sys });
    // the fitting seen near: the top skin, the spar under it, the strut's bolt, the panel in the lower skin
    if (p < 0.43) return; const R = Math.min(27 * s, B[3] * 0.29), lx = F.X(157), ly = B[1] + B[3] - R - 6, v = R / 24, P = (x, y) => [lx + x * v, ly + y * v], op = seg(p, 0.8, 0.88), ln = (q, c, l) => line(g, q.map((e) => P(...e)), c, l); line(g, [[fx + 9, fy - 5], [lx - R * 0.9, ly - R * 0.35]], alpha(C.ink, 0.6), 1.2); disc(g, fx, F.Y(up(us) + 5), 10 * s, null, C.ink, 1.6);
    g.save(); g.beginPath(); g.arc(lx, ly, R, 0, 7); g.clip(); g.fillStyle = mix(C.bg, C.ctrl, 0.12); g.fillRect(lx - R, ly - R, 2 * R, 2 * R); g.fillStyle = mix(C.panel, C.struct, op > 0.5 ? 0.62 : 0.4); g.fillRect(lx - R, ly - 9 * v, 2 * R, 17 * v); for (const y of [-6, 5]) for (let i = -4; i < 5; i++) disc(g, ...P(i * 5.2 + 2, y), 1.1 * v, C.struct, C.bg, 1);
    const c = []; for (let i = 0; i <= 48; i++) { const x = -24 + i; c.push([x, -10 - w * 3.4 * Math.abs(Math.sin(x * 0.42)) * Math.exp(-((x / 13) ** 2))]); } ln(c, w > 0.1 ? C.power : C.ink, 3.2 * z); ln([[-24, 9], [4, 9]], C.ink, 2.6 * z); ln([[15, 9], [24, 9]], C.ink, 2.6 * z);
    ln([[0, 13], [-18, 26]], met, 6 * v); ln([[0, 5], [0, 13]], met, 7 * v); disc(g, ...P(0, 12), 2 * v, C.ink); const o = P(15, 9); g.save(); g.translate(...o); g.rotate(-1.5 * op); line(g, [[0, 0], [-11 * v, 0]], op > 0.02 ? C.accent : C.muted, 3 * z); g.restore();
    if (op > 0.5) { g.fillStyle = alpha(C.accent, 0.16 * op); g.beginPath(); g.moveTo(...P(9.5, 26)); g.lineTo(...P(-10, -9)); g.lineTo(...P(13, -9)); g.fill(); ln([[0, 6], [1.6, 2.5], [-0.6, 0], [1, -4]], C.power, 2.8 * z); } g.restore(); disc(g, lx, ly, R, null, C.ink, 2.4);
    T.keep([lx - R, ly - R, 2 * R, 2 * R]); if (p < 0.79) T(p < 0.52 ? "وصلة الدعامة" : "تجعّد القشرة", lx - R, ly + (p < 0.52 ? R * 0.5 : -R * 0.1), { at: "l", d: 8, c: p < 0.52 ? C.ink : C.power }); else { T(op > 0.5 ? "شق في العارضة" : "تجعّد القشرة", lx - R, ly - R * 0.05, { at: "l", d: 8, c: C.power }); T("لوح الفحص", lx - R * 0.8, ly + R * 0.7, { at: "l", d: 8, c: C.accent }); }
  },
};
