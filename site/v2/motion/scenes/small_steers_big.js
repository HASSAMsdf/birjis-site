// E273: an NPN transistor cut open (thin base between two N layers, GEN Figure 12-220) in series with a resistor and an LED drawn to its true build (AF Figure 11-42). Streams are conventional current.
// No base current: nothing flows. A thin base stream closes the barrier at the emitter and the wide one runs and lights the LED; half the one, half the other. LED reversed: dark. No resistor: the current leaps and the LED dies.
import { seg, lerp, alpha, mix, z1, tags, line, poly, disc, box, cross, label, path, fade, at, D2R } from "../draw.js";
const knob = (p) => seg(p, 0.17, 0.23) - 0.55 * seg(p, 0.38, 0.44) + 0.55 * seg(p, 0.54, 0.58), rev = (p) => seg(p, 0.59, 0.65) - seg(p, 0.76, 0.8), bare = (p) => seg(p, 0.81, 0.85), dead = (p) => seg(p, 0.93, 0.94);
const big = (p) => { const r = rev(p); return knob(p) * (r > 0.02 ? 0 : 1) * (1 - dead(p)) * (1 + 0.75 * seg(p, 0.85, 0.92)); };
export default {
  id: "small_steers_big", kind: "flow", dur: 24,
  labels: { "المقاومة": "Resistor", "المجمّع": "Collector", "القاعدة": "Base", "الباعث": "Emitter", "تيار صغير": "Small current", "معكوس": "Reversed", "بلا مقاومة": "No resistor", "تلف": "Destroyed" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), I = big(p), B = knob(p), xs = W * 0.62, sw = 58 * z, yl = H * 0.37, y0 = H * 0.46, yb = H * 0.655, y3 = H * 0.87, bt = 13 * z, xb = 36 * z, ym = H - 13 * z, r = rev(p), cu = "#C27A3E", red = I > 1.1, cI = red ? C.power : C.accent;
    let k = 0, kb = 0; for (let i = 0; i < 100; i++) { const q = p * (i + 0.5) / 100; k += Math.min(1, big(q) * 3) * p / 100; kb += Math.min(1, knob(q) * 3) * p / 100; }
    const flow = (pts, w, c, s, gap = 18, o) => { if (w < 0.3) return; g.lineJoin = "round"; line(g, pts, c, w * z, o); const q = path(pts), n = Math.max(1, Math.round(q.len / (gap * z))); for (let j = 0; j < n; j++) { const e = q.at((j / n + s * 1100 * z / q.len) % 1); disc(g, e.x, e.y, Math.min(w * 0.3, 2.6) * z, C.bg); } };
    // the wires: battery, resistor, LED, transistor, back
    const x1 = xs - 13 * z, main = [[xb, H * 0.7], [xb, yl], [x1, yl]], base = [[xb, yb], [xs - sw, yb]], back = [[xs, y3], [xs, ym], [xb, ym], [xb, H * 0.9]];
    for (const q of [main, back, [[xs + 13 * z, yl - 6 * z], [xs + 13 * z, yl], [xs + 13 * z, y0 - 8 * z]]]) line(g, q, mix(C.bg, C.struct, 0.8), 11 * z); line(g, base, mix(C.bg, C.struct, 0.8), 6 * z);
    flow(main, 8 * I, cI, k); I > 0.03 ? flow(back, 8 * I + 1.4 * B, cI, k) : flow(back, 2.6 * B, C.sys, kb, 11); flow([[xs + 13 * z, yl - 6 * z], [xs + 13 * z, y0 - 6 * z]], 8 * I, cI, k); flow([[xb, yb], [xs - sw, yb]], 2.6 * B, C.sys, kb, 11);
    // battery
    box(g, xb - 21 * z, H * 0.7, 42 * z, H * 0.2, 5, mix(C.panel, C.struct, 0.35), C.ink, 1.6); box(g, xb - 9 * z, H * 0.7 - 6 * z, 18 * z, 7 * z, 2, cu, C.ink, 1); label(g, "+", xb, H * 0.745, { s: 17 * Math.max(1, z), w: 700, c: C.ink }); label(g, "−", xb, H * 0.86, { s: 17 * Math.max(1, z), w: 700, c: C.ink });
    // the resistor: bands on its body; later a plain wire in its place
    const rx = lerp(xb, x1, 0.44), b = bare(p); fade(g, 1 - b, () => { box(g, rx - 33 * z, yl - 7 * z, 66 * z, 14 * z, 0, C.bg); line(g, [[rx - 34 * z, yl], [rx + 34 * z, yl]], C.struct, 4 * z); box(g, rx - 25 * z, yl - 11 * z, 50 * z, 22 * z, 9 * z, "#C9A676", "#7C5F38", 1.5); ["#8A5A2B", "#111111", C.power, "#C79B2B"].forEach((c, i) => { g.fillStyle = c; g.fillRect(rx + (-17 + i * 9 + (i > 2 ? 3 : 0)) * z, yl - 10.4 * z, 4.6 * z, 20.8 * z); }); });
    // the knob in the base's wire
    const nx = lerp(xb, xs - sw, 0.5), R = 15 * z; disc(g, nx, yb, R + 4 * z, C.bg, C.muted, 1.2); disc(g, nx, yb, R, mix(C.panel, C.ink, 0.25), C.ink, 1.5); at(nx, yb, lerp(-130, 130, B) * D2R, () => { g.fillStyle = B > 0.03 ? C.sys : C.muted; g.fillRect(-2 * z, -R, 4 * z, R * 0.75); }, g);
    // the transistor: collector N, base P, emitter N; the empty barrier at the emitter
    const gp = lerp(13, 2, Math.min(1, B * 2.2)) * z, yB = yb - bt / 2, yE = yb + bt / 2 + gp, n1 = alpha(C.ctrl, 0.42); box(g, xs - sw - 5 * z, y0 - 8 * z, 2 * sw + 10 * z, y3 - y0 + 12 * z, 7, mix(C.bg, C.panel, 0.9), C.muted, 1.4);
    box(g, xs - sw, y0, 2 * sw, yB - 3 * z - y0, 3, n1, C.ctrl, 1.3); box(g, xs - sw, yB, 2 * sw, bt, 2, alpha(C.hyd, 0.55), C.hyd, 1.3); box(g, xs - sw, yE, 2 * sw, y3 - yE, 3, n1, C.ctrl, 1.3); if (gp > 5 * z) line(g, [[xs - sw + 4 * z, yb + bt / 2 + gp / 2], [xs + sw - 4 * z, yb + bt / 2 + gp / 2]], C.muted, 1.4, { dash: [4, 4] });
    flow([[xs + 13 * z, y0], [xs + 13 * z, y3]], 19 * I, cI, k, 18, { cap: "butt" }); for (const y of [y0 - 5 * z, y3]) box(g, xs - sw * 0.7, y, sw * 1.4, 4 * z, 1, C.struct); flow([[xs - sw, yb], [xs - 26 * z, yb], [xs - 14 * z, yE + 14 * z], [xs - 14 * z, y3]], 3.4 * B, C.sys, kb, 11, { cap: "butt" });
    for (const [t, y] of [["N", (y0 + yB) / 2], ["N", (yE + y3) / 2]]) label(g, t, xs - sw + 13 * z, y, { s: 15 * Math.max(z, 0.9), w: 700, mono: true, c: C.ctrl }); label(g, "P", xs + sw - 9 * z, yb, { s: 12 * Math.max(z, 0.95), w: 700, mono: true, c: C.ink });
    // the LED: two legs, the cup with the chip on the cathode's, a hair of wire from the anode's post, the clear case with its flat side
    const f = Math.cos(r * Math.PI), glow = Math.min(1, I) * (1 - dead(p)), L = red ? C.power : C.accent, dy = yl - 6 * z, X = (u) => xs + u * f * z, Y = (v) => dy - v * z; if (glow > 0.02) { const q = g.createRadialGradient(xs, Y(66), 4, xs, Y(66), (62 + 26 * Math.max(0, I - 1)) * z); q.addColorStop(0, alpha(L, 0.75 * glow)); q.addColorStop(1, alpha(L, 0)); g.fillStyle = q; g.fillRect(xs - 95 * z, Y(66) - 95 * z, 190 * z, 190 * z); }
    line(g, [[X(-13), Y(-4)], [X(-13), Y(58)]], C.struct, 5 * z, { cap: "butt" }); line(g, [[X(13), Y(-4)], [X(13), Y(50)]], C.struct, 5 * z, { cap: "butt" }); poly(g, [[X(22), Y(62)], [X(17), Y(52)], [X(6), Y(52)], [X(0), Y(62)]], mix(C.panel, C.ink, 0.55), C.ink, 1.2); box(g, X(11) - 5 * z, Y(59), 10 * z, 5 * z, 1, glow > 0.05 ? "#FFFFFF" : "#4A3B20", L, 1);
    g.beginPath(); g.moveTo(X(-13), Y(58)); if (dead(p) < 0.5) g.quadraticCurveTo(X(-2), Y(78), X(11), Y(59)); else g.lineTo(X(-9), Y(66)); g.strokeStyle = cu; g.lineWidth = 1.7 * Math.max(1, z); g.stroke();
    g.beginPath(); g.moveTo(xs - 27 * z, Y(32)); g.lineTo(xs - 27 * z, Y(72)); g.arc(xs, Y(72), 27 * z, Math.PI, 0); g.lineTo(xs + 27 * z, Y(32)); g.closePath(); g.fillStyle = alpha(dead(p) ? C.muted : L, 0.16 + 0.2 * glow); g.fill(); g.strokeStyle = dead(p) ? C.muted : L; g.lineWidth = 1.7; g.stroke(); poly(g, [[X(-33), Y(32)], [X(27), Y(32)], [X(27), Y(24)], [X(-33), Y(24)]], alpha(dead(p) ? C.muted : L, 0.45), dead(p) ? C.muted : L, 1.4);
    label(g, "+", X(-24), Y(10), { s: 15 * Math.max(1, z), w: 700, c: C.ink }); label(g, "−", X(24), Y(10), { s: 15 * Math.max(1, z), w: 700, c: C.ink });
    if (dead(p)) for (let i = 0; i < 3; i++) { const u = (p * 9 + i / 3) % 1; disc(g, xs + (i - 1) * 7 * z + Math.sin(u * 6 + i) * 5 * z, Y(76 + 22 * u), (4 + 6 * u) * z, alpha(C.muted, 0.4 * (1 - u))); }
    for (const q of [[xs - 35 * z, Y(100), 70 * z, 108 * z], [xs - sw - 5 * z, y0 - 8 * z, 2 * sw + 10 * z, y3 - y0 + 12 * z], [nx - R, yb - R, 2 * R, 2 * R], [rx - 27 * z, yl - 12 * z, 54 * z, 24 * z], [xb - 21 * z, H * 0.68, 42 * z, H * 0.22]]) T.keep(q);
    if (b > 0.5) T(dead(p) ? "تلف" : "بلا مقاومة", dead(p) ? xs - 35 * z : rx, dead(p) ? Y(64) : yl - 8 * z, { at: dead(p) ? "l" : "t", d: 6, c: C.power }); else T("المقاومة", rx, yl - 11 * z, { at: "t", d: 6 }); if (r > 0.5) { T("معكوس", xs - 35 * z, Y(64), { at: "l", d: 6, c: C.power }); }
    if (p < 0.37) { const x = xs + sw + 5 * z; T("المجمّع", x, (y0 + yB) / 2, { at: "r", d: 4, c: C.ctrl, mw: W - x - 6 }); T("القاعدة", x, yb, { at: "r", d: 4, c: C.hyd, mw: W - x - 6 }); T("الباعث", x, (yE + y3) / 2, { at: "r", d: 4, c: C.ctrl, mw: W - x - 6 }); }
    if (B > 0.3 && p < 0.58) T("تيار صغير", nx, yb + R + 4 * z, { at: "b", d: 5, c: C.sys }); if (dead(p) > 0.5) cross(g, xs + 40 * z, Y(88), 11 * z, C);
  },
};
