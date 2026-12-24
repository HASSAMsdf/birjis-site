// P146: the same bubble of air gets the same push from the ground three times (AWH 13.2 and 13.3, pp. 13-2 to 13-5; 13.4.3, p. 13-9). On the left the sky, on the right the chart of temperature against height, both on one scale of height.
// The blue line is the air round the bubble, the amber line is the bubble (rising dry air cools at a fixed rate; a rising bubble that makes cloud cools more slowly). Morning: the bubble comes out colder and sinks back.
// Afternoon: the sun has moved the foot of the blue line, the same push leaves the bubble warmer and it goes on alone to where the lines meet. With moisture, cloud forms and the bubble stays warmer for longer. No scale: only which line is on which side.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, sky, land, sun, side, line, arrow, disc, fade, cloud } from "../draw.js";
export default {
  id: "same_push", kind: "diagram", dur: 34,
  labels: { "الارتفاع": "Height", "الحرارة": "Temperature", "الهواء المحيط": "Air around it", "الفقاعة": "Bubble", "أبرد": "Colder", "أدفأ": "Warmer", "صباح": "Morning", "بعد الظهر": "Afternoon", "هواء رطب": "Humid air", "دفعة": "Push", "تعود وحدها": "Sinks back by itself", "تصعد وحدها": "Rises by itself" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), gy = H * 0.84, yt = H * 0.13, Y = (v) => lerp(gy, yt, v), wl = W * 0.47, noon = seg(p, 0.38, 0.5), moist = p > 0.755, F = lerp(0.62, 0.9, noon), E = (v) => Math.max(0.62 - 0.4 * v, F - lerp(0.4, 1.2, noon) * v), vs = 0.34, P = (v) => (moist && v > vs ? F - 0.75 * vs - 0.5 * (v - vs) : F - 0.75 * v);
    const hv = p < 0.4 ? 0.44 * seg(p, 0.05, 0.15) * (1 - seg(p, 0.24, 0.34)) : moist ? lerp(0, 0.97, seg(p, 0.79, 0.97)) : 0.13 * seg(p, 0.51, 0.55) + 0.67 * seg(p, 0.56, 0.71), seen = p < 0.4 ? 0.44 * seg(p, 0.05, 0.15) : hv;
    sky(g, 0, 0, W, gy, C, { top: 0.16, low: lerp(0.3, 0.42, noon) }); land(g, 0, gy, W, H - gy, C); if (noon > 0.02) { g.fillStyle = alpha(C.accent, 0.42 * noon); g.fillRect(0, gy, wl, 5 * z); } sun(g, wl * lerp(0.1, 0.14, noon), lerp(gy - 16 * z, H * 0.17, noon), 10 * z, C);
    T(moist ? "هواء رطب" : noon < 0.5 ? "صباح" : "بعد الظهر", wl * 0.5, H * 0.055, { at: "c", w: 700, c: C.accent });
    // an airplane at half height: quiet, then rocked
    const L = Math.min(wl * 0.42, H * 0.3), k = noon * (p < 0.76 ? 1 : 0), ax = wl * 0.24, ay = Y(0.56) + k * Math.sin(p * 150) * 4 * z; fade(g, 1 - seg(p, 0.755, 0.785), () => { side(g, ax, ay, L, k * (5 + 5 * Math.sin(p * 97)), C, { prop: true }); if (k > 0.5) for (const s of [-1, 1]) line(g, [[ax + s * L * 0.3, ay + s * 15 * z], [ax + s * L * 0.38, ay + s * 11 * z], [ax + s * L * 0.46, ay + s * 15 * z]], C.caution, 2); });
    // the bubble and its cloud
    const x = wl * 0.68, y = Y(hv), r = (9 + 5 * hv) * z; if (moist && hv > vs) for (let i = 13; i >= 0; i--) { const v = vs + 0.02 + i * 0.047; if (v < hv) cloud(g, x + Math.sin(i * 2.4) * 6 * z, Y(v), (58 + 10 * Math.sin(i * 1.7) - i * 1.4) * z * cl((hv - v) * 8, 0.25, 1), C, { c: mix(C.bg, C.ink, 0.52 + 0.012 * i) }); }
    if (hv < 0.02 && p > 0.34) { g.setLineDash([3, 3]); disc(g, x, gy - r, r, null, C.accent, 1.5); g.setLineDash([]); } else disc(g, x, y - (hv < 0.1 ? r : 0), r, alpha(C.accent, moist && hv > vs ? 0.75 : 0.45), C.accent, 2);
    const up = (a, b) => p > a && p < b; if (up(0.03, 0.15) || up(0.505, 0.555)) { arrow(g, x + 19 * z, gy - 2, x + 19 * z, gy - 30 * z, C.ink, 4 * z, 10 * z); T("دفعة", x + 19 * z, gy - 16 * z, { at: "r", d: 9 * z, w: 700, mw: 60 }); }
    if (up(0.225, 0.345)) { arrow(g, x, y + r + 2, x, y + r + 26 * z, C.ctrl, 4 * z, 10 * z); T("تعود وحدها", x, y, { at: "t", d: r + 6 * z, c: C.ctrl, w: 700 }); }
    if (up(0.57, 0.752)) { arrow(g, x, y - r - 2, x, y - r - 24 * z, C.accent, 4 * z, 10 * z); T("تصعد وحدها", x, y, { at: "b", d: r + 6 * z, c: C.accent, w: 700 }); }
    // the chart, on the same scale of height
    const cx = wl + W * 0.05, cw = W - cx - W * 0.03, X = (u) => cx + 4 * z + u * (cw - 8 * z); g.fillStyle = alpha(C.bg, 0.86); g.fillRect(wl + W * 0.012, 0, W, gy); line(g, [[cx, yt - 8 * z], [cx, gy], [cx + cw, gy]], C.muted, 2); arrow(g, cx, yt, cx, yt - 14 * z, C.muted, 2, 7 * z); arrow(g, cx + cw - 12 * z, gy, cx + cw, gy, C.muted, 2, 7 * z); T("الارتفاع", cx, yt - 14 * z, { at: "r", d: 7 * z, c: C.muted }); T("الحرارة", cx + cw / 2, gy, { at: "b", d: 6 * z, c: C.muted });
    const q = [], e = []; for (let i = 0; i <= 40; i++) { const v = i / 40; e.push([X(E(v)), Y(v)]); if (v <= seen) q.push([X(P(v)), Y(v)]); } if (noon > 0.05) line(g, [[X(0.62), Y(0)], [X(0.22), Y(1)]], alpha(C.ctrl, 0.35), 1.6, { dash: [4, 4] }); line(g, e, C.ctrl, 3.4 * z); if (seen > 0.02) { q.push([X(P(seen)), Y(seen)]); line(g, q, C.accent, 3 * z); }
    T("الهواء المحيط", X(E(noon > 0.5 ? 0.09 : 0.86)), Y(noon > 0.5 ? 0.09 : 0.86), { at: noon > 0.5 ? "l" : "r", d: 9 * z, c: C.ctrl, w: 700, mw: cw * 0.6 });
    // the same height in both pictures, and which of the two is warmer there
    if (hv > 0.05) { const a = X(E(hv)), b = X(P(hv)), c = b < a ? C.ctrl : C.accent; line(g, [[x + r + 3, y], [Math.min(a, b) - 4 * z, y]], alpha(C.ink, 0.45), 1.3, { dash: [3, 4] }); if (Math.abs(a - b) > 5 * z) line(g, [[a, y], [b, y]], c, 6 * z); disc(g, a, y, 4.5 * z, C.ctrl, C.ink, 1.3); disc(g, b, y, 5.5 * z, C.accent, C.ink, 1.5); if (Math.abs(a - b) > 12 * z) T(b < a ? "أبرد" : "أدفأ", b, y, { at: b < a ? "bl" : "tr", d: 9 * z, c, w: 700 }); if (p < 0.3 && hv > 0.28) T("الفقاعة", X(P(0.12)), Y(0.1), { at: "l", d: 9 * z, c: C.accent, w: 700, mw: cw * 0.6 }); }
  },
};
