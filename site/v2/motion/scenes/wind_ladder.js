// P227: the handbook's example line of winds aloft, stood up as a ladder whose rungs are at their true heights. A small 172S climbs past the rungs it can reach; beside it a compass rose
// shows the wind of its own height: the mark on the rim is the side it comes from, the arrow's length is its speed, to one scale for all levels. The big digits are the group being read.
import { cl, seg, segLin, lerp, alpha, mix, tags, line, arrow, disc, box, label, compass, side, wind, fade, sky, land, fs1, z1, D2R } from "../draw.js";
const ROW = [[3000, "9900"], [6000, "1709+06", 170, 9], [9000, "2018+00", 200, 18], [12000, "2130-06", 210, 30], [18000, "2242-18"], [24000, "2361-30"], [30000, "247242"], [34000, "258848"], [39000, "750252"]];
const AT = [0, 0.14, 0.28, 0.44, 0.62, 0.8, 1.01], L = { "الاتجاه": "Direction", "السرعة": "Speed", "الحرارة": "Temperature", "خفيفة ومتغيرة": "Light and variable", "مستوى التجمد": "Freezing level", "سقف الخدمة": "Service ceiling", "المنتصف": "Halfway" }, N = Object.keys(L);
const height = (p) => p < 0.14 ? 0 : p < 0.28 ? 3000 * seg(p, 0.14, 0.18) : p < 0.44 ? lerp(3000, 6000, seg(p, 0.28, 0.33)) : p < 0.62 ? lerp(6000, 9000, seg(p, 0.44, 0.5)) + 3000 * seg(p, 0.54, 0.59) : lerp(12000, 7500, seg(p, 0.62, 0.69));
const windAt = (h) => { const i = h < 9000 ? 1 : 2, a = ROW[i], b = ROW[i + 1], u = cl((h - a[0]) / 3000, 0, 1); return [lerp(a[2], b[2], u), lerp(a[3], b[3], u)]; };
export default {
  id: "wind_ladder", kind: "diagram", dur: 30, labels: L, facts: ["perf.service_ceiling"],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, z = z1(W, H), T = tags(g, W, H, C, env), n = AT.findIndex((a, i) => p < AT[i + 1]), h = height(p), fs = fs1(W, H), ms = cl(11 * z, 11, 14), cw = ms * 0.6, M = (s, x, y, o) => label(g, s, x, y, { s: ms, mono: true, w: 600, c: C.ink, ...o });
    const y0 = H - 16 * z, y1 = 18, Y = (f) => lerp(y0, y1, f / 39000), ax = 10 + cw * 5 + 8, codeX = ax + 10 + cw * 3.5, ladR = ax + 14 + cw * 7, k0 = wide ? W * 0.44 : W, px = ladR + (wide ? 42 : 30) * z;
    // the sky, the ground, the ladder at one true scale
    sky(g, 0, 0, W, H, C, { top: 0.05, low: 0.22 }); land(g, 0, y0, W, H - y0, C); line(g, [[ax, y0], [ax, y1 - 8]], C.muted, 2.4);
    const lit = n === 1 ? [0] : n === 2 ? [1] : n === 3 ? [h > 10500 ? 3 : h > 7500 ? 2 : 1] : n === 4 ? [1, 2] : n === 5 ? [8] : [];
    ROW.forEach(([f, s], i) => { const on = lit.includes(i), y = Y(f), far = n > 0 && f > 14000 && !on; line(g, [[ax - 5, y], [ax + 6, y]], on ? C.accent : C.muted, on ? 3 : 1.6); fade(g, seg(p, 0.01 + i * 0.01, 0.03 + i * 0.01) * (far ? 0.45 : 1), () => { M(String(f), ax - 8 - cw * String(f).length / 2, y, { c: on ? C.accent : C.muted, w: 500 }); if (on) box(g, ax + 9, y - ms * 0.75, cw * 7 + 8, ms * 1.5, 3, alpha(C.accent, 0.2), C.accent, 1.1); M(s, ax + 13 + cw * s.length / 2, y, { c: on ? C.accent : C.ink }); }); });
    // what the 172S can reach
    const ys = Y(14000), xe = wide ? W * 0.4 : W * 0.63; fade(g, seg(p, 0.06, 0.1) * (wide ? 1 : 1 - seg(p, 0.62, 0.64) + seg(p, 0.82, 0.85)), () => { line(g, [[ax, ys], [xe, ys]], C.sys, 2, { dash: [7, 5] }); label(g, env.t(N[5]), (ladR + xe) / 2 + 4, ys - fs * 1.75, { s: fs - 1, c: C.sys, w: 700 }); label(g, env.fact("perf.service_ceiling"), (ladR + xe) / 2 + 4, ys - fs * 0.65, { s: fs - 1, c: C.sys, w: 700 }); });
    if (n === 3 && h > 8800 || n === 4) { const y = Y(9000); fade(g, n === 3 ? seg(p, 0.49, 0.52) : 0.45, () => { line(g, [[ladR + 4, y], [xe, y]], C.ctrl, 2.4, { dash: [2, 4] }); }); if (n === 3) label(g, env.t(N[4]), (ladR + xe) / 2, y + fs * 0.85, { s: fs - 1, c: C.ctrl, w: 700, mw: xe - ladR }); }
    // the aircraft at its height
    fade(g, 1 - seg(p, 0.8, 0.83), () => side(g, px, n ? Y(h) - 1 : y0 - 8 * z, 38 * z, 0, C, { prop: true })); if (n === 4) { const y = Y(7500); for (const f of [6000, 9000]) line(g, [[px, y], [px, Y(f)]], C.accent, 1.6, { dash: [2, 3] }); }
    // the rose; it is drawn larger while the three close arrows are compared
    const zoom = 1 + (wide ? 0.25 : 0.5) * (seg(p, 0.62, 0.68) - seg(p, 0.8, 0.84)) - (wide ? 0.06 : 0.12) * seg(p, 0.8, 0.84), r = (wide ? Math.min(H * 0.33, W * 0.135) : 60 * z) * zoom, rx = wide ? W * 0.585 : W - r - 12, ry = wide ? H * 0.51 : H * 0.63, kk = r * 0.9 / 30, dirv = (d, q) => [rx + Math.sin(d * D2R) * r * q, ry - Math.cos(d * D2R) * r * q];
    compass(g, rx, ry, r, 0, C, { plane: false });
    const blow = (d, v, c, w, a = 1) => fade(g, a, () => { const q = dirv(d, 1), t = [rx + Math.sin(d * D2R) * v * kk, ry - Math.cos(d * D2R) * v * kk]; line(g, [q, [rx, ry]], alpha(c, 0.55), 1.3, { dash: [3, 4] }); disc(g, ...q, 4.4 * z, c, C.bg, 1.5); arrow(g, ...t, rx, ry, c, w * z, cl(v * kk * 0.55, 7, 13 * z)); });
    if (n) { let d = 170, v = 9; if (n === 1 || h < 5900) { d = 170 + 150 * Math.sin(p * 55); v = 4; } else [d, v] = windAt(h); if (n === 5) [d, v] = [250, 102 * seg(p, 0.89, 0.93)];
      g.save(); g.beginPath(); g.arc(rx, ry, r * 0.6, 0, 7); g.clip(); if (n < 5 || p > 0.93) wind(g, [rx - r, ry - r, 2 * r, 2 * r], (d + 90) * D2R, p * (n === 1 ? 700 : 1500), alpha(C.sys, 0.4), { n: 16, len: 4 + cl(v, 0, 60) * 0.5 }); g.restore();
      if (n === 4) { const a = seg(p, 0.69, 0.71); blow(170, 9, C.muted, 3, a); blow(200, 18, C.muted, 3, a); } if (n < 5) { if (n === 1) arrow(g, ...dirv(d, 0.3), rx, ry, C.sys, 3.4 * z, 9 * z); else blow(d, v, C.accent, 4); } else if (v > 6) blow(d, v, C.accent, 4.6); }
    // the group being read, in big digits
    const gx = wide ? W * 0.86 : W * 0.665, gy = wide ? H * 0.5 : 24 * z, b = wide ? cl(W / 27, 21, 28) : 23 * z, big = (s, x, y, c) => label(g, s, x, y, { s: b, mono: true, w: 700, c });
    const parts = (q, sub) => q.forEach((s, i) => { if (!s) return; const c = [C.sys, C.accent, C.ctrl][i], S = (t, x, y, o) => label(g, t, x, y, { s: fs, w: 700, c, ...o }), [m, k] = (sub && sub[i]) || [];
      if (wide) { const y = gy + (i - 1) * b * 2.3, x = W * 0.8; big(s, x, y, c); line(g, [[x + b * 1.15, y - b * 0.7], [x + b * 1.15, y + b * 0.7]], c, 2); S(env.t(N[i]), x + b * 1.45, y - (m ? b * 0.42 : 0), { a: "left", mw: W - x - b * 1.6 }); if (m) S(m + k, x + b * 1.45, y + b * 0.42, { a: "left", mono: true }); }
      else { const x = gx + (i - 1) * 73 * z; big(s, x, gy, c); line(g, [[x - b * 0.8, gy + b * 0.55], [x + b * 0.8, gy + b * 0.55]], c, 2); S(env.t(N[i]), x, gy + b * 0.98, { s: fs - 1, mw: 72 * z }); if (m) { S(m, x, gy + b * 1.7, { mono: true }); S(k, x, gy + b * 2.35, { mono: true }); } } });
    if (n === 0) fade(g, seg(p, 0.04, 0.08), () => parts(["DD", "ff", "+TT"]));
    if (n === 1) { big("9900", gx, gy, C.accent); label(g, env.t(N[3]), gx, gy + b * 1.05, { s: fs, w: 700, c: C.accent }); }
    else if (n === 2 || n === 3) { const s = ROW[lit[0]][1]; parts([s.slice(0, 2), p > 0.33 ? s.slice(2, 4) : "", p > 0.36 ? s.slice(4) : ""]); }
    else if (n === 4) { const y = gy - (wide ? b * 1.2 : 8 * z), s = cl(b * 0.72, 15, 20); [["2018+00", 0], ["1709+06", 2]].forEach(([q, i]) => label(g, q, gx, y + i * s * 1.25, { s, mono: true, w: 700, c: C.muted })); fade(g, seg(p, 0.66, 0.69), () => label(g, env.t(N[6]), gx, y + s * 1.25, { s: s * 0.95, w: 700, c: C.accent })); }
    else if (n === 5) parts(["75", "02", "52"], [p > 0.85 && ["75−50", "=25"], p > 0.88 && ["02+100", "=102"], p > 0.91 && ["−52", ""]]);
  },
};
