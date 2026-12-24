// E002: the publications as sheets lying one above the other over the job. Where a sheet says nothing about the job there is a hole in it; you look down from above, and the first sheet that covers the job governs.
// A bulletin lies beside, until a directive adopts it; the general circular is reached only through a hole in the manufacturer's manual.
import { seg, lerp, alpha, mix, z1, tags, line, curve, disc, box, poly, arrow, tick, fade } from "../draw.js";
const down = (p) => seg(p, 0.2, 0.28) - seg(p, 0.74, 0.78) + seg(p, 0.85, 0.94), adopt = (p) => seg(p, 0.55, 0.63) - seg(p, 0.75, 0.79), two = (p) => seg(p, 0.78, 0.83);
export default {
  id: "doc_stack", kind: "diagram", dur: 24,
  labels: { "توجيهات الصلاحية": "Airworthiness directives", "البيانات المعتمدة": "Approved data", "دليل المصنّع": "Manufacturer's manual", "نشرة خدمة": "Service bulletin", "خرطوم وقود": "Fuel hose", "إصلاح قشرة": "Skin repair" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), wide = W > H * 1.35, lx = () => x0 + w + d * 0.6, top = 34 * z, gap = (H - top - 8) / 5, h = gap * 0.66, w = Math.min(W * (wide ? 0.5 : 0.45), gap * 5.4), d = h * 1.1, x0 = wide ? W * 0.42 - (w + d) / 2 : 10, Y = (i) => top + gap * (i + 1) - 2;
    const at = (u, v, y) => [x0 + u * w + v * d, y - v * h], quad = (a, b, c, e, y) => [at(a, c, y), at(b, c, y), at(b, e, y), at(a, e, y)], U = [0.31, 0.69], V = [0.2, 0.8], cx = at(0.5, 0.5, 0)[0], mid = (i) => Y(i) - h / 2;
    const t2 = two(p), ad = adopt(p), shut = [ad > 0.97 ? 1 : 0, 0, 1 - t2, 1], gov = p > 0.8 ? 3 : ad > 0.9 ? 0 : 2, full = p > 0.8 ? 3 : 2, y1 = top - 8 * z, end = Math.min(lerp(y1, mid(full), down(p)), ad > 0.9 ? mid(0) : 1e9), NM = ["توجيهات الصلاحية", "البيانات المعتمدة", "دليل المصنّع", "AC 43.13-1B"];
    const hit = Math.abs(end - mid(gov)) < 3, beam = (a, b) => { b = Math.min(b, end); if (b <= a) return; line(g, [[cx, a], [cx, b]], alpha(C.accent, 0.22), 15 * z, { cap: "butt" }); line(g, [[cx, a], [cx, b]], C.accent, 2.6 * z, { dash: [9 * z, 6 * z], off: -p * 500, cap: "butt" }); };
    // the job lies on the bench
    poly(g, quad(0, 1, 0, 1, Y(4)), mix(C.bg, C.struct, 0.16), C.muted, 1.2);
    fade(g, 1 - t2, () => { const q = curve([at(0.2, 0.34, Y(4)), at(0.4, 0.1, Y(4)), at(0.55, 0.85, Y(4)), at(0.8, 0.6, Y(4))], 10), n = q.length; line(g, q, mix(C.panel, C.fuel, 0.75), 9 * z); line(g, q, alpha(C.ink, 0.5), 1.2, { dash: [3, 4] }); for (const [a, b] of [[q[0], q[3]], [q[n - 1], q[n - 4]]]) line(g, [a, [lerp(a[0], b[0], 0.7), lerp(a[1], b[1], 0.7)]], C.ink, 12 * z, { cap: "butt" }); });
    fade(g, t2, () => { poly(g, quad(0.24, 0.78, 0.14, 0.86, Y(4)), mix(C.panel, C.struct, 0.75), C.ink, 1.5); for (let i = 0; i < 7; i++) for (const v of [0.26, 0.74]) disc(g, ...at(0.3 + i * 0.07, v, Y(4)), 1.8 * z, C.ink); });
    if (p < 0.76 || p > 0.8) T(t2 > 0.5 ? "إصلاح قشرة" : "خرطوم وقود", lx(), mid(4), { at: "r", d: 8, c: C.ink });
    if (end > mid(4)) beam(mid(3), mid(4));
    for (let i = 3; i >= 0; i--) { const a = seg(p, 0.02 + (3 - i) * 0.032, 0.06 + (3 - i) * 0.032), y = Y(i) - 26 * z * (1 - a), on = hit && gov === i && p > 0.2, c = on ? C.accent : C.muted;
      fade(g, a, () => { g.save(); g.beginPath(); for (const q of [quad(0, 1, 0, 1, y), quad(U[0], U[1], V[0], V[1], y).reverse()]) { q.forEach((e, k) => (k ? g.lineTo(...e) : g.moveTo(...e))); g.closePath(); } g.fillStyle = alpha(mix(C.panel, on ? C.accent : C.struct, on ? 0.3 : 0.28), 0.95); g.fill("evenodd"); g.strokeStyle = c; g.lineWidth = on ? 2.2 : 1.3; g.stroke(); g.restore();
        for (const v of [0.32, 0.56, 0.8]) for (const [a0, a1] of [[0.06, 0.25], [0.75, 0.94]]) line(g, [at(a0, v, y), at(a1, v, y)], alpha(C.ink, 0.35), 1.6);
        const s = shut[i]; if (s > 0) { const e = lerp(U[0], U[1], s); poly(g, quad(U[0], e, V[0], V[1], y), mix(C.panel, on ? C.accent : C.struct, on ? 0.55 : 0.5), c, 1.3); if (s > 0.9) for (const v of [0.35, 0.5, 0.65]) line(g, [at(0.36, v, y), at(0.64, v, y)], alpha(C.ink, 0.85), 1.8); } });
      if (a > 0.6) T(NM[i], lx(), Y(i) - h / 2, { at: "r", d: 8, c: on ? C.accent : C.ink, raw: i === 3, mw: W - lx() - 24 });
      beam(i ? mid(i - 1) : y1, mid(i)); if (on) tick(g, cx, mid(i), 8 * z, C, C.accent); }
    // the bulletin: beside the hole in the manual, then carried up onto the directive's hole
    const b = seg(p, 0.37, 0.44), gone = seg(p, 0.75, 0.79); if (b > 0) fade(g, b * (1 - gone), () => { const bc = mix(C.sys, C.accent, ad), u = lerp(-0.02 - 0.3 * (1 - b), U[0], ad), k = lerp(0.3, 0.38, ad), y = lerp(Y(2) - 3 * z, Y(0), ad); poly(g, quad(u, u + k, V[0], V[1], y), mix(C.panel, bc, 0.4), bc, 1.8); for (const v of [0.35, 0.5, 0.65]) line(g, [at(u + k * 0.14, v, y), at(u + k * 0.86, v, y)], alpha(C.ink, 0.85), 1.8);
      if (ad < 0.05) T("نشرة خدمة", ...at(u + k * 0.4, 0, y), { at: "b", d: 3, c: C.sys }); else if (ad < 0.98) { const q = at(u + k / 2, 1, y); arrow(g, q[0], q[1] - 2, q[0], q[1] - 20 * z, C.accent, 2.4, 8); } });
    if (ad > 0.97 && p < 0.75) tick(g, cx, mid(0), 8 * z, C, C.accent);
    // the eye above
    const ex = cx, ey = top - 18 * z, r = 13 * z; g.beginPath(); g.moveTo(ex - r * 1.5, ey); g.quadraticCurveTo(ex, ey - r * 1.7, ex + r * 1.5, ey); g.quadraticCurveTo(ex, ey + r * 1.7, ex - r * 1.5, ey); g.fillStyle = C.ink; g.fill(); disc(g, ex, ey + r * 0.15, r * 0.62, C.accent, C.bg, 1.5); disc(g, ex, ey + r * 0.2, r * 0.26, C.bg);
  },
};
