// E099: the same engine fire against the same wall, one trial after another (each trial starts anew; the picture does not say which of the poor closures fails sooner). A whole wall keeps the fire in the engine compartment;
// a hole closed with ordinary silicone lets smoke and flame through to the pilot's legs; an aluminium patch melts before the steel does; an approved fireproof closure holds. Last, the inspection: every hole, from both sides.
// Sources: FAA-H-8083-31B ch. 17, FAA-H-8083-32B ch. 8 (seal all openings in the firewall), the lesson's own text. Nose to the left.
import { seg, lerp, alpha, mix, split, fit, z1, tags, line, poly, disc, box, curve, tick, cross, fade } from "../draw.js";
const two = (W, H) => (W > H * 2 ? split(W, H, 0.38) : [[0, 0, W, H * 0.33], [0, H * 0.33, W, H * 0.67]]), RUN = [0, 0.2, 0.4, 0.6, 0.8, 1.2];
export default {
  id: "firewall_hole", kind: "model", dur: 25, three: "aircraft",
  labels: { "الجدار الناري": "Firewall", "حجرة المحرك": "Engine compartment", "المقصورة": "Cabin", "سيليكون عادي": "Ordinary silicone", "رقعة ألومنيوم": "Aluminum patch", "ختم معتمد مانع للحريق": "Approved fireproof seal", "سلك": "Wire", "دخان ولهب": "Smoke and flame", "ثقب غير مختوم": "Unsealed hole", "ضوء": "Light", "ساقا الطيار": "Pilot's legs", "من الجهتين": "From both sides" },
  facts: [],
  rect: (W, H) => two(W, H)[0],
  view: (p, C) => ({ ghost: "rest", solid: ["engine_mount", "crankcase", "cylinder_assembly", "rudder_pedals"], glow: { firewall: C.accent }, cam: { fit: ["firewall", "crankcase"], dir: [-0.55, 0.3, -1], k: 1.35, fov: 26 } }),
  over(g, W, H, p, C, env) {
    const B = two(W, H)[1], z = z1(W, H), T = tags(g, W, H, C, env), n = RUN.findIndex((a, i) => p < RUN[i + 1]), u = (p - RUN[n]) / 0.2, F = fit(B, 16, 9.6, 4), s = F.s, P = (x, y) => F.P(x + 8, y + 5), steel = mix(C.panel, C.struct, 0.85), D = p * 60; g.lineJoin = "round";
    const E = (q, c, w, o) => line(g, q.map((v) => P(...v)), c, w * z, o), Q = (x, y, w, h, f, e, r = 2) => box(g, ...P(x, y), s * w, s * h, r, f, e, 1.3), N = (t, x, y, at, d, c = C.muted, o) => T(t, ...P(x, y), { at, d, c, ...o });
    line(g, B[0] ? [[B[0], 10], [B[0], H - 10]] : [[10, B[1]], [W - 10, B[1]]], C.line, 1); g.fillStyle = alpha(C.struct, 0.1); g.fillRect(B[0], P(0, -4)[1], P(0, 0)[0] - B[0], 8 * s);
    const fire = n < 4 ? seg(u, 0.12, 0.3) * (1 - (n < 3 ? seg(u, 0.985, 1) : 0)) : 0, br = n === 1 || n === 2 ? seg(u, 0.4, 0.62) : 0, gone = seg(br, 0, 0.7);
    // smoke first, then the wall in front of it, then the pilot's legs on the pedals
    const puff = (x, y, r, a, c = C.muted) => disc(g, ...P(x, y), s * r, alpha(c, a)); if (br > 0) for (let i = 0; i < 16; i++) { const t = (i / 16 + D * 0.03) % 1, k = Math.max(0, br * 1.25 - t); if (k > 0) puff(0.4 + t * 6.6, 0.1 - t * t * 3.4 + Math.sin(i * 2.3) * 0.7 * t, 0.5 + 1.05 * t, 0.3 * Math.min(1, k * 4) * (1 - t * 0.55)); }
    const flame = (x, y, h, w, a, i) => { const t = Math.sin(D * 1.3 + i * 1.9) * 0.14, q = [[0, 0], [-0.5, -0.24], [-0.42, -0.55], [-0.12 + t, -1], [0.1 + t, -0.68], [0.3 + t * 1.6, -0.84], [0.5, -0.3], [0, 0]], c = Math.cos(a), d = Math.sin(a); for (const [k, col] of [[1, C.power], [0.6, C.caution]]) poly(g, curve(q.map(([m, b]) => { const X = m * w * k, Yy = b * h * k; return P(x + X * c - Yy * d, y + X * d + Yy * c); }), 5), alpha(col, 0.85)); };
    Q(-7.6, 0.4, 3.6, 2, steel, C.muted, 5); for (let i = 0; i < 5; i++) Q(-7.3 + i * 0.68, -0.5, 0.42, 0.9, steel, C.muted); E([[-4, 1.4], [-0.5, 1.4]], C.muted, 3); E([[-4, 2.1], [-0.5, 2.1]], C.muted, 3);
    if (fire > 0.02) for (let i = 0; i < 6; i++) flame(-6.7 + i * 1.12, 3.8, (3 + 1.3 * Math.sin(i * 2.4 + D) + (i > 3 ? 1.4 : 0)) * fire, 1.5, 0.1, i);
    if (br > 0.45) flame(0, 0.1, 3.1 * seg(br, 0.45, 1), 1.5, Math.PI / 2 - 0.12, 9);
    const leg = mix(C.panel, C.ctrl, 0.65); if (n < 4) { E([[7.9, -0.6], [5.2, -1.5], [3.9, 2.5]], leg, 15); E([[4.1, 2.75], [3, 2.3]], C.ink, 8); E([[2.5, 0.9], [2.7, 3.2], [3.4, 3.8]], C.struct, 4); } line(g, [[B[0] + 2, P(0, 4)[1]], [B[0] + B[2] - 2, P(0, 4)[1]]], C.muted, 2 * z);
    // the wall: whole, with one hole, or with the ways through it that the inspection looks at
    const holes = n === 0 ? [] : n < 4 ? [[0, 0.62]] : [[-3, 0.42], [-1.55, 0.42], [0.3, 0.42], [2.3, 0.42]]; let y0 = -4; for (const [y, r] of [...holes, [4, 0]]) { Q(-0.24, y0, 0.48, y - r - y0, steel, C.ink, 0); y0 = y + r; }
    const wire = (y) => E([[-4.6, y + 0.9], [-2.6, y + 0.1], [0, y], [1.6, y], [2.6, y - 0.8], [4, y - 1]], C.ctrl, 3.4), seal = (y, r) => { Q(-0.55, y - r - 0.22, 1.1, 0.4, C.hyd, C.ink); Q(-0.55, y + r - 0.18, 1.1, 0.4, C.hyd, C.ink); Q(-0.3, y - r, 0.6, 2 * r, alpha(C.hyd, 0.75)); };
    if (n > 0 && n < 4) {
      if (n === 1) { fade(g, 1 - gone, () => { for (const [x, y, r] of [[-0.35, -0.35, 0.5], [-0.35, 0.4, 0.5], [0.35, -0.3, 0.45], [0.35, 0.4, 0.45], [0, 0, 0.6]]) disc(g, ...P(x, y + gone * 0.5), s * r, mix(C.ink, C.panel, 0.25 + 0.4 * gone)); }); fade(g, gone, () => { for (const [x, y, r] of [[-0.42, -0.72, 0.24], [0.42, -0.74, 0.2], [-0.45, 0.72, 0.3], [0.44, 0.74, 0.24], [-0.5, 1.5, 0.17], [-0.7, 3.78, 0.24]]) disc(g, ...P(x, y), s * r, C.struct, C.bg, 1); }); }
      if (n === 2) { const m = gone; if (m < 1) { poly(g, [[-0.62, -1.4], [-0.3, -1.4], [-0.3, -0.7], [-0.3, 1.4], [-0.62 - 0.3 * m, 1.4 + 0.5 * m], [-0.75 - 0.4 * m, 0.4 + 0.6 * m]].map((v) => P(...v)), alpha(mix(C.ink, C.power, 0.55 * m), 1 - m * 0.75), C.ink, 1); } if (m > 0.15) for (let i = 0; i < 4; i++) disc(g, ...P(-0.6 - 0.12 * i, lerp(0.3, 3.7, Math.min(1, m * 1.2 - i * 0.14 > 0 ? m * 1.2 - i * 0.14 : 0))), s * 0.17, mix(C.ink, C.power, 0.4)); Q(-0.62, -1.4, 0.36, 0.55, C.ink, C.bg); Q(-0.62, 0.95, 0.36, 0.5, C.ink, C.bg); }
      if (n === 3) seal(0, 0.62); if (n !== 2) wire(0);
    }
    if (n === 4) { const look = seg(u, 0.35, 0.6), ok = (i) => seg(u, 0.08 + i * 0.08, 0.16 + i * 0.08); holes.forEach(([y, r], i) => { if (i !== 2) { seal(y, r); E([[-3.6, y + 0.2], [0, y], [1.6, y]], i === 3 ? C.fuel : C.struct, i === 3 ? 5 : 3.4); if (ok(i) > 0.5) tick(g, ...P(2.15, y), 6.5 * z, C); } else wire(y); });
      if (look > 0) fade(g, look, () => { poly(g, [P(-5, 0.2), P(-0.24, -0.45), P(-0.24, 1.05), P(-5, 0.4)], alpha(C.accent, 0.35)); poly(g, [P(0.1, -0.1), P(5.6, 0), P(5.6, 0.75), P(0.1, 0.7)], alpha(C.accent, 0.4)); Q(-6.6, -0.05, 1.1, 0.7, C.accent, C.ink); Q(-7.6, 0.08, 1.1, 0.44, C.struct, C.ink); disc(g, ...P(0, 0.3), s * 0.95, null, C.power, 3 * z);
        poly(g, curve([[5.5, 0.36], [6.5, -0.3], [7.6, 0.36], [6.5, 1], [5.5, 0.36]]).map((v) => P(...v)), C.ink); disc(g, ...P(6.35, 0.36), s * 0.52, C.ctrl); disc(g, ...P(6.25, 0.36), s * 0.24, C.bg); });
      if (look > 0.8) { N("ثقب غير مختوم", 0.75, 1.35, "r", 4 * z, C.power); N("ضوء", -6.6, -0.2, "t", 5, C.accent); N("من الجهتين", 6.5, -0.45, "t", 5, C.accent); } }
    T.keep([...P(-0.4, -4), 0.8 * s, 8 * s]); N("حجرة المحرك", -4.4, -4, "b", 4); if (br < 0.5) N("المقصورة", 5, -4, "b", 4); if (n === 0) { N("الجدار الناري", 0.3, -2.2, "r", 8, C.ink); N("ساقا الطيار", 6.5, 0.3, "b", 4, C.ctrl); }
    if (n === 1) { if (u < 0.4) N("سلك", 3.4, -1, "t", 6, C.ctrl); N("سيليكون عادي", -0.6, -0.9, "lt", 8, C.ink); } if (n === 2) N("رقعة ألومنيوم", -0.6, -1.3, "lt", 8, C.ink); if (n === 3) N("ختم معتمد مانع للحريق", -0.6, -1, "lt", 8, C.hyd); if (br > 0.9) N("دخان ولهب", 4.6, -4, "b", 4, C.power);
    if (n < 4 && u > 0.7) (br ? cross : tick)(g, ...P(1.3, -3.4), 9 * z, C);
  },
};
