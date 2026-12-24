// P156: the row of signs before an intersection, and the intersection itself seen from above: panel after panel lights its own taxiway, clockwise from the left. Then, larger, the four lines before a runway:
// one aircraft holds at the solid pair, another one leaves the runway over the dashed pair and is clear only with its tail across. AIM 2-3-5, 2-3-8 to 2-3-10, figures 2-3-24, 2-3-31, 2-3-35. Not to scale.
import { cl, seg, lerp, alpha, mix, tags, top, line, label, at, arrow, path, fade, tick, rr, D2R } from "../draw.js";
const WH = "#FFFFFF", YE = "#F7CB15", RD = "#CF2A27", BK = "#0B0B0B", AS = "#3C4248", ROW = [["E", -90], ["F", -45], ["A", null], ["T", 45], ["E", 90]];
export default {
  id: "sign_row_junction", kind: "diagram", dur: 28, facts: [],
  labels: { "أنت هنا": "You are here", "قف هنا": "Stop here", "المدرج": "Runway", "متصلان": "Two solid", "متقطعان": "Two dashed", "المدرج خالٍ": "Runway clear" },
  draw(g, W, H, p, C, env) {
    const z = Math.min(W, H * 1.35) / 358, T = tags(g, W, H, C, env), body = { fill: "#E9EDF0", edge: "#59626B", prop: true }, two = seg(p, 0.605, 0.645); g.fillStyle = mix(C.bg, C.hyd, 0.24); g.fillRect(0, 0, W, H);
    // a sign: yellow on black with its frame, black on yellow, white on red; an arrow left or right of the letter
    const sign = (x, y, w, h, t, kind, dir, lit) => { g.fillStyle = kind === "at" ? BK : kind === "stop" ? RD : YE; rr(g, x, y, w, h, 3 * z); g.fill(); const c = kind === "at" ? YE : kind === "stop" ? WH : BK, m = x + w / 2, n = y + h / 2; if (kind === "at") { g.strokeStyle = YE; g.lineWidth = 2 * z; rr(g, x + 3 * z, y + 3 * z, w - 6 * z, h - 6 * z, 2); g.stroke(); }
      const L = dir != null, s = dir > 0 ? 1 : -1; label(g, t, L ? m - s * 11 * z : m, n + 1, { s: h * 0.62, w: 700, mono: true, c }); if (L) { const a = dir * D2R, q = m + s * 13 * z, r = 9.5 * z; arrow(g, q - Math.sin(a) * r, n + Math.cos(a) * r, q + Math.sin(a) * r, n - Math.cos(a) * r, c, 3.2 * z, 8 * z); } if (lit > 0.02) { g.strokeStyle = alpha(C.accent, lit); g.lineWidth = 4 * z; rr(g, x - 3 * z, y - 3 * z, w + 6 * z, h + 6 * z, 5 * z); g.stroke(); } };
    if (two < 1) fade(g, 1 - two, () => {
      const pw = Math.min(62 * z, (W - 24 * z) / 5), ph = 42 * z, gx = W / 2 - pw * 2.5, gy = 10 * z, J = [W / 2, H * 0.6], far = Math.min(104 * z, (H * 0.6 - gy - ph - 32 * z) / 0.75), R = Math.hypot(W, H), tw = 34 * z, dir = (d, r) => [J[0] + Math.sin(d * D2R) * r, J[1] - Math.cos(d * D2R) * r]; g.save(); g.beginPath(); g.rect(0, gy + ph + 12 * z, W, H); g.clip();
      const arms = [[180, 0], [-90, 1], [-45, 2], [45, 3], [90, 4]], on = [seg(p, 0.02, 0.05) * (1 - seg(p, 0.12, 0.14)), seg(p, 0.13, 0.16) * (1 - seg(p, 0.285, 0.3)), seg(p, 0.2, 0.225) * (1 - seg(p, 0.285, 0.3)), seg(p, 0.3, 0.325), seg(p, 0.375, 0.4) * (1 - seg(p, 0.44, 0.455))];
      for (const [d] of arms) line(g, [J, dir(d, R)], AS, tw, { cap: "round" }); for (const [d, i] of arms) { if (on[i] > 0.02) line(g, [d === 180 ? J : dir(d, 6 * z), dir(d, R)], alpha(C.accent, 0.42 * on[i]), tw, { cap: "butt" }); line(g, [J, dir(d, R)], YE, 1.8 * z); }
      const way = path([[J[0], H + 30 * z], dir(180, 40 * z), dir(180, 14 * z), dir(45, 14 * z), dir(45, 40 * z), dir(45, far + 64 * z)]), a0 = lerp(0, 0.36, seg(p, 0, 0.09)), v = lerp(a0, 0.82, seg(p, 0.475, 0.6)), a = way.at(v); top(g, a.x, a.y, 58 * z, a.a / D2R + 90, C, body);
      for (const [t, d, i] of [["E", -90, 1], ["F", -45, 2], ["T", 45, 3], ["E", 90, 4]]) if (on[i] > 0.05 && !(i === 3 && p > 0.5)) { const q = dir(d, i % 3 === 1 ? 104 * z : far); fade(g, on[i], () => label(g, t, ...q, { s: 20 * z, w: 700, mono: true, c: C.ink, bg: alpha(C.bg, 0.8) })); }
      const nx = seg(p, 0.545, 0.575); if (nx) fade(g, nx, () => { const q = dir(45, far); sign(q[0] - 66 * z, q[1] - 10 * z, 32 * z, 30 * z, "T", "at", null, seg(p, 0.555, 0.58)); }); g.restore();
      if (p < 0.125) T("أنت هنا", J[0] + 24 * z, J[1] + 74 * z, { at: "r", d: 8, c: C.accent }); ROW.forEach(([t, d], i) => sign(gx + i * pw + 2 * z, gy, pw - 4 * z, ph, t, d == null ? "at" : "to", d, on[[1, 2, 0, 3, 4][i]]));
    });
    if (two > 0) fade(g, two, () => {
      const rh = H * 0.27, cx = W * 0.56, tw = 104 * z, hy = H * 0.5, st = 8.5 * z; g.fillStyle = AS; g.fillRect(0, 0, W, rh); g.fillRect(cx - tw / 2, rh - 1, tw, H); g.fillStyle = WH; g.fillRect(0, rh - 5 * z, W, 2.4 * z); for (let x = -10 * z; x < W; x += 46 * z) g.fillRect(x, rh * 0.42, 28 * z, 3 * z);
      line(g, [[cx, rh + 6 * z], [cx, H]], YE, 2.4 * z); for (const s of [-1, 1]) line(g, [[cx + s * 6 * z, hy + 4 * st], [cx + s * 6 * z, H]], YE, 2 * z, { dash: [10 * z, 8 * z], cap: "butt" }); [0, 1, 2, 3].forEach((i) => line(g, [[cx - tw / 2, hy + i * st], [cx + tw / 2, hy + i * st]], YE, 3.4 * z, { cap: "butt", dash: i < 2 ? [9 * z, 6.5 * z] : null }));
      const sy = hy + st * 1.5 - 17 * z, ex = cx - tw / 2 - 12 * z; sign(ex - 82 * z, sy, 82 * z, 34 * z, "15-33", "stop", null, seg(p, 0.65, 0.68) * (1 - seg(p, 0.8, 0.82))); sign(ex - 118 * z, sy, 34 * z, 34 * z, "T", "at");
      const len = 88 * z, a = lerp(H + len, hy + 3 * st + len * 0.5 + 11 * z, seg(p, 0.63, 0.74)), k1 = 1 - seg(p, 0.8, 0.825), nose = seg(p, 0.745, 0.765) * k1; if (k1 > 0) fade(g, k1, () => top(g, cx, a, len, 0, C, body)); if (p > 0.82) fade(g, seg(p, 0.82, 0.835), () => top(g, cx, lerp(rh * 0.5, H - len * 0.36, seg(p, 0.835, 0.95)), len, 180, C, body));
      if (nose > 0.02) { line(g, [[cx - tw / 2, hy + 3 * st + 7 * z], [cx + tw / 2, hy + 3 * st + 7 * z]], alpha(C.power, nose), 4 * z); T("قف هنا", cx + tw / 2, hy + 3 * st + 9 * z, { at: "r", d: 7, s: 15, c: C.power, a: nose }); } T("المدرج", W * 0.12, rh * 0.42, { at: "c", d: 0, s: 15 }); const kx = cx + tw / 2 + 6 * z;
      if (p > 0.825) { T("متقطعان", kx, hy + 0.5 * st, { at: "r", d: 4, a: seg(p, 0.83, 0.85), s: 13 }); T("متصلان", kx, hy + 0.5 * st + 25 * z, { at: "r", d: 4, a: seg(p, 0.83, 0.85), s: 13 }); } if (p > 0.955) { tick(g, 24 * z, H - 24 * z, 13 * z, C); T("المدرج خالٍ", 40 * z, H - 24 * z, { at: "r", d: 3, s: 14 }); }
    });
  },
};
