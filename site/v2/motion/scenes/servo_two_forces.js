// E195: inside the regulator of the fuel/air control unit (PP pp. 2-21 to 2-23). Above, its real parts on their one axis: the ball valve on its seat, the fuel diaphragm, the air diaphragm, drawn apart so that each can be seen. Below, the ball in front
// of its hole, enlarged, and the two forces written as they run: more air pulls the ball away, the fuel that then passes pushes back until both are equal; a higher fuel pressure from the pump is answered by a smaller gap. Slowed down, the gap enlarged.
import { cl, seg, lerp, alpha, mix, split, z1, tags, line, poly, box, disc, arrow, fade } from "../draw.js";
const two = (W, H) => split(W, H, W / H > 1.35 ? 0.5 : 0.54), AIR = (p) => 0.36 + 0.64 * seg(p, 0.25, 0.32), BUMP = (p) => seg(p, 0.73, 0.77) * (1 - seg(p, 0.8, 0.9)), FUEL = (p) => 0.36 + 0.64 * seg(p, 0.33, 0.56) + 0.22 * BUMP(p), GAP = (p) => 0.3 + 0.62 * seg(p, 0.27, 0.36) - 0.17 * seg(p, 0.48, 0.58) - 0.25 * seg(p, 0.78, 0.9), outP = (p) => seg(p, 0.03, 0.15);
export default {
  id: "servo_two_forces", kind: "model", dur: 26, three: "aircraft",
  labels: { "الصمام الكروي": "Ball valve", "غشاء الوقود": "Fuel diaphragm", "غشاء الهواء": "Air diaphragm", "قوة الهواء": "Air force", "قوة الوقود": "Fuel force", "المقعد": "Seat", "ضغط المضخة": "Pump pressure" },
  facts: [],
  rect: (W, H) => two(W, H)[0],
  view: (p, C) => { const o = outP(p), in3 = ["servo_ball_valve", "servo_fuel_diaphragm", "servo_air_diaphragm"], far = p < 0.09; return { only: far ? [...in3, "fuel_air_control_unit"] : in3, ghost: far ? ["fuel_air_control_unit"] : [], move: { servo_ball_valve: [0, 0, -0.031 * o], servo_air_diaphragm: [0, 0, 0.03 * o] }, glow: { servo_ball_valve: C.accent }, cam: { fit: in3, dir: [1, 0.28, 0.42], k: lerp(2.6, 1.46, seg(p, 0.03, 0.13)), fov: 24 } }; },
  over(g, W, H, p, C, env) {
    const [A, B] = two(W, H), wide = B[0] > 0, z = z1(W, H), T = tags(g, W, H, C, env), b = env.at("servo_ball_valve"), f = env.at("servo_fuel_diaphragm"), a = env.at("servo_air_diaphragm"), n = seg(p, 0.12, 0.16), dn = wide ? 92 : 58; line(g, wide ? [[B[0], 12], [B[0], H - 12]] : [[12, B[1]], [W - 12, B[1]]], C.line, 1);
    // the enlarged ball in front of its hole; the stem goes out to the left as in the picture above
    const R = (wide ? 74 : 60) * z, lx = wide ? B[0] + B[2] * 0.5 : W - R - 12, ly = wide ? 14 + R : H - R - 10, r = R * 0.3, gap = GAP(p) * R * 0.34, sx = lx + R * 0.34, hx = R * 0.2, bx = sx - Math.sqrt(r * r - hx * hx) - gap, k = p * 26, rich = 0.3 + 0.3 * seg(p, 0.72, 0.76);
    if (b && n > 0) fade(g, n, () => { line(g, wide ? [[b[0] + 12, b[1] - 14], [lx - R * 0.72, ly + R * 0.7]] : [[b[0] + 6, b[1] + 24], [lx + R * 0.1, ly - R]], alpha(C.accent, 0.7), 1.3);
      g.save(); g.beginPath(); g.arc(lx, ly, R, 0, 7); g.clip(); g.fillStyle = mix(C.bg, C.panel, 0.6); g.fillRect(lx - R, ly - R, 2 * R, 2 * R); g.fillStyle = alpha(C.fuel, rich); g.fillRect(lx - R, ly - R, R + sx - lx, 2 * R); g.fillStyle = alpha(C.fuel, 0.22); g.fillRect(sx, ly - R, R, 2 * R);
      for (const d of [-1, 1]) poly(g, [[sx, ly + d * hx], [sx + R * 0.24, ly + d * hx * 1.15], [sx + R * 0.24, ly + d * R], [sx, ly + d * R]], mix(C.panel, C.struct, 0.85), C.ink, 1.2);
      line(g, [[lx - R, ly], [bx, ly]], mix(C.struct, C.ink, 0.5), R * 0.15, { cap: "butt" }); disc(g, bx, ly, r, C.accent, C.ink, 1.4);
      // the fuel goes round the ball and out by the hole: more dots when more passes
      const N = Math.round(5 + 13 * FUEL(p)), g0 = [[-0.75, 0.8], [-0.1, 0.62], [0.2, 0.36]], mouth = (sx + bx + r * 0.75) / 2; for (let i = 0; i < N; i++) for (const d of [-1, 1]) { const u = (k * 0.7 + i / N + (d > 0 ? 0.5 / N : 0)) % 1, q = [[lx - R * 0.8, ly + d * R * 0.85], [bx, ly + d * (r + R * 0.12)], [mouth, ly + d * (hx + (sx - mouth) * 0.5) * 0.98], [sx + R * 0.12, ly + d * hx * 0.45], [lx + R, ly + d * hx * 0.5]], m = u * 4, j = Math.min(3, Math.floor(m)); disc(g, lerp(q[j][0], q[j + 1][0], m - j), lerp(q[j][1], q[j + 1][1], m - j), 1.9 * z, C.ink); }
      g.restore(); disc(g, lx, ly, R, null, C.accent, 1.8); });
    if (p > 0.15 && p < 0.23) T("المقعد", sx + R * 0.12, ly + R * 0.62, { at: wide ? "r" : "l", d: wide ? R * 0.5 : R * 0.9, lead: true });
    if (p > 0.13 && p < 0.23 && b) { T("الصمام الكروي", b[0] + 12, b[1] - (wide ? 34 : 22), { at: "t", d: 4 }); T("غشاء الوقود", f[0] - 8, f[1] - dn, { at: "tr", d: 3 }); T("غشاء الهواء", a[0] + 10, a[1] - dn, { at: "tl", d: 3 }); }
    // the two forces on the one stem, under the parts
    const s2 = seg(p, 0.2, 0.24); if (s2 > 0 && f) fade(g, s2, () => { const x = wide ? A[0] + A[2] * 0.5 : W * 0.5, y = wide ? H * 0.84 : A[3] - 13, L = (wide ? 118 : 128) * z, same = Math.abs(AIR(p) - FUEL(p)) < 0.03 && p > 0.5; arrow(g, x - 3, y, x - 3 - L * AIR(p), y, C.accent, 5 * z, 13 * z); arrow(g, x + 3, y, x + 3 + L * FUEL(p), y, C.fuel, 5 * z, 13 * z); line(g, [[x, y - 9 * z], [x, y + 9 * z]], same ? C.hyd : C.ink, 3 * z); T("قوة الهواء", x - 20 * z, y - 12 * z, { at: "tl", d: 0, c: C.accent }); T("قوة الوقود", x + 20 * z, y - 12 * z, { at: "tr", d: 0, c: C.fuel }); });
    // the same two forces written as they run
    const x0 = wide ? B[0] + 24 : 16, x1 = wide ? W - 18 : lx - R - 16, y1 = wide ? H - 22 : H - 16, y0 = wide ? ly + R + 40 : B[1] + 26, X = (u) => lerp(x0, x1, (u - 0.22) / 0.78), Y = (v) => lerp(y1, y0, v / 1.25); if (s2 > 0) fade(g, s2, () => { line(g, [[x0, y0 - 6], [x0, y1], [x1, y1]], C.muted, 1.4); const us = Array.from({ length: 100 }, (_, i) => 0.22 + 0.78 * i / 99).filter((u) => u <= p); if (us.length > 1) { line(g, us.map((u) => [X(u), Y(AIR(u))]), C.accent, 3 * z); line(g, us.map((u) => [X(u), Y(FUEL(u)) + 2]), C.fuel, 3 * z); } if (p > 0.22) { disc(g, X(p), Y(AIR(p)), 4 * z, C.accent); disc(g, X(p), Y(FUEL(p)) + 2, 4 * z, C.fuel); } if (p > 0.72) line(g, [[X(0.73), y1], [X(0.73), Y(0.3)]], C.ink, 1.4, { dash: [4, 3] }); });
    if (p > 0.72) T("ضغط المضخة", X(0.73), Y(0.3), { at: wide ? "l" : "l", d: 5, c: C.ink });
  },
};
