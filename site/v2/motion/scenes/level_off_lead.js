// P111: how early to level off. First the aircraft that begins at the altitude itself and shoots through it. Then one cell of the ten that make up the rate of climb is laid under the altitude line: that is where the nose comes down.
// Speed, power and trim follow in their order. A descent at twice the rate needs twice the lead, and there the nose and the power move together.
import { cl, seg, lerp, alpha, split, z1, tags, side, sky, land, line, bar, box, badge, fade, lamp } from "../draw.js";
export default {
  id: "level_off_lead", kind: "flight", dur: 24,
  labels: { "الارتفاع المطلوب": "Target altitude", "معدل الصعود": "Rate of climb", "معدل النزول": "Rate of descent", "عُشر المعدل": "One tenth", "بدأ متأخراً": "Began too late", "السرعة": "Airspeed", "القدرة": "Power", "الموازنة": "Trim" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, W / H > 1.35 ? 0.58 : 0.58), z = z1(W, H), T = tags(g, W, H, C, env), c = Math.min(21 * z, (B[2] - 30) / 10), late = p < 0.215, dn = p >= 0.665, x0 = A[0] + A[2], yT = A[1] + A[3] * (dn ? 0.7 : late ? 0.42 : 0.4), sg = dn ? -1 : 1, L = c * (dn ? 2 : 1), k = dn ? 0.46 : 0.23, len = Math.min(A[2] * 0.29, A[3] * 0.5);
    // the flight: a straight path up to the lead, then the vertical speed dies away evenly (a parabola that touches the line)
    const D = 2 * L / k, x1 = A[2] * (late ? 0.44 : 0.36), Y = (d) => { const e = d - x1, y = e < 0 ? L - e * k : L * (1 - cl(e / D, 0, 1)) ** 2; return yT + sg * (late ? y - L : y); }, u = late ? seg0(p, 0.01, 0.2) : dn ? seg0(p, 0.75, 0.985) : seg0(p, 0.35, 0.64), d = A[2] * (0.2 + 0.62 * u), y = Y(d), x = x0 - d, tl = cl((d - x1) / D, 0, 1), pit = sg * (dn ? 13 : 12) * (1 - tl) + 1;
    g.save(); g.beginPath(); g.rect(...A); g.clip(); sky(g, ...A, C); land(g, A[0], A[1] + A[3] - 12 * z, A[2], 12 * z, C); line(g, [[A[0], yT], [A[0] + A[2], yT]], C.accent, 2.4, { dash: [10, 6] });
    // the tenth, carried from the panel to the altitude line
    const m = late ? 0 : dn ? seg(p, 0.7, 0.75) : seg(p, 0.27, 0.335), gx = B[0] + (B[2] - 10 * c) / 2, gy = B[1] + 28 * z, bx = x0 - x1 - c / 2, by = sg > 0 ? yT : yT - L; if (m >= 1) { g.fillStyle = alpha(C.accent, 0.2); g.fillRect(A[0], by, A[2], L); line(g, [[A[0], yT + sg * L], [A[0] + A[2], yT + sg * L]], alpha(C.accent, 0.7), 1.3, { dash: [3, 4] }); }
    const tr = []; for (let i = 0; i <= 60; i++) { const q = A[2] * 0.2 + (d - A[2] * 0.2) * i / 60; tr.push([x0 - q, Y(q)]); } if (d > A[2] * 0.2 + 2) line(g, tr, late && d > x1 ? C.power : C.hyd, 2.6); g.restore();
    const tenth = () => { for (let r = 0; r < (dn ? 2 : 1); r++) box(g, lerp(gx, bx, m) + 1, lerp(gy + (dn ? r : 1) * c, by + r * c, m) + 1, c - 2, c - 2, 2, C.accent, C.ink, 1.3); }; if (m >= 1) tenth();
    side(g, x, y, len, pit, C, { prop: true }); T.keep([x - len * 0.52, y - len * 0.2, len * 1.04, len * 0.42]);
    // ---- the panel: the rate in ten columns, then who moves next
    g.fillStyle = C.bg; g.fillRect(...B); line(g, B[0] > 0 ? [[B[0], 8], [B[0], H - 8]] : [[8, B[1]], [W - 8, B[1]]], C.line, 1.5);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 10; i++) { const on = dn || r === 1, gone = i === 0 && m > 0, a = dn && r === 0 ? seg(p, 0.67, 0.695) : 1; box(g, gx + i * c + 1, gy + r * c + 1, c - 2, c - 2, 2, on && !gone ? alpha(i ? C.sys : C.accent, (i ? 0.45 : 0.9) * a) : null, on ? alpha(C.ink, 0.5) : C.line, 1.1); }
    if (m > 0 && m < 1) tenth();
    T.keep([gx, gy, 10 * c, 2 * c]); T(dn ? "معدل النزول" : "معدل الصعود", gx + 10 * c, gy, { at: "t", d: 3, c: C.sys });
    // speed, power, trim: 1 is the nose
    const S = dn ? 0.62 - 0.05 * Math.sin(Math.PI * tl) : lerp(0.42, 0.9, late ? 0 : seg(p, 0.46, 0.585)), P = dn ? lerp(0.25, 0.62, seg(p, 0.835, 0.93)) : lerp(0.95, 0.62, late ? 0 : seg(p, 0.59, 0.615)), tr1 = dn ? seg(p, 0.955, 0.975) : late ? 0 : seg(p, 0.63, 0.65), nx = B[0] + B[2] - 14, w0 = 74 * z, by0 = gy + 2 * c + 13 * z, rh = (B[1] + B[3] - by0 - 4) / 3, bw = B[2] - w0 - 28 - 26 * z;
    [["السرعة", S, C.sys], ["القدرة", P, C.fuel], ["الموازنة", null, C.ink]].forEach(([t, v, col], i) => { const yy = by0 + rh * (i + 0.5); T(t, nx, yy, { at: "l", d: 0, c: col, s: T.fs }); if (v != null) bar(g, B[0] + 14 + 26 * z, yy - 5.5 * z, bw, 11 * z, v, C, { c: col }); else lamp(g, B[0] + 14 + 26 * z + bw / 2, yy, 6 * z, C.hyd, tr1, C); });
    const br = Math.max(9, 9.5 * z), bg = (n, i, a) => fade(g, a, () => badge(g, String(n), B[0] + 16 + br, by0 + rh * (i + 0.5), br, C)); const nose = late ? 0 : dn ? seg(p, 0.835, 0.855) : seg(p, 0.42, 0.44);
    fade(g, nose, () => badge(g, "1", x - len * 0.4, y - len * 0.27, br, C)); if (dn) { bg(1, 1, seg(p, 0.835, 0.855)); bg(2, 2, tr1); } else if (!late) { bg(2, 0, seg(p, 0.47, 0.49)); bg(3, 1, seg(p, 0.585, 0.6)); bg(4, 2, tr1); }
    T("الارتفاع المطلوب", A[0] + A[2] - T.fs * 4.4, yT, { at: dn ? "b" : "t", d: 5, c: C.accent }); if (late && d > x1 + D * 0.55) T("بدأ متأخراً", x, y - len * 0.2, { at: "t", d: 4, c: C.power }); if (m >= 1 && u < 0.02) T("عُشر المعدل", bx, by + L / 2, { at: "l", d: 8 });
  },
};
const seg0 = (p, a, b) => cl((p - a) / (b - a), 0, 1);
