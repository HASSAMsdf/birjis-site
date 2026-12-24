// E132: the heat in a wire goes with the square of the current. The current is the side of a square of tiles: one, four, nine. The wire above glows with its temperature, the curve keeps the history.
// The same current runs through the two-metal strip of the thermal breaker; it bends until its hook lets the lever go, and the spring opens the circuit before the insulation reaches its limit.
import { cl, seg, lerp, alpha, mix, z1, fs1, tags, line, arrow, poly, disc, box, spring, path } from "../draw.js";
const trip = 0.775, amp = (p) => (p < 0.26 ? 1 : p < 0.51 ? 1 + seg(p, 0.26, 0.3) : p < trip ? 2 + seg(p, 0.51, 0.55) : 0);
const hist = (p) => { let t = 0, n = Math.ceil(p * 160), d = n ? p / n : 0; const h = [0]; for (let i = 0; i < n; i++) { const a = amp((i + 0.5) * d); t += d * (13 * a * a - 11 * t); h.push(t); } return h; }, LIM = 11.4;
export default {
  id: "heat_square", kind: "diagram", dur: 21,
  labels: { "القاطع": "Breaker", "شريط من معدنين": "Two-metal strip", "السلك": "Wire", "العازل": "Insulation", "التيار": "Current", "الحرارة كل ثانية": "Heat each second", "حرارة السلك": "Wire temperature", "حد العازل": "Insulation limit", "انفتح": "Open" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), I = amp(p), h = hist(p), t = h[h.length - 1], u = cl(t / LIM, 0, 1), cu = "#B8652A", fs = fs1(W, H), hc = mix(C.accent, C.power, cl(u * 3 - 1.6, 0, 1)), hot = mix(cu, hc, cl(u * 1.2, 0, 1)), by = fs + 9 * z, bh = H * 0.33, yw = by + bh - 24 * z, op = seg(p, trip, trip + 0.02);
    let k = 0; for (let i = 0; i < 80; i++) k += amp(p * (i + 0.5) / 80) * p / 80; k *= 1300 * z;
    // breaker: terminal, lever held down by the hook of the two-metal strip, spring under the lever
    const bx = 12 * z, bw = Math.min(W * 0.4, 165 * z), xp = bx + 24 * z, yp = by + bh * 0.45, xb = bx + bw * 0.82, xt = xb - 9 * z, bend = cl(u / 0.88, 0, 1) ** 1.5 * 18 * z;
    box(g, bx, by, bw, bh, 8, C.panel, C.muted, 1.6); const a = -0.42 * op, L = xt - xp, tip = [xp + Math.cos(a) * L, yp + Math.sin(a) * L], S = [], S2 = []; for (let i = 0; i <= 14; i++) { const v = i / 14; S.push([xb + bend * v * v, lerp(yw, yp - 9 * z, v)]); S2.push([xb + 5 * z + bend * v * v, lerp(yw, yp - 9 * z, v)]); }
    const e = S[14], lip = e[0] - 26 * z; spring(g, xp + L * 0.45, yw + 12 * z, xp + L * 0.45, yp + Math.sin(a) * L * 0.45 + 3, 5, 6 * z, C.muted, 1.8 * z);
    line(g, [[0, yp], [xp, yp]], cu, 6 * z); line(g, [[xb, yw], [bx + bw, yw]], cu, 6 * z); line(g, [[xp, yp], tip], mix(C.struct, C.ink, 0.35), 7 * z); disc(g, xp, yp, 6 * z, C.panel, C.ink, 2); disc(g, tip[0], tip[1], 4.5 * z, C.ink);
    line(g, S, mix(C.sys, hc, u * 0.7), 5 * z, { cap: "butt" }); line(g, S2, mix(C.ink, hc, u * 0.6), 5 * z, { cap: "butt" }); line(g, [[e[0] + 5 * z, e[1]], [lip, e[1]], [lip, e[1] + 4 * z]], C.ink, 4 * z);
    // the wire: insulation cut open to show the copper
    const x0 = bx + bw, x1 = W - 8 * z, xc = lerp(x0, x1, 0.2), xd = lerp(x0, x1, 0.86); line(g, [[x0, yw], [x1, yw]], hot, 11 * z, { cap: "butt" }); if (u > 0.05) for (let i = 3; i > 0; i--) line(g, [[x0, yw], [x1, yw]], alpha(hc, 0.07 * u), (11 + i * 9) * z, { cap: "butt" });
    const ins = mix(C.panel, C.sys, 0.42 - 0.2 * u); for (const [q, w] of [[x0 + 3 * z, xc], [xd, x1]]) box(g, q, yw - 13 * z, w - q, 26 * z, 3, ins, C.sys, 1.4); box(g, xc, yw - 13 * z, xd - xc, 26 * z, 0, alpha(C.sys, 0.1), alpha(C.sys, 0.5), 1.2);
    // charges: terminal, lever, hook, strip, wire
    if (I > 0.05) { const q = path([[0, yp], [lip, yp], [lip, e[1]], [e[0], e[1]], ...S.slice().reverse(), [x1, yw]]), n = Math.round(q.len / (19 * z)); for (let i = 0; i < n; i++) { const m = q.at((i / n + k / q.len) % 1); disc(g, m.x, m.y, 2.9 * z, C.accent, C.bg, 0.8); } }
    // heat leaving the wire: as many waves as tiles
    const nw = Math.round(I * I); for (let i = 0; i < 9; i++) if (i < nw) { const x = lerp(xc + 9 * z, xd - 9 * z, (i % 9 + 0.5) / 9), f = (p * 26 + i * 0.37) % 1, q = []; for (let j = 0; j <= 8; j++) q.push([x + Math.sin(j * 1.1 + f * 6) * 3.4 * z, yw - (17 + f * 16 + j * 2.6) * z]); line(g, q, alpha(hc, 0.95 * Math.sin(Math.PI * f)), 2.2 * z); }
    // the square: side = current
    const qx = 40 * z, qy = H - fs - 19 * z, s = Math.min((qy - by - bh - fs - 16 * z) / 3, W * 0.115), N = Math.ceil(I - 0.02); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { box(g, qx + i * s + 2, qy - (j + 1) * s + 2, s - 4, s - 4, 4, null, C.line, 1.2); const f = cl(I - Math.max(i, j), 0, 1); if (f > 0.02 && Math.max(i, j) < N) box(g, qx + i * s + 2, qy - (j + 1) * s + 2, s - 4, s - 4, 4, alpha(hc, 0.75 * f), hc, 1.4); }
    for (const d of [0, 1]) { const q = Math.max(I * s, 1); d ? arrow(g, qx - 9 * z, qy, qx - 9 * z, qy - q, C.accent, 3.4 * z, 9) : arrow(g, qx, qy + 9 * z, qx + q, qy + 9 * z, C.accent, 3.4 * z, 9); }
    // temperature history
    const px = qx + 3 * s + 44 * z, pw = W - 14 * z - px, ph = 3 * s, py = qy - ph, X = (v) => px + v * pw, Y = (v) => qy - v / 14.6 * ph; line(g, [[px, py], [px, qy], [px + pw, qy]], C.muted, 1.8); line(g, [[px, Y(LIM)], [px + pw, Y(LIM)]], C.power, 2.2, { dash: [6, 5] }); poly(g, [...h.map((v, i) => [X(p * i / Math.max(1, h.length - 1)), Y(v)]), [X(p), qy], [px, qy]], alpha(C.accent, 0.13)); line(g, h.map((v, i) => [X(p * i / Math.max(1, h.length - 1)), Y(v)]), C.accent, 3 * z); disc(g, X(p), Y(t), 5 * z, C.accent);
    T.keep([bx, by, bw, bh]); T.keep([qx - 14 * z, qy - 3 * s, 3 * s + 14 * z, 3 * s + 14 * z]); T.keep([px, py, pw, ph]);
    T("القاطع", bx + bw / 2, by, { at: "t", d: 4, c: C.muted }); T("الحرارة كل ثانية", qx + 1.5 * s, qy - 3 * s, { at: "t", d: 6, c: hc }); T("التيار", qx + 1.5 * s, qy + 13 * z, { at: "b", d: 0, c: C.accent }); T("حرارة السلك", px + pw / 2, qy + 13 * z, { at: "b", d: 0, c: C.accent }); T("حد العازل", px + pw / 2, Y(LIM), { at: "t", d: 7, c: C.power });
    if (p < 0.5) T("السلك", (xc + xd) / 2, yw + 13 * z, { at: "b", d: 4 }); else if (op > 0.5) T("انفتح", (xp + L * 0.45 + xb) / 2, yw - 5 * z, { at: "c", c: C.power }); else T("شريط من معدنين", bx + bw * 0.48, by + fs * 0.9, { at: "c", c: C.sys });
  },
};
