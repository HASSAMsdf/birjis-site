// E246: a fluid and its rubber ring are one pair (FAA-H-8083-31B, p. 12-3, 12-36 and 13-69; FAA-H-8083-30B, p. 7-32). Two small brakes, each with its own fluid and its own ring: both work. The fluids change places: the ring made for
// mineral fluid fails and lets it past, the butyl ring swells in petroleum and holds the piston down. Draining is not enough; new rings and the right fluid bring both back. Red is the dye of the mineral fluid here, not a warning.
import { seg, segLin, alpha, mix, z1, tags, line, arrow, disc, box, fade, tick, rr } from "../draw.js";
const { min, max, sin, cos } = Math, TEST = [[0.05, 0.17], [0.42, 0.6], [0.86, 0.98]], hit = ([a, b], p) => seg(p, a, a + (b - a) * 0.4) - seg(p, a + (b - a) * 0.62, b);
export default {
  id: "fluid_and_ring", kind: "diagram", dur: 26,
  labels: { "سائل معدني": "Mineral", "إستر الفوسفات": "Phosphate ester", "حلقة": "Ring", "البطانة": "Lining", "تبادل السائلان": "Fluids exchanged", "تسرّب": "Leaks", "تنتفخ": "Swells", "حلقتان جديدتان": "New rings" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), u = min(W / 12.4, H / 9.9), cy = H / 2 - 2.75 * u, sp = min(1.6, (W / u - 12.4) / 4), M = mix(C.power, C.bg, 0.12), E = mix(C.ctrl, C.power, 0.38), metal = mix(C.panel, C.struct, 0.75), rub = mix(C.bg, C.ink, 0.2), bad = seg(p, 0.41, 0.48), fresh = seg(p, 0.74, 0.77), hurt = bad * (1 - fresh);
    // how full each circuit is: emptied and filled again twice
    const lvl = 1 - seg(p, 0.2, 0.26) + seg(p, 0.29, 0.36) - seg(p, 0.66, 0.72) + seg(p, 0.78, 0.84), swap = p > 0.275 && p < 0.75;
    for (const s of [-1, 1]) {
      const c = (s < 0) !== swap ? M : E, X = (x) => W / 2 + s * (0.38 + sp + x) * u, Y = (y) => cy + y * u, bx = (x, y, w, h, r, f, e, l) => box(g, min(X(x), X(x + w)), Y(y), w * u, h * u, r, f, e, l);
      const t1 = hit(TEST[0], p) + hit(TEST[2], p), t2 = hit(TEST[1], p), stay = s > 0 ? seg(p, 0.42, 0.49) * (1 - seg(p, 0.74, 0.78)) : t2, d = 1.1 * (t1 + (s > 0 ? stay * 0.85 : t2 * 1.35)), out = 0.75 * (t1 + (s > 0 ? stay * 0.85 : t2 * 0.12)), pool = s < 0 ? 0.62 * segLin(p, 0.43, 0.5) * (1 - seg(p, 0.68, 0.72)) : 0, py = 1.25 + d;
      // the bore, the way out to the lining, the disc
      const fluid = (y0) => { g.save(); g.beginPath(); g.rect(min(X(0.55), X(6)), Y(5.75 - (5.75 - y0) * lvl), 5.45 * u, 6 * u); g.clip(); g.fillStyle = c; g.beginPath(); g.rect(min(X(0.55), X(3.05)), Y(y0), 2.5 * u, (5.75 - y0) * u); g.rect(min(X(3), X(3.95 + out)), Y(4.75), (0.95 + out) * u, u); g.fill(); g.restore(); };
      bx(0.3, -0.35, 3, 6.35, 4, mix(C.bg, C.panel, 0.7), metal, 3); bx(3.2, 4.5, 1.5, 1.5, 2, mix(C.bg, C.panel, 0.7), metal, 3); g.fillStyle = mix(C.bg, C.panel, 0.7); g.fillRect(min(X(2.9), X(3.5)), Y(4.75), 0.6 * u, u); fluid(py + 0.95);
      if (pool > 0.01) { g.fillStyle = c; g.fillRect(min(X(0.55), X(3.05)), Y(py - pool), 2.5 * u, pool * u); }
      const go = 6 * segLin(p, 0, 1), slow = out; bx(5.35, 3.4, 0.35, 3.1, 1, mix(metal, C.ink, 0.2), C.ink, 1.2); g.save(); rr(g, min(X(5.35), X(5.7)), Y(3.4), 0.35 * u, 3.1 * u, 1); g.clip(); for (let i = -1; i < 7; i++) line(g, [[X(5.35), Y(3.4 + (i + go % 1) * 0.5)], [X(5.7), Y(3.52 + (i + go % 1) * 0.5)]], alpha(C.bg, 0.8), 1.6); g.restore();
      bx(3.92 + out, 4.72, 0.34, 1.06, 1, metal, C.ink, 1.2); bx(4.26 + out, 4.6, 0.34, 1.3, 1, slow > 0.6 ? C.accent : mix(C.panel, C.accent, 0.55), C.ink, 1.2);
      // the piston with its groove, the ring cut through at both walls
      bx(1.55, py - 2.5, 0.5, 2.6, 1, mix(C.panel, C.ink, 0.45), null); bx(0.62, py, 2.36, 0.95, 2, mix(C.panel, C.ink, 0.45), C.ink, 1.4);
      for (const w of [0, 1]) {
        const qx = w ? 2.72 : 0.88, qy = py + 0.475, k = w ? 1 : -1, r = 0.31 * (s > 0 ? 1 + 0.5 * hurt : 1 - 0.18 * hurt); bx(qx - 0.29, qy - 0.33, 0.58, 0.66, 1, C.bg);
        g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, b = s < 0 ? 1 - hurt * (0.13 + 0.13 * sin(a * 5 + w) + 0.1 * sin(a * 9)) : 1, x = X(qx + cos(a) * r * b * (s > 0 ? 1 - 0.12 * hurt : 1)), y = Y(qy + sin(a) * r * b * (s > 0 ? 1 + 0.25 * hurt : 1)); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); g.fillStyle = rub; g.fill(); g.strokeStyle = hurt > 0.3 ? C.caution : p > 0.74 && p < 0.86 ? C.accent : C.ink; g.lineWidth = 2; g.stroke();
        // what gets past the failed ring, up the wall
        if (s < 0 && hurt > 0.4 && p < 0.62) for (let i = 0; i < 3; i++) { const f = (p * 26 + i / 3) % 1; disc(g, X(qx + k * 0.27), Y(py + 1.15 - 1.5 * f), 0.085 * u, c, C.bg, 0.8); }
      }
      const f = t1 + t2; if (f > 0.04) arrow(g, X(1.8), Y(py - 3.1 - 0.5 * f), X(1.8), Y(py - 2.55), C.accent, 4.5 * z, 12 * z);
      const ok = max(seg(p, 0.13, 0.17) * (1 - seg(p, 0.2, 0.22)), seg(p, 0.93, 0.97)); if (ok > 0) fade(g, ok, () => tick(g, X(2.75), Y(-1), 0.5 * u, C, C.hyd));
      T.keep([min(X(0.3), X(3.3)), Y(-0.35), 3 * u, 6.35 * u]); if (lvl > 0.5) T(c === M ? "سائل معدني" : "إستر الفوسفات", X(1.8), Y(6), { at: "b", d: 6, c: c === M ? mix(C.power, C.ink, 0.35) : mix(E, C.ink, 0.45) });
      if (p > (s < 0 ? 0.47 : 0.53) && p < 0.65) T(s < 0 ? "تسرّب" : "تنتفخ", X(3.02), Y(py + 0.475), { at: s < 0 ? "l" : "r", d: 0.75 * u, lead: 1, c: C.caution });
      if (s > 0 && p < 0.17) T("حلقة", X(3), Y(py + 0.475), { at: "r", d: 0.7 * u, lead: 1 }); if (s < 0 && p < 0.17) T("البطانة", X(4.4 + out), Y(4.6), { at: "t", d: 1.5 * u, lead: 1, c: C.accent });
    }
    if (p > 0.29 && p < 0.42) T("تبادل السائلان", W / 2, cy - 1.2 * u, { at: "c", c: C.ink }); if (p > 0.75 && p < 0.87) T("حلقتان جديدتان", W / 2, cy - 1.2 * u, { at: "c", c: C.accent });
  },
};
