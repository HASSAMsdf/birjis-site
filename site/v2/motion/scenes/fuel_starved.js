// P020: fuel in the tanks and an engine without fuel. The two wing tanks seen from behind, cut open: the fuel's surface stays level while the wings bank, and whether it covers the outlet decides.
// Air closed off: the flow dies with the tanks full. One tank chosen, little fuel, a long slip: the fuel runs out along the low wing and leaves the outlet. Wings level and BOTH: the flow is back.
import { cl, seg, lerp, alpha, mix, z1, tags, poly, line, disc, box, pipe, bar, cross, D2R } from "../draw.js";
const cut = (P, y) => { const o = []; P.forEach((a, i) => { const b = P[(i + 1) % P.length], A = a[1] >= y; if (A) o.push(a); if (A !== b[1] >= y) o.push([a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]), y]); }); return o; };
const area = (P) => Math.abs(P.reduce((s, a, i) => { const b = P[(i + 1) % P.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
const level = (P, f) => { const ys = P.map((q) => q[1]), w = area(P) * f; let a = Math.min(...ys), b = Math.max(...ys); for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (area(cut(P, m)) > w) a = m; else b = m; } return a; };
export default {
  id: "fuel_starved", kind: "flow", dur: 22,
  labels: { "الخزان الأيسر": "Left tank", "الخزان الأيمن": "Right tank", "التهوية": "Vents", "مسدودة": "Blocked", "المنتقي": "Selector", "الأيمن": "RIGHT", "المخرج": "Outlet", "المحرك": "Engine", "تدفق الوقود": "Fuel flow", "الجناح المنخفض": "Low wing" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, z = z1(W, H), T = tags(g, W, H, C, env), u = Math.min(W / 100, H / (wide ? 68 : 90)), cx = W / 2, cy = wide ? 24 * u : H * 0.28, ey = wide ? 38 : 48;
    const shut = seg(p, 0.23, 0.28) - seg(p, 0.42, 0.45), one = seg(p, 0.46, 0.5) - seg(p, 0.88, 0.91), bank = 15 * (seg(p, 0.63, 0.7) - seg(p, 0.83, 0.9)), b = bank * D2R, R = (x, y) => [cx + (x * Math.cos(b) - y * Math.sin(b)) * u, cy + (x * Math.sin(b) + y * Math.cos(b)) * u];
    const fl = 0.72 - 0.12 * seg(p, 0, 0.3) - 0.04 * seg(p, 0.9, 1), fr = 0.72 - 0.12 * seg(p, 0, 0.3) - 0.44 * seg(p, 0.5, 0.58) - 0.02 * seg(p, 0.58, 1), skin = mix(C.panel, C.struct, 0.4), edge = mix(C.panel, C.ink, 0.6), k = p * 420 * z;
    // the cabin and the wing from behind
    poly(g, [[-9, 4], [9, 4], [10.5, 15], [8, 30], [-8, 30], [-10.5, 15]].map((q) => R(...q)), alpha(C.struct, 0.13), edge, 1.4);
    for (const s of [-1, 1]) line(g, [R(s * 9, 24), R(s * 27, 3)], alpha(C.struct, 0.5), 2.4 * z);
    poly(g, [[-49, -10.6], [-9, -8], [9, -8], [49, -10.6], [49, -5], [9, 6], [-9, 6], [-49, -5]].map((q) => R(...q)), skin, edge, 1.4);
    // a tank: the box, its fuel with a level surface, its outlet at the inner end and its vented cap
    const ty = {}, tank = (s, f) => { const P = [[s * 11, -6.4], [s * 41, -8.6], [s * 41, -3.6], [s * 11, 4]].map((q) => R(...q)), y = level(P, f), o = R(s * 11.6, 3.2); poly(g, P, C.bg); poly(g, cut(P, y), alpha(C.fuel, 0.6)); poly(g, P, null, C.muted, 1.6); ty[s] = cl((o[1] - y) / u / 1.6 - 0.35, 0, 1);
      const c = R(s * 31, -8.4), d = R(s * 31, -11); line(g, [c, d], C.ink, 4 * z); if (shut > 0.4) cross(g, d[0], d[1] - 3 * z, 7 * z, C); else for (let i = 0; i < 3; i++) { const w = ((i / 3 + p * 9) % 1), m = R(s * 31, -17 + 11 * w); disc(g, ...m, 1.9 * z, alpha(C.sys, Math.min(1, w * 5) * (1 - w * 0.4))); } return o; };
    const oL = tank(-1, fl), oR = tank(1, fr);
    // the vent line under the left wing
    const v = [[-36, 3], [-36, -1.2], [-38, -6.6]].map((q) => R(...q)); line(g, v, C.sys, 2.4 * z); if (shut > 0.4) cross(g, v[0][0], v[0][1] + 4 * z, 7 * z, C); else for (let i = 0; i < 2; i++) { const w = (i / 2 + p * 9) % 1; disc(g, ...R(-36, 11 - 8 * w), 1.9 * z, alpha(C.sys, Math.min(1, w * 5))); }
    // from the two outlets to the selector, then on to the engine
    const flow = (1 - seg(p, 0.29, 0.38) + seg(p, 0.44, 0.47)) * (1 - one * (1 - ty[1])), S = R(0, 17), pl = [oL, R(-7, 9), R(-3.2, 14.6)], pr = [oR, R(7, 9), R(3.2, 14.6)], out = [R(0, 20.5), R(0, ey - 4)], go = (pts, a) => { line(g, pts, C.line, 6 * z); if (a > 0.02) { g.save(); g.globalAlpha = a; pipe(g, pts, C, C.fuel, 1, k, { w: 6 * z, bare: true, gap: 18 }); g.restore(); } };
    go(pl, flow * (1 - one)); go(pr, flow); go(out, flow); for (const [o, s] of [[oL, -1], [oR, 1]]) disc(g, ...o, 3.4 * z, s > 0 && ty[1] < 0.5 && one ? C.accent : C.ink);
    disc(g, ...S, 4.4 * u, C.panel, C.ink, 2); for (const [q, a] of [[pl[2], 1 - one], [pr[2], 1]]) line(g, [S, q], a > 0.5 ? C.fuel : alpha(C.muted, 0.3), 5 * z); line(g, [S, R(0, 21)], C.fuel, 5 * z); if (one > 0.5) line(g, [R(-4.2, 13.2), R(-1.6, 16)], C.accent, 3.4 * z);
    // the engine: it fires while fuel arrives
    const Q = (x, y, w, h, f) => poly(g, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map((q) => R(...q)), f, edge, 1.3); for (const s of [-1, 1]) { Q(s < 0 ? -16 : 7, ey - 2.4, 9, 5.4, mix(mix(C.panel, C.struct, 0.35), C.accent, 0.55 * flow)); for (let i = 0; i < 4; i++) line(g, [R(s * (8.4 + i * 2.2), ey - 3.4), R(s * (8.4 + i * 2.2), ey + 4)], edge, 1.6 * z); } Q(-7, ey - 4, 14, 8.6, mix(C.panel, C.struct, 0.55)); if (flow < 0.3) cross(g, ...R(0, ey), 9 * z, C);
    // the fuel flow
    const bw = W * (wide ? 0.24 : 0.3), bx = W - bw - 14 * z, by = H - (wide ? 34 : 40) * z; bar(g, bx, by, bw, 13 * z, 0.9 * flow, C, { c: flow < 0.4 ? C.power : C.hyd }); T.keep([bx, by, bw, 13 * z]); for (const s of [-1, 1]) { const a = R(s * 26, -12), c = R(s * 26, 5); T.keep([a[0] - 11 * u, a[1], 22 * u, c[1] - a[1]]); } T.keep([S[0] - 5 * u, S[1] - 5 * u, 10 * u, 10 * u]);
    T("تدفق الوقود", bx + bw / 2, by, { at: "tb", d: 4, c: flow < 0.4 ? C.power : C.ink }); T("المحرك", ...R(-16, ey), { at: "l", d: 5 * z, c: C.muted });
    if (one > 0.5) T("الأيمن", ...S, { at: "l", d: 5.4 * u, c: C.accent }); else T("BOTH", ...S, { raw: true, at: "l", d: 5.4 * u, c: C.fuel });
    if (p < 0.2) { T("الخزان الأيسر", ...R(-24, 2), { at: "b", d: 12 * z }); T("الخزان الأيمن", ...R(24, 2), { at: "b", d: 12 * z }); T("التهوية", ...R(31, -13), { at: "rlt", d: 9 * z, c: C.sys }); } if (bank < 5) T("المنتقي", ...S, { at: "r", d: 5.4 * u, c: C.muted });
    if (shut > 0.6) T("مسدودة", ...R(31, -12), { at: "l", d: 12 * z, c: C.power }); if (p > 0.5 && p < 0.84) T("المخرج", oR[0] + 4, oR[1] + 2, { at: "br", d: 9 * z, c: ty[1] < 0.5 ? C.accent : C.ink }); if (bank > 8) T("الجناح المنخفض", ...R(43, -3), { at: "b", d: 7 * z, c: C.muted });
  },
};
