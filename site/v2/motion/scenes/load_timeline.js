// E234: the load table drawn in time. Each load is a strip as thick as its current, lying where in the flight it is on; stacked at every moment they make the profile above, whose highest part is the sum to build on.
// The alternator's limit is a line that sinks at taxi speed; a new unit lifts the whole profile; with the alternator gone the battery is one fixed area: lower it and it lasts longer. The loads are drawn for the example, only the limit is a figure.
import { cl, seg, lerp, alpha, mix, z1, tags, line, box, poly, side, annun, fade, label } from "../draw.js";
const on = (t, a, b, e = 0.006) => cl((t - a) / e, 0, 1) * cl((b - t) / e, 0, 1), TF = 0.5, N = 260;
// current (1 = the alternator's full output) and the stretches of the flight
const R = [["الإلكترونيات", 0.2, [[0.05, 1.1]]], ["أضواء الطائرة", 0.14, [[-1, 2]]], ["ضوء الهبوط", 0.13, [[0.17, 0.36], [0.72, 0.94]]], ["تسخين بيتو", 0.17, [[0.21, 0.9]]], ["القلابات", 0.13, [[0.1, 0.122], [0.77, 0.79], [0.83, 0.85]]], ["جهاز جديد", 0.2, [[0.05, 1.1]]]];
const use = (i, t) => R[i][2].reduce((m, [a, b]) => Math.max(m, on(t, a, b)), 0) * R[i][1], alt = (t) => [[0, 0.62], [0.17, 0.62], [0.2, 0], [0.92, 0], [0.96, 0.62], [1, 0.62]].reduce((v, q, i, A) => (i && t >= A[i - 1][0] ? 1 - lerp(A[i - 1][1], q[1], cl((t - A[i - 1][0]) / (q[0] - A[i - 1][0]), 0, 1)) : v), 0.38);
const hgt = (t) => (t < 0.16 || t > 0.95 ? 0 : t < 0.4 ? seg(t, 0.17, 0.4) : t < 0.64 ? 1 : 1 - seg(t, 0.64, 0.95));
export default {
  id: "load_timeline", kind: "diagram", dur: 26,
  labels: { "الإلكترونيات": "Avionics", "أضواء الطائرة": "Exterior lights", "ضوء الهبوط": "Landing light", "تسخين بيتو": "Pitot heat", "القلابات": "Flaps", "جهاز جديد": "New unit", "المجموع": "The sum", "أعلى حمل مستمر": "Highest steady load", "أربعة أخماسه": "Four fifths of it", "ينقص هنا": "Short here", "بلا تخفيف": "Nothing shed", "المخزون نفسه": "The same store", "قفزة قصيرة": "Short jump", "المولد": "Alternator" },
  facts: ["elec.alternator"],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), x0 = 12 * z, x1 = W - 12 * z, q = (H - 96 * z) / 2.16, yb = 18 * z + 1.13 * q, X = (t) => lerp(x0, x1, t), Y = (v) => yb - v * q, col = [C.ctrl, C.ink, C.accent, "#B8652A", C.hyd, C.sys], op = [0.62, 0.45, 0.9, 0.62, 0.75, 0.62];
    const go = seg(p, 0.17, 0.31), nw = seg(p, 0.645, 0.68) * (1 - seg(p, 0.8, 0.825)), lim = seg(p, 0.35, 0.39), fail = seg(p, 0.835, 0.855), shed = seg(p, 0.91, 0.96), dim = p > 0.83 ? 1 - 0.75 * fail : 1;
    const amt = (i, t) => use(i, t) * (i === 5 ? nw : 1) * (i && t > TF ? 1 - shed : 1), cur = p < 0.17 ? -1 : p < 0.32 ? go : 2, yg = H - 8 * z, k = seg(p, 0.13, 0.17);
    // the profile: strips stacked at every moment
    line(g, [[x0, yb], [x1, yb]], alpha(C.muted, k), 1.6 * z); const base = Array(N + 1).fill(0);
    for (let i = 0; i < 6; i++) { if (i === 5 && nw < 0.01) continue; const up = [], dn = []; for (let j = 0; j <= N; j++) { const t = j / N; if (t > cur) break; const v = amt(i, t); dn.push([X(t), Y(base[j])]); base[j] += v; up.push([X(t), Y(base[j])]); } if (up.length > 1) poly(g, [...up, ...dn.reverse()], alpha(col[i], op[i] * dim)); }
    if (cur > 0) line(g, base.map((v, j) => [X(j / N), Y(v)]).slice(0, Math.floor(cl(cur, 0, 1) * N) + 1), alpha(C.ink, dim), 1.6 * z);
    // the table in time
    const gap = lerp((yg - 74 * z - 0.77 * q) / 4, 5 * z, k), rows = []; let y = lerp(14 * z, yb + 14 * z, k); for (let i = 0; i < 6; i++) { const h = R[i][1] * q, a = i === 5 ? nw : 1; rows.push(y); if (a > 0) fade(g, a, () => { line(g, [[x0, y + h / 2], [x1, y + h / 2]], C.line, 1); for (const [a0, b0] of R[i][2]) { const a1 = cl(a0, 0, 1), b1 = cl(b0, 0, 1); box(g, X(a1), y, Math.max(3, X(b1) - X(a1)), h, 2, mix(C.bg, col[i], op[i]), null); if (shed > 0 && i && b1 > TF) { const s = Math.max(a1, TF); box(g, X(s), y - 0.5, (X(b1) - X(s)) , h + 1, 0, alpha(C.bg, 0.86 * shed)); } } }); y += h + gap; }
    const nm = p < 0.15 ? [0, 1, 2, 3, 4] : nw > 0.5 ? [5] : []; for (const i of nm) label(g, env.t(R[i][0]), X([0.5, 0.5, 0.54, 0.55, 0.3, 0.5][i]), rows[i] + R[i][1] * q / 2, { s: Math.max(11, Math.min(13 * z, 16)), w: 600, c: i === 5 ? C.sys : C.ink, bg: i === 2 || i === 4 ? null : alpha(C.bg, 0.6) });
    // the flight under it
    const hf = 24 * z, P = (t) => [X(t), yg - 8 * z - hf * hgt(t)], tc = p < 0.17 ? 0.05 : p < 0.33 ? cl(go, 0.05, 0.95) : p < 0.48 ? 0.83 : p < 0.64 ? 0.112 : p < 0.83 ? 0.3 : lerp(TF, 0.6, seg(p, 0.85, 1)), F = P(tc), e = P(tc + 0.01), f = P(tc - 0.01); line(g, [[x0, yg], [x1, yg]], C.muted, 1.4 * z); line(g, Array.from({ length: 81 }, (_, j) => P(j / 80)), alpha(C.ink, 0.35), 1.4 * z, { dash: [3 * z, 4 * z] });
    side(g, F[0], F[1] - 2 * z, 34 * z, 0, C, { flip: true, prop: true }); if (cur > 0) line(g, [[F[0], yg - 20 * z - hf * hgt(tc)], [F[0], Y(1.08)]], alpha(C.ink, 0.6), 1.2 * z, { dash: [4 * z, 4 * z] });
    // the alternator's limit
    if (lim > 0) { const L = []; for (let j = 0; j <= N; j++) { const t = j / N; if (t <= lim && !(fail > 0 && t > TF)) L.push([X(t), Y(alt(t))]); } if (fail > 0) L.push([X(TF), Y(0)]); line(g, L, fail > 0 ? alpha(C.ink, 0.5) : C.ink, 2.6 * z); if (p < 0.8) for (let j = 0; j < N; j++) { const t = j / N; if (t < lim && base[j] > alt(t) + 0.01) line(g, [[X(t), Y(base[j])], [X(t), Y(alt(t))]], C.power, (x1 - x0) / N + 0.8, { cap: "butt" }); } }
    if (p > 0.4 && p < 0.48 || p > 0.64 && p < 0.8) { line(g, [[X(0.2), Y(0.8)], [X(0.92), Y(0.8)]], C.caution, 1.8 * z, { dash: [6 * z, 5 * z] }); if (nw > 0.5) for (let j = 0; j < N; j++) { const t = j / N; if (t > 0.2 && t < 0.92 && base[j] > 0.805 && base[j] < 1) line(g, [[X(t), Y(base[j])], [X(t), Y(0.8)]], alpha(C.caution, 0.75), (x1 - x0) / N + 0.8, { cap: "butt" }); } }
    // the battery's store: one area
    const S = 0.085; if (fail > 0.9) { const h0 = use(0, 0.6) + use(1, 0.6) + use(3, 0.6), h = lerp(h0, R[0][1], shed), w = S / h * seg(p, 0.86, 0.9); box(g, X(TF), Y(h), X(TF + w) - X(TF), h * q, 2, C.hyd, C.ink, 1.5); if (shed > 0) box(g, X(TF), Y(h0), X(TF + S / h0) - X(TF), h0 * q, 2, null, C.muted, 1.5); }
    T.keep([x0, Y(0.3), x1 - x0, yb - Y(0.3)]); const d = 5 * z;
    if (p > 0.2 && p < 0.34) T("المجموع", X(cl(go, 0.12, 0.85)), Y(0.88), { at: "tlr", d });
    if (p > 0.39 && p < 0.8) T(env.t("المولد") + " " + env.fact("elec.alternator"), X(0.55), Y(1), { raw: true, at: "t", d: 3 * z, w: 700 });
    if (p > 0.41 && p < 0.48) { T("أربعة أخماسه", X(0.45), Y(0.8), { at: "t", d: 1, c: C.caution, bg: null }); T("أعلى حمل مستمر", X(0.71), Y(0.645), { at: "l", d: 6 * z, c: C.accent, bg: null }); T("قفزة قصيرة", X(0.8), Y(0.8), { at: "t", d: 2 * z, c: C.hyd }); }
    if (p > 0.52 && p < 0.64) { T("ينقص هنا", X(0.08), Y(0.49), { at: "t", d: 6 * z, c: C.power }); annun(g, "LOW VOLTS", X(0.085), Y(0.95), "warn", 0.65 + 0.35 * Math.sin(p * 500), C, { s: 11 * Math.max(1, z) }); }
    if (fail > 0.9) { T("المخزون نفسه", X(TF + 0.32), Y(0.22), { at: "t", d, c: C.hyd }); if (shed > 0.5) T("بلا تخفيف", X(TF + 0.08), Y(0.53), { at: "t", d, c: C.muted }); }
  },
};
