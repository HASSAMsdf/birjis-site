// P145: one cubic metre of air through one night (PHAK fig. 12-20, p. 12-14; AWH 6.4 to 6.6, pp. 6-4 and 6-5). The vapour in it (17 dots) does not change while the air cools; the room for vapour shrinks (30, 17, 9 for equal steps down).
// Left the thermometer: the mark of the dew point waits, the temperature comes down to it, the bracket is the spread. At the mark the room is full; below it 8 of the 17 come out as drops, and the dew point goes down with the temperature. Below: the ramp, the dew on the wing, the fog. The morning sun undoes it.
import { cl, seg, lerp, alpha, mix, z1, tags, sky, land, sun, side, tower, line, arrow, disc, fade, box, poly } from "../draw.js";
const cap = (t) => (t > 0.5 ? lerp(17, 30, (t - 0.5) * 2) : lerp(9, 17, t * 2)), h1 = (i, k) => Math.abs(Math.sin(i * 91.7 + k * 47.3) * 4375.85) % 1;
export default {
  id: "vapour_night", kind: "diagram", dur: 32,
  labels: { "الحرارة": "Temperature", "نقطة الندى": "Dew point", "الفرق": "Spread", "بخار": "Vapor", "سعة الهواء": "Room for vapor", "بعد الظهر": "Afternoon", "المساء": "Evening", "آخر الليل": "Late night", "الفجر": "Dawn", "بعد الشروق": "After sunrise", "مشبع": "Saturated", "قطرات": "Droplets", "ضباب وندى": "Fog and dew" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), rise = seg(p, 0.86, 0.98), t = p < 0.86 ? 1 - 0.5 * seg(p, 0.2, 0.42) - 0.5 * seg(p, 0.6, 0.82) : rise * 0.95, K = cap(t), wet = Math.max(0, 17 - K), td = Math.min(0.5, t), night = seg(p, 0.2, 0.5) * (1 - seg(p, 0.84, 0.95)), y0 = H * 0.64, hb = H * 0.44, yb = H * 0.13;
    // the ramp under it
    sky(g, 0, y0, W, H - y0, C, { top: lerp(0.3, 0.06, night), low: lerp(0.5, 0.14, night) }); const gy = H * 0.93; land(g, 0, gy, W, H - gy, C); if (night < 0.6) fade(g, 1 - night / 0.6, () => sun(g, W * 0.9, lerp(H * 0.7, H * 0.8, seg(p, 0.1, 0.3) * (1 - rise)), 9 * z, C)); tower(g, W * 0.2, gy, 34 * z, C); const L = Math.min(W * 0.3, H * 0.42); side(g, W * 0.6, gy - L * 0.125, L, 0, C);
    const fog = wet / 8; for (let i = 0; i < 9 * (wet > 0.3 ? 1 : 0); i++) disc(g, W * 0.6 - L * 0.12 + i * L * 0.045, gy - L * 0.27, 1.6 * z * cl(fog * 2, 0, 1), C.ctrl);
    if (fog > 0.03) { const F = g.createLinearGradient(0, y0 + 6 * z, 0, gy); F.addColorStop(0, alpha(C.ink, 0)); F.addColorStop(1, alpha(C.ink, 0.62 * fog)); g.fillStyle = F; g.fillRect(0, y0 + 6 * z, W, gy - y0 - 6 * z); }
    g.fillStyle = C.bg; g.fillRect(0, 0, W, y0); line(g, [[0, y0], [W, y0]], C.line, 2);
    T(p < 0.2 ? "بعد الظهر" : p < 0.42 ? "المساء" : p < 0.6 ? "آخر الليل" : p < 0.86 ? "الفجر" : "بعد الشروق", W / 2, H * 0.055, { at: "c", w: 700, c: C.accent });
    // the thermometer
    const X0 = W / 2 - Math.min(W * 0.38, H * 0.6), tx = X0 + 12 * z, Yt = (v) => yb + hb * (0.93 - 0.85 * v); box(g, tx - 5 * z, yb, 10 * z, hb, 5 * z, C.panel, C.muted, 1.5); g.fillStyle = C.accent; g.fillRect(tx - 2.5 * z, Yt(t), 5 * z, yb + hb - Yt(t)); disc(g, tx, yb + hb, 8 * z, C.accent, C.muted); line(g, [[tx - 11 * z, Yt(td)], [tx + 14 * z, Yt(td)]], C.ctrl, 3 * z);
    if (t - td > 0.06) { const bx = tx + 20 * z; line(g, [[bx - 5 * z, Yt(t)], [bx, Yt(t)], [bx, Yt(td)], [bx - 5 * z, Yt(td)]], C.ink, 2); if (t - td > 0.36 || (W < H * 1.4 && t - td > 0.22)) T("الفرق", bx, (Yt(t) + Yt(td)) / 2, { at: "r", d: 6 * z, w: 700 }); }
    if (t > 0.96) T("الحرارة", tx, Yt(t), { at: "r", d: 26 * z, c: C.accent }); T("نقطة الندى", tx, Yt(td), { at: "r", d: 26 * z, c: C.ctrl });
    // the cubic metre of air: the vapour in it, and the drops that no longer find room
    const s = Math.min(W * 0.27, H * 0.3), cx = W * 0.5 - s * 0.32, cy = yb + hb * 0.24, d = s * 0.22, warm = mix(C.panel, C.accent, 0.1 + 0.2 * t); poly(g, [[cx, cy], [cx + d, cy - d], [cx + s + d, cy - d], [cx + s, cy]], warm, C.muted); poly(g, [[cx + s, cy], [cx + s + d, cy - d], [cx + s + d, cy + s - d], [cx + s, cy + s]], warm, C.muted); box(g, cx, cy, s, s, 1, alpha(warm, 0.9), C.muted);
    for (let i = 0; i < 17; i++) { const w = cl(wet - (i - 9) + 0.0, 0, 1) * (i >= 9 ? 1 : 0), a = p * (30 + i) + i * 2, vx = cx + s * (0.1 + 0.8 * ((i % 5) / 4)) + Math.sin(a) * 4 * z, vy = cy + s * (0.12 + 0.22 * Math.floor(i / 5)) + Math.cos(a * 1.3) * 4 * z, dx = cx + s * (0.1 + 0.114 * (i - 9)), x = lerp(vx, dx, w), y = lerp(vy, cy + s * 0.94, w); disc(g, x, y, lerp(3.2, 4.6, w) * z, w > 0.5 ? C.ctrl : alpha(C.sys, 0.95), w > 0.5 ? C.ink : null, 1); }
    // the two columns: how much there is room for, and how much there is
    const bx = cx + s + d + Math.min(26 * z, W * 0.06), bw = 24 * z, hk = hb * 0.92 / 30, by = yb + hb; box(g, bx, by - 30 * hk, bw, 30 * hk, 3, null, alpha(C.muted, 0.35), 1); box(g, bx, by - K * hk, bw, K * hk, 3, mix(C.bg, C.sys, 0.12), C.ink, 2.4); const v = 17 - wet; g.fillStyle = alpha(C.sys, 0.85); g.fillRect(bx + 2, by - v * hk + 1, bw - 4, v * hk - 3); const full = K - v < 0.4;
    T("سعة الهواء", bx + bw / 2, by - K * hk, { at: "t", d: 5 * z, w: 700 }); T(full ? "مشبع" : "بخار", bx + bw / 2, by, { at: "b", d: 4 * z, c: full ? C.accent : C.sys, w: 700 });
    if (wet > 2) { T("قطرات", cx + s / 2, cy + s, { at: "b", d: 4 * z, c: C.ctrl, w: 700 }); if (wet > 5) T("ضباب وندى", W * 0.6, y0 + 16 * z, { at: "c", w: 700 }); }
  },
};
