// E135: the capacitor of a strobe light. The power pack fills two plates through a thin wire: the current starts large and dies away, plus on one plate, minus on the other, and nothing crosses the insulator.
// The switch opens and the voltage stays. Then the tube fires: everything the plates held goes through it at once, and the slow filling starts again.
import { cl, seg, lerp, alpha, mix, z1, tags, line, arrow, disc, box, dial, bar, bolt, label, path } from "../draw.js";
const T0 = 0.03, OPEN = 0.45, F1 = 0.7, S = 0.725, P = 0.09, ex = Math.exp;
const q = (p) => (p < T0 ? 0 : p < F1 ? 1 - ex(-(Math.min(p, OPEN) - T0) / 0.05) : p < S ? ex(-(p - F1) / 0.005) : ((v) => (v < 0.005 && p > S + P * 0.9 ? ex(-v / 0.0025) : 1 - ex(-v / 0.017)))((p - S) % P));
const amp = (p) => (p < T0 || (p > OPEN && p < S) ? 0 : p < OPEN ? ex(-(p - T0) / 0.05) : ex(-((p - S) % P) / 0.017)), fl = (p) => (p < F1 ? 0 : p < S + P ? ex(-(p - F1) / 0.014) : ex(-((p - S) % P) / 0.014));
export default {
  id: "strobe_cap", kind: "diagram", dur: 23,
  labels: { "مزود الطاقة": "Power pack", "تيار الشحن": "Charging current", "العازل": "Insulator", "الجهد": "Voltage", "الجهد باقٍ": "Voltage remains", "أنبوب الوميض": "Flash tube", "المفتاح مفتوح": "Switch open", "لا تيار": "No current" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), v = cl(q(p), 0, 1), I = amp(p), f = fl(p), cu = "#B8652A", yt = H * 0.2, yb = H * 0.8, xs = 44 * z, xc = W * 0.5, hw = Math.min(W * 0.17, 92 * z), xt = W - 46 * z, p1 = H * 0.385, p2 = H * 0.615, th = 11 * z, sw = lerp(xs, xc, 0.36), am = lerp(xs, xc, 0.55);
    if (f > 0.02) { const r = H * (0.35 + 0.5 * f), G = g.createRadialGradient(xt, H / 2, 4, xt, H / 2, r); G.addColorStop(0, alpha(C.ink, 0.85 * f)); G.addColorStop(0.35, alpha(C.sys, 0.4 * f)); G.addColorStop(1, alpha(C.sys, 0)); g.fillStyle = G; g.fillRect(0, 0, W, H); }
    let k = 0; for (let i = 0; i < 300; i++) k += amp(p * (i + 0.5) / 300) * p / 300; k *= 2600 * z;
    const op = seg(p, OPEN - 0.01, OPEN + 0.005) - seg(p, S - 0.02, S - 0.005), up = [[xs, H / 2 - 30 * z], [xs, yt], [xc, yt], [xc, p1 - th]], dn = [[xc, p2 + th], [xc, yb], [xs, yb], [xs, H / 2 + 30 * z]];
    line(g, [up[0], up[1], [sw - 14 * z, yt]], cu, 3 * z); line(g, [[sw + 14 * z, yt], up[2], up[3]], cu, 3 * z); line(g, dn, cu, 3 * z); line(g, [[xc, yt], [xt, yt], [xt, H / 2 - 44 * z]], cu, 5 * z); line(g, [[xt, H / 2 + 44 * z], [xt, yb], [xc, yb]], cu, 5 * z);
    if (I > 0.03) for (const s of [up, dn]) { const u = path(s), n = Math.round(u.len / (15 * z)); for (let i = 0; i < n; i++) { const e = u.at((i / n + k / u.len) % 1); disc(g, e.x, e.y, 3 * z, alpha(C.accent, cl(I * 3, 0, 1))); } }
    if (f > 0.05) { const w = (2 + 9 * f) * z; line(g, [[xc, p1 - th], [xc, yt], [xt, yt], [xt, H / 2 - 40 * z]], alpha(C.accent, f), w); line(g, [[xt, H / 2 + 40 * z], [xt, yb], [xc, yb], [xc, p2 + th]], alpha(C.accent, f), w); }
    // switch
    { const a = op * 0.62; line(g, [[sw - 14 * z, yt], [sw - 14 * z + Math.cos(a) * 28 * z, yt - Math.sin(a) * 28 * z]], C.ink, 3.6 * z); for (const d of [-1, 1]) disc(g, sw + d * 14 * z, yt, 3.8 * z, C.ink); }
    // power pack
    box(g, xs - 30 * z, H / 2 - 32 * z, 60 * z, 64 * z, 7, C.panel, C.ink, 1.6); label(g, "+", xs, H / 2 - 21 * z, { s: 16 * z, w: 700, mono: true, c: C.accent }); label(g, "−", xs, H / 2 + 22 * z, { s: 16 * z, w: 700, mono: true, c: C.ctrl }); bolt(g, xs, H / 2, 11 * z, C.accent);
    // the capacitor: insulator, field, plates, charges
    box(g, xc - hw, p1, 2 * hw, p2 - p1, 3, alpha(C.sys, 0.1 + 0.12 * v), null); if (v > 0.03) for (let i = 0; i < 7; i++) { const x = xc + (i - 3) * hw * 0.29; arrow(g, x, p1 + 23 * z, x, p2 - 23 * z, alpha(C.sys, 0.75 * v), 2 * z, 7 * z); }
    for (const [y, d] of [[p1, -1], [p2, 1]]) { box(g, xc - hw, d < 0 ? y - th : y, 2 * hw, th, 3, mix(C.struct, C.ink, 0.15), C.ink, 1.2); const n = Math.round(22 * v); for (let i = 0; i < n; i++) { const j = [5, 6, 4, 7, 3, 8, 2, 9, 1, 10, 0][i % 11], r = i < 11 ? 0 : 1, x = xc + (j - 5) * hw * 0.183, Y = y - d * (6 + r * 9) * z; line(g, [[x - 3.2 * z, Y], [x + 3.2 * z, Y]], d < 0 ? C.accent : C.ctrl, 2 * z); if (d < 0) line(g, [[x, Y - 3.2 * z], [x, Y + 3.2 * z]], C.accent, 2 * z); } }
    // ammeter in the thin wire, voltage column beside the plates
    const r = 23 * z, bx = xc + hw + 13 * z; disc(g, am, yb, r, C.panel); dial(g, am, yb, r, 0.03 + 0.9 * I, C, { c: C.accent }); bar(g, bx, p1 - th, 15 * z, p2 - p1 + 2 * th, v, C, { up: true, c: op > 0.5 && v > 0.5 ? C.power : C.sys });
    // the tube in its lens
    box(g, xt - 11 * z, H / 2 - 40 * z, 22 * z, 80 * z, 11 * z, mix(C.panel, C.ink, f * 0.95), C.ink, 1.8); for (const d of [-1, 1]) line(g, [[xt, H / 2 + d * 42 * z], [xt, H / 2 + d * 27 * z]], C.struct, 5 * z); if (f > 0.04) { const a = []; for (let i = 0; i <= 8; i++) a.push([xt + Math.sin(i * 2.3) * 4 * z, H / 2 + (i / 8 - 0.5) * 54 * z]); line(g, a, mix(C.sys, C.ink, 0.6), 4 * z * f + 1); for (let i = 0; i < 10; i++) { const a2 = i * 0.628, e = 1 + 0.25 * (i % 2); line(g, [[xt + Math.cos(a2) * 26 * z, H / 2 + Math.sin(a2) * 52 * z], [xt + Math.cos(a2) * (26 + 22 * f * e) * z, H / 2 + Math.sin(a2) * (52 + 22 * f * e) * z]], alpha(C.ink, f), 2.6 * z); } }
    T.keep([xc - hw, p1 - th, 2 * hw + 30 * z, p2 - p1 + 2 * th]); T.keep([am - r, yb - r, 2 * r, 2 * r]); T.keep([xs - 31 * z, H / 2 - 33 * z, 62 * z, 66 * z]);
    if (p < 0.26) { T("مزود الطاقة", xs - 6 * z, H / 2 + 33 * z, { at: "bB", d: 4 }); T("تيار الشحن", am, yb + r, { at: "br", d: 4, c: C.accent }); T("أنبوب الوميض", xt, H / 2 + 46 * z, { at: "bB", d: 5 }); }
    else if (p < OPEN) { T("لا تيار", am, yb + r, { at: "br", d: 4, c: C.muted }); T("العازل", xc, p2 + th, { at: "b", d: 6, c: C.sys }); T("الجهد", bx + 7 * z, p1 - th, { at: "t", d: 5, c: C.sys }); }
    else if (p < F1) { T("المفتاح مفتوح", sw + 4 * z, yt - 20 * z, { at: "t", d: 5 }); T("الجهد باقٍ", bx + 7 * z, p1 - th, { at: "t", d: 5, c: C.power }); }
    else if (p < S) T("أنبوب الوميض", xt, H / 2 + 46 * z, { at: "bB", d: 5 }); else T("تيار الشحن", am, yb + r, { at: "br", d: 4, c: C.accent });
  },
};
