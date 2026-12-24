// E104: one load, three hoists: a fixed pulley, a movable one, a block and tackle. The load rises the same height each time; the ropes that carry it share it, and the hand pays in rope. Under them a ramp makes the same trade.
import { seg, lerp, alpha, mix, z1, tags, fade, pulley, wheel, arrow, line, poly, box } from "../draw.js";
export default {
  id: "rope_count", kind: "diagram", dur: 20,
  labels: { "حبل واحد": "One rope", "حبلان": "Two ropes", "أربعة حبال": "Four ropes", "القوة": "Force", "الطول": "Length", "الارتفاع": "Height", "الميزان": "Scale" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), top = H * 0.05, rise = H * 0.08, r = Math.min(H * 0.036, W * 0.03), cw = W / 3, S = [[0.05, 0.2], [0.28, 0.44], [0.52, 0.7]], now = p < 0.25 ? 0 : p < 0.49 ? 1 : p < 0.75 ? 2 : 3;
    line(g, [[8, top], [W - 8, top]], C.muted, 6 * z);
    S.forEach(([a, b], i) => {
      const u = seg(p, a, b), h = rise * u, n = [1, 2, 4][i], cx = cw * (i + 0.5) - (i === 1 ? 0 : cw * 0.1), y0 = H * 0.44 - h, s = Math.min(cw * 0.36, H * 0.12), on = now === i, rc = on ? C.accent : C.ink, dim = on ? 1 : now === 3 ? 0.6 : p < a ? 0.4 : 0.75, F = [H * 0.16, H * 0.08, H * 0.04][i];
      fade(g, dim, () => {
        const R = (x1, y1, x2, y2) => line(g, [[x1, y1], [x2, y2]], rc, 2.6 * z), ty = top + r + H * 0.05; let hx, hy, d = 1;
        if (i === 0) { const q = r * 1.55; hx = cx + 2 * q; R(cx, ty, cx, y0); hy = H * 0.24 + h; R(hx, ty, hx, hy); pulley(g, cx + q, ty, q, u * 2, C); line(g, [[cx + q, top], [cx + q, ty]], C.muted, 3 * z); }
        if (i === 1) { const my = y0 - r * 1.7; hx = cx + r; d = -1; hy = H * 0.35 - 2 * h; R(cx - r, top, cx - r, my); R(hx, my, hx, hy); line(g, [[cx, my], [cx, y0]], C.muted, 3 * z); pulley(g, cx, my, r, -u * 2, C); }
        if (i === 2) { const my = y0 - r * 2, x = cx - r * 1.4; hx = x + 6.4 * r; hy = H * 0.17 + 4 * h; for (const j of [0, 1, 2, 3]) R(x + (j * 1.6 - 1) * r, j ? ty : top, x + (j * 1.6 - 1) * r, my); R(hx, ty, hx, hy); line(g, [[x - r * 0.2, my], [x + r * 3, my], [x + r * 1.4, my], [x + r * 1.4, y0]], C.muted, 3 * z); for (const j of [0, 1]) pulley(g, x + (j * 3.2 - 0.2) * r, my, r * 0.82, -u * 3, C); for (const j of [0, 1]) pulley(g, x + (j * 3.2 + 1.4 + j * 0.8) * r, ty, r * (j ? 1.4 : 0.82), u * 3, C); line(g, [[x + 1.4 * r, top], [x + 1.4 * r, ty]], C.muted, 3 * z); line(g, [[x + 5.4 * r, top], [x + 5.4 * r, ty]], C.muted, 3 * z); }
        box(g, cx - s / 2, y0, s, s * 0.85, 3, mix(C.panel, C.ctrl, 0.45), C.ctrl, 2);
        // the rope that was pulled, and the force of the hand
        const got = d * n * h; if (u > 0.02) line(g, [[hx, hy], [hx, hy - got]], alpha(C.accent, on ? 0.45 : 0.3), 9 * z, { cap: "butt" });
        arrow(g, hx, hy, hx, hy + d * F, rc, 4.5 * z, 12 * z);
        // height gained by the load
        line(g, [[cx - s * 0.5 - 8, H * 0.44], [cx - s * 0.5 - 8, y0]], C.ctrl, 5 * z, { cap: "butt" });
        if (on) T("القوة", hx, i === 1 ? hy - F * 0.5 : hy + F * 0.3, { at: i === 2 ? "l" : "r", d: 9 * z, c: C.accent }); T(["حبل واحد", "حبلان", "أربعة حبال"][i], cx, H * 0.44 + s, { at: "b", d: 6 * z, c: rc, mw: cw - 14 });
      });
    });
    // the ramp: four times as long as it is high
    const on = now === 3, u = seg(p, 0.79, 0.96), L = Math.min(W * 0.62, H * 0.86), hh = L / 4, x0 = W * 0.5 - L * 0.73, y1 = H * 0.95, dx = Math.sqrt(L * L - hh * hh), wr = hh * 0.34, a = Math.atan2(hh, dx), t = lerp(0.1, 1, u), px = u < 1 ? x0 + dx * t : x0 + dx + 2, X = px - Math.sin(a) * wr + u * wr * 0.9, Y = y1 - hh * t - Math.cos(a) * wr;
    fade(g, on ? 1 : 0.4, () => {
      poly(g, [[x0, y1], [x0 + dx, y1], [x0 + dx, y1 - hh]], mix(C.panel, C.struct, 0.5), C.ink, 1.6); box(g, x0 + dx, y1 - hh, L * 0.24, hh, 2, mix(C.panel, C.sys, 0.3), C.sys, 1.6);
      line(g, [[X, Y], [X + wr * 0.25, Y - wr * 1.7]], C.struct, 6 * z); wheel(g, X, Y, wr, t * L / wr, C);
      if (on) { const f = H * 0.1; arrow(g, X - wr * 1.2 - f * Math.cos(a), Y + f * Math.sin(a) + wr * 0.2, X - wr * 1.2, Y + wr * 0.2, C.accent, 4.5 * z, 12 * z); line(g, [[x0, y1 - 5], [x0 + dx * t, y1 - hh * t - 5]], alpha(C.accent, 0.5), 9 * z, { cap: "butt" }); line(g, [[x0 + dx + L * 0.24 + 8, y1], [x0 + dx + L * 0.24 + 8, y1 - hh]], C.ctrl, 5 * z, { cap: "butt" });
        T("الميزان", x0 + dx + L * 0.12, y1 - hh * 0.45, { at: "c", c: C.ink, bg: null, mw: L * 0.22 }); T("الارتفاع", x0 + dx + L * 0.24 + 8, y1 - hh / 2, { at: "r", d: 8, c: C.ctrl }); T("الطول", x0 + dx * 0.3, y1 - hh * 0.3, { at: "tl", d: 16 * z, c: C.accent }); }
    });
  },
};
