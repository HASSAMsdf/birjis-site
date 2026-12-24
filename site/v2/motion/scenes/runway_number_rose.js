// P154: a runway number read off the compass rose. The line of the nose meets the rose at 15, and that number goes down onto the end it enters from; from the other side the same asphalt is 33, half a turn away.
// Then the whole picture turns heading-up, as on the HSI: 15 above 15 is right, 9 above a pavement 9 when 15 was assigned is the wrong runway. PHAK 14-5, 14-32; AIM 2-3-3. Not to scale.
import { cl, seg, lerp, alpha, mix, z1, tags, top, line, poly, disc, label, at, arrow, fade, tick, cross, D2R } from "../draw.js";
const WH = "#FFFFFF", AS = "#3C4248", NM = ["N", "3", "6", "E", "12", "15", "S", "21", "24", "W", "30", "33"];
export default {
  id: "runway_number_rose", kind: "diagram", dur: 26, facts: [],
  labels: { "شمال مغناطيسي": "Magnetic north", "مدرجك: 15": "Your runway: 15", "نصف دورة": "Half a turn" },
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), cx = W / 2, cy = H / 2 + 13 * z, R = Math.min(W * 0.5, H * 0.5 - 13 * z) - 10 * z, rl = R * 1.34, rw = 42 * z, D = 150;
    const up = seg(p, 0.68, 0.77), hd = lerp(0, D, up) - 60 * seg(p, 0.84, 0.9), bad = seg(p, 0.84, 0.88), wr = seg(p, 0.9, 0.93), Q = (d, r) => { const a = (d - hd - 90) * D2R; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
    disc(g, cx, cy, R, mix(C.bg, C.hyd, 0.22), C.muted, 2);
    // the asphalt, along 15-33 (and the crossing one, 9-27), with the numbers once they have come down
    const strip = (d, a, b, ka, kb) => at(cx, cy, (d - hd) * D2R, () => { g.fillStyle = AS; g.fillRect(-rw / 2, -rl / 2, rw, rl); g.fillStyle = WH; for (const s of [-1, 1]) { g.fillRect(s * (rw / 2 - 2) - 0.9, -rl / 2, 1.8, rl); for (let i = 0; i < 6; i++) g.fillRect(-rw * 0.38 + i * rw * 0.135, s * (rl / 2 - 11 * z) - 6 * z, rw * 0.075, 12 * z); } for (let y = -rl * 0.24; y < rl * 0.24; y += rl * 0.08) g.fillRect(-1, y, 2, rl * 0.045);
      if (ka) fade(g, ka, () => label(g, a, 0, rl / 2 - 29 * z, { s: 21 * z, w: 700, mono: true, c: WH })); if (kb) fade(g, kb, () => at(0, -rl / 2 + 29 * z, Math.PI, () => label(g, b, 0, 0, { s: 21 * z, w: 700, mono: true, c: WH }), g)); }, g);
    const n1 = seg(p, 0.19, 0.27), n2 = seg(p, 0.42, 0.5); if (bad > 0.01) fade(g, bad, () => strip(90, "9", "27", 1, 1)); strip(D, "15", "33", n1 >= 1 ? 1 : 0, n2 >= 1 ? 1 : 0);
    // the rose: every ten, a name every thirty, as on the HSI (no last nought)
    for (let d = 0; d < 360; d += 10) line(g, [Q(d, R - (d % 30 ? 6 : 11) * z), Q(d, R)], C.ink, d % 30 ? 1.1 : 2); const lit = { 5: Math.max(seg(p, 0.15, 0.18) * (1 - seg(p, 0.33, 0.36)), seg(p, 0.56, 0.6) * (1 - bad)), 11: seg(p, 0.38, 0.41) * (1 - seg(p, 0.68, 0.72)), 3: wr };
    NM.forEach((t, i) => { const q = Q(i * 30, R - 23 * z), k = lit[i] || 0; if (k > 0.02) disc(g, ...q, 13 * z, alpha(i === 3 ? C.power : C.accent, 0.35 * k), alpha(i === 3 ? C.power : C.accent, k), 1.6); label(g, t, ...q, { s: (i % 3 ? 14 : 15) * z, w: 700, mono: true, c: i % 3 ? C.ink : C.sys }); });
    // the way across: on 15, then back on 33; the line of the nose out to the rose, and the number coming down
    const go = (d, a, b) => { const v = seg(p, a, b); return Q(d + 180, lerp(R * 0.8, R * 0.18, v)); }, second = p >= 0.33, h = up > 0 ? D - 60 * seg(p, 0.84, 0.9) : second ? 330 : D, A = up > 0 ? [cx, cy] : second ? go(330, 0.32, 0.42) : go(D, 0, 0.14), show = up > 0 ? seg(up, 0.3, 0.8) : p < 0.31 ? 1 : p < 0.33 ? 0 : 1 - seg(p, 0.54, 0.57);
    const ray = up > 0 ? 0 : second ? seg(p, 0.37, 0.41) * show : seg(p, 0.13, 0.17) * (1 - seg(p, 0.29, 0.31)); if (ray > 0) { const e = Q(h, R - 38 * z); line(g, [A, [lerp(A[0], e[0], ray), lerp(A[1], e[1], ray)]], C.accent, 2.4, { dash: [7, 5] }); }
    const down = (i, d, v) => { if (v <= 0 || v >= 1) return; const a = Q(i * 30, R - 23 * z), b = Q(d + 180, rl / 2 - 29 * z), q = [lerp(a[0], b[0], v), lerp(a[1], b[1], v)]; at(...q, d * D2R * v, () => label(g, NM[i], 0, 0, { s: 21 * z, w: 700, mono: true, c: C.accent }), g); }; down(5, 150, n1); down(11, 330, n2);
    if (show > 0.01) fade(g, show, () => top(g, A[0], A[1], 50 * z, h - hd, C, { fill: "#E9EDF0", edge: "#59626B", prop: true }));
    // half a turn between the two
    const half = seg(p, 0.55, 0.64) * (1 - up); if (half > 0.01) { g.beginPath(); g.arc(cx, cy, R * 0.6, (D - 90) * D2R, (D - 90 + 180 * half) * D2R); g.strokeStyle = C.accent; g.lineWidth = 4 * z; g.stroke(); const e = Q(D + 180 * half, R * 0.6), e0 = Q(D + 180 * half - 5, R * 0.6); arrow(g, ...e0, ...e, C.accent, 4 * z, 13 * z); label(g, env.t("نصف دورة"), ...Q(240, R * 0.42), { s: 14 * z, w: 700, c: C.ink, bg: alpha(C.bg, 0.8) }); }
    // names and the verdict along the top
    const s = 15 * Math.min(z, 1.15), y = 13 * z; if (up > 0.5) { poly(g, [[cx - 8 * z, cy - R - 9 * z], [cx + 8 * z, cy - R - 9 * z], [cx, cy - R + 5 * z]], C.ink); label(g, env.t("مدرجك: 15"), W * 0.02 + 4, y, { s, w: 700, c: C.ink, a: "left", bg: alpha(C.bg, 0.8) }); const X = W - 20 * z, Y = 20 * z, r = 13 * z; if (wr > 0.3) cross(g, X, Y, r, C); else if (bad < 0.05 && p > 0.785) tick(g, X, Y, r, C); }
    else if (half > 0.5) label(g, "15 + 18 = 33", cx, y - 2, { s: s * 1.05, w: 700, mono: true, c: C.accent }); else if (p < 0.55) T("شمال مغناطيسي", cx, y, { at: "c", d: 0, c: C.sys });
  },
};
