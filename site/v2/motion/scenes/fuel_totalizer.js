// P031: the fuel totalizer counts, it does not see. The gauges read the tanks; the totalizer takes what flowed to the engine from the number the pilot typed. After a refuel nobody told it about, the old error stays for the whole flight;
// set to the full quantity (or to the reduced fill) both go down together.
import { seg, segLin, lerp, alpha, mix, split, z1, tags, top, pipe, line, box, disc, poly, label, screen, hand } from "../draw.js";
const RED = 35 / 53;   // the reduced fill as a share of the full one: only the length of a bar, the numbers come from the facts
const real = (p) => (p < 0.2 ? lerp(0.62, 0.4, segLin(p, 0.02, 0.15)) : p < 0.56 ? lerp(lerp(0.4, 1, seg(p, 0.21, 0.31)), 0.72, segLin(p, 0.37, 0.52)) : p < 0.84 ? lerp(lerp(0.72, 1, seg(p, 0.57, 0.62)), 0.48, segLin(p, 0.73, 0.82)) : lerp(0.48, RED, seg(p, 0.85, 0.9)));
const calc = (p) => (p < 0.6 ? lerp(lerp(0.62, 0.4, segLin(p, 0.02, 0.15)), 0.12, segLin(p, 0.37, 0.52)) : p < 0.84 ? lerp(lerp(0.12, 1, seg(p, 0.65, 0.68)), 0.48, segLin(p, 0.73, 0.82)) : lerp(0.48, RED, seg(p, 0.93, 0.96)));
const burn = (p) => (p < 0.17 ? 1 : 0) + (p > 0.35 && p < 0.54 ? 1 : 0) + (p > 0.715 && p < 0.835 ? 1 : 0), fill = (p) => (p > 0.2 && p < 0.315) || (p > 0.565 && p < 0.625) || (p > 0.845 && p < 0.905);
export default {
  id: "fuel_totalizer", kind: "flow", dur: 24,
  labels: { "حساس التدفق": "Flow sensor", "الخزان الأيسر": "Left tank", "الخزان الأيمن": "Right tank", "مؤشرا الخزانين": "Tank gauges", "مجمّع الوقود": "Fuel totalizer", "الفرق": "Difference", "تعبئة": "Refueling", "المحرك": "Engine" },
  facts: ["fuel.totalizer_preset_full", "fuel.totalizer_preset_reduced"],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.56), z = z1(W, H), T = tags(g, W, H, C, env), wide = B[0] > 0, r = real(p), c = calc(p), run = burn(p), k = p * 900 * z;
    // the aircraft from above, nose up: a tank in each wing, one line to the engine through the flow sensor
    const len = Math.min(A[2] * 0.7, A[3] * 0.95), x = A[0] + A[2] * (wide ? 0.5 : 0.49), y = A[1] + A[3] / 2 - len * 0.18; top(g, x, y, len, 0, C, { ghost: true });
    const tw = len * 0.28, th = len * 0.2, ty = y - th * 0.55, tx = [x - len * 0.1 - tw, x + len * 0.1], ey = y - len * 0.285, sy = y - len * 0.185, jy = ty + th + 8 * z, fr = 9 * z;
    if (run) { g.beginPath(); g.ellipse(x, y - len * 0.325, len * 0.13, len * 0.012, 0, 0, 7); g.fillStyle = alpha(C.ink, 0.4); g.fill(); }
    tx.forEach((X, i) => { const mx = X + tw / 2; pipe(g, [[mx, ty + th], [mx, jy], [x + (i ? 5 : -5) * z, jy], [x, jy - 6 * z]], C, C.fuel, 1, run ? k : 0, { w: 4 * z }); box(g, X, ty, tw, th, 6, mix(C.panel, C.bg, 0.3)); g.save(); g.beginPath(); g.rect(X + 2, ty + 2, tw - 4, th - 4); g.clip(); g.fillStyle = alpha(C.fuel, 0.6); g.fillRect(X, ty + th * (1 - r), tw, th); g.restore(); box(g, X, ty, tw, th, 6, null, C.fuel, 2); T.keep([X, ty, tw, th]);
      if (fill(p)) { const ox = i ? A[0] + A[2] - 4 : A[0] + 4; pipe(g, [[ox, ty - 20 * z], [mx, ty - 20 * z], [mx, ty + 3]], C, C.accent, 1, k * 1.4, { w: 5 * z }); if (!i) T("تعبئة", ox + 6, ty - 20 * z, { at: "tb", d: 5, c: C.accent }); } });
    pipe(g, [[x, jy - 4 * z], [x, ey]], C, C.fuel, 1, run ? k : 0, { w: 5 * z });
    // the display: two gauges fed by the tanks, one bar fed by the flow sensor alone
    const m = 16 * z, sx = B[0] + m, sw = B[2] - 2 * m, s0 = B[1] + (wide ? H * 0.12 : 8 * z), sh = B[3] - (wide ? H * 0.24 : 16 * z), wh = "#F4F6F8", fs = T.fs, L = [sx + 26 * z, sw - 38 * z], bh = Math.min(17 * z, sh * 0.11), row = (u) => s0 + sh * u, y0 = row(0.73);
    const wx = wide ? B[0] + 3 : W - 5 * z, wire = wide ? [[x + fr, sy], [wx, sy], [wx, y0], [sx - 6, y0]] : [[x + fr, sy], [wx, sy], [wx, y0], [sx + sw + 6, y0]]; if (!fill(p)) pipe(g, wire, C, C.sys, 1, run ? k * 0.7 : 0, { w: 2 * z, gap: 20 * z, r: 2.6 * z });
    const a = run ? p * 90 : 0; disc(g, x, sy, fr, C.panel, C.sys, 2.4); for (let i = 0; i < 3; i++) line(g, [[x, sy], [x + Math.cos(a + i * 2.09) * fr * 0.75, sy + Math.sin(a + i * 2.09) * fr * 0.75]], C.sys, 2);
    if (!fill(p)) T("حساس التدفق", x - fr, sy, { at: "l", d: 8, c: C.sys }); if (!fill(p)) T("المحرك", x + 14 * z, ey + 7 * z, { at: "r", d: 6, c: C.muted }); if (p < 0.18) { T("الخزان الأيسر", tx[0] + tw / 2, jy, { at: "b", d: 6, c: C.fuel }); T("الخزان الأيمن", tx[1] + tw / 2, jy, { at: "b", d: 6, c: C.fuel }); }
    screen(g, sx, s0, sw, sh, C); const ink = { bg: "#000000", c: wh }, nm = (t, u, o) => label(g, env.t(t), sx + sw / 2, row(u), { s: fs, w: 700, ...ink, ...o });
    nm("مؤشرا الخزانين", 0.1, { c: C.fuel }); [0.24, 0.39].forEach((u, i) => { label(g, i ? "R" : "L", L[0] - 11 * z, row(u), { s: fs, w: 700, mono: true, c: wh }); line(g, [[L[0], row(u) + bh * 0.4], [L[0] + L[1], row(u) + bh * 0.4]], C.hyd, 3); const X = L[0] + L[1] * r; for (const e of [0, L[1]]) line(g, [[L[0] + e, row(u) + bh * 0.4], [L[0] + e, row(u) - bh * 0.3]], wh, 1.5); poly(g, [[X, row(u) + bh * 0.3], [X - 7 * z, row(u) - bh * 0.5], [X + 7 * z, row(u) - bh * 0.5]], wh); });
    line(g, [[sx + 8, row(0.49)], [sx + sw - 8, row(0.49)]], "#3A4046", 1.2); nm("مجمّع الوقود", 0.58, { c: C.sys }); box(g, L[0], y0 - bh / 2, L[1], bh, 4, "#15191D", "#7B858F", 1.3); g.fillStyle = C.sys; g.fillRect(L[0] + 2, y0 - bh / 2 + 2, (L[1] - 4) * c, bh - 4);
    if (p > 0.24 && p < 0.64 && r - c > 0.02) { const a0 = L[0] + L[1] * c, a1 = L[0] + L[1] * r, Y = y0 + bh * 0.95; g.fillStyle = alpha(C.accent, 0.35); g.fillRect(a0, y0 - bh / 2 + 2, a1 - a0 - 2, bh - 4); line(g, [[a1, y0 - bh * 0.7], [a1, y0 + bh * 0.7]], C.fuel, 3); line(g, [[a0 + 1, Y - 4], [a0 + 1, Y], [a1 - 1, Y], [a1 - 1, Y - 4]], C.accent, 2); label(g, env.t("الفرق"), (a0 + a1) / 2, row(0.91), { s: fs, w: 700, c: C.accent, bg: "#000000" }); }
    const set = p > 0.645 && p < 0.73 ? 0 : p > 0.925 ? 1 : -1; if (set >= 0) { label(g, env.fact(this.facts[set]), sx + sw / 2, row(0.91), { s: fs * 1.25, w: 700, mono: true, c: C.accent, bg: "#000000" }); if (p < 0.69 || (p > 0.915 && p < 0.97)) hand(g, L[0] + L[1] * c, y0, 26 * z, C); }
  },
};
