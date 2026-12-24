// P114: the camera flies beside the aircraft, and small balloons hang in the air, so their motion past the aircraft is the relative wind itself. Parked in still air they do not move. In flight they come from the front, exactly against the path.
// Then the whole air drifts against the aircraft: the ground slows down, the balloons do not. In a descent they come from below, in a climb from above, always along the path.
import { cl, seg, lerp, alpha, mix, D2R, z1, tags, side, ground, sky, line, disc, arrow, bar, tree, fade, poly } from "../draw.js";
const G = (p) => (-15 * seg(p, 0.62, 0.68) + 15 * seg(p, 0.79, 0.84) + 13 * seg(p, 0.84, 0.89)) * D2R, V = (p) => (p < 0.2 ? 0 : 1), HW = (p) => 0.55 * (seg(p, 0.41, 0.46) - seg(p, 0.6, 0.64));   // the angle of the path, the speed through the air, the wind against the aircraft
const sum = (p) => { let a = 0, b = 0, c = 0; const n = 120, d = p / n; for (let i = 0; i < n; i++) { const q = d * (i + 0.5), v = V(q) * d, g = G(q); a += v * Math.cos(g); b += v * Math.sin(g); c += v * Math.cos(g) - (V(q) ? HW(q) * d : 0); } return [a, b, c]; };   // the way flown through the air (forward, up) and over the ground
export default {
  id: "relative_wind", kind: "flight", dur: 24,
  labels: { "الهواء ساكن": "Still air", "لا ريح نسبية": "No relative wind", "مسار الطيران": "Flight path", "الريح النسبية": "Relative wind", "الريح": "Wind", "السرعة في الهواء": "Speed through the air", "السرعة الأرضية": "Groundspeed" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), gr = p < 0.2, len = Math.min(W * 0.36, H * 0.52), x = W * 0.54, gy0 = H * 0.86, y = gr ? gy0 - ground(len) : H * 0.47, a = G(p), [sx, sy, sg] = sum(p), K = W * 3.4, hw = p < 0.2 ? 0 : HW(p);
    sky(g, 0, 0, W, H, C); const gy = gr ? gy0 : H * 0.9 + cl(sy * K * 0.3, -H * 0.05, H * 0.03);
    g.fillStyle = mix(C.bg, C.hyd, 0.22); g.fillRect(0, gy, W, H - gy + 2); line(g, [[0, gy], [W, gy]], mix(C.bg, C.hyd, 0.6), 2); const M = (v, q) => ((v % q) + q) % q;
    for (let i = 0; i < 7; i++) tree(g, M(i * W * 0.2 + 20 + (i % 2) * 22 + sg * K, W * 1.4) - W * 0.2, gy + 3, (20 + (i % 3) * 7) * z, C);
    // the balloons: they hang in the air
    const mx = W + 80, my = H * 0.86, R = 4.2 * z; g.save(); g.beginPath(); g.rect(0, 0, W, gy - 26 * z); g.clip(); for (let i = 0; i < 18; i++) { const bx = M(i * 0.7548777 * mx + sx * K, mx) - 40, by = M((i * 0.5698403 + 0.05) * my + sy * K, my); if (!gr) line(g, [[bx, by], [bx - Math.cos(a) * 26 * z, by - Math.sin(a) * 26 * z]], alpha(C.accent, 0.34), 1.6); disc(g, bx, by, R, C.accent); line(g, [[bx, by + R], [bx, by + R + 6 * z]], alpha(C.ink, 0.6), 1.1); } g.restore();
    // the aircraft
    const pit = gr ? 0 : p < 0.62 ? 2 : lerp(2, -2, seg(p, 0.62, 0.68)) + 14 * seg(p, 0.8, 0.87); side(g, x, y, len, pit, C, { prop: !gr }); T.keep([x - len * 0.5, y - len * 0.2, len, len * 0.4]);
    if (gr) { if (p > 0.03) T("الهواء ساكن", W * 0.5, H * 0.12, { at: "c", c: C.accent }); if (p > 0.08) T("لا ريح نسبية", x, y - len * 0.2, { at: "t", d: 12 }); return; }
    // the path, and against it the relative wind
    const u = [Math.cos(a), Math.sin(a)], n = [x - len * 0.52, y - 0.02 * len], L = Math.min(n[0] - 14, W * 0.26), in1 = seg(p, 0.21, 0.27), pe = [n[0] - u[0] * L, n[1] - u[1] * L], o = 26 * z; fade(g, in1, () => {
      line(g, [n, [n[0] - u[0] * L * 0.95, n[1] - u[1] * L * 0.95]], C.ctrl, 2.4, { dash: [7, 5] }); arrow(g, n[0] - u[0] * L * 0.8, n[1] - u[1] * L * 0.8, ...pe, C.ctrl, 2.6, 10); T.keep([pe[0], Math.min(pe[1], n[1]) - 6, L, Math.abs(pe[1] - n[1]) + 12]); T("مسار الطيران", pe[0] + L * 0.42, Math.min(pe[1], n[1]), { at: "t", d: 9, c: C.ctrl });
      const s = [pe[0] + 4, pe[1] + o], e = [s[0] + u[0] * L * 0.98, s[1] + u[1] * L * 0.98]; arrow(g, ...s, ...e, C.accent, 5 * Math.min(z, 1.4), 13); T.keep([s[0], Math.min(s[1], e[1]) - 6, L, Math.abs(s[1] - e[1]) + 12]); T("الريح النسبية", s[0] + L * 0.42, Math.max(s[1], e[1]), { at: "b", d: 9, c: C.accent }); });
    // the wind of the weather: only the ground feels it
    const w = seg(p, 0.41, 0.45) * (1 - seg(p, 0.605, 0.625)); if (w > 0) fade(g, w, () => { const X = W - 34 * z, Y = gy - 40 * z; line(g, [[X, gy], [X, Y]], C.muted, 2.4); poly(g, [[X, Y], [X + 27 * z, Y + 4], [X + 27 * z, Y + 9], [X, Y + 13 * z]], C.sys, C.ink, 1.1); T.keep([X - 3, Y, 32 * z, 18 * z]); T("الريح", X - 4, Y + 6 * z, { at: "l", d: 6, c: C.sys });
      const bw = Math.min(W * 0.3, 150), bx = W - bw - 12, by = 14; [["السرعة في الهواء", 0.9, C.accent], ["السرعة الأرضية", 0.9 * (1 - hw), C.sys]].forEach(([t, v, c], i) => { const Y1 = by + i * 24 * Math.max(z, 0.9); bar(g, bx, Y1, bw, 12, v, C, { c }); T(t, bx, Y1 + 6, { at: "l", d: 6, c }); }); });
  },
};
