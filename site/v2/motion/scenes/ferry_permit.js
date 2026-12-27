// E267: a paper that draws one line on the map. The flap motor has failed at a field with no workshop; the airplane is looked over for this one flight; every box filled in on the permit becomes something on the
// ground: the purpose, the pin it leaves from, the pin it goes to, and in the operating limitations who may be aboard. The airplane flies that line and no other, slides under the workshop's roof, and only the repair brings the ordinary certificate and all the other ways back (PHAK p. 9-12, GEN p. 10-17 and 2-41).
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, line, poly, disc, box, doc, top, runTop, lens, person, wrench, tick, cross, fade, path, D2R } from "../draw.js";
export default {
  id: "ferry_permit", kind: "flight", dur: 26,
  labels: { "محرك القلابات معطل": "Flap motor failed", "آمنة لهذه الرحلة": "Safe for this flight", "الغرض": "Purpose", "من": "From", "إلى": "To", "الحدود": "Limitations", "خارج التصريح": "Outside the permit", "الورشة": "Workshop", "الشهادة العادية": "Ordinary certificate", "انتهى عمله": "Its work is over" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, M = wide ? [0, 0, W * 0.64, H] : [0, 0, W, H * 0.6], P = wide ? [W * 0.64, 0, W * 0.36, H] : [0, H * 0.6, W, H * 0.4], z = z1(W, H), T = tags(g, W, H, C, env), rtl = env.lang !== "en";
    const at = (u, v) => [M[0] + M[2] * u, M[1] + M[3] * v], A = at(0.19, 0.76), B = at(0.7, 0.47), D = at(0.8, 0.86), hdg = Math.atan2(B[0] - A[0], A[1] - B[1]) / D2R, L = Math.min(M[2], M[3] * 1.7) * 0.26, len = Math.min(M[3] * 0.215, M[2] * 0.15), a = hdg * D2R, ux = Math.sin(a), uy = -Math.cos(a), vx = -uy, vy = ux;
    const S = [B[0] + ux * L * 0.2 - vx * len * 1.36, B[1] + uy * L * 0.2 - vy * len * 1.36];
    // the country from above
    g.save(); g.beginPath(); g.rect(...M); g.clip(); g.fillStyle = mix(C.bg, C.hyd, 0.15); g.fillRect(...M);
    poly(g, [at(0, 0), at(0.3, 0), at(0.24, 0.3), at(0, 0.36)], mix(C.bg, C.hyd, 0.2));
    path(g, [at(0.42, -0.05), at(0.4, 0.2), at(0.5, 0.42), at(0.47, 0.62), at(0.32, 0.85), at(0.34, 1.05)], mix(C.bg, C.ctrl, 0.42), 7 * z);
    for (let i = 0; i < 11; i++) { const q = at(0.08 + (i % 4) * 0.032, 0.2 + Math.floor(i / 4) * 0.055); box(g, q[0], q[1], 6 * z, 6 * z, 1, mix(C.panel, C.struct, 0.5)); }
    const w = Math.max(9, len * 0.36); runTop(g, ...A, L, w, hdg, C, { bars: false }); runTop(g, ...B, L, w, hdg, C, { bars: false }); runTop(g, ...D, L * 0.8, w * 0.9, 80, C, { bars: false });
    // the line the permit draws, and what it does not draw
    const from = seg(p, 0.37, 0.4), to = seg(p, 0.42, 0.45), ln = segLin(p, 0.44, 0.49), free = seg(p, 0.945, 0.98), over = seg(p, 0.84, 0.87), rep = segLin(p, 0.87, 0.93), E = [B[0] - A[0], B[1] - A[1]];
    if (ln > 0) line(g, [A, [A[0] + E[0] * ln, A[1] + E[1] * ln]], alpha(C.accent, 1 - 0.75 * over), 3.2 * z, { dash: [9 * z, 6 * z] });
    const no = seg(p, 0.64, 0.67) * (1 - seg(p, 0.76, 0.79)), mid = [A[0] + E[0] * 0.5, A[1] + E[1] * 0.5]; fade(g, no, () => { line(g, [mid, D], C.power, 2 * z, { dash: [4 * z, 6 * z] }); cross(g, lerp(mid[0], D[0], 0.62), lerp(mid[1], D[1], 0.62), 9 * z, C); });
    if (free > 0) fade(g, free, () => { for (const q of [A, D, at(0.3, -0.05), at(1.05, 0.12)]) line(g, [B, q], C.hyd, 2.2 * z, { dash: [9 * z, 6 * z] }); });
    const mark = (X, Y, r, c) => { poly(g, [[X - r * 0.8, Y + r * 0.5], [X + r * 0.8, Y + r * 0.5], [X, Y + r * 2.2]], c); disc(g, X, Y, r, c, C.bg, 1.2); disc(g, X, Y, r * 0.38, C.bg); }, pin = (q, k, u, c) => fade(g, u, () => mark(q[0] + vx * w * k, q[1] + vy * w * k - (15 + (1 - u) * 22) * z, 6.5 * z, c));
    // the airplane: along the line, then to the workshop and under its roof
    const f = segLin(p, 0.57, 0.8), u = f < 0.5 ? 2 * f * f * 0.9 + f * 0.1 : 1 - (2 * (1 - f) * (1 - f) * 0.9 + (1 - f) * 0.1), h = seg(f, 0.08, 0.3) * (1 - seg(f, 0.72, 0.95)), tx = seg(p, 0.805, 0.845) - seg(p, 0.94, 0.985), turn = Math.min(1, tx * 3), fix = rep >= 1;
    const x = lerp(A[0] + E[0] * u, S[0], tx), y = lerp(A[1] + E[1] * u, S[1], tx), hd = hdg + (fix ? 90 : -90) * turn, bad = p > 0.03 && !fix, dk = alpha(C.bg, 0.5), sh = h * len * 0.32;
    if (h > 0.02) top(g, x + sh, y + sh, len, hd, C, { fill: dk, edge: "rgba(0,0,0,0)" });
    top(g, x, y, len * (1 + 0.16 * h), hd, C, { hi: bad || fix ? { wing_flaps: fix ? C.hyd : C.power } : null });
    // the workshop's roof
    g.save(); g.translate(...S); g.rotate(a); const rw = len * 1.12, rh = len * 1.46; g.globalAlpha = p > 0.86 && p < 0.95 ? 0.62 : 1; box(g, -rw / 2, -rh / 2, rw, rh, 2, mix(C.panel, C.struct, 0.62), C.muted, 1.4); line(g, [[0, -rh / 2], [0, rh / 2]], C.muted, 1.4); for (let i = 1; i < 6; i++) line(g, [[-rw / 2, -rh / 2 + rh * i / 6], [rw / 2, -rh / 2 + rh * i / 6]], alpha(C.muted, 0.45), 1); g.restore();
    wrench(g, S[0], S[1] + 6 * z, 21 * z, -1 + (rep > 0 && rep < 1 ? Math.sin(rep * 25) * 0.5 : 0), C, rep > 0 ? C.accent : C.ink);
    pin(A, -0.9, from * (1 - over), C.ctrl); pin(B, 0.9, to * (1 - over), C.sys);
    // the look at the airplane, for this one flight
    const lk = seg(p, 0.135, 0.165) * (1 - seg(p, 0.29, 0.315)), R = Math.min(M[3] * 0.34, M[2] * 0.24), lx = M[0] + Math.min(M[2] * 0.5, A[0] + R * 2.1), ly = M[1] + M[3] * 0.42, ok = seg(p, 0.225, 0.245);
    fade(g, lk, () => { line(g, [A, [lx, ly]], C.ink, 1.5); disc(g, ...A, len * 0.62, null, C.ink, 1.8); lens(g, lx, ly, R, C, () => { const k = segLin(p, 0.16, 0.23), s = R * 2.2; top(g, lx, ly - R * 0.16, s, 0, C, { hi: { wing_flaps: C.power } }); const bx = lx + Math.sin(k * 9.4) * R * 0.7, by = ly - R * 0.7 + k * R * 1.3; if (k < 1) disc(g, bx, by, R * 0.24, alpha(C.accent, 0.28), C.accent, 2); }); if (ok > 0) tick(g, lx + R * 0.72, ly - R * 0.72, 11 * z * ok, C); });
    g.restore();
    if (p > 0.03 && p < 0.125) T("محرك القلابات معطل", A[0], A[1] - len * 0.7, { at: "tr", d: 6, c: C.power, w: 700 });
    if (ok > 0.9 && lk > 0.9) T("آمنة لهذه الرحلة", lx, ly + R, { at: "br", d: 6, c: C.hyd, w: 700 });
    if (no > 0.9) T("خارج التصريح", lerp(mid[0], D[0], 0.62), lerp(mid[1], D[1], 0.62), { at: wide ? "bl" : "rbl", d: 13 * z, c: C.power, w: 700 });
    if (p > 0.45 && p < 0.57) T("الورشة", S[0], S[1], { at: "lr", d: len * 0.85 });
    // the papers: the permit with its boxes, the ordinary certificate beside it
    line(g, [[P[0], P[1]], wide ? [P[0], H] : [W, P[1]]], C.line, 1.5);
    const pw = wide ? P[2] - 20 : P[2] * 0.6, ph = wide ? P[3] * 0.56 : P[3] - 18, px = wide ? P[0] + 10 : rtl ? W - pw - 9 : 9, py = P[1] + 9, cw = wide ? Math.min(P[2] * 0.3, P[3] * 0.2) : P[2] * 0.2, ch = cw * 1.25, cx = wide ? P[0] + P[2] / 2 : rtl ? (W - pw - 9) / 2 : W - (W - pw - 9) / 2, cy = wide ? py + ph + 10 : P[1] + 14 * z;
    const up = seg(p, 0.315, 0.345), good = p < 0.03 || rep >= 1;
    doc(g, cx - cw / 2, cy, cw, ch, C, { lines: 5, c: good ? C.hyd : C.power, tab: good ? C.hyd : C.power, lw: 2 }); (good ? tick : cross)(g, cx, cy + ch * 0.78, Math.max(8, cw * 0.17), C); if (p < 0.31 || p > 0.9) T("الشهادة العادية", cx, cy + ch, { at: "b", d: 5, c: good ? C.hyd : C.power, mw: wide ? P[2] - 12 : W - pw - 22 });
    fade(g, up * (1 - 0.6 * over), () => {
      const c = over > 0.5 ? C.muted : C.accent, y0 = py + (1 - up) * 20; box(g, px, y0, pw, ph, 5, mix(C.panel, C.ink, 0.07), c, 2); g.fillStyle = c; g.fillRect(px + 1, y0 + 1, pw - 2, 5 * z);
      const rows = [["الغرض", 0.35, C.accent], ["من", from, C.ctrl], ["إلى", to, C.sys], ["الحدود", 0.49, C.ink]], rh2 = (ph - 12 * z) / 4;
      rows.forEach(([t, v, k], i) => { const Y = y0 + 9 * z + rh2 * (i + 0.5), on = i === 1 || i === 2 ? v : seg(p, v, v + 0.03), X = rtl ? px + pw * 0.3 : px + pw * 0.7; if (i) line(g, [[px + 8, Y - rh2 / 2], [px + pw - 8, Y - rh2 / 2]], alpha(C.muted, 0.4), 1); if (up > 0.95 && over < 0.05) T(t, rtl ? px + pw - 8 : px + 8, Y, { at: rtl ? "l" : "r", d: 2, bg: null, c: on > 0.5 ? C.ink : C.muted });
        if (on <= 0) return; const s = Math.min(rh2 * 0.62, 26 * z); fade(g, on, () => { if (i === 0) wrench(g, X - s * 0.4, Y + s * 0.25, s * 1.15, -0.6, C, k); else if (i < 3) mark(X, Y - s * 0.16, s * 0.3, k); else for (let j = 0; j < 3; j++) fade(g, j ? 1 - seg(p, 0.53, 0.56) : 1, () => person(g, X + (j ? (j === 1 ? -1 : 1) * s * 0.75 : 0), Y + s * 0.5, s, C, { face: 1, c: j ? C.muted : C.accent })); }); });
    });
    if (over > 0.95 && p < 0.99) T("انتهى عمله", px + pw / 2, py + ph / 2, { at: "c", c: C.ink, w: 700, s: T.fs * 1.1 });
  },
};
