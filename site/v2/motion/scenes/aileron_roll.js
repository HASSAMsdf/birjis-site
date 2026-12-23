// E048: the wheel turns right: the right aileron rises and the left one goes down, the lift of the two wings differs and the aircraft rolls right, while the nose is drawn left (adverse yaw). Then to the left.
import { cl, seg, alpha, split, z1, tags, rear, arrow, line, disc, at, D2R } from "../draw.js";
const turn = (p) => seg(p, 0.08, 0.22) - seg(p, 0.5, 0.6) - seg(p, 0.66, 0.78) + seg(p, 0.92, 0.99);   // the wheel: + right
export default {
  id: "aileron_roll", kind: "model", dur: 18, three: "aircraft",
  labels: { "رفع أكبر": "More lift", "رفع أقل": "Less lift", "عجلة التحكم": "Control wheel", "منظر من الخلف": "Seen from behind" },
  facts: [],
  rect: (W, H) => { const b = split(W, H, 0.52)[0]; return b; },
  view: (p, C) => ({ anim: { aileron: 0.5 - 0.5 * turn(p) }, ghost: "rest", glow: { aileron: C.accent }, cam: { fit: ["wing_skin"], dir: [-1, 0.42, 0], k: 0.95, fov: 28 } }),
  over(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.52), z = z1(W, H), T = tags(g, W, H, C, env), a = turn(p), roll = 24 * (seg(p, 0.2, 0.44) - seg(p, 0.5, 0.64) - seg(p, 0.76, 0.9)), wide = B[0] > 0;
    line(g, wide ? [[B[0], 12], [B[0], H - 12]] : [[12, B[1]], [W - 12, B[1]]], C.line, 1);
    const x = B[0] + B[2] * 0.5, y = B[1] + B[3] * (wide ? 0.4 : 0.42), span = Math.min(B[2] * 0.72, B[3] * 1.5); rear(g, x, y, span, roll, C, { ail: a, hi: { ail: C.accent } });
    // the lift of each wing: longer on the side whose aileron is down
    const q = (s, d) => { const c = Math.cos(roll * D2R), n = Math.sin(roll * D2R), X = s * span * 0.4; return [x + X * c + d * n, y - 6 * z + X * n - d * c]; };
    for (const s of [-1, 1]) { const L = (26 - 16 * a * s) * z, u = q(s, 6), v = q(s, 6 + L); arrow(g, u[0], u[1], v[0], v[1], C.hyd, 3, 9); if (Math.abs(a) > 0.6) T(a * s < 0 ? "رفع أكبر" : "رفع أقل", v[0], v[1], { at: "tT", d: 3, c: a * s < 0 ? C.hyd : C.muted }); }
    // the wheel, turned the same way
    const wx = x, wy = B[1] + B[3] - 24 * z, R = 15 * z; at(wx, wy, a * 70 * D2R, () => { line(g, [[-R, -R * 0.7], [-R * 1.05, R * 0.35], [-R * 0.3, R * 0.5], [R * 0.3, R * 0.5], [R * 1.05, R * 0.35], [R, -R * 0.7]], C.accent, 4 * z); disc(g, 0, R * 0.42, 3.4 * z, C.ink); }, g);
    T.keep([wx - R * 1.4, wy - R * 1.4, R * 2.8, R * 2.8]); T("عجلة التحكم", wx + R * 1.3, wy, { at: "r", d: 6, c: C.accent }); T("منظر من الخلف", B[0] + B[2] * 0.5, B[1] + 4, { at: "b", d: 2, c: C.muted, w: 500 });
  },
};
