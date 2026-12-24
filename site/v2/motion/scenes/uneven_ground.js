// P138: one final approach over water and over a bare field (PHAK p. 12-7 to 12-9, fig. 12-14; AWH 19.2.1). Morning: still air, a straight line. The sun climbs, the field gets hot much faster than the water, warm air rises over it
// and cooler air sinks over the water. The same approach again with nothing changed: pulled under the line, then lifted over it, and past the aiming point. Then a pilot who expects it. Heights are drawn larger than they are.
import { cl, seg, lerp, alpha, mix, z1, tags, sky, sun, cloud, run, side, tree, line, arrow, bar, box, ground, poly, label } from "../draw.js";
const X0 = 0.95, AIM = 0.24, FIELD = [0.37, 0.65];   // shares of the width: where the approach starts, where it should end, the bare field
const off = (x) => 0.065 * seg(x, 0.93, 0.68) * -1 + 0.15 * seg(x, 0.63, 0.4);   // how far the moving air has carried the aircraft above (+) or below (-) the line
export default {
  id: "uneven_ground", kind: "flight", dur: 32,
  labels: { "ماء": "Water", "أرض جرداء": "Bare field", "هواء ساخن يصعد": "Warm air rises", "هواء أبرد ينزل": "Cooler air sinks", "الصباح": "Morning", "بعد الظهر": "Afternoon", "نقطة التصويب": "Aiming point", "قدرة أكثر": "More power", "قدرة أقل": "Less power" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), gy = H * 0.8, noon = seg(p, 0.19, 0.32), hot = seg(p, 0.21, 0.36), air = seg(p, 0.38, 0.45), third = p > 0.775, y0 = H * 0.36, path = (x) => gy - (gy - y0) * (x - AIM) / (X0 - AIM);
    sky(g, 0, 0, W, gy, C, { top: 0.12 + 0.12 * noon, low: 0.22 + 0.2 * noon }); const sx = lerp(0.07, 0.15, noon) * W, sy = lerp(0.56, 0.13, noon) * H; sun(g, sx, sy, 15 * z, C);
    // the ground: runway, bare field, water with trees on its bank; the field glows as it gets hot
    const a = FIELD[0] * W, b = FIELD[1] * W; g.fillStyle = mix(C.bg, C.hyd, 0.2); g.fillRect(0, gy, a, H - gy); run(g, 0, gy, a - 10 * z, C, 7 * z); g.fillStyle = mix(mix(C.bg, C.accent, 0.3), C.power, 0.5 * hot); g.fillRect(a, gy, b - a, H - gy); for (let i = 1; i < 9; i++) line(g, [[a + (b - a) * i / 9, gy + 3], [a + (b - a) * (i / 9 + (i - 4.5) * 0.016), H]], alpha(C.bg, 0.4), 2); g.fillStyle = mix(C.bg, C.ctrl, 0.42); g.fillRect(b, gy, W - b, H - gy);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { const x = b + 12 * z + ((i * 0.21 + j * 0.1 + p * 0.6) % 1) * (W - b - 30 * z); line(g, [[x, gy + (9 + j * 13) * z], [x + 9 * z, gy + (9 + j * 13) * z]], alpha(C.ink, 0.25), 1.4); } for (const i of [0, 1, 2]) tree(g, b + (8 + i * 9) * z, gy + 1, (13 + (i % 2) * 5) * z, C);
    const heat = (x, v, k) => { bar(g, x, gy + 15 * z, 11 * z, H - gy - 23 * z, v, C, { up: true, c: v > 0.5 ? C.power : C.accent }); T(k, x + 15 * z, (gy + H) / 2 + 3 * z, { at: "r", d: 2, s: 12, w: 600, bg: null }); }; heat(a + 10 * z, lerp(0.2, 0.9, hot), "أرض جرداء"); heat(b + 30 * z, lerp(0.2, 0.32, hot), "ماء");
    if (hot > 0.05 && air < 0.5) for (let i = 0; i < 6; i++) { const x = a + (b - a) * (i + 0.7) / 6.4, q = []; for (let j = 0; j <= 12; j++) q.push([x + Math.sin(j * 0.9 - p * 160 + i) * 3 * z, gy - 5 * z - j * (1.5 + 2.3 * hot) * z]); line(g, q, alpha(C.power, 0.75 * hot * (1 - air * 2)), 2 * z); }
    // the air that turns over: up over the field, across, down over the water, back along the ground
    const xl = lerp(a, b, 0.5), xr = lerp(b, W, 0.55), yt = H * 0.23, yb = gy - 9 * z, P = (s) => { s = ((s % 1) + 1) % 1; const w = xr - xl, h = yb - yt, l = s * 2 * (w + h); return l < h ? [xl, yb - l, 0] : l < h + w ? [xl + l - h, yt, 1] : l < 2 * h + w ? [xr, yt + l - h - w, 2] : [xr - (l - 2 * h - w), yb, 3]; };
    if (air > 0.02) { g.save(); g.globalAlpha = air * (p > 0.53 ? 0.55 : 1); for (let i = 0; i < 17; i++) for (const w of [-1, 0, 1]) { const q = P(i / 17 + p * 5 + w * 0.02), sp = w * (q[2] === 0 ? 11 : q[2] === 2 ? 22 : 6) * z, v = q[2] % 2 ? [q[0], q[1] + sp] : [q[0] + sp, q[1]], c = q[2] === 0 ? C.power : q[2] === 2 ? C.ctrl : mix(C.power, C.ctrl, 0.5), d = [[0, 1], [-1, 0], [0, -1], [1, 0]][q[2]], L = (q[2] === 0 ? 17 : 12) * z; arrow(g, v[0] + d[0] * L, v[1] + d[1] * L, ...v, c, 1.8 * z, 5.5 * z); } g.restore();
      cloud(g, xl, H * 0.13, 92 * z * seg(p, 0.42, 0.52) + 1, C); if (p < 0.535) { T("هواء ساخن يصعد", xl, H * 0.5, { at: "l", d: 20 * z, c: C.power, w: 700, mw: W * 0.3 }); T("هواء أبرد ينزل", xr, H * 0.6, { at: "tlbr", d: 24 * z, c: C.ctrl, w: 700, mw: W * 0.28 }); } }
    // the line that the pilot wants, the approaches that were flown
    const F = (x, k) => [x * W, path(x) - (k === 1 ? off(x) : k === 2 ? off(x) * 0.12 : 0) * H], trail = (u, k, c, w) => { const q = []; for (let i = 0; i <= 60; i++) { const x = X0 - i / 60 * (X0 - 0.02); if (x < u) break; const v = F(x, k); q.push([v[0], Math.min(v[1], gy - 2)]); } line(g, q, c, w); return q[q.length - 1]; };
    if (p < 0.2 || p > 0.545) line(g, [[X0 * W, y0], [AIM * W, gy]], alpha(C.ink, 0.6), 1.6, { dash: [6, 6] }); poly(g, [[AIM * W, gy + 8 * z], [AIM * W - 6 * z, gy + 18 * z], [AIM * W + 6 * z, gy + 18 * z]], C.hyd); if (p < 0.2 || p > 0.545) label(g, env.t("نقطة التصويب"), AIM * W - 9 * z, gy + 29 * z, { s: 11.5, c: C.hyd, w: 600, mw: W * 0.3 });
    const L = Math.min(W * 0.24, H * 0.22), fly = (u, k, c) => { const x = lerp(X0 - 0.06, k === 1 ? 0.1 : AIM + 0.035, u), v = F(x, k); trail(x, k, c, 3 * z); const lift = ground(L); side(g, v[0], Math.min(v[1], gy) - lift, L, u > 0.95 ? 1 : -3, C, { prop: true }); return [v[0], v[1] - lift, x]; };
    if (p < 0.2) { fly(seg(p, 0.01, 0.17), 0, C.hyd); } if (p > 0.545 && !third) fly(seg(p, 0.56, 0.745), 1, C.caution);
    if (third) { trail(0, 1, alpha(C.caution, 0.4), 1.8 * z); const v = fly(seg(p, 0.79, 0.97), 2, C.hyd); if (v[2] > 0.67) T("قدرة أكثر", v[0], v[1], { at: "tl", d: L * 0.24, c: C.accent, w: 700 }); else if (v[2] > 0.4) T("قدرة أقل", v[0], v[1], { at: "tl", d: L * 0.24, c: C.accent, w: 700 }); }
    label(g, env.t(p < 0.25 ? "الصباح" : "بعد الظهر"), W - 10 * z, 16 * z, { s: 13.5, c: C.accent, w: 700, a: "right" }); const m = cl(1 - Math.abs(p - 0.775) / 0.014, 0, 1); if (m > 0.02) { g.fillStyle = alpha(C.bg, m); g.fillRect(0, 0, W, H); }
  },
};

