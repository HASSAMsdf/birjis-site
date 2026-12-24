// E013: one spot of oil under the cowling, two sources. The wet trace is followed upward: to a rocker cover's gasket (it only drips), or to a crack in the oil line to the cooler (the pump pushes the oil out).
// Above the 3D engine from its right side inside the cowling, under it how much oil stays in the engine in each case. Nose to the right.
import { seg, lerp, alpha, mix, split, z1, tags, line, disc, tank, path, tick, label } from "../draw.js";
const CAM = { fit: ["cowling_baffling"], dir: [0.12, 0.06, 1], k: 0.86, fov: 28 }, ENG = ["crankcase", "cylinder_assembly", "oil_sump_screen", "accessory_housing", "engine_mount", "firewall", "exhaust_riser", "muffler_heat_shroud", "intake_pipe", "oil_cooler", "oil_filter", "magnetos", "rocker_box_cover", "propeller", "spinner"];
// a point of the aircraft [forward, up, right] in metres on the 3D picture: the app's own camera (186r) once more, for the box c, s of the fitted parts
const eye = (c, s, { dir: d, k, fov }, b) => { const h = Math.tan(fov * Math.PI / 360), A = b[2] / b[3], m = Math.hypot(...d), n = d.map((v) => v / m), q = Math.hypot(n[0], n[2]), r = Math.max(s[1] / 2 / h, Math.max(s[0], s[2]) / 2 / h / A, Math.hypot(...s) * 0.42 / h / Math.max(1, A)) * k + Math.min(s[0], s[2]) / 2;
  return (f, u, t) => { const w = [f - c[0], u - c[1], t - c[2]], z = (r - w[0] * n[0] - w[1] * n[1] - w[2] * n[2]) * h; return [b[0] + b[2] * (0.5 + (w[0] * n[2] - w[2] * n[0]) / q / z / A / 2), b[1] + b[3] * (0.5 - (w[1] * q - (w[0] * n[0] + w[2] * n[2]) * n[1] / q) / z / 2)]; }; };
const closed = (p) => p < 0.17 || (p > 0.8 && p < 0.91), one = (p) => p > 0.36 && p < 0.565, two = (p) => p > 0.565 && p < 0.79;
export default {
  id: "oil_source", kind: "model", dur: 24, three: "aircraft",
  labels: { "بقعة زيت": "Oil spot", "أثر رطب حديث": "Fresh wet trace", "غبار زيتي قديم": "Old oily dust", "حشوة غطاء الأذرع": "Rocker cover gasket", "شق في خط زيت": "Crack in an oil line", "خط الزيت": "Oil line", "الزيت في المحرك": "Oil in the engine", "تشغيل المحرك": "Engine run", "لا تسرب جديد": "No new leak", "يقطر ببطء": "Drips slowly", "يُدفع بالمضخة": "Pushed out by the pump" },
  facts: [],
  rect: (W, H) => split(W, H, 0.62)[0],
  view: (p, C) => ({ anim: { propeller: seg(p, 0.8, 0.9) * 7 }, ghost: closed(p) ? [] : ["cowling_baffling"], only: [...(closed(p) ? ["propeller", "spinner"] : ENG), "cowling_baffling", "fuselage", "nose_gear_strut", "nose_gear_fork", "nose_wheel_tire"], glow: one(p) ? { rocker_box_cover: C.accent } : {}, cam: CAM }),
  over(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.62), z = z1(W, H), T = tags(g, W, H, C, env), P = eye([3.338, 1.075, 0], [0.936, 0.97, 1.057], CAM, A), wide = B[0] > 0, oil = C.accent, k = p * 1500 * z, cl = closed(p), last = p > 0.79, spot = P(3.02, 0.72, 0.4);
    // the two ways down to the same spot: from the aft right rocker cover, and from the line between the engine and the cooler
    const ga = [P(3.23, 1.41, 0.5), P(3.2, 1.2, 0.5), P(3.13, 0.95, 0.46), spot], ho = [P(3.12, 1.27, 0.2), P(3.09, 1.17, 0.3), P(3.03, 1.13, 0.3), P(2.98, 1.19, 0.3), P(2.96, 1.37, 0.29)], cr = P(3.03, 1.13, 0.3), li = [cr, P(3.02, 0.95, 0.36), spot];
    if (!cl) { line(g, ho, C.bg, 9 * z); line(g, ho, two(p) ? C.accent : mix(C.panel, C.struct, 0.9), 6 * z); }
    const drops = (pts, n, r, v) => { const q = path(pts); for (let i = 0; i < n; i++) { const m = q.at(((i / n) + v / q.len) % 1); disc(g, m.x, m.y, r, oil); } };
    if (!last) { g.beginPath(); g.ellipse(spot[0], spot[1], 15 * z, 8 * z, -0.12, 0, 7); g.fillStyle = mix(C.bg, oil, 0.75); g.fill(); g.strokeStyle = alpha(C.ink, 0.5); g.lineWidth = 1; g.stroke(); }
    if (!cl && !last) { const o = P(3.62, 1, 0.35); for (const [x, y, r] of [[0, 0, 11], [9, 5, 8], [-8, 6, 7], [2, 9, 9]]) disc(g, o[0] + x * z, o[1] + y * z, r * z, alpha(mix(C.panel, oil, 0.28), 0.85)); if (p < 0.36) T("غبار زيتي قديم", o[0], o[1] + 14 * z, { at: "br", d: 10, c: C.muted }); }
    // the trace is climbed from the spot, then each source by itself
    const up = seg(p, 0.19, 0.31); if (p > 0.17 && p < 0.36) for (const q of [ga, li]) { const w = path([...q].reverse()), e = w.at(up); line(g, w.part(0, up), oil, 3.4 * z, { dash: [7 * z, 6 * z] }); if (up > 0.96) { disc(g, e.x, e.y, 10 * z, C.bg, oil, 2); label(g, env.lang === "en" ? "?" : "؟", e.x, e.y, { s: 14 * z, w: 700, c: oil }); } }
    if (one(p)) { line(g, ga, alpha(oil, 0.55), 2.4 * z); drops(ga, 3, 3.4 * z, k * 0.35); } if (two(p)) { line(g, li, oil, 5 * z); drops(li, 9, 4 * z, k); for (let i = 0; i < 8; i++) { const a = -2.4 + i * 0.62, u = (i * 0.37 + p * 22) % 1; disc(g, cr[0] + Math.cos(a) * u * 20 * z, cr[1] + Math.sin(a) * u * 15 * z, 2.2 * z, alpha(oil, 1 - u)); } line(g, [[-9, -7], [-2, 1], [2, -4], [9, 6]].map(([a, b]) => [cr[0] + a * z, cr[1] + b * z]), C.power, 3.4); }
    if (p < 0.17) T("بقعة زيت", spot[0] + 12 * z, spot[1], { at: "rb", d: 10, c: oil }); else if (p < 0.36) T("أثر رطب حديث", spot[0] + 14 * z, spot[1] + 3 * z, { at: "rb", d: 8, c: oil });
    if (one(p)) T("حشوة غطاء الأذرع", ga[0][0] + 8 * z, ga[0][1] + 24 * z, { at: "r", d: 10, c: oil }); if (two(p)) T("شق في خط زيت", cr[0] + 14 * z, cr[1], { at: "r", d: 12, c: C.power });
    if (last && cl) T("تشغيل المحرك", ...P(3.4, 1.2, 0.5), { at: "c", c: C.ink }); if (p > 0.93) { for (const q of [ga[0], cr]) tick(g, q[0], q[1], 9 * z, C); T("لا تسرب جديد", spot[0], spot[1], { at: "rb", d: 6, c: C.hyd }); }
    // how much oil the engine keeps in each case
    line(g, wide ? [[B[0], 12], [B[0], H - 12]] : [[12, B[1]], [W - 12, B[1]]], C.line, 1); const cw = wide ? B[2] : B[2] / 2, ch = wide ? B[3] / 2 : B[3], apart = seg(p, 0.345, 0.385);   // one engine, one level; then the two cases beside each other
    [["شق في خط زيت", "يُدفع بالمضخة", 1 - 0.93 * seg(p, 0.58, 0.77), two(p) || p > 0.77, C.power], ["حشوة غطاء الأذرع", "يقطر ببطء", 1 - 0.06 * seg(p, 0.37, 0.56), p > 0.36, C.hyd]].forEach(([n, how, v, on, c], i) => {
      const x = B[0] + (wide ? 0 : i * cw), y = B[1] + (wide ? i * ch : 0), w0 = Math.min(cw * 0.34, 74 * z), w = lerp(B[2] * 0.56, w0, apart), h = ch - (wide ? 84 : 62) * (wide ? 1 : z), tx = lerp(B[0] + B[2] * 0.22, x + (wide ? 22 : 12), apart), ty = lerp(wide ? B[1] + (B[3] - h) / 2 : y + 22 * z, y + 32 * (wide ? 1.2 : z), apart), L = last ? 1 : on ? v * 0.8 : 0.8;
      if (on || last) T(last && !i ? "خط الزيت" : n, x + cw / 2, y + 4, { at: "b", d: 2, c: on && !last ? c : C.ink, mw: cw - 8 }); tank(g, tx, ty, w, h, last ? 0.8 : L, C, oil, { r: 9 }); for (let j = 1; j < 5; j++) line(g, [[tx + w - 9, ty + h * j / 5], [tx + w - 2, ty + h * j / 5]], C.muted, 1);
      const px = tx + w * 0.5, py = ty + h, n2 = i ? 1 : 6; if (on && !last && (i ? one(p) : two(p))) for (let j = 0; j < n2; j++) disc(g, px, py + ((j / n2 + k / 90) % 1) * 20 * z, (i ? 3 : 3.6) * z, oil);
      if (last) tick(g, tx + w + (cw - w - 12) / 2, ty + h / 2, 12 * z, C); else if (on) label(g, env.t(how), tx + w + (cw - w - (wide ? 22 : 12)) / 2, ty + h / 2, { s: T.fs, w: 600, c, mw: cw - w - 24 }); });
    T("الزيت في المحرك", wide ? B[0] + B[2] / 2 : W / 2, H, { at: "t", d: 1, c: C.muted, w: 500 });
  },
};
