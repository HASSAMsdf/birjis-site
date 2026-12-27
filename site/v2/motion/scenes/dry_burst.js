// P232: a microburst from birth to end, on a takeoff (AWH 22.7.3, pp. 22-7 to 22-14, Figures 22-7 to 22-14; AIM 7-1-24, pp. 7-1-63 to 7-1-65). Above, a cut from the side: rain that evaporates cools the air under a
// harmless cloud, the cold air falls, strikes the ground, spreads and raises a ring of dust. Below, on the same way across, the airspeed. The airplane takes off to the right through three bands: headwind, downdraft,
// tailwind. Dashed green is what the pilot expects. Last, it has waited on the ground and climbs in calm air. Heights, speeds and distances are a drawing, not numbers.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, sky, sun, hills, land, run, side, ground, line, arrow, cloud, disc, cross, fade, curve, path, label } from "../draw.js";
const at = (P, x) => { let i = 1; while (i < P.length - 1 && P[i][0] < x) i++; const a = P[i - 1], b = P[i]; return lerp(a[1], b[1], cl((x - a[0]) / (b[0] - a[0]), 0, 1)); };
const HR = curve([[0, 0], [0.2, 0], [0.3, 0.085], [0.38, 0.19], [0.46, 0.285], [0.54, 0.31], [0.62, 0.275], [0.7, 0.2], [0.78, 0.11], [0.86, 0.02], [0.88, 0]]), VR = curve([[0.14, 0], [0.17, 0.27], [0.2, 0.5], [0.29, 0.57], [0.38, 0.76], [0.46, 0.8], [0.54, 0.66], [0.62, 0.46], [0.7, 0.29], [0.78, 0.2], [0.9, 0.17]]);
const he = (x) => Math.max(0, x - 0.2) * 0.62, ve = (x) => at([[0.14, 0], [0.17, 0.27], [0.2, 0.5], [0.24, 0.52], [1, 0.52]], x), BANDS = [[0.3, 0.5, "ريح أمامية"], [0.5, 0.7, "تيار هابط"], [0.7, 0.9, "ريح خلفية"]];
export default {
  id: "dry_burst", kind: "flight", dur: 26,
  labels: { "ذيول المطر": "Virga", "هواء بارد ينزل": "Cold air sinks", "حلقة غبار": "Ring of dust", "ريح أمامية": "Headwind", "تيار هابط": "Downdraft", "ريح خلفية": "Tailwind", "السرعة الجوية": "Airspeed", "المتوقع": "Expected", "الانهيار": "Stall", "بعد الانتظار": "After waiting" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), ha = H * lerp(1, 0.67, seg(p, 0.37, 0.42)), gy = ha - 24 * z, hh = gy, X = (x) => x * W, c = X(0.6), yb = hh * 0.24, len = Math.min(W * 0.19, hh * 0.42), gr = ground(len), Y = (h) => gy - gr - h * hh, back = p > 0.86, st = back ? 1 - seg(p, 0.865, 0.92) : 1;
    const x = back ? 0.14 + 0.48 * segLin(p, 0.925, 0.99) : p < 0.47 ? 0.14 + 0.06 * segLin(p, 0.4, 0.47) : p < 0.58 ? lerp(0.2, 0.46, segLin(p, 0.47, 0.55)) : p < 0.7 ? lerp(0.46, 0.65, segLin(p, 0.58, 0.68)) : lerp(0.65, 0.835, segLin(p, 0.72, 0.83));
    const hx = (q) => (back ? he(q) : at(HR, q)), h = hx(x), slope = (hx(x + 0.03) - hx(x - 0.03)) / 0.06, pit = x < 0.2 ? 0 : cl(slope * 11 + 1, -9, 9);
    // the section: harmless sky, a high cloud, its rain that does not arrive
    sky(g, 0, 0, W, gy, C, { top: 0.14, low: 0.3 }); sun(g, X(0.13), hh * 0.15, 10 * z, C); hills(g, 0, gy, W, hh * 0.12, C); land(g, 0, gy, W, ha - gy, C); run(g, X(0.02), gy, W * 0.24, C, 5 * z);
    const fall = seg(p, 0.08, 0.22), out = seg(p, 0.2, 0.33), str = lerp(0.6, 1, seg(p, 0.24, 0.5)) * st, R = W * 0.3 * out;
    fade(g, st, () => { g.fillStyle = alpha(C.ctrl, 0.26); g.fillRect(c - W * 0.085, yb, W * 0.17, (gy - yb) * fall); if (out > 0) { g.beginPath(); g.ellipse(c, gy, R + W * 0.02, hh * 0.15, 0, Math.PI, 0); g.fill(); }
      for (let i = 0; i < 48; i++) { const s = (p * 11 + i * 0.57) % 1, q = c + ((i * 0.7548) % 1 - 0.5) * W * 0.26, y = yb + s * (gy - yb) * 0.55; line(g, [[q, y], [q - 1.5 * z, y + 11 * z]], alpha(C.ink, 0.85 * (1 - s) ** 1.3), 1.6 * z); }
      // the falling and spreading air: streaks that run along their lines, longer and stronger while it grows
      for (const s of [-1, 1]) for (let j = 0; j < 4; j++) { const d = (0.014 + j * 0.02) * W, lo = gy - hh * (0.035 + j * 0.045), e = W * (0.3 - j * 0.022), pts = [[c + s * d, yb + 4], [c + s * d, lerp(yb, gy, 0.45)], [c + s * d * 1.15, lerp(yb, gy, 0.72)], [c + s * (d * 1.2 + W * 0.045), lo - hh * 0.02], [c + s * e * 0.6, lo], [c + s * e, lo]]; if (j === 3) pts.push([c + s * W * 0.275, gy - hh * 0.24], [c + s * W * 0.235, gy - hh * 0.27]);
        const q = path(curve(pts)), k = 0.42 * fall + 0.58 * out; if (k < 0.03) continue; line(g, q.part(0, k), alpha(C.sys, 0.95), (1.2 + 1.6 * str) * z, { dash: [(7 + 8 * str) * z, 9 * z], off: -p * 1500 * z }); const a = q.at(k - 0.03), b = q.at(k); arrow(g, a.x, a.y, b.x, b.y, C.sys, 2 * z, 8 * z); }
      for (const s of [-1, 1]) for (let i = 0; i < 9; i++) disc(g, c + s * (R + (i % 3 - 1) * 9 * z), gy - (4 + (i * 5.3) % 19) * z * out, (4 + i % 4 * 1.6) * z * out, alpha(mix(C.struct, C.accent, 0.45), 0.42)); });
    for (const [a, b, w, o] of [[-0.1, 0.17, 0.26, 0.55], [0.1, 0.16, 0.28, 0.5], [0, 0.12, 0.3, 0.68]]) cloud(g, X(0.6 + a + (back ? 0.42 * seg(p, 0.87, 0.93) : 0)), hh * b, W * w, C, { c: mix(C.bg, C.ink, o) });
    // three bands that go through both pictures, and the strip of the airspeed below them
    const by = ha + 4, bh = H - by, S = (v) => H - 8 * z - v * (bh - 14 * z) / 0.88, fly = back ? 0 : seg(p, 0.42, 0.47); g.fillStyle = C.bg; g.fillRect(0, ha, W, H - ha); line(g, [[0, ha], [W, ha]], C.line, 1.5);
    for (const [i, [a, b, t]] of BANDS.entries()) { const on = fly * (0.35 + 0.65 * (x >= a - 0.01 && x < b ? 1 : 0)); g.fillStyle = alpha([C.hyd, C.ctrl, C.power][i], 0.17 * on); g.fillRect(X(a), yb, X(b - a), H - yb); if (fly > 0.5 && x > a - 0.02) label(g, env.t(t), X((a + b) / 2), gy + 14 * z, { s: 12.5, w: 700, c: C.ink, mw: X(b - a) - 4 }); }
    const trace = (f, a, b, G) => { const q = []; for (let i = 0; i <= 50; i++) { const u = lerp(a, b, i / 50); q.push([X(u), G(f(u))]); } return q; }, VX = (u) => at(VR, u), won = back ? segLin(p, 0.925, 0.94) : seg(p, 0.38, 0.42);
    fade(g, won, () => { line(g, trace(ve, 0.14, 0.97, S), C.hyd, 1.8, { dash: [6, 5] }); line(g, trace(he, 0.2, 0.72, (v) => Y(v)), C.hyd, 1.8, { dash: [6, 5] }); line(g, [[X(0.05), S(0.36)], [X(0.97), S(0.36)]], C.power, 1.6, { dash: [2, 5] }); });
    const col = !back && x > 0.655 ? C.power : C.accent; if (x > 0.145) { line(g, trace(back ? ve : VX, 0.14, x, S), col, 3 * z); disc(g, X(x), S(back ? ve(x) : VX(x)), 4.5 * z, col); line(g, trace(hx, 0.2, Math.max(0.2, x), (v) => Y(v)), col, 2.6 * z); }
    if (!back && p > 0.8) fade(g, seg(p, 0.8, 0.83), () => { line(g, [...trace(hx, x, 0.88, (v) => Y(v) + gr * 0.5), [X(0.9), gy]], C.power, 2.2, { dash: [3, 5] }); cross(g, X(0.915), gy - 6 * z, 8 * z, C); });
    T.keep([X(x) - len * 0.65, Y(h) - len * 0.2, len * 1.1, len * 0.42]); side(g, X(x), Y(h), len, pit, C, { flip: true, prop: true });
    if (p < 0.18) T("ذيول المطر", X(0.71), lerp(yb, gy, 0.3), { at: "r", d: 4, w: 700, mw: W * 0.27 }); if (p > 0.1 && p < 0.37) T("هواء بارد ينزل", c - W * 0.085, lerp(yb, gy, 0.42), { at: "l", d: 5, c: C.ctrl, w: 700 });
    if (p > 0.3 && p < 0.42) T("حلقة غبار", X(0.9), gy - hh * 0.12, { at: "t", d: 7 * z, w: 700, mw: W * 0.24 }); if (won > 0.5 || p > 0.38 && !back) T("السرعة الجوية", X(0.02), by + 11 * z, { at: "r", d: 2, w: 700 });
    if (won > 0.5 && x < 0.7) T("المتوقع", X(0.9), S(0.52), { at: "tb", d: 3, c: C.hyd }); if (won > 0.5) T("الانهيار", X(0.4), S(0.36), { at: "b", d: 3, c: C.power, w: 700 }); if (back && p > 0.95) T("بعد الانتظار", X(x), Y(h) - len * 0.2, { at: "tl", d: 7 * z, c: C.hyd, w: 700 });
  },
};
