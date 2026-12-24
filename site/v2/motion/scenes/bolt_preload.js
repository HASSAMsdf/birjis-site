// E031: what a torque wrench really does. The nut stretches the bolt like a spring and the bolt squeezes the parts (preload). Most of the torque goes to friction; with oiled threads the same reading
// stretches the bolt more; over its elastic limit it stays long and thin. The stretch is drawn larger than life; the shares of the bar say "more" and "less", not a measured value.
import { seg, lerp, alpha, mix, split, fit, z1, tags, dial, line, box, arrow, poly, disc, nut, spring, at, D2R } from "../draw.js";
export default {
  id: "bolt_preload", kind: "diagram", dur: 22,
  labels: { "الشد المسبق": "Preload", "احتكاك تحت الصامولة": "Friction under nut", "احتكاك الأسنان": "Thread friction", "العزم": "Torque", "الاستطالة": "Stretch", "أسنان جافة": "Dry threads", "أسنان مزيّتة": "Oiled threads", "فراغ": "Gap", "بقي طويلاً": "Stays longer", "البرغي": "Bolt" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const S = W / H > 2, [A, B] = S ? split(W, H, 0.55) : [[0, 0, W, H * 0.56], [0, H * 0.56, W, H * 0.44]], z = z1(W, H), T = tags(g, W, H, C, env), wide = S, F = fit(A, 196, 100, 4), { X, Y, s } = F;
    const t = seg(p, 0.17, 0.3), oil = seg(p, 0.54, 0.6), un = seg(p, 0.57, 0.6), re = seg(p, 0.61, 0.7), ov = seg(p, 0.76, 0.86), off = seg(p, 0.9, 0.97), show = seg(p, 0.38, 0.44), loose = 1 - t;
    // how far the bolt is stretched (units), how far the nut stands off the parts
    const el = Math.max(p < 0.57 ? 8 * t : lerp(8, 0, un) + 13 * re, 0) + 12 * ov - 13 * off, gap = 3.5 * loose + 5 * off, q = p < 0.57 ? t : Math.max(1 - un, re) - off, sh = loose * 2.6 * Math.sin(p * 420 + 1), neck = ov, met = mix(C.panel, C.struct, 0.75), pl = mix(C.panel, C.struct, 0.36);
    line(g, wide ? [[B[0], 12], [B[0], H - 12]] : [[12, B[1]], [W - 12, B[1]]], C.line, 1);
    // the two parts, cut open
    [[38, sh], [76, -sh]].forEach(([x, d], i) => { for (const [y, h] of [[10, 33], [61, 29]]) { box(g, X(x) + 0.8, Y(y + d), 38 * s - 1.6, h * s, 1, i ? mix(pl, C.ctrl, 0.25) : pl, C.muted, 1.2); g.save(); g.beginPath(); g.rect(X(x) + 1, Y(y + d), 38 * s - 2, h * s); g.clip(); for (let k = -3; k < 12; k++) line(g, [[X(x + k * 6), Y(y + d + h)], [X(x + k * 6 + h), Y(y + d)]], alpha(C.ink, 0.13), 1); g.restore(); } });
    // the bolt: its head on the left, the shank with a spring in it, the thread, the nut on the right
    const nx = 114 + gap, end = 150 + el, m = X(76), yc = Y(52), hw = 8 * s, nk = (x) => hw * (1 - 0.34 * neck * Math.exp(-(((x - 88) / 11) ** 2))), up = [], dn = []; for (let x = 38; x <= end; x += 2) { up.push([X(x), yc - nk(x)]); dn.unshift([X(x), yc + nk(x)]); }
    poly(g, [...up, ...dn], mix(C.panel, C.struct, 0.55), C.ink, 1.3); poly(g, [[X(38), Y(33)], [X(26), Y(33)], [X(21), Y(39)], [X(21), Y(65)], [X(26), Y(71)], [X(38), Y(71)]], met, C.ink, 1.3); const hot = mix(C.accent, C.power, neck);
    spring(g, X(39), yc, X(nx), yc, 9, hw * (0.62 - 0.2 * neck), mix(C.muted, hot, Math.min(1, el / 6)), 2.2 * z); for (let x = nx + 21; x < end - 1; x += 3) line(g, [[X(x), yc - hw], [X(x + 1.6), yc + hw]], alpha(C.ink, 0.55), 1.1);
    box(g, X(nx), Y(31), 20 * s, 42 * s, 2, met, C.ink, 1.3); for (const y of [44.5, 59.5]) line(g, [[X(nx + 1), Y(y)], [X(nx + 19), Y(y)]], alpha(C.ink, 0.5), 1.2);
    if (oil > 0) for (let i = 0; i < 4; i++) for (const y of [44, 60]) disc(g, X(nx + 3 + i * 5), Y(y), 1.7 * s * oil, C.fuel);
    // friction: under the face of the nut and between the threads
    if (show > 0.02 && ov < 0.5) { const c = alpha(C.sys, show * (1 - ov)), w = lerp(3.4, 2, oil) * z; for (const [a, b] of [[32, 43], [61, 72]]) line(g, [[X(nx), Y(a)], [X(nx), Y(b)]], c, w * 1.5); for (const y of [44, 60]) line(g, Array.from({ length: 9 }, (_, i) => [X(nx + 2 + i * 2), Y(y + (i % 2 ? 1 : -1))]), c, w); }
    // what squeezes the parts, and the bolt's own length against its first length
    if (q > 0.05 && ov < 0.9) for (const y of [22, 80]) for (const k of [-1, 1]) arrow(g, m + k * 36 * s, Y(y), m + k * (36 - (10 + 18 * q * el / 8 * 0.8)) * s, Y(y), C.hyd, 3.4 * z, 10 * z);
    line(g, [[X(150), Y(38)], [X(150), Y(92)]], alpha(C.ink, 0.75), 1.4, { dash: [4, 4] }); if (oil > 0.3 && p < 0.76) line(g, [[X(158), Y(46)], [X(158), Y(86)]], alpha(C.accent, 0.8), 1.4, { dash: [4, 4] });
    if (el > 2) { line(g, [[X(150), Y(82)], [X(end), Y(82)]], hot, 3.4 * z); line(g, [[X(end), Y(62)], [X(end), Y(86)]], hot, 1.6); T(off > 0.8 ? "بقي طويلاً" : "الاستطالة", X(150 + el / 2), Y(88), { at: "b", d: 0, c: hot }); }
    if (loose > 0.9) { for (const [a, b] of [[31, 43], [61, 73]]) { g.fillStyle = alpha(C.power, 0.45); g.fillRect(X(114), Y(a), gap * s, (b - a) * s); } T("فراغ", X(nx + 9), Y(31), { at: "tT", d: 6, c: C.power }); T("البرغي", X(29), Y(71), { at: "b", d: 5 }); } if (q > 0.8 && p < 0.37) T("الشد المسبق", m, Y(80), { at: "b", d: 10 * z, c: C.hyd });
    if (show > 0.6 && p < 0.76) T(oil > 0.5 ? "أسنان مزيّتة" : "أسنان جافة", X(nx + 20), Y(35), { at: "r", d: 7, c: oil > 0.5 ? C.fuel : C.sys });
    // the wrench seen from above: clockwise tightens; its gauge; the share of the torque that reaches the bolt
    const vis = show * (1 - ov), bh = 20 * z, by = B[1] + B[3] - bh - 26 * z, cy = B[1] + lerp(B[3], by - B[1], vis) * 0.54, tq = 0.6 * (p < 0.57 ? t : Math.max(1 - un, re)) + 0.36 * ov - 0.96 * off, a = (-24 + 28 * t - 20 * un + 24 * re + 14 * ov - 22 * off) * D2R, L = B[2] * 0.47, wx = B[0] + 40 * z, R = Math.min(34 * z, B[2] * 0.14, (by - B[1]) * 0.36);
    at(wx, cy, a, () => { line(g, [[12 * z, 0], [L, 0]], C.struct, 8 * z); line(g, [[L * 0.74, 0], [L, 0]], mix(C.struct, C.ink, 0.4), 12 * z); disc(g, 0, 0, 20 * z, C.struct, C.ink, 1.4); nut(g, 0, 0, 13 * z, 0.4, C, C.ink); if (tq > 0.05 && off < 0.1) arrow(g, L * 0.87, -32 * z, L * 0.87, -8 * z, C.accent, 3.6 * z, 10 * z); }, g);
    const dx = B[0] + B[2] - R - 12 * z; T.keep([dx - R, cy - R, 2 * R, 2 * R]); dial(g, dx, cy, R, tq, C, { arcs: [[0.55, 0.65, C.hyd]], c: ov > 0.3 && off < 0.5 ? C.power : C.accent }); T("العزم", dx, cy - R, { at: "tb", d: 2, c: C.muted });
    const w = B[2] - 28 * z, x0 = B[0] + 14 * z, part = [lerp(0.46, 0.41, oil), lerp(0.36, 0.32, oil)]; if (vis < 0.02) return; box(g, x0, by, w, bh, 4, alpha(C.muted, 0.14 * vis), alpha(C.muted, vis), 1.2);
    let x = x0; for (const [f, c] of [[part[0], C.sys], [part[1], mix(C.sys, C.bg, 0.45)], [1 - part[0] - part[1], C.accent]]) { g.fillStyle = alpha(c, vis); g.fillRect(x + 1, by + 2, w * f - 2, bh - 4); x += w * f; }
    if (vis > 0.6) { const o = { at: "b", d: 2 }; T("احتكاك تحت الصامولة", x0 + w * 0.21, by + bh, { ...o, c: C.sys, mw: w * 0.45 }); T("احتكاك الأسنان", x0 + w * 0.62, by + bh, { ...o, c: C.muted, mw: w * 0.28 }); T("الاستطالة", x0 + w * 0.89, by + bh, { ...o, c: C.accent, mw: w * 0.2 }); }
  },
};
