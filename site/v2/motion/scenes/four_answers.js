// E243: four marks of one size on the inside of a tailcone skin, four answers (FAA-H-8083-31B, ch. 4, p. 4-90): a shallow dent in the open skin is smoothed and watched, a hole is bridged by a patch, a broken
// length of stringer is cut out and a matching piece is spliced in at both ends, a cracked hinge bracket is changed. The kind of damage, its place and the part's work decide, not the size. The picture goes near each one in turn.
import { seg, lerp, alpha, mix, z1, tags, line, disc, box, poly, fade, tick, PI2 } from "../draw.js";
const BW = 12.4, BH = 8.6, D = [[4.7, 2.75], [7.6, 5.55], [4.6, 7], [11.05, 3.2]], NM = ["مهمل", "رقعة", "قطعة مُدخلة", "استبدال"], AT = [0.15, 0.34, 0.53, 0.72], END = 0.9;
export default {
  id: "four_answers", kind: "diagram", dur: 30,
  labels: { "مهمل": "Negligible", "رقعة": "Patch", "قطعة مُدخلة": "Insertion", "استبدال": "Replacement", "القشرة": "Skin", "مقوٍّ طولي": "Stringer", "حاجز": "Bulkhead", "مفصلة": "Hinge", "تنعيم ومراقبة": "Smooth and watch", "معدن سليم حوله": "Sound metal around it", "وصلة": "Splice", "قطعة مطابقة": "Matching piece", "قطعة جديدة": "New part", "شق": "Crack" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), wide = W / H > 1.35, B = wide ? [0, 0, W * 0.76, H] : [0, 0, W, H * 0.8], K = wide ? [W * 0.77, 8, W * 0.23 - 8, H - 16] : [6, H * 0.815, W - 12, H * 0.185 - 6];
    const now = p < AT[0] - 0.02 || p > END ? -1 : AT.filter((a) => p > a - 0.02).length - 1, u0 = Math.min(B[2] / BW, B[3] / BH), t = (i, a, b) => seg(p, AT[i] + a, AT[i] + b);
    // where the picture looks: the whole panel, then each mark in turn
    const out = seg(p, END - 0.01, END + 0.05), k = lerp(lerp(1, 2.1, seg(p, 0.12, 0.165)), 1, out); let fx = BW / 2, fy = BH / 2; AT.forEach((a, i) => { const e = seg(p, a - 0.03, a + 0.015); fx = lerp(fx, i === 3 ? 10.2 : D[i][0], e); fy = lerp(fy, D[i][1], e); }); fx = lerp(fx, BW / 2, out); fy = lerp(fy, BH / 2, out);
    const u = u0 * k, hw = B[2] / 2 / u, hh = B[3] / 2 / u, m = (v, lo, hi) => (lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v))), cx = m(fx, hw, BW - hw), cy = m(fy, hh, BH - hh), X = (x) => B[0] + B[2] / 2 + (x - cx) * u, Y = (y) => B[1] + B[3] / 2 + (y - cy) * u, P = (x, y) => [X(x), Y(y)];
    const skin = mix(C.panel, C.struct, 0.42), part = mix(C.panel, C.struct, 0.85), ink = mix(C.panel, C.ink, 0.72), fresh = mix(C.panel, C.sys, 0.62), R = (x, y, w, h, r, f, e = ink, l = 1.3) => box(g, X(x), Y(y), w * u, h * u, r * u, f, e, l), riv = (x, y, s = 1, c = ink) => disc(g, X(x), Y(y), 0.1 * u * s, c, C.bg, 0.8);
    g.save(); g.beginPath(); g.rect(...B); g.clip(); R(0.1, 0.1, BW - 0.2, BH - 0.2, 0.1, skin, C.muted, 1.4);
    // a stringer: a shaped strip with a raised middle; a bulkhead with its bent edge
    const str = (x, w, y, f) => { R(x, y - 0.42, w, 0.84, 0.04, f); R(x, y - 0.17, w, 0.34, 0.02, mix(f, C.ink, 0.22), alpha(C.ink, 0.35), 0.8); };
    for (const y of [1.3, 4.15, 7]) { str(0.1, BW - 0.2, y, part); for (let x = 0.6; x < BW - 0.4; x += 0.62) for (const v of [-0.3, 0.3]) riv(x, y + v, 0.75); }
    for (const x of [1.5, 9.6]) { R(x - 0.5, 0.1, 1, BH - 0.2, 0.04, part); R(x + 0.2, 0.1, 0.3, BH - 0.2, 0.02, mix(part, C.ink, 0.22), alpha(C.ink, 0.35), 0.8); for (let y = 0.5; y < BH; y += 0.6) riv(x - 0.25, y); }
    // 1: the dent, smoothed and watched
    const [x1, y1] = D[0], a1 = 1 - 0.75 * t(0, 0.04, 0.09); for (const q of [1, 0.72, 0.42]) disc(g, X(x1), Y(y1), 0.62 * u * q, alpha(C.bg, 0.3 * a1), q === 1 ? alpha(C.ink, 0.5 * a1) : null, 1); const eye = t(0, 0.09, 0.12); if (eye) disc(g, X(x1), Y(y1), 0.9 * u, alpha(C.hyd, 0.12), alpha(C.hyd, eye), 2.2 * z);
    // 2: the hole, cleaned to a round one, and the patch over sound metal
    const [x2, y2] = D[1], rd = t(1, 0.02, 0.05), pt = t(1, 0.06, 0.1), rv = t(1, 0.1, 0.14); g.beginPath(); for (let i = 0; i < 22; i++) { const a = i / 22 * PI2, r = 0.55 * lerp(i % 2 ? 1.12 : 0.72, 1.12, rd); g.lineTo(X(x2 + Math.cos(a) * r), Y(y2 + Math.sin(a) * r)); } g.closePath(); g.fillStyle = C.bg; g.fill(); g.strokeStyle = rd > 0.5 ? ink : C.power; g.lineWidth = 1.6; g.stroke();
    fade(g, pt, () => { R(x2 - 1.35 + (1 - pt) * 1.2, y2 - 1, 2.7, 2, 0.25, alpha(fresh, 0.9), C.sys, 1.8); for (let i = 0; i < 16; i++) { const a = i / 16 * PI2, s = Math.max(Math.abs(Math.cos(a)) / 1.12, Math.abs(Math.sin(a)) / 0.77); if (rv * 16 > i) riv(x2 + Math.cos(a) / s, y2 + Math.sin(a) / s, 1, C.accent); } disc(g, X(x2), Y(y2), 0.62 * u, null, alpha(C.ink, 0.45), 1.2); });
    // 3: the broken length of stringer goes, a matching piece comes, a splice at each end
    const [x3, y3] = D[2], ct = t(2, 0.02, 0.05), go = t(2, 0.05, 0.08), co = t(2, 0.08, 0.115), sp = t(2, 0.12, 0.15), w3 = 2.4;
    if (ct > 0) R(x3 - w3 / 2, y3 - 0.44, w3, 0.88, 0, skin, C.accent, 1.4); fade(g, 1 - go, () => { g.save(); g.translate(0, -go * 1.5 * u); str(x3 - w3 / 2, w3, y3, mix(part, C.power, 0.3 * ct)); line(g, [[-0.1, -0.44], [0.12, -0.2], [-0.16, 0], [0.14, 0.2], [-0.05, 0.44]].map(([a, b]) => P(x3 + a, y3 + b)), C.bg, 0.16 * u); g.restore(); });
    fade(g, co, () => { g.save(); g.translate(0, -(1 - co) * 1.6 * u); str(x3 - w3 / 2, w3, y3, fresh); g.restore(); }); fade(g, sp, () => { for (const s of [-1, 1]) { R(x3 + s * w3 / 2 - 0.62, y3 - 0.33, 1.24, 0.66, 0.05, mix(C.panel, C.sys, 0.85), C.sys, 1.6); for (const a of [-0.42, -0.16, 0.16, 0.42]) for (const b of [-0.18, 0.18]) riv(x3 + s * w3 / 2 + a, y3 + b, 0.85, C.accent); } });
    // 4: the hinge bracket: two bolts on the bulkhead and an eye; the crack at the eye
    const [x4, y4] = D[3], off = t(3, 0.05, 0.085), on = t(3, 0.09, 0.13), br = (dx, f, e) => { poly(g, [[-1.2, -0.75], [-0.5, -0.75], [0.1, -0.42], [0.1, 0.42], [-0.5, 0.75], [-1.2, 0.75]].map(([a, b]) => P(x4 + a + dx, y4 + b)), f, e, 1.8); disc(g, X(x4 + 0.15 + dx), Y(y4), 0.52 * u, f, e, 1.8); disc(g, X(x4 + 0.15 + dx), Y(y4), 0.22 * u, C.bg, e, 1.4); for (const v of [-0.48, 0.48]) disc(g, X(x4 - 0.85 + dx), Y(y4 + v), 0.15 * u, mix(C.panel, C.ink, 0.5), C.ink, 1.2); };
    fade(g, 1 - off, () => { br(off * 1.6, mix(C.panel, C.struct, 1), C.ink); line(g, [P(x4 + 0.3 + off * 1.6, y4 - 0.18), P(x4 + 0.42 + off * 1.6, y4 - 0.34), P(x4 + 0.46 + off * 1.6, y4 - 0.52)], C.power, 0.09 * u); }); fade(g, on, () => br((1 - on) * 1.6, fresh, C.sys));
    // the four marks, all of one size
    const all = p < AT[0] ? seg(p, 0.03, 0.09) * (1 - seg(p, AT[0] - 0.03, AT[0])) : seg(p, END + 0.03, END + 0.07); if (all > 0.02) D.forEach(([x, y], i) => disc(g, X(x), Y(y), 1.05 * u, null, alpha(p < 0.5 ? C.power : C.hyd, all), 2.6 * z)); g.restore();
    // the names near the thing that is worked on
    if (now < 0 && p < 0.12) { T("القشرة", ...P(7, 2.75), { at: "c", c: C.muted }); T("مقوٍّ طولي", ...P(7.2, 4.15), { at: "c" }); T("حاجز", ...P(1.5, 5.6), { at: "c" }); T("مفصلة", ...P(D[3][0], D[3][1] + 1.05), { at: "b", d: 6 }); }
    if (now === 0 && eye > 0.5) T("تنعيم ومراقبة", X(x1), Y(y1 + 0.9), { at: "b", d: 6, c: C.hyd }); if (now === 1 && pt > 0.8) T("معدن سليم حوله", X(x2), Y(y2 - 1), { at: "t", d: 6, c: C.accent }); if (now === 2 && co > 0.9) { T("قطعة مطابقة", X(x3), Y(y3 - 0.44), { at: "t", d: 7, c: C.sys }); if (sp > 0.7) T("وصلة", X(x3 + w3 / 2), Y(y3 + 0.42), { at: "b", d: 5, c: C.accent }); }
    if (now === 3) { if (off < 0.1) T("شق", X(x4 + 0.4), Y(y4 - 0.55), { at: "t", d: 8, c: C.power }); if (on > 0.8) T("قطعة جديدة", X(x4 - 0.2), Y(y4 + 0.78), { at: "b", d: 6, c: C.sys }); }
    // the four classes; each keeps its tick when its answer is done
    NM.forEach((n, i) => { const w = wide ? K[2] : K[2] / 4 - 5, h = wide ? K[3] / 4 - 8 : K[3], x = wide ? K[0] : K[0] + K[2] - (i + 1) * (K[2] / 4) + 2, y = wide ? K[1] + i * (K[3] / 4) + 4 : K[1], lit = now === i, dn = seg(p, AT[i] + 0.14, AT[i] + 0.17); box(g, x, y, w, h, 7, lit ? alpha(C.accent, 0.2) : C.panel, lit ? C.accent : C.line, lit ? 2 : 1.2); if (dn > 0) tick(g, x + w / 2, y + h * 0.3, 8 * z * dn, C); else disc(g, x + w / 2, y + h * 0.3, 3 * z, lit ? C.accent : C.muted); T(n, x + w / 2, y + h * 0.7, { at: "c", c: lit ? C.accent : C.ink, mw: w - 6, bg: null, s: Math.min(13 * z, 15) }); });
  },
};
