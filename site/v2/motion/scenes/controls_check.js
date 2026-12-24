// P013: "free and correct" on the real aircraft, seen from behind and above so that its left is on the left, with the moving surface cut through beside it. Each movement of the wheel has its own surface and its own direction; at the end the cable is
// connected the wrong way round: the wheel goes left and the left aileron goes down.
import { cl, seg, lerp, mix, z1, tags, arrow, line, disc, box, tick, cross, at, fade, D2R } from "../draw.js";
const roll = (p) => -seg(p, 0.03, 0.11) + 2 * seg(p, 0.2, 0.29) - seg(p, 0.38, 0.42) - seg(p, 0.8, 0.88), pull = (p) => seg(p, 0.43, 0.5) - 2 * seg(p, 0.59, 0.67) + seg(p, 0.74, 0.78);
export default {
  id: "controls_check", kind: "model", dur: 22, three: "aircraft",
  labels: { "الجنيح الأيسر": "Left aileron", "الجنيح الأيمن": "Right aileron", "دفة الارتفاع": "Elevator", "المقود إلى اليسار": "Wheel left", "المقود إلى اليمين": "Wheel right", "سحب المقود": "Wheel back", "دفع المقود": "Wheel forward", "صحيح": "Correct", "معكوس": "Reversed" },
  facts: [],
  rect: (W, H) => [0, 0, W, H * 0.6],
  view: (p, C) => { const x = p > 0.79 ? -1 : 1, el = Math.abs(pull(p)) > 0.05 || (p > 0.4 && p < 0.78), c = x < 0 && roll(p) < -0.4 ? C.power : C.accent; return { anim: { aileron: 0.5 - 0.5 * roll(p) * x, elevator: 0.5 - 0.5 * pull(p) }, ghost: "rest", glow: el ? { elevator: C.accent } : { aileron: c }, cam: { fit: ["wing_skin", "elevator"], dir: [-1, 0.8, 0], k: 0.9, fov: 28 } }; },
  over(g, W, H, p, C, env) {
    const B = [0, H * 0.6, W, H * 0.4], z = z1(W, H), T = tags(g, W, H, C, env), r = roll(p), q = pull(p), bad = p > 0.79, el = p > 0.4 && p < 0.78, c = bad ? C.power : C.accent;
    // each surface that moves, cut through beside the aircraft (nose to the left): its trailing edge goes up or down
    const k = bad ? -1 : 1, w = Math.min(W * 0.25, 104 * z), y0 = B[1] - (W > H * 1.35 ? 66 : 56) * z, cut = (id, s, d, nm) => { const X = s < 0 ? 12 : W - 12 - w, e = env.at(id, id === "elevator" ? undefined : s < 0 ? "L" : "R"), v = Math.abs(d); if (!e || v < 0.12) return;
      fade(g, cl((v - 0.12) * 4, 0, 1), () => { const E = id === "elevator" ? [e[0] + W * 0.1, e[1]] : [e[0], e[1] + 5 * z]; line(g, [E, id === "elevator" ? [X - 4, y0 + 1] : [X + w * (s < 0 ? 0.62 : 0.5), y0 - w * 0.16]], c, 1.3, { dash: [3, 4] }); disc(g, ...E, 3 * z, c);
        g.beginPath(); g.moveTo(X + w * 0.68, y0 - w * 0.075); g.quadraticCurveTo(X + w * 0.12, y0 - w * 0.17, X, y0); g.quadraticCurveTo(X + w * 0.12, y0 + w * 0.09, X + w * 0.68, y0 + w * 0.06); g.closePath(); g.fillStyle = mix(C.panel, C.struct, 0.6); g.fill(); line(g, [[X + w * 0.7, y0], [X + w, y0]], C.muted, 1.2, { dash: [3, 3] });
        at(X + w * 0.7, y0, -d * 24 * D2R, () => { g.beginPath(); g.moveTo(0, -w * 0.068); g.lineTo(w * 0.3, 0); g.lineTo(0, w * 0.055); g.closePath(); g.fillStyle = c; g.fill(); }, g); arrow(g, X + w * 0.93, y0 - d * w * 0.2, X + w * 0.93, y0 - d * w * 0.48, c, 3.6, 11); });
      T.keep([X, y0 - w * 0.5, w, w]); if (v > 0.4) T(nm, X + w * 0.46, y0 + w * 0.13, { at: "b", d: 6, c }); };
    if (el) cut("elevator", 1, q, "دفة الارتفاع"); else { cut("aileron", -1, -r * k, "الجنيح الأيسر"); cut("aileron", 1, r * k, "الجنيح الأيمن"); }
    // the wheel as the student sees it, and from the side: back out of the panel, or into it
    line(g, [[12, B[1]], [W - 12, B[1]]], C.line, 1); const R = Math.min(W * 0.115, B[3] * 0.26), wx = W * 0.2, wy = B[1] + B[3] * 0.43, sx = W * 0.45, sy = wy;
    const on = !el && Math.abs(r) > 0.15, wc = on ? C.accent : C.struct, pc = el && Math.abs(q) > 0.15 ? C.accent : C.struct; at(wx, wy, r * 65 * D2R, () => { line(g, [[-R, -R * 0.75], [-R * 1.05, R * 0.3], [-R * 0.3, R * 0.5], [R * 0.3, R * 0.5], [R * 1.05, R * 0.3], [R, -R * 0.75]], wc, R * 0.24); box(g, -R * 0.32, R * 0.12, R * 0.64, R * 0.5, 4, mix(C.panel, C.struct, 0.7), C.ink, 1.3); }, g);
    if (on) { const s = Math.sign(r), a0 = -90, a1 = -90 + s * 62 * Math.abs(r), P = (a, m) => [wx + Math.cos(a * D2R) * R * m, wy + Math.sin(a * D2R) * R * m]; const L = []; for (let i = 0; i <= 10; i++) L.push(P(lerp(a0, a1, i / 10), 1.42)); line(g, L, C.accent, 3); const e = P(a1 - s * 8, 1.42), f = P(a1 + s * 7, 1.42); arrow(g, ...e, ...f, C.accent, 3, 11); }
    box(g, sx - 8 * z, sy - R * 1.35, 8 * z, R * 2.7, 3, mix(C.panel, C.struct, 0.5), C.muted); const x1 = sx + R * (1.5 + 0.95 * q); line(g, [[sx, sy], [x1, sy]], C.struct, R * 0.16, { cap: "butt" }); line(g, [[x1 + R * 0.3, sy - R * 0.85], [x1, sy - R * 0.3], [x1, sy + R * 0.3], [x1 + R * 0.12, sy + R * 0.55]], pc, R * 0.24);
    if (el && Math.abs(q) > 0.3) { const s = Math.sign(q), X = sx + R * 1.5; arrow(g, X - s * R * 0.7, sy + R * 1.05, X + s * R * 0.7, sy + R * 1.05, C.accent, 3.4, 11); }
    T.keep([wx - R * 1.6, wy - R * 1.6, R * 3.2, R * 2.6]); T.keep([sx - 8 * z, sy - R * 1.4, R * 3.4, R * 2.8]); if (on) T(r < 0 ? "المقود إلى اليسار" : "المقود إلى اليمين", wx, wy + R * 1.15, { at: "bB", d: 5, c: C.accent }); if (el && Math.abs(q) > 0.3) T(q > 0 ? "سحب المقود" : "دفع المقود", sx + R * 1.3, sy + R * 1.3, { at: "bB", d: 4, c: C.accent });
    // right or wrong
    const ok = Math.max(Math.abs(r), Math.abs(q)), v = cl((ok - 0.85) / 0.12, 0, 1), vx = W * 0.89, vy = B[1] + B[3] * 0.38, vr = Math.min(17 * z, B[3] * 0.17); fade(g, v, () => (bad ? cross : tick)(g, vx, vy, vr, C)); if (v > 0.5) T(bad ? "معكوس" : "صحيح", vx, vy + vr, { at: "b", d: 4, c: bad ? C.power : C.hyd });
  },
};
