// P230: the side of a piece of country (an airport under fog, a tall storm, a thin high cloud) with a satellite above, and under it the visible and the infrared picture of the same places, painted as the scan passes. The visible one
// follows sunlight, the infrared one the warmth of the top (cold is light). Then the sun goes: the visible one is black, and the fog, now as warm as the ground, melts away in the other.
import { cl, seg, segLin, lerp, alpha, mix, tags, sky, land, cloud, rain, sun, side, house, line, arrow, disc, box, poly, label, fade, fs1, z1, PI2 } from "../draw.js";
const AT = [0, 0.15, 0.35, 0.55, 0.7, 0.84, 1.01], L = { "مرئية": "Visible", "حرارية": "Infrared", "ضباب": "Fog", "عاصفة": "Storm", "غيمة عالية": "High cloud", "قمر صناعي": "Satellite", "ليل": "Night", "لا يظهر": "Not shown" }, N = Object.keys(L);
const FOG = 0.18, ST = 0.55, CI = 0.85, SAT = 0.4, grey = (v) => { const k = Math.round(cl(v) * 255); return `rgb(${k},${k},${k})`; };
export default {
  id: "two_eyes", kind: "diagram", dur: 30, labels: L, facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, z = z1(W, H), T = tags(g, W, H, C, env), n = AT.findIndex((a, i) => p < AT[i + 1]), fs = fs1(W, H), X = (u) => u * W, sh = H * (wide ? 0.5 : 0.52), gy = sh - 10 * z, night = seg(p, 0.7, 0.77), cool = seg(p, 0.85, 0.93);
    const s1 = segLin(p, 0.16, 0.31), s2 = segLin(p, 0.36, 0.51), sx = X(SAT), sy = 11 * z, top = { [FOG]: gy - 17 * z, [ST]: gy * 0.35, [CI]: gy * 0.4 };
    // the country from the side
    g.save(); g.beginPath(); g.rect(0, 0, W, sh); g.clip(); sky(g, 0, 0, W, sh, C, { top: lerp(0.2, 0.03, night), low: lerp(0.5, 0.12, night) });
    fade(g, night, () => { for (let i = 0; i < 22; i++) disc(g, (i * 0.377 % 1) * W, (i * 0.613 % 1) * gy * 0.6, 1.1, C.ink); });
    fade(g, 1 - seg(p, 0.68, 0.76), () => sun(g, X(0.055), lerp(sy + 6 * z, gy, seg(p, 0.66, 0.76)), 10 * z, C)); land(g, 0, gy, W, sh - gy, C); house(g, X(FOG) - 14 * z, gy, 22 * z, C); side(g, X(FOG) + 20 * z, gy - 6.5 * z, 32 * z, 0, C, { prop: false, gear: true });
    const tone = (k) => mix(C.bg, C.ink, k * lerp(1, 0.62, night));
    for (const [dx, y, w] of [[0.035, 0.43, 0.24], [-0.03, 0.46, 0.2], [0, 0.53, 0.2], [0.01, 0.62, 0.19], [0, 0.71, 0.22]]) cloud(g, X(ST + dx), gy * y, w * W * (wide ? 0.72 : 1), C, { c: tone(0.72) });
    rain(g, [X(ST) - W * 0.095, gy * 0.8, W * 0.19, gy * 0.2], p * 900, C.ctrl, { n: 40, len: 7 * z, w: 1.6 });
    for (let i = 0; i < 5; i++) { const x = X(CI) + (i - 2) * W * 0.035, y = gy * 0.4 + (i % 2) * 6 * z; g.beginPath(); g.moveTo(x - W * 0.06, y + 5 * z); g.quadraticCurveTo(x, y - 4 * z, x + W * 0.06, y - 1 * z); g.strokeStyle = alpha(tone(0.85), 0.55); g.lineWidth = 2.6 * z; g.stroke(); }
    for (let i = 0; i < 4; i++) { g.fillStyle = alpha(tone(0.85), 0.36); g.beginPath(); g.ellipse(X(FOG + 0.012 * Math.sin(p * 22 + i * 2)), gy - (3 + i * 4.4) * z, W * (0.125 - i * 0.013), 6.5 * z, 0, 0, PI2); g.fill(); }
    // the scan: sunlight that comes back, or warmth that rises, from whatever lies under the line of sight
    const on = n === 1 ? s1 : n === 2 ? s2 : -1, ray = (u, k) => {
      const q = [FOG, ST, CI].find((v) => Math.abs(v - u) < 0.12), y = q == null ? gy : top[q], x = X(u), cold = q === ST || q === CI, c = n === 1 ? C.caution : cold ? C.ctrl : C.accent, e = q === ST ? 0.78 : 0.9; if (n === 1) { line(g, [[X(0.055), sy + 6 * z], [x, y]], alpha(c, 0.7 * k), 1.8 * z); arrow(g, x, y, lerp(x, sx, e), lerp(y, sy, e), alpha(c, k), 2.2 * z, 7 * z); return; }
      const pts = []; for (let i = 0; i <= 40; i++) { const f = i / 40 * e; pts.push([lerp(x, sx, f) + (cold ? 1.6 : 5) * z * Math.sin(f * 40 - p * 300), lerp(y, sy, f)]); } line(g, pts, alpha(c, k), (cold ? 1.2 : 2.8) * z); disc(g, x, y, 3.6 * z, c); };
    if (on > 0) { for (const u of [FOG, ST, CI]) if (on > u) ray(u, 0.85); if (on < 1) ray(on, 1); }
    box(g, sx - 5 * z, sy - 5 * z, 10 * z, 10 * z, 2, C.panel, C.ink, 1.6); for (const d of [-1, 1]) box(g, sx + (d < 0 ? -19 : 6) * z, sy - 3.5 * z, 13 * z, 7 * z, 1, mix(C.panel, C.ctrl, 0.5), C.ink, 1.2);
    // the warmth of ground, fog and high tops as little thermometers
    const th = (u, y, k, a) => fade(g, a, () => { const h = gy * 0.2, w = 5 * z, c = mix(C.ctrl, C.accent, k); box(g, u - w / 2, y - h, w, h, w / 2, C.bg, C.ink, 1.2); box(g, u - w / 2 + 1, y - h * lerp(0.15, 0.92, k), w - 2, h * lerp(0.15, 0.92, k), 1, c); disc(g, u, y, 4.4 * z, c, C.ink, 1.2); }), ta = n === 2 || n === 5 ? 1 : 0;
    th(X(0.38), gy - 2 * z, lerp(0.95, 0.62, cool), ta); th(X(0.305), gy - 12 * z, lerp(0.78, 0.62, cool), ta); th(X(ST + 0.14), gy * 0.66, 0.02, n === 2 ? 1 : 0); g.restore();
    if (n === 0) { T(N[5], sx, sy + 7 * z, { at: "b", w: 700, d: 5 }); T(N[2], X(FOG), gy - 24 * z, { at: "t", d: 5, w: 700 }); T(N[3], X(ST) + 2, gy * 0.6, { at: "c", w: 700 }); T(N[4], X(CI), gy * 0.36, { at: "t", d: 7, w: 700 }); }
    if (n === 4) T(N[6], X(0.055) + 14 * z, gy * 0.3, { at: "c", w: 700 }); if (n === 5) T(N[2], X(FOG), gy - 24 * z, { at: "t", d: 5, w: 700, c: C.accent }); if (n === 3) { T(N[2], X(FOG), gy - 24 * z, { at: "t", d: 5, w: 700 }); T(N[3], X(ST) + 2, gy * 0.6, { at: "c", w: 700 }); }
    // the two pictures
    const lh = fs + 5, ph = (H - sh - 2 * lh - 6) / 2, strip = (i, fill, land0, fog, storm, high) => {
      const y = sh + 2 + i * (ph + lh + 1) + lh, cy = y + ph / 2; label(g, env.t(N[i]), W - 6, y - lh / 2 + 1, { s: fs, w: 700, a: "right", c: n === 1 + i ? C.accent : C.ink }); box(g, 1, y, W - 2, ph, 3, mix(C.bg, C.panel, 0.5), C.muted, 1.4); if (fill <= 0) return cy; g.save(); g.beginPath(); g.rect(2, y + 1, (W - 4) * fill, ph - 2); g.clip(); g.fillStyle = grey(land0); g.fillRect(0, y, W, ph);
      const blob = (u, rx, ry, v, k, m) => { for (const [f, a] of [[1.12, 0.35], [1, 0.6], [0.84, 1]]) { const q = []; for (let j = 0; j < 30; j++) { const t = j / 30 * PI2, r = f * (1 + m * Math.sin(t * 3 + k) + m * 0.7 * Math.sin(t * 7 + 2 * k)); q.push([X(u) + Math.cos(t) * r * rx, cy + Math.sin(t) * r * ry]); } g.globalAlpha = a; poly(g, q, grey(v)); } g.globalAlpha = 1; };
      blob(FOG, W * 0.12, ph * 0.36, fog, 1, 0.09); blob(ST, W * 0.115, ph * 0.4, storm, 4, 0.07);
      for (let j = 0; j < 6; j++) { const yy = cy + (j - 2.5) * ph * 0.13; g.beginPath(); g.moveTo(X(CI) - W * 0.11 + j * 4, yy + 5 * z); g.quadraticCurveTo(X(CI), yy - 6 * z, X(CI) + W * 0.1 + j * 3, yy - 2 * z); g.strokeStyle = grey(high); g.lineWidth = 3 * z; g.stroke(); }
      if (fill < 1) line(g, [[2 + (W - 4) * fill - 1, y], [2 + (W - 4) * fill - 1, y + ph]], C.accent, 2.5); g.restore(); return cy;
    }, d = 1 - night;
    const c1 = strip(0, s1, 0.24 * d, 0.86 * d, 0.97 * d, 0.46 * d), g0 = lerp(0.1, 0.2, cool), c2 = strip(1, s2, g0, lerp(0.2, 0.2, cool), 0.99, 0.84);
    const ring = (u, y, c, dash) => { g.beginPath(); g.ellipse(X(u), y, W * 0.145, ph * 0.46, 0, 0, PI2); g.setLineDash(dash || []); g.strokeStyle = c; g.lineWidth = 2; g.stroke(); g.setLineDash([]); };
    if (n === 3) for (const [u, a, c] of [[ST, 0.56, C.hyd], [FOG, 0.61, C.accent]]) fade(g, seg(p, a, a + 0.03), () => { ring(u, c1, c); ring(u, c2, c); line(g, [[X(u), gy], [X(u), c1 - ph * 0.46]], c, 1.6, { dash: [4, 4] }); });
    if (n === 5) fade(g, seg(p, 0.92, 0.95), () => { for (const y of [c1, c2]) { ring(FOG, y, C.accent, [5, 4]); label(g, env.t(N[7]), X(FOG), y, { s: fs - 0.5, w: 700, c: C.accent, mw: W * 0.24 }); } });
  },
};
