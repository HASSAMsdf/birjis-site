// P118: the parasite drag rises with the airspeed, the induced drag falls. At every airspeed the two are stacked and the top of the stack draws the total: a valley. Its lowest place is where the two are equal, the best glide speed.
// The same aircraft in level flight rides above the marker: left of the valley the nose is high and it needs more thrust again.
import { cl, seg, lerp, alpha, split, z1, tags, side, sky, arrow, line, disc, box, fade } from "../draw.js";
const V0 = 0.6, V1 = 1.72, TOP = 3.6, para = (v) => v * v, ind = (v) => 1 / (v * v), sum = (v) => para(v) + ind(v);
const mark = (p) => (p < 0.18 ? lerp(V0, V1, seg(p, 0.01, 0.15)) : p < 0.37 ? lerp(V1, V0, seg(p, 0.19, 0.33)) : p < 0.62 ? lerp(V0, V1, seg(p, 0.4, 0.58)) : p < 0.8 ? lerp(V1, 1, seg(p, 0.62, 0.7)) : lerp(1, 0.66, seg(p, 0.81, 0.91)));
export default {
  id: "drag_valley", kind: "diagram", dur: 24,
  labels: { "المقاومة الطفيلية": "Parasite drag", "المقاومة المستحثة": "Induced drag", "المقاومة الكلية": "Total drag", "السرعة": "Airspeed", "المقاومة": "Drag", "الدفع اللازم": "Thrust needed", "أقل مقاومة": "Least drag", "أبطأ": "Slower", "أسرع": "Faster" },
  facts: ["speed.best_glide"],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), x0 = 30 * z, x1 = W - 16 * z, y0 = H - Math.max(27 * z, T.fs + 15), y1 = H * 0.36, X = (v) => lerp(x0 + 14 * z, x1 - 8 * z, (v - V0) / (V1 - V0)), Y = (d) => y0 - (y0 - y1) * d / TOP, up = seg(p, 0.36, 0.42), m = mark(p), crv = (f, a, b, c, w, o) => { const q = []; for (let i = 0; i <= 50; i++) { const v = lerp(a, b, i / 50); q.push([X(v), Y(f(v))]); } line(g, q, c, w, o); return q; };
    fade(g, 0.55, () => sky(g, 0, 0, W, H * 0.33, C)); arrow(g, x0, y0, x1 + 4, y0, C.muted, 1.8, 7); arrow(g, x0, y0, x0, y1 - 8, C.muted, 1.8, 7); T.keep([0, y0 + 2, 1, 1]);
    // the two kinds, then their sum
    const a = seg(p, 0.01, 0.15), b = seg(p, 0.19, 0.33), dim = p > 0.42 ? 0.75 : 1; if (a > 0) { crv(para, V0, lerp(V0, V1, a), alpha(C.sys, dim), 3); disc(g, X(lerp(V0, V1, a)), Y(para(lerp(V0, V1, a))), 4.5 * z, C.sys); } if (b > 0) { crv(ind, lerp(V1, V0, b), V1, alpha(C.ctrl, dim), 3); disc(g, X(lerp(V1, V0, b)), Y(ind(lerp(V1, V0, b))), 4.5 * z, C.ctrl); }
    if (up > 0) { const w = 9 * z, x = X(m), t = p < 0.62 ? m : V1; if (p > 0.4) crv(sum, V0, t, C.accent, 4); fade(g, up, () => { box(g, x - w, Y(para(m)), 2 * w, y0 - Y(para(m)), 0, alpha(C.sys, 0.45), C.sys, 1.4); box(g, x - w, Y(sum(m)), 2 * w, Y(para(m)) - Y(sum(m)), 0, alpha(C.ctrl, 0.45), C.ctrl, 1.4); disc(g, x, Y(sum(m)), 6 * z, C.accent, C.ink, 1.6); }); }
    // the lowest place
    const lo = seg(p, 0.69, 0.73); if (lo > 0) { line(g, [[x0, Y(2)], [X(1), Y(2)]], alpha(C.hyd, lo), 1.8, { dash: [5, 5] }); line(g, [[X(1), Y(2)], [X(1), y0]], alpha(C.hyd, lo), 1.8, { dash: [5, 5] }); disc(g, X(1), Y(2), 7 * z, C.hyd, C.ink, 1.6); }
    // the aircraft in level flight at that airspeed, thrust and drag the same length
    const hi = seg(p, 0.38, 0.42), D = p < 0.18 ? para(m) : p < 0.37 ? ind(m) : sum(m), len = Math.min(W * 0.28, H * 0.4), F = (d) => d * len * 0.15, ax = cl(X(m), len * 0.72 + F(3.3), W - len * 0.46 - F(3.3)), ay = H * 0.17, pitch = 1 + 8.5 * Math.max(0, ind(m) - 0.6);
    { side(g, ax, ay, len, pitch, C, { flip: true, prop: true }); const n = [ax + len * 0.42, ay], t = [ax - len * 0.68, ay]; if (hi > 0) fade(g, hi, () => arrow(g, n[0], n[1], n[0] + F(D), n[1], C.hyd, 4, 9)); const c = p < 0.18 ? C.sys : p < 0.37 ? C.ctrl : C.accent; arrow(g, t[0], t[1], t[0] - F(D), t[1], c, 4, 9); line(g, [[X(m), Y(D) - 10 * z], [lerp(X(m), ax, 0.8), ay + len * 0.24]], C.muted, 1.2, { dash: [3, 5] });
      if (hi > 0.6) { T("الدفع اللازم", n[0] + F(D) / 2, n[1], { at: "bt", d: 9, c: C.hyd }); T("المقاومة", t[0] - F(D) / 2, t[1], { at: "bt", d: 9, c: C.accent }); } }
    const wide = W > H * 1.3; if (a > 0.9) T("المقاومة الطفيلية", X(1.5), Y(para(1.5)), { at: p < 0.36 ? "l" : "b", d: p < 0.36 ? 12 : 26 * z, c: C.sys }); if (b > 0.9) T("المقاومة المستحثة", p < 0.36 ? X(0.8) : X(1.36), Y(ind(p < 0.36 ? 0.8 : 1.36)), { at: p < 0.36 ? "r" : "b", d: p < 0.36 ? 14 : 2, c: C.ctrl });
    if (p > 0.55 && p < 0.72 || p > 0.8) T("المقاومة الكلية", X(1.42), Y(sum(1.42)), { at: "l", d: 14, c: C.accent }); if (lo > 0.6 && p < 0.8) { T("أقل مقاومة", X(1), Y(2), { at: "t", d: 14, c: C.hyd }); }
    if (lo > 0.6) T(env.fact("speed.best_glide"), X(1), y0, { raw: true, at: "b", d: 5, c: C.hyd }); T("المقاومة", x0, y1 - 8, { at: "r", d: 8, c: C.muted, w: 500 }); T("أبطأ", x0 + 4, y0, { at: "b", d: 6, c: C.muted, w: 500 }); T("أسرع", x1 - 10 * z, y0, { at: "b", d: 6, c: C.muted, w: 500 }); if (lo < 0.6) T("السرعة", (x0 + x1) / 2, y0, { at: "b", d: 6, c: C.muted, w: 500 });
  },
};
