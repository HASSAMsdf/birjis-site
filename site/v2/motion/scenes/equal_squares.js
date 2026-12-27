// E245: Pascal's law between the foot and the wheel (FAA-H-8083-30B, ch. 5, p. 5-27 to 5-29; FAA-H-8083-31B, ch. 13, p. 13-51). The two cylinders are drawn with square sections, one square and four, so that the student can count.
// First the travel: four cubes of fluid leave the narrow one and lie as one layer in the wide one. Then the lining touches, nothing moves, and each square takes the same push: one arrow at the foot, four at the disc.
import { seg, segLin, alpha, mix, z1, tags, line, arrow, box, poly, pipe, fade, rr } from "../draw.js";
const { min, max } = Math, D = 0.4, FOUR = [[0.5, 1.5], [1.5, 1.5], [0.5, 0.5], [1.5, 0.5]];
export default {
  id: "equal_squares", kind: "flow", dur: 22,
  labels: { "دفعة قدمك": "Your push", "مربع واحد": "One square", "أربعة مربعات": "Four squares", "أربع خطوات": "Four steps", "خطوة واحدة": "One step", "البطانة": "Lining", "القرص": "Disc", "العجلة": "Wheel", "أربع دفعات": "Four pushes", "الضغط نفسه": "Same pressure" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), u = min(W / 12, H / 7), ex = max(0, min(4, W / u - 12)), gap = min(2.6, H / u - 6), ox = (W - (11.6 + ex) * u) / 2 + 1.35 * u, oy = (H - (5.65 + gap) * u) / 2 + 1.15 * u, y2 = 1.84 + gap, X = (x) => ox + x * u, Y = (y) => oy + y * u;
    // an oblique solid: the front face, the top, and the left face, the one the fluid pushes on
    const at = (x, y, d) => [X(x - D * d), Y(y - D * d)], face = (x, y, h, d, c, e, w) => poly(g, [at(x, y, 0), at(x, y + h, 0), at(x, y + h, d), at(x, y, d)], c, e, w);
    const solid = (x, y, w, h, d, c, e = C.ink, l = 1.2) => { poly(g, [at(x, y, 0), at(x + w, y, 0), at(x + w, y, d), at(x, y, d)], mix(c, C.ink, 0.14), e, l); face(x, y, h, d, mix(c, C.bg, 0.25), e, l); box(g, X(x), Y(y), w * u, h * u, 0.5, c, e, l); };
    const q = segLin(p, 0.1, 0.4), P = 0.5 * seg(p, 0.46, 0.6) + 0.5 * seg(p, 0.72, 0.84), foot = seg(p, 0.04, 0.09), steel = mix(C.panel, C.struct, 0.7), metal = mix(C.panel, C.ink, 0.55), oil = mix(C.panel, C.hyd, 0.42 + 0.25 * P), fresh = mix(C.panel, C.hyd, 0.85), hot = (k) => mix(C.panel, C.accent, 0.35 + 0.65 * k);
    // a body of fluid; the cubes that make the journey are brighter
    const wet = (x, y, n, a, len) => { solid(x, y, a, n, n, oil, alpha(C.hyd, 0.7), 1); a += x; if (len < 0.01) return; solid(a, y, len, n, n, fresh, C.bg, 1.2); const e = a + len; for (let k = 1; k < len; k++) line(g, [at(a + k, y + n, 0), at(a + k, y, 0), at(a + k, y, n)], C.bg, 1.6); if (n > 1) { line(g, [at(a, y + 1, 0), at(e, y + 1, 0)], C.bg, 1.6); line(g, [at(a, y, 1), at(e, y, 1)], C.bg, 1.6); } };
    const walls = (x, y, n, len) => { poly(g, [at(x, y, 0), at(x + len, y, 0), at(x + len, y, n), at(x, y, n)], null, C.muted, 1.4); box(g, X(x), Y(y), len * u, n * u, 1, null, C.muted, 1.4); };
    const m = 0.4 + 4 * (1 - q), px = m + 4.6, r0 = 1.35 + 0.35 * ex, w = r0 + 0.6 + q, xd = r0 + 2.65, xt = 8.1 + ex;
    pipe(g, [[X(-0.15), Y(0.3)], [X(-1.1), Y(0.3)], [X(-1.1), Y(y2 + 0.7)], [X(r0 - 0.7), Y(y2 + 0.7)]], C, C.hyd, 1, q * 4 * u, { w: 9 * z, gap: 17 });
    // the foot's side: the pedal where it started, the narrow cylinder, its piston and rod, the pedal now
    if (q > 0.05) fade(g, 0.28, () => solid(9, -0.6, 0.22, 1.7, 1.1, metal)); line(g, [at(m + 0.35, 0.5, 0.5), at(px, 0.5, 0.5)], metal, 0.22 * u, { cap: "butt" }); solid(m, 0, 0.4, 1, 1, steel); wet(0, 0, 1, 0.4, m - 0.4); walls(0, 0, 1, 4.85); solid(px, -0.6, 0.22, 1.7, 1.1, foot > 0.5 ? hot(0.4) : metal);
    // the wheel's side: the tire turns with the disc; the wide cylinder, its piston and the lining
    const go = 5 * segLin(p, 0, 0.6) + 1.7 * seg(p, 0.6, 0.88), marks = (x, y, a, h, n, c, s) => { g.save(); rr(g, x, y, a, h, 4); g.clip(); const k = h / n; for (let i = -1; i < n; i++) line(g, [[x, y + (i + go % 1) * k], [x + a, y + (i + go % 1) * k + s]], c, 1.8); g.restore(); };
    const hub = Y(y2 + 0.75); box(g, X(xd + 0.2), hub - 0.22 * u, (xt - xd) * u, 0.44 * u, 2, mix(C.panel, C.struct, 0.35), C.muted, 1.2); box(g, X(xt), Y(y2 - 1.15), 1.9 * u, 3.8 * u, 0.5 * u, mix(C.bg, C.struct, 0.35), C.muted, 1.6); marks(X(xt + 0.12), Y(y2 - 1), 1.66 * u, 3.5 * u, 6, alpha(C.ink, 0.28), 0);
    solid(xd, y2 - 0.55, 0.34, 3.15, 2.2, mix(steel, C.bg, 0.2)); marks(X(xd), Y(y2 - 0.55), 0.34 * u, 3.15 * u, 6, alpha(C.ink, 0.6), 4);
    solid(w + 0.5, y2 + 0.1, 0.55, 1.8, 1.8, hot(0.55 + 0.45 * P)); solid(w, y2, 0.5, 2, 2, steel); wet(r0, y2, 2, 0.6, q); walls(r0, y2, 2, 2.05);
    // the pushes: one at the foot, four at the disc, all of the same length; the squares they come from light up
    const L = (0.55 + 1.15 * P) * u, tile = (x, y, d) => poly(g, [at(x, y, d), at(x, y + 1, d), at(x, y + 1, d + 1), at(x, y, d + 1)], alpha(C.accent, 0.35 + 0.4 * P), C.accent, 2);
    if (foot > 0.05) { const [a, b] = at(px + 0.24, 0.3, 0.1), l = max(L, 0.55 * u) * foot; arrow(g, a + l + 4, b, a + 4, b, C.accent, 5 * z, 13 * z); if (gap > 1.8) T("دفعة قدمك", X(px - 0.1), Y(-1.04), { at: "t", d: 5, c: C.accent }); else T("دفعة قدمك", a + 0.95 * u, b, { at: "t", d: 0.35 * u, c: C.accent }); }
    if (P > 0.02) fade(g, min(1, P * 4), () => { tile(m, 0, 0); for (const [d, y] of FOUR) { tile(w, y2 + y - 0.5, d - 0.5); const [a, b] = at(xd + 0.85, y2 + y, d); arrow(g, a, b, a + L, b, C.accent, 5 * z, 13 * z); } });
    T.keep([X(-1.3), Y(-0.45), (m + 2.1) * u, 1.5 * u]); T.keep([X(r0 - 0.9), Y(y2 - 0.85), 3.9 * u, 2.9 * u]);
    if (p < 0.12) { T("مربع واحد", X(1.8), Y(-0.42), { at: "t", d: 5 }); T("أربعة مربعات", X(r0 + 0.3), Y(y2 + 2), { at: "b", d: 6 }); T("البطانة", X(r0 + 0.9), Y(y2 - 0.75), { at: "t", d: 4, c: C.accent }); T("القرص", X(xd + 0.34), Y(y2 + 2.1), { at: "r", d: 8 }); }
    // the travel, counted
    if (q > 0.02 && p < 0.46) { const y = Y(1.36), a = X(9.1), b = X(px + 0.1), v = Y(y2 + 2.22), e = X(r0 + 0.6); for (const [s, k] of [[a, y], [e, v]]) line(g, [[s, k - 4], [s, k + 4]], C.ink, 2); if (a - b > 9) arrow(g, a, y, b, y, C.ink, 2.4, 8); if (q > 0.3) arrow(g, e, v, X(w), v, C.ink, 2.4, 8); if (q > 0.6) { T("أربع خطوات", (a + b) / 2, y, { at: "b", d: 5 }); T("خطوة واحدة", X(r0 + 1.1), v, { at: "b", d: 5 }); } }
    if (P > 0.3) { T("أربع دفعات", X(xd + 1.6), Y(y2 - 0.35), { at: "t", d: 4, c: C.accent }); T("الضغط نفسه", X(-1.1), Y(1 + gap * 0.5), { at: "r", d: 0.35 * u, c: C.hyd }); if (P > 0.6) T("العجلة", X(xt + 0.95), Y(y2 - 1.15), { at: "t", d: 5 }); }
  },
};
