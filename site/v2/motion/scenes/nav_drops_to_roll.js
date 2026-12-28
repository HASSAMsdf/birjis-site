// P286: a route seen from above, and beside it what the pilot can read: the active and the armed mode, and the course needle. The armed NAV captures the line; then the navigation source is changed, the autopilot falls back to
// ROL without a sound and flies straight on where the route bends. The pilot reads it, sets the bug and the source, arms NAV again and is back on the line.
import { cl, seg, lerp, alpha, mix, split, z1, tags, top, compass, box, line, poly, disc, label, hand, fade, D2R } from "../draw.js";
const SRC = 0.4, BACK = 0.7, ON = 0.76, CAP = 0.185, CAP2 = 0.93;
// the airplane's way (share of the map) and the time at each corner
const K = [[-0.08, -0.03, 1.02], [0.18, 0.21, 0.34], [0.46, 0.47, 0.34], [0.77, 0.8, 0.34], [0.93, 0.845, 0.71], [1.08, 1.0, 0.943]], WP = [0.47, 0.34], END = [1.06, 1.15];
const raw = (p) => { let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], t = (p - a[0]) / (b[0] - a[0]); return [lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }, pos = (p) => { const s = [0, 0]; for (let i = -4; i <= 4; i++) { const q = raw(p + i * 0.007); s[0] += q[0] / 9; s[1] += q[1] / 9; } return s; };
export default {
  id: "nav_drops_to_roll", kind: "diagram", dur: 22,
  labels: { "النشط": "Active", "المسلّح": "Armed", "المصدر": "Source", "خط الرحلة": "Route", "لا نغمة": "No tone", "تبتعد عن الخط": "Leaving the line", "علامة الاتجاه": "Heading bug" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.57), z = z1(W, H), T = tags(g, W, H, C, env), en = env.lang === "en", X = (u) => A[0] + u * A[2], Y = (v) => A[1] + v * A[3], P = (t) => { const q = pos(t); return [X(q[0]), Y(q[1])]; }, G = C.hyd, R = C.sys;
    const lost = p >= SRC && p < ON, bad = p >= SRC && p < BACK, act = p < CAP ? "HDG" : p < SRC ? "NAV" : p < ON ? "ROL" : p < CAP2 ? "HDG" : "NAV", arm = p < CAP || (p >= ON && p < CAP2) ? "NAV" : "", ev = (t) => cl(1 - Math.abs(p - t - 0.02) / 0.035, 0, 1);
    // ---- the ground, the route, the airplane
    g.save(); g.beginPath(); g.rect(...A); g.clip(); g.fillStyle = mix(C.bg, C.hyd, 0.13); g.fillRect(...A); [[0.02, 0.05, 0.3, 0.2, 0.1], [0.36, 0.02, 0.3, 0.17, 0.2], [0.3, 0.5, 0.26, 0.4, 0.16], [0.04, 0.45, 0.12, 0.25, 0.22], [0.6, 0.72, 0.18, 0.26, 0.22], [0.84, 0.08, 0.2, 0.3, 0.12]].forEach(([x, y, w, h, k]) => { g.fillStyle = mix(C.bg, k > 0.15 ? C.accent : C.hyd, k); g.globalAlpha = 0.55; g.fillRect(X(x), Y(y), w * A[2], h * A[3]); }); g.globalAlpha = 1;
    const rt = [[X(-0.05), Y(0.34)], [X(WP[0]), Y(WP[1])], [X(END[0]), Y(END[1])]]; line(g, rt, C.bg, 8 * z); line(g, rt, R, 4 * z); const d = 8 * z, w = rt[1]; poly(g, [[w[0], w[1] - d], [w[0] + d, w[1]], [w[0], w[1] + d], [w[0] - d, w[1]]], C.bg, R, 2.4);
    const tr = (a, b, c, o) => { if (b > a) line(g, Array.from({ length: 41 }, (_, i) => P(lerp(a, b, i / 40))), c, 3 * z, o); }; tr(0, Math.min(p, SRC), C.accent); tr(SRC, Math.min(p, ON), C.power, { dash: [7, 6] }); tr(ON, p, C.accent);
    const q = P(p), f = P(p + 0.006), b = P(p - 0.006), a = Math.atan2(f[1] - b[1], f[0] - b[0]), hdg = a / D2R + 90, leg = p < 0.46 ? 0 : 1, u = [rt[leg + 1][0] - rt[leg][0], rt[leg + 1][1] - rt[leg][1]], L = Math.hypot(...u), n = [-u[1] / L, u[0] / L], off = (rt[leg][0] - q[0]) * n[0] + (rt[leg][1] - q[1]) * n[1];
    const gap = seg(p, 0.52, 0.57) - seg(p, 0.77, 0.8); if (gap > 0.02) fade(g, gap, () => line(g, [q, [q[0] + n[0] * off, q[1] + n[1] * off]], C.power, 2, { dash: [4, 4] }));
    top(g, q[0], q[1], Math.min(A[3] * 0.24, 56 * z), hdg, C); g.restore();
    T.keep([q[0] - 24 * z, q[1] - 24 * z, 48 * z, 48 * z]); T("خط الرحلة", X(WP[0] + 0.28), lerp(rt[1][1], rt[2][1], 0.28 / 0.59), { at: "l", d: 14 * z, c: R }); if (gap > 0.5) T("تبتعد عن الخط", q[0], q[1] - 20 * z, { at: "t", d: 4, c: C.power });
    // ---- what the pilot reads
    g.fillStyle = C.bg; g.fillRect(...B); line(g, B[0] ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 1.5);
    const tall = B[3] > B[2] * 1.15, m = 10 * z, S = tall ? [B[0] + m, B[1] + m, B[2] - 2 * m, B[3] * 0.4] : [B[0] + B[2] * 0.44, B[1] + m, B[2] * 0.56 - m, B[3] - 2 * m], r = tall ? Math.min(B[2] * 0.36, B[3] * 0.23) : Math.min(B[3] * 0.39, B[2] * 0.2), cx = tall ? B[0] + B[2] / 2 : B[0] + B[2] * 0.22, cy = tall ? B[1] + B[3] * 0.71 : B[1] + B[3] * 0.53, fs = T.fs;
    const cw = (S[2] - 6 * z) / 2, ch = S[3] * 0.58, cellX = (i) => S[0] + ((i === 0) === en ? 0 : cw + 6 * z), big = Math.min(ch * 0.4, cw * 0.32);
    [["النشط", act, G], ["المسلّح", arm, C.ink]].forEach(([t, v, c], i) => { const x = cellX(i), k = i ? 0 : ev(CAP) + ev(SRC) + ev(ON) + ev(CAP2), cc = i ? c : act === "ROL" ? C.power : c; box(g, x, S[1], cw, ch, 7, mix(C.panel, cc, v ? 0.1 + 0.25 * k : 0), v ? cc : C.line, v ? 2 + 1.5 * k : 1.3); label(g, env.t(t), x + cw / 2, S[1] + fs * 1.05, { s: fs, c: C.muted, w: 600 }); label(g, v || "—", x + cw / 2, S[1] + ch * 0.62, { s: big, w: 700, mono: true, c: v ? cc : C.muted }); });
    if (bad && Math.sin(p * 380) > -0.2) label(g, "NAV", cellX(0) + cw / 2, S[1] + ch * 0.88, { s: Math.max(11, fs * 0.85), w: 700, mono: true, c: C.muted });
    const sy = S[1] + ch + (S[3] - ch) * 0.58, sh = Math.min((S[3] - ch) * 0.62, 34 * z), src = bad ? "VOR" : "GPS", k = Math.max(ev(SRC), ev(BACK)); box(g, cellX(0), sy - sh / 2, cw, sh, 6, mix(C.panel, bad ? C.power : R, 0.1 + 0.3 * k), bad ? C.power : R, 1.6 + 1.6 * k); label(g, env.t("المصدر") + "  " + src, cellX(0) + cw / 2, sy, { s: fs, w: 700, c: bad ? C.power : R, mw: cw - 8 });
    if (lost && p < 0.62) { const x = cellX(1) + cw / 2, h = 8 * z, sx = x - (en ? 34 : -34) * z; poly(g, [[sx - h, sy - h * 0.45], [sx - h * 0.35, sy - h * 0.45], [sx + h * 0.4, sy - h], [sx + h * 0.4, sy + h], [sx - h * 0.35, sy + h * 0.45], [sx - h, sy + h * 0.45]], C.muted); line(g, [[sx - h * 1.1, sy + h], [sx + h * 1.1, sy - h]], C.power, 2.4); label(g, env.t("لا نغمة"), x + (en ? 10 : -10) * z, sy, { s: fs, w: 700, c: C.power }); }
    const c1 = Math.atan2(u[1], u[0]) / D2R + 90, way = (i) => Math.atan2(Y(K[i + 1][2]) - Y(K[i][2]), X(K[i + 1][1]) - X(K[i][1])) / D2R + 90, bug = lerp(way(0), way(3), seg(p, BACK - 0.03, BACK + 0.03));   // the bug stays where the pilot left it
    compass(g, cx, cy, r, hdg, C, { crs: bad ? 40 : c1, dev: bad ? -1 : cl(off / (A[3] * 0.24), -1, 1), to: bad ? 0 : 1, bug });
    if (p > BACK - 0.05 && p < ON) { const t = (bug - hdg - 90) * D2R; hand(g, cx + Math.cos(t) * r, cy + Math.sin(t) * r, 26 * z, C); label(g, env.t("علامة الاتجاه"), cellX(1) + cw / 2, sy, { s: fs, w: 700, c: C.accent, mw: cw - 4 }); }
    const see = seg(p, 0.6, 0.63) - seg(p, 0.67, 0.69); if (see > 0.02) fade(g, see, () => { box(g, cellX(0) - 4, S[1] - 4, cw + 8, ch + 8, 10, null, C.accent, 3); hand(g, cellX(0) + cw / 2, S[1] + ch + 3, 20 * z, C); });
  },
};
