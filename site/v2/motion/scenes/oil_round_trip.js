// E208: one drop of oil all the way round on the engine's real parts. From behind: the screen in the sump, round the outside of a pump gear, past the bypass valve, through a hose, the cooler and the other hose, through
// the filter's paper, past the relief valve. From the right: along the case to a main bearing, through the crankshaft to a crankpin, out as spray, and down to the sump by its own weight. Three colours: drawn, pushed, falling.
import { cl, seg, lerp, alpha, tags, line, disc, box, label, curve, z1 } from "../draw.js";
const CUT = 0.565, SUMP = "oil_sump_screen", REAR = ["oil_suction_screen", "oil_pump_gears", "oil_cooler", "oil_cooler_hose", "oil_filter_element", "oil_pressure_relief_valve"], VIEW = [
  { fit: REAR, c: [3.0407, 1.3289, 0.1661], s: [0.2729, 0.4053, 0.4538], dir: [-1, 0.24, 0.62], k: 0.82, fov: 28, key: "a" },
  { fit: ["crankcase", SUMP], c: [3.4011, 1.3175, 0], s: [0.68, 0.429, 0.2636], dir: [0.62, 0.34, 1], k: 0.84, fov: 28, key: "b" }];
// the drop's way in centimetres forward, up and right of the engine's middle, in two parts; then at what p it is at which point
const WAY = ["-8,-24,3 -19,-23.5,-2 -23,-22.8,-4.1 -29,-22.6,-4.3 -35.5,-19,-3 -37,-9,-1.7 -37,-5.9,-1.5 -37,-4.6,0 -37,-5.9,1.5 -37.6,-3,2 -39,6,5 -40,6.7,12 -42,6.6,17 -44.1,6.2,17.4 -44.6,4.7,18 -43.6,.2,18.4 -36,-2,17.6 -32.7,-2,19.4 -32.6,-1,29 -32.6,-2.5,38 -32.6,-8.5,38 -32.6,-9.5,29 -32.7,-9,19.4 -36,-9,17.6 -43.4,-6,17.1 -45.9,0,15.9 -45.6,5.3,15.5 -42.7,6.5,14.2 -40,6.2,10 -40.6,6.2,4.5 -43,6.4,3.4 -44.6,6.2,3 -44.6,6,0 -40.6,6,0 -34.6,7,1 -27.6,9.2,3.3 -21,9,4",
  "-27.6,9.2,3.3 -17,8.5,4.5 -3,8.5,4.5 0,6,2 0,3.3,0 1,1.5,0 6.4,-2.5,0 7,-3.5,2.5 7,-5.5,9 7,-6.1,15 6.4,-7,10.5 5.4,-12,6 4.4,-23,3.5 -5,-24.5,3 -18,-24,0 -22,-23,-3.5", "-27.6,10.5,3.5 -25.5,7,6 -24,-8,6 -23,-22,4"].map((w) => w.split(" ").map((t) => t.split(",").map((v, i) => +v / 100 + [3.3761, 1.37, 0][i])));
const RUN = [[0, 0, 0.06, 1, 0.1, 2, 0.13, 3, 0.17, 5, 0.225, 8, 0.25, 10, 0.29, 12, 0.33, 17, 0.38, 22, 0.42, 28, 0.45, 30, 0.475, 32, 0.5, 34, 0.53, 35, CUT, 36], [CUT, 0, 0.62, 3, 0.65, 4, 0.7, 6, 0.73, 7, 0.76, 8, 0.8, 9, 0.85, 10, 0.92, 12, 0.97, 14, 1, 15]];
const run = (r, p) => { let i = 0; while (i < r.length - 4 && r[i + 2] < p) i += 2; return lerp(r[i + 1], r[i + 3], cl((p - r[i]) / (r[i + 2] - r[i]), 0, 1)); };
const eye = ({ c, s, dir: d, k, fov }, W, H) => { const h = Math.tan(fov * Math.PI / 360), A = W / H, m = Math.hypot(...d), n = d.map((v) => v / m), q = Math.hypot(n[0], n[2]), r = Math.max(s[1] / 2 / h, Math.max(s[0], s[2]) / 2 / h / A, Math.hypot(...s) * 0.42 / h / Math.max(1, A)) * k + Math.min(s[0], s[2]) / 2;
  return (v) => { const [f, u, t] = v.map((e, i) => e - c[i]), z = (r - f * n[0] - u * n[1] - t * n[2]) * h; return [W * (0.5 + (f * n[2] - t * n[0]) / q / z / A / 2), H * (0.5 - (u * q - (f * n[0] + t * n[2]) * n[1] / q) / z / 2)]; }; };
// the part the drop is at: [from p, part, its name, sides tried]
const AT = [[0, SUMP, "الحوض", "b"], [0.07, REAR[0], "مصفاة الشفط", "bt"], [0.15, REAR[1], "المضخة", "lt"], [0.245, "oil_cooler_bypass_valve", "صمام التجاوز", "tr"], [0.31, REAR[2], "المبرّد", "b"], [0.41, REAR[4], "المرشح", "lt"], [0.505, REAR[5], "صمام تنفيس الضغط", "tr"], [CUT, "cylinder_assembly", "الممرات", "b"], [0.625, "main_bearing", "المحمل الرئيسي", "bl"], [0.68, "rod_bearing", "محمل ذراع التوصيل", "br"], [0.745, "cylinder_assembly", "جدار الأسطوانة", "br"], [0.86, SUMP, "الحوض", "bt"]], here = (p) => AT.filter((a) => p >= a[0]).pop(), foot = (W, H) => 30 * z1(W, H);
export default {
  id: "oil_round_trip", kind: "flow", dur: 34, three: "aircraft",
  labels: { "الحوض": "Sump", "مصفاة الشفط": "Suction screen", "المضخة": "Pump", "صمام التجاوز": "Bypass valve", "المبرّد": "Cooler", "المرشح": "Filter", "صمام تنفيس الضغط": "Relief valve", "الممرات": "Passages", "المحمل الرئيسي": "Main bearing", "محمل ذراع التوصيل": "Rod bearing", "جدار الأسطوانة": "Cylinder wall", "الرافعات": "Lifters", "الزائد": "Surplus", "تسحبه": "Drawn", "تدفعه": "Pushed", "ينزل بوزنه": "Falling" },
  facts: [], rect: (W, H) => [0, 0, W, H - foot(W, H)],
  view(p, C) {
    const b = p >= CUT, now = here(p)[1], glow = b && p < 0.7 ? { hydraulic_lifter: C.sys } : {}; if (![SUMP, AT[7][1]].includes(now)) glow[now] = C.sys;
    return { only: b ? ["main_bearing", "rod_bearing", "hydraulic_lifter", "crankshaft"] : [...REAR, AT[3][1]], ghost: ["accessory_housing", SUMP, "crankcase", ...(b ? ["connecting_rod", AT[7][1]] : ["oil_filter"])], glow, cam: VIEW[+b] };
  },
  over(g, W, H, p, C, env) {
    const hb = foot(W, H), b = +(p >= CUT), T = tags(g, W, H, C, env), z = z1(W, H), E = eye(VIEW[b], W, H - hb), P = WAY[b].map(E), i = run(RUN[b], p), hue = (j) => (b && j >= 7 ? C.hyd : b || j >= 6 ? C.accent : C.fuel);
    // the way it has come, bright near the drop
    const S = curve(P, 6), n = Math.round(i * 6), q = S[n]; for (let j = 1; j <= n; j++) line(g, [S[j - 1], S[j]], alpha(hue(j / 6), lerp(0.35, 0.95, cl(1 - (n - j) / 60, 0, 1))), 3.2 * z);
    // what the relief valve lets go runs home; the spray round the crankpin, inside the two ends of the cylinder's wall
    const a = seg(p, 0.515, 0.53); if (!b && a > 0) { const Q = curve(WAY[2].map(E), 8); line(g, Q, alpha(C.hyd, a * 0.45), 2 * z); for (let k = 0; k < 5; k++) disc(g, ...Q[Math.floor((k + p * 60) % 5 / 5 * 24)], 3.2 * z, alpha(C.hyd, a)); T("الزائد", ...Q[14], { at: "rl", d: 8 * z, c: C.hyd }); }
    if (p > 0.72 && p < 0.87) for (let k = 0; k < 11; k++) { if (k > 8) line(g, Array.from({ length: 33 }, (_, i) => E([3.446 + 0.064 * Math.cos(i / 5), 1.37 + 0.064 * Math.sin(i / 5), k * 0.08 - 0.62])), C.muted, 2 * z); const t = (p * 22 + k * 0.37) % 1; disc(g, P[6][0] + Math.cos(k * 2.4) * (14 + 50 * t) * z, P[6][1] + Math.sin(k * 2.4) * (12 + 40 * t) * z, 2.6 * z, alpha(C.hyd, (1 - t) * seg(p, 0.72, 0.74) * (1 - seg(p, 0.84, 0.87)))); }
    disc(g, ...q, 7.5 * z, C.ink, hue(i), 3 * z);
    // drawn, pushed, falling: which of the three moves it now
    box(g, 0, H - hb, W, hb, 0, C.panel); ["تسحبه", "تدفعه", "ينزل بوزنه"].forEach((t, k) => { const c = [C.fuel, C.accent, C.hyd][k], on = c === hue(i) && (k < 2 || p > 0.83), m = label(g, env.t(t), W * (0.2 + 0.32 * k), H - hb / 2, { s: T.fs, w: on ? 700 : 500, c: on ? c : C.muted }); disc(g, m[0] - 6 * z, H - hb / 2, 4.5 * z, on ? c : C.line); });
    T.keep([0, H - hb, W, hb]); T.keep([q[0] - 9 * z, q[1] - 9 * z, 18 * z, 18 * z]); const N = here(p); T(N[2], ...((!b && N[1] !== SUMP && env.at(N[1])) || q), { at: N[3], d: 24 * z, lead: true, w: 700 });
    if (b && p > 0.58 && p < 0.7) T("الرافعات", ...env.at("hydraulic_lifter"), { at: "tr", d: 16 * z, c: C.sys });
    const f = cl(1 - Math.abs(p - CUT) / 0.014, 0, 1); if (f > 0) { g.fillStyle = alpha(C.bg, f); g.fillRect(0, 0, W, H - hb); }
  },
};
