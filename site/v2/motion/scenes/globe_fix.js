// P167: a drawn globe (no real land on it). A parallel climbs from the equator to 30 north, a meridian goes from the prime meridian to 45 east; each number is an angle at the centre,
// and the two lines cross at one point. The card beside it is filled in the order in which a position is written. Then W in place of E.
import { cl, seg, lerp, alpha, mix, z1, split, tags, label, line, poly, disc, box, top, fade, cross, D2R } from "../draw.js";
export default {
  id: "globe_fix", kind: "diagram", dur: 24,
  labels: { "خط الاستواء": "Equator", "خط العرض": "Latitude", "خط الطول الرئيسي": "Prime meridian", "خط الطول": "Longitude", "القطب الشمالي": "North Pole", "الموقع": "The position", "مكان آخر": "Another place" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), up = W / H <= 1.35, [A, B] = split(W, H, up ? 0.8 : 0.66), R = Math.min(A[2] * 0.42, A[3] * 0.43), ox = A[0] + A[2] / 2, oy = A[1] + A[3] / 2 + 4 * z;
    const l0 = lerp(lerp(-28, -12, seg(p, 0, 0.3)), lerp(20, 0, seg(p, 0.78, 0.86)), seg(p, 0.28, 0.45)) * D2R, f0 = 24 * D2R, Q = (la, lo, r = 1) => { const f = la * D2R, l = lo * D2R - l0; return [ox + R * r * Math.cos(f) * Math.sin(l), oy - R * r * (Math.cos(f0) * Math.sin(f) - Math.sin(f0) * Math.cos(f) * Math.cos(l)), Math.sin(f0) * Math.sin(f) + Math.cos(f0) * Math.cos(f) * Math.cos(l)]; };
    // a line on the globe: the near side solid, the far side faint
    const ring = (pt, a, b, c, w, back = 0.22) => { let s = [], v = null; const out = () => { if (s.length > 1) line(g, s, v ? c : alpha(c, back), v ? w : w * 0.7); }; for (let i = 0; i <= 90; i++) { const q = pt(lerp(a, b, i / 90)), n = q[2] >= 0; if (n !== v) { const k = s[s.length - 1]; out(); s = k ? [k] : []; v = n; } s.push(q); } out(); };
    const par = (la, c, w, b) => ring((o) => Q(la, o), -180, 180, c, w, b), mer = (lo, c, w, b = 0) => ring((a) => Q(a, lo), -90, 90, c, w, b);
    const gr = g.createRadialGradient(ox - R * 0.35, oy - R * 0.4, R * 0.1, ox, oy, R); gr.addColorStop(0, mix(C.bg, C.ctrl, 0.42)); gr.addColorStop(1, mix(C.bg, C.ctrl, 0.14)); disc(g, ox, oy, R, gr, alpha(C.ink, 0.5), 1.4);
    for (let i = -75; i <= 75; i += 15) if (i) par(i, alpha(C.muted, 0.42), 1, 0); for (let i = -180; i < 180; i += 15) mer(i, alpha(C.muted, 0.42), 1, 0);
    const la = 30 * seg(p, 0.12, 0.24), e = seg(p, 0.45, 0.57), w = seg(p, 0.83, 0.9), lo = 45 * e, wd = 4 * z, sLa = seg(p, 0.1, 0.13) * (1 - seg(p, 0.29, 0.32)), sLo = seg(p, 0.44, 0.47) * (1 - seg(p, 0.61, 0.64));
    // the angle at the centre
    const O = [ox, oy], sec = (f, c, k) => fade(g, k, () => { const a = []; for (let i = 0; i <= 20; i++) a.push(f(i / 20).slice(0, 2)); poly(g, [O, ...a], alpha(c, 0.32), c, 1.8); disc(g, ...O, 3.4 * z, C.ink); });
    if (la > 0.5 && sLa > 0.02) sec((k) => Q(la * k, l0 / D2R + 62), C.accent, sLa); if (e > 0.02 && sLo > 0.02) sec((k) => Q(0, lo * k), C.sys, sLo);
    const dim = (c, on) => (on ? c : alpha(c, 0.55)); par(0, dim(C.ink, p < 0.3), p < 0.12 ? wd : 2.2 * z); if (p > 0.12) par(la, C.accent, wd); if (p > 0.3) fade(g, seg(p, 0.3, 0.34), () => mer(0, dim(C.ink, p < 0.62), p < 0.45 ? wd : 2.4 * z)); if (e > 0) mer(lo, C.sys, wd * (1 - 0.4 * w)); if (w > 0.02) fade(g, w, () => mer(-45, C.power, wd));
    const n = Q(90, 0); disc(g, n[0], n[1], 3.6 * z, C.ink);
    // the point
    const F = Q(30, 45), pt = seg(p, 0.62, 0.67), on = (t0, t1) => p > t0 && p < t1; if (pt > 0) { disc(g, F[0], F[1], lerp(16, 6, pt) * z, alpha(C.hyd, 0.35 + 0.65 * pt), C.bg, 1.4); if (w < 0.05) top(g, F[0], F[1], 34 * z * pt, 40, C, { fill: C.hyd }); }
    if (w > 0.5) { const X = Q(30, -45); cross(g, X[0], X[1], 11 * z, C); T("مكان آخر", X[0], X[1], { at: "bl", d: 14 * z, c: C.power }); }
    // names
    const a = l0 / D2R, P2 = (q) => q.slice(0, 2); if (p < 0.1) { T("خط الاستواء", ...P2(Q(0, a + 8)), { at: "b", d: 7 * z, c: C.ink }); T("القطب الشمالي", ...P2(n), { at: "tr", d: 7 * z, c: C.muted }); }
    if (on(0.2, 0.3)) { T("30", ...P2(Q(17, a + 62, 0.62)), { at: "l", raw: true, d: 12 * z, c: C.accent, w: 700 }); T("خط العرض", ...P2(Q(30, a - 26)), { at: "tb", d: 8 * z, c: C.accent }); } if (on(0.33, 0.44)) T("خط الطول الرئيسي", ...P2(Q(-22, 0)), { at: "lr", d: 9 * z, c: C.ink });
    if (on(0.54, 0.62)) { T("45", ...P2(Q(0, 24, 0.72)), { at: "b", raw: true, d: 10 * z, c: C.sys, w: 700 }); T("خط الطول", ...P2(Q(-32, 45)), { at: "br", d: 9 * z, c: C.sys }); } if (on(0.67, 0.8)) T("الموقع", F[0], F[1], { at: "tT", d: 18 * z, c: C.hyd });
    // the card: latitude first, then longitude
    const bw = up ? Math.min(B[2] * 0.42, 140 * z) : Math.min(B[2] * 0.8, 150 * z), bh = Math.min(up ? B[3] - 30 * z : B[3] * 0.24, 46 * z), cx = B[0] + B[2] / 2, cell = (i, t, nm, c, k) => { const x = up ? cx + (i ? 6 : -bw - 6) : cx - bw / 2, y = up ? B[1] + 4 * z : H / 2 + (i ? 0.12 * H : -0.12 * H - bh); fade(g, 0.35 + 0.65 * k, () => box(g, x, y, bw, bh, 6, mix(C.bg, C.panel, 0.8), k > 0.5 ? c : C.muted, 2)); if (k > 0.5) label(g, t, x + bw / 2, y + bh / 2, { s: cl(bh * 0.5, 15, 26), w: 700, mono: true, c }); T.keep([x, y, bw, bh]); label(g, env.t(nm), x + bw / 2, y + bh + 11 * z, { s: T.fs, w: 600, c: k > 0.5 ? c : C.muted, mw: bw }); };
    cell(0, "N 30", "خط العرض", C.accent, seg(p, 0.23, 0.27)); cell(1, w > 0.5 ? "W 45" : "E 45", "خط الطول", w > 0.5 ? C.power : C.sys, seg(p, 0.56, 0.6));
  },
};
