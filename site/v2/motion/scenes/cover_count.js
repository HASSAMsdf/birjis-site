// E024: what goes on an aircraft for storage must come off it, all of it. On the real aircraft (its cowling seen through) each cover, plug and lock goes on and is written on the list; weeks later each one comes off and is
// ticked. The list ends one short: the cover still on the pitot tube is found by the count, not by luck. The covers are our own marks on the 3D aircraft.
import { seg, lerp, alpha, mix, z1, tags, line, box, disc, poly, label, badge, cross, tick, fade } from "../draw.js";
const CT = [-0.09, 1.53, 0], SZ = [7.97, 1.53, 1.82], FOV = 28, DIR = [0.7, 0.26, -1], KK = 1.06, dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), unit = (a) => { const n = Math.hypot(...a); return a.map((v) => v / n); };
const rect = (W, H) => (W / H > 1.35 ? [0, 0, W * 0.62, H] : [0, 0, W, H * 0.55]);
// a place of the aircraft (metres: forward, up, right) on the picture
const proj = (b) => { const A = b[2] / b[3], h = Math.tan(FOV * Math.PI / 360), d = unit(DIR), r = Math.max(SZ[1] / 2 / h, Math.max(SZ[0], SZ[2]) / 2 / h / A, Math.hypot(...SZ) * 0.42 / h / Math.max(1, A)) * KK + Math.min(SZ[0], SZ[2]) / 2, rt = unit([d[2], 0, -d[0]]), up = [d[1] * rt[2] - d[2] * rt[1], d[2] * rt[0] - d[0] * rt[2], d[0] * rt[1] - d[1] * rt[0]]; return (q) => { const w = q.map((v, i) => v - CT[i]), m = r - dot(w, d); return [b[0] + (dot(w, rt) / (m * h * A) + 1) / 2 * b[2], b[1] + (1 - dot(w, up) / (m * h)) / 2 * b[3]]; }; };
// the pieces in the order of the list: name, place, when it goes on, when it comes off
const IT = [["أغطية مداخل الهواء", [3.82, 1.37, -0.33], 0.02, 0.48], ["سدادات التجفيف", [3.38, 1.45, -0.42], 0.06, 0.525], ["غطاء أنبوب بيتو", [2.085, 1.83, -2.75], 0.1, 0.86], ["غطاء الفتحة الساكنة", [2.74, 1.02, -0.545], 0.14, 0.57], ["قفل دفة الاتجاه", [-3.02, 1.95, 0], 0.18, 0.615]];
const on = (p, i) => seg(p, IT[i][2], IT[i][2] + 0.03) * (1 - seg(p, IT[i][3], IT[i][3] + 0.035)), ENG = ["crankcase", "cylinder_assembly", "rocker_box_cover", "intake_pipe"];
export default {
  id: "cover_count", kind: "model", dur: 22, three: "aircraft", rect,
  labels: { "أغطية مداخل الهواء": "Air inlet covers", "سدادات التجفيف": "Desiccant plugs", "غطاء أنبوب بيتو": "Pitot tube cover", "غطاء الفتحة الساكنة": "Static port cover", "قفل دفة الاتجاه": "Rudder gust lock", "رُكّب": "On", "أُزيل": "Off", "ما زال مركّباً": "Still on", "حشرات": "Insects" },
  facts: [],
  view: (p, C) => ({ ghost: ["cowling_baffling"], solid: ENG, glow: on(p, 1) > 0.5 ? { spark_plug: C.accent } : {}, cam: { fit: ["propeller", "rudder"], dir: DIR, k: KK, fov: FOV } }),
  over(g, W, H, p, C, env) {
    const A = rect(W, H), P = proj(A), z = z1(W, H), T = tags(g, W, H, C, env), wide = A[2] < W, u = Math.hypot(...[0, 1].map((i) => P([0, 1, 0])[i] - P([0, 2, 0])[i])), find = seg(p, 0.7, 0.74) * (1 - seg(p, 0.86, 0.88)), en = env.lang === "en";
    // the pieces themselves; each carries its number on the list
    IT.forEach(([n, q, a, b], i) => { const v = on(p, i), off = p > b, [x, y] = P(q), dy = (1 - v) * (off ? 34 : -26) * z, c = i === 2 && find > 0.3 ? C.power : C.accent; if (v < 0.02) return; fade(g, v, () => { g.save(); g.translate(0, dy);
      if (i === 0) for (const e of [q, [3.82, 1.37, 0.3]]) { const [X, Y] = P(e); g.beginPath(); g.ellipse(X, Y, u * 0.1, u * 0.09, 0, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 1.2; g.strokeStyle = C.bg; g.stroke(); }
      if (i === 2) { const s = P([2.24, 1.83, -2.75]), t = P([1.9, 1.85, -2.75]); line(g, [s, t], c, Math.max(6, u * 0.11)); poly(g, [[x - 3 * z, y], [x + 3 * z, y], [x + 6 * z, y + 22 * z], [x + 1 * z, y + 18 * z], [x - 4 * z, y + 22 * z]], c); }
      if (i === 3) disc(g, x, y, u * 0.09, c, C.bg, 1.2); if (i === 4) { line(g, [P([-2.72, 1.86, -0.05]), P([-3.42, 1.86, -0.05])], c, Math.max(5, u * 0.1)); }
      g.restore(); }); const o = [[-13, -15], [6, -26], [15, 4], [4, 21], [-14, -10]][i]; if (v > 0.6) badge(g, String(i + 1), x + o[0] * z, y + o[1] * z, 8.5 * z, C, c); });
    // weeks go by: insects look for a hole and find none
    const wk = seg(p, 0.25, 0.28) * (1 - seg(p, 0.42, 0.45)); if (wk > 0.02) { g.fillStyle = alpha(C.bg, 0.4 * wk * (0.5 - 0.5 * Math.cos(p * 190))); g.fillRect(...A); fade(g, wk, () => { [IT[2][1], IT[0][1], IT[3][1], IT[1][1]].forEach((q, i) => { const [x, y] = P(q), a = p * 60 + i * 2, r = (17 + 7 * Math.sin(p * 90 + i)) * z, X = x + Math.cos(a) * r * 1.3, Y = y + Math.sin(a) * r; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(X + s * 5.5 * z, Y - 4 * z, 6 * z, 2.8 * z, s * 0.6, 0, 7); g.fillStyle = alpha(C.sys, 0.75); g.fill(); g.lineWidth = 1; g.strokeStyle = C.bg; g.stroke(); } disc(g, X, Y, 4 * z, C.ink, C.bg, 1.2); if (i === 0) T("حشرات", x + 20 * z, y + 6 * z, { at: "r", d: 10 * z }); }); }); }
    if (find > 0.3) { const [x, y] = P(IT[2][1]); disc(g, x, y + 6 * z, (20 + 3 * Math.sin(p * 120)) * z, null, C.power, 3 * z); T.keep([x - 23 * z, y - 17 * z, 46 * z, 46 * z]); T("ما زال مركّباً", x, y + 28 * z, { at: "br", d: 4, c: C.power }); }
    // the list: when it went on, when it came off
    const L = wide ? [A[2] + 10 * z, H * 0.14, W - A[2] - 20 * z, H * 0.72] : [10 * z, A[3] + 4, W - 20 * z, H - A[3] - 10], h = L[3] / 5.9, X = (v) => (en ? L[0] + v : L[0] + L[2] - v), cw = 40 * z, c1 = X(L[2] - cw * 1.6), c2 = X(L[2] - cw * 0.55), full = p > 0.9; box(g, ...L, 8, mix(C.panel, C.ink, 0.06), full ? C.hyd : C.muted, full ? 2 : 1.4);
    for (const [t, x] of [["رُكّب", c1], ["أُزيل", c2]]) label(g, env.t(t), x, L[1] + h * 0.5, { s: 12, c: C.muted, mw: cw }); IT.forEach(([n, , a, b], i) => { const y = L[1] + h * (1.35 + i), v = p > a + 0.02, o = p > b + 0.02, now = (p > a - 0.005 && p < a + 0.035) || (p > b - 0.005 && p < b + 0.04), miss = i === 2 && find > 0.3; line(g, [[L[0] + 8, y - h / 2], [L[0] + L[2] - 8, y - h / 2]], C.line, 1); if (now || miss) box(g, L[0] + 4, y - h * 0.44, L[2] - 8, h * 0.88, 5, alpha(miss ? C.power : C.accent, 0.16), miss ? C.power : C.accent, 1.4);
      badge(g, String(i + 1), X(16 * z), y, 8.5 * z, C, v ? (o ? C.muted : miss ? C.power : C.accent) : C.line); if (v) label(g, env.t(n), X(30 * z), y, { s: T.fs, w: 600, a: en ? "left" : "right", c: o ? C.muted : C.ink, mw: L[2] - cw * 2.2 - 32 * z }); v ? tick(g, c1, y, 7 * z, C, C.accent) : disc(g, c1, y, 7 * z, null, C.line, 1.5); o ? tick(g, c2, y, 7 * z, C) : miss ? cross(g, c2, y, 7 * z, C) : disc(g, c2, y, 7 * z, null, C.line, 1.5); });
  },
};
