// E086: the oil filter and its mount cut in half. The old gasket stays on the mount, the new filter goes on over it, the oil pressure pushes the doubled seal out and the engine empties.
import { seg, lerp, alpha, mix, split, fit, z1, tags, line, poly, disc, box, arrow, dial, tank, tick, cross, at, fade } from "../draw.js";
export default {
  id: "double_gasket", kind: "explode", dur: 20,
  labels: { "قاعدة المرشح": "Filter mount", "الحلقة القديمة": "Old gasket", "حلقة جديدة": "New gasket", "حلقتان": "Two gaskets", "حلقة واحدة": "One gasket", "المرشح القديم": "Old filter", "المرشح الجديد": "New filter", "ضغط الزيت": "Oil pressure", "زيت المحرك": "Engine oil", "أطفئ المحرك": "Shut down" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.62), wide = B[0] > 0, z = z1(W, H), T = tags(g, W, H, C, env), F = fit(A, 330, 214, 6), s = F.s, P = F.P, oil = mix(C.accent, C.struct, 0.35), steel = mix(C.panel, C.struct, 0.55), k = p * 900;
    const ok = p > 0.865, old = p < 0.228, away = old ? 0.14 * seg(p, 0.04, 0.15) + 0.9 * seg(p, 0.196, 0.226) : ok ? 0 : 1 - seg(p, 0.23, 0.37), dx = old || ok ? 0 : 9, X = 78 + dx + away * 262, run = seg(p, 0.45, 0.5), burst = ok ? 0 : seg(p, 0.54, 0.6), press = ok ? seg(p, 0.89, 0.93) : run * (1 - seg(p, 0.7, 0.82)), lvl = ok ? 0.85 : lerp(0.85, 0.07, seg(p, 0.58, 0.82)), mid = 104;
    const R = (x, y, w, h, r, f, e, l) => box(g, ...P(x, y), w * s, h * s, r * s, f, e, l);
    // the mount: the oil comes out through its ring of holes and goes back into the engine through the hollow stud
    R(4, 14, 74, 180, 3, steel, C.muted); for (const y of [66, 134]) R(18, y, 61, 12, 0, C.bg); R(4, mid - 7, 76, 14, 0, C.bg);
    const w = ok ? 1 : 1 - seg(p, 0.835, 0.86), flow = press > 0.05;
    fade(g, w, () => { g.beginPath(); g.rect(...A); g.clip();
      const f = old ? mix(C.panel, C.struct, 0.38) : mix(C.panel, C.ctrl, 0.35), e = old ? C.muted : C.ctrl;
      R(X + 9, 26, 206, 156, 14, f, e, 2); R(X + 17, 34, 190, 140, 9, C.bg); if (press > 0.02 && away < 0.02) { g.fillStyle = alpha(oil, 0.5 * press); const q = P(X + 17, 34); g.fillRect(q[0], q[1], 190 * s, 140 * s); }
      // the folded element round its middle tube, and the base plate with the gasket in its groove
      for (const [y0, y1] of [[44, 88], [120, 164]]) { const q = []; for (let i = 0; i <= 26; i++) q.push(P(X + 34 + i * 6.1, i % 2 ? y0 : y1)); line(g, q, old ? C.muted : alpha(C.ink, ok ? 0.45 : 1), 1.8 * s); } for (const y of [92, 116]) line(g, [P(X + 30, y), P(X + 196, y)], C.muted, 1.8 * s, { dash: [5 * s, 4 * s] });
      R(X + 9, 26, 9, 34, 2, f, e, 1.6); R(X + 9, 148, 9, 34, 2, f, e, 1.6); R(X + 9, 82, 9, 13, 0, f, e, 1.4); R(X + 9, 113, 9, 13, 0, f, e, 1.4);
      for (let i = 0; i < 6; i++) { const u = (i / 6 + away * 2.2) % 1; line(g, [P(X + 222 - 7, 32 + u * 144), P(X + 222 - 11, 32 + u * 144 + 10)], alpha(e, 0.8), 2 * s); }
      if (!old) for (const y of [36, 158]) R(X, y, 9, 16, 3, mix(C.bg, C.ink, 0.55), C.ink, 1.3);
    });
    // the stud
    R(70, mid - 13, 44, 6, 1, C.struct, C.ink, 1); R(70, mid + 7, 44, 6, 1, C.struct, C.ink, 1);
    // the old gasket: left behind, then pushed out by the pressure
    if (!ok && p < 0.862) fade(g, w, () => { for (const d of [-1, 1]) { const q = P(82.5, mid + d * (61 + 26 * burst)); at(...q, d * burst * 0.7, () => box(g, -4.5 * s, -8 * s, 9 * s, 16 * s, 3 * s, mix(C.panel, C.accent, 0.85), C.accent, 1.4), g); } });
    // the oil: out into the can, through the element, back through the stud
    if (flow && away < 0.02) { const x = X + 17; for (const d of [-1, 1]) { arrow(g, ...P(24, mid + d * 33), ...P(70, mid + d * 33), oil, 3.4 * s, 9 * s); if (ok || !burst) for (const u of [0.3, 0.7]) arrow(g, ...P(x + 190 * u, mid + d * 66), ...P(x + 190 * u, mid + d * 20), alpha(C.ink, 0.75), 2.2 * s, 7 * s); } arrow(g, ...P(66, mid), ...P(14, mid), oil, 3.4 * s, 9 * s); }
    if (burst > 0.05 && lvl > 0.08 && p < 0.83) for (const d of [-1, 1]) for (let i = 0; i < 22; i++) { const u = (i / 22 + p * 14) % 1, v = ((i * 37) % 22) / 22 - 0.5, q = P(83 + v * 74 * u + 4, mid + d * (56 + 52 * u)); if (q[1] < A[1] + A[3] + 40 * z && q[1] > 2) disc(g, q[0], q[1], (4.4 - 1.8 * u) * s, alpha(oil, (1 - 0.5 * u) * burst)); }
    // what the engine has left, and what the pilot sees
    const r = Math.min(B[2] * (wide ? 0.3 : 0.19), B[3] * (wide ? 0.2 : 0.37)), D = wide ? [B[0] + B[2] / 2, B[1] + B[3] * 0.27] : [B[0] + B[2] * 0.26, B[1] + B[3] * 0.44], S = wide ? [B[0] + B[2] * 0.2, B[1] + B[3] * 0.6, B[2] * 0.6, B[3] * 0.24] : [B[0] + B[2] * 0.54, B[1] + B[3] * 0.24, B[2] * 0.4, B[3] * 0.42];
    dial(g, ...D, r, press * 0.6 * (0.96 + 0.04 * Math.cos(k)), C, { arcs: [[0, 0.17, C.power], [0.43, 0.78, C.hyd]], red: 1, c: press < 0.3 && p > 0.7 && !ok ? C.power : C.ink }); tank(g, ...S, lvl, C, oil, { edge: lvl < 0.2 ? C.power : C.muted });
    T.keep([D[0] - r, D[1] - r, 2 * r, 2 * r]); T.keep(S); T("ضغط الزيت", D[0], D[1] + r, { at: "b", d: 4, c: C.muted }); T("زيت المحرك", S[0] + S[2] / 2, S[1] + S[3], { at: "b", d: 5, c: C.muted });
    if (p < 0.2) { T("المرشح القديم", ...P(X + 112, mid), { at: "c" }); T("الحلقة القديمة", ...P(92, mid + 72), { at: "b", d: 14 * s, c: C.accent }); T("قاعدة المرشح", ...P(41, 172), { at: "c", bg: null, mw: 66 * s }); }
    else if (p < 0.44) { if (away < 0.4) T("المرشح الجديد", ...P(X + 112, mid), { at: "c", c: C.ctrl }); T(away < 0.1 ? "حلقتان" : "الحلقة القديمة", ...P(away < 0.1 ? 92 : 84, mid + 72), { at: "br", d: 9 * s, c: C.accent }); }
    else if (p < 0.68) { if (burst > 0.4) T("الحلقة القديمة", ...P(90, mid + 88), { at: "r", d: 32 * s, c: C.accent }); }
    else if (!ok) { if (p > 0.76 && p < 0.845) T("أطفئ المحرك", ...P(195, mid), { at: "c", c: C.power, w: 700 }); }
    else if (p > 0.89) { T("حلقة واحدة", ...P(84, mid + 72), { at: "br", d: 9 * s, c: C.hyd }); tick(g, ...P(195, mid), 15 * s, C); }
  },
};
