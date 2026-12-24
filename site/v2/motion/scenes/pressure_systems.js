// P139: a high and a low on a map that lies on the ground, northern hemisphere, north away from the eye (AWH p. 10-7, 10-8 and 12-6, fig. 10-11 and 12-5; PHAK p. 12-7). Closed isobars; over the high the air sinks, the cloud goes,
// and it leaves near the ground clockwise; it goes into the low anticlockwise, rises there, cools, makes cloud and rain. Then the pattern moves east (AWH p. 11-9) over the field where the aircraft stands: its pressure falls first (PHAK p. 12-5).
import { seg, lerp, alpha, mix, z1, tags, sky, sun, cloud, rain, side, ground, line, arrow, box, label, poly, disc, fade } from "../draw.js";
export default {
  id: "pressure_systems", kind: "diagram", dur: 30,
  labels: { "ضغط مرتفع": "High pressure", "ضغط منخفض": "Low pressure", "خط الضغط المتساوي": "Isobar", "هواء ينزل": "Air sinks", "هواء يصعد": "Air rises", "مع عقارب الساعة": "Clockwise", "عكس عقارب الساعة": "Counterclockwise", "الضغط في المطار": "Pressure at the airport", "الشمال": "North" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), ch = seg(p, 0.75, 0.79), gy = H * lerp(0.7, 0.58, ch), RX = Math.min(W * 0.235, H * 0.52), RY = Math.min(RX * 0.52, H * 0.16), mv = seg(p, 0.79, 0.965), xf = W * 0.73, D = W * 0.46 * mv, xh = xf + D, xl = W * 0.27 + D, top = H * 0.2;
    const sink = seg(p, 0.17, 0.23), inw = seg(p, 0.37, 0.43), up = seg(p, 0.56, 0.62), hz = gy - RY * 1.55;
    sky(g, 0, 0, W, hz, C); g.fillStyle = mix(C.bg, C.hyd, 0.17); g.fillRect(0, hz, W, H - hz); line(g, [[0, hz], [W, hz]], mix(C.bg, C.hyd, 0.45), 1.5); fade(g, 1 - mv, () => sun(g, W * 0.9, H * 0.1, 13 * z, C));
    // the map: closed isobars, the letters of the chart
    const ring = (x, r, c, w, d) => { const q = []; for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2, k = r * (1 + 0.05 * Math.sin(2 * a + 1)); q.push([x + Math.cos(a) * RX * k, gy + Math.sin(a) * RY * k]); } poly(g, q, alpha(d, 0.1)); line(g, q, c, w, { close: true }); };
    for (const [x, d] of [[xh, C.accent], [xl, C.ctrl]]) for (const r of [1.02, 0.72, 0.42]) ring(x, r, alpha(d, 0.75), p < 0.17 ? 2 : 1.3, d);
    if (xh < W - 14 * z) label(g, "H", xh, gy, { s: 25 * z, w: 700, mono: true, c: C.accent }); label(g, "L", xl, gy, { s: 25 * z, w: 700, mono: true, c: C.ctrl });
    if (ch < 0.98) fade(g, 1 - ch, () => { const x = W / 2, y = H - 8 * z; arrow(g, x, y, x, y - 24 * z, C.muted, 2.2 * z, 8 * z); T("الشمال", x, y - 12 * z, { at: "r", d: 8 * z, c: C.muted, s: 12, bg: null }); });
    // the air: arms round the centre, on each arm pieces one behind the other; s the place on the way (0..1). High: down the column, then out along the ground clockwise. Low: in along the ground anticlockwise, then up
    const place = (hi, s, f) => { const v = hi ? (s - 0.4) / 0.6 : s / 0.6, w = Math.max(0, Math.min(1, v)), r = hi ? lerp(0.32, 1.1, w) : lerp(1.1, 0.32, w), a = f + (hi ? 2.3 * w : -2.3 * w), h = hi ? Math.max(0, 1 - s / 0.4) : Math.max(0, (s - 0.6) / 0.4), x = hi ? xh : xl; return [x + Math.cos(a) * RX * r, gy + Math.sin(a) * RY * r - h * (gy - top)]; };
    const flow = (hi, on, from, to, c) => { if (on < 0.02) return; for (let k = 0; k < 7; k++) for (let i = 0; i < 7; i++) { const s = ((i + (k * 4 % 7) / 7) / 7 + p * 5) % 1, f = k / 7 * Math.PI * 2; if (s < from + 0.075 || s > to) continue; const q = [0.075, 0.05, 0.025, 0].map((d) => place(hi, s - d, f)), e = on * Math.min(1, (1 - s) * 12); line(g, q.slice(0, 3), alpha(c, e), 2.2 * z); arrow(g, ...q[2], ...q[3], alpha(c, e), 2.2 * z, 8 * z); const [u, v] = q.slice(2), A = Math.atan2(v[1] - u[1], v[0] - u[0]); line(g, [-0.6, 0, 0.6].map((d) => (d ? [v[0] - Math.cos(A + d) * 5.5 * z, v[1] - Math.sin(A + d) * 5.5 * z] : v)), alpha(c, e), 2 * z); } };
    const dim = (on, since) => on * (p > since && p < 0.75 ? 0.4 : 1);
    flow(true, dim(sink, 0.37), 0, 1, C.accent); flow(false, dim(inw, 0.56), 0, 0.6, C.ctrl); flow(false, up, 0.6, 1, C.sys);
    // the field that waits for them: a strip and the parked aircraft
    const fy = gy + RY * 0.86, L = Math.min(66 * z, W * 0.2); if (ch > 0.02) fade(g, ch, () => { poly(g, [[xf - L * 0.85, fy + 5 * z], [xf + L * 0.75, fy + 5 * z], [xf + L * 0.68, fy - 4 * z], [xf - L * 0.72, fy - 4 * z]], mix(C.panel, C.struct, 0.6)); side(g, xf, fy - ground(L) + 1, L, 0, C); });
    if (p < 0.33) fade(g, 1 - seg(p, 0.22, 0.32), () => cloud(g, xh, H * 0.19, 66 * z, C));   // the cloud over the high goes as the air sinks
    if (up > 0.02) { const r = seg(p, 0.65, 0.7); if (r > 0.02) fade(g, r, () => rain(g, [xl - 50 * z, H * 0.2, 100 * z, (gy - H * 0.2) * 0.86], p * 900, alpha(C.ctrl, 0.8), { a: 1.57, n: 42, len: 11 })); cloud(g, xl, H * 0.16, lerp(20, 138, seg(p, 0.6, 0.7)) * z, C, { dark: true }); }
    for (const x of [xh, xl]) T.keep([x - 14 * z, gy - 14 * z, 28 * z, 28 * z]);
    if (p < 0.17) { T("ضغط مرتفع", xh, gy - RY * 1.05, { at: "t", d: 8, c: C.accent, w: 700 }); T("ضغط منخفض", xl, gy - RY * 1.05, { at: "t", d: 8, c: C.ctrl, w: 700 }); T("خط الضغط المتساوي", xl - RX * 0.1, gy + RY * 1.02, { at: "b", d: 11 * z, lead: true, mw: W * 0.44 }); }
    else if (p < 0.37) { T("هواء ينزل", xh - RX * 0.3, H * 0.4, { at: "l", d: 12 * z, c: C.accent, w: 700 }); T("مع عقارب الساعة", xh, gy + RY * 1.1, { at: "b", d: 8 * z, c: C.accent, w: 700, mw: W * 0.42 }); }
    else if (p < 0.56) T("عكس عقارب الساعة", xl, gy + RY * 1.1, { at: "b", d: 8 * z, c: C.ctrl, w: 700, mw: W * 0.44 });
    else if (p < 0.75) T("هواء يصعد", xl + RX * 0.32, H * 0.42, { at: "r", d: 14 * z, c: C.sys, w: 700 });
    // the field's own trace: the pressure against time while the pattern goes over it
    if (ch > 0.02) fade(g, ch, () => { const x0 = 12 * z, w = W - 24 * z, y0 = H * 0.8, h = H * 0.17; box(g, x0, y0, w, h, 6, alpha(C.bg, 0.86), C.muted, 1.2); for (let i = 1; i < 4; i++) line(g, [[x0 + 5, y0 + h * i / 4], [x0 + w - 5, y0 + h * i / 4]], alpha(C.line, 0.9), 1);
      const f = (u) => 0.16 + 0.66 * seg(u, 0.1, 0.95), u = mv * 0.999 + 0.001, q = []; for (let i = 0; i <= 40; i++) { const v = Math.min(u, i / 40); q.push([x0 + 8 + v * (w - 22), y0 + h * f(v)]); } line(g, q, C.accent, 3 * z); const e = q[40]; disc(g, e[0], e[1], 4.5 * z, C.accent); label(g, env.t("الضغط في المطار"), x0 + 12 * z, y0 + h * 0.76, { s: T.fs, w: 700, a: "left", bg: C.bg }); });
  },
};
