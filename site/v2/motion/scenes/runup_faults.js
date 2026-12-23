// E071: the engine seen from above during the magneto check. Each magneto fires one plug in every cylinder. On one magneto alone the RPM drops a little; a fouled plug leaves one cylinder cold
// and the drop is large and rough; a broken ground lead leaves the magneto that should be off firing: no drop at all, and the propeller may fire.
import { seg, lerp, alpha, mix, split, fit, z1, tags, line, disc, box, bar, dial, arrow, cross, label, at, fade, D2R, PI2 } from "../draw.js";
export default {
  id: "runup_faults", kind: "diagram", dur: 24,
  labels: { "المغناطيس الأيسر": "Left magneto", "المغناطيس الأيمن": "Right magneto", "هبوط طبيعي": "Normal drop", "شمعة متسخة": "Fouled plug", "حرارة عادمها تهبط": "Its EGT drops", "سلك أرضي مقطوع": "Broken ground lead", "لا هبوط": "No drop", "الدورات": "RPM", "لا تلمسها": "Do not touch", "حرارة العادم": "EGT" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, [A, B] = split(W, H, wide ? 0.6 : 0.64), z = z1(W, H), T = tags(g, W, H, C, env), F = fit(A, 112, 78, 6), { s } = F, P = (x, y) => F.P(x + 56, y), Q = (a) => a.map((v) => P(...v)), LC = C.sys, RC = C.ctrl;
    // the switch: 0 both, 1 right alone, 2 left alone. R at .2 (healthy), L at .45 (a fouled plug), R again at .76 (the left magneto's ground lead is broken)
    const r1 = seg(p, 0.2, 0.24) - seg(p, 0.41, 0.44), l1 = seg(p, 0.46, 0.5) - seg(p, 0.7, 0.73), r2 = seg(p, 0.77, 0.81), foul = p > 0.44 && p < 0.745, brk = p > 0.745, lOff = r1 > 0.5, rOff = l1 > 0.5, lGnd = r2 > 0.5, lFire = !lOff, rFire = !rOff;
    const wob = foul && rOff ? Math.sin(p * 420) * 0.012 + Math.sin(p * 257) * 0.009 : 0, rpm = 0.62 - 0.05 * r1 - 0.17 * l1 + wob, shake = wob * 60 * z, G = mix(C.panel, C.struct, 0.55);
    g.save(); g.translate(shake, 0);
    // propeller, crankcase and the four cylinders
    g.fillStyle = alpha(C.ink, 0.1); g.beginPath(); g.ellipse(...P(0, 4.5), 36 * s, 2.6 * s, 0, 0, PI2); g.fill(); for (let i = 0; i < 2; i++) { const w = Math.cos(p * 148 + i * Math.PI) * 35; line(g, Q([[0, 4.5], [w, 4.5]]), brk ? C.power : C.ink, 2.2 * s); } box(g, ...P(-3, 1.5), 6 * s, 8 * s, 2 * s, G, C.ink, 1.2); box(g, ...P(-9, 9), 18 * s, 45 * s, 3 * s, G, C.muted, 1.4);
    const cyl = [[-1, 13], [1, 16], [-1, 33], [1, 36]], dead = (i) => foul && i === 0 && rOff;   /* the front left one has the fouled plug, on the left magneto */
    cyl.forEach(([d, y], i) => { const x0 = d < 0 ? -31 : 9, cold = dead(i); box(g, ...P(x0, y), 22 * s, 14 * s, 1.5 * s, mix(C.panel, cold ? C.ctrl : C.accent, cold ? 0.12 : 0.26 + 0.1 * Math.sin(p * 300 + i * 1.7)), C.muted, 1.4); for (let j = 1; j < 7; j++) line(g, Q([[x0 + j * 3.1, y - 0.8], [x0 + j * 3.1, y + 14.8]]), alpha(C.muted, 0.5), 1.1);
      // its exhaust temperature
      const bx = d < 0 ? -55 : 49; bar(g, ...P(bx, y), 6 * s, 14 * s, cold ? lerp(0.62, 0.16, l1) : 0.62, C, { up: true, c: cold ? C.accent : C.hyd }); });
    // the leads: each magneto to one plug of every cylinder
    const lead = (mx, bus, col, dy, c, live) => { line(g, Q([[mx, 64], [mx, bus]]), alpha(c, live ? 0.95 : 0.22), 1.7 * z); for (const d of [-1, 1]) { line(g, Q([[mx, bus], [d * col, bus], [d * col, 13 + (d > 0 ? 3 : 0) + dy]]), alpha(c, live ? 0.95 : 0.22), 1.7 * z); }
      cyl.forEach(([d, y], i) => { const bad = foul && i === 0 && mx < 0; line(g, Q([[d * col, y + dy], [d * 34, y + dy]]), alpha(c, live ? 0.95 : 0.22), 1.7 * z); line(g, Q([[d * 34.6, y + dy], [d * 31, y + dy]]), bad ? C.accent : live ? C.ink : C.muted, 2.6 * z); const f = live && !bad ? 0.75 + 0.25 * Math.sin(p * 500 + i * 2.1) : 0; if (f) disc(g, ...P(d * 29.4, y + dy), (1 + 0.8 * f) * s, C.accent); if (bad) disc(g, ...P(d * 30.4, y + dy), 1.9 * s, mix(C.struct, C.bg, 0.45), C.accent, 1.8); }); };
    lead(-6, 57, 39, 4, LC, lFire); lead(6, 60, 43, 10, RC, rFire); g.restore();
    // the two magnetos and their ground leads: the switch grounds the magneto that is not selected
    for (const [x, c, fire, gnd, cut] of [[-6, LC, lFire, lOff || lGnd, brk], [6, RC, rFire, rOff, false]]) { const d = Math.sign(x); disc(g, ...P(x, 67), 4.4 * s, mix(C.panel, c, fire ? 0.6 : 0.1), fire ? c : C.muted, 2); const X = x + d * 11.5, col = gnd && !cut ? C.ink : alpha(C.muted, 0.5); line(g, Q([[x + d * 4.4, 67], [x + d * (gnd && !cut ? 11.5 : 7.6), 67]]), col, 2 * z); if (cut) { line(g, Q([[X - d * 0.6, 67], [X, 67]]), C.accent, 2 * z); disc(g, ...P(x + d * 7.6, 67), 1 * s, C.accent); } else if (!gnd) line(g, Q([[x + d * 7.6, 67], [x + d * 11, 64.6]]), col, 2 * z); for (let i = 0; i < 3; i++) line(g, Q([[X - 3 + i, 68.6 + i * 1.5], [X + 3 - i, 68.6 + i * 1.5]]), cut ? C.accent : col, 1.8 * z); line(g, Q([[X, 67], [X, 68.6]]), cut ? C.accent : col, 2 * z); }
    // RPM and the switch
    const tall = B[3] > B[2] * 1.15, r = Math.min(B[2] * (tall ? 0.34 : 0.21), B[3] * (tall ? 0.21 : 0.36)), d1 = tall ? [B[0] + B[2] / 2, B[3] * 0.27] : [B[0] + B[2] * 0.24, B[1] + B[3] * (wide ? 0.5 : 0.43)], d2 = tall ? [B[0] + B[2] / 2, B[3] * 0.76] : [B[0] + B[2] * 0.74, d1[1] + r * 0.12];
    dial(g, ...d1, r, rpm, C, { c: rOff ? C.accent : C.ink, name: env.t("الدورات") }); const aa = (135 + 270 * 0.62) * D2R; line(g, [[d1[0] + Math.cos(aa) * r * 1.02, d1[1] + Math.sin(aa) * r * 1.02], [d1[0] + Math.cos(aa) * r * 1.16, d1[1] + Math.sin(aa) * r * 1.16]], C.hyd, 3.4);
    if (rpm < 0.61) { g.beginPath(); g.arc(...d1, r * 1.09, (135 + 270 * rpm) * D2R, aa); g.strokeStyle = rOff ? C.accent : C.hyd; g.lineWidth = 3 * z; g.stroke(); }   // how far the needle fell
    const ang = { OFF: -80, R: -40, L: 0, BOTH: 40 }, sw = 40 - 80 * (r1 + r2) - 40 * l1, q = r * 0.62; disc(g, ...d2, q, mix(C.panel, C.struct, 0.3), C.muted, 2); at(...d2, sw * D2R, () => { box(g, -q * 0.17, -q * 0.86, q * 0.34, q * 1.5, q * 0.12, C.struct, C.ink, 1.3); line(g, [[0, -q * 0.8], [0, -q * 0.3]], C.accent, 3); }, g);
    for (const n in ang) { const a = ang[n] * D2R, on = Math.abs(ang[n] - sw) < 14; label(g, n, d2[0] + Math.sin(a) * q * 1.42 + (n === "BOTH" ? 7 * z : n === "OFF" ? -5 * z : 0), d2[1] - Math.cos(a) * q * 1.34, { s: Math.max(11, 12 * z), w: 700, mono: true, c: on ? C.accent : C.muted }); }
    // names
    T.keep([d1[0] - r, d1[1] - r, 2 * r, 2 * r]); T.keep([...P(-23, 61), 46 * s, 13 * s]); T("المغناطيس الأيسر", ...P(-21, 71), { at: "l", d: 3, c: lFire ? LC : C.muted, mw: 34 * s }); T("المغناطيس الأيمن", ...P(21, 71), { at: "r", d: 3, c: rFire ? RC : C.muted, mw: 34 * s });
    const say = (t, c) => T(t, d1[0], d1[1] + r, { at: "b", d: 2, c }); if (r1 > 0.7) say("هبوط طبيعي", C.hyd);
    if (p < 0.19) T("حرارة العادم", ...P(-52, 13), { at: "t", d: 4, c: C.muted });
    if (l1 > 0.7) { T("شمعة متسخة", ...P(-33, 17), { at: "tT", d: 9 * z, c: C.accent, lead: true }); T("حرارة عادمها تهبط", ...P(-52, 27), { at: "b", d: 5, c: C.accent, mw: 40 * s }); }
    if (brk) { T("سلك أرضي مقطوع", ...P(-14, 71.6), { at: "b", d: 5 * z, c: C.accent }); if (r2 > 0.7) { say("لا هبوط", C.power); cross(g, ...P(31, 4.5), 4 * s, C); T("لا تلمسها", ...P(31, 8), { at: "br", d: 7, c: C.power }); } }
  },
};
