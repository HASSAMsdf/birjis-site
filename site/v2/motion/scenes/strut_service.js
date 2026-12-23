// E056: servicing the oleo strut in the lesson's order: weight off, air out, compress and fill, work the strut so that the trapped air leaves, inflate it extended and unloaded, then lower the aircraft.
// The fluid keeps its volume as the piston moves (level()). Our own sketch of the idea: the lengths are not the aircraft's.
import { cl, seg, lerp, alpha, mix, tags, fit, line, arrow, poly, box, disc, dial, side, ground, wheel, tick } from "../draw.js";
const LOW = 660, FULL = 1120, up = (p) => 1 - seg(p, 0.03, 0.1) + seg(p, 0.87, 0.93);     // up: how much of the aircraft's weight stands on the wheel
const ext = (p) => (p < 0.5 ? lerp(0.1, 0.86, seg(p, 0.04, 0.11)) - 0.86 * seg(p, 0.34, 0.39) + 0 : 0.8 * seg(p, 0.55, 0.585) - 0.8 * seg(p, 0.595, 0.63) + 0.8 * seg(p, 0.64, 0.67) - 0.8 * seg(p, 0.675, 0.7) + seg(p, 0.735, 0.77) - 0.5 * seg(p, 0.88, 0.95));
const vol = (p) => LOW + (FULL - LOW) * (0.9 * seg(p, 0.42, 0.5) + 0.1 * seg(p, 0.7, 0.725));
const level = (v, yp) => { const under = 24 * (yp - 36) + 544; return v >= under ? 36 - (v - under) / 24 : yp - (v - 544) / 24; };
export default {
  id: "strut_service", kind: "diagram", dur: 24,
  labels: { "الهواء": "Air", "السائل": "Fluid", "المكبس": "Piston", "الفتحة الضيقة": "Orifice", "صمام الهواء": "Air valve", "الضغط": "Pressure", "هواء محبوس": "Trapped air", "الامتداد": "Extension", "بلا حمل": "Unloaded", "عليها وزن": "Weight on" },
  facts: ["fluid.hydraulic", "strut.nose_pressure"],
  draw(g, W, H, p, C, env) {
    const T = tags(g, W, H, C, env), cut = W * 0.54, F = fit([0, 0, cut, H], 62, 122, 3), { s, P } = F, e = cl(ext(p), 0, 1), yp = 38 + 18 * e, yb = yp + 34, v = vol(p), yl = Math.max(14, level(v, yp)), wt = up(p), off = seg(p, 0.395, 0.42) - seg(p, 0.725, 0.745), pr = p < 0.5 ? 0.3 * (1 - seg(p, 0.19, 0.275)) : 0.62 * seg(p, 0.78, 0.85) + 0.2 * seg(p, 0.88, 0.95), metal = mix(C.panel, C.struct, 0.62), R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(...P(x, y), w * s, h * s); };
    // the ground comes up to the wheel when the aircraft is lowered
    const gy = lerp(121, yb + 21.6, wt); line(g, [[6, P(0, gy)[1]], [cut - 6, P(0, gy)[1]]], C.muted, 2.4); wheel(g, ...P(31, yb + 11.5), 10 * s, 0, C); line(g, [P(31, yb), P(39.5, yb + 3), P(39.5, yb + 11.5), P(31, yb + 11.5)], C.ink, 1.7 * s);
    // the air by its pressure, the fluid by its volume
    const air = alpha(C.sys, 0.1 + 0.55 * pr), oil = alpha(C.hyd, 0.62); R(19, 14, 24, Math.max(0, Math.min(yl, yp) - 14), air); if (yl > yp) R(23, yp, 16, yl - yp, air); if (yl < yp) R(19, yl, 24, yp - yl, oil); R(23, Math.max(yp, yl), 16, yb - Math.max(yp, yl), oil);
    if (yl > 14.2) line(g, [P(yl > yp ? 23 : 19, yl), P(yl > yp ? 39 : 43, yl)], C.hyd, 2);
    // the cylinder fixed in the aircraft, its plate with the narrow opening, the piston with its pin
    for (const x of [15, 43]) box(g, ...P(x, 10), 4 * s, 56 * s, 1, metal, C.ink, 1.3); box(g, ...P(15, 9.6), 13 * s, 4.4 * s, 1, metal, C.ink, 1.3); box(g, ...P(34, 9.6), 13 * s, 4.4 * s, 1, metal, C.ink, 1.3); for (const x of [19, 34.6]) box(g, ...P(x, 34.4), 8.4 * s, 3.2 * s, 1, metal, C.ink, 1.2); line(g, [P(7, 14), P(15, 20)], C.struct, 2.4 * s); line(g, [P(55, 14), P(47, 20)], C.struct, 2.4 * s);
    const shine = mix(C.struct, C.ink, 0.72); for (const x of [19.7, 39]) box(g, ...P(x, yp), 3.3 * s, (yb - yp) * s, 1, shine, C.bg, 1); box(g, ...P(19.7, yb - 3.2), 22.6 * s, 4 * s, 1, shine, C.bg, 1); poly(g, [P(29.4, yb - 3), P(32.6, yb - 3), P(31.6, yp - 5), P(30.4, yp - 5)], C.muted, C.ink, 1);
    // the air that is still in the oil: it climbs through the opening and leaves
    if (p > 0.47 && p < 0.7) for (let i = 0; i < 9; i++) { const t0 = 0.555 + (i % 5) * 0.022, u = cl((p - t0) / 0.05, 0, 1), y0 = yp + 4 + (i * 7) % 23, x0 = 25 + (i * 5) % 12, y = lerp(y0, yl, u); if (u < 1) disc(g, ...P(lerp(x0, 31 + (i % 3 - 1) * 1.6, cl(u * 2.4, 0, 1)), Math.max(y, 15)), (0.9 + (i % 3) * 0.35) * s, C.bg, C.ink, 1.3); }
    // the valve: on, opening, off for the fluid, on again
    const vy = 9.4 - 8.4 * off, vx = 31 + 13 * off; if (off < 0.98) fade2(g, 1 - 0.75 * off, () => { box(g, ...P(vx - 3, vy - 1), 6 * s, 5 * s, 1.5, C.accent, C.ink, 1.2); box(g, ...P(vx - 1.5, vy - 6.4), 3 * s, 5.6 * s, 1, C.accent, C.ink, 1.2); });
    if (p > 0.19 && p < 0.3) for (let i = 0; i < 7; i++) { const u = (p * 26 + i / 7) % 1; disc(g, ...P(31 - 3 - u * 17, 4.6 - Math.sin(i * 2.1) * 3 * u), (0.7 + 1.6 * u) * s, alpha(C.sys, 0.75 * (1 - u) * Math.max(0.35, Math.min(1, pr * 6)))); }
    if ((p > 0.42 && p < 0.5) || (p > 0.7 && p < 0.725)) { line(g, [P(31, 1), P(31, yl)], C.hyd, 2.4 * s); poly(g, [P(25, -1), P(37, -1), P(32.6, 6), P(29.4, 6)], alpha(C.ink, 0.25), C.ink, 1.4); }
    const mv = ext(p + 0.004) - ext(p - 0.004); if (Math.abs(mv) > 0.02 && p > 0.32 && p < 0.8) { const d = Math.sign(mv) * 6; arrow(g, ...P(52, yb - 4 - d), ...P(52, yb - 4 + d), C.accent, 3.4, 11); }
    T.keep([...P(15, 9), 32 * s, 58 * s]); T.keep([...P(19, 60), 24 * s, (yb + 22 - 60) * s]);
    // beside it: the aircraft, on its nosewheel or with the nose raised, and the pressure gauge
    const bw = W - cut, len = Math.min(bw * 0.9, H * 0.66), ax = cut + (bw - len) / 2 + len * 0.36, ay = H * 0.2, pit = 5 * (1 - wt) - (p < 0.5 ? 1.2 * wt : 0), Y = ay + ground(len); line(g, [[cut + 4, Y], [W - 6, Y]], C.muted, 1.6); side(g, ax, ay - (1 - wt) * len * 0.006, len, pit, C, { hi: { nose_gear_strut: C.accent, nose_wheel_tire: C.accent } }); T(wt > 0.5 ? "عليها وزن" : "بلا حمل", cut + bw * 0.3, Y, { at: "b", d: 3, c: wt > 0.5 ? C.ink : C.accent });
    const r = Math.min(bw * 0.3, H * 0.17), gx = cut + bw * 0.5, G = H * 0.68, on = seg(p, 0.1, 0.13) * (1 - seg(p, 0.33, 0.36)) + seg(p, 0.75, 0.78) * (1 - seg(p, 0.865, 0.885));
    if (on > 0.01) fade2(g, on, () => { dial(g, gx, G, r, pr, C, { arcs: [[0.57, 0.67, C.hyd]] }); T("الضغط", gx, G + r, { at: "b", d: 2, c: C.ink }); if (p > 0.5) T(env.fact("strut.nose_pressure"), gx, G - r, { at: "t", d: 2, c: C.hyd, raw: 1 }); });
    if (p > 0.42 && p < 0.72) { box(g, gx - r * 0.45, G - r * 0.75, r * 0.9, r * 1.6, 5, alpha(C.hyd, 0.5), C.ink, 1.6); box(g, gx - r * 0.2, G - r * 1.05, r * 0.4, r * 0.3, 2, C.muted, C.ink, 1.4); T(env.fact("fluid.hydraulic"), gx, G + r * 0.85, { at: "b", d: 4, c: C.hyd, raw: 1 }); }
    // names
    const N = (n, x, y, y2) => { line(g, [P(x, y), P(50, y2)], C.ink, 1.4); T(n, ...P(50, y2), { at: "r", d: 3, c: C.ink }); }, L = (n, x, y, c) => T(n, ...P(x, y), { at: "l", d: 5, c }); if (p < 0.15) { L("المكبس", 20, yb - 6, C.ink); N("الفتحة الضيقة", 33.6, 36.4, 46); } if (p > 0.15 && p < 0.33) T("صمام الهواء", ...P(35, 4), { at: "r", d: 5, c: C.accent }); if (p < 0.33 || p > 0.78) { T("الهواء", ...P(31, 24), { at: "c", d: 0, c: C.ink }); T("السائل", ...P(31, yp + 18), { at: "c", d: 0, c: C.ink }); } if (p > 0.505 && p < 0.6) N("هواء محبوس", 37, yp + 16, yp + 12);
    if (p > 0.94) { line(g, [P(47, 66), P(52, 66), P(52, yb), P(44, yb)], C.accent, 2); T("الامتداد", ...P(52, (66 + yb) / 2), { at: "rb", d: 6, c: C.accent }); tick(g, gx, G, r * 0.55, C); }
  },
};
function fade2(g, a, fn) { g.save(); g.globalAlpha *= cl(a, 0, 1); fn(); g.restore(); }
