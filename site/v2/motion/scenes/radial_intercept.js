// P239: onto a radial and along it. First from above, the station at the top: three intercept angles from the same place (the same as the angle off the course: it leads to the station itself; twice as large: as much is left as was
// flown; a right angle: the shortest, with nothing gained), then the double one flown, the turn begun early. Then close to the line with a wind from the right: drift, a first correction, half of it, a quarter that holds. Angles are drawn large.
import { cl, seg, lerp, alpha, mix, z1, tags, top, line, arrow, disc, box, poly, label, fade, compass, wind, D2R } from "../draw.js";
const OFF = 30, TH = 60, RT = 0.13, sn = (a) => Math.sin(a * D2R), cs = (a) => Math.cos(a * D2R), A0 = [sn(OFF), -cs(OFF)], M = [0, A0[1] + sn(OFF) / Math.tan(TH * D2R)], CUT = RT * Math.tan(TH / 2 * D2R), LEG = sn(OFF) / sn(TH) - CUT;
// place and heading after the way s (station = 0,0, up = the course)
const fly = (s) => { if (s < LEG) return [A0[0] - sn(TH) * s, A0[1] + cs(TH) * s, -TH]; const a = Math.min(TH, (s - LEG) / RT / D2R), h = -TH + a, c = [RT, M[1] + CUT]; return [c[0] - RT * cs(h), c[1] + RT * sn(h) + Math.max(0, s - LEG - RT * TH * D2R), h]; };
const HOLD = 8, HD = (u) => 32 * seg(u, 0.2, 0.235) - 16 * seg(u, 0.262, 0.297) - 16 * seg(u, 0.47, 0.505) + HOLD * seg(u, 0.632, 0.667), OUT = (u) => { let e = 0; for (let i = 0; i < 100; i++) e += (sn(HD((i + 0.5) / 100 * u)) - sn(HOLD)) * u / 100; return e * 36; };
export default {
  id: "radial_intercept", kind: "flight", dur: 32,
  labels: { "زاوية مثلها": "The same angle", "ضعف الزاوية": "Twice the angle", "زاوية قائمة": "A right angle", "تصحيح أول": "First correction", "نصفه": "Half of it", "ربعه": "A quarter", "الريح": "Wind", "بداية الانعطاف": "Start of the turn", "الشعاع": "Radial" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), CR = C.sys, mw = W * 0.58, two = p > 0.505, a1 = 1 - seg(p, 0.485, 0.505), a2 = seg(p, 0.505, 0.525), D = Math.min(H * 0.82, mw * 1.14), S = [mw * 0.29, H * 0.12], X = (q) => [S[0] + q[0] * D, S[1] - q[1] * D], u = cl((p - 0.52) / 0.47, 0, 1), ROW = [C.accent, C.hyd, C.ctrl];
    g.save(); g.beginPath(); g.rect(0, 0, mw, H); g.clip(); g.fillStyle = mix(C.bg, C.hyd, 0.09); g.fillRect(0, 0, mw, H); let hdg, dev;
    if (!two) fade(g, a1, () => {
      const s = lerp(0, LEG + RT * TH * D2R + 0.16, cl((p - 0.215) / 0.27, 0, 1)), [x, y, h] = fly(s); hdg = h; dev = -cl(Math.atan2(x, -y) / D2R / 10, -1, 1);
      poly(g, [S, X([-sn(10) * 2, -2]), X([sn(10) * 2, -2])], alpha(CR, 0.1)); line(g, [S, X([0, -2])], CR, 2.6); arrow(g, ...X([0, -0.99]), ...X([0, -0.9]), CR, 3.2, 13); line(g, [S, X(A0)], alpha(C.ink, 0.35), 1.4, { dash: [3, 5] });
      // the three ways from the same place
      [[[0, 0], 0.03], [M, 0.07], [[0, A0[1]], 0.11]].forEach(([e, t], i) => { const k = seg(p, t, t + 0.04), on = p < 0.2 ? 1 : i === 1 ? 0.9 : 0.28; fade(g, on, () => { const a = X(A0), b = X(e); line(g, [a, [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]], ROW[i], i === 1 ? 3 : 2.6, { dash: [7, 5] }); if (k > 0.98) disc(g, ...b, 5 * z, ROW[i], C.bg, 1.6); }); });
      const ar = (c, r, a, b, col) => { g.beginPath(); g.moveTo(...c); g.arc(...c, r, (a - 90) * D2R, (b - 90) * D2R); g.closePath(); g.fillStyle = alpha(col, 0.4); g.fill(); }; ar(S, 0.2 * D, 180 - OFF, 180, C.accent); if (p > 0.1) ar(X(M), 0.13 * D, -TH, 0, C.hyd);
      const hx = []; for (let k = 0; k < 6; k++) hx.push([S[0] + cs(k * 60) * 9 * z, S[1] + sn(k * 60) * 9 * z]); poly(g, hx, C.bg, C.ink, 2.2); disc(g, ...S, 2.4 * z, C.ink);
      if (s > LEG * 0.6) { const q = X(fly(LEG)); disc(g, ...q, 5 * z, null, C.accent, 2.4); if (p > 0.36) label(g, env.t("بداية الانعطاف"), q[0] + 16 * z, q[1] - 14 * z, { s: T.fs, w: 600, c: C.accent, bg: alpha(C.bg, 0.8), a: "left", mw: mw - q[0] - 20 * z }); }
      if (s > 0) { const t = []; for (let i = 0; i <= 40; i++) t.push(X(fly(s * i / 40))); line(g, t, C.ink, 2.2); } top(g, ...X([x, y]), 44 * z, h, C); });
    else fade(g, a2, () => {
      const cx = mw * 0.5, py = H * 0.52, vy = H * 1.7, ex = (v) => cx + OUT(v) * mw * 0.23; wind(g, [mw * 0.05, 0, mw * 0.9, H], Math.PI, p * 14, alpha(CR, 0.35), { n: 12, len: 16 }); line(g, [[cx, 0], [cx, H]], CR, 2.8); arrow(g, cx, 44 * z, cx, 18 * z, CR, 3.2, 14);
      for (let i = 0; i < 9; i++) { const y = ((i / 9 + (u * vy) / H) % 1) * H; line(g, [[cx - 5, y], [cx + 5, y]], CR, 1.8); }
      hdg = HD(u); dev = cl(-OUT(u) * 0.5, -1, 1); const t = []; for (let i = 0; i <= 50; i++) { const v = Math.max(0, u - i / 50 * 0.3); t.push([ex(v), py + (u - v) * vy]); } line(g, t, alpha(C.ink, 0.8), 2.2); top(g, ex(u), py, 62 * z, hdg, C); arrow(g, mw * 0.95, H * 0.13, mw * 0.74, H * 0.13, C.ink, 3.4, 12); label(g, env.t("الريح"), mw * 0.85, H * 0.13 - 15 * z, { s: T.fs, w: 700, c: C.ink, mw: mw * 0.28 }); });
    g.restore(); line(g, [[mw, 0], [mw, H]], C.muted, 1.5);
    // ---- the instrument on the glass panel, fed with the same place and heading
    const ix = (mw + W) / 2, r = Math.min((W - mw) * 0.4, H * 0.18), iy = r + 16 * z; compass(g, ix, iy, r, hdg, C, { crs: 0, dev, to: 1, names: { N: " ", S: " " } });
    // ---- which of the three is being tried
    const rh = H * 0.145, y0 = iy + r + 22 * z, now = two ? (u < 0.2 ? -1 : u < 0.262 ? 0 : u < 0.47 ? 1 : u < 0.632 ? -1 : 2) : p < 0.21 ? -1 : 1, rows = two ? ["تصحيح أول", "نصفه", "ربعه"] : ["زاوية مثلها", "ضعف الزاوية", "زاوية قائمة"], ang = two ? [32, 16, 8] : [-30, -60, -90];
    rows.forEach((t, i) => { const y = y0 + i * (rh + 5 * z), sh = two ? [0.2, 0.262, 0.632][i] <= u : p > 0.03 + i * 0.04; fade(g, sh ? 1 : 0.22, () => { const c = two ? C.accent : ROW[i], x = mw + 9 * z, w = W - mw - 18 * z, cx = x + (two ? 24 : 35) * z, by = y + rh - 7 * z, l = rh - 14 * z, a = ang[i]; box(g, x, y, w, rh, 6, i === now ? alpha(c, 0.2) : C.panel, i === now ? c : C.line, i === now ? 2.4 : 1.2); line(g, [[cx, by], [cx, by - l]], CR, 2.4); g.beginPath(); g.moveTo(cx, by); g.arc(cx, by, l * 0.6, (Math.min(a, 0) - 90) * D2R, (Math.max(a, 0) - 90) * D2R); g.closePath(); g.fillStyle = alpha(c, 0.45); g.fill(); arrow(g, cx, by, cx + sn(a) * l * (a < -80 ? 0.5 : 0.95), by - cs(a) * l * 0.95, c, 2.8, 8); label(g, env.t(t), x + w * 0.65, y + rh / 2, { s: T.fs, w: 700, c: i === now ? c : C.ink, mw: w * 0.6 }); }); });
  },
};
