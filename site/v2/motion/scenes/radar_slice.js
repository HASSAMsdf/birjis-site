// P229: a slice of the sky with a weather radar at its left end, and right under it the strip of map that the screen shows for the same places. Pulses run out along the lowest beam; drops send some of it back, and only
// what comes back is painted below. Fog over an airport and low rain behind a mountain leave the strip empty; at the end the storm has moved on and its patch has not.
import { cl, seg, segLin, lerp, alpha, mix, tags, sky, land, cloud, side, house, line, arrow, disc, box, poly, label, fade, lens, cross, fs1, z1, PI2 } from "../draw.js";
const AT = [0, 0.15, 0.31, 0.48, 0.64, 0.81, 1.01], L = { "في السماء": "In the sky", "على الشاشة": "On the screen", "مطر": "Rain", "عاصفة": "Storm", "ضباب": "Fog", "لا صدى": "No echo", "قطرة صغيرة": "Small drop", "قطرة كبيرة": "Large drop", "الشعاع": "Beam", "صورة قديمة": "Old picture" }, N = Object.keys(L);
const XR = 0.055, FOG = 0.2, SH = 0.36, ST = 0.53, MT = 0.735, LOW = 0.88;
export default {
  id: "radar_slice", kind: "diagram", dur: 30, labels: L, facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, z = z1(W, H), T = tags(g, W, H, C, env), n = AT.findIndex((a, i) => p < AT[i + 1]), fs = fs1(W, H), sh = H * (wide ? 0.7 : 0.66), gy = sh - 12 * z, X = (u) => u * W, th = gy * 0.13, y0 = gy - th - 5 * z, storm = ST + 0.105 * seg(p, 0.83, 0.94);
    // the lowest beam: its lower and upper edge, in px above y0, bending away from the ground; the mountain cuts the lower part off
    const lo = (u) => y0 - gy * (0.1 * (u - XR) + 0.3 * (u - XR) ** 2), hi = (u) => y0 - gy * (0.3 * (u - XR) + 0.34 * (u - XR) ** 2), peak = gy * 0.36, cut = (u) => u < MT ? lo(u) : Math.min(lo(u), y0 - (y0 - (gy - peak)) * (u - XR) / (MT - XR));
    g.save(); g.beginPath(); g.rect(0, 0, W, sh); g.clip(); sky(g, 0, 0, W, sh, C, { top: 0.06, low: 0.24 });
    const cone = (a, f) => { const e = []; for (let i = 0; i <= 24; i++) { const u = lerp(XR, 1, i / 24); e.push([X(u), hi(u)]); } for (let i = 24; i >= 0; i--) { const u = lerp(XR, 1, i / 24); e.push([X(u), cut(u)]); } poly(g, e, alpha(C.sys, a), f); }; cone(0.13, alpha(C.sys, 0.35));
    // the ground, the mountain, an airport, the radar
    poly(g, [[X(MT - 0.1), gy], [X(MT - 0.045), gy - peak * 0.55], [X(MT - 0.02), gy - peak * 0.7], [X(MT), gy - peak], [X(MT + 0.035), gy - peak * 0.62], [X(MT + 0.09), gy]], mix(C.bg, C.struct, 0.55), C.muted); land(g, 0, gy, W, sh - gy, C);
    poly(g, [[X(XR) - 5 * z, gy], [X(XR) + 5 * z, gy], [X(XR) + 2.5 * z, y0], [X(XR) - 2.5 * z, y0]], mix(C.panel, C.struct, 0.6), C.muted); disc(g, X(XR), y0 - 2 * z, 7.5 * z, C.panel, C.ink, 1.8); house(g, X(FOG), gy, 24 * z, C);
    // the weather
    const grey = (k) => mix(C.bg, C.ink, k), wet = (u, w, top, c, k) => { cloud(g, X(u), top, w * W, C, { c }); const [n, d, lw] = k, y = top + w * W * 0.18; for (let i = 0; i < n; i++) { const a = X(u) + ((i * 0.7549) % 1 - 0.48) * w * W * 0.66, b = y + ((i * 0.5698 + p * 26) % 1) * (gy - y - d); line(g, [[a, b], [a - d * 0.18, b + d]], C.ctrl, lw); } };
    fade(g, seg(p, 0.14, 0.18), () => wet(SH, 0.15, gy * 0.52, grey(0.5), [18, 6 * z, 1.5])); fade(g, seg(p, 0.31, 0.35), () => { for (const [dx, dy, w] of [[0.02, 0.15, 0.27], [-0.01, 0.23, 0.22], [0.01, 0.32, 0.2]]) cloud(g, X(storm + dx), gy * dy, w * W * (wide ? 0.62 : 1), C, { c: grey(0.42) }); wet(storm, 0.2, gy * 0.42, grey(0.34), [30, 11 * z, 2.6]); }); fade(g, seg(p, 0.64, 0.68), () => wet(LOW, 0.16, gy * 0.79, grey(0.5), [14, 6 * z, 1.5]));
    fade(g, seg(p, 0.48, 0.53), () => { for (let i = 0; i < 4; i++) { g.fillStyle = alpha(grey(0.7), 0.42); g.beginPath(); g.ellipse(X(FOG + 0.012 * Math.sin(p * 25 + i * 2)), gy - (3 + i * 5) * z, W * (0.095 - i * 0.012), 7 * z, 0, 0, PI2); g.fill(); } });
    fade(g, seg(p, 0.64, 0.68), () => side(g, X(lerp(0.96, 0.92, seg(p, 0.64, 0.95))) - 14 * z, gy - 19 * z, 34 * z, 0, C, { prop: true }));
    // pulses going out, echoes coming back
    const hit = [[SH, 0.35, n > 0], [storm, 1, n > 1]], arc = (u, c, w) => { const a = cut(u), b = hi(u); if (a - b > 2) { g.beginPath(); g.moveTo(X(u), a); g.quadraticCurveTo(X(u) + 5 * z, (a + b) / 2, X(u), b); g.strokeStyle = c; g.lineWidth = w; g.stroke(); } };
    for (let i = 0; i < 3; i++) { const s = (p * 11 + i / 3) % 1, u = lerp(XR, 1, s); arc(u, alpha(C.sys, 0.9), 2.4 * z); for (const [q, k, on] of hit) { const back = q - (u - q); if (on && u > q && back > XR) { const y = (lo(back) + hi(back)) / 2; arrow(g, X(back) + 11 * z, y, X(back) - 6 * z, y, alpha(C.accent, 0.95), (1.6 + 2.6 * k) * z, (5 + 5 * k) * z); } } }
    if (n === 0) T(N[8], X(0.62), hi(0.62), { at: "t", c: C.sys, w: 700 }); if (n === 1) T(N[2], X(SH), gy * 0.46, { at: "t", w: 700, d: 8 }); if (n === 2 || n === 5) T(N[3], X(storm) + (wide ? 0.14 : 0.2) * W, gy * 0.12, { at: "ct", w: 700 }); if (n === 3) { line(g, [[X(FOG), gy - 28 * z], [X(FOG), gy * 0.6]], C.accent, 1.4); T(N[4], X(FOG), gy * 0.6, { at: "t", d: 4, w: 700, c: C.accent }); } if (n === 4) cross(g, X(MT) - 5 * z, gy - peak * 0.93, 7 * z, C); if (n === 4) T(N[2], X(LOW), gy * 0.79 - 0.045 * W, { at: "t", d: 5, w: 700, c: C.accent });
    // two drops under the glass: the large one sends back far more
    fade(g, n === 2 ? seg(p, 0.35, 0.38) : 0, () => { const r = (wide ? 0.13 : 0.085) * gy + 8 * z, y = r + 6 * z; [[0.1, 2.6, 6, 1.6], [0.3, 7.5, 7, 6]].forEach(([u, d, i, w]) => { const x = X(u); lens(g, x, y, r, C, () => { g.fillStyle = mix(C.bg, C.ctrl, 0.25); g.fillRect(x - r, y - r, 2 * r, 2 * r); disc(g, x + r * 0.35, y, d * z, C.ctrl); arrow(g, x + r * 0.1, y, x - r * 0.75, y, C.accent, w * z, (4 + w * 1.4) * z); }); label(g, env.t(N[i]), x, y + r + fs * 0.95, { s: fs - 1, w: 700, c: C.ink, mw: W * 0.2, bg: alpha(C.bg, 0.7) }); }); });
    g.restore();
    // the screen: the same places seen from above
    const sy = sh + 5 * z, bh = H - sy - 4, cy = sy + bh / 2; g.save(); g.beginPath(); g.rect(0, sy, W, bh); g.clip(); g.fillStyle = "#000000"; g.fillRect(0, sy, W, bh); for (let k = 1; k < 6; k++) { g.beginPath(); g.arc(X(XR), cy, W * 0.19 * k, -1.2, 1.2); g.strokeStyle = alpha(C.muted, 0.4); g.lineWidth = 1; g.stroke(); } line(g, [[X(XR), cy], [W, cy]], alpha(C.sys, 0.4), 1, { dash: [3, 5] });
    const blob = (u, r, c, a, k) => fade(g, a, () => { const q = []; for (let i = 0; i < 26; i++) { const f = i / 26 * PI2, m = r * (1 + 0.13 * Math.sin(f * 3 + k) + 0.09 * Math.sin(f * 5 + 2 * k)); q.push([X(u) + Math.cos(f) * m * 1.1, cy + Math.sin(f) * m]); } poly(g, q, c); }), R = Math.min(bh * 0.42, W * 0.1);
    blob(SH, R * 0.5, C.hyd, seg(p, 0.21, 0.25), 1); blob(ST, R, C.hyd, seg(p, 0.33, 0.36), 2); blob(ST, R * 0.68, C.caution, seg(p, 0.36, 0.39), 3); blob(ST, R * 0.38, C.power, seg(p, 0.4, 0.43), 1);
    disc(g, X(XR), cy, 3.4 * z, C.sys);
    const miss = (u, a) => fade(g, a, () => { for (let i = 0; i < 14; i++) { const f = i / 14 * PI2; g.beginPath(); g.ellipse(X(u), cy, R * 0.8, R * 0.62, 0, f, f + 0.25); g.strokeStyle = C.accent; g.lineWidth = 2; g.stroke(); } label(g, env.t(N[5]), X(u), cy, { s: fs - 1, w: 700, c: C.accent, bg: alpha("#000000", 0.7), mw: W * 0.2 }); });
    miss(FOG, n >= 3 ? seg(p, 0.55, 0.58) : 0); miss(LOW, n >= 4 ? seg(p, 0.72, 0.75) : 0);
    if (n === 5) { const a = seg(p, 0.93, 0.96); fade(g, a, () => { g.beginPath(); g.ellipse(X(storm), cy, R * 1.05, R * 0.95, 0, 0, PI2); g.setLineDash([4, 4]); g.strokeStyle = C.ink; g.lineWidth = 2; g.stroke(); g.setLineDash([]); }); }
    g.restore(); box(g, 1, sy, W - 2, bh, 4, null, C.muted, 1.5);
    if (n === 5) fade(g, seg(p, 0.86, 0.9), () => { label(g, env.t(N[9]), X(ST) - R * 0.6, sy + 1, { s: fs - 1, w: 700, c: C.ink, bg: alpha(C.bg, 0.85) }); line(g, [[X(storm), gy], [X(storm), cy - R]], C.ink, 1.6, { dash: [4, 4] }); });
    if (n < 2) label(g, env.t(N[1]), W - 8, sy + fs * 0.9, { s: fs - 1, a: "right", c: C.muted, w: 700 });
  },
};
