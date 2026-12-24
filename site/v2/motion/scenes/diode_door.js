// E136: the essential bus of a G1000 aircraft, fed by each main bus through a diode. The diodes are drawn open: P side above, N side below, the empty barrier between them; conventional current runs from P to N.
// Bus 1 is shorted to the airframe: its feeder breaker opens, its barrier widens and shuts, bus 2 carries on. Then the diode is replaced by a plain wire to show what it was holding back: current runs up into the short and the voltage collapses.
import { cl, seg, lerp, alpha, mix, z1, tags, line, arrow, poly, disc, box, dial, label, path, cog, bolt } from "../draw.js";
const v1 = (p) => 1 - seg(p, 0.27, 0.32), wire = (p) => seg(p, 0.535, 0.57) - seg(p, 0.79, 0.83);
export default {
  id: "diode_door", kind: "flow", dur: 23,
  labels: { "الناقل الأول": "First bus", "الناقل الثاني": "Second bus", "الناقل الأساسي": "Essential bus", "الحاجز اتسع": "Wide barrier", "بلا كهرباء": "Dead", "قصر": "Short", "القاطع مفتوح": "Breaker open", "سلك بدل الثنائي": "Wire instead of diode", "تيار راجع": "Backflow", "لا رجوع": "No way back", "ثنائي": "Diode" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), cu = "#B8652A", a = v1(p), w = cl(wire(p), 0, 1), x1 = W * 0.27, x2 = W * 0.73, yb = H * 0.175, hb = 13 * z, yd = H * 0.3, dh = H * 0.27, dw = Math.min(62 * z, W * 0.16), ye = H * 0.665, bw = W * 0.2, k = p * 1500 * z, bright = 1 - 0.96 * w, sh1 = seg(p, 0.262, 0.28), lx = x1 - bw + 9 * z;
    const run = (pts, i, c, wd = 5) => { if (i < 0.03) return; line(g, pts, alpha(c, 0.45 * i), wd * z); const u = path(pts), n = Math.max(2, Math.round(u.len / (17 * z))); for (let j = 0; j < n; j++) { const e = u.at((j / n + k / u.len) % 1); disc(g, e.x, e.y, 3.1 * z, alpha(c, i), alpha(C.bg, i), 0.8); } };
    // buses and wires
    for (const [x, v] of [[x1, a], [x2, 1]]) { line(g, [[x, yb], [x, ye]], cu, 3 * z); box(g, x - bw, yb - hb / 2, 2 * bw, hb, 3, mix(mix(C.panel, C.struct, 0.5), cu, v), v > 0.5 ? cu : C.muted, 1.5); }
    box(g, W * 0.13, ye - hb / 2, W * 0.74, hb, 3, mix(C.panel, cu, 0.4 + 0.6 * bright), cu, 1.5);
    // a load of the first bus: its way to the airframe
    const ly = yd + dh * 0.5; line(g, [[lx, yb], [lx, ly + 34 * z]], cu, 3 * z); disc(g, lx, ly, 14 * z, C.panel, C.muted, 1.5); g.save(); cog(g, lx, ly, 10 * z, Math.min(p, 0.3) * 60, 6, C, a > 0.5 ? C.accent : C.struct); g.restore(); for (let i = 0; i < 3; i++) line(g, [[lx - (9 - i * 3) * z, ly + (34 + i * 4) * z], [lx + (9 - i * 3) * z, ly + (34 + i * 4) * z]], C.ink, 2);
    run([[lx, yb], [lx, ly - 14 * z]], a, C.accent, 4);
    // the short: the bare wire touches the airframe; and the two feeder breakers above, from the power box
    const q = yb + hb / 2 + 17 * z; if (sh1 > 0.02) { g.save(); g.globalAlpha *= sh1; for (let i = 0; i < 3; i++) line(g, [[lx - (17 + i * 4) * z, q + (6 - i * 2) * z], [lx - (17 + i * 4) * z, q - (6 - i * 2) * z]], C.ink, 2); line(g, [[lx, q], [lx - 17 * z, q]], cu, 3 * z); run([[lx, yb], [lx, q], [lx - 16 * z, q]], w, C.power, 6); bolt(g, lx + 8 * z, q - 9 * z, 19 * z, C.power); g.restore(); }
    const fy = yb - hb / 2, f1 = x1 + bw - 12 * z, f2 = x2 - bw + 12 * z, ft = 9 * z; line(g, [[f1, fy - 13 * z], [f1, ft], [f2, ft], [f2, fy - 13 * z]], cu, 3 * z); line(g, [[W / 2, 0], [W / 2, ft]], cu, 3 * z); for (const [x, o] of [[f1, 1 - a], [f2, 0]]) { line(g, [[x, fy], [x, fy - 5 * z]], cu, 3 * z); line(g, [[x, fy - 14 * z], [x + Math.sin(o * 0.9) * 10 * z, fy - 14 * z + Math.cos(o * 0.9) * 10 * z]], o > 0.5 ? C.power : C.ink, 3.4 * z); for (const y of [fy - 14 * z, fy - 4 * z]) disc(g, x, y, 2.6 * z, C.ink); }
    run([[W / 2, 0], [W / 2, ft], [f1, ft], [f1, fy - 13 * z]], a, C.accent, 4); run([[W / 2, 0], [W / 2, ft], [f2, ft], [f2, fy]], 1, C.accent, 4 + 3 * w);
    // the diodes, cut open
    const diode = (x, on, f) => { if (f < 0.02) return; g.save(); g.globalAlpha *= f; const gp = lerp(38, 7, on) * z, m = yd + dh / 2; box(g, x - dw / 2, yd, dw, dh, 6, C.panel, C.ink, 1.7); box(g, x - dw / 2 + 2, yd + 2, dw - 4, m - gp / 2 - yd - 2, 4, alpha(C.hyd, 0.4), null); box(g, x - dw / 2 + 2, m + gp / 2, dw - 4, yd + dh - 2 - m - gp / 2, 4, alpha(C.ctrl, 0.45), null);
      for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const u = (i % 4 - 1.5) * dw * 0.22 + (i > 3 ? dw * 0.08 : 0) - dw * 0.04, room = dh / 2 - gp / 2 - 9 * z, r = ((i * 0.37 + on * p * 9) % 1), Y = m + s * (gp / 2 + 5 * z + room * (1 - r)); s < 0 ? disc(g, x + u, Y, 3 * z, null, C.ink, 1.4) : line(g, [[x + u - 3 * z, Y], [x + u + 3 * z, Y]], C.ink, 2 * z); }
      label(g, "P", x - dw / 2 - 11 * z, yd + dh * 0.18, { s: 15 * z, w: 700, mono: true, c: C.hyd }); label(g, "N", x - dw / 2 - 11 * z, yd + dh * 0.82, { s: 15 * z, w: 700, mono: true, c: C.ctrl });
      const X = x + dw / 2 + 17 * z, c = on > 0.5 ? C.accent : C.muted, S = 9 * z; line(g, [[X, m - 20 * z], [X, m + 20 * z]], c, 2 * z); poly(g, [[X - S, m - S * 0.8], [X + S, m - S * 0.8], [X, m + S * 0.8]], c); line(g, [[X - S, m + S * 0.9], [X + S, m + S * 0.9]], c, 3.2 * z); g.restore(); };
    diode(x1, a, 1 - w); diode(x2, 1, 1); if (w > 0.02) line(g, [[x1, yd - 4 * z], [x1, yd + dh + 4 * z]], alpha(cu, w), 7 * z);
    run([[x1, yb + hb / 2], [x1, ye - hb / 2]], a, C.accent); run([[x2, yb + hb / 2], [x2, ye - hb / 2]], 1, C.accent, 5 + 3 * (1 - a) + 3 * w); run([[x1, ye - hb / 2], [x1, yb + hb / 2]], w, C.power, 7);
    if (w > 0.5) arrow(g, x1 + 21 * z, yd + dh * 0.86, x1 + 21 * z, yd + dh * 0.22, C.power, 5 * z, 13 * z);
    // the diode is back: the same push from below ends at the bar of its symbol
    const back = seg(p, 0.85, 0.92), ax = x1 + dw / 2 + 17 * z, ab = ye - hb / 2 - 2 * z; if (back > 0.05) { arrow(g, ax, ab, ax, lerp(ab, yd + dh / 2 + 13 * z, back), C.power, 4 * z, 12 * z); line(g, [[ax - 10 * z, yd + dh / 2 + 8 * z], [ax + 10 * z, yd + dh / 2 + 8 * z]], C.ink, 4 * z); }
    // what hangs on the essential bus: display and radio
    const sy = ye + 30 * z, sh = Math.min(56 * z, H - sy - 14 * z), rx = W * 0.62; for (const x of [W * 0.36, rx + 22 * z]) { line(g, [[x, ye + hb / 2], [x, sy]], cu, 3 * z); run([[x, ye + hb / 2], [x, sy]], bright, C.accent, 4); }
    { const x = W * 0.36 - 44 * z, ww = 88 * z; box(g, x, sy, ww, sh, 5, C.panel, C.ink, 1.6); box(g, x + 5 * z, sy + 5 * z, ww - 10 * z, (sh - 10 * z) / 2, 2, alpha(C.ctrl, 0.75 * bright), null); box(g, x + 5 * z, sy + sh / 2, ww - 10 * z, (sh - 10 * z) / 2, 2, alpha(cu, 0.75 * bright), null); line(g, [[x + ww * 0.3, sy + sh / 2], [x + ww * 0.43, sy + sh / 2], [x + ww * 0.5, sy + sh * 0.62], [x + ww * 0.57, sy + sh / 2], [x + ww * 0.7, sy + sh / 2]], alpha(C.accent, bright), 3 * z); }
    { const x = rx - 22 * z, ww = 88 * z, h = Math.min(sh, 34 * z); box(g, x, sy, ww, h, 5, C.panel, C.ink, 1.6); box(g, x + 22 * z, sy + 7 * z, ww - 44 * z, h - 14 * z, 2, alpha(C.sys, 0.7 * bright), null); for (const d of [11 * z, ww - 11 * z]) disc(g, x + d, sy + h / 2, 6 * z, C.struct, C.ink, 1.2); }
    // voltmeters
    const r = 19 * z, gy = yb - hb / 2 - r - 3 * z; for (const [x, v] of [[x1 - bw + r, Math.max(a, 0.1 * w)], [x2 + bw - r, 1 - 0.8 * w]]) { dial(g, x, gy, r, 0.04 + 0.7 * v, C, { c: C.sys }); T.keep([x - r, gy - r, 2 * r, 2 * r]); }
    for (const x of [x1, x2]) T.keep([x - dw / 2 - 20 * z, yd, dw + 50 * z, dh]); const t1 = x1 + r * 0.9, t2 = x2 - r * 0.9, ty = yb - hb / 2;
    T("الناقل الثاني", t2, ty, { at: "t", d: 6, c: cu }); a > 0.5 ? T("الناقل الأول", t1, ty, { at: "t", d: 6, c: cu }) : T("بلا كهرباء", t1, ty, { at: "t", d: 6, c: C.muted });
    for (const x of [f1, f2]) T.keep([x - 6 * z, ft, 12 * z, fy - ft]); const cut = a < 0.5 && w < 0.5; if (sh1 > 0.6) T("قصر", lx + 12 * z, q, { at: "r", d: 1, c: C.power });
    if (back > 0.9) T("لا رجوع", ax + 5 * z, (yd + dh + ye - hb / 2) / 2, { at: "r", d: 5, c: C.power });
    if (p < 0.51) T("الناقل الأساسي", W / 2, ye - hb / 2, { at: "t", d: 5, c: cu }); if (p < 0.26) T("ثنائي", x2, (yd + dh + ye - hb / 2) / 2, { at: "r", d: 7 }); else if (p < 0.52 && a < 0.5) T("القاطع مفتوح", W / 2, yb + hb / 2, { at: "b", d: 3 }); if (cut && p < 0.79) T("الحاجز اتسع", x1, yd + dh, { at: "b", d: 3 }); if (w > 0.6) { T("تيار راجع", x1 + 33 * z, yd + dh * 0.52, { at: "r", d: 2, c: C.power }); T("سلك بدل الثنائي", x1 + 12 * z, yd + dh + 4 * z, { at: "bB", d: 6 }); }
  },
};
