// E131: parallel branches as streams. One trunk comes from the alternator into the bus bar and splits; the width of every stream is its current, so the trunk is as wide as all the branches together.
// The voltmeter on the bar hardly cares. A burned taxi light takes only its own stream away; a broken feed cable before the bar takes all of them.
import { cl, seg, lerp, alpha, mix, z1, tags, line, disc, box, dial, lamp, fade, path, cog } from "../draw.js";
const on = [(p) => seg(p, 0.05, 0.09), (p) => seg(p, 0.27, 0.31), (p) => seg(p, 0.38, 0.42)], burnt = (p) => seg(p, 0.585, 0.605), cut = (p) => seg(p, 0.82, 0.85), WD = [7, 13, 18];
export default {
  id: "bus_streams", kind: "flow", dur: 21,
  labels: { "المولد": "Alternator", "الناقل": "Bus", "الهيكل": "Airframe", "أضواء الملاحة": "Nav lights", "ضوء التدرج": "Taxi light", "تسخين بيتو": "Pitot heat", "الجهد": "Voltage", "المجموع": "Total current", "احترق": "Burned out", "الكابل مقطوع": "Cable open" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), live = 1 - cut(p), s = [on[0](p), on[1](p), on[2](p)], w = WD.map((v, i) => v * z * s[i] * live * (i === 1 ? 1 - burnt(p) : 1)), sum = w[0] + w[1] + w[2], k = p * 1500 * z;
    const xs = 34 * z, xb = W * 0.37, bw = 30 * z, xw = W * 0.55, xl = W * 0.735, xr = W - 24 * z, y0 = H * 0.42, yb = H - 26 * z, Y = [H * 0.17, H * 0.42, H * 0.67], cu = "#B8652A", xa = lerp(xs, xb, 0.44);
    // airframe: the way back for every branch
    box(g, xr - 23 * z, 24 * z, 46 * z, yb + 24 * z - 24 * z, 6, alpha(C.struct, 0.16), alpha(C.struct, 0.55), 1.2); box(g, xs - 20 * z, yb - 23 * z, xr + 23 * z - xs + 20 * z, 46 * z, 6, alpha(C.struct, 0.16), alpha(C.struct, 0.55), 1.2);
    // bare wires, bar, switches
    line(g, [[xs, yb], [xs, y0], [xb, y0]], C.struct, 4 * z); for (const y of Y) line(g, [[xb + bw, y], [xr, y]], C.struct, 3 * z); box(g, xb, Y[0] - 26 * z, bw, Y[2] - Y[0] + 52 * z, 4, mix(C.panel, cu, 0.5), cu, 1.8);
    // the streams: trunk, fan inside the bar, branch, airframe
    let o = -sum / 2; for (let i = 0; i < 3; i++) { const m = o + w[i] / 2; o += w[i]; if (w[i] < 0.4) continue;
      const pts = [[xs + m, yb - m], [xs + m, y0 + m]]; for (let j = 0; j <= 12; j++) { const t = j / 12, e = t * t * (3 - 2 * t); pts.push([lerp(xb - 4 * z, xb + bw + 6 * z, t), lerp(y0 + m, Y[i], e)]); } pts.push([xr - m, Y[i]], [xr - m, yb + m], [xs + m, yb + m]);
      pts[0][1] = yb + m; g.lineJoin = "round"; line(g, pts, mix(C.bg, C.accent, [0.95, 0.74, 0.54][i]), w[i]); const q = path(pts), n = Math.round(q.len / (26 * z)); for (let j = 0; j < n; j++) { const e = q.at((j / n + k / q.len) % 1); disc(g, e.x, e.y, Math.min(w[i] * 0.3, 3 * z), C.bg); } }
    for (let i = 0; i < 3; i++) { const a = (1 - s[i]) * 0.6, x1 = xw - 13 * z, x2 = xw + 13 * z; box(g, xw - 18 * z, Y[i] - 13 * z, 36 * z, 26 * z, 4, C.panel, C.muted, 1.3); line(g, [[x1, Y[i]], [x1 + Math.cos(a) * 26 * z, Y[i] - Math.sin(a) * 26 * z]], s[i] > 0.9 ? C.accent : C.ink, 3 * z); disc(g, x1, Y[i], 3 * z, C.ink); disc(g, x2, Y[i], 3 * z, C.ink); }
    // loads
    const lit = (i) => cl(w[i] / (WD[i] * z), 0, 1); for (const i of [0, 1]) { const r = (i ? 19 : 14) * z; disc(g, xl, Y[i], r + 1, C.bg); lamp(g, xl, Y[i], r, C.accent, lit(i), C); const f = i ? burnt(p) : 0; for (const d of [-1, 1]) line(g, [[xl - 9 * z, Y[i]], [xl + d * 0 - 3 * z, Y[i] - 6 * z], [xl + (3 - f * 3) * z, Y[i] + (6 - f * 6) * z]], lit(i) > 0.5 ? C.bg : C.muted, 1.8); line(g, [[xl + (3 + f * 3) * z, Y[i] + 6 * z], [xl + 9 * z, Y[i]]], lit(i) > 0.5 ? C.bg : C.muted, 1.8); }
    { const h = lit(2), y = Y[2]; box(g, xl - 27 * z, y - 13 * z, 54 * z, 26 * z, 12 * z, C.panel, mix(C.muted, C.accent, h * 0.6), 1.6); const a = []; for (let i = 0; i <= 24; i++) a.push([xl + (i / 24 - 0.5) * 42 * z, y + Math.sin(i * Math.PI / 2) * 7 * z]); line(g, a, mix(C.struct, C.accent, h), 2.6 * z); }
    // alternator
    disc(g, xs, y0 + 46 * z, 24 * z, C.panel, C.ink, 1.8); g.save(); g.translate(xs, y0 + 46 * z); g.rotate(p * 60); for (let i = 0; i < 3; i++) { g.rotate(2.0944); line(g, [[5 * z, 0], [17 * z, 0]], C.accent, 5 * z); } g.restore();
    // ammeter in the trunk, voltmeter on the bar
    const r = 22 * z, vx = xb + bw / 2 - 74 * z, vy = 36 * z; disc(g, xa, y0, r, C.panel); dial(g, xa, y0, r, 0.02 + 0.9 * sum / (38 * z), C, { c: C.accent, ticks: 0 }); line(g, [[vx, vy], [xb + bw / 2, vy], [xb + bw / 2, Y[0] - 26 * z]], C.sys, 2.2 * z); disc(g, vx, vy, r, C.panel); dial(g, vx, vy, r, 0.02 + (0.76 - 0.015 * sum / (38 * z)) * live, C, { c: C.sys, ticks: 0 });
    const u = cut(p); if (u > 0) { const x = lerp(xa + r, xb, 0.5); box(g, x - 7 * z * u, y0 - 9 * z, 14 * z * u, 18 * z, 0, C.bg, null); for (const d of [-1, 1]) line(g, [[x + d * 7 * z * u, y0 - 7 * z], [x + d * 5 * z * u + 3, y0], [x + d * 7 * z * u, y0 + 7 * z]], C.power, 2.4 * z); }
    for (const [x, y, a, b] of [[xa, y0, r, r], [vx, vy, r, r], [xs, y0 + 46 * z, 25 * z, 25 * z], [xw, Y[0], 19 * z, 14 * z], [xw, Y[1], 19 * z, 14 * z], [xw, Y[2], 19 * z, 14 * z], [xl, Y[0], 16 * z, 16 * z], [xl, Y[1], 21 * z, 21 * z], [xl, Y[2], 28 * z, 14 * z]]) T.keep([x - a, y - b, 2 * a, 2 * b]);
    T("الجهد", vx, vy + r, { at: "b", d: 5, c: C.sys }); T("المجموع", xa, y0 - r, { at: "t", d: 5, c: C.accent });
    if (p < 0.24) { T("المولد", xs - 6 * z, y0 + 72 * z, { at: "bB", d: 5 }); T("الهيكل", W * 0.6, yb, { at: "c", c: C.ink }); } if (p < 0.25 || p > 0.6) T("الناقل", xb + bw / 2, Y[2] + 28 * z, { at: "b", d: 5, c: cu });
    if (p > 0.05 && p < 0.57) { T("أضواء الملاحة", xl, Y[0] + 17 * z, { at: "b", d: 5 }); if (p > 0.25) { T("ضوء التدرج", xl, Y[1] + 22 * z, { at: "b", d: 5 }); T("تسخين بيتو", xl, Y[2] + 16 * z, { at: "b", d: 5 }); } }
    if (p > 0.6 && u < 0.5) T("احترق", xl, Y[1] + 22 * z, { at: "b", d: 5, c: C.power }); if (u > 0.5) T("الكابل مقطوع", lerp(xa + r, xb, 0.5) - 19 * z, y0 + r + 4 * z, { at: "b", d: 5, c: C.power });
  },
};
