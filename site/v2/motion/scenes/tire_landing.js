// E059: one landing seen from the main wheel. It meets the runway without turning, is dragged until it spins up; a soft tire slips round the rim (the slippage mark parts,
// the tube's valve is pulled); a locked wheel rubs one place flat, and the flat spot then comes round with every turn. The aircraft goes to the left, the ground passes to the right.
import { cl, seg, lerp, alpha, mix, z1, tags, side, sideAt, line, arrow, disc, box, poly, at, D2R, PI2 } from "../draw.js";
const K = 34, lock = (p) => seg(p, 0.6, 0.62) - seg(p, 0.79, 0.83), ground = (p) => 1 - 0.5 * seg(p, 0.6, 0.78), spin = (p) => ground(p) * seg(p, 0.14, 0.3) * (1 - lock(p));
const run = (f, p) => { let s = 0; const n = Math.floor(p * 200); for (let i = 0; i < n; i++) s += f((i + 0.5) / 200); return (s + f(p) * (p * 200 - n)) / 200 * K; };   // how far, in wheel radii
const A = (p) => -run(spin, p), LOCKED = A(0.7), MARK = -2.3 - A(0.52), VALVE = -0.55 - A(0.52);
export default {
  id: "tire_landing", kind: "diagram", dur: 22,
  labels: { "العجلة لا تدور": "Not turning", "الإطار يُسحب": "Tire dragged", "تلحق بالسرعة": "Spinning up", "ضغط ناقص": "Low pressure", "علامة الانزلاق": "Slippage mark", "صمام الأنبوب": "Tube valve", "العجلة مقفلة": "Wheel locked", "بقعة مسطحة": "Flat spot" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), R = Math.min(H * 0.37, W * 0.29), gy = H * 0.88, x = W * 0.56, a = A(p), soft = seg(p, 0.36, 0.42) - seg(p, 0.572, 0.583), slip = -0.5 * (seg(p, 0.43, 0.5) - seg(p, 0.572, 0.583)), wear = 0.1 * seg(p, 0.63, 0.78), up = (1 - seg(p, 0.02, 0.13)) * R * 0.3, D = run(ground, p), X = (d) => x + (D - run(ground, d)) * R;
    // the runway passes under the wheel; the rubber the tire leaves on it
    g.fillStyle = mix(C.panel, C.struct, 0.42); g.fillRect(0, gy, W, H - gy); const gap = 74 * z; for (let i = -1; i < W / gap + 1; i++) { const u = i * gap + ((D * R) % gap); g.fillStyle = alpha(C.ink, 0.55); g.fillRect(u, gy + (H - gy) * 0.5, gap * 0.42, 3 * z); }
    for (const [q, r] of [[0.13, 0.27], [0.62, 0.8]]) if (p > q) { const l = X(Math.min(p, r)), e = Math.min(W, X(q)); if (l < W) line(g, [[l, gy + 2 * z], [e, gy + 2 * z]], C.bg, 4 * z, { cap: "butt" }); }
    // the outline of the tire: flat under the load, worn flat at one place
    const f = p < 0.13 ? 0 : 0.035 + 0.11 * soft, fa = Math.PI / 2 - LOCKED + a, pts = []; let low = 0; for (let i = 0; i < 96; i++) { const u = i / 96 * PI2, c = Math.cos(u - fa); let r = R; if (c > 0.5) r = Math.min(R, R * (1 - wear) / c); const y = Math.min(r * Math.sin(u), R * (1 - f)); pts.push([r * Math.cos(u) * (y < r * Math.sin(u) ? 1.02 : 1), y]); low = Math.max(low, y); }
    const y = gy - up - low, tire = mix(C.bg, C.struct, 0.34); poly(g, [[x - R * 0.1, y], [x - R * 0.15, -10], [x + R * 0.21, -10], [x + R * 0.1, y]], mix(C.panel, C.struct, 0.6), C.muted, 1.3);
    for (let i = 0; i < 6; i++) { const u = (p - 0.135 - i * 0.021) / 0.09, v = (p - 0.63 - i * 0.026) / 0.09; for (const w of [u, v]) if (w > 0 && w < 1) disc(g, x + R * (0.25 + 1.3 * w), gy - R * (0.08 + 0.3 * w), R * (0.07 + 0.2 * w), alpha(C.ink, 0.26 * (1 - w))); }
    at(x, y, 0, () => poly(g, pts, tire, C.muted, 1.8), g); g.save(); g.beginPath(); g.rect(0, 0, W, gy - 2); g.clip();
    at(x, y, a + slip, () => { disc(g, 0, 0, R * 0.76, null, alpha(C.fuel, 0.3), R * 0.2); for (let i = 0; i < 24; i++) { const u = i / 24 * PI2; if (Math.cos(u - Math.PI / 2 + LOCKED) < 0.93 || wear < 0.03) line(g, [[Math.cos(u) * R * 0.9, Math.sin(u) * R * 0.9], [Math.cos(u) * R * 0.955, Math.sin(u) * R * 0.955]], alpha(C.ink, 0.45), 2.2 * z); } }, g); g.restore();
    // the rim turns with the wheel, the tire with it as long as it does not slip
    const P = (r, u) => [x + Math.cos(u) * R * r, y + Math.sin(u) * R * r]; disc(g, x, y, R * 0.58, mix(C.panel, C.struct, 0.72), C.muted, 1.6); for (let i = 0; i < 4; i++) disc(g, ...P(0.38, a + i * PI2 / 4 + 0.35), R * 0.085, C.bg, C.muted, 1.2);
    const br = Math.max(0, lock(p), seg(p, 0.42, 0.45) - seg(p, 0.572, 0.583)), hot = p > 0.36 && p < 0.578, mk = hot ? C.accent : C.ink; disc(g, x, y, R * 0.24, mix(C.panel, C.struct, 0.45), C.muted, 1.4); at(x, y, -2.6, () => box(g, R * 0.15, -R * 0.12, R * 0.17, R * 0.24, 3, br > 0.05 ? mix(C.panel, C.accent, 0.3 + 0.7 * br) : C.panel, br > 0.5 ? C.accent : C.muted, 1.6), g); disc(g, x, y, R * 0.075, C.ink);
    const m = MARK + a, v = VALVE + a; line(g, [P(0.44, m), P(0.575, m)], mk, 6 * z, { cap: "butt" }); line(g, [P(0.585, m + slip), P(0.72, m + slip)], mk, 6 * z, { cap: "butt" });
    line(g, [P(0.48, v), P(0.58, v), P(0.7, v + slip)], mk, 4.5 * z); disc(g, ...P(0.48, v), 3.6 * z, C.ink);
    // the whole aircraft, small, in the corner
    const bw = Math.min(W * 0.33, 190), bh = bw * 0.52, bx = 10, by = 10, len = bw * 0.62, sx = bx + bw * 0.47, sy = by + bh * (0.36 + 0.2 * seg(p, 0, 0.13)); g.save(); box(g, bx, by, bw, bh, 7, C.panel, C.line, 1.3); g.beginPath(); g.rect(bx, by, bw, bh); g.clip();
    line(g, [[bx, by + bh * 0.86], [bx + bw, by + bh * 0.86]], C.muted, 2); side(g, sx, Math.min(sy, by + bh * 0.86 - len * 0.17), len, 3 * (1 - seg(p, 0.13, 0.3)), C, { prop: true, hi: { main_wheel_tire: C.accent } }); g.restore(); arrow(g, bx + bw * 0.34, by + bh + 9 * z, bx + 6, by + bh + 9 * z, C.sys, 2.4, 8);
    for (const b of [[bx, by, bw, bh + 16 * z], [x - R * 0.95, y - R * 0.8, R * 1.9, R * 1.6]]) T.keep(b);
    // the way it turns, and what the ground does to it
    const w = spin(p); if (w > 0.25) { g.beginPath(); g.arc(x, y, R * 1.1, -0.35, -0.35 - 0.62 * w, true); g.strokeStyle = C.sys; g.lineWidth = 3 * z; g.stroke(); const e = [x + Math.cos(-0.35 - 0.62 * w) * R * 1.1, y + Math.sin(-0.35 - 0.62 * w) * R * 1.1], t = -0.35 - 0.62 * w - Math.PI / 2; arrow(g, e[0] - Math.cos(t) * 2, e[1] - Math.sin(t) * 2, e[0] + Math.cos(t) * 11 * z, e[1] + Math.sin(t) * 11 * z, C.sys, 3 * z, 10 * z); }
    const left = x - R * 1.02, say = (t, u, v2, o) => T(t, u, v2, { mw: left - 12, ...o });
    if (p < 0.125) say("العجلة لا تدور", left, y, { at: "l", d: 6 }); else if (p < 0.24) say("الإطار يُسحب", left, gy - 14 * z, { at: "lt", d: 2, c: C.accent }); else if (p > 0.27 && p < 0.35) say("تلحق بالسرعة", left, y, { at: "l", d: 6, c: C.sys });
    if (hot && soft > 0.6) { say("ضغط ناقص", left, gy - 12 * z, { at: "l", d: 2, c: C.muted }); const q = P(0.72, m + slip), k = P(0.7, v + slip); if (slip < -0.2) { say("علامة الانزلاق", cl(q[0], 0, W), y - R * 0.86, { at: "lt", d: 4 * z, c: C.accent }); T("صمام الأنبوب", k[0], y - R * 1.02, { at: "t", d: 2, c: C.accent }); line(g, [k, [k[0] + 6, y - R * 1.02]], alpha(C.accent, 0.7), 1.2); } }
    if (br > 0.5 && p > 0.6) say("العجلة مقفلة", left, y, { at: "l", d: 4, c: C.accent }); if (p > 0.68 && p < 0.8) say("بقعة مسطحة", left, gy - 12 * z, { at: "l", d: 0, c: C.power }); if (p > 0.8) { const q = [x + Math.cos(fa) * R, y + Math.sin(fa) * R]; disc(g, x + Math.cos(fa) * R * 0.94, y + Math.sin(fa) * R * 0.94, R * 0.2, null, C.power, 2.4); if (p > 0.93) T("بقعة مسطحة", q[0], q[1], { at: "ltrb", d: R * 0.16, c: C.power }); }
    const dip = seg(p, 0.555, 0.57) - seg(p, 0.584, 0.6); if (dip > 0.01) { g.fillStyle = alpha(C.bg, 0.92 * dip); g.fillRect(0, 0, W, H); }   // the soft tire was an "if": the story goes on with a sound one
  },
};
