// E181: two new bolts look the same. Pulled alike, one holds and the other stretches and snaps: what was wrong could not be seen. So before it is fitted the part and its paper are asked apart: the mark on the head is blurred, and the paper shows another mark.
// Four cases come out of the two questions; only good part with good paper reaches the aircraft, and the doubtful one is tagged and locked away until its maker answers (FAA-H-8083-30B p. 2-24; AC 43.13-1B p. 7-5). A teaching example, no load is given.
import { seg, segLin, ease, alpha, mix, z1, line, arrow, poly, box, tick, cross, badge, fade, label, PI2 } from "../draw.js";
const { sin, cos, min, max, PI } = Math;
export default {
  id: "twin_bolts", kind: "diagram", dur: 27,
  labels: { "الشكل نفسه": "The same look", "الحمل نفسه": "The same load", "صمد": "Held", "انكسر": "Broke", "علامة واضحة": "Clear mark", "علامة مطموسة": "Blurred mark", "الورقة لغيره": "Paper of another", "الورقة له": "Its own paper", "ورقة سليمة": "Good paper", "ورقة مريبة": "Doubtful paper", "قطعة سليمة": "Good part", "قطعة مريبة": "Doubtful part", "مشتبه بها": "Suspected", "أخبر المسؤول": "Tell the foreman", "اسأل الصانع": "Ask the maker", "أبلغ السلطة": "Report it" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), wide = W / H > 1.35, X = [W * (wide ? 0.3 : 0.26), W * (wide ? 0.7 : 0.74)], fs = max(12, 14 * z), ltr = env.lang === "en", steel = mix(C.panel, C.struct, 0.72), dk = mix(C.bg, C.struct, 0.3), Lb = (t, x, y, c, mw, o) => label(g, env.t(t), x, y, { s: fs, w: 600, c, mw, ...o });
    // a bolt from the side, head up, (x, y) the top of the head, L long; e how far it is stretched, b how far the broken end has gone
    const bolt = (x, y, L, e, b) => { const r = L * 0.09, h = L * 0.13, m = y + L * 0.5, n = r * (1 - 0.6 * e), d = b * L * 0.16 + e * L * 0.03, k = L * 0.1, sh = (Y, a) => poly(g, a.map(([w, v]) => [x - w, Y + v]).concat(a.map(([w, v]) => [x + w, Y + v]).reverse()), steel, C.ink, 1.2);
      if (b) { sh(m, [[r, h - L * 0.5], [r, -k], [n, 0]]); sh(m + d, [[n, 0], [r, k], [r, L * 0.5]]); } else sh(m, [[r, h - L * 0.5], [r, -k], [n, 0], [r, k + d], [r, L * 0.5 + d]]);
      for (let i = 0; i < 10; i++) line(g, [[x - r, y + L * (0.63 + i * 0.037) + d], [x + r, y + L * (0.645 + i * 0.037) + d]], dk, 1.4); for (const [v, w] of [[0, 2.1], [L * 0.8 + d, 2]]) box(g, x - r * w, y + v, r * w * 2, h, 3, steel, C.ink, 1.4); };
    // the head from above and its mark; k 1 clear, 0 blurred
    const star = (x, y, q, c, w) => { for (let i = 0; i < 3; i++) { const a = i * PI / 3 + 0.5; line(g, [[x - q * cos(a), y - q * sin(a)], [x + q * cos(a), y + q * sin(a)]], c, w); } };
    const head = (x, y, r, ok) => { poly(g, [0, 1, 2, 3, 4, 5].map((i) => [x + r * cos(i * PI / 3), y + r * sin(i * PI / 3)]), steel, C.ink, 1.6); if (ok) star(x, y, r * 0.45, C.ink, r * 0.12); else for (const o of [-0.12, 0, 0.1, 0.2]) star(x + o * r, y + o * r, r * (0.36 + o), alpha(C.muted, 0.35), r * 0.22); };
    const sheet = mix(C.bg, "#E9DFC6", 0.92), ink = "#1B1B1F", paper = (x, y, w, h, ok) => { box(g, x - w / 2, y - h / 2, w, h, 3, sheet, C.ink, 1.2); const q = min(w, h) * 0.17, m = y - h * 0.2; if (ok) star(x, m, q, ink, 2 * z); else poly(g, [[x, m - q], [x + q, m + q * 0.8], [x - q, m + q * 0.8]], null, ink, 2 * z); for (let i = 0; i < 3; i++) line(g, [[x - w * 0.36, y + h * (0.14 + i * 0.12)], [x + w * (i > 1 ? 0.05 : 0.36), y + h * (0.14 + i * 0.12)]], "#8a8478", 1.6); };
    if (p < 0.44) { // ---- the pull
      const L = H * 0.56, y = H * 0.12, f = segLin(p, 0.15, 0.34), hold = seg(p, 0.13, 0.15), e = seg(p, 0.2, 0.28), b = ease(seg(p, 0.285, 0.31)), o = 1 - seg(p, 0.425, 0.44);
      g.globalAlpha *= o; X.forEach((x, i) => {
        const br = i ? b : 0, st = i ? e : 0, w = min(W * 0.36, 150 * z), dy = br * L * 0.16 + st * L * 0.03;
        if (hold) fade(g, hold, () => { box(g, x - w / 2, y + L * 0.13, w, H * 0.035, 3, dk, C.muted, 1.2); box(g, x - w / 2, y + L * 0.8 - H * 0.035 + dy, w, H * 0.035, 3, dk, C.muted, 1.2); const a = (i && b ? 1 - b : 1) * f; for (const s of [-1, 1]) if (a > 0.03) arrow(g, x + s * w * 0.4, y + L * 0.8 + dy + 4, x + s * w * 0.4, y + L * 0.8 + dy + 8 + H * 0.13 * a, C.accent, 4, 12); });
        bolt(x, y, L, st, br);
        if (p > 0.32) { const Y = H * 0.93; Lb(i ? "انكسر" : "صمد", x, Y, i ? C.power : C.hyd, W * 0.3, { w: 700, s: fs * 1.1 }); (i ? cross : tick)(g, x + (ltr ? -1 : 1) * 42 * z, Y, 9 * z, C); }
      });
      if (p < 0.13) Lb("الشكل نفسه", W / 2, H * 0.87, C.ink, W - 20, { w: 700 }); else if (p < 0.3) Lb("الحمل نفسه", W / 2, H * 0.93, C.accent, W * 0.4, { w: 700 });
    } else if (p < 0.645) fade(g, seg(p, 0.44, 0.455) - seg(p, 0.635, 0.645), () => { // ---- the head and the paper
      [0, 1].forEach((i) => { const x = X[i], r = min(W * 0.115, H * 0.115), y1 = H * 0.24, y2 = H * 0.65, k1 = p > 0.475 + i * 0.045, k2 = p > 0.565 + i * 0.03, c = i ? C.power : C.hyd; fade(g, seg(p, 0.45 + i * 0.045, 0.47 + i * 0.045), () => head(x, y1, r, !i)); if (k2) paper(x, y2, min(W * 0.27, H * 0.24), H * 0.25, !i);
        if (k1) { Lb(i ? "علامة مطموسة" : "علامة واضحة", x, y1 + r + 17 * z, c, W * 0.44); } if (k2) Lb(i ? "الورقة لغيره" : "الورقة له", x, y2 + H * 0.125 + 17 * z, c, W * 0.44); });
    }); else if (p < 0.835) fade(g, seg(p, 0.645, 0.66) - seg(p, 0.825, 0.835), () => { // ---- the four cases
      const cw = min(W * 0.4, H * 0.9), ch = H * 0.315, cx = (j) => W / 2 + (ltr ? 1 : -1) * (j - 0.5) * (cw + 10), cy = (i) => H * 0.12 + ch / 2 + i * (ch + 30 * z);
      [0, 1].forEach((i) => { const c = i ? C.accent : C.ink; Lb(i ? "ورقة مريبة" : "ورقة سليمة", cx(i), H * 0.06, c, cw); Lb(i ? "قطعة مريبة" : "قطعة سليمة", W / 2, cy(i) + ch / 2 + 15 * z, c, W * 0.6);
        [0, 1].forEach((j) => { const n = i + j, t = 0.665 + (i * 2 + j) * 0.03, k = seg(p, t, t + 0.015), c = !n ? C.hyd : n > 1 ? C.power : C.accent, x = cx(j), y = cy(i), s = min(cw * 0.2, ch * 0.28); box(g, x - cw / 2, y - ch / 2, cw, ch, 8, alpha(c, 0.1 * k), k > 0.5 ? c : C.line, 1.8); head(x - cw * 0.27, y - ch * 0.06, s, !i); paper(x + cw * 0.22, y - ch * 0.06, s * 1.5, s * 2, !j); if (k > 0.5) (n ? cross : tick)(g, x - cw * 0.03, y + ch * 0.33, 10 * z, C, c); }); });
    }); else fade(g, seg(p, 0.835, 0.85), () => { // ---- the locked cage
      const bw = min(W * 0.47, H * 0.72), bh = H * 0.86, x = X[0], y = H * 0.07, x0 = x - bw / 2, d = ease(seg(p, 0.87, 0.9)), hx = x - bw * 0.21, hy = y + bh * 0.3, ty = y + bh * 0.56, u = bw * 0.86; box(g, x0, y, bw, bh, 6, alpha(C.accent, 0.08), C.accent, 2.4); line(g, [[hx, hy], [hx, ty]], C.ink, 1.4); head(hx, hy, bw * 0.17, false); paper(x + bw * 0.22, hy, bw * 0.32, bw * 0.42, false); box(g, x - u / 2, ty, u, 30 * z, 4, sheet, C.accent, 1.6);
      for (let i = 0; i < 7; i++) line(g, [[x0 + bw * d * (i + 1) / 7, y], [x0 + bw * d * (i + 1) / 7, y + bh]], alpha(C.struct, d * 0.8), 3.4 * z); label(g, env.t("مشتبه بها"), x, ty + 15 * z, { s: fs, w: 700, c: ink, bg: sheet, mw: u - 10 });
      if (d === 1) { const Y = y + bh * 0.84, q = 14 * z; g.beginPath(); g.arc(x, Y - q * 0.6, q * 0.62, PI, PI2); g.strokeStyle = C.accent; g.lineWidth = 4 * z; g.stroke(); box(g, x - q, Y - q * 0.6, q * 2, q * 1.6, 3, C.accent, C.bg, 1.2); }
      ["أخبر المسؤول", "اسأل الصانع", "أبلغ السلطة"].forEach((t, i) => fade(g, seg(p, 0.905 + i * 0.022, 0.92 + i * 0.022), () => { const Y = y + bh * (0.12 + i * 0.32); badge(g, String(i + 1), X[1], Y, 14 * z, C, C.ctrl); Lb(t, X[1], Y + 30 * z, C.ink, W * 0.42, { w: 700, s: fs * 1.1 }); if (i < 2) line(g, [[X[1], Y + 46 * z], [X[1], Y + bh * 0.32 - 18 * z]], C.ctrl, 2); }));
    });
  },
};
