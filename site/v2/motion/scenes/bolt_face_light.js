// E252: what a bolt's face says, and how to make it speak. Six bolts of one size and one colour in a tray; the first is wiped clean and still looks blank, because the lamp shines from the front; the lamp moves to the
// side and every raised line throws a shadow: a star. Then the others, one after another under the same lamp: cross, one dash, two dashes at opposite ends, triangle, nothing. Each goes back to the tray with its name, and
// at the end the blank one is refused and the star still has to meet the catalog's sheet before its hole. Shapes: FAA-H-8083-30B, Figure 7-19, p. 7-40. The fitting is an example, not a drawing of the aircraft's own.
import { seg, lerp, alpha, mix, z1, tags, box, disc, line, poly, fade, tick, cross, doc, PI2 } from "../draw.js";
const { min, sin, cos } = Math, A6 = [0, 1, 2, 3, 4, 5].map((i) => i * PI2 / 6), a2 = -0.58;
// the marks in units of the head's half width: lists of strokes
const ray = (a, r0, r1) => [[cos(a) * r0, sin(a) * r0], [cos(a) * r1, sin(a) * r1]], X = (a, r) => ray(a, -r, r), tri = [0, 1, 2, 0].map((i) => [sin(i * PI2 / 3) * 0.36, 0.06 - cos(i * PI2 / 3) * 0.36]);
const M = [[X(0, 0.3), X(PI2 / 6, 0.3), X(-PI2 / 6, 0.3)], [X(0, 0.27), X(PI2 / 4, 0.27)], [ray(Math.PI, 0.06, 0.52)], [ray(a2, 0.42, 0.8), ray(a2 + Math.PI, 0.42, 0.8)], [tri, X(0.8, 0.1), X(-0.8, 0.1)], []];
const NM = ["فولاذ قياسي", "فولاذ قياسي", "مقاوم للتآكل", "ألومنيوم", "ضيق التفاوت", "مادة ضعيفة"];
// when each head is under the lamp: rises, is lit from the side, goes back
const K = [[-1, 0.2, 0.31], [0.32, 0.37, 0.43], [0.44, 0.49, 0.555], [0.565, 0.615, 0.68], [0.69, 0.74, 0.8], [0.81, 0.845, 0.885]];
export default {
  id: "bolt_face_light", kind: "diagram", dur: 28,
  labels: { "فولاذ قياسي": "Standard steel", "مقاوم للتآكل": "Corrosion resistant", "ألومنيوم": "Aluminum alloy", "ضيق التفاوت": "Close tolerance", "مادة ضعيفة": "Low strength", "شحم": "Grease", "الضوء من الأمام": "Light from the front", "الضوء من الجنب": "Light from the side", "ظل الخط": "Shadow", "الكتالوج": "Catalog", "ثقب الوصلة": "Hole of the joint" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), wide = W / H > 1.35, met = mix(C.panel, C.struct, 0.75), white = "#fff", dark = mix(met, "#000", 0.72);
    const bx = wide ? W * 0.25 : W * 0.5, by = wide ? H * 0.5 : H * 0.29, R = wide ? min(W * 0.15, H * 0.33) : H * 0.2, cw = wide ? W * 0.17 : W / 3, ch = wide ? H * 0.47 : H * 0.205, r0 = min(cw * 0.33, ch * 0.31);
    const cell = (i) => { const c = i % 3, x = env.lang === "en" ? c : 2 - c; return [(wide ? W * 0.48 : 0) + cw * (x + 0.5), (wide ? H * 0.03 : H * 0.585) + ch * ((i / 3 | 0) + (wide ? 0.44 : 0.4))]; };
    // a head from above: la the lamp's side, s how low its light comes (0 straight from the front); m how much of the mark has been read
    const head = (x, y, r, i, s, la, m = 1) => { const lx = cos(la), ly = sin(la), P = A6.map((a) => [x + cos(a) * r, y + sin(a) * r]);
      A6.forEach((a, k) => { const q = P[(k + 1) % 6], n = a + PI2 / 12, d = cos(n) * lx + sin(n) * ly; poly(g, [[x, y], P[k], q], mix(met, d > 0 ? white : "#000", (d > 0 ? 0.35 : -0.5 * d) * (0.35 + 0.65 * s))); }); poly(g, P, null, C.ink, r > 40 ? 2 : 1.3);
      const gr = g.createRadialGradient(x + lx * r * 0.8 * s, y + ly * r * 0.8 * s, r * 0.05, x, y, r * 1.1); gr.addColorStop(0, mix(met, white, 0.5)); gr.addColorStop(1, mix(met, "#000", 0.22 * s)); disc(g, x, y, r * 0.84, gr, alpha(C.ink, 0.3), 1);
      if (m > 0.01) for (const [dx, c, w] of [[-0.075 * s, alpha(dark, 0.95 * s * m), 0.085], [0, alpha(mix(met, white, 0.55 + 0.35 * s), m * (0.25 + 0.75 * s)), 0.07]]) for (const q of M[i]) line(g, q.map(([u, v]) => [x + (u + lx * dx) * r, y + (v + ly * dx) * r]), c, Math.max(1.6, w * r)); };
    const la = -2.45, up = K.map(([a, , c]) => seg(p, a, a + 0.035) * (1 - seg(p, c, c + 0.035))), now = up.findIndex((u) => u > 0.5), side = now < 0 ? 0 : seg(p, K[now][1] - 0.02, K[now][1] + 0.025) * (1 - seg(p, K[now][2] - 0.01, K[now][2])), wipe = seg(p, 0.045, 0.12), last = seg(p, 0.915, 0.935), go = seg(p, 0.95, 0.985);
    // the tray
    const c0 = cell(0), c5 = cell(5), tx = min(c0[0], c5[0]) - cw * 0.48, ty = c0[1] - ch * (wide ? 0.43 : 0.38); box(g, tx, ty, cw * 2.96, ch * 1.97, 8, mix(C.panel, C.struct, 0.14), alpha(C.ink, 0.35), 1.4);
    K.forEach((k, i) => { const [x, y] = cell(i), done = seg(p, k[2] + 0.02, k[2] + 0.04), here = up[i] < 0.02 && !(i === 0 && go > 0), hot = i === now;
      if (!here) { g.setLineDash([3, 4]); poly(g, A6.map((a) => [x + cos(a) * r0, y + sin(a) * r0]), null, alpha(C.ink, 0.4), 1.2); g.setLineDash([]); } else head(x, y, r0, i, done, la, done);
      const nm = hot && side > 0.6 || done > 0.5; if (nm) T(NM[i], x, y + r0 * 0.87, { at: "b", d: 4 * z, c: hot ? C.accent : i === 5 && last ? C.power : C.ink, mw: cw - 14, s: min(12 * z, 14) }); });
    // the lamp and its light, then the head under it
    const lit = 1 - last; fade(g, lit, () => { const d = lerp(0.2, 1.42, side), sw = now === 5 ? la + PI2 * seg(p, 0.845, 0.883) : la, L = [bx + cos(sw) * R * d, by + sin(sw) * R * d], big = up.map((u, i) => [u, i]).sort((a, b) => a[0] - b[0]);
      for (const [u, i] of big) if (u > 0.02) { const [x, y] = cell(i); head(lerp(x, bx, u), lerp(y, by, u), lerp(r0, R, u), i, side, sw, i || p > 0.02 ? 1 : 0); }
      if (wipe < 1) { g.save(); g.beginPath(); A6.forEach((a, k) => g[k ? "lineTo" : "moveTo"](bx + cos(a) * R, by + sin(a) * R)); g.clip(); const wx = lerp(bx - R * 1.3, bx + R * 1.3, wipe); g.beginPath(); g.rect(wx, by - R, 3 * R, 2 * R); g.clip(); for (let i = 0; i < 16; i++) { const a = i * 2.4, q = R * 0.92 * Math.sqrt((i + 0.5) / 16); disc(g, bx + cos(a) * q, by + sin(a) * q, R * (0.3 + 0.1 * sin(i * 5)), alpha(mix(C.bg, C.struct, 0.2), 0.5)); } g.restore();
        const f = [[-0.5, -0.62], [-0.05, -0.7], [0.3, -0.5], [0.2, -0.05], [0.36, 0.4], [-0.02, 0.66], [-0.46, 0.55], [-0.36, 0]].map(([u, v]) => [wx + u * R * 0.75, by + (v + 0.12 * sin(wipe * 19)) * R * 0.95]); if (wipe > 0.01) { poly(g, f, mix(C.panel, C.ink, 0.85), C.ink, 1.6); line(g, [f[1], f[7], f[5]], alpha(C.bg, 0.35), 2); line(g, [f[2], f[3], f[4]], alpha(C.bg, 0.25), 2); } }
      const on = p < 0.13 ? 0 : 1; if (on) { const a = sw, w = R * 0.16, wd = R * lerp(0.24, 0.72, side), n = [-sin(a), cos(a)], e = side > 0.05 ? [bx + cos(a) * R * 0.5, by + sin(a) * R * 0.5] : null; if (e) poly(g, [[L[0] + n[0] * w, L[1] + n[1] * w], [e[0] + n[0] * wd, e[1] + n[1] * wd], [e[0] - n[0] * wd, e[1] - n[1] * wd], [L[0] - n[0] * w, L[1] - n[1] * w]], alpha(C.accent, 0.3 * side));
        // seen from the front the lamp is a glare on the face; from the side it is a torch
        if (side < 0.95 && !now) disc(g, bx, by, R * 0.7, alpha(white, 0.3 * (1 - side) * seg(p, 0.13, 0.15) * (1 - seg(p, 0.29, 0.3))));
        if (side > 0.05) { g.save(); g.globalAlpha *= side; g.translate(L[0], L[1]); g.rotate(a); box(g, 0, -R * 0.17, R * 0.16, R * 0.34, 3, C.accent, C.ink, 1.4); box(g, R * 0.16, -R * 0.1, R * 0.42, R * 0.2, 3, mix(C.panel, C.ink, 0.45), C.ink, 1.4); g.restore(); } }
      T.keep([bx - R * 0.6, by - R * 0.6, R * 1.2, R * 1.2]);
      if (p < 0.045) T("شحم", bx + R * 0.9, by, { at: "rb", d: 10, c: C.muted }); if (p > 0.14 && p < 0.19) T("الضوء من الأمام", bx, by + R * 0.87, { at: "b", d: 7 * z, c: C.accent }); if (p > 0.22 && p < 0.31) { T("الضوء من الجنب", bx - R * 0.7, by + R * 0.9, { at: "b", d: 7 * z, c: C.accent }); line(g, [[bx + R * 0.26, by + R * 0.06], [bx + R * 0.7, by + R]], C.ink, 1.5); T("ظل الخط", bx + R * 0.7, by + R * 0.9, { at: "b", d: 7 * z }); } });
    // the star meets the sheet, then the hole; the blank face is refused
    if (last > 0) fade(g, last, () => { const s = R * 0.62, dx = bx + (env.lang === "en" ? -1 : 1) * R * (wide ? 0.8 : 0.98), hx = 2 * bx - dx, y = by - R * 0.1; doc(g, dx - s * 0.75, y - s, s * 1.5, s * 2, C, { lines: 4, title: env.t("الكتالوج"), s: 12 * z }); g.beginPath(); g.arc(hx, y, s, 0, PI2); g.fillStyle = mix(C.panel, C.struct, 0.42); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 1.8; g.stroke(); disc(g, hx, y, s * 0.42, C.bg, go > 0.95 ? C.ink : C.accent, 2.2); T("ثقب الوصلة", hx, y + s, { at: "b", d: 6 * z });
      const [x, yy] = cell(0), v = seg(go, 0, 0.5), w = seg(go, 0.5, 1), ax = dx, ay = y + s * 0.45, r = lerp(r0, s * 0.66, v); if (go > 0) { head(w ? lerp(ax, hx, w) : lerp(x, ax, v), w ? lerp(ay, y, w) : lerp(yy, ay, v), r, 0, 1, la); if (v > 0.98) tick(g, dx + s * 0.62, y + s * 0.9, 10 * z, C); }
      const q = cell(5); cross(g, q[0] + r0 * 0.85, q[1] - r0 * 0.75, 9 * z, C); });
  },
};
