// P044: the wind goes round from the nose to the left side while its part across the runway is drawn on the chart beside it, one step of the stairs for each equal step of the angle: big steps first, small ones last
// (it follows the sine). Then a gust, and another runway that faces the wind. The only figure is the demonstrated value; the other heights are only drawn.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, top, runTop, land, wind, line, arrow, disc, axes, label, PI2, D2R } from "../draw.js";
const B = (p) => 30 * segLin(p, 0.15, 0.35) + 60 * segLin(p, 0.39, 0.55), ST = 0.46, V = (p) => ST + 0.3 * seg(p, 0.6, 0.65), DEMO = 0.86, MINE = 0.57, PSI = -70;
export default {
  id: "crosswind_sine", kind: "diagram", dur: 22,
  labels: { "الريح": "Wind", "أمامي": "Headwind", "مستعرض": "Crosswind", "الزاوية مع المدرج": "Angle to the runway", "المكوّن المستعرض": "Crosswind component", "أقصى رياح مُثبتة": "Max demonstrated", "حدك الشخصي": "Your own limit", "هبّة": "Gust", "مدرج آخر": "Another runway" },
  facts: ["wind.max_demo_xwind"],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, z = z1(W, H), T = tags(g, W, H, C, env), aw = W * 0.5, b = B(p) * D2R, v = V(p), s2 = seg(p, 0.78, 0.84), K = Math.min(aw * 0.44, H * 0.34) / (ST + 0.3), len = Math.min(aw * 0.36, H * 0.26), ox = aw * 0.52, oy = H * 0.47;
    // the airfield from above: the runway stands up the picture; the second one is turned toward the wind
    g.save(); g.beginPath(); g.rect(0, 0, aw, H); g.clip(); land(g, 0, -4, aw, H + 8, C); if (s2 > 0) { g.globalAlpha = s2; runTop(g, ox, oy, Math.max(aw * 1.25, H * 0.6), len * 0.56, PSI, C); g.globalAlpha = 1; } g.globalAlpha = 1 - 0.65 * s2; runTop(g, ox, oy, H * 0.98, len * 0.56, 0, C); g.globalAlpha = 1;
    const dir = [Math.sin(b), Math.cos(b)]; wind(g, [0, 0, aw, H], Math.atan2(dir[1], dir[0]), p * 1300 * z, alpha(C.sys, 0.3 + 0.35 * seg(p, 0.6, 0.65)), { n: 14, len: 16 });
    // the wind taken apart for a runway of the heading h: the part along it and the part across it, both ending at the airplane's nose
    const one = (h, a) => { if (a < 0.02) return; g.save(); g.globalAlpha = a; const u = [Math.sin(h * D2R), -Math.cos(h * D2R)], q = h ? [ox - u[0] * len * 0.15, oy - u[1] * len * 0.15] : [ox, oy]; top(g, q[0] - u[0] * len * 0.5, q[1] - u[1] * len * 0.5, len, h, C); const w = dir.map((e) => e * v * K), al = w[0] * u[0] + w[1] * u[1], A = u.map((e) => e * al), X = [w[0] - A[0], w[1] - A[1]], t = [q[0] - w[0], q[1] - w[1]], qa = [q[0] - A[0], q[1] - A[1]], qx = [q[0] - X[0], q[1] - X[1]];
      line(g, [qa, t, qx], C.muted, 1.3, { dash: [4, 4] }); arrow(g, ...qa, ...q, C.hyd, 7 * z, 15 * z); arrow(g, ...qx, ...q, C.accent, 7 * z, 15 * z); arrow(g, ...t, ...q, C.sys, 3 * z, 11 * z); g.restore(); return { q, qa, qx, t, x: Math.hypot(...X) / K, a: Math.abs(al) / K }; };
    const m = one(0, 1 - s2), n = one(PSI, s2), k = s2 > 0.5 ? n : m, x = s2 > 0 ? v * Math.sin(lerp(90, 20, s2) * D2R) : v * Math.sin(b), ang = s2 > 0 ? lerp(90, 20, s2) : B(p); g.restore();
    line(g, [[aw, 0], [aw, H]], C.line, 1.5);
    // the chart: the angle along the bottom, the crosswind part upward
    const bx = [aw + 20 * z, 38 * z, W - aw - 34 * z, H - 68 * z], A = axes(g, bx, C, { xn: env.t("الزاوية مع المدرج"), yn: "" }), over = x > MINE; label(g, env.t("المكوّن المستعرض"), aw + bx[2] / 2 + 20 * z, 13 * z, { s: T.fs, w: 600, c: C.accent, mw: W - aw - 12 });
    const f = (u, w) => w * Math.sin(u * 90 * D2R), cur = (w, c, u, lw) => { const q = []; for (let i = 0; i <= 40; i++) if (i / 40 <= u) q.push([A.X(i / 40), A.Y(f(i / 40, w))]); line(g, q, c, lw); }, far = Math.max(ang / 90, s2 > 0 || p > 0.55 ? 1 : 0); if (v > ST + 0.01) cur(ST, alpha(C.muted, 0.6), 1, 1.6);
    const st = lerp(1, 0.35, s2); for (let i = 1; i <= 6; i++) if (far >= i / 6 - 0.001) { const X0 = A.X((i - 1) / 6), X1 = A.X(i / 6), y0 = A.Y(f((i - 1) / 6, v)), y1 = A.Y(f(i / 6, v)); g.fillStyle = alpha(C.accent, 0.12 * st); g.fillRect(X0, y0, X1 - X0, A.Y(0) - y0); line(g, [[X0, y0], [X1, y0]], alpha(C.accent, 0.5 * st), 1.4); line(g, [[X1, y0], [X1, y1]], alpha(C.accent, st), 5 * z, { cap: "butt" }); }
    cur(v, alpha(C.accent, lerp(1, 0.6, s2)), far, 2); const lv = (y, c, d) => line(g, [[A.X(0), A.Y(y)], [A.X(1.02), A.Y(y)]], c, 2, d); lv(DEMO, C.ink); lv(MINE, C.caution, { dash: [6, 4] }); const d = [A.X(ang / 90), A.Y(x)]; line(g, [[d[0], A.Y(0)], d], over ? C.power : C.accent, s2 > 0.5 ? 4 * z : 2); disc(g, ...d, 6 * z, over ? C.power : C.accent, C.bg, 2);
    // the names
    label(g, env.t("أقصى رياح مُثبتة"), A.X(0.5), A.Y(DEMO) - 9 * z, { s: T.fs, w: 600, c: C.ink, mw: bx[2], bg: alpha(C.bg, 0.7) }); label(g, env.fact("wind.max_demo_xwind"), A.X(0.02), A.Y(DEMO) + 10 * z, { s: T.fs, w: 700, c: C.ink, a: "left" }); label(g, env.t("حدك الشخصي"), A.X(0.02), A.Y(MINE) - 9 * z, { s: T.fs, w: 600, c: C.caution, a: "left", mw: bx[2] });
    if (k) { const L = { mw: aw * 0.6 }; T(p > 0.6 && p < 0.77 ? "هبّة" : "الريح", k.t[0], k.t[1], { at: s2 > 0.5 ? "bt" : "tblr", d: 5, c: C.sys, w: 700, ...L }); if (k.x > 0.12) T("مستعرض", ...(s2 > 0.5 ? k.qx : [(k.qx[0] + k.q[0]) / 2, (k.qx[1] + k.q[1]) / 2]), { at: "bl", d: 7, c: C.accent, ...L }); if (k.a > 0.12) T("أمامي", (k.qa[0] + k.q[0]) / 2, (k.qa[1] + k.q[1]) / 2, { at: s2 > 0.5 ? "t" : "r", d: 9, c: C.hyd, ...L }); } if (s2 > 0.9) T("مدرج آخر", aw * 0.5, H - 14 * z, { at: "c", c: C.ink, w: 700 });
  },
};
