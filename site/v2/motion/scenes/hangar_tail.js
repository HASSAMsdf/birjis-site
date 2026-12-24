// E023: the hangar door is the narrow place, and the tail does not keep its height. Above, from behind: both wingtips and the fin against the door, a watcher at each. Below, from the side: the aircraft is towed in,
// the nosewheel drops into a low spot, the nose strut gives, the nose goes down and the tail up toward the door; a stop signal is obeyed. Last: a soft strut keeps the tail high all the time. The tilt is drawn larger than life.
import { seg, segLin, lerp, alpha, mix, z1, tags, side, sideAt, ground, rear, person, wheel, line, box, arrow, cross, tick, disc, D2R } from "../draw.js";
// go: how far the door has passed over the aircraft, 0..1 to the stop just ahead of the fin, 1..2 on past the tail
const go = (p) => segLin(p, 0.17, 0.5) + seg(p, 0.68, 0.8), soft = (p) => seg(p, 0.86, 0.94);
export default {
  id: "hangar_tail", kind: "diagram", dur: 24,
  labels: { "مراقب طرف الجناح": "Wing walker", "ارتفاع الباب": "Door height", "قضيب السحب": "Tow bar", "أرض غير مستوية": "Uneven ground", "قف": "Stop", "الذيل يرتفع": "Tail rises", "دعامة ناقصة الضغط": "Under-inflated strut", "من الخلف": "From behind" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const h1 = Math.round(H * 0.37), A = [0, 0, W, h1], B = [0, h1, W, H - h1], z = z1(W, H), T = tags(g, W, H, C, env), again = p > 0.845, k = go(p);
    // from the side the aircraft stays in the picture; the door and the floor pass by it. The low place comes under the nosewheel when the door is just ahead of the fin
    const len = Math.min(B[2] * 0.7, B[3] * 1.75), X = B[2] * 0.5 - len * 0.1, fy = B[1] + B[3] - Math.max(B[3] * 0.15, 30 * z + 8), Y = fy - ground(len), M = sideAt("main_wheel_tire", X, Y, len), N = sideAt("nose_wheel_tire", X, Y, len), stop = X + len * 0.48 - 17 * z, dx = again ? X - len * 0.5 : k < 1 ? lerp(X - len * 0.5, stop, k) : lerp(stop, X + len * 0.64 + 18 * z, k - 1), sh = again ? 9e3 : dx - stop, dep = (v) => 1 - seg(Math.abs(v), 11 * z, 26 * z);
    const rise = again ? soft(p) : dep(sh), hit = rise > 0.75, dark = seg(p, 0.815, 0.843) * (1 - seg(p, 0.846, 0.87)), hot = hit ? C.power : C.muted;
    // from behind, in the doorway
    const u = Math.min(A[2] * 0.8 / 11, A[3] / 4.4), x = A[0] + A[2] / 2, gy = A[3] - 22 * z, y = gy - 1.96 * u, dh = y - 1.12 * u, dw = 6.15 * u, wl = mix(C.panel, C.struct, 0.45);
    g.fillStyle = mix(C.bg, C.struct, 0.12); g.fillRect(x - dw, dh, 2 * dw, gy - dh); line(g, [[A[0] + 6, gy], [A[0] + A[2] - 6, gy]], C.muted, 2); for (const s of [-1, 1]) box(g, s < 0 ? x - dw - 0.3 * u : x + dw, dh - 0.3 * u, 0.3 * u, gy - dh + 0.3 * u, 1, wl, C.muted, 1.2); box(g, x - dw - 0.3 * u, dh - 0.4 * u, 2 * dw + 0.6 * u, 0.4 * u, 1, hit ? mix(C.panel, C.power, 0.6) : wl, hit ? C.power : C.muted, 1.2);
    const f = 0.36 * rise * u; box(g, x - 0.06 * u, y - 0.75 * u - f, 0.12 * u, f + 0.3 * u, 1, mix(C.panel, C.struct, 0.42), hit ? C.power : C.muted, 1.1); rear(g, x, y, 11 * u, 0, C); const look = p < 0.16; for (const s of [-1, 1]) { person(g, x + s * 5.0 * u, gy, 1.66 * u, C, { face: s, c: look ? C.accent : mix(C.panel, C.ink, 0.72), reach: hit ? [x + s * 4.6 * u, gy - 2 * u] : null }); if (look) arrow(g, x + s * 5.52 * u, y - 0.34 * u, x + s * 6.1 * u, y - 0.34 * u, C.accent, 2 * z, 6 * z); } if (look) arrow(g, x + 0.3 * u, y - 0.6 * u, x + 0.3 * u, dh, C.accent, 2 * z, 6 * z);
    line(g, [[0, B[1] + 6], [W, B[1] + 6]], C.line, 1);
    g.save(); g.beginPath(); g.rect(B[0], B[1] + 7, B[2], B[3]); g.clip(); const a = -8 * rise, r = a * D2R, rot = (px, py) => { const i = px - M[0], j = py - M[1]; return [M[0] + i * Math.cos(r) - j * Math.sin(r), M[1] + i * Math.sin(r) + j * Math.cos(r)]; }, rm = fy - M[1], rn = fy - N[1], tip = rot(X + len * 0.581, Y - ground(len)), hy = Y - ground(len) - len * 0.062;
    // the hangar is to the left of its door; the floor has a low place where the nosewheel comes when the tail is under the door
    g.fillStyle = mix(C.bg, C.struct, 0.14); g.fillRect(B[0], B[1], Math.max(0, dx - B[0]), fy - B[1]); const dip = N[0] + sh, dd = 6 * z, fl = [[B[0], fy], [dip - 26 * z, fy], [dip - 11 * z, fy + dd], [dip + 11 * z, fy + dd], [dip + 26 * z, fy], [B[0] + B[2], fy]].filter((v) => v[0] >= B[0] && v[0] <= B[0] + B[2]); g.beginPath(); fl.forEach((v, i) => (i ? g.lineTo(...v) : g.moveTo(...v))); g.lineTo(B[0] + B[2], H); g.lineTo(B[0], H); g.closePath(); g.fillStyle = mix(C.panel, C.struct, 0.3); g.fill(); line(g, fl, C.muted, 2); for (let i = -2; i < 9; i++) { const e = dx + i * 52 * z - 90 * z; line(g, [[e, fy + 14 * z], [e + 16 * z, fy + 14 * z]], alpha(C.ink, 0.25), 2); }
    line(g, [[B[0] + 4, hy], [B[0] + B[2] - 4, hy]], hot, 1.6, { dash: [6, 5] }); const o = rot(X, Y); side(g, o[0], o[1], len, a, C, { gear: false, hi: hit ? { rudder: C.power } : {} });
    // the wheels stay on the floor; the nose strut takes up the difference
    const wh = [N[0], N[1] + dd * dep(sh)], q1 = rot(N[0] + len * 0.012, N[1] - rn * 2.2), m1 = rot(M[0], M[1] - rm * 2.2), sc = rise > 0.1 ? C.accent : C.ink; line(g, [m1, M], mix(C.panel, C.ink, 0.6), 4.5 * z); line(g, [q1, wh], sc, 3.4 * z); wheel(g, M[0], M[1], rm, 0.4, C); wheel(g, wh[0], wh[1], rn, 0.4, C);
    box(g, dx - 7 * z, B[1] - 4, 14 * z, hy - B[1] + 4, 1, hit && !again ? mix(C.panel, C.power, 0.6) : wl, hot, 1.4);
    // one person with the tow bar ahead of the nosewheel
    const hx = N[0] - len * 0.2, ph = len * 0.205, step = again ? 0 : k * 56, hf = fy + dd * dep(hx - dip), hand = [hx + 5 * z, hf - ph * 0.45], bar = p < 0.16 ? C.accent : C.struct; line(g, [hand, wh], bar, 3 * z); disc(g, wh[0], wh[1], 3 * z, bar); person(g, hx, hf, ph, C, { face: -1, walk: step, reach: hand });
    g.restore(); if (dark > 0.01) { g.fillStyle = alpha(C.bg, dark); g.fillRect(...B); } T.keep([X - len * 0.38, Y - ground(len) * 0.35, len * 0.96, ground(len) * 1.3]);
    if (hit) { const n = rot(X - len * 0.24, Y - len * 0.045); arrow(g, n[0], n[1] - 30 * z, n[0], n[1] - 5 * z, C.accent, 3 * z, 9 * z); cross(g, tip[0] + 12 * z, hy - 18 * z, 8 * z, C); arrow(g, tip[0] + len * 0.1, tip[1] + 30 * z, tip[0] + len * 0.1, tip[1] + 6 * z, C.power, 3 * z, 9 * z); }
    if (look) { T("مراقب طرف الجناح", x - 5 * u, gy, { at: "b", d: 2, c: C.accent }); T("من الخلف", x + 5 * u, gy, { at: "b", d: 2, c: C.muted, w: 500 }); T("قضيب السحب", (hand[0] + wh[0]) / 2 - 6 * z, fy, { at: "b", d: 3, c: C.accent }); } if (p < 0.4 || again) T("ارتفاع الباب", B[0] + B[2] * 0.42, hy, { at: "t", d: 3, c: hot });
    if (p > 0.2 && k < 0.8) { arrow(g, tip[0], tip[1] - 1, tip[0], hy + 1, C.hyd, 2.2 * z, 6 * z); tick(g, tip[0], hy - 13 * z, 8 * z, C); }
    if (hit && !again) { T("قف", x + 5 * u, gy, { at: "b", d: 2, c: C.power, s: T.fs + 2, w: 700 }); T("أرض غير مستوية", N[0] + 4 * z, fy + dd, { at: "b", d: 3, c: C.accent }); T("الذيل يرتفع", dx - 8 * z, hy - 14 * z, { at: "l", d: 5, c: C.power }); } if (again && hit) T("دعامة ناقصة الضغط", N[0] + 10 * z, fy, { at: "b", d: 4, c: C.accent }); if (k > 1.9 && !again) tick(g, tip[0], hy - 14 * z, 9 * z, C);
  },
};
