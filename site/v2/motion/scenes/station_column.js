// P045: pressure is the weight of the air above. A barometer is carried from the shore up to a high airport: the column over it gets shorter and it reads less, though the weather is the same. Adding by
// calculation the air between the airport and sea level makes the two comparable; only then does a difference mean weather (a low). The size of the changes is only drawn.
import { cl, seg, lerp, alpha, mix, z1, tags, dial, line, arrow, poly, disc, box, cloud, rain, sun, sky, label, curve } from "../draw.js";
const hal = (i, b) => { let f = 1, r = 0; for (i++; i > 0; i = Math.floor(i / b)) { f /= b; r += f * (i % b); } return r; };
export default {
  id: "station_column", kind: "diagram", dur: 24,
  labels: { "وزن الهواء": "Weight of the air", "مستوى البحر": "Sea level", "مطار مرتفع": "High airport", "ضغط المحطة": "Station pressure", "عمود محسوب": "Calculated column", "ضغط مستوى البحر": "Sea level pressure", "منخفض": "Low", "منخفض؟": "A low?" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), R = Math.min(W * 0.13, H * 0.115), my = H - R - 9 * z, sl = my - R - 14 * z, hi = sl * 0.46, cw = W * 0.21, ax = W * 0.17, bx = lerp(ax, W * 0.79, seg(p, 0.2, 0.4)), low = seg(p, 0.84, 0.94), add = seg(p, 0.62, 0.74);
    const land = (x) => sl - (sl - hi) * seg(x / W, 0.33, 0.62), P = (h) => 0.76 - 0.4 * h, h = (sl - land(bx)) / (sl - hi), vb = P(h * (1 - add)) - 0.2 * low, by = land(bx);
    // the air: denser below; the points over a station are its column
    sky(g, 0, 0, W, sl, C, { top: 0.03, low: 0.24 }); const N = 520, inA = (x) => Math.abs(x - ax) < cw / 2, inB = (x) => Math.abs(x - bx) < cw / 2, two = p > 0.2;
    for (const [x, y, on] of [[ax, sl, 1], [bx, by, two]]) if (on) { g.fillStyle = alpha(x === ax && two ? C.sys : C.accent, 0.13); g.fillRect(x - cw / 2, 0, cw, y); }
    for (let i = 0; i < N; i++) { const a = hal(i, 3), y = sl * (1 - a), x = hal(i, 2) * W; if (hal(i, 5) > 1 - 0.8 * a || y > land(x) - 2) continue; const on = inA(x) || (two && inB(x)), thin = inB(x) && low > 0.05 && i % 3 === 0 ? 1 - low : 1; disc(g, x + Math.sin(p * 40 + i) * 1.5, y, (on ? 1.9 : 1.3) * z, alpha(C.ink, (on ? 0.95 : 0.28) * thin)); }
    // the ground: the shore, the slope, the high airport; the sea at the left
    const q = [[0, sl]]; for (let i = 0; i <= 40; i++) q.push([i / 40 * W, land(i / 40 * W)]); q.push([W, sl]); poly(g, q, mix(C.bg, C.hyd, 0.26)); line(g, q.slice(1, -1), mix(C.bg, C.hyd, 0.6), 2); g.fillStyle = mix(C.bg, C.ctrl, 0.5); g.fillRect(0, sl - 7 * z, ax - cw * 0.56, 9 * z);
    // the air that is not there: from the airport down to sea level, by calculation
    if (add > 0.01) { const y1 = lerp(by, sl, add); g.fillStyle = alpha(C.accent, 0.1); g.fillRect(bx - cw / 2, by, cw, y1 - by); for (let i = 0; i < 90; i++) { const y = by + hal(i, 3) * (sl - by); if (y < y1 - 3) disc(g, bx + (hal(i, 2) - 0.5) * (cw - 6), y, 1.8 * z, null, alpha(C.accent, 0.9), 1.1); } line(g, [[bx - cw / 2, by], [bx - cw / 2, y1], [bx + cw / 2, y1], [bx + cw / 2, by]], C.accent, 2, { dash: [5, 4] }); }
    line(g, [[0, sl], [W, sl]], C.ctrl, 1.6, { dash: [6, 5] });
    if (low < 0.5) sun(g, W * 0.5, 26 * z, 8 * z, C); if (low > 0.05) { g.save(); g.globalAlpha = low; rain(g, [bx - cw * 0.55, hi * 0.52, cw * 1.1, by - hi * 0.52], p * 900 * z, alpha(C.ctrl, 0.8), { n: 22 }); cloud(g, bx, hi * 0.42, cw * 1.5, C, { dark: true }); g.restore(); }
    // the weight at the foot of each column
    const push = (x, y, v, c) => arrow(g, x, y - (14 + 62 * v) * z, x, y - 3, c, 5.5 * z, 14 * z); push(ax, sl, 0.76, two ? C.sys : C.accent); if (two) { g.save(); g.globalAlpha = 1 - 0.75 * add; push(bx, by, P(h) - 0.2 * low, C.accent); g.restore(); if (add > 0.05) push(bx, lerp(by, sl, add), vb, C.accent); }
    // the two barometers stand on the map below; the lines of equal pressure close round a low
    g.fillStyle = mix(C.bg, C.panel, 0.9); g.fillRect(0, sl + 2, W, H - sl); const guess = seg(p, 0.47, 0.53) * (1 - seg(p, 0.61, 0.64)), ringed = Math.max(low, guess); if (ringed > 0.02) { g.save(); g.beginPath(); g.rect(0, sl + 2, W, H - sl); g.clip(); g.globalAlpha = ringed; if (guess > 0) g.setLineDash([4, 5]); for (let i = 1; i < 5; i++) disc(g, bx, my, R + (4 + i * 11) * z, null, guess > 0 ? C.caution : alpha(C.ink, 0.75), 1.5); g.restore(); }
    const face = (x, v, c) => { disc(g, x, my, R + 2, C.bg); dial(g, x, my, R, v, C, { c, ticks: 10 }); }; face(ax, 0.76, two ? C.sys : C.accent); if (two) { face(bx, vb, C.accent); } T.keep([ax - R, my - R, 2 * R, 2 * R]); T.keep([bx - R, my - R, 2 * R, 2 * R]);
    if (p > 0.44) { const same = add > 0.95 && low < 0.1, m = (ax + bx) / 2; if (add < 0.05 || add > 0.95) T.keep(label(g, same ? "=" : "≠", m, my - 6 * z, { s: 30 * z, w: 700, c: same ? C.hyd : low > 0.1 ? C.accent : C.caution, bg: C.bg })); }
    // the names
    const mid = (t, c) => T(t, (ax + bx) / 2, H - 13 * z, { at: "c", c, w: 700, mw: bx - ax - 2 * R - 8 });
    if (p < 0.42) T("وزن الهواء", ax, sl - 74 * z, { at: "t", d: 2, c: two ? C.sys : C.accent }); T("مستوى البحر", W * 0.45, sl, { at: "b", d: 4, c: C.ctrl }); if (p > 0.39 && p < 0.84) T("مطار مرتفع", bx - cw / 2, by, { at: "l", d: 8, mw: bx - cw / 2 - ax - cw / 2 - 14 }); if (p > 0.44 && p < 0.62) mid("ضغط المحطة", C.caution); if (guess > 0.6) T("منخفض؟", bx, sl - 15 * z, { at: "c", c: C.caution, w: 700 }); if (add > 0.5 && p < 0.84) T("عمود محسوب", bx - cw / 2, (by + sl) / 2, { at: "l", d: 6, c: C.accent, mw: bx - cw / 2 - ax - cw / 2 - 14 }); if (add > 0.95 && low < 0.05) mid("ضغط مستوى البحر", C.hyd); if (low > 0.6) mid("منخفض", C.accent);
  },
};
