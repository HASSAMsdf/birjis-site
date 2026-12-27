// P254: above, the circle of what can be reached: the wind carries it, the lost height shrinks it. Below, the same descent path laid over one field after the other, seen from the side:
// wires before the edge, a clearing among tall trees, ground that falls away, and at last a field whose entrance is open.
import { seg, segLin, lerp, cl, alpha, mix, split, z1, tags, fade, top, side, ground, line, arrow, poly, disc, box, badge, cross, tick, tree, house, sky, path, curve, D2R } from "../draw.js";
const TRK = path(curve([[51, 28], [58, 28.5], [63.6, 32], [65.6, 37], [62.8, 41], [58, 41.8]], 8)), LEN = TRK.len, AT = [0.17, 0.35, 0.53, 0.7], F = [[37, 6, 13, 5], [31, 40.5, 8, 5], [70, 17, 12, 5], [48, 39.3, 14, 5]];
export default {
  id: "field_entrance", kind: "flight", dur: 24,
  labels: { "ما تستطيع بلوغه": "What you can reach", "الريح": "Wind", "خرج من الدائرة": "Now outside", "الدخان": "Smoke", "أسلاك": "Wires", "أشجار عالية": "Tall trees", "أرض نازلة": "Falling ground", "ما يلزم للتوقف": "Needed to stop", "المدخل مفتوح": "Open entrance" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, W / H > 1.35 ? 0.46 : 0.5), z = z1(W, H), T = tags(g, W, H, C, env), wd = seg(p, 0.03, 0.12), u = 0.4 * segLin(p, 0.14, 0.7) + 0.6 * seg(p, 0.71, 0.93), m = TRK.at(u), now = p < AT[0] - 0.01 ? -1 : AT.filter((a) => p >= a - 0.01).length - 1, sure = seg(p, 0.76, 0.79);
    // ---- the map: the wind blows to the right
    const k = Math.min(A[2] / 100, A[3] / 62), V = (x, y) => [A[0] + A[2] / 2 + (x - 50) * k, A[1] + A[3] / 2 + (y - 31) * k], R = (LEN * (1 - u) + 2) * k, q = V(m.x, m.y), c = [q[0] + 0.24 * R * wd, q[1]];
    g.save(); g.beginPath(); g.rect(...A); g.clip(); g.fillStyle = mix(C.bg, C.hyd, 0.15); g.fillRect(...A); for (const [x, y, w, h, a] of [[-20, -60, 34, 75, 0.22], [84, 26, 40, 90, 0.23], [40, 48, 44, 60, 0.22]]) { g.fillStyle = mix(C.bg, C.hyd, a); g.fillRect(...V(x, y), w * k, h * k); }
    line(g, [[52, -70], [51.6, 0], [51.4, 14], [56, 19], [66, 25], [110, 29]].map((v) => V(...v)), mix(C.bg, C.struct, 0.8), 1.3 * k);
    const field = (x, y, w, h, o) => box(g, ...V(x, y), w * k, h * k, 2, mix(C.bg, o.c, 0.34), alpha(o.c, o.e), o.w); field(16, 25, 11, 5, { c: C.accent, e: 0.9 - 0.5 * wd, w: 1.3 });
    F.forEach((f, i) => { const on = i === now; field(...f, { c: i === 3 && sure > 0.5 ? C.hyd : C.accent, e: on ? 1 : 0.6, w: on ? 2.8 : 1.2 }); if (i === 2) for (let j = 1; j < 5; j++) line(g, [V(f[0] + j * 2.4, f[1] + 0.8), V(f[0] + j * 2.4 - 0.5, f[1] + 4.2)], alpha(C.accent, 0.6), 1); });
    for (const v of [[29.4, 41], [29.6, 44.6], [33, 47.4], [37.5, 47.4], [41, 44.6], [41, 41], [33, 39.6], [37, 39.4], [46.4, 41], [46.2, 44.4]]) disc(g, ...V(...v), 1.35 * k, mix(C.bg, C.hyd, 0.55), alpha(C.hyd, 0.8), 1);
    if (wd < 0.98 || p < 0.17) { g.save(); g.setLineDash([4, 5]); disc(g, ...q, R, null, alpha(C.muted, 0.9 * wd), 1.6); g.restore(); } if (u < 0.97) disc(g, ...c, R, alpha(C.sys, 0.13), C.sys, 2.4);
    if (p > 0.7) line(g, TRK.part(0.4, u).map((v) => V(...v)), C.accent, 2.4); const n = TRK.at(Math.min(1, u + 0.03)), e = TRK.at(Math.max(0, u - 0.03)); top(g, ...q, 25 * z, u > 0.97 ? 270 : Math.atan2(n.y - e.y, n.x - e.x) / D2R + 90, C); g.restore(); T.keep([q[0] - 13 * z, q[1] - 13 * z, 26 * z, 26 * z]);
    F.forEach((f, i) => { const s = V(f[0] + f[2] / 2, f[1] + f[3] / 2), done = i < now || (i === now && p > AT[i] + 0.11); if (now < 0 || i > now || (i === now && !done)) badge(g, i + 1, ...s, 7.5 * z, C, i === now ? C.accent : C.muted); else (i < 3 ? cross : tick)(g, ...s, 7.5 * z, C); T.keep([s[0] - 8 * z, s[1] - 8 * z, 16 * z, 16 * z]); });
    const w0 = V(6, 9); if (wd > 0.05) { arrow(g, w0[0] - 12 * z, w0[1], w0[0] + (4 + 18 * wd) * z, w0[1], C.sys, 3.2, 10); T("الريح", w0[0] + 5 * z, w0[1], { at: "b", d: 7, c: C.sys }); }
    if (p < 0.3) T("ما تستطيع بلوغه", c[0] + R * 0.55, c[1] + R * 0.84, { at: "tcb", d: 5, c: C.sys }); if (wd > 0.8 && p < 0.17) T("خرج من الدائرة", ...V(20, 30), { at: "b", d: 5, c: C.power });
    // ---- the side view: the landing is to the left, into the wind
    line(g, B[0] > 0 ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 1.5); g.save(); g.beginPath(); g.rect(...B); g.clip(); sky(g, ...B, C, { top: 0.06, low: 0.2 });
    const h = Math.min(B[3] * 0.62, B[2] * 0.52), gy = B[1] + B[3] * 0.66, X = (v) => B[0] + v * B[2], sl = 0.27, L = 50 * z, low = ground(L);
    const lands = (f) => { const s = []; for (let i = 0; i <= 24; i++) s.push([X(i / 24), f(i / 24)]); s.push([X(1), B[1] + B[3]], [X(0), B[1] + B[3]]); poly(g, s, mix(C.bg, C.hyd, 0.24)); line(g, s.slice(0, 25), mix(C.bg, C.hyd, 0.75), 2.4); };
    const flat = () => gy, fall = (v) => gy + 0.19 * B[2] * cl(0.6 - v, 0, 0.5);
    if (now < 0) fade(g, 1 - seg(p, 0.15, 0.165), () => { lands(flat); const hx = X(0.42), hy = gy - 26 * z; house(g, hx, gy, 40 * z, C); for (let i = 0; i < 11; i++) { const v = (i / 11 + p * 5) % 1, y = v * h * 0.62; disc(g, hx + 8 * z + wd * y * 1.5, hy - 8 * z - y * (1 - 0.35 * wd), (3 + 8 * v) * z, alpha(C.ink, 0.42 * (1 - v))); } });
    if (now >= 0) { const a = AT[now], f = seg(p, a - 0.01, a + 0.012) * (now < 3 ? 1 - seg(p, a + 0.155, a + 0.168) : 1), gr = now === 2 ? fall : flat, aim = [0.44, 0.44, 0.44, 0.6][now], P = (v) => gy - low + (aim - v) * B[2] * sl;
      const stop = [0.72, 0.235, 0.09, 0.6][now], d = segLin(p, a + 0.012, a + (now < 3 ? 0.11 : 0.16)), x = lerp(1.06, stop, d);
      fade(g, f, () => { lands(gr); line(g, [0.64, 0.6, 0.4, 0.14].map((v) => [X(v), gr(v)]), C.accent, 5, { cap: "butt" }); const pts = (v0, v1) => [[X(v0), P(v0)], [X(v1), P(v1)]];
        if (now === 1) for (const [v, t] of [[0.7, 74], [0.76, 82], [0.82, 70], [0.1, 76], [0.04, 82]]) tree(g, X(v), gy, t * z, C); if (now === 3) for (const [v, t] of [[0.05, 44], [0.11, 38]]) tree(g, X(v), gy, t * z, C);
        // the path that the pilot wants (dashed) and the one that is left over
        const shift = now === 1 ? -0.205 : 0, end = now === 2 ? 0.09 : aim + shift, PY = (v) => P(v - shift); if (now === 1) line(g, pts(1.05, aim), alpha(C.muted, 0.8), 1.6, { dash: [4, 5] }); line(g, [[X(1.05), PY(1.05)], [X(end), PY(end)]], now === 3 ? C.hyd : C.accent, 2, { dash: [7, 6] }); if (now === 0) { const x0 = X(0.665), t = PY(0.665); line(g, [[x0, gy], [x0, t - 5 * z]], C.ink, 3.2); line(g, [[x0 - 11 * z, t], [x0 + 11 * z, t]], C.ink, 2.6); for (const s of [-10, 0, 10]) disc(g, x0 + s * z, t - 4 * z, 3 * z, C.power); }
        const roll = now === 3 ? seg(p, 0.86, 0.97) : 0, fx = x - 0.33 * roll; side(g, X(fx), now === 3 && d >= 1 ? gy - low : PY(fx), L, roll > 0 ? 6 * (1 - roll) : 2 + 3 * (now === 3 ? seg(d, 0.8, 1) : 0), C, { turn: { wing_flaps: 26 } });
        if (d >= 1 && now < 3) { cross(g, ...[[X(0.665), PY(0.665) - 30 * z], [X(0.07), gy - 36 * z], [X(0.09), PY(0.09) - 28 * z]][now], 10 * z, C); }
        const by = gy + 14 * z, s = now === 1 ? seg(d, 0.75, 1) : roll, c2 = now === 1 ? C.power : C.hyd; if (s > 0) { line(g, [[X(stop), by], [X(stop - 0.33 * s), by]], c2, 4); T("ما يلزم للتوقف", X(stop - 0.1), by, { at: "b", d: 6, c: c2 }); }
      });
      if (f > 0.6) { badge(g, now + 1, B[0] + 18 * z, B[1] + 18 * z, 10 * z, C, C.accent); if (now === 0) T("أسلاك", X(0.665), P(0.665), { at: "l", d: 24 * z, c: C.power }); if (now === 1) T("أشجار عالية", X(0.76), gy, { at: "b", d: 7 * z }); if (now === 2) T("أرض نازلة", X(0.7), gy, { at: "b", d: 9 * z, c: C.power }); if (now === 3 && p < 0.86) T("المدخل مفتوح", X(0.8), gy, { at: "b", d: 7 * z, c: C.hyd }); }
    } else if (p < 0.15) T("الدخان", X(0.42) + 30 * z + wd * 40 * z, gy - 30 * z - h * 0.3, { at: "rt", d: 10 * z });
    g.restore(); const wx = B[0] + 14 * z, wy = B[1] + (now < 0 ? 20 : 42) * z; if (wd > 0.1) arrow(g, wx - 4 * z, wy, wx + 30 * z * wd, wy, C.sys, 3, 9);
  },
};
