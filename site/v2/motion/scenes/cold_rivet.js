// E236: why a rivet of 2024 waits in the cold. Copper in lumps, then spread through the hot metal, then trapped there by water: the metal is soft. At room temperature the copper gathers into fine particles
// and the strength climbs; the same rivet kept cold hardly changes, so it is still soft when it is driven, and then it hardens in place (FAA-H-8083-30B, ch. 7, p. 7-14, 7-21 to 7-24; AC 43.13-1B,
// p. 4-19). The curves show the course only: no numbers, because time and temperature come from the specification.
import { seg, lerp, alpha, mix, z1, tags, line, arrow, disc, box, poly, fade, lens, PI2 } from "../draw.js";
const { sin, cos, sqrt, exp, min, max, PI } = Math, N = 18, CU = "#D9824A", OUT = 0.58;
const sun = (i, n) => [sqrt((i + 0.5) / n) * cos(i * 2.4), sqrt((i + 0.5) / n) * sin(i * 2.4)];
// where a copper atom sits: in two lumps, spread out, or in many fine groups of three
const lump = (i) => { const [x, y] = sun(i >> 1, N / 2); return i % 2 ? [x * 0.27 - 0.4, y * 0.27 - 0.25] : [x * 0.27 + 0.36, y * 0.27 + 0.3]; }, fine = (i) => { const v = parseInt("0169cf3724gadh58be"[i], 36), [x, y] = sun(v / 3 | 0, 6); return [x * 0.92 + 0.075 * cos(v % 3 * 2.1), y * 0.92 + 0.075 * sin(v % 3 * 2.1)]; };   // each atom joins the group nearest to it
const S = (t) => 0.14 + 0.8 * (1 - exp(-7 * max(0, t)));
export default {
  id: "cold_rivet", kind: "diagram", dur: 28,
  labels: { "نحاس متكتل": "Copper in lumps", "نحاس موزع": "Copper spread out", "فرن": "Furnace", "ماء": "Water", "طرية الآن": "Soft now", "المتانة": "Strength", "الزمن": "Time", "في الغرفة": "Room", "في الثلاجة": "Refrigerator", "جسيمات دقيقة": "Fine particles", "قاسية: لا تُدق": "Too hard to drive", "طرية: تُدق": "Soft: drive it", "تقوى في مكانها": "Hardens in place" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), nm = (a, b) => p > a && p < b, al = mix(C.panel, C.struct, 0.75), hot = mix(C.power, C.accent, 0.55), room = C.accent, cold = C.ctrl;
    const heat = seg(p, 0.17, 0.3), dip = seg(p, 0.33, 0.37), two = seg(p, 0.47, 0.51), tm = p < 0.66 ? lerp(0, OUT, seg(p, 0.51, 0.65)) : lerp(OUT, 1, seg(p, 0.85, 0.96)), hit = seg(p, 0.71, 0.79), warm = seg(p, 0.17, 0.23) * (1 - dip);
    // a rivet standing on its head, driven when f grows; the two sheets it joins
    const rivet = (x, y, k, f, tint, plates, bad) => { const r = 9 * k, sh = 34 * k, u = lerp(27, 9, f) * k, w = r * lerp(1, 1.55, f); if (plates) { g.globalAlpha *= plates; for (const i of [0, 1]) box(g, x - 46 * k, y - sh * 0.5 + i * sh * 0.25, 92 * k, sh * 0.24, 1, mix(al, C.bg, 0.35 + 0.15 * i), C.ink, 1); g.globalAlpha /= plates; } g.fillStyle = tint; g.fillRect(x - r, y - sh / 2, 2 * r, sh / 2 + 1); box(g, x - w, y - sh / 2 - u, 2 * w, u, f * 4 * k, tint, C.ink, 1.3); if (f < 0.1) { g.fillStyle = tint; g.fillRect(x - r + 0.8, y - sh / 2 - 2, 2 * r - 1.6, 4); } line(g, [[x - r, y - sh / 2], [x - r, y]], C.ink, 1.3); line(g, [[x + r, y - sh / 2], [x + r, y]], C.ink, 1.3); g.beginPath(); g.ellipse(x, y, r * 2, r * 1.25, 0, 0, PI); g.closePath(); g.fillStyle = tint; g.fill(); g.strokeStyle = C.ink; g.stroke(); if (bad) for (const i of [-0.6, 0.1, 0.7]) line(g, [[x + i * w, y - sh / 2 - u], [x + (i + 0.12) * w, y - sh / 2 - u * 0.62], [x + (i - 0.04) * w, y - sh / 2 - u * 0.3]], alpha(C.power, bad), 2 * k); };
    // the metal under the glass
    const metal = (x, y, R, sp, fi, shake) => lens(g, x, y, R, C, () => { g.fillStyle = mix(al, C.bg, 0.45); g.fillRect(x - R, y - R, 2 * R, 2 * R); const s = R * 0.17; for (let a = -7; a < 8; a++) for (let b = -7; b < 8; b++) disc(g, x + (a + (b & 1) / 2) * s, y + b * s * 0.87, s * 0.42, alpha(al, 0.8)); for (let i = 0; i < N; i++) { const a = lump(i), b = sun(i, N), c = fine(i), q = (n) => lerp(lerp(a[n], b[n] * 0.93, sp), c[n], fi) * R * 0.92 + shake * 2.4 * z * sin(p * 500 + i * 1.7 + n * 2); disc(g, x + q(0), y + q(1), s * 0.55, CU, C.ink, 1); } });
    const R1 = min(W * 0.25, H * 0.25), R2 = min(W * 0.155, H * 0.165), R = lerp(R1, R2, two), lx = lerp(W * 0.29, W * 0.22, two), ly = lerp(H * 0.3, H * 0.2, two), kx = [W * 0.22, W * 0.72], ry = H * 0.545, k = z * 0.95, age = seg(tm, 0, OUT * 0.75), late = seg(tm, OUT, 0.9);
    // furnace, then water
    fade(g, 1 - two, () => { const x = W * 0.76, y = H * 0.3, w = W * 0.17, h = H * 0.23, wet = seg(p, 0.31, 0.35);
      box(g, x - w, y - h, 2 * w, 2 * h, 8, mix(C.bg, wet ? cold : hot, 0.16 + 0.2 * (wet || heat)), C.ink, 1.8); if (wet) { g.fillStyle = alpha(cold, 0.5 * wet); g.fillRect(x - w + 2, y - h * 0.45, 2 * w - 4, h * 1.45 - 2); for (let i = 0; i < 12; i++) { const u = (p * 34 + i * 0.37) % 1; disc(g, x + sin(i * 9) * w * 0.75, y + h * (0.9 - 1.3 * u), (2 + i % 3) * z, null, alpha(C.ink, (1 - u) * (1 - seg(p, 0.42, 0.46))), 1.2); } } else for (let i = 0; i < 6; i++) { const X = x + (i - 2.5) * w * 0.3, f = (12 + 5 * sin(p * 240 + i * 2)) * z; poly(g, [[X - 5 * z, y + h - 3], [X, y + h - 3 - f], [X + 5 * z, y + h - 3]], alpha(hot, seg(p, 0.15, 0.18))); }
      rivet(x, y + 16 * z, 1.35 * z, 0, mix(al, hot, warm)); T(wet ? "ماء" : "فرن", x, y + h, { at: "b", d: 4, c: wet ? cold : hot }); });
    metal(lx, ly, R, heat, age, warm); if (two < 1 && p < 0.47) T(heat < 0.5 ? "نحاس متكتل" : "نحاس موزع", lx, ly + R, { at: "b", d: 5, c: CU });
    // two rivets of one batch: one on the bench, one in the cold
    fade(g, two, () => { const c = 1 - seg(p, 0.66, 0.7); box(g, kx[1] - W * 0.24, H * 0.02, W * 0.48, H * 0.59, 8, alpha(cold, 0.2 * c), alpha(cold, 0.9 * c), 2); metal(kx[1], ly, R2, 1, late, 0);
      kx.forEach((x, i) => { rivet(x, ry, k, hit * (i ? 1 : 0.42), al, seg(p, 0.67, 0.71), i ? 0 : hit); if (nm(0.7, 0.84)) { const y = ry - lerp(58, i ? 27 : 37.5, hit) * k; box(g, x - 20 * k, y - 11 * k, 40 * k, 11 * k, 2, mix(C.panel, C.ink, 0.45), C.ink, 1.2); } }); });
    // strength against time
    const gx = W * 0.1, gw = W * 0.84, gy = H * 0.945, gh = H * 0.27, X = (t) => gx + t * gw, Y = (s) => gy - s * gh; arrow(g, gx, gy, gx, gy - gh, C.muted, 1.6, 7); arrow(g, gx, gy, gx + gw, gy, C.muted, 1.6, 7);
    if (dip) { const cv = (f, c, t) => { const L = []; for (let i = 0; i <= 60; i++) L.push([X(t * i / 60), Y(f(t * i / 60))]); if (t) line(g, L, c, 3 * z); disc(g, X(t), Y(f(t)), 5.5 * z, c, C.bg, 1.5); }; const lo = (t) => S(t - OUT) + 0.03 * min(t, OUT); if (two) cv(lo, cold, tm); cv(S, room, tm); if (p > 0.66) { g.setLineDash([4, 4]); line(g, [[X(OUT), gy], [X(OUT), Y(0.98)]], alpha(C.ink, 0.55), 1.3); g.setLineDash([]); } }
    if (p < 0.47) { T("المتانة", gx, gy - gh, { at: "r", d: 7, c: C.muted }); T("الزمن", gx + gw, gy, { at: "tl", d: 5, c: C.muted }); } if (nm(0.37, 0.47)) T("طرية الآن", X(0), Y(S(0)), { at: "r", d: 10, c: room });
    if (nm(0.5, 0.665)) { T("في الغرفة", X(0.36), Y(S(0.36)), { at: "b", d: 8, c: room }); T("في الثلاجة", X(OUT), Y(0.16), { at: "r", d: 10, c: cold }); if (age > 0.7) T("جسيمات دقيقة", kx[0], ly + R2, { at: "b", d: 4, c: CU }); }
    if (hit > 0.7 && p < 0.85) { T("قاسية: لا تُدق", X(0.36), Y(S(0.36)), { at: "b", d: 10, c: C.caution }); T("طرية: تُدق", X(OUT), Y(0.16), { at: "r", d: 10, c: C.hyd }); } if (late > 0.6) { T("تقوى في مكانها", X(0.82), Y(0.3), { at: "c", c: C.hyd }); T("جسيمات دقيقة", kx[1], ly + R2, { at: "b", d: 4, c: CU }); }
  },
};
