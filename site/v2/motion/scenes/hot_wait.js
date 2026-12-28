// P275: waiting on the ground on a hot day, seen close at the nose of the 172S. With the tail to the wind only the propeller pushes a little air through the cowling: the cylinders heat up fast while the oil, slow, still looks
// normal. The airplane turns its nose into the wind, the wind enters the two inlets, goes down past the cylinders and leaves at the bottom; the cylinders cool at once and the oil reaches its highest point late.
// AFH p. 2-21 (cylinders overheat long before the oil temperature shows it; head into the wind), p. 2-17; manual (nav3) pp. 4-29, 4-50 and 7-36. The curves and times are a drawing, not readings.
import { cl, lerp, seg, segLin, alpha, mix, z1, tags, label, line, arrow, disc, box, path, curve, side, sideAt, top, land, sun, wind, axes, D2R } from "../draw.js";
const L = { "الأسطوانات": "Cylinders", "الزيت": "Oil", "الريح": "Wind", "حد الحرارة": "Heat limit", "الوقت": "Time", "الحرارة": "Heat", "يدخل": "In", "يخرج": "Out" }, [CYL, OIL, WIND, LIM, TIME, HEAT, IN, OUT] = Object.keys(L);
const HDG = (p) => 180 * (1 - seg(p, 0.46, 0.58)), REL = (p) => -Math.cos((HDG(p) + 180) * D2R), cyl = (p) => 0.3 + 0.5 * seg(p, 0, 0.47) - 0.38 * seg(p, 0.54, 0.86), oil = (p) => 0.24 + 0.07 * segLin(p, 0.08, 0.45) + 0.15 * seg(p, 0.4, 0.72) - 0.1 * seg(p, 0.76, 1);
// the sum of a speed from 0 to p: how far the streaks have drifted
const sum = (f, p) => { let s = 0; for (let i = 0; i < 40; i++) s += f((i + 0.5) / 40 * p) * p / 40; return s; }, FLOW = (p) => 0.22 + 0.78 * cl(REL(p), 0, 1);
export default {
  id: "hot_wait", kind: "flow", dur: 24, labels: L, facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, z = z1(W, H), T = tags(g, W, H, C, env), A = wide ? [0, 0, W * 0.6, H] : [0, 0, W, H * 0.6], b = wide ? [W * 0.6, 0, W * 0.4, H * 0.6] : [0, H * 0.6, W * 0.66, H * 0.4], d = wide ? [W * 0.6, H * 0.6, W * 0.4, H * 0.4] : [W * 0.66, H * 0.6, W * 0.34, H * 0.4];
    // ---- the nose, close
    const u = Math.min(A[2] / 128, A[3] / 104), len = u * 345.5, ax = A[0] + 10 * z + len * 0.36, gy = A[1] + A[3] * 0.93, S0 = sideAt("spinner", 0, 0, len), K0 = sideAt("cowling_baffling", 0, 0, len), s = (K0[0] - S0[0]) / 29.6, W0 = sideAt("nose_wheel_tire", 0, 0, len), ay = gy - W0[1] - 8.5 * s, M = (x, y) => [ax + S0[0] + (x - 23.3) * s, ay + S0[1] + (y - 90.95) * s], q = (l) => l.map(([x, y]) => M(x, y));
    g.save(); g.beginPath(); g.rect(...A); g.clip(); g.fillStyle = mix(C.bg, C.accent, 0.07); g.fillRect(...A); sun(g, A[0] + A[2] * 0.9, A[1] + 24 * z, 10 * z, C); land(g, A[0], gy, A[2], H, C);
    const r = REL(p), sk = sum(REL, p) * 900 * z; wind(g, [A[0], A[1], A[2], gy - A[1]], 0, sk, alpha(C.ctrl, 0.55), { n: 26, len: 34 * z * Math.max(0.08, Math.abs(r)), w: 2 * z });
    const tc = cyl(p), to = oil(p), hot = mix(C.struct, C.accent, cl((tc - 0.25) * 1.7, 0, 1)); side(g, ax, ay, len, 0, C, { prop: true, hi: { oil_sump: C.sys, cylinder_assembly: hot } }); const c0 = M(51, 91); disc(g, ...c0, 15 * s, alpha(C.accent, 0.3 * cl((tc - 0.4) * 2, 0, 1)));
    // the air through the cowling: in at the front, down between the cylinders, out at the bottom behind; it leaves warm
    const f = FLOW(p), fk = sum(FLOW, p) * 7; for (let i = 0; i < 4; i++) { const x = 43 + i * 6.4, w = path(curve(q([[lerp(33, 18, cl(f * 1.4 - 0.4, 0, 1)), 87 - i], [34, 86.5 - i], [x - 3, 84], [x, 88], [x + 0.6, 98], [lerp(x, 68, 0.6), 111], [69 + i, 124], [80 + i * 2, 133]]), 6)); line(g, w.part(0, 1), alpha(C.ctrl, 0.12 + 0.2 * f), 1.4 * z); for (let j = 0; j < 4; j++) { const v = (fk + j / 4 + i * 0.13) % 1; line(g, w.part(v, Math.min(1, v + 0.05 + 0.06 * f)), mix(C.ctrl, C.accent, seg(v, 0.3, 0.62)), (1.6 + 1.9 * f) * z); } }
    g.restore(); T.keep([c0[0] - 15 * s, c0[1] - 6 * s, 30 * s, 18 * s]);
    const wx = A[0] + A[2] * (wide ? 0.72 : 0.42), wy = A[1] + (wide ? 60 : 20) * z; if (Math.abs(r) > 0.35) { arrow(g, wx - 26 * z * r, wy + 14 * z, wx + 26 * z * r, wy + 14 * z, C.ctrl, 3.4 * z, 11 * z); T(WIND, wx, wy, { at: "t", d: 0, c: C.ctrl, w: 700 }); }
    if (p < 0.44) { T(CYL, ...M(44, 86), { at: "t", d: 13 * s, lead: true, c: C.accent, w: 700 }); T(OIL, ...M(46, 101), { at: "b", d: 22 * s, lead: true, c: C.sys, w: 700 }); }
    if (p > 0.6) { T(IN, ...M(24, 80), { at: "t", d: 5 * s, c: C.ctrl, w: 700 }); T(OUT, ...M(88, 134), { at: "r", d: 4, c: C.accent, w: 700 }); }
    // ---- heat against time
    box(g, b[0] + 4, b[1] + 4, b[2] - 8, b[3] - 8, 9, C.panel); const B = [b[0] + 16 * z, b[1] + 26 * z, b[2] - 32 * z, b[3] - 50 * z], X = (v) => B[0] + v * B[2], Y = (v) => B[1] + B[3] * (1 - v); axes(g, B, C, {}); label(g, env.t(TIME), X(0.5), Y(0) + 11 * z, { s: 12, c: C.muted }); label(g, env.t(HEAT), X(0) + 4, b[1] + 15 * z, { s: 12, c: C.muted, a: "left" });
    line(g, [[X(0), Y(0.95)], [X(1), Y(0.95)]], C.power, 1.6, { dash: [5, 5] }); label(g, env.t(LIM), X(1), b[1] + 15 * z, { s: 12, c: C.power, a: "right" });
    for (const [h, c, n, dy] of [[cyl, C.accent, CYL, -13], [oil, C.sys, OIL, 13]]) { const l = []; for (let i = 0; i <= 60 && i / 60 <= p; i++) l.push([X(i / 60), Y(h(i / 60))]); l.push([X(p), Y(h(p))]); line(g, l, c, 3 * z); disc(g, ...l[l.length - 1], 4.5 * z, c); if (p > 0.12) label(g, env.t(n), n === CYL && p > 0.6 ? X(0.8) : cl(X(p), X(0.18), X(0.8)), n === CYL && p > 0.6 ? Y(0.7) : Y(h(p)) + (h(p) > 0.62 ? 16 : dy) * z, { s: 12.5, w: 700, c, bg: alpha(C.panel, 0.8) }); }
    // ---- the same airplane from above: only it turns, the wind does not
    const m = Math.min(d[2] - 14, d[3] - 40 * z) / 1.33, a = HDG(p) * D2R, tx = d[0] + d[2] / 2 - 1, ty = d[1] + 34 * z + (d[3] - 38 * z) / 2; box(g, d[0] + 2, d[1] + 4, d[2] - 6, d[3] - 8, 9, mix(C.bg, C.hyd, 0.12)); for (const i of [-1, 0, 1]) { const x = tx + i * m * 0.3, y = d[1] + 10 * z + 6 * z * ((p * 9 + (i + 1) * 0.3) % 1); arrow(g, x, y, x, y + 16 * z, C.ctrl, 2.6 * z, 8 * z); } top(g, tx + 0.18 * m * Math.sin(a), ty - 0.18 * m * Math.cos(a), m, HDG(p), C, { prop: true });
  },
};
