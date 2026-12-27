// E257: one oil hose fitted from start to finish. The nut turned with one wrench drags the hose end round and the printed line winds; a second wrench holds the end and the line stays straight;
// a hose too short bends at the edge of its fittings and creases, the right one leaves them straight and bends wide; the engine shakes with its cooler and swings the hose onto a fixed edge, a cushioned clamp keeps it clear.
import { seg, lerp, alpha, mix, fit, z1, tags, path, curve, line, box, disc, poly, cross, tick, fade, at, PI2 } from "../draw.js";
export default {
  id: "hose_fit_up", kind: "diagram", dur: 28,
  labels: { "علبة الملحقات": "Accessory housing", "مبرّد الزيت": "Oil cooler", "الخط المطبوع": "Printed line", "الصامولة": "Nut", "طرف الخرطوم": "Hose end", "مفتاح ثانٍ يمسك": "Second wrench holds", "التواء": "Twist", "انحناءة حادة": "Sharp bend", "جزء مستقيم": "Straight piece", "انحناءة واسعة": "Wide bend", "حافة معدنية": "Metal edge", "احتكاك": "Chafing", "مشبك مبطن": "Cushion clamp", "جزء حر": "Free length" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), wide = W / H > 1.35, E = wide ? 500 : 340, F = fit([0, 0, W, H], E, 306, 2), { s, X, Y, P } = F, A = (x, y, w, h, r, c, e = C.ink) => box(g, X(x), Y(y), w * s, h * s, r * s, c, e, 1.3 * z);
    const st = p < 0.14 ? 0 : p < 0.33 ? 1 : p < 0.51 ? 2 : p < 0.72 ? 3 : p < 0.855 ? 4 : 5, tw = 19 * (seg(p, 0.17, 0.29) - seg(p, 0.33, 0.37)), k = seg(p, 0.52, 0.57) - seg(p, 0.605, 0.66), sh = seg(p, 0.73, 0.76), w0 = Math.sin(p * 331), dx = 4 * sh * w0, dy = 6 * sh * w0, hold = seg(p, 0.855, 0.89), metal = mix(C.panel, C.struct, 0.7), dark = mix(C.panel, C.struct, 0.35), sw = seg(p, 0.76, 0.83);
    const a0 = wide ? 120 : 92, ax = a0 + dx, bx = E - a0 + dx, mx = E / 2, ex = mx - 12;
    // the engine's housing on the left, the cooler on the right: both ride on the engine and shake together
    A(ax - 74, -30 + dy, 148, 74, 8, dark, C.muted); A(ax - 14, 44 + dy, 28, 12, 1, metal); A(bx - 66, -30 + dy, 150, 74, 3, dark, C.muted); for (let i = 0; i < 12; i++) line(g, [P(bx - 58 + i * 12, dy - 2), P(bx - 58 + i * 12, 40 + dy)], alpha(C.ink, 0.35), 2 * z); A(bx - 14, 44 + dy, 28, 12, 1, metal);
    // the metal edge under the hose, and the post that carries the clamp
    fade(g, seg(p, 0.7, 0.735), () => poly(g, [P(ex - 14, 310), P(ex - 5, 250), P(ex, 244), P(ex + 5, 250), P(ex + 14, 310)], metal, C.ink, 1.4 * z));
    // the hose: a wide U, straight at both ends; the short one is a shallow U that turns at the very edge of its fittings
    const a = [ax, 100 + dy], b = [bx, 100 + dy], R = bx - ax, low = lerp(228, 170, k) + (dy * 0.85) * (1 - hold) - 3 * hold, st1 = lerp(156, 118, k), pull = wide ? 0.2 : 0.13, u1 = (v) => a0 + R * v + dx * (1 - hold);
    const L = path(curve([a, [ax, 110 + dy], [ax + 1 + 7 * k, st1 + dy * 0.7], [u1(lerp(pull * 0.55, 0.16, k)), lerp(194, 146, k) + dy * 0.8], [u1(lerp(0.27, 0.32, k)), lerp(low - 8, low - 6, k)], [u1(0.5), low], [u1(lerp(0.73, 0.68, k)), lerp(220, 164, k) + dy * 0.85 * (1 - hold)], [u1(lerp(1 - pull * 0.55, 0.84, k)), lerp(194, 146, k) + dy * 0.8], [bx - 1 - 7 * k, st1 + dy * 0.7], [bx, 110 + dy], b].map((q) => P(...q)), 10)), r = 11 * s, N = L.part(0, 1);
    line(g, N, C.ink, 2 * r, { cap: "butt" }); line(g, N, mix(C.panel, C.struct, 0.5), 2 * r - 2.6 * z, { cap: "butt" });
    // the printed line: its angle round the hose is the twist, all of it at the near end, none at the held far end
    let run = [], hid = false; const end = () => { line(g, run, hid ? alpha(C.power, 0.38) : tw > 1 ? C.power : C.accent, (hid ? 2 : 3.6) * z); run = run.slice(-1); }; for (let i = 0; i <= 180; i++) { const u = i / 180, q = tw * (1 - u), e = L.at(u), d = Math.sin(q) * r * 0.84; if (Math.cos(q) < 0 !== hid) { end(); hid = !hid; } run.push([e.x + Math.sin(e.a) * d, e.y - Math.cos(e.a) * d]); } end();
    // the creases of the short hose
    if (k > 0.1) for (const [u, m] of [[0.1, 1], [0.9, -1]]) for (const j of [-1, 0, 1]) { const e = L.at(u + j * 0.022), n = [Math.sin(e.a), -Math.cos(e.a)], o = m * (n[0] * m > 0 ? 1 : -1); line(g, [[e.x + n[0] * r * o, e.y + n[1] * r * o], [e.x - n[0] * r * 0.35 * o * k, e.y - n[1] * r * 0.35 * o * k]], C.power, 2.6 * z); }
    // the two metal ends: the nut, then the socket that belongs to the hose; the flats of the near side pass to the right as the nut is tightened
    const end2 = (x, y, tn, ts) => { for (const [w, t0, h, t] of [[19, 54, 23, tn], [14, 77, 35, ts]]) { A(x - w, t0 + y, 2 * w, h, 2, metal); for (let i = 0; i < 6; i++) { const q = i * PI2 / 6 + t; if (Math.cos(q) > 0) line(g, [P(x + Math.sin(q) * w, t0 + y + 1), P(x + Math.sin(q) * w, t0 + y + h - 1)], alpha(C.ink, 0.7), 1.3 * z); } } }; end2(ax, dy, 4 * seg(p, 0.17, 0.29) + 4 * seg(p, 0.38, 0.47), tw * 0.3); end2(bx, dy, 0, 0);
    // a wrench seen along the hose: its handle swings past the reader from left to right; q is its angle out of the paper
    const wr = (y, w, q, c, L0) => { const x = ax + Math.sin(q) * L0; poly(g, [P(ax, y - 7), P(ax, y + 7), P(x, y + 5), P(x, y - 5)], c, C.ink, 1.3 * z); A(ax - w - 4, y - 8, 2 * w + 8, 16, 5, c); disc(g, X(x), Y(y), 5.5 * s, c, C.ink, 1.3 * z); }, go = (u) => -0.1 + 1.05 * (u >= 1 ? 1 : (u * 3) % 1);
    fade(g, seg(p, 0.14, 0.165) - seg(p, 0.31, 0.33), () => wr(65, 19, go(seg(p, 0.17, 0.29)), C.accent, 84)); fade(g, seg(p, 0.35, 0.375) - seg(p, 0.5, 0.52), () => { wr(65, 19, go(seg(p, 0.38, 0.47)), C.accent, 84); wr(95, 14, -0.95, C.sys, 92); });
    // the chafed spot, then the clamp with its cushion on a post
    if (st === 4 && sw > 0) line(g, L.part(0.43, 0.51).map(([x, y]) => [x, y + r - 2 * z]), C.power, 5 * z * sw);
    const m = L.at(0.63), cy = (m.y - F.oy) / s, qx = (m.x - F.ox) / s; fade(g, hold, () => { A(qx - 5, cy + 12, 10, 310 - cy, 1, metal); at(m.x, m.y, m.a, () => { box(g, -10 * s, -17 * s, 20 * s, 34 * s, 5 * s, metal, C.ink, 1.3 * z); box(g, -13 * s, -14 * s, 26 * s, 28 * s, 3 * s, C.sys, C.ink, 1.3 * z); }, g); });
    // the names
    const mid = L.at(0.5), top = Y(112 + 20); T.keep([X(ax - 20), Y(44), 40 * s, 70 * s]); T.keep([X(bx - 20), Y(44), 40 * s, 70 * s]);
    T("علبة الملحقات", X(ax), Y(16 + dy), { at: "c", c: C.muted, bg: null }); T("مبرّد الزيت", X(bx), Y(16 + dy), { at: "c", c: C.muted, bg: dark });
    if (st === 0) { T("الصامولة", X(ax + 19), Y(66), { at: "r", d: 7 }); T("طرف الخرطوم", X(ax + 14), Y(95), { at: "r", d: 7 }); T("الخط المطبوع", mid.x, mid.y, { at: "t", d: 24 * s, c: C.accent, lead: true }); }
    if (st === 1 && tw > 3) T("التواء", mid.x, mid.y, { at: "t", d: 22 * s, c: C.power }); if (st === 1 || st === 2) T("الصامولة", X(ax - 24), Y(65), { at: "l", d: 5, c: C.accent }); if (st === 2 && p > 0.36) { T("مفتاح ثانٍ يمسك", X(ax + 20), Y(98), { at: "r", d: 5, c: C.sys }); if (p > 0.46) tick(g, mid.x, mid.y - 34 * s, 12 * z, C); }
    if (st === 3 && k > 0.6) { T("انحناءة حادة", X(ax + 8), Y(124), { at: "l", d: 24 * s, c: C.power }); cross(g, mid.x, mid.y - 34 * s, 12 * z, C); }
    if (st === 3 && k < 0.2 && p > 0.6) { line(g, [P(ax + 18, 114), P(ax + 26, 114), P(ax + 26, 157), P(ax + 18, 157)], C.hyd, 2 * z); T("جزء مستقيم", X(ax + 26), Y(136), { at: "r", d: 6, c: C.hyd }); T("انحناءة واسعة", mid.x, mid.y, { at: "t", d: 20 * s, c: C.hyd }); }
    if (st >= 4) { T("حافة معدنية", X(ex - 12), Y(286), { at: "l", d: 8, c: C.muted }); if (sw > 0.4 && st === 4) T("احتكاك", X(ex), mid.y, { at: "t", d: 20 * s, c: C.power }); } if (hold > 0.6) { T("مشبك مبطن", X(qx + 12), Y(cy + 38), { at: "r", d: 8, c: C.sys }); T("جزء حر", X(ax + 14), Y(160), { at: "r", d: 14, c: C.hyd }); }
  },
};
