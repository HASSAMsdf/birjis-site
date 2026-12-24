// P136: slowing down to the approach speed twice (PHAK p. 8-14, IFH p. 6-26). First by the number alone: the power comes when the number is right, and the speed goes on through it. Then by the arrow: the power comes when the
// arrow's tip touches the target, and the tip is kept there. The arrow is the speed's own rate times a fixed lead, so with the tip held on the target the arrow shrinks to nothing as the speed arrives. Right: both runs against time.
import { cl, seg, lerp, alpha, mix, z1, tags, line, arrow, poly, box, label, disc, plunger } from "../draw.js";
const V0 = 90, VT = 65, S = 60, LD = 0.16, tA = (V0 - VT) / S, tB = (V0 - VT - S * LD) / S, MAG = "#E05CE0", WHT = "#F4F6F8", GRN = "#3FBF5F", CYAN = "#4FD8E8";
const vA = (t) => (t <= 0 ? V0 : t < tA ? V0 - S * t : VT - 10 * Math.exp(-1.7 * (t - tA)) * Math.sin(6 * (t - tA))), vB = (t) => (t <= 0 ? V0 : t < tB ? V0 - S * t : VT + S * LD * Math.exp((tB - t) / LD)), rate = (f, t) => (t <= 0 ? 0 : (f(t + 0.004) - f(Math.max(0, t - 0.004))) / (0.004 + Math.min(t, 0.004)));
export default {
  id: "trend_lead", kind: "cockpit", dur: 28,
  labels: { "بالرقم وحده": "By the number alone", "بالسهم": "By the arrow", "السرعة": "Airspeed", "الزمن": "Time", "المطلوبة": "Target", "سهم الاتجاه": "Trend vector", "الخانق": "Throttle", "أبطأ من المدى": "Below the range" },
  facts: ["speed.arc_white", "speed.arc_green", "speed.approach_flaps30"],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), two = p > 0.53, f = two ? vB : vA, t = two ? seg2(p, 0.57, 0.97) : seg2(p, 0.1, 0.5), v = f(t), tr = rate(f, t) * LD, nums = (k) => String(env.fact(k)).match(/\d+/g).map(Number), R = nums("speed.approach_flaps30");
    // the tape: the box stands still, the scale moves behind it
    const wide = W / H > 1.35, tw = 74 * z, tx = wide ? W * 0.1 : 14 * z, ty = 12 * z, th = H - 24 * z, cy = ty + th / 2, k = th / 52, Y = (q) => cy - (q - v) * k; g.save(); g.beginPath(); g.rect(tx, ty, tw + 24 * z, th); g.clip(); g.fillStyle = "#14171C"; g.fillRect(tx, ty, tw, th);
    for (const [key, c, w, d] of [["speed.arc_green", GRN, 5, 5], ["speed.arc_white", WHT, 3, 9]]) { const n = nums(key); g.fillStyle = c; g.fillRect(tx + tw - d * z, Y(n[1]), w * z, Y(n[0]) - Y(n[1])); }
    for (let q = 20; q <= 140; q += 5) { const y = Y(q); line(g, [[tx + tw - 22 * z, y], [tx + tw - 11 * z, y]], WHT, q % 10 ? 1 : 1.8); const o = Math.abs(y - cy); if (q % 10 === 0 && o < th / 2 - 9 * z && o > 21 * z) label(g, String(q), tx + tw - 27 * z, y, { s: Math.max(12, 14 * z), c: WHT, mono: true, w: 600, a: "right" }); }
    if (Math.abs(tr) > 0.4) { line(g, [[tx + tw + 5 * z, cy], [tx + tw + 5 * z, cy - tr * k]], MAG, 6 * z, { cap: "butt" }); poly(g, [[tx + tw - 1 * z, cy - tr * k], [tx + tw + 11 * z, cy - tr * k], [tx + tw + 5 * z, cy - (tr + Math.sign(tr) * 1.5) * k]], MAG); }
    const by = cl(Y(VT), ty + 8 * z, ty + th - 8 * z); poly(g, [[tx + tw + 12 * z, by], [tx + tw + 23 * z, by - 7 * z], [tx + tw + 23 * z, by + 7 * z]], CYAN); g.restore();
    poly(g, [[tx + 2, cy - 14 * z], [tx + tw - 24 * z, cy - 14 * z], [tx + tw - 13 * z, cy], [tx + tw - 24 * z, cy + 14 * z], [tx + 2, cy + 14 * z]], "#000000", WHT, 1.8); label(g, String(Math.round(v)), tx + (tw - 22 * z) / 2, cy + 1, { s: 19 * z, c: WHT, mono: true, w: 700 });
    // the chart: the target band, the first run stays as a pale line while the second is flown
    const bx = tx + tw + (wide ? 90 : 52) * z, bw = W - bx - 12 * z, y1 = 40 * z, y0 = H - 70 * z, X = (a) => bx + a * bw, Q = (a) => y0 - (a - 50) / 45 * (y0 - y1), cv = (h, u) => { const q = [[X(0), Q(V0)]]; for (let i = 0; i <= 90; i++) { const a = i / 90; if (a > u) break; q.push([X(0.08 + 0.92 * a), Q(h(a))]); } if (u > 0) q.push([X(0.08 + 0.92 * u), Q(h(u))]); return q; };
    g.fillStyle = alpha(C.hyd, 0.16); g.fillRect(bx, Q(R[1]), bw, Q(R[0]) - Q(R[1])); line(g, [[bx, Q(VT)], [bx + bw, Q(VT)]], CYAN, 1.5, { dash: [5, 5] }); if (p < 0.13 || p > 0.24) label(g, env.t("المطلوبة"), bx + 5 * z, Q(VT) + 10 * z, { s: 11.5, c: CYAN, w: 600, a: "left" }); arrow(g, bx, y0, bx + bw + 5, y0, C.muted, 1.8, 7); arrow(g, bx, y0, bx, y1 - 6 * z, C.muted, 1.8, 7); label(g, env.t("الزمن"), bx + bw / 2, y0 + 12 * z, { s: 12, c: C.muted }); label(g, env.t("السرعة"), bx + 6, y1 - 10 * z, { s: 12, c: C.muted, a: "left" });
    if (two) line(g, cv(vA, 1), alpha(C.caution, 0.45), 2); const c = two ? C.hyd : C.caution, q = cv(f, t); line(g, q, c, 3.4 * z); const e = q[q.length - 1]; if (Math.abs(tr) > 0.4) line(g, [e, [X(0.08 + 0.92 * (t + LD)), Q(v + tr)]], MAG, 2.4 * z, { dash: [4, 3] }); disc(g, ...e, 5.5 * z, c, C.bg, 1.5);
    label(g, env.fact("speed.approach_flaps30"), bx + bw - 3, Q(R[1]) - 9 * z, { s: 11.5, c: C.hyd, w: 600, a: "right" }); T(two ? "بالسهم" : "بالرقم وحده", bx + bw * 0.62, 18 * z, { at: "c", c, w: 700, s: 15 });
    if (p > 0.13 && p < 0.24) T("سهم الاتجاه", X(0.08 + 0.92 * (t + LD)), Q(v + tr), { at: "lb", d: 9, c: MAG, w: 700 }); if (!two && v < R[0]) T("أبطأ من المدى", ...e, { at: "b", d: 9, c: C.caution, w: 700 });
    // the hand on the throttle: back to slow down, in again when this pilot decides
    const pw = t <= 0 ? 0.55 : two ? lerp(0.12, 0.45, seg(t, tB, tB + 0.3)) : lerp(lerp(0.12, 0.72, seg(t, tA + 0.03, tA + 0.12)), 0.45, seg(t, 0.72, 0.85)), py = H - 24 * z, px = bx + bw * 0.62; plunger(g, px, py, 8 * z, 1 - (t <= 0 ? pw : lerp(0.55, pw, seg(t, 0, 0.05))), C, C.ink); label(g, env.t("الخانق"), px + 12 * z, py, { s: 12, c: C.muted, a: "left" });
    const m = cl(1 - Math.abs(p - 0.53) / 0.02, 0, 1); if (m > 0.02) { g.fillStyle = alpha(C.bg, m); g.fillRect(0, 0, W, H); }
  },
};
function seg2(p, a, b) { return cl((p - a) / (b - a), 0, 1); }
