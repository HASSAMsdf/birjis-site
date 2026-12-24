// E149: one place, greatly enlarged: the piston ring on the left, the cylinder wall on the right. The same film of oil lubricates, cools, seals, cleans and protects.
import { cl, seg, lerp, alpha, mix, tags, head, poly, disc, box, line, arrow, fade, PI2 } from "../draw.js";
const M = (v, q) => ((v % q) + q) % q, AT = [0, 0.16, 0.34, 0.52, 0.68, 0.84, 1.01], NAME = ["بلا زيت", "تزييت", "تبريد", "إحكام", "تنظيف", "حماية"];
export default {
  id: "film_five_jobs", kind: "diagram", dur: 24,
  labels: { "بلا زيت": "No oil", "تزييت": "Lubrication", "تبريد": "Cooling", "إحكام": "Sealing", "تنظيف": "Cleaning", "حماية": "Protection", "المكبس": "Piston", "الحلقة": "Ring", "جدار الأسطوانة": "Cylinder wall", "غشاء الزيت": "Oil film", "غاز الاحتراق": "Combustion gas", "جسيمات": "Particles", "رطوبة": "Moisture", "حرارة": "Heat" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const i = AT.findIndex((a, k) => p < AT[k + 1]), T = tags(g, W, H, C, env), y0 = 38, bh = H - y0 - 34, k = Math.min(W / 358, bh / 270), x0 = W / 2 - 150 * k, X = (u) => x0 + u * k, on = (n) => seg(p, AT[n], AT[n] + 0.04) * (1 - seg(p, AT[n + 1] - 0.02, AT[n + 1] + 0.01));
    const oil = C.accent, film = seg(p, 0.14, 0.24), run = p < AT[5] ? 1 : 0, move = p < 0.85 ? Math.sin(p * PI2 * 9) * 12 * k * (1 - seg(p, 0.8, 0.85)) : 0, my = y0 + bh * 0.47 + move, gap = lerp(1, 17, film) * k, xw = X(196), xr = xw - gap, tooth = (x, y, s) => x + s * 3.4 * k * Math.abs(Math.sin(y * 0.24 / k));
    g.save(); g.beginPath(); g.rect(0, y0, W, bh); g.clip();
    // the gas above the piston, the wall
    const top = my - 74 * k; g.fillStyle = alpha(C.caution, 0.1 + 0.16 * on(3)); if (run) g.fillRect(0, y0, xw, top - y0);
    const wl = [[W, y0], [W, y0 + bh]]; for (let y = y0 + bh; y >= y0; y -= 5) wl.push([tooth(xw, y, 1), y]); poly(g, wl, mix(C.panel, C.struct, 0.55), C.struct, 1.6);
    // the film: a coat on the wall everywhere, thick beside the ring
    if (film > 0.01) { const c = [], yo = lerp(y0 + bh, y0, seg(p, 0.13, 0.22)); for (let y = yo; y <= y0 + bh; y += 5) c.push([tooth(xw, y, 1) + 1, y]); c.push([xw - 9 * k, y0 + bh], [xw - 9 * k, yo]); fade(g, 0.6, () => poly(g, c, oil)); }
    // the piston and its ring
    box(g, -10, top, X(166) + 10, bh + 160, 8 * k, mix(C.panel, C.struct, 0.32), C.muted, 1.6); const r0 = my - 26 * k, r1 = my + 26 * k; box(g, X(84), r0 - 6 * k, X(166) - X(84) + 2, 64 * k, 3, C.bg);
    const rp = [[X(92), r0], [X(92), r1]]; for (let y = r1; y >= r0; y -= 4) rp.push([tooth(xr, y, -1), y]); if (film > 0.01) fade(g, film * 0.6, () => { g.fillStyle = oil; g.fillRect(xr - 4 * k, r0, Math.max(0, gap - 5 * k), r1 - r0); }); poly(g, rp, mix(C.panel, C.struct, 0.75), C.ink, 1.8);
    // no oil: sparks where the peaks meet; then the four things that happen in the film
    if (film < 0.5) fade(g, 1 - 2 * film, () => { g.fillStyle = alpha(C.power, 0.55); g.fillRect(xw - 3 * k, r0, 6 * k, r1 - r0); for (let n = 0; n < 9; n++) { const y = lerp(r0 + 3, r1 - 3, n / 8), u = M(n * 0.37 + p * 26, 1); line(g, [[xw - (3 + 8 * u) * k, y - 9 * u * k], [xw - (7 + 17 * u) * k, y - (4 + 19 * u) * k]], alpha(C.power, 1 - 0.8 * u), 2.4); } });
    fade(g, on(2), () => { for (let n = 0; n < 9; n++) { const u = M(n / 9 + p * 5, 1), q = cl(u / 0.45, 0, 1), d = cl((u - 0.45) / 0.55, 0, 1), y = my + ((n % 3) - 1) * 15 * k; disc(g, lerp(X(20), xw - 9 * k, q), lerp(y, y0 + bh + 10, d), 5.5 * k, alpha(C.caution, 0.95), C.bg, 1); } });
    fade(g, on(3), () => { for (let n = 0; n < 4; n++) { const y = top - (34 + 9 * M(p * 40 + n * 0.3, 1)) * k; arrow(g, X(32 + n * 38), y, X(32 + n * 38), y + 27 * k, C.caution, 2.6, 9); } arrow(g, xw - 9 * k, top + 6 * k, xw - 9 * k, r0 - 6 * k, C.caution, 3, 9); line(g, [[xr - 6 * k, r0 - 1], [xw + 3 * k, r0 - 1]], C.ink, 4 * k); });
    fade(g, on(4), () => { for (let n = 0; n < 8; n++) { const u = M(n / 8 + p * 4, 1), y = lerp(y0 + bh * 0.2, y0 + bh + 8, u), s = (3 + (n % 3)) * k, x = xw - (5 + (n % 2) * 4) * k; poly(g, [[x - s, y], [x, y - s], [x + s * 1.1, y + s * 0.3], [x - s * 0.2, y + s]], C.ink, C.bg, 1); } });
    fade(g, on(5), () => { for (let n = 0; n < 7; n++) { const u = cl(M(n * 0.618, 1) + (p - 0.84) * 3.6, 0, 1); disc(g, lerp(X(66 + 17 * (n % 3)), xw - 14 * k, u), lerp(y0 + 12 * k, top - 9 * k, n / 6), 5 * k, alpha(C.ctrl, 0.75), C.ctrl, 1.4); } });
    g.restore();
    head(g, env.t(NAME[i]), W, C, { c: i ? (i === 5 ? C.hyd : oil) : C.power });
    for (let n = 1; n < 6; n++) disc(g, W / 2 + (env.lang === "en" ? n - 3 : 3 - n) * 18, H - 13, 5, i >= n ? oil : C.panel, C.muted, 1.4);
    T.keep([0, H - 24, W, 24]); T.keep([xr - 26 * k, r0 - 8 * k, 44 * k, r1 - r0 + 16 * k]); T("المكبس", X(44), Math.min(y0 + bh - 16, my + 66 * k), { at: "c", c: C.muted }); T("الحلقة", X(128), my, { at: "c" }); T("جدار الأسطوانة", (xw + W) / 2 + 3, y0 + bh * 0.8, { at: "c", c: C.muted, mw: W - xw - 14 });
    if (i > 0) T("غشاء الزيت", xw + 5 * k, my, { at: "r", d: 12, c: oil, mw: W - xw - 22 }); if (i === 2) T("حرارة", X(20), my + 14 * k, { at: "bt", d: 8, c: C.caution }); if (i === 3) T("غاز الاحتراق", X(60), y0 + 16, { at: "c", c: C.caution }); if (i === 4) T("جسيمات", xw + 5 * k, y0 + bh * 0.27, { at: "r", d: 12 }); if (i === 5) T("رطوبة", X(26), y0 + 20 * k, { at: "c", c: C.ctrl });
  },
};
