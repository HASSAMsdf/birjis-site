// E203: the impulse coupling. On the aircraft first: its place between the engine's drive and the magnet. Then the same seen from the engine's side, turning against the clock as in PP Figures 4-35 and 4-36: at cranking speed
// the tip of a weight stops at a pin of the housing and holds the magnet, the engine goes on turning the cup and winds the spring; the cup's lug frees the weight and the spring snaps the magnet forward: a late, strong
// spark. Running, the weights swing out, no tip meets a pin, and all turn as one piece: the early spark. The angles are the picture's, not this engine's.
import { cl, seg, segLin, lerp, alpha, mix, tags, fade, line, poly, disc, box, arrow, bolt, label, cylinder, split, fit, z1, D2R } from "../draw.js";
const I = "impulse_coupling", M = "magneto_rotor", HOLD = -31, SP = -25, run = (p) => p > 0.65;
const eng = (p) => (run(p) ? lerp(-1105, SP, 1 - (1 - segLin(p, 0.655, 0.9)) ** 1.7) : p < 0.33 ? lerp(-85, HOLD, segLin(p, 0.17, 0.33)) : lerp(HOLD, 0, segLin(p, 0.33, 0.5)) + 14 * seg(p, 0.5, 0.6));   // the engine's turn, 0 = piston at the top
const mag = (p) => (run(p) ? eng(p) : lerp(Math.min(eng(p), HOLD), eng(p), segLin(p, 0.5, 0.525)));
// a weight: its two edges about the shaft [degrees ahead of its pivot, radius], swung about the pivot by q (0 = out, 16 = the tip out at the pin)
const EDGE = [[24, 17.5], [12, 17.6], [0, 18.2], [-20, 18.4], [-45, 18.4], [-70, 18.2], [-78, 17.2], [-78, 14.6], [-60, 13.4], [-40, 12.8], [-20, 12.4], [-5, 12.2], [10, 12.6], [22, 14.4]];
export default {
  id: "impulse_snap", kind: "model", dur: 28, three: "aircraft",
  labels: { "الوصلة الدافعة": "Impulse coupling", "المغناطيس": "Magnet", "الثقل": "Weight", "مسمار الإيقاف": "Stop pin", "الجسم": "Body", "النابض": "Spring", "المحرك": "Engine", "القمة": "Top", "شرارة التشغيل": "Starting spark", "الشرارة العادية": "Normal spark", "دوران المحرك": "The engine's turn", "المغناطيس واقف": "Magnet held", "نفضة": "Snap" },
  facts: [],
  rect: (W, H) => (W / H > 1.35 ? [(W - H) / 2 | 0, 0, H | 0, H] : [0, 0, W, H]),
  view(p, C) { const z = seg(p, 0.03, 0.13); return { only: [I, M], ghost: ["magnetos"], glow: { [I]: C.accent }, cam: { fit: [I, M], dir: [1, 0.35, lerp(-1.1, -0.5, z)], k: lerp(2, 1.3, z), fov: 26, key: "a" } }; },
  over(g, W, H, p, C, env) {
    const T = tags(g, W, H, C, env), z = z1(W, H), flat = seg(p, 0.14, 0.18), A = C.accent, Q = C.sys, B = C.ctrl;
    if (flat < 0.5) fade(g, 1 - 2 * flat, () => { T("الوصلة الدافعة", ...(env.at(I) || [0, 0]), { at: "bl", d: 100 * z, lead: true, c: A }); T("المغناطيس", ...(env.at(M) || [0, 0]), { at: "tr", d: 90 * z, lead: true }); });
    if (flat <= 0) return; g.fillStyle = alpha(C.bg, flat); g.fillRect(0, 0, W, H);
    fade(g, seg(p, 0.16, 0.2), () => {
      const [a, b] = split(W, H, W / H > 1.35 ? 0.67 : 0.68), wide = b[0] > 0, F = fit(a, 80, 49, 5 * z), s = F.s, P = F.P, E = eng(p), m = mag(p), lag = E - m, held = !run(p) && p >= 0.33 && p < 0.5, q = 16 * (run(p) ? 1 - seg(p, 0.66, 0.7) : 1 - seg(p, 0.495, 0.51) + seg(p, 0.55, 0.59)), e = (d, r) => P(24.5 + Math.cos(d * D2R) * r, 24.5 + Math.sin(d * D2R) * r);
      // the housing with its two pins, the cup with its two lugs, turned by the engine
      disc(g, ...P(24.5, 24.5), 24 * s, mix(C.bg, C.panel, 0.9), C.muted); disc(g, ...P(24.5, 24.5), 20.6 * s, mix(C.panel, Q, 0.55), Q); disc(g, ...P(24.5, 24.5), 18.7 * s, C.bg, Q);
      for (const o of [0, 180]) { const l = []; for (const [d, r] of [[0, 18.8], [0, 11.5], [12, 11.5], [12, 18.8]]) l.push(e(159 - E - o + 124 + d, r)); poly(g, l, Q, C.ink, 1.2); }
      // on the magnet's shaft: the plate, the weights on their pivots
      const v = 159 - m; line(g, [e(v, 15.2), e(v + 180, 15.2)], mix(C.panel, C.struct, 0.8), 7 * s);
      for (const o of [0, 180]) { poly(g, EDGE.map(([d, r]) => { const x = r * Math.cos(d * D2R) - 15.2, y = r * Math.sin(d * D2R), c = Math.cos(q * D2R), k = Math.sin(q * D2R), X = 15.2 + x * c + y * k, Y = y * c - x * k; return e(v + o - Math.atan2(Y, X) / D2R, Math.hypot(X, Y)); }), mix(C.panel, B, 0.6), B, 1.6); disc(g, ...e(v + o, 15.2), 1.9 * s, C.panel, C.ink); }
      // the flat spring from the shaft to the cup: wound tighter as the cup runs ahead
      const sp = []; for (let i = 0; i <= 60; i++) sp.push(e(v - 40 - i / 60 * (420 + lag * 3), lerp(7.6, 17, (i / 60) ** (1 + lag / 26)))); line(g, sp, mix(C.muted, A, cl(lag / 25, 0, 1)), (1 + lag / 60) * s);
      disc(g, ...P(24.5, 24.5), 7 * s, C.struct, C.ink); g.save(); g.beginPath(); g.arc(...P(24.5, 24.5), 7 * s, (v - 90) * D2R, (v + 90) * D2R); g.closePath(); g.fillStyle = C.ink; g.fill(); g.restore(); label(g, "N", ...e(v, 3.8), { s: 4 * s, w: 700, mono: true, c: C.bg }); label(g, "S", ...e(v + 180, 3.8), { s: 4 * s, w: 700, mono: true, c: C.ink });
      for (const o of [165.7, -14.3]) disc(g, ...e(o, 20.3), 1.8 * s, held ? A : C.ink, C.bg);
      // the piston, and the spark in its cylinder
      const fire = run(p) ? seg(p, 0.89, 0.91) : p < 0.503 ? 0 : 1 - seg(p, 0.56, 0.62), cs = 15.6 * s, c0 = P(66, 40); const y = cylinder(g, ...c0, cs, E, C, { fire: fire * 0.8 }); if (fire > 0.05) bolt(g, c0[0], y.topY, 0.42 * cs, C.ink);
      T.keep([...P(0, 0), 49 * s, 49 * s]); T.keep([c0[0] - 0.7 * cs, y.topY - 0.3 * cs, 1.4 * cs, 2.6 * cs]);
      // the engine's turn along, the turn of each shaft up: straight for the engine, flat and then steep for the magnet
      const x0 = b[0] + 20, y0 = b[1] + (wide ? H * 0.72 : b[3] - 24 * z), w = b[2] - 40, h = wide ? H * 0.4 : b[3] - 32 * z, X = (d) => x0 + (d + 85) / 105 * w, Y = (d) => y0 - (d + 85) / 100 * h, sh = (d) => (d < HOLD ? d : d < 0 ? HOLD : Math.min(d, HOLD + d * 9)), G = run(p) ? 14 : E, L = (f, c, k, o) => { const r = []; for (let d = -85; d <= G + 0.01; d += 1) r.push([X(d), Y(f(d))]); if (r.length > 1) line(g, r, c, k, o); };
      line(g, [[x0, y0], [x0 + w, y0]], C.muted, 1.4); line(g, [[X(0), y0], [X(0), Y(15)]], C.muted, 1.2, { dash: [4, 4] }); T("القمة", X(0), y0, { at: "b", d: 4, c: C.muted }); T("دوران المحرك", X(-55), y0, { at: "b", d: 4, c: C.muted, w: 500 });
      L((d) => d, Q, 2.4); L(sh, A, 3.4); if (p > 0.503) { bolt(g, X(1), Y(SP) - 11 * z, 22 * z, A); if (!run(p) || p > 0.9) T("شرارة التشغيل", X(-2), Y(HOLD), { at: "bl", d: 9 * z, c: A }); } if (run(p)) { const u = X(SP); if (fire > 0) { bolt(g, u, Y(SP) - 11 * z, 22 * z, Q); T("الشرارة العادية", u, Y(SP), { at: "tl", d: 14 * z, c: Q }); } } else { T("المحرك", X(E), Y(E), { at: "tl", d: 9, c: Q }); if (held) T("المغناطيس واقف", X(E), Y(HOLD), { at: "bl", d: 9, c: A }); }
      const turn = (r0, d, c, k, u) => { const r = []; for (let i = 0; i <= 9; i++) r.push(e(d - i * u, r0)); line(g, r, c, k * s); arrow(g, ...r[9], ...e(d - u * 14, r0), c, k * s, 3.4 * k * s); }; turn(22.4, -69, Q, 0.8, 3); if (p > 0.5 && p < 0.62) turn(10.4, v + 100, A, 1.2, 5);
      const N = (t, d, r0, c) => T(t, ...e(d, r0), { at: "b", d: 49 * s - e(d, r0)[1] + F.oy + 9, lead: true, c }); if (p < 0.41) { N("مسمار الإيقاف", 165.7, 20.3, A); N("الثقل", v + 225, 14, B); } else if (p < 0.52) { N("الجسم", 109 - E, 15, Q); N("النابض", 62, 12.6, A); }
    });
  },
};
