// P153: one airport, two ways of keeping order. First the tower works: every pilot talks to the controller, who numbers the arrivals and holds the one on the ground. Then its hours are over: the same pilots
// announce to one another on the common frequency and keep order by the pattern and their eyes, which also find the one without a radio. AIM 4-1-9, 4-3-2; PHAK 14-2. Left pattern, not to scale.
import { cl, seg, lerp, alpha, mix, z1, tags, top, line, poly, disc, tower, badge, path, fade, lamp } from "../draw.js";
const WH = "#FFFFFF", YE = "#F7CB15", AS = "#3C4248";
export default {
  id: "tower_on_off", kind: "diagram", dur: 26, facts: [],
  labels: { "البرج": "Tower", "البرج مغلق": "Tower closed", "التردد المشترك": "Common frequency", "انتظر": "Wait", "بلا راديو": "No radio", "ينظر ويبقى": "Looks and stays" },
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), off = seg(p, 0.4, 0.45), X = (u) => u * W, Y = (v) => v * H, ry = Y(0.6), rw = 30 * z, x0 = X(0.3), x1 = X(0.88), tx = X(0.36), hy = ry + rw / 2 + 26 * z, th = 84 * z, tX = X(0.8), tY = Y(0.97), cab = [tX, tY - th * 0.83];
    g.fillStyle = mix(C.bg, C.hyd, 0.26 - 0.12 * off); g.fillRect(0, 0, W, H);
    // the field: runway 9, one taxiway with the holding position (solid lines on the taxiway's side)
    g.fillStyle = AS; g.fillRect(x0, ry - rw / 2, x1 - x0, rw); g.fillRect(tx - 11 * z, ry, 22 * z, H - ry); g.fillStyle = alpha(WH, 0.9); for (let i = 0; i < 5; i++) g.fillRect(x0 + 5 * z, ry - rw * 0.4 + i * rw * 0.18, 13 * z, rw * 0.08); for (let u = x0 + 62 * z; u < x1 - 14 * z; u += 26 * z) g.fillRect(u, ry - 1, 14 * z, 2.2);
    line(g, [[tx, H], [tx, ry + rw / 2]], YE, 1.6); for (let i = 0; i < 4; i++) line(g, [[tx - 11 * z, hy + (i - 2) * 3.6 * z], [tx + 11 * z, hy + (i - 2) * 3.6 * z]], YE, 1.8, { cap: "butt", dash: i < 2 ? [4, 3] : null });
    // the pattern, faint, and where each one is on it
    const xd = X(0.94), xb = X(0.12), yd = Y(0.17), R = 26 * z, P = path([[xd, yd], [xb + R, yd], [xb + R * 0.3, yd + R * 0.3], [xb, yd + R], [xb, ry - R], [xb + R * 0.3, ry - R * 0.3], [xb + R, ry], [x1 - 20 * z, ry]]); line(g, P.part(0, 1), alpha(C.ink, 0.28), 1.6, { dash: [5, 6] });
    const uf = P.u(6), u1 = p < 0.42 ? lerp(0.52, 0.8, p / 0.42) : lerp(lerp(0.47, uf + 0.045, seg(p, 0.44, 0.8)), uf + 0.3, seg(p, 0.79, 0.9)), u2 = p < 0.42 ? lerp(0.08, 0.26, p / 0.42) : lerp(0.05, 0.27, seg(p, 0.44, 1)), swap = 1 - seg(p, 0.38, 0.41) * (1 - seg(p, 0.44, 0.47)), gone = 1 - seg(p, 0.86, 0.9);
    const a = P.at(u1), b = P.at(u2), c = { x: tx, y: hy + 28 * z, a: -Math.PI / 2 }, s = 38 * z, fly = (q, col, k) => fade(g, k, () => top(g, q.x, q.y, s, q.a * 180 / Math.PI + 90, C, { fill: mix(col, WH, 0.25), edge: mix(col, "#000000", 0.45) })), CA = C.ctrl, CB = C.accent, CC = C.hyd;
    // night falls and the tower goes dark
    if (off) { g.fillStyle = `rgba(4,8,18,${0.42 * off})`; g.fillRect(0, 0, W, H); } tower(g, tX, tY, th, C); if (off < 1) { disc(g, ...cab, 30 * z, alpha(YE, 0.18 * (1 - off))); poly(g, [[tX - th * 0.17, tY - th * 0.92], [tX + th * 0.17, tY - th * 0.92], [tX + th * 0.12, tY - th * 0.74], [tX - th * 0.12, tY - th * 0.74]], alpha(YE, 0.9 * (1 - off))); } if (off) poly(g, [[tX - th * 0.17, tY - th * 0.92], [tX + th * 0.17, tY - th * 0.92], [tX + th * 0.12, tY - th * 0.74], [tX - th * 0.12, tY - th * 0.74]], alpha("#0A0F18", off));
    // talk: to the tower, and back from it
    const beam = (q, r, col, k) => fade(g, k, () => { line(g, [[q.x, q.y], [r.x, r.y]], alpha(col, 0.35), 2); for (let i = 0; i < 4; i++) { const v = (i / 4 + p * 16) % 1; disc(g, lerp(q.x, r.x, v), lerp(q.y, r.y, v), 3 * z, col); } }), tw = { x: cab[0], y: cab[1] }, up = seg(p, 0.01, 0.04) * (1 - seg(p, 0.16, 0.19)), dn = seg(p, 0.19, 0.22) * (1 - seg(p, 0.37, 0.4));
    for (const [q, col] of [[a, CA], [b, CB], [c, CC]]) { beam(q, tw, col, up); beam(tw, q, col, dn); }
    // on the common frequency: rings from one that reach them all, one after the other
    const ring = (q, col, t0) => { for (const d of [0, 0.03, 0.06]) { const v = (p - t0 - d) / 0.09; if (v > 0 && v < 1) { g.beginPath(); g.arc(q.x, q.y, v * 0.6 * W, 0, 7); g.strokeStyle = alpha(col, 0.95 * (1 - v)); g.lineWidth = 2.6; g.stroke(); } } }; ring(a, CA, 0.5); ring(b, CB, 0.565); ring(c, CC, 0.62);
    // a look: the cone from the eyes to what they find
    const look = (q, r, k) => { if (k <= 0) return; const t = Math.atan2(r[1] - q.y, r[0] - q.x), L = Math.hypot(r[1] - q.y, r[0] - q.x) * k; poly(g, [[q.x, q.y], [q.x + Math.cos(t - 0.13) * L, q.y + Math.sin(t - 0.13) * L], [q.x + Math.cos(t + 0.13) * L, q.y + Math.sin(t + 0.13) * L]], alpha(YE, 0.28), alpha(YE, 0.7), 1); };
    const n = { x: lerp(-30 * z, X(0.17), seg(p, 0.84, 1)), y: ry, a: 0 }, v3 = seg(p, 0.7, 0.75) * (1 - seg(p, 0.82, 0.85)), v4 = seg(p, 0.9, 0.95); look(c, [a.x, a.y], v3); look(b, [n.x, n.y], v4);
    fly(a, CA, swap * gone); fly(b, CB, swap); fly(c, CC, 1); if (p > 0.84) fly(n, "#8D969E", 1); if (gone > 0) T.keep([a.x - s / 2, a.y - s / 2, s, s]); T.keep([b.x - s / 2, b.y - s / 2, s, s]); T.keep([c.x - s / 2, c.y - s / 2, s, s]); T.keep([x0, ry - rw / 2, x1 - x0, rw]);
    if (dn > 0.02) fade(g, dn, () => { badge(g, "1", a.x + 24 * z, a.y - 20 * z, 11 * z, C, CA); badge(g, "2", b.x, b.y + 32 * z, 11 * z, C, CB); });
    if (dn > 0.5) T("انتظر", c.x, c.y, { at: "lr", d: 24 * z, c: C.caution }); T(off > 0.5 ? "البرج مغلق" : "البرج", tX, tY - th, { at: "tr", d: 5, c: off > 0.5 ? C.muted : C.ink });
    if (p > 0.5 && p < 0.7) T("التردد المشترك", X(0.55), Y(0.36), { at: "c", d: 0, c: C.sys, s: 15 }); if (v3 > 0.5) T("ينظر ويبقى", c.x, c.y, { at: "rl", d: 24 * z }); if (p > 0.9) T("بلا راديو", n.x, n.y, { at: "b", d: 20 * z });
  },
};
