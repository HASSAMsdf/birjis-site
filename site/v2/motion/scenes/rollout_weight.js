// P198: the roll after touchdown, the runway itself as the axis. Under it a band as high as the weight of the airplane: the blue part hangs on the wing, the amber part stands on the wheels.
// Lift follows the square of the speed (0.92 v2 with the nose up, much less with the nose down). Then the same first metres again with early brakes: the nose drops and the wheels, still light where the brakes are pressed, slide. Shares are only drawn.
import { cl, seg, segLin, lerp, alpha, z1, tags, side, sideAt, line, arrow, sky, land, run, hills, poly, bar, label, cross, fade } from "../draw.js";
const kf = (p, k) => { let i = 0; while (i < k.length - 2 && p > k[i + 1][0]) i++; return lerp(k[i][1], k[i + 1][1], segLin(p, k[i][0], k[i + 1][0])); };
const S1 = 0.5, S2 = 0.62, S3 = 0.9, v2 = (s) => kf(s, [[0, 1], [S1, 0.47], [S2, 0.38], [S3, 0.05]]), wing = (s) => v2(s) * lerp(0.92, 0.34, seg(s, S1, S2));
const TIME = (() => { const t = [[0, 0]]; let q = 0; for (let s = 0; s < S3 - 1e-9; s += 0.02) { q += 0.02 / Math.sqrt(v2(s + 0.01)); t.push([q, s + 0.02]); } return t.map(([a, s]) => [0.05 + 0.63 * a / q, s]); })();
export default {
  id: "rollout_weight", kind: "flight", dur: 22,
  labels: { "على الجناح": "On the wing", "على العجلات": "On the wheels", "دفة الارتفاع": "Elevator", "العجلة الأمامية": "Nosewheel", "الفرامل تعمل": "Brakes work", "فرامل مبكرة": "Early brakes", "إطار ينزلق": "Tire slides", "وزن قليل": "Little weight", "السرعة": "Speed" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), bad = p > 0.71, u = seg(p, 0.71, 0.74), len = Math.min(W * 0.5, H * 0.62), gy = H * 0.55, r = len * 0.0266, X = (s) => W - len * 0.67 - s * (W - len * 1.02);
    const s = bad ? kf(p, [[0.71, 0], [0.76, 0.06], [0.93, 0.21], [1, 0.22]]) : p < 0.05 ? lerp(-0.07, 0, p / 0.05) : kf(p, TIME), br = bad ? seg(p, 0.76, 0.78) : seg(p, 0.47, 0.5), drop = bad ? seg(p, 0.77, 0.82) : 0, pit = bad ? lerp(6, -1.4, drop) : p < 0.05 ? 5.4 : lerp(6, 0, seg(s, S1, S2)), el = bad ? -20 : lerp(-20, -12, seg(s, S1, S2));
    sky(g, 0, 0, W, gy, C); hills(g, 0, gy + 2, W, H * 0.12, C, { k: 1 }); land(g, 0, gy, W, H - gy, C); run(g, 0, gy, W, C, 9 * z);
    // the band of the weight, drawn along the runway behind the airplane
    const y0 = gy + 30 * z, y1 = H - 12 * z, h = y1 - y0, Y = (w) => y0 + h * w, end = bad ? S3 : cl(s, 0, S3), n = 60, top = [], x0 = X(0), xe = X(end); for (let i = 0; i <= n; i++) { const q = end * i / n; top.push([X(q), Y(wing(q))]); }
    if (end > 0.004) fade(g, bad ? 1 - 0.62 * u : 1, () => { poly(g, [[x0, y0], ...top, [xe, y0]], alpha(C.ctrl, 0.5), C.ctrl, 1.6); poly(g, [[x0, y1], ...top, [xe, y1]], alpha(C.accent, 0.5), C.accent, 1.6); });
    g.strokeStyle = alpha(C.muted, 0.7); g.lineWidth = 1.3; g.setLineDash([4, 4]); g.strokeRect(X(S3), y0, x0 - X(S3), h); g.setLineDash([]);
    // the airplane on its main wheels
    const q = sideAt("main_wheel_tire", 0, 0, len, pit), x = X(s), up = p < 0.05 ? (1 - p / 0.05) * 5 * z : 0, y = gy - q[1] - r - up, mw = [x + q[0], gy - up], hi = { elevator: C.accent };
    const good = br > 0.3 && !bad; if (good) hi.main_wheel_tire = C.hyd; if (bad && br > 0.3) hi.main_wheel_tire = C.power; if (!bad && s > S1 && p < 0.52) hi.nose_wheel_tire = C.accent;
    // the marks on the runway: the touch, and the skid of a stopped wheel
    line(g, [[X(0) + q[0], gy + 3.5 * z], [X(0) + q[0] - 13 * z, gy + 3.5 * z]], C.ink, 4 * z, { cap: "butt" }); if (bad && s > 0.06) line(g, [[X(0.06) + q[0], gy + 3.5 * z], [mw[0], gy + 3.5 * z]], C.power, 5 * z, { cap: "butt" });
    side(g, x, y, len, pit, C, { prop: true, turn: { elevator: el, wing_flaps: 28 }, hi });
    // what the wing still carries, and what the wheels carry
    const w = wing(cl(s, 0, S3)) * (bad ? lerp(1, 0.55, drop) : 1), wx = x - len * 0.02, wy = y - len * 0.13; if (w > 0.03) arrow(g, wx, wy, wx, wy - H * 0.17 * w - 5, C.ctrl, 5 * z, 14 * z); // the bar: here and now; in the wrong run it stays where the brakes were pressed
    const sb = cl(s, 0, bad ? 0.06 : S3), xb = X(sb), cw = 1 - wing(sb);
    if (p > 0.05) { const a = Y(wing(sb)); line(g, [[xb, y0], [xb, a]], C.ctrl, 7 * z, { cap: "butt" }); line(g, [[xb, a], [xb, y1]], C.accent, 7 * z, { cap: "butt" }); line(g, [[xb + q[0], gy + 10 * z], [xb, y0 - 3]], alpha(C.muted, 0.8), 1.3, { dash: [3, 3] }); }
    if (bad && br > 0.5) fade(g, br, () => cross(g, W - 24 * z, 24 * z, 12 * z, C)); const bw = Math.min(110 * z, W * 0.3); label(g, env.t("السرعة"), 12 * z + bw / 2, 16 * z, { s: T.fs, w: 600, c: C.muted }); bar(g, 12 * z, 28 * z, bw, 11 * z, p < 0.05 ? 1 : Math.sqrt(v2(cl(s, 0, S3))), C, { c: C.sys }); T.keep([x - len * 0.36, y - len * 0.14, len, len * 0.28]);
    const e = sideAt("elevator", x, y, len, pit), nw = sideAt("nose_wheel_tire", x, y, len, pit); if (!bad) {
      if (p > 0.05 && p < 0.35) T("على الجناح", x, y0 + 16 * z, { at: "l", d: 9 * z, c: C.ctrl }); if (p > 0.35) T("على الجناح", lerp(x0, xe, 0.32), Y(wing(end * 0.32) * 0.5), { at: "c", c: C.ink, bg: null, w: 700, mw: (x0 - xe) * 0.9 }); if (p > 0.17 && p < 0.36) T("على العجلات", x, Y(1 - cw / 2), { at: "l", d: 9 * z, c: C.accent }); if (p > 0.38) T("على العجلات", lerp(x0, xe, s > S2 ? 0.68 : 0.56), Y(1 - (1 - wing(end * 0.7)) * 0.42), { at: "c", c: C.ink, bg: null, w: 700 });
      if (p > 0.1 && p < 0.33) T("دفة الارتفاع", e[0], e[1], { at: "tT", d: 17 * z, c: C.accent, lead: true }); if (s > S1 && p < 0.46) { line(g, [[nw[0], nw[1] - 7 * z], [nw[0], y - len * 0.3]], alpha(C.accent, 0.7), 1.3); T("العجلة الأمامية", nw[0], y - len * 0.3, { at: "t", d: 0, c: C.accent }); }; if (br > 0.5) T("الفرامل تعمل", mw[0], gy + 20 * z, { at: "r", d: 10 * z, c: C.hyd });
    } else { T("فرامل مبكرة", W * 0.5, 22 * z, { at: "c", c: C.power, w: 700 }); if (p > 0.82) { T("إطار ينزلق", mw[0], gy + 20 * z, { at: "l", d: 4 * z, c: C.power }); T("وزن قليل", xb, Y(1 - cw / 2), { at: "l", d: 9 * z, c: C.accent }); } }
  },
};
