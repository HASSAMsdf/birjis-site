// P069: one hour is enough. From afar the aircraft looks as it did; the fixed way round it (the manual's order: cabin, tail, right wing, nose, left wing; nav3 figure 4-1) passes the five places from which each fault can be seen.
// The camera goes where the pilot stands; the map beside it shows where that is. The lock, the caps and the surfaces are the model's own; the rope, the nest and the cover are our marks on it.
import { cl, seg, lerp, alpha, mix, z1, tags, top, line, disc, arrow, poly, badge, tick, path, curve, D2R } from "../draw.js";
const TG = Math.tan(14 * D2R), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), unit = (a) => a.map((v) => v / Math.hypot(...a)), rect = (W, H) => (W / H > 1.35 ? [0, 0, W * 0.64, H] : [0, 0, W, H * 0.6]);
// the places: when, what the camera frames (its box: centre and size in metres, forward, up, right), from where
const F0 = [["propeller", "rudder"], [-0.091, 1.535, 0], [7.965, 1.53, 1.703]], V = [
  [0, ...F0, [0.7, 0.26, -1], 1.15],
  [0.115, ["control_wheel", "g1000_displays_gi275"], [2.4425, 1.28, 0], [0.245, 0.36, 0.84], [-1, 0.42, -0.3], 1.06],
  [0.265, ["horizontal_stabilizer"], [-2.58, 0.88, 0], [0.76, 0.11, 3], [-1, 0.24, -0.8], 1.42],
  [0.42, ["fuel_filler_cap"], [1.796, 2.074, 0.88], [0.078, 0.016, 0.08], [-0.62, 0.5, 0.7], 12, "R"],
  [0.575, ["spinner", "cowling_baffling"], [3.54, 1.08, 0], [1.34, 0.97, 1.06], [1, 0.12, 0.42], 1.12],
  [0.73, ["pitot_static"], [2.247, 1.506, -1.1], [0.857, 0.833, 1.145], [0.16, 0.1, -1], 0.98],
  [0.89, ...F0, [0.7, 0.3, 1], 1.15]];
const now = (p) => V.filter((v) => p >= v[0]).length - 1, loc = (p, i) => (p - V[i][0]) / ((V[i + 1] || [1])[0] - V[i][0]), dirOf = (p, i) => { const d = V[i][4], a = (loc(p, i) - 0.5) * 0.24, c = Math.cos(a), s = Math.sin(a); return [d[0] * c - d[2] * s, d[1], d[0] * s + d[2] * c]; }, fix = (p, i) => seg(loc(p, i), 0.68, 0.92);
const proj = (b, [, , c, S, , k], D) => { const A = b[2] / b[3], d = unit(D), r = Math.max(S[1] / 2, Math.max(S[0], S[2]) / 2 / A, Math.hypot(...S) * 0.42 / A) / TG * k + Math.min(S[0], S[2]) / 2, rt = unit([d[2], 0, -d[0]]), up = [d[1] * rt[2], d[2] * rt[0] - d[0] * rt[2], -d[1] * rt[0]]; return (...q) => { const w = q.map((e, i) => e - c[i]), m = (r - dot(w, d)) * TG; return [b[0] + (dot(w, rt) / (m * A) + 1) / 2 * b[2], b[1] + (1 - dot(w, up) / m) / 2 * b[3]]; }; };
// the way round on the map (aircraft lengths from the wing's middle, nose up) and the five places on it
const WAY = curve([[-0.12, -0.02], [-0.17, 0.3], [-0.26, 0.6], [0, 0.78], [0.26, 0.6], [0.3, 0.28], [0.76, 0.16], [0.74, -0.14], [0.32, -0.2], [0, -0.5], [-0.32, -0.2], [-0.74, -0.14], [-0.76, 0.16], [-0.3, 0.2], [-0.17, 0.1]], 8), ST = [0, 0.235, 0.485, 0.66, 0.785, 1];
export default {
  id: "walkaround_finds", kind: "model", dur: 24, three: "aircraft", rect,
  labels: { "مرّت ساعة": "One hour later", "قفل أدوات التحكم": "Control lock", "رباط الذيل": "Tail tie-down", "غطاء الوقود مفتوح": "Fuel cap open", "عش": "Nest", "غطاء أنبوب بيتو": "Pitot cover" },
  facts: [],
  view(p, C) { const i = now(p), v = V[i], f = fix(p, i), w = i === 2 ? 0.4 * seg(loc(p, 2), 0.8, 0.86) * Math.sin(loc(p, 2) * 60) : 0, o = { cam: { fit: v[1], side: v[6], dir: dirOf(p, i), k: v[5], fov: 28, key: "s" + (i % 6) }, anim: { rudder: 0.5 + w, elevator: 0.5 - w } };
    if (i === 1) { o.only = ["instrument_panel", "glareshield", "control_wheel", "control_lock", "g1000_displays_gi275", "ignition_switch", "master_avionics_switches"]; o.glow = { control_lock: C.accent }; o.move = { control_lock: [-0.24 * f, 0.05 * f, 0] }; }
    return o; },
  over(g, W, H, p, C, env) {
    const A = rect(W, H), z = z1(W, H), T = tags(g, W, H, C, env), i = now(p), P = proj(A, V[i], dirOf(p, i)), f = fix(p, i), wide = A[2] < W, c = C.accent, open = f < 0.4, R = (q, r) => { disc(g, ...q, r, null, c, 2.6); T.keep([q[0] - r, q[1] - r, 2 * r, 2 * r]); }, U = (q, a, b) => Math.hypot(P(...a)[0] - P(...b)[0], P(...a)[1] - P(...b)[1]);
    g.save(); g.beginPath(); g.rect(...A); g.clip();
    if (i === 0) { const x = A[0] + A[2] - 36 * z, y = 34 * z, a = seg(p, 0.02, 0.09); disc(g, x, y, 22 * z, C.panel, C.ink, 2.4); for (const [b, r, w] of [[30 * a - 120, 11, 3.4], [360 * a - 90, 17, 2.4]]) line(g, [[x, y], [x + Math.cos(b * D2R) * r * z, y + Math.sin(b * D2R) * r * z]], c, w); T("مرّت ساعة", x, y, { at: "bl", d: 27 * z, c }); }
    if (i === 1) { const q = env.at("control_lock"); if (q) { if (f > 0.02) arrow(g, q[0], q[1] + 12 * z, q[0], q[1] + 40 * z, c, 3.4, 11); T("قفل أدوات التحكم", ...q, { at: "tl", d: 34 * z, lead: true, c }); } }
    if (i === 2) { const a = P(-2.9, 0.74, 0), b = P(-3.05, 0, 0.25), L = []; for (let k = 0; k <= 10; k++) { const u = k / 10; L.push(P(-2.9 - 0.15 * u, (0.74 - f * 0.6) * (1 - u), 0.25 * u + f * 0.5 * (1 - u))); } line(g, L, mix(C.ink, c, 0.45), 4 * z); line(g, L, C.bg, 1.4, { dash: [3, 5] }); disc(g, ...b, 5 * z, C.struct, C.ink, 1.5); if (open) { R(a, 13 * z); T("رباط الذيل", (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, { at: "rlb", d: 14 * z, c }); } }
    if (i === 3) { const q = P(1.796, 2.084, 0.88), u = U(0, [1.796, 2.074, 0.98], [1.796, 2.074, 0.88]), e = P(1.796 + 0.17 * (1 - f), 2.084 + 0.05 * Math.sin(f * 3.14), 0.88), oval = (x, y, fill, k) => { g.beginPath(); g.ellipse(x, y, u * 0.55, u * 0.3, 0, 0, 7); g.fillStyle = fill; g.fill(); g.strokeStyle = k; g.lineWidth = 2.6; g.stroke(); }; oval(...q, C.bg, C.fuel); oval(e[0], e[1] + 4 * z, C.muted, C.bg); oval(...e, c, C.bg); line(g, [[e[0] - u * 0.32, e[1]], [e[0] + u * 0.32, e[1]]], C.bg, 3); T.keep([q[0] - u, q[1] - u, 3 * u, 2 * u]); if (open) T("غطاء الوقود مفتوح", ...q, { at: "bt", d: u + 4, c }); }
    if (i === 4 && f < 0.97) { const q = P(3.8, 1.37, 0.33), u = U(0, [3.8, 1.57, 0.33], [3.8, 1.37, 0.33]); for (let k = 0; k < 34; k++) { const a = Math.sin(k * 13) * 3.2, r = Math.abs(Math.sin(k * 7.7)) * 0.42 * u, x = q[0] + f * 60 * z + Math.cos(k * 2.4) * r, y = q[1] + f * 110 * z + (Math.sin(k * 2.4) * r * 0.6 + 0.1 * u), X = Math.cos(a) * u * 0.3, Y = Math.sin(a) * u * 0.14; line(g, [[x - X, y - Y], [x + X, y + Y]], ["#B98A4A", "#8F6A38", "#D8B377"][k % 3], 2.2); } if (open) { R(q, u * 0.95); T("عش", ...q, { at: "tlr", d: u + 6, c }); } }
    if (i === 5 && f < 0.97) { const o = 0.9 * f, m = P(2.03 + o, 1.77, -1.66); line(g, [P(2.12 + o, 1.798, -1.66), P(1.94 + o, 1.798, -1.66)], c, 0.75 * U(0, [2.1, 1.898, -1.66], [2.1, 1.798, -1.66])); poly(g, [[m[0] - 4 * z, m[1]], [m[0] + 4 * z, m[1]], [m[0] + 9 * z, m[1] + 44 * z], [m[0] + z, m[1] + 37 * z], [m[0] - 7 * z, m[1] + 44 * z]], C.power); if (open) { T.keep([m[0] - 34 * z, m[1] - 14 * z, 68 * z, 60 * z]); T("غطاء أنبوب بيتو", ...m, { at: "lrb", d: 40 * z, c }); } }
    if (i === 5 && f > 0.9) R(P(2.09, 1.798, -1.66), 11 * z);
    if (i === 6) [[2.3, 1.6, 0.55], [-2.9, 0.74, 0], [1.8, 2.08, 0.88], [3.8, 1.37, 0.33], [2.09, 1.798, -1.66]].forEach((q, n) => { const a = seg(p, 0.9 + n * 0.012, 0.915 + n * 0.012); if (a > 0.05) badge(g, String(n + 1), ...P(...q), 10 * z * a, C); });
    g.restore();
    // the map: the same way every time, and where he stands now
    const B = wide ? [A[2], 0, W - A[2], H] : [0, A[3], W, H - A[3]]; line(g, wide ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 1.5); const len = Math.min((B[3] - 26 * z) / 1.34, (B[2] - 30 * z) / 1.62), cx = B[0] + B[2] / 2, cy = B[1] + B[3] / 2 - 0.13 * len; top(g, cx, cy, len, 0, C, { fill: mix(C.panel, C.struct, 0.55) });
    const way = path(WAY.map(([x, y]) => [cx + x * len, cy + y * len])), s = i < 2 ? 0 : lerp(ST[i - 2], ST[i - 1], seg(p, V[i][0] - 0.01, V[i][0] + 0.045)); line(g, way.part(0, 1), alpha(C.ink, 0.32), 1.6, { dash: [4, 5] }); if (s > 0.005) line(g, way.part(0, s), c, 2.8);
    for (let k = 0; k < 5; k++) { const q = way.at(ST[k]); i > k + 1 || (i === k + 1 && f > 0.6) ? tick(g, q.x, q.y, 9.5 * z, C) : badge(g, String(k + 1), q.x, q.y, 9.5 * z, C, i === k + 1 ? c : C.muted); } if (i > 0 && s < 0.99) { const q = way.at(s); disc(g, q.x, q.y, 14 * z, alpha(c, 0.18), c, 2.2); }
  },
};
