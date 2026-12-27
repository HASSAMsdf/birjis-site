// P202: the same small swerve to the left, twice two airplanes side by side, seen from above and rolling up the runway. The mass (the CG) wants to go straight on, the tires that carry the weight hold back.
// When the tires that hold are behind the CG the airplane comes straight by itself; when they are ahead of it (a tailwheel, or the weight on the nosewheel) the tail comes round. Distances are drawn larger.
import { lerp, seg, segLin, alpha, mix, z1, tags, fade, top, topAt, line, arrow, disc, box, at, D2R, PI2 } from "../draw.js";
const kf = (p, k) => { let i = 0; while (i < k.length - 2 && p > k[i + 1][0]) i++; return lerp(k[i][1], k[i + 1][1], seg(p, k[i][0], k[i + 1][0])); };
const M = [[-13, 0], [13, 0]], NOSE = [0, -20], CG = [0, -7.5];                    // in hundredths of the length, from the main wheels of a 172S
const CASE = [
  { t: "عجلة في الأمام", w: [...M, NOSE], grip: [0, 0], ok: 1, yaw: [[0.06, 0], [0.13, 17], [0.2, 15], [0.34, 0], [0.5, 0]] },
  { t: "عجلة في الذيل", w: [[-13, -16], [13, -16], [0, 58]], grip: [0, -16], ok: 0, yaw: [[0.06, 0], [0.13, 17], [0.22, 34], [0.36, 98], [0.44, 122], [0.5, 124]] },
  { t: "الوزن على الأنف", w: [...M, NOSE], grip: NOSE, ok: 0, yaw: [[0.55, 0], [0.62, 17], [0.7, 32], [0.84, 92], [0.93, 118], [1, 120]] },
  { t: "سحب ودفة يمين", w: [...M, NOSE], grip: [0, 0], ok: 1, fix: 1, yaw: [[0.55, 0], [0.62, 17], [0.68, 18], [0.86, 0], [1, 0]] }];
const DIST = (a) => 900 * (1 - (1 - a) ** 2.2), off = (c, a, p0) => { let x = 0; for (let i = 0; i < 12; i++) { const q = a * (i + 0.5) / 12; x += Math.sin(Math.min(70, kf(p0 + q * 0.5, c.yaw)) * D2R) * (1 - q) * a / 12; } return x; };
export default {
  id: "ground_loop_cg", kind: "flight", dur: 24,
  labels: { "عجلة في الأمام": "Nosewheel type", "عجلة في الذيل": "Tailwheel type", "الوزن على الأنف": "Weight on the nose", "سحب ودفة يمين": "Pull, right rudder", "مركز الثقل": "CG", "القصور الذاتي": "Inertia", "الاحتكاك": "Friction", "طرف الجناح": "Wingtip" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), two = p >= 0.5, p0 = two ? 0.5 : 0, a = Math.min(1, (p - p0) / 0.5), cw = W / 2, len = Math.min(cw * 0.66, H * 0.44), u = len / 100;
    g.fillStyle = mix(C.panel, C.struct, 0.4); g.fillRect(0, 0, W, H);
    for (const k of [0, 1]) {
      const c = CASE[k + (two ? 2 : 0)], cx = cw * (k + 0.5), cy = H * 0.5, col = c.ok ? C.hyd : C.power;
      g.save(); g.beginPath(); g.rect(cw * k, 0, cw, H); g.clip();
      for (let i = -1; i < 9; i++) { g.fillStyle = alpha(C.ink, 0.45); g.fillRect(cx - 2 * z, ((i * 62 + DIST(a)) % (62 * 9)) * z - 60 * z, 4 * z, 30 * z); }
      const pose = (q) => { const h = -kf(p0 + q * 0.5, c.yaw), s = Math.sin(h * D2R), o = Math.cos(h * D2R), X = cx - off(c, q, p0) * cw * 0.8, Y = cy + (DIST(a) - DIST(q)) * z, R = ([x, y]) => [X + ((x - CG[0]) * o - (y - CG[1]) * s) * u, Y + ((x - CG[0]) * s + (y - CG[1]) * o) * u]; return { h, R }; };
      // the marks of the three tires, wide and red where a tire is dragged sideways
      const n = 34, P = Array.from({ length: n + 1 }, (_, i) => pose(a * i / n)); c.w.forEach((w) => { for (let i = 0; i < n; i++) { const A = P[i].R(w), B = P[i + 1].R(w); if (A[1] > H + 260) continue; const d = Math.abs(P[i].h) > 24; line(g, [A, B], d ? alpha(C.power, 0.55) : alpha(C.bg, 0.75), (d ? 4.4 : 3) * z, { cap: "butt" }); } });
      const { h, R } = P[n], o = R([0, 0]), bent = c.fix ? seg(p, 0.64, 0.69) - seg(p, 0.86, 0.93) : 0;
      fade(g, 0.8, () => top(g, ...o, len, h, C, { hi: c.fix && p > 0.64 ? { elevator: C.hyd } : {} })); if (c.fix && bent > 0.02) { const r = topAt("rudder", ...o, len, h), d = (h + 90 - 28 * bent) * D2R; line(g, [r, [r[0] + Math.cos(d) * 15 * z, r[1] + Math.sin(d) * 15 * z]], C.hyd, 4 * z); }
      const held = c.w.map((w) => (c.grip === NOSE ? w === NOSE : w[0] !== 0)); c.w.forEach((w, i) => at(...R(w), h * D2R, () => box(g, -3.6 * z, -8 * z, 7.2 * z, 16 * z, 3, held[i] ? C.sys : mix(C.bg, C.struct, 0.3), C.ink, 1.4), g));
      const G = R(CG), F = R(c.grip), on = seg(p, p0 + 0.03, p0 + 0.08) * (1 - 0.75 * segLin(a, 0.8, 1)); fade(g, on, () => { arrow(g, ...G, G[0], G[1] - 58 * z, C.accent, 3.6 * z, 11 * z); arrow(g, F[0], F[1], F[0], F[1] + 46 * z, C.sys, 3.6 * z, 11 * z); });
      disc(g, ...G, 7.5 * z, C.ink, C.bg, 1.4); g.fillStyle = C.bg; for (const q of [0, 2]) { g.beginPath(); g.moveTo(...G); g.arc(...G, 6.4 * z, q * PI2 / 4, (q + 1) * PI2 / 4); g.closePath(); g.fill(); }
      const q = topAt("wingtip", ...o, len, h, 1), hit = !c.ok && a > 0.72; if (hit) disc(g, ...q, 8 * z, null, C.power, 2.4);
      g.restore();
      T(c.t, cx, 17 * z, { at: "c", c: a > 0.42 || c.fix ? col : C.ink, mw: cw - 10 });
      if (hit) T("طرف الجناح", q[0] + 14 * z, q[1] - 8 * z, { at: "r", d: 4, c: C.power });
      if (!two && k === 0 && a < 0.8 && on > 0.5) { T("القصور الذاتي", G[0] + 7 * z, G[1] - 52 * z, { at: "r", d: 6, c: C.accent }); T("الاحتكاك", F[0] + 6 * z, F[1] + 38 * z, { at: "r", d: 6, c: C.sys }); }
    }
    line(g, [[cw, 0], [cw, H]], C.ink, 2.4 * z);
  },
};
