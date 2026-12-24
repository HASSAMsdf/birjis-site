// P088: round a tree in a wind. With one bank held the whole way the circle slides downwind; with the bank matched to the groundspeed (steepest with the wind behind, shallowest with
// it ahead) the distance stays the same. The track, the heading, the groundspeed and the bank are worked out from one wind.
import { seg, lerp, alpha, mix, D2R, z1, tags, top, rear, wind, arrow, line, disc, sky, bar, label, fade } from "../draw.js";
const WD = 0.25, K = 0.43, PI = Math.PI;   // the wind as a share of the airspeed; the bank's scale
// a: the place on the circle (0 = left of the tree, then below it, right of it, above it); down the picture is downwind
const gs = (a) => { const t = Math.cos(a) * WD; return t + Math.sqrt(1 - (Math.sin(a) * WD) ** 2); }, crab = (a) => Math.asin(Math.sin(a) * WD), hdg = (a) => PI - a - crab(a);
const N = 200, TA = (() => { const q = [0]; let t = 0; for (let i = 1; i <= N; i++) { t += 1 / gs((i - 0.5) / N * 2 * PI); q.push(t); } return q.map((v) => v / t); })(), place = (u) => { let i = 0; while (i < N - 1 && TA[i + 1] < u) i++; return (i + (u - TA[i]) / (TA[i + 1] - TA[i])) / N * 2 * PI; };
const drift = (f) => { const a = f * 2 * PI; return [-Math.cos(a), Math.sin(a) + a * WD]; };
export default {
  id: "point_turn", kind: "flight", dur: 24,
  labels: { "الريح": "Wind", "ميل ثابت": "Constant bank", "أكبر ميل": "Steepest bank", "أقل ميل": "Shallowest bank", "السرعة الأرضية": "Groundspeed", "الميل": "Bank", "النقطة": "Point" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, z = z1(W, H), T = tags(g, W, H, C, env), A = wide ? [0, 0, W * 0.6, H] : [0, 0, W, H * 0.66], B = wide ? [W * 0.6, 0, W * 0.4, H] : [0, H * 0.66, W, H * 0.34], bad = p < 0.3, f = Math.min(1, Math.max(0, p - 0.02) / 0.24), a = place(Math.min(1, Math.max(0, (p - 0.35) / 0.63)));
    // ---- from above
    g.save(); g.beginPath(); g.rect(...A); g.clip(); g.fillStyle = mix(C.bg, C.hyd, 0.2); g.fillRect(...A); for (const [u, v, w, h, k] of [[0, 0, 0.3, 0.42, 0.26], [0.72, 0.1, 0.28, 0.4, 0.15], [0.06, 0.6, 0.24, 0.4, 0.15], [0.66, 0.62, 0.34, 0.38, 0.25]]) { g.fillStyle = mix(C.bg, C.hyd, k); g.fillRect(A[0] + u * A[2], A[1] + v * A[3], w * A[2], h * A[3]); }
    wind(g, A, PI / 2, p * 900 * z, alpha(C.sys, 0.42), { n: 14, len: 18 }); const R = Math.min(A[3] * 0.32, A[2] * 0.3), cx = A[0] + A[2] * 0.5, cy = A[1] + A[3] * lerp(0.36, 0.5, seg(p, 0.29, 0.34)), len = R * 0.62, on = (b, r = R) => [cx - Math.cos(b) * r, cy + Math.sin(b) * r]; disc(g, cx, cy, R, null, alpha(C.ink, 0.35), 1.4); disc(g, cx, cy, 9 * z, mix(C.bg, C.hyd, 0.6), C.ink, 1.6);
    let c, h, bk, v; if (bad) { const q = []; for (let i = 0; i <= 50; i++) { const d = drift(f * i / 50); q.push([cx + d[0] * R, cy + d[1] * R]); } fade(g, 1 - seg(p, 0.285, 0.3), () => line(g, q, C.power, 3)); c = q[50]; h = PI - f * 2 * PI; bk = 23; v = gs(f * 2 * PI); } else { const q = []; for (let i = 0; i <= 80; i++) q.push(on(a * i / 80)); if (a > 0.02) line(g, q, C.hyd, 3.4); c = on(a); h = hdg(a); v = gs(a); bk = Math.atan(K * v * v) / D2R; line(g, [[cx, cy], c], alpha(C.accent, 0.8), 1.6, { dash: [5, 4] }); }
    top(g, c[0], c[1], len, h / D2R, C, { edge: bad ? C.power : undefined }); g.restore(); T.keep([c[0] - len * 0.6, c[1] - len * 0.5, len * 1.2, len]);
    { const X = A[0] + A[2] - 30 * z, Y = A[1] + 12 * z; arrow(g, X, Y, X, Y + 42 * z, C.sys, 4, 12); T.keep([X - 8, Y, 16, 42 * z]); T("الريح", X, Y + 42 * z, { at: "b", d: 3, c: C.sys }); } T("النقطة", cx, cy - 9 * z, { at: "t", d: 2, c: C.ink }); if (bad && p > 0.05) T("ميل ثابت", ...c, { at: "rlb", d: len * 0.78, c: C.power }); if (!bad) { const l = on(0), r = on(PI); T("أكبر ميل", l[0], l[1], { at: "t", d: len * 0.74, c: C.accent }); if (a > PI * 0.92) T("أقل ميل", r[0], r[1], { at: "b", d: len * 0.74, c: C.accent }); }
    // ---- from behind: the left turn, its bank; and the groundspeed it answers to
    g.save(); g.beginPath(); g.rect(...B); g.clip(); const V = wide ? [B[0], B[1], B[2], B[3] * 0.7] : [B[0], B[1], B[2] * 0.6, B[3]], G = wide ? [B[0], B[1] + B[3] * 0.7, B[2], B[3] * 0.3] : [B[0] + B[2] * 0.6, B[1], B[2] * 0.4, B[3]], span = Math.min(V[2] * 0.8, V[3] * 1.3), x = V[0] + V[2] / 2, y = V[1] + V[3] * 0.5, c1 = bad ? C.power : C.accent; g.fillStyle = C.bg; g.fillRect(...B); sky(g, V[0], V[1], V[2], V[3], C);
    line(g, [[x - span * 0.56, y], [x + span * 0.56, y]], alpha(C.ink, 0.6), 1.5, { dash: [5, 5] }); rear(g, x, y, span, -bk, C); const r = span * 0.53, w = []; for (let i = 0; i <= 12; i++) { const k = PI - bk * D2R * i / 12; w.push([x + Math.cos(k) * r, y + Math.sin(k) * r]); } line(g, w, c1, 5); g.restore(); line(g, wide ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 2);
    label(g, env.t("الميل"), V[0] + 26 * z, V[1] + 15 * z, { s: T.fs + 1, w: 700, c: c1 }); T.keep([G[0], G[1], G[2], G[3]]); const gx = G[0] + 12 * z, gy = G[1] + G[3] * 0.55, gw = G[2] - 24 * z, gh = 15 * z; bar(g, gx, gy, gw, gh, (v - 0.4) / 0.95, C, { c: C.ctrl }); label(g, env.t("السرعة الأرضية"), G[0] + G[2] / 2, gy - 15 * z, { s: T.fs, w: 600, c: C.ctrl, mw: G[2] - 10 });
  },
};
