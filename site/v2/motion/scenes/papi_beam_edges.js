// P263: from the side, the light boxes beside the runway and the edge of each beam (white above it, red below it); beside it, what the pilot sees. First one box and two pilots;
// then the four of a PAPI: the airplane sinks (red grows from the runway side), holds its height (the path comes back to it), stays level too long (all white); at last the two bars of a VASI.
import { seg, segLin, lerp, cl, alpha, mix, split, z1, tags, fade, side, sideAt, ground, line, poly, box, lamp, land, sky, run, runEye, label } from "../draw.js";
const E4 = [0.6, 0.85, 1.15, 1.4];                                      // the edges, as shares of the path's own slope; the last light is the one beside the runway
export default {
  id: "papi_beam_edges", kind: "flight", dur: 24,
  labels: { "صندوق الضوء": "Light box", "الحدّ": "The edge", "المسار": "The path", "من الأعلى": "From above", "من الأسفل": "From below", "على المسار": "On the path", "أخفض قليلاً": "Slightly low", "منخفض": "Low", "أعلى قليلاً": "Slightly high", "عالٍ": "High", "الصف القريب": "Near bar", "الصف البعيد": "Far bar", "ما يراه كل طيار": "What each pilot sees", "ارتفاع ثابت": "Same height", "الزوايا مكبّرة": "Angles enlarged" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, W / H > 1.35 ? 0.6 : 0.54), z = z1(W, H), T = tags(g, W, H, C, env), gy = A[1] + A[3] * 0.86, R = A[2] * 0.82, ox = A[0] + A[2] * 0.12, k = Math.min((A[3] * 0.7) / (1.4 * R), 0.42), L = cl(A[2] * 0.21, 60, 104);
    const s1 = 1 - seg(p, 0.13, 0.17), s3 = seg(p, 0.865, 0.905), s2 = (1 - s1) * (1 - s3);
    // the flight past the PAPI: on the path, sinking, then level at one height
    let u, r; if (p < 0.6) { u = lerp(0.88, 0.64, segLin(p, 0.15, 0.58)); r = 1 - 0.28 * seg(p, 0.31, 0.42) - 0.22 * seg(p, 0.46, 0.55); } else { u = lerp(0.64, 0.32, segLin(p, 0.6, 0.71)) - 0.13 * segLin(p, 0.745, 0.835); r = 0.32 / u; }
    const P = (a, b, o = 0) => [ox + a * R, gy - b * k * R - o], hue = (v, e) => mix(C.power, C.ink, segLin(v, e - 0.02, e + 0.02));
    sky(g, ...A, C, { top: 0.04, low: 0.12 }); land(g, A[0], gy, A[2], A[1] + A[3] - gy, C); run(g, A[0], gy, R * 0.42 + ox - A[0], C, 5 * z);
    const beam = (x, lo, hi, c, a) => poly(g, [P(x, 0), P(1.12, lo * (1.12 - x)), P(1.12, hi * (1.12 - x))], alpha(c, a));
    const edge = (x, e, w = 1.6) => { const d = 1.4 * z; line(g, [P(x, 0, d), P(1.12, e * (1.12 - x), d)], alpha(C.ink, 0.75), w); line(g, [P(x, 0, -d), P(1.12, e * (1.12 - x), -d)], alpha(C.power, 0.85), w); };
    const lampBox = (x) => { const q = P(x, 0); box(g, q[0] - 6 * z, q[1] - 7 * z, 12 * z, 8 * z, 2, C.struct, C.ink, 1.2); };
    // the airplane with the pilot's eye at (a, b), and his line of sight to the box at x
    const plane = (a, b, pit, x, c) => { const q = P(a, b), d = sideAt("windshield", 0, 0, L, pit); if (c) line(g, [q, P(x, 0)], c, 1.8, { dash: [5, 5] }); const y = Math.min(q[1] - d[1], gy - ground(L) + 1); side(g, q[0] - d[0], y, L, pit, C, { prop: true }); return [q[0] - d[0], y]; };
    // ---- the pilot's view
    const m = 8 * z, bx = B[0] + m, by = B[1] + m, bw = B[2] - 2 * m, bh = B[3] - 2 * m, vx = bx + bw * 0.68, vy = by + bh * 0.26; box(g, bx, by, bw, bh, 8, "#000000", C.muted, 1.3); g.save(); g.beginPath(); g.rect(bx, by, bw, bh); g.clip();
    const eye = (sc, tall) => runEye(g, vx, vy, vy + bh * tall, bw * sc, C, { far: 0.16 }), K = (q, sc, tall) => [vx - bw * sc * q, vy + bh * tall * q], lr = cl(Math.min(bw * 0.038, bh * 0.052), 6, 13);
    fade(g, s1, () => { for (const [i, c, on] of [[0, C.ink, 1], [1, C.power, seg(p, 0.05, 0.08)]]) lamp(g, bx + bw * (0.3 + 0.4 * i), by + bh * 0.5, lr * 1.7, c, on, C); });
    if (s2 > 0.01) fade(g, s2, () => { const sc = 0.2 + 0.12 * (1 - u), tall = 0.36 + 0.16 * Math.min(r, 1.5); eye(sc, tall); const q = K(0.6, sc, tall); E4.forEach((e, i) => lamp(g, q[0] - lr * (2.9 + (3 - i) * 2.9), q[1], lr, hue(r, e), 1, C)); });
    if (s3 > 0.01) fade(g, s3, () => { eye(0.24, 0.6); for (const [f, c] of [[0.42, C.power], [0.72, C.ink]]) { const q = K(f, 0.24, 0.6); for (const i of [0, 1]) lamp(g, q[0] - lr * (2.9 + i * 2.8), q[1], lr, c, 1, C); } });
    g.restore();
    // ---- from the side
    g.save(); g.beginPath(); g.rect(...A); g.clip();
    const up = seg(p, 0.05, 0.08);
    fade(g, s1, () => { beam(0, 0, 1, C.power, 0.2); beam(0, 1, 2.6, C.ink, 0.13); edge(0, 1, 2); plane(0.62, 1.42, -2, 0, C.ink); fade(g, up, () => plane(0.85, 0.42, -2, 0, C.power)); });
    let me = [0, 0];
    if (s2 > 0.01) fade(g, s2, () => { [0, ...E4, 2.6].forEach((e, i, a) => i && beam(0, a[i - 1], e, mix(C.power, C.ink, (i - 1) / 4), 0.17)); E4.forEach((e) => edge(0, e, Math.abs(r - e) < 0.05 ? 2.6 : 1.3)); line(g, [P(0, 0), P(1.12, 1.12)], C.accent, 2, { dash: [9, 6] });
      if (p > 0.6) line(g, [P(0.64, 0.32), P(u, u * r)], C.hyd, 2.4); me = plane(u, u * r, p > 0.59 ? 2 : p > 0.31 ? -4 : -2, 0, C.ctrl); });
    if (s3 > 0.01) fade(g, s3, () => { beam(0, 1.2, 2.4, C.ink, 0.08); beam(0.17, 0, 0.8, C.power, 0.16); edge(0.17, 0.8, 1.8); edge(0, 1.2, 1.8); plane(0.8, 0.76, -2, 0.17, C.ink); const q = P(0.8, 0.76); line(g, [q, P(0, 0)], C.power, 1.8, { dash: [5, 5] }); });
    g.restore(); if (s1 > 0.5 || s2 > 0.5) lampBox(0); if (s3 > 0.5) { lampBox(0); lampBox(0.17); }
    // ---- the names
    const cx = bx + bw / 2, cy = by + 15 * z, S = { s: T.fs, w: 700 };
    if (s1 > 0.6) { T("صندوق الضوء", ...P(0, 0, 8 * z), { at: "tT", d: 14 * z }); const e = P(1, 1); T("الحدّ", e[0], e[1], { at: "tlb", d: 10, c: C.accent }); label(g, env.t("من الأعلى"), bx + bw * 0.3, by + bh * 0.8, S.s ? { ...S, c: C.ink } : S); if (up > 0.6) label(g, env.t("من الأسفل"), bx + bw * 0.7, by + bh * 0.8, { ...S, c: C.ink }); label(g, env.t("ما يراه كل طيار"), cx, cy, { s: T.fs, c: C.muted }); }
    if (s2 > 0.6) { const n = E4.filter((e) => r > e).length, t = ["منخفض", "أخفض قليلاً", "على المسار", "أعلى قليلاً", "عالٍ"][n]; label(g, env.t(t), cx, cy, { ...S, s: T.fs + 1, c: n === 0 ? C.power : n === 2 ? C.hyd : C.accent }); T.keep([me[0] - L * 0.45, me[1] - L * 0.2, L, L * 0.42]); const e = P(0.98, 0.98); T("المسار", Math.min(e[0], A[0] + A[2] - 32 * z), e[1], { at: "tTb", d: 14 * z, c: C.accent }); if (p > 0.66) { const h = P(0.6, 0.32); T("ارتفاع ثابت", h[0], h[1], { at: "rbB", d: 12 * z, c: C.hyd }); } T("الزوايا مكبّرة", A[0] + A[2] * 0.5, A[1] + 4, { at: "b", d: 6, w: 500, c: C.muted, bg: null }); }
    if (s3 > 0.6) { T("الصف البعيد", ...P(0, 0, 8 * z), { at: "tT", d: 16 * z }); T("الصف القريب", ...P(0.17, 0, -6 * z), { at: "br", d: 4 }); label(g, env.t("على المسار"), cx, cy, { ...S, s: T.fs + 1, c: C.hyd }); }
  },
};
