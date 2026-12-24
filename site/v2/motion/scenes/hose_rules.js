// E032: why a hose is fitted the way it is. The engine rocks on its rubber mounts, the firewall stands still. A rigid tube bends at its fitting with every shake; a hose follows. Pulled tight, it shortens
// under pressure and draws on its fittings; twisted, its lay line winds round and the nut backs off; the right one has a straight line, slack, a wide bend and a cushioned clamp away from the exhaust.
import { seg, alpha, mix, split, fit, z1, tags, path, line, box, disc, arrow, curve, PI2 } from "../draw.js";
export default {
  id: "hose_rules", kind: "diagram", dur: 24,
  labels: { "المحرك": "Engine", "الجدار الناري": "Firewall", "أنبوب صلب": "Rigid tube", "خرطوم مرن": "Flexible hose", "بلا ارتخاء": "No slack", "خط الالتواء": "Lay line", "الضغط": "Pressure", "مربط مبطّن": "Cushioned clamp", "العادم": "Exhaust", "تسرب": "Leak", "وسادة مطاطية": "Rubber mount", "الصامولة": "Nut" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.62), z = z1(W, H), T = tags(g, W, H, C, env), wide = B[0] > 0, F = fit(A, 203, 116, 2), { P, X, Y, s } = F;
    const rigid = p < 0.2, tight = p > 0.4 && p < 0.6, twist = p > 0.6 && p < 0.8, good = p > 0.8, pr = tight ? seg(p, 0.46, 0.55) : twist ? seg(p, 0.66, 0.75) : good ? seg(p, 0.88, 0.94) : 0, sk = Math.sin(p * 330), ex = 3 * sk, ey = 2.2 * Math.sin(p * 330 + 0.8), wall = mix(C.panel, C.struct, 0.7), bad = pr > 0.5 && !good;
    // the still firewall on the right, the engine on its two mounts, the exhaust under it
    const ct = A[1] + 5, cb = A[1] + A[3] - 5; g.fillStyle = alpha(C.struct, 0.09); g.fillRect(A[0], ct, X(160) - A[0], cb - ct); g.fillStyle = alpha(C.struct, 0.2); g.fillRect(X(160), A[1], A[0] + A[2] - X(160), A[3]); for (const y of [ct, cb]) line(g, [[A[0], y], [X(160), y]], C.muted, 2.4); box(g, X(158), ct - 3, 5 * s, cb - ct + 6, 1, wall, C.ink, 1.2);
    for (const y of [16, 78]) { line(g, [P(70, y), P(158, y < 50 ? 9 : 88)], C.struct, 2.6 * s); line(g, [P(54 + ex, y + ey), P(63 + ex * 0.4, y + ey * 0.4)], C.muted, 4 * s); box(g, X(61 + ex * 0.3), Y(y - 6 + ey * 0.3), 8 * s, 12 * s, 2, C.accent, C.bg, 1); }
    line(g, curve([P(26 + ex, 84 + ey), P(30 + ex, 100 + ey * 0.5), P(60, 106), P(118, 109)], 8), mix(C.struct, C.accent, 0.35), 7 * s); line(g, curve([P(26 + ex, 84 + ey), P(30 + ex, 100 + ey * 0.5), P(60, 106), P(118, 109)], 8), alpha(C.bg, 0.35), 3 * s);
    g.save(); g.translate(ex * s, ey * s); box(g, X(6), Y(8), 48 * s, 78 * s, 5, mix(C.panel, C.struct, 0.45), C.muted, 1.5); for (let i = 0; i < 7; i++) line(g, [P(10, 16 + i * 6), P(38, 16 + i * 6)], alpha(C.ink, 0.3), 1.6); disc(g, X(24), Y(70), 10 * s, mix(C.panel, C.struct, 0.2), C.muted, 1.4); g.restore();
    // the line between them, from the engine's fitting a to the firewall's fitting b
    const a = [54 + ex, 52 + ey], b = [158, 52], cl0 = [108, 65], hang = tight ? 3 * (1 - pr) : 20, tw = twist ? 1 - 0.18 * pr : 0;
    const q = rigid ? [a, [a[0] + 14, a[1]], [a[0] + 26, a[1] - ey * 0.2], [140, 52], b] : good ? [a, [a[0] + 15, a[1] + 2.5], [88, 62], cl0, [128, 61.5], [145, 54], b] : tight ? [a, [82, 52 + hang], [130, 52 + hang], b] : [a, [a[0] + 13, a[1] + 2.5], [84 + ex * 0.5, 52 + hang * 0.74], [106 + ex * 0.3, 52 + hang], [128 + ex * 0.1, 52 + hang * 0.74], [145, 54.5], b];
    const L = path(curve(q.map((e) => P(...e)), 10)), hw = (rigid ? 3 : 5.4) * s, pts = L.part(0, 1), body = rigid ? mix(C.panel, C.ink, 0.62) : mix(C.panel, C.struct, 0.42);
    line(g, pts, C.ink, hw * 2, { cap: "butt" }); line(g, pts, body, hw * 2 - 2.6, { cap: "butt" }); if (pr > 0.02) line(g, pts, alpha(C.fuel, 0.5 * pr), hw * 1.1, { cap: "butt" });
    if (!rigid) lay(g, L, hw, tw, C.accent, 2.4 * z);
    for (const [e, k] of [[a, 1], [b, -1]]) { const hot = rigid || bad; box(g, X(e[0]) + (k < 0 ? -11 * s : 0), Y(e[1] - 7.4), 11 * s, 14.8 * s, 2, hot ? mix(wall, C.power, rigid ? 0.35 + 0.35 * Math.abs(sk) : 0.6) : wall, hot ? C.power : C.ink, 1.4); }
    if (good) { line(g, [P(cl0[0], 60), P(cl0[0], 30), P(158, 30)], C.struct, 2.4 * s); disc(g, X(cl0[0]), Y(65.3), 8.6 * s, null, C.sys, 3.4 * s); }
    if (tight && pr > 0.2) for (const [x, k] of [[72, 1], [140, -1]]) arrow(g, X(x), Y(37), X(x + k * 20 * pr), Y(37), C.power, 3.4 * z, 10 * z);
    T.keep([X(6), Y(8), 48 * s, 60 * s]);
    if (p < 0.3) T("المحرك", X(30), Y(8), { at: "tb", d: 2, c: C.muted }); if (p < 0.3 || good) T("الجدار الناري", X(163), Y(30), { at: "r", d: 2, c: C.muted, mw: A[0] + A[2] - X(163) - 13 }); if (rigid) { T("وسادة مطاطية", X(66), Y(28.5), { at: "r", d: 0, c: C.accent }); T("أنبوب صلب", X(106), Y(52), { at: "b", d: 10 * z, c: C.power }); }
    if (p > 0.2 && p < 0.4) T("خرطوم مرن", X(110), Y(66), { at: "t", d: 6, c: C.hyd }); if (tight) T("بلا ارتخاء", X(106), Y(52), { at: "b", d: 12 * z, c: C.power }); if (twist) T("خط الالتواء", X(104), Y(62), { at: "t", d: 4, c: C.accent }); if (good) { T("مربط مبطّن", X(108), Y(52), { at: "tl", d: 8, bg: C.bg, c: C.sys }); T("العادم", X(121), Y(109), { at: "rt", d: 4, c: C.accent }); }
    // the firewall's fitting seen near: the wall, the nut that holds the hose, what it does
    line(g, wide ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 1.5); const f = wide ? { s: B[2] / 112, X: (x) => B[0] + (x - 26) * B[2] / 112, Y: (y) => B[1] + B[3] / 2 + (y - 33) * B[2] / 112, P: (x, y) => [f.X(x), f.Y(y)] } : fit(B, 150, 66, 3), Q = f.P, k = f.s, op = tight ? 6 * pr : twist ? 7 * pr : 0, bend = rigid ? 0.05 * sk + 0.05 : 0, yc = 33; g.save(); g.beginPath(); g.rect(...B); g.clip();
    g.fillStyle = wall; g.fillRect(f.X(116), B[1], 10 * k, B[3]); line(g, [[f.X(116), B[1]], [f.X(116), B[1] + B[3]]], C.ink, 1.4); box(g, f.X(92), f.Y(yc - 8), 24 * k, 16 * k, 1, mix(C.panel, C.ink, 0.5), C.ink, 1.3); for (let i = 0; i < 6; i++) line(g, [Q(94 + i * 3.6, yc - 8), Q(95.6 + i * 3.6, yc + 8)], alpha(C.ink, 0.55), 1.2);
    // the hose comes in from the left and is pulled away when it shortens
    const hp = path([Q(-90, yc - bend * 900), Q(66 - op, yc - bend * 60), Q(92 - op, yc)]), r = (rigid ? 6 : 13) * k; line(g, hp.part(0, 1), C.ink, r * 2, { cap: "butt" }); line(g, hp.part(0, 1), body, r * 2 - 3, { cap: "butt" }); if (pr > 0.02) line(g, hp.part(0, 1), alpha(C.fuel, 0.45 * pr), r, { cap: "butt" }); if (!rigid) lay(g, hp, r, tw * 0.9, C.accent, 3 * z);
    const nx = 74 - op, turn = twist ? pr * 1.5 : 0; box(g, f.X(nx), f.Y(yc - 19), 25 * k, 38 * k, 2, mix(C.panel, C.struct, 0.75), bad || rigid ? C.power : C.ink, 2); for (let i = -1; i < 4; i++) { const y = -19 + ((i * 12.7 + turn * 12.7) % 50); if (y > -18 && y < 18) line(g, [Q(nx, yc + y), Q(nx + 25, yc + y)], alpha(C.ink, 0.6), 1.5); }
    if (rigid) { const e = Q(73, yc); disc(g, e[0], e[1], 13 * k * (0.7 + 0.3 * Math.abs(sk)), alpha(C.power, 0.35)); } if (op > 3) for (let i = 0; i < 3; i++) { const u = (p * 26 + i / 3) % 1; disc(g, f.X(nx + 27), f.Y(yc + 20 + u * 16), 2.6 * k * (1 - u * 0.4), C.fuel); }
    if (tight && pr > 0.2) arrow(g, f.X(60), f.Y(yc), f.X(60 - 30 * pr), f.Y(yc), C.power, 4 * z, 12 * z); g.restore();
    T.keep([f.X(nx) - 2, f.Y(yc - 19), 46 * k, 38 * k]); if (op > 3) T("تسرب", f.X(nx + 30), f.Y(yc + 26), { at: "rb", d: 8, c: C.power }); if (pr > 0.4) T("الضغط", f.X(wide ? 48 : 24), f.Y(yc + 13), { at: "b", d: 3, c: C.fuel }); T("الصامولة", f.X(nx + 8), f.Y(yc - 19), { at: "tl", d: 1, c: bad ? C.power : C.muted });
  },
};
// the printed line along a hose of half-width r: straight along its middle, or winding round it n turns (only the near side shows)
function lay(g, L, r, tw, c, w) { const N = 90, n = tw * 4; let run = []; const end = () => { line(g, run, c, w); run = []; }; for (let i = 0; i <= N; i++) { const u = i / N, a = u * n * PI2, e = L.at(u), d = Math.sin(a) * r * 0.86; if (Math.cos(a) > -0.08) run.push([e.x - Math.sin(e.a) * d, e.y + Math.cos(e.a) * d]); else end(); } end(); }
