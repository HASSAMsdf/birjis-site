// P083: high on the approach with the throttle at idle. The wing on the wind's side is lowered and the opposite pedal is pressed: the real surfaces from behind, the path from above
// (it stays on the runway's line while the nose turns away) and from the side (steeper, at the same airspeed); then both are released together. The camera follows the path, so the
// nose is seen going to the right; the bank is given to the finished 3D picture by turning it about its middle (roll), because the camera itself does not roll.
import { seg, lerp, alpha, z1, tags, side, top, runTop, run, sky, land, wind, arrow, line, dial, fade, D2R } from "../draw.js";
const slip = (p) => 0.55 * seg(p, 0.15, 0.27) + 0.45 * seg(p, 0.53, 0.61) - seg(p, 0.76, 0.86), I = [0]; for (let i = 1; i <= 100; i++) I.push(I[i - 1] + slip(i / 100));
const off = (p) => { const i = Math.min(99, Math.floor(p * 100)); return 1 - lerp(I[i], I[i + 1], p * 100 - i) / I[100]; };   // how much of the extra height is left
const roll = (s) => -24 * s * D2R;
const parts = (W, H) => (W / H > 1.9 ? [[0, 0, W * 0.44, H], [W * 0.44, 0, W * 0.2, H], [W * 0.64, 0, W * 0.36, H]] : [[0, 0, W, H * 0.48], [0, H * 0.48, W * 0.4, H * 0.52], [W * 0.4, H * 0.48, W * 0.6, H * 0.52]]);
export default {
  id: "forward_slip", kind: "model", dur: 22, three: "aircraft",
  labels: { "الجناح المنخفض": "Wing lowered", "الدواسة اليمنى": "Right pedal", "الريح": "Wind", "الهواء النسبي": "Relative wind", "المسار الصحيح": "Correct path", "المقاومة": "Drag", "السرعة": "Airspeed", "انزلاق أكبر": "More slip" },
  facts: [],
  rect: (W, H) => parts(W, H)[0],
  view: (p, C) => { const s = slip(p); return { anim: { aileron: 0.5 + 0.5 * s, rudder: 0.5 + 0.5 * s }, ghost: "rest", glow: { aileron: C.accent, rudder: C.ctrl }, cam: { fit: ["wing_skin", "rudder"], dir: [-1, 0.4, 0.42 * s], k: 0.98 + 0.36 * s, fov: 28 } }; },
  over(g, W, H, p, C, env) {
    const [A, B, D] = parts(W, H), z = z1(W, H), T = tags(g, W, H, C, env), s = slip(p), wide = B[1] === 0;
    // the bank: the 3D picture is turned on the part of the stage that is drawn over afterwards, then put back in its place
    const a0 = roll(s), mx = A[0] + A[2] / 2, my = A[1] + A[3] / 2, turned = (q) => q && [mx + (q[0] - mx) * Math.cos(a0) - (q[1] - my) * Math.sin(a0), my + (q[0] - mx) * Math.sin(a0) + (q[1] - my) * Math.cos(a0)];
    if (s > 0.001) { const d = env.dpr || 1, w = A[2], h = A[3], x = W - w, y = H - h; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = C.bg; g.fillRect(x, y, w, h); g.translate(x + w / 2, y + h / 2); g.rotate(a0); g.drawImage(g.canvas, 2 * d, 2 * d, (w - 4) * d, (h - 4) * d, 2 - w / 2, 2 - h / 2, w - 4, h - 4); g.restore(); g.drawImage(g.canvas, x * d, y * d, w * d, h * d, 0, 0, w, h); }
    // on the aircraft: which wing goes down, which pedal
    const e = turned(env.at("aileron", "L")), r = turned(env.at("rudder")); fade(g, s * 1.6, () => { if (e) { arrow(g, e[0], e[1] + 8 * z, e[0], e[1] + (16 + 26 * s) * z, C.accent, 4 * Math.min(z, 1.4), 12); } if (r) arrow(g, r[0] + 9 * z, r[1], r[0] + (18 + 24 * s) * z, r[1], C.ctrl, 4 * Math.min(z, 1.4), 12); }); if (s > 0.35) { if (e) T("الجناح المنخفض", e[0], e[1] + (16 + 26 * s) * z, { at: "b", d: 5, c: C.accent }); if (r) T("الدواسة اليمنى", r[0] + (18 + 24 * s) * z, r[1], { at: "rb", d: 5, c: C.ctrl }); }
    // from above: up the picture is towards the runway
    g.save(); g.beginPath(); g.rect(...B); g.clip(); land(g, B[0], B[1] - 4, B[2], B[3] + 4, C); const cx = B[0] + B[2] * 0.52, L = B[3] * 0.36, y0 = B[1] + B[3] * 0.12; runTop(g, cx, y0, L, B[2] * 0.2, 0, C, { bars: true }); line(g, [[cx, y0 + L / 2], [cx, B[1] + B[3]]], C.ink, 1.4, { dash: [5, 6] });
    wind(g, B, 0, p * 900 * z, alpha(C.sys, 0.45), { n: 8, len: 16 }); const ay = B[1] + B[3] * lerp(0.7, 0.55, p), len = Math.min(B[2] * 0.62, B[3] * 0.36), h = 26 * s; top(g, cx, ay, len, h, C, { hi: { aileron: C.accent, rudder: C.ctrl } }); fade(g, s * 1.5 * seg(p, 0.3, 0.35), () => { for (const k of [-0.14, 0.14, 0.42]) { const a = h * D2R, X = cx - Math.sin(a) * len * k - Math.cos(a) * len * 0.07, Y = ay + Math.cos(a) * len * k - Math.sin(a) * len * 0.07; arrow(g, X - len * 0.14, Y - len * 0.58, X, Y, C.sys, 3, 9); } });
    g.restore(); if (s > 0.35 && p > 0.33) T("الهواء النسبي", cx - len * 0.17, ay - len * 0.72, { at: "t", d: 3, c: C.sys, mw: B[2] - 8 }); else if (p < 0.14) { T("الريح", B[0] + 26 * z, B[1] + B[3] * 0.62, { at: "t", d: 4, c: C.sys }); arrow(g, B[0] + 8, B[1] + B[3] * 0.62, B[0] + 40 * z, B[1] + B[3] * 0.62, C.sys, 3.4, 10); }
    // from the side: the correct path and the way really flown
    g.save(); g.beginPath(); g.rect(...D); g.clip(); const gy = D[1] + D[3] * 0.88, X = (u) => D[0] + D[2] * lerp(0.17, 0.7, u), hc = (u) => D[3] * lerp(wide ? 0.42 : 0.36, 0.08, u), Y = (u) => gy - hc(u) - off(u) * D[3] * 0.27; sky(g, D[0], D[1], D[2], gy - D[1], C); land(g, D[0], gy, D[2], D[1] + D[3] - gy, C); run(g, X(1.12), gy, D[2], C, 7 * z); line(g, [[X(-0.4), gy - hc(-0.4)], [X(1.2), gy]], C.hyd, 2, { dash: [7, 5] });
    const q = []; for (let i = 0; i <= 50; i++) { const u = Math.min(p, i / 50); q.push([X(u), Y(u)]); if (u >= p) break; } line(g, q, C.accent, 2.6); const l2 = Math.min(D[2] * 0.36, D[3] * 0.4); side(g, X(p), Y(p) - l2 * 0.04, l2, -3 - 6 * s, C, { flip: true, prop: true, hi: s > 0.1 ? { rudder: C.ctrl, aileron: C.accent } : {} }); g.restore();
    line(g, wide ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 2); line(g, [[D[0], D[1]], [D[0], D[1] + D[3]]], C.line, 2); T.keep([X(p) - l2 * 0.6, Y(p) - l2 * 0.22, l2 * 1.1, l2 * 0.4]);
    if (p > 0.32 && s > 0.1) { const a = Math.atan2(Y(p + 0.02) - Y(p - 0.02), X(p + 0.02) - X(p - 0.02)), k = l2 * (0.25 + 0.6 * s), t = [X(p) - l2 * 0.62 * Math.cos(a), Y(p) - l2 * 0.05 - l2 * 0.62 * Math.sin(a)]; arrow(g, ...t, t[0] - k * Math.cos(a), t[1] - k * Math.sin(a), C.sys, 4, 11); if (p < 0.6) T("المقاومة", t[0] - k * 0.6 * Math.cos(a), t[1] - k * 0.6 * Math.sin(a), { at: "rt", d: 9, c: C.sys }); }
    const R = Math.min(D[2] * 0.13, D[3] * 0.13), dx = D[0] + D[2] - R - 8 * z, dy = D[1] + R + 8 * z; dial(g, dx, dy, R, 0.5, C, { arcs: [[0.46, 0.54, C.hyd]] }); T.keep([dx - R, dy - R, 2 * R, 2 * R]); T("السرعة", dx, dy + R, { at: "b", d: 3, c: C.hyd }); if (p < 0.3 || p > 0.86) T("المسار الصحيح", X(0.14), gy - hc(0.14), { at: "bB", d: 14, c: C.hyd, mw: D[2] * 0.6 }); if (p > 0.6 && p < 0.76) T("انزلاق أكبر", X(p), Y(p), { at: "lb", d: l2 * 0.3, c: C.accent, mw: D[2] * 0.4 });
  },
};
