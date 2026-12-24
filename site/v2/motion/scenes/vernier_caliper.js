// E115: a caliper closes on a pin; a lens shows its vernier (ten divisions over nine) against the main scale. The reading is built from the last line before zero and the one line that lines up.
import { seg, segLin, lerp, alpha, mix, z1, tags, label, line, box, poly, disc, fade } from "../draw.js";
const V = 13.4;
export default {
  id: "vernier_caliper", kind: "diagram", dur: 22,
  labels: { "فك ثابت": "Fixed jaw", "فك متحرك": "Sliding jaw", "المسطرة": "Rule", "الورنية": "Vernier" },
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), wide = W / H > 1.35, T = tags(g, W, H, C, env), b = wide ? [8, H * 0.13, W * 0.47 - 14, H * 0.74] : [10, 6, W - 20, H * 0.44], m = wide ? [W * 0.48, H * 0.13, W * 0.52 - 10, H * 0.54] : [8, H * 0.48, W - 16, H * 0.33];
    const v = p < 0.14 ? 0 : p < 0.22 ? 17.5 * seg(p, 0.14, 0.21) : lerp(17.5, V, seg(p, 0.25, 0.32)), k = Math.min(b[2] / 49, (b[3] - 1.7 * T.fs) / 25), x0 = b[0] + (b[2] - 49 * k) / 2, F = x0 + 8 * k, S = F + v * k, y = b[1] + 5 * k + (b[3] - 1.7 * T.fs - 25 * k) / 2, bh = 5 * k, jl = 13.5 * k, steel = mix(C.panel, C.ink, 0.32), dark = mix(C.panel, C.ink, 0.17);
    // the caliper: beam, depth rod, fixed jaw, pin, sliding jaw with its vernier plate
    line(g, [[x0 + 44 * k, y + bh * 0.5], [x0 + 45 * k + v * k * 0.28, y + bh * 0.5]], C.muted, 3); box(g, x0 + 2 * k, y, 43 * k, bh, 2, steel, C.ink, 1.3);
    const jaw = (x, s, f) => { poly(g, [[x, y - 5 * k], [x, y + bh + jl], [x - s * 2.2 * k, y + bh + jl], [x - s * 5.5 * k, y + bh + jl * 0.35], [x - s * 7 * k, y + bh], [x - s * 7 * k, y], [x - s * 3 * k, y]], f, C.ink, 1.4); };
    const pin = seg(p, 0.19, 0.25); if (pin > 0) { const r = V * k / 2, px = F + r, py = lerp(b[1] + b[3] + r, y + bh + r + 1.5 * k, pin); fade(g, Math.min(1, pin * 2), () => { disc(g, px, py, r, mix(C.panel, C.hyd, 0.45), C.hyd, 2); disc(g, px, py, r * 0.12, C.hyd); }); }
    jaw(F, 1, steel); jaw(S, -1, dark); box(g, S, y + bh * 0.5, 15 * k, bh * 0.95, 2, dark, C.sys, 1.5); box(g, S + 9 * k, y - 1.6 * k, 4 * k, 1.8 * k, 1, dark, C.ink, 1.1);
    for (let i = 0; i <= 28; i++) line(g, [[F + (3 + i) * k, y + bh * 0.5], [F + (3 + i) * k, y + bh * (i % 5 ? 0.3 : 0.12)]], C.ink, 1); for (let i = 0; i <= 10; i++) line(g, [[S + (3 + i * 0.9) * k, y + bh * 0.5], [S + (3 + i * 0.9) * k, y + bh * (i % 5 ? 0.75 : 0.95)]], C.sys, 1);
    // the lens: rays from the vernier plate to the enlarged scales
    const zx = S + 3 * k, zy = y + bh * 0.5, d = m[2] / 12.4, ox = m[0] + d * 1.8, my = m[1] + m[3] * 0.5; box(g, zx - 1.2 * k, y - 1 * k, 11.6 * k, bh + 3.6 * k, 4, null, C.accent, 1.8);
    poly(g, wide ? [[zx + 10.4 * k, y - k], [m[0], m[1]], [m[0], m[1] + m[3]], [zx + 10.4 * k, y + bh + 2.6 * k]] : [[zx - 1.2 * k, y + bh + 2.6 * k], [zx + 10.4 * k, y + bh + 2.6 * k], [m[0] + m[2], m[1]], [m[0], m[1]]], alpha(C.accent, 0.07));
    g.save(); g.beginPath(); g.rect(m[0], m[1], m[2], m[3]); g.clip(); g.fillStyle = mix(C.bg, C.ink, 0.1); g.fillRect(m[0], m[1], m[2], m[3] / 2); g.fillStyle = mix(C.bg, C.sys, 0.16); g.fillRect(m[0], my, m[2], m[3] / 2);
    const rd = p > 0.38, s = segLin(p, 0.55, 0.72) * 4, cur = p > 0.54 ? Math.min(4, Math.floor(s + 0.25)) : -1, hit = seg(p, 0.71, 0.74), X = (i) => ox + (i - v) * d, Y = (i) => ox + i * 0.9 * d, big = Math.max(13, 16 * z);
    for (let i = Math.max(0, Math.floor(v - 3)); i < v + 12; i++) { const five = i % 5 === 0, on = rd && i === 13; line(g, [[X(i), my], [X(i), my - m[3] * (five ? 0.27 : 0.19)]], on ? C.accent : C.ink, on ? 3.4 : 2); if ((five || on) && X(i) > m[0] + 12 && X(i) < m[0] + m[2] - 12) label(g, String(i), X(i), my - m[3] * 0.38, { s: on ? big + 2 : big - 2, w: 700, mono: true, c: on ? C.accent : C.ink }); }
    for (let i = 0; i <= 10; i++) { const on = i === cur, n = on || i === 0 || i === 5 || i === 10; line(g, [[Y(i), my], [Y(i), my + m[3] * (i % 5 ? 0.19 : 0.27)]], on ? C.accent : C.sys, on ? 3.4 : 2); if (n) label(g, String(i), Y(i), my + m[3] * 0.38, { s: on ? big + 2 : big - 2, w: 700, mono: true, c: on ? C.accent : C.sys }); }
    line(g, [[m[0], my], [m[0] + m[2], my]], C.muted, 1.2);
    // closed: ten against nine
    fade(g, 1 - seg(p, 0.12, 0.145), () => { g.fillStyle = alpha(C.accent, 0.16); g.fillRect(ox, m[1] + 3, 9 * d, m[3] - 6); });
    // the zero has passed 13: the piece that is still to be read
    if (rd) fade(g, seg(p, 0.4, 0.44) * (1 - seg(p, 0.54, 0.57)), () => { g.fillStyle = alpha(C.accent, 0.45); g.fillRect(X(13), my - m[3] * 0.19, 0.4 * d, m[3] * 0.38); });
    // the walk along the vernier: the offset to the nearest main line shrinks to nothing at the fourth line
    if (cur >= 0 && cur < 4) { const n = Math.round(v + cur * 0.9 - 0.01 + (cur < 1 ? -0.2 : 0)); line(g, [[X(n), my - m[3] * 0.1], [Y(cur), my + m[3] * 0.1]], C.accent, 2, { dash: [3, 3] }); }
    if (hit > 0) { fade(g, hit, () => { line(g, [[Y(4), my - m[3] * 0.27], [Y(4), my + m[3] * 0.27]], C.accent, 5); disc(g, Y(4), my, 5 * z, C.accent); }); } g.restore(); box(g, m[0], m[1], m[2], m[3], 6, null, C.accent, 2);
    // names and the sum
    const yr = wide ? m[1] + m[3] + (H - m[1] - m[3]) * 0.48 : (m[1] + m[3] + H) / 2 + 1, cx = m[0] + m[2] / 2, sum = seg(p, 0.79, 0.85);
    if (p < 0.13) { T("المسطرة", m[0] + m[2] * 0.36, yr, { at: "c", c: C.ink, w: 700, bg: null }); T("الورنية", m[0] + m[2] * 0.66, yr, { at: "c", c: C.sys, w: 700, bg: null }); }
    if (p > 0.32 && p < 0.52) { T("فك ثابت", Math.max(F - 3.5 * k, 10 + T.fs * 2.3), y + bh + jl + 1.5 * k + T.fs * 0.9, { at: "c", w: 700, bg: null }); T("فك متحرك", S + 7 * k, y + bh + jl + 1.5 * k + T.fs * 0.9, { at: "c", w: 700, bg: null }); }
    const f = Math.min(30, 24 * z); if (rd) { fade(g, seg(p, 0.4, 0.44), () => label(g, "13", lerp(cx, cx - f * 3.9, seg(p, 0.6, 0.72)), yr, { s: f, w: 700, mono: true, c: C.accent })); fade(g, hit, () => label(g, "+ 0.4", cx - f * 1.2, yr, { s: f, w: 700, mono: true, c: C.accent })); fade(g, sum, () => { label(g, "= 13.4", cx + f * 2.7, yr, { s: f, w: 700, mono: true, c: C.ink }); }); }
    if (sum > 0) fade(g, sum, () => { const yd = y + bh + 1.5 * k + V * k + 5; line(g, [[F, yd], [S, yd]], C.accent, 2.4); for (const x of [F, S]) line(g, [[x, yd - 5], [x, yd + 5]], C.accent, 2.4); label(g, "13.4", (F + S) / 2, y + bh + 1.5 * k + V * k * 0.5, { s: Math.max(13, 15 * z), w: 700, mono: true, c: C.ink, bg: alpha(C.bg, 0.6) }); });
  },
};
