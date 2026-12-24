// P092: first read where the nose is (speed and altitude), then recover. Nose high: forward and power, then the wings. Nose low and banked: pulling only tightens the turn, so power back, WINGS FIRST, then the nose up gently to the horizon.
import { cl, seg, lerp, alpha, mix, split, z1, tags, horizon, side, rear, arrow, line, box, lever, cross, D2R } from "../draw.js";
export default {
  id: "unusual_attitude", kind: "cockpit", dur: 24,
  labels: { "السرعة": "Airspeed", "الارتفاع": "Altitude", "القدرة": "Power", "المقدمة مرتفعة": "Nose high", "المقدمة منخفضة": "Nose low", "الرفع": "Lift", "من الجنب": "From the side", "من الخلف": "From behind", "الانعطاف يضيق": "The turn tightens", "الجناحان أولاً": "Wings first", "إلى الأفق": "To the horizon", "الطيران المستوي": "Level flight", "ثم الجناحان": "Then the wings" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.55), z = z1(W, H), T = tags(g, W, H, C, env), wide = B[0] > 0, low = p >= 0.4;
    const f1 = seg(p, 0.2, 0.28), w1 = seg(p, 0.28, 0.35), dive = seg(p, 0.4, 0.44), pull = seg(p, 0.54, 0.6) - seg(p, 0.68, 0.7), lev = seg(p, 0.72, 0.8), rise = seg(p, 0.86, 0.95);
    const pit = low ? -17 * dive + 17 * rise - 4 * pull : 23 * (1 - f1), bank = low ? 48 * dive + 14 * seg(p, 0.54, 0.63) - 62 * lev : 26 * (1 - w1), roll = low ? seg(p, 0.79, 0.81) - seg(p, 0.71, 0.73) : seg(p, 0.34, 0.36) - seg(p, 0.28, 0.3), bad = pull > 0.4 ? C.power : C.accent, lift = 1 + 0.75 * pull + 0.22 * (rise - seg(p, 0.95, 1));
    // the trends: the speed and the altitude tell which way the nose points
    const vs = low ? 0.9 * dive * (1 - 0.55 * lev) * (1 - rise) + 0.2 * pull : -0.85 * (1 - f1), va = low ? -dive * (1 - rise) : 0.85 * (1 - f1), pow = low ? 0.62 - 0.62 * seg(p, 0.69, 0.73) + 0.55 * seg(p, 0.95, 0.99) : lerp(0.4, 0.95, f1) - 0.33 * seg(p, 0.35, 0.39);
    const run = (f) => { let s = 0; for (let i = 0; i < 40; i++) { const q = p * (i + 0.5) / 40; s += f(q); } return s * p / 40; }, V = (q) => (q < 0.4 ? -0.85 * (1 - seg(q, 0.2, 0.28)) : 0.9 * seg(q, 0.4, 0.44) * (1 - 0.55 * seg(q, 0.72, 0.8)) * (1 - seg(q, 0.86, 0.95))), Q = (q) => (q < 0.4 ? 0.85 * (1 - seg(q, 0.2, 0.28)) : -seg(q, 0.4, 0.44) * (1 - seg(q, 0.86, 0.95)));
    // the attitude indicator between the two tapes, the power lever beside it
    const tw = Math.min(42 * z, A[2] * 0.13), top0 = A[1] + 30 * z, hh = A[3] - 62 * z, hw = Math.min(A[2] - 2 * tw - 66 * z, hh * 1.7), hx = A[0] + (A[2] - 30 * z - hw) / 2, h2 = Math.min(hh, hw * 1.4), hy = top0 + (hh - h2) / 2;
    horizon(g, hx, hy, hw, h2, pit, bank, C);
    const tape = (X, v, tr, nm) => { box(g, X, hy, tw, h2, 4, C.panel, C.muted); g.save(); g.beginPath(); g.rect(X, hy, tw, h2); g.clip(); const st = 15 * z, o = ((v % st) + st) % st; for (let i = -1; i < h2 / st + 2; i++) line(g, [[X + tw - 4, hy + i * st + o], [X + tw - (Math.round((v - o) / st) - i) % 2 ? X + tw - 12 * z : X + tw - 16 * z, hy + i * st + o]], C.muted, 1.5); g.restore(); const c = hy + h2 / 2; line(g, [[X - 3, c], [X + tw * 0.5, c]], C.ink, 2.4); if (Math.abs(tr) > 0.06) arrow(g, X + tw * 0.32, c, X + tw * 0.32, c - tr * h2 * 0.42, C.accent, 5 * z, 13 * z); T(nm, X + tw / 2, hy, { at: "t", d: 3, c: Math.abs(tr) > 0.3 ? C.accent : C.muted }); };
    tape(hx - tw - 6 * z, 620 * z * run(V), vs, "السرعة"); tape(hx + hw + 6 * z, 620 * z * run(Q), va, "الارتفاع"); const lx = A[0] + A[2] - (wide ? 24 : 19) * z; lever(g, lx, hy + h2 * 0.52, h2 * 0.62, pow, C, f1 > 0.05 && p < 0.35 || p > 0.69 && p < 0.84 ? C.accent : C.struct); 
    const say = p < 0.27 ? "المقدمة مرتفعة" : p < 0.345 ? "ثم الجناحان" : p < 0.4 || p > 0.95 ? "الطيران المستوي" : "المقدمة منخفضة"; T(say, hx + hw / 2, hy + h2, { at: "b", d: 2, c: say === "الطيران المستوي" ? C.hyd : C.accent });
    T("القدرة", A[0] + A[2] - 28 * z, hy + h2, { at: "b", d: 2, c: f1 > 0.05 && p < 0.35 || p > 0.69 && p < 0.84 ? C.accent : C.muted });
    // the airplane itself: from the side the nose, from behind the wings with the lift standing on them
    line(g, wide ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 1.5); const S = wide ? [B[0], B[1], B[2], B[3] * 0.44] : [B[0], B[1], B[2] * 0.48, B[3]], R = wide ? [B[0], B[1] + B[3] * 0.44, B[2], B[3] * 0.56] : [B[0] + B[2] * 0.48, B[1], B[2] * 0.52, B[3]];
    line(g, [[S[0] + 8, S[1] + S[3] * 0.56], [S[0] + S[2] - 8, S[1] + S[3] * 0.56]], mix(C.bg, C.hyd, 0.55), 1.6); side(g, S[0] + S[2] * 0.45, S[1] + S[3] * 0.54, Math.min(S[2] * 0.84, S[3] * 1.2), pit, C, { prop: true, turn: { elevator: low ? -16 * pull - 9 * (rise - seg(p, 0.95, 1)) : 14 * (seg(p, 0.18, 0.21) - seg(p, 0.31, 0.34)) }, hi: pull > 0.2 || (rise > 0.05 && rise < 0.98) || (p > 0.19 && p < 0.33) ? { elevator: bad } : {} }); T("من الجنب", S[0] + S[2] / 2, S[1] + 2, { at: "b", d: 1, c: C.muted, w: 500 });
    if (rise > 0.1) T("إلى الأفق", S[0] + S[2] * 0.3, S[1] + S[3] * 0.56, { at: "tT", d: 17 * z, c: C.hyd });
    const cx = R[0] + R[2] * 0.5, cy = R[1] + R[3] * 0.63, span = Math.min(R[2] * 0.74, R[3] * 0.8), L = Math.min(R[3] * 0.27, span * 0.36) * lift, b = bank * D2R, e = [cx + Math.sin(b) * L, cy - Math.cos(b) * L]; rear(g, cx, cy, span, bank, C, { ail: roll, rud: roll * 0.8 }); T("من الخلف", R[0] + R[2] / 2, R[1] + 2, { at: "b", d: 1, c: C.muted, w: 500 });
    arrow(g, cx, cy, ...e, C.hyd, 3.6, 11); if (Math.abs(bank) > 20) { arrow(g, cx, cy - 2, e[0], cy - 2, bad, 3, 9); line(g, [[e[0], cy], e], alpha(C.hyd, 0.5), 1.2, { dash: [4, 4] }); }
    if (pull > 0.4) { T("الانعطاف يضيق", e[0], cy, { at: "br", d: 8, c: C.power }); cross(g, S[0] + S[2] * 0.14, S[1] + S[3] * 0.84, 10 * z, C); } else if (lev > 0.3 && p < 0.86) T("الجناحان أولاً", cx, cy + span * 0.2, { at: "bB", d: 2, c: C.hyd }); if (pull < 0.4) T("الرفع", ...e, { at: "trl", d: 5, c: C.hyd });
  },
};
