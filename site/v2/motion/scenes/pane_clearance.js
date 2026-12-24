// E043: the windshield is plastic in a metal frame, and it grows and shrinks with heat more than the metal does. The same pane twice, cut along its middle: screwed tight in holes of the screw's size it bows and presses when it is hot
// and tears at the hole when it is cold; in wider holes, with room at the ends, it slides and stays whole. The change of length is drawn much larger than it is.
import { seg, lerp, alpha, mix, split, fit, z1, tags, line, arrow, disc, box, bar, sun, lens, fade, tick, cross } from "../draw.js";
const two = (W, H) => (W > H * 2 ? split(W, H, 0.34) : [[0, 0, W, H * 0.34], [0, H * 0.34, W, H * 0.66]]), warm = (p) => 0.65 * seg(p, 0.2, 0.33) + 0.35 * seg(p, 0.42, 0.52) - 2 * seg(p, 0.58, 0.7);
export default {
  id: "pane_clearance", kind: "model", dur: 20, three: "aircraft",
  labels: { "الزجاج الأمامي": "Windshield", "مشدود بلا خلوص": "Tight, no clearance", "بخلوص": "With clearance", "الإطار المعدني": "Metal frame", "بلاستيك": "Plastic", "مسمار": "Screw", "شق": "Crack", "يضغط": "Presses", "ينزلق": "Slides", "حار": "Hot", "بارد": "Cold" },
  facts: [],
  rect: (W, H) => two(W, H)[0],
  view: (p, C) => ({ ghost: "rest", glow: { windshield: C.sys }, cam: { fit: ["windshield"], dir: [0.9, 0.35, 0.8], k: 1.5, fov: 26 } }),
  over(g, W, H, p, C, env) {
    const [A, B] = two(W, H), z = z1(W, H), T = tags(g, W, H, C, env), t = warm(p), hot = Math.max(0, t), cold = Math.max(0, -t), tint = mix(mix(C.panel, C.sys, 0.5), hot ? C.accent : C.ctrl, 0.65 * Math.abs(t)), metal = mix(C.panel, C.struct, 0.7);
    line(g, B[0] ? [[B[0], 10], [B[0], H - 10]] : [[10, B[1]], [W - 10, B[1]]], C.line, 1);
    // the air: the sun and the thermometer
    const bx = A[0] + A[2] - 34 * z, bh = A[3] * 0.5; if (hot > 0) fade(g, hot, () => sun(g, A[0] + 40 * z, A[1] + 34 * z, 13 * z, C)); if (Math.abs(t) > 0.02) { bar(g, bx, A[1] + A[3] * 0.18, 12 * z, bh, 0.5 + 0.42 * t, C, { up: true, c: hot ? C.accent : C.ctrl }); T(hot ? "حار" : "بارد", bx + 6 * z, A[1] + A[3] * 0.18 + bh, { at: "b", d: 6, c: hot ? C.accent : C.ctrl }); }
    if (p < 0.2) T("الزجاج الأمامي", ...(env.at("windshield") || [A[2] / 2, A[3] / 2]), { at: B[0] ? "b" : "r", d: 66 * z, lead: true, c: C.sys });
    // one row a pane: the cut on the left, and on the right its right-hand hole seen from above. x is measured from the middle of the pane
    [0, 1].forEach((free) => {
      const U = Math.min(11, Math.max(7.5, 2.4 * B[2] / (B[3] * 0.5 - 8))), F = fit([B[0], B[1] + B[3] * 0.5 * free, B[2], B[3] * 0.5], 2 * U, 4.9, 4), s = F.s, h = U - 2.1, K = h - 1.9, P = (x, y) => F.P(x + h, y + 2.75), Q = (x, y, w, h, c, e) => box(g, ...P(x, y), s * w, s * h, 2, c, e, 1.3), d = 0.34 * t * (free ? 1 : 0.1), hole = free ? 1.1 : 0.42, bow = free ? 0 : 0.95 * hot, tear = free ? 0 : seg(p, 0.63, 0.7), act = free ? p < 0.4 || p > 0.77 : p < 0.2 || (p > 0.4 && p < 0.77);
      g.save(); g.globalAlpha *= act ? 1 : 0.5;
      // the pane between the two channels; its holes go with it, the screws stay with the frame
      const L = K + 1.1 + d, up = (x) => (Math.abs(x) < K ? -bow * Math.cos(x / K * Math.PI / 2) ** 2 : 0), top = [], bot = []; for (let i = 0; i <= 40; i++) { const x = lerp(-L, L, i / 40); top.push(P(x, up(x) - 0.42)); bot.unshift(P(x, up(x) + 0.42)); } g.beginPath(); [...top, ...bot].forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.closePath(); g.fillStyle = alpha(tint, 0.75); g.fill(); g.strokeStyle = tint; g.lineWidth = 1.6; g.stroke();
      for (const k of [-1, 1]) { const X = (x, w) => (k < 0 ? x : -x - w); Q(X(-K - d - hole / 2, hole), -0.46, hole, 0.92, C.bg);
        Q(X(-h, 0.4), -0.95, 0.4, 1.9, metal, C.muted); for (const y of [-0.95, 0.47]) Q(X(-h, 2.9), y, 2.9, 0.48, metal, C.muted); Q(X(-K - 0.18, 0.36), -1.3, 0.36, 2.6, C.ink); Q(X(-K - 0.5, 1), -1.6, 1, 0.42, C.ink); Q(X(-K - 0.42, 0.84), 1, 0.84, 0.4, C.ink); }
      // the lens: hot, the pane grows outward (to the right here) and the hole goes with it; cold, it draws back to the left
      const c = P(h + 2.3, -0.5), r = s * 1.45, hx = c[0] + (free ? d / 0.34 * 0.28 * r : 0), rh = r * (free ? 0.62 : 0.34), rc = tear > 0.5 ? C.power : C.ink;
      const a = P(K, 0); disc(g, ...a, s * 0.95, null, rc, 1.6); line(g, [[a[0] + s * 0.95, a[1]], c], rc, 1.4); lens(g, ...c, r, C, () => { g.fillStyle = mix(C.bg, tint, 0.55); g.fillRect(c[0] - r, c[1] - r, 2 * r, 2 * r); if (tear) for (const k of [-1, 1]) line(g, [[c[0], c[1] + k * rh * 0.9], [c[0] + r * 0.1, c[1] + k * (rh + (r - rh) * 0.35 * tear)], [c[0] - r * 0.08, c[1] + k * (rh + (r - rh) * 0.7 * tear)], [c[0] + r * 0.05, c[1] + k * (rh + (r - rh) * tear)]], C.power, 3.4 * z); disc(g, hx, c[1], rh, C.bg, C.ink, 1.4);
        // tight: hot, the plastic pushes on the screw from the inboard side; cold, it pulls on it from the outboard side
        if (!free && Math.abs(t) > 0.3) { g.beginPath(); const a = hot ? Math.PI : 0; g.arc(hx, c[1], rh * 1.15, a - 1.1, a + 1.1); g.strokeStyle = hot ? C.accent : C.power; g.lineWidth = 5 * z * Math.min(1, Math.abs(t)); g.stroke(); } disc(g, c[0], c[1], r * 0.32, C.ink, C.bg, 1.2); line(g, [[c[0] - r * 0.2, c[1]], [c[0] + r * 0.2, c[1]]], C.bg, 3); });
      g.restore();
      const N = (n, x, y, at, d2, col) => T(n, ...P(x, y), { at, d: d2, c: col || C.muted }); T.keep([c[0] - r, c[1] - r, 2 * r, 2 * r]); T.keep([...P(-K, up(0) - 0.45), 2 * K * s, 0.9 * s]);
      N(free ? "بخلوص" : "مشدود بلا خلوص", 0, -1.72, "t", 1, free ? C.hyd : C.accent);
      if (p < 0.2 && !free) { N("مسمار", -K, -1.6, "t", 2); N("الإطار المعدني", 1.4 - h, 1.3, "b", 2); N("بلاستيك", 0.6, 0.4, "b", 8, C.sys); }
      if (free && Math.abs(t) > 0.3 && act) { for (const k of [-1, 1]) { const v = hot ? 1 : -1, x = k * K * 0.42; arrow(g, ...P(x - k * v * 0.6, -1.05), ...P(x + k * v * 0.6, -1.05), C.hyd, 2.8 * z, 8 * z); } N("ينزلق", 0, 0.5, "b", 6, C.hyd); }
      if (!free && hot > 0.7) N("يضغط", h + 2.3, 1.1, "b", 2, C.accent); if (tear > 0.6) N("شق", h + 2.3, 1.1, "b", 2, C.power);
      if (p > 0.92) (free ? tick : cross)(g, ...P(h + 0.7, -2.1), 9 * z, C);
    });
  },
};
