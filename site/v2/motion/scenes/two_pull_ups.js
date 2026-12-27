// P212: two airplanes leave the same stall at the same moment. One pilot pulls at once, the other waits for speed. Above: their paths, summed up step by step from the flight-path angle, so the picture and the path always agree.
// Below, one stage for each: the arrow is where the airplane goes, the nose line is where it points; the angle between them is the angle of attack, and the red ray is its limit. A nose that is up over a path that still goes down is the second stall (AFH pp. 5-18, 5-19).
import { cl, seg, lerp, alpha, split, z1, tags, side, sky, hills, line, arrow, poly, box, disc, tick, D2R } from "../draw.js";
const kf = (p, k) => { let i = 0; while (i < k.length - 4 && p > k[i + 2]) i += 2; return lerp(k[i + 1], k[i + 3], seg(p, k[i], k[i + 2])); }, LIM = 16;
const path0 = [0, 0, 0.06, -1, 0.1, -5, 0.13, -14, 0.19, -26, 0.27, -25], nose0 = [0, 9, 0.06, 14, 0.1, 15, 0.13, 6, 0.19, -18, 0.27, -20], spd0 = [0, 0.42, 0.1, 0.24, 0.27, 0.46];
const RUN = [ // path, nose, speed of the hurried and of the patient pilot
  [[...path0, 0.33, -21, 0.37, -18, 0.41, -22, 0.47, -36, 0.55, -39, 0.63, -36, 0.73, -15, 0.82, 3, 0.9, 7, 1, 7], [...nose0, 0.33, -4, 0.37, 7, 0.42, 5, 0.48, -18, 0.55, -33, 0.63, -31, 0.73, -6, 0.82, 11, 0.9, 13, 1, 13], [...spd0, 0.33, 0.38, 0.44, 0.24, 0.68, 0.72, 0.85, 0.62, 1, 0.58]],
  [[...path0, 0.38, -22, 0.52, -8, 0.62, 3, 0.7, 7, 1, 7], [...nose0, 0.36, -18, 0.52, 1, 0.62, 10, 0.7, 13, 1, 13], [...spd0, 0.42, 0.72, 0.6, 0.64, 1, 0.58]]];
export default {
  id: "two_pull_ups", kind: "flight", dur: 27,
  labels: { "المتعجل": "In a hurry", "المتمهل": "Patient", "اتجاه الحركة": "Where it goes", "الحد": "The limit", "السرعة": "Speed", "انهيار ثانٍ": "Second stall", "ارتفاع ضائع": "Lost height", "تكفي": "Enough" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.5), z = z1(W, H), T = tags(g, W, H, C, env), wide = B[0] > 0, [ax, ay, aw, ah] = A, X = Math.min(aw * 1.25, ah * 1.6), cam = (X - aw * 0.66) * seg(p, 0.2, 1), col = [C.accent, C.hyd];
    const aoa = (i, u) => kf(u, RUN[i][1]) - kf(u, RUN[i][0]), way = (i) => { const q = []; let x = ax + aw * 0.86 + cam, y = ay + ah * 0.17; for (let u = 0; ; u += 0.01) { q.push([x, y, u]); if (u >= p) break; const d = Math.min(0.01, p - u) * X * (u < 0.27 ? 0.9 : i ? (u < 0.5 ? 1.5 : 0.82) : u < 0.5 ? 0.62 : 1.2); x -= d; y -= d * Math.tan(kf(u, RUN[i][0]) * D2R); if (d < 1e-6) break; } return q; };
    // ---- the two ways
    g.save(); g.beginPath(); g.rect(...A); g.clip(); sky(g, ax, ay, aw, ah, C); for (const i of [0, 1]) hills(g, ax + ((p * 2 + i) % 2) * aw - aw, ay + ah + 1, aw + 1, ah * 0.14, C, { k: 0 });
    const L = Math.min(aw * 0.29, ah * 0.52), ways = [way(0), way(1)], ends = ways.map((q) => q[q.length - 1]), apart = seg(p, 0.29, 0.36);
    for (const i of [1, 0]) { const q = ways[i]; for (let k = 1; k < q.length; k++) { const bad = aoa(i, q[k][2]) > LIM; line(g, [q[k - 1], q[k]], bad ? C.power : q[k][2] < 0.27 ? C.ink : col[i], bad ? 4 : 2.6); } }
    for (const i of [1, 0]) if (i || apart > 0) { const e = ends[i], a = kf(p, RUN[i][1]); side(g, e[0], e[1], L, a, C, { prop: true, edge: aoa(i, p) > LIM ? C.power : apart > 0 ? col[i] : C.ink }); T.keep([e[0] - L * 0.36, e[1] - L * 0.17, L * 0.95, L * 0.34]); }
    if (p > 0.36) { const q = ways[0].filter((e) => e[2] > 0.345 && e[2] < 0.42), m = q[q.length >> 1]; if (m && m[0] < ax + aw - 62 * z) T("انهيار ثانٍ", m[0], m[1], { at: "BbrR", d: p < 0.44 ? L * 0.25 : 10, c: C.power }); }
    if (p > 0.93) { const x = Math.max(ax + 14 * z, ends[1][0] - L * 0.44), [a, b] = [ends[1][1], ends[0][1]]; line(g, [[x - 5, a], [x + 5, a]], C.ink, 1.6); line(g, [[x - 5, b], [x + 5, b]], C.ink, 1.6); arrow(g, x, (a + b) / 2, x, a + 1, C.ink, 2.2, 8); arrow(g, x, (a + b) / 2, x, b - 1, C.ink, 2.2, 8); T("ارتفاع ضائع", ax + aw * 0.3, b + L * 0.2, { at: "b", d: 2, c: C.ink }); }
    g.restore();
    // ---- one stage for each pilot
    for (const i of [0, 1]) T(i ? "المتمهل" : "المتعجل", B[0] + B[2] * (wide ? 0.5 : 0.25 + i / 2), B[1] + (wide ? i * B[3] / 2 : 0) + 4, { at: "b", d: 0, c: col[i] });
    for (const i of [0, 1]) { const w = wide ? B[2] : B[2] / 2, h = wide ? B[3] / 2 : B[3], x0 = B[0] + (wide ? 0 : i * w), y0 = B[1] + (wide ? i * h : 0), way1 = kf(p, RUN[i][0]), nose = kf(p, RUN[i][1]), k = nose - way1, bad = k > LIM, v = kf(p, RUN[i][2]), len = Math.min(w * 0.52, h * 0.72), cx = x0 + w * 0.62, cy = y0 + h * 0.47, R = Math.min(w * 0.56, len * 1.15), P = (r, d) => [cx - Math.cos(d * D2R) * r, cy - Math.sin(d * D2R) * r];
      g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip(); const fan = (a, b, c) => { const q = [[cx, cy]]; for (let j = 0; j <= 10; j++) q.push(P(R * 0.92, lerp(a, b, j / 10))); poly(g, q, c); };
      fan(way1, Math.min(nose, way1 + LIM), alpha(col[i], 0.3)); if (bad) fan(way1 + LIM, nose, alpha(C.power, 0.6)); line(g, [P(len * 0.2, way1 + LIM), P(R, way1 + LIM)], C.power, 2.4, { dash: [6, 4] });
      const moves = (kf(p + 0.012, RUN[i][1]) - kf(p - 0.012, RUN[i][1])) / 0.024, el = cl(moves / 9, -16, 16); side(g, cx, cy, len, nose, C, { prop: true, turn: { elevator: -el }, hi: { elevator: col[i] }, edge: bad ? C.power : undefined }); line(g, [P(len * 0.4, nose), P(R * 0.97, nose)], bad ? C.power : C.ink, 2.4); arrow(g, ...P(len * 0.42, way1), ...P(R * 1.02, way1), C.sys, 3.4, 10); g.restore();
      const by = y0 + h - 15 * z, bw = w * 0.5, bx = x0 + w * 0.42; box(g, bx, by, bw, 8 * z, 4, C.panel, C.muted, 1.2); box(g, bx + 1.5, by + 1.5, Math.max(4, (bw - 3) * v), 8 * z - 3, 3, v < 0.36 ? C.power : col[i]); line(g, [[bx + bw * 0.62, by - 4], [bx + bw * 0.62, by + 8 * z + 4]], C.ink, 2);
      if (!i || wide) T("السرعة", bx - 4, by + 4 * z, { at: "l", d: 2, c: C.muted }); if (!i && p < 0.3) { T("اتجاه الحركة", ...P(R * (wide ? 0.62 : 1.02), way1), { at: "Bbl", d: 9, c: C.sys }); T("الحد", ...P(R, way1 + LIM), { at: "trT", d: 7, c: C.power }); } if (p > 0.32 && !i) T("تكفي", bx + bw * 0.62, by - 3, { at: "t", d: 0, c: C.muted }); if (p > 0.97) tick(g, x0 + w - 14 * z, y0 + 14 * z, 8 * z, C); }
    line(g, wide ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.ink, 2); line(g, wide ? [[B[0], B[1] + B[3] / 2], [W, B[1] + B[3] / 2]] : [[B[2] / 2, B[1]], [B[2] / 2, H]], C.line, 1.5);
  },
};
