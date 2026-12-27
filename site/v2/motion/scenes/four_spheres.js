// P178: a distance is a sphere. One satellite: the airplane may be anywhere on its surface. Two: on the circle where they cut. Three: at one of two points. Then the receiver's clock runs ahead: every sphere is too big by the same
// amount, the first three still meet, but at a wrong place, and the fourth does not reach it. The receiver moves its clock until all four meet: that is the airplane. The circle and the points are computed, not drawn by hand.
import { seg, lerp, alpha, mix, z1, tags, side, line, disc, box, tick, fade } from "../draw.js";
const S = [[-0.92, 0.46, 0.42], [1, 0.5, 0.18], [0.02, 0.62, -0.94], [0.5, 1.12, 0.04]], sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(...a), nrm = (a) => a.map((v) => v / len(a)), crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], R0 = S.map(len);
// the frame of the first three satellites, and the two points that three distances give (the lower one first)
const d12 = len(sub(S[1], S[0])), ex = nrm(sub(S[1], S[0])), s3 = sub(S[2], S[0]), ii = dot(ex, s3), ey = nrm(add(s3, ex, -ii)), jj = dot(ey, s3), ez = crs(ex, ey);
const meet = (r) => { const x = (r[0] ** 2 - r[1] ** 2 + d12 ** 2) / (2 * d12), y = (r[0] ** 2 - r[2] ** 2 + ii ** 2 + jj ** 2) / (2 * jj) - ii / jj * x, h = Math.sqrt(Math.max(0, r[0] ** 2 - x * x - y * y)), b = add(add(S[0], ex, x), ey, y), q = [add(b, ez, h), add(b, ez, -h)]; return q[0][1] < q[1][1] ? q : [q[1], q[0]]; };
const ON1 = [[0.25, 0.9, 0.3], [-0.75, 0.45, 0.5], [-0.62, -0.72, 0.3], [0.2, -0.5, 0.85], [0.86, 0.45, 0.25]].map(nrm);
export default {
  id: "four_spheres", kind: "diagram", dur: 28,
  labels: { "قمر صناعي": "Satellite", "موقعك": "You are here", "في أي مكان على الكرة": "Anywhere on the sphere", "على هذه الدائرة": "On this circle", "نقطة في الفضاء": "A point in space", "موقع خاطئ": "Wrong position", "الرابعة لا تصل": "The fourth falls short", "ساعة الأقمار": "Satellites' clock", "ساعة الجهاز": "Receiver's clock", "أقمار": "satellites" },
  facts: ["gps.min_sats_3d"],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), yaw = lerp(lerp(-0.42, -0.64, seg(p, 0.1, 0.3)), 0.3, seg(p, 0.36, 1)), cyw = Math.cos(yaw), syw = Math.sin(yaw), ct = 0.955, st = 0.296;
    const U = ([x, y, w]) => { const b = w * cyw - x * syw; return [x * cyw + w * syw, y * ct - b * st, y * st + b * ct]; };
    // the view: near the first sphere, back for two, then nearer to the place where they meet [middle x, middle y, width, height]
    const f1 = U(S[0]), F = [[f1[0] + 0.12, f1[1] - 0.05, 2.75, 2.5], [-0.12, 0.42, 3.95, 2.6], [0, 0.44, 2.85, 2.35], [0.02, 0.33, 2.3, 2.2]].reduce((a, f, i) => a.map((v, j) => lerp(v, f[j], seg(p, [0, 0.16, 0.36, 0.55][i], [1, 0.24, 0.43, 0.63][i]))));
    const u = Math.min(W / F[2], H / F[3]), V = (q) => { const s = U(q); return [W / 2 + (s[0] - F[0]) * u, H / 2 - (s[1] - F[1]) * u, s[2]]; }, col = [C.ctrl, C.hyd, mix(C.struct, C.ink, 0.55), C.accent];
    const grow = [seg(p, 0.02, 0.08), seg(p, 0.19, 0.27), seg(p, 0.38, 0.45), seg(p, 0.64, 0.69)], err = 0.25 * seg(p, 0.58, 0.64) * (1 - seg(p, 0.79, 0.9)), r = R0.map((v) => v + err), bad = err > 0.02, dim = 1 - 0.5 * seg(p, 0.46, 0.5);
    const me = V([0, 0, 0]), x12 = (r[0] ** 2 - r[1] ** 2 + d12 ** 2) / (2 * d12), h12 = Math.sqrt(Math.max(0, r[0] ** 2 - x12 * x12)), o12 = add(S[0], ex, x12), f0 = Math.atan2(-dot(o12, ez), -dot(o12, ey)), ring = (f) => add(add(o12, ey, Math.cos(f + f0) * h12), ez, Math.sin(f + f0) * h12), maybe = (q, a) => fade(g, a, () => side(g, q[0], q[1], 34 * z, 0, C, { flip: true, prop: true }));
    const RE = W * 1.9; disc(g, me[0], me[1] + RE + 17 * z, RE, mix(C.bg, C.hyd, 0.2), mix(C.bg, C.hyd, 0.55), 1.6);   // the ground under the airplane, a piece of a much bigger ball
    const loop = (o, a, b, R, c, w, n, k) => { const mid = V(o)[2]; for (const back of [1, 0]) { g.beginPath(); let on = 0; for (let j = 0; j <= 64 * n; j++) { const f = j / 64 * 6.2832, q = V(add(add(o, a, Math.cos(f) * R), b, Math.sin(f) * R)), vis = (q[2] < mid) === !!back; if (vis) on ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); on = vis; } g.lineWidth = w; g.strokeStyle = alpha(c, (back ? 0.35 : 1) * k); g.stroke(); } };
    S.forEach((s, i) => { if (grow[i] <= 0) return; const q = V(s), R = r[i] * u * grow[i], k = i === 3 ? 0.8 : dim, G = g.createRadialGradient(q[0] - R * 0.25, q[1] - R * 0.3, R * 0.1, q[0], q[1], R); for (const [m, n] of [[0, 0.03], [0.75, 0.1], [1, 0.32]]) G.addColorStop(m, alpha(col[i], n * k)); disc(g, q[0], q[1], R, G, alpha(col[i], 0.85 * k), 1.8); loop(s, [1, 0, 0], [0, 0, 1], r[i] * grow[i], col[i], 1.1, 1, 0.5 * k); });
    const c2 = seg(p, 0.27, 0.31); if (c2 > 0) loop(o12, ey, ez, h12, C.ink, 4 * z, c2, p < 0.5 ? 1 : 0.3);   // the circle of the first two
    ON1.forEach((d, i) => { const q = V(add(S[0], d, r[0])), a = seg(p, 0.07 + i * 0.012, 0.09 + i * 0.012) * (1 - seg(p, 0.17, 0.2)); if (a > 0) { const c = V(S[0]); line(g, [[c[0], c[1]], [q[0], q[1]]], alpha(col[0], 0.4 * a), 1.3, { dash: [4, 6] }); maybe(q, 0.55 * a); } });
    [1.9, 3.2, 4.4].forEach((f) => maybe(V(ring(f)), 0.6 * seg(p, 0.29, 0.32) * (1 - seg(p, 0.37, 0.4))));
    const [A, B] = meet(r), a = V(A), b = V(B), pt = seg(p, 0.46, 0.49);
    // from each satellite, as far as its measured distance reaches
    let end4 = a; S.forEach((s, i) => { if (grow[i] <= 0) return; const q = V(s), e = V(add(s, nrm(sub(p > 0.46 ? A : [0, 0, 0], s)), r[i] * grow[i])); line(g, [[q[0], q[1]], [e[0], e[1]]], col[i], i === 3 ? 3.4 : 2.2, i === 3 ? {} : { dash: [6, 5] }); if (i === 3) end4 = e; });
    const gap = bad && grow[3] > 0.95; if (gap) { line(g, [end4, a], C.power, 4.5 * z, { dash: [2, 7] }); disc(g, end4[0], end4[1], 4.5 * z, C.accent, C.ink); }
    maybe(b, 0.8 * pt * (1 - seg(p, 0.55, 0.58))); side(g, me[0], me[1], 46 * z, 4, C, { flip: true, prop: true });
    fade(g, pt, () => { if (bad) disc(g, a[0], a[1], 7 * z, C.power, C.ink, 2); else disc(g, a[0], a[1], 19 * z, null, C.hyd, 3); if (p < 0.58) disc(g, b[0], b[1], 17 * z, null, C.ink, 2); });
    S.forEach((s, i) => fade(g, [1, seg(p, 0.16, 0.18), seg(p, 0.35, 0.37), seg(p, 0.6, 0.63)][i], () => { const q = V(s), k = 7 * z; for (const d of [-1, 1]) box(g, q[0] + d * k * 1.75 - k * 0.95, q[1] - k * 0.6, k * 1.9, k * 1.2, 1, mix(C.bg, C.ctrl, 0.55), C.ink); box(g, q[0] - k * 0.7, q[1] - k * 0.8, k * 1.4, k * 1.6, 2, col[i], C.ink); T.keep([q[0] - 19 * z, q[1] - 7 * z, 38 * z, 14 * z]); }));
    T.keep([me[0] - 22 * z, me[1] - 9 * z, 44 * z, 18 * z]);
    const N = (t, q, at, d, c = C.ink) => T(t, q[0], q[1], { at, d: d * z, c, w: 700 });
    // the two clocks: the red slice is how far the receiver's hand is ahead
    const ck = seg(p, 0.555, 0.59), clk = (t, y, off, c) => { const x = 22 * z, R = 15 * z, h = p * 40; N(t, [38 * z, y], "r", 4, c); disc(g, x, y, R, C.panel, C.ink, 2); if (off > 0.01) { g.beginPath(); g.moveTo(x, y); g.arc(x, y, R * 0.75, h, h + off); g.closePath(); g.fillStyle = alpha(C.power, 0.7); g.fill(); } line(g, [[x, y], [x + Math.cos(h + off) * R * 0.76, y + Math.sin(h + off) * R * 0.76]], c, 2.6); };
    if (ck > 0) fade(g, ck, () => { clk("ساعة الأقمار", H - 58 * z, 0, C.ink); clk("ساعة الجهاز", H - 22 * z, err * 4.6, bad ? C.power : C.hyd); });
    // names
    if (p < 0.16) N("قمر صناعي", V(S[0]), "tb", 13); if (p > 0.1 && p < 0.17) N("في أي مكان على الكرة", V(add(S[0], ON1[3], r[0])), "brl", 13, col[0]); if (p > 0.3 && p < 0.37) N("على هذه الدائرة", V(ring(3.1)), "tl", 18);
    if (p > 0.48 && p < 0.555) N("نقطة في الفضاء", b, "tlr", 20); if ((p > 0.48 && p < 0.57) || p > 0.91) N("موقعك", me, "b", 20, C.hyd);
    if (bad && p > 0.62) N("موقع خاطئ", a, "brl", 11, C.power); if (gap) N("الرابعة لا تصل", [(end4[0] + a[0]) / 2, (end4[1] + a[1]) / 2], "rl", 14, C.accent);
    if (p > 0.91) { tick(g, me[0] + 19 * z, me[1] - 17 * z, 8 * z, C); T(env.fact("gps.min_sats_3d") + " " + env.t("أقمار"), W - 6, 18 * z, { at: "l", raw: true, w: 700 }); }
  },
};
