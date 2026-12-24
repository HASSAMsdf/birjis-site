// E150: three equal balls fall through a 20W oil, a 20W-50 oil and a grade 50 oil, first cold, then hot; two rows of marks at the end say which oil passed.
import { cl, seg, lerp, alpha, mix, tags, box, disc, line, bar, tick, cross, label, fade } from "../draw.js";
const COLD = [1, 1, 0.36], HOT = [1.55, 1, 1], GR = ["20W", "20W-50", "50"], OK = [[1, 0], [1, 1], [0, 1]];
export default {
  id: "ball_three_oils", kind: "diagram", dur: 22,
  labels: { "بارد": "Cold", "حار": "Hot", "الحرارة": "Temperature", "وصل": "Arrived", "في الطريق": "On its way" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const T = tags(g, W, H, C, env), wide = W / H > 1.35, z = Math.min(W / 358, H / 300), top = 40, foot = 74, th = H - top - foot, tw = Math.min(W * 0.17, 74 * z), x0 = W * (wide ? 0.24 : 0.25), gp = (W - x0) / 3, X = (i) => x0 + gp * (i + 0.45), r = tw * 0.17;
    const heat = seg(p, 0.38, 0.5), lift = seg(p, 0.4, 0.5), c = cl((p - 0.12) / 0.2, 0, 1), h = cl((p - 0.56) / 0.17, 0, 1), y0 = top + r * 1.9, y1 = top + th - r * 1.25, M = (v, q) => ((v % q) + q) % q;
    // the temperature on the left
    const bx = W * 0.075, bw = 16 * z; bar(g, bx - bw / 2, top, bw, th, lerp(0.12, 0.9, heat), C, { up: true, c: mix(C.ctrl, C.caution, heat) }); T.keep([bx - bw / 2, top, bw, th]); T(heat < 0.5 ? "بارد" : "حار", bx, top - 4, { at: "t", d: 3, c: heat < 0.5 ? C.ctrl : C.caution });
    for (let i = 0; i < 3; i++) {
      const x = X(i), cold = cl(c * COLD[i], 0, 1), hot = cl(h * HOT[i], 0, 1), u = p < 0.39 ? cold : p < 0.55 ? cold * (1 - lift) : hot, y = lerp(y0, y1, u), thick = [[0.42, 0.42, 0.85], [0.1, 0.24, 0.24]], a = lerp(thick[0][i], thick[1][i], heat);
      // the oil: the thicker it is now, the darker the tube and the closer its lines
      box(g, x - tw / 2, top, tw, th, 9, alpha(C.accent, 0.1 + a * 0.55), C.ink, 2.2); g.save(); g.beginPath(); g.rect(x - tw / 2 + 2, top + 2, tw - 4, th - 4); g.clip(); const n = Math.round(4 + a * 16); for (let k = 0; k < n; k++) line(g, [[x - tw / 2, top + th * (k + 0.5) / n], [x + tw / 2, top + th * (k + 0.5) / n]], alpha(C.ink, 0.1), 1);
      const v = u > 0.01 && u < 0.995 && lift * (p < 0.55 ? 1 : 0) < 0.01; if (v) for (const s of [-1, 0, 1]) line(g, [[x + s * r * 0.6, y - r * 1.25], [x + s * r * 0.6, y - r * (1.7 + 2.6 * (p < 0.4 ? COLD[i] * 0.55 : HOT[i]))]], alpha(C.ink, 0.65), 2); g.restore();
      disc(g, x, y, r, C.ink, C.bg, 2); disc(g, x - r * 0.3, y - r * 0.3, r * 0.28, C.bg); label(g, GR[i], x, top - 17, { s: Math.max(13, 15 * z), w: 700, mono: true, c: i === 1 ? C.accent : C.ink });
      // the two marks: cold, hot
      const k0 = seg(p, 0.34, 0.37), k1 = seg(p, 0.745, 0.78), mr = 10 * Math.min(z, 1.25), Y = [H - foot + 22, H - foot + 52]; if (i === 1) fade(g, seg(p, 0.79, 0.84), () => box(g, x - gp * 0.36, H - foot + 4, gp * 0.72, foot - 8, 8, alpha(C.hyd, 0.12), C.hyd, 1.8));
      [k0, k1].forEach((k, m) => fade(g, k, () => (OK[i][m] ? tick : cross)(g, x, Y[m], mr, C, OK[i][m] ? C.hyd : C.caution)));
    }
    const Y = [H - foot + 22, H - foot + 52]; if (p > 0.34) T("بارد", bx + 4, Y[0], { at: "c", c: C.ctrl }); if (p > 0.745) T("حار", bx + 4, Y[1], { at: "c", c: C.caution });
    fade(g, seg(p, 0.33, 0.35) * (1 - seg(p, 0.38, 0.41)), () => T("في الطريق", X(2), lerp(y0, y1, 0.36) + r, { at: "b", d: 10, mw: gp * 0.95 }));
  },
};
