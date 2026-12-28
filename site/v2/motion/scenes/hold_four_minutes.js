// P296: the holding pattern from above. Every lap is flown in the air mass at one airspeed with half a turn a minute, and the wind is added, so the tracks are true to scale: no wind; a side wind with no
// correction; a small angle inbound and three times that outbound; a wind along the leg, short inbound; the longer outbound that mends it. Beside it the time of each of the four parts against the one-minute mark,
// or, in the side wind, the nose against the track on the two legs. The outbound minute counts from beside the fix (the amber dot): with the wind along the leg that comes a little after the turn.
import { cl, seg, segLin, lerp, alpha, mix, split, z1, tags, top, line, arrow, disc, box, poly, label, fade, land, D2R } from "../draw.js";
// one unit = the way flown in a minute. x along the inbound course (+ towards the fix), y to the holding side; w: the wind, a, b: correction inbound and outbound in degrees, to: outbound time
const lap = (wx, wy, a, b, to) => { const T1 = (180 + a + b) / 180, L = [], dt = 0.02; let x = 0, y = 0, h = -a, t = 0; const go = (k, T, dh) => { const n = Math.round(T / dt), d = T / n; for (let i = 0; i < n; i++) { L.push([x, y, h, k, t]); h += dh * d / 2; x += (Math.cos(h * D2R) + wx) * d; y += (Math.sin(h * D2R) + wy) * d; h += dh * d / 2; t += d; } };
  go(0, T1, 180); go(1, to, 0); go(2, 2 - T1, 180); h = 360 - a; go(3, -x / (Math.cos(a * D2R) + wx), 0); L.push([x, y, h, 3, t]); return L; };
const LAPS = [[0.02, 0.39, lap(0, 0, 0, 0, 1)], [0.42, 0.535, lap(0, 0.16, 0, 0, 1)], [0.56, 0.7, lap(0, 0.16, 9.2, 26.7, 1.105)], [0.72, 0.83, lap(0.15, 0, 0, 0, 1.176)], [0.845, 0.988, lap(0.15, 0, 0, 0, 1.706)]];
export default {
  id: "hold_four_minutes", kind: "flight", dur: 34,
  labels: { "نقطة الانتظار": "Holding fix", "انعطاف": "Turn", "الضلع المبتعد": "Outbound leg", "الضلع المقترب": "Inbound leg", "الريح": "Wind" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const w2 = W / H > 1.35, [M, I] = split(W, H, w2 ? 0.66 : 0.6), z = z1(W, H), T = tags(g, W, H, C, env), i = p < 0.405 ? 0 : p < 0.545 ? 1 : p < 0.708 ? 2 : p < 0.835 ? 3 : 4, [t0, t1, L] = LAPS[i], side = i === 1 || i === 2;
    const S = Math.min(M[2] * 0.92 / 1.98, M[3] * 0.95 / 1.3), X = (x) => M[0] + M[2] / 2 + (x + 0.565) * S, Y = (y) => M[1] + M[3] / 2 + (y - 0.42) * S, K = [C.sys, C.ctrl, C.sys, C.hyd], N = L.length - (i === 1 ? 50 : 0), n = Math.round(segLin(p, t0, t1) * (N - 1)), A = L[n], ab = L.find((v) => v[3] === 1 && v[0] < 0.02), P = (q) => [X(q[0]), Y(q[1])];
    // ---- the country, the wind, the line to the fix, the still-air shape
    g.save(); g.beginPath(); g.rect(...M); g.clip(); land(g, ...M, C); g.fillStyle = alpha(C.bg, 0.45); g.fillRect(...M);
    if (i) for (let j = 0; j < 22; j++) { const k = segLin(p, 0.4, 1) * 7, a = (j * 0.7549 + (side ? 0 : k)) % 1, b = (j * 0.5698 + (side ? k : 0)) % 1, q = [M[0] - 20 + a * (M[2] + 20), M[1] - 20 + b * (M[3] + 20)]; line(g, [q, [q[0] + (side ? 0 : 22 * z), q[1] + (side ? 22 * z : 0)]], alpha(C.ink, 0.36), 1.5); }
    line(g, [[M[0], Y(0)], [X(0), Y(0)]], alpha(C.ink, 0.85), 2.2, { dash: [9, 6] }); if (i) line(g, LAPS[0][2].map(P), alpha(C.ink, 0.45), 1.6, { dash: [4, 5] });
    for (let k = 0; k < 4; k++) { const q = L.slice(0, n + 1).filter((v, j, a) => v[3] === k || (j && a[j - 1][3] === k)).map(P); if (q.length > 1) line(g, q, K[k], 4.5); }
    if (i === 1 && p > 0.5) { const f = seg(p, 0.5, 0.53), y = lerp(Y(0), P(A)[1], f); line(g, [[P(A)[0], Y(0)], [P(A)[0], y]], C.caution, 2.6); line(g, [[P(A)[0] - 6, Y(0)], [P(A)[0] + 6, Y(0)]], C.caution, 2.6); }
    g.restore(); const F = [X(0), Y(0)], u = 9 * z; poly(g, [[F[0], F[1] - u], [F[0] + u, F[1] + u * 0.75], [F[0] - u, F[1] + u * 0.75]], C.accent, C.bg, 1.5); const len = Math.min(0.27 * S, 58 * z); let [ax, ay] = P(A); if (p < 0.02) ax = lerp(X(-0.35), F[0], segLin(p, 0, 0.02));
    top(g, ax, ay, len, A[2] + 90, C, { hi: { wing: C.ink, body: C.ink, tail: C.ink } }); label(g, env.t("نقطة الانتظار"), F[0] + 11 * z, F[1] - 17 * z, { s: T.fs, w: 700, c: C.accent, bg: alpha(C.bg, 0.82), a: "left", mw: M[0] + M[2] - F[0] - 16 * z });
    if (i) { const q = side ? [X(-0.62), Y(0.33)] : [X(-0.75), Y(0.32)], v = 17 * z; arrow(g, q[0] - (side ? 0 : v), q[1] - (side ? v : 0), q[0] + (side ? 0 : v), q[1] + (side ? v : 0), C.ink, 4, 11); T("الريح", ...q, { at: side ? "r" : "b", d: side ? 9 * z : 8 * z }); }
    if (!side && A[4] >= ab[4]) disc(g, ...P(ab), 5.5 * z, C.accent, C.bg, 1.5);
    // ---- beside it: the time of the four parts, or the nose and the track
    g.fillStyle = mix(C.bg, C.panel, 0.6); g.fillRect(...I); line(g, w2 ? [[I[0], 0], [I[0], H]] : [[0, I[1]], [W, I[1]]], C.line, 1.5); const names = ["انعطاف", "الضلع المبتعد", "انعطاف", "الضلع المقترب"], pd = 14 * z;
    if (side) {
      const one = (bx, by, h0, a, nm, c, right) => { const l = Math.min(I[3] * (w2 ? 0.23 : 0.42), 74 * z), d = right ? 1 : -1, r = l * 1.05, e = seg(p, 0.555, 0.59) * (i === 2 ? a : 0), bs = h0 * D2R; line(g, [[bx - d * r * 0.9, by], [bx + d * r * 1.25, by]], c, 2.4, { dash: [6, 5] });
        if (e > 0.5) for (let k = 0; k < Math.round(a / 9); k++) { const s = d * -1, f0 = bs + s * 9.2 * k * D2R, f1 = bs + s * 9.2 * (k + 0.86) * D2R; if (9.2 * k < e) { g.beginPath(); g.moveTo(bx, by); g.arc(bx, by, r * 1.15, Math.min(f0, f1), Math.max(f0, f1)); g.closePath(); g.fillStyle = alpha(C.accent, 0.6); g.fill(); } }
        top(g, bx, by, l, h0 + 90 - d * e, C, { hi: { wing: C.ink, body: C.ink, tail: C.ink } }); label(g, env.t(nm), bx, by + l * 0.68 + 13 * z, { s: T.fs, w: 700, c }); };
      if (w2) { one(I[0] + I[2] / 2, I[3] * 0.24, 0, 9.2, names[3], K[3], true); one(I[0] + I[2] / 2, I[3] * 0.72, 180, 26.7, names[1], K[1], false); } else { one(I[0] + I[2] * 0.75, I[1] + I[3] * 0.42, 0, 9.2, names[3], K[3], true); one(I[0] + I[2] * 0.27, I[1] + I[3] * 0.42, 180, 26.7, names[1], K[1], false); }
    } else {
      const nw = w2 ? 0 : Math.min(98 * z, I[2] * 0.4), x0 = I[0] + pd, bw = I[2] - nw - pd * (w2 ? 2 : 2.4), one = bw / 1.78, top0 = I[1] + 30 * z, rh = (I[3] - 40 * z) / 4, h = Math.min(rh * (w2 ? 0.4 : 0.56), 26 * z), xm = x0 + one; line(g, [[xm, top0 - 4 * z], [xm, top0 + rh * 4]], w2 ? alpha(C.accent, 0.35) : C.accent, w2 ? 1.6 : 2.4);
      for (let k = 0; k < 4; k++) { const s = (k === 1 ? ab : L.find((v) => v[3] === k))[4], T0 = (k < 3 ? L.find((v) => v[3] === k + 1)[4] : L[L.length - 1][4]) - s, v = cl(A[4] - s, 0, T0), y = top0 + rh * k + (w2 ? rh * 0.94 - h : (rh - h) / 2); box(g, x0, y, one, h, 3, mix(C.panel, C.bg, 0.4), C.line, 1); if (v > 0.01) box(g, x0, y, one * v, h, 3, K[k]);
        if (k === 3 && i === 3 && v >= T0 - 0.01) box(g, x0 + one * T0, y, one * (1 - T0), h, 3, alpha(C.caution, 0.35), C.caution, 2); label(g, env.t(names[k]), w2 ? x0 + 4 : I[0] + I[2] - pd, y + (w2 ? -13 * z : h / 2), { s: T.fs, w: A[3] === k ? 700 : 500, c: A[3] === k ? K[k] : C.muted, a: w2 ? "left" : "right", mw: w2 ? bw : nw, bg: w2 ? mix(C.bg, C.panel, 0.6) : null }); line(g, [[xm, y - 3], [xm, y + h + 3]], C.accent, 2.6); }
      disc(g, xm, top0 - 14 * z, 8.5 * z, C.bg, C.accent, 2); line(g, [[xm, top0 - 14 * z], [xm, top0 - 20 * z]], C.accent, 2); line(g, [[xm - 3 * z, top0 - 25 * z], [xm + 3 * z, top0 - 25 * z]], C.accent, 2.4);
    }
  },
};
