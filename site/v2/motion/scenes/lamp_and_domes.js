// P285: first one climb seen close: the pilot's eye is a beam. A lamp goes out, the beam turns into the cabin, the nose sinks off the intended path and another airplane comes near; the beam goes out again and the path is regained, the lamp waits.
// Then the whole flight from the side: a quiet dome stands over the departure and one over the arrival. The passenger's question waits until the airplane is out of the first; in the second only the word of safety comes through.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, side, ground, land, run, tree, sky, line, arrow, disc, box, dial, lamp, lens, poly, tick, fade, curve, path, D2R } from "../draw.js";
export default {
  id: "lamp_and_domes", kind: "flight", dur: 28,
  labels: { "عينك في الخارج": "Eyes outside", "مصباح انطفأ": "A lamp went out", "المصباح ينتظر": "The lamp waits", "طائرة أخرى": "Another airplane", "مسارك": "Your path", "قمرة هادئة": "Sterile flight deck", "سؤال ينتظر": "A question waits", "الآن أجيبك": "Now I answer", "طائرة هناك!": "Traffic there!" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), B = p > 0.53, cut = seg(p, 0.515, 0.53) * (1 - seg(p, 0.53, 0.545));
    if (!B) {
      const L = Math.min(W * 0.46, H * 0.62), gy = H * 0.9, inn = seg(p, 0.155, 0.18) * (1 - seg(p, 0.4, 0.43)), sag = seg(p, 0.18, 0.375) * (1 - seg(p, 0.425, 0.5)), ax = W * 0.48, y0 = H * 0.4, ay = y0 + sag * H * 0.175, pit = lerp(9, -7, seg(p, 0.18, 0.27) * (1 - seg(p, 0.415, 0.44))) + 5 * seg(p, 0.42, 0.45) * (1 - seg(p, 0.48, 0.5));
      sky(g, 0, 0, W, gy, C); land(g, 0, gy, W, H - gy, C); for (let i = 0; i < 7; i++) tree(g, ((i * 0.17 + p * 2.1 + (i % 2) * 0.05) % 1.15 - 0.07) * W, gy + 2, (13 + (i * 5) % 8) * z, C);
      const t9 = Math.tan(9 * D2R), P = (d) => [ax - d, y0 - d * t9]; line(g, [P(-W * 0.55), P(W * 0.55)], alpha(C.ink, 0.6), 2 * z, { dash: [7 * z, 6 * z] });
      // the other airplane, seen only when the beam is outside
      const tr = segLin(p, 0.03, 0.51), tx = lerp(0.075, 0.6, tr ** 1.5) * W, ty = lerp(0.205, 0.165, tr) * H + seg(p, 0.2, 0.38) * H * 0.13 - seg(p, 0.42, 0.5) * H * 0.11, tl = L * lerp(0.2, 0.42, tr); g.save(); g.globalAlpha *= lerp(1, 0.55, inn); side(g, tx, ty, tl, 0, C, { flip: true, prop: true, fill: mix(C.panel, C.ctrl, 0.55) }); g.restore();
      // the beam
      const cx = ax - L * 0.03, cy = ay - L * 0.085, lx = W * 0.83, ly = H * 0.735, lr = Math.min(H * 0.145, W * 0.15), sw = 5 * Math.sin(p * 60), a0 = (189 + sw) * D2R, an = lerp(a0, Math.atan2(ly - cy, lx - cx), inn), R = lerp(W * 0.5, Math.hypot(lx - cx, ly - cy) - lr, inn), hw = lerp(13, 9, inn) * D2R; poly(g, [[cx, cy], [cx + Math.cos(an - hw) * R, cy + Math.sin(an - hw) * R], [cx + Math.cos(an + hw) * R, cy + Math.sin(an + hw) * R]], alpha(C.accent, 0.26), alpha(C.accent, 0.5));
      side(g, ax, ay, L, pit, C, { prop: true }); disc(g, cx, cy, 3.5 * z, C.accent);
      if (sag > 0.35) { const X = ax - L * 0.44; line(g, [[X, y0 + L * 0.44 * -t9], [X, ay + L * 0.06]], C.caution, 3 * z); arrow(g, X, y0 - L * 0.44 * t9, X, ay + L * 0.05, C.caution, 3 * z, 10 * z); }
      // the lamp in the panel, under a lens
      const la = seg(p, 0.13, 0.15), wait = seg(p, 0.42, 0.45); if (la > 0) fade(g, la * lerp(1, 0.6, wait), () => { lens(g, lx, ly, lr, C, () => { box(g, lx - lr, ly - lr * 0.62, lr * 2, lr * 1.4, 4, C.panel, C.struct, 2); dial(g, lx - lr * 0.45, ly + lr * 0.05, lr * 0.36, 0.55, C); disc(g, lx + lr * 0.42, ly + lr * 0.02, lr * 0.3, null, C.struct, 2); lamp(g, lx + lr * 0.42, ly + lr * 0.02, lr * 0.2, C.fuel, p < 0.14 ? 1 : 0, C); }); });
      if (la > 0) T.keep([lx - lr, ly - lr, 2 * lr, 2 * lr]); T.keep([ax - L * 0.36, ay - L * 0.17, L, L * 0.34]);
      if (inn < 0.3) T("عينك في الخارج", W * 0.2, H * 0.44, { at: "b", d: 4, c: C.accent, w: 700 }); if (la > 0.5) T(wait > 0.5 ? "المصباح ينتظر" : "مصباح انطفأ", lx, ly - lr, { at: "t", d: 5, c: wait > 0.5 ? C.muted : C.accent, w: 700 }); if (p > 0.275 || p < 0.12) T("طائرة أخرى", tx, ty, { at: "t", d: tl * 0.2 + 3, c: C.ctrl, w: 700 }); if (p > 0.2 && p < 0.4) { const q = P(W * 0.4); T("مسارك", q[0], q[1], { at: "t", d: 5, c: C.ink, w: 700 }); }
    } else {
      const gy = H * 0.85, L = Math.min(W * 0.21, H * 0.32), yt = H * 0.29, yg = gy - ground(L), up = seg(p, 0.675, 0.835), dn = seg(p, 0.845, 0.985), R = path(curve([[0.86 * W, yg], [0.78 * W, H * 0.6], [0.7 * W, H * 0.4], [0.64 * W, H * 0.31], [0.58 * W, yt], [0.5 * W, yt], [0.42 * W, yt], [0.36 * W, H * 0.31], [0.3 * W, H * 0.4], [0.2 * W, H * 0.62], [0.11 * W, yg]], 8)), u = up * 0.5 + dn * 0.5, q = R.at(u), q2 = R.at(Math.min(1, u + 0.01)), pit = u < 0.01 || u > 0.98 ? 0 : cl((q.y - q2.y) / Math.max(1, Math.hypot(q2.x - q.x, q2.y - q.y)) * 16, -6, 10);
      sky(g, 0, 0, W, gy, C); land(g, 0, gy, W, H - gy, C); run(g, W * 0.76, gy, W * 0.24, C, 5 * z); run(g, 0, gy, W * 0.24, C, 5 * z); for (const x of [0.33, 0.42, 0.5, 0.59, 0.67]) tree(g, x * W, gy, (15 + (x * 100) % 7) * z, C);
      for (const [x, s] of [[0.93, seg(p, 0.565, 0.61)], [0.07, seg(p, 0.595, 0.64)]]) if (s > 0) { g.beginPath(); g.ellipse(x * W, gy, W * 0.31 * s, H * 0.56 * s, 0, Math.PI, 0); g.closePath(); g.fillStyle = alpha(C.hyd, 0.17); g.fill(); g.strokeStyle = C.hyd; g.lineWidth = 2.4 * z; g.stroke(); if (s > 0.9) T("قمرة هادئة", x * W, gy + 5 * z, { at: x > 0.5 ? "bl" : "br", d: 3, c: C.hyd, w: 700 }); }
      line(g, R.part(0, 1), alpha(C.ink, 0.45), 2 * z, { dash: [6 * z, 6 * z] }); if (u > 0) line(g, R.part(0, u), C.accent, 2.6 * z);
      // the traffic the passenger points at: it comes from ahead and passes above
      const sf = seg(p, 0.895, 0.915), gone = seg(p, 0.955, 0.98), tk = segLin(p, 0.87, 1), TX = W * lerp(-0.08, 0.6, tk), TY = H * lerp(0.4, 0.17, tk);
      const quiet = q.x > W * 0.63 || q.x < W * 0.37, ex = q.x - L * 0.05, ey = q.y - L * 0.11; if (p > 0.67 && u < 0.99) { const a = lerp((180 + pit) * D2R, Math.atan2(TY - ey, TX - ex) + 2 * Math.PI * (TY < ey), sf * (1 - gone)); poly(g, [[ex, ey], [ex + Math.cos(a - 0.2) * L * 0.95, ey + Math.sin(a - 0.2) * L * 0.95], [ex + Math.cos(a + 0.2) * L * 0.95, ey + Math.sin(a + 0.2) * L * 0.95]], alpha(C.accent, 0.24)); }
      if (dn > 0) side(g, TX, TY, L * 0.5, 0, C, { flip: true, prop: true, fill: mix(C.panel, C.ctrl, 0.55) });
      side(g, q.x, q.y, L, pit, C, { prop: p > 0.665 }); T.keep([q.x - L * 0.37, q.y - L * 0.18, L, L * 0.36]);
      const bub = (t, c) => { const by = q.y - L * 0.2 - 15 * z; const bx = q.x + (c === C.caution ? W * 0.15 : L * 0.1), m = T(t, bx, by, { at: "t", d: 2, w: 700, c, bg: C.bg }); if (m) { box(g, m[0] - 4, m[1] - 3, m[2] + 8, m[3] + 6, 9, null, c, 2); line(g, [[lerp(q.x, bx, c === C.caution ? 0.6 : 1), m[1] + m[3] + 3], [q.x + L * 0.03, q.y - L * 0.13]], c, 2 * z); } };
      if (p > 0.55 && up < 0.99 && dn <= 0) quiet ? bub("سؤال ينتظر", C.muted) : bub("الآن أجيبك", C.hyd); else if (up >= 0.99 && dn < 0.12) bub("الآن أجيبك", C.hyd); if (sf > 0.3 && gone < 0.5) bub("طائرة هناك!", C.caution); if (p > 0.985) tick(g, q.x + L * 0.25, q.y - L * 0.45, 9 * z, C);
    }
    if (cut > 0) { g.fillStyle = alpha(C.bg, cut); g.fillRect(0, 0, W, H); }
  },
};
