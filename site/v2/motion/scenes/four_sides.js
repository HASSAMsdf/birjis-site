// P190: the real shape of a 172 from above in the middle of its safety margin. Each side of PAVE pushes the margin in from its own corner, a little each; the fourth one, external pressure, also draws a false wide circle (what
// the pilot sees) over the narrow one that is really left. A message to the friends takes the false circle away, then each side gets its remedy and the margin opens again.
import { seg, lerp, alpha, mix, z1, tags, top, line, poly, disc, box, badge, tick, person, arrow, fade, label, at } from "../draw.js";
const T0 = [0.14, 0.27, 0.4, 0.53], T1 = [0.84, 0.88, 0.92, 0.72], ID = ["P", "A", "V", "E"], NM = ["الطيار", "الطائرة", "البيئة", "الضغوط"], HZ = ["نوم قليل", "حمل ثقيل", "ريح جانبية", "صديقان ينتظران"], FX = ["راحة", "حقائب أقل", "انتظار", "رسالة: قد نتأخر"], EN = { "الطيار": "Pilot", "الطائرة": "Aircraft", "البيئة": "enVironment", "الضغوط": "External pressures", "نوم قليل": "Little sleep", "حمل ثقيل": "Heavy load", "ريح جانبية": "Crosswind", "صديقان ينتظران": "Friends waiting", "راحة": "Rest", "حقائب أقل": "Fewer bags", "انتظار": "Waiting", "رسالة: قد نتأخر": "Message: may be late" };
const on = (p, i) => seg(p, T0[i], T0[i] + 0.07), off = (p, i) => seg(p, T1[i], T1[i] + 0.05), push = (p, i) => on(p, i) * (1 - 0.85 * off(p, i));
export default {
  id: "four_sides", kind: "diagram", dur: 20,
  labels: { ...EN, "هامش الأمان": "Safety margin", "ما تراه": "What you see", "ما بقي فعلاً": "What is really left" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), m = env.lang === "en" ? -1 : 1, cx = W / 2, cy = H / 2, R = Math.min(W * 0.36, H * 0.4), len = R * 0.92, S = [[m, -1], [-m, -1], [m, 1], [-m, 1]], veil = seg(p, 0.56, 0.62) * (1 - seg(p, 0.73, 0.78));
    const wide = W / H > 1.35, ax = wide ? Math.min(W * 0.5 - 104 * z, R * 2.1) : W * 0.5 - 40 * z, ay = H * 0.5 - (wide ? 58 : 45) * z, tight = push(p, 0) + push(p, 1) + push(p, 2) + push(p, 3) * 0.7;
    // the margin: a circle that each corner pushes in
    const rad = (a) => { let d = 0.03 * tight; for (let i = 0; i < 4; i++) { const b = Math.atan2(S[i][1], S[i][0]); let u = Math.abs(a - b) % 6.2832; if (u > Math.PI) u = 6.2832 - u; d += push(p, i) * 0.33 * Math.exp(-u * u / 0.32); } return R * (1 - d); }, pts = []; for (let k = 0; k < 90; k++) { const a = k / 90 * 6.2832; pts.push([cx + Math.cos(a) * rad(a), cy + Math.sin(a) * rad(a)]); }
    const c = mix(C.hyd, C.caution, seg(tight, 1.2, 3)); disc(g, cx, cy, R, alpha(C.muted, 0.08), C.line, 1.5); poly(g, pts, alpha(c, 0.24), c, 3);
    if (veil > 0) fade(g, veil, () => { disc(g, cx, cy, R, alpha(C.hyd, 0.13)); g.setLineDash([7, 6]); disc(g, cx, cy, R, null, C.hyd, 2.4); g.setLineDash([]); });
    top(g, cx, cy - len * 0.09, len, 0, C, { prop: true }); T.keep([cx - len * 0.3, cy - len * 0.32, len * 0.6, len * 0.7]);
    // the four corners: the letter, its name, today's hazard and how it pushes
    for (let i = 0; i < 4; i++) {
      const [sx, sy] = S[i], x = cx + sx * ax, y = cy + sy * ay, k = on(p, i), f = off(p, i), hot = k * (1 - f), col = f > 0.5 ? C.hyd : k > 0.3 ? C.caution : C.muted, e = 15 * z, u = 30 * z;
      if (hot > 0.05) { const b = Math.atan2(sy, sx), r1 = rad(b) + 3 * z, L = lerp(5, wide ? 34 : 21, hot) * z; fade(g, hot, () => arrow(g, cx + Math.cos(b) * (r1 + L), cy + Math.sin(b) * (r1 + L), cx + Math.cos(b) * r1, cy + Math.sin(b) * r1, C.caution, 4.5 * z, 10 * z)); }
      const ix = x + sx * 3 * z, iy = y + (sy < 0 ? 2 : -2) * z, bx = wide ? x + sx * 40 * z : ix; badge(g, ID[i], wide ? bx : x + sx * 12 * z, wide ? y : y - 8 * z, e, C, col);
      // today's hazard as a small picture beside the letter
      const qx = wide ? x + sx * 78 * z : x - sx * 24 * z, qy = wide ? y : y - 8 * z; fade(g, 0.25 + 0.75 * k, () => {
        if (i === 0) { person(g, qx, qy + u * 0.62, u * 1.2, C); if (f < 0.5) { disc(g, qx + 11 * z, qy - 11 * z, 6 * z, C.caution); disc(g, qx + 14 * z, qy - 13 * z, 5.4 * z, C.bg); } }
        if (i === 1) for (const [a, b, w] of [[-9, 6, 17], [9, 6, 17], [-1, -8, 19]]) if (!(f > 0.5 && b < 0)) { box(g, qx + (a - w / 2) * z, qy + (b - 6) * z, w * z, 12 * z, 3, mix(C.panel, C.struct, 0.6), C.ink, 1.3); line(g, [[qx + (a - 3) * z, qy + (b - 6) * z], [qx + (a - 3) * z, qy + (b - 9) * z], [qx + (a + 3) * z, qy + (b - 9) * z], [qx + (a + 3) * z, qy + (b - 6) * z]], C.ink, 1.3); }
        if (i === 2) { line(g, [[qx - 12 * z, qy + 14 * z], [qx - 12 * z, qy - 12 * z]], C.muted, 2.4 * z); at(qx - 12 * z, qy - 9 * z, lerp(0.05, 1.2, f) + 0.05 * Math.sin(p * 160), () => { for (let j = 0; j < 4; j++) poly(g, [[j * 7 * z, -(5 - j * 0.7) * z], [(j + 1) * 7 * z, -(4.3 - j * 0.7) * z], [(j + 1) * 7 * z, (4.3 - j * 0.7) * z], [j * 7 * z, (5 - j * 0.7) * z]], j % 2 ? C.ink : C.caution); }, g); }
        if (i === 3) for (const s of [-1, 1]) person(g, qx + s * 8 * z, qy + u * 0.62, u * (s < 0 ? 1.15 : 1.05), C, { face: -s, reach: f > 0.5 ? null : [qx + s * 17 * z, qy - (13 + 2 * Math.sin(p * 150 + s)) * z] });
      });
      if (f > 0.5) tick(g, (wide ? bx : x + sx * 12 * z) + sx * 11 * z, (wide ? y : y - 8 * z) - 11 * z, 6.5 * z, C);
      const tx = cx + sx * (W / 2 - (wide ? 16 : 11)), t = f > 0.5 ? FX[i] : k > 0.4 ? HZ[i] : NM[i]; label(g, env.t(t), tx, y + (wide ? 30 : 20) * z, { s: T.fs, w: 700, c: k > 0.4 || f > 0.5 ? col : C.ink, a: sx > 0 ? "right" : "left", bg: alpha(C.bg, 0.85), mw: wide ? W * 0.3 : W * 0.36 });
    }
    if (p < 0.12 || p > 0.955) label(g, env.t("هامش الأمان"), cx, cy + R * 0.76, { s: T.fs, w: 700, c: C.hyd, bg: alpha(C.bg, 0.85) });
    if (veil > 0.5) { label(g, env.t("ما تراه"), cx, cy - R * 0.99, { s: T.fs, w: 700, c: C.hyd, bg: alpha(C.bg, 0.9) }); label(g, env.t("ما بقي فعلاً"), cx, cy + R * 0.68, { s: T.fs, w: 700, c: C.caution, bg: alpha(C.bg, 0.9) }); }
  },
};
