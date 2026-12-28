// P291: the error grows where the eye is not. Four instruments and what the aircraft does outside, for three pilots and then a good one: the gaze stuck on the altitude while the heading runs off; the ball that is never
// visited while the climb pulls the nose to the left; the tidy horizon trusted alone while the height slips away; and the gaze that takes one answer and leaves. The pilot does not see the red wedge: the reader does.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, head, line, arrow, disc, box, dial, horizon, compass, D2R, poly, at, top, side, sky, tick, wind } from "../draw.js";
// the four parts, and in each the looks: [time inside the part, instrument]; instruments: 0 ball, 1 heading, 2 attitude, 3 altitude
const S = [[0, "التثبيت", 1], [0.29, "الإهمال", 0], [0.54, "التركيز الزائد", 3], [0.78, "مسح سليم", -1], [1]];
const G = [[[0, 2], [0.12, 1], [0.2, 2], [0.3, 3]], [[0, 2], [0.2, 3], [0.3, 2], [0.45, 1], [0.56, 2], [0.7, 3], [0.8, 2]], [[0, 2], [0.25, 1], [0.33, 2], [0.55, 0], [0.63, 2], [0.85, 1], [0.92, 2]], [[0, 2], [0.12, 3], [0.24, 2], [0.36, 1], [0.48, 2], [0.6, 0], [0.72, 2], [0.84, 3], [0.89, 2]]];
const NM = ["الكرة", "الاتجاه", "الموقف", "الارتفاع"];
export default {
  id: "unseen_drift", kind: "cockpit", dur: 26,
  labels: { "التثبيت": "Fixation", "الإهمال": "Omission", "التركيز الزائد": "Emphasis", "مسح سليم": "A good scan", "الكرة": "Ball", "الاتجاه": "Heading", "الموقف": "Attitude", "الارتفاع": "Altitude", "المسار المطلوب": "Wanted track", "الارتفاع المطلوب": "Wanted altitude", "حركة الهواء": "Airflow" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, z = z1(W, H), T = tags(g, W, H, C, env), y0 = 30 * Math.min(z, 1.2); let n = 0; while (n < 3 && p >= S[n + 1][0]) n++;
    const u = segLin(p, S[n][0], S[n + 1][0]), e = n > 2 ? 0 : seg(u, [0.32, 0.2, 0.2][n], 0.92), bad = mix(C.caution, C.power, e), miss = S[n][2], sway = Math.sin(p * 60);
    let k = 0; while (k < G[n].length - 1 && u >= G[n][k + 1][0]) k++; const look = G[n][k][1], from = k ? G[n][k - 1][1] : look, mv = seg(u, G[n][k][0], G[n][k][0] + 0.035);
    // ---- the instruments
    const I = wide ? [0, y0, W * 0.46, H - y0] : [0, H * 0.66, W, H * 0.34], O = wide ? [W * 0.47, y0, W * 0.53 - 8, H - y0 - 8] : [6, y0, W - 12, H * 0.66 - y0 - 6], cw = I[2] / (wide ? 2 : 4), rh = wide ? I[3] / 2 : I[3], r = Math.min(cw * 0.39, rh / 2 - 17), P = (i) => (wide ? [cw * ([0, 1, 0, 1][i] + 0.5), I[1] + rh * [1, 1, 0, 0][i] + r + 8] : [cw * (i + 0.5), I[1] + r + 12]);
    const hdg = [4 * seg(u, 0, 0.2) + 34 * e, 0, 0, 0][n], ball = n === 1 ? e : 0.04 * sway, alt = n === 2 ? -e : n ? 0.02 * sway : -0.13, pit = n === 1 ? 8 : 2, bank = n ? 0.5 * sway : 7 * seg(u, 0.28, 0.42);
    for (let i = 0; i < 4; i++) {
      const [x, y] = P(i), c = [ball, hdg / 38, 0, alt][i], w = i === miss && e > 0.02;
      if (i === 2) horizon(g, x - r, y - r, 2 * r, 2 * r, pit, bank, C, { r }); else if (i === 1) compass(g, x, y, r, hdg, C, { bug: 0 });
      else if (i === 3) dial(g, x, y, r, 0.5 + 0.2 * alt, C, { a0: 90, a1: 450, c: C.ink, ticks: 10 });
      else { disc(g, x, y, r, mix(C.panel, C.bg, 0.5), C.muted, 2); at(x, y - r * 0.2, bank * D2R, () => { line(g, [[-r * 0.6, 0], [r * 0.6, 0]], C.ink, 3); disc(g, 0, 0, r * 0.1, C.ink); }, g); box(g, x - r * 0.62, y + r * 0.26, r * 1.24, r * 0.34, r * 0.17, C.bg, C.muted, 1.3); for (const s of [-1, 1]) line(g, [[x + s * r * 0.17, y + r * 0.26], [x + s * r * 0.17, y + r * 0.6]], C.muted, 1.4); disc(g, x + ball * r * 0.44, y + r * 0.43, r * 0.13, w ? bad : C.ink); }
      disc(g, x, y, r + 1, alpha(C.bg, 0.66 * (i === look ? 1 - mv : i === from ? mv : 1)));
      // the error itself, over the veil: what it should read, and how far it has gone
      if (w && i) { const a = -90, b = a + (i === 1 ? -hdg : 72 * alt); g.beginPath(); g.moveTo(x, y); g.arc(x, y, r * 0.9, Math.min(a, b) * D2R, Math.max(a, b) * D2R); g.closePath(); g.fillStyle = alpha(bad, 0.55); g.fill(); } if (w) { if (!i) disc(g, x + ball * r * 0.44, y + r * 0.43, r * 0.13, bad); disc(g, x, y, r + 3, null, bad, 2.4); }
      if (i === look || (w && e > 0.3)) T(NM[i], x, y + r + 4, { at: "b", d: 2, c: i === look ? C.accent : bad });
    }
    const a = P(from), b = P(look), gx = lerp(a[0], b[0], mv), gy = lerp(a[1], b[1], mv); if (n > 2) for (const [t, i] of G[3]) if (u > t + 0.035 && i !== look) disc(g, ...P(i), r + 4, null, C.hyd, 2.6); disc(g, gx, gy, r + 5, null, C.accent, 3.4 * z);
    // ---- outside: what the aircraft does
    const [ox, oy, ow, oh] = O, cx = ox + ow / 2, cy = oy + oh * (n === 2 ? 0.34 : 0.6); g.save(); g.beginPath(); g.roundRect(ox, oy, ow, oh, 8); g.clip();
    if (n === 2) {
      const L = Math.min(ow * 0.42, oh * 1.1), drop = e * oh * 0.36, Y = (v) => cy + oh * 0.36 * seg(v, 0.2, 0.92); sky(g, ox, oy, ow, oh, C); wind(g, [ox, oy, ow, oh], 0, -p * 5200, alpha(C.ink, 0.16)); line(g, [[ox, cy], [ox + ow, cy]], C.ink, 2, { dash: [8, 6] }); T("الارتفاع المطلوب", ox + ow * (wide ? 0.2 : 0.24), cy, { at: "t", d: 6, c: C.ink });
      line(g, Array.from({ length: 30 }, (_, i) => [lerp(ox, cx, i / 29), Y(u * lerp(0.35, 1, i / 29))]), alpha(C.accent, 0.7), 2.6); side(g, cx, cy + drop, L, 1.5, C, { flip: true, prop: true }); if (drop > 8) arrow(g, cx + L * 0.62, cy, cx + L * 0.62, cy + drop, bad, 3.4 * z, 9 * z);
    } else {
      const L = Math.min(oh * 0.5, ow * 0.3), v = oh * 0.9, yaw = n === 1 ? -13 * e : hdg; g.fillStyle = mix(C.bg, C.hyd, 0.14); g.fillRect(ox, oy, ow, oh);
      for (let i = 0; i < 9; i++) { const q = ((i * 0.37 + p * 9) % 1.2) - 0.1; g.fillStyle = alpha(i % 2 ? C.hyd : C.muted, 0.13); g.fillRect(ox + ow * ((i * 0.29) % 0.95), oy + oh * q, ow * 0.13, oh * 0.12); }
      // the way flown: the heading added up; the aircraft stays in the picture and the wanted track slides away
      const H0 = (t) => (n ? 0 : 4 * seg(t, 0, 0.2) + 34 * seg(t, 0.32, 0.92)), X = []; let x = 0, y = 0; for (let i = 0; i < 40; i++) { X.push([x, y]); const h = H0(u * (1 - i / 40)) * D2R, d = u * v * 1.5 / 40; x -= Math.sin(h) * d; y += Math.cos(h) * d; } const dx = x * 0.8, sh = n ? 0 : -dx * 0.5, ax = cx + sh; line(g, [[ax + dx, oy], [ax + dx, oy + oh]], C.ink, 2, { dash: [8, 6] });
      if (n === 1) wind(g, [ax - L * 0.9, oy, L * 1.8, oh], Math.PI / 2, p * 5200, alpha(C.sys, 0.85), { n: 22, len: 24, w: 2.2 }); line(g, X.map(([i, j]) => [ax + i * (n ? 1 : 0.8), cy + j]), alpha(C.accent, 0.8), 2.8);
      if (e > 0.03) { const R = L * 0.95, A = -90, B = -90 + yaw; g.beginPath(); g.moveTo(ax, cy); g.arc(ax, cy, R, Math.min(A, B) * D2R, Math.max(A, B) * D2R); g.closePath(); g.fillStyle = alpha(bad, 0.5); g.fill(); line(g, [[ax, cy], [ax, cy - R]], alpha(C.ink, 0.8), 1.6); }
      top(g, ax, cy, L, yaw, C); if (n === 1) T("حركة الهواء", ax + L * 0.9, oy + oh * 0.2, { at: "r", d: 6, c: C.sys }); else T("المسار المطلوب", ax + dx, oy + oh * (n ? 0.93 : 0.86), { at: "lr", d: 8, c: C.ink });
      if (n === 3 && u > 0.7) tick(g, ax + L * 0.8, cy - L * 0.5, 12 * z, C);
    }
    g.restore(); head(g, env.t(S[n][1]), W, C, { y: 15 * Math.min(z, 1.2), s: T.fs + 2, c: n > 2 ? C.hyd : C.ink });
  },
};
