// P080: the soft-field landing, the whole aircraft and its wheels from near by. The main wheels touch first, the elevator keeps the nosewheel up; hard brakes throw the
// weight onto the nosewheel and it digs in; without brakes it rolls on to firm ground.
import { seg, lerp, alpha, mix, split, z1, tags, side, sideAt, line, arrow, sky, poly, label, bar, disc, cross, fade } from "../draw.js";
const kf = (p, k) => { let i = 0; while (i < k.length - 2 && p > k[i + 1][0]) i++; return lerp(k[i][1], k[i + 1][1], seg(p, k[i][0], k[i + 1][0])); };
const SP = [[0, 1], [0.24, 0.8], [0.56, 0.35], [0.6, 0.35], [0.7, 0.04], [0.77, 0.04], [0.8, 0.35], [1, 0.3]], run = (p) => { let s = 0; for (let q = 0; q < p; q += 0.01) s += kf(q, SP) * 0.01; return s; };
export default {
  id: "soft_landing", kind: "flight", dur: 22,
  labels: { "دفة الارتفاع": "Elevator", "القدرة": "Power", "العجلة الأمامية": "Nosewheel", "العجلتان الرئيسيتان": "Main wheels", "الفرامل": "Brakes", "أرض صلبة": "Firm ground", "أرض لينة": "Soft ground" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 2, [A, B] = wide ? split(W, H, 0.42) : [[0, 0, W, H * 0.45], [0, H * 0.45, W, H * 0.55]], z = z1(W, H), T = tags(g, W, H, C, env), soft = mix(C.bg, "#7A5A34", 0.6), firm = mix(C.bg, C.struct, 0.6);
    const pit = kf(p, [[0, 2], [0.2, 6], [0.42, 6.5], [0.55, 0.4], [0.6, 0.4], [0.69, -2.2], [0.76, -2.2], [0.8, 0.4], [0.86, 0.4], [0.94, 0]]), h = kf(p, [[0, 0.8], [0.2, 0.1], [0.27, 0], [1, 0]]), dig = seg(p, 0.6, 0.69) - seg(p, 0.76, 0.8), lm = kf(p, [[0.25, 0], [0.4, 0.35], [0.56, 0.75], [1, 0.75]]) - 0.3 * dig, ln = 0.22 * seg(p, 0.5, 0.56) + 0.78 * dig, sc = run(p), el = kf(p, [[0, -8], [0.2, -20], [0.4, -26], [1, -26]]), end = seg(p, 0.84, 0.97);
    // one picture of the aircraft over the ground at gy: its main wheels at mx; k how far the ground goes in a run, u the unit of the sinking
    const draw = (b, len, mx, gy, k, u, big) => { g.save(); g.beginPath(); g.rect(b[0], b[1], b[2], b[3]); g.clip(); sky(g, b[0], b[1], b[2], b[3], C); const r = len * 0.0266, q = sideAt("main_wheel_tire", 0, 0, len, pit), sm = lm * 8 * u * (1 - seg(p, 0.86, 0.94)), x = mx - q[0], y = gy + sm - h * len * (big ? 0.05 : 0.16) - q[1] - r; const R = b[0] + b[2], D = b[1] + b[3];
      side(g, x, y, len, pit, C, { prop: true, turn: { wing_flaps: 30, elevator: el }, hi: { ...(big ? {} : { elevator: C.accent }), ...(big && ln > 0.05 ? { nose_wheel_tire: dig > 0.3 ? C.power : C.accent } : {}) } }); const n = sideAt("nose_wheel_tire", x, y, len, pit), m = sideAt("main_wheel_tire", x, y, len, pit), nr = r * 0.82, sn = Math.max(0, n[1] + nr - gy), dn = ln > 0.02 ? sn : 0, dm = lm > 0.02 ? sm : 0;
      const top = [[b[0], gy], [n[0] - nr * 1.2, gy - (dig > 0 ? 7 * u * dig : 0)], [n[0] - nr * 0.4, gy + dn], [m[0] - r, gy + dn], [m[0] - r * 0.3, gy + dm], [R, gy + dm]], fx = b[0] + b[2] * 1.05 * end; poly(g, [...top, [R, D], [b[0], D]], soft); if (end > 0) { g.fillStyle = firm; g.fillRect(b[0], gy, fx - b[0], D - gy); } line(g, top, mix(soft, C.ink, 0.4), 1.6);
      for (let i = 0; i < 12; i++) { const X = b[0] + ((i * 0.0871 + sc * k) % 1.08) * b[2] - 8; if (X < fx + 6 || X > R) continue; for (const d of [-3, 0, 3]) line(g, [[X, gy + 3 * u], [X + d * u, gy - (5 + (i % 3) * 2) * u]], mix(C.bg, C.hyd, 0.62), 1.5); }
      g.restore(); return { x, y, n, m, r, nr, dn, dm, fx }; };
    const la = Math.min(A[2] * 0.74, A[3] * 1.75), ga = A[1] + A[3] * (wide ? 0.72 : 0.87), a = draw(A, la, A[0] + A[2] * 0.44, ga, 5, 0.7 * z), lb = B[2] * 2.5, gb = B[1] + B[3] * (wide ? 0.68 : 0.7), q = draw(B, lb, B[0] + B[2] * 0.7, gb, 3.4, z, true);
    line(g, wide ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 3); T.keep([a.x - la * 0.36, a.y - la * 0.12, la, la * 0.26]);
    // the load that each wheel presses into the ground with
    const ld = (P, d, l, c) => { if (l > 0.05) arrow(g, P[0], gb + d + 3, P[0], gb + d + 6 + l * 40 * z, c, 4, 12); }; ld(q.m, q.dm, lm, C.accent); ld(q.n, q.dn, ln, dig > 0.3 ? C.power : C.accent);
    if (dig > 0.05) { disc(g, q.m[0], q.m[1], q.r * 0.42, alpha(C.accent, dig), C.ink, 1.5); fade(g, dig, () => cross(g, B[0] + B[2] - 20 * z, B[1] + 22 * z, 12 * z, C)); }
    // the power, a little of it
    const pw = kf(p, [[0, 0.26], [0.34, 0.26], [0.42, 0.06], [0.78, 0.06], [0.84, 0.3], [1, 0.3]]), px = A[0] + 12, py = A[1] + 30 * z; bar(g, px, py, 76 * z, 13 * z, pw, C, { c: C.ctrl }); label(g, env.t("القدرة"), px + 38 * z, py - 12 * z, { s: T.fs, w: 600, c: C.ctrl }); T.keep([px, py - 24 * z, 80 * z, 40 * z]);
    const e = sideAt("elevator", a.x, a.y, la, pit); if (p < 0.6 || p > 0.8) { line(g, [[e[0], A[1] + 24 * z], e], alpha(C.accent, 0.7), 1.3); T("دفة الارتفاع", e[0], A[1] + 14 * z, { at: "c", c: C.accent }); };
    const nm = (t, P, c) => { line(g, [[P[0], B[1] + 24 * z], P], alpha(c, 0.75), 1.3); T(t, P[0], B[1] + 14 * z, { at: "c", c, mw: B[2] * 0.46 }); };
    if (p > 0.26 && p < 0.5) nm("العجلتان الرئيسيتان", q.m, C.ink); if (p > 0.3 && p < 0.8) nm("العجلة الأمامية", q.n, dig > 0.3 ? C.power : C.accent);
    if (dig > 0.5) nm("الفرامل", q.m, C.accent); if (p > 0.92) T("أرض صلبة", B[0] + B[2] * 0.4, B[1] + B[3] - 16 * z, { at: "c" }); else if (p < 0.24) T("أرض لينة", B[0] + B[2] * 0.4, B[1] + B[3] - 16 * z, { at: "c" });
  },
};
