// P152: one wind, seen twice. Below, the sock on its mast from the side: how high it stands is the strength. Above, the same sock from the air beside the runway: its wide mouth faces the wind,
// and the aircraft comes in over the tail and lands toward the mouth. AIM 4-3-4, PHAK 14-20. North is up; not to scale.
import { cl, seg, lerp, alpha, mix, split, tags, top, line, poly, disc, arrow, wind, land, sky, label, at, D2R } from "../draw.js";
const OR = "#F2691C", WH = "#FFFFFF", AS = "#3C4248";
// the sock: from its mouth (x, y) along d, a unit step [dx, dy] for each share u of its length L
const sock = (g, x, y, L, r, d) => { const n = 5, P = [[x, y, ...d(0)]]; for (let i = 1; i <= n * 2; i++) { const q = P[i - 1], v = d(i / (n * 2)); P.push([q[0] + v[0] * L / n / 2, q[1] + v[1] * L / n / 2, ...v]); }
  const e = (i, s) => { const q = P[i], l = Math.hypot(q[2], q[3]) || 1, w = r * (1 - 0.055 * i); return [q[0] - s * q[3] / l * w, q[1] + s * q[2] / l * w]; };
  for (let b = 0; b < n; b++) { const i = b * 2; poly(g, [e(i, 1), e(i + 1, 1), e(i + 2, 1), e(i + 2, -1), e(i + 1, -1), e(i, -1)], b % 2 ? WH : OR, "#7A3410", 1); } line(g, [e(0, 1), e(0, -1)], "#2A2E33", 3); return P[n * 2]; };
export default {
  id: "wind_sock_runway", kind: "diagram", dur: 24, facts: [],
  labels: { "الفتحة": "Mouth", "الذيل": "Tail", "ريح": "Wind", "هواء ساكن": "Still air", "هبّات": "Gusts", "ريح قوية": "Strong wind", "ريح خفيفة": "Light wind", "غرب": "West", "شرق": "East" },
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, [A, B] = split(W, H, 0.5), z = Math.min(A[2] / 240, A[3] / 170), y0 = Math.min(B[2] / 240, B[3] / 170), T = tags(g, W, H, C, env);
    const gust = seg(p, 0.46, 0.49) * (1 - seg(p, 0.61, 0.64)), wob = Math.sin(p * 150), s = cl(lerp(0, 0.45, seg(p, 0.13, 0.22)) + 0.5 * seg(p, 0.32, 0.4) - gust * (0.24 + 0.24 * wob), 0, 1), turn = seg(p, 0.84, 0.94), az = Math.PI * turn + gust * 0.25 * Math.sin(p * 97), on = seg(p, 0.12, 0.2), k = p * 1500;
    // ---- above: the field from the air
    g.save(); g.beginPath(); g.rect(...A); g.clip(); g.fillStyle = mix(C.bg, C.hyd, 0.24); g.fillRect(...A); const rL = A[2] * 0.62, rw = 26 * z, cx = A[0] + A[2] * 0.5, cy = A[1] + A[3] * (wide ? 0.6 : 0.68);
    g.fillStyle = AS; g.fillRect(cx - rL / 2, cy - rw / 2, rL, rw); g.fillStyle = WH; for (let i = -3; i <= 3; i++) g.fillRect(cx + i * rL * 0.085 - rL * 0.025, cy - 1, rL * 0.05, 2.2); for (const e of [-1, 1]) { for (let i = 0; i < 5; i++) g.fillRect(cx + e * (rL / 2 - 8 * z) - 5 * z, cy - rw * 0.4 + i * rw * 0.18, 10 * z, rw * 0.08); }
    for (const [t, e] of [["9", -1], ["27", 1]]) at(cx + e * (rL / 2 - 23 * z), cy, -e * Math.PI / 2, () => label(g, t, 0, 0, { s: 15 * z, w: 700, mono: true, c: WH }), g);
    const sx = cx, sy = A[1] + A[3] * (wide ? 0.3 : 0.32), SL = 62 * z; disc(g, sx, sy, 5 * z, mix(C.panel, C.struct, 0.6), C.muted); wind(g, A, az, (1 - 2 * turn) * k * 0.4 + 9000, alpha(WH, 0.5 * on), { n: 14, len: 12 + 14 * s });
    const c1 = 0.12 + 0.88 * s, t1 = sock(g, sx, sy, SL * c1, 9 * z, (u) => [Math.cos(az + gust * Math.sin(u * 5 - p * 190) * 0.3), Math.sin(az + gust * Math.sin(u * 5 - p * 190) * 0.3)]);
    // the aircraft: in over the tail, down on 27, rolls toward the mouth; then the other way round, on 9
    const f1 = seg(p, 0.63, 0.8), out = 1 - seg(p, 0.835, 0.86), f2 = seg(p, 0.87, 0.97), pl = (f, e) => { const X = lerp(cx + e * (rL / 2 + A[2] * 0.26), cx + e * rL * 0.02, f), h = cl(1 - f / 0.62, 0, 1); line(g, [[cx + e * (rL / 2 + A[2] * 0.26), cy], [X + e * 22 * z, cy]], alpha(C.accent, 0.9), 2, { dash: [5, 5] }); at(X + 5 * z * h * 2, cy + 9 * z * h * 2, 0, () => top(g, 0, 0, 34 * z, -90 * e, C, { fill: "rgba(0,0,0,.35)", edge: "rgba(0,0,0,0)" }), g); top(g, X, cy, (34 + 12 * h) * z, -90 * e, C, { fill: "#E9EDF0", edge: "#59626B" }); return X; };
    if (f1 > 0 && out > 0) { g.globalAlpha = out; pl(f1, 1); g.globalAlpha = 1; } if (f2 > 0) pl(f2, -1); g.restore();
    // ---- below: the same sock from the side
    const gy = B[1] + B[3] * 0.86; g.save(); g.beginPath(); g.rect(...B); g.clip(); sky(g, ...B, C); land(g, B[0], gy, B[2], B[3], C); wind(g, [B[0], B[1], B[2], gy - B[1]], turn > 0.5 ? Math.PI : 0, (1 - 2 * turn) * k + 9000, alpha(WH, 0.55 * on), { n: 16, len: 14 + 26 * s });
    const mx = B[0] + B[2] * 0.5, my = B[1] + B[3] * 0.24, L = 92 * y0, hx = Math.cos(az); line(g, [[mx, gy], [mx, my - 12 * z]], mix(C.panel, C.ink, 0.6), 5 * y0, { cap: "butt" }); line(g, [[mx, my], [mx + hx * 8 * y0, my]], "#2A2E33", 3);
    const t2 = sock(g, mx + hx * 8 * y0, my, L, 17 * y0, (u) => { const a = (1 - s) * 84 + (1 - s) * 34 * u * (1 - u) + 7 * u * Math.sin(u * 7 - p * 170) * on; return [Math.cos(a * D2R) * hx || 0.001, Math.max(Math.sin(a * D2R), -0.2) * (0.4 + 0.6 * Math.abs(hx)) + (1 - Math.abs(hx)) * 0.5]; }); g.restore();
    // ---- names
    line(g, wide ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 1.5); T.keep([Math.min(mx, t2[0]) - 4, my - 20 * y0, Math.abs(t2[0] - mx) + 8, t2[1] - my + 28 * y0]); T.keep([cx - rL / 2, cy - rw / 2, rL, rw]);
    const e = hx > 0 ? 1 : -1; if (on > 0.5 && Math.abs(hx) > 0.8) { T("الفتحة", mx - e * 4, my, { at: e > 0 ? "lt" : "rt", d: 10, c: C.accent }); T("الذيل", t2[0], t2[1], { at: e > 0 ? "rbt" : "blt", d: 12 * y0 }); T("ريح", cx - e * A[2] * 0.36, sy, { at: "bt", d: 14 * z, c: C.sys }); arrow(g, cx - e * A[2] * 0.42, sy, cx - e * A[2] * 0.27, sy, C.sys, 4, 12); }
    const nm = p < 0.13 ? "هواء ساكن" : p < 0.33 ? "ريح خفيفة" : p < 0.47 ? "ريح قوية" : p < 0.63 ? "هبّات" : ""; if (nm) T(nm, mx, gy, { at: "c", d: 0, s: 15, w: 700, c: gust > 0.5 ? C.caution : C.ink });
    if (p > 0.14) { T("غرب", cx - rL / 2, cy, { at: "b", d: rw * 0.7, c: C.muted }); T("شرق", cx + rL / 2, cy, { at: "b", d: rw * 0.7, c: C.muted }); }
  },
};
