// P188: only time removes alcohol, and the U.S. rule has two doors. Above, the alcohol in the blood over the hours: it rises fast and falls on a straight line; coffee, a shower and a bed fall on that line and do not bend it.
// Below, the pilot walks to his airplane: the first door opens with the hours, the second with the level. Behind both he still has a hangover, and he waits. The line has no scale but the two limits of the rule.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, line, box, disc, poly, label, tick, cross, side, ground, land, sky, person, run, fade, arrow } from "../draw.js";
const U8 = 0.42, UL = 0.7, LIM = 0.2, TM = (p) => 0.07 * segLin(p, 0.03, 0.1) + 0.35 * segLin(p, 0.15, 0.41) + 0.28 * segLin(p, 0.57, 0.68) + 0.2 * segLin(p, 0.77, 0.89) + 0.07 * segLin(p, 0.9, 0.96), LV = (u) => (u < 0.07 ? Math.sin((u / 0.07) * 1.5708) : Math.max(0, 1 - (u - 0.07) / 0.7875)), HG = (u) => 0.34 * seg(u, 0.38, 0.62) * (1 - seg(u, 0.76, 0.94));
export default {
  id: "two_gates", kind: "diagram", dur: 24,
  labels: { "تركيز الكحول": "Alcohol level", "الحد": "Limit", "الخُمار": "Hangover", "لا شيء يسرّعه": "Nothing speeds it up", "الساعات": "Hours", "التركيز": "Level", "ينتظر": "He waits" },
  facts: ["reg.alcohol_hours", "reg.alcohol_bac"],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), u = TM(p), HRS = C.sys, LEV = C.accent, HAN = mix(C.muted, C.ink, 0.5), ah = H * 0.55, x0 = 16 * z, x1 = W - 16 * z, y0 = ah - 14 * z, y1 = 30 * z, X = (v) => lerp(x0, x1, v), Y = (v) => lerp(y0, y1, v);
    // ---- the hours and the level
    line(g, [[x0, y0], [x1, y0]], C.muted, 1.6); for (let i = 0; i <= 16; i++) line(g, [[X(i * U8 / 8), y0], [X(i * U8 / 8), y0 + (i % 8 ? 4 : 8) * z]], C.muted, 1.3);
    const pts = (f, a, b) => { const o = []; for (let i = 0; i <= 80; i++) { const v = lerp(a, b, i / 80); o.push([X(v), Y(f(v))]); } return o; }, L = pts(LV, 0, u); if (u > 0.002) { poly(g, [...L, [X(u), y0], [x0, y0]], alpha(LEV, 0.2)); line(g, L, LEV, 3.6); } if (u > 0.38) { const h = pts(HG, 0.38, u); poly(g, [...h, [X(u), y0]], alpha(HAN, 0.34)); line(g, h, HAN, 2.4, { dash: [5, 4] }); }
    line(g, [[x0, Y(LIM)], [x1, Y(LIM)]], LEV, 2, { dash: [7, 5] }); const o1 = seg(p, 0.41, 0.45), o2 = seg(p, 0.68, 0.72); line(g, [[X(U8), y0], [X(U8), y1 - 4 * z]], HRS, o1 ? 3 : 2, { dash: [7, 5] });
    // coffee, a shower, a bed: each falls on the line, the line stays straight
    const icon = (i, v, a, f) => { const q = seg(p, a, a + 0.05), out = 1 - seg(p, 0.42, 0.45); if (!q || !out) return; const r = 12 * z, y = Y(LV(v)) - 17 * z - (1 - q) * 26 * z; fade(g, Math.min(1, q * 2) * out, () => { g.save(); g.translate(X(v) + 9 * z, y); g.scale(z, z); f(); g.restore(); }); T.keep([X(v) - r, y - r, 2.6 * r, 2 * r]); };
    icon(0, 0.15, 0.18, () => { box(g, -8, -5, 14, 12, 3, C.ink); g.beginPath(); g.arc(7, 1, 4, -1.4, 1.4); g.strokeStyle = C.ink; g.lineWidth = 2.2; g.stroke(); for (const s of [-4, 1]) line(g, [[s, -8], [s + 2, -11], [s, -14]], C.muted, 1.6); });
    icon(1, 0.25, 0.25, () => { line(g, [[-9, 9], [-9, -11], [3, -11], [3, -7]], C.ink, 2.4); poly(g, [[-3, -7], [9, -7], [12, -3], [-6, -3]], C.ink); for (const s of [-3, 3, 9]) line(g, [[s, 0], [s - 1, 8]], C.ctrl, 1.8, { dash: [3, 3] }); });
    icon(2, 0.35, 0.32, () => { line(g, [[-13, -7], [-13, 9]], C.ink, 2.4); box(g, -13, 0, 28, 6, 2, C.ctrl); line(g, [[15, 9], [15, 1]], C.ink, 2.4); box(g, -11, -5, 9, 5, 2, C.ink); });
    if (u > 0 && p < 0.97) disc(g, X(u), Y(LV(u)), 5.5 * z, LEV, C.bg, 2);
    T.keep([x0, y1, X(0.1) - x0, y0 - y1]); label(g, env.fact("reg.alcohol_hours"), X(U8), y1 - 15 * z, { s: T.fs + 1, w: 700, c: HRS }); label(g, env.fact("reg.alcohol_bac"), x1, Y(LIM) - 11 * z, { s: T.fs + 1, w: 700, c: LEV, a: "right" }); T.keep([X(U8) - 34 * z, y1 - 24 * z, 68 * z, 18 * z]);
    if (p < 0.42) { T("الحد", X(0.74), Y(LIM), { at: "t", d: 4, c: LEV });  if (p > 0.34) T("لا شيء يسرّعه", X(0.18), Y(0.42), { at: "c", c: C.muted }); } if (p > 0.05) T("تركيز الكحول", X(U8), Y(0.86), { at: "r", d: 9 * z, c: LEV }); if (p > 0.8) T("الخُمار", X(0.62), Y(HG(0.62)), { at: "t", d: 30 * z, c: HAN });
    // ---- the way to the airplane
    const gy = H - 24 * z, by = ah + 10 * z; sky(g, 0, by, W, gy - by, C, { top: 0.05, low: 0.3 }); land(g, 0, gy, W, H - gy, C); run(g, 0, gy + 1, W, C, 5 * z); const len = Math.min(W * 0.27, (gy - by) * 1.9), px = W - len * 0.66; side(g, px, gy - ground(len), len, 0, C, {});
    const dh = Math.min(50 * z, (gy - by) * 0.52), door = (x, c, o, t, dr) => { const w = 7 * z; box(g, x - w / 2, gy - dh * (1 + o * 0.86), w, dh, 2, mix(C.panel, o > 0.5 ? C.hyd : c, 0.75), o > 0.5 ? C.hyd : c, 1.6); for (const s of [-1, 1]) line(g, [[x + s * (w / 2 + 3 * z), gy], [x + s * (w / 2 + 3 * z), gy - dh - 4]], C.muted, 3 * z); const sw = 62 * z, sh = 24 * z, sy = gy - dh - sh; box(g, x - sw / 2, sy, sw, sh, 5, C.bg, o > 0.5 ? C.hyd : c, 2); label(g, env.t(t), x, sy + sh / 2, { s: Math.min(T.fs, 14), w: 700, c: o > 0.5 ? C.hyd : c, mw: sw - 6 }); if (o > 0.5) tick(g, x + sw / 2 - 1, sy, 7 * z, C); else if (dr) cross(g, x + sw / 2 - 1, sy, 7 * z, C, C.caution); };
    const G1 = W * 0.27, G2 = W * 0.5; door(G1, HRS, o1, "الساعات", p > 0.14); door(G2, LEV, o2, "التركيز", p > 0.14);
    const a1 = seg(p, 0.05, 0.13), a2 = seg(p, 0.455, 0.52), a3 = seg(p, 0.715, 0.76), a4 = seg(p, 0.94, 0.985), me = lerp(lerp(lerp(lerp(W * 0.09, G1 - 24 * z, a1), G2 - 41 * z, a2), W * 0.65, a3), px - len * 0.08, a4), mv = [a1, a2, a3, a4].some((v) => v > 0.01 && v < 0.99), well = seg(p, 0.89, 0.93), ph = dh * 0.94; fade(g, 1 - seg(p, 0.985, 0.999) * 0.4, () => person(g, me, gy, ph, C, { walk: mv ? p * 260 : 0, c: well > 0.5 ? C.hyd : null }));
    // the hangover over his head, a watch while he waits
    if (p > 0.5 && well < 1) fade(g, (1 - well) * seg(p, 0.5, 0.55), () => { const hx = me, hyy = gy - ph - 9 * z; for (let i = 0; i < 3; i++) { const a = p * 40 + i * 2.1; disc(g, hx + Math.cos(a) * 11 * z, hyy + Math.sin(a) * 3.5 * z, 2.6 * z, HAN); } g.beginPath(); g.ellipse(hx, hyy, 11 * z, 3.5 * z, 0, 0, 7); g.strokeStyle = alpha(HAN, 0.6); g.lineWidth = 1.4; g.stroke(); });
    if (p > 0.77 && p < 0.9) T("ينتظر", me, gy - ph - 14 * z, { at: "t", d: 4, c: HAN }); if (p > 0.955) tick(g, px + len * 0.1, gy - len * 0.42, 9 * z, C);
  },
};
