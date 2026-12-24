// P164: the wind goes round a standing aircraft through the four quarters of the taxiing diagram (AFH figure 2-15, 172S handbook figure 4-2): ahead: the aileron on its side up, elevator neutral;
// behind: that aileron down and the elevator down. Beside it the wing on the wind's side in section: what the air does to the surface.
import { cl, seg, lerp, alpha, mix, split, z1, tags, label, line, disc, arrow, poly, curve, fade, D2R } from "../draw.js";
const FOV = 28, CT = [-0.6195, 1.5, 0], SZ = [5.6512, 1.3167, 10.56], DIR = [-1, 0.62, 0], KK = 1.3, dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), unit = (a) => { const n = Math.hypot(...a); return a.map((v) => v / n); };
const rect = (W, H) => split(W, H, W / H > 1.35 ? 0.65 : 0.62)[0];
const proj = (b) => { const A = b[2] / b[3], h = Math.tan(FOV * Math.PI / 360), d = unit(DIR), r = Math.max(SZ[1] / 2 / h, Math.max(SZ[0], SZ[2]) / 2 / h / A, Math.hypot(...SZ) * 0.42 / h / Math.max(1, A)) * KK + Math.min(SZ[0], SZ[2]) / 2, rt = unit([d[2], 0, -d[0]]), up = [d[1] * rt[2] - d[2] * rt[1], d[2] * rt[0] - d[0] * rt[2], d[0] * rt[1] - d[1] * rt[0]]; return (q) => { const w = q.map((v, i) => v - CT[i]), m = r - dot(w, d); return [b[0] + (dot(w, rt) / (m * h * A) + 1) / 2 * b[2], b[1] + (1 - dot(w, up) / (m * h)) / 2 * b[3]]; }; };
// where the wind comes from (degrees clockwise from the nose), the wheel (+ right) and the push (1 forward)
const B = (p) => -45 + 90 * (seg(p, 0.2, 0.27) + seg(p, 0.39, 0.46) + seg(p, 0.73, 0.79)), WH = (p) => -seg(p, 0.07, 0.13) + 2 * seg(p, 0.26, 0.32) - 2 * seg(p, 0.58, 0.64) + 2 * seg(p, 0.78, 0.84), PU = (p) => seg(p, 0.6, 0.66);
// a surface in section, nose to the left: d + trailing edge down (degrees), fr true: the air comes from the front. c the colour of the push, s its sign (-1 up, + 1 down, 0 none)
function cut(g, x, y, L, th, d, fr, k, C, c, s, hot) {
  const hx = 0.2 * L, al = 0.3 * L, a = d * D2R, tx = hx + Math.cos(a) * al, ty = Math.sin(a) * al, P = (u, v) => [x + u, y + v], h = th * L;
  for (const o of [-0.27, -0.17, -0.075, 0.075, 0.17, 0.27]) { const v = o * L, n = Math.sign(o), near = Math.exp(-Math.abs(o) * 4.5), q = []; if (fr) for (let i = 0; i <= 22; i++) { const u = lerp(-0.72, 0.8, i / 22) * L, b = u < -0.5 * L ? 0 : n * h * 0.9 * near * Math.sin(cl((u / L + 0.5) / 0.95, 0, 1) * Math.PI); q.push(P(u, v + b + (u > hx ? Math.tan(a) * (u - hx) * near * 1.15 : 0))); }
    else { const up = v < ty, w = (up ? Math.min(ty, 0) : Math.max(ty, 0)) + v * 0.55; q.push(...curve([[0.84 * L, v], [0.62 * L, lerp(v, w, 0.5)], [tx, w], [hx, v * 0.6 + (up ? -h : h) * 0.9], [-0.1 * L, v * 0.9 + (up ? -h : h) * 0.7], [-0.72 * L, v]], 5).map((e) => P(...e))); }
    line(g, q, alpha(C.sys, 0.28), 1.6); for (let i = 0; i < 3; i++) { const t = ((k + i / 3 + (o + 1) * 0.37) % 1) * (q.length - 3), j = Math.floor(t), e = q[j], f = q[j + 2]; arrow(g, ...e, ...f, C.sys, 2, 7); } }
  const top = [], bot = []; for (let i = 0; i <= 14; i++) { const u = i / 14, r = h * (2.3 * Math.sqrt(u) * (1 - u) + 0.2), X = (0.7 * u - 0.5) * L; top.push(P(X, -r)); bot.unshift(P(X, r * 0.8)); }
  poly(g, [...top, ...bot], mix(C.panel, C.struct, 0.45), mix(C.panel, C.ink, 0.6), 1.5); const nx = -Math.sin(a), ny = Math.cos(a), t0 = h * 0.42; poly(g, [P(hx - nx * t0, -ny * t0), P(tx, ty), P(hx + nx * t0, ny * t0)], hot ? alpha(C.accent, 0.75) : mix(C.panel, C.struct, 0.6), hot ? C.accent : mix(C.panel, C.ink, 0.6), 1.8); disc(g, ...P(hx, 0), Math.max(2.2, L * 0.014), C.ink);
  if (s) { const mx = lerp(hx, tx, 0.55), my = ty * 0.55; arrow(g, ...P(mx, my - s * L * 0.33), ...P(mx, my - s * L * 0.05), c, L * 0.028, L * 0.085); }
}
export default {
  id: "wind_quarters", kind: "model", dur: 24, three: "aircraft", rect,
  labels: { "الريح": "Wind", "الجناح الأيسر": "Left wing", "الجناح الأيمن": "Right wing", "الذيل": "Tail", "تضغط الجناح": "Presses the wing", "تضغط الذيل": "Presses the tail", "ترفع الجناح": "Lifts the wing", "الجنيح مرفوع": "Aileron up", "الجنيح منخفض": "Aileron down" },
  facts: [],
  view: (p, C) => ({ anim: { aileron: 0.5 - 0.5 * WH(p), elevator: 0.5 + 0.5 * PU(p) }, ghost: "rest", glow: Object.assign(Math.abs(WH(p)) > 0.3 ? { aileron: C.accent } : {}, PU(p) > 0.3 ? { elevator: C.accent } : {}), cam: { fit: ["wing_skin", "elevator"], dir: DIR, k: KK, fov: FOV } }),
  over(g, W, H, p, C, env) {
    const [A, S] = split(W, H, W / H > 1.35 ? 0.65 : 0.62), P = proj(A), z = z1(W, H), T = tags(g, W, H, C, env), wide = S[0] > 0, b = B(p), w = WH(p), f = PU(p), all = seg(p, 0.89, 0.94), rear = Math.cos(b * D2R) < 0, side = Math.sin(b * D2R) > 0 ? 1 : -1;
    // the ring of the four quarters on the ground, and the wind standing in one of them
    const G = (r, a) => P([CT[0] + r * Math.cos(a * D2R), 1.8, r * Math.sin(a * D2R)]), M = [45, 135, 225, 315]; g.save(); g.beginPath(); g.rect(...A); g.clip();
    for (const m of M) { const d = Math.abs(((b - m) % 360 + 540) % 360 - 180), on = Math.max(all, 1 - cl((d - 25) / 25, 0, 1)), L = [], E = []; for (let i = 0; i <= 14; i++) { L.push(G(7.1, m - 41 + i * 82 / 14)); E.push(G(5.9, m + 41 - i * 82 / 14)); } poly(g, [...L, ...E], alpha(C.sys, 0.05 + 0.24 * on), alpha(C.sys, 0.15 + 0.6 * on), 1.2); }
    const blow = (m, a) => { for (const o of [-13, 0, 13]) { const u = ((p * 24) % 1) * 0.5; arrow(g, ...G(8 - u, m + o), ...G(5.7 - u, m + o), alpha(C.sys, a), 3.8 * z, 12 * z); } }; if (all < 1) blow(b, 1 - all); if (all > 0) for (const m of M) blow(m, all); g.restore();
    const e = env.at("aileron", side > 0 ? "R" : "L"), l = env.at("elevator"), au = w * side > 0.7, ad = w * side < -0.7;
    if (e && (au || ad) && Math.abs(Math.sin(b * D2R)) > 0.6 && all < 0.5) { const n = au ? -1 : 1; arrow(g, e[0], e[1] + n * 7 * z, e[0], e[1] + n * 30 * z, C.accent, 4 * z, 12 * z); T.keep([e[0] - 8 * z, e[1] + (au ? -32 : 0) * z, 16 * z, 32 * z]); T(au ? "الجنيح مرفوع" : "الجنيح منخفض", e[0], e[1] + n * 30 * z, { at: au ? "tT" : "bB", d: 4 * z, c: C.accent }); }
    if (l && f > 0.7) arrow(g, l[0], l[1] + 8 * z, l[0], l[1] + 28 * z, C.accent, 4 * z, 11 * z);
    if (all < 0.5 && (rear || p < 0.1)) { const q = G(rear ? 4.4 : 7.4, b); T("الريح", ...q, { at: rear ? "cb" : "t", d: 6 * z, c: C.sys }); } if (all > 0.5) for (const m of M) { const dn = m > 90 && m < 270, q = G(dn ? 4.5 : 8.6, m); T(dn ? "الجنيح منخفض" : "الجنيح مرفوع", q[0], q[1], { at: dn ? "cb" : "tT", d: 2, c: C.accent, s: Math.max(12, T.fs - 1) }); }
    // the section of the wing on the wind's side, and of the tail
    line(g, wide ? [[S[0], 10], [S[0], H - 10]] : [[10, S[1]], [W - 10, S[1]]], C.line, 1); const c1 = wide ? [S[0] + S[2] / 2, S[1] + S[3] * 0.3] : [S[0] + S[2] * 0.29, S[1] + S[3] * 0.5], c2 = wide ? [S[0] + S[2] / 2, S[1] + S[3] * 0.76] : [S[0] + S[2] * 0.78, S[1] + S[3] * 0.5], L1 = wide ? Math.min(S[2] * 0.58, S[3] * 0.5) : Math.min(S[2] * 0.33, S[3] * 1.1), L2 = L1 * 0.8;
    const k = p * 30, d = side * -w * 20, turn = Math.abs(Math.sin(2 * b * D2R)) < 0.8, up = rear ? d < 9 : d > -9, still = Math.abs(Math.abs(w) - 1) < 0.02 || p < 0.07;
    g.save(); g.beginPath(); g.rect(...S); g.clip(); fade(g, turn ? 0.35 : 1, () => { cut(g, ...c1, L1, 0.075, d, !rear, k, C, up ? C.power : C.hyd, turn || !still ? 0 : up ? -1 : 1, Math.abs(d) > 5); cut(g, ...c2, L2, 0.05, f * 20, !rear, k, C, C.hyd, rear && f > 0.9 && !turn ? 1 : 0, f > 0.3); }); g.restore();
    const ty = (c, L) => c[1] - L * 0.36 - 9 * z, by = (c, L) => c[1] + L * 0.36 + 8 * z, sz = { s: Math.max(12, T.fs - 1), w: 600 }; label(g, env.t(side > 0 ? "الجناح الأيمن" : "الجناح الأيسر"), c1[0], Math.max(S[1] + 13, ty(c1, L1)), { ...sz, c: C.muted }); label(g, env.t("الذيل"), c2[0], Math.max(S[1] + 13, ty(c2, L2)), { ...sz, c: C.muted });
    if (!turn && still) label(g, env.t(up ? "ترفع الجناح" : "تضغط الجناح"), c1[0], Math.min(H - 12, by(c1, L1)), { ...sz, c: up ? C.power : C.hyd }); if (rear && f > 0.9 && !turn) label(g, env.t("تضغط الذيل"), c2[0], Math.min(H - 12, by(c2, L2)), { ...sz, c: C.hyd });
  },
};
