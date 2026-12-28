// P281: one arrival from above and the six words of DECIDE as six beads of a ring. The wind swings across the first runway (detect), the crosswind passes the pilot's own line (estimate), a goal is chosen before any way
// (choose), two ways are drawn (identify), the first is flown (do) and an airplane has stopped on that runway (evaluate): the ring starts its second round and the second way reaches the goal. The crosswind bar is only drawn.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, top, runTop, line, arrow, disc, box, bar, poly, at, badge, tick, fade, path, curve, PI2 } from "../draw.js";
const W6 = ["اكتشف", "قدّر", "اختر", "حدد", "نفّذ", "قيّم"], TS = [0, 0.15, 0.28, 0.41, 0.53, 0.66, 0.79, 0.82, 0.845, 0.87, 0.89, 0.955];
export default {
  id: "second_round", kind: "flight", dur: 24,
  labels: { "اكتشف": "Detect", "قدّر": "Estimate", "اختر": "Choose", "حدد": "Identify", "نفّذ": "Do", "قيّم": "Evaluate", "ريح مستعرضة": "Crosswind", "حدّك": "Your limit", "الهدف": "The goal", "المدرج الثاني": "Second runway", "مطار قريب": "Nearby airport", "المدرج مشغول": "Runway occupied" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), X = (u) => u * W, Y = (v) => v * H, rw = 17 * z, len = 44 * z, turn = seg(p, 0.03, 0.11), wa = lerp(Math.PI / 2, 0, turn);
    let k = 0; while (k < 11 && p >= TS[k + 1]) k++; const two = k > 5, i = k % 6;
    g.fillStyle = mix(C.bg, C.hyd, 0.13); g.fillRect(0, 0, W, H); for (const [a, b, c, d, m] of [[0.62, 0.42, 0.3, 0.16, 0.2], [0.1, 0.72, 0.2, 0.2, 0.18], [0.44, 0.66, 0.2, 0.1, 0.19]]) { g.fillStyle = mix(C.bg, C.hyd, m); g.fillRect(X(a), Y(b), X(c), Y(d)); }
    // the two airports
    const strip = mix(C.panel, C.struct, 0.38); g.fillStyle = strip; g.fillRect(X(0.5) - 5 * z, Y(0.32), 10 * z, Y(0.13)); box(g, X(0.5) - 24 * z, Y(0.45), 48 * z, 14 * z, 3, strip, null);
    runTop(g, X(0.36), Y(0.4), Y(0.46), rw, 0, C, { bars: false }); runTop(g, X(0.445), Y(0.32), X(0.36), rw, 90, C, { bars: false }); runTop(g, X(0.66), Y(0.83), X(0.32), rw, 90, C, { bars: false });
    const M = (v) => ((v % 1) + 1) % 1, dx = Math.cos(wa), dy = Math.sin(wa); for (let j = 0, n = Math.round(24 * W / H); j < n; j++) { const x = M(j * 0.6181 + dx * p * 5 * H / W) * (W + 40) - 20, y = M(j * 0.7549 + 0.3 + dy * p * 5) * (H + 40) - 20; line(g, [[x, y], [x + dx * 20 * z, y + dy * 20 * z]], alpha(C.sys, 0.5), 1.7 * z); }
    const sock = (x, y) => { disc(g, x, y, 3 * z, C.ink); at(x, y, wa + 0.05 * Math.sin(p * 150), () => { for (let j = 0; j < 4; j++) poly(g, [[j * 7 * z, -(5.4 - j * 0.8) * z], [(j + 1) * 7 * z, -(4.6 - j * 0.8) * z], [(j + 1) * 7 * z, (4.6 - j * 0.8) * z], [j * 7 * z, (5.4 - j * 0.8) * z]], j % 2 ? C.ink : C.caution); }, g); };
    sock(X(0.24), Y(0.44)); sock(X(0.79), Y(0.72));
    // the two ways, then the way flown
    const px = (q) => curve(q.map(([a, b]) => [X(a), Y(b)]), 10), A = path([[X(0.36), Y(0.95)], [X(0.36), Y(0.76)]]), B = path(px([[0.36, 0.76], [0.44, 0.68], [0.62, 0.6], [0.84, 0.52], [0.94, 0.42], [0.88, 0.325], [0.73, 0.32]])), D = path(px([[0.73, 0.32], [0.63, 0.335], [0.58, 0.4], [0.64, 0.5], [0.84, 0.58], [0.965, 0.7], [0.93, 0.825], [0.8, 0.83], [0.6, 0.83]])), E = path(px([[0.36, 0.76], [0.5, 0.68], [0.78, 0.6], [0.965, 0.7], [0.93, 0.825], [0.8, 0.83]]));
    const id = seg(p, 0.41, 0.48), dash = { dash: [6 * z, 6 * z] }; if (id > 0) { line(g, E.part(0, id), alpha(p < 0.53 || two ? C.ink : C.muted, two ? 0 : 0.75), 2 * z, dash); if (p < 0.655) line(g, B.part(0, id), alpha(C.ink, 0.75), 2 * z, dash); }
    const ub = seg(p, 0.53, 0.65), ud = segLin(p, 0.82, 0.97), q = p < 0.53 ? A.at(segLin(p, 0, 0.53)) : p < 0.79 ? B.at(ub * 0.93 + 0.07 * segLin(p, 0.65, 0.79)) : D.at(cl(ud * 1.03 - 0.03, 0, 1));
    if (ub > 0) line(g, B.part(0, two ? 1 : ub * 0.93 + 0.07 * segLin(p, 0.65, 0.79)), two ? alpha(C.muted, 0.6) : C.accent, 3 * z); if (ud > 0) line(g, D.part(0, ud), C.accent, 3 * z);
    // the airplane that comes onto the second runway and stops
    const on = seg(p, 0.58, 0.64); if (on > 0) top(g, X(0.5), Y(lerp(0.43, 0.325, on)), len * 0.8, 0, C, { fill: mix(C.panel, C.caution, p > 0.66 ? 0.55 : 0.25) });
    // the wind at the first runway: along it (a faint arrow stays there), then across it
    if (p < 0.28) { const L = 40 * z, o = [X(0.36), Y(0.52)], w = (b, c, m) => arrow(g, o[0] - Math.cos(b) * L, o[1] - Math.sin(b) * L, o[0] + Math.cos(b) * L, o[1] + Math.sin(b) * L, c, m * z, 13 * z); if (turn > 0.05) w(Math.PI / 2, alpha(C.sys, 0.45), 4); w(wa, p > 0.16 ? C.caution : C.sys, 5); }
    top(g, q.x, q.y, len, q.a * 180 / Math.PI + 90, C, { prop: true }); T.keep([q.x - len / 2, q.y - len / 2, len, len]); T.keep([X(0.36) - rw / 2, Y(0.17), rw, Y(0.46)]); T.keep([X(0.265), Y(0.32) - rw / 2, X(0.36), rw]);
    // the ring of six
    const r = 25 * z, cx = W - r - 14 * z, cy = r + 14 * z, a = (j) => -Math.PI / 2 + j / 6 * PI2, u = k < 11 ? segLin(p, TS[k], TS[k] + 0.02) : 1; disc(g, cx, cy, r + 9 * z, alpha(C.bg, 0.86), C.line, 1.2);
    g.beginPath(); g.arc(cx, cy, r, a(0), a(i - 1 + u)); g.strokeStyle = C.accent; g.lineWidth = 3 * z; if (i + u > 1) g.stroke(); for (let j = 0; j < 6; j++) disc(g, cx + Math.cos(a(j)) * r, cy + Math.sin(a(j)) * r, (j === i ? 7.5 : 4.5) * z, j <= i ? C.accent : C.bg, j <= i ? C.accent : C.muted, 1.6);
    badge(g, two ? "2" : "1", cx, cy, 10 * z, C, two ? C.ink : C.muted); T.keep([cx - r - 10 * z, cy - r - 10 * z, 2 * r + 20 * z, 2 * r + 20 * z]); T(W6[i], cx - r - 8 * z, cy, { at: "l", d: 6 * z, s: T.fs + 3, w: 700, c: C.accent });
    // the crosswind against the pilot's own line
    const bx = 12 * z, bh = Y(0.27), by = Y(0.95) - bh, bw = 17 * z, v = p < 0.53 ? lerp(0.06, 0.86, seg(p, 0.15, 0.21)) : lerp(0.86, 0.07, Math.max(seg(p, 0.6, 0.65), 0)); bar(g, bx, by, bw, bh, v, C, { up: true, c: v > 0.5 ? C.caution : C.sys }); line(g, [[bx - 5 * z, by + bh * 0.5], [bx + bw + 7 * z, by + bh * 0.5]], C.ink, 2.6 * z); T.keep([bx, by, bw, bh]);
    if (p < 0.41) { T("حدّك", bx + bw + 5 * z, by + bh * 0.5, { at: "r", d: 4 }); T("ريح مستعرضة", bx + bw / 2, by, { at: "t", d: 5, c: v > 0.5 ? C.caution : C.sys }); }
    // the goal: a runway with the wind along it, chosen before any way
    const go = seg(p, 0.28, 0.34); if (go > 0) fade(g, go, () => { const w = 88 * z, h = 50 * z, x = 10 * z, y = 26 * z + 6; box(g, x, y, w, h, 6, C.bg, C.hyd, 2); runTop(g, x + w / 2, y + h / 2, w * 0.8, 15 * z, 90, C, { bars: false }); for (const s of [-1, 1]) arrow(g, x + w * 0.18, y + h / 2 + s * 16 * z, x + w * 0.82, y + h / 2 + s * 16 * z, C.sys, 2.6 * z, 9 * z); T.keep([x, y, w, h]); T("الهدف", x + w / 2, y, { at: "t", d: 2, c: C.hyd, w: 700 }); if (p > 0.972) tick(g, x + w, y + h, 9 * z, C); });
    if (p > 0.445 && p < 0.53) { badge(g, "1", X(0.76), Y(0.32), 9 * z, C, C.ink); badge(g, "2", X(0.86), Y(0.83), 9 * z, C, C.ink); T("المدرج الثاني", X(0.5), Y(0.32) - rw / 2, { at: "t", d: 5 }); }
    if (p > 0.445 && p < 0.66 || p > 0.9) T("مطار قريب", X(0.66), Y(0.83), { at: "bt", d: p > 0.9 ? len * 0.56 : rw / 2 + 5 });
    if (p > 0.66 && p < 0.8) { T("المدرج مشغول", X(0.5), Y(0.32) - len * 0.42, { at: "tl", d: 4 * z, c: C.caution, w: 700 }); }
  },
};
