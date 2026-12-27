// P170: first an invented chart: the same heading over three places, magnetic north right of true north, on it, left of it (variation follows the place). Then one place and all headings: an iron part in the nose
// pulls the needle (PHAK fig. 16-11) and the card fills with the numbers of PHAK fig. 16-12. The needle's error is drawn five times larger.
import { cl, seg, segLin, lerp, alpha, mix, z1, split, tags, label, line, poly, disc, box, arrow, top, hills, fade, at, D2R } from "../draw.js";
const STEER = [0, 28, 57, 86, 117, 148, 180, 212, 243, 274, 303, 332], d3 = (v) => String(Math.round(v)).padStart(3, "0"), NM = ["N", "3", "6", "E", "12", "15", "S", "21", "24", "W", "30", "33"];
const HD = (p) => 90 * seg(p, 0.56, 0.62) + 240 * segLin(p, 0.71, 0.95), dev = (h) => { const k = (h % 360) / 30, i = Math.floor(k), a = STEER[i % 12] - (i % 12) * 30, b = STEER[(i + 1) % 12] - ((i + 1) % 12) * 30; return lerp(a, b, k - i); };
export default {
  id: "place_and_heading", kind: "diagram", dur: 26,
  labels: { "شرقي": "East", "غربي": "West", "لا اختلاف": "No variation", "الشمال الحقيقي": "True north", "الشمال المغناطيسي": "Magnetic north", "حديد ممغنط": "Magnetised iron", "الإبرة": "Needle", "تريد": "For", "تقرأ": "Steer" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), M = C.sys, N = C.ink, m = seg(p, 0.42, 0.46);
    if (m < 1) fade(g, 1 - m, () => {
      // the chart: broken lines of equal variation, the middle one with none
      g.fillStyle = mix(C.bg, C.hyd, 0.1); g.fillRect(0, 0, W, H); hills(g, W * 0.05, H * 0.93, W * 0.4, H * 0.1, C, { k: 2 }); hills(g, W * 0.52, H * 0.97, W * 0.46, H * 0.12, C, { k: 5 }); for (let i = 1; i < 6; i++) line(g, [[W * i / 6, 0], [W * i / 6, H]], alpha(C.muted, 0.16), 1); for (let i = 1; i < 4; i++) line(g, [[0, H * i / 4], [W, H * i / 4]], alpha(C.muted, 0.16), 1);
      const X = (i, y) => W * (0.5 + i * 0.21) + Math.sin(y * 3.2 + i) * W * 0.022 + (y - 0.5) * W * 0.05; for (let i = -2; i <= 2; i++) { const q = []; for (let k = 0; k <= 20; k++) q.push([X(i, k / 20), H * k / 20]); line(g, q, i ? alpha(C.caution, 0.75) : C.hyd, i ? 1.8 : 3 * z, i ? { dash: [9, 7] } : {}); }
      const u = lerp(0.12, 0.88, 0.5 * seg(p, 0.02, 0.2) + 0.5 * seg(p, 0.26, 0.4)), x = W * u, y = H * 0.62, v = (0.5 - u) / 0.38 * 24, L = Math.min(H * 0.38, 150 * z), P = (d, k) => [x + L * k * Math.sin(d * D2R), y - L * k * Math.cos(d * D2R)];
      if (Math.abs(v) > 1.5) { const q = [[x, y]]; for (let i = 0; i <= 12; i++) q.push(P(v * i / 12, 0.78)); poly(g, q, alpha(M, 0.28)); } line(g, [[W * 0.03, y], [x, y]], alpha(C.accent, 0.8), 2.4 * z, { dash: [8, 6] }); arrow(g, ...P(0, 0.14), ...P(0, 1), N, 3 * z, 11 * z); arrow(g, ...P(v, 0.14), ...P(v, 0.86), M, 4 * z, 12 * z); top(g, x, y, Math.min(66 * z, H * 0.2), 90, C, { fill: C.accent });
      const zr = Math.abs(v) < 4; if (p < 0.425) { T(zr ? "لا اختلاف" : v > 0 ? "شرقي" : "غربي", ...P(v, 0.86), { at: v > 0 ? "rT" : "lT", d: 12 * z, c: zr ? C.hyd : M, s: T.fs * 1.15, w: 700 }); if (p < 0.13) T("الشمال الحقيقي", ...P(0, 1), { at: "tT", d: 8 * z, c: N }); if (p > 0.27) T("الشمال المغناطيسي", ...P(v, 0.4), { at: "l", d: 16 * z, c: M }); }
    });
    if (m > 0) fade(g, m, () => {
      const up = W / H <= 1.35, [A, B] = split(W, H, up ? 0.66 : 0.52), ns = cl(12 * z, 12, 16), R = Math.min(A[2] * 0.42, (A[3] * 0.5 - ns * 0.75 - 2) / 1.12), cx = A[0] + A[2] / 2, cy = A[1] + A[3] / 2 + 1, h = HD(p), a = h % 360, e = dev(h), Q = (d, k) => [cx + R * k * Math.sin(d * D2R), cy - R * k * Math.cos(d * D2R)];
      // the rose painted on the ground, turned to magnetic north
      disc(g, cx, cy, R, mix(C.bg, C.struct, 0.18), alpha(C.ink, 0.5), 1.6); for (let i = 0; i < 36; i++) line(g, [Q(i * 10, i % 3 ? 0.95 : 0.9), Q(i * 10, 1)], alpha(C.ink, 0.7), i % 3 ? 1 : 1.8); NM.forEach((t, i) => { const q = Q(i * 30, 1.12); label(g, t, ...q, { s: ns, w: 700, mono: true, c: i ? C.ink : M }); });
      // what has been measured: a bar inward for less, outward for more, from a dashed ring
      disc(g, cx, cy, R * 0.74, null, alpha(C.muted, 0.35), 1); for (let i = 0; i < 12; i++) { const on = i * 30 <= h + 0.5 && p > 0.47; if (!on) continue; const d = STEER[i] - i * 30, c = d < 0 ? C.ctrl : d ? C.caution : C.hyd; if (d) line(g, [Q(i * 30, 0.74), Q(i * 30, 0.74 + d * 0.035)], c, 6 * z, { cap: "butt" }); else disc(g, ...Q(i * 30, 0.74), 3.4 * z, c); }
      // the aircraft, its iron, the needle: its north end is pulled toward the nose
      const L = R * 1.16; top(g, ...Q(a + 180, 0.1), L, a, C, { fill: alpha(C.struct, 0.55) }); const iron = Q(a, 0.33), cab = Q(a + 180, 0.02), nd = -e * 5, K = (d, k) => [cab[0] + R * k * Math.sin(d * D2R), cab[1] - R * k * Math.cos(d * D2R)];
      at(...iron, a * D2R, () => box(g, -7 * z, -6 * z, 14 * z, 12 * z, 3, C.accent, C.bg, 1.4), g); if (Math.abs(e) > 0.4) line(g, [K(nd, 0.4), iron], alpha(C.accent, 0.8), 2, { dash: [3, 4] });
      disc(g, ...cab, R * 0.11, mix(C.bg, C.panel, 0.7), C.muted, 1.4); line(g, [K(0, 0.12), K(0, 0.62)], alpha(M, 0.55), 1.8, { dash: [5, 5] }); line(g, [K(nd + 180, 0.24), cab], C.ink, 4 * z); arrow(g, ...cab, ...K(nd, 0.48), C.power, 4.4 * z, 12 * z); disc(g, ...cab, 3 * z, C.ink);
      if (p > 0.46 && p < 0.57) { T("حديد ممغنط", ...iron, { at: "rl", d: 14 * z, c: C.accent }); } if (p > 0.6 && p < 0.7) { T("الإبرة", ...K(nd, 0.48), { at: "rT", d: 10 * z, c: C.ink }); }
      // the card
      const cw = up ? B[2] - 16 : B[2] - 20, ch = up ? B[3] - 12 : Math.min(B[3] * 0.72, 240 * z), bx = B[0] + (B[2] - cw) / 2, by = B[1] + (B[3] - ch) / 2, hw = cw * 0.17, w = (cw - hw - 6) / 6, rh = ch / 4.3, s = Math.max(11, Math.min(w * 0.36, rh * 0.62, 17)); box(g, bx, by, cw, ch, 6, mix(C.panel, C.ink, 0.1), C.muted, 1.6);
      for (let i = 0; i < 12; i++) { const r = Math.floor(i / 6), x = bx + hw + w * ((i % 6) + 0.5), y0 = by + rh * (0.6 + r * 2.15), on = i * 30 <= h + 0.5 && p > 0.47, cur = on && Math.abs(a - i * 30) < 8; if (cur) box(g, x - w * 0.48, y0 - rh * 0.48, w * 0.96, rh * 1.98, 4, alpha(C.accent, 0.3), C.accent, 1.6); label(g, i % 3 ? d3(i * 30) : NM[i], x, y0, { s, w: 600, mono: true, c: C.muted }); if (on) label(g, d3(STEER[i]), x, y0 + rh * 0.98, { s, w: 700, mono: true, c: C.ink }); if (!(i % 6)) { label(g, env.t("تريد"), bx + hw * 0.5, y0, { s: Math.max(11, s * 0.95), w: 600, c: C.muted, mw: hw }); label(g, env.t("تقرأ"), bx + hw * 0.5, y0 + rh * 0.98, { s: Math.max(11, s * 0.95), w: 700, c: C.ink, mw: hw }); } }
    });
  },
};
