// P290: how long since the eye was there. Every instrument glows when the gaze is on it and fades while the gaze is elsewhere (its ring runs out). First the T of the classic panel, then the radial scan (a star: the
// attitude never fades), the rectangular scan (a loop: it fades before the eye is back), then the electronic display, whose horizon spans the screen and so never leaves the eye, and the two things outside it.
import { cl, seg, segLin, lerp, alpha, mix, z1, fs1, head, line, arrow, disc, box, label, dial, horizon, compass, D2R, poly, PI2, at, fade } from "../draw.js";
const DISP = 0.655, WHT = "#F4F6F8";
// 0 speed, 1 attitude, 2 altitude, 3 turn, 4 heading, 5 climb; on the display: 6 centre, 7 bank and slip, 8 speed, 9 altitude, 10 heading, 11 the tachometer, 12 the standby instrument: [from, to, what]
const V = []; { let t = 0.095; const go = (i, d) => { V.push([t, t + d, i]); t += d + 0.007; }; go(1, 0.022); for (const i of [0, 2, 4, 3, 5]) { go(i, 0.021); go(1, 0.021); } t = 0.425; for (const i of [0, 1, 2, 5, 4, 3, 0]) go(i, 0.021); t = DISP + 0.01; go(6, 0.016); for (const i of [7, 8, 9, 10, 11, 12]) { go(i, 0.022); go(6, 0.013); } }
const NM = ["السرعة", "الموقف", "الارتفاع", "الانعطاف", "الاتجاه", "الصعود", , , "السرعة", "الارتفاع", "الاتجاه", "الدورات", "احتياطي"];
export default {
  id: "gaze_circuit", kind: "cockpit", dur: 28,
  labels: { "حرف T": "The letter T", "المسح الشعاعي": "Radial scan", "المسح المستطيل": "Rectangular scan", "الشاشة الإلكترونية": "Electronic display", "السرعة": "Speed", "الموقف": "Attitude", "الارتفاع": "Altitude", "الاتجاه": "Heading", "الانعطاف": "Turn", "الصعود": "Climb", "الدورات": "RPM", "احتياطي": "Standby" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), fs = fs1(W, H), wide = W / H > 1.35, sway = Math.sin(p * 40), top = 30 * Math.min(z, 1.2), T0 = p < 0.095, rect = p >= 0.415;
    let k = 0; while (k < V.length - 1 && p >= V[k + 1][0]) k++; const look = V[k][2], go = p > V[k][1] && k < V.length - 1, e = go ? segLin(p, V[k][1], V[k + 1][0]) : 0;
    const fresh = (i) => V.reduce((f, [a, b, j]) => (j === i && p >= a ? 1 - cl((p - b) / 0.15, 0, 1) : f), 0), tag = (i, x, y, c) => label(g, env.t(NM[i]), x, y, { s: fs, w: 700, c, bg: alpha(C.bg, 0.88) });
    const gauge = (i, x, y, r) => dial(g, x, y, r, [0.56, 0, 0.45, 0, 0, 0.5][i] + 0.01 * sway, C, { c: C.ink, arcs: i ? [] : [[0.3, 0.78, C.hyd]], ...(i === 2 ? { a0: -90, a1: 270 } : i ? { a0: 30, a1: 330 } : {}) });
    if (p < DISP) {
      const rh = (H - top - 6) / 2, cw = Math.min(W / 3, rh * 1.6), r = Math.min(cw * 0.37, rh * 0.41), P = (i) => [W / 2 + (i % 3 - 1) * cw, top + rh * (Math.floor(i / 3) + 0.5)];
      fade(g, 0.3 * (1 - seg(p, 0.08, 0.1)), () => { line(g, [P(0), P(2)], C.accent, r * 2.5); line(g, [P(1), P(4)], C.accent, r * 2.5); });
      for (let i = 0; i < 6; i++) {
        const [x, y] = P(i), out = i === 3 || i === 5, f = T0 ? (out ? 0.25 : 1) : fresh(i), c = i === 1 && rect ? C.caution : C.accent;
        if (i === 1) horizon(g, x - r, y - r, 2 * r, 2 * r, 1 + 0.5 * sway, 0.8 * sway, C, { r }); else if (i === 4) compass(g, x, y, r, 88 + 1.5 * sway, C); else if (i !== 3) gauge(i, x, y, r);
        else { disc(g, x, y, r, mix(C.panel, C.bg, 0.5), C.muted, 2); for (const s of [-1, 1]) { line(g, [[x + s * r * 0.72, y], [x + s * r * 0.9, y]], C.ink, 2.4); line(g, [[x + s * r * 0.68, y + r * 0.26], [x + s * r * 0.84, y + r * 0.34]], C.ink, 2.4); } line(g, [[x - r * 0.6, y], [x + r * 0.6, y]], C.ink, 3.4); disc(g, x, y, r * 0.1, C.ink); box(g, x - r * 0.36, y + r * 0.5, r * 0.72, r * 0.2, r * 0.1, C.bg, C.muted, 1.2); disc(g, x, y + r * 0.6, r * 0.085, C.ink); }
        disc(g, x, y, r + 1, alpha(C.bg, 0.74 * (1 - f)));
        if (!T0) { disc(g, x, y, r + 5 * z, null, alpha(C.muted, 0.35), 2); g.beginPath(); g.arc(x, y, r + 5 * z, -Math.PI / 2, -Math.PI / 2 + PI2 * f); g.strokeStyle = c; g.lineWidth = 3.4 * z; if (f > 0.01) g.stroke(); }
        if (T0 ? !out : i === look && !go) tag(i, x, y + r * [0.6, 0.6, 0.6, 1, 0.33, 0.6][i], T0 ? C.ink : C.accent);
      }
      // the way the eye went, from rim to rim (on the way back to the attitude it draws nothing new)
      if (!T0) for (let i = rect ? 11 : 0; i <= k - (go ? 0 : 1); i++) { const a = P(V[i][2]), b = P(V[i + 1][2]), L = Math.hypot(b[0] - a[0], b[1] - a[1]), q = (r + 8 * z) / L, m = lerp(q, 1 - q, i === k ? e : 1), Q = (u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]; if (rect || V[i + 1][2] !== 1) arrow(g, ...Q(q), ...Q(m), rect ? C.caution : C.accent, 3 * z, 8 * z); }
    } else {
      // ---- the display, a slice of the other display at its right, and the standby instrument low between them
      const rs = wide ? Math.min(H * 0.15, 46) : W * 0.105, pw = wide ? Math.min(W * 0.55, (H - top - 12) * 1.3) : W * 0.72, ph = wide ? pw / 1.3 : Math.min(pw, H - top - 2 * rs - 26), gap = wide ? 2 * rs + 26 : 16 * z, mw = wide ? pw * 0.3 : W - pw - gap - 20, x0 = (W - pw - gap - mw) / 2, y0 = wide ? top + (H - top - ph) / 2 - 2 : top + 6;
      const cx = x0 + pw / 2, hz = y0 + ph / 2, R = ph * 0.3, tw = pw * 0.18, ty = y0 + ph * 0.2, th = ph * 0.6, hr = ph * 0.17, hy = y0 + ph - hr - 4, mx = x0 + pw + gap, tr = mw * 0.4, bank = 1.2 * sway;
      const P = [, , , , , , [cx, hz, ph * 0.12], [cx, hz - R + 3, ph * 0.1], [x0 + tw * 0.7, hz, tw * 0.62], [x0 + pw - tw * 0.7, hz, tw * 0.62], [cx, hy, hr * 1.12], [mx + mw / 2, y0 + tr + 10, tr * 1.12], [wide ? x0 + pw + gap / 2 : mx - 14, wide ? y0 + ph - rs - 4 : y0 + ph + rs + 13, rs * 1.12]];
      const veil = (i, x, y, w, h, r) => box(g, x, y, w, h, r, `rgba(4,5,7,${0.72 * (1 - fresh(i))})`);
      box(g, x0 - 5, y0 - 5, pw + 10, ph + 10, 7, C.struct); horizon(g, x0, y0, pw, ph, 0.8 + 0.4 * sway, bank, C, { r: 3 });
      at(cx, hz, -bank * D2R, () => { g.beginPath(); g.arc(0, 0, R, -2.5, -0.64); g.strokeStyle = WHT; g.lineWidth = 1.5; g.stroke(); for (const a of [-45, -30, -20, -10, 0, 10, 20, 30, 45]) { const q = (a - 90) * D2R; line(g, [[Math.cos(q) * R, Math.sin(q) * R], [Math.cos(q) * (R + 6 * z), Math.sin(q) * (R + 6 * z)]], WHT, 1.4); } }, g); poly(g, [[cx, hz - R + 1], [cx - 6 * z, hz - R + 9 * z], [cx + 6 * z, hz - R + 9 * z]], WHT); line(g, [[cx - 5 * z, hz - R + 13 * z], [cx + 5 * z, hz - R + 13 * z]], WHT, 3 * z);
      for (const [i, v, d] of [[8, 112 + sway, 11], [9, 2500 + 8 * sway, 100]]) { const x = P[i][0] - tw / 2; box(g, x, ty, tw, th, 2, "rgba(12,14,18,.72)"); for (let n = -3; n < 3; n++) { const y = hz + (n + (v / d) % 1) * th * 0.14; line(g, [[x + (i > 8 ? 3 : tw - 11), y], [x + (i > 8 ? 11 : tw - 3), y]], WHT, 1.4); } const k = i > 8 ? -1 : 1, e = P[i][0] + k * tw * 0.12; poly(g, [[e, hz], [e - k * 9 * z, hz - 7 * z], [e - k * 9 * z, hz + 7 * z]], WHT); veil(i, x - 1, ty - 1, tw + 2, th + 2, 2); }
      compass(g, cx, hy, hr, 88 + 1.5 * sway, C); veil(10, cx - hr - 1, hy - hr - 1, 2 * hr + 2, 2 * hr + 2, hr);
      box(g, mx - 5, y0 - 5, mw + 10, ph + 10, 7, C.struct); box(g, mx, y0, mw, ph, 2, "#000"); dial(g, P[11][0], P[11][1], tr, 0.7 + 0.01 * sway, C, { c: C.ink, arcs: [[0.55, 0.9, C.hyd]] }); veil(11, mx, y0, mw, ph, 2); horizon(g, P[12][0] - rs, P[12][1] - rs, 2 * rs, 2 * rs, 1, bank, C, { r: rs }); disc(g, P[12][0], P[12][1], rs + 1, alpha(C.bg, 0.72 * (1 - fresh(12))));
      // the gaze, and where it has been
      const a = P[Math.max(6, look)], b = go ? P[V[k + 1][2]] : a, q = [0, 1, 2].map((i) => lerp(a[i], b[i], e)); for (let i = 19; i < k; i++) { const c = P[V[i][2]], L = Math.hypot(c[0] - cx, c[1] - hz), Q = (u) => [lerp(cx, c[0], u), lerp(hz, c[1], u)]; if (L > 9) line(g, [Q(P[6][2] / L), Q(1 - c[2] / L)], C.accent, 2.6 * z, { dash: [5, 5] }); }
      disc(g, q[0], q[1], q[2], alpha(C.accent, 0.13), C.accent, 3.2 * z); if (NM[look] && look > 7 && !go) { const w = label(g, env.t(NM[look]), 0, 0, { s: fs, w: 700, dry: true })[2]; look === 12 && !wide ? tag(12, q[0] - q[2] - w / 2 - 8, q[1], C.accent) : tag(look, q[0], q[1] + (look === 11 ? 1 : -1) * (q[2] + 12 * z), C.accent); }
    }
    head(g, env.t(T0 ? "حرف T" : !rect ? "المسح الشعاعي" : p < DISP ? "المسح المستطيل" : "الشاشة الإلكترونية"), W, C, { y: 15 * Math.min(z, 1.2), s: fs + 2 });
  },
};
