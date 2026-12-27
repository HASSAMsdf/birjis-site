// P249: the floor of Class E as one line over a landscape, with the strip of chart that shows the same places under it: no symbol (E far above), a blue shaded edge, a purple shaded edge, a broken ring. The floor
// is counted from the ground, so it climbs over the hill, and an airplane that holds its altitude leaves E there and meets it again. The card says at every place where the airplane is and which visibility counts.
import { seg, lerp, alpha, mix, side, top, sky, line, box, poly, house, label, fade, arrow, z1, fs1, PI2 } from "../draw.js";
const L = { "لا رمز": "No symbol", "E أعلى بكثير": "E is far above", "ظل أزرق": "Blue shading", "ظل أرجواني": "Magenta shading", "خط متقطع": "Broken line", "أنت في E": "You are in E", "أنت في G": "You are in G", "الأرضية ترتفع مع الأرض": "The floor rises with the ground", "E من الأرض": "E from the ground" }, N = Object.keys(L);
const AT = [0, 0.17, 0.33, 0.5, 0.66, 0.84, 2], HX = 0.4, land = (u) => 220 + 1000 * Math.exp(-(((u - HX) / 0.055) ** 2)), A = 0.83, B0 = 0.22, B1 = 0.53, R = 0.085, B2 = A - R, B3 = A + R, MG = "#E05CE0"; // MG: the chart's own ink
export default {
  id: "floor_of_e", kind: "diagram", dur: 32, labels: L, facts: ["airspace.class_e_floor_common", "vfr.vis_basic", "vfr.class_g_day_vis"],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), fs = fs1(W, H), n = AT.findIndex((a, i) => p < AT[i + 1]), st = 32 * z, hh = H - st, sh = hh * 0.66, gy = sh - 4, X = (u) => u * W, Y = (f) => gy - f / 3300 * (gy - 6), M = C.sys, b = C.ctrl, up = seg(p, 0.02, 0.13), bg = alpha(C.bg, 0.82);
    // the floor over each place; low = how far E has come down in the first step
    const zone = (u) => (u < B0 ? 0 : u < B1 ? 1 : u < B2 || u > B3 ? 2 : 3), fl = (u, q = zone(u)) => (q === 0 ? 9999 : land(u) + [0, 1200, 700, 0][q]), low = (u, q) => lerp(3300, fl(u, q), up);
    sky(g, 0, 0, W, sh, C, { top: 0.1, low: 0.3 }); const gr = [[0, sh]]; for (let i = 0; i <= 60; i++) gr.push([X(i / 60), Y(land(i / 60))]); gr.push([W, sh]);
    for (const [u0, u1, q, c] of [[B0, B1, 1, b], [B1, B2, 2, MG], [B2, B3, 3, MG], [B3, 1, 2, MG]]) { const t = []; for (let i = 0; i <= 24; i++) { const u = lerp(u0, u1, i / 24); t.push([X(u), Y(low(u, q))]); } poly(g, [[X(u0), 0], ...t, [X(u1), 0]], alpha(M, 0.2)); fade(g, up, () => line(g, t, c, 2.8, q === 3 ? { dash: [7, 5] } : {})); }
    fade(g, up, () => { for (const [u, a, d, c] of [[B0, 9999, fl(B0, 1), b], [B1, fl(B1, 1), fl(B1, 2), MG], [B2, fl(B2, 2), land(B2), MG], [B3, 700 + land(1), land(1), MG]]) line(g, [[X(u), Math.max(0, Y(a))], [X(u), Y(d)]], c, 2.2, u === B2 || u === B3 ? { dash: [7, 5] } : {}); });
    poly(g, gr, mix(C.bg, C.hyd, 0.2), mix(C.bg, C.hyd, 0.6)); box(g, X(A - 0.045), Y(land(A)) - 1, W * 0.09, 4, 1, C.ink); house(g, X(A + 0.065), Y(land(A)) + 1, 13 * z, C);
    // the same places on the chart, at the same horizontal scale
    const sy = sh + 3, ph = hh - sy, cy = sy + ph * 0.46, ny = sy + ph - 10 * z; g.save(); g.beginPath(); g.rect(0, sy, W, ph); g.clip(); g.fillStyle = mix(C.bg, C.struct, 0.2); g.fillRect(0, sy, W, ph); g.fillStyle = mix(C.bg, C.hyd, 0.2); g.beginPath(); g.ellipse(X(HX), cy, W * 0.07, ph * 0.36, 0.2, 0, PI2); g.fill();
    fade(g, seg(p, 0.02, 0.06), () => { for (let i = 0; i < 9; i++) { g.fillStyle = alpha(b, 0.62 - i * 0.068); g.fillRect(X(B0) + i * 3 * z, sy, 3 * z, ph); } });
    const ring = (r, c, w, d) => { g.beginPath(); g.arc(X(A), cy, r, 0, PI2); g.setLineDash(d || []); g.strokeStyle = c; g.lineWidth = w; g.stroke(); g.setLineDash([]); };
    fade(g, seg(p, 0.05, 0.09), () => { for (let i = 0; i < 9; i++) ring((A - B1) * W - (i + 0.5) * 3 * z, alpha(MG, 0.62 - i * 0.068), 3 * z + 0.5); }); fade(g, seg(p, 0.08, 0.12), () => ring(R * W, MG, 2.6, [7, 5])); box(g, X(A - 0.045), cy - 2, W * 0.09, 4, 1, C.ink); g.restore(); box(g, 0.5, sy, W - 1, ph, 2, null, C.muted, 1.2);
    const nm = (i, u, y, c, s = fs - 1) => label(g, env.t(N[i]), X(u), y, { s, w: 700, c, bg });
    if (n < 2) { nm(0, B0 / 2, ny, C.muted); fade(g, up, () => { nm(2, 0.38, ny, b); nm(3, 0.635, ny, MG); }); }
    if (n === 0) fade(g, seg(p, 0.12, 0.15), () => { label(g, env.fact("airspace.class_e_floor_common"), X(0.6), Y(2700), { s: fs, w: 700, c: C.ink, bg }); arrow(g, X(0.57), Y(2480), X(0.508), Y(1540), b, 1.8); arrow(g, X(0.62), Y(2480), X(0.65), Y(1010), MG, 1.8); });
    // the flight: one altitude over the plain and the hill, then down to the airport
    const x = [[0.17, 0.28, 0.18], [0.34, 0.43, 0.165], [0.51, 0.59, 0.125], [0.66, 0.79, 0.36], [0.84, 0.94, 0.06]].reduce((a, [s, e, d]) => a + d * seg(p, s, e), -0.07), al = 1850 - 1130 * seg(p, 0.722, 0.798) - 370 * seg(p, 0.85, 0.94), inE = al > fl(x), P = [X(x), Y(al)], c = inE ? M : C.ink;
    if (n > 0) { const len = 40 * z; line(g, [[P[0], P[1] + len * 0.2], [P[0], cy]], alpha(C.ink, 0.35), 1, { dash: [2, 4] }); line(g, [[0, Y(1850)], [Math.min(P[0], X(0.5)), Y(1850)]], alpha(C.accent, 0.75), 1.4, { dash: [2, 5] }); side(g, ...P, len, n > 3 && p < 0.93 ? -4 : 0, C, { flip: true, prop: true, hi: inE ? { fuselage: M } : {} }); top(g, P[0], cy, 22 * z, 90, C); }
    if (n === 1 && p > 0.24) { arrow(g, X(B0 / 2), Y(2150), X(B0 / 2), Y(2700), M, 2.4); label(g, env.t(N[1]), X(B0 / 2), Y(2990), { s: fs - 1, w: 700, c: M, bg, mw: B0 * W - 14 }); }
    if (n === 2) nm(2, 0.38, ny, b); if (n === 3) fade(g, seg(p, 0.57, 0.61), () => { arrow(g, X(HX), Y(land(HX)), X(HX), Y(fl(HX, 1)), C.accent, 2.4); nm(7, HX + 0.09, Y(2900), C.accent, fs); });
    if (n === 4) { nm(3, 0.6, ny, MG); fade(g, seg(p, 0.72, 0.76), () => nm(4, 0.85, ny, MG)); } if (n === 5) { nm(4, 0.85, ny, MG); nm(8, A, Y(1500), M, fs); }
    // the two letters, and the card: at the start the key to both classes, then where the airplane is and what it must see
    for (const [t, u, f, q] of [["E", 0.93, 2500, M], ["G", 0.635, 560, C.ink]]) label(g, t, X(u), Y(f), { s: 21 * z, w: 700, c: q });
    const w = W / 2 - 6, y = hh + 4, h = st - 8, eye = (ex, ey, q) => { const r = h * 0.2; g.beginPath(); g.ellipse(ex, ey, r * 2, r * 1.2, 0, 0, PI2); g.strokeStyle = q; g.lineWidth = 1.8; g.stroke(); g.beginPath(); g.arc(ex, ey, r * 0.6, 0, PI2); g.fillStyle = q; g.fill(); }, my = y + h / 2, vis = (e) => env.fact(e ? "vfr.vis_basic" : "vfr.class_g_day_vis");
    if (n === 0) fade(g, seg(p, 0.03, 0.08), () => [0, 1].forEach((e) => { const q = e ? M : C.ink, x0 = 3 + e * W / 2; box(g, x0, y, w, h, 6, C.panel, q, 1.4); label(g, e ? "E" : "G", x0 + w * 0.2, my, { s: fs + 2, w: 700, c: q }); eye(x0 + w * 0.42, my, q); label(g, vis(e), x0 + w * 0.7, my, { s: fs + 1, w: 700, c: q }); }));
    else { box(g, 3, y, w, h, 6, alpha(c, 0.16), c, 2); label(g, env.t(N[inE ? 5 : 6]), 3 + w / 2, my, { s: fs + 1, w: 700, c }); box(g, W / 2 + 3, y, w, h, 6, C.panel, c, 1.4); eye(W / 2 + 26 * z, my, c); label(g, vis(inE), W * 0.75 + 10 * z, my, { s: fs + 2, w: 700, c }); }
  },
};
