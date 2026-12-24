// E143: a flat-engine cylinder lying on its side. The space above the piston at the bottom of the stroke is cut into seven equal parts: the piston sweeps six (displacement) and all seven end up in the seventh (7 to 1: the handbook's example, PP p. 1-29).
// Then the four swept volumes of the engine side by side, and the same stroke with twice the clearance: 8 parts into 2, a lower ratio.
import { cl, seg, lerp, alpha, mix, split, tags, line, arrow, disc, box, label, fade } from "../draw.js";
const S = [0, 0.17, 0.34, 0.52, 0.71], q = (a) => a * a * (3 - 2 * a);
export default {
  id: "seven_into_one", kind: "diagram", dur: 24,
  labels: { "الرأس": "Head", "المكبس": "Piston", "الحجم الممسوح": "Swept volume", "حجم الخلوص": "Clearance volume", "سعة المحرك": "Engine displacement", "خلوص أكبر": "Larger clearance", "الشوط نفسه": "Same stroke" },
  facts: ["engine.displacement"],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, gx = 10, cells = wide ? [[gx, 0, W / 2 - 1.5 * gx, H], [W / 2 + gx / 2, 0, W / 2 - 1.5 * gx, H]] : [[gx, 0, W - 2 * gx, H / 2], [gx, H / 2, W - 2 * gx, H / 2]], T = tags(g, W, H, C, env), i = S.filter((s) => p >= s).length - 1;
    const u = Math.min(cells[0][2] / 11.2, (cells[0][3] - 52) / 5.3), wall = mix(C.panel, C.struct, 0.55), kD = 0.36 * u;
    // where the piston is: 6 = bottom of the stroke, 0 = top (in parts)
    const s1 = i === 0 ? lerp(2.4, 6, q(cl(p / 0.1, 0, 1))) : i === 1 ? lerp(6, 0, q(cl((p - 0.18) / 0.12, 0, 1))) : i === 2 ? (p < 0.44 ? lerp(6, 0, q(cl((p - 0.36) / 0.08, 0, 1))) : 0) : i === 3 ? lerp(0, 6, q(cl((p - 0.53) / 0.06, 0, 1))) : lerp(6, 0, q(cl((p - 0.79) / 0.13, 0, 1)));
    // one cylinder: head at the right, crank side at the left; v = clearance in parts; n = parts of charge
    const cyl = ([bx, by, bw, bh], v, s, o = {}) => { const total = 6 + v, xh = bx + (bw + (v + 9.6 - 1.3) * u) / 2 - 0.2 * u, y = by + bh / 2 + (o.dy || 0), h = 2.05 * u, x0 = xh - total * u, face = xh - (v + s) * u, room = v + s;
      box(g, face, y - h, xh - face, 2 * h, 1, mix(C.bg, C.ctrl, 0.2 + 0.6 * cl(1 - (room - v) / 6, 0, 1)));
      if (o.sweep) box(g, x0, y - h, (6 - s) * u, 2 * h, 1, alpha(C.accent, 0.34)); if (o.fill) box(g, face, y - h, s * u, 2 * h, 1, alpha(C.accent, 0.75));
      if (o.gas) { for (let k = 1; k < total; k++) { const x = face + ((xh - face) * k) / total; line(g, [[x, y - h], [x, y + h]], alpha(C.ink, 0.4), 1); } for (let k = 0; k < total; k++) for (let j = 0; j < 4; j++) disc(g, face + ((xh - face) * (k + 0.3 + 0.4 * ((j * 2 + k) % 3) / 2)) / total, y + (j - 1.5) * h * 0.48 + ((k * 5) % 3 - 1) * h * 0.07, Math.max(1.7, 0.1 * u), C.ink); }
      for (const m of [-1, 1]) { box(g, x0 - 1.3 * u, m < 0 ? y - h - kD : y + h, total * u + 1.3 * u, kD, 1, wall, C.muted, 1); for (let k = 0; k < 9; k++) line(g, [[x0 + k * 0.7 * u, y + m * (h + kD)], [x0 + k * 0.7 * u, y + m * (h + kD + 0.18 * u)]], wall, 2.4); }
      box(g, xh, y - h - kD, 0.75 * u, 2 * (h + kD), 0.2 * u, wall, C.muted, 1.2); for (const m of [-1, 1]) line(g, [[xh - 0.03 * u, y + m * 0.3 * h], [xh - 0.03 * u, y + m * 0.82 * h]], mix(C.panel, C.ink, 0.55), 3.5);
      box(g, face - 1.35 * u, y - h + 1.5, 1.35 * u, 2 * h - 3, 2, mix(C.panel, C.ink, 0.42), C.ink, 1.3); for (const j of [0.25, 0.5]) line(g, [[face - j * u, y - h + 2], [face - j * u, y + h - 2]], C.bg, 1.6); line(g, [[face - 0.8 * u, y], [Math.max(bx - 6, face - 3.4 * u), y]], mix(C.panel, C.ink, 0.62), 0.42 * u); disc(g, face - 0.8 * u, y, 0.24 * u, C.bg, C.ink, 1.3);
      T.keep([x0, y - h, total * u, 2 * h]); return { xh, y, h, x0, face, top: y - h - kD - 0.25 * u, bot: y + h + kD + 0.25 * u }; };
    const nums = (c, n, a, col) => { for (let k = 0; k < n; k++) label(g, k + 1, c.xh - (k + 0.5) * u, c.top - 9, { s: Math.max(12, 0.5 * u), w: 700, mono: true, c: col(k) }); T.keep([c.x0, c.top - 20, n * u, 22]); };
    const ratio = (c, a, b, col) => { const y = c.top - 11; label(g, `${a} : ${b}`, c.xh - u * 2.2, y, { s: Math.max(17, 0.72 * u), w: 700, mono: true, c: col }); T.keep([c.xh - 4 * u, y - 14, 3.6 * u, 28]); };
    const span = (x1, x2, y, col) => { arrow(g, (x1 + x2) / 2, y, x1, y, col, 2.4, 8); arrow(g, (x1 + x2) / 2, y, x2, y, col, 2.4, 8); };
    const one = i < 3 && !wide ? [gx, 0, W - 2 * gx, H * 0.62] : cells[0], c = cyl(one, 1, s1, { gas: i !== 3 && i !== 1, sweep: i === 1, fill: i === 3, dy: i > 2 ? 1 : wide ? -15 : 6 });
    if (i < 2) nums(c, 7, 1, (k) => (i === 1 ? (k === 0 ? C.hyd : C.accent) : C.ink)); if (i === 0) { T("الرأس", c.xh + 0.4 * u, c.bot, { at: "b", d: 2, c: C.muted }); if (p > 0.1) T("المكبس", c.face - 0.7 * u, c.bot, { at: "b", d: 2, c: C.muted }); }
    if (i === 1 && p > 0.29) { span(c.x0, c.xh - u, c.bot + 6, C.accent); T("الحجم الممسوح", (c.x0 + c.xh - u) / 2 - 0.4 * u, c.bot + 8, { at: "b", d: 5, c: C.accent }); line(g, [[c.xh - u / 2, c.bot], [c.xh - u / 2, c.bot + 32]], C.hyd, 1.6); T("حجم الخلوص", c.xh - u / 2, c.bot + 32, { at: "b", d: 1, c: C.hyd }); }
    if (i === 2 && p > 0.44) { ratio(c, 7, 1, C.accent); T("حجم الخلوص", c.xh - u / 2, c.bot, { at: "b", d: 2, c: C.hyd }); }
    // the stack of seven before and after, under (or beside) the cylinder
    if (i < 3) { const B = wide ? cells[1] : [gx, H * 0.62, W - 2 * gx, H * 0.38], bu = Math.min(B[2] / 9.4, (B[3] - 40) / (wide ? 4.4 : 2.6)), bh = bu * (wide ? 3 : 1.9), y = B[1] + (B[3] - bh) / 2 + (wide ? 6 : 8), x = B[0] + (B[2] - 7 * bu) / 2, k = i === 0 ? 0 : i === 1 ? q(cl((p - 0.18) / 0.12, 0, 1)) : q(cl((p - 0.36) / 0.08, 0, 1));
      for (let j = 0; j < 7; j++) { const sw = i === 1 && j < 6 && j < k * 6 - 0.02, w = i === 2 ? lerp(bu, bu / 7, k) : bu, xx = i === 2 ? x + 7 * bu - (7 - j) * w : x + j * bu; box(g, xx, y, Math.max(1, w - 1.5), bh, 1, i === 2 ? mix(C.bg, C.ctrl, 0.35 + 0.5 * k) : j === 6 && i === 1 ? alpha(C.hyd, 0.75) : sw ? alpha(C.accent, 0.75) : mix(C.bg, C.ctrl, 0.38), i === 2 && k > 0.5 ? null : C.muted, 1); if (i < 2) label(g, 7 - j, xx + w / 2, y + bh / 2, { s: Math.max(13, bu * 0.5), w: 700, mono: true, c: (j === 6 && i === 1) || sw ? C.bg : C.ink }); }
      if (i === 2) box(g, x, y, 7 * bu, bh, 2, null, C.muted, 1.4); }
    // four swept volumes: the engine from above
    if (i === 3) { const B = cells[1], bu = Math.min(B[2] / 9.2, (B[3] - 52) / 5.2), cx = B[0] + B[2] / 2, cy = B[1] + (B[3] - 30) / 2 + 2; box(g, cx - 0.85 * bu, cy - 2.6 * bu, 1.7 * bu, 5.2 * bu, 0.3 * bu, C.panel, C.muted, 1.4);
      for (let k = 0; k < 4; k++) { const a = q(seg(p, 0.565 + k * 0.022, 0.585 + k * 0.022)), sd = k % 2 ? -1 : 1, yy = cy + (k < 2 ? -1.45 : 1.05) * bu + (k % 2 ? 0.4 : 0) * bu, w = 3 * bu, x = sd > 0 ? cx + 0.95 * bu : cx - 0.95 * bu - w; box(g, x, yy - 1.02 * bu, w, 2.04 * bu, 2, mix(C.bg, C.panel, 0.7), C.muted, 1.2); if (a > 0) box(g, sd > 0 ? x : x + w * (1 - a), yy - 1.02 * bu, w * a, 2.04 * bu, 2, alpha(C.accent, 0.75)); label(g, k + 1, x + w / 2, yy, { s: Math.max(14, 0.7 * bu), w: 700, mono: true, c: a > 0.5 ? C.bg : C.ink }); }
      T.keep([cx - 4 * bu, cy - 2.6 * bu, 8 * bu, 5.4 * bu]); if (p > 0.6) { span(c.x0, c.xh - u, c.bot + 5, C.accent); const y = cy + 2.75 * bu + 13; label(g, `${env.t("سعة المحرك")}: ${env.fact("engine.displacement")}`, cx, y, { s: T.fs + 2, w: 700, c: C.accent, mw: B[2] }); } }
    // the same stroke with twice the clearance
    if (i === 4) { const d = cyl(cells[1], 2, s1, { gas: true, dy: 1 }); if (p > 0.92) { ratio(c, 7, 1, C.accent); ratio(d, "8 : 2 = 4", 1, C.hyd); } else { nums(c, 7, 1, (k) => (k ? C.ink : C.hyd)); nums(d, 8, 1, (k) => (k > 1 ? C.ink : C.hyd)); } T("خلوص أكبر", d.xh - u, d.bot, { at: "b", d: 2, c: C.hyd }); if (wide || p < 2) { T("الشوط نفسه", c.xh - 4 * u, c.bot, { at: "b", d: 2, c: C.muted }); } }
  },
};
