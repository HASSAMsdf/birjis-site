// P101: the pilot's own hands and feet, seen from the seat (forward is up in the picture), and beside them the aircraft's answer: the left hand turns and pulls the wheel, the feet move the pedals,
// the right hand pushes the throttle, goes to the trim wheel and the flap lever, and comes back to the throttle.
import { cl, seg, lerp, alpha, mix, split, fit, z1, tags, line, box, disc, poly, arrow, curve, at, fade, side, rear, top, topAt, sky, wind, bar, D2R } from "../draw.js";
const k = (p, a, b, c, d) => seg(p, a, b) - seg(p, c, d);
const L = { "اليد اليسرى": "Left hand", "اليد اليمنى": "Right hand", "الكعبان على الأرضية": "Heels on the floor", "الجناح الأيمن ينخفض": "Right wing goes down", "الأنف يرتفع": "Nose goes up", "الأنف إلى اليمين": "Nose goes right", "القدرة": "Power", "الخانق": "Throttle", "عجلة الموازنة": "Trim wheel", "ذراع القلابات": "Flap lever", "انعطاف متناسق": "Coordinated turn" }, [LH, RH, HEELS, WING, NOSE, YAW, POWER, THR, TRIM, FLAP, COORD] = Object.keys(L);
export default {
  id: "hands_feet", kind: "cockpit", dur: 26,
  labels: L,
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.62), wide = B[0] > 0, z = z1(W, H), T = tags(g, W, H, C, env), { s, P: P0 } = fit(A, 100, 80, 6), n = (v) => v * s, kx = cl(A[2] / A[3] / 1.25, 1, 1.28), P = (x, y) => P0(50 + (x - 50) * kx, y), Q = (l) => l.map((v) => P(...v));
    const turn = k(p, 0.14, 0.2, 0.25, 0.29) + 0.6 * seg(p, 0.92, 0.97), pull = k(p, 0.31, 0.37, 0.41, 0.45), ped = k(p, 0.47, 0.53, 0.57, 0.61) + 0.45 * seg(p, 0.92, 0.97), thr = 0.35 + 0.65 * seg(p, 0.63, 0.7), tr = seg(p, 0.79, 0.83), fl = seg(p, 0.865, 0.885), fh = p > 0.86 && p < 0.92;
    const O = C.accent, skin = mix(C.panel, C.ink, 0.74), metal = mix(C.panel, C.struct, 0.55), BX = (x, y, w, h, r, f, e) => box(g, ...P(x, y), n(w), n(h), r, f, e);
    // the panel, its screens, the pedestal
    poly(g, Q(curve([[3, 13], [12, 6], [50, 3], [88, 6], [97, 13]], 6).concat([[97, 31], [3, 31]])), mix(C.bg, C.panel, 0.9), C.muted);
    for (const x of [15, 47]) BX(x, 9, 27 * kx, 17, 3, "#05070a", C.line); g.save(); g.beginPath(); g.rect(...P(16, 10), n(25 * kx), n(15)); g.clip(); at(...P(28.5, 17.5), -turn * 24 * D2R, () => { const y = n(pull * 4), R = n(40); g.fillStyle = mix(C.bg, C.ctrl, 0.5); g.fillRect(-R, -R, 2 * R, R + y); g.fillStyle = "#5b3b20"; g.fillRect(-R, y, 2 * R, R); }, g); g.restore(); for (const x of [23, 30]) line(g, Q([[x, 17.5], [x + 4, 17.5]]), O);
    poly(g, Q([[55, 31], [77, 31], [74, 79], [58, 79]]), mix(C.bg, C.panel, 0.8), C.line);
    // throttle and mixture: forward (up) is in; the flap lever; the trim wheel
    const ty = 45 - 9 * thr; for (const [x, y, c, r] of [[63, ty, mix(C.panel, C.ink, 0.25), 3], [71.5, 36, mix(C.panel, C.power, 0.75), 2.4]]) { line(g, Q([[x, 31], [x, y]]), C.struct, n(1.3), { cap: "butt" }); disc(g, ...P(x, y), n(r), c); }
    BX(83, 17, 5, 12, 3, C.bg, C.muted); box(g, P(85, 0)[0] - n(3.5), P(0, 17.5 + fl * 5)[1], n(8), n(3), 2, fh ? O : C.ink);
    BX(62, 52, 5, 17, n(2), metal, C.muted); for (let i = 0; i < 6; i++) { const y = 53 + ((i * 2.6 + tr * 7) % 15.6), [x, Y] = P(62, y); line(g, [[x, Y], [x + n(5), Y]], p > 0.77 && p < 0.86 ? O : C.muted, 1.6); }
    // the pedals and the shoes: the heel stays on the floor, the ball of the foot pushes
    for (const [x, d] of [[18, -1], [36, 1]]) { const y = 58 - d * ped * 5, [X] = P(x, 0); line(g, Q([[x, 50], [x, y]]), C.struct, n(1.6)); box(g, X - n(6), P(0, y - 3)[1], n(12), n(6), 3, metal, d > 0 && ped > 0.05 ? O : C.ink, 1.8);
      poly(g, curve([[-3.2, 76], [-3.4, 70], [-4.2, y + 3], [-2.4, y - 1.4], [2.4, y - 1.4], [4.2, y + 3], [3.4, 70], [3.2, 76], [0, 78], [-3.2, 76]], 5).map((v) => [X + n(v[0]), P(0, v[1])[1]]), mix(C.panel, C.ink, 0.38), C.bg); }
    // the wheel, then the arms: the right hand's way is throttle, trim wheel, flap lever, throttle
    const wy = 35 + pull * 6, ws = 1 + 0.1 * pull, wa = turn * 38 * D2R, [ox, oy] = P(28.5, wy), grip = (x, y) => [ox + n(ws * (x * Math.cos(wa) - y * Math.sin(wa))), oy + n(ws * (x * Math.sin(wa) + y * Math.cos(wa)))];
    line(g, [P(28.5, 28), [ox, oy]], C.struct, n(3)); line(g, curve([[-11, -8], [-13, -3], [-11, 3], [-4, 3.6], [0, 1.5], [4, 3.6], [11, 3], [13, -3], [11, -8]], 6).map((v) => grip(...v)), turn + pull > 0.05 ? O : mix(C.panel, C.ink, 0.45), n(3.2)); disc(g, ox, oy, n(3.4), metal, C.ink);
    const st = [[0, 63, ty], [0.75, 63, ty], [0.79, 64, 56.5], [0.83, 64, 63.5], [0.835, 64, 63.5], [0.862, 85, 20], [0.885, 85, 25], [0.89, 85, 25], [0.915, 63, ty]]; let i = 0; while (i < st.length - 2 && p > st[i + 1][0]) i++; const u = seg(p, st[i][0], st[i + 1][0]), rh = P(lerp(st[i][1], st[i + 1][1], u), lerp(st[i][2], st[i + 1][2], u)), lh = grip(-12.5, -3);
    for (const [q, e, o, a] of [[lh, [6, 58], [-4, 78], 1.9], [rh, [90, 60], [104, 78], 0.9]]) { line(g, curve([P(...o), P(...e), [q[0] + Math.cos(a) * n(3.5), q[1] + Math.sin(a) * n(3.5)]], 8), mix(C.panel, C.ctrl, 0.45), n(6)); at(...q, a - Math.PI / 2, () => { for (let j = 0; j < 4; j++) line(g, [[n(-2.5 + j * 1.75), 0], [n(-2.8 + j * 1.95), n(-3.4 + Math.abs(j - 1.4) * 0.5)]], skin, n(1.45)); line(g, [[n(-2), n(1.5)], [n(-4), n(-0.6)]], skin, n(1.6)); disc(g, n(0.1), n(1), n(3), skin); }, g); }
    // the direction of each push
    const ar = (x, a, b) => arrow(g, ...P(x, a), ...P(x, b), O, 3.2, 10);
    if (turn > 0.5 && p < 0.3) { const q = []; for (let j = 0; j <= 12; j++) { const a = -2.1 + j / 9; q.push([ox + Math.cos(a) * n(19), oy + Math.sin(a) * n(19)]); } line(g, q.slice(0, 11), O, 3.2); arrow(g, ...q[9], ...q[12], O, 3.2, 10); }
    if (pull > 0.3) ar(46, 32, 43); if (ped > 0.3 && p < 0.62) ar(46, 64, 54); if (p > 0.64 && p < 0.75) ar(56.5, 45, 35);
    // ---- the aircraft's answer
    g.save(); g.beginPath(); g.rect(...B); g.clip(); sky(g, ...B, C, { top: 0.1, low: 0.24 }); const cx = B[0] + B[2] / 2, cy = B[1] + B[3] * 0.45, len = Math.min(B[2] * (wide ? 0.8 : 0.62), B[3] * 1.5), v1 = k(p, 0.13, 0.145, 0.288, 0.3) + seg(p, 0.905, 0.92), v3 = k(p, 0.45, 0.465, 0.61, 0.62), mid = (a) => line(g, a, alpha(C.ink, 0.35), 1.4, { dash: [5, 6] });
    fade(g, 1 - v1 - v3, () => { wind(g, B, 0, (40 * p + 60 * Math.max(0, p - 0.63) * thr) * 60 * z, alpha(C.ink, 0.28), { n: 18, len: 14 + 57 * (thr - 0.35) }); side(g, cx - len * 0.12, cy, len, 11 * pull, C, { prop: true, turn: { elevator: -20 * pull, wing_flaps: 12 * fl }, hi: { ...(pull > 0.05 && { elevator: O }), ...(fh && { wing_flaps: O }) } }); });
    fade(g, v1, () => { mid([[B[0], cy], [B[0] + B[2], cy]]); rear(g, cx, cy, Math.min(B[2] * 0.84, B[3] * 1.9), 20 * turn, C, { ail: turn, rud: ped, hi: { ail: O, rud: O } }); });
    fade(g, v3, () => { mid([[cx, B[1]], [cx, B[1] + B[3]]]); const y = B[1] + B[3] * (wide ? 0.4 : 0.32), S = Math.min(B[2] * 0.7, B[3] * 0.78), [u, v] = topAt("rudder", cx, y, S, 22 * ped), d = (90 - 4 * ped) * D2R; top(g, cx, y, S, 22 * ped, C, { hi: { rudder: O } }); line(g, [[u, v], [u + Math.cos(d) * S * 0.09, v + Math.sin(d) * S * 0.09]], O, 4 * z); });
    g.restore(); line(g, wide ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 2);
    // the names
    const by = B[1] + B[3] - 14 * z, say = (on, t) => on && T(t, cx, by, { at: "c", c: O }), nm = (on, t, x, y, a) => on && T(t, ...P(x, y), { at: a, d: 7, c: O });
    if (p < 0.13) { T(LH, ...lh, { at: "tr", d: n(9) }); T(RH, ...P(74, 45), { at: "r", d: 6 }); T(HEELS, ...P(27, 74), { at: "rb", d: n(15) }); }
    say(turn > 0.6 && p < 0.29, WING); say(pull > 0.6, NOSE); say(ped > 0.6, YAW); say(p > 0.955, COORD);
    nm(p > 0.785 && p < 0.84, TRIM, 61, 60, "l"); nm(fh && p < 0.9, FLAP, 80, 24, "l");
    if (p > 0.64 && p < 0.755) { T(THR, ...P(68, 45), { at: "r", d: 8 }); const x = B[0] + B[2] * 0.2, q = B[2] * 0.44; bar(g, x, by - 7, q, 13, thr, C, { c: O }); T(POWER, x + q + 6, by, { at: "r", d: 4, c: O }); }
  },
};
