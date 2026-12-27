// P223: one landing flown four times on the same runway, in the true proportions of the handbook's story: as planned, then late over the threshold, then too fast as well, then with a tailwind too.
// Under the runway a stair of bars on the same scale keeps the piece each one has eaten. The last pass is the easy way out: a go-around over the threshold.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, side, ground, sky, wind, line, box, disc, arrow, tick, cross, fade, tree } from "../draw.js";
const L = 3500, PC = [[0, 1600], [1600, 1000], [2600, 320], [2920, 384], [3304, 196]], AT = [0, 0.2, 0.39, 0.58], END = [0.13, 0.33, 0.52, 0.71];
const RUN = [[0, 1600], [1000, 1600], [1000, 1920], [1000, 2304]];
export default {
  id: "runway_eaten", kind: "flight", dur: 24,
  labels: { "المخطط": "Planned", "عبور متأخر": "Late crossing", "سرعة زائدة": "Extra speed", "ريح خلفية": "Tailwind", "الباقي": "Left over", "نهاية المدرج": "Runway end", "العتبة": "Threshold", "إعادة المحاولة": "Go-around" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), len = Math.min(W * 0.17, H * 0.24), x0 = len * 0.8, x1 = W - len * 0.42, X = (f) => lerp(x0, x1, f / L), gy = H * 0.46, top = gy - ground(len) - H * 0.3, n = p < AT[1] ? 0 : p < AT[2] ? 1 : p < AT[3] ? 2 : 3, ga = p > 0.78, COL = [mix(C.struct, C.ink, 0.35), C.accent, C.ctrl, C.sys, C.hyd];
    sky(g, 0, 0, W, gy, C, { top: 0.04, low: 0.18 }); g.fillStyle = mix(C.bg, C.hyd, 0.24); g.fillRect(0, gy, W, 9 * z); g.fillStyle = mix(C.panel, C.struct, 0.75); g.fillRect(X(0), gy, X(L) - X(0), 5 * z); tree(g, X(0) - len * 0.42, gy, 15 * z, C);
    for (const f of [0, L]) line(g, [[X(f), gy - 6 * z], [X(f), gy + 7 * z]], C.ink, 2.2); if (n === 3 && !ga) wind(g, [0, 10 * z, W, gy * 0.62], 0, p * 1700 * z, alpha(C.sys, 0.7), { n: 15, len: 24 * z }), arrow(g, W * 0.6, gy * 0.2, W * 0.6 + 58 * z, gy * 0.2, C.sys, 3.4, 11);
    // the flown path of a pass: from over the crossing height, down to the touch, then the roll
    const [a, D] = RUN[n], u = ga ? segLin(p, 0.8, 0.97) : segLin(p, AT[n] + 0.015, END[n]), hgt = top + ground(len) * 0, base = gy - ground(len) + 3 * z, air = 0.55;
    const S0 = n ? [X(0), hgt - 24 * z] : [X(0) - len * 0.55, hgt - 9 * z], pre = 0.18, pos = (t) => { if (t < pre) return [lerp(S0[0], X(a), t / pre), lerp(S0[1], hgt, t / pre), 0]; const v = (t - pre) / (1 - pre), s = v < air ? v : air + (1 - air) * (1 - (1 - (v - air) / (1 - air)) ** 2), q = cl((air * 0.94 - s) / (air * 0.94), 0, 1); return [X(a + D * s), lerp(base, hgt, q ** 1.25), s]; };
    if (!ga) { const q = []; for (let i = 0; i <= 40; i++) { const v = i / 40; q.push(pos(v).slice(0, 2)); } line(g, q, alpha(COL[n], 0.5), 1.8, { dash: [4, 5] }); line(g, [[X(0), hgt], [X(a) + 26 * z, hgt]], alpha(C.muted, 0.7), 1.2); disc(g, X(a), hgt, 4 * z, COL[n ? 1 : 0], C.ink, 1.2); }
    line(g, [[X(0), S0[1] < hgt && n && !ga ? S0[1] : hgt], [X(0), gy]], alpha(C.muted, 0.8), 1.3, { dash: [3, 4] }); let ax, ay, ph;
    if (ga) { ax = lerp(X(0), W - len * 0.5, u); ay = lerp(hgt, len * 0.32, u ** 1.3); ph = lerp(1, 9, seg(u, 0, 0.15)); const q = []; for (let i = 0; i <= 20; i++) q.push([lerp(X(0), W - len * 0.5, i / 20), lerp(hgt, len * 0.32, (i / 20) ** 1.3)]); line(g, q, alpha(C.hyd, 0.6), 1.8, { dash: [4, 5] }); }
    else { const [x, y, s] = pos(u); ax = x; ay = y; ph = s < air ? lerp(-3, 5, seg(s, air * 0.6, air)) : lerp(5, 0, seg(s, air, air + 0.18)); }
    side(g, ax, ay, len, ph, C, { flip: true, prop: true, hi: ga ? { propeller: C.hyd } : pos(u)[2] > air && u < 1 ? { main_wheel_tire: C.accent } : {} }); if (n >= 2 && !ga && u < 0.5) for (const k of [-1, 0, 1]) line(g, [[ax - len * 0.72, ay + k * 5 * z], [ax - len * (0.95 + 0.1 * (k ? 0 : 1)), ay + k * 5 * z]], C.ctrl, 2);
    // the stair of eaten pieces
    const y0 = gy + 15 * z, rh = (H - y0 - 4) / 5; line(g, [[X(L), gy], [X(L), H - 3]], C.ink, 2); line(g, [[X(0), y0], [X(0), H - 3]], C.line, 1.3);
    const got = [seg(p, 0.02, 0.13), seg(p, 0.21, 0.28), seg(p, 0.45, 0.52), seg(p, 0.64, 0.71), seg(p, 0.72, 0.75)];
    PC.forEach(([s, d], i) => { if (got[i] <= 0) return; const w = X(s + d * got[i]) - X(s), y = y0 + rh * i, c = COL[i]; g.fillStyle = alpha(c, i === 4 ? 0.9 : 0.78); g.fillRect(X(s), y + rh * 0.16, Math.max(2, w), rh * 0.68); if (i < 4 && got[i] > 0.98) line(g, [[X(s + d), y + rh * 0.16], [X(s + d), y + rh * 1.16]], alpha(C.muted, 0.9), 1.3, { dash: [2, 3] });
      const big = i === 0, nm = ["المخطط", "عبور متأخر", "سرعة زائدة", "ريح خلفية", "الباقي"][i]; if (got[i] > 0.4) T(nm, big ? X(s + d) : X(s), y + rh * 0.5, { at: big ? "r" : "l", d: 7, c, w: 700, s: Math.min(T.fs, rh * 0.62) }); });
    if (!ga && u > 0.985) { const x = X(a + D); disc(g, x, gy + 2 * z, 5 * z, COL[n], C.ink, 1.5); }
    if (p < 0.19) T("العتبة", X(0), gy - 34 * z, { at: "r", d: 6, c: C.muted }); T("نهاية المدرج", X(L), y0 + rh * 0.5, { at: "l", d: 8, c: C.ink, s: Math.min(T.fs, rh * 0.62) }); if (ga && u > 0.35) T("إعادة المحاولة", ax - len * 0.72, ay, { at: "l", d: 4, c: C.hyd, w: 700 });
    if (ga) tick(g, X(0), hgt, 8 * z * seg(u, 0.12, 0.2), C);
  },
};
