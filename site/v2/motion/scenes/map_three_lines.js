// P245: a moving map, north up: the airplane stays in its place and the land and the magenta line slide under it. Three rays leave the airplane: desired track, ground track, heading. The flight is integrated at a true scale from the
// Airplane Flying Handbook's own example (p. 7-2: 100 kt in the air, 20 kt of wind from the side, 12 degrees of correction): carried off the line, then parallel to it, then back to it, then on it with the nose still into the wind.
import { cl, seg, lerp, alpha, mix, z1, split, tags, plane, line, arrow, disc, box, label, tick, curve, fade, D2R } from "../draw.js";
const MG = "#E05CE0", N = 600, F = (() => { const q = []; let x = 0, y = 0, h = 0, back = false; for (let i = 0; i <= N; i++) { const p = i / N, w = 20 * seg(p, 0.17, 0.19); if (p > 0.6 && x < 0.27) back = true; h += cl((p < 0.34 ? 0 : p < 0.5 || back ? -11.54 : -22) - h, -0.62, 0.62); const u = 100 * Math.sin(h * D2R) + w, v = 100 * Math.cos(h * D2R); q.push([x, y, h, Math.atan2(u, v) / D2R]); x += u / N; y += v / N; if (p > 0.77) x *= 0.94; } return q; })(), TOP = Math.max(...F.map((v) => v[0]));
const d3 = (v) => String(((Math.round(v) + 719) % 360) + 1).padStart(3, "0");
export default {
  id: "map_three_lines", kind: "flight", dur: 28,
  labels: { "المسار المطلوب": "Desired track", "المسار الأرضي": "Ground track", "الاتجاه": "Heading", "البعد الجانبي": "Cross-track", "الريح": "Wind" },
  facts: ["afh.drift_ex_wind"],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), [A, B] = split(W, H, 0.61), wide = B[1] === 0, S = Math.min(A[2] * 0.24, A[3] * 0.4) / TOP, cx = A[0] + A[2] * (wide ? 0.58 : 0.56), cy = A[1] + A[3] * 0.7, at = (q) => { const i = cl(q, 0, 1) * N, a = F[Math.floor(i)], b = F[Math.min(N, Math.floor(i) + 1)]; return a.map((v, k) => lerp(v, b[k], i % 1)); }, [x, y, h, trk] = at(p), X = (u) => cx + (u - x) * S, Y = (v) => cy - (v - y) * S;
    // the map on its screen
    const m = [A[0] + 7, A[1] + 7, A[2] - 14, A[3] - 14]; box(g, ...m, 6, "#05080A", C.muted, 2); g.save(); g.beginPath(); g.rect(m[0] + 2, m[1] + 2, m[2] - 4, m[3] - 4); g.clip();
    const P = A[3] * 1.25, o = (y * S) % P, w = m[2], sx = cx - x * S - w * 0.56; for (let n = -1; n < 2; n++) { const t = (v) => m[1] + o + (n + v) * P; for (const [a, b, c, d] of [[-0.05, 0.08, 0.3, 0.22], [0.72, 0.3, 0.4, 0.26], [0.02, 0.62, 0.26, 0.2], [1.02, 0.7, 0.3, 0.2]]) { g.fillStyle = mix("#05080A", C.hyd, 0.17); g.fillRect(sx + a * w, t(b), c * w, d * P); }
      line(g, curve([[sx - w * 0.3, t(0.5)], [sx + w * 0.2, t(0.42)], [sx + w * 0.75, t(0.56)], [sx + w * 1.5, t(0.46)]], 8), mix("#05080A", C.ctrl, 0.55), 5 * z); line(g, [[sx - w * 0.3, t(0.93)], [sx + w * 1.5, t(0.86)]], mix("#05080A", C.struct, 0.5), 2); }
    line(g, [[X(0), m[1]], [X(0), m[1] + m[3]]], MG, 4.5 * z); const tr = []; for (let i = 0; i <= 24; i++) { const q = at(Math.max(0, p - 0.05 * i / 24)); tr.push([X(q[0]), Y(q[1])]); } if (p > 0.004) line(g, tr, alpha(C.hyd, 0.7), 2.4, { dash: [3, 4] });
    // the three rays: wide, middle, thin, so that they can be seen when they lie on each other
    const R = A[3] * 0.5, q = (d, r) => [cx + Math.sin(d * D2R) * r, cy - Math.cos(d * D2R) * r], on = seg(p, 0.02, 0.05); fade(g, on, () => { line(g, [[cx, cy], q(0, R * 0.99)], alpha(MG, 0.45), 9 * z); arrow(g, cx, cy, ...q(trk, R * 0.96), C.hyd, 4 * z, 12 * z); line(g, [[cx, cy], q(h, R * 1.08)], "#F4F6F8", 1.9 * z); });
    const far = x * S; if (far > 9 * z) { const ay = cy + 20 * z; arrow(g, cx - far / 2, ay, X(0) + 3, ay, C.accent, 2.4, 8 * z); arrow(g, cx - far / 2, ay, cx - 1, ay, C.accent, 2.4, 8 * z); } plane(g, cx, cy, (h - 90) * D2R, 13 * z, "#F4F6F8", "#000000"); g.restore();
    const wk = seg(p, 0.17, 0.2); if (wk > 0.02) fade(g, wk, () => { const wx = m[0] + 12 * z, wy = m[1] + 20 * z; arrow(g, wx, wy, wx + 42 * z, wy, C.ctrl, 4 * z, 13 * z); label(g, env.t("الريح") + " " + env.fact("afh.drift_ex_wind"), wx, wy + 19 * z, { a: "left", s: T.fs, w: 700, c: C.ctrl, bg: alpha("#05080A", 0.8), mw: m[2] * 0.36 }); });
    if (far > 26 * z) T("البعد الجانبي", cx, cy + 20 * z, { at: "r", d: 9 * z, c: C.accent });
    // the four readings
    const eq = Math.abs(trk) < 0.75, cw = wide ? B[2] - 12 : (B[2] - 18) / 2, ch = wide ? (B[3] - 30) / 4 : (B[3] - 12) / 2, cell = (i) => (wide ? [B[0] + 4, B[1] + 8 + i * (ch + 5)] : [B[0] + 6 + (i % 2) * (cw + 6), B[1] + 3 + (i >> 1) * (ch + 5)]);
    [["المسار المطلوب", MG, 0], ["المسار الأرضي", C.hyd, trk], ["الاتجاه", "#F4F6F8", h], ["البعد الجانبي", C.accent]].forEach(([t, c, v], i) => { const [a, b] = cell(i); box(g, a, b, cw, ch, 6, mix(C.bg, C.panel, 0.9), i < 2 && eq ? C.hyd : C.line, 1.8); label(g, env.t(t), a + cw / 2, b + ch * 0.27, { s: T.fs, w: 700, c, mw: cw - 10 });
      if (i < 3) label(g, d3(v) + "°", a + cw / 2, b + ch * 0.68, { s: cl(21 * z, 19, 30), w: 700, mono: true, c });
      else { const u = cw * 0.36, X0 = a + cw / 2, Y0 = b + ch * 0.68; line(g, [[X0 - u, Y0], [X0 + u, Y0]], C.muted, 1.6); for (const k of [-1, -0.5, 0.5, 1]) disc(g, X0 + k * u, Y0, 2.4 * z, C.muted); const s = cl(-x / TOP, -1, 1) * u * 0.86; if (Math.abs(s) > 1.5) line(g, [[X0, Y0], [X0 + s, Y0]], C.accent, 5 * z); line(g, [[X0 + s, Y0 - 11 * z], [X0 + s, Y0 + 11 * z]], MG, 4 * z); plane(g, X0, Y0, -Math.PI / 2, 9.5 * z, "#F4F6F8", "#000000"); if (p > 0.8) tick(g, a + cw - 13 * z, b + 13 * z, 7.5 * z, C); } });
    const e = cell(1), bx = wide ? e[0] + cw / 2 : e[0] - 3, by = wide ? e[1] - 2.5 : e[1] + ch * 0.68; disc(g, bx, by, 12 * z, eq ? C.hyd : C.caution, C.bg, 2); label(g, eq ? "=" : "≠", bx, by, { s: 17 * z, w: 700, mono: true, c: C.bg });
  },
};
