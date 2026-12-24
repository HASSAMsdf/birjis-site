// P052: two lines over the ground, the legal minimum and, above it, the one the pilot wrote for himself in a calm hour. The ceiling at the destination lies between them: legal, and still no. It rises, he goes; on the way it sinks,
// and at the decision point the same line answers again. Who relies on the legal minimum flies on into the narrow place between cloud and hill; who turned back had room to do it. Heights are only drawn.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, side, ground, sky, land, run, tower, hangar, doc, person, tick, cross, line, arrow, disc, poly, label, fade } from "../draw.js";
const LEG = 0.2, PER = 0.4, DP = 0.45, hill = (x) => 0.17 * Math.exp(-(((x - 0.7) / 0.075) ** 2)) + 0.07 * Math.exp(-(((x - 0.6) / 0.05) ** 2));
export default {
  id: "personal_ceiling", kind: "flight", dur: 26,
  labels: { "حدودي": "My limits", "الحد القانوني": "Legal minimum", "حدك الشخصي": "Your personal minimum", "السقف": "Ceiling", "الوجهة": "Destination", "ركاب ينتظرون": "Passengers waiting", "نقطة قرار": "Decision point", "من أكمل": "Who went on", "عدت": "You turned back" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), gy = H * 0.86, S = gy - 10, Y = (h) => gy - h * S, X = (u) => u * W, me = seg(p, 0.09, 0.15);
    // the ceiling: high at home; at the destination it lies between the two lines, rises while you wait, sinks again when you are on the way
    const dest = 0.3 + 0.3 * seg(p, 0.34, 0.42) - 0.36 * seg(p, 0.5, 0.63), mid = (u) => 0.74 - (0.74 - dest) * seg(u, 0.2, lerp(0.66, 0.5, seg(p, 0.5, 0.63))), B = (u) => mid(u) + 0.006 * Math.sin(u * 40);
    sky(g, 0, 0, W, gy, C, { top: 0.1, low: 0.28 }); const pts = [[-0.02, 1.1]]; for (let i = 0; i <= 60; i++) pts.push([i / 60, B(i / 60)]); pts.push([1.02, 1.1]); poly(g, pts.map(([u, h]) => [X(u), Y(h)]), mix(C.bg, C.ink, 0.3)); for (let i = 0; i < 15; i++) { const u = (i + 0.5) / 15; g.fillStyle = mix(C.bg, C.ink, 0.38); g.beginPath(); g.ellipse(X(u), Y(B(u)) - 7 * z, W / 21, 9 * z, 0, 0, 7); g.fill(); }
    const gr = [[0, gy]]; for (let i = 0; i <= 60; i++) gr.push([X(i / 60), Y(hill(i / 60))]); land(g, 0, gy, W, H - gy, C); poly(g, [...gr, [W, gy]], mix(C.bg, C.hyd, 0.32), mix(C.bg, C.hyd, 0.55), 2);
    hangar(g, X(0.05), gy, 40 * z, 25 * z, C); run(g, X(0.1), gy + 1, W * 0.2, C, 6 * z); run(g, X(0.83), gy + 1, W * 0.17, C, 6 * z); tower(g, X(0.965), gy, 34 * z, C);
    // the two lines: the legal one belongs to the airport, yours goes with you
    const ly = Y(LEG), py = Y(lerp(LEG, PER, me)); line(g, [[X(0.8), ly], [W, ly]], C.ink, 2.4, { dash: [3, 5] }); if (me) { line(g, [[X(0.33), py], [W, py]], C.accent, 2.6, { dash: [10, 6] }); if (p < 0.16) arrow(g, X(0.9), ly - 3, X(0.9), py + 3, C.accent, 2.4, 9); }
    // the measure from the ground up to the cloud: at the destination, then at the decision point
    const ruler = (u, a, ok) => fade(g, a, () => { const x = X(u), y0 = Y(hill(u)), y1 = Y(B(u)); arrow(g, x, y0, x, y1, ok ? C.hyd : C.caution, 3, 9); line(g, [[x - 8, y1], [x + 8, y1]], ok ? C.hyd : C.caution, 3); (ok ? tick : cross)(g, x, (y0 + y1) / 2, 10 * z, C, ok ? null : C.caution); });
    const r1 = seg(p, 0.18, 0.23) * (1 - seg(p, 0.46, 0.49)); if (r1) ruler(0.88, r1, dest > PER);
    const dp = seg(p, 0.5, 0.53); if (dp) { line(g, [[X(DP), gy], [X(DP), gy - 30 * z]], C.accent, 2.4); poly(g, [[X(DP), gy - 30 * z], [X(DP) - 16 * z, gy - 24 * z], [X(DP), gy - 18 * z]], C.accent); }
    // your airplane: waits, goes, turns at the decision point, is home
    const len = Math.min(W * 0.16, 72 * z), h0 = ground(len) / S, go = seg(p, 0.4, 0.62), bk = seg(p, 0.86, 0.985), up = seg(p, 0.4, 0.48) * (1 - seg(p, 0.92, 0.985)), u = lerp(lerp(0.2, 0.41, go), 0.2, bk), turn = lerp(1, -1, seg(p, 0.8, 0.86)), y = Y(lerp(h0, 0.225, up)); if (p > 0.6 && p < 0.86) ruler(DP + 0.045, seg(p, 0.6, 0.65), false);
    const ply = (x, v, k, o) => { g.save(); g.translate(x, v); g.scale(Math.abs(k) < 0.12 ? 0.12 : k, 1); side(g, 0, 0, len, 0, C, { flip: true, ...o }); g.restore(); };
    // who goes on: under the cloud and over the hill there is no room left
    const gh = seg(p, 0.66, 0.79); if (p > 0.655) { const v = lerp(0.41, 0.625, gh), q = [X(v), Y(lerp(0.225, 0.19, gh))]; fade(g, seg(p, 0.655, 0.69) * (p > 0.86 ? 0.55 : 0.9), () => { line(g, [[X(0.41), Y(0.225)], q], C.power, 2, { dash: [5, 5] }); ply(...q, 1, { hi: { fuselage: C.power }, prop: true }); }); if (gh > 0.97) { const n = [X(0.7), Y((hill(0.7) + B(0.7)) / 2)]; for (const s of [-1, 1]) arrow(g, n[0], n[1] + s * 25 * z, n[0], n[1] + s * 5 * z, C.power, 3, 9); if (p < 0.87) T("من أكمل", ...q, { at: "T", d: 9, c: C.power }); } T.keep([q[0] - len * 0.5, q[1] - len * 0.18, len, len * 0.34]); }
    ply(X(u), y, turn, { prop: p > 0.39 && p < 0.99 }); T.keep([X(u) - len * 0.6, y - len * 0.2, len * 1.2, len * 0.36]);
    // the paper of the calm hour, and who presses
    const ps = 1 - seg(p, 0.39, 0.42); if (ps) { fade(g, ps, () => { const w = Math.min(84 * z, W * 0.24), h = 74 * z; doc(g, 10, 12, w, h, C, { title: env.t("حدودي"), lines: 3, w: seg(p, 0.01, 0.1), c: C.accent, tc: C.accent, stamp: seg(p, 0.12, 0.15) }); }); const w = seg(p, 0.16, 0.2) * ps; if (w) fade(g, w, () => { for (const i of [0, 1, 2]) person(g, X(0.325) + i * 13 * z, gy + 3, (28 - 5 * (i === 2)) * z, C, { face: -1, c: C.muted }); }); if (w > 0.9 && p < 0.4) T("ركاب ينتظرون", X(0.36), gy + 5, { at: "b", d: 3, c: C.muted }); }
    // names
    if (p < 0.5) T("الحد القانوني", X(0.8), ly, { at: "lb", d: 5 }); if (me > 0.9) T("حدك الشخصي", X(p < 0.5 ? 0.56 : 0.2), py, { at: p < 0.5 ? "t" : "c", d: 4, c: C.accent }); if (p < 0.5) T("الوجهة", X(0.9), gy + 6, { at: "b", d: 4, c: C.muted }); if ((r1 > 0.9 && (p < 0.34 || p > 0.41)) || (p > 0.66 && p < 0.86)) T("السقف", X(r1 > 0.9 ? 0.72 : 0.33), Y(B(r1 > 0.9 ? 0.72 : 0.33)), { at: "t", d: 5 });
    if (dp > 0.9) T("نقطة قرار", X(DP), gy + 6, { at: "b", d: 4, c: C.accent }); if (p > 0.97) { T("عدت", X(0.2), y - len * 0.17, { at: "t", d: 6, c: C.hyd }); tick(g, X(0.2) + len * 0.64 + 14 * z, gy - 14 * z, 9 * z, C); }
  },
};
