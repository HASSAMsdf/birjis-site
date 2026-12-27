// P266: engine out at night. Above, the ground as the eye has it, points of light on black, and a round glass that shows what the chart says is there: houses under the town, poles under the straight row,
// a lake under the empty dark with its reflected stars, and at last the field that was known by day, beside a road, into the wind. Below, the same glide from the side: the landing light does not reach
// the ground from high up, then it does; the battery stays on until the airplane has stopped.
import { seg, segLin, lerp, cl, alpha, mix, split, z1, tags, fade, top, side, sideAt, ground, line, arrow, disc, box, rocker, tree, house, label, path, curve, D2R } from "../draw.js";
const TRK = path(curve([[61, 26.6], [52, 26.4], [44, 27], [37.8, 29.6], [37.2, 33.6], [42, 35.6], [54, 35.4], [63, 37], [66, 41], [62.5, 45], [56, 46], [46, 46]], 8));
const TOWN = [], rnd = (i, j) => Math.sin(i * 12.9 + j * 7.8) / 2; for (let i = 0; i < 10; i++) for (let j = 0; j < 6; j++) if ((i * 7 + j * 5) % 4 && Math.hypot((i - 4.5) / 5.4, (j - 2.5) / 3.4) < 1) TOWN.push([4 + i * 3 + rnd(i, j), 5 + j * 3.1 + rnd(j, i)]);
const ROW = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => [60 + i * 3.6, 10 + i * 1.1]), STARS = [[76, 42], [84, 46], [88, 41], [79, 48], [72, 45]];
// from, to, the glass (x, y, radius), its name, where the name stands, the side, the colour
const LENS = [[0.13, 0.27, 17, 14, 12.5, "بيوت وأسلاك", 17, 26.5, "b", "power"], [0.27, 0.41, 76, 15, 12.5, "طريق عليه أعمدة", 76, 27.5, "b", "power"], [0.41, 0.55, 81, 44, 12.5, "بحيرة", 81, 31, "t", "ctrl"], [0.55, 0.69, 41, 43.8, 14.6, "حقل تعرفه", 57, 50, "r", "accent"]];
export default {
  id: "dark_you_know", kind: "flight", dur: 24,
  labels: { "ما تراه العين": "What the eye sees", "بيوت وأسلاك": "Houses and wires", "طريق عليه أعمدة": "A road with poles", "بحيرة": "A lake", "حقل تعرفه": "A field you know", "الريح": "Wind", "لا يبلغ الأرض": "Does not reach the ground", "ظهرت الأرض": "The ground appears" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.6), z = z1(W, H), T = tags(g, W, H, C, env), wide = B[0] > 0, u = p < 0.62 ? 0.6 * segLin(p, 0, 0.62) : lerp(0.6, 1, segLin(p, 0.62, 0.9)), roll = 1 - (1 - segLin(p, 0.9, 0.96)) ** 2, m = TRK.at(u), stop = seg(p, 0.965, 0.975);
    const on = (p > 0.69 && p < 0.755) || (p > 0.81 && !stop) ? 1 : 0, k = Math.min(A[2] / 100, A[3] / 58), V = (x, y) => [A[0] + A[2] / 2 + (x - 50) * k, A[1] + A[3] / 2 + (y - 29) * k], pos = V(m.x - 8 * roll, m.y), e = TRK.at(Math.max(0, u - 0.02)), n = TRK.at(Math.min(1, u + 0.02)), a = u > 0.97 ? Math.PI : Math.atan2(n.y - e.y, n.x - e.x);
    const clip = (b, f) => { g.save(); g.beginPath(); g.rect(...b); g.clip(); f(); g.restore(); }, warm = mix(C.accent, C.ink, 0.35), dot = (q, r, c) => { const v = V(...q); disc(g, ...v, r * z * 2.4, alpha(c, 0.16)); disc(g, ...v, r * z, c); }, field = (f, c, s) => box(g, ...V(28.5, 42), 25 * k, 8.4 * k, 2, f, c, s);
    // what the chart says, seen through the glass
    const day = () => { const road = mix(C.bg, C.struct, 0.85), wires = (q) => { for (const [x, y] of q) line(g, [V(x, y + 2.4), V(x, y - 2.4)], C.ink, 1.5); line(g, q.map(([x, y]) => V(x, y - 1.8)), C.power, 1.5); };
      g.fillStyle = mix(C.bg, C.hyd, 0.22); g.fillRect(...A); line(g, [V(0, 54), V(100, 54)], road, 1.5 * k); line(g, [V(52, 7.6), V(100, 22.2)], road, 1.7 * k); TOWN.forEach((q, i) => i % 2 && house(g, ...V(q[0], q[1] + 1), 2.7 * k, C)); wires([[6, 10], [13, 13], [20, 10.5], [28, 14]]); wires(ROW.filter((_, i) => i % 2));
      g.fillStyle = mix(C.bg, C.ctrl, 0.55); g.beginPath(); g.ellipse(...V(81, 45), 15 * k, 8 * k, 0, 0, 7); g.fill(); for (const [x, y] of [[76, 42], [82, 44], [78, 47]]) line(g, [V(x, y), V(x + 1.5, y - 0.6), V(x + 3, y), V(x + 4.5, y - 0.6)], C.ctrl, 1.5);
      field(mix(C.bg, C.accent, 0.3), C.accent, 1.5); for (let i = 1; i < 5; i++) line(g, [V(29.5, 42 + i * 1.7), V(52.5, 42 + i * 1.7)], alpha(C.accent, 0.4), 1); };
    // ---- the ground at night, the glass over it, the airplane
    g.fillStyle = "#000000"; g.fillRect(0, 0, W, H); const L = 25 * z; clip(A, () => {
      TOWN.forEach((q, i) => dot(q, i % 3 ? 1.3 : 1.9, i % 4 ? warm : C.ink)); ROW.forEach((q) => dot(q, 1.8, C.ink)); STARS.forEach((q) => dot(q, 1.1, C.muted)); for (const q of [[21, 53.4], [57, 53.4]]) dot(q, 1.5, warm); dot([4 + 60 * p, 54], 1.6, C.ink);
      LENS.forEach(([t0, t1, x, y, R]) => { const s = seg(p, t0, t0 + 0.035) * (1 - seg(p, t1 - 0.03, t1)); if (s < 0.02) return; const q = V(x, y); g.save(); g.beginPath(); g.arc(...q, R * k * s, 0, 7); g.clip(); day(); g.restore(); disc(g, ...q, R * k * s, null, C.ink, 2.4); });
      const kn = seg(p, 0.62, 0.69); if (kn) { g.save(); g.setLineDash([5, 4]); field(alpha(C.accent, 0.1 * kn), alpha(C.accent, kn), 1.8); g.restore(); } line(g, TRK.part(0, u).map((q) => V(...q)), alpha(C.accent, 0.55), 1.8);
      if (on) { g.beginPath(); g.moveTo(...pos); g.arc(...pos, 11 * k, a - 0.28, a + 0.28); g.fillStyle = alpha(C.ink, 0.5); g.fill(); } top(g, ...pos, L, a / D2R + 90, C, { edge: C.accent, fill: mix(C.panel, C.accent, 0.35) }); });
    T.keep([pos[0] - L / 2, pos[1] - L / 2, L, L]); if (p < 0.12) T("ما تراه العين", ...V(50, 44), { at: "c", c: C.muted }); LENS.forEach(([t0, t1, , , , t, x, y, s, c]) => { if (p > t0 + 0.03 && p < t1 - 0.02) T(t, ...V(x, y), { at: s, d: 3, c: C[c] }); });
    if (p > 0.56) { arrow(g, ...V(6, 46), ...V(15, 46), C.sys, 3, 9); T("الريح", ...V(10.5, 46), { at: "tb", d: 5, c: C.sys }); }
    // ---- from the side: the height, the beam, the ground that it finds
    line(g, wide ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 1.5); const len = 82 * z, gy = B[1] + B[3] - 15 * z, x = B[0] + B[2] * (wide ? 0.42 : 0.52), y = gy - ground(len) - Math.min(B[3] - 78 * z, 120 * z) * (1 - u) ** 0.6, pitch = lerp(-3, 4, seg(p, 0.875, 0.9)) * (1 - roll), R = 112 * z, s = sideAt("landing_taxi_lights", x, y, len, pitch), lit = on * cl(6 - (gy - s[1]) * 14.2 / R, 0, 1);
    // trees on the way in, only grass in the field itself
    const land = (o) => fade(g, o, () => { line(g, [[B[0], gy], [B[0] + B[2], gy]], C.hyd, 3); const w = 74 * z; for (let i = 0; i < 9; i++) { const X = B[0] - 90 * z + ((i * w + (u * TRK.len + 8 * roll) * 5 * z) % (9 * w)); if (i % 3 || u * TRK.len + (x - X) / 5 / z > TRK.len - 10) line(g, [[X - 3 * z, gy - 7 * z], [X, gy], [X + 4 * z, gy - 6 * z]], C.hyd, 1.8); else tree(g, X, gy, 15 * z, C); } });
    clip(B, () => { land(0.16); if (lit) clip([s[0] - R, B[1], R - 12 * z, B[3]], () => land(lit)); if (on) clip([B[0], B[1], B[2], gy - B[1]], () => { const c = g.createRadialGradient(...s, 2, ...s, R); c.addColorStop(0, alpha(C.ink, 0.75)); c.addColorStop(1, alpha(C.ink, 0)); g.beginPath(); g.moveTo(...s); g.arc(...s, R, 2.5, 2.91); g.fillStyle = c; g.fill(); });
      side(g, x, y, len, pitch, C, { turn: { wing_flaps: 30 * seg(p, 0.8, 0.86) }, hi: p > 0.8 && p < 0.9 ? { wing_flaps: C.accent } : {} }); if (on) disc(g, ...s, 3 * z, C.ink); }); T.keep([x - len * 0.4, y - len * 0.25, len, len * 0.42]);
    const h = Math.max(z, 0.95); [["LAND", on, C.ink], ["MASTER", 1 - stop, C.hyd]].forEach(([t, v, c], i) => { const X = B[0] + B[2] - (i ? 28 : 74) * h, Y = B[1] + 22 * h; rocker(g, X, Y, 26 * h, v, C, c); label(g, t, X, Y + 22 * h, { s: 11 * Math.max(1, z), w: 700, mono: true, c: v ? C.ink : C.muted }); });
    if (on && p < 0.76) T("لا يبلغ الأرض", s[0] - R * 0.62, s[1] + R * 0.45, { at: "bBt", d: 2, c: C.caution }); if (p > 0.83 && lit > 0.5 && roll < 0.9) T("ظهرت الأرض", Math.max(s[0] - R * 0.6, B[0] + 62 * z), gy - 34 * z, { at: "tT", d: 6, c: C.hyd });
  },
};
