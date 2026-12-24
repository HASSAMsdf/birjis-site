// P079: soft ground. The wheels sink, the yoke is held back, the nosewheel comes up first, the weight goes from the wheels to the wings, the aircraft
// leaves the ground at its lowest speed, stays low to gather speed and only then climbs. The ghost climbs at once and settles back.
import { seg, lerp, alpha, mix, z1, tags, side, sideAt, line, arrow, sky, hills, poly, label, rr, box, disc, fade } from "../draw.js";
const kf = (p, k) => { let i = 0; while (i < k.length - 2 && p > k[i + 1][0]) i++; return lerp(k[i][1], k[i + 1][1], seg(p, k[i][0], k[i + 1][0])); };   // values at places along the run, eased between
const SP = [[0, 0.1], [0.17, 0.14], [0.36, 0.42], [0.5, 0.55], [0.68, 0.56], [0.84, 0.84], [1, 0.84]], run = (p) => { let s = 0; for (let q = 0; q < p; q += 0.01) s += kf(q, SP) * 0.01; return s; };
export default {
  id: "soft_takeoff", kind: "flight", dur: 22,
  labels: { "العجلة الأمامية": "Nosewheel", "دفة الارتفاع": "Elevator", "الرفع": "Lift", "التأثير الأرضي": "Ground effect", "صعود مبكر": "Early climb", "الوزن على الجناحين": "Weight on the wings", "على العجلات": "On the wheels", "السرعة": "Airspeed", "المقود": "Yoke", "الخانق": "Throttle" },
  facts: ["speed.vy_sl"],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), bh = 78 * z, gy = H - bh - 24 * z, len = Math.min(W * 0.72, gy * 1.35), x = W * 0.4, r = len * 0.0266, soft = mix(C.bg, "#7A5A34", 0.6);
    const pit = kf(p, [[0, 0], [0.17, 0], [0.27, 5.5], [0.45, 6], [0.5, 8], [0.7, 8], [0.76, 2], [0.86, 2], [0.94, 9]]), w = kf(p, [[0, 0.06], [0.17, 0.08], [0.36, 0.5], [0.5, 1], [1, 1]]), hgt = kf(p, [[0, 0], [0.45, 0], [0.5, 0.05], [0.74, 0.07], [0.86, 0.07], [1, 0.37]]) * gy, sink = (1 - w) * 7 * z, v = kf(p, SP) - 0.2 * kf(p, [[0.52, 0], [0.65, 1], [0.69, 1], [0.71, 0]]), sc = run(p) * W * 6;
    sky(g, 0, 0, W, H - bh, C); hills(g, 0, gy + 1, W, 34 * z, C, { c: mix(C.bg, C.hyd, 0.16) }); const ge = len * 0.44, gz = g.createLinearGradient(0, gy, 0, gy - ge), on = 0.6 * seg(p, 0.51, 0.55) + 0.4 * seg(p, 0.7, 0.75); gz.addColorStop(0, alpha(C.sys, 0.62 * on)); gz.addColorStop(0.7, alpha(C.sys, 0.34 * on)); gz.addColorStop(1, alpha(C.sys, 0)); g.fillStyle = gz; g.fillRect(0, gy - ge, W, ge);   // the ground effect: strong at the ground, fading out above the wing
    // the aircraft on its main wheels (the point under them is found from the picture itself)
    const put = (X, lift, a, o) => { const m = sideAt("main_wheel_tire", 0, 0, len, a), y = gy + (lift > 0 ? 0 : sink) - lift - m[1] - r; side(g, X, y, len, a, C, { prop: true, turn: { wing_flaps: 10, ...o.turn }, ...o }); return y; };
    // the wrong way: it climbs at once, slows down and settles back (the right one waits, faint)
    const u = seg(p, 0.53, 0.66), tr = seg(p, 0.515, 0.54) * (1 - seg(p, 0.69, 0.71)), F0 = 0.05 * gy, gh = (k) => F0 * (1 - k) + Math.sin(k * Math.PI) * gy * 0.42, ga = lerp(12, 5, u);
    const el = kf(p, [[0, -24], [0.27, -20], [0.5, -12], [0.6, 0], [0.85, 0], [0.94, -8]]), opt = { turn: { wing_flaps: 10, elevator: el }, hi: p < 0.5 ? { elevator: C.accent } : {} }; let y = 0; fade(g, Math.max(0.12, 1 - tr), () => { y = put(x, hgt, pit, opt); });
    fade(g, tr, () => { const q = []; for (let i = 0; i <= 24; i++) { const k = u * i / 24; q.push([x + (u - k) * W * 0.62, gy - gh(k)]); } line(g, q, C.power, 2.6, { dash: [6, 5] }); put(x, gh(u) + 0.01, ga, { edge: C.power }); });
    // soft ground with the ruts the wheels leave behind (the aircraft goes to the left)
    const n = sideAt("nose_wheel_tire", x, y, len, pit), m = sideAt("main_wheel_tire", x, y, len, pit), dn = hgt > 0 ? 0 : Math.max(0, n[1] + r * 0.8 - gy), dm = hgt > 0 ? 0 : sink, past = seg(p, 0.45, 0.5), rx = m[0] + past * (sc - run(0.45) * W * 6);
    poly(g, [[0, gy], [n[0] - r, gy], [n[0], gy + dn], [m[0] - r, gy + dn], [m[0], gy + dm], [W, gy + (past ? 0 : dm)], [W, H - bh], [0, H - bh]], soft); line(g, [[0, gy], [n[0] - r, gy], [n[0], gy + dn], [m[0] - r, gy + dn], [m[0], gy + dm], [W, gy + (past ? 0 : dm)]], mix(soft, C.ink, 0.35), 1.6);
    for (let i = 0; i < 13; i++) { const X = ((i * 61.3 * z + sc) % (W + 30)) - 15; for (const d of [-3, 0, 3]) line(g, [[X, gy + 4 * z], [X + d * z, gy - (7 + (i % 3) * 2) * z]], mix(C.bg, C.hyd, 0.62), 1.5); }
    // the lift on the wing and the load on the wheels
    const wv = w - 0.45 * seg(u, 0.9, 1) * tr, wg = sideAt("wing", x, y, len, pit), L = w * 50 * z; if (L > 5 && tr < 0.5) arrow(g, wg[0], wg[1] - 6, wg[0], wg[1] - 6 - L, C.hyd, 3.4, 11); if (hgt === 0) { const nl = (1 - seg(p, 0.16, 0.25)) * 11 * z, ml = (1 - w) * 20 * z; if (nl > 3) arrow(g, n[0], gy + dn + 1, n[0], gy + dn + 3 + nl, C.accent, 2.6, 7); if (ml > 3) arrow(g, m[0], gy + dm + 1, m[0], gy + dm + 1 + ml, C.accent, 2.6, 8); }
    T.keep([x - len * 0.36, y - len * 0.12, len, len * 0.24]); T.keep([0, 0, 130 * z, 70 * z]); g.fillStyle = C.bg; g.fillRect(0, H - bh, W, bh);
    if (p < 0.36) { T("العجلة الأمامية", n[0], n[1] - r, { at: "T", d: len * 0.12, lead: true, c: C.accent }); const e = sideAt("elevator", x, y, len, pit); T("دفة الارتفاع", e[0], e[1], { at: "T", d: len * 0.09, lead: true, c: C.accent }); } if (p > 0.38 && p < 0.52) T("الرفع", wg[0], wg[1] - 6 - L, { at: "rt", d: 12, c: C.hyd });
    if (tr > 0.5 && u > 0.8) T("صعود مبكر", x - len * 0.1, gy - gh(u) - len * 0.36, { at: "t", d: 6, c: C.power }); if (p > 0.55) { T("التأثير الأرضي", W - 62 * z, H - bh - 12 * z, { at: "c", c: C.sys }); arrow(g, W - 9 * z, gy - ge * 0.45, W - 9 * z, gy - ge * 0.95, C.sys, 2.4, 8); arrow(g, W - 9 * z, gy - ge * 0.45, W - 9 * z, gy - 2, C.sys, 2.4, 8); }
    // the pilot's hands: the panel is on the left like the nose; the yoke comes back to the right, the throttle goes in to the left
    const px = 12, ctl = (Y, v, name, c, yoke) => { const X = px + (16 + 34 * v) * z; box(g, px, Y - 12 * z, 7 * z, 24 * z, 2, mix(C.panel, C.struct, 0.6), C.muted, 1.2); line(g, [[px + 7 * z, Y], [X, Y]], C.muted, 3.4 * z, { cap: "butt" }); if (yoke) box(g, X, Y - 11 * z, 7 * z, 22 * z, 3, c, C.ink, 1.2); else disc(g, X + 3 * z, Y, 7 * z, c, C.ink, 1.2); label(g, env.t(name), px + 72 * z, Y, { s: T.fs, w: 600, c, a: "left" }); };
    ctl(22 * z, Math.max(-el / 24, tr * (0.95 - 0.5 * u)), "المقود", C.accent, true); ctl(52 * z, 1 - seg(p, 0.16, 0.24) * 0.96 - 0.25 * (1 - seg(p, 0.16, 0.24)), "الخانق", C.ctrl);
    // the weight goes from the wheels (right) to the wings (left); the speed under it, with the climb speed marked
    const bx = 12, bw = W - 24, h = 11 * z, y1 = H - bh + 24 * z, y2 = H - 15 * z, F = T.fs, bar = (X, Y, l, c) => { if (l > 1) { rr(g, X, Y, l, h, 3); g.fillStyle = c; g.fill(); } }; bar(bx, y1, bw, alpha(C.accent, 0.8)); bar(bx, y1, bw * wv, C.hyd); line(g, [[bx + bw * wv, y1 - 3], [bx + bw * wv, y1 + h + 3]], C.ink, 2.4);
    label(g, env.t("الوزن على الجناحين"), bx, y1 - 11 * z, { s: F, w: 600, c: C.hyd, a: "left" }); label(g, env.t("على العجلات"), bx + bw, y1 - 11 * z, { s: F, w: 600, c: C.accent, a: "right" });
    bar(bx, y2, bw, C.line); bar(bx, y2, bw * v, tr > 0.5 ? C.power : C.ctrl); const cx = bx + bw * 0.84; line(g, [[cx, y2 - 4], [cx, y2 + h + 3]], C.ink, 2.4); label(g, env.t("السرعة"), bx, y2 - 10 * z, { s: F, w: 600, c: C.ctrl, a: "left" }); label(g, "VY " + env.fact("speed.vy_sl"), cx, y2 - 10 * z, { s: F, c: C.ink });
  },
};
