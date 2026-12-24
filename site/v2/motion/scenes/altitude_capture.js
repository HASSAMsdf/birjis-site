// P034: what the mode bar says and what the aircraft does. Engaged with no mode chosen, the autopilot holds the nose, not the altitude: less power and the aircraft sinks. A selected altitude above and VS: it climbs, VS green,
// ALTS white and waiting; the throttle nobody moved lets the speed fall until the pilot pushes it; close to the line ALTS turns green, then ALT, and the aircraft levels by itself (order of the modes: AFCS section of the reference guide).
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, side, sky, hills, line, arrow, disc, box, bar, plunger, hand, label, cloud } from "../draw.js";
// a steady rate with soft ends: 0 at a, 1 at b, r long each end
const trap = (p, a, b, r) => { const t = cl(p, a, b), S = b - a - r; return (t < a + r ? (t - a) ** 2 / (2 * r) : t < b - r ? t - a - r / 2 : S - (b - t) ** 2 / (2 * r)) / S; };
const Y = (p) => 0.5 + 0.11 * trap(p, 0.07, 0.29, 0.05) - 0.5 * trap(p, 0.27, 0.8, 0.07), thr = (p) => 0.72 - 0.26 * seg(p, 0.055, 0.085) + 0.5 * seg(p, 0.555, 0.6) - 0.24 * seg(p, 0.86, 0.9);
const spd = (p) => 0.66 - 0.05 * seg(p, 0.08, 0.2) - 0.42 * seg(p, 0.3, 0.535) + 0.4 * seg(p, 0.57, 0.67) + 0.07 * seg(p, 0.78, 0.88), pit = (p) => 3 + 7 * seg(p, 0.27, 0.33) + 6 * seg(p, 0.36, 0.53) - 7 * seg(p, 0.57, 0.66) - 6 * seg(p, 0.73, 0.8);
export default {
  id: "altitude_capture", kind: "flight", dur: 24,
  labels: { "الارتفاع المختار": "Selected altitude", "نشط": "Active", "مسلّح": "Armed", "السرعة": "Airspeed", "الخانق": "Throttle", "ظننته ثابتاً": "You thought it held", "وضع المقدمة ثابت": "Nose attitude held", "تنقص": "Falling" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), s1 = H * 0.75, X = (u) => W * lerp(0.81, 0.17, u), V = (u) => 40 * z + (s1 - 62 * z) * (Y(u) * 1.45 - 0.02), sel = p > 0.215, wh = "#F4F6F8", bh = 32 * z;
    sky(g, 0, 0, W, s1, C); hills(g, 0, s1, W, H * 0.09, C); for (const [a, b, c] of [[0.2, 0.56, 0.16], [0.62, 0.2, 0.13]]) cloud(g, W * (a + p * 0.12), s1 * b, W * c, C, { c: mix(C.bg, C.ink, 0.2) });
    // the altitude chosen, the altitude believed, the path flown
    const yS = V(0.95); if (sel) { line(g, [[0, yS], [W, yS]], alpha(C.sys, seg(p, 0.215, 0.24)), 2.6 * z, { dash: [9 * z, 6 * z] }); T("الارتفاع المختار", W * 0.8, yS, { at: "b", d: 7, c: C.sys }); } if (p < 0.24) { line(g, [[X(0), V(0)], [0, V(0)]], alpha(C.ink, 0.5), 1.8, { dash: [4, 6] }); T("ظننته ثابتاً", W * 0.22, V(0), { at: "t", d: 6, c: C.muted }); }
    const w = []; for (let i = 0; i <= 60; i++) w.push([X(p * i / 60), V(p * i / 60)]); line(g, w, C.accent, 3 * z); const x = X(p), y = V(p), len = 106 * z; T.keep([x - len * 0.4, y - len * 0.16, len, len * 0.32]); side(g, x, y, len, pit(p), C, { prop: true });
    // the mode bar as on the display: across on the left, up and down on the right; green works now, white waits
    const vm = p < 0.02 ? "" : p < 0.255 ? "PIT" : p < 0.735 ? "VS" : p < 0.81 ? "ALTS" : "ALT", ar = vm === "PIT" || vm === "VS" ? "ALTS" : "", B = [W * 0.03, 6 * z, W * 0.94, bh], q = (u) => B[0] + B[2] * u, my = B[1] + bh / 2, M = (t, u, c) => t && label(g, t, q(u), my, { s: 15 * z, w: 700, mono: true, c });
    box(g, ...B, 5, "#000000", C.muted, 1.4); T.keep(B); for (const u of [0.32, 0.5]) line(g, [[q(u), B[1] + 5], [q(u), B[1] + bh - 5]], "#5A636C", 1.2); M(vm && "ROL", 0.16, C.hyd); M(vm && "AP", 0.41, C.hyd); M(vm, 0.63, C.hyd); M(ar, 0.86, wh);
    const flash = (a) => (p > a && p < a + 0.05 ? 1 : 0), f = flash(0.255) + flash(0.735) + flash(0.81); if (f) box(g, q(0.53), B[1] + 3, B[2] * 0.2, bh - 6, 4, null, C.hyd, 2); if (p > 0.26 && p < 0.42) { T("نشط", q(0.63), B[1] + bh, { at: "b", d: 3, c: C.hyd }); T("مسلّح", q(0.86), B[1] + bh, { at: "b", d: 3, c: wh }); } else if (p > 0.735) T("نشط", q(0.63), B[1] + bh, { at: "b", d: 3, c: C.hyd }); if (p > 0.09 && p < 0.21) T("وضع المقدمة ثابت", q(0.72), B[1] + bh, { at: "b", d: 3, c: C.hyd });
    // below: the speed, the throttle, the keys
    g.fillStyle = C.bg; g.fillRect(0, s1, W, H - s1); line(g, [[0, s1], [W, s1]], C.line, 1.5); const h = H - s1, r1 = s1 + h * 0.3, r2 = s1 + h * 0.73, bx = W * 0.2, bw = W * 0.31, low = spd(p) < 0.4;
    T("السرعة", W * 0.1, r1, { at: "c", c: low ? C.caution : C.ink, bg: null, mw: W * 0.17 }); bar(g, bx, r1 - 7 * z, bw, 14 * z, spd(p), C, { c: low ? C.caution : C.sys, arcs: [[0, 0.3, C.caution]] }); if (p > 0.4 && p < 0.545) { const e = bx + bw * spd(p); arrow(g, e + 36 * z, r1, e + 10 * z, r1, C.caution, 2.6, 8); }
    const t = thr(p), px = W * 0.4; plunger(g, px, r2, 9 * z, 1.35 - t, C, C.ink); const mv = (p > 0.055 && p < 0.09) || (p > 0.55 && p < 0.605) || (p > 0.86 && p < 0.9); if (mv) hand(g, px - 9 * z * (0.7 + 2.6 * (1.35 - t)), r2, 34 * z, C); T("الخانق", W * 0.1, r2, { at: "c", c: mv || (p > 0.055 && p < 0.21) || (p > 0.42 && p < 0.72) || p > 0.86 ? C.accent : C.muted, bg: null, mw: W * 0.17 });
    const K = [0.61, 0.76, 0.91], ky = s1 + h * 0.52, on = [p < 0.05, p > 0.25 && p < 0.29, p > 0.2 && p < 0.245]; ["AP", "VS"].forEach((n, i) => { box(g, W * K[i] - 21 * z, ky - 15 * z, 42 * z, 30 * z, 6, on[i] ? mix(C.panel, C.accent, 0.5) : mix(C.panel, C.struct, 0.3), on[i] ? C.accent : C.muted, 1.6); label(g, n, W * K[i], ky, { s: 14 * z, w: 700, mono: true, c: wh }); });
    const kx = W * K[2], a = seg(p, 0.2, 0.245) * 3; disc(g, kx, ky, 20 * z, mix(C.panel, C.struct, 0.4), on[2] ? C.accent : C.muted, 1.6); line(g, [[kx + Math.sin(a) * 12 * z, ky - Math.cos(a) * 12 * z], [kx + Math.sin(a) * 19 * z, ky - Math.cos(a) * 19 * z]], C.ink, 2.4); label(g, "ALT", kx, ky, { s: Math.max(11, 11.5 * z), w: 700, mono: true, c: wh }); on.forEach((o, i) => { if (o) hand(g, W * K[i], ky, 40 * z, C); });
  },
};
