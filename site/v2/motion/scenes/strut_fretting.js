// E040: the strut and its lower fitting. On the ground the wing and its fuel hang and press the strut; in flight lift pulls it. So the strut's end bears on its bolt now with one side of the hole, now with the
// other, and this small movement, flight after flight, rubs the two surfaces: a dark powder runs from the fitting's edge (fretting corrosion, FAA-H-8083-30B ch. 8). Under the nut nothing else shows until the wing is
// held up and the joint taken apart: the hole has grown long and a crack starts from its edge. The play is drawn much larger than life.
import { seg, segLin, lerp, alpha, z1, tags, fade, line, arrow, disc, box, poly, nut, cross, PI2 } from "../draw.js";
const rnd = (i) => { const v = Math.sin(i * 91.7 + 2.3) * 43758.5; return v - Math.floor(v); }, load = (p) => (p < 0.4 ? lerp(-1, 1, seg(p, 0.2, 0.26)) : p < 0.59 ? Math.cos(segLin(p, 0.4, 0.57) * PI2 * 3) : lerp(1, -1, seg(p, 0.6, 0.64)) + seg(p, 0.79, 0.84));
const parts = (W, H) => (W / H > 2 ? [[0, 0, W * 0.45, H], [W * 0.45, 0, W * 0.55, H]] : [[0, 0, W, H * 0.44], [0, H * 0.44, W, H * 0.56]]);
export default {
  id: "strut_fretting", kind: "model", dur: 28, three: "aircraft",
  labels: { "وزن الجناح والوقود": "Wing and fuel weight", "الرفع": "Lift", "ضغط": "Compression", "شد": "Tension", "برغي الوصلة": "Fitting bolt", "مسحوق داكن": "Dark powder", "لا تمسحه": "Do not wipe it", "حامل": "Stand", "ثقب استطال": "Elongated hole", "شق شعاعي": "Radial crack", "على الأرض": "On the ground", "في الطيران": "In flight", "طيران بعد طيران": "Flight after flight" },
  facts: [],
  rect: (W, H) => { const b = parts(W, H)[0]; return [0, b[3] * 0.2, b[2], b[3] * 0.8]; },
  view: (p, C) => { const L = load(p); return { anim: { propeller: L > 0.3 && p < 0.6 ? p * 60 : 0 }, glow: { wing_strut: L < -0.3 && p < 0.6 ? C.accent : L > 0.3 && p < 0.6 ? C.ctrl : "#8A8F98" }, cam: { fit: ["wing_strut", "main_wheel_tire"], side: "L", dir: [1, 0.12, -0.1], k: 1.28, fov: 20 } }; },
  over(g, W, H, p, C, env) {
    const [A, B] = parts(W, H), z = z1(W, H), T = tags(g, W, H, C, env), L = load(p), fly = L > 0 && p < 0.6, col = L < 0 ? C.accent : C.ctrl, k = Math.min(B[2] / 330, B[3] / 200) * (1 + 0.45 * seg(p, 0.79, 0.87)), q = env.at("wing_strut", "L"), y = q && env.at("wing_skin", "L")[1], open = seg(p, 0.86, 0.94), hide = seg(p, 0.6, 0.66) - seg(p, 0.85, 0.9);
    line(g, A[2] < W ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 1.5);
    if (q && p < 0.6) { const s = Math.abs(L) * 24 * z; for (let i = 0; i < 5; i++) { const x = q[0] + (i - 1.3) * A[2] * 0.11; fly ? arrow(g, x, y - 6, x, y - 6 - s, C.hyd, 3 * z, 9 * z) : arrow(g, x, y - 8 - s, x, y - 8, C.ink, 3 * z, 9 * z); } if (p < 0.19) T("وزن الجناح والوقود", q[0], y, { at: "b", d: 7 * z, c: C.ink }); if (p > 0.27 && p < 0.4) T("الرفع", q[0], y, { at: "b", d: 7 * z, c: C.hyd }); }
    if (q && p > 0.78) fade(g, seg(p, 0.78, 0.83), () => { const x = q[0] + A[2] * 0.13, t = y + 7 * z, b = q[1] + (q[1] - y) * 1.35; line(g, [[x, t], [x, b]], C.hyd, 5 * z); line(g, [[x - 14 * z, b], [x, lerp(t, b, 0.5)], [x + 14 * z, b]], C.hyd, 3 * z); box(g, x - 13 * z, t - 2 * z, 26 * z, 5 * z, 2, C.hyd); T("حامل", x, lerp(t, b, 0.4), { at: "r", d: 14 * z, c: C.hyd }); });
    // the lower fitting, large: the fuselage's painted side and its lug, the strut's end with the hole, the bolt seen from its end
    const O = [B[0] + B[2] / 2 - 40 * k, B[1] + B[3] / 2 + 16 * k], an = -0.52, u = [Math.cos(an), Math.sin(an)], n = [-u[1], u[0]], play = 5 * k, wear = seg(p, 0.42, 0.57), sl = 4.6 * k * wear, D = p > 0.8 ? 0 : L * (play * 0.6 + sl), P = (a, b, d = D) => [O[0] + (u[0] * (a * k + d) + n[0] * b * k), O[1] + (u[1] * (a * k + d) + n[1] * b * k)];
    const paint = "#d4d9de", dark = "#2a1d18"; g.save(); g.beginPath(); g.rect(...B); g.clip(); poly(g, [[B[0], B[1] + 8], [O[0] + 26 * k, B[1] + 8], [O[0] + 62 * k, O[1] + 30 * k], [O[0] + 30 * k, B[1] + B[3]], [B[0], B[1] + B[3]]], paint, C.muted, 1.5); poly(g, [P(-110, -26, 0), P(8, -26, 0), P(24, 0, 0), P(8, 26, 0), P(-110, 26, 0)], "#a9b1b9", "#6b737b", 1.5);
    // the powder: it comes from under the strut's edge and runs down the paint
    const pw = seg(p, 0.43, 0.58); for (let i = 0; i < 150; i++) { const f = rnd(i) ** 1.4, m = rnd(i + 200), t = Math.min(1, pw * 1.5 - f * 0.5); if (t > 0) disc(g, O[0] + (-27 + (m - 0.5) * (36 - 22 * f) + 14) * k, O[1] + (24 + f * 62 * t + (m > 0.5 ? 1 - m : m) * 16) * k, (2.3 - 1.4 * f) * k, alpha(dark, 0.9 - 0.4 * f)); }
    // the strut
    const e = []; for (let i = 0; i <= 14; i++) { const a = Math.PI / 2 + i / 14 * Math.PI; e.push(P(36 * Math.cos(a), 36 * Math.sin(a))); } poly(g, [...e, P(40, -36), P(78, -30), P(330, -30), P(330, 30), P(78, 30), P(40, 36)], "#8f98a1", "#5a626a", 1.8); line(g, [P(78, -30), P(78, 30)], "#5a626a", 1.5); line(g, [P(84, -10), P(330, -10)], "#b9c0c7", 3 * k);
    // the hole, longer as it wears; its bolt; the side that bears now
    const hole = (r, c, d) => { g.beginPath(); const [a, b] = [P(-sl / k, 0, d), P(sl / k, 0, d)]; g.arc(...b, r, an - 1.571, an + 1.571); g.arc(...a, r, an + 1.571, an + 4.713); g.closePath(); g.fillStyle = c; g.fill(); }; hole(17 * k + play * 0.6, C.bg); if (wear > 0) { g.strokeStyle = alpha(dark, 0.8 * wear); g.lineWidth = 4 * k; g.stroke(); }
    if (p > 0.9) { const s = seg(p, 0.92, 0.97); line(g, [P(3, 21), P(3 + 3 * s, 21 + 4 * s), P(1 + 2 * s, 21 + 8 * s), P(1 + 5 * s, 21 + 13 * s)], C.power, 2.6 * k); }
    fade(g, 1 - open, () => { disc(g, O[0], O[1], 17 * k, "#dfe4e8", "#5a626a", 1.6); disc(g, O[0], O[1], 5 * k, "#aab2ba"); });
    if (Math.abs(L) > 0.4 && p < 0.6) { g.beginPath(); const c = L < 0 ? an : an + Math.PI; g.arc(...O, 18 * k, c - 0.95, c + 0.95); g.strokeStyle = col; g.lineWidth = 6 * k; g.stroke(); const [a, b] = L < 0 ? [190, 120] : [120, 190]; arrow(g, ...P(a, 4), ...P(b, 4), col, 6 * z, 16 * z); }
    fade(g, hide, () => { disc(g, ...O, 34.5 * k, "#c3cad0", "#5a626a", 1.6); nut(g, ...O, 24 * k, 0.3, C); disc(g, ...O, 10 * k, "#dfe4e8", "#5a626a", 1.4); }); g.restore();
    const lo = P(0, 40), po = [O[0] - 14 * k, O[1] + 66 * k];
    if (p < 0.4 && Math.abs(L) > 0.9) { T(L < 0 ? "ضغط" : "شد", ...P(130, 30), { at: "br", d: 8, c: col }); T(L < 0 ? "على الأرض" : "في الطيران", B[0], B[1] + 18 * z, { at: "r", d: 8, c: C.ink }); if (p < 0.19) T("برغي الوصلة", O[0], O[1], { at: "l", d: 46 * k, c: C.ink, lead: true }); } if (p > 0.41 && p < 0.59) T("طيران بعد طيران", B[0], B[1] + 18 * z, { at: "r", d: 8, c: C.ink });
    if (p > 0.53 && p < 0.86) T("مسحوق داكن", ...po, { at: "l", d: 26 * k, c: C.accent, lead: true }); if (p > 0.66 && p < 0.78) { const x = po[0] + 44 * k, s = 13 * k; box(g, x - s * 1.4, po[1] - s, s * 2.8, s * 2, 4, "#f2f2ee", C.muted, 1.4); cross(g, x, po[1], 9 * z, C); T("لا تمسحه", x + s, po[1], { at: "r", d: 12 * z, c: C.power }); }
    if (p > 0.94) { T("ثقب استطال", ...P(16, -14), { at: "t", d: 34 * k, c: C.accent, lead: true }); T("شق شعاعي", ...P(6, 30), { at: "r", d: 54 * k, c: C.power, lead: true }); }
  },
};
