// E154: five stresses, five places on the real aircraft. Above, the part at work glows; below, a piece of its metal, far more than in life: orange cells are stretched, blue ones squeezed.
import { seg, alpha, mix, split, z1, tags, head, arrow, line, poly, box, PI2 } from "../draw.js";
const AT = [0, 0.18, 0.38, 0.58, 0.78, 1.2], NM = ["الشد", "الضغط", "الالتواء", "القص", "الانحناء"], no = (p) => AT.findIndex((x, k) => p < AT[k + 1]), two = (W, H) => { const [a, b] = split(W, H, W > H * 1.35 ? 0.52 : 0.55); return [[a[0], 30, a[2], a[3] - 30], b[0] > 0 ? [b[0], 30, b[2], b[3] - 30] : b]; };
const ENG = ["crankcase", "cylinder_assembly", "accessory_housing", "oil_sump_screen", "intake_pipe", "spinner", "propeller"], WH = ["main_gear_strut", "main_wheel_tire"], amt = (p) => { const i = no(p); return seg(p, AT[i] + 0.03, AT[i] + 0.12); };
export default {
  id: "stress_five_places", kind: "model", dur: 28, three: "aircraft",
  labels: { "الشد": "Tension", "الضغط": "Compression", "الالتواء": "Torsion", "القص": "Shear", "الانحناء": "Bending", "الرفع": "Lift", "وزن الجناح": "Wing weight", "دعامة الجناح": "Wing strut", "قاعدة المحرك": "Engine mount", "قشرة الجناح": "Wing skin", "ساق العجلة": "Gear leg", "برشامة": "Rivet", "يُشد": "Stretched", "يُضغط": "Squeezed" },
  facts: [],
  rect: (W, H) => two(W, H)[0],
  view: (p, C) => { const i = no(p); return [0, 1, 4].includes(i) ? { ...(i === 4 && { only: [...WH, "fuselage"], ghost: ["fuselage"] }), glow: { [i === 4 ? "main_gear_strut" : "wing_strut"]: C.accent }, cam: { fit: i === 4 ? WH : ["wing_strut", ...WH], dir: i === 4 ? [1, 0.02, 0] : [1, 0.05, 0.12], k: i === 4 ? 1.12 : 0.92, fov: 26, key: i === 4 ? 4 : 0 } }
    : i === 2 ? { only: [...ENG, "engine_mount", "firewall"], glow: { engine_mount: C.accent }, anim: { propeller: (p - AT[2]) * 24 }, cam: { fit: ["propeller", "firewall"], dir: [0.4, 0.18, -1], k: 0.9, fov: 26, key: 2 } } : { glow: { wing_skin: C.accent }, cam: { fit: ["wing_skin"], side: "L", dir: [0.5, 0.8, -0.8], k: 0.62, fov: 28, key: 3 } }; },
  over(g, W, H, p, C, env) {
    const [A, B] = two(W, H), z = z1(W, H), T = tags(g, W, H, C, env), i = no(p), k = amt(p), on = k > 0.6, w = 4 * z, amb = C.accent, blu = C.ctrl; head(g, env.t(NM[i]), W, C);
    // on the aircraft: what pushes
    const up = (x, y, d, c) => arrow(g, x, y, x, y + d * k, c, w, 12 * z), L = env.at("wing_strut", "L"), R = env.at("wing_strut", "R"), a = env.at("main_wheel_tire"), G = env.at("main_gear_strut");
    if (i < 2 && L) { for (const q of [L, R]) up(q[0], i ? A[1] + 4 : q[1] - A[3] * 0.2, i ? A[3] * 0.24 : -A[3] * 0.24, i ? C.ink : C.hyd); T("دعامة الجناح", ...R, { at: "b", d: 18 * z, lead: true, c: amb }); if (on) T(i ? "وزن الجناح" : "الرفع", W > H * 1.35 ? A[2] / 2 : W / 2, A[1] + 12, { at: "c", c: i ? C.ink : C.hyd }); }
    if ((i === 1 || i === 4) && a) { const u = (G[1] - a[1]) / 0.22, y = a[1] - u * 0.21, X = Math.abs(u) * 1.27; line(g, [[A[0] + 8, y], [A[0] + A[2] - 8, y]], C.muted, 3); if (i === 4) for (const d of [-1, 1]) up(a[0] + d * X, y + 4 + A[3] * 0.17, -A[3] * 0.16, C.hyd); }
    if (i > 1) { const q = i === 3 ? env.at("wing_skin", "L") : i === 2 ? env.at("engine_mount") : [G[0] + (G[1] - a[1]) * -3.4, G[1]]; if (q) T(["قاعدة المحرك", "قشرة الجناح", "ساق العجلة"][i - 2], ...q, { at: "bct"[i - 2], d: 34 * z, lead: true, c: amb, ...(i > 2 && { bg: alpha(C.bg, 0.8) }) }); }
    // the metal: x -1..1, y -h..h
    const cx = B[0] + B[2] / 2, cy = B[1] + B[3] * 0.52, s = Math.min(B[2] * 0.33, B[3] * 0.8), h = 0.24, P = (x, y) => [cx + x * s, cy + y * s], f = 0.95 * k + 1e-3, map = [(x, y) => P(x * (1 + 0.2 * k), y * (1 - 0.24 * k)), (x, y) => P(x * (1 - 0.2 * k), y * (1 + 0.5 * k * (1 - x * x))), 0, 0, (x, y) => [cx + (1 / f + y) * Math.sin(x * f) * s, cy + (0.14 * k - 1 / f + (1 / f + y) * Math.cos(x * f)) * s]][i], steel = mix(C.panel, C.struct, 0.5), arr = (x0, y0, x1, y1) => arrow(g, ...P(x0, y0), ...P(x1, y1), C.ink, w, 12 * z);
    if (map) for (let m = 0; m < 14; m++) for (let n = 0; n < 6; n++) { const x = m / 7 - 1, y = (n / 3 - 1) * h, e = i ? (i === 1 ? -1 : (n - 2.5) / 2.5) : 1; poly(g, [map(x, y), map(x + 1 / 7, y), map(x + 1 / 7, y + h / 3), map(x, y + h / 3)], mix(steel, e > 0 ? amb : blu, Math.abs(e) * k * 0.85), C.bg, 1); }
    if (i === 0) for (const d of [-1, 1]) arr(d * 1.24, 0, d * (1.26 + 0.2 * k), 0);
    if (i === 1) for (const d of [-1, 1]) arr(d * 1.3, 0, d * (1.26 - 0.4 * k), 0);
    if (i === 4) { for (const d of [-1, 1]) arr(d * 1.12, 0.34, d * 1.12, 0.32 - 0.3 * k); if (on) { T("يُشد", ...P(0, 0.14 + h), { at: "b", d: 6, c: amb }); T("يُضغط", ...P(0, 0.14 - h), { at: "t", d: 6, c: blu }); } }
    if (i === 2) { box(g, ...P(-1, -h), 2 * s, 2 * h * s, 4, steel, C.ink, 1.8); for (let n = 0; n < 10; n++) { let l = []; const put = () => { if (l.length > 1) line(g, l, amb, 2.4); l = []; }; for (let m = 0; m <= 40; m++) { const x = m / 20 - 1, t = n / 10 * PI2 - x * 1.5 * k; if (Math.cos(t) > 0) l.push(P(x, Math.sin(t) * h)); else put(); } put(); }
      for (const d of [-1, 1]) { const l = []; for (let n = 0; n <= 14; n++) { const t = -1.2 + 2.4 * n / 14; l.push(P(d * (1.16 + 0.1 * Math.cos(t)), -d * Math.sin(t) * h * 1.35)); } line(g, l.slice(0, 11), C.ink, w); arrow(g, ...l[10], ...l[14], C.ink, w, 13 * z); } }
    if (i === 3) { const d = 0.17 * k, t = 0.17, half = (v) => { box(g, ...P(v < 0 ? -1.05 - d : -0.45 + d, v < 0 ? -t : 0), 1.5 * s, t * s, 2, steel, C.ink, 1.6); const x = v * d; poly(g, [P(x - 0.1, 0), P(x + 0.1, 0), P(x + 0.1, v * t), P(x + 0.17, v * t), P(x + 0.1, v * (t + 0.11)), P(x - 0.1, v * (t + 0.11)), P(x - 0.17, v * t), P(x - 0.1, v * t)], mix(steel, amb, 0.2 + 0.7 * k), C.ink, 1.6); }; half(-1); half(1); arr(-1.1 - d, -t / 2, -1.12 - d - 0.2 * k, -t / 2); arr(1.1 + d, t / 2, 1.12 + d + 0.2 * k, t / 2); T("برشامة", ...P(0, -t - 0.13), { at: "t", d: 8, c: amb }); }
    line(g, B[0] > 0 ? [[B[0], 40], [B[0], H - 12]] : [[12, B[1]], [W - 12, B[1]]], C.line, 1);
  },
};
