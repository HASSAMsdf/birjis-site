// E138: the battery and starter contactors of the 172S as one chain (NAV III manual, Figure 7-7). The BAT half of the master switch gives the first coil its way to the airframe; only then is there a plus at the key,
// and START sends it to the second coil. At the end a weak battery: its voltage falls below what the coil needs to hold, the contacts open with an arc, the voltage comes back, and it pulls in again.
import { cl, seg, lerp, alpha, mix, z1, tags, line, arrow, disc, box, spring, label, cell, dial, rocker, cog, bolt, pipe, PI2 } from "../draw.js";
const T0 = 0.7685, CY = 0.05, ph = (p) => (p > T0 ? ((p - T0) / CY) % 1 : -1);
// how far each contact disc is pulled in (0 open, 1 closed), and the battery's voltage as a share of the dial
const d1 = (p) => seg(p, 0.215, 0.245), d2 = (p) => { const f = ph(p); return f < 0 ? seg(p, 0.445, 0.475) - seg(p, 0.625, 0.65) : seg(f, 0.02, 0.22) - seg(f, 0.5, 0.66); };
const volt = (p) => { const f = ph(p), w = seg(p, 0.7, 0.74), v = lerp(0.8, 0.62, w); return f < 0 ? v - 0.1 * (seg(p, 0.47, 0.49) - seg(p, 0.63, 0.65)) : v - 0.42 * (seg(f, 0.24, 0.46) - seg(f, 0.62, 0.86)); };
export default {
  id: "relay_chain", kind: "flow", dur: 24,
  labels: { "القمرة": "Cockpit", "مرحّل البطارية": "Battery contactor", "مرحّل البادئ": "Starter contactor", "البادئ": "Starter", "الجهد": "Voltage", "حد الإمساك": "Holding limit", "بلا طريق إلى الهيكل": "No way to the airframe", "النابض يفتح": "Spring", "قوس": "Arc", "إلى الهيكل": "To the airframe", "بطارية ضعيفة": "Weak battery" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), cu = "#B8652A", x1 = W * 0.385, x2 = W * 0.71, a = Math.min(27 * z, W * 0.075), yp = H * 0.755, yc = H * 0.4, hc = H * 0.215, yk = H * 0.13, k = p * 1300 * z, D1 = d1(p), D2 = d2(p), v = volt(p), f = ph(p);
    const bat = seg(p, 0.165, 0.185), key = seg(p, 0.395, 0.42) - seg(p, 0.6, 0.615) + seg(p, 0.735, 0.755), live = seg(p, 0.245, 0.33), i1 = bat, i2 = key > 0.9 && live > 0.5 ? 1 : 0;
    const gnd = (x, y) => { for (let i = 0; i < 3; i++) line(g, [[x - (9 - i * 3) * z, y + i * 4 * z], [x + (9 - i * 3) * z, y + i * 4 * z]], C.ink, 2 * z); };
    const thin = (q, u, on = 1) => { pipe(g, q, { line: mix(C.panel, cu, 0.75) }, C.accent, 0, 0, { w: 2.4 * z }); if (u > 0.01) pipe(g, q, C, C.accent, u, on * k, { w: 3 * z, gap: 15 * z, bare: true, r: 2.4 * z }); };
    const thick = (q, u, on) => { line(g, q, mix(C.panel, cu, 0.55), 9 * z, { cap: "butt" }); if (u > 0.01) pipe(g, q, C, on ? C.accent : cu, u, on ? k * 1.4 : 0, { w: 9 * z, gap: on ? 15 * z : 1e5, bare: true, r: on ? 4 * z : 0.01 }); };
    // the cockpit and the firewall under it
    box(g, 4, 4, W - 8, H * 0.245, 9, mix(C.bg, C.panel, 0.6), C.muted, 1.2); T.keep([4, 4, 2, 2]);
    // thick path: battery, first contacts, second contacts, starter
    const bx = 8 * z, bw = Math.min(58 * z, W * 0.17), xb = bx + bw * 0.22, xm = W - Math.min(36 * z, W * 0.1), post = (x, y) => box(g, x - 7 * z, y - 9 * z, 14 * z, 18 * z, 3, mix(cu, C.ink, 0.2), C.ink, 1.2);
    const p1 = [[xb, yp + 16 * z], [xb, yp], [x1 - a, yp]], p2 = [[x1 + a, yp], [x2 - a, yp]], p3 = [[x2 + a, yp], [xm - 8 * z, yp]]; thick(p1, 1, D2 > 0.95); thick(p2, live, D2 > 0.95); thick(p3, D2 > 0.95 ? 1 : 0, D2 > 0.95);
    cell(g, bx, yp + 22 * z, bw, Math.min(46 * z, H - yp - 32 * z), lerp(0.85, 0.22, seg(p, 0.68, 0.73)), C); line(g, [[bx + bw * 0.78, yp + 17 * z], [bx + bw * 0.78, yp + 12 * z], [bx + bw + 12 * z, yp + 12 * z], [bx + bw + 12 * z, yp + 26 * z]], cu, 3 * z); gnd(bx + bw + 12 * z, yp + 28 * z);
    // the thin circuits. First coil: plus from the battery side, the other end through the BAT switch to the airframe
    const cw = a * 0.98, sx = x1 + cw + 9 * z, mx = x1 + cw + 9 * z, wy = yc + 5 * z;
    thin([[x1 - a - 14 * z, yp], [x1 - a - 14 * z, wy], [x1 - cw, wy]], 1, i1); thin([[x1 + cw, wy], [mx, wy], [mx, yk + 15 * z]], i1); const gx = mx - 34 * z; thin([[mx, yk - 14 * z], [mx, yk - 22 * z], [gx, yk - 22 * z], [gx, yk - 4 * z]], i1); gnd(gx, yk - 2 * z);
    rocker(g, mx, yk, 30 * z, bat, C, C.hyd);
    // second coil: from the bus after the first contacts, up through the WARN breaker to the key, down to the coil, and to the airframe
    const ux = lerp(x1, x2, 0.58), kx = x2 + 8 * z, on2 = i2, wl = x2 - cw - 9 * z; thin([[ux, yp], [ux, yk]], live, on2); thin([[ux, yk], [kx - 17 * z, yk]], live > 0.95 ? 1 : 0, on2);
    const wy2 = yk + 11 * z; box(g, ux - 9 * z, wy2, 18 * z, 13 * z, 3, C.panel, C.ink, 1.3); disc(g, ux, wy2 + 6.5 * z, 3.4 * z, C.ink);
    thin([[kx, yk + 16 * z], [kx, H * 0.29], [wl, H * 0.29], [wl, wy], [x2 - cw, wy]], i2); thin([[x2 + cw, wy], [x2 + cw + 13 * z, wy], [x2 + cw + 13 * z, wy + 15 * z]], i2); gnd(x2 + cw + 13 * z, wy + 17 * z);
    disc(g, kx, yk, 17 * z, mix(C.panel, C.struct, 0.35), C.ink, 1.4); { const an = lerp(-0.5, 0.75, key); line(g, [[kx - Math.sin(an) * 11 * z, yk + Math.cos(an) * 11 * z], [kx + Math.sin(an) * 13 * z, yk - Math.cos(an) * 13 * z]], key > 0.5 ? C.accent : C.ink, 5 * z); }
    // each contactor: coil, iron core pulled up, disc under the two posts, spring that opens it
    const unit = (x, u, i) => { const n = 5, ph0 = hc / n, lift = (1 - u) * 15 * z, yd = yp + 10 * z + lift; line(g, [[x, yc + 6 * z + lift], [x, yd]], mix(C.struct, C.ink, 0.25), 5 * z); for (let j = 0; j < n; j++) line(g, [[x + cw, yc + ph0 * (j + 0.35)], [x - cw, yc + ph0 * (j + 0.75)]], mix(cu, C.bg, 0.55), ph0 * 0.42);
      box(g, x - cw * 0.42, yc + 7 * z + lift * 0.8, cw * 0.84, hc - 6 * z, 3, mix(C.struct, C.sys, 0.5 * i), C.ink, 1.4); for (let j = 0; j < n; j++) { const s = [[x - cw, yc + ph0 * j + 2 * z], [x + cw, yc + ph0 * (j + 0.4) + 2 * z]]; line(g, s, i > 0.5 ? mix(cu, C.accent, 0.7) : cu, ph0 * 0.46); }
      const y0 = yc + hc + 3 * z; spring(g, x, y0, x, yp - 3 * z + lift * 0.5, 4, 7 * z, C.muted, 1.6 * z); post(x - a, yp); post(x + a, yp); box(g, x - a - 8 * z, yd, 2 * a + 16 * z, 7 * z, 2, u > 0.95 ? C.accent : mix(cu, C.ink, 0.25), C.ink, 1.2); T.keep([x - cw, yc, 2 * cw, yp + 24 * z - yc]); };
    unit(x1, D1, i1); unit(x2, D2, i2);
    if (f > 0.5 && f < 0.75) for (const s of [-1, 1]) bolt(g, x2 + s * a, yp + 7 * z, 17 * z, C.power);
    // starter motor
    const run = 60 * (cl(p, 0.475, 0.63) - 0.475); cog(g, xm, yp - 30 * z, 13 * z, run, 9, C, D2 > 0.95 && f < 0 ? C.accent : C.struct); line(g, [[xm, yp - 18 * z], [xm, yp - 8 * z]], C.ink, 5 * z); box(g, xm - 17 * z, yp - 12 * z, 34 * z, 34 * z, 7, mix(C.panel, C.struct, 0.6), C.ink, 1.5); line(g, [[xm, yp + 22 * z], [xm, yp + 28 * z]], cu, 3 * z); gnd(xm, yp + 30 * z); T.keep([xm - 18 * z, yp - 44 * z, 36 * z, 84 * z]);
    // the voltage of the battery
    const r = Math.min(31 * z, W * 0.095), vx = 9 * z + r, vy = H * 0.415, lim = 0.42, L = lerp(135, 405, lim) * Math.PI / 180; dial(g, vx, vy, r, v, C, { c: v < lim ? C.power : C.sys }); line(g, [[vx + Math.cos(L) * r * 0.66, vy + Math.sin(L) * r * 0.66], [vx + Math.cos(L) * r * 1.12, vy + Math.sin(L) * r * 1.12]], C.caution, 3.2 * z); T.keep([vx - r, vy - r, 2 * r, 2 * r]);
    label(g, "BAT", mx - 21 * z, yk + 24 * z, { s: 12 * z, mono: true, w: 700, c: bat > 0.5 ? C.accent : C.ink }); label(g, "WARN", ux - 1, yk - 14 * z, { s: 11 * z, mono: true, w: 600, c: C.muted }); label(g, "START", kx + 21 * z, yk - 12 * z, { s: 12 * z, mono: true, w: 700, c: key > 0.5 ? C.accent : C.ink, a: "left" });
    T("القمرة", W - 38 * z, H * 0.245 - 13 * z, { at: "c", c: C.muted }); T("الجهد", vx, vy + r, { at: "b", d: 2, c: C.muted });
    if (p < 0.17) T("بلا طريق إلى الهيكل", gx, yk + 2 * z, { at: "l", d: 12 * z, c: C.accent, mw: gx - 30 * z }); else if (p < 0.39 && bat > 0.5) T("إلى الهيكل", gx, yk + 2 * z, { at: "l", d: 11 * z, c: C.accent });
    if (p < 0.6 || p > 0.68) { T("مرحّل البطارية", x1, yp + 27 * z, { at: "b", d: 3, c: D1 > 0.5 && p < 0.39 ? C.accent : C.ink }); } if (p < 0.75) T("مرحّل البادئ", x2, yp + 27 * z, { at: "b", d: 3, c: D2 > 0.5 ? C.accent : C.ink });
    if (p > 0.4 && p < 0.6) T("البادئ", xm - 18 * z, yp - 32 * z, { at: "l", d: 4, c: C.accent }); if (p > 0.64 && p < 0.7) T("النابض يفتح", x2 + cw, H * 0.575, { at: "r", d: 8 * z });
    if (p > 0.73) { T("حد الإمساك", vx - r * 0.4, vy - r, { at: "t", d: 5, c: C.caution }); if (f > 0.5 && f < 0.75) T("قوس", x2 + a, yp + 24 * z, { at: "b", d: 6, c: C.power }); }
  },
};
