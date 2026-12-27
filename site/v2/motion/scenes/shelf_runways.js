// P216: the rows of a takeoff table are shelves on a mountain side, one runway on each. The same airplane starts on all of them at once and leaves the ground later on the higher ones. A field between two
// shelves: a straight line between the two ends gives its length, or the shelf above is taken whole. A hotter column makes every shelf longer; then the second number runs on to the obstacle.
// The lengths have the proportions of the printed example table (PHAK Figure 11-24, 2,400 lb, S.L. to 4,000 ft, 20 and 30 degrees C); no number is drawn.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, side, ground, line, arrow, poly, box, tree, sky, disc, run } from "../draw.js";
const R20 = [925, 1015, 1115, 1230, 1355], R30 = [995, 1090, 1200, 1325, 1465], A = 2, B = 3, MID = (R20[A] + R20[B]) / 2, TOT = 2480;
export default {
  id: "shelf_runways", kind: "diagram", dur: 22,
  labels: { "الارتفاع الضغطي": "Pressure altitude", "الدرج على الأرض": "Ground roll", "الصف الأعلى": "Higher row", "الصف الأدنى": "Lower row", "مطارك": "Your field", "هامش": "Margin", "عمود أحر": "Hotter column", "المسافة الكلية": "Total distance", "العائق": "Obstacle" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), x0 = W - 34 * z, y0 = H - 30 * z, dy = (H - 74 * z) / 4, Y = (r) => y0 - r * dy, len = Math.min(dy * 1.02, 54 * z), out = seg(p, 0.76, 0.82), hot = seg(p, 0.58, 0.66), K = lerp((x0 - 50 * z) / 1465, (x0 - 44 * z) / TOT, out), X = (d) => x0 - d * K, roll = (r) => lerp(R20[r], R30[r], hot), mid = seg(p, 0.25, 0.3), up = seg(p, 0.46, 0.52), yr = lerp((A + B) / 2, B, up);
    sky(g, 0, 0, W, H, C, { top: 0.06, low: 0.16 });
    // the mountain: its side goes up behind the start of the runways; a warm glow when the day is hot
    const rock = [[W, 0], [W, H], [0, H], [0, Y(0) + 5 * z]]; for (let r = 0; r < 5; r++) { const x = x0 + (r * 9 - 44) * z; rock.push([x, Y(r) + 5 * z], [x + 5 * z, r < 4 ? Y(r + 1) + 5 * z : 0]); } poly(g, rock, mix(C.bg, C.hyd, 0.3), mix(C.bg, C.hyd, 0.5), 1.2); if (hot > 0) { g.fillStyle = alpha(C.caution, 0.09 * hot); g.fillRect(0, 0, W, H); }
    for (let r = 0; r < 5; r++) {
      const d = roll(r), sel = r === A || r === B, a = p < 0.25 ? 1 : p < 0.56 ? (sel ? 1 : 1 - 0.68 * mid) : out > 0 ? (r === B ? 1 : 1 - 0.75 * out) : lerp(sel ? 1 : 0.32, 1, seg(p, 0.56, 0.6)), t = segLin(p, 0.03, 0.12 + 0.017 * r), s = d * t * t, y = Y(r);
      g.globalAlpha = a; run(g, 6 * z, y, W - 6 * z, C, 5 * z); line(g, [[x0, y + 8.5 * z], [X(p < 0.25 ? s : d), y + 8.5 * z]], C.ctrl, 5 * z, { cap: "butt" });
      if (p > 0.24 || t >= 1) line(g, [[X(d), y + 12 * z], [X(d), y - 5 * z]], C.ctrl, 2); const go = hot * (1 - out); if (out < 0.02 || r !== B) side(g, X(p < 0.25 ? s : d), y - ground(len), len, 7 * seg(t, 0.9, 1), C, { prop: true }); if (go > 0.02) { g.globalAlpha = a * go; line(g, [[X(R20[r]), y + 8.5 * z], [X(d), y + 8.5 * z]], C.caution, 5 * z, { cap: "butt" }); line(g, [[X(R20[r]), y + 14 * z], [X(R20[r]), y - 9 * z]], C.ink, 1.8 * z, { dash: [3, 3] }); } g.globalAlpha = 1;
    }
    // between two rows: the straight line between the two ends, and the length read at the field's own height
    const bt = mid * (1 - seg(p, 0.56, 0.6)); if (bt > 0.01) { g.globalAlpha = bt; const y = lerp(y0, y0 - 4 * dy, yr / 4), d = lerp(MID, R20[B], up); line(g, [[X(R20[A]), Y(A) - 2], [X(R20[B]), Y(B) - 2]], C.accent, 2, { dash: [5, 4] }); line(g, [[W - 8 * z, y], [lerp(W - 8 * z, X(d), seg(p, 0.29, 0.35)), y]], C.accent, 3 * z);
      if (p > 0.34) { disc(g, X(d), y, 5 * z, C.accent, C.bg, 2); } if (up > 0.5) { line(g, [[X(MID), y + 8.5 * z], [X(R20[B]), y + 8.5 * z]], C.hyd, 7 * z, { cap: "butt" }); line(g, [[X(MID), (Y(A) + Y(B)) / 2], [X(MID), y + 12 * z]], alpha(C.accent, 0.7), 1.5, { dash: [3, 3] }); } g.globalAlpha = 1; }
    // the second number: on from the end of the roll until the airplane is over the obstacle
    if (out > 0.02) { g.globalAlpha = out; const y = Y(B), ob = Math.min(dy * 0.72, 34 * z), e = X(TOT), a = X(R30[B]), u = segLin(p, 0.83, 0.93), x = lerp(a, e, u), h = (ob + 0.42 * len) * u ** 1.25, w = seg(p, 0.83, 0.93); line(g, [[x0, y + 15.5 * z], [lerp(x0, e, w), y + 15.5 * z]], C.accent, 5 * z, { cap: "butt" }); tree(g, e, y + 2, ob, C); line(g, [[a, y - ground(len)], [x, y - ground(len) - h]], alpha(C.muted, 0.8), 1.5, { dash: [4, 4] }); side(g, x, y - ground(len) - h, len, 8, C, { prop: true }); g.globalAlpha = 1; }
    const nm = p < 0.25 ? 0 : p < 0.56 ? 1 : p < 0.76 ? 2 : 3;
    if (nm === 0) { arrow(g, 12 * z, y0 - 6, 12 * z, Y(4) - 4, C.muted, 2, 8); T("الارتفاع الضغطي", 18 * z, 14 * z, { at: "r", d: 0, c: C.muted }); if (p > 0.13) T("الدرج على الأرض", (x0 + X(R20[0])) / 2, y0 - 14 * z, { at: "c", d: 0, c: C.ctrl }); }
    if (nm === 1) { const xm = lerp(X(R20[A]), x0, 0.62); T("الصف الأعلى", xm, Y(B) - 14 * z, { at: "c", c: up > 0.5 ? C.accent : C.ctrl }); T("الصف الأدنى", xm, Y(A) + 21 * z, { at: "c", c: C.ctrl }); if (p > 0.33 && up < 0.05) T("مطارك", X(MID), (Y(A) + Y(B)) / 2, { at: "l", d: 12, c: C.accent, w: 700 }); if (up > 0.9) T("هامش", X((MID + R20[B]) / 2), Y(B) + 13 * z, { at: "b", d: 1, c: C.hyd, w: 700 }); }
    if (nm === 2 && hot > 0.1) T("عمود أحر", 12 * z, 15 * z, { at: "r", d: 0, c: C.caution, w: 700 });
    if (nm === 3 && p > 0.82) { T("الدرج على الأرض", x0 - 20 * z, Y(B) + 20 * z, { at: "b", d: 0, c: C.ctrl }); if (p > 0.92) { T("المسافة الكلية", X(TOT) + 34 * z, Y(B) + 20 * z, { at: "b", d: 0, c: C.accent, w: 700 }); T("العائق", X(TOT) + 8 * z, Y(B) - 14 * z, { at: "r", d: 8 }); } }
  },
};
