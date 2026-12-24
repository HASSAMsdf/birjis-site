// P022: the switch does not turn a magneto on, it shuts one off by joining it to ground. Above, the real engine and its propeller; below, the two magnetos, their ground leads and the switch.
// R grounds the left one and the revolutions drop a little; L grounds the right one. With the left lead broken there is no drop. The mixture stops the engine
// (the switch could not: the left magneto is still live), and with the switch OFF a hand on the propeller can start it.
import { cl, seg, lerp, alpha, mix, split, z1, tags, dial, disc, line, bolt, hand, label, box, arrow, plunger, fade, D2R } from "../draw.js";
const S = { OFF: -80, R: -40, L: 0, BOTH: 40, START: 80 };
const key = (p) => [[0.2, "R"], [0.36, "BOTH"], [0.42, "L"], [0.56, "BOTH"], [0.64, "R"], [0.855, "OFF"]].reduce((a, [t, k]) => lerp(a, S[k], seg(p, t, t + 0.03)), S.BOTH);
// the turns of the propeller (clockwise from the seat), at rest, a push by hand, then on its own
const turns = (p) => 20.22 * Math.min(p, 0.8) / 0.8 + 1 * seg(p, 0.79, 0.86) + 0.24 * seg(p, 0.9, 0.935) + 60 * Math.max(0, p - 0.94);
export default {
  id: "mag_ground", kind: "model", dur: 22, three: "aircraft",
  labels: { "المغناطيس الأيسر": "Left magneto", "المغناطيس الأيمن": "Right magneto", "الدورات": "RPM", "السلك الأرضي": "Ground lead", "سلك مقطوع": "Broken lead", "هبوط صغير": "Small drop", "لا هبوط": "No drop", "المغناطيسان": "Magnetos", "تحريك باليد": "Moved by hand", "قد يشتغل": "It may start", "الخليط": "Mixture" },
  facts: [],
  rect: (W, H) => split(W, H, W / H > 1.35 ? 0.42 : 0.46)[0],
  view(p, C) { const live = p < 0.84 || p > 0.935; return { anim: { propeller: -turns(p) }, only: ["magnetos", "ignition_harness", "spark_plug", "crankcase", "cylinder_assembly", "propeller", "spinner", "rocker_box_cover", "accessory_housing"], glow: { crankcase: C.muted, accessory_housing: C.muted, magnetos: C.accent, ...(live ? { spark_plug: C.accent } : {}) }, cam: { fit: ["crankcase", "cylinder_assembly", "magnetos", "spinner"], dir: [-0.75, 0.62, 0.9], k: 1.14, fov: 28 } }; },
  over(g, W, H, p, C, env) {
    const wide = W / H > 1.35, [A, B] = split(W, H, wide ? 0.42 : 0.46), z = z1(W, H), T = tags(g, W, H, C, env), a = key(p), cut = seg(p, 0.58, 0.62), run = p < 0.85 ? 1 : p > 0.945 ? 0.5 : 0, near = (k) => cl(1 - Math.abs(a - S[k]) / 14, 0, 1), gL = near("R") + near("OFF"), gR = near("L") + near("OFF"), liveL = 1 - gL * (1 - cut), liveR = 1 - gR;
    line(g, wide ? [[B[0], 10], [B[0], H - 10]] : [[10, B[1]], [W - 10, B[1]]], C.line, 1);
    const m = env.at("magnetos"); if (m && p < 0.18) T("المغناطيسان", ...m, { at: "bl", d: 22 * z, c: C.accent, lead: true }); const pr = env.at("propeller");
    if (p > 0.88 && pr) { const u = (-33 + 86 * seg(p, 0.9, 0.935)) * D2R, m0 = env.at("magnetos"), r = 0.32 * Math.hypot(pr[0] - m0[0], pr[1] - m0[1]), hx = pr[0] + 0.64 * Math.sin(u) * r, hy = pr[1] - (0.88 * Math.cos(u) - 0.36 * Math.sin(u)) * r; if (p < 0.94) { hand(g, hx, hy, 24 * z, C); T("تحريك باليد", hx, hy, { at: "lr", d: 18 * z, c: C.accent }); } else { const q = [], r2 = Math.min(A[2], A[3]) * 0.3; for (let i = 0; i <= 10; i++) { const w = lerp(-2.7, -0.35, i / 10); q.push([pr[0] + Math.cos(w) * r2 * 0.7, pr[1] + Math.sin(w) * r2]); } line(g, q, C.power, 3 * z); arrow(g, ...q[8], ...q[10], C.power, 3 * z, 13 * z); T("قد يشتغل", ...q[1], { at: "lbt", d: 6, c: C.power }); } }
    // two magnetos, their sparks, and the way of each to ground through the switch
    const X = (x) => B[0] + B[2] * x, Y = (y) => B[1] + B[3] * y, R = Math.min(B[2] * 0.1, B[3] * 0.15), sx = X(0.5), sy = Y(0.41), sr = Math.min(B[2] * 0.13, B[3] * 0.2), gy = Y(0.84);
    for (const [s, x, live, gr, n] of [[-1, 0.13, liveL, gL, "المغناطيس الأيسر"], [1, 0.87, liveR, gR, "المغناطيس الأيمن"]]) {
      const mx = X(x), my = Y(0.4), on = live > 0.5 && run > 0, dead = live <= 0.5; for (const q of [-1, 1]) { line(g, [[mx + q * R * 0.5, my - R], [mx + q * R * 0.5, my - R * 1.55]], C.muted, 2); if (on) bolt(g, mx + q * R * 0.5, my - R * 2.35, R * 0.8, C.accent); }
      disc(g, mx, my, R, C.panel, dead ? C.muted : C.accent, 2.4); const u = turns(p) * 5; g.save(); g.translate(mx, my); g.rotate(u); for (const q of [-1, 1]) box(g, q < 0 ? -R * 0.7 : 0, -R * 0.24, R * 0.7, R * 0.48, 2, q < 0 ? (dead ? C.muted : C.accent) : C.struct); g.restore();
      // the lead: from the magneto down, to the switch's contact, to ground; it is closed when the switch asks for ground
      const cx = lerp(mx, sx, 0.5), c = gr > 0.5 && !(s < 0 && cut > 0.5) ? C.hyd : C.muted, broke = s < 0 && cut > 0.02; const w1 = [[mx, my + R], [mx, gy - 18 * z], [cx + 13 * z * s, gy - 18 * z]]; line(g, w1, c, 2.6 * z);
      const e = [cx - 13 * z * s, gy - 18 * z], h = w1[2], an = lerp(-0.62, 0, cl(gr, 0, 1)), Lh = Math.abs(e[0] - h[0]); line(g, [h, [h[0] + -s * Math.cos(an) * Lh, h[1] + Math.sin(an) * Lh]], gr > 0.5 ? C.ink : C.muted, 3.4 * z); line(g, [[(h[0] + e[0]) / 2, gy - 20 * z - 5 * z * (1 - cl(gr, 0, 1))], [(h[0] + e[0]) / 2, sy + sr * 1.05], [sx, sy + sr * 1.05]], alpha(C.muted, 0.7), 1.2, { dash: [3, 4] }); disc(g, ...h, 3 * z, C.ink); disc(g, ...e, 3 * z, C.ink); line(g, [e, [e[0], gy]], c, 2.6 * z); for (let i = 0; i < 3; i++) line(g, [[e[0] - (11 - i * 4) * z, gy + i * 4 * z], [e[0] + (11 - i * 4) * z, gy + i * 4 * z]], c === C.hyd ? C.hyd : C.ink, 2);
      if (broke) { const by = lerp(my + R, gy - 18 * z, 0.5); g.fillStyle = C.bg; g.fillRect(mx - 5 * z, by - 7 * z * cut, 10 * z, 14 * z * cut); for (const q of [-1, 1]) line(g, [[mx, by + q * 7 * z * cut], [mx + 5 * z, by + q * 3 * z * cut]], C.power, 2.6 * z); if (cut > 0.6) T("سلك مقطوع", mx, by, { at: "r", d: 9 * z, c: C.power }); }
      T.keep([mx - R, my - R * 2.4, 2 * R, R * 3.4]); if (p < 0.18 && s > 0) T("السلك الأرضي", mx, gy - 18 * z, { at: "b", d: 5, c: C.muted }); T(n, mx, my - R * 2.4, { at: "t", d: 1, c: dead ? C.muted : C.ink, mw: B[2] * 0.36 });
    }
    // the engine is stopped by the mixture, not by the switch
    if (p > 0.77) fade(g, seg(p, 0.77, 0.79), () => { plunger(g, sx + 9 * z, gy - 11 * z, 8 * z, 0.75 * seg(p, 0.795, 0.82), C, C.power); T("الخليط", sx, gy - 11 * z, { at: "b", d: 10 * z, c: p < 0.86 ? C.accent : C.ink }); });
    // the switch
    disc(g, sx, sy, sr, mix(C.panel, C.struct, 0.3), C.ink, 1.6); g.save(); g.translate(sx, sy); g.rotate(a * D2R); box(g, -sr * 0.13, -sr * 0.8, sr * 0.26, sr * 1.3, 3, C.ink); g.restore(); for (const k in S) { const q = (S[k] - 90) * D2R, on = near(k) > 0.5; const w = Math.cos(q); label(g, k, sx + w * sr * (Math.abs(w) > 0.8 ? 1.16 : 1.36), sy + Math.sin(q) * sr * 1.3, { s: 11.5 * z, a: w > 0.8 ? "left" : w < -0.8 ? "right" : "center", w: 700, mono: true, c: on ? C.accent : C.muted }); }
    // the revolutions
    const v = p < 0.8 ? 0.66 - 0.11 * (1 - liveL * liveR) : 0.66 * (1 - seg(p, 0.81, 0.86)) + 0.3 * seg(p, 0.94, 0.98), r = 27 * z, dx = A[0] + r + 8, dy = A[1] + r + 8; dial(g, dx, dy, r, v, C, {}); T.keep([dx - r, dy - r, 2 * r, 2 * r]); T("الدورات", dx, dy + r, { at: "b", d: 2 }); if (p > 0.22 && p < 0.36 || p > 0.44 && p < 0.56) T("هبوط صغير", dx + r, dy, { at: "r", d: 5, c: C.hyd }); if (p > 0.66 && p < 0.8) T("لا هبوط", dx + r, dy, { at: "r", d: 5, c: C.power });
  },
};
