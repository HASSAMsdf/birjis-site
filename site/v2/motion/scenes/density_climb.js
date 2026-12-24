// P040: a box of the air round the aircraft, and the standard atmosphere beside it (denser below, thinner above). Heat spreads the air of the box, so the height at which the standard air is just
// as thin climbs, while the airfield stays where it is: the density altitude. Below, two takeoffs at once: a cool morning and a hot afternoon. How much is only drawn.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, side, ground, line, arrow, poly, disc, box, tree, sun, sky } from "../draw.js";
const H1 = 0.24, rho = (h) => 1 - 0.78 * h, hal = (i, b) => { let f = 1, r = 0; for (i++; i > 0; i = Math.floor(i / b)) { f /= b; r += f * (i % b); } return r; };
const heat = (p) => seg(p, 0.22, 0.42) - seg(p, 0.88, 0.97), wet = (p) => seg(p, 0.48, 0.57) - seg(p, 0.88, 0.95), level = (p) => H1 + 0.42 * heat(p) + 0.07 * wet(p);
// a takeoff as shares of the runway panel: roll s, speed v at lift-off, then a steady climb k; t is the time
const go = (t, s, v, k) => { const t1 = 2 * s / v, x = t < t1 ? v * t * t / (2 * t1) : s + v * (t - t1), u = Math.max(0, x - s); return [x, k * u * cl(u / 0.12, 0, 1), cl((t - t1 * 0.93) / 0.08, 0, 1)]; };
export default {
  id: "density_climb", kind: "diagram", dur: 22,
  labels: { "الجو القياسي": "Standard atmosphere", "الهواء حول الطائرة": "Air around the airplane", "الارتفاع الضغطي": "Pressure altitude", "الارتفاع الكثافي": "Density altitude", "بخار الماء": "Water vapor", "صباح بارد": "Cool morning", "ظهيرة حارة": "Hot afternoon", "الدرج": "Ground roll" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, A = [0, 0, W, H * 0.64], B = [0, H * 0.64, W, H * 0.36], z = z1(W, H), T = tags(g, W, H, C, env), ht = heat(p), wt = wet(p), lv = level(p), hot = mix(C.sys, C.accent, ht);
    // the standard atmosphere: a column of air, its points thinner and thinner with height; the airfield's own level stays
    const cw = A[2] * (wide ? 0.27 : 0.3), ch = A[3] - 34 * z, cx = A[0] + A[2] - cw - (wide ? 36 : 10) * z, cy = A[1] + 26 * z, bh = ch * 0.3, Y = (h) => cy + ch * (1 - h), n1 = wide ? 84 : 64, N = Math.round(n1 * ch / bh / rho(H1)), sx = A[0] + (wide ? 60 : 34) * z, sy = Y(H1) - bh / 2;
    const grd = g.createLinearGradient(0, cy + ch, 0, cy); grd.addColorStop(0, alpha(C.ctrl, 0.34)); grd.addColorStop(1, alpha(C.ctrl, 0.03)); g.fillStyle = grd; g.fillRect(cx, cy, cw, ch); box(g, cx, cy, cw, ch, 4, null, C.line, 1.5);
    const r = 1.7 * z, dot = (x, y, c, k = 1) => disc(g, x, y, r * k, c); for (let i = 0; i < N; i++) { const h = hal(i, 3); if (hal(i, 5) < rho(h)) dot(cx + 3 + hal(i, 2) * (cw - 6) + Math.sin(p * 60 + i) * 1.3, Y(h), alpha(C.ink, 0.62)); }
    // the air round the aircraft: the same box, its points move apart as it gets hot; some of them are water vapour, lighter than the air they push out
    const e = Math.sqrt(rho(H1) / rho(level(p) - 0.07 * wt)), at = p * (90), hx = sx + cw / 2, hy = sy + bh / 2;
    g.fillStyle = alpha(hot, 0.1 + 0.1 * ht); g.fillRect(sx, sy, cw, bh); const len = Math.min(cw * 0.84, bh * 2.1), air = (x, y, ghost) => { g.save(); g.globalAlpha *= ghost ? 0.5 : 1; side(g, x, y, len, 0, C, { prop: true }); g.restore(); }; air(hx - len * 0.12, hy + 2, false);
    for (let i = 0; i < n1; i++) { const x = hx + (hal(i, 2) - 0.5) * cw * e + Math.sin(at + i * 2) * (1.2 + 2 * ht), y = hy + (hal(i, 3) - 0.5) * bh * e + Math.cos(at + i * 3) * (1.2 + 2 * ht); if (Math.abs(x - hx) > cw / 2 - 2 || Math.abs(y - hy) > bh / 2 - 2) continue; const w = i % 5 === 2; if (w && wt > 0.02) { disc(g, x, y, r * 1.5, mix(C.bg, C.fuel, wt), C.fuel, 1.2); } else dot(x, y, C.ink); }
    box(g, sx, sy, cw, bh, 5, null, hot, 2.4);
    // the height in the standard air that is as thin as this
    const my = Y(lv); air(cx + cw / 2 - len * 0.12, my + 2, true); box(g, cx, my - bh / 2, cw, bh, 5, null, hot, 2.4); const m = (sx + cw + cx) / 2; line(g, [[sx + cw, hy], [m, hy], [m, my], [cx, my]], hot, 2.2, { dash: [5, 4] });
    if (lv > H1 + 0.03) arrow(g, m, hy, m, my, hot, 3, 10); line(g, [[cx - 7 * z, Y(H1)], [cx + cw + 7 * z, Y(H1)]], C.ink, 1.6, { dash: [3, 3] });
    // a thermometer beside the box: no figures, only warmer
    const tx = sx - 18 * z, t0 = sy + bh, tl = bh * 1.35; box(g, tx - 4 * z, t0 - tl, 8 * z, tl, 4 * z, C.panel, C.muted, 1.3); disc(g, tx, t0 + 2 * z, 7 * z, hot, C.muted, 1.3); g.fillStyle = hot; const tv = lerp(0.24, 0.84, ht); g.fillRect(tx - 2 * z, t0 - tl * tv, 4 * z, tl * tv);
    T.keep([sx, sy, cw, bh]); T.keep([cx, my - bh / 2, cw, bh]); T.keep([tx - 9 * z, t0 - tl, 18 * z, tl + 9 * z]); T("الجو القياسي", cx + cw / 2, cy, { at: "t", d: 3, c: C.muted }); T("الهواء حول الطائرة", hx + 6 * z, sy + bh, { at: "b", d: 4, mw: cw * 1.2 });
    T("الارتفاع الضغطي", m, Y(H1), { at: "b", d: 5, mw: cx - sx - cw - 5, bg: "rgba(0,0,0,0)" }); if (lv > H1 + 0.2) T("الارتفاع الكثافي", cx, my, { at: "l", d: (cx - m) + 8 * z, c: hot, mw: m - A[0] - 14 * z, w: 700 }); if (wt > 0.5 && p < 0.66) T("بخار الماء", hx, sy, { at: "t", d: 3, c: C.fuel });
    // the runway: the cool morning's takeoff and the hot afternoon's, from the same place at the same moment
    g.save(); g.beginPath(); g.rect(...B); g.clip(); sky(g, B[0], B[1], B[2], B[3], C, { top: 0.04, low: 0.16 }); const bh2 = Math.max(37, 36 * z), gy = B[1] + B[3] - bh2, L2 = Math.min(B[2] * 0.2, B[3] * 0.62), x0 = B[0] + B[2] - L2 * 0.72, run = (B[2] - L2 * 1.12 - 4) / 1.04, k = Math.min(0.34, (B[3] - bh2 - ground(L2) - L2 * 0.26) / (0.7 * run)); g.fillStyle = mix(C.bg, C.hyd, 0.2); g.fillRect(B[0], gy, B[2], B[3]); g.fillStyle = mix(C.panel, C.struct, 0.55); g.fillRect(x0 - run * 0.8, gy, B[2], 7 * z);
    for (const [u, h] of [[0.86, 13], [0.92, 17], [0.98, 14]]) tree(g, x0 - run * u, gy + 3, h * z, C); if (ht > 0.05) { g.save(); g.globalAlpha *= ht; sun(g, B[0] + B[2] - 22 * z, B[1] + 24 * z, 8 * z, C); g.restore(); }
    const t = 1.38 * segLin(p, 0.65, 0.85), one = (s, v, c, up, gh) => { const q = go(t, s, v, k * up), x = x0 - q[0] * run, a = Math.atan(k * up) * 57.3 * q[2] * 0.8 + 2 * q[2]; if (q[0] > s) { const pt = []; for (let i = 0; i <= 14; i++) { const u = Math.max(0, (q[0] - s) * i / 14); pt.push([x0 - (s + u) * run, gy - ground(L2) - k * up * u * cl(u / 0.12, 0, 1) * run]); } line(g, pt, c, 2, { dash: [5, 4] }); } g.save(); g.globalAlpha *= gh; side(g, x, gy - ground(L2) - q[1] * run + 1, L2, a, C, { prop: true, edge: c }); g.restore(); return q; };
    if (p > 0.6) one(0.34, 1, C.ctrl, 1, 0.8 * seg(p, 0.6, 0.64)); const q = one(0.58, 1.13, p > 0.6 ? C.accent : C.muted, 0.72, 1 - 0.55 * seg(p, 0.88, 0.95));
    [[0.34, C.ctrl, 1.0], [0.58, C.accent, 1.13]].forEach(([s, c, v], i) => { const now = Math.min(s, go(t, s, v, 0)[0]), y = gy + bh2 * (0.4 + i * 0.4); if (now > 0.01) line(g, [[x0, y], [x0 - now * run, y]], c, 5 * z, { cap: "butt" }); }); g.restore();
    if (t > 0.5) { T("الدرج", B[0] + 4, gy + bh2 * 0.4, { at: "r", d: 4, c: C.ink, bg: "rgba(0,0,0,0)" }); [["صباح بارد", 0.34, C.ctrl], ["ظهيرة حارة", 0.58, C.accent]].forEach(([n, s, c], i) => T(n, x0 - s * run, gy + bh2 * (0.4 + i * 0.4), { at: "l", d: 3, c, s: Math.min(T.fs, bh2 * 0.36), bg: "rgba(0,0,0,0)" })); }
    line(g, [[0, B[1]], [W, B[1]]], C.line, 1.5);
  },
};
