// E276: one tower, one airplane, three roads for a radio wave (AF p. 11-30 to 11-33, IFH p. 9-2 and 9-3). The low airplane is behind the horizon. The long wave follows the curve of the earth and reaches it; the HF wave comes
// back from the ionosphere, and comes down somewhere else when that layer changes; the VHF wave goes straight and leaves the airplane in shadow until it climbs; GPS comes down from above. The curve of the earth, the heights
// and the wavelengths are not to scale. All the waves are drawn with the same speed; only their length differs.
import { seg, segLin, lerp, alpha, mix, split, z1, tags, sky, line, poly, disc, box, side, tick, path, label, fade, rr, PI2, D2R } from "../draw.js";
const { sin, cos, acos, min } = Math, TT = -42 * D2R, NAMES = ["LF / MF", "HF", "VHF", "UHF"], LAM = [54, 26, 13, 6.5];
// the satellite
const at0 = (g, s, z, C) => { box(g, s[0] - 5 * z, s[1] - 6 * z, 10 * z, 12 * z, 2, C.struct, C.ink, 1.3); for (const d of [-1, 1]) box(g, s[0] + (d > 0 ? 7 : -19) * z, s[1] - 4 * z, 12 * z, 8 * z, 1, mix(C.panel, C.ctrl, 0.6), C.ink, 1.1); };
export default {
  id: "wave_roads", kind: "diagram", dur: 28,
  labels: { "برج": "Tower", "الغلاف المتأين": "Ionosphere", "موجة أرضية": "Ground wave", "موجة سماوية": "Sky wave", "خط النظر": "Line of sight", "ظل": "Shadow", "قمر GPS": "GPS satellite" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, [A, B] = wide ? split(W, H, 0.7) : [[0, 0, W, H - 58], [0, H - 58, W, 58]], T = tags(g, W, H, C, env), S = min(A[2], A[3] * 1.19), k = S / 358, R = 222 * k, cx = A[0] + A[2] / 2 + 12 * k, cy = A[1] + A[3] - 70 * k + R, z = Math.max(k, 0.8);
    const at = (a, h) => [cx + (R + h * k) * sin(a), cy - (R + h * k) * cos(a)], now = p < 0.16 ? -1 : p < 0.34 ? 0 : p < 0.54 ? 1 : p < 0.86 ? 2 : 3, col = [C.fuel, C.sys, C.accent, C.ink];
    g.save(); g.beginPath(); g.rect(...A); g.clip(); sky(g, ...A, C, { top: 0.08, low: 0.24 });
    // the ionosphere, a layer that rises and falls; the earth
    const hi = 163 - 68 * seg(p, 0.455, 0.51) + 68 * seg(p, 0.545, 0.6), I = 26 * k; g.beginPath(); g.arc(cx, cy, R + hi * k + I / 2, 0, PI2); g.strokeStyle = alpha(C.sys, now === 1 ? 0.36 : 0.17); g.lineWidth = I; g.stroke();
    disc(g, cx, cy, R, mix(C.bg, C.hyd, 0.24), mix(C.bg, C.hyd, 0.6), 2.4);
    // the airplane: low behind the horizon, then up
    const up = seg(p, 0.71, 0.81), pa = lerp(26, 19, up) * D2R, ha = lerp(20, 92, up), P = at(pa, ha), top = at(TT, 34), roof = at(pa, ha + 7);
    // what the straight wave cannot reach
    const h0 = TT + acos(R / (R + 34 * k)), dark = seg(p, 0.6, 0.65); if (now === 2) fade(g, dark, () => { const q = []; for (let i = 0; i <= 20; i++) q.push(at(h0 + i * 0.05, 0)); for (let i = 20; i >= 0; i--) q.push([cx + R / cos(i * 0.05) * sin(h0 + i * 0.05), cy - R / cos(i * 0.05) * cos(h0 + i * 0.05)]); poly(g, q, alpha(C.bg, 0.62)); });
    // a wave on a road: the same speed for all, only the length differs
    const wave = (pts, i, u, a = 6) => { if (u <= 0) return; const q = path(pts), L = LAM[i] * k, n = Math.ceil(q.len * u / (i > 1 ? 1.1 : 2)), o = []; for (let j = 0; j <= n; j++) { const s = q.len * u * j / n, m = q.at(s / q.len), v = a * z * sin(PI2 * (s - p * 1700 * k) / L); o.push([m.x - v * sin(m.a), m.y + v * cos(m.a)]); } line(g, o, col[i], i > 2 ? 1.5 : 2.4); };
    if (now === 0) { const q = []; for (let i = 0; i <= 30; i++) q.push(at(lerp(TT + 0.03, pa - 0.1, i / 30), 13)); wave(q, 0, segLin(p, 0.17, 0.26), 8); }
    if (now === 1) { const e = 32 * D2R, c = (R + 34 * k) * cos(e), d = acos(c / (R + hi * k)) - e, r = TT + d, far = r + acos(c / (R + hi * k)) - acos(Math.min(1, c / (R + 4 * k)) ) , q = [top, at(r, hi), at(far, 6)]; wave(q, 1, segLin(p, 0.35, 0.43)); if (p > 0.43) disc(g, ...at(far, 3), 5 * z, col[1], C.ink, 1.2); }
    if (now === 2 && p < 0.72) { const u = (v) => [cx + R / cos(v) * sin(h0 + v), cy - R / cos(v) * cos(h0 + v)]; wave([top, u(0), u(0.92)], 2, segLin(p, 0.55, 0.63), 4); } if (now === 2 && p > 0.8) wave([top, roof], 2, segLin(p, 0.8, 0.83), 4);
    const sat = at(8 * D2R, 204); if (now === 3) { wave([[sat[0], sat[1] + 8 * z], roof], 3, segLin(p, 0.87, 0.92), 3.4); at0(g, sat, z, C); }
    // the tower: a mast with a lamp, standing on its own ground
    const foot = at(TT, 0); line(g, [at(TT - 0.03, 0), top, at(TT + 0.03, 0)], C.ink, 2); for (const h of [10, 20]) line(g, [at(TT - 0.03 * (1 - h / 34), h), at(TT + 0.03 * (1 - h / 34), h)], C.ink, 1.4); disc(g, ...top, 3.6 * z, now >= 0 && now < 3 ? col[now] : C.muted, C.ink, 1.2);
    side(g, P[0], P[1], 58 * k, pa / D2R, C, { gear: true, prop: true, hi: {} }); g.restore();
    T.keep([P[0] - 34 * k, P[1] - 20 * k, 68 * k, 40 * k]); T.keep([top[0] - 10, top[1] - 8, 20, foot[1] - top[1] + 8]);
    const got = now === 0 ? p > 0.26 : now === 1 ? p > 0.43 && p < 0.465 : now === 2 ? p > 0.83 : now === 3 && p > 0.92; if (got) tick(g, P[0] + 26 * k, P[1] - 24 * k, 8 * z, C);
    if (now < 0) T("برج", ...top, { at: "rt", d: 9 }); if (now === 0) T("موجة أرضية", ...at(-6 * D2R, 22), { at: "t", d: 5, c: col[0] }); if (now === 1) { T("الغلاف المتأين", ...at(12 * D2R, hi), { at: "c", bg: null, c: C.ink }); T("موجة سماوية", ...at((hi - 95) / 68 * 7 * D2R - 7 * D2R, 0.62 * hi), { at: "r", d: 10, c: col[1] }); }
    if (now === 2) { T("خط النظر", ...at(-20 * D2R, 34), { at: "t", d: 8, c: col[2] }); if (dark > 0.6 && up < 0.3) T("ظل", ...at(28 * D2R, 43), { at: "c", bg: null, c: C.muted }); } if (now === 3) T("قمر GPS", ...sat, { at: "lr", d: 20 * z });
    // the bands: the same width of space, and how many waves stand in it
    const n = 4; for (let i = 0; i < n; i++) { const b = wide ? [B[0] + 8, B[1] + 8 + i * (B[3] - 12) / n, B[2] - 16, (B[3] - 12) / n - 6] : [B[0] + 6 + i * (B[2] - 8) / n, B[1] + 5, (B[2] - 8) / n - 5, B[3] - 10], on = i === now; box(g, ...b, 6, on ? alpha(col[i], 0.16) : C.panel, on ? col[i] : C.line, on ? 1.8 : 1.2);
      g.save(); rr(g, b[0], b[1], b[2], b[3], 6); g.clip(); const q = [], y = b[1] + b[3] * 0.7, a = min(8, b[3] * 0.17); for (let x = 5; x <= b[2] - 5; x += i > 1 ? 1 : 2) q.push([b[0] + x, y + a * sin(PI2 * (x - p * 1700 * k) / (LAM[i] * (wide ? 1.7 : 1)))]); line(g, q, on ? col[i] : C.muted, i > 2 ? 1.4 : 2); g.restore(); label(g, NAMES[i], b[0] + b[2] / 2, b[1] + b[3] * 0.28, { s: wide ? 14 : 13, w: 700, mono: true, c: on ? C.ink : C.muted, mw: b[2] - 8 }); }
  },
};
