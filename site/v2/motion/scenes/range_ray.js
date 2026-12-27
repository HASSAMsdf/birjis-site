// P221: the fuel flow against the airspeed is a curve with a bottom. The bottom is the least fuel in an hour; the ray from the origin that only just touches the curve is the least fuel in a mile, at a higher airspeed.
// Then two aircraft with the same trip fuel, one at each of the two airspeeds: one stays longer, the other gets farther. The curve is the plain sum of a drag that grows and a drag that falls; no numbers.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, side, sky, arrow, line, disc, box, tank, tick, PI2 } from "../draw.js";
const P = (v) => (v * v * v + 3 / v) / 4, VR = Math.pow(3, 0.25), FR = P(VR), T1 = 1 / FR, D1 = VR * T1, V1 = 2.02, PM = 2.35;
const mark = (p) => (p < 0.13 ? lerp(1.95, 0.6, seg(p, 0.02, 0.12)) : p < 0.22 ? lerp(0.6, 1, seg(p, 0.13, 0.18)) : p < 0.36 ? lerp(1, 1.85, seg(p, 0.26, 0.35)) : lerp(1.85, VR, seg(p, 0.36, 0.43)));
export default {
  id: "range_ray", kind: "diagram", dur: 24,
  labels: { "تدفق الوقود": "Fuel flow", "السرعة": "Airspeed", "أقل وقود في الساعة": "Least fuel per hour", "أقل وقود في الميل": "Least fuel per mile", "أطول وقت": "Longest time", "أبعد مسافة": "Longest distance", "الوقود نفسه": "Same fuel" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), wide = W / H > 1.35, B = wide ? [0, 0, W * 0.5, H] : [0, H * 0.44, W, H * 0.56], R = wide ? [W * 0.5, 0, W * 0.5, H] : [0, 0, W, H * 0.42];
    const x0 = B[0] + 20 * z, x1 = B[0] + B[2] - 14 * z, y0 = B[1] + B[3] - Math.max(22 * z, T.fs + 9), y1 = B[1] + (wide ? 30 : 16) * z, X = (v) => lerp(x0, x1, v / V1), Y = (f) => lerp(y0, y1, f / PM), m = mark(p), ray = seg(p, 0.22, 0.26), race = p > 0.48;
    // the two airspeeds stay on the curve once they are found
    const pin = (v, c, a) => { if (a <= 0) return; line(g, [[X(v), Y(P(v))], [X(v), y0]], alpha(c, 0.9 * a), 2, { dash: [4, 4] }); disc(g, X(v), y0, 4 * z, c); disc(g, X(v), Y(P(v)), 7 * z, c, C.ink, 1.6); };
    if (p < 0.435) { const w = 9 * z; box(g, X(m) - w, Y(P(m)), 2 * w, y0 - Y(P(m)), 0, alpha(C.fuel, 0.35), C.fuel, 1.3); }
    if (ray > 0) { const v = race ? VR : m, k = P(v) / v, e = Math.min(V1, PM / k) * ray, A = -Math.atan2(y0 - Y(k), X(1) - x0); g.beginPath(); g.moveTo(x0, y0); g.lineTo(X(e), Y(k * e)); g.lineTo(X(e), y0); g.closePath(); g.fillStyle = alpha(C.accent, 0.13); g.fill(); line(g, [[x0, y0], [X(e), Y(k * e)]], C.accent, 2.6); g.beginPath(); g.arc(x0, y0, 30 * z, A, 0); g.strokeStyle = C.accent; g.lineWidth = 2.4; g.stroke(); }
    { const q = []; for (let i = 0; i <= 60; i++) { const v = lerp(0.36, 1.98, i / 60); q.push([X(v), Y(P(v))]); } line(g, q, C.fuel, 3.4); }
    arrow(g, x0, y0, x1 + 6 * z, y0, C.muted, 1.8, 7); arrow(g, x0, y0, x0, y1 - 8 * z, C.muted, 1.8, 7);
    pin(1, C.sys, seg(p, 0.17, 0.2)); pin(VR, C.accent, seg(p, 0.42, 0.45)); if (!race && p < 0.43) disc(g, X(m), Y(P(m)), 6 * z, C.fuel, C.ink, 1.6);
    // the race: the same trip fuel, a clock and a road for each
    const t = segLin(p, 0.5, 0.88), lh = R[3] / 2;
    [[1, 1, C.sys], [VR, T1, C.accent]].forEach(([v, te, c], i) => {
      const y = R[1] + lh * i, on = race ? 1 : 0.45, ti = Math.min(t, te), u = ti * v / D1, len = Math.min(R[2] * 0.22, lh * 0.8), tx = R[0] + 8 * z, tw = 17 * z, th = lh * 0.76, ty = y + lh * 0.12, cr = Math.min(12 * z, lh * 0.2), cx = tx + tw + 9 * z + cr, xs = cx + cr + 6 * z + len * 0.64, xe = R[0] + R[2] - len * 0.42 - 6 * z, gy = y + lh * 0.86, ax = lerp(xs, xe, u), ay = y + lh * 0.46, full = ti >= te - 1e-6 && t > 0;
      g.save(); g.globalAlpha = on; sky(g, R[0], y, R[2], lh, C, { top: 0.03, low: 0.16 }); g.fillStyle = mix(C.bg, C.hyd, 0.3); g.fillRect(R[0], gy, R[2], y + lh - gy);
      line(g, [[xs, gy], [xe + len * 0.36, gy]], C.muted, 2); for (let k = 0; k <= 5; k++) { const x = lerp(xs, xe, k / 5); line(g, [[x, gy - 5 * z], [x, gy]], C.muted, 1.6); } if (u > 0) line(g, [[xs, gy], [ax, gy]], c, 4.5 * z);
      const lv = 1 - 0.8 * ti / te; tank(g, tx, ty, tw, th, lv, C, C.fuel); g.fillStyle = alpha(C.hyd, 0.95); g.fillRect(tx + 1.5, ty + th * 0.8, tw - 3, th * 0.2 - 2);
      disc(g, cx, ay, cr, C.panel, c, 2); if (ti > 0) { g.beginPath(); g.moveTo(cx, ay); g.arc(cx, ay, cr * 0.82, -Math.PI / 2, -Math.PI / 2 + ti * PI2 * 0.92); g.closePath(); g.fillStyle = alpha(c, 0.6); g.fill(); }
      side(g, ax, ay, len, i ? 0 : 4, C, { flip: true, prop: race && !full, fill: mix(C.panel, c, 0.45), edge: c }); if (full) { line(g, [[ax, ay + len * 0.2], [ax, gy]], c, 1.6, { dash: [3, 4] }); disc(g, ax, gy, 5 * z, c, C.ink, 1.4); } g.restore();
      T.keep([tx, ty, tw, th]); T.keep([ax - len * 0.64, ay - len * 0.16, len, len * 0.34]); T.keep([cx - cr, ay - cr, 2 * cr, 2 * cr]);
      if (full && p > 0.8) T(i ? "أبعد مسافة" : "أطول وقت", i ? ax - len * 0.66 : lerp(cx + cr, ax - len * 0.64, 0.5), i ? ay : ay, { at: i ? "l" : "c", d: 4, c, w: 700 });
    });
    line(g, wide ? [[R[0], 0], [R[0], H]] : [[0, B[1] - H * 0.01], [W, B[1] - H * 0.01]], C.line, 1.4); if (race && p < 0.78) T("الوقود نفسه", R[0] + 8 * z + 17 * z, R[1] + lh, { at: "r", d: 6, c: C.fuel });
    if (p > 0.175 && (p < 0.26 || p > 0.44)) T("أقل وقود في الساعة", X(1), Y(P(1)), { at: "b", d: 12 * z, c: C.sys }); if (p > 0.44) T("أقل وقود في الميل", X(VR), Y(FR), { at: "tl", d: 13 * z, c: C.accent });
    T("تدفق الوقود", x0, y1 - 8 * z, { at: "r", d: 8, c: C.muted, w: 500 }); T("السرعة", x1 - 22 * z, y0, { at: "b", d: 5, c: C.muted, w: 500 });
  },
};
