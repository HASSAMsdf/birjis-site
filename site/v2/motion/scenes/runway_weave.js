// P193: the takeoff roll from above, with the pilot's feet and the tail beside it. Power turns the nose left, the right pedal brings it back; with speed the same force needs a smaller pedal.
// Then the wrong way (red): the large push is kept, the aircraft swings right, the other foot answers too hard, the weave grows. Then the same stretch again with small pushes, over the red track.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, top, topAt, land, arrow, line, box, disc, at, fade, bar, D2R } from "../draw.js";
const kf = (p, k) => { let i = 0; while (i < k.length - 2 && p > k[i + 1][0]) i++; return lerp(k[i][1], k[i + 1][1], seg(p, k[i][0], k[i + 1][0])); };
// way: how far along the runway; the last part goes back to where the wrong push began. head, off: degrees and share of the half width (+ right); foot: + the right pedal
const J = 0.76, V = (p) => 0.06 + 0.94 * segLin(p, 0.06, 0.74), D0 = (p) => p * p * 2.3 + 0.5 * p, back = (p) => (p < J ? p : lerp(0.5, 0.74, segLin(p, J, 1)));
const HEAD = [[0, 0], [0.05, 0], [0.12, -11], [0.18, -11], [0.27, 6.6], [0.33, 6.6], [0.42, 0], [0.5, 0], [0.55, 15], [0.58, 15], [0.65, -21], [0.72, -21], [0.745, -5]], FOOT = [[0, 0], [0.18, 0], [0.23, 1], [0.32, 0.95], [0.46, 0.42], [0.5, 0.42], [0.52, 1], [0.6, 1], [0.64, -1], [0.75, -1]], GOOD = [[0.5, 0.42], [0.56, 0.5], [0.6, 0.26], [0.65, 0.4], [0.69, 0.24], [0.74, 0.34]];
const OFF = (p, H) => { let s = 0; const n = Math.round(p * 200); for (let i = 0; i < n; i++) s += kf(i / 200, H) * (D0((i + 1) / 200) - D0(i / 200)); return s * 0.11; };
export default {
  id: "runway_weave", kind: "flight", dur: 24,
  labels: { "خط الوسط": "Centerline", "السرعة": "Airspeed", "الدواسة اليمنى": "Right pedal", "الدواسة اليسرى": "Left pedal", "دفة الاتجاه": "Rudder", "الأنف يساراً": "Nose left", "التيار الحلزوني": "Spiraling slipstream", "دفع الذيل": "Push on the tail", "ضغطة أكبر من اللازم": "Too much pedal", "التمايل": "The weave", "ضغطات صغيرة": "Small pushes" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), q = back(p), good = p >= J, bad = q > 0.5 && !good, wide = W / H > 1.35, aw = W * (wide ? 0.6 : 0.58), cx = aw / 2, L = Math.min(aw * 0.37, H * 0.36), y = H * 0.52, hw = Math.min(aw * 0.4, L * 1.1), M = H * 1.5, d = D0(q), v = V(q);
    const X = (o) => cx + o * hw, off = good ? 0.0 * q : OFF(q, HEAD), hd = good ? 0 : kf(q, HEAD), foot = good ? kf(q, GOOD) : kf(q, FOOT);
    // the runway slides back under the aircraft
    g.save(); g.beginPath(); g.rect(0, 0, aw, H); g.clip(); land(g, 0, 0, aw, H, C); g.fillStyle = mix(C.bg, C.struct, 0.32); g.fillRect(cx - hw * 1.12, 0, hw * 2.24, H); for (const s of [-1, 1]) line(g, [[cx + s * hw * 1.06, 0], [cx + s * hw * 1.06, H]], alpha(C.ink, 0.7), 2.4);
    const st = 58 * z, sl = (d * M) % st; for (let i = -1; i < H / st + 1; i++) { g.fillStyle = alpha(C.ink, 0.75); g.fillRect(cx - 2.5 * z, i * st + sl, 5 * z, st * 0.55); }
    // the tracks: where the aircraft has been
    const tr = (H1, a, b, c, w, o) => { const r = []; for (let u = a; u <= b + 1e-9; u += 0.01) { const Y = y + (d - D0(u)) * M; if (Y > -H && Y < H * 1.4) r.push([X(H1 ? OFF(u, H1) : 0), Y]); } line(g, r, c, w, o); };
    tr(HEAD, 0, Math.min(q, 0.5), C.accent, 3 * z); if (bad) tr(HEAD, 0.5, q, C.power, 3.4 * z); if (good) { tr(HEAD, 0.5, 0.74, alpha(C.power, 0.6), 2.6 * z, { dash: [7, 6] }); tr(null, 0.5, q, C.hyd, 3.4 * z); }
    const x = X(off); if (hd && Math.abs(hd) > 2) line(g, [[x, y], [x, y - L * 0.72]], alpha(C.ink, 0.7), 1.4, { dash: [5, 5] });
    top(g, x, y, L, hd, C, { fill: mix(C.panel, C.ink, 0.5), edge: bad ? C.power : C.ink }); at(x, y, hd * D2R, () => { const r = foot * 24 * D2R; line(g, [[0, L * 0.6], [Math.sin(r) * L * 0.1, L * (0.6 + Math.cos(r) * 0.1)]], C.ctrl, 4.5 * z); }, g);
    const nose = (a, l) => [x + Math.sin(a * D2R) * L * l, y - Math.cos(a * D2R) * L * l]; if (Math.abs(hd) > 4) { const a = nose(0, 0.62), b = nose(hd, 0.62); arrow(g, a[0], a[1], b[0] + (b[0] - a[0]) * 0.5, b[1], bad ? C.power : C.accent, 3.2, 10); } g.restore();
    // the tail near: air over the rudder, and the push that it makes
    const bx = aw, bw = W - aw, th = H * 0.5, tx = bx + bw * 0.56, ty = th * 0.52, S = Math.min(bw * 0.5, th * 0.5), F = foot * (0.16 + 0.84 * v * v), rd = foot * 26; g.fillStyle = C.bg; g.fillRect(bx, 0, bw, H); line(g, [[bx, 0], [bx, H]], C.line, 1.5);
    g.save(); g.beginPath(); g.rect(bx + 1, 0, bw, th); g.clip(); for (let i = 0; i < 9; i++) { const k = (i * 0.37 + d * 9 + i * i * 0.13) % 1, Xs = bx + bw * (0.1 + 0.1 * i), l = lerp(5, 40, v) * z; line(g, [[Xs, k * (th + l) - l], [Xs, k * (th + l)]], alpha(C.sys, 0.35 + 0.4 * v), 2); }
    at(tx, ty, 0, () => { box(g, -S * 0.09, -S * 0.68, S * 0.18, S * 0.88, S * 0.08, mix(C.panel, C.struct, 0.42), C.muted); box(g, -S * 0.75, S * 0.02, S * 1.5, S * 0.3, S * 0.06, mix(C.panel, C.struct, 0.42), C.muted); line(g, [[0, -S * 0.3], [0, S * 0.32]], C.ink, 6 * z); at(0, S * 0.32, -rd * D2R, () => line(g, [[0, 0], [0, S * 0.42]], C.ctrl, 7 * z), g); disc(g, 0, S * 0.32, 3.4 * z, C.ink); }, g);
    const sp = seg(p, 0.05, 0.12) * (1 - seg(p, 0.19, 0.24)); fade(g, sp, () => { for (let i = 0; i < 3; i++) { const Y = ty - S * (0.34 - i * 0.24); arrow(g, tx - S * 0.62, Y - S * 0.3, tx - S * 0.07, Y, C.sys, 3 * z, 10 * z); } arrow(g, tx + S * 0.12, ty + S * 0.5, tx + S * 0.75, ty + S * 0.5, C.accent, 4.4 * z, 13 * z); });
    const al = F * bw * 0.42, ay = ty + S * 0.5; if (Math.abs(al) > 5) arrow(g, tx + Math.sign(al) * bw * 0.03 * -1, ay, tx - al - Math.sign(al) * bw * 0.03, ay, bad ? C.power : C.ctrl, 5 * z, 13 * z); g.restore();
    // the feet: the heel on the floor, the toes on the lower part of the pedal
    const fy = H * 0.72, fx = bx + bw * 0.62; for (const s of [-1, 1]) { const k = Math.max(0, foot * s), m = foot * s, px = fx + s * bw * 0.17, py = fy - m * 15 * z, c = k > 0.05 ? (bad ? C.power : C.accent) : C.muted, w = 24 * z; box(g, px - w * 0.62, py - 26 * z, w * 1.24, 32 * z, 4, mix(C.panel, C.struct, 0.6), c, k > 0.05 ? 2.6 : 1.5); g.beginPath(); g.ellipse(px, py + 6 * z, w * 0.4, 17 * z, 0, 0, 7); g.fillStyle = mix(C.panel, C.ink, 0.5); g.fill(); box(g, px - w * 0.27, py + 14 * z, w * 0.54, 20 * z, 5 * z, mix(C.panel, C.ink, 0.5)); if (k > 0.05) arrow(g, px + s * w * 0.95, py + 18 * z, px + s * w * 0.95, py + 18 * z - 40 * z * k, c, 3.4, 10); }
    bar(g, bx + bw * 0.1, H * 0.6, 13 * z, H * 0.27, v, C, { up: true, c: C.hyd });
    T.keep([bx + bw * 0.1, H * 0.6, 13 * z, H * 0.27]); T("السرعة", bx + bw * 0.1 + 8 * z, H * 0.88, { at: "b", d: 3, c: C.hyd }); const fn = foot < -0.05 ? "الدواسة اليسرى" : "الدواسة اليمنى"; T(fn, fx, fy + 48 * z, { at: "b", d: 2, c: Math.abs(foot) > 0.05 ? (bad ? C.power : C.accent) : C.muted, mw: bw * 0.6 });
    if (sp > 0.5) T("التيار الحلزوني", tx, 6, { at: "b", d: 2, c: C.sys, mw: bw - 12 }); else T("دفة الاتجاه", tx, 6, { at: "b", d: 2, c: C.ctrl }); if (p > 0.24 && Math.abs(al) > 12 && !bad) T("دفع الذيل", tx, ty + S * 0.76, { at: "b", d: 3, c: C.ctrl, mw: bw * 0.9 });
    if (p < 0.12) T("خط الوسط", cx, H * 0.12, { at: "c", c: C.ink }); if (p > 0.1 && hd < -4 && !bad) T("الأنف يساراً", ...nose(hd, 0.72), { at: "tl", d: 8, c: C.accent }); if (bad && q < 0.63) T("ضغطة أكبر من اللازم", cx, 6, { at: "b", d: 4, c: C.power, mw: aw - 16 }); if (bad && q >= 0.63) T("التمايل", cx, 6, { at: "b", d: 4, c: C.power }); if (good) T("ضغطات صغيرة", cx, 6, { at: "b", d: 4, c: C.hyd });
  },
};
