// P242: the ADF needle and the one sum. IFH p. 9-4: heading 045 + relative bearing 135 = 180 to the station. The airplane turns on the spot: the heading grows, the needle falls back by the same amount, the sum stays, because the
// station did not move. Then the same station in a crosswind: homing (needle on 000, the curved path of pursuit, integrated) and tracking (nose into the wind, needle off by the same angle, a straight path).
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, top, line, arrow, disc, box, poly, label, land, wind, curve, fade, plane, D2R, PI2 } from "../draw.js";
const WCA = 25, K = Math.sin(WCA * D2R), HOME = (() => { const q = [[0, 1]]; let x = 0, y = 1; for (let i = 0; i < 4000; i++) { const r = Math.hypot(x, y); if (r < 0.06) break; x += (K - x / r) * 0.0016; y -= (y / r) * 0.0016; if (i % 8 === 0) q.push([x, y]); } return q; })();
const d3 = (v) => String(((Math.round(v) % 360) + 360) % 360).padStart(3, "0");
export default {
  id: "needle_sum", kind: "flight", dur: 26,
  labels: { "الشمال": "North", "المنارة": "Beacon", "الاتجاه": "Heading", "السمت النسبي": "Relative bearing", "السمت إلى المحطة": "Bearing to station", "الريح": "Wind", "الإبرة": "Needle", "زاوية التصحيح": "Correction angle" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), wide = W / H > 1.35, m = wide ? [0, 0, W * 0.6, H] : [0, 0, W, H * 0.6], v = wide ? [m[2], 0, W - m[2], H] : [0, m[3], W, H - m[3]];
    const cx = m[0] + m[2] * 0.46, y0 = m[1] + m[3] * 0.27, D = m[3] * 0.62, S = [cx, y0 + D], fly = p > 0.54, trk = p > 0.77;
    // where the airplane is and where its nose points
    let x = 0, y = 1, h = 45 + 135 * seg(p, 0.37, 0.48); if (fly && !trk) { const i = segLin(p, 0.57, 0.75) * (HOME.length - 1), a = HOME[Math.floor(i)], b = HOME[Math.min(HOME.length - 1, Math.floor(i) + 1)]; x = lerp(a[0], b[0], i % 1); y = lerp(a[1], b[1], i % 1); h = Math.atan2(-x, -y) / D2R; } if (trk) { y = 1 - 0.8 * segLin(p, 0.82, 0.96); h = 180 + WCA * seg(p, 0.775, 0.815); }
    h = (h + 360) % 360; const P = [cx + x * D, y0 + (1 - y) * D], brg = (Math.atan2(S[0] - P[0], P[1] - S[1]) / D2R + 360) % 360, rb = (Math.round(brg) - Math.round(h) + 360) % 360, L = m[3] * (wide ? 0.21 : 0.23), q = (d, r, c = P) => [c[0] + r * Math.sin(d * D2R), c[1] - r * Math.cos(d * D2R)];
    // the land, the beacon and its waves to every side
    g.save(); g.beginPath(); g.rect(...m); g.clip(); land(g, m[0], m[1] - 3, m[2], m[3] + 6, C); for (const [a, b, c, d] of [[0.03, 0.08, 0.2, 0.2], [0.74, 0.12, 0.22, 0.24], [0.7, 0.62, 0.17, 0.2], [0.06, 0.6, 0.18, 0.24]]) { g.fillStyle = alpha(C.hyd, 0.12); g.fillRect(m[0] + a * m[2], m[1] + b * m[3], c * m[2], d * m[3]); }
    line(g, curve([[m[0] - 9, m[1] + m[3] * 0.5], [m[0] + m[2] * 0.25, m[1] + m[3] * 0.46], [m[0] + m[2] * 0.62, m[1] + m[3] * 0.58], [m[0] + m[2] + 9, m[1] + m[3] * 0.5]], 8), mix(C.bg, C.ctrl, 0.5), 5 * z);
    for (let i = 0; i < 4; i++) { const u = (p * 9 + i / 4) % 1; disc(g, ...S, D * (0.06 + 0.62 * u), null, alpha(C.sys, 0.5 * (1 - u)), 2); }
    if (fly) wind(g, [m[0] - 15, m[1], m[2] + 33, m[3]], 0, p * 900, alpha(C.ctrl, 0.55), { n: 23, len: 16 });
    // the direct line, and the two paths
    if (fly) { line(g, [[cx, y0], S], alpha(C.ink, 0.75), 1.8, { dash: [7, 6] }); const n = trk ? HOME.length : Math.floor(segLin(p, 0.57, 0.75) * (HOME.length - 1)) + 1, w = HOME.slice(0, n).map(([a, b]) => [cx + a * D, y0 + (1 - b) * D]); if (w.length > 1) line(g, w, trk ? alpha(C.muted, 0.8) : C.accent, trk ? 2.6 : 3.6, trk ? { dash: [3, 5] } : {}); if (trk) { line(g, [[cx, y0], P], C.hyd, 4); const e = HOME[Math.floor(HOME.length * 0.55)]; plane(g, cx + e[0] * D, y0 + (1 - e[1]) * D, Math.atan2(e[1], -e[0]), 7 * z, alpha(C.muted, 0.9)); } }
    const tw = 15 * z; line(g, [[S[0], S[1]], [S[0], S[1] - tw * 1.5]], C.ink, 2.4); poly(g, [[S[0] - tw * 0.42, S[1]], [S[0] + tw * 0.42, S[1]], [S[0], S[1] - tw * 1.35]], alpha(C.struct, 0.5), C.ink, 1.6); disc(g, S[0], S[1] - tw * 1.5, 3.4 * z, C.sys, C.ink, 1.4);
    // the angles round the airplane: from north to the nose (blue), from the nose to the station (amber)
    const R = L * 0.86, arc = (a, b, r, c, w) => { g.beginPath(); g.arc(P[0], P[1], r, (a - 90) * D2R, (b - 90) * D2R); g.strokeStyle = c; g.lineWidth = w; g.stroke(); if (b - a > 9) { const e = q(b, r), f = q(b - 7, r); arrow(g, f[0], f[1], e[0], e[1], c, w, 8 * z); } }, two = seg(p, 0.17, 0.22);
    const far = Math.hypot(S[0] - P[0], S[1] - P[1]); line(g, [P, q(brg, Math.max(0, far - 6 * z))], alpha(C.accent, fly ? 0.5 : 0.85), 1.8, { dash: [5, 5] });
    if (!fly) { fade(g, two, () => { line(g, [P, q(0, R * 1.18)], C.ink, 1.8, { dash: [5, 4] }); arc(0, h, R * 0.8, C.ctrl, 3.4); }); if (rb > 1) arc(h, h + rb, R, C.accent, 3.4); }
    line(g, [P, q(h, L * (fly ? 1 : 1.12))], fly ? alpha(C.ink, 0.8) : C.ink, 1.8); if (trk && p > 0.8) { const r = L; fade(g, seg(p, 0.8, 0.83), () => { g.beginPath(); g.moveTo(...P); g.arc(P[0], P[1], r, 90 * D2R, (90 + WCA) * D2R); g.closePath(); g.fillStyle = alpha(C.hyd, 0.35); g.fill(); g.strokeStyle = C.hyd; g.lineWidth = 2; g.stroke(); }); }
    top(g, ...P, L * 0.92, h, C, { hi: { wing: C.ink, fuselage: C.ink } }); g.restore();
    // the instrument: a card that does not turn, the airplane drawn on it, the needle
    const r = wide ? Math.min(v[2] * 0.36, v[3] * 0.29) : Math.min(v[3] * 0.38, v[2] * 0.2), c = wide ? [v[0] + v[2] / 2, v[1] + r + 20 * z] : [v[0] + r + 22 * z, v[1] + v[3] * 0.53], w3 = (d, k) => q(d, r * k, c);
    box(g, c[0] - r - 9 * z, c[1] - r - 9 * z, 2 * r + 18 * z, 2 * r + 18 * z, 9, mix(C.bg, C.panel, 0.9), C.line, 1.6); disc(g, ...c, r, mix(C.panel, C.bg, 0.55), C.muted, 2); for (let d = 0; d < 360; d += 10) line(g, [w3(d, d % 30 ? 0.93 : 0.87), w3(d, 0.99)], C.ink, d % 30 ? 1 : 1.7); for (const d of [0, 90, 180, 270]) label(g, d3(d), ...w3(d, 0.69), { s: cl(r * 0.17, 11, 16), w: 700, mono: true, c: C.ink });
    plane(g, c[0], c[1], -Math.PI / 2, r * 0.2, alpha(C.muted, 0.9)); arrow(g, ...w3(rb + 180, 0.52), ...w3(rb, 0.86), C.accent, 4 * z, 11 * z); disc(g, ...c, 3.6 * z, C.accent);
    // the sum
    const X = [["الاتجاه", h, C.ctrl, two, ""], ["السمت النسبي", rb, C.accent, 1, "+"], ["السمت إلى المحطة", brg, C.sys, seg(p, 0.23, 0.27), "="]], over = trk && Math.round(h) + rb > 360, x0 = wide ? v[0] + v[2] * 0.07 : c[0] + r + 18 * z, w = wide ? v[2] * 0.86 : W - x0 - 10, sy = wide ? c[1] + r + 24 * z : v[1] + 6 * z, rh = Math.min(38 * z, (H - sy - 18 * z) / 3);
    X.forEach(([t, n, k, o, sg], i) => fade(g, 0.18 + 0.82 * o, () => { const Y = sy + rh * (i + 0.5); if (i === 2) line(g, [[x0, sy + rh * 2], [x0 + w, sy + rh * 2]], C.ink, 2); label(g, o > 0.4 ? d3(n) : "···", x0 + 24 * z, Y, { s: cl(rh * 0.62, 15, 26), w: 700, mono: true, c: k, a: "left" }); label(g, sg, x0 + 8 * z, Y, { s: cl(rh * 0.5, 13, 20), w: 700, mono: true, c: C.ink }); label(g, env.t(t), x0 + w, Y, { s: T.fs, w: 600, c: k, a: "right", mw: w * 0.57 }); }));
    if (over) label(g, Math.round(h) + rb + " − 360", x0 + 24 * z, sy + rh * 3 + 7 * z, { s: cl(12 * z, 11, 15), w: 600, mono: true, c: C.muted, a: "left" });
    // names on the map
    T.keep([P[0] - L * 0.5, P[1] - L * 0.4, L, L * 0.9]); if (p < 0.5 || trk) T("المنارة", S[0], S[1] - tw * 0.7, { at: "rl", d: 13 * z, c: C.sys }); if (!fly && two > 0.5) { T("الشمال", ...q(0, R * 1.1), { at: "l", d: 6 }); if (h < 150) T("الاتجاه", ...q(h, L * 1.12), { at: "rb", d: 5, c: C.ctrl }); } if (!fly && p < 0.36) T("السمت النسبي", ...q(h + rb * 0.36, R * 1.06), { at: "rb", d: 6, c: C.accent }); if (fly) { const e = [m[0] + m[2] * 0.06, m[1] + m[3] * 0.34], n = m[2] * 0.15; arrow(g, e[0], e[1], e[0] + n, e[1], C.ctrl, 4 * z, 11 * z); T("الريح", e[0] + n / 2, e[1], { at: "t", d: 9, c: C.ctrl }); } if (trk && p > 0.82) T("زاوية التصحيح", ...q(180 + WCA, L * 0.95), { at: "l", d: 10, c: C.hyd });
  },
};
