// P217: the wind arrow casts two shadows, one on a ruler along the runway and one on a ruler across it. A clock beside it is filled by the wind's angle read as minutes: the share of the clock against the
// true share of the wind. Equal up to thirty degrees, a little too much after that; past the wing the shadow along the runway turns into a tailwind; from the runway's other end it is a headwind again.
import { cl, seg, lerp, alpha, mix, z1, tags, top, runTop, land, wind, line, arrow, poly, disc, box, label, PI2, D2R } from "../draw.js";
const ANG = (p) => 30 * seg(p, 0.17, 0.28) + 30 * seg(p, 0.39, 0.5) + 90 * seg(p, 0.6, 0.72);
export default {
  id: "clock_shadow", kind: "diagram", dur: 22,
  labels: { "الريح": "Wind", "أمامي": "Headwind", "خلفي": "Tailwind", "مستعرض": "Crosswind", "بالساعة": "By the clock", "الحقيقي": "True part", "الزاوية دقائق": "Angle as minutes" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, z = z1(W, H), T = tags(g, W, H, C, env), pw = W * (wide ? 0.58 : 0.655), R = Math.min(pw * 0.36, H * 0.31), cx = pw * 0.55, cy = Math.max(R + Math.max(27, 28 * z), H * 0.42), b = ANG(p), turn = seg(p, 0.8, 0.88), s = Math.sin(b * D2R), c = Math.cos(b * D2R), len = R * 0.62, ax = cx - R - 21 * z, ry = cy + R + 20 * z;
    // the runway from above, the airplane in the middle, the moving air
    g.save(); g.beginPath(); g.rect(0, 0, pw, H); g.clip(); land(g, 0, -4, pw, H + 8, C); runTop(g, cx, cy, H * 1.5, len * 0.6, 0, C, { bars: false }); wind(g, [0, 0, pw, H], Math.atan2(c, -s), p * 1300 * z, alpha(C.sys, 0.28), { n: 15, len: 15 }); g.restore();
    g.beginPath(); g.arc(cx, cy, R, 0, PI2); g.strokeStyle = alpha(C.ink, 0.28); g.lineWidth = 1.2; g.stroke(); line(g, [[cx - R, cy], [cx + R, cy]], alpha(C.ink, 0.45), 1.3, { dash: [3, 5] });
    top(g, cx, cy, len, 180 * turn, C, turn > 0.02 && turn < 0.98 ? {} : { hi: b > 88 && b < 175 && p < 0.79 ? { wing: C.caution } : {} });
    // the wind arrow ends at the airplane; its two shadows lie on the two rulers
    const tx = cx + R * s, ty = cy - R * c, tail = (c < 0 ? 1 : 0) * (turn > 0.5 ? -1 : 1), back = turn > 0.5 ? c > 0 : c < 0, k = back ? C.power : C.hyd;
    line(g, [[tx, ty], [ax, ty]], alpha(k, 0.7), 1.3, { dash: [4, 4] }); line(g, [[tx, ty], [tx, ry]], alpha(C.accent, 0.7), 1.3, { dash: [4, 4] });
    for (const q of [[[ax, cy - R], [ax, cy + R]], [[cx - R, ry], [cx + R, ry]]]) line(g, q, alpha(C.ink, 0.35), 2); line(g, [[ax - 5 * z, cy], [ax + 5 * z, cy]], C.ink, 2); line(g, [[cx, ry - 5 * z], [cx, ry + 5 * z]], C.ink, 2);
    if (Math.abs(c) > 0.02) line(g, [[ax, cy], [ax, ty]], k, 8 * z, { cap: "butt" }); if (s > 0.02) line(g, [[cx, ry], [tx, ry]], C.accent, 8 * z, { cap: "butt" }); arrow(g, tx, ty, cx + (tx - cx) * 0.1, cy + (ty - cy) * 0.1, C.sys, 5 * z, 15 * z);
    line(g, [[pw, 0], [pw, H]], C.line, 1.5);
    // the clock filled by the angle, one degree a minute, and the two shares
    const kx = pw + (W - pw) / 2, kr = Math.min((W - pw) * 0.36, H * 0.17), ky = kr + (wide ? 40 : 64) * z, m = b > 90 ? 180 - b : b, f = Math.min(1, m / 60); disc(g, kx, ky, kr, mix(C.panel, C.bg, 0.4), C.muted, 2); if (f > 0) { g.beginPath(); g.moveTo(kx, ky); g.arc(kx, ky, kr * 0.9, -Math.PI / 2, -Math.PI / 2 + PI2 * f); g.closePath(); g.fillStyle = alpha(C.ctrl, 0.55); g.fill(); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI2, r0 = i % 3 ? 0.88 : 0.78; line(g, [[kx + Math.sin(a) * kr * r0, ky - Math.cos(a) * kr * r0], [kx + Math.sin(a) * kr * 0.97, ky - Math.cos(a) * kr * 0.97]], C.ink, i % 3 ? 1.2 : 2.2); } const ha = f * PI2; line(g, [[kx, ky], [kx + Math.sin(ha) * kr * 0.8, ky - Math.cos(ha) * kr * 0.8]], C.ctrl, 3.4 * z); disc(g, kx, ky, 3.5 * z, C.ink);
    const bw = (W - pw) * 0.84, bx = kx - bw / 2, by = ky + kr + (wide ? 34 : 42) * z, bh = 13 * z, gap = (wide ? 44 : 52) * z, o = { s: T.fs, w: 600, mw: W - pw - 8 }; label(g, env.t("الزاوية دقائق"), kx, (wide ? 18 : 38) * z, { ...o, c: C.ink });
    [["بالساعة", f, C.ctrl], ["الحقيقي", s, C.accent]].forEach(([n, v, col], i) => { const y = by + i * gap; label(g, env.t(n), kx, y, { ...o, c: col }); box(g, bx, y + 10 * z, bw, bh, 3, mix(C.panel, C.bg, 0.4), C.muted, 1.2); g.fillStyle = col; g.fillRect(bx + 1, y + 10 * z + 1, (bw - 2) * v, bh - 2); });
    if (f - s > 0.03) { const y = by + gap + 10 * z; g.fillStyle = alpha(C.ctrl, 0.35); g.fillRect(bx + 1 + (bw - 2) * s, y + 1, (bw - 2) * (f - s), bh - 2); line(g, [[bx + 1 + (bw - 2) * f, by + 10 * z], [bx + 1 + (bw - 2) * f, y + bh]], C.ctrl, 1.5, { dash: [3, 3] }); }
    // the names
    T.keep([pw, 0, W - pw, H]); T("الريح", tx, ty, { at: b < 20 ? "r" : b < 75 ? "tb" : "rb", d: 9, c: C.sys, w: 700, mw: pw * 0.4 }); if (Math.abs(c) > 0.2) T(back ? "خلفي" : "أمامي", ax, c > 0 ? cy - R - 4 : cy + R + 4, { at: c > 0 ? "t" : "r", d: c > 0 ? 1 : 6, c: k, w: 700 }); if (s > 0.2) T("مستعرض", (cx + tx) / 2, ry, { at: "b", d: 7, c: C.accent, w: 700 });
  },
};
