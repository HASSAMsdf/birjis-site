// E128: a lamp circuit and a glass into its wire. Switch open: voltage, no current, the free electrons only shake. Switch closed: all of them start at once, each creeps toward the plus end,
// the lamp is lit already. The current arrows are drawn the other way, from plus to minus outside the battery. Open again: the flow stops, the voltage stays.
import { cl, seg, segLin, alpha, mix, split, z1, tags, line, poly, disc, box, arrow, dial, lamp, fade, label, rr } from "../draw.js";
const N = 13, on = (p) => seg(p, 0.2, 0.215) - seg(p, 0.83, 0.845), gone = (p) => cl(p, 0.21, 0.835) - 0.21;
export default {
  id: "charge_drift", kind: "diagram", dur: 20,
  labels: { "ذرة نحاس": "Copper atom", "إلكترون حر": "Free electron", "الإلكترونات": "Electrons", "التيار الاصطلاحي": "Conventional current", "الجهد": "Voltage", "التيار": "Current", "معدن الهيكل": "Airframe metal", "المفتاح": "Switch" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), I = on(p), conv = seg(p, 0.6, 0.65), x0 = 40 * z, x1 = W - 42 * z, y0 = 44 * z, y1 = H - 30 * z, xm = (x0 + x1) / 2, mid = (y0 + y1) / 2, wire = C.struct, lw = 4.5 * z;
    // the loop: battery on the left (plus up), switch on the top wire, lamp on the right, the metal of the airframe along the bottom
    const sx = x1 - 46 * z, sw = 30 * z, a = (1 - I) * 0.6; line(g, [[x0, mid], [x0, y0], [sx - sw, y0]], wire, lw); line(g, [[sx, y0], [x1, y0], [x1, y1]], wire, lw); line(g, [[x0, mid], [x0, y1]], wire, lw);
    box(g, 14 * z, y1, W - 28 * z, 12 * z, 2, mix(C.panel, C.struct, 0.55), C.muted, 1.2); for (let i = 0; i < (W - 40 * z) / (22 * z); i++) disc(g, 26 * z + i * 22 * z, y1 + 6 * z, 1.7 * z, C.muted);
    line(g, [[sx, y0], [sx - Math.cos(a) * sw, y0 - Math.sin(a) * sw]], C.ink, 4 * z); disc(g, sx, y0, 4 * z, C.ink); disc(g, sx - sw, y0, 4 * z, C.ink);
    const bh = 78 * z, bw = 44 * z, bx = x0 - bw * 0.62; box(g, bx, mid - bh / 2, bw, bh, 5, mix(C.panel, C.hyd, 0.35), C.muted, 1.8); box(g, x0 - 6 * z, mid - bh / 2 - 6 * z, 12 * z, 7 * z, 1, C.muted); label(g, "+", bx + bw / 2, mid - bh * 0.3, { s: 19 * z, w: 700, c: C.ink }); label(g, "−", bx + bw / 2, mid + bh * 0.3, { s: 19 * z, w: 700, c: C.ink });
    if (I < 0.5) for (const s of [-1, 1]) arrow(g, bx + bw + 9 * z, mid - s * 4 * z, bx + bw + 9 * z, mid - s * bh * 0.42, C.sys, 2.6 * z, 8 * z);
    lamp(g, x1, mid, 15 * z, C.accent, I, C); for (const s of [-1, 1]) line(g, [[x1 - 8 * z, mid - 8 * s * z], [x1 + 8 * z, mid + 8 * s * z]], I > 0.5 ? C.bg : C.muted, 1.8);
    if (I > 0.5) for (let i = 0; i < 8; i++) { const q = i * Math.PI / 4; line(g, [[x1 + Math.cos(q) * 21 * z, mid + Math.sin(q) * 21 * z], [x1 + Math.cos(q) * 27 * z, mid + Math.sin(q) * 27 * z]], C.accent, 2); }
    // the glass into the top wire
    const wx = x0 + 40 * z, ww = x1 - 38 * z - wx, wy = y0 + 34 * z, wh = Math.min(104 * z, (y1 - y0) * 0.38), mk = xm - 20 * z; T.keep([wx, wy, ww, wh]);
    for (const [q, r] of [[mk - 9 * z, wx + 10 * z], [mk + 9 * z, wx + ww - 10 * z]]) line(g, [[q, y0 + 5 * z], [r, wy]], alpha(C.ink, 0.45), 1.3); box(g, mk - 9 * z, y0 - 6 * z, 18 * z, 12 * z, 3, null, C.ink, 1.8);
    g.save(); rr(g, wx, wy, ww, wh, 14 * z); g.fillStyle = mix(C.bg, "#B8652A", 0.3); g.fill(); g.clip();
    const cols = Math.max(4, Math.round(ww / (52 * z))), ax = (c, r) => wx + (c + (r % 2 ? 0.75 : 0.25)) * ww / cols, ay = (r) => wy + wh * (0.22 + r * 0.28);
    for (let r = 0; r < 3; r++) for (let c = 0; c < cols; c++) { disc(g, ax(c, r), ay(r), 11 * z, mix(C.bg, "#B8652A", 0.72), alpha("#E8A468", 0.8), 1.2); label(g, "+", ax(c, r), ay(r), { s: 12 * z, w: 700, c: "#FFFFFF" }); }
    // the free electrons: a shake that never ends, and one slow drift to the left (toward the plus end) while the switch is closed
    const n = Math.round(N * ww / (230 * z)), D = gone(p) * ww * 0.62, E = (i) => { const u = (i * 0.5698403 + 0.1) % 1, L = ww + 24 * z; let x = (u * L - D) % L; if (x < 0) x += L; return [wx - 12 * z + x + Math.sin(p * 210 + i * 2.1) * 4 * z, wy + wh * (0.12 + 0.76 * ((i * 0.7548777 + 0.1) % 1)) + Math.cos(p * 170 + i * 1.7) * 4 * z]; };
    const m = 3, el = (q, c, r) => { disc(g, q[0], q[1], r, c, C.bg, 1.2); line(g, [[q[0] - r * 0.5, q[1]], [q[0] + r * 0.5, q[1]]], C.bg, 2); };
    for (let i = 0; i < n; i++) { const q = E(i); if (I > 0.5) line(g, [q, [q[0] + 13 * z, q[1]]], alpha(C.ctrl, 0.45), 3.5 * z); el(q, C.ctrl, 6.5 * z); }
    // the line they are counted at
    const gate = seg(p, 0.4, 0.43) - seg(p, 0.58, 0.61); fade(g, gate, () => line(g, [[wx + ww * 0.5, wy], [wx + ww * 0.5, wy + wh]], C.ink, 2, { dash: [6, 5] })); g.restore(); rr(g, wx, wy, ww, wh, 14 * z); g.strokeStyle = C.ink; g.lineWidth = 2; g.stroke();
    // conventional current: around the loop, and over the glass
    fade(g, conv * I, () => { const A = (q, r, s, t) => arrow(g, q, r, s, t, C.accent, 3.6 * z, 12 * z), h = 17 * z; A(x0 + 4 * z, y0 - h, mk - 22 * z, y0 - h); A(x1 + h * 1.35, y0 + 22 * z, x1 + h * 1.35, mid - 34 * z); A(xm - 8 * z, y1 - h * 0.8, x0 + 16 * z, y1 - h * 0.8); A(wx + ww * 0.24, wy + wh + 15 * z, wx + ww * 0.76, wy + wh + 15 * z); });
    // the two gauges
    const gy = (wy + wh + 24 * z + y1) / 2 + 4 * z, r = Math.min(27 * z, (y1 - wy - wh) * 0.27), g1 = xm - Math.min(64 * z, ww * 0.3), g2 = xm + Math.min(64 * z, ww * 0.3); T.keep([g1 - r, gy - r, 2 * r, 2 * r]); T.keep([g2 - r, gy - r, 2 * r, 2 * r]); 
    dial(g, g1, gy, r, 0.78, C, { c: C.sys }); dial(g, g2, gy, r, 0.66 * I, C, { c: C.accent }); T("الجهد", g1 - r, gy, { at: "l", d: 6, c: C.sys }); T("التيار", g2 + r, gy, { at: "r", d: 6, c: C.accent });
    if (p < 0.2) { T("ذرة نحاس", ax(1, 2), wy + wh, { at: "b", d: 4, c: C.ink }); T("المفتاح", sx - sw / 2, y0 - 16 * z, { at: "lt", d: 12 * z }); }
    if (p > 0.2 && p < 0.6) T(p < 0.4 ? "الإلكترونات" : "إلكترون حر", wx + ww * 0.3, wy + wh, { at: "b", d: 4, c: C.ctrl }); if (conv > 0.5 && p < 0.83) T("معدن الهيكل", xm + 66 * z, y1, { at: "t", d: 4, c: C.ink });
    if (conv > 0.5 && p < 0.83) T("التيار الاصطلاحي", (x0 + mk) / 2 + 60 * z, y0 - 17 * z, { at: "tr", d: 8 * z, c: C.accent });
    if (gate > 0.02) { const q = E(m); if (q[0] > wx && q[0] < wx + ww) fade(g, gate, () => disc(g, q[0], q[1], 12 * z, null, C.accent, 3.2)); }
  },
};
