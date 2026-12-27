// P191: one flight on one time line. Above: the airplane on its way and the five places where the five questions are asked again (the row on top fills with ticks each time). Below: the work of every minute as blocks under the
// line of what the pilot can carry. Tired at the middle, the line sinks, and the landing's blocks stand over it; the quiet minutes, the passenger and the controller take them, and the landing fits.
import { seg, lerp, alpha, mix, z1, tags, side, ground, land, sky, run, line, box, tick, badge, person, tower, house, radio, disc, fade, label, cloud } from "../draw.js";
const P5 = ["الخطة", "الطائرة", "الطيار", "الركاب", "البرمجة"], E5 = ["Plan", "Plane", "Pilot", "Passengers", "Programming"], U = [0.045, 0.17, 0.42, 0.64, 0.79], HOLD = [0, 0.16, 0.34, 0.65, 0.785], N = 14, LOAD = [1, 2, 3, 4, 3, 2, 1, 1, 1, 3, 5, 5, 5, 2], CAP = 5.3;
// the airplane's place on the time line, and its height there
const KEY = [[0, 0.115], [0.11, 0.115], [0.15, 0.17], [0.24, 0.17], [0.33, 0.42], [0.58, 0.45], [0.65, 0.64], [0.73, 0.64], [0.79, 0.79], [0.86, 0.79], [0.97, 0.965]], uAt = (p) => { for (let i = 1; i < KEY.length; i++) if (p <= KEY[i][0]) return lerp(KEY[i - 1][1], KEY[i][1], seg(p, KEY[i - 1][0], KEY[i][0])); return 0.965; };
const alt = (u) => seg(u, 0.19, 0.36) * (1 - 0.6 * seg(u, 0.65, 0.78)) * (1 - seg(u, 0.8, 0.925));
// where each block over the line goes: [column, row, to column | -1 the passenger | -2 the controller]
const MOVE = [[10, 4, 7], [11, 3, 8], [11, 4, -1], [12, 4, -2]];
export default {
  id: "five_checks", kind: "flight", dur: 24,
  labels: { ...Object.fromEntries(P5.map((k, i) => [k, E5[i]])), "قدرتك": "Your capacity", "العمل": "Work", "فوق القدرة": "Over capacity", "الراكب": "Passenger", "المراقبة الجوية": "Controller" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), rtl = env.lang !== "en", X = (u) => lerp(10, W - 10, u), top = 27 * z, gy = H * 0.565, base = H - 5 * z, bh = (base - gy - 14 * z) / 5.9, bw = (W - 20) / N, u = uAt(p), len = Math.min(W * 0.19, 78 * z), gl = ground(len), Y = (v) => gy - lerp(0, gy - top - len * 0.36, alt(v)), tired = seg(p, 0.36, 0.44), cap = (v) => CAP - 1.05 * tired * seg(v, 0.36, 0.7);
    sky(g, 0, 0, W, gy, C, { top: 0.1, low: 0.32 }); land(g, 0, gy, W, H - gy, C); g.fillStyle = mix(C.bg, C.panel, 0.55); g.fillRect(0, gy + 6 * z, W, H); run(g, X(0.15), gy - 1, X(0.3) - X(0.15), C, 6 * z); run(g, X(0.86), gy - 1, X(1) - X(0.86) + 10, C, 6 * z);
    cloud(g, X(0.31), gy * 0.62, W * 0.12, C, { c: alpha(C.ink, 0.12) }); cloud(g, X(0.56), gy * 0.72, W * 0.1, C, { c: alpha(C.ink, 0.1) });
    house(g, X(0.045), gy, 26 * z, C); const twx = X(0.625); tower(g, twx, gy, 40 * z, C);
    const path = []; for (let k = 0; k <= 80; k++) { const v = lerp(0.17, 0.965, k / 80); path.push([X(v), Y(v) - gl]); } line(g, path, alpha(C.ink, 0.28), 1.6, { dash: [4, 5] });
    // five places to decide
    let now = 0; for (let i = 0; i < 5; i++) if (p >= HOLD[i]) now = i; const bdg = (i) => { const v = U[i], on = i === now && u <= v + 0.08; return [X(v), i === 0 ? gy - 34 * z : i === 1 ? gy - gl - 32 * z : Y(v) - gl + (i === 2 ? 26 : 25) * z, on]; };
    for (let i = 0; i < 5; i++) { const [x, y, on] = bdg(i); badge(g, String(i + 1), x, y, (on ? 9.5 : 8) * z, C, on ? C.accent : i < now ? C.hyd : C.muted); }
    // the row of five questions
    const wd = rtl ? [1, 1.05, 1, 1, 1.1] : [0.75, 0.82, 0.8, 1.35, 1.5], sum = wd.reduce((a, b) => a + b), left = Math.min(W * 0.03, 14), full = W - 2 * left; let acc = 0; const t0 = HOLD[now];
    P5.forEach((k, i) => { const w = full * wd[i] / sum, x = rtl ? W - left - acc - w : left + acc; acc += w; const d = seg(p, t0 + 0.012 + i * 0.013, t0 + 0.022 + i * 0.013), tir = i === 2 && now === 2 && p < 0.56, c = d < 0.5 ? C.line : tir ? C.caution : C.hyd; box(g, x + 2, 3, w - 4, 21 * z, 6, mix(C.bg, c, d > 0.5 ? 0.22 : 0.1), c, d > 0.5 ? 2 : 1.2); label(g, env.t(k), x + w / 2, 3 + 10.5 * z, { s: Math.min(13, T.fs), w: 700, c: d > 0.5 ? c : C.muted, mw: w - 7 }); });
    // the work as blocks; the line of what he can carry
    const col = (j) => 10 + j * bw, row = (r) => base - (r + 1) * bh, blk = (x, y, c, a = 1) => box(g, x + 1.5, y + 1, bw - 3, bh - 2, 2.5, alpha(c, 0.3 * a), alpha(c, a), 1.4), mv = MOVE.map((m, i) => seg(p, 0.46 + i * 0.018, 0.525 + i * 0.018)), over = tired;
    for (let j = 0; j < N; j++) for (let r = 0; r < LOAD[j]; r++) if (!MOVE.some((m) => m[0] === j && m[1] === r)) blk(col(j), row(r), (j + 0.5) / N < u - 0.03 ? C.muted : C.ctrl, (j + 0.5) / N < u - 0.03 ? 0.6 : 1);
    const help = p > 0.44 && p < 0.77 ? seg(p, 0.44, 0.47) * (1 - seg(p, 0.74, 0.77)) : 0;
    // the passenger in the right seat, seen in a circle that hangs from the airplane; the tower with its answer
    const lx = X(0.385), ly = lerp(top, gy, 0.6), lr = 25 * z, tx = twx + 11 * z, ty = gy - 26 * z; fade(g, help, () => { line(g, [[X(u), Y(u) - gl], [lx, ly - lr]], C.hyd, 1.4); g.save(); disc(g, lx, ly, lr, mix(C.bg, C.ctrl, 0.25)); g.clip(); person(g, lx - 9 * z, ly + 46 * z, 62 * z, C, { reach: [lx + 5 * z, ly + 4 * z] }); g.restore(); disc(g, lx, ly, lr, null, C.hyd, 2.2); T("الراكب", lx, ly + lr, { at: "b", d: 4, c: C.hyd }); radio(g, twx, gy - 38 * z, 17 * z, (p * 9) % 1, C.hyd, Math.PI); T("المراقبة الجوية", twx + 4 * z, gy - 44 * z, { at: "t", d: 5, c: C.hyd }); });
    MOVE.forEach(([j, r, to], i) => { const k = mv[i], x0 = col(j), y0 = row(r), dest = to >= 0 ? [col(to), row(LOAD[to])] : to === -1 ? [lx + 3 * z, ly - 5 * z] : [tx, ty], past = to >= 0 && (to + 0.5) / N < u - 0.03; if (to < 0 && k >= 1 && help < 0.02) return; const lift = Math.sin(k * Math.PI) * 26 * z, up = over * (r >= 4 ? 1 : 0); fade(g, to < 0 && k >= 1 ? help : 1, () => blk(lerp(x0, dest[0], k), lerp(y0, dest[1], k) - lift, k > 0.5 ? (past ? C.muted : C.hyd) : mix(C.ctrl, C.caution, up), past ? 0.7 : 1)); });
    const cl = []; for (let k = 0; k <= 40; k++) cl.push([10 + (W - 20) * k / 40, base - cap(k / 40) * bh]); line(g, cl, C.accent, 3);
    T.keep([0, base - 1, 1, 1]); if (p < 0.33 || p > 0.6) T("قدرتك", X(0.375), base - cap(0.42) * bh, { at: "b", d: 5, c: C.accent }); if (p > 0.4 && mv[0] < 0.02) label(g, env.t("فوق القدرة"), X(0.822), base - 5.5 * bh, { s: T.fs, w: 700, c: C.caution, bg: alpha(C.bg, 0.8), mw: W * 0.28 }); if (p < 0.33) label(g, env.t("العمل"), X(0.53), base - 1.75 * bh, { s: T.fs, w: 600, c: C.ctrl, bg: alpha(C.bg, 0.75) });
    // now
    const sl = (alt(u + 0.01) - alt(u - 0.01)) * (gy - top) / (0.02 * W), y = Y(u) - gl; line(g, [[X(u), gy + 7 * z], [X(u), base]], alpha(C.ink, 0.55), 1.4, { dash: [3, 4] }); side(g, X(u), y, len, Math.max(-9, Math.min(10, Math.atan(sl) * 57 * 0.6)), C, { flip: true, prop: p > 0.13 && p < 0.985 });
  },
};
