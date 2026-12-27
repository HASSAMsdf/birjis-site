// E211: which way the oil goes. On the real parts, seen from behind: cold oil goes from the pump past the valve straight to the filter; hot oil goes through a hose, the cooler and the other hose. Beside them a cut through the
// valve: its element grows with the oil's heat and shuts the short way. Then two faults with one and the same reading: a valve stuck open with a clean cooler, and a sound valve with a choked cooler.
import { cl, seg, lerp, alpha, mix, tags, line, disc, box, arrow, curve, label, z1 } from "../draw.js";
const FIT = ["oil_cooler_bypass_valve", "oil_cooler_hose", "oil_cooler", "oil_filter_element"], CAM = { c: [2.9864, 1.354, 0.1821], s: [0.1644, 0.244, 0.4218], dir: [-1, 0.3, 0.5], k: 0.95, fov: 28 };
// ways in centimetres forward, up and right of the engine's middle: from the pump to the valve; the short way; the long one: out, through the cooler, back, on to the filter
const WAY = ["-39,-6,3 -39,0,6 -40,5.4,11", "-40,5.4,11 -40.6,6.4,6 -42.6,6.2,2.6 -45,6,0", "-40,5.4,11 -41,6.7,15 -44.1,6.2,17.4 -44.6,4.7,18 -43.6,.2,18.4 -36,-2,17.6 -33,-2,19.4 -33.6,-1,29 -33.6,-2.5,37 -33.6,-8.5,37 -33.6,-9.5,29 -33,-9,19.4 -36,-9,17.6 -43.4,-6,17.1 -45.9,0,15.9 -45.6,5.3,15.5 -42.7,6.5,14.2 -40.4,6.9,10 -41,6.8,6 -42.8,6.4,2.6 -45,6,0"].map((w) => w.split(" ").map((t) => t.split(",").map((v, i) => +v / 100 + [3.3761, 1.37, 0][i])));
const eye = ({ c, s, dir: d, k, fov }, W, H) => { const h = Math.tan(fov * Math.PI / 360), A = W / H, m = Math.hypot(...d), n = d.map((v) => v / m), q = Math.hypot(n[0], n[2]), r = Math.max(s[1] / 2 / h, Math.max(s[0], s[2]) / 2 / h / A, Math.hypot(...s) * 0.42 / h / Math.max(1, A)) * k + Math.min(s[0], s[2]) / 2;
  return (v) => { const [f, u, t] = v.map((e, i) => e - c[i]), z = (r - f * n[0] - u * n[1] - t * n[2]) * h; return [W * (0.5 + (f * n[2] - t * n[0]) / q / z / A / 2), H * (0.5 - (u * q - (f * n[0] + t * n[2]) * n[1] / q) / z / 2)]; }; };
const heat = (p) => 0.08 + 0.5 * seg(p, 0.16, 0.44) + 0.36 * (seg(p, 0.67, 0.76) - seg(p, 0.81, 0.84) + seg(p, 0.88, 0.95)), stuck = (p) => seg(p, 0.63, 0.67) * (1 - seg(p, 0.81, 0.84)), choke = (p) => seg(p, 0.84, 0.88), gapOf = (p) => Math.max(1 - seg(heat(p), 0.26, 0.55), stuck(p));
export default {
  id: "oil_cooler_choice", kind: "flow", dur: 30, three: "aircraft",
  labels: { "المرشح": "Filter", "المبرّد": "Cooler", "صمام التجاوز": "Bypass valve", "من المضخة": "From the pump", "إلى المرشح": "To the filter", "إلى المبرّد": "To the cooler", "من المبرّد": "From the cooler", "يتمدد بالحرارة": "Grows with heat", "حرارة الزيت": "Temperature", "عالق مفتوحاً": "Stuck open", "مبرّد مسدود": "Choked cooler", "الهواء": "Air", "الطريق القصير": "The short way" },
  facts: [], rect: (W, H) => [0, 22 * z1(W, H), W, H * 0.58 - 22 * z1(W, H)],
  view: (p) => ({ only: [...FIT, "oil_pump_gears"], ghost: ["accessory_housing", "oil_filter"], cam: { fit: FIT, ...CAM } }),
  over(g, W, H, p, C, env) {
    const z = z1(W, H), hA = H * 0.58, up = 22 * z, T = tags(g, W, H, C, env), E0 = eye(CAM, W, hA - up), E = (v) => { const q = E0(v); return [q[0], q[1] + up]; }, th = heat(p), gap = gapOf(p), ch = choke(p) > 0.5, bad = th > 0.8;
    const cold = C.fuel, hot = C.accent, oil = mix(cold, hot, seg(th, 0.15, 0.5)), cool = ch ? oil : mix(oil, C.sys, 0.85), t = p * 30;
    // a way of the oil: its line and the drops on it
    const flow = (Q, c, c2, a, v, w, n) => { if (a < 0.03) return; const N = Q.length - 1, hue = (u) => (c2 ? mix(c, c2, seg(u, 0.3, 0.55)) : c); for (let i = 0; i < N; i++) line(g, [Q[i], Q[i + 1]], alpha(hue(i / N), 0.5 * a), w); for (let i = 0; i < n; i++) { const u = ((i + t * v) / n) % 1; disc(g, ...Q[Math.round(u * N)], w * 0.62, alpha(mix(hue(u), C.ink, 0.55), a)); } };
    const P = WAY.map((w) => curve(w.map(E), 8)), w3 = 4.4 * z;
    flow(P[0], oil, 0, 1, 1.1, w3, 3); flow(P[1], oil, 0, gap, 1.1, w3, 3); const go = 1 - gap; flow(P[2], oil, cool, go, 1.1, w3, 16);
    // the air that comes through the cooler towards us; or the dust that shuts it out
    const L = (f, u, r) => E([3.3761 + f, 1.37 + u, r]); for (let i = 0; i < 6; i++) { const u = -0.02 - 0.065 * (i % 2), r = 0.225 + 0.055 * (i >> 1), k = (t * 0.6 + i * 0.37) % 1, q = L(-0.36 - 0.07 * k, u, r); if (!ch) arrow(g, ...L(-0.345, u, r), ...q, alpha(C.ink, Math.sin(k * Math.PI)), 3.4 * z, 10 * z); }
    if (ch) for (let i = 0; i < 90; i++) disc(g, ...L(-0.344, -0.053 + 0.06 * Math.sin(i * 2.4), 0.297 + 0.066 * Math.cos(i * 1.7)), (2 + (i % 3)) * z, mix(C.bg, C.caution, 0.42));
    T("المرشح", ...L(-0.449, 0.06, 0), { at: "t", d: 26 * z, c: C.muted }); T(ch ? "مبرّد مسدود" : "المبرّد", ...L(-0.34, 0.03, 0.3), { at: "t", d: 12 * z, c: ch ? C.power : C.ink, w: 700 }); T("صمام التجاوز", ...L(-0.41, 0.11, 0.15), { at: "t", d: 5 * z, w: 700 }); if (p < 0.16) T("الطريق القصير", ...P[1][14], { at: "b", d: 24 * z, c: cold }); if (!ch) T("الهواء", ...L(-0.42, -0.085, 0.225), { at: "l", d: 4 * z });
    // ---- the valve, cut
    g.fillStyle = C.panel; g.fillRect(0, hA, W, H - hA); const s = Math.min(W / 350, (H - hA) / 146), X = (x) => W / 2 + (x - 175) * s, Y = (y) => (hA + H) / 2 + (y - 73) * s, metal = mix(C.panel, C.struct, 0.55), full = (c) => mix(C.panel, c, 0.5), left = full(oil), right = full(gap > 0.5 ? oil : cool);
    const cut = (x, y, w, h, c) => box(g, X(x), Y(y), w * s, h * s, 0, c);
    box(g, X(14), Y(34), 252 * s, 78 * s, 9 * s, metal, C.struct); cut(34, 50, 138, 46, left); cut(180, 50, 74, 46, right); cut(168, 62, 16, 22, gap > 0.06 ? left : right);
    cut(62, 94, 18, 34, left); cut(128, 18, 18, 34, left); cut(196, 18, 18, 34, right); cut(226, 94, 18, 34, right); 
    // the element: held at the left, it grows; on its end the disc that meets the seat
    const e = 166 - 20 * gap, n = 9, z0 = 34, zg = (k) => Array.from({ length: n * 2 + 1 }, (_, i) => [X(z0 + (e - 14 - z0) * i / (n * 2)), Y(73 + k * (i % 2 ? 13 : 8))]); g.beginPath(); [...zg(-1), ...zg(1).reverse()].forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.closePath(); g.fillStyle = mix(C.panel, th > 0.4 ? hot : C.ink, 0.6); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 1.5 * s; g.stroke();
    line(g, [[X(e - 14), Y(73)], [X(e), Y(73)]], C.ink, 5 * s); box(g, X(e - 1), Y(57), 6 * s, 32 * s, 2 * s, C.sys, C.ink, 1.3);
    const I = (a) => curve(a.map(([x, y]) => [X(x), Y(y)]), 8), w4 = 4 * s, F = [[71, 126], [71, 100], [90, 92], [132, 91]]; flow(I(F), oil, 0, 1, 1.1, w4, 4); flow(I([[132, 91], [158, 94], [174, 74], [200, 74], [235, 92], [235, 126]]), oil, 0, gap, 1.1, w4, 5); flow(I([[132, 91], [152, 86], [150, 56], [137, 50], [137, 20]]), oil, 0, go, 1.1, w4, 4); flow(I([[205, 20], [205, 56], [222, 74], [235, 92], [235, 126]]), cool, 0, go, 1.1, w4, 5);
    const N = (k, x, y, c) => label(g, env.t(k), X(x), Y(y), { s: T.fs, w: 600, c }); N("من المضخة", 71, 137, oil); N("إلى المرشح", 223, 137, gap > 0.5 ? oil : cool); N("إلى المبرّد", 118, 9, go > 0.5 ? oil : C.muted); N("من المبرّد", 220, 9, go > 0.5 ? cool : C.muted); if (stuck(p) > 0.5) N("عالق مفتوحاً", 84, 42, C.power); else if (p > 0.2 && p < 0.62) N("يتمدد بالحرارة", 84, 42, C.ink);
    // the thermometer
    const tc = bad ? C.power : oil; box(g, X(303), Y(24), 14 * s, 92 * s, 7 * s, C.bg, C.muted, 1.5); box(g, X(306), Y(27 + 86 * (1 - th)), 8 * s, 86 * th * s, 4 * s, tc); disc(g, X(310), Y(116), 11 * s, tc, C.muted, 1.5); line(g, [[X(321), Y(27 + 86 * 0.2)], [X(329), Y(27 + 86 * 0.2)]], C.power, 3 * s); N("حرارة الزيت", 311, 137, C.muted);
  },
};
