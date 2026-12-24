// P133: why the compass errs in a turn and in a change of speed (PHAK ch. 8, IFH ch. 5). Seen from behind and above: the compass card, drawn large over the aircraft, tilts with it, and the downward part of the magnetic field
// pulls the north end of the magnets toward the low side. The card's angle is worked out (the field laid on the tilted card), so the errors come out by themselves. Northern hemisphere. Turn to north, turn to south, faster and slower on east.
import { cl, seg, segLin, alpha, mix, z1, tags, arrow, line, poly, label, D2R } from "../draw.js";
const DIP = 57 * D2R, HE = [0.18, 0.47, 0.76], EL = 38 * D2R;
// what happens at p: the real heading, the bank (right +), the lean of the card forward (+) or back from a change of speed
const now = (p) => (p < HE[0] ? [-38, 0, 0] : p < HE[1] ? [72 * (1 - seg(p, 0.2, 0.36)), -20 * (1 - seg(p, 0.415, 0.45)), 0] : p < HE[2] ? [180 - 72 * (1 - seg(p, 0.49, 0.65)), 20 * (1 - seg(p, 0.705, 0.74)), 0] : [90, 0, 11 * (seg(p, 0.785, 0.81) - seg(p, 0.86, 0.875)) - 11 * (seg(p, 0.875, 0.9) - seg(p, 0.945, 0.96))]);
const read = ([h, b, t]) => { const a = h * D2R, f = Math.cos(DIP) * Math.cos(a) * Math.cos(t * D2R) + Math.sin(DIP) * Math.sin(t * D2R), r = -Math.cos(DIP) * Math.sin(a) * Math.cos(b * D2R) + Math.sin(DIP) * Math.sin(b * D2R); return -Math.atan2(r, f) / D2R; };
const BODY = [[2.2, 0], [2.15, 0.2], [1.9, 0.34], [0.6, 0.44], [-0.7, 0.36], [-3.3, 0.08]], WING = [[0.62, 0], [0.62, 1.4], [0.42, 2.95], [-0.28, 2.95], [-0.42, 1.4], [-0.42, 0]], TAIL = [[-2.65, 0], [-2.85, 0.95], [-3.25, 0.95], [-3.35, 0]], both = (q) => [...q, ...q.map(([u, v]) => [u, -v]).reverse()];
export default {
  id: "compass_tilt", kind: "flight", dur: 32,
  labels: { "شد إلى الأسفل": "Pull downward", "الجهة المنخفضة": "Low side", "الاتجاه الفعلي": "Real heading", "قراءة البوصلة": "Compass reading", "انعطاف إلى الشمال": "Turning to north", "انعطاف إلى الجنوب": "Turning to south", "تتجه شرقاً وتتسارع": "Heading east, speeding up", "تتجه شرقاً وتتباطأ": "Heading east, slowing down", "مستوية وثابتة": "Level and steady" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), wide = W / H > 1.35, T = tags(g, W, H, C, env), s = now(p), rd = read(s), [h, b, t] = s, sh = 78 * z, R = Math.min(W * 0.15, (H - sh) * 0.215), cx = W / 2, cy = (H - sh) * 0.57;
    // a point u ahead, v to the right, k up in the frame that is banked b and leaning t -> px
    const P = (u, v, k, tt = 0) => { const B = b * D2R, A = tt * D2R, u1 = u * Math.cos(A) + k * Math.sin(A), k1 = k * Math.cos(A) - u * Math.sin(A), x = v * Math.cos(B) + k1 * Math.sin(B), y = k1 * Math.cos(B) - v * Math.sin(B), d = 1 / (1 + u1 * 0.055); return [cx + R * x * d, cy - R * (y * Math.cos(EL) + u1 * Math.sin(EL)) * d]; };
    const plate = (q, k) => q.map(([u, v]) => P(u, v, k)), sk = mix(C.panel, C.struct, 0.4), ed = mix(C.panel, C.ink, 0.5);
    poly(g, plate(both(TAIL), 0.1), sk, ed, 1.2); poly(g, plate(both(BODY), 0), sk, ed, 1.2); poly(g, plate(both(WING), 0.3), mix(C.panel, C.struct, 0.55), ed, 1.2); poly(g, [P(-2.3, 0, 0.1), P(-3.1, 0, 1), P(-3.45, 0, 1), P(-3.35, 0, 0.1)], sk, ed, 1.2);
    // the card: its rim, its marks, the magnets under it; the frame's line shows the nose
    const K = 0.95, on = (a, r, k = K) => { const q = (a) * D2R; return P(Math.cos(q) * r, Math.sin(q) * r, k, t); }, ringP = (r, k) => Array.from({ length: 48 }, (_, i) => on(i * 7.5, r, k)), N = -rd;
    poly(g, ringP(1.18, K - 0.28), mix(C.bg, C.panel, 0.4), C.muted, 1.4); poly(g, ringP(1.18, K - 0.12), mix(C.panel, C.ink, 0.1), C.muted, 1); poly(g, ringP(1.18, K), C.panel, C.ink, 1.6);
    for (let i = 0; i < 36; i++) line(g, [on(N + i * 10, i % 3 ? 1.08 : 1.0), on(N + i * 10, 1.17)], C.ink, i % 3 ? 1 : 1.7);
    const n = on(N, 0.66), m = on(N, 0), l = on(N + 180, 0.66); line(g, [m, l], C.muted, 7 * z, { cap: "butt" }); line(g, [m, n], C.accent, 7 * z, { cap: "butt" });
    for (const [k, a] of [["N", 0], ["E", 90], ["S", 180], ["W", 270]]) { const q = on(N + a, 0.84); label(g, k, ...q, { s: Math.max(11, 12 * z), w: 700, mono: true, c: k === "N" ? C.accent : C.ink }); }
    line(g, [on(0, 1.2), on(0, 1.62)], C.hyd, 3.4 * z);
    // the pull on the north end: straight down, always; when the card is tilted the end slides to the low side
    const e = on(N, 1.12), low = Math.max(Math.abs(b) / 20, Math.abs(t) / 11), true0 = -h; if (Math.abs(rd - h) > 4) { const q = [], k = N > true0 + 180 ? N - 360 : N < true0 - 180 ? N + 360 : N; for (let i = 0; i <= 10; i++) q.push(on(true0 + (k - true0) * i / 10, 1.36)); line(g, q.slice(0, -1), C.accent, 2.4 * z); arrow(g, ...q[8], ...q[10], C.accent, 2.4 * z, 9 * z); }
    arrow(g, e[0], e[1], e[0], e[1] + 40 * z, C.ctrl, 4 * z, 11 * z);
    const top = p < HE[0] ? "مستوية وثابتة" : p < HE[1] ? (b < -12 ? "انعطاف إلى الشمال" : "مستوية وثابتة") : p < HE[2] ? (b > 12 ? "انعطاف إلى الجنوب" : "مستوية وثابتة") : t > 4 ? "تتجه شرقاً وتتسارع" : t < -4 ? "تتجه شرقاً وتتباطأ" : "مستوية وثابتة"; T(top, W / 2, 16 * z, { at: "c", w: 700, c: low > 0.5 ? C.ink : C.hyd });
    if (p < HE[0]) T("شد إلى الأسفل", cx + R * 1.36, e[1] - 2 * z, { at: "r", d: 0, c: C.ctrl }); if (low > 0.6 && p > HE[0]) { const q = Math.abs(b) > 9 ? P(0, Math.sign(b) * 2.6, 0.3) : on(t > 0 ? 0 : 180, t > 0 ? 1.6 : 1.3, K - 0.2); T("الجهة المنخفضة", ...q, { at: Math.abs(b) > 9 ? "bt" : t > 0 ? "t" : "rbl", d: Math.abs(b) > 9 || t < 0 ? 12 * z + 6 : 6 }); }
    // the strip: where the aircraft points (above) and what the compass says (below)
    const mid = p < HE[1] ? 15 : p < HE[2] ? 165 : 90, y = H - 40 * z, w = Math.min(W - 24, 430 * z), X = (d) => cx + (d - mid) / 72 * w / 2, F = (a, c, d, k) => { const x = X(a); poly(g, [[x, y + d * 11 * z], [x - 7 * z, y + d * 23 * z], [x + 7 * z, y + d * 23 * z]], c); T(k, x, y + d * 25 * z, { at: d < 0 ? "rl" : "lr", d: 10 * z, c, w: 700 }); };
    poly(g, [[cx - w / 2, y - 11 * z], [cx + w / 2, y - 11 * z], [cx + w / 2, y + 11 * z], [cx - w / 2, y + 11 * z]], C.panel, C.muted, 1.2); for (let d = -60; d <= 240; d += 10) if (Math.abs(d - mid) < 70) { const k = (d + 360) % 360, M = k % 30 === 0; line(g, [[X(d), y - 11 * z], [X(d), y - (M ? 5 : 7) * z]], C.ink, M ? 1.6 : 1); if (M) label(g, k % 90 ? String(k / 10) : "NESW"[k / 90], X(d), y + 3 * z, { s: Math.max(11, 12 * z), w: 700, mono: true, c: C.ink }); }
    F(h, C.hyd, -1, "الاتجاه الفعلي"); F(p < HE[1] && rd > 180 ? rd - 360 : rd < -90 ? rd + 360 : rd, C.accent, 1, "قراءة البوصلة");
    const v = cl(1 - Math.min(...HE.map((q) => Math.abs(p - q))) / 0.016, 0, 1); if (v > 0.02) { g.fillStyle = alpha(C.bg, v); g.fillRect(0, 0, W, H); }
  },
};
