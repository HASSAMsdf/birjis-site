// E075: water is heavier than fuel and settles over the drain; the cup shows it as a layer under the blue fuel; the same point is sampled again until it is clean; on a slope the water lies away from the drain and the sample is
// clean though the tank is not; then every other point: the other wing, the reservoir under the fuselage, the strainer.
import { cl, seg, lerp, alpha, mix, split, fit, z1, tags, line, poly, disc, box, arrow, at, fade, badge, spring, D2R } from "../draw.js";
// the samples taken: emptied, filled from .. to, how much of it is water
const S = [[0, 0.27, 0.36, 0.36], [0.47, 0.5, 0.56, 0.13], [0.585, 0.605, 0.655, 0], [0.7, 0.755, 0.805, 0]], WAT = "#CDEBEE";
const cup = (p) => { let i = 0; S.forEach((s, k) => { if (p >= s[0]) i = k; }); const s = S[i], f = seg(p, s[1], s[2]), old = i ? S[i - 1] : null; return p < s[1] && old ? { l: 1 - seg(p, s[0], s[0] + 0.015), w: old[3], push: 0 } : { l: f, w: s[3], push: seg(p, s[1] - 0.02, s[1]) - seg(p, s[2], s[2] + 0.015) }; };
const two = (W, H) => split(W, H, W > H * 1.35 ? 0.54 : 0.46);
export default {
  id: "fuel_sampling", kind: "model", dur: 26, three: "aircraft",
  labels: { "ماء": "Water", "وقود أزرق": "Blue fuel", "حد واضح": "Clear line", "صمام التصريف": "Drain valve", "العينة": "Sample", "أرض مائلة": "Sloping ground", "الجناح الأيمن": "Right wing", "الجناح الأيسر": "Left wing", "الخزان الاحتياطي": "Reservoir tank", "المصفاة": "Strainer" },
  facts: [],
  rect: (W, H) => two(W, H)[0],
  view: (p, C) => ({ ghost: "rest", glow: { fuel_tank: C.fuel, fuel_sampler_drain: C.accent, fuel_reservoir_tank: p > 0.9 ? C.accent : C.fuel, fuel_strainer: p > 0.935 ? C.accent : C.fuel }, cam: { fit: ["fuel_tank", "nose_wheel_tire"], dir: [1, 0.02, -0.7], k: 0.8, fov: 28 } }),
  over(g, W, H, p, C, env) {
    const [, B] = two(W, H), z = z1(W, H), T = tags(g, W, H, C, env), wide = B[0] > 0, c = C.fuel, all = seg(p, 0.83, 0.86), c1 = cup(p), blue = alpha(c, 0.62);
    line(g, wide ? [[B[0], 12], [B[0], H - 12]] : [[12, B[1]], [W - 12, B[1]]], C.line, 1);
    // the drain points on the aircraft, in the order they are sampled
    const r = env.at("fuel_sampler_drain", "R"), st = env.at("fuel_strainer"), rs = env.at("fuel_reservoir_tank"), m = env.at("fuel_sampler_drain", "L"), e = r ? rs[1] - r[1] : 0, sd = r && [st[0] - 0.05 * e, st[1] + 0.15 * e], pts = r ? [r, [1.876 * m[0] - 0.876 * sd[0], 1.876 * m[1] - 0.876 * sd[1]], rs, sd] : []; const t0 = [0, 0.86, 0.895, 0.93];
    pts.forEach((q, i) => { const a = i ? seg(p, t0[i], t0[i] + 0.015) : 1; if (a > 0.02) fade(g, a, () => { disc(g, ...q, 5 * z, null, C.accent, 2.6); if (all > 0.5) badge(g, i + 1, q[0] + (i === 3 ? -16 : 16) * z, q[1] + 9 * z, 9 * z, C); }); }); if (r && all < 0.3) T("صمام التصريف", ...r, { at: "bBr", d: 16 * z, c: C.accent, lead: true });
    const glass = (x, y, w, h, lv, wt, u) => { const k = h * 0.9 * lv, kw = Math.min(k, h * 0.9 * wt); g.fillStyle = blue; g.fillRect(x, y + h - k, w, k - kw); if (kw > 0.5) { g.fillStyle = alpha(WAT, 0.92); g.fillRect(x, y + h - kw, w, kw); line(g, [[x, y + h - kw], [x + w, y + h - kw]], C.ink, 1.6); } line(g, [[x, y], [x, y + h], [x + w, y + h], [x + w, y]], C.ink, u); return y + h - kw; };
    if (all < 0.98) fade(g, 1 - all, () => {
      const b1 = wide ? [B[0], B[1], B[2], B[3] * 0.56] : [B[0], B[1], B[2] * 0.62, B[3]], b2 = wide ? [B[0], B[1] + B[3] * 0.56, B[2], B[3] * 0.44] : [B[0] + B[2] * 0.62, B[1], B[2] * 0.38, B[3]], F = fit(b1, 74, 67, 5), { s } = F, ti = seg(p, 0.69, 0.74), o = F.P(37, 58);
      // the tank cut open. On level ground its lowest place is over the drain; on a slope the water runs to the other corner
      const tank = [[4, 6], [70, 6], [70, 23], [37, 27], [4, 23]], ang = 14 * ti * D2R, sh = 7.5 * ti; if (ti > 0.1) { line(g, [[o[0] - 34 * s, o[1] - 34 * s * Math.tan(ang)], [o[0] + 34 * s, o[1] + 34 * s * Math.tan(ang)]], C.muted, 2.4); T("أرض مائلة", o[0] - 20 * s, o[1] - 5 * s, { at: "t", d: 5 }); }
      const left = p < 0.69 ? 1 - 0.68 * seg(p, 0.27, 0.36) - 0.32 * seg(p, 0.5, 0.56) : ti, set = p < 0.69 ? seg(p, 0.03, 0.2) : 1;
      at(o[0], o[1], ang, () => { const P = (x, y) => [(x - 37) * s, (y - 58) * s], Q = (a) => a.map((q) => P(...q)); g.save(); g.beginPath(); Q(tank).forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.clip(); g.fillStyle = alpha(c, 0.5); const L = P(0, 9), sl = -Math.tan(ang) * 40 * s; g.beginPath(); g.moveTo(L[0] - 9, L[1] - sl - 0); g.lineTo(L[0] + 80 * s, L[1] - sl * -1); g.lineTo(...P(80, 40)); g.lineTo(...P(-5, 40)); g.fill();
        // the water that lies at the bottom
        const wh = 3.6 * left * set; if (wh > 0.1) { if (p < 0.69) poly(g, Q([[37 - wh * 8.25, 27 - wh], [37 + wh * 8.25, 27 - wh], [37, 27.4]]), WAT); else { const e = 3.5 * left; poly(g, Q([[70.5, 22.9 - e], [70.5, 23], [70 - 7.8 * e, 23.2 + 0.945 * e]]), WAT); } }
        if (p < 0.24) for (let i = 0; i < 9; i++) { const h = cl((p * 6 - i * 0.09) % 1.0, 0, 1), y0 = 9 + (i * 5) % 6, x0 = 14 + (i * 23) % 48; if (h > 0 && h < 1) disc(g, ...P(lerp(x0, 37 + (x0 - 37) * 0.45, h * h), lerp(y0, 25, h)), 0.95 * s, alpha(WAT, 1 - 0.8 * set)); } g.restore();
        line(g, Q([...tank, tank[0]]), C.struct, 1.8 * s);
        // the drain valve, and the small cup whose pin pushes it open
        const pu = c1.push, G = P(33.6, 26); box(g, ...G, 6.8 * s, 6 * s, s, mix(C.panel, C.struct, 0.6), C.ink, 1.4); g.fillStyle = C.bg; g.fillRect(...P(36, 25.6), 2 * s, 6.8 * s); spring(g, ...P(37, 25), ...P(37, 28.6 - 1.6 * pu), 3, 2 * s, C.muted, 1.4); g.fillStyle = C.accent; g.fillRect(...P(35.2, 28.8 - 1.8 * pu), 3.6 * s, 1.3 * s);
      }, g);
      const pu = c1.push, dy = 5 * (1 - pu), P = (x, y) => F.P(x + sh, y + ti * 0.7), cx = P(30, 34 + dy), w8 = (S.find((q) => p < q[2] + 0.02) || S[3]); line(g, [P(37, 46 + dy), P(37, 31.6 + dy)], C.ink, s); if (pu > 0.5) for (let i = 0; i < 5; i++) { const h = (p * 60 + i / 5) % 1; disc(g, ...P(38.6 + h * 1.2, 32 + h * 9), 0.9 * s, seg(p, w8[1], w8[2]) < w8[3] ? WAT : mix(c, C.ink, 0.3)); }
      glass(cx[0], cx[1], 14 * s, 18 * s, c1.l * 0.62, c1.w * 0.62, 1.8);
      if (p < 0.3 && set > 0.4) T("ماء", ...F.P(27, 25), { at: "b", d: 8 * s, c: WAT, lead: true }); if (ti > 0.7) T("ماء", ...F.P(65, 30), { at: "bB", d: 7 * s, c: WAT, lead: true }); if (p > 0.24) T("وقود أزرق", ...F.P(37 + sh, 16), { at: "c", d: 0, c, bg: null });
      // the sample held up to the light, large
      const h = Math.min(b2[3] * 0.66, b2[2] * 0.9), w = h * 0.62, x = b2[0] + (b2[2] - w) / 2 - (wide ? w * 0.2 : 0), y = b2[1] + (b2[3] - h) / 2 + 7 * z; box(g, x - 9 * z, y - 9 * z, w + 18 * z, h + 17 * z, 8 * z, alpha(C.ink, 0.1)); const ly = glass(x, y, w, h, c1.l, c1.w, 3); T("العينة", x + w / 2, y - 9 * z, { at: "t", d: 3, c: C.muted });
      if (c1.l > 0.9 && c1.w && p < 0.58) { T("ماء", x + w / 2, (ly + y + h) / 2, { at: c1.w > 0.2 ? "c" : "r", d: c1.w > 0.2 ? 0 : w / 2 + 6, c: c1.w > 0.2 ? C.bg : WAT, bg: null }); if (c1.w > 0.2) T("حد واضح", x + w / 2, ly, { at: "t", d: 5, c: C.ink, bg: null }); }
    });
    // every point has its own cup
    if (all > 0.02) { const n = 4, cw = B[2] / (wide ? 2 : n), ch = wide ? B[3] / 2 : B[3], h = Math.min(ch * 0.5, cw * 0.72), w = h * 0.66; ["الجناح الأيمن", "الجناح الأيسر", "الخزان الاحتياطي", "المصفاة"].forEach((t, i) => { const X = B[0] + cw * ((wide ? i % 2 : i) + 0.5), Y = B[1] + ch * ((wide ? i >> 1 : 0) + 0.5), a = i ? seg(p, t0[i], t0[i] + 0.012) : all; fade(g, a, () => { const f = i ? seg(p, t0[i] + 0.008, t0[i] + 0.034) : 1; glass(X - w / 2, Y - h / 2, w, h, f, i === 3 ? 0.26 : 0, 2.6); badge(g, i + 1, X, Y - h / 2 - 15 * z, 10 * z, C); }); if (a > 0.6) T(t, X, Y + h / 2, { at: "b", d: 6, c: i === 3 ? C.accent : C.ink, mw: cw - 6 }); }); }
  },
};
