// E230: a bundle of seven wires is pulled through a hole. Four splices side by side make it swell and jam at the hole; the same four, staggered along the bundle, pass one after the other.
// Every slice of the bundle is packed for real (each circle pushed out of its neighbours, put in the smallest ring), so its thickness is the outcome, not a drawn bulge. Below: the slice at the dashed line against the hole's size.
import { cl, seg, lerp, alpha, mix, z1, tags, line, box, disc, arrow, fade, at, PI2 } from "../draw.js";
const HOLE = 4.1, FAT = 0.8, N = 7;
// seven circles of radius r[i] pressed together: the centres, and the radius of the whole
function pack(r) {
  const q = r.map((_, i) => (i ? [2.02 * Math.cos((i * PI2) / 6 + 0.3), 2.02 * Math.sin((i * PI2) / 6 + 0.3)] : [0.05, 0]));
  for (let n = 0; n < 60; n++) { if (n < 48) for (const c of q) { c[0] *= 0.965; c[1] *= 0.965; }
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { const dx = q[j][0] - q[i][0], dy = q[j][1] - q[i][1], d = Math.hypot(dx, dy) || 0.01, o = r[i] + r[j] - d; if (o > 0) { const a = (o / d) * 0.5; q[i][0] -= dx * a; q[i][1] -= dy * a; q[j][0] += dx * a; q[j][1] += dy * a; } } }
  const c = [0, 0]; let R = 9; for (let n = 0; n < 70; n++) { let b = 0, f = -1; for (let i = 0; i < N; i++) { const d = Math.hypot(q[i][0] - c[0], q[i][1] - c[1]) + r[i]; if (d > f) { f = d; b = i; } } R = f; const k = 0.5 / (n + 2); c[0] += (q[b][0] - c[0]) * k; c[1] += (q[b][1] - c[1]) * k; }
  return { q: q.map((e) => [e[0] - c[0], e[1] - c[1]]), R };
}
export default {
  id: "splice_stagger", kind: "diagram", dur: 20,
  labels: { "الثقب": "The hole", "وصلات متجاورة": "Splices side by side", "وصلات موزّعة": "Staggered splices", "المقطع هنا": "Slice here", "لا تعبر": "Does not pass", "تعبر": "Passes", "مقاس الثقب": "Size of the hole" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), m = Math.min(W, H), u = m * 0.0215, U = m * 0.041, cy = H * 0.27, xw = W * 0.74, x0 = W * 0.36, wire = mix(C.struct, C.ink, 0.3), cu = "#B8652A";
    const grow = seg(p, 0.2, 0.3), apart = seg(p, 0.56, 0.7), stop = xw - 4.2 * u - 7 * z - x0, gap = Math.max(8.6 * u, W * 0.12), go = seg(p, 0.75, 0.985);
    // how far the bundle has been pulled to the right
    const push = seg(p, 0.37, 0.46), dx = stop * push * (1 - seg(p, 0.545, 0.62)) - (push >= 1 && p < 0.53 ? 2.2 * z * Math.abs(Math.sin((p - 0.46) * 90)) : 0) + go * (xw - x0 + 1.5 * gap + 5 * u);
    const end = lerp(xw - 5 * u, W + 40, seg(p, 0.03, 0.15)), sx = [0, 1, 2, 3].map((k) => x0 + dx + (k - 1.5) * gap * apart), id = [1, 4, 6, 5];
    const rad = (x) => { const r = Array(N).fill(1); for (let k = 0; k < 4; k++) r[id[k]] += FAT * grow * (1 - seg(Math.abs(x - sx[k]), 3 * u, 6.4 * u)); return r; };
    // the wall in section, its lined hole
    const jam = p > 0.45 && p < 0.55, wt = 13 * z, wc = mix(C.panel, C.struct, 0.5), h = HOLE * u, y1 = Math.max(4, cy - H * 0.23), y2 = cy + H * 0.2;
    for (const [a, b] of [[y1, cy - h], [cy + h, y2]]) { box(g, xw - wt / 2, a, wt, b - a, 2, wc, C.ink, 1.3); g.save(); g.beginPath(); g.rect(xw - wt / 2, a, wt, b - a); g.clip(); for (let y = a - wt; y < b; y += 7 * z) line(g, [[xw - wt / 2, y + wt], [xw + wt / 2, y]], alpha(C.ink, 0.35), 1); g.restore(); }
    // the wires, slice by slice, the far ones first
    const n = Math.round(W / 9), P = []; for (let i = 0; i <= n; i++) { const x = (Math.min(W, end) * i) / n; P.push([x, pack(rad(x)).q]); }
    const mid = P[0][1], order = [...Array(N).keys()].sort((a, b) => mid[a][0] - mid[b][0]);
    for (const i of order) { const pts = P.map(([x, q]) => [x, cy + q[i][1] * u]); line(g, pts, C.bg, 2 * u + 2, { cap: "butt" }); line(g, pts, mix(wire, C.bg, 0.4 - 0.066 * order.indexOf(i)), 2 * u - 0.6, { cap: "butt" }); line(g, pts.map(([a, b]) => [a, b - 0.35 * u]), alpha(C.ink, 0.3), 0.45 * u, { cap: "butt" });
      const k = id.indexOf(i); if (k >= 0 && grow > 0) { const y = cy + pack(rad(sx[k])).q[i][1] * u, r = (1 + FAT * grow) * u; fade(g, grow, () => { box(g, sx[k] - 3.2 * u, y - r, 6.4 * u, 2 * r, r * 0.6, C.accent, C.bg, 1.4); for (const s of [-1, 1]) line(g, [[sx[k] + s * 1.7 * u, y - r * 0.8], [sx[k] + s * 1.7 * u, y + r * 0.8]], alpha(C.bg, 0.75), 2 * z); line(g, [[sx[k], y - r * 0.5], [sx[k], y + r * 0.5]], alpha(C.bg, 0.4), 1.4 * z); }); } }
    if (end < W + 30) { box(g, end - 4 * u, cy - 3.1 * u, 5 * u, 6.2 * u, 3, C.ink); arrow(g, end + 2 * u, cy, end + 6 * u, cy, C.sys, 2.6 * z, 9 * z); } else if (p > 0.37 && p < 0.46 || go > 0 && go < 1) arrow(g, W - 9 * u, cy + 5.4 * u, W - 3 * u, cy + 5.4 * u, C.sys, 2.6 * z, 9 * z);
    for (const s of [-1, 1]) box(g, xw - wt / 2 - 3 * z, cy + s * h - (s > 0 ? 0 : 5 * z), wt + 6 * z, 5 * z, 2.5 * z, jam ? C.power : C.sys);
    // the slice: where the dashed line stands
    const xs = lerp(xw, x0, seg(p, 0.16, 0.2)) + (p > 0.2 ? dx * (1 - seg(p, 0.55, 0.7)) : 0), sc = p > 0.55 ? lerp(xs, xw, seg(p, 0.55, 0.7)) : xs, S = pack(rad(sc)), X = W * 0.5, Y = H * 0.75, big = S.R > HOLE + 0.05;
    line(g, [[sc, y1 + 2], [sc, y2 + 6 * z], [X, Y - HOLE * U - 7 * z]], C.muted, 1.4 * z, { dash: [4 * z, 4 * z] });
    disc(g, X, Y, HOLE * U, mix(C.bg, C.panel, 0.8)); S.q.forEach((c, i) => { const r = rad(sc)[i], f = seg(r, 1, 1 + FAT); disc(g, X + c[0] * U, Y + c[1] * U, r * U - 0.6, mix(wire, C.accent, f), C.bg, 1.6); disc(g, X + c[0] * U, Y + c[1] * U, U * 0.48, cu); });
    disc(g, X, Y, HOLE * U, null, big ? C.power : C.sys, 3 * z);
    T.keep([X - 4.6 * U, Y - 4.4 * U, 9.2 * U, 8.8 * U]); T.keep([0, cy - 4.8 * u, W, 9.6 * u]);
    T("الثقب", xw, y1 + 6 * z, { at: "rl", d: 14 * z, c: C.sys }); T("مقاس الثقب", X + HOLE * U * 0.8, Y - HOLE * U * 0.6, { at: "r", d: 16 * z, c: big ? C.power : C.sys, mw: W * 0.24 });
    T("المقطع هنا", X - HOLE * U, Y, { at: "l", d: 14 * z, c: C.muted, mw: W * 0.24 });
    if (grow > 0.6 && p < 0.55) T("وصلات متجاورة", sx[0] - 11 * u * push, cy - 5 * u, { at: "t", d: 5 * z, c: C.accent }); if (apart > 0.9 && p < 0.8) T("وصلات موزّعة", (sx[1] + sx[2]) / 2, cy - 4 * u, { at: "t", d: 5 * z, c: C.accent });
    if (jam) T("لا تعبر", X + HOLE * U, Y + 2.4 * U, { at: "r", d: 14 * z, c: C.power, w: 700 }); if (go > 0.12) T("تعبر", X + HOLE * U, Y + 2.4 * U, { at: "r", d: 14 * z, c: C.hyd, w: 700 });
  },
};
