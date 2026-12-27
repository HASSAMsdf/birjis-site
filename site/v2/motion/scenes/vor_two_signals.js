// P237: why a VOR knows where you are. The station from above: one signal goes out the same to every side (a ring each time the beam looks at magnetic north), the other turns with the beam. The strip beside it is one turn of
// the beam: the peak of the first signal is always at N, the peak of the second comes when the beam looks at the airplane. The gap between the two peaks is the radial; turning the airplane on the spot does not move it.
import { cl, seg, lerp, alpha, mix, z1, tags, top, line, arrow, disc, box, poly, label, fade, D2R, PI2 } from "../draw.js";
const TURN = 1 / 9, RAD = (p) => 90 * seg(p, 0.28, 0.4) + 90 * seg(p, 0.5, 0.57) + 90 * seg(p, 0.62, 0.69) + 45 * seg(p, 0.75, 0.8);
export default {
  id: "vor_two_signals", kind: "diagram", dur: 28,
  labels: { "الإشارة المرجعية": "Reference signal", "الإشارة المتغيرة": "Variable signal", "فرق الطور": "Phase difference", "الشعاع": "Radial", "المقدمة تدور": "The nose turns", "الرقم ثابت": "The number stays" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), REF = C.sys, VAR = C.accent, mw = W * 0.55, S = [mw * 0.5, H * 0.535], R = Math.min(mw * 0.41, H * 0.355), rad = RAD(p), B = ((p / TURN) % 1) * 360, V = (a, r) => [S[0] + Math.sin(a * D2R) * r, S[1] - Math.cos(a * D2R) * r];
    // ---- the ground from above: the station, its two signals, the airplane on a ring round it
    g.save(); g.beginPath(); g.rect(0, 0, mw, H); g.clip(); g.fillStyle = mix(C.bg, C.hyd, 0.1); g.fillRect(0, 0, mw, H);
    const on1 = seg(p, 0.02, 0.06), on2 = seg(p, 0.09, 0.13), ring = B / 360; if (p > 0.02) disc(g, ...S, ring * R * 1.7, alpha(REF, 0.13 * (1 - ring) * on1), alpha(REF, (1 - ring) * 0.95 * on1), 3);
    for (let i = 0; i < 16; i++) poly(g, [S, V(B - i * 3, R), V(B - i * 3 - 3.4, R)], alpha(VAR, 0.5 * on2 * (1 - i / 16) ** 1.4)); fade(g, on2, () => line(g, [S, V(B, R)], VAR, 2.4));
    disc(g, ...S, R, null, alpha(C.ink, 0.35), 1.2); for (let q = 0; q < 360; q += 10) line(g, [V(q, R * (q % 90 ? 0.965 : 0.93)), V(q, R)], alpha(C.ink, q % 90 ? 0.4 : 0.8), q % 90 ? 1 : 1.8); ["N", "E", "S", "W"].forEach((t, i) => label(g, t, ...V(i * 90, R + 9 * z), { s: 12.5 * z, w: 700, c: i ? C.muted : REF }));
    // how much of the turn lies between north and the airplane
    if (p > 0.24) { const r0 = R * 0.25; g.beginPath(); g.moveTo(...S); g.arc(...S, r0, -Math.PI / 2, -Math.PI / 2 + rad * D2R); g.closePath(); g.fillStyle = alpha(C.hyd, 0.38); g.fill(); g.strokeStyle = C.hyd; g.lineWidth = 2; g.stroke(); }
    const hx = []; for (let k = 0; k < 6; k++) hx.push([S[0] + Math.cos(k * 60 * D2R) * 9 * z, S[1] + Math.sin(k * 60 * D2R) * 9 * z]); poly(g, hx, C.bg, C.ink, 2.2); disc(g, ...S, 2.4 * z, C.ink);
    const P = V(rad, R * 0.62), L = 40 * z, spin = 360 * seg(p, 0.86, 0.965), hdg = 90 + rad + spin, near = Math.max(0, 1 - Math.min((B - rad + 360) % 360, (rad - B + 360) % 360) / 14) * on2; if (p > 0.76) arrow(g, ...S, ...V(rad, R * 1.24), C.hyd, 3, 12); if (near) disc(g, ...P, L * 0.62, alpha(VAR, 0.4 * near), alpha(VAR, near), 2);
    top(g, ...P, L, hdg, C); T.keep([P[0] - L * 0.5, P[1] - L * 0.5, L, L]); if (spin > 2 && spin < 358) { g.beginPath(); g.arc(...P, L * 0.7, (hdg - 90 - 70) * D2R, (hdg - 90 - 12) * D2R); g.strokeStyle = C.ctrl; g.lineWidth = 3; g.stroke(); const e = [P[0] + Math.sin((hdg - 12) * D2R) * L * 0.7, P[1] - Math.cos((hdg - 12) * D2R) * L * 0.7]; arrow(g, e[0] - Math.cos((hdg - 12) * D2R) * 3, e[1] - Math.sin((hdg - 12) * D2R) * 3, e[0] + Math.cos((hdg - 12) * D2R) * 8, e[1] + Math.sin((hdg - 12) * D2R) * 8, C.ctrl, 3, 9); }
    g.restore(); line(g, [[mw, 0], [mw, H]], C.muted, 1.5);
    // ---- one turn of the beam on a strip: two waves and a light that runs with the beam
    const x0 = mw + 13 * z, x1 = W - 13 * z, X = (a) => lerp(x0, x1, a / 360), h1 = H * 0.075, yr = H * 0.17, yv = H * 0.475, wave = (y, k, c, a) => { line(g, [[x0, y], [x1, y]], alpha(C.ink, 0.25), 1); const q = []; for (let i = 0; i <= 72; i++) q.push([X(i * 5), y - Math.cos((i * 5 - k) * D2R) * h1]); fade(g, a, () => line(g, q, c, 3)); }; T.keep([x0, yr - h1, x1 - x0, 2 * h1]); T.keep([x0, yv - h1, x1 - x0, 2 * h1]);
    for (let i = 0; i < 5; i++) { line(g, [[X(i * 90), yr - h1 * 1.1], [X(i * 90), yv + h1 * 1.1]], alpha(C.ink, 0.16), 1); label(g, "NESWN"[i], X(i * 90), yv + h1 + 12 * z, { s: 12 * z, w: 700, c: i % 4 ? C.muted : REF }); }
    wave(yr, 0, REF, on1); wave(yv, rad, VAR, on2); const bx = X(B); line(g, [[bx, yr - h1 * 1.15], [bx, yv + h1 * 1.1]], alpha(C.ink, 0.45), 1.4); if (on1) disc(g, bx, yr - Math.cos(B * D2R) * h1, 5 * z, REF, C.bg, 1.6); if (on2 > 0.5) disc(g, bx, yv - Math.cos((B - rad) * D2R) * h1, 5 * z, VAR, C.bg, 1.6);
    if (p > 0.24) { line(g, [[X(0), yr - h1], [X(0), yv - h1]], REF, 1.8, { dash: [4, 4] }); line(g, [[X(rad), yr + h1 * 1.2], [X(rad), yv - h1]], VAR, 1.8, { dash: [4, 4] }); const ym = yv - h1 - 14 * z; if (rad > 4) { arrow(g, X(0), ym, X(rad), ym, C.hyd, 3.4, 10); } label(g, env.t("فرق الطور"), (x0 + x1) / 2, ym - 17 * z, { s: T.fs, w: 700, c: C.hyd, mw: x1 - x0 }); }
    fade(g, on1, () => label(g, env.t("الإشارة المرجعية"), (x0 + x1) / 2, yr - h1 - 13 * z, { s: T.fs, w: 700, c: REF, mw: W - mw - 8 })); 
    // ---- what the receiver reads
    const by = H * 0.79, bw = Math.min(W - mw - 24 * z, 128 * z), bh = 46 * z, cx = (mw + W) / 2, n = Math.round(rad) || 360; fade(g, seg(p, 0.2, 0.25), () => { box(g, cx - bw / 2, by - bh / 2, bw, bh, 6, "#000000", spin > 2 ? C.hyd : C.muted, spin > 2 ? 3 : 1.6); label(g, String(n).padStart(3, "0"), cx, by + 1, { s: 30 * z, w: 700, mono: true, c: C.hyd }); }); T.keep([cx - bw / 2, by - bh / 2, bw, bh]);
    if (on2 > 0.5) label(g, env.t("الإشارة المتغيرة"), cx, yv + h1 + 29 * z, { s: T.fs, w: 700, c: VAR, mw: W - mw - 8 }); if (p > 0.2) label(g, env.t(p > 0.84 ? "الرقم ثابت" : "الشعاع"), cx, by + bh / 2 + 13 * z, { s: T.fs, w: 700, c: C.hyd, mw: W - mw - 8 }); if (p > 0.85) label(g, env.t("المقدمة تدور"), S[0], S[1] - R - 36 * z, { s: T.fs, w: 700, c: C.ctrl, mw: mw - 8 });
  },
};
