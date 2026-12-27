// P251: the surface area of an airport under a low cloud, from above and from the side at one horizontal scale (the heights are stretched). Closed to ordinary visual flight; the 172 waits outside and asks, an
// instrument arrival goes first, then the clearance opens the border; inside, a mile to see and no cloud; it ends at the border; after sunset the door wants two keys.
import { seg, lerp, cl, alpha, mix, split, z1, tags, side, top, sky, land, cloud, line, box, disc, tower, radio, cross, tick, run, runTop, fade, curve, path, D2R, PI2 } from "../draw.js";
const HX = -1.36, HY = 0.62, HR = 0.1, SM = 0.2;                              // the waiting circle, in radii of the area; one statute mile on an area of about 4.3 nautical miles
const IN = path(curve([[HX, HY + HR], [-0.95, 0.66], [-0.68, 0.36], [-0.48, 0.05], [-0.25, 0], [0.16, 0]], 10)), OUT = path([[0.16, 0], [1.45, 0]]);
export default {
  id: "special_vfr_door", kind: "flight", dur: 28,
  labels: { "مغلقة": "Closed", "أنت تطلب": "You ask", "انتظر": "Stand by", "الرحلة الآلية أولاً": "Instrument flight first", "مصرّح لك": "You are cleared", "خالٍ من السحب": "Clear of clouds", "العائق عليك": "The mast is yours", "ينتهي التصريح هنا": "The clearance ends here", "طيار مؤهل آلياً": "Instrument-rated pilot", "طائرة مجهزة": "Equipped airplane" },
  facts: ["vfr.special_vfr_vis", "vfr.vis_basic"],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, [A, B] = split(W, H, wide ? 0.5 : 0.53), z = z1(W, H), T = tags(g, W, H, C, env), R = Math.min(A[2] / (wide ? 3.35 : 2.9), A[3] / 2.1), D = Math.min(B[3] * 0.72, R * 2.1), ax = A[0] + A[2] * (wide ? 0.56 : 0.54), ay = A[1] + A[3] / 2, bx = B[0] + B[2] * (wide ? 0.56 : 0.54), gy = B[1] + Math.min(B[3] * 0.88, B[3] / 2 + D * 0.55);
    const X = (u) => ax + u * R, Y = (v) => ay + v * R, S = (u) => bx + u * R, Z = (h) => gy - h * D, nt = seg(p, 0.85, 0.9), open = (p > 0.45 && p < 0.86) || p > 0.96, col = open ? C.hyd : C.power, N = (t, x, y, at, c, o) => T(t, x, y, { at, c, d: 4, w: 700, ...o }), clip = (b, f) => { g.save(); g.beginPath(); g.rect(...b); g.clip(); f(); g.restore(); };
    // where the 172 is: waiting in its circle, in on the clearance, on the runway, out, and at night waiting again
    let x, y, h = 0.3, hd; if (p < 0.45 || p > 0.87) { const f = (p < 0.45 ? p : p - 0.85) / 0.15; x = HX + HR * Math.sin(f * PI2); y = HY + HR * Math.cos(f * PI2); hd = 90 - f * 360; } else { const a = seg(p, 0.45, 0.67), b = seg(p, 0.71, 0.85), P = b > 0 ? OUT.at(b) : IN.at(a); x = P.x; y = P.y; hd = P.a / D2R + 90; h = b > 0 ? lerp(0.01, 0.25, cl(b * 2.5 - 0.3, 0, 1)) : a < 0.62 ? lerp(0.3, 0.2, a / 0.62) : lerp(0.2, 0.01, cl((a - 0.62) / 0.28, 0, 1)); }
    const lt = Math.max(30, R * 0.36), ls = Math.max(42, R * 0.46), G = ls * 0.16, sy = Z(h) - G, on = 1 - seg(p, 0.835, 0.85) + seg(p, 0.87, 0.885), me = open && p < 0.87 ? C.hyd : C.accent, dash = open ? { dash: [7, 7] } : {};
    const iu = lerp(-1.7, 0.2, seg(p, 0.29, 0.43)), ih = cl(lerp(1.02, 0.01, (iu + 1.7) / 1.62), 0.01, 1), ia = p > 0.29 ? 1 - seg(p, 0.44, 0.46) : 0, k1 = seg(p, 0.02, 0.06) - seg(p, 0.14, 0.17), see = seg(p, 0.48, 0.5) - seg(p, 0.71, 0.73);
    clip(A, () => {                                                               // from above
      g.fillStyle = mix(C.bg, C.hyd, 0.1); g.fillRect(...A); disc(g, ax, ay, R, mix(C.bg, C.ink, 0.17)); for (const [u, v, w] of [[-0.45, -0.55, 0.7], [0.5, -0.5, 0.8], [0.5, 0.55, 0.8], [-0.1, 0.72, 0.6]]) cloud(g, X(u), Y(v), w * R, C, { c: mix(C.bg, C.ink, 0.25) });
      runTop(g, ax, ay, R * 0.42, R * 0.09, 90, C, { bars: false }); disc(g, X(0.05), Y(-0.16), 3 * z, C.sys);
      fade(g, k1, () => { disc(g, ax, ay, R * SM * 3, alpha(C.accent, 0.1), C.accent, 1.8); disc(g, ax, ay, R * SM, alpha(C.hyd, 0.2), C.hyd, 2.2); }); fade(g, see, () => disc(g, X(x), Y(y), R * SM, alpha(C.hyd, 0.22), C.hyd, 2));
      g.fillStyle = alpha("#000000", 0.55 * nt); g.fillRect(...A); if (nt) for (let i = 0; i < 18; i++) disc(g, X((i % 9) * 0.05 - 0.2), Y(i < 9 ? -0.055 : 0.055), 1.5, alpha(C.accent, nt));
      line(g, [...Array(61)].map((_, i) => [X(Math.cos(i * PI2 / 60)), Y(Math.sin(i * PI2 / 60))]), col, 3, dash);
      fade(g, ia, () => { line(g, [[A[0], ay], [X(iu), ay]], alpha(C.ctrl, 0.7), 1.6, { dash: [5, 5] }); top(g, X(iu), ay, lt * 1.15, 90, C, { fill: C.ctrl }); }); fade(g, on, () => top(g, X(x), Y(y), lt, hd, C, { fill: me })); });
    clip(B, () => {                                                               // from the side
      sky(g, ...B, C, { top: 0.12, low: 0.3 }); g.fillStyle = alpha("#000000", 0.6 * nt); g.fillRect(...B); disc(g, S(-1.2), Z(0.95), 7 * z, alpha(C.ink, 0.85 * nt));
      box(g, S(-1), Z(1), 2 * R, D, 0, alpha(col, 0.1), alpha(col, 0.6), 2); g.fillStyle = alpha(C.ink, 0.1); g.fillRect(S(-1), Z(0.42), 2 * R, D * 0.42); land(g, B[0], gy, B[2], B[3], C); run(g, S(-0.21), gy - 1, 0.42 * R, C, 5); tower(g, S(0.33), gy, D * 0.17, C); line(g, [[S(-0.74), gy], [S(-0.74), Z(0.12)]], C.ink, 2); disc(g, S(-0.74), Z(0.12), 2.5, C.power);
      fade(g, ia, () => side(g, S(iu), Z(ih) - G, ls * 1.1, ih > 0.02 ? -4 : 0, C, { flip: true, prop: true, fill: C.ctrl })); fade(g, 0.88, () => { for (const u of [-0.76, -0.38, 0, 0.38, 0.76]) cloud(g, S(u), Z(0.56), R * 0.62, C, { c: mix(C.bg, C.ink, lerp(0.5, 0.2, nt)) }); });
      for (const s of [-1, 1]) line(g, [[S(s), gy], [S(s), Z(1)]], col, 3, dash);
      const k = Math.sin(hd * D2R); fade(g, on, () => { g.save(); g.translate(S(x), sy); g.scale(k < 0 ? Math.min(k, -0.3) : Math.max(k, 0.3), 1); side(g, 0, 0, ls, 0, C, { flip: true, prop: true, fill: mix(C.panel, me, 0.6) }); g.restore(); });
      const w = p > 0.16 && p < 0.22 ? [S(x) + ls * 0.4, sy, C.ink, 0.15] : p > 0.225 && p < 0.29 ? [S(0.33), Z(0.17), C.accent, 3.24] : p > 0.445 && p < 0.49 ? [S(0.33), Z(0.17), C.hyd, 3.24] : 0; if (w) radio(g, w[0], w[1], 65 * z, p * 26, w[2], w[3]); });
    line(g, wide ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 1.5);
    // the names
    T.keep([S(x) - ls / 2, sy - G, ls, 2 * G]); T.keep([X(x) - lt / 2, Y(y) - lt / 2, lt, lt]); const big = { s: T.fs * 1.2 }, mile = env.fact("vfr.special_vfr_vis"), raw = { raw: true };
    if (k1 > 0.5) { N(env.fact("vfr.vis_basic"), ax, Y(-SM * 3), "t", C.accent, raw); N(mile, ax, Y(SM), "b", C.hyd, raw); } if (p < 0.16) { N("مغلقة", bx, Z(0.98), "b", C.power, big); cross(g, S(-1), Z(0.78), 9 * z, C); }
    if (p > 0.16 && p < 0.222) N("أنت تطلب", S(x) + ls * 0.4, sy - G, "tT", C.ink); if (p > 0.222 && p < 0.29) N("انتظر", S(0.33), Z(0.17), "tT", C.accent); if (ia > 0.5) N("الرحلة الآلية أولاً", ax, Y(-0.24), "t", C.ctrl);
    if (p > 0.45 && p < 0.72) tick(g, S(-1), Z(0.78), 9 * z, C); if (p > 0.455 && p < 0.7) N("مصرّح لك", bx, Z(0.98), "b", C.hyd, big);
    if (p > 0.53 && p < 0.68) { N(mile, X(x), Y(y) + R * SM, "br", C.hyd, raw); N("خالٍ من السحب", bx, Z(0.55), "c", C.ink); N("العائق عليك", S(-0.74), gy, "b", C.accent); }
    if (p > 0.78 && p < 0.845) N("ينتهي التصريح هنا", S(1), Z(1), "t", C.accent);
    if (nt > 0.5) ["طيار مؤهل آلياً", "طائرة مجهزة"].forEach((t, i) => { const v = Y(i ? 0.52 : -0.52), ok = p > 0.92 + i * 0.03, u = v + (i ? -21 : 21) * z; N(t, ax, v, "c", ok ? C.hyd : C.ink); ok ? tick(g, ax, u, 8 * z, C) : disc(g, ax, u, 8 * z, C.bg, C.muted, 2); });
  },
};
