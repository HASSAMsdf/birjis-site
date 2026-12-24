// E107: one thermometer with two scales; beside it an aluminium and a steel bar grow with the reading, then bonded together they bend and turn a pointer, then in the cold the aluminium fuselage shrinks more than its steel cable and the cable sags.
import { seg, lerp, cl, alpha, mix, z1, tags, fade, disc, box, line, arrow, side, tank } from "../draw.js";
const K = [[0, 0], [0.05, 0], [0.2, 1], [0.25, 1], [0.31, 0], [0.47, 1], [0.51, 0], [0.7, 1], [0.76, 0.35], [0.94, -0.33], [1, -0.33]];
const heat = (p) => { let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++; return lerp(K[i][1], K[i + 1][1], seg(p, K[i][0], K[i + 1][0])); };
export default {
  id: "two_scales", kind: "diagram", dur: 22,
  labels: { "تجمد الماء": "Water freezes", "غليان الماء": "Water boils", "ألمنيوم": "Aluminum", "فولاذ": "Steel", "مؤشر": "Pointer", "هيكل ألمنيوم": "Aluminum airframe", "كابل فولاذ": "Steel cable", "حار": "Hot", "بارد": "Cold" },
  facts: ["temp.water_freeze_c", "temp.water_boil_c", "temp.water_freeze_f", "temp.water_boil_f"],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), t = heat(p), al = mix(C.ink, C.struct, 0.35), st = C.ctrl, hotc = mix(C.sys, C.accent, cl((t + 0.3) / 1.2, 0, 1));
    // the thermometer, always there
    const s1 = 1 - seg(p, 0.24, 0.3), tx = lerp(W * 0.13, W * 0.42, s1), y0 = H * 0.72, y1 = H * 0.14, Y = (v) => lerp(y0, y1, v), tw = 7 * z;
    line(g, [[tx, H * 0.9], [tx, H * 0.07]], C.muted, tw * 2.4); line(g, [[tx, H * 0.9], [tx, H * 0.07]], C.bg, tw * 1.9); disc(g, tx, H * 0.9, tw * 2.3, C.bg, C.muted, 2); disc(g, tx, H * 0.9, tw * 1.7, hotc); line(g, [[tx, H * 0.9], [tx, Y(t)]], hotc, tw * 1.1);
    for (let i = -3; i <= 10; i++) line(g, [[tx - tw * 1.6, Y(i / 10)], [tx - tw * (i % 10 ? 2.4 : 3.6), Y(i / 10)]], C.muted, i % 10 ? 1.2 : 2.4); for (let i = -3; i <= 18; i++) { const v = i / 18; line(g, [[tx + tw * 1.6, Y(v)], [tx + tw * (i % 18 ? 2.2 : 3.6), Y(v)]], C.muted, i % 18 ? 1 : 2.4); }
    fade(g, s1, () => { for (const [v, c, f, n] of [[0, "temp.water_freeze_c", "temp.water_freeze_f", "تجمد الماء"], [1, "temp.water_boil_c", "temp.water_boil_f", "غليان الماء"]]) { if (v && p < 0.12) continue; T(env.fact(c), tx - tw * 3.8, Y(v), { raw: true, at: "l", d: 6, c: C.accent }); T(env.fact(f), tx + tw * 3.8, Y(v), { raw: true, at: "r", d: 6, c: C.sys }); if (s1 > 0.9) T(n, tx - tw * 3.8, Y(v) + 21 * z, { at: "l", d: 6, c: C.ink, mw: W * 0.3 }); }
      // the same water in a glass: ice at the bottom mark, bubbles at the top one
      const gw = Math.min(W * 0.24, H * 0.42), gx = W * 0.68, gy = H * 0.42, gh = H * 0.4, ice = cl(1 - t * 5, 0, 1), boil = cl((t - 0.8) * 5, 0, 1); tank(g, gx, gy, gw, gh, 0.8, C, C.ctrl);
      for (let i = 0; i < 3; i++) { const e = gw * 0.22 * ice; if (e > 3) box(g, gx + gw * (0.22 + 0.28 * i) - e / 2, gy + gh * 0.17 + (i % 2) * 5, e, e, 3, mix(C.panel, C.ink, 0.75), C.ink, 1.2); }
      for (let i = 0; i < 22; i++) { const u = (p * 14 + i * i * 0.173) % 1; disc(g, gx + gw * (0.1 + 0.8 * ((i * 0.618) % 1)), gy + gh * (0.97 - 0.72 * u), (2 + 3.4 * u) * z, alpha(C.ink, 0.7 * boil)); }
    });
    if (s1 < 0.5) { T("حار", tx, Y(1), { at: "r", d: tw * 4, c: C.accent, mw: W * 0.14 }); T("بارد", tx, Y(-0.12), { at: "r", d: tw * 4, c: C.sys, mw: W * 0.14 }); }
    const x0 = W * 0.33, w = W * 0.63, h = Math.min(H * 0.1, 40 * z), L = w * 0.68;
    // two bars fixed at the left, the growth drawn much too large
    fade(g, seg(p, 0.25, 0.31) * (1 - seg(p, 0.49, 0.52)), () => {
      const ya = H * 0.32, yb = H * 0.58; box(g, x0 - 9 * z, ya - h * 0.7, 9 * z, yb - ya + h * 2.4, 1, C.line, C.muted, 1.5); box(g, x0, ya, L + t * w * 0.25, h, 2, alpha(al, 0.75), al, 2); box(g, x0, yb, L + t * w * 0.11, h, 2, alpha(st, 0.6), st, 2);
      g.setLineDash([6, 5]); line(g, [[x0 + L, ya - h * 0.8], [x0 + L, yb + h * 1.8]], C.muted, 2); g.setLineDash([]); for (const [y, k] of [[ya, 0.25], [yb, 0.11]]) if (t > 0.1) box(g, x0 + L, y, t * w * k, h, 0, C.accent);
      T("ألمنيوم", x0 + L * 0.45, ya, { at: "t", d: 7, c: al }); T("فولاذ", x0 + L * 0.45, yb + h, { at: "b", d: 7, c: st });
    });
    // bonded, they can only bend
    fade(g, seg(p, 0.5, 0.54) * (1 - seg(p, 0.72, 0.75)), () => {
      const S = Math.min(w * 0.72, H * 1.1), k = t * 0.95 / S + 1e-6, hh = h * 0.42, bx = x0, by = H * 0.32, P = (s, o) => { const a = s * k; return [bx + Math.sin(a) / k + Math.sin(a) * o, by + (1 - Math.cos(a)) / k - Math.cos(a) * o]; }, row = (o) => [...Array(21).keys()].map((i) => P(i / 20 * S, o)), e = P(S, 0), a = S * k, n = S * 0.3, B = P(S, -hh / 2);
      box(g, bx - 9 * z, by - h * 1.2, 9 * z, h * 2.4, 1, C.line, C.muted, 1.5); line(g, row(hh / 2), al, hh, { cap: "butt" }); line(g, row(-hh / 2), st, hh, { cap: "butt" });
      const R = S + n, arc = [...Array(21).keys()].map((i) => { const q = i / 20 * 0.95 + 1e-5, kk = q / S; return [bx + Math.sin(q) / kk + Math.cos(q) * n * 1.06, by + (1 - Math.cos(q)) / kk + Math.sin(q) * n * 1.06]; }); line(g, arc, C.muted, 3); for (let i = 0; i <= 20; i += 5) disc(g, arc[i][0], arc[i][1], 3.5 * z, i / 20 < t + 0.05 ? C.accent : C.muted);
      line(g, [e, [e[0] + Math.cos(a) * n, e[1] + Math.sin(a) * n]], C.accent, 4 * z);
      T("ألمنيوم", ...P(S * 0.42, hh * 1.2), { at: "tr", d: 12 * z, c: al }); T("فولاذ", ...P(S * 0.32, -hh), { at: "b", d: 9, c: st }); T("مؤشر", e[0] + Math.cos(a) * n * 0.55 - Math.sin(a) * 26 * z, Math.min(H - 18, e[1] + Math.sin(a) * n * 0.55 + Math.cos(a) * 26 * z), { at: "c", c: C.accent });
    });
    // the airframe and the cable inside it
    fade(g, seg(p, 0.74, 0.78), () => {
      const c = cl((0.35 - t) / 0.68, 0, 1), LL = Math.min(w * 0.98, H * 1.45) * (1 - c * 0.1), cx = x0 + w * 0.5, ax = cx - LL / 2, ay = H * 0.5; side(g, ax + LL * 0.36, ay, LL, 0, C, { ghost: true });
      const q = [ax + LL * 0.36, ay + LL * 0.02], r = [ax + LL * 0.92, ay - LL * 0.02], sag = c * LL * 0.055, m = [...Array(25).keys()].map((i) => { const u = i / 24; return [lerp(q[0], r[0], u), lerp(q[1], r[1], u) + Math.sin(u * Math.PI) * sag]; });
      line(g, m, st, 4 * z); for (const o of [q, r]) disc(g, o[0], o[1], 5.5 * z, C.panel, C.ink, 2);
      const y = ay - LL * 0.27; if (c > 0.05) { arrow(g, ax, y, ax + LL * 0.12 * c + 6, y, al, 4 * z, 11 * z); arrow(g, ax + LL, y, ax + LL * (1 - 0.12 * c) - 6, y, al, 4 * z, 11 * z); }
      T("هيكل ألمنيوم", cx, y, { at: "t", d: 6, c: al, mw: w * 0.6 }); T("كابل فولاذ", m[12][0], m[12][1], { at: "b", d: H * 0.17, lead: true, c: st, mw: w * 0.5 });
    });
  },
};
