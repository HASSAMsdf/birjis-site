// E108: two columns that stand on a perfect vacuum: the air outside and the air inside. A tire gauge reads only the part above the outside column; in a climb the outside sinks and the reading grows; in the vacuum system the inside falls below the outside.
import { seg, lerp, alpha, mix, split, z1, tags, fade, disc, box, line, arrow, dial, wheel, PI2 } from "../draw.js";
export default {
  id: "pressure_zero", kind: "diagram", dur: 22,
  labels: { "الخارج": "Outside", "الداخل": "Inside", "فراغ تام": "Perfect vacuum", "المطلق": "Absolute", "المقاس": "Gauge", "النقص": "Drop", "مضخة الفاكيوم": "Vacuum pump", "صعود": "Climb" },
  facts: ["tire.nose_pressure", "atm.sl_psi", "vac.normal"],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.46), z = z1(W, H), T = tags(g, W, H, C, env), up = seg(p, 0.47, 0.68) * (1 - seg(p, 0.72, 0.76)), fill = seg(p, 0.22, 0.4), sw = seg(p, 0.73, 0.79), suck = seg(p, 0.81, 0.93);
    const n = (k) => parseFloat(env.fact(k)) || 0, P0 = n("atm.sl_psi") || 14.7, G = n("tire.nose_pressure") || 45, out = P0 * (1 - 0.31 * up), ins = sw < 0.5 ? P0 + G * fill : P0 - 2.45 * suck, top = lerp(66, 17.6, sw);
    // the picture: the nose tire with a gauge on its valve, then the vacuum line
    const cx = A[0] + A[2] * 0.33, R = Math.min(A[2] * 0.2, A[3] * 0.3), gy = A[1] + A[3] * 0.93, dx = A[0] + A[2] * 0.76, dr = Math.min(A[2] * 0.17, A[3] * 0.27), dy = A[1] + A[3] * 0.42, sag = (1 - fill) * R * 0.3;
    fade(g, 1 - sw, () => {
      g.save(); g.beginPath(); g.rect(A[0], A[1], A[2], A[3]); g.clip(); { const q = gy + up * A[3] * 0.6; line(g, [[A[0], q], [A[0] + A[2], q]], C.muted, 4 * z); for (let i = 0; i < 12; i++) line(g, [[A[0] + A[2] * i / 12 + 12, q + 3], [A[0] + A[2] * i / 12, q + 12]], C.line, 2); } for (let i = 0; i < 4; i++) { const X = A[0] + A[2] * (0.08 + 0.27 * i), Y = A[1] + ((up * 1.6 + i * 0.41) % 1) * A[3]; if (up > 0.02) fade(g, Math.min(1, up * 5) * 0.4, () => { disc(g, X, Y, 9 * z, C.muted); disc(g, X + 11 * z, Y + 2, 7 * z, C.muted); disc(g, X - 10 * z, Y + 2, 6 * z, C.muted); }); }
      const wy = gy - R + sag; line(g, [[cx + R * 0.35, A[1] - 4], [cx, wy]], C.struct, R * 0.2); g.save(); g.beginPath(); g.rect(A[0], A[1], A[2], gy - A[1]); g.clip(); if (sag > 1) { g.beginPath(); g.ellipse(cx, gy - R * 0.2, R * (1.02 + sag / R * 0.5), R * 0.34, 0, 0, PI2); g.fillStyle = mix(C.bg, C.struct, 0.35); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 2; g.stroke(); } wheel(g, cx, wy, R, 0, C); g.restore();
      line(g, [[cx + R * 0.5, wy - R * 0.1], [cx + R * 1.1, wy], [dx, wy - R * 0.1], [dx, dy + dr]], C.muted, 4 * z); g.restore();
    });
    fade(g, sw, () => { const y = A[1] + A[3] * 0.84, px = A[0] + A[2] * 0.2; line(g, [[A[0] + A[2] * 0.96, y], [px, y]], C.line, 15 * z); line(g, [[A[0] + A[2] * 0.96, y], [px, y]], C.bg, 10 * z); line(g, [[dx, dy + dr], [dx, y]], C.muted, 5 * z); for (let i = 0; i < 9; i++) { const u = (i / 9 + p * 9 * (suck > 0 ? 1 : 0)) % 1; disc(g, lerp(A[0] + A[2] * 0.95, px, u), y, 2.8 * z, C.sys); } const r = Math.min(R * 0.62, A[3] * 0.15); disc(g, px, y, r, C.panel, C.ink, 2); for (let i = 0; i < 4; i++) { const q = -p * 60 * (suck > 0 ? 1 : 0) + i * PI2 / 4; line(g, [[px, y], [px + Math.cos(q) * r * 0.8, y + Math.sin(q) * r * 0.8]], C.struct, 3 * z); } T("مضخة الفاكيوم", px, y - r, { at: "t", d: 7, mw: A[2] * 0.42 }); });
    dial(g, dx, dy, dr, sw < 0.5 ? (ins - out) / 70 : suck * 0.5, C, { c: C.accent }); T.keep([dx - dr, dy - dr, 2 * dr, 2 * dr]);
    const rd = sw < 0.5 ? (fill < 0.02 ? "0 psi" : fill > 0.98 && up < 0.05 ? env.fact("tire.nose_pressure") : "") : suck > 0.95 ? env.fact("vac.normal") : ""; if (rd) T(rd, dx, dy - dr, { raw: true, at: "t", d: 5, c: C.accent, w: 700, mw: A[2] * 0.46 }); if (up > 0.1 && sw < 0.1) T("صعود", cx + R * 0.3, A[1] + 15 * z, { at: "r", d: 8, c: C.ctrl, mw: A[2] * 0.25 });
    // the two columns
    const by = B[1] + B[3] * 0.86, hh = B[3] * 0.8, Y = (v) => by - v / top * hh, cw = B[2] * 0.17, xa = B[0] + B[2] * 0.22, xb = B[0] + B[2] * 0.47, xr = B[0] + B[2] * 0.68;
    line(g, [[B[0] + B[2] * 0.06, by], [B[0] + B[2] * 0.94, by]], C.ink, 3); T("فراغ تام", B[0] + B[2] * 0.84, by, { at: "b", d: 5, c: C.muted, mw: B[2] * 0.32 });
    box(g, xa, Y(out), cw, by - Y(out), 2, alpha(C.ctrl, 0.55), C.ctrl, 2); box(g, xb, Y(Math.min(out, ins)), cw, by - Y(Math.min(out, ins)), 2, alpha(C.ctrl, 0.3), C.ctrl, 1.5); if (ins > out + 0.2) box(g, xb, Y(ins), cw, Y(out) - Y(ins), 2, alpha(C.accent, 0.75), C.accent, 2); if (ins < out - 0.05) { g.setLineDash([5, 4]); box(g, xb, Y(out), cw, Y(ins) - Y(out), 2, null, C.accent, 2.5); g.setLineDash([]); }
    g.setLineDash([6, 5]); line(g, [[xa + cw, Y(out)], [B[0] + B[2] * 0.94, Y(out)]], C.ctrl, 2); g.setLineDash([]);
    T("الخارج", xa + cw / 2, by, { at: "b", d: 5, c: C.ctrl, mw: B[2] * 0.24 }); T("الداخل", xb + cw / 2, by, { at: "b", d: 5, c: C.ink, mw: B[2] * 0.24 });
    const span = Math.abs(Y(ins) - Y(out)), m = (Y(ins) + Y(out)) / 2; if (span > 10) { line(g, [[xr, Y(ins)], [xr, Y(out)]], C.accent, 6 * z, { cap: "butt" }); T(ins > out ? "المقاس" : "النقص", xr, m, { at: "r", d: 7, c: C.accent, mw: B[2] * 0.26 }); }
    if (p < 0.2) { T(env.fact("atm.sl_psi"), xa, Y(out / 2), { raw: true, at: "l", d: 6, c: C.ctrl }); }
    if (p > 0.38 && p < 0.7) { arrow(g, B[0] + B[2] * 0.13, by - 2, B[0] + B[2] * 0.13, Y(ins), C.ink, 3.5 * z, 11 * z); T("المطلق", B[0] + B[2] * 0.13, Y(ins), { at: "r", d: 8, c: C.ink, mw: B[2] * 0.25 }); }
  },
};
