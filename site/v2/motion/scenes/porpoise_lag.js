// P200: porpoising. Above, the airplane's real path along the runway: the nosewheel strikes first, the nose is thrown up, the lift comes back, and each jump is higher than the last. Below, on the same axis, the nose
// and the pilot's hand: the hand answers the nose, but late, so its push arrives when the nose is already falling. Then the way out from the first jump: full power and a held attitude. Heights are only drawn.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, side, sideAt, line, arrow, sky, land, hills, run, label, cross, tick, fade, disc, box } from "../draw.js";
const kf = (p, k) => { let i = 0; while (i < k.length - 2 && p > k[i + 1][0]) i++; return lerp(k[i][1], k[i + 1][1], seg(p, k[i][0], k[i + 1][0])); }, kl = (p, k) => { let i = 0; while (i < k.length - 2 && p > k[i + 1][0]) i++; return lerp(k[i][1], k[i + 1][1], segLin(p, k[i][0], k[i + 1][0])); };
const HIT = [0.12, 0.41, 0.76], TOP = [0.42, 0.78], hop = (s, i) => { const u = (s - HIT[i]) / (HIT[i + 1] - HIT[i]); return TOP[i] * 4 * u * (1 - u); };
const high = (s) => (s < HIT[0] ? (HIT[0] - s) * 1.5 : s < HIT[1] ? hop(s, 0) : s < HIT[2] ? hop(s, 1) : 0), out = (s) => lerp(s < 0.35 ? hop(s, 0) : 0, 0.42 + (s - 0.27) * 0.78, seg(s, 0.2, 0.35));
const NOSE = [[0, -3], [HIT[0], -5], [0.21, 10], [HIT[1], -7], [0.52, 13], [HIT[2], -11], [0.8, -10], [1, -10]], HAND = [[0, -2], [0.08, -4], [0.2, 3], [0.36, -9], [0.5, 5], [0.7, -13], [1, -13]], SAFE = [[0, -3], [HIT[0], -5], [0.21, 10], [0.34, 7], [1, 7]], CALM = [[0, -2], [0.08, -4], [0.2, 2], [0.3, 1], [1, 1]];
export default {
  id: "porpoise_lag", kind: "flight", dur: 22,
  labels: { "العجلة الأمامية أولاً": "Nosewheel first", "الرفع": "Lift", "الأنف": "Nose", "يد الطيار": "Hand", "قدرة كاملة": "Full power", "متأخرة": "Late", "ضربة": "Strike" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), ok = p > 0.695, gy = H * 0.6, L = Math.min(W * 0.31, H * 0.42), r = L * 0.0266, X = (s) => lerp(W - L * 0.66, L * 0.4, s), room = gy - L * 0.48;
    const s = ok ? kl(p, [[0.695, 0.17], [0.72, 0.22], [0.96, 0.92], [1, 0.93]]) : kl(p, [[0, 0], [0.09, HIT[0]], [0.11, HIT[0]], [0.27, 0.28], [0.4, HIT[1]], [0.42, HIT[1]], [0.64, HIT[2]], [0.67, 0.78]]), h = ok ? out(s) : high(s), pit = kf(s, ok ? SAFE : NOSE);
    sky(g, 0, 0, W, gy, C); hills(g, 0, gy + 2, W, H * 0.1, C, { k: 2 }); land(g, 0, gy, W, H - gy, C); run(g, 0, gy, W, C, 8 * z);
    // y of the wing's point when the lowest wheel is h over the runway
    const low = (a) => Math.max(sideAt("main_wheel_tire", 0, 0, L, a)[1] + r, sideAt("nose_wheel_tire", 0, 0, L, a)[1] + r * 0.82), Yw = (k, a) => gy - k * room - low(a), y = Yw(h, pit), x = X(s);
    const tr = (f, K, a, b, c, w, o) => { const q = []; for (let i = 0; i <= 70; i++) { const u = lerp(a, b, i / 70); q.push([X(u), gy - f(u) * room - 3 * z]); } if (b > a) line(g, q, c, w, o); };
    tr(high, NOSE, 0, ok ? 0.76 : Math.min(s, 0.76), ok ? alpha(C.power, 0.45) : C.accent, ok ? 2 : 3, ok ? { dash: [6, 5] } : {}); if (ok) tr(out, SAFE, 0.17, s, C.hyd, 3.4);
    HIT.forEach((c, i) => { if (s > c - 0.002 && (!ok || i < 1)) { const n = X(c) + sideAt("nose_wheel_tire", 0, 0, L, -6)[0], k = (5 + i * 3) * z; for (const a of [-2.5, -1.9, -1.25, -0.65]) line(g, [[n + Math.cos(a) * k * 1.4, gy - 2 + Math.sin(a) * k * 1.4], [n + Math.cos(a) * k * 2.6, gy - 2 + Math.sin(a) * k * 2.6]], C.power, 2.2 * z); } });
    // the airplane
    const near = !ok && HIT.some((c) => Math.abs(s - c) < 0.025), last = !ok && s >= HIT[2] - 0.01, hand = kf(s, ok ? CALM : HAND), hi = { elevator: C.accent, ...(near || last ? { nose_wheel_tire: C.power, nose_gear_strut: C.power } : {}), ...(ok ? { spinner: C.hyd } : {}) };
    side(g, x, y, L, pit, C, { prop: true, turn: { elevator: -hand * 2, wing_flaps: ok ? lerp(28, 18, seg(s, 0.3, 0.5)) : 28 }, hi }); T.keep([x - L * 0.36, y - L * 0.15, L, L * 0.3]);
    const up = ok ? 0.9 : s < HIT[0] + 0.01 ? 0 : s < 0.28 ? seg(s, HIT[0], 0.18) * (1 - 0.5 * seg(s, 0.22, 0.28)) : s > HIT[1] && s < 0.6 ? 1.2 * seg(s, HIT[1], 0.48) * (1 - 0.5 * seg(s, 0.54, 0.6)) : 0; if (up > 0.05 && !ok) { arrow(g, x, y - L * 0.13, x, y - L * (0.13 + 0.3 * up), C.ctrl, 4.5 * z, 12 * z); if (s < 0.28 && up > 0.6) T("الرفع", x, y - L * (0.1 + 0.3 * up), { at: "lr", d: 9 * z, c: C.ctrl }); }
    if (p > 0.05 && p < 0.115) T("العجلة الأمامية أولاً", sideAt("nose_wheel_tire", x, y, L, pit)[0], gy - 6 * z, { at: "l", d: 24 * z, c: C.power }); if (last) cross(g, W - 22 * z, 22 * z, 12 * z, C); if (ok && s > 0.24) T("قدرة كاملة", x - L * 0.1, y - L * 0.18, { at: "tb", d: 8, c: C.hyd }); if (p > 0.9) fade(g, seg(p, 0.9, 0.93), () => tick(g, W - 22 * z, 22 * z, 12 * z, C));
    // ---- the chart under it: up is nose up / pull, down is nose down / push
    const c0 = gy + 17 * z, ch = H - c0 - 7 * z, cy = c0 + ch / 2, k = ch / 36; box(g, 6, c0, W - 12, ch, 6, mix(C.bg, C.panel, 0.75), C.line, 1.2); line(g, [[12, cy], [W - 12, cy]], alpha(C.muted, 0.7), 1.2, { dash: [4, 4] });
    const wave = (K, b, c, w, o) => { const q = []; for (let i = 0; i <= 80; i++) { const u = b * i / 80; q.push([X(u), cy - kf(u, K) * k]); } line(g, q, c, w, o); return q[80]; }, e = Math.min(s, 0.78);
    HIT.forEach((c) => { if (s > c - 0.002 && (!ok || c < 0.2)) line(g, [[X(c), c0 + 2], [X(c), c0 + ch - 2]], C.power, 1.6, { dash: [3, 4] }); });
    const a = wave(ok ? SAFE : NOSE, ok ? s : e, C.ctrl, 3.2), b = wave(ok ? CALM : HAND, ok ? s : e, C.accent, 3.2); disc(g, a[0], a[1], 4.5 * z, C.ctrl); disc(g, b[0], b[1], 4.5 * z, C.accent);
    if (s > 0.1) { const R = X(0) + 8 * z; T("الأنف", R, cy - 12 * z, { at: "r", d: 0, c: C.ctrl, mw: W - R - 8 }); T("يد الطيار", R, cy + 12 * z, { at: "r", d: 0, c: C.accent, mw: W - R - 8 }); }
    if (s > 0.13) T("ضربة", X(HIT[0]), c0 + 11 * z, { at: "r", d: 5, c: C.power });
    // the delay: from the moment the nose is highest to the moment the push is strongest
    if (!ok) for (const [u, v] of [[0.21, 0.36], [0.52, 0.7]]) if (s > v) { const Y = cy + 16 * k; line(g, [[X(u), cy - kf(u, NOSE) * k], [X(u), Y]], alpha(C.muted, 0.8), 1.2, { dash: [2, 4] }); arrow(g, X(u), Y, X(v), Y, C.ink, 2.2, 8); if (u < 0.3 || W > 500) T("متأخرة", (X(u) + X(v)) / 2, Y - 2, { at: "t", d: 3, c: C.ink, bg: null, s: 12 }); }
  },
};
