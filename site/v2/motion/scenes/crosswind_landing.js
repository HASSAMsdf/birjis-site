// P078: wind from the left. The approach in a crab, then wing-low with the nose on the runway's line, the upwind wheel touches first, then the other, then the aileron goes fully into the wind.
import { seg, alpha, split, z1, tags, rear, top, runTop, run, wind, arrow, line, land, D2R } from "../draw.js";
export default {
  id: "crosswind_landing", kind: "flight", dur: 20,
  labels: { "الريح": "Wind", "زاوية التصحيح": "Crab angle", "محور المدرج": "Runway line", "العجلة من جهة الريح": "Upwind wheel", "الجناح المنخفض": "Wing low", "الجنيح نحو الريح": "Aileron into the wind" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.52), z = z1(W, H), T = tags(g, W, H, C, env), wide = B[0] > 0, low = seg(p, 0.3, 0.44) - seg(p, 0.66, 0.76), crab = 16 * (1 - seg(p, 0.3, 0.44)), w = [A[0], A[1], A[2], A[3]];
    // from above: the runway stands still, the aircraft goes up the picture along its line; the nose is turned into the wind while it is in a crab
    land(g, A[0], A[1], A[2], A[3], C); const cx = A[0] + A[2] * 0.52, rw = 40 * z; runTop(g, cx, A[1] + A[3] * 0.3, A[3] * 0.86, rw, 0, C, { bars: true }); line(g, [[cx, A[1] + A[3] * 0.74], [cx, A[1] + A[3]]], C.ink, 1.3, { dash: [5, 6] });
    wind(g, w, 0, p * 900 * z, alpha(C.sys, 0.5), { n: 14, len: 20 }); const ay = A[1] + A[3] * (0.8 - 0.62 * seg(p, 0, 0.98) ** 0.9), len = 58 * z; top(g, cx, ay, len, -crab, C);
    if (p < 0.4) { const a = -crab * D2R; line(g, [[cx, ay], [cx + Math.sin(a) * len, ay - Math.cos(a) * len]], C.accent, 2, { dash: [4, 4] }); line(g, [[cx, ay], [cx, ay - len]], C.ink, 2, { dash: [4, 4] }); T("زاوية التصحيح", cx - len * 0.55, ay - len * 0.9, { at: "lt", d: 4, c: C.accent }); }
    T("الريح", A[0] + 34 * z, A[1] + 26 * z, { at: "b", c: C.sys }); arrow(g, A[0] + 12, A[1] + 22 * z, A[0] + 58 * z, A[1] + 22 * z, C.sys, 3.4, 11); T("محور المدرج", cx + rw / 2, A[1] + A[3] * 0.2, { at: "r", d: 8, c: C.muted });
    // from behind: the bank into the wind, the wheels and the runway under them
    g.save(); g.beginPath(); g.rect(B[0], B[1], B[2], B[3]); g.clip(); g.fillStyle = C.bg; g.fillRect(...B); line(g, wide ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 1.5);
    const gy = B[1] + B[3] * 0.84, span = Math.min(B[2] * 0.7, B[3] * 1.5), u = span / 11, bank = -7 * low, ail = -(0.45 * low + 0.12 * (1 - low) * seg(p, 0.3, 0.4)) * (1 - seg(p, 0.76, 0.9)) - seg(p, 0.76, 0.92), down = seg(p, 0.42, 0.56), b = bank * D2R;
    const wheel = (s) => [s * 1.36 * u * Math.cos(b) - 1.96 * u * Math.sin(b), s * 1.36 * u * Math.sin(b) + 1.96 * u * Math.cos(b)], x = B[0] + B[2] * 0.5, y = gy - wheel(-1)[1] - (1 - down) * B[3] * 0.2; run(g, B[0], gy, B[2], C, B[3] * 0.16);
    wind(g, [B[0], B[1], B[2], gy - B[1]], 0, p * 900 * z, alpha(C.sys, 0.32), { n: 10, len: 18 }); rear(g, x, y, span, bank, C, { ail, rud: 0.7 * low, hi: { ail: C.accent, rud: C.ctrl } }); g.restore(); T.keep([x - span * 0.2, y - span * 0.05, span * 0.4, span * 0.25]);
    if (low > 0.6 && p < 0.56) T("الجناح المنخفض", x - span * 0.42, y + span * 0.05, { at: "bT", d: 6, c: C.accent });
    if (p > 0.56 && p < 0.7) { const q = wheel(-1); T("العجلة من جهة الريح", x + q[0] - 6, y + q[1] - 4, { at: "lb", d: 8, c: C.accent }); }
    if (p > 0.8) T("الجنيح نحو الريح", x - span * 0.4, y - span * 0.05, { at: "tT", d: 6, c: C.accent });
  },
};
