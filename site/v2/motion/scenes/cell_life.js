// P231: one thunderstorm cell on a height scale, from cumulus to tower, rain, gust front, anvil and evaporation, with an airport, a 172S and a wind sock at its side. The only thing that ever changes is where the air goes:
// up; up and down; down. What runs out along the ground swings the sock and lifts the next cell.
import { cl, seg, segLin, lerp, alpha, mix, tags, sky, land, rain, bolt, side, house, line, poly, label, box, fade, fs1, z1, PI2 } from "../draw.js";
const AT = [0, 0.16, 0.33, 0.5, 0.69, 0.85, 1.01], L = { "تيار صاعد": "Updraft", "تيار هابط": "Downdraft", "جبهة الهبّات": "Gust front", "سندان": "Anvil", "خلية جديدة": "New cell", "سقف خدمة 172S": "172S service ceiling", "ركام برجي": "Towering cumulus", "نضج": "Mature", "تبدد": "Dissipating" }, N = Object.keys(L);
const U = 0.67, NEW = 0.36;
export default {
  id: "cell_life", kind: "diagram", dur: 32, labels: L, facts: ["perf.service_ceiling"],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), n = AT.findIndex((a, i) => p < AT[i + 1]), fs = fs1(W, H), bar = fs + 9, sh = H - bar - 4, gy = sh - 11 * z, X = (u) => u * W, Y = (f) => gy * (1 - f), hw = Math.min(W * 0.115, gy * 0.24);
    const grow = seg(p, 0.02, 0.36), wet = seg(p, 0.34, 0.4) * (1 - seg(p, 0.71, 0.86)), down = seg(p, 0.36, 0.44), up = 1 - seg(p, 0.68, 0.75), out = segLin(p, 0.45, 0.63), anv = seg(p, 0.4, 0.66), gone = seg(p, 0.71, 0.92), young = seg(p, 0.56, 0.99);
    g.save(); g.beginPath(); g.rect(0, 0, W, sh); g.clip(); sky(g, 0, 0, W, sh, C, { top: 0.06, low: 0.3 });
    // a cell is a stack of puffs from its base to its top; an anvil spreads the way the storm moves, over the gust front (PHAK figure 12-29); it may be eaten away from below
    const cell = (u, top, w, tone, o = {}) => {
      const base = 0.2 + (o.gone || 0) * 0.62, c = mix(C.bg, C.ink, tone); if (top <= base && !o.anv) return; g.fillStyle = c; g.beginPath(); const k = Math.max(2, Math.ceil((top - base) / 0.07));
      if (top > base) for (let i = 0; i <= k; i++) { const f = lerp(base, top, i / k), ww = w * (0.87 + 0.13 * Math.sin(i * 1.9 + 1)) * (i === k ? 0.62 : 1) * (1 - 0.35 * (o.gone || 0)); for (const d of [-1, 0, 1]) { const x = X(u) + d * ww * 0.62 + Math.sin(i * 2.3) * w * 0.1, r = ww * (d ? 0.46 : 0.58), y = Y(f) + (i === 0 ? -r * 0.4 : i === k ? r * 0.6 : 0); g.moveTo(x + r, y); g.arc(x, y, r, 0, PI2); } }
      g.fill(); if (o.anv > 0) { const y = Y(top - 0.03), a = o.anv, x0 = X(u) + w * (0.7 + 0.5 * a), x1 = X(u) - w * (0.7 + 2.2 * a), t = gy * 0.05; g.beginPath(); g.moveTo(x0, y); g.quadraticCurveTo(X(u), y - t * 1.6, x1, y - t * 0.5); g.quadraticCurveTo(X(u) - w * 1.1, y + t * 0.7, X(u) - w * 0.5, y + t * 1.7); g.quadraticCurveTo(X(u) + w * 0.5, y + t * 1.7, x0, y); g.fill(); }
    };
    const top = lerp(0.24, 0.86, grow);
    fade(g, 1 - 0.25 * gone, () => cell(U, top - gone * 0.06, hw * lerp(0.62, 1.12, grow), lerp(0.62, 0.42, seg(p, 0.3, 0.5)), { anv, gone })); if (young > 0) cell(NEW, lerp(0.22, 0.66, young), hw * lerp(0.35, 0.85, young), 0.58);
    if (n === 1 || n === 2) { line(g, [[0, Y(0.36)], [W, Y(0.36)]], alpha(C.ink, 0.65), 1.5, { dash: [6, 5] }); }
    land(g, 0, gy, W, sh - gy, C);
    // rain: drops that hang and grow in the tower, then fall
    const hang = seg(p, 0.2, 0.28) * (1 - seg(p, 0.33, 0.38)); fade(g, hang, () => { for (let i = 0; i < 16; i++) { g.fillStyle = C.ctrl; g.beginPath(); g.arc(X(U) + (((i * 0.37) % 1) - 0.5) * hw * 1.1, Y(0.34 + ((i * 0.23) % 1) * 0.3) + Math.sin(p * 260 + i) * 3, (1.4 + 1.4 * seg(p, 0.18, 0.32)) * z, 0, PI2); g.fill(); } });
    const rx = X(U) - hw * 0.95, rh = 0.24 * gy; if (wet > 0) fade(g, wet, () => rain(g, [rx, gy - rh * seg(p, 0.33, 0.37) - (1 - seg(p, 0.33, 0.37)) * rh, hw * lerp(0.95, 1.5, 1 - up), rh], p * 5200, C.ctrl, { n: 46, len: 9 * z, w: 1.6 }));
    if ((n === 2 || n === 3) && (p * 41) % 1 < 0.16) bolt(g, X(U) + hw * 1.05, Y(0.27), gy * 0.2, C.caution);
    // the cold air on the ground, with its rolled nose
    const nose = lerp(X(U) - hw * 0.8, -W * 0.12, out), cold = 1 - seg(p, 0.82, 0.95); if (out > 0) fade(g, 0.5 * cold, () => { const t = gy * 0.1, e = lerp(X(U) - hw * 0.2, W * 1.1, 1 - up); g.beginPath(); g.moveTo(e, gy); g.lineTo(e - hw * 0.1, gy - t * 0.7); g.quadraticCurveTo(nose + t * 2, gy - t * 0.55, nose + t, gy - t * 1.05); g.quadraticCurveTo(nose - t * 0.2, gy - t * 1.1, nose, gy); g.closePath(); g.fillStyle = C.ctrl; g.fill(); });
    // moving air: short arrows that travel along a path
    const flow = (q, c, a, m, w) => fade(g, a, () => { const s = [0]; for (let i = 1; i < q.length; i++) s.push(s[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])); const S = s[s.length - 1], P = (d) => { const e = cl(d, 0, S - 0.01); let i = 1; while (s[i] < e) i++; const k = (e - s[i - 1]) / (s[i] - s[i - 1]); return [lerp(q[i - 1][0], q[i][0], k), lerp(q[i - 1][1], q[i][1], k)]; };
      for (let i = 0; i < m; i++) { const d = ((i / m + p * 14) % 1) * S, A = P(d - 9 * z), B = P(d), t = Math.atan2(B[1] - A[1], B[0] - A[0]), h = 5.5 * z; line(g, [P(d - 15 * z), A, B], c, w); poly(g, [[B[0] + Math.cos(t) * h, B[1] + Math.sin(t) * h], [B[0] - Math.sin(t) * h * 0.8, B[1] + Math.cos(t) * h * 0.8], [B[0] + Math.sin(t) * h * 0.8, B[1] - Math.cos(t) * h * 0.8]], c); } });
    const ux = X(U) + hw * 0.42 * down, w = 2.4 * z, low = gy - 7 * z, rise = (x, f, a, m) => { flow([[x + hw * 1.9, low], [x + hw * 0.7, low - gy * 0.03], [x + hw * 0.15, Y(0.16)], [x, Y(0.24)], [x, Y(f)]], C.accent, a, m, w); };
    rise(ux, Math.max(0.26, top - 0.08), up, 6); if (down < 1) flow([[X(U) - hw * 1.8, low], [X(U) - hw * 0.7, low - gy * 0.03], [X(U) - hw * 0.2, Y(0.16)], [X(U) - hw * 0.15, Y(Math.max(0.24, top - 0.14))]], C.accent, 1 - down, 5, w);
    const dx = X(U) - hw * 0.5; flow([[dx, Y(0.56)], [dx, Y(0.12)], [dx - hw * 0.4, low], [Math.min(dx - hw * 0.9, Math.max(nose + 12 * z, 6)), low]], C.ctrl, down * cold, n === 2 ? 5 : 9, w); flow([[X(U) + hw * 0.35, Y(0.5)], [X(U) + hw * 0.35, Y(0.12)], [X(U) + hw * 0.8, low], [X(U) + hw * 2.2, low]], C.ctrl, (1 - up) * cold, 5, w);
    const lx = Math.max(nose, X(0.2)); flow([[lx - hw * 1.5, low], [lx - hw * 0.4, Y(0.06)], [lx + hw * 0.3, Y(0.15)], [lerp(lx, X(NEW), 0.7), Y(0.19)]], C.accent, seg(p, 0.49, 0.52) * (1 - seg(p, 0.6, 0.66)), 3, w);
    if (young > 0) flow([[X(NEW) - hw * 0.7, Y(0.1)], [X(NEW) - hw * 0.1, Y(0.18)], [X(NEW), Y(lerp(0.26, 0.6, young))]], C.accent, seg(p, 0.6, 0.66), 4, w);
    // the airport: a parked 172S and a wind sock that knows first
    house(g, X(0.055), gy, 20 * z, C); side(g, X(0.055) + 38 * z, gy - 7 * z, 36 * z, 0, C, { prop: false, gear: true }); const blow = seg(p, 0.56, 0.61) * (1 - 0.75 * seg(p, 0.85, 0.95)), sx = X(0.055) + 78 * z, sy = gy - 27 * z, a = lerp(Math.PI * 0.5, Math.PI * 1.02 + 0.06 * Math.sin(p * 400), blow), sl = 17 * z, v = [Math.cos(a), Math.sin(a)]; line(g, [[sx, gy], [sx, sy]], C.ink, 2 * z); poly(g, [[sx + v[1] * 4 * z, sy - v[0] * 4 * z], [sx - v[1] * 4 * z, sy + v[0] * 4 * z], [sx + v[0] * sl - v[1] * 2 * z, sy + v[1] * sl + v[0] * 2 * z], [sx + v[0] * sl + v[1] * 2 * z, sy + v[1] * sl - v[0] * 2 * z]], C.accent, C.ink, 1);
    g.restore();
    if (n < 2) T(N[0], X(U) + hw * 1.15, Y(0.14), { at: "rT", w: 700, c: C.accent, d: 4 }); if (n === 1) T(N[5], 8, Y(0.36), { at: "rT", d: 4, w: 700 });
    if (n === 2) { T(N[0], X(U) + hw * 1.1, Y(0.2), { at: "r", w: 700, c: C.accent }); T(N[1], X(U) - hw * 1.25, Y(0.26), { at: "l", w: 700, c: C.ctrl }); }
    if (n === 3) { T(N[2], Math.max(nose, X(0.2)), gy - gy * 0.16, { at: "t", w: 700, c: C.ctrl, d: 16 }); T(N[3], X(U) - hw * 1.9, Y(0.76), { at: "bc", w: 700 }); } if (n === 4) { T(N[1], X(U) + hw * 2.1, Y(0.27), { at: "t", w: 700, c: C.ctrl, d: 2 }); T(N[3], X(U) - hw * 1.9, Y(0.7), { at: "bc", w: 700 }); } if (n === 5) T(N[4], X(NEW) - hw * 0.95, Y(0.5), { at: "l", w: 700, c: C.accent });
    // the three stages
    const q = [0, 0.335, 0.69, 1], cur = p < q[1] ? 0 : p < q[2] ? 1 : 2; for (let i = 0; i < 3; i++) { const x = 1 + q[i] * (W - 2), ww = (q[i + 1] - q[i]) * (W - 2) - 2, c = [C.accent, C.power, C.ctrl][i]; box(g, x, sh + 3, ww, bar, 4, alpha(c, i === cur ? 0.38 : 0.12), c, i === cur ? 2 : 1); label(g, env.t(N[6 + i]), x + ww / 2, sh + 3 + bar / 2 + 1, { s: fs - 0.5, w: 700, c: i === cur ? C.ink : C.muted, mw: ww - 6 }); }
    const m = 1 + p * (W - 2); poly(g, [[m - 5 * z, sh - 3], [m + 5 * z, sh - 3], [m, sh + 6 * z]], C.ink);
  },
};
