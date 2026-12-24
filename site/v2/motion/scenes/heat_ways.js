// E106: a cylinder seen along its axis: heat shakes its way through the metal to the fins, moving air carries it off; beside it an exhaust pipe sends rays to a wire until a plate stands between.
import { seg, cl, lerp, alpha, mix, split, z1, tags, fade, disc, box, line, arrow, PI2 } from "../draw.js";
export default {
  id: "heat_ways", kind: "diagram", dur: 20,
  labels: { "غاز ساخن": "Hot gas", "الجدار": "Wall", "زعنفة": "Fin", "هواء بارد": "Cold air", "هواء دافئ": "Warm air", "أنبوب العادم": "Exhaust pipe", "سلك": "Wire", "لوح حاجز": "Screen", "توصيل": "Conduction", "حمل": "Convection", "إشعاع": "Radiation" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.6), z = z1(W, H), T = tags(g, W, H, C, env), cx = A[0] + A[2] * 0.5, cy = A[1] + A[3] * 0.5, R = Math.min(A[2] * 0.28, A[3] * 0.4), r0 = R * 0.4, r1 = R * 0.56;
    const u = seg(p, 0.03, 0.24), v = seg(p, 0.28, 0.42), hot = (f) => mix(C.sys, C.accent, cl(f, 0, 1));
    // temperature along the radius, 0 inside to 1 at the fin tip; the air pulls the outer end down
    const tem = (x) => cl((u * 1.5 - x) / 0.5, 0, 1) * (1 - v * 0.75 * x);
    const G = g.createRadialGradient(cx, cy, r0, cx, cy, R); for (let i = 0; i <= 6; i++) G.addColorStop(i / 6, mix(mix(C.panel, C.struct, 0.35), C.accent, 0.75 * tem(i / 6)));
    fade(g, p > 0.56 ? 0.55 : 1, () => {
      disc(g, cx, cy, R, G, C.muted, 1.5); g.beginPath(); g.arc(cx, cy, r1, 0, PI2); g.strokeStyle = alpha(C.ink, 0.55); g.lineWidth = 2; g.stroke(); disc(g, cx, cy, r0, mix(C.bg, C.accent, 0.5), C.ink, 2);
      for (let i = 0; i < 9; i++) { const q = i * 2.4, k = r0 * (0.2 + 0.09 * i), s = Math.sin(p * 90 + i * 2) * 3 * z; disc(g, cx + Math.cos(q) * k + s, cy + Math.sin(q) * k - s, 2.6 * z, C.accent); }
      // the metal's own particles: the hotter, the wider they shake
      for (let k = 0; k < 7; k++) { const x = (k + 0.5) / 7, rr = lerp(r0, R, x), t = tem(x), n = 12 + k * 3; for (let i = 0; i < n; i++) { const q = i / n * PI2 + k * 0.4, w = Math.sin(p * 400 + i * 1.9 + k) * t * R * 0.026; disc(g, cx + Math.cos(q) * (rr + w), cy + Math.sin(q) * (rr + w), 2.5 * z, mix(C.muted, C.ink, t)); } }
      // the air round the cylinder: cold at the top, warm at the bottom
      if (v > 0) for (const s of [-1, 1]) for (const c of [0.16, 0.42, 0.72]) { const pts = []; for (let i = 0; i <= 26; i++) { const y = lerp(-1.24, 1.22, i / 26) * R; let x = c * R + r1 * 0.6; for (let j = 0; j < 14; j++) x = c * R + r1 * r1 * x / (x * x + y * y); pts.push([cx + s * x, cy + y]); }
        for (let i = 0; i < 26; i++) if ((i - Math.floor(p * 260) % 4 + 4) % 4 < 2) line(g, [pts[i], pts[i + 1]], alpha(hot((i / 26 - 0.3) * 1.6), v), 3.4 * z); arrow(g, pts[24][0], pts[24][1], pts[26][0], pts[26][1], alpha(C.accent, v), 3.4 * z, 9 * z); }
    });
    T.keep([cx - R, cy - R, 2 * R, 2 * R]);
    if (p < 0.27) { T("غاز ساخن", cx, cy, { at: "c", c: C.ink, mw: r0 * 1.9 }); T("الجدار", cx - (r0 + r1) / 2, cy, { at: "l", d: R * 0.72, lead: true, mw: A[2] * 0.2 }); T("زعنفة", cx + R * 0.7, cy - R * 0.5, { at: "r", d: R * 0.55, lead: true, mw: A[2] * 0.2 }); if (u > 0.3) T("توصيل", cx + R, cy + R * 0.3, { at: "r", d: 10, c: C.accent }); }
    else if (p < 0.55) { T("هواء بارد", cx + R * 0.9, cy - R * 1.05, { at: "r", d: 10, c: C.sys, mw: A[2] * 0.22 }); T("هواء دافئ", cx + R * 0.95, cy + R * 1.06, { at: "r", d: 12, c: C.accent, mw: A[2] * 0.22 }); T("حمل", cx + R, cy, { at: "r", d: 12, c: C.accent }); }
    // the exhaust pipe, the wire, and the plate that comes between them
    const e = seg(p, 0.55, 0.62), sc = seg(p, 0.79, 0.88), tall = B[0] > 0, px = B[0] + B[2] * (tall ? 0.27 : 0.27), py = B[1] + B[3] * (tall ? 0.5 : 0.46), pr = Math.min(B[2] * 0.13, B[3] * 0.24), wx = B[0] + B[2] * (tall ? 0.84 : 0.8), sx = lerp(px, wx, 0.55), L = B[3] * (tall ? 0.24 : 0.36), warm = seg(p, 0.62, 0.77) * (1 - seg(p, 0.86, 0.99));
    fade(g, 0.4 + 0.6 * e, () => {
      disc(g, px, py, pr, mix(C.panel, C.accent, 0.6 * e + 0.1), C.accent, 3); disc(g, px, py, pr * 0.72, mix(C.bg, C.accent, 0.35 * e));
      if (e > 0) for (let i = 0; i < 20; i++) { const q = (i - 9.5) / 20 * PI2, c = Math.cos(q), s = Math.sin(q); if (s > 0.62) continue; const hit = c > 0.2 ? (sx - px) / c : 1e9, end = sc > 0.5 && hit * Math.abs(s) < L ? hit - 5 : c > 0 && (wx - px) * Math.abs(s / c) < L * 0.95 ? (wx - px - 4 * z) / c : pr * 2.3; for (let k = 0; k < 9; k++) { const d = pr * 1.15 + ((k / 9 + p * 5) % 1) * pr * 5.4; if (d + pr * 0.26 < end) line(g, [[px + c * d, py + s * d], [px + c * (d + pr * 0.26), py + s * (d + pr * 0.26)]], alpha(C.accent, e * 0.9), 3 * z); } }
      if (sc > 0) { const y = lerp(-B[3] * 0.55, 0, sc); g.save(); g.beginPath(); g.rect(sx - 12, B[1], 24, B[3]); g.clip(); box(g, sx - 4 * z, py - L + y, 8 * z, 2 * L, 2, C.struct, C.ink, 1.5); g.restore(); }
      line(g, [...Array(13).keys()].map((i) => [wx + warm * pr * 0.25 * Math.sin(i / 12 * Math.PI), py + (i / 6 - 1) * L * 0.95]), mix(C.ctrl, C.accent, warm), 8 * z);
      T.keep([px - pr, py - pr, 2 * pr, 2 * pr]); T("أنبوب العادم", px, py + pr, { at: "b", d: pr * 0.4 + 4, c: e > 0.5 ? C.accent : C.ink, mw: B[2] * 0.4 }); T("سلك", wx, py + L * 0.95, { at: "b", d: 6, c: C.ctrl });
      if (e > 0.6 && sc < 0.3) T("إشعاع", lerp(px, wx, 0.52), py - pr * 0.9, { at: "t", d: 5, c: C.accent }); if (sc > 0.8) T("لوح حاجز", sx, py + L, { at: "b", d: 6, c: C.ink, mw: B[2] * 0.3 });
    });
  },
};
