// P168: the Earth from above the North Pole (it turns anticlockwise, toward the east), the sun at the top. A place's angle from the sun is its local time: 15 degrees an hour.
// Greenwich, a place 45 degrees east (three hours ahead) and one 90 degrees west (six hours behind), each with its own clock; the middle clock is Zulu.
import { cl, seg, lerp, alpha, mix, z1, split, tags, label, line, disc, box, arrow, sun, doc, fade, D2R, PI2 } from "../draw.js";
const HR = (p) => 7 + 2 * seg(p, 0, 0.12) + 3 * seg(p, 0.26, 0.32) + 6 * seg(p, 0.43, 0.52) + 4 * seg(p, 0.79, 0.87), f4 = (h) => { const m = Math.round((((h % 24) + 24) % 24) * 60) % 1440; return String(Math.floor(m / 60)).padStart(2, "0") + String(m % 60).padStart(2, "0"); };
export default {
  id: "earth_clock", kind: "diagram", dur: 26,
  labels: { "نهار": "Day", "ليل": "Night", "غرينتش": "Greenwich", "مكان غربي": "Western place", "مكان شرقي": "Eastern place", "زولو": "Zulu", "ظهر": "Noon", "يوم جديد": "New day", "القطب": "Pole" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), up = W / H <= 1.35, [A, B] = split(W, H, up ? 0.7 : 0.54), R = Math.min(A[2] * 0.33, A[3] * 0.36), x = A[0] + A[2] / 2, y = A[1] + A[3] * 0.56, t = HR(p), sy = y - R - 30 * z;
    const at = (h, k) => { const a = (h - 12) * 15 * D2R; return [x - R * k * Math.sin(a), y - R * k * Math.cos(a)]; };
    T.keep(B); // sunlight, then the two halves: the lit one toward the sun
    for (let i = -3; i <= 3; i++) line(g, [[x + i * R * 0.3, sy + 6 * z], [x + i * R * 0.3, y - R * Math.sqrt(1 - (i * 0.3) ** 2) - 3]], alpha(C.accent, 0.3), 1.6, { dash: [4, 5] }); sun(g, x, Math.max(14 * z, sy - 6 * z), 9 * z, C);
    disc(g, x, y, R, mix(C.bg, C.ctrl, 0.13)); g.beginPath(); g.arc(x, y, R, Math.PI, PI2); g.closePath(); g.fillStyle = mix(C.bg, C.ctrl, 0.5); g.fill(); disc(g, x, y, R, null, alpha(C.ink, 0.6), 1.6);
    for (const k of [0.35, 0.68]) disc(g, x, y, R * k, null, alpha(C.muted, 0.35), 1);
    // the three places: a wedge one zone wide, its meridian and a mark
    const S = [[-6, "مكان غربي", C.hyd, 0.51, 0.63], [0, "غرينتش", C.accent, 0.31, 0.43], [3, "مكان شرقي", C.sys, 0.13, 0.26]];
    for (let i = 0; i < 24; i++) line(g, [[x, y], at(t + i, 1)], alpha(C.muted, 0.3), 1);
    for (const [d, , c, a0, a1] of S) { const a = -Math.PI / 2 - (t + d - 12) * 15 * D2R, w = 7.5 * D2R, noon = p > a0 - 0.01 && p < a1 + 0.02; g.beginPath(); g.moveTo(x, y); g.arc(x, y, R, a - w, a + w); g.closePath(); g.fillStyle = alpha(c, noon ? 0.6 : 0.34); g.fill(); line(g, [[x, y], at(t + d, 1)], c, 2.6 * z); disc(g, ...at(t + d, 1), 5.5 * z, c, C.bg, 1.6); if (noon) line(g, [at(t + d, 1.04), [x, sy + 6 * z]], C.accent, 3 * z); }
    disc(g, x, y, 3.4 * z, C.ink);
    // which way it turns
    const r = R * 0.27, e = -0.7; g.beginPath(); g.arc(x, y, r, e + 4.6, e, true); g.strokeStyle = C.ink; g.lineWidth = 2.6 * z; g.stroke(); { const q = [x + r * Math.cos(e), y + r * Math.sin(e)], u = [Math.sin(e), -Math.cos(e)]; arrow(g, q[0] - u[0], q[1] - u[1], q[0] + u[0] * 8 * z, q[1] + u[1] * 8 * z, C.ink, 2.6 * z, 9 * z); }
    if (p < 0.11) { T("نهار", x - R * 0.42, y - R * 0.4, { at: "b", d: 0, c: C.ink }); T("ليل", x - R * 0.42, y + R * 0.5, { at: "b", d: 0, c: C.muted }); }
    for (const [d, n, c] of S) { const q = at(t + d, 1), s = q[0] < x - 4 ? "lbt" : "rbt"; if (p > 0.12) T(n, q[0], q[1], { at: s, d: 11 * z, c, mw: A[2] * 0.3 }); }
    // the clocks on the wall
    const n = 3, cw = up ? B[2] / 3 : B[2], ch = up ? B[3] : B[3] / 3, zr = seg(p, 0.65, 0.69) * (1 - seg(p, 0.8, 0.84));
    S.forEach(([d, nm, c], i) => { const h = t + d, bx = up ? B[0] + i * cw : B[0], by = up ? B[1] : B[1] + i * ch, Z = i === 1, r0 = Math.min(up ? cw * 0.2 : ch * 0.34, up ? ch * 0.27 : ch, 34 * z), X = up ? bx + cw / 2 : bx + cw * 0.24, Y = up ? by + r0 + 5 * z : by + ch / 2; box(g, bx + 4, by + 3, cw - 8, ch - 6, 7, Z ? mix(C.bg, C.accent, 0.1 + 0.16 * zr) : mix(C.bg, C.panel, 0.7), Z ? C.accent : alpha(C.muted, 0.6), Z ? 2 + 1.6 * zr : 1.2);
      disc(g, X, Y, r0, C.bg, c, 2); for (let k = 0; k < 12; k++) { const a = k * 30 * D2R; line(g, [[X + r0 * 0.82 * Math.sin(a), Y - r0 * 0.82 * Math.cos(a)], [X + r0 * 0.94 * Math.sin(a), Y - r0 * 0.94 * Math.cos(a)]], C.muted, 1.2); } const hd = (a, k, w) => line(g, [[X, Y], [X + r0 * k * Math.sin(a), Y - r0 * k * Math.cos(a)]], C.ink, w); hd((h % 12) * 30 * D2R, 0.5, 3 * z); hd((h % 1) * 360 * D2R, 0.76, 2 * z);
      const tx = up ? X : bx + cw * 0.66, ty = up ? Y + r0 + 14 * z : Y - 10 * z; label(g, f4(h) + (Z ? "Z" : ""), tx, ty, { s: cl(18 * z, 15, 24), w: 700, mono: true, c }); const nd = h >= 24 && d > 0; label(g, env.t(nd ? "يوم جديد" : Z ? "زولو" : nm), tx, ty + (up ? 18 : 22) * z, { s: T.fs, w: 600, c: nd ? C.caution : C.ink, mw: up ? cw - 14 : cw * 0.5 }); });
    if (zr > 0.02) fade(g, zr, () => { const w = 30 * z, h = 36 * z, X = up ? W - w - 10 : A[2] - w - 12, Y = up ? 10 : 12; doc(g, X, Y, w, h, C); label(g, "1800Z", X + w / 2, Y + h + 11 * z, { s: T.fs, w: 700, mono: true, c: C.accent }); });
  },
};
