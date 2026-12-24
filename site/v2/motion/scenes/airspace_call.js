// P006: the answer that opens the airspace. Under a shelf you are outside. At the edge of Class C the reply must hold your call sign (even with "stand by"); without it you stay outside. Class B, the cake that widens as it rises, opens only with a clearance to enter.
import { seg, lerp, alpha, mix, split, z1, tags, side, sky, land, line, box, poly, tower, radio, cross, tick, fade, label } from "../draw.js";
// the two shapes: layers [half width, bottom, top] in shares of the picture (bottom 1 = the ground)
const CC = [[0.18, 1, 0.24], [0.47, 0.55, 0.24]], BB = [[0.12, 1, 0.16], [0.25, 0.68, 0.16], [0.47, 0.4, 0.16]];
export default {
  id: "airspace_call", kind: "flight", dur: 26,
  labels: { "الفئة C": "Class C", "الفئة B": "Class B", "تحت الرف: خارجها": "Under the shelf: outside", "رد المراقب": "Controller's reply", "نداء طائرتك": "Your call sign", "بلا نداء": "No call sign", "انتظر": "Stand by", "مصرّح لك بالدخول": "Cleared to enter", "ابقَ خارجها": "Stay outside", "ادخل": "Enter", "لا يلزم اتصال هنا": "No call needed here", "أنت تنادي": "You call" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, [A, B] = split(W, H, wide ? 0.64 : 0.6), z = z1(W, H), T = tags(g, W, H, C, env), b = p > 0.575, chg = 1 - Math.abs(seg(p, 0.55, 0.6) * 2 - 1), gy = A[1] + A[3] * 0.92, cx = A[0] + A[2] * 0.5, X = (u) => cx + u * A[2], Y = (v) => A[1] + A[3] * 0.92 * v, col = b ? C.ctrl : C.sys;
    // which reply is on the air, and whether the way is open: [from, call sign, cleared, open]
    const R = [[0.24, 0, 0, 0], [0.42, 1, 0, 1], [0.7, 1, 0, 0], [0.83, 1, 1, 1]].filter((r) => p >= r[0]).pop(), on = R && !(R[0] === 0.42 && b), open = on && R[3], ask = [0.18, 0.37, 0.65, 0.79].find((a) => p >= a && p < a + 0.05);
    g.save(); g.beginPath(); g.rect(...A); g.clip(); sky(g, ...A, C, { top: 0.1, low: 0.26 }); land(g, A[0], gy, A[2], A[3], C);
    // the airspace: its outline, one closed shape of layers
    fade(g, 1 - chg, () => { const S = b ? BB : CC, q = []; for (const s of [-1, 1]) { const o = S.flatMap(([w, bt], i) => [[X(s * w), Y(bt)], [X(s * w), Y(i + 1 < S.length ? S[i + 1][1] : S[i][2])]]); q.push(...(s < 0 ? o : o.reverse())); } poly(g, q, alpha(col, 0.2), null); line(g, q, col, 2.6, { close: true });
      if (open) { const w = S[b ? 1 : 0]; line(g, [[X(-w[0]), Y(b ? 0.4 : 0.55)], [X(-w[0]), Y(w[1])]], C.bg, 5); line(g, [[X(-w[0]), Y(b ? 0.4 : 0.55)], [X(-w[0]), Y(w[1])]], C.hyd, 4, { dash: [6, 8] }); } });
    tower(g, X(0.03), gy, 38 * z, C); if (ask == null && on && p < R[0] + 0.09) radio(g, X(0) - 4, gy - 34 * z, 60 * z, p * 26, open ? C.hyd : C.accent, Math.PI + 0.35);
    // the airplane: up to the edge, away, back and in; then the same at Class B
    const t1 = seg(p, 0.29, 0.31) - seg(p, 0.355, 0.375), t2 = seg(p, 0.735, 0.755) - seg(p, 0.775, 0.795), len = Math.min(A[2] * 0.19, A[3] * 0.34), h0 = len * 0.42 / A[2];
    const x = !b ? lerp(-0.6, -0.18 - h0 - 0.02, seg(p, 0, 0.16)) - 0.13 * (seg(p, 0.29, 0.34) - seg(p, 0.35, 0.41)) + 0.28 * seg(p, 0.45, 0.54) : lerp(-0.6, -0.25 - h0 - 0.02, seg(p, 0.6, 0.66)) - 0.05 * (seg(p, 0.735, 0.765) - seg(p, 0.775, 0.81)) + 0.29 * seg(p, 0.86, 0.98), y = Y(b ? 0.545 : 0.775);
    g.save(); g.translate(X(x), y); const f = -1 + 2 * (b ? t2 : t1); g.scale(f < 0 ? Math.min(f, -0.25) : Math.max(f, 0.25), 1); side(g, 0, 0, len, 0, C, { prop: true, hi: open ? { fuselage: C.hyd } : {} }); g.restore(); if (ask != null) radio(g, X(x) + len * 0.2, y, 50 * z, p * 26, C.ink, 0.1); g.restore();
    T.keep([X(x) - len * 0.5, y - len * 0.2, len, len * 0.4]); T(b ? "الفئة B" : "الفئة C", cx, Y(b ? 0.16 : 0.24), { at: "b", d: 6, c: col, w: 700, s: T.fs * 1.25 }); if (p > 0.1 && p < 0.18) T("تحت الرف: خارجها", X(-0.325), Y(0.55), { at: "b", d: 2, c: C.accent, mw: A[2] * 0.26 }); if (on) { const r = 11 * z, u = X(x), v = y + (len * 0.2 + r) * (b && !open ? 1 : -1); (open ? tick : cross)(g, u, v, r, C); }
    // the radio: what the controller answered, in two parts
    line(g, wide ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 1.5); const w = Math.min(B[2] * 0.92, 420 * z), h = wide ? Math.min(B[3] * 0.5, 130 * z) : Math.min(B[3] * 0.42, 64 * z), x0 = B[0] + (B[2] - w) / 2, y0 = B[1] + B[3] * 0.5 - h / 2, mid = B[0] + B[2] / 2;
    T(p < 0.175 ? "لا يلزم اتصال هنا" : ask != null || !on ? "أنت تنادي" : "رد المراقب", mid, y0, { at: "t", d: 8, c: ask != null ? C.ink : p < 0.175 ? C.hyd : C.accent });
    if (on && ask == null) { box(g, x0, y0, w, h, 10, C.panel, open ? C.hyd : C.accent, 2); const en = env.lang === "en", sl = [[R[1] ? "نداء طائرتك" : "بلا نداء", R[1] ? C.hyd : C.power, R[1]], [R[2] ? "مصرّح لك بالدخول" : "انتظر", R[2] ? C.hyd : C.ink, 1]]; sl.forEach(([t, c, f], i) => { const cw = wide ? w - 16 : w / 2 - 12, ch = wide ? h / 2 - 12 : h - 16, sx = wide || (i === 0) === en ? x0 + 8 : x0 + w / 2 + 4, sy = wide && i ? y0 + h / 2 + 4 : y0 + 8; box(g, sx, sy, cw, ch, 7, f ? alpha(c, 0.18) : null, c, 1.6); label(g, env.t(t), sx + cw / 2, sy + ch / 2, { s: T.fs * 1.08, w: 700, c, mw: cw - 10 }); }); T(open ? "ادخل" : "ابقَ خارجها", mid, y0 + h, { at: "b", d: 9, c: open ? C.hyd : C.power, w: 700, s: T.fs * 1.15 }); }
    else { const k = ask != null ? seg(p, ask, ask + 0.05) : 0, ym = y0 + h / 2; if (p < 0.175) tick(g, mid, ym, 13 * z, C); else line(g, [[x0 + 30 * z, ym], [x0 + w - 30 * z, ym]], C.line, 3); if (ask != null) for (let i = 0; i < 3; i++) box(g, lerp(x0 + 40 * z, x0 + w - 60 * z, Math.max(0, k - i * 0.08)), y0 + h * 0.36, 16 * z, h * 0.28, 3, alpha(C.ink, 0.8 - i * 0.25)); const l2 = p < 0.175 ? Math.min(92 * z, w * 0.36) : 52 * z; side(g, x0 + (p < 0.175 ? l2 * 0.62 : 18 * z), ym, l2, 0, C, { flip: true, prop: true }); tower(g, x0 + w - 24 * z, y0 + h * 0.95, h * 0.9, C); }
  },
};
