// E139: one circuit (the parallel example of GEN p. 12-85: three equal loads) and one meter whose leads move. V: across a load, almost no current in the meter. A: in a gap of the branch, all of its current goes through the meter.
// A across the source: a short. Ω with the source off: the meter is the source; in place its current also goes through the neighbours, freed at one end it reads the load alone.
import { cl, seg, lerp, alpha, mix, z1, tags, line, disc, box, label, bolt, cross, pipe, D2R } from "../draw.js";
const S = [0, 0.2, 0.42, 0.62, 0.82], M = 0.055, ph = (p, i) => seg(p, S[i], S[i] + M);
export default {
  id: "meter_positions", kind: "diagram", dur: 24,
  labels: { "على جانبي الحمل": "Across the load", "داخل الفرع": "Inside the branch", "قصر": "Short circuit", "المصدر مفصول": "Source removed", "يلف من الجيران": "Around through the others", "طرف مفصول": "One end freed" },
  facts: ["ex.par_v", "ex.par_i", "ex.par_rt", "ex.par_r"],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), cu = "#B8652A", red = "#D9483B", k = p * 1500 * z, i = S.filter((s) => p >= s).length - 1, go = i === 0 || ph(p, i) >= 1;
    const yt = H * 0.17, yb = H * 0.74, x0 = W * 0.115, X = [0.29, 0.42, 0.55].map((u) => W * u), x3 = X[2], ly = yb - 62 * z, lh = 44 * z, ya = H * 0.29, yc = H * 0.4, mx = W * 0.83, mw = Math.min(104 * z, W * 0.29), mt = H * 0.13, mh = H * 0.56;
    const gap = i === 1 || i === 4 ? 1 : 0, dead = seg(p, S[3], S[3] + 0.03), live = i < 2 || (i === 2 && !go), bad = i === 2 && go, wire = (q) => line(g, q, mix(C.panel, cu, 0.7), 3.4 * z);
    const run = (q, c, o = {}) => pipe(g, q, C, c, 1, k * (o.f || 1), { w: 3.6 * z, gap: 17 * z, bare: true, r: 2.7 * z, ...o });
    // the circuit
    const pb = yt + 62 * z, qb = yb - 42 * z; wire([[x0, dead ? yt + 26 * z : yt], [x0, yt], [x3, yt]].slice(dead ? 1 : 0)); wire([[x0, qb], [x0, yb], [x3, yb]]);
    if (dead) { wire([[x0, pb - 6 * z], [x0, lerp(yt, yt + 40 * z, dead)]]); wire([[x0, yt], [x0, yt + 9 * z]]); } else wire([[x0, yt], [x0, pb]]);
    X.forEach((x, j) => { if (j < 2 || !gap) wire([[x, yt], [x, ly]]); else { wire([[x, yt], [x, ya]]); wire([[x, yc], [x, ly]]); } wire([[x, ly + lh], [x, yb]]); });
    const loop = (x) => [[x0, pb], [x0, yt], [x, yt], [x, ly], [x, ly + lh], [x, yb], [x0, yb], [x0, qb]];
    if (live) { run(loop(X[0]), C.accent); run(loop(X[1]), C.accent); if (!(i === 1 && !go)) i === 1 ? (run([[x0, pb], [x0, yt], [x3, yt], [x3, ya]], C.accent), run([[x3, yc], [x3, ly], [x3, yb], [x0, yb], [x0, qb]], C.accent)) : run(loop(x3), C.accent); }
    X.forEach((x, j) => { const on = live && (j < 2 || i !== 1 || go) ? 1 : 0, me = j === 2; if (on) disc(g, x, ly + lh / 2, 25 * z, alpha(C.accent, 0.2)); box(g, x - 11 * z, ly, 22 * z, lh, 5, on ? mix(C.panel, C.accent, 0.75) : C.panel, me ? C.ink : C.muted, me ? 2.4 : 1.5); for (let n = 1; n < 5; n++) line(g, [[x - 6 * z, ly + n * lh / 5 + 2 * z], [x + 6 * z, ly + n * lh / 5 - 2 * z]], on ? C.bg : C.muted, 1.5); T.keep([x - 12 * z, ly, 24 * z, lh]); });
    box(g, x0 - 6 * z, pb - 6 * z, 12 * z, 8 * z, 2, C.muted); box(g, x0 - 16 * z, pb, 32 * z, qb - pb, 5, bad ? mix(C.panel, C.power, 0.6) : mix(C.panel, C.hyd, i > 2 ? 0.12 : 0.5), C.ink, 1.6); label(g, "+", x0, pb + 14 * z, { s: 17 * z, w: 700, c: C.ink }); label(g, "−", x0, qb - 13 * z, { s: 17 * z, w: 700, c: C.ink }); T.keep([x0 - 17 * z, pb - 8 * z, 34 * z, qb - pb + 8 * z]);
    // the leads: [x of the riser, y, x of the tip] for each step
    const R = [[x3 + 26 * z, H * 0.36, x3], [x3 + 26 * z, ya, x3], [x0 - 27 * z, pb - 3 * z, x0], [x3 + 26 * z, H * 0.36, x3], [x3 + 26 * z, yc + 3 * z, x3]], B = [[x3 + 15 * z, yb - 9 * z, x3], [x3 + 14 * z, yc, x3], [x0 - 21 * z, qb + 4 * z, x0], [x3 + 15 * z, yb - 9 * z, x3], [x3 + 15 * z, yb - 9 * z, x3]];
    const mv = (A) => { const a = A[Math.max(0, i - 1)], b = A[i], u = i ? ph(p, i) : 1; return [0, 1, 2].map((n) => lerp(a[n], b[n], u)); }, jr = mx + mw * 0.24, jb = mx - mw * 0.24, jy = mt + mh, r = mv(R), b = mv(B), y1 = H * 0.875, y2 = H * 0.82;
    const LR = [[jr, jy], [jr, y1], [r[0], y1], [r[0], r[1]], [r[2], r[1]]], LB = [[jb, jy], [jb, y2], [b[0], y2], [b[0], b[1]], [b[2], b[1]]];
    line(g, LB, C.bg, 7 * z); line(g, LB, mix(C.struct, C.bg, 0.25), 4 * z); line(g, LR, C.bg, 7 * z); line(g, LR, red, 4 * z); for (const [q, c] of [[r, red], [b, C.struct]]) disc(g, q[2], q[1], 4.6 * z, c, C.ink, 1.4);
    const back = (q) => [...q].reverse(), O = { bare: true, w: 4 * z, r: 2.6 * z }; if (i === 1 && go) { run(back(LR), C.accent, O); run(LB, C.accent, O); } if (bad) { const o = { ...O, w: 5 * z, r: 4.4 * z, gap: 14 * z, f: 2.4 }; run(back(LR), C.power, o); run(LB, C.power, o); for (const q of [r, b]) bolt(g, q[2] + 15 * z, q[1] - 16 * z, 24 * z, C.power); }
    if (i > 2 && go) { run(LR, C.sys, O); run(back(LB), C.sys, O); run([[x3, i === 3 ? H * 0.36 : yc + 3 * z], [x3, yb - 9 * z]], C.sys); if (i === 3) for (const x of X.slice(0, 2)) run([[x3, H * 0.36], [x3, yt], [x, yt], [x, yb], [x3, yb], [x3, yb - 9 * z]], C.sys); }
    // the meter
    const dx = mx - mw / 2; box(g, dx, mt, mw, mh, 12 * z, mix(C.panel, C.caution, 0.16), bad ? C.power : C.muted, 2); const sh = mh * 0.25; box(g, dx + 8 * z, mt + 9 * z, mw - 16 * z, sh, 4, "#0B0F12", C.muted, 1.2);
    const say = i === 0 ? (p > 0.04 ? "ex.par_v" : "") : go ? ["", "ex.par_i", "", "ex.par_rt", "ex.par_r"][i] : ""; if (say) label(g, env.fact(say), mx, mt + 9 * z + sh / 2, { s: Math.min(21 * z, sh * 0.7), mono: true, w: 700, c: i === 3 ? C.caution : C.hyd, mw: mw - 24 * z }); if (bad) cross(g, mx, mt + 9 * z + sh / 2, 11 * z, C);
    const kx = mx, ky = mt + mh * 0.66, kr = Math.min(mw * 0.25, mh * 0.2), an = [-52, 0, 0, 52, 52], a = lerp(an[Math.max(0, i - 1)], an[i], i ? ph(p, i) : 1) * D2R; disc(g, kx, ky, kr, mix(C.panel, C.bg, 0.4), C.ink, 1.6); line(g, [[kx - Math.sin(a) * kr * 0.6, ky + Math.cos(a) * kr * 0.6], [kx + Math.sin(a) * kr * 0.8, ky - Math.cos(a) * kr * 0.8]], C.ink, 5 * z);
    ["V", "A", "Ω"].forEach((t, j) => { const q = (j - 1) * 52 * D2R, on = [0, 1, 1, 2, 2][i] === j; label(g, t, kx + Math.sin(q) * kr * 1.55, ky - Math.cos(q) * kr * 1.45, { s: on ? 16 * z : 13 * z, w: 700, mono: true, c: on ? (bad ? C.power : C.accent) : C.muted }); });
    disc(g, jr, jy - 7 * z, 4.5 * z, red, C.ink, 1.2); disc(g, jb, jy - 7 * z, 4.5 * z, C.struct, C.ink, 1.2); T.keep([dx, mt, mw, mh]);
    const mid = (X[0] + X[1]) / 2 + 6 * z; if (i === 0) T("على جانبي الحمل", mid, yt, { at: "t", d: 6, c: C.accent }); if (i === 1 && go) T("داخل الفرع", mid, yt, { at: "t", d: 6, c: C.accent }); if (bad) T("قصر", mid, yt, { at: "t", d: 6, c: C.power }); if (i === 3 && go) { T("يلف من الجيران", mid, yt, { at: "t", d: 6, c: C.caution }); T("المصدر مفصول", x0 - 4, yb + 6, { at: "b", d: 6, c: C.muted }); } if (i === 4 && go) T("طرف مفصول", mid, yt, { at: "t", d: 6, c: C.accent });
  },
};
