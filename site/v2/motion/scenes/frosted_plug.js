// P274: one cylinder of a cold engine, lying on its side as in the 172S, with its upper plug drawn large. The engine fires a few times and stops; the water vapour of the burning freezes in the plug's gap; the next try gives no
// spark and only drains the battery; warm air through the cooling inlets melts and dries it; then it fires and keeps running. Manual (nav3) pp. 4-26, 4-48, 4-49 and S8-19; PP p. 4-7: moisture conducts electricity.
// The shape of the plug is that of a thick-electrode plug; how fast it freezes, the battery's share and the temperatures between are a drawing.
import { cl, lerp, seg, segLin, alpha, mix, z1, tags, label, line, disc, box, poly, side, sideAt, cell, land, arrow, fade, curve, path } from "../draw.js";
const L = { "شمعة الإشعال": "Spark plug", "الفجوة": "Gap", "بخار الماء": "Water vapor", "صقيع في الفجوة": "Frost in the gap", "الجهد يتسرب": "Voltage leaks", "هواء دافئ": "Warm air", "البطارية": "Battery", "حرارة المعدن": "Metal temp.", "يدور بلا شرارة": "Turning, no spark", "يشتعل": "Firing", "يعمل": "Running" };
const [PLUG, GAP, VAP, FROST, LEAK, WARM, BATT, TEMP, NOSP, FIRE, RUN] = Object.keys(L);
const EL = "#B7A88F";
// crank angle (turns), what the starter does, vapour, frost, metal temperature 0..1 (0.42 = freezing), battery
const turn = (p) => 3 * segLin(p, 0.14, 0.31) + 2.5 * segLin(p, 0.46, 0.585) + 14.5 * segLin(p, 0.835, 1), CR = (p) => (p > 0.14 && p < 0.31) || (p > 0.46 && p < 0.585) || p > 0.835, LIT = (p) => (p > 0.19 && p < 0.29) || p > 0.86;
const VA = (p) => seg(p, 0.195, 0.25) * (1 - seg(p, 0.33, 0.41)), ICE = (p) => seg(p, 0.33, 0.42) * (1 - seg(p, 0.68, 0.76)), HOT = (p) => 0.16 + 0.08 * seg(p, 0.2, 0.29) - 0.07 * seg(p, 0.31, 0.42) + 0.45 * seg(p, 0.62, 0.8) + 0.2 * seg(p, 0.87, 1), BAT = (p) => 0.86 - 0.2 * segLin(p, 0.14, 0.31) - 0.36 * segLin(p, 0.46, 0.585) + 0.06 * segLin(p, 0.88, 1);
export default {
  id: "frosted_plug", kind: "diagram", dur: 26, labels: L, facts: ["temp.water_freeze_c"],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, z = z1(W, H), T = tags(g, W, H, C, env), A = wide ? [0, 0, W * 0.6, H] : [0, 0, W, H * 0.6], B = wide ? [W * 0.6, 0, W * 0.4, H] : [0, H * 0.6, W, H * 0.4], hot = HOT(p), mc = hot < 0.42 ? C.ctrl : C.accent, ice = ICE(p), a = turn(p) * 2 * Math.PI, lit = LIT(p), beat = lit && Math.cos(a) > 0.72;
    const metal = (k) => mix(mix(C.panel, C.struct, k), mc, cl(Math.abs(hot - 0.42) * 0.95, 0, 0.42));
    g.save(); g.beginPath(); g.rect(...A); g.clip(); // ---- the cylinder: u px per unit, the head on the left, the piston to the right
    const u = Math.min(A[2] / 10.4, (A[3] - 6) / 8.6), X = (x) => A[0] + (A[2] - 10.4 * u) / 2 + x * u, Y = (y) => A[1] + A[3] - (8.5 - y) * u, q = (l) => l.map(([x, y]) => [X(x), Y(y)]);
    const px = lerp(7.9, 6.5, (1 + Math.cos(a)) / 2);
    for (let i = 0; i < 7; i++) { box(g, X(0.35 + i * 0.62), Y(2.2), u * 0.26, u * 6.3, 2, metal(0.55)); }
    poly(g, q([[0.9, 2.75], [5.3, 2.75], [5.3, 3.35], [14, 3.35], [14, 7.35], [5.3, 7.35], [5.3, 7.95], [0.9, 7.95]]), metal(0.62), C.muted, 1.4);
    // the chamber and what is in it
    const room = curve([[5.3, 3.9], [3.2, 3.9], [1.95, 4.5], [1.6, 5.35], [1.95, 6.2], [3.2, 6.8], [5.3, 6.8]], 6), full = [...q(room), [X(px), Y(6.8)], [X(px), Y(3.9)]]; poly(g, q([...room, [14, 6.8], [14, 3.9]]), mix(C.bg, C.struct, 0.12)); poly(g, full, mix(C.bg, C.accent, beat ? 0.7 : lit ? 0.2 : 0), C.muted, 1.2);
    box(g, X(px), Y(3.95), u * 1.7, u * 2.8, 4, mix(C.panel, C.ink, 0.42), C.muted, 1.3); line(g, q([[px + 0.4, 4], [px + 0.4, 6.7]]), C.panel, 2.4); line(g, q([[px + 1.1, 5.35], [14, 5.35 + 0.9 * Math.sin(a)]]), mix(C.panel, C.ink, 0.6), u * 0.42, { cap: "butt" });
    // ---- the upper plug, large: lead, insulator, hexagon, thread, nose, a middle electrode and one at each side
    const c = 3.6, shell = mix(C.panel, C.ink, 0.5), nose = mix(C.panel, "#E8DCC0", 0.75); line(g, q([[c, 0.2], [c, 1]]), C.muted, u * 0.5, { cap: "butt" }); for (const [w, y, h] of [[0.62, 0.55, 0.95], [1.05, 1.45, 0.75], [0.78, 2.2, 1.95]]) box(g, X(c - w), Y(y), u * 2 * w, u * h, 3, shell, C.ink, 1.2); for (let i = 0; i < 6; i++) line(g, q([[c - 0.78, 2.45 + i * 0.27], [c + 0.78, 2.32 + i * 0.27]]), C.panel, 1.2);
    poly(g, q([[c - 0.42, 3.2], [c + 0.42, 3.2], [c + 0.3, 4.5], [c - 0.3, 4.5]]), nose, C.ink, 1); box(g, X(c - 0.19), Y(4.4), u * 0.38, u * 0.75, 1, EL, C.ink, 1);
    for (const s of [-1, 1]) poly(g, q([[c + s * 0.78, 4.1], [c + s * 0.78, 5.1], [c + s * 0.42, 5.1], [c + s * 0.42, 4.68], [c + s * 0.58, 4.5], [c + s * 0.58, 4.1]]), EL, C.ink, 1);
    // vapour: drops in the chamber that then gather on the plug as crystals; when they melt they run down and dry
    const va = VA(p), go = seg(p, 0.31, 0.41); for (let i = 0; i < 26; i++) { const r = (k) => { const v = Math.sin(i * 12.99 + k * 78.2) * 43758.5; return v - Math.floor(v); }, x0 = 2.3 + r(1) * (px - 2.7), y0 = 4.35 + r(2) * 2.1, w = 0.12 * Math.sin(p * 60 + i), x = lerp(x0 + w, c + (r(3) - 0.5) * 1.3, go), y = lerp(y0 + w, 4.9, go); if (va > 0.03 && i / 26 < va + go) disc(g, X(x), Y(y), u * (0.07 + 0.06 * r(4)), alpha(C.ctrl, 0.85 * Math.min(1, va * 2))); }
    if (ice > 0.02) { const w = mix(C.ctrl, "#FFFFFF", 0.5), F = (x, y, r) => { for (let k = 0; k < 3; k++) { const b = k * 1.047 + x * 5, e = Math.cos(b) * r, f = Math.sin(b) * r; line(g, q([[x - e, y - f], [x + e, y + f]]), w, 1.6 * z); } }; for (const s of [-1, 1]) { box(g, X(c + (s > 0 ? 0.17 : -0.46)), Y(4.5), u * 0.29, u * 0.72 * ice, 3, w); for (const [x, y] of [[0.3, 4.7], [0.32, 5.02], [0.62, 5.2], [0.8, 4.75], [0.1, 5.28]]) F(c + s * x, y, 0.2 * ice); } }
   
    // the spark, or the leak through the frost
    const fl = Math.floor(p * 150); if (lit && Math.cos(a) > 0.55) for (const s of [-1, 1]) { const m = [0, 1, 2, 3].map((k) => [X(c + s * (0.19 + 0.077 * k)), Y(4.86 + (k % 3 ? (((fl * 5 + k * 3) % 5) - 2) * 0.06 : 0))]); line(g, m, C.fuel, 6 * z); line(g, m, "#FFF", 2.4 * z); }
    if (p > 0.465 && p < 0.6) for (const s of [-1, 1]) line(g, q([[c, 3.3], [c + s * 0.12, 4.6], [c + s * 0.36, 4.98], [c + s * 0.68, 4.9], [c + s * 0.7, 3.2]]), C.accent, 2.6 * z, { dash: [6, 5], off: -p * 1500 });
    g.restore(); T.keep([X(c - 1.1), Y(0.2), u * 2.2, u * 5.2]); const r1 = X(c + 1.05);
    if (p < 0.13) { T(PLUG, r1, Y(1.2), { at: "r", d: 6, w: 700 }); T(GAP, X(c + 0.36), Y(5.05), { at: "b", d: u * 0.6, lead: true }); }
    if (p > 0.22 && p < 0.33) T(VAP, X(5.1), Y(5.4), { at: "b", d: u * 0.2, c: C.ctrl, w: 700 }); if (p > 0.38 && p < 0.455) T(FROST, X(c), Y(5.4), { at: "b", d: u * 0.35, lead: true, c: C.ctrl, w: 700 }); if (p > 0.475 && p < 0.61) T(LEAK, r1, Y(1.2), { at: "r", d: 6, c: C.accent, w: 700 });
    const no = p > 0.46 && p < 0.6; if (lit || no) label(g, env.t(no ? NOSP : p > 0.86 ? RUN : FIRE), X(8.1), Y(2.35), { s: T.fs, w: 700, c: no ? C.accent : C.hyd, mw: u * 4.4 });
    // ---- the airplane's nose in the open, the heater and its hose
    g.save(); g.beginPath(); g.rect(...B); g.clip(); g.fillStyle = mix(C.bg, C.ctrl, 0.1); g.fillRect(...B); const gy = B[1] + B[3] - (wide ? 0.1 : 0.12) * B[3], ln = wide ? B[2] * 1.75 : B[3] * 2.3, ax = B[0] + (wide ? B[2] * 0.44 : W * 0.27) + ln * 0.27, ay = gy - ln * 0.155; land(g, B[0], gy, B[2], B[1] + B[3] - gy, C); g.fillStyle = mix(C.bg, C.ink, 0.75); g.fillRect(B[0], gy, B[2], 3 * z);
    side(g, ax, ay, ln, 0, C, { prop: CR(p), hi: { cowl_upper: mc } }); const [sx, sy] = sideAt("spinner", ax, ay, ln), [ex, ey] = [sx + ln * 0.055, sy - ln * 0.012], hose = seg(p, 0.6, 0.64) * (1 - seg(p, 0.785, 0.82));
    fade(g, hose, () => { const hx = B[0] + 26 * z, P = curve([[hx + 14 * z, gy - 16 * z], [lerp(hx, sx, 0.62), gy - 14 * z], [sx - ln * 0.035, sy + ln * 0.05], [ex, ey]], 8); box(g, hx - 17 * z, gy - 29 * z, 32 * z, 26 * z, 4, mix(C.panel, C.accent, 0.35), C.accent, 1.6); line(g, P, mix(C.panel, C.accent, 0.4), 8 * z); const w = path(P); for (let i = 0; i < 7; i++) { const e = w.at((p * 7 + i / 7) % 1); disc(g, e.x, e.y, 2 * z, C.accent); } });
    g.restore(); if (hose > 0.6) T(WARM, B[0] + 26 * z, gy - 32 * z, { at: wide ? "t" : "tT", d: 6, c: C.accent, w: 700 });
    // ---- the metal's temperature with the freezing mark, and the battery
    const mx = wide ? B[0] + B[2] * 0.3 : W * 0.715, my = B[1] + 26 * z, mh = wide ? H * 0.26 : B[3] * 0.44, bx = wide ? B[0] + B[2] * 0.72 : W * 0.885, th = 11 * z; if (!wide) box(g, W * 0.585, B[1] + 2, W * 0.408, mh + 46 * z, 8, C.panel); box(g, mx - th / 2, my, th, mh, th / 2, C.bg, C.muted, 1.5); g.fillStyle = mc; g.fillRect(mx - th / 2 + 2, my + mh * (1 - hot), th - 4, mh * hot); disc(g, mx, my + mh + 3 * z, 9 * z, mc, C.muted, 1.5);
    const zy = my + mh * 0.58; line(g, [[mx - 12 * z, zy], [mx + 12 * z, zy]], C.ink, 1.6); label(g, env.fact("temp.water_freeze_c"), mx - 15 * z, zy, { s: 12, c: C.ink, a: "right", w: 600 }); label(g, env.t(TEMP), mx, B[1] + 13 * z, { s: 12, w: 600, c: mc, mw: wide ? B[2] * 0.5 : W * 0.27 });
    const v = BAT(p), cw = 30 * z; cell(g, bx - cw / 2, my + mh * 0.16, cw, mh * 0.84, v, C); label(g, env.t(BATT), bx, B[1] + 13 * z, { s: 12, w: 600, c: no ? C.accent : C.ink, mw: wide ? B[2] * 0.4 : W * 0.2 });
  },
};
