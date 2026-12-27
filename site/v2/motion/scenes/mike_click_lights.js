// P264: a dark airport from above. The pilot clicks: too far away nothing happens; nearer, the receiver counts and the lights come on, dim, dim again; the clock runs from the last command and they
// go out while he is still in the pattern; clicked again before the final approach, on the base leg, inside the receiver's range, they stay on for the landing.
import { seg, segLin, lerp, cl, alpha, mix, z1, fit, tags, fade, top, disc, box, line, curve, path, label, PI2, fs1 } from "../draw.js";
const TRK = path(curve([[97, 5], [84, 11], [70, 15], [56, 16], [46, 18], [38, 24], [35, 34], [38, 45], [47, 51], [58, 52.5], [69, 51], [77, 46.5], [79, 40], [76, 34.5], [68, 32], [54, 32], [26, 32]], 8));
const G = [[0.03, 7, 0], [0.19, 7, 1], [0.37, 5, 0.6], [0.47, 3, 0.3], [0.79, 7, 1]], S = 0.011, RNG = 46;           // when the clicks begin, how many, the light they give (0: not heard)
const U = [[0, 0], [0.13, 0.07], [0.19, 0.17], [0.29, 0.27], [0.5, 0.4], [0.58, 0.5], [0.71, 0.61], [0.79, 0.65], [0.86, 0.73], [0.92, 0.82], [1, 0.97]];
export default {
  id: "mike_click_lights", kind: "cockpit", dur: 24,
  labels: { "مستقبِل الأضواء": "Light receiver", "مدى المستقبِل": "Receiver range", "مفتاح الإرسال": "Push-to-talk", "أعلى شدة": "Full brightness", "شدة متوسطة": "Medium", "أدنى شدة": "Lowest", "مطفأة": "Off", "لم يُسمع": "Not heard", "باقي المدة": "Time left", "زمن العدّ": "Counting time" },
  facts: ["pcl.on_duration"],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, A = wide ? [0, 0, W * 0.68, H] : [0, 0, W, H * 0.62], B = wide ? [W * 0.68, 0, W * 0.32, H] : [0, H * 0.62, W, H * 0.38], z = z1(W, H), T = tags(g, W, H, C, env), F = fit(A, 100, 58, 2), s = F.s, fs = fs1(W, H);
    let i = 1; while (i < U.length - 1 && U[i][0] < p) i++; const m = TRK.at(lerp(U[i - 1][1], U[i][1], segLin(p, U[i - 1][0], U[i][0]))), q = F.P(m.x, m.y);
    // the last command, how many clicks of it are done, the light and the clock
    const gi = Math.max(0, G.filter((e) => p >= e[0]).length - 1), [t0, n, br] = G[gi], done = cl(Math.floor((p - t0) / S) + 1, 0, n), end = (e) => e[0] + (e[1] - 1) * S, heard = G.filter((e) => e[2] && p >= end(e)), last = heard[heard.length - 1];
    const left = last ? 1 - segLin(p, end(last), end(last) + (last === G[3] ? 0.195 : 0.8)) : 0; let b = last ? last[2] : 0; if (last) { const o = heard[heard.length - 2]; b = lerp(o && gi !== 4 ? o[2] : 0, last[2], seg(p, end(last), end(last) + 0.02)); } if (left <= 0) b = 0;
    // ---- the ground at night, the receiver and its range
    g.fillStyle = "#000000"; g.fillRect(...A); g.save(); g.beginPath(); g.rect(...A); g.clip(); const c = F.P(38, 26), near = Math.hypot(m.x - 38, m.y - 26) < RNG; disc(g, c[0], c[1], RNG * s, alpha(C.sys, 0.09), alpha(C.sys, near ? 0.8 : 0.4), 1.5);
    const r0 = F.P(18, 32), L = 38 * s, w = 4.6 * s; box(g, r0[0], r0[1] - w / 2, L, w, 1, mix("#000000", C.struct, 0.16 + 0.2 * b), alpha(C.struct, 0.5), 1);
    for (let k = 0; k <= 9; k++) for (const e of [-1, 1]) { const x = r0[0] + L * k / 9, y = r0[1] + e * w * 0.72, u = b ? 0.35 + 0.65 * b : 0; if (b) disc(g, x, y, (0.7 + 2.6 * b) * s, alpha(C.ink, 0.22 * u + 0.04)); disc(g, x, y, Math.max(1.4, 0.48 * s * (1 + 0.5 * b)), b ? alpha(C.ink, u) : alpha(C.muted, 0.35)); }
    line(g, [[c[0], c[1] + 2.2 * s], [c[0], c[1] - 2.6 * s]], C.sys, 2); disc(g, c[0], c[1] - 2.8 * s, 1.1 * s, br && p >= t0 && p < end(G[gi]) + S ? C.accent : C.sys);
    // the track, the wave of each click, the airplane
    line(g, TRK.part(0, 1).map((v) => F.P(...v)), alpha(C.muted, 0.45), 1.2, { dash: [3, 5] });
    for (let k = 0; k < n; k++) { const v = (p - t0 - k * S) / 0.03; if (v > 0 && v < 1) { g.beginPath(); g.arc(q[0], q[1], (3 + (RNG - 1) * v) * s, 0, PI2); g.strokeStyle = alpha(C.accent, 0.9 * (1 - v)); g.lineWidth = 2; g.stroke(); } }
    top(g, q[0], q[1], 9.5 * s, m.a * 180 / Math.PI + 90, C, {}); g.restore();
    // ---- the switch, the clicks counted in their short time, the clock
    const bx = B[0] + 10 * z, by = B[1] + 8 * z, bw = B[2] - 20 * z, bh = B[3] - 16 * z, press = p >= t0 && (p - t0) % S < S * 0.5 && done < n + 1 && p < end(G[gi]) + S ? 1 : 0;
    const K = wide ? [bx + bw * 0.5, by + bh * 0.14] : [bx + bw * 0.11, by + bh * 0.44], kr = wide ? Math.min(bw * 0.12, bh * 0.08) : bh * 0.16; box(g, K[0] - kr * 1.7, K[1] - kr * 1.35, kr * 3.4, kr * 2.7, kr, mix(C.panel, C.struct, 0.35), C.muted, 1.4); disc(g, K[0], K[1], kr * (press ? 0.8 : 1), press ? C.accent : mix(C.panel, C.struct, 0.9), C.ink, 1.5);
    const X0 = wide ? bx : bx + bw * 0.27, XW = wide ? bw : bw * 0.42, Y0 = wide ? by + bh * 0.4 : by + bh * 0.4, rr = Math.min(XW / 7 * 0.36, 11 * z), ok = br > 0;
    for (let k = 0; k < 7; k++) { const x = X0 + XW * (k + 0.5) / 7; disc(g, x, Y0, rr, k < done ? (ok || done < n ? C.accent : alpha(C.muted, 0.6)) : null, k < done ? C.accent : alpha(C.muted, k < n ? 0.9 : 0.25), 1.5); }
    const yb = Y0 + rr + 9 * z; line(g, [[X0, yb - 4], [X0, yb], [X0 + XW, yb], [X0 + XW, yb - 4]], C.muted, 1.4); line(g, [[X0, yb], [X0 + XW * segLin(p, t0, t0 + 8 * S), yb]], C.accent, 2.6);
    const D = wide ? [bx + bw * 0.5, by + bh * 0.76] : [bx + bw * 0.87, by + bh * 0.5], dr = wide ? Math.min(bw * 0.24, bh * 0.14) : bh * 0.23; disc(g, D[0], D[1], dr, C.panel, C.muted, 1.5); if (left > 0) { g.beginPath(); g.moveTo(...D); g.arc(D[0], D[1], dr * 0.86, -Math.PI / 2, -Math.PI / 2 + PI2 * left); g.closePath(); g.fillStyle = alpha(left < 0.25 ? C.caution : C.sys, 0.75); g.fill(); }
    // ---- the names
    const P = (t, x, y, o) => label(g, t, x, y, { s: fs, w: 600, c: C.ink, ...o }), dy = 13 * z;
    P(env.t("مفتاح الإرسال"), K[0] + (wide ? 0 : 6 * z), K[1] + kr * 1.35 + dy, { mw: wide ? bw : bw * 0.3 }); P(env.t("زمن العدّ"), X0 + XW / 2, yb + dy, { c: C.muted }); P(env.t("باقي المدة"), D[0] - (wide ? 0 : 4 * z), D[1] + dr + dy, { mw: wide ? bw : bw * 0.28 }); P(env.fact("pcl.on_duration"), D[0], D[1] - dr - 10 * z, { s: fs - 1, c: C.muted, mw: dr * 3 });
    const st = p < 0.098 ? "" : gi === 0 ? "لم يُسمع" : !b ? "مطفأة" : last[2] > 0.9 ? "أعلى شدة" : last[2] > 0.5 ? "شدة متوسطة" : "أدنى شدة";
    T.keep([q[0] - 6 * s, q[1] - 6 * s, 12 * s, 12 * s]); T.keep([r0[0] - 4, r0[1] - w, L + 8, 2 * w]); if (st) T(st, r0[0] + L / 2, r0[1] + w, { at: "bB", d: 6 * z, s: fs + 1, w: 700, c: gi === 0 || !b ? C.muted : C.accent });
    if (p < 0.36) T("مستقبِل الأضواء", c[0], c[1] - 3 * s, { at: "tl", d: 8 }); if (p < 0.18) T("مدى المستقبِل", ...F.P(77, 50.5), { at: "lb", d: 6, c: C.sys });
  },
};
