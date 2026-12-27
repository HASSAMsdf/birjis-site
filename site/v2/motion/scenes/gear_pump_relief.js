// E209: how a gear pump moves oil and what sets the pressure. First the two real gears in the glass body of the pump; then a cut through them, drawn with true (involute) teeth: one pocket of oil is followed round the
// outside, the middle stays shut, the engine speeds up, the ball leaves its seat and the surplus falls into the sump while the needle stands; a tighter spring stands it higher; slow again, the ball sits.
import { cl, seg, lerp, alpha, mix, tags, fade, line, poly, disc, box, arrow, dial, spring, tank, pipe, z1, PI2 } from "../draw.js";
const N = 10, TIP = 1.2, X0 = 96, YM = 136, RP = 36, XV = 252, HALF = Math.PI / N;
const inv = (a) => Math.tan(a) - a, B = Math.cos(Math.PI / 9), wide = (r) => HALF / 2 + inv(Math.PI / 9) - (r > B ? inv(Math.acos(B / r)) : 0);   // half a tooth's angle at radius r (pitch radius 1)
const FL = [0.76, 0.94, 1, 1.06, 1.13, TIP].map((r) => [r, wide(r)]), TOOTH = [...FL.map(([r, w]) => [r, -w]), ...FL.map(([r, w]) => [r, w]).reverse()];
const speed = (p) => 0.22 * seg(p, 0.2, 0.24) + 0.78 * (seg(p, 0.5, 0.6) - seg(p, 0.82, 0.89)), set = (p) => 0.56 + 0.16 * seg(p, 0.69, 0.76), push = (p) => 1.6 * speed(p), Q = [0]; for (let i = 0; i < 500; i++) Q.push(Q[i] + speed(i / 500) / 500);
const turn = (p) => { const u = cl(p, 0, 1) * 500, i = Math.min(499, Math.floor(u)); return 74 * lerp(Q[i], Q[i + 1], u - i); }, mod = (a) => ((a % PI2) + PI2) % PI2;
export default {
  id: "gear_pump_relief", kind: "flow", dur: 28, three: "aircraft",
  labels: { "ترسا المضخة": "Pump gears", "جيب زيت": "Pocket of oil", "الوسط مسدود": "Shut in the middle", "السحب": "Suction", "الدفع": "Delivery", "المرشح": "Filter", "المحرك": "Engine", "النابض": "Spring", "الكرة": "Ball", "الزائد": "Surplus", "الضغط": "Pressure", "الدورات": "Engine speed", "الحوض": "Sump" },
  facts: [],
  view(p, C) { const z = seg(p, 0, 0.13); return { only: ["oil_pump_gears", ...(p < 0.045 ? ["oil_pump"] : [])], ghost: ["accessory_housing", "oil_pump"], glow: { oil_pump_gears: C.sys }, cam: { fit: ["oil_pump_gears"], dir: [-1, lerp(0.3, 0.06, z), lerp(0.5, 0.12, z)], k: lerp(5, 1.5, z), fov: 24 } }; },
  over(g, W, H, p, C, env) {
    const T = tags(g, W, H, C, env), z = z1(W, H), f = seg(p, 0.15, 0.19), sx = Math.min(W / 358, z * 1.25);
    if (f < 0.6) { const a = env.at("oil_pump_gears"); if (a) fade(g, 1 - f * 1.7, () => T("ترسا المضخة", a[0], a[1], { at: "b", d: lerp(46, 146, seg(p, 0, 0.13)) * z, c: C.sys })); }
    if (f <= 0) return; g.fillStyle = alpha(C.bg, f); g.fillRect(0, 0, W, H);
    fade(g, f, () => {
      const X = (x) => W / 2 + (x - 179) * sx, Y = (y) => H / 2 + (y - 165) * z, a = turn(p), S = set(p), P = Math.min(push(p), S + 0.02), open = cl((push(p) - S) * 5, 0, 1), low = C.fuel, hi = C.accent, metal = mix(C.panel, C.struct, 0.6), px = X(X0), r = RP * z, R = r * TIP * 1.03;
      const oil = (c) => mix(C.bg, c, 0.5), hot = oil(mix(low, hi, cl(P * 2.6, 0, 1))), F = 9 * z;
      // sump, suction pipe, delivery line, the way back
      tank(g, X(8), Y(268), X(350) - X(8), 46 * z, 0.62, C, low); T.keep([X(8), Y(268), X(350) - X(8), 46 * z]); T("الحوض", X(150), Y(299), { at: "c", raw: false });
      const duct = (q, c) => { line(g, q, C.struct, 2 * F + 4 * z, { cap: "butt" }); line(g, q, c, 2 * F, { cap: "butt" }); }, suck = [[X(22), Y(302)], [X(22), Y(YM)], [px, Y(YM)]], give = [[px, Y(YM)], [X(352), Y(YM)]], back = [[X(XV), Y(YM + 40)], [X(300), Y(YM + 40)], [X(300), Y(288)]];
      duct(back, C.panel); duct(suck, oil(low)); box(g, px - R - 9 * z, Y(YM) - r - R - 9 * z, 2 * R + 18 * z, 2 * (r + R) + 18 * z, R, metal, C.struct); duct([[px - R - 10 * z, Y(YM)], [px, Y(YM)]], oil(low)); duct(give, hot);
      // the bores, the pockets between the teeth, the gears: seen from here the upper one turns with the clock, the lower one against it
      for (const k of [-1, 1]) disc(g, px, Y(YM) + k * r, R, oil(low)); g.fillStyle = oil(low); g.fillRect(px - R * 0.8, Y(YM) - F, R * 0.8, 2 * F); g.fillStyle = hot; g.fillRect(px, Y(YM) - F, R * 0.8, 2 * F);
      for (const k of [-1, 1]) { const cy = Y(YM) + k * r, A = (t) => (k < 0 ? t : HALF - t), pt = (t, d) => [px + Math.cos(t) * d, cy + Math.sin(t) * d];
        for (let i = 0; i < N; i++) { const t = A(a + (2 * i + 1) * HALF), u = mod(k < 0 ? t : -t), out = u < Math.PI / 2 || u > PI2 - 0.45, me = k < 0 && mod(t - a - Math.PI + turn(0.245)) < 2 * HALF * 0.999 && p < 0.5; poly(g, [pt(t, 0), ...[-1, -0.5, 0, 0.5, 1].map((e) => pt(t + e * HALF, R))], me ? (out ? hi : low) : out ? hot : oil(low)); if (me) T.pocket = pt(t, R); }
        const q = []; for (let i = 0; i < N; i++) for (const [d, w] of TOOTH) q.push(pt(A(a + 2 * i * HALF + w), d * r)); poly(g, q, k < 0 ? metal : mix(C.panel, C.struct, 0.75), C.ink, 1.2); disc(g, px, cy, r * 0.34, C.panel, C.muted); line(g, [pt(A(a), r * 0.42), pt(A(a), r * 0.66)], C.ink, 3 * z);
        const w = k < 0 ? [-2.3, -0.9] : [2.3, 0.9], s = []; for (let i = 0; i <= 8; i++) s.push(pt(lerp(...w, i / 8), R + 15 * z)); if (p > 0.22) { line(g, s.slice(0, 8), low, 2.6 * z); arrow(g, ...s[7], ...s[8], low, 2.6 * z, 10 * z); } }
      // the filter's paper in the line, then the valve: seat, ball, spring, screw
      const zg = []; for (let i = 0; i < 9; i++) zg.push([X(186) + (i % 2 ? 7 : -7) * z, Y(YM) + (i / 4 - 1) * F]); line(g, zg, C.ink, 1.8 * z);
      const lift = 13 * open, by = YM + 21 + lift, sc = YM + 92 - 13 * seg(p, 0.69, 0.76); box(g, X(XV) - 17 * z, Y(YM + 10), 34 * z, 92 * z, 4, metal, C.struct); box(g, X(XV) - 12 * z, Y(YM + 22), 24 * z, 72 * z, 0, C.bg); g.fillStyle = hot; g.fillRect(X(XV) - 7 * z, Y(YM + 8), 14 * z, 15 * z);
      if (open > 0.05) { g.fillStyle = alpha(hi, 0.45 * open); g.fillRect(X(XV) - 12 * z, Y(YM + 22), 24 * z, (lift + 6) * z); } g.fillStyle = C.bg; g.fillRect(X(XV) + 11 * z, Y(YM + 31), 8 * z, 18 * z);
      spring(g, X(XV), Y(by + 9), X(XV), Y(sc), 5, 8 * z, C.ink, 2 * z); disc(g, X(XV), Y(by + 1), 10 * z, C.sys, C.ink, 1.4); box(g, X(XV) - 12 * z, Y(sc), 24 * z, 7 * z, 1, C.muted); box(g, X(XV) - 5 * z, Y(sc + 6), 10 * z, 24 * z, 1, C.muted, C.ink, 1);
      // what flows: drops as far apart as the gears have turned
      const go = (q, c, k, a) => fade(g, a, () => pipe(g, q, C, c, 1, k, { w: 0.01, gap: 24 * z, r: 2.8 * z, bare: 1 })), d = a * r * 0.9; go(suck.slice(0, 2).concat([[px - R, Y(YM)]]), C.ink, d, f); go([[px + R * 0.7, Y(YM)], [X(XV), Y(YM)]], C.ink, d, f); go([[X(XV), Y(YM)], [X(340), Y(YM)]], C.ink, d * 0.4, f); go(back, C.hyd, d * 0.6, open);
      dial(g, X(300), Y(54), 34 * z, cl(P, 0, 1), C, {}); const m = lerp(135, 405, S) * Math.PI / 180; line(g, [[X(300) + Math.cos(m) * 27 * z, Y(54) + Math.sin(m) * 27 * z], [X(300) + Math.cos(m) * 40 * z, Y(54) + Math.sin(m) * 40 * z]], C.sys, 4 * z);
      box(g, X(168), Y(46), 70 * sx, 7 * z, 3, C.line); box(g, X(168), Y(46), 70 * sx * speed(p), 7 * z, 3, C.ink);
      T.keep([px - R - 9 * z, Y(YM) - r - R - 9 * z, 2 * R + 18 * z, 2 * (r + R) + 18 * z]); T.keep([X(300) - 40 * z, Y(14), 80 * z, 80 * z]); T.keep([X(XV) - 17 * z, Y(YM + 10), 34 * z, 92 * z]);
      T("الدورات", X(203), Y(34), { at: "c", c: C.muted }); T("الضغط", X(300), Y(101), { at: "c", w: 700 }); T("المرشح", X(186), Y(YM + 26), { at: "c", c: C.muted }); T("المحرك", X(328), Y(YM + 24), { at: "c", c: C.muted });
      if (p < 0.4 && T.pocket) T("جيب زيت", ...T.pocket, { at: "trb", d: 14 * z, c: low, w: 700 }); if (p > 0.4 && p < 0.52) { disc(g, px, Y(YM), 12 * z, null, C.ink, 2 * z); line(g, [[px + 9 * z, Y(YM + 9)], [X(196), Y(YM + 50)]], C.ink, 1.4 * z); T("الوسط مسدود", X(196), Y(YM + 58), { at: "c", w: 700 }); }
      if (p > 0.5) T("النابض", X(XV) - 17 * z, Y(YM + 70), { at: "l", d: 8 * z, c: C.ink }); if (open > 0.3) T("الزائد", X(300) + 10 * z, Y(YM + 78), { at: "rl", d: 6 * z, c: C.hyd });
    });
  },
};
