// P260: the control wheel no longer moves the elevator. The trim wheel settles the airplane level and is then left alone; more or less power alone makes the glide shallower or
// steeper. Close to the ground: closing the throttle weakens the push on the tail, the nose drops and the nosewheel touches first; trim toward full nose up together with power
// makes the push grow and brings the airplane level (172S books, IM pp. 3-15 and 3-16).
import { seg, segLin, lerp, alpha, mix, fade, split, z1, tags, side, sideAt, ground, sky, land, hills, tree, run, plunger, arrow, line, box, disc, tick, cross } from "../draw.js";
const kf = (p, ...k) => { let i = 0; while (i < k.length - 4 && p > k[i + 2]) i += 2; return lerp(k[i + 1], k[i + 3], seg(p, k[i], k[i + 2])); };
const rate = (s) => kf(s, 0.28, 0, 0.32, 1.9, 0.5, 1.9, 0.54, 0.3, 0.74, 0.3, 0.78, 1.7, 1, 1.7), drop = (s) => { let h = 0; for (let i = 0; i < 100 * s; i++) h += rate(i / 100) / 100; return h / 0.905; }, way = (p) => 0.28 * segLin(p, 0, 0.33) + 0.72 * segLin(p, 0.33, 0.61);
const POW = [0, 0.48, 0.2, 0.48, 0.28, 0.62, 0.33, 0.62, 0.35, 0.28, 0.42, 0.28, 0.45, 0.52, 0.52, 0.52, 0.55, 0.32, 0.645, 0.32, 0.69, 0, 0.785, 0, 0.79, 0.32, 0.81, 0.32, 0.87, 0.5, 0.945, 0.5, 0.97, 0], TRIM = [0, 0, 0.17, 0, 0.29, 1, 0.785, 1, 0.79, 1, 0.815, 1, 0.9, 3.2];
export default {
  id: "power_flies_glide", kind: "flight", dur: 26,
  labels: { "المقود": "Control wheel", "عجلة الموازنة": "Trim wheel", "العجلة ثابتة": "Trim still", "الخانق": "Throttle", "قدرة أقل": "Less power", "قدرة أكثر": "More power", "عجلة الأنف أولاً": "Nosewheel first", "وضع أفقي": "Level attitude", "دفة الارتفاع": "Elevator", "القلابات": "Flaps", "الهواء على الذيل": "Air on the tail" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.6), wide = B[0] > 0, z = z1(W, H), T = tags(g, W, H, C, env), pw = kf(p, ...POW), tr = kf(p, ...TRIM), close = p > 0.625, right = p >= 0.79, [ax, ay, aw, ah] = A;
    g.save(); g.beginPath(); g.rect(...A); g.clip(); sky(g, ax, ay, aw, ah, C);
    if (!close) {
      // ---- near at first, to see the elevator that does not follow; then the whole way down, from the right to the runway on the left
      const near = 1 - seg(p, 0.325, 0.37), far = 1 - near, l0 = Math.min(aw * 0.25, ah * 0.4), len = lerp(l0, Math.min(aw * 0.74, ah * 1.1), near), gy = ay + ah * 0.9, X = (s) => ax + aw * (0.84 - 0.66 * s), y1 = gy - ground(l0) - l0 * 0.12, y0 = Math.max(ay + ah * 0.22, y1 - aw * 0.4), Y = (s) => lerp(y0, y1, drop(s)), s = way(p), pit = p < 0.33 ? kf(p, 0.14, 1, 0.18, -4, 0.21, -4, 0.27, 3, 0.31, 1) : kf(s, 0.28, 1, 0.34, -6, 0.48, -6, 0.56, 0, 0.72, 0, 0.8, -5, 1, -4);
      hills(g, ax, gy + 1, aw, ah * 0.16, C); land(g, ax, gy, aw, ay + ah - gy, C); const px = lerp(X(s), ax + aw * 0.47, near), py = lerp(Y(s), ay + ah * 0.44, near);
      fade(g, far, () => { for (const u of [0.42, 0.6, 0.9]) tree(g, ax + aw * u, gy + 3, 13 * z, C); run(g, ax, gy, aw * 0.27, C, 6);
        const q = []; for (let i = 0; i <= 60; i++) { const u = s * i / 60; q.push([X(u), Y(u)]); } line(g, q, alpha(C.fuel, 0.9), 2.4, { dash: [7, 5] }); });
      side(g, px, py, len, pit, C, { prop: true, turn: { wing_flaps: 20 * seg(p, 0.15, 0.2), elevator: -7 * tr }, hi: { elevator: p < 0.15 ? C.power : C.accent, ...(p > 0.15 && p < 0.33 ? { wing_flaps: C.accent } : {}) } }); T.keep([px - len * 0.4, py - len * 0.18, len * 1.05, len * 0.36]);
      if (near > 0.95) { const e = sideAt("elevator", px, py, len, pit), f = sideAt("wing_flaps", px, py, len, pit); T("دفة الارتفاع", ...e, { at: "b", d: 16 * z, c: p < 0.15 ? C.power : C.accent, lead: true }); if (p > 0.2) T("القلابات", ...f, { at: "t", d: 40 * z, c: C.accent, lead: true }); }
      if (s > 0.42) T("قدرة أقل", X(0.4), Y(0.4), { at: "rlt", d: 14 * z, c: C.fuel }); if (s > 0.68) T("قدرة أكثر", X(0.64), Y(0.64), { at: "tb", d: 12 * z, c: C.fuel }); if (s > 0.97) T("قدرة أقل", X(0.83), Y(0.83), { at: "r", d: 12 * z, c: C.fuel });
    } else {
      // ---- the last moment, twice: first the wrong way, then the right way
      const len = Math.min(aw * 0.64, ah * 1.05), gy = ay + ah * 0.86, x = ax + aw * 0.45, r0 = sideAt("nose_wheel_tire", 0, 0, len, 0)[1], rad = Math.max(0, ground(len) - r0), pit = right ? kf(p, 0.82, -3, 0.905, 3, 0.945, 3, 0.98, 0.5) : kf(p, 0.65, -3, 0.735, -11), low = (id) => sideAt(id, 0, 0, len, pit)[1] + rad, y = gy - lerp(ground(len) + len * 0.15, Math.max(low("nose_wheel_tire"), low("main_wheel_tire")), right ? seg(p, 0.8, 0.92) : seg(p, 0.64, 0.74));
      hills(g, ax, gy + 1, aw, ah * 0.2, C, { k: 1 }); land(g, ax, gy, aw, ay + ah - gy, C); run(g, ax - 30 + ((p * 2600) % 30), gy, aw + 60, C, 8);
      side(g, x, y, len, pit, C, { prop: pw > 0.05, turn: { wing_flaps: 20, elevator: -7 * tr }, hi: { elevator: C.accent, ...(right || p < 0.735 ? {} : { nose_wheel_tire: C.power }) } }); const e = sideAt("elevator", x, y, len, pit), F = Math.min(len * 0.24 * (0.15 + pw) * (0.55 + 0.32 * tr), ay + ah - e[1] - 8); arrow(g, e[0], e[1] + 4, e[0], e[1] + 4 + F, C.sys, 4 * z, 11 * z); T.keep([x - len * 0.4, y - len * 0.2, len, len * 0.28]); T("الهواء على الذيل", e[0], right ? gy + 21 * z : e[1] + 4 + F, { at: right ? "l" : "b", d: 8, c: C.sys });
      const n = [x + sideAt("nose_wheel_tire", 0, 0, len, pit)[0], gy]; if (!right && p > 0.7) { arrow(g, n[0] - len * 0.03, y - len * 0.26, n[0] - len * 0.03, y - len * 0.1, C.power, 3.4, 11); T("عجلة الأنف أولاً", n[0], n[1] + 4, { at: "b", d: 5, c: C.power }); cross(g, ax + 24 * z, ay + 24 * z, 12 * z, C); }
      if (p > 0.9) { T("وضع أفقي", x + len * 0.2, y - len * 0.2, { at: "t", d: 8, c: C.hyd }); tick(g, ax + 24 * z, ay + 24 * z, 12 * z, C); }
    }
    g.restore();
    // ---- the three controls, seen from the side: forward is to the left, as in the picture above
    g.fillStyle = C.bg; g.fillRect(...B); line(g, wide ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 1.5);
    const tall = B[3] > B[2] * 1.3, cw = tall ? B[2] : B[2] / 3, ch = tall ? B[3] / 3 : B[3], R = Math.min(cw * 0.33, ch * 0.27), Y = (i) => B[1] + ch * ((tall ? i : 0) + 0.43), X = (i) => B[0] + cw * ((tall ? 0 : i) + 0.5), still = p > 0.31 && p < 0.815;
    const wig = p < 0.15 ? Math.sin(p / 0.14 * Math.PI * 4) * 0.42 : 0, x0 = X(0), c0 = Y(0), k = x0 + R * (0.15 + wig); box(g, x0 - R * 1.08, c0 - R * 0.62, R * 0.3, R * 1.24, 3, mix(C.panel, C.struct, 0.5), C.muted); line(g, [[x0 - R * 0.78, c0], [k, c0]], C.struct, R * 0.16); line(g, [[k, c0 - R * 0.6], [k, c0 + R * 0.6]], C.muted, R * 0.22, { cap: "round" }); cross(g, x0 + R * 0.86, c0 - R * 0.5, R * 0.25, C); if (p < 0.15) for (const d of [-1, 1]) arrow(g, x0 + R * 0.15 + d * R * 0.12, c0 - R * 0.96, x0 + R * 0.15 + d * R * 0.62, c0 - R * 0.96, C.power, 2.4, 8);
    const x1 = X(1), c1 = Y(1), on = (p > 0.17 && p < 0.31) || p > 0.815, w = tr * 1.5; disc(g, x1, c1, R * 0.86, mix(C.panel, C.ink, 0.16), on ? C.accent : C.muted, 2.4); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + w; line(g, [[x1 + Math.sin(a) * R * 0.66, c1 - Math.cos(a) * R * 0.66], [x1 + Math.sin(a) * R * 0.82, c1 - Math.cos(a) * R * 0.82]], i ? C.muted : C.accent, i ? 1.8 : 4.5); } disc(g, x1, c1, R * 0.14, C.muted);
    if (on) { const q = []; for (let i = 0; i <= 10; i++) { const a = -0.75 + i * 0.15; q.push([x1 + Math.sin(a) * R * 1.12, c1 - Math.cos(a) * R * 1.12]); } line(g, q.slice(0, 9), C.accent, 2.8); arrow(g, ...q[8], ...q[10], C.accent, 2.8, 9); }
    const live = p > 0.33 || (p > 0.2 && p < 0.31), x2 = X(2), c2 = Y(2); g.save(); g.translate(x2 - R * 0.6, c2); g.scale(-1, 1); plunger(g, 0, 0, R * 0.34, 1 - pw, C, live ? C.fuel : C.struct); g.restore();
    T("المقود", x0, c0 + R * 1.12, { at: "b", d: 4, c: p < 0.15 ? C.power : C.muted, mw: cw - 6 }); T(still ? "العجلة ثابتة" : "عجلة الموازنة", x1, c1 + R * 1.12, { at: "b", d: 4, c: on ? C.accent : C.muted, mw: cw - 6 }); T("الخانق", x2, c2 + R * 1.12, { at: "b", d: 4, c: live ? C.fuel : C.muted, mw: cw - 6 });
  },
};
