// P029: the magnetic compass against the heading on the display, in the Northern Hemisphere (PHAK ch. 8: northerly and southerly turning errors, acceleration error). One right-hand circle seen from above:
// turning through north the compass lags, through south it leads; then on a westerly heading more speed shows a false turn toward north, less speed one toward south. The size of the errors is only drawn.
import { cl, seg, segLin, lerp, alpha, mix, split, z1, tags, top, arrow, line, disc, label, poly, tick, screen, PI2, D2R } from "../draw.js";
const E = 30, hd = (p) => 270 + 90 * segLin(p, 0.13, 0.33) + 180 * segLin(p, 0.37, 0.55) + 90 * segLin(p, 0.58, 0.67);   // the nose, through N, E, S and back to W
const on = (p) => seg(p, 0.12, 0.17) - seg(p, 0.64, 0.68), acc = (p) => seg(p, 0.7, 0.75) - seg(p, 0.8, 0.84) - seg(p, 0.85, 0.89) + seg(p, 0.93, 0.96);
const err = (p) => -E * Math.cos(hd(p) * D2R) * on(p) + 28 * acc(p);
const CARD = { 0: "N", 90: "E", 180: "S", 270: "W" }, W0 = "#F4F6F8";
export default {
  id: "compass_errors", kind: "flight", dur: 24,
  labels: { "البوصلة المغناطيسية": "Magnetic compass", "الاتجاه في الشاشة": "Heading on the display", "المقدمة": "Nose", "البوصلة": "Compass", "شمال": "North", "تسارع": "Speeding up", "تباطؤ": "Slowing down", "اقرأها الآن": "Read it now", "تتأخر": "Lagging", "تسبق": "Leading", "انعطاف كاذب": "False turn" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, W / H > 1.35 ? 0.56 : 0.55), z = z1(W, H), T = tags(g, W, H, C, env), wide = B[0] > 0, h = hd(p), e = err(p), ok = Math.abs(e) < 3, a = acc(p);
    // from above, north at the top: a tangent, one circle to the right, then on along the tangent
    g.save(); g.beginPath(); g.rect(...A); g.clip(); g.fillStyle = mix(C.bg, C.hyd, 0.1); g.fillRect(...A);
    const R = Math.min(A[3] * 0.255, A[2] * 0.25), cx = A[0] + A[2] * 0.52, cy = A[1] + A[3] * 0.505, by = cy + R, k = h - 270, x1 = A[0] + A[2] * 0.82, xe = A[0] + A[2] * 0.44, gone = segLin(p, 0.67, 1), len = Math.min(A[3] * 0.33, A[2] * 0.28), L = len * 1.02;
    line(g, [[A[0] + A[2], by], [A[0], by]], alpha(C.ink, 0.28), 1.6, { dash: [6, 6] }); disc(g, cx, cy, R, null, alpha(C.ink, 0.28), 1.6);
    const x = k <= 0 ? lerp(x1, cx, segLin(p, 0, 0.13)) : k >= 360 ? lerp(cx, xe, gone) : cx - Math.sin(k * D2R) * R, y = k <= 0 || k >= 360 ? by : cy + Math.cos(k * D2R) * R, q = (d, m) => [x + Math.sin(d * D2R) * m, y - Math.cos(d * D2R) * m];
    top(g, x, y, len, h, C);
    if (!ok) { const w = [[x, y]]; for (let i = 0; i <= 12; i++) w.push(q(h + e * i / 12, L * 0.92)); poly(g, w, alpha(C.accent, 0.3)); line(g, [[x, y], q(h + e, L)], C.accent, 3 * z, { dash: [7 * z, 5 * z] }); }
    const n = q(h, L); arrow(g, x, y, ...n, C.sys, 3 * z, 10 * z);
    if (Math.abs(a) > 0.2) { const u = x + len * 0.78, v = u + 40 * z; arrow(g, a > 0 ? v : u, y, a > 0 ? u : v, y, C.ink, 3 * z, 10 * z); T(a > 0 ? "تسارع" : "تباطؤ", (u + v) / 2, y, { at: "t", d: 7 }); }
    g.restore();
    const nx = A[0] + A[2] - 16 * z, ny = A[1] + A[3] - 6 * z; arrow(g, nx, ny, nx, ny - 28 * z, C.ink, 2.6, 10); T.keep([nx - 8, ny - 28 * z, 16, 28 * z]); T("شمال", nx, ny - 13 * z, { at: "l", d: 8 });
    // each name stands at the tip of its own line, on the outer side of the angle between the two
    const s = e < 0 ? 1 : -1, tip = (t, d, turn, c) => { const w = label(g, env.t(t), 0, 0, { s: T.fs, w: 600, dry: true }), o = q(d, L), u = (d + turn) * D2R, X = o[0] + Math.sin(u) * (w[2] / 2 + 5), Y = o[1] - Math.cos(u) * (w[3] / 2 + 5); T(t, cl(X, A[0] + w[2] / 2 + 2, A[0] + A[2] - w[2] / 2 - 2), cl(Y, A[1] + w[3] / 2 + 1, A[1] + A[3] - w[3] / 2 - 1), { at: "c", c }); };
    tip("المقدمة", h, s * (ok ? 0 : 42), C.sys); if (Math.abs(e) > 14) tip("البوصلة", h + e, -s * 42, C.accent);
    // the two instruments: the card floats behind its glass and is read from its back (the numbers grow to the left); its rear edge tips up with more speed, down with less
    line(g, wide ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 1.5); const m = 14 * z, lh = 22 * z, cw = wide ? Math.min(B[2] - 2 * m, 250 * z) : B[2] * 0.52 - m, bx = wide ? B[0] + (B[2] - cw) / 2 : B[0] + m * 0.8, bh = wide ? H * 0.25 : B[3] - lh * 2.5, oy = B[1] + (wide ? H * 0.02 : 3 * z) + lh * 0.5, O = [bx + cw / 2, oy + lh * 0.6 + bh / 2];
    T("البوصلة المغناطيسية", O[0], oy, { at: "c", c: C.accent, bg: null, mw: cw }); g.save(); g.beginPath(); g.ellipse(O[0], O[1], cw / 2, bh / 2, 0, 0, PI2); g.fillStyle = "#101316"; g.fill(); g.clip(); const r = cw * 0.52, rd = h + e; g.translate(O[0], O[1] - a * bh * 0.1);
    g.fillStyle = "#2A2F35"; g.fillRect(-cw, -bh * 0.27, cw * 2, bh * 0.54); for (let d = 0; d < 360; d += 10) { const u = ((d - rd) % 360 + 540) % 360 - 180; if (Math.abs(u) > 75) continue; const X = -Math.sin(u * D2R) * r, big = d % 30 === 0; line(g, [[X, bh * 0.25], [X, bh * (big ? 0.1 : 0.17)]], W0, big ? 2 : 1.3); if (big && Math.abs(u) < 62) label(g, CARD[d] || String(d / 10), X, -bh * 0.07, { s: Math.max(12, bh * 0.2), w: 700, mono: true, c: W0 }); } g.restore();
    line(g, [[O[0], O[1] - bh * 0.42], [O[0], O[1] + bh * 0.42]], alpha(C.accent, 0.8), 2.2); g.beginPath(); g.ellipse(...O, cw / 2, bh / 2, 0, 0, PI2); g.strokeStyle = C.muted; g.lineWidth = 3; g.stroke();
    // what the compass does now, in one word under it
    const ty = O[1] + bh / 2 + lh * 0.62, good = ok && (p < 0.12 || p > 0.955), now = good ? "اقرأها الآن" : Math.abs(e) < 14 ? "" : Math.abs(a) > 0.2 ? "انعطاف كاذب" : e < 0 ? "تتأخر" : "تسبق"; if (now) { const b = T(now, O[0] + (good ? 9 * z : 0), ty, { at: "c", c: good ? C.hyd : C.accent, bg: null, w: 700 }); if (good) tick(g, b[0] - 8 * z, ty, 7 * z, C); }
    const y2 = wide ? ty + lh * 1.2 : oy, S = wide ? Math.min(H - y2 - lh * 1.1, B[2] - 2 * m) : bh + lh * 0.68, sx = wide ? B[0] + (B[2] - S) / 2 : B[0] + B[2] * 0.76 - S / 2, sy = y2 + lh * 0.75, M = [sx + S / 2, sy + S * 0.54], rr1 = S * 0.42;
    T("الاتجاه في الشاشة", M[0], y2, { at: "c", c: C.sys, bg: null, mw: wide ? B[2] - 20 : B[2] * 0.47 - 8 }); screen(g, sx, sy, S, S, C); for (let d = 0; d < 360; d += 10) { const u = (d - h - 90) * D2R, f = (j) => [M[0] + Math.cos(u) * rr1 * j, M[1] + Math.sin(u) * rr1 * j]; line(g, [f(d % 30 ? 0.93 : 0.86), f(1)], W0, 1.3); if (CARD[d]) label(g, CARD[d], ...f(0.68), { s: Math.max(12, S * 0.13), w: 700, mono: true, c: W0 }); }
    poly(g, [[M[0] - 6, M[1] - rr1 - 8], [M[0] + 6, M[1] - rr1 - 8], [M[0], M[1] - rr1 + 3]], C.sys); line(g, [[M[0], M[1] - rr1 * 0.22], [M[0], M[1] + rr1 * 0.22]], C.sys, 3); line(g, [[M[0] - rr1 * 0.22, M[1] - 1], [M[0] + rr1 * 0.22, M[1] - 1]], C.sys, 3);
  },
};
