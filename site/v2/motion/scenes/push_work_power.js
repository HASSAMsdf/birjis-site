// E102: the aircraft pushed back by its tow bar: held by a chock (no work), then moved (work), then moved the same way in half the time (twice the power); last, a wrench: the same force farther out gives more torque and nothing turns.
import { seg, segLin, lerp, alpha, split, z1, tags, fade, side, ground, sideAt, person, hangar, arrow, line, poly, bar, disc, nut, badge, PI2 } from "../draw.js";
export default {
  id: "push_work_power", kind: "diagram", dur: 20,
  labels: { "القوة": "Force", "المسافة": "Distance", "حاجز العجلة": "Chock", "الزمن": "Time", "الشغل": "Work", "القدرة": "Power", "العزم": "Torque", "الذراع": "Arm" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 2, [A, B] = wide ? split(W, H, 0.57) : [[0, 0, W, H * 0.57], [0, H * 0.57, W, H * 0.43]], z = Math.min(1.35, z1(W, H)), T = tags(g, W, H, C, env), tq = seg(p, 0.76, 0.81);
    // the two runs: the same distance, the second in half the time
    const r1 = segLin(p, 0.27, 0.47), r2 = segLin(p, 0.6, 0.7), back = seg(p, 0.52, 0.57), len = Math.min(A[2] * 0.55, A[3] * 1.15), gy = A[1] + A[3] * (wide ? 0.72 : 0.82), x0 = len * 0.7 + (A[2] - len * 1.82) / 2, D = len * 0.42, d = p < 0.55 ? D * r1 * (1 - back) : D * r2, x = x0 + d, y = gy - ground(len), chock = 1 - seg(p, 0.21, 0.27);
    fade(g, 1 - tq, () => {
      fade(g, 0.45, () => hangar(g, x0 + D + len * 0.12, gy, len * 1.12, Math.min(len * 0.66, A[3] * 0.72), C)); line(g, [[A[0] + 4, gy], [A[0] + A[2] - 4, gy]], C.muted, 2.5);
      const nw = sideAt("nose_wheel_tire", x, y, len), mw = sideAt("main_wheel_tire", x, y, len), h = len * 0.3, px = nw[0] - len * 0.24;
      side(g, x, y, len, 0, C, { edge: C.ink }); person(g, px, gy, h, C, { face: 1, reach: [px + h * 0.24, gy - h * 0.55], walk: d * 0.12 }); line(g, [[px + h * 0.24, gy - h * 0.55], [nw[0], nw[1]]], C.struct, 3 * z);
      if (chock > 0.02) { const cx = mw[0] + len * 0.055, cs = len * 0.05; fade(g, chock, () => { poly(g, [[cx, gy], [cx + cs * 1.7, gy], [cx + cs * 1.1, gy - cs * 1.2]], C.accent, C.ink, 1.2); T("حاجز العجلة", cx + cs, gy, { at: "b", d: 6 * z, c: C.accent }); }); }
      if (p < 0.21 || p > 0.27 && p < 0.52 || p > 0.6) { arrow(g, px - h * 0.1, gy - h * 1.25, px + h * 1.05, gy - h * 1.25, C.ctrl, 4 * z, 11 * z); T("القوة", px + h * 0.4, gy - h * 1.25, { at: "t", d: 5 * z, c: C.ctrl }); }
      if (d > 4) { const n0 = nw[0] - d, yy = gy + 10 * z; line(g, [[n0, gy + 3], [n0, yy + 7]], C.accent, 1.6); arrow(g, n0, yy, nw[0], yy, C.accent, 3, 9); T("المسافة", (n0 + nw[0]) / 2, yy, { at: "b", d: 6 * z, c: C.accent }); }
      // time, work and power of each run
      const G = ["الزمن", "الشغل", "القدرة"], cw = B[2] / 3, bh = B[3] * (wide ? 0.42 : 0.5), by = B[1] + B[3] * (wide ? 0.26 : 0.12), U = [r1, r2], held = segLin(p, 0.02, 0.2) * (1 - seg(p, 0.21, 0.26));
      G.forEach((nm, i) => { const cx = B[0] + cw * (i + 0.5); [0, 1].forEach((k) => { const o = k ? seg(p, 0.55, 0.6) : 1, X = cx + (k - 0.5) * cw * 0.42; fade(g, o, () => {
        if (!i) { const r = Math.min(cw * 0.19, bh * 0.3), Y = by + bh - r - 2, tm = U[k] * (k ? 0.25 : 0.5) + (k ? 0 : held * 0.5), a = tm * PI2 - PI2 / 4; disc(g, X, Y, r, C.panel, C.muted, 1.5); if (tm > 0) { g.beginPath(); g.moveTo(X, Y); g.arc(X, Y, r, -PI2 / 4, a); g.closePath(); g.fillStyle = alpha(C.accent, 0.45); g.fill(); } line(g, [[X, Y], [X + Math.cos(a) * r * 0.85, Y + Math.sin(a) * r * 0.85]], C.ink, 2.2); badge(g, k + 1, X, Y - r - 13 * z, 8 * z, C, C.muted); }
        else { const v = i === 1 ? U[k] * 0.6 : (U[k] > 0 ? 1 : 0) * (k ? 0.9 : 0.45) * Math.min(1, U[k] * 8); bar(g, X - 9 * z, by, 18 * z, bh, v, C, { up: true, c: i === 1 ? C.hyd : C.accent }); badge(g, k + 1, X, by + bh + 13 * z, 8 * z, C, C.muted); } }); }); T(nm, cx, by + bh + (i ? 24 : 4) * z, { at: "b", d: i ? 0 : 20 * z, c: i === 2 && p > 0.58 || i === 1 && p < 0.55 ? C.accent : C.ink, mw: cw - 14 }); });
    });
    // the wrench
    fade(g, tq, () => {
      const k = seg(p, 0.84, 0.95), nx = A[0] + A[2] * 0.2, ny = A[1] + A[3] * (wide ? 0.5 : 0.62), L = A[2] * 0.68, a = L * lerp(0.5, 1, k), fy = Math.min(A[3] * 0.4, L * 0.34);
      line(g, [[nx + L * 0.13, ny], [nx + L, ny]], C.struct, L * 0.075); g.beginPath(); g.arc(nx, ny, L * 0.115, -2.55, 2.55); g.strokeStyle = C.struct; g.lineWidth = L * 0.06; g.stroke(); nut(g, nx, ny, L * 0.082, 0, C, C.ink); disc(g, nx, ny, L * 0.03, C.bg, C.ink, 1.5);
      if (k > 0.4) arrow(g, nx + L / 2, ny - fy, nx + L / 2, ny - 5, alpha(C.ctrl, 0.35), 4 * z, 12 * z); arrow(g, nx + a, ny - fy, nx + a, ny - 5, C.ctrl, 4 * z, 12 * z); line(g, [[nx, ny + L * 0.12], [nx, ny + L * 0.24]], C.accent, 1.6); line(g, [[nx + a, ny + 8], [nx + a, ny + L * 0.24]], C.accent, 1.6); arrow(g, nx + a * 0.5, ny + L * 0.2, nx, ny + L * 0.2, C.accent, 2.5, 9); arrow(g, nx + a * 0.5, ny + L * 0.2, nx + a, ny + L * 0.2, C.accent, 2.5, 9);
      T.keep([nx - L * 0.14, ny - L * 0.14, L * 0.28, L * 0.26]); T("القوة", nx + a, ny - fy, { at: "t", d: 5, c: C.ctrl }); T("الذراع", nx + a / 2, ny + L * 0.2, { at: "b", d: 8, c: C.accent });
      const cx = (i) => B[0] + B[2] * (i ? 0.7 : 0.3), bh = B[3] * (wide ? 0.46 : 0.6), by = B[1] + B[3] * (wide ? 0.24 : 0.12); [["العزم", 0.45 + 0.45 * k, C.accent], ["الشغل", 0, C.hyd]].forEach(([n, v, c], i) => { bar(g, cx(i) - 12 * z, by, 24 * z, bh, v, C, { up: true, c }); if (!i && k > 0.4) line(g, [[cx(0) - 19 * z, by + bh * 0.55], [cx(0) + 19 * z, by + bh * 0.55]], C.ink, 2, { dash: [4, 4] }); T(n, cx(i), by + bh, { at: "b", d: 6 * z, c: i ? C.ink : C.accent }); });
    });
  },
};
