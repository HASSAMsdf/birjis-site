// E041: the tail touches the runway in the flare. Outside there is only a small scrape; under the skin of the real aircraft the blow goes on to the aft bulkheads, to the attach points of the two stabilizers that they carry, and to
// the cables that run between them. Those three are inspected before the next flight.
import { seg, lerp, alpha, mix, split, z1, tags, side, sideAt, run, line, disc, badge, lens, fade, pipe } from "../draw.js";
// the boxes: the 3D tail, the aircraft on the runway, the lens [x, y, r]
const lay = (W, H) => { const q = W / H; return q > 2 ? [[0, 0, W * 0.64, H], [W * 0.64, 0, W * 0.36, H * 0.52], [W * 0.82, H * 0.7, H * 0.16]] : q > 1.35 ? [[0, 0, W * 0.68, H * 0.65], [0, H * 0.65, W * 0.68, H * 0.35], [W * 0.84, H * 0.42, W * 0.12]] : [[0, 0, W, H * 0.6], [0, H * 0.6, W * 0.68, H * 0.4], [W * 0.83, H * 0.77, H * 0.12]]; }, TAIL = ["fuselage", "horizontal_stabilizer", "elevator", "vertical_stabilizer", "rudder"], X = 0.375, S = 0.55, K = 0.72, L = 0.87;
export default {
  id: "tail_strike", kind: "model", dur: 20, three: "aircraft",
  labels: { "خدش صغير": "Small scrape", "الحواجز الخلفية": "Aft bulkheads", "المقويات الطولية": "Stringers", "نقاط التثبيت": "Attach points", "الكابلات": "Cables", "أحمال الذيل": "Tail loads" },
  facts: [],
  rect: (W, H) => lay(W, H)[0],
  view(p, C) {
    const x = p >= X, st = p >= S && p < K, cb = p >= K, A = C.accent;
    return { only: TAIL, ghost: x ? (st ? ["fuselage", "elevator", "rudder"] : TAIL) : [], solid: x ? ["tailcone_bulkhead"].concat(cb ? ["control_cable", "pulley"] : ["stringer"]) : [],
      glow: x ? { tailcone_bulkhead: st || (cb && p < L) ? C.struct : A, ...(cb ? {} : { stringer: C.struct }), ...(st ? { horizontal_stabilizer: A, vertical_stabilizer: A } : {}), ...(cb ? { control_cable: A, pulley: A } : {}) } : {},
      cam: { fit: ["tailcone_bulkhead", "horizontal_stabilizer"], dir: [-0.12, -0.3, -1], k: 0.74, fov: 24 } };
  },
  over(g, W, H, p, C, env) {
    const [A, f, N] = lay(W, H), z = z1(W, H), T = tags(g, W, H, C, env), a = (id) => env.at(id) || [A[0] + A[2] / 2, A[1] + A[3] / 2], bk = a("tailcone_bulkhead"), hs = a("horizontal_stabilizer"), m = (hs[0] - bk[0]) / 0.82;
    line(g, f[0] > 0 ? [[f[0], 10], [f[0], H - 10]] : [[10, f[1]], [A[2] - 10, f[1]]], C.line, 1); if (A[2] < W && !f[0]) line(g, [[A[2], 10], [A[2], H - 10]], C.line, 1);
    // the blow: from the scrape on the belly it spreads inside the tailcone, through the aft bulkheads
    const hit = seg(p, 0.13, 0.16), sc = [hs[0] - 0.3 * m, hs[1] + 0.2 * m], aft = [hs[0] + 0.02 * m, hs[1] + 0.03 * m];
    const mark = (x, y, k, u) => { for (let i = 0; i < 4; i++) line(g, [[x - k * (0.5 - i * 0.06), y - k * 0.1 + i * k * 0.07], [x - k * (0.5 - i * 0.06) + k * (0.8 + 0.1 * (i % 2)) * u, y - k * 0.1 + i * k * 0.07 - k * 0.015]], i % 2 ? C.power : mix(C.power, C.bg, 0.45), Math.max(1.2, k * 0.05)); };
    if (hit > 0) mark(sc[0], sc[1], 0.42 * m, hit);
    if (p >= X && p < S) { g.save(); g.beginPath(); for (const [x, y] of [[-3, -0.42], [-0.82, -0.23], [0.12, -0.16], [0.12, 0.17], [-0.82, 0.25], [-3, 0.4]]) g.lineTo(aft[0] + x * m, aft[1] + y * m); g.clip(); for (let i = 0; i < 6; i++) { const u = seg(p, X + 0.02 + i * 0.022, X + 0.07 + i * 0.022); if (u > 0) fade(g, u * (1 - 0.13 * i), () => { g.beginPath(); g.arc(sc[0], sc[1] - 0.05 * m, (0.12 + 0.24 * i + 0.1 * u) * m, 0, 6.3); g.strokeStyle = C.power; g.lineWidth = 3.2 * z; g.stroke(); }); } g.restore(); }
    T.keep([sc[0] - 0.3 * m, sc[1] - 0.1 * m, 0.6 * m, 0.2 * m]);
    if (p >= X && p < S) { const t = [lerp(bk[0], aft[0], 0.45), bk[1] - 0.62 * m]; for (const q of [[bk[0], bk[1] - 0.16 * m], [aft[0] + 0.05 * m, aft[1] - 0.13 * m]]) line(g, [t, q], C.accent, 1.4); T("الحواجز الخلفية", ...t, { at: "t", d: 0, c: C.accent }); T("المقويات الطولية", lerp(bk[0], hs[0], 0.4), bk[1] + 0.2 * m, { at: "bB", d: 16 * z, lead: true, c: C.muted }); }
    // the attach points on the last bulkhead; the tail loads run in through them from the two surfaces, then forward in the fuselage
    if (p >= S && p < K) { const u = seg(p, S + 0.02, S + 0.07), v = seg(p, S + 0.05, S + 0.15), M = ([x, y]) => [aft[0] + x * m, aft[1] + y * m], Q = [M([-0.14, -0.12]), M([0.22, -0.12])]; for (const q of [[[0.08, -0.8], [-0.06, -0.4], [-0.14, -0.12], [-0.32, -0.04], [-2.4, 0.02]], [[0.5, -0.62], [0.32, -0.34], [0.22, -0.12], [0, 0.06], [-2.4, 0.14]]]) pipe(g, q.map(M), C, C.ink, v, p * 700 * z, { bare: true, w: 2 * z, gap: 20 * z, r: 2.7 * z }); for (const q of Q) disc(g, ...q, 5 * z * u, C.bg, "#7A4A00", 2.6 * z);
      T("نقاط التثبيت", ...Q[0], { at: "l", d: 12 * z, c: C.accent }); T("أحمال الذيل", ...M([-0.02, -0.6]), { at: "l", d: 12 * z }); }
    if (p >= K && p < L) T("الكابلات", lerp(bk[0], hs[0], 0.3), bk[1] + 0.05 * m, { at: "bB", d: 26 * z, lead: true, c: C.accent });
    if (p >= L) [["الحواجز الخلفية", bk[0], bk[1], "tT", 34], ["نقاط التثبيت", aft[0] + 0.1 * m, aft[1] - 0.08 * m, "tT", 40], ["الكابلات", bk[0] - 0.55 * m, bk[1] + 0.1 * m, "bB", 30]].forEach(([t, x, y, s, d], i) => { const u = seg(p, L + 0.01 + i * 0.025, L + 0.035 + i * 0.025); fade(g, u, () => { badge(g, String(i + 1), x, y, 9 * z, C); T(t, x, y, { at: s, d: d * z * 0.5, c: C.ink }); }); });
    // below: the same thing as the student saw it, from outside
    const gy = f[1] + f[3] * 0.84, len = Math.min(f[2] * 0.86, f[3] * 1.8), up = seg(p, 0, 0.13) - seg(p, 0.2, 0.3), pit = 3 + 9.5 * up - 3 * seg(p, 0.2, 0.3), x = f[0] + f[2] * 0.42;
    g.save(); g.beginPath(); g.rect(f[0], f[1], f[2], f[3]); g.clip(); run(g, f[0], gy, f[2], C, 7 * z);
    const tail = (Y) => { const q = sideAt("elevator", x, Y, len, pit); return [q[0] - len * 0.09, q[1] + len * 0.035]; }, y = gy - Math.max(sideAt("main_wheel_tire", x, 0, len, pit)[1] + len * 0.028, tail(0)[1]) - (1 - seg(p, 0.02, 0.13)) * 9 * z; side(g, x, y, len, pit, C, { prop: true }); g.restore();
    const s2 = tail(y); if (hit > 0) { if (p < 0.24) for (let i = 0; i < 7; i++) { const an = -2.9 + i * 0.42, r0 = len * 0.02, r1 = len * (0.045 + 0.03 * (i % 2)); line(g, [[s2[0] + Math.cos(an) * r0, gy + Math.sin(an) * r0], [s2[0] + Math.cos(an) * r1, gy + Math.sin(an) * r1]], alpha(C.power, 1 - seg(p, 0.2, 0.24)), 2 * z); } disc(g, s2[0], s2[1], 2.4 * z, C.power); }
    const q = seg(p, 0.23, 0.3); if (q > 0) { const [cx, cy] = N, r = N[2] * q, an = Math.atan2(cy - s2[1], cx - s2[0]); line(g, [s2, [cx - Math.cos(an) * r, cy - Math.sin(an) * r]], alpha(C.ink, 0.5), 1.2);
      lens(g, cx, cy, r, C, () => { for (const [c, y0] of [[mix(C.panel, C.ink, 0.82), -1], ["#24344F", 0.1], [C.bg, 0.62]]) { g.fillStyle = c; g.fillRect(cx - r, cy + r * y0, 2 * r, 2 * r); } mark(cx + r * 0.05, cy + r * 0.42, r * 0.8, 1); }); T.keep([cx - r, cy - r, 2 * r, 2 * r]); if (q > 0.9) T("خدش صغير", cx, cy + r, { at: "b", d: 9 * z }); }
  },
};
