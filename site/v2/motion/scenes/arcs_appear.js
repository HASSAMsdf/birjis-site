// P127: the airspeed indicator is built up in front of the student. First the bare face with the capsule that swells inside it; then each colour is painted while the needle and the aircraft do what the colour stands
// for: flaps down and slow, cruise, fast in smooth air, the red line. In the end the air gets rough and a mark that no one can paint moves with the weight: the manoeuvring speed.
import { seg, lerp, alpha, mix, split, z1, tags, side, sky, land, run, hills, line, arrow, disc, poly, box, fade, label, ground, D2R } from "../draw.js";
const MAX = 185, ANG = (v) => (-90 + v / MAX * 322) * D2R;
export default {
  id: "arcs_appear", kind: "flight", dur: 28,
  labels: { "كبسولة": "Capsule", "ضغط بيتو": "Pitot pressure", "الضغط الساكن": "Static pressure", "القوس الأبيض": "White arc", "القوس الأخضر": "Green arc", "القوس الأصفر": "Yellow arc", "الخط الأحمر": "Red line", "هواء أملس فقط": "Smooth air only", "سرعة المناورة": "Maneuvering speed", "الوزن": "Weight", "هواء مضطرب": "Rough air", "عقدة": "KNOTS" },
  facts: ["speed.arc_white", "speed.arc_green", "speed.arc_yellow", "speed.redline", "speed.va_2550", "speed.va_1900"],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.6), z = z1(W, H), T = tags(g, W, H, C, env), n = (k) => (env.fact("speed." + k).match(/\d+/g) || [0, 0]).map(Number), [w0, w1] = n("arc_white"), [g0, g1] = n("arc_green"), y1 = n("arc_yellow")[1], va = n("va_2550")[0], vb = n("va_1900")[0], S = (a, b) => seg(p, a, b), lt = S(0.93, 0.985), m = lerp(va, vb, lt);
    const v = lerp(lerp(lerp(lerp(lerp(lerp(0, 58, S(0.15, 0.24)), 70, S(0.3, 0.37)), 112, S(0.46, 0.54)), 143 + 11 * S(0.74, 0.8), S(0.6, 0.67)), va - 2, S(0.86, 0.91)), vb - 2, lt);
    // the dial
    const R = Math.min(A[2], A[3]) / 2 - 7, x = A[0] + A[2] / 2, y = A[1] + A[3] / 2 + 1, q = (a, k) => [x + Math.cos(ANG(a)) * R * k, y + Math.sin(ANG(a)) * R * k], arc = (a, b, k, w, c) => { if (b <= a) return; g.beginPath(); g.arc(x, y, R * k, ANG(a), ANG(b)); g.strokeStyle = c; g.lineWidth = w * R; g.stroke(); };
    disc(g, x, y, R, mix(C.panel, C.bg, 0.55), C.muted, 2.4); arc(g0, lerp(g0, g1, S(0.45, 0.53)), 0.93, 0.075, C.hyd); arc(w0, lerp(w0, w1, S(0.3, 0.38)), 0.84, 0.05, C.ink); arc(g1, lerp(g1, y1, S(0.6, 0.67)), 0.93, 0.075, C.accent); fade(g, S(0.73, 0.76), () => line(g, [q(y1, 0.76), q(y1, 1)], C.power, 5 * z));
    for (let k = 0; k < MAX; k += 10) line(g, [q(k, k % 20 ? 0.9 : 0.86), q(k, 0.97)], C.ink, 1.3); for (let k = 0; k < MAX; k += 40) label(g, String(k), ...q(k, 0.67), { s: Math.max(11, R * 0.13), mono: true, c: C.ink });
    // the capsule inside: pitot pressure in it, static pressure round it
    const cp = 1 - S(0.3, 0.33); fade(g, cp, () => { const h = R * (0.05 + 0.2 * (v / 58) ** 2), l = R * 0.36, e = [...Array(33)].map((_, i) => { const a = i / 16 * Math.PI; return [x + Math.cos(a) * l * (1 - 0.06 * (i % 2)), y + Math.sin(a) * h]; });
      line(g, [[x - R * 1.02, y + R * 0.3], [x - R * 0.7, y + R * 0.3], [x - l, y]], C.sys, 5 * z); poly(g, e, alpha(C.sys, 0.35), C.sys, 2.4); for (let i = 0; i < 9; i++) { const u = (i / 9 + p * 9 * (v > 1 ? 1 : 0)) % 1, X = lerp(x - R, x - l, u); disc(g, X, u < 0.45 ? y + R * 0.3 : lerp(y + R * 0.3, y, (u - 0.45) / 0.55), 1.8 * z, C.ink); }
      for (let i = 0; i < 16; i++) { const a = i * 2.4 + p * 2, k = 0.42 + 0.1 * (i % 3); disc(g, x + Math.cos(a) * R * k, y + Math.sin(a) * R * k * 0.95, 1.8 * z, C.muted); }
      if (p < 0.29) { T("كبسولة", x, y + Math.max(h, R * 0.17), { at: "b", d: 4, c: C.sys }); T("ضغط بيتو", x - R * 0.82, y + R * 0.3, { at: "b", d: 6, c: C.sys }); T("الضغط الساكن", x - R * 0.46, y - R * 0.41, { at: "t", d: 0, c: C.muted }); } });
    if (p > 0.33 && R > 80) label(g, env.t("عقدة"), x, y - R * 0.36, { s: Math.max(11, R * 0.1), c: C.muted });
    fade(g, S(0.87, 0.9), () => { const a = q(m, 1.03), b = q(m, 0.66); line(g, [a, b], C.ctrl, 4 * z, { dash: [5, 3] }); disc(g, ...b, 4.4 * z, C.ctrl); });
    line(g, [q(v, -0.16), q(v, 0.8)], C.bg, 7 * z); line(g, [q(v, -0.16), q(v, 0.8)], C.ink, 4 * z); disc(g, x, y, R * 0.075, C.ink);
    // the aircraft in the state the colour stands for
    const [bx, by, bw, bh] = B, gy = by + bh * 0.86, L = Math.min(bw * 0.62, bh * 1.25), air = S(0.3, 0.36), ru = S(0.86, 0.89), fl = S(0.3, 0.34) - S(0.45, 0.5), cx = bx + bw * 0.5 - L * 0.13, cy = lerp(gy - ground(L), by + bh * 0.62, air) + ru * Math.sin(p * 520) * 3 * z, dist = p < 0.3 ? 900 * S(0.15, 0.3) ** 2 : 900 + (p - 0.3) * 5200;
    g.save(); g.beginPath(); g.rect(...B); g.clip(); sky(g, ...B, C); hills(g, bx - (dist * 0.05) % 60, gy + air * bh * 0.1, bw + 90, bh * 0.22, C); land(g, bx, gy + air * bh * 0.1, bw, bh, C); if (air < 1) run(g, bx - 30 + (dist * z) % 30, gy + air * bh * 0.6, bw + 60, C, 7 * z);
    if (v > 5) for (let i = 0; i < 9; i++) { const X = bx + ((i * 97 + dist * z) % (bw + 60)) - 30, Y = by + bh * (0.08 + 0.09 * i), w = v * 0.28 * z; if (ru < 0.5) line(g, [[X, Y], [X + w, Y]], alpha(C.sys, 0.55), 1.6); else line(g, [0, 1, 2, 3, 4].map((k) => [X + k * w / 3, Y + Math.sin(k * 1.9 + i + p * 60) * 5 * z]), alpha(C.accent, 0.8), 1.8); }
    side(g, cx, cy, L, p > 0.3 && p < 0.45 ? -2.5 : 0, C, { prop: v > 1 || p > 0.1, turn: { wing_flaps: 30 * fl }, hi: fl > 0.05 ? { wing_flaps: C.accent } : {} }); g.restore(); line(g, B[0] ? [[bx, 0], [bx, H]] : [[0, by], [W, by]], C.line, 1.4);
    const say = (t, k, c) => { const X = bx + bw / 2, Y = by + 15 * z; T(env.t(t) + "  " + env.fact("speed." + k), X, Y, { at: "c", raw: true, c, s: Math.min(16, 14 * Math.max(1, z)) }); };
    if (p > 0.33 && p < 0.45) say("القوس الأبيض", "arc_white", C.ink); else if (p > 0.47 && p < 0.6) say("القوس الأخضر", "arc_green", C.hyd); else if (p > 0.62 && p < 0.73) { say("القوس الأصفر", "arc_yellow", C.accent); T("هواء أملس فقط", bx + bw / 2, by + bh - 4, { at: "t", d: 0, c: C.accent }); } else if (p > 0.75 && p < 0.86) say("الخط الأحمر", "redline", C.power);
    else if (p > 0.89) { say("سرعة المناورة", lt < 0.5 ? "va_2550" : "va_1900", C.ctrl); const w = bw * 0.34, X = bx + bw / 2 - w / 2 + 22, Y = by + bh - 17 * z; box(g, X, Y, w, 11 * z, 3, C.panel, C.muted, 1.2); g.fillStyle = C.accent; g.fillRect(X + 2, Y + 2, (w - 4) * lerp(1, 0.745, lt), 11 * z - 4); T("الوزن", X, Y + 5.5 * z, { at: "l", d: 7, c: C.accent }); }
  },
};
