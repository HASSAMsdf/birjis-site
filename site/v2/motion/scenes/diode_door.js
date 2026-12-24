// E136: the essential bus of a G1000 aircraft, fed by each main bus through a diode. The diodes are drawn open: P side above, N side below, the empty barrier between them; conventional current runs from P to N.
// Bus 1 dies: its barrier widens and shuts, bus 2 carries on. Then the diode is replaced by a plain wire to show what it was holding back: current runs up into the dead bus and its loads, and the screens go dim.
import { cl, seg, lerp, alpha, mix, z1, tags, line, arrow, poly, disc, box, dial, label, path, cog } from "../draw.js";
const v1 = (p) => 1 - seg(p, 0.27, 0.32), wire = (p) => seg(p, 0.535, 0.57) - seg(p, 0.79, 0.83);
export default {
  id: "diode_door", kind: "flow", dur: 23,
  labels: { "الناقل الأول": "First bus", "الناقل الثاني": "Second bus", "الناقل الأساسي": "Essential bus", "الحاجز ضيق": "Narrow barrier", "الحاجز اتسع": "Wide barrier", "بلا كهرباء": "Dead", "سلك بدل الثنائي": "Wire instead of diode", "تيار راجع": "Backflow", "ثنائي": "Diode" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), cu = "#B8652A", a = v1(p), w = cl(wire(p), 0, 1), x1 = W * 0.27, x2 = W * 0.73, yb = H * 0.175, hb = 13 * z, yd = H * 0.3, dh = H * 0.27, dw = Math.min(62 * z, W * 0.16), ye = H * 0.665, bw = W * 0.2, k = p * 1500 * z, bright = 1 - 0.78 * w;
    const run = (pts, i, c, wd = 5) => { if (i < 0.03) return; line(g, pts, alpha(c, 0.45 * i), wd * z); const u = path(pts), n = Math.max(2, Math.round(u.len / (17 * z))); for (let j = 0; j < n; j++) { const e = u.at((j / n + k / u.len) % 1); disc(g, e.x, e.y, 3.1 * z, alpha(c, i), alpha(C.bg, i), 0.8); } };
    // buses and wires
    for (const [x, v] of [[x1, a], [x2, 1]]) { line(g, [[x, yb], [x, ye]], cu, 3 * z); box(g, x - bw, yb - hb / 2, 2 * bw, hb, 3, mix(mix(C.panel, C.struct, 0.5), cu, v), v > 0.5 ? cu : C.muted, 1.5); }
    box(g, W * 0.13, ye - hb / 2, W * 0.74, hb, 3, mix(C.panel, cu, 0.4 + 0.6 * bright), cu, 1.5);
    // a load of the first bus: its way to the airframe
    const lx = x1 - bw + 9 * z, ly = yd + dh * 0.5; line(g, [[lx, yb], [lx, ly + 34 * z]], cu, 3 * z); disc(g, lx, ly, 14 * z, C.panel, C.muted, 1.5); g.save(); cog(g, lx, ly, 10 * z, p * 60 * a + 0.4 * Math.min(w * (p - 0.535) * 60, 20), 6, C, a > 0.5 || w > 0.5 ? C.accent : C.struct); g.restore(); for (let i = 0; i < 3; i++) line(g, [[lx - (9 - i * 3) * z, ly + (34 + i * 4) * z], [lx + (9 - i * 3) * z, ly + (34 + i * 4) * z]], C.ink, 2);
    run([[lx, yb], [lx, ly - 14 * z]], Math.max(a, w), w > 0.5 ? C.power : C.accent, 4);
    // the diodes, cut open
    const diode = (x, on, f) => { if (f < 0.02) return; g.save(); g.globalAlpha *= f; const gp = lerp(38, 7, on) * z, m = yd + dh / 2; box(g, x - dw / 2, yd, dw, dh, 6, C.panel, C.ink, 1.7); box(g, x - dw / 2 + 2, yd + 2, dw - 4, m - gp / 2 - yd - 2, 4, alpha(C.power, 0.4), null); box(g, x - dw / 2 + 2, m + gp / 2, dw - 4, yd + dh - 2 - m - gp / 2, 4, alpha(C.ctrl, 0.45), null);
      for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const u = (i % 4 - 1.5) * dw * 0.22 + (i > 3 ? dw * 0.08 : 0) - dw * 0.04, room = dh / 2 - gp / 2 - 9 * z, r = ((i * 0.37 + on * p * 9) % 1), Y = m + s * (gp / 2 + 5 * z + room * (1 - r)); s < 0 ? disc(g, x + u, Y, 3 * z, null, C.ink, 1.4) : line(g, [[x + u - 3 * z, Y], [x + u + 3 * z, Y]], C.ink, 2 * z); }
      label(g, "P", x - dw / 2 - 11 * z, yd + dh * 0.18, { s: 15 * z, w: 700, mono: true, c: C.power }); label(g, "N", x - dw / 2 - 11 * z, yd + dh * 0.82, { s: 15 * z, w: 700, mono: true, c: C.ctrl });
      const X = x + dw / 2 + 17 * z, c = on > 0.5 ? C.accent : C.muted, S = 9 * z; line(g, [[X, m - 20 * z], [X, m + 20 * z]], c, 2 * z); poly(g, [[X - S, m - S * 0.8], [X + S, m - S * 0.8], [X, m + S * 0.8]], c); line(g, [[X - S, m + S * 0.9], [X + S, m + S * 0.9]], c, 3.2 * z); g.restore(); };
    diode(x1, a, 1 - w); diode(x2, 1, 1); if (w > 0.02) line(g, [[x1, yd - 4 * z], [x1, yd + dh + 4 * z]], alpha(cu, w), 7 * z);
    run([[x1, yb + hb / 2], [x1, ye - hb / 2]], a, C.accent); run([[x2, yb + hb / 2], [x2, ye - hb / 2]], 1, C.accent, 5 + 3 * (1 - a) + 3 * w); run([[x1, ye - hb / 2], [x1, yb + hb / 2]], w, C.power, 7);
    if (w > 0.5) arrow(g, x1 + 21 * z, yd + dh * 0.86, x1 + 21 * z, yd + dh * 0.22, C.power, 5 * z, 13 * z);
    // what hangs on the essential bus: display and radio
    const sy = ye + 30 * z, sh = Math.min(56 * z, H - sy - 14 * z), rx = W * 0.62; for (const x of [W * 0.36, rx + 22 * z]) { line(g, [[x, ye + hb / 2], [x, sy]], cu, 3 * z); run([[x, ye + hb / 2], [x, sy]], bright, C.accent, 4); }
    { const x = W * 0.36 - 44 * z, ww = 88 * z; box(g, x, sy, ww, sh, 5, C.panel, C.ink, 1.6); box(g, x + 5 * z, sy + 5 * z, ww - 10 * z, (sh - 10 * z) / 2, 2, alpha(C.ctrl, 0.75 * bright), null); box(g, x + 5 * z, sy + sh / 2, ww - 10 * z, (sh - 10 * z) / 2, 2, alpha(cu, 0.75 * bright), null); line(g, [[x + ww * 0.3, sy + sh / 2], [x + ww * 0.43, sy + sh / 2], [x + ww * 0.5, sy + sh * 0.62], [x + ww * 0.57, sy + sh / 2], [x + ww * 0.7, sy + sh / 2]], alpha(C.accent, bright), 3 * z); }
    { const x = rx - 22 * z, ww = 88 * z, h = Math.min(sh, 34 * z); box(g, x, sy, ww, h, 5, C.panel, C.ink, 1.6); box(g, x + 22 * z, sy + 7 * z, ww - 44 * z, h - 14 * z, 2, alpha(C.sys, 0.7 * bright), null); for (const d of [11 * z, ww - 11 * z]) disc(g, x + d, sy + h / 2, 6 * z, C.struct, C.ink, 1.2); }
    // voltmeters
    const r = 19 * z, gy = yb - hb / 2 - r - 3 * z; for (const [x, v] of [[x1 - bw + r, Math.max(a, 0.36 * w)], [x2 + bw - r, 1 - 0.3 * w]]) { dial(g, x, gy, r, 0.04 + 0.7 * v, C, { c: C.sys }); T.keep([x - r, gy - r, 2 * r, 2 * r]); }
    for (const x of [x1, x2]) T.keep([x - dw / 2 - 20 * z, yd, dw + 50 * z, dh]); const t1 = x1 + r * 0.9, t2 = x2 - r * 0.9, ty = yb - hb / 2;
    T("الناقل الثاني", t2, ty, { at: "t", d: 6, c: cu }); a > 0.5 ? T("الناقل الأول", t1, ty, { at: "t", d: 6, c: cu }) : T("بلا كهرباء", t1, ty, { at: "t", d: 6, c: C.muted });
    if (p < 0.51) T("الناقل الأساسي", W / 2, ye - hb / 2, { at: "t", d: 5, c: cu }); if (p < 0.26) T("ثنائي", x2, yd + dh, { at: "r", d: 12 }); else if (p < 0.52 && a < 0.5) T("الحاجز اتسع", x1 + 4 * z, yd, { at: "tT", d: 3 }); if (w > 0.6) { T("تيار راجع", x1 + 33 * z, yd + dh * 0.52, { at: "r", d: 2, c: C.power }); T("سلك بدل الثنائي", x1 + 12 * z, yd + dh + 4 * z, { at: "bB", d: 6 }); } if (p > 0.84) T("الحاجز اتسع", x1 + 4 * z, yd, { at: "tT", d: 3 });
  },
};
