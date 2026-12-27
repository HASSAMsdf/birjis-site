// E173: one stone and the real 172S, seen from its left side. Standing still at full throttle the low disc draws the stone up (AFH p. 2-21, IM p. 4-24), the blade hurls it back and it
// meets the leading edge of the horizontal stabilizer; close up, the nick and the crowded lines of pull; then the throttle opened slowly while the airplane already rolls; last, the ground swept first.
// The stones are drawn larger than life. Metres: forward, up, right.
import { cl, seg, lerp, alpha, mix, z1, tags, line, poly, box, arrow, lens, tick, person, plunger, fade, curve, D2R } from "../draw.js";
const TG = Math.tan(8 * D2R), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), unit = (a) => a.map((v) => v / Math.hypot(...a)), dir = [0.34, 0.03, -1], fr = (v) => v - Math.floor(v), PI = Math.PI, N = [...Array(41).keys()], isW = (W, H) => W > H * 1.35;
const NEAR = { fit: ["spinner", "nose_wheel_tire", "windshield"], c: [3.206, 0.955, 0], s: [2, 1.91, 1.014], k: 1.5, key: "n" }, FAR = { fit: ["spinner", "wingtip", "horizontal_stabilizer"], side: "L", c: [0.625, 1.4925, -1.975], s: [7.17, 1.335, 6.95], k: 0.92, key: "f" };
const cam = (p) => (p > 0.285 && p < 0.64 ? FAR : NEAR), rect = (W, H) => { const e = isW(W, H), h = Math.round(H * (e ? 0.78 : 0.86)), w = Math.min(W, h * 2.2); return [(W - w) / 2, Math.round(H * (e ? 0.16 : 0.2)), w, h]; };
// the same camera as the 3D view: a point in metres to px
const proj = ([X, Y, W, H], { c, s, k }) => { const A = W / H, d = unit(dir), r = Math.max(s[1] / 2, Math.max(s[0], s[2]) / 2 / A, Math.hypot(...s) * 0.42 / Math.max(1, A)) / TG * k + Math.min(s[0], s[2]) / 2, rt = unit([d[2], 0, -d[0]]), up = [d[1] * rt[2], d[2] * rt[0] - d[0] * rt[2], -d[1] * rt[0]]; return (...q) => { const w = q.map((e, i) => e - c[i]), m = (r - dot(w, d)) * TG; return [X + (dot(w, rt) / (m * A) + 1) / 2 * W, Y + (1 - dot(w, up) / m) / 2 * H]; }; };
const HX = 3.85, HY = 1.37, R = 0.965, run = (p) => seg(p, 0.13, 0.16) * (1 - seg(p, 0.45, 0.47)) + seg(p, 0.64, 0.7) * (1 - seg(p, 0.815, 0.83));
export default {
  id: "stone_journey", kind: "model", dur: 26, three: "aircraft", rect,
  labels: { "طرف الشفرة": "Blade tip", "الخانق": "Throttle", "الطائرة واقفة": "Standing still", "الأثر الأول": "First mark", "الأثر الثاني": "Second mark", "حزّ": "Nick", "بداية شق": "A crack starts", "خطوط الشد": "Lines of pull", "تتدحرج أولاً": "Rolls first", "خلف المروحة": "Behind the propeller", "المحرك متوقف": "Engine stopped" },
  facts: ["dim.prop_ground_clearance"],
  view(p) { return { anim: { propeller: 0.19 }, move: { propeller_tip: [0, -30, 0] }, ghost: run(p) > 0.45 ? ["propeller"] : [], cam: { ...cam(p), dir, fov: 16 } }; },
  over(g, W, H, p, C, env) {
    const v = cam(p), near = v === NEAR, z = z1(W, H), T = tags(g, W, H, C, env), P = proj(rect(W, H), v), r = run(p), L = (x, y = 0) => P(x, y, -1.4), u = L(0)[1] - L(0, 1)[1], gy = L(1)[1], d = 4.2 * cl((p - 0.655) / 0.175, 0, 1) ** 1.5, sw = p > 0.83 ? seg(p, 0.86, 0.95) : 0, rest = mix(C.struct, C.ink, 0.35), ln = (a, c, w) => line(g, a, c, w * z);
    const stone = (x, y, q, c, i = 2) => poly(g, [0, 1, 2, 3, 4].map((k) => { const a = k * 1.257 + i, w = q * z * (0.8 + 0.35 * fr(i * 0.37 + k * 0.61)); return [x + w * Math.cos(a), y + w * 0.8 * Math.sin(a)]; }), c, alpha(C.bg, 0.7), 1), hero = (x, y) => stone(x, y, near ? 7 : 5, C.accent);
    // the ground and its gravel
    box(g, 0, gy, W, H - gy, 0, mix(C.bg, C.struct, 0.2)); ln([[0, gy], [W, gy]], mix(C.bg, C.struct, 0.6), 1.6);
    for (let i = 0; i < 60; i++) { const x = -7 + fr((i * 9.888 - d + 160) / 16) * 16, X = L(sw && x > 2.9 ? lerp(x, 9, sw) : x)[0]; stone(X, gy + (0.1 + 0.8 * fr(i * 0.755)) * (near ? 28 : 17) * z, (near ? 4.6 : 3) * (0.6 + 0.5 * fr(i * 0.31)), rest, i); }
    // the propeller: its tips, or the turning disc
    const D = (a, k = R) => P(HX, HY + k * Math.sin(a), k * Math.cos(a)), tip = D(-PI / 2), [tx, ty] = tip; if (r > 0.45) { poly(g, N.map((i) => D(i * PI / 20)), alpha(C.ink, 0.12), alpha(C.ink, 0.45), 1.4); for (let i = 0; i < 6; i++) ln([D(0, 0), D(p * 286 + i * 1.05)], alpha(C.ink, 0.13), 3); } else for (const s of [-PI / 2, PI / 2]) ln([D(s, 0.89), D(s)], C.struct, near ? 3.4 : 1.6);
    const kn = (v) => { plunger(g, W / 2, 34 * z, 11 * z, 1 - v, C, C.ink); T("الخانق", W / 2 + 10 * z, 34 * z, { at: "r", d: 8 * z }); };
    if (p < 0.13) { const x = tx - 18 * z; ln([tip, [x - 8 * z, ty]], C.ink, 1.4); arrow(g, x, gy - 12 * z, x, ty + 1, C.accent, 2.4 * z, 8 * z); arrow(g, x, ty + 12 * z, x, gy - 1, C.accent, 2.4 * z, 8 * z); T(env.fact("dim.prop_ground_clearance"), x, (ty + gy) / 2, { at: "l", d: 9 * z, raw: true, c: C.accent }); T("طرف الشفرة", x - 16 * z, ty, { at: "t", d: 7 * z }); hero(tx, gy); }
    else if (p < 0.285) { kn(seg(p, 0.13, 0.17)); T("الطائرة واقفة", ...L(1.6), { at: "b", d: 12 * z }); for (const s of [-1, 1]) { const q = curve([[tx + s * 48 * z, gy - 3 * z], [tx + s * 24 * z, gy - 7 * z], [tx + s * 12 * z, ty + 12 * z]]), n = q.length; ln(q, alpha(C.ctrl, r), 2); arrow(g, ...q[n - 5], ...q[n - 1], alpha(C.ctrl, r), 2 * z, 9 * z); } hero(tx, lerp(gy, ty + 2, seg(p, 0.165, 0.235))); }
    else if (p < 0.64) {
      const B = P(-3.42, 0.98, -0.95), k = seg(p, 0.3, 0.385), f = seg(p, 0.4, 0.45), way = (v) => [lerp(tx, B[0], v), lerp(ty, B[1], v) + Math.sin(v * PI) * 5 * z], hit = (q, t) => { for (let i = 0; i < 8; i++) { const c = Math.cos(i * PI / 4) * z, s = Math.sin(i * PI / 4) * z; ln([[q[0] + 5 * c, q[1] + 5 * s], [q[0] + 11 * c, q[1] + 11 * s]], C.power, 2.2); } if (p < 0.47) T(t, ...q, { at: "b", d: 30 * z, c: C.power }); }; hit(tip, "الأثر الأول");
      if (p < 0.47) { const s = way(k); line(g, N.map((i) => way(k * i / 40)), C.accent, 2.2 * z, { dash: [5, 5] }); if (k >= 1) hit(B, "الأثر الثاني"); hero(s[0] + 9 * z * f, lerp(s[1], gy, f * f)); }
      else { const Q = isW(W, H) ? H * 0.17 : 70 * z, q = Q / 70, x = W * 0.43, y = Q + 6, e = x - 26 * q, n = 24 * q, c = seg(p, 0.54, 0.6), o = seg(p, 0.47, 0.5); ln([tip, [x - Q * 0.6, y + Q * 0.8]], C.ink, 1.6);
        fade(g, o, () => lens(g, x, y, Q, C, () => { const b = [[e, y - Q], [e, y - 13 * q], [e + n, y], [e, y + 13 * q], [e, y + Q]]; poly(g, [...b, [x + Q, y + Q], [x + Q, y - Q]], mix(C.panel, C.struct, 0.75)); ln(b, C.ink, 2);
          for (let i = 0; i < 7; i++) { const X = e + (7 + i * 13) * q, m = Math.max(0, n + (4 + i * 4) * q - X + e); ln(N.map((j) => [X + m * Math.exp(-(((j - 20) / 4.5) ** 2)), y + (j / 20 - 1) * Q]), i < 3 ? C.accent : C.ctrl, 2); }
          if (c) ln([[e + n, y], [e + n + 9 * q * c, y + 3 * q * c], [e + n + 24 * q * c, y - 2 * q * c]], C.power, 3); }));
        if (o > 0.7) { T("حزّ", e, y, { at: "l", d: 5 * q }); T("خطوط الشد", x + Q * 0.75, y - Q * 0.62, { at: "r", d: 8 * q, c: C.ctrl }); if (c > 0.3) T("بداية شق", x + 22 * q, y, { at: "r", d: Q - 14 * q, c: C.power, lead: true }); } }
    } else if (p < 0.83) {
      kn(seg(p, 0.655, 0.8)); const x = W * 0.7, y = H * 0.21, k = seg(p, 0.66, 0.72), s = L(5.2 - d)[0]; if (k) { arrow(g, x, y, x - 54 * z * k, y, C.hyd, 4 * z, 12 * z); T("تتدحرج أولاً", x, y, { at: "r", d: 8 * z, c: C.hyd }); }
      hero(s, gy + 2 * z); if (p > 0.765) T("خلف المروحة", s, gy, { at: "b", d: 14 * z, c: C.accent });
    } else {
      const x = lerp(3.4, 4.32, sw), f = L(4.82), b = L(x)[0], h = 0.07 * u, y = gy - 0.2 * u, q = [f[0] + 0.13 * u, f[1] - 0.95 * u]; hero(L(Math.max(3.85, x + 0.16))[0], gy - 3 * z); person(g, ...f, 1.75 * u, C, { vest: C.hyd, reach: q }); ln([q, [b, y]], C.struct, 4); poly(g, [[b - h, y], [b + h, y], [b + 2 * h, gy + 2], [b - 2 * h, gy + 2]], C.struct, C.ink, 1);
      T("المحرك متوقف", ...P(HX, 2.35, 0), { at: "tr", d: 10 * z }); if (sw >= 1) tick(g, tx + 14 * z, gy + 18 * z, 11 * z, C);
    }
  },
};
