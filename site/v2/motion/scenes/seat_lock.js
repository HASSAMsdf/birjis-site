// E012: the pilot's seat on its rail. A pin in a round hole holds it; wear makes the hole oval and the pin moves in it; the takeoff acceleration lets the seat run aft, the hands pull the wheel with them and the
// nose rises. Last: what the inspection asks for. Nose to the left everywhere; under the cabin the rail drawn large, from above and cut along its length.
import { seg, alpha, mix, split, z1, tags, fit, sky, land, wind, line, arrow, disc, box, poly, rr, spring, tick, cross, D2R } from "../draw.js";
const insp = (p) => p > 0.78, oval = (p) => seg(p, 0.18, 0.3), out = (p) => (insp(p) ? 0 : seg(p, 0.44, 0.54)), slide = (p) => (insp(p) ? 0 : seg(p, 0.56, 0.7)), go = (p) => (insp(p) ? 0 : seg(p, 0.35, 0.42));
export default {
  id: "seat_lock", kind: "diagram", dur: 22,
  labels: { "مسمار القفل": "Locking pin", "ثقب بيضاوي": "Oval hole", "ثقب مستدير": "Round hole", "تسارع الإقلاع": "Takeoff acceleration", "المقعد ينزلق": "The seat slides", "عجلة التحكم": "Control wheel", "المصدّ": "Stop", "من الأعلى": "From above", "سكة المقعد": "Seat rail" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.57), z = z1(W, H), T = tags(g, W, H, C, env), wide = B[0] > 0, a = go(p), sl = slide(p), k = p * 2600 * z * a, met = mix(C.panel, C.struct, 0.7), F0 = fit(A, wide ? 160 : 200, 122, 0), s = F0.s, F = { X: (x) => F0.X(x - (wide ? 28 : 0)), Y: F0.Y };
    // the cabin cut open, on the runway; it turns nose up when the wheel is pulled
    g.save(); g.beginPath(); g.rect(...A); g.clip(); const gy = F.Y(112); sky(g, A[0], A[1], A[2], gy - A[1], C); land(g, A[0], gy, A[2], A[3], C); if (a > 0.02) wind(g, [A[0], gy + 2, A[2], A[1] + A[3] - gy], 0, k, alpha(C.ink, 0.5 * a), { n: 16, len: 26 * a }); 
    g.translate(F.X(150), F.Y(104)); g.rotate(7 * seg(p, 0.62, 0.74) * (insp(p) ? 0 : 1) * D2R); g.scale(s, s); g.translate(-150, -104);
    const x0 = sl * 30, whl = Math.min(x0, 15), skin = mix(C.panel, C.ink, 0.12);
    disc(g, 148, 106, 8, mix(C.bg, C.struct, 0.35), C.muted, 0.8); disc(g, 24, 107, 7, mix(C.bg, C.struct, 0.35), C.muted, 0.8); line(g, [[24, 107], [26, 92]], C.muted, 2.4);
    poly(g, [[-20, 58], [46, 50], [70, 14], [96, 9], [220, 9], [220, 104], [30, 104], [-20, 92]], skin, C.muted, 1); poly(g, [[50, 49], [71, 17], [96, 12], [220, 12], [220, 60], [52, 60]], mix(C.bg, C.ctrl, 0.2)); line(g, [[33, 55], [33, 101]], C.struct, 1.8);
    poly(g, [[33, 53], [55, 49], [55, 73], [50, 76], [33, 76]], mix(C.panel, C.struct, 0.35), C.muted, 0.8); poly(g, [[46, 90], [51, 78]], null, C.struct, 2.4);
    // the rail with its two stops
    box(g, 72, 96, 108, 4.5, 1, met, C.muted, 0.7); for (let i = 0; i < 12; i++) box(g, 80 + i * 8.2, 96, 2.6, 2.4, 0, C.bg); for (const x of [70, 178]) box(g, x, 91.5, 4, 9, 1, insp(p) ? C.accent : C.struct, C.ink, 0.6);
    // the wheel, then the seat with the pilot, moved aft together
    line(g, [[55, 63], [76 + whl, 63]], C.struct, 2.2); line(g, [[77 + whl, 53], [75 + whl, 63], [77 + whl, 73]], sl > 0.05 ? C.accent : C.ink, 3);
    g.translate(x0, 0); const seat = mix(C.panel, C.sys, 0.45), man = mix(C.panel, C.ink, 0.75); for (const x of [98, 122]) disc(g, x, 95, 2.2, C.struct, C.ink, 0.6); box(g, 95, 85, 31, 8, 2, seat, C.sys, 0.8); poly(g, [[118, 86], [126, 86], [137, 45], [130, 43]], seat, C.sys, 0.8);
    line(g, [[116, 79], [91, 75], [70, 93]], man, 7); line(g, [[70, 93], [64, 90]], man, 4); line(g, [[117, 78], [123, 52]], man, 11); disc(g, 121, 37, 7.5, man); line(g, [[122, 54], [100 - (x0 - whl) * 0.6, 69 - (x0 - whl) * 0.3], [77 + whl - x0, 62]], mix(C.panel, C.ink, 0.55), 4);
    line(g, [[104, 92], [104, 96 - out(p) * 3]], C.accent, 2.4, { cap: "butt" }); g.restore();
    if (a > 0.3) { arrow(g, A[0] + A[2] * 0.42, A[1] + 22 * z, A[0] + A[2] * 0.14, A[1] + 22 * z, C.ctrl, 4, 13); if (sl < 0.3) T("تسارع الإقلاع", A[0] + A[2] * 0.28, A[1] + 27 * z, { at: "b", d: 3, c: C.ctrl }); }
    if (sl > 0.4) { arrow(g, F.X(wide ? 152 : 158), F.Y(66), F.X(186), F.Y(69), C.power, 4, 13); T("المقعد ينزلق", Math.min(F.X(168), A[0] + A[2] - 74 * z), F.Y(66), { at: "b", d: 10, c: C.power }); T("عجلة التحكم", F.X(94), F.Y(38), { at: "t", d: 8, c: C.accent }); }
    // the rail drawn large: from above (the shape of the holes) and cut along its length (what the pin does)
    g.fillStyle = C.bg; g.fillRect(...B); line(g, wide ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 1.5); const pit = B[2] / (wide ? 3.6 : 4.4), r = Math.min(pit * (wide && H > 300 ? 0.25 : 0.21), B[3] * 0.11), y1 = B[1] + B[3] * (wide ? 0.27 : 0.21), y2 = B[1] + B[3] * (wide ? 0.68 : 0.79), h = r * 1.15, wo = oval(p), I = insp(p), cx = B[0] + B[2] * 0.36;
    const hx = (i) => cx + (i - 1) * pit, el = (i) => (i === 1 ? wo * r * 0.85 : 0), slot = (i) => { const e = el(i); rr(g, hx(i) - r - e, y1 - r, 2 * (r + e), 2 * r, r); };
    box(g, B[0] - 4, y1 - r * 1.75, B[2] + 8, r * 3.5, 0, met, C.muted, 1.3); for (let i = 0; i < 5; i++) { slot(i); g.fillStyle = C.bg; g.fill(); g.strokeStyle = i === 1 && wo > 0.1 ? C.power : C.ink; g.lineWidth = i === 1 && wo > 0.1 ? 2.4 : 1.2; g.stroke(); }
    g.save(); g.beginPath(); g.rect(...B); g.clip(); let q = B[0] - 5; for (let i = 0; i < 6; i++) { const e = i < 5 ? el(i) : 0, L = i < 5 ? hx(i) - r - e : B[0] + B[2] + 5; if (L > q) box(g, q, y2, L - q, h, 0, met, C.muted, 1.3); q = hx(i) + r + e; }
    const rock = (p > 0.2 && p < 0.35 ? Math.sin((p - 0.2) * 125) : 0) * el(1) * 0.9, px = I ? hx(2) : hx(1) + rock + el(1) * 0.95 * a + sl * pit * 1.55, up = I ? 0 : (1 - seg(p, 0.03, 0.12)) * r * 2.2 + out(p) * h * 1.12, pw = r * 0.86;
    { const hy = y2 - r * 3.4; box(g, px - r * 1.7, hy, r * 3.4, r * 2.1, 4, mix(C.panel, C.sys, 0.45), C.sys, 1.4); spring(g, px, hy + 3, px, y2 - r * 1.05 - up * 0.6, 3, pw * 0.55, C.ink, 1.5); box(g, px - pw, y2 - r * 1.1 - up, pw * 2, r * 1.1 + h * 1.05, [2], C.accent, C.ink, 1.4); disc(g, px, y1, pw, up > h ? alpha(C.accent, 0.35) : C.accent, C.ink, 1.4); }
    g.restore();
    for (const y of [y1 - r * 1.75, y2]) T.keep([B[0], y, B[2], r * 1.2]);
    if (I) { cross(g, hx(1), y1, r * 0.62, C); for (const i of [0, 3]) tick(g, hx(i), y1, r * 0.62, C); T("ثقب بيضاوي", hx(1), y1 + r * 1.75, { at: "b", d: 4, c: C.power }); T("ثقب مستدير", hx(3), y1 + r * 1.75, { at: "b", d: 4, c: C.hyd }); T("المصدّ", F.X(180), F.Y(91), { at: "t", d: 7, c: C.accent }); }
    else { T(wo > 0.15 ? "ثقب بيضاوي" : "ثقب مستدير", wide ? hx(1) : hx(1) - r * (1.1 + 0.9 * (1 - sl)), y1 + r * (wide ? 1.75 : 2.5), { at: wide ? "b" : "l", d: 4, c: wo > 0.15 ? C.power : C.ink }); if (sl < 0.05 || sl > 0.75) T("مسمار القفل", px + (sl > 0.3 ? -1 : 1) * r * 1.7, y2 - r * 2.4, { at: sl > 0.3 ? "l" : "r", d: 8, c: C.accent }); }
    if (p < 0.34) T("سكة المقعد", F.X(158), F.Y(94), { at: "t", d: 5, c: C.muted });
  },
};
