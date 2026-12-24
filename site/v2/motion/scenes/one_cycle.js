// E137: a two-pole rotor turns counterclockwise inside one fixed coil and the voltage of the coil draws itself against time: one turn, one cycle. Then twice the speed (two cycles in the same time, twice the height), then the diodes that turn the lower half up, then three coils a third of a turn apart whose humps overlap.
// Worked out with v x B and checked with Lenz: north passing the top side pushes conventional current out of the page there and into it at the bottom, so outside the coil it runs from the top wire down through the lamp. With x the angle of N from the right, e = sin x. Coil k is k x 120 deg behind. The diodes that conduct are those of the highest and of the lowest terminal, with e1 = T1 - T2, e2 = T2 - T3, e3 = T3 - T1, so the output is the largest |e|.
import { cl, seg, segLin, lerp, alpha, mix, split, fit, tags, fade, poly, disc, box, at, lamp, line, arrow, path, label, PI2 } from "../draw.js";
const U = (p) => (p < 0.42 ? 0.25 * segLin(p, 0.02, 0.085) + 0.5 * segLin(p, 0.14, 0.27) + 0.25 * segLin(p, 0.29, 0.355) : 1 + (Math.min(p, 0.68) - 0.42) / 0.13 + Math.max(0, p - 0.7) / 0.13);
const S = Math.sin, J = Math.cos, th = PI2 / 3, R3 = [0, 1, 2], fold = (u) => { const h = Math.floor(2 * u); return 2 * h + 1 - J((2 * u - h) * Math.PI); };
export default {
  id: "one_cycle", kind: "diagram", dur: 24,
  labels: { "ملف ثابت": "Fixed coil", "مغناطيس": "Magnet", "الجهد": "Voltage", "الزمن": "Time", "انعكس": "Reversed", "دورة": "One cycle", "ثنائيات": "Diodes", "انقلب": "Turned up", "ثلاثة ملفات": "Three coils", "شبه ثابت": "Nearly steady" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const T = tags(g, W, H, C, env), wide = W / H > 1.35, [A, B] = split(W, H, 0.55), F = fit(A, 346, 196, 5), s = F.s, P = F.P, K = [C.accent, C.sys, C.hyd], u = U(p), x = u * PI2, amp = p < 0.42 ? 0.5 : 1, e = R3.map((k) => amp * S(x - k * th)), d = seg(p, 0.7, 0.75), t3 = seg(p, 0.86, 0.9), pk = Math.max(...e.map(Math.abs)), out = d > 0 ? lerp(Math.abs(e[0]), pk, t3) : e[0];
    const xx = (X, Y, z, c, w) => { for (const i of [-1, 1]) line(g, [[X - z, Y - z * i], [X + z, Y + z * i]], c, w); }, c = [84, 98], q = (r, a) => P(c[0] + r * J(a), c[1] - r * S(a)), [ox, oy] = P(...c);
    // the iron ring, the coil's far end and the rotor
    disc(g, ox, oy, 77 * s, mix(C.panel, C.struct, 0.38), C.muted, 1.5); disc(g, ox, oy, 56 * s, C.bg, C.muted, 1.2);
    const arc = (r, a, b) => { const o = []; for (let i = 0; i <= 20; i++) o.push(q(r, lerp(a, b, i / 20))); return o; };
    line(g, arc(67, PI2 / 4, PI2 * 0.75), alpha(K[0], 0.65), 3 * s, { dash: [5 * s, 6 * s] });
    at(ox, oy, -x, () => { for (const m of [-1, 1]) { const o = []; for (let i = -4; i <= 4; i++) o.push([m * 47 * s * J(i * 0.18), 47 * s * S(i * 0.18)]); poly(g, [...o, [m * 26 * s, 14 * s], [0, 14 * s], [0, -14 * s], [m * 26 * s, -14 * s]], mix(C.panel, m > 0 ? C.ctrl : C.struct, m > 0 ? 0.7 : 0.8), C.ink, 1.3); } for (let i = -3; i <= 3; i++) line(g, [[i * 5.6 * s, -16 * s], [i * 5.6 * s, 16 * s]], "#B8652A", 3.6 * s); }, g);
    for (const m of [0, 1]) label(g, m ? "S" : "N", ...q(34, x + m * PI2 / 2), { s: Math.max(12, 15 * s), w: 700, mono: true, c: C.ink });
    const r = arc(36, x + 1.15, x + 1.95); line(g, r, C.ink, 2 * s); arrow(g, ...r[17], ...q(36, x + 2.2), C.ink, 2 * s, 8 * s);
    // wires, moving charge, lamp
    const a = [[84, 36], [84, 10], [178, 10], [178, 64], [196, 64]], m = [[196, 64], [302, 64], [302, 132], [196, 132]], b = [[196, 132], [178, 132], [178, 186], [84, 186], [84, 160]], f = (o) => o.map((v) => P(...v)), cu = mix("#B8652A", C.bg, 0.15);
    const dots = (o, k, on) => { const w = path(f(o)), n = Math.round(w.len / (17 * s)); for (let i = 0; i < n; i++) { const v = (((i + 0.5) / n + k * 15 * s / w.len) % 1 + 1) % 1, z = w.at(v); disc(g, z.x, z.y, 2.6 * s, alpha(C.accent, on)); } };
    line(g, f([...a, ...m, ...b]), cu, 3 * s); const lit = 0.35 + 0.65 * cl(Math.abs(out) * 3, 0, 1), y3 = [[161, 98], [196, 98]]; if (t3) fade(g, t3, () => line(g, f(y3), cu, 3 * s));
    if (d <= 0) dots([...a, ...m, ...b], 1 - J(x), lit); else { const h = t3 * PI2 / 12; dots(a, 1 - J(x - h), 0.9); dots(b, 1 - J(x + h), 0.9); if (t3 > 0.5) dots(y3, S(x), 0.9); dots(m, p < 0.86 ? fold(u) : fold(U(0.86)) + 6 * (u - U(0.86)), lit); }
    const L = P(302, 98), on = cl(Math.abs(out), 0, 1); disc(g, ...L, 21 * s, C.bg); lamp(g, ...L, 18 * s, C.accent, on, C); xx(...L, 10 * s, on > 0.5 ? C.bg : C.muted, 1.8);
    if (Math.abs(out) > 0.06) { const h = 10 * Math.sign(out) + 20 * out; arrow(g, ...P(334, 98 - h), ...P(334, 98 + h), out < 0 ? C.sys : C.accent, 5 * s, 13 * s); }
    // the coil sides: a dot comes out of the page, a cross goes in
    for (const k of t3 ? R3 : [0]) fade(g, k ? t3 : 1, () => { for (const m of [1, -1]) { const [X, Y] = q(62, PI2 / 4 + k * th + (m < 0 ? PI2 / 2 : 0)), v = m * e[k], z = 6 * s * Math.sqrt(Math.abs(v)); disc(g, X, Y, 10.5 * s, mix(C.bg, K[k], 0.4), K[k], 2); if (v > 0.03) disc(g, X, Y, z * 0.75, C.ink); else if (v < -0.03) xx(X, Y, z, C.ink, 2.4 * s); } });
    // the diodes: pointing up to the plus wire
    if (d) fade(g, d, () => { const o = P(196, 52), n = t3 > 0.5 ? 3 : 2, w = n > 2 ? [e[0] - e[2], e[1] - e[0], e[2] - e[1]] : [e[0], -e[0]], hi = w.indexOf(Math.max(...w)), lo = w.indexOf(Math.min(...w)); box(g, ...o, 80 * s, 92 * s, 6, C.panel, C.ink, 1.6); for (let i = 0; i < n; i++) { const X = o[0] + 80 * s * (i + 0.5) / n; line(g, [[X, o[1] + 9 * s], [X, o[1] + 83 * s]], C.muted, 1.5); for (const k of [0, 1]) { const Y = o[1] + (27 + 38 * k) * s, z = 8 * s, on = i === (k ? lo : hi) && pk > 0.05, c = on ? C.accent : C.struct; poly(g, [[X - z, Y + z * 0.8], [X + z, Y + z * 0.8], [X, Y - z * 0.8]], c); line(g, [[X - z, Y - z * 0.9], [X + z, Y - z * 0.9]], c, 2.6 * s); } } for (const k of [61, 135]) line(g, [P(204, k), P(268, k)], C.muted, 1.5); });
    // the wave
    const gx = B[0] + 24, gw = B[2] - 42, y0 = B[1] + B[3] * (wide ? 0.5 : 0.47), G = B[3] * 0.5 - (wide ? Math.max(34, H * 0.13) : 30), X = (t) => gx + t * gw, Y = (v) => y0 - v * G, cur = (h, to, c, w, o) => { const z = []; for (let i = 0; i <= 120 * to; i++) z.push([X(i / 120), Y(h(i / 120))]); z.push([X(to), Y(h(to))]); line(g, z, c, w, o); };
    arrow(g, gx, y0, gx + gw + 13, y0, C.muted, 1.6, 8); line(g, [[gx, y0 - G], [gx, y0 + G]], C.muted, 1.6); label(g, "+", gx - 11, y0 - G * 0.6, { s: 15, c: C.muted }); label(g, "−", gx - 11, y0 + G * 0.6, { s: 15, c: C.muted });
    const f1 = (t) => 0.5 * S(t * PI2), f2 = (t) => S(2 * t * PI2), t = p < 0.42 ? u : p < 0.7 ? (u - 1) / 2 : ((u - 3) / 2) % 1, yb = y0 - G - 9, br = (i, j, n) => { line(g, [[X(i) + 2, yb + 6], [X(i) + 2, yb], [X(j) - 2, yb], [X(j) - 2, yb + 6]], C.ink, 1.8); T(n, X((i + j) / 2), yb, { at: "t", d: 2 }); };
    if (p < 0.42) { for (let i = 0; i < 5; i++) if (u >= i / 4 - 0.002) { const o = [X(i / 4), y0 + G + 13], z = i * PI2 / 4; line(g, [[o[0], y0], [o[0], o[1] - 9]], alpha(C.muted, 0.5), 1, { dash: [2, 4] }); disc(g, ...o, 9, C.panel, C.muted, 1.3); disc(g, o[0] + 5 * J(z), o[1] - 5 * S(z), 3.3, C.ctrl); disc(g, o[0] - 5 * J(z), o[1] + 5 * S(z), 3.3, C.struct); } cur(f1, t, K[0], 3.4); }
    else { if (p < 0.88) cur(p < 0.7 ? f1 : f2, 1, alpha(C.muted, 0.8), 1.8, { dash: [4, 5] }); if (p < 0.7) cur(f2, t, K[0], 3.4); else { for (const k of t3 ? [2, 1, 0] : [0]) fade(g, k ? t3 : 1, () => cur((z) => { const v = S(2 * z * PI2 - k * th); return lerp(v, Math.abs(v), d); }, 1, K[k], t3 ? 1.8 : 3.4)); if (t3) fade(g, t3, () => cur((z) => Math.max(...R3.map((k) => Math.abs(S(2 * z * PI2 - k * th)))), 1, C.ink, 4)); } }
    const now = [X(t), Y(out)]; disc(g, ...now, 6, C.ink, C.bg, 1.5);
    // names
    T.keep([L[0] - 21 * s, L[1] - 21 * s, 58 * s, 42 * s]);
    if (p < 0.14) { T("ملف ثابت", ...P(96, 36), { at: "r", d: 92 * s, c: K[0], lead: true }); T("الجهد", gx, y0 - G * 0.9, { at: "r", d: 8 }); T("الزمن", gx + gw, y0, { at: "b", d: 6 }); T("مغناطيس", ox + 16 * s, oy, { at: "r", d: 68 * s, lead: true }); }
    if (p > 0.23 && p < 0.29) T("انعكس", ...P(302, 64), { at: "t", d: 10, c: C.sys });
    if (p > 0.352 && p < 0.42) br(0, 1, "دورة");
    if (p > 0.55 && p < 0.7) { br(0, 0.5, "دورة"); if (p > 0.675) br(0.5, 1, "دورة"); }
    if (d > 0.5) T("ثنائيات", ...P(236, 52), { at: "t", d: 6 }); if (d > 0.9 && p < 0.86) { for (const k of [0.375, 0.875]) arrow(g, X(k), Y(-0.85), X(k), Y(-0.12), C.ink, 2.5, 10); T("انقلب", X(0.625), Y(-0.45), { at: "c" }); }
    if (t3 > 0.9) { T("ثلاثة ملفات", ...P(236, 144), { at: "b", d: 8 }); T("شبه ثابت", X(0.5), Y(-0.3), { at: "c" }); }
  },
};
