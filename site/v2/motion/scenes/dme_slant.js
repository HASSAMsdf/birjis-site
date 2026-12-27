// P241: DME asks and the station answers; the clock is a distance. Above, the airplane and the station from the side, below the same ground with the two distances drawn over it: along the ground (falls to nothing at the station) and
// along the slant line (falls only to the height). The first two questions show the clock: a shorter way, a shorter time. Then the triangle, then over the station and on. The pulses are shown very slowly; the heights are drawn large.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, side, line, arrow, disc, box, poly, label, fade, sky, land, D2R, PI2 } from "../draw.js";
const FAR = 0.58, MID = 0.36, XS = 0.7, HG = 0.21, PLACE = (p) => -FAR + (FAR - MID) * seg(p, 0.18, 0.27) + MID * seg(p, 0.53, 0.76) + 0.2 * seg(p, 0.87, 0.97);
export default {
  id: "dme_slant", kind: "flight", dur: 30,
  labels: { "السؤال": "Question", "الجواب": "Answer", "المسافة المائلة": "Slant range", "على الأرض": "Over the ground", "الارتفاع": "Height", "زمن أطول": "Longer time", "زمن أقصر": "Shorter time", "قراءة DME": "DME reading" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), SL = C.accent, GR = C.hyd, HT = C.ctrl, gy = H * 0.52, h = H * HG, X = (d) => W * (XS + d), sx = X(0), d = PLACE(p), ax = X(d), ay = gy - h, st = [sx, gy - 15 * z], len = 60 * z, slant = (v) => Math.hypot(v * W, h);
    sky(g, 0, 0, W, gy, C, { top: 0.08, low: 0.22 }); land(g, 0, gy, W, 20 * z, C); g.fillStyle = C.panel; g.fillRect(0, gy + 20 * z, W, H);
    // the station: a hut with its antenna
    box(g, sx - 10 * z, gy - 9 * z, 20 * z, 9 * z, 1, mix(C.panel, C.struct, 0.6), C.ink, 1.3); poly(g, [[sx - 5 * z, gy - 9 * z], [sx + 5 * z, gy - 9 * z], [sx + 2 * z, gy - 17 * z], [sx - 2 * z, gy - 17 * z]], C.ink);
    // the question, the answer, the time between: same speed of the pulses for both
    const S0 = slant(-FAR), ask = [[0.03, -FAR], [0.272, -MID]], rate = 0.12 / (2 * S0); ask.forEach(([t, v], i) => {
      const L = slant(v), dt = 2 * L * rate, u = (p - t) / dt, cx = (24 + i * 58) * z, cy = 27 * z, r = 16 * z, a = cl(u, 0, 1) * (L / S0) * 0.86; if (u < 0 || p > 0.52) return;
      disc(g, cx, cy, r, C.bg, u < 1 ? C.ink : SL, 2); g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r * 0.86, -Math.PI / 2, -Math.PI / 2 + a * PI2); g.closePath(); g.fillStyle = alpha(SL, 0.6); g.fill(); const e = a * PI2 - Math.PI / 2; line(g, [[cx, cy], [cx + Math.cos(e) * r * 0.8, cy + Math.sin(e) * r * 0.8]], C.ink, 2.2); T.keep([cx - r, cy - r, 2 * r, 2 * r]); if (u >= 1 && (i || p < 0.272)) label(g, env.t(i ? "زمن أقصر" : "زمن أطول"), cx + r + 8 * z, cy, { s: T.fs, w: 700, c: SL, a: "left", mw: W * 0.3 });
      const from = [ax, ay + 8 * z]; if (u < 1 || (i ? p < 0.37 : p < 0.18)) line(g, [from, st], alpha(C.ink, 0.35), 1.5, { dash: [3, 6] }); if (u >= 1) return; const back = u > 0.5, q = back ? 2 - 2 * u : 2 * u, c = back ? C.sys : SL; const ux = (st[0] - from[0]) / L, uy = (st[1] - from[1]) / L; for (const k of [0, 9]) { const m = L * q + (back ? k : -k) * z; if (m < 0 || m > L) continue; const x = from[0] + ux * m, y = from[1] + uy * m; line(g, [[x - uy * 7 * z, y + ux * 7 * z], [x + uy * 7 * z, y - ux * 7 * z]], c, 3.6); }
      T(back ? "الجواب" : "السؤال", from[0] + ux * L * q, from[1] + uy * L * q, { at: "tb", d: 14 * z, c }); });
    // the triangle
    const tri = seg(p, 0.36, 0.41); fade(g, tri, () => { const over = Math.abs(d) < 0.012; if (!over) poly(g, [[ax, ay], [sx, gy], [ax, gy]], alpha(SL, 0.1)); line(g, [[ax, ay], [ax, gy]], HT, 3, { dash: over ? null : [6, 5] }); line(g, [[ax, gy + 5 * z], [sx, gy + 5 * z]], GR, 5); line(g, [[ax + (over ? 4 : 0), ay], [sx + (over ? 4 : 0), gy - (over ? 0 : 12 * z)]], SL, 3.4); });
    side(g, ax, ay, len, 0, C, { flip: true, gear: true }); T.keep([ax - len * 0.6, ay - len * 0.25, len * 1.25, len * 0.45]);
    if (p > 0.41 && p < 0.55) { T("المسافة المائلة", (ax + sx) / 2, (ay + gy) / 2, { at: "t", d: 14 * z, c: SL }); T("الارتفاع", ax, (ay + gy) / 2, { at: "l", d: 8 * z, c: HT }); }
    // ---- the two distances over the same ground
    const y0 = H - 15 * z, k = (y0 - gy - 42 * z) / S0, Y = (v) => y0 - v * k, n = 80, pts = (f) => { const o = []; for (let i = 0; i <= n; i++) { const v = lerp(-FAR, d, i / n); o.push([X(v), Y(f(v))]); } return o; };
    line(g, [[X(-FAR), y0], [X(0.26), y0]], C.muted, 1.5); line(g, [[X(-FAR), Y(h)], [X(0.26), Y(h)]], alpha(HT, 0.9), 1.6, { dash: [6, 5] }); line(g, [[sx, gy + 20 * z], [sx, y0]], alpha(C.ink, 0.3), 1.2, { dash: [3, 5] }); line(g, pts((v) => Math.abs(v) * W), GR, 3); line(g, pts(slant), SL, 3.4);
    line(g, [[ax, gy + 10 * z], [ax, y0]], alpha(C.ink, 0.55), 1.2); disc(g, ax, Y(Math.abs(d) * W), 5 * z, GR, C.bg, 1.5); disc(g, ax, Y(slant(d)), 5 * z, SL, C.bg, 1.5);
    if (p > 0.24) { label(g, env.t("قراءة DME"), X(-0.27), Y(slant(-0.27)) - 15 * z, { s: T.fs, w: 700, c: SL, a: "left", mw: W * 0.3 }); label(g, env.t("على الأرض"), X(-0.5), Y(0.5 * W) + 25 * z, { s: T.fs, w: 700, c: GR, a: "center", mw: W * 0.28 }); } if (p > 0.41) label(g, env.t("الارتفاع"), X(-FAR) + 4 * z, Y(h) + 13 * z, { s: T.fs, w: 700, c: HT, a: "left", mw: W * 0.24 });
    const top = seg(p, 0.77, 0.8) * (1 - seg(p, 0.86, 0.88)); fade(g, top, () => { disc(g, sx, Y(h), 11 * z, null, SL, 2.6); disc(g, sx, y0, 11 * z, null, GR, 2.6); });
  },
};
