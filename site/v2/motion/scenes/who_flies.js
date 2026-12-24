// P071: the exchange of the flight controls. Seen from the seats: two control wheels, the hands on them, and outside the horizon. Nobody lets go before the third sentence. Then the same handover without the answer:
// each thinks that the other one flies, nobody holds the airplane and it banks by itself. The sentences are the FAA's own words (AFH chapter 1).
import { cl, seg, lerp, alpha, mix, z1, tags, line, disc, box, label, poly, hills, badge, arrow, at, fade, rr, D2R } from "../draw.js";
const SAY = [["You have", "the flight controls"], ["I have", "the flight controls"], ["You have", "the flight controls"]];
export default {
  id: "who_flies", kind: "cockpit", dur: 24,
  labels: { "المدرب": "Instructor", "الطالب": "Student", "يطير الآن": "Flying now", "الاثنان يمسكان": "Both hold on", "لا أحد يطير": "Nobody is flying", "بلا رد": "No answer" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), wide = W / H > 1.35, bad = p > 0.69, drift = seg(p, 0.79, 0.97);
    // the hold of each pilot on his wheel, 0..1: the instructor (right) hands over to the student (left)
    const R = bad ? 1 - seg(p, 0.77, 0.81) : 1 - seg(p, 0.56, 0.61), L = bad ? 0 : seg(p, 0.26, 0.33), flyer = bad ? (R > 0.5 ? 1 : 0) : p < 0.57 ? 1 : -1, bank = bad ? 27 * drift : 2 * Math.sin(p * 20);
    // outside: the windshield with the horizon, the panel under it
    const hy = H * 0.52, wx = 10 * z, ww = W - 20 * z; const vy = (hy + 60 * z) / 2 + 12 * z; g.save(); rr(g, wx, 10 * z, ww, hy, 18 * z); g.clip(); at(W / 2, vy - 9 * drift * z, -bank * D2R, () => { g.fillStyle = mix(C.bg, C.ctrl, 0.5); g.fillRect(-W, -H, 2 * W, H); g.fillStyle = mix(C.bg, C.hyd, 0.42); g.fillRect(-W, 0, 2 * W, H); hills(g, -W, 1, 2 * W, 13 * z, C, { c: mix(C.bg, C.hyd, 0.3) }); line(g, [[-W, 0], [W, 0]], alpha(C.ink, 0.65), 1.5); }, g); g.restore(); box(g, wx, 10 * z, ww, hy, 18 * z, null, C.struct, 4 * z); box(g, 0, hy, W, H - hy, 0, mix(C.panel, C.struct, 0.16)); box(g, 0, hy - 5 * z, W, 11 * z, 5, mix(C.panel, C.struct, 0.5));
    const cx = [W * 0.27, W * 0.73], wy = H * 0.72, r = Math.min(W * 0.105, H * 0.11), dash = mix(C.panel, C.ink, 0.72);
    for (const i of [0, 1]) { const h = i ? R : L, c = h > 0.6 ? C.accent : C.struct, x = cx[i]; box(g, x - 5 * z, hy + 8 * z, 10 * z, wy - hy, 3, mix(C.panel, C.struct, 0.6));
      at(x, wy, 0, () => { line(g, [[-r, -r * 0.75], [-r * 1.05, r * 0.3], [-r * 0.3, r * 0.5], [r * 0.3, r * 0.5], [r * 1.05, r * 0.3], [r, -r * 0.75]], c, r * 0.24); box(g, -r * 0.34, r * 0.1, r * 0.68, r * 0.5, 4, mix(C.panel, C.struct, 0.7), C.ink, 1.3); }, g);
      // two arms from the seat below: the hands on the horns, or back on the knees
      for (const s of [-1, 1]) { const hx = x + s * lerp(r * 1.62, r * 1.02, h), hyy = lerp(H - 24 * z, wy - r * 0.2, h), sx = x + s * r * 2.1; line(g, [[sx, H + 8], [lerp(sx, x + s * r * 1.9, h), lerp(H, wy + r * 1.35, h)], [hx, hyy]], dash, r * 0.36); disc(g, hx, hyy, r * 0.25, h > 0.5 ? C.accent : dash, C.bg, 1.4); } T.keep([x - r * 1.4, wy - r, r * 2.8, r * 1.8]); }
    // the three sentences, each in its place, over the one who says it
    const bw = Math.min(W * 0.455, 190 * z), bh = 46 * z, by = 20 * z, bub = (i, side, a, no) => fade(g, a, () => { const x = cx[side], c = side ? C.sys : C.ctrl; box(g, x - bw / 2, by, bw, bh, 9, C.bg, no ? C.power : c, 2); poly(g, [[x - 7 * z, by + bh - 1], [x + 7 * z, by + bh - 1], [x, by + bh + 13 * z]], C.bg, no ? C.power : c, 2); g.fillStyle = C.bg; g.fillRect(x - 6 * z, by + bh - 4, 12 * z, 5); if (no) { label(g, env.t("بلا رد"), x, by + bh / 2, { s: T.fs, w: 700, c: C.power }); return; } badge(g, String(i + 1), x - bw / 2 + 15 * z, by + bh / 2, 9.5 * z, C, c); label(g, SAY[i][0], x + 10 * z, by + bh * 0.31, { s: T.fs + 1, w: 700, c: C.ink }); label(g, SAY[i][1], x + 10 * z, by + bh * 0.7, { s: 12, c: C.muted, mw: bw - 34 * z }); });
    const on = (a, b) => seg(p, a, a + 0.03) - seg(p, b, b + 0.03); if (!bad) { bub(0, 1, on(0.13, 0.41), 0); bub(1, 0, on(0.24, 0.44), 0); bub(2, 1, on(0.45, 0.64), 0); } else { bub(0, 1, on(0.71, 1.1), 0); bub(1, 0, on(0.8, 1.1), 1); }
    T.keep([wx, by, ww, bh + 13 * z]);
    // who flies: the mark goes over only at the end
    const both = !bad && L > 0.8 && R > 0.8; label(g, env.t("الطالب"), cx[0], H - 14 * z, { s: T.fs, w: 700, c: C.ctrl, bg: mix(C.panel, C.struct, 0.16) }); label(g, env.t("المدرب"), cx[1], H - 14 * z, { s: T.fs, w: 700, c: C.sys, bg: mix(C.panel, C.struct, 0.16) });
    const my = hy + 1, mk = (t, x, c) => label(g, env.t(t), x, my - 22 * z, { s: T.fs, w: 700, c, bg: alpha(C.bg, 0.85) }); if (both) { mk("الاثنان يمسكان", W / 2, C.accent); for (const s of [0, 1]) arrow(g, lerp(W / 2, cx[s], 0.42), my - 8 * z, cx[s], wy - r * 1.05, C.accent, 2.2, 8); } else if (flyer) { const x = cx[flyer > 0 ? 1 : 0]; mk("يطير الآن", x, C.accent); arrow(g, x, my - 8 * z, x, wy - r * 1.02, C.accent, 2.6, 9); } else mk("لا أحد يطير", W / 2, C.power);
  },
};
