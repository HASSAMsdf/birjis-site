// P207: the airplane flies under its own energy height (AFH chapter 4: h + V squared / 2g), the ceiling. The column below it is its height, the gap above it is its speed (the gap goes with the square of the speed).
// The elevator moves the airplane under the ceiling; only drag and thrust move the ceiling. The red line hangs under the ceiling by the stall speed's worth. The past flight scrolls to the left.
import { cl, seg, lerp, alpha, mix, D2R, z1, tags, side, sky, line, poly, bar, label, fade, house, tree, hills } from "../draw.js";
const G0 = 0.42, GS = 0.062;   // the gap at cruise, and at the stall (about 0.38 of the cruise speed)
const E = (q) => 0.95 - 0.375 * segS(q, 0.53, 0.8) + 0.3 * seg(q, 0.87, 1.02), segS = (q, a, b) => { const u = cl((q - a) / (b - a), 0, 1); return u * u * (1.6 - 0.6 * u); };
const HH = (q) => 0.53 + 0.315 * seg(q, 0.11, 0.29) - 0.315 * seg(q, 0.35, 0.51) - 0.02 * seg(q, 0.79, 0.815) - 0.16 * seg(q, 0.83, 0.9) + 0.09 * seg(q, 0.93, 1.02);
export default {
  id: "energy_ceiling", kind: "flight", dur: 24,
  labels: { "سقف الطاقة": "Energy ceiling", "الارتفاع": "Altitude", "السرعة": "Speed", "حد الانهيار": "Stall limit", "الخانق": "Throttle", "المقود": "Wheel", "سحب": "Pull", "دفع": "Push" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, z = z1(W, H), T = tags(g, W, H, C, env), hb = 50 * z, Yg = H - hb - 16 * z, Y = (v) => Yg - v * (Yg - 12 * z), xa = W * (wide ? 0.52 : 0.5), S = Math.max(1500 * z, W * 2.2), X = (q) => xa + (q - p) * S, q0 = p - xa / S, len = Math.min(86 * z, W * 0.24);
    const e = E(p), h = HH(p), gap = e - h, v = Math.sqrt(Math.max(gap, 0.02) / G0), dead = gap < GS + 0.02, slope = Math.atan2(Y(HH(p)) - Y(HH(p + 0.004)), 0.004 * S) / D2R, pitch = slope * 0.75 + 1.9 / (v * v);
    sky(g, 0, 0, W, Yg, C); hills(g, -((p * S * 0.25) % 500), Yg, W + 520, 42 * z, C); g.fillStyle = mix(C.bg, C.hyd, 0.24); g.fillRect(0, Yg, W, H - Yg); for (let i = 0; i < 26; i++) { const x = X(-0.1 + i * 0.055 + (i % 3) * 0.009); if (x > -30 && x < W + 30) (i % 4 ? tree : house)(g, x, Yg + 6 * z, (i % 4 ? 17 : 16) * z, C); }
    // ---- the flight so far: height under it, speed above it
    const N = 70, qs = Array.from({ length: N + 1 }, (_, i) => lerp(q0, p, i / N)), hl = qs.map((q) => [X(q), Y(HH(q))]), el = qs.map((q) => [X(q), Y(E(q))]); poly(g, [...el, ...hl.slice().reverse()], alpha(C.ctrl, 0.16)); line(g, hl, C.ink, 2.2);
    const cw = 13 * z, yh = Y(h), ye = Y(e); g.fillStyle = alpha(C.hyd, 0.42); g.fillRect(xa - cw, yh, 2 * cw, Yg - yh); g.fillStyle = alpha(C.ctrl, 0.6); g.fillRect(xa - cw, ye, 2 * cw, yh - ye); for (const y of [Yg, ye]) line(g, [[xa - cw * 1.5, y], [xa + cw * 1.5, y]], C.ink, 1.8);
    line(g, [...el, [W, ye]], C.accent, 3.6); line(g, [...qs.map((q) => [X(q), Y(E(q) - GS)]), [W, Y(e - GS)]], C.power, 2, { dash: [6, 5] });
    // the gap at cruise beside the present one
    const m = seg(p, 0.12, 0.2) * (1 - seg(p, 0.5, 0.53)); fade(g, m, () => { const x = xa + cw * 1.75; line(g, [[x, ye], [x, Y(e - G0)]], alpha(C.ctrl, 0.9), 2); for (let i = 0; i <= 4; i++) line(g, [[x - 4, Y(e - G0 * i / 4)], [x + 5, Y(e - G0 * i / 4)]], C.ctrl, 1.8); });
    side(g, xa, yh, len, pitch, C, { flip: true, prop: true, edge: dead ? C.power : undefined, turn: { elevator: -14 * (seg(p, 0.1, 0.14) - seg(p, 0.27, 0.3)) + 13 * (seg(p, 0.34, 0.38) - seg(p, 0.48, 0.51)) - 20 * (seg(p, 0.56, 0.78) - seg(p, 0.82, 0.84)) + 12 * (seg(p, 0.84, 0.86) - seg(p, 0.89, 0.93)) } }); T.keep([xa - len * 0.62, yh - len * 0.3, len * 1.24, len * 0.52]);
    // ---- names, then the hands: wheel and throttle, and the speed
    T("سقف الطاقة", W * (wide ? 0.72 : 0.84), ye, { at: "tb", d: 4, c: C.accent }); T("حد الانهيار", W * (wide ? 0.92 : 0.84), Y(e - GS), { at: "b", d: 5 * z, c: C.power }); if (gap > 0.13) T("السرعة", xa - cw, (ye + yh) / 2 - 8 * z, { at: "l", d: 8, c: C.ctrl }); T("الارتفاع", xa - cw, (yh + Yg) / 2 + 12 * z, { at: "l", d: 8, c: C.hyd });
    g.fillStyle = C.bg; g.fillRect(0, H - hb, W, hb); const y = H - hb * 0.5, th = p < 0.53 ? 0.62 : lerp(0.62, 0.04, seg(p, 0.53, 0.56)) + 0.96 * seg(p, 0.87, 0.91), bw = W * 0.24, one = (x, n, k, c) => { label(g, env.t(n), x + bw / 2, y - 11 * z, { s: T.fs, w: 600, c }); bar(g, x, y + 4 * z, bw, 11 * z, k, C, { c }); };
    one(W * 0.05, "السرعة", v / 1.15, dead ? C.power : C.ctrl); one(W * 0.71, "الخانق", th, C.accent); const pull = p > 0.1 && p < 0.28 ? 1 : p > 0.34 && p < 0.5 ? -1 : p > 0.56 && p < 0.82 ? 1 : p > 0.83 && p < 0.9 ? -1 : 0; label(g, env.t("المقود"), W / 2, y - 11 * z, { s: T.fs, w: 600, c: C.ink }); label(g, pull ? env.t(pull > 0 ? "سحب" : "دفع") : "•", W / 2, y + 10 * z, { s: T.fs + 1, w: 700, c: pull ? (dead ? C.power : C.ink) : C.muted });
  },
};
