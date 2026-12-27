// E188: the exhaust valve, its seat and its guide. Above (or on the left) the real parts of the front right cylinder seen from the front, the head as glass; below a cut through the same valve the same way round (outside of the
// cylinder to the left, the exhaust port down). Heat leaves by the seat only while the valve is shut, and by the stem and the guide all the time (PP p. 1-17). A grain of carbon keeps one side off the seat; carbon in the guide holds
// the stem. The profile is the model's (site/v2/viewer/parts/valvetrain.js); the gap, the grain and the clearance are drawn much larger.
import { cl, seg, segLin, alpha, mix, z1, tags, fit, line, arrow, disc, poly, curve, spring, pipe } from "../draw.js";
const wide = (W, H) => W / H > 1.35, inn = (p) => 1 - seg(p, 0, 0.08), lift = (p) => 9 * (seg(p, 0.12, 0.17) - seg(p, 0.27, 0.32)) + (p > 0.8 ? 9 * seg(p, 0.82, 0.87) - 2.5 * seg(p, 0.89, 0.93) : 0), leak = (p) => (p < 0.8 ? seg(p, 0.48, 0.53) : 0), burn = (p) => (p < 0.8 ? seg(p, 0.64, 0.77) : 0);
const warm = (p) => (p > 0.8 ? 0.7 : 0.3 + 0.6 * segLin(p, 0.15, 0.27) - 0.45 * segLin(p, 0.32, 0.47) + 0.4 * seg(p, 0.52, 0.72));
export default {
  id: "valve_two_roads", kind: "model", dur: 26, three: "aircraft",
  labels: { "وجه الصمام": "Valve face", "المقعد": "Seat", "الدليل": "Guide", "غازات محترقة": "Burned gases", "عبر المقعد": "Through the seat", "عبر الدليل": "Through the guide", "الدليل وحده": "Only the guide", "كربون": "Carbon", "لا تماس هنا": "No contact here", "الحافة تتآكل": "The edge erodes", "النابضان يشدان": "The springs pull", "لا يغلق": "Does not close", "صمام العادم": "Exhaust valve" },
  facts: [],
  rect: (W, H) => (wide(W, H) ? [0, 0, W * 0.34, H] : [0, 0, W, H * 0.4]),
  view: (p, C) => ({ only: ["exhaust_valve", "intake_valve", "valve_seat", "valve_guide", "cylinder_head"], ghost: ["cylinder_head"], move: { exhaust_valve: [0, 0, -0.07 * inn(p) - lift(p) / 900 - 0.002 * leak(p)] }, glow: { exhaust_valve: burn(p) > 0.4 ? C.power : C.accent, valve_seat: C.sys },
    cam: { fit: ["valve_seat", "valve_keeper"], dir: [1, 0.5, -0.75], k: 1.5, fov: 26 } }),
  over(g, W, H, p, C, env) {
    const w = wide(W, H), z = z1(W, H), T = tags(g, W, H, C, env), F = fit(w ? [W * 0.34, 0, W * 0.66, H] : [0, H * 0.4, W, H * 0.6], 156, 92, w ? 8 : 5), k = F.s, P = (u, y) => F.P(142 - u, 48 + y), ln = (q, c, l, o) => line(g, q.map((a) => P(...a)), c, l * k, o), PL = (q, f, e, l = 0.6) => poly(g, q.map((a) => P(...a)), f, e, l * k);
    const L = lift(p) + 30 * inn(p), lk = leak(p), bu = burn(p), t = warm(p), al = mix(C.panel, C.struct, 0.4), st = mix(C.panel, C.struct, 0.85), coal = mix(C.bg, C.caution, 0.45), stuck = p > 0.8;
    // the head: roof, exhaust port, fins; the seat ring and the guide set into it
    const top = [[7.5, -21.9], [15.5, -21.9], [15.5, -16.7], ...curve([[15.5, -16.7], [28, -15], [38, -9.6]], 5), [88, -9.6], [88, -34], [7.5, -34]]; for (let i = 0; i < 11; i++) PL([[11 + i * 7, -33], [15 + i * 7, -33], [14 + i * 7, -46], [12 + i * 7, -46]], mix(al, C.accent, 0.5 * t * (p < 0.8 ? 1 : 0.5)), C.muted, 0.4);
    PL(top, al, C.muted); PL([[7.5, 21.9], [15.5, 21.9], [15.5, 16.7], ...curve([[15.5, 16.7], [21, 24], [22, 44]], 5), [7.5, 44]], al, C.muted); PL([[38, 9.6], ...curve([[38, 9.6], [47, 20], [50, 44]], 5), [88, 44], [88, 9.6]], al, C.muted);
    for (const s of [-1, 1]) { PL([[6.7, s * 20.7], [6.7, s * 21.9], [15.5, s * 21.9], [15.5, s * 16.7], [11.6, s * 16.7]], mix(C.panel, C.sys, 0.7), C.sys); PL([[32, s * 6.2], [32, s * 9.6], [94, s * 9.6], [94, s * 6.2]], mix(C.panel, C.caution, 0.42), C.caution); }
    // the valve: pushed in by L; held off by the grain it stands a little askew (pivot in the guide)
    const a = 0.04 * lk, V = (u, y) => { const U = u - L - 2.2 * lk - 63; return P(63 + U * Math.cos(a) + y * Math.sin(a), y * Math.cos(a) - U * Math.sin(a)); }, r = 20.5, half = [[6.5, r], [11.2, 16.4], [14, 10.2], [19.5, 7.5], [28, 5], [124.3, 5], [125, 4.1], [126.2, 4.1], [127, 5], [136.5, 5]], up = [[4.5, -(r - 7 * bu)], [8, -(r - 5.5 * bu)], [9, -(r - 1.5 - 4.5 * bu)], ...half.slice(1).map(([u, y]) => [u, -y])];
    const gr = g.createLinearGradient(V(4, 0)[0], 0, V(100, 0)[0], 0); gr.addColorStop(0, mix(st, C.accent, cl(t, 0, 1))); gr.addColorStop(1, mix(st, C.accent, 0.3 * t));
    for (const s of [-1, 1]) spring(g, ...P(89, s * 12), ...V(120, s * 12), 4, 2.6 * k, stuck && p > 0.88 ? C.hyd : C.muted, 1.4 * k); poly(g, [[120, -16], [123, -16], [127, -9], [127, 9], [123, 16], [120, 16]].map((q) => V(...q)), st, C.ink, 0.7 * k);
    poly(g, [[4.5, r], ...half, ...up.reverse()].map((q) => V(...q)), gr, C.ink, 0.7 * k);
    if (bu > 0.05) { const e = V(8, -15.5); g.fillStyle = alpha(C.power, 0.55 * bu); g.beginPath(); g.arc(e[0], e[1], 5.5 * k, 0, 7); g.fill(); }
    // gas: out through the open port; or squeezed through the gap at the grain
    const run = p * 1500 * k, gas = (q, c, l) => pipe(g, q.map((e) => P(...e)), C, c, 1, run, { w: l * k, gap: 9 * k, bare: true }), op = stuck ? 0 : cl(lift(p) / 9, 0, 1); if (op > 0.3) { gas(curve([[-8, 27], [3, 24], [14, 14], [28, 17], [35, 44]], 8), C.accent, 2.6); gas(curve([[-8, -27], [4, -23], [15, -13], [30, 12], [38, 44]], 8), C.accent, 2.6); }
    if (lk > 0.7) gas(curve([[-9, -30], [4, -24], [13, -15.5], [27, 8], [35, 44]], 8), C.power, 1.6 + 2.2 * bu); if (stuck && p > 0.87) for (const s of [-1, 1]) gas([[-8, s * 26], [6, s * 21], [17, s * 14]], C.power, 1.8);
    if (lk > 0.02) disc(g, ...P(8, -19.3), 2.5 * k, coal, C.caution, 0.6 * k); if (stuck) for (let i = 0; i < 9; i++) for (const s of [-1, 1]) disc(g, ...P(38 + i * 6, s * 6.2), (1.1 + (i * 7 % 3) * 0.35) * k, coal, C.caution, 0.4 * k);
    // the two roads of the heat, up to the fins
    const heat = (q, u, l = 2.4) => pipe(g, q.map((e) => P(...e)), C, C.accent, u, p * 700 * k, { w: l * k, gap: 8 * k, bare: true }); if (p > 0.17 && p < 0.8) for (const u of [46, 60, 74]) heat([[u, -4], [u, -44]], seg(p, 0.17, 0.22)); if (p > 0.33 && p < 0.8) { heat([[11, 15], [13, 40]], seg(p, 0.33, 0.38), 3.4); if (lk < 0.5) heat([[11, -15], [13, -44]], seg(p, 0.33, 0.38), 3.4); }
    // pushes and pulls
    if (p > 0.12 && p < 0.26) arrow(g, ...V(150, 0), ...V(138, 0), C.ctrl, 2.2 * k, 5 * k); if (stuck && p > 0.88) for (const s of [-1, 1]) arrow(g, ...P(96, s * 21), ...P(112, s * 21), C.hyd, 1.8 * k, 4.5 * k);
    // names
    const n = (t, u, y, o) => T(t, ...P(u, y), { at: "c", ...o }), hi = { c: C.accent, w: 700 }, bad = { c: C.power, w: 700 }, to = (t, u, y, u2, y2, o) => { line(g, [P(u, y), P(u2, y2)], alpha(o.c, 0.85), 1.4); n(t, u, y, o); };
    if (p < 0.11) { to("وجه الصمام", 2, 38, 7, 18, hi); to("المقعد", 0, -41, 9, -21, { c: C.sys, w: 700 }); to("الدليل", 68, 36, 62, 9, { c: C.caution, w: 700 }); if (!w) T("صمام العادم", W * 0.17, H * 0.07, { at: "c" }); }
    else if (p > 0.15 && p < 0.27) { n("غازات محترقة", 14, 37, hi); n("الدليل وحده", 106, -40, hi); } else if (p > 0.36 && p < 0.47) { n("عبر المقعد", 38, 34, hi); n("عبر الدليل", 106, -40, hi); }
    else if (p > 0.53 && p < 0.65) { to("كربون", -4, -41, 6, -21, { c: C.caution, w: 700 }); n("لا تماس هنا", 40, -27, bad); } else if (p > 0.7 && p < 0.79) to("الحافة تتآكل", 0, -41, 7, -18, bad); else if (p > 0.89) { n("كربون", 68, 20, { c: C.caution, w: 700 }); n("النابضان يشدان", 113, 30, { c: C.hyd, w: 700 }); n("لا يغلق", 12, 38, bad); }
    const f = cl(1 - Math.abs(p - 0.8) / 0.02, 0, 1); if (f > 0.02) { g.fillStyle = alpha(C.bg, f); g.fillRect(0, 0, W, H); }
  },
};
