// E112: the crankshaft gear drives the camshaft gear, which has twice its teeth. Two turns here make one turn there; the turns are counted in rings, and 2:1 = 4:2 closes with its cross products.
import { cl, seg, segLin, alpha, mix, split, z1, tags, label, line, poly, disc, box, arrow, fade, PI2 } from "../draw.js";
const N1 = 14, N2 = 28;
export default {
  id: "gear_ratio", kind: "diagram", dur: 22,
  labels: { "ترس عمود المرفق": "Crankshaft gear", "ترس عمود الكامات": "Camshaft gear", "نسبة الأسنان": "Teeth ratio", "دورات المرفق": "Crankshaft turns", "دورات الكامات": "Camshaft turns" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, W / H > 1.35 ? 0.6 : 0.62), z = z1(W, H), T = tags(g, W, H, C, env), r1 = Math.min((A[2] - 26) / 6.5, (A[3] - 26) / 4.5), r2 = 2 * r1, h = r1 * 0.16, x0 = A[0] + (A[2] - 2 * (r1 + r2)) / 2, y = A[1] + A[3] / 2 + 4, x1 = x0 + r1, x2 = x1 + r1 + r2;
    const turns = segLin(p, 0.13, 0.33) + segLin(p, 0.37, 0.56) + 2 * segLin(p, 0.6, 0.82), th = turns * PI2, cov = seg(p, 0.85, 0.885), cross = seg(p, 0.89, 0.95);
    // a gear with teeth of one size: rp the pitch radius, n teeth, a its angle
    const gear = (x, r, n, a, c) => { const P = [], q = PI2 / n; for (let i = 0; i < n; i++) for (const [u, k] of [[-0.3, -1], [-0.15, 1], [0.15, 1], [0.3, -1]]) { const w = a + (i + u) * q, R = r + k * h; P.push([x + Math.cos(w) * R, y + Math.sin(w) * R]); }
      poly(g, P, mix(C.panel, c, 0.45), c, 1.6); };
    const a1 = -Math.PI / 2 + th, a2 = -Math.PI / 2 - th / 2, half = (n, a, dir) => { const q = PI2 / n, k = (dir - a) / q; return k - Math.round(k); };   // where the teeth stand at the point of contact
    const e1 = half(N1, a1, 0), g1 = a1 + e1 * PI2 / N1, e2 = half(N2, a2, Math.PI), g2 = a2 + (e2 + 0.5) * PI2 / N2, d1 = -e1 * PI2 / N1;
    gear(x1, r1, N1, g1 + d1, C.sys); gear(x2, r2, N2, g2 - d1 / 2, C.struct);
    // the crank's throw on the small gear, the cam's lobe on the large one, and an amber mark that shows the turn
    disc(g, x1, y, r1 * 0.3, C.panel, C.ink, 1.5); disc(g, x1 + Math.cos(a1) * r1 * 0.14, y + Math.sin(a1) * r1 * 0.14, r1 * 0.11, C.ink);
    const L = r1 * 0.42, cam = []; for (let i = 0; i < 40; i++) { const u = i / 40 * PI2, R = L * (1 + 0.55 * Math.max(0, Math.cos(u)) ** 3); cam.push([x2 + Math.cos(a2 + u) * R, y + Math.sin(a2 + u) * R]); } poly(g, cam, mix(C.panel, C.ink, 0.55), C.ink, 1.5); disc(g, x2, y, L * 0.5, C.panel, C.ink, 1.2);
    const mark = (x, r, a) => { line(g, [[x + Math.cos(a) * r * 0.58, y + Math.sin(a) * r * 0.58], [x + Math.cos(a) * (r - h * 1.6), y + Math.sin(a) * (r - h * 1.6)]], C.accent, 4 * z); };
    mark(x1, r1, a1); mark(x2, r2, a2);
    if (p > 0.12 && p < 0.86) for (const [x, r, s, c] of [[x1, r1, 1, C.accent], [x2, r2, -1, C.accent]]) { const R = r * 0.76, u0 = s > 0 ? 0.5 : 0.35, n = 10, P = []; for (let i = 0; i <= n; i++) { const w = u0 + s * i / n * 1.1; P.push([x + Math.cos(w) * R, y + Math.sin(w) * R]); } line(g, P, alpha(c, 0.9), 2.2); const [q, e] = [P[n - 1], P[n]], D = 9 / Math.hypot(e[0] - q[0], e[1] - q[1]); arrow(g, e[0], e[1], e[0] + (e[0] - q[0]) * D, e[1] + (e[1] - q[1]) * D, c, 2.2, 9); }
    T.keep([x2 - r2 - h, y - r2 - h, 2 * r2 + 2 * h, 2 * r2 + 2 * h]); T("ترس عمود المرفق", x1, y + r1 + h, { at: "b", d: 6, c: C.sys, mw: A[2] * 0.4 }); label(g, env.t("ترس عمود الكامات"), x2, y + r2 * 0.43, { s: T.fs, w: 600, c: C.ink, mw: r2 * 1.5 });
    if (p < 0.36) { label(g, "1 : 2", x1 - r1 * 0.1, y - r1 - h - 34 * z, { s: 23 * z, w: 700, mono: true, c: C.ink }); label(g, env.t("نسبة الأسنان"), x1, y - r1 - h - 12 * z, { s: T.fs, w: 600, c: C.muted }); }
    // the turns, counted: each full ring is one turn
    const R = Math.min(B[3] * 0.15, B[2] * (W / H > 1.35 ? 0.076 : 0.085)), up = W / H > 1.35, y1 = B[1] + B[3] * (up ? 0.36 : 0.32), y2 = B[1] + B[3] * (up ? 0.7 : 0.77), cx = (i) => B[0] + B[2] * (up ? 0.16 + 0.17 * i : 0.12 + 0.15 * i), nx = B[0] + B[2] * (up ? 0.88 : 0.82);
    const ring = (x, Y, v, c, r = R) => { disc(g, x, Y, r, C.panel, C.line, 2); if (v > 0.003) { g.beginPath(); g.moveTo(x, Y); g.arc(x, Y, r, -Math.PI / 2, -Math.PI / 2 + PI2 * Math.min(v, 0.9999)); g.closePath(); g.fillStyle = alpha(c, 0.55); g.fill(); g.strokeStyle = c; g.lineWidth = 2; g.stroke(); } };
    for (let i = 0; i < 4; i++) ring(cx(i), y1, cl(turns - i, 0, 1), C.sys); for (let i = 0; i < 2; i++) ring((cx(2 * i) + cx(2 * i + 1)) / 2, y2, cl(turns / 2 - i, 0, 1), C.ink, R * 1.12);
    for (let i = 0; i < 4; i++) line(g, [[cx(i), y1 + R + 3], [(cx(i - i % 2) + cx(i - i % 2 + 1)) / 2, y2 - R * 1.12 - 3]], turns >= i + 0.999 ? alpha(C.accent, 0.8) : C.line, 1.4);
    const mid = up ? (cx(0) + cx(3)) / 2 : nx, dy = up ? R * 1.12 + T.fs * 0.85 : T.fs * 1.75; if (cov < 0.02) for (const [t, Y, c] of [["دورات المرفق", y1 - dy, C.sys], ["دورات الكامات", y2 + dy, C.ink]]) label(g, env.t(t), mid, Y, { s: T.fs, w: 600, c });
    const num = (t, x, Y, c) => label(g, t, x, Y, { s: 24 * z, w: 700, mono: true, c }), f = (v) => String(Math.round(v * 2) / 2).replace("0.5", "½").replace("1.5", "1½");
    if (cov < 0.02) { if (turns > 0.05) { num(f(Math.floor(turns + 0.001)), nx, y1, C.sys); num(f(Math.floor(turns + 0.001) / 2), nx, y2, C.ink); line(g, [[nx - 16 * z, (y1 + y2) / 2], [nx + 16 * z, (y1 + y2) / 2]], C.muted, 2); } }
    else { g.fillStyle = alpha(C.bg, cov); g.fillRect(B[0], B[1], B[2], B[3]); fade(g, cross, () => { const X1 = B[0] + B[2] * (up ? 0.28 : 0.18), X2 = B[0] + B[2] * (up ? 0.72 : 0.5), m = B[1] + B[3] * (up ? 0.38 : 0.47), q = Math.min(38 * z, B[3] * 0.25), k = 17 * z;
      line(g, [[X1 + k, m - q + k * 0.6], [X2 - k, m + q - k * 0.6]], C.accent, 2.6); line(g, [[X1 + k, m + q - k * 0.6], [X2 - k, m - q + k * 0.6]], C.ctrl, 2.6); for (const x of [X1, X2]) line(g, [[x - 14 * z, m], [x + 14 * z, m]], C.muted, 2); num("2", X1, m - q, C.sys); num("1", X1, m + q, C.ink); num("4", X2, m - q, C.sys); num("2", X2, m + q, C.ink);
      const rx = B[0] + B[2] * (up ? 0.5 : 0.81), ry = up ? B[1] + B[3] * 0.7 : m, o = { s: 17 * z, w: 700, mono: true }; label(g, "2 × 2 = 4", rx, ry - 15 * z, { ...o, c: C.accent }); label(g, "1 × 4 = 4", rx, ry + 15 * z, { ...o, c: C.ctrl }); }); }
  },
};
