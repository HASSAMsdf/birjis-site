// P172: the air as a sheet that slides over the land. The airplane draws a straight line on the sheet and another one on the ground; the sheet's own slide closes the wind triangle, true to scale (the wind a third of the
// true airspeed, from ahead and the left). Beside it the same flight from the seat: without correction the town slides off the glass, with the nose into the wind it stays still, away from the nose. Shares only, no speed is written.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, top, house, line, arrow, disc, box, poly, curve, sky, land, rr, fade, D2R } from "../draw.js";
const T0 = 120, W0 = 40 * Math.SQRT1_2, TH = Math.asin(W0 / T0), TOWN = 106;   // the wind goes to the left and down by W0; heading along the course, then TH to the left of it
export default {
  id: "air_sheet", kind: "flight", dur: 24,
  labels: { "المسار المطلوب": "Desired course", "البلدة": "Town", "الريح": "Wind", "في الهواء": "In the air", "فوق الأرض": "Over the ground", "زاوية الانجراف": "Drift angle", "زاوية التصحيح": "Correction angle", "من مقعدك": "From your seat", "المقدمة": "Nose" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), wide = W / H > 1.35, m = wide ? [0, 0, W * 0.63, H] : [0, 0, W, H * 0.6], v = wide ? [m[2] + 4, 0, W - m[2] - 4, H] : [0, m[3] + 4, W, H - m[3] - 4];
    const s = Math.min(m[2] / 152, m[3] / 76), ax = (m[2] - 152 * s) / 2 + 36 * s, ay = m[3] * 0.42, X = (x) => ax + x * s, Y = (y) => ay - y * s, P = (x, y) => [X(x), Y(y)];
    const two = p > 0.52, u = two ? segLin(p, 0.6, 0.82) : segLin(p, 0.08, 0.36), h = two ? TH * seg(p, 0.53, 0.59) : 0, wx = -W0 * u, wy = -W0 * u, px = wx + T0 * u * Math.cos(two ? TH : 0), py = wy + T0 * u * Math.sin(two ? TH : 0), sheet = 1 - seg(p, 0.47, 0.51) + seg(p, 0.52, 0.56);
    // the land, the course, the town
    g.save(); g.beginPath(); g.rect(...m); g.clip(); g.fillStyle = mix(C.bg, C.hyd, 0.2); g.fillRect(...m); for (const [a, b, c, d] of [[-30, 30, 34, 18], [18, -24, 26, 20], [66, 26, 30, 17], [70, -34, 40, 16], [-34, -36, 26, 14]]) { g.fillStyle = alpha(C.hyd, 0.13); g.fillRect(X(a), Y(b), c * s, d * s); }
    line(g, curve([P(30, 80), P(36, 34), P(50, 14), P(47, -12), P(58, -34), P(54, -90)], 8), mix(C.bg, C.ctrl, 0.6), 4 * s); line(g, [P(-40, 20), P(8, 34), P(130, 22)], alpha(C.muted, 0.6), 2.4);
    line(g, [P(0, 0), P(TOWN - 5, 0)], C.ink, 2, { dash: [8, 6] }); for (const [a, b, w] of [[-3, 3, 6], [4, 3.5, 5], [0, -2, 7], [6, -3, 6], [-5, -4, 5]]) house(g, X(TOWN + a), Y(b), w * s * 0.9, C); disc(g, X(0), Y(0), 5 * z, C.bg, C.ink, 2.4);
    // the sheet of air: a net that slides, with a pin in it where the airplane began
    fade(g, sheet, () => { const c = alpha(C.ctrl, 0.42), q = 19 * s, M = (a) => ((a % q) + q) % q, ox = M(X(wx) - m[0]), oy = M(Y(wy)); for (let x = ox - q; x < m[2] + q; x += q) line(g, [[x, 0], [x, m[3]]], c, 1.2); for (let y = oy - q; y < m[3] + q; y += q) line(g, [[0, y], [m[2], y]], c, 1.2); });
    // the first flight stays as a shadow of the second
    const L = 25 * s * (wide ? 0.85 : 1), old = seg(p, 0.86, 0.9), track = (a, b, c, w) => line(g, [P(0, 0), P(a, b)], c, w); if (two) fade(g, old * 0.75, () => { track(T0 - W0, -W0, C.accent, 2.4); top(g, X(T0 - W0), Y(-W0), L, 90, C, { fill: mix(C.panel, C.muted, 0.6), edge: C.muted }); });
    if (u > 0.02) fade(g, two ? 1 : 1 - seg(p, 0.49, 0.52), () => { arrow(g, X(0), Y(0), X(wx), Y(wy), C.sys, 3.4, 11); line(g, [P(wx, wy), P(px, py)], C.ctrl, 3); track(px, py, C.accent, 4); disc(g, X(wx), Y(wy), 4.5 * z, C.bg, C.ctrl, 2.4); });
    // the angle at the start: from the heading (thin) to the ground track
    const an = two ? seg(p, 0.8, 0.84) : seg(p, 0.34, 0.38) * (1 - seg(p, 0.47, 0.5)), a0 = two ? -TH : 0, a1 = two ? 0 : Math.atan2(W0, T0 - W0), R = 50 * s; fade(g, an, () => { if (two) line(g, [P(0, 0), P(70 * Math.cos(TH), 70 * Math.sin(TH))], C.ink, 1.6); g.beginPath(); g.moveTo(X(0), Y(0)); g.arc(X(0), Y(0), R, a0, a1); g.closePath(); g.fillStyle = alpha(C.ink, 0.28); g.fill(); g.beginPath(); g.arc(X(0), Y(0), R, a0, a1); g.lineWidth = 3; g.strokeStyle = C.ink; g.stroke(); });
    fade(g, two || p < 0.5 ? 1 : 0, () => top(g, X(px), Y(py), L, 90 - h / D2R, C, { hi: { wing: C.ink, fuselage: C.ink } })); g.restore();
    // names on the map
    T.keep([X(px) - L * 0.5, Y(py) - L * 0.5, L, L]); if (p < 0.33 || (p > 0.52 && p < 0.79)) T("المسار المطلوب", X(66), Y(0), { at: "t", d: 5 }); if (p < 0.12) T("البلدة", X(TOWN), Y(-5), { at: "b", d: 6 }); if (p > 0.18 && p < 0.34) T("الريح", X(wx), Y(wy), { at: "b", d: 9, c: C.sys });
    if (an > 0.5 && !two) { T("زاوية الانجراف", X(50), Y(0), { at: "t", d: 5 }); T("الريح", X(-W0 * 0.62), Y(-W0 * 0.45), { at: "l", d: 6, c: C.sys }); T("في الهواء", X(18), Y(-W0), { at: "b", d: 5, c: C.ctrl }); T("فوق الأرض", X(70), Y(-19), { at: "t", d: 3, c: C.accent }); }
    if (an > 0.5 && two) { T("زاوية التصحيح", X(46), Y(13), { at: "t", d: 5 }); if (p < 0.88) T("الريح", X(-W0 * 0.62), Y(-W0 * 0.45), { at: "l", d: 6, c: C.sys }); T("في الهواء", X(20), Y(-16), { at: "b", d: 10, c: C.ctrl }); T("فوق الأرض", X(66), Y(0), { at: "t", d: 5, c: C.accent }); }
    // from the seat: 36 degrees to each side; the town where it really stands from the nose
    g.save(); g.beginPath(); g.rect(...v); g.clip(); const cx = v[0] + v[2] / 2, hy = v[1] + v[3] * 0.46, k = v[2] / 2 / (36 * D2R), b = Math.atan2(-py, TOWN - px) + 0; sky(g, v[0], v[1], v[2], hy - v[1], C); land(g, v[0], hy, v[2], v[3], C);
    for (let i = -5; i <= 5; i++) line(g, [[cx + i * 16 * z, hy], [cx + i * v[2] * 0.36, v[1] + v[3]]], alpha(C.hyd, 0.22), 1.4); const tx = cx + (h - b) * k, far = Math.hypot(TOWN - px, py), hs = cl(620 / far, 5, 30) * z * (wide ? 0.95 : 1); if (Math.abs(tx - cx) < v[2] * 0.7) for (const [a, d, w] of [[-1.1, 0, 0.9], [1.1, 0.06, 0.85], [0.1, 0.12, 1.15]]) house(g, tx + a * hs, hy + 3 * z + d * hs, w * hs, C);
    if (Math.abs(tx - cx) >= v[2] * 0.6 && !two) { const ex = v[0] + v[2] * 0.13; arrow(g, ex + 24 * z, hy + 20 * z, ex, hy + 20 * z, C.ink, 3, 10); }
    line(g, [[cx, hy - v[3] * 0.24], [cx, hy + v[3] * 0.16]], C.accent, 2.2, { dash: [5, 5] }); poly(g, curve([[v[0], v[1] + v[3] * 0.84], [cx - v[2] * 0.26, v[1] + v[3] * 0.78], [cx, v[1] + v[3] * 0.66], [cx + v[2] * 0.26, v[1] + v[3] * 0.78], [v[0] + v[2], v[1] + v[3] * 0.84]], 8).concat([[v[0] + v[2], H + 4], [v[0], H + 4]]), mix(C.panel, C.struct, 0.35), C.muted, 2);
    for (const q of [-1, 1]) line(g, [[cx + q * v[2] * 0.47, v[1] + v[3] * 0.86], [cx + q * v[2] * 0.4, v[1] - 4]], mix(C.panel, C.struct, 0.5), 8 * z); g.restore(); box(g, v[0] + 1, v[1] + 1, v[2] - 2, v[3] - 2, 4, null, C.line, 2);
    T("من مقعدك", cx, v[1] + v[3] * 0.92, { at: "c", c: C.muted }); if (Math.abs(tx - cx) < v[2] * 0.36) T.keep([tx - 2 * hs, hy - hs, 4 * hs, hs * 1.3]); if (Math.abs(tx - cx) >= v[2] * 0.6 && !two) T("البلدة", v[0] + v[2] * 0.13 + 12 * z, hy + 20 * z, { at: "b", d: 9 }); T("المقدمة", cx, hy - v[3] * 0.24, { at: "t", d: 2, c: C.accent });
  },
};
