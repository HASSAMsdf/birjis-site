// E110: a propeller with a small extra weight on one blade shakes a common base. An antenna, a pipe and a bracket stand on it: as the RPM climbs each one goes wild at its own speed and then calms. Last, the outward pull at half and at full RPM: four times.
import { seg, lerp, alpha, mix, z1, tags, fade, disc, box, line, arrow, axes, poly, PI2 } from "../draw.js";
const K = [[0, 0.1], [0.2, 0.24], [0.27, 0.36], [0.46, 0.36], [0.54, 0.6], [0.72, 0.6], [0.78, 0.45], [0.84, 0.45], [0.94, 0.9], [1, 0.9]];
const rpm = (p) => { let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++; return lerp(K[i][1], K[i + 1][1], seg(p, K[i][0], K[i + 1][0])); };
const amp = (r) => r * r / Math.sqrt((1 - r * r) ** 2 + (0.18 * r) ** 2) / 5.6;
export default {
  id: "shake_rpm", kind: "diagram", dur: 24,
  labels: { "ثقل زائد": "Extra weight", "هوائي": "Antenna", "أنبوب": "Pipe", "حامل": "Bracket", "الدورات": "RPM", "الاهتزاز": "Shaking", "القوة الطاردة": "Centrifugal force", "نصف الدورات": "Half RPM", "ضعفها": "Double" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 2, A = wide ? [0, 0, W * 0.58, H] : [0, 0, W, H * 0.62], B = wide ? [W * 0.6, H * 0.04, W * 0.38, H * 0.94] : [W * 0.06, H * 0.67, W * 0.88, H * 0.31], z = z1(W, H), T = tags(g, W, H, C, env), n = rpm(p), last = seg(p, 0.75, 0.8);
    let ph = 0; for (let k = 0; k < 80; k++) ph += rpm(p * (k + 0.5) / 80) * p / 80 * 420; const ay = A[3] * 0.86, sh = Math.sin(ph) * n * n * 3.2 * z;
    // the base, on two soft feet
    for (const x of [0.12, 0.9]) line(g, [...Array(7).keys()].map((i) => [A[2] * x + (i % 2 ? 6 : -6) * z, lerp(A[3] * 0.985, ay + 8 * z + sh * 0.6, i / 6)]), C.muted, 2.4); line(g, [[A[2] * 0.03, A[3] * 0.99], [A[2] * 0.97, A[3] * 0.99]], C.muted, 2.4); box(g, A[2] * 0.05, ay + sh * 0.6, A[2] * 0.9, 9 * z, 2, mix(C.panel, C.struct, 0.6), C.ink, 1.4);
    // the propeller seen from the front
    const R = Math.min(A[3] * 0.31, A[2] * 0.17), cx = A[2] * 0.22, cy = ay - R * 1.18 + sh, a = ph; line(g, [[cx - R * 0.3, ay + sh * 0.6], [cx, cy], [cx + R * 0.3, ay + sh * 0.6]], C.struct, 6 * z); disc(g, cx, cy, R, alpha(C.ink, 0.05 + 0.05 * n), C.line, 1.5);
    const c = Math.cos(a), s = Math.sin(a); for (const k of [1, -1]) poly(g, [[cx - s * 4 * z, cy + c * 4 * z], [cx + k * c * R * 0.45 - s * 7 * z, cy + k * s * R * 0.45 + c * 7 * z], [cx + k * c * R - s * 3 * z, cy + k * s * R + c * 3 * z], [cx + k * c * R + s * 2 * z, cy + k * s * R - c * 2 * z], [cx + k * c * R * 0.45 + s * 4 * z, cy + k * s * R * 0.45 - c * 4 * z], [cx + s * 4 * z, cy - c * 4 * z]], mix(C.panel, C.struct, 0.8), C.ink, 1.4);
    disc(g, cx, cy, R * 0.15, C.struct, C.ink, 1.4); disc(g, cx + c * R * 0.82, cy + s * R * 0.82, 5.5 * z, C.accent, C.bg, 1.2); const F = R * 1.25 * (n / 0.9) ** 2; arrow(g, cx, cy, cx + c * F, cy + s * F, C.accent, 4.5 * z, 12 * z); if (p < 0.2) T("ثقل زائد", Math.max(cx, 52 * z), cy - R, { at: "t", d: 4, c: C.accent, mw: A[2] * 0.36 });
    // three parts of different length: each has its own natural frequency
    const P = [[0.5, 0.74, 0.36, "هوائي", 3.5], [0.69, 0.5, 0.6, "أنبوب", 6], [0.86, 0.3, 0.98, "حامل", 9]], now = p < 0.24 ? -1 : p < 0.48 ? 0 : p < 0.74 ? 1 : -1;
    P.forEach(([x, l, f, name, w], i) => {
      const X = A[2] * x, L = A[3] * l, u = amp(n / f), top = Math.min(L * 0.42, A[2] * 0.085) * u, col = now === i ? C.accent : mix(C.ink, C.struct, 0.4), bend = (d) => [...Array(11).keys()].map((k) => { const v = k / 10; return [X + d * v * v, ay + sh * 0.6 - L * v]; });
      fade(g, 1 - 0.55 * last, () => { if (top > 3) { const l1 = bend(-top), r1 = bend(top); g.beginPath(); l1.forEach((q, k) => (k ? g.lineTo(...q) : g.moveTo(...q))); r1.reverse().forEach((q) => g.lineTo(...q)); g.closePath(); g.fillStyle = alpha(col, 0.22); g.fill(); } const d = bend(Math.sin(ph) * top); line(g, d, col, w * z); disc(g, d[10][0], d[10][1], (i === 1 ? 4 : 5.5) * z, col); });
      if (last < 0.5) T(name, X, ay - L, { at: "t", d: 9 * z, c: now === i ? C.accent : C.ink, mw: A[2] * 0.2 });
    });
    // below: how much each part shakes against the RPM, then the outward pull
    const Q = axes(g, [B[0] + 8, B[1] + B[3] * 0.1, B[2] - 24, B[3] * 0.66], C, {}), base = B[1] + B[3] * 0.76, y0 = B[1] + B[3] * 0.1;
    fade(g, 1 - last, () => { P.forEach(([, , f], i) => { const pts = []; for (let v = 0.02; v <= 1; v += 0.01) pts.push([Q.X(v), Q.Y(Math.min(1, amp(v / f)) * 0.95)]); line(g, pts, now === i ? C.accent : C.muted, now === i ? 3.4 : 2); disc(g, Q.X(n), Q.Y(Math.min(1, amp(n / f)) * 0.95), (now === i ? 6 : 3.6) * z, now === i ? C.accent : C.ink, C.bg, 1.2); }); g.setLineDash([5, 5]); line(g, [[Q.X(n), base], [Q.X(n), y0]], C.ink, 1.6); g.setLineDash([]); });
    fade(g, last, () => { const pts = []; for (let v = 0; v <= 0.98; v += 0.02) pts.push([Q.X(v), Q.Y(v * v)]); line(g, pts, C.muted, 2.4); const h = seg(p, 0.79, 0.82), full = n > 0.89; for (const [v, on] of [[0.45, h > 0.5], [0.9, full]]) if (on) line(g, [[Q.X(v), base], [Q.X(v), Q.Y(v * v)]], C.accent, 11 * z, { cap: "butt" }); if (h > 0.5) T("نصف الدورات", Q.X(0.45), base, { at: "b", d: 5, c: C.accent, mw: B[2] * 0.4 }); if (full) T("ضعفها", Q.X(0.9), base, { at: "b", d: 5, c: C.accent }); disc(g, Q.X(n), Q.Y(n * n), 6 * z, C.accent, C.bg, 1.2); });
    T(last > 0.5 ? "القوة الطاردة" : "الاهتزاز", Q.X(0.02), y0, { at: "r", d: 6, c: C.ink, mw: B[2] * 0.42 }); if (last < 0.5) T("الدورات", Q.X(1), base, { at: "bl", d: 5, c: C.ink });
  },
};
