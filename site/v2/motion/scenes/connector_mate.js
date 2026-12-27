// E232: a connector cut open. The plug is stopped while its key is not in front of the groove, then it turns, slides in and three pins enter their sockets; the soft rings squeeze and stop the water; water on the bundle falls from the drip loop; at last one pin retracts inside a connector that still looks complete.
// One geometry in units (F = the receptacle's face); o is the plug's distance from home, a its angle: the pins' heights, the key and the end view all follow from them.
import { cl, seg, lerp, mix, z1, tags, line, box, disc, poly, lamp, cross, fade, curve, path } from "../draw.js";
const F = 10.9, Y3 = [-1, 0, 1];
export default {
  id: "connector_mate", kind: "diagram", dur: 23,
  labels: { "القابس": "Plug", "المقبس": "Receptacle", "دبوس": "Pin", "تجويف": "Socket", "النتوء": "Key", "مجرى النتوء": "Key groove", "يقف هنا": "Stops here", "حلقات لينة": "Soft rings", "الماء يقف": "Water stops", "أخفض نقطة": "Lowest point", "حلقة التقطير": "Drip loop", "دبوس متراجع": "Retracted pin", "لا تلامس": "No contact" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), wide = W / H > 2.1, cu = "#B8652A", wire = mix(C.struct, C.ink, 0.25), met = mix(C.panel, C.struct, 0.75), ins = mix(C.bg, C.struct, 0.3);
    // the views: whole with the end view, near, whole, near
    const V = [wide ? [5.2, 0.1, Math.min(W / 24, H / 8.6)] : [8.1, 2.5, Math.min(W / 16.4, H / 13.2)], [10.9, 0, Math.min(W / 9.6, H / 7.2)], [8.1, 0.7, Math.min(W / 16.4, H / 8.4)]];
    const k1 = seg(p, 0.465, 0.52), k2 = seg(p, 0.635, 0.68), k3 = seg(p, 0.82, 0.86), c = [0, 1, 2].map((i) => lerp(lerp(lerp(V[0][i], V[1][i], k1), V[2][i], k2), V[1][i], k3)), u = c[2];
    const X = (x) => W / 2 + (x - c[0]) * u, Y = (y) => H / 2 + (y - c[1]) * u, B = (x1, y1, x2, y2, f, e, r = 0.08, w = 1) => box(g, X(x1), Y(y1), (x2 - x1) * u, (y2 - y1) * u, r * u, f, e, w), L = (pts, col, w, o) => line(g, pts.map(([a, b]) => [X(a), Y(b)]), col, w * u, o);
    const hit = seg(p, 0.16, 0.2), a = 1 - seg(p, 0.31, 0.37), an = 0.95 * a, sq = seg(p, 0.53, 0.57);
    const o = lerp(-3.6, -2.8, hit) + 2.62 * seg(p, 0.385, 0.45) + 0.18 * sq, st = 0.36 - 0.18 * sq, back = 1.32 * seg(p, 0.865, 0.9), on = p > 0.44, ph = Y3.map((y) => y * Math.cos(an)), lit = (i) => on && (i !== 1 || back < 1.05), D = (s) => ({ dash: [0.3 * u, 0.25 * u], off: s * p * 900 });
    // the box behind the receptacle: three lamps, one for each wire
    B(F + 2.1, -2.8, 16, 2.8, mix(C.bg, C.panel, 0.7), C.line, 0.2);
    // the receptacle: core, sockets, shell in section with the groove at the top
    B(F, -1.5, F + 2.1, 1.5, ins, C.muted); Y3.forEach((y, i) => { L([[F + 1.5, y], [14.6, y]], wire, 0.17); B(F, y - 0.24, F + 1.6, y + 0.24, C.bg, cu, 0.05, 0.1 * u); if (lit(i)) L([[F + 0.4, y], [14.6, y]], C.accent, 0.09, D(-1)); lamp(g, X(14.9), Y(y), 0.34 * u, C.accent, lit(i), C); });
    for (const s of [-1, 1]) { const t = s < 0 ? 2.27 : 2.05; B(F - 1.5, s < 0 ? -2.5 : t, F + 2.1, s < 0 ? -t : 2.5, met, C.ink); B(F + 1.9, s < 0 ? -2.95 : 2.3, F + 2.15, s < 0 ? -2.3 : 2.95, met, C.ink); B(F + 1.3 + 0.18 * sq, s < 0 ? -2.24 : 1.62, F + 1.66, s < 0 ? -1.62 : 2.03, C.sys, null, 0.1); }
    B(F - st, -1.5, F, 1.5, C.sys, null, 0.06); for (const y of Y3) B(F - st - 0.02, y - 0.17, F + 0.02, y + 0.17, C.bg, null, 0);
    // the bundle: from the backshell down to its lowest point and up to its clamp
    const cx = F - 3.9 + o, lx = lerp(0.9, cx, 0.52), ly = 3.05 - 0.05 * cx, b = curve([[cx + 0.2, 0], [cx - 0.7, 0.35], [lx + (cx - lx) * 0.45, ly * 0.8], [lx, ly], [lerp(0.9, lx, 0.45), ly * 0.62], [0.95, -0.9], [0.8, -3.3]], 10), BP = path(b), ul = BP.u(b.reduce((m, q, i) => (q[1] > b[m][1] ? i : m), 0)), low = BP.at(ul);
    L(b, C.bg, 0.9); L(b, mix(wire, C.bg, 0.45), 0.78); for (const d of [-0.24, 0, 0.24]) { const q = b.map(([x, y], i) => { const m = b[i - 1] || b[0], n = b[i + 1] || b[i], h = Math.hypot(n[0] - m[0], n[1] - m[1]); return [x + (d * (n[1] - m[1])) / h, y - (d * (n[0] - m[0])) / h]; }); L(q, wire, 0.19); if (lit(d ? 0 : 1)) L(q, C.accent, 0.08, D(1)); }
    B(0.2, -2.6, 1.5, -2.15, met, C.ink, 0.15);
    // the plug
    g.save(); g.translate(o * u, 0);
    poly(g, [[F - 2.1, -1.85], [F - 3.4, -0.55], [F - 3.9, -0.55], [F - 3.9, 0.55], [F - 3.4, 0.55], [F - 2.1, 1.85]].map(([x, y]) => [X(x), Y(y)]), mix(C.bg, C.panel, 0.9), C.ink, 1);
    B(F - 1.6, -1.6, F - 0.18, 1.6, ins, C.muted); B(F - 2.1, -1.6, F - 1.6, 1.6, C.sys, null, 0.1);
    ph.forEach((y, i) => { const r = i === 1 ? back : 0, bend = 0.3 * r, w = [[F - 1.4 - r, y], [F - 2.1, y], [F - 2.8, y * 0.75 + bend + 0.1 * (i - 1)], [F - 3.5, (i - 1) * 0.24], [F - 4, (i - 1) * 0.24]]; L(curve(w, 8), wire, 0.19); if (lit(i)) L(curve(w, 8), C.accent, 0.08, D(1));
      L([[F - 1.5 - r, y], [F - 0.35 - r, y]], cu, 0.36, { cap: "butt" }); L([[F - 0.4 - r, y], [F + 1.1 - r, y]], cu, 0.22); if (lit(i)) L([[F - 1.4, y], [F + 1.1, y]], C.accent, 0.09, D(-1)); });
    for (const s of [-1, 1]) B(F - 2.1, s < 0 ? -1.85 : 1.6, F + 1.3, s < 0 ? -1.6 : 1.85, met, C.ink);
    const ky = -2.04 * Math.cos(an); B(F - 0.3, ky - 0.19, F + 1.3, ky + 0.19, C.accent, C.ink); B(F - 3.85, -0.75, F - 3.5, 0.75, met, C.ink, 0.15);
    g.restore();
    // water at the joint, then on the bundle
    if (p > 0.55 && p < 0.66) for (const s of [-1, 1]) { const w = seg(p, 0.56, 0.61); L([[F - 1.9, s * 1.95], [F - 1.9 + 3.2 * w, s * 1.95]], C.ctrl, 0.2); }
    if (p > 0.66 && p < 0.84) for (let i = 0; i < 12; i++) { const t = (p - 0.67) * 11 - i * 0.16; if (t < 0) continue; const e = BP.at(1 - (1 - ul) * cl(t, 0, 1)), f = t > 1 ? (t - 1) * 5 : 0; if (f > 2.4) continue; const q = t > 1 ? [low.x, low.y + 0.45 + f * f * 0.6] : [e.x - 0.42 * (1 - t), e.y + 0.45 * t * t]; disc(g, X(q[0]), Y(q[1]), 0.19 * u, C.ctrl, C.bg, 1); }
    // the end view: the plug in the receptacle's opening
    const ex = wide ? -2.5 : 10.9, ey = wide ? 0.3 : 6.25, S = (r) => r * u * 0.92, E = (r, t) => [X(ex) + S(r) * Math.sin(t), Y(ey) - S(r) * Math.cos(t)];
    fade(g, 1 - k1, () => { disc(g, X(ex), Y(ey), S(2.55), met, C.ink, 1.2); disc(g, X(ex), Y(ey), S(2.05), C.bg, C.ink, 1); const tab = (t, h, r1, r2, f, e) => { g.save(); g.translate(X(ex), Y(ey)); g.rotate(t); box(g, -S(h), -S(r2), S(2 * h), S(r2 - r1), 1, f, e, 1); g.restore(); };
      tab(0, 0.27, 1.9, 2.3, C.bg, null); disc(g, X(ex), Y(ey), S(1.85), ins, C.ink, 1.2); Y3.forEach((y) => disc(g, ...E(-y, 0), S(0.36), null, C.sys, 2 * z)); tab(-an, 0.19, 1.8, 2.24, C.accent, C.ink); Y3.forEach((y) => disc(g, ...E(-y, -an), S(0.2), cu, C.ink, 1)); });
    T.keep([X(F - 4 + o), Y(-2.6), (7 - o) * u, 5.2 * u]); if (k1 < 1) T.keep([X(ex) - S(2.6), Y(ey) - S(2.6), S(5.2), S(5.2)]);
    const PX = X(F - 0.9 + o), d = 6 * z;
    if (p < 0.135) { T("القابس", PX, Y(-1.9), { at: "t", d }); T("المقبس", X(F + 0.6), Y(-2.95), { at: "t", d }); T("دبوس", X(F + 0.9 + o), Y(ph[2]), { at: "b", d: 1.6 * u, c: cu, lead: true }); T("تجويف", X(F + 0.3), Y(1), { at: "b", d: 1.75 * u, c: C.sys, lead: true }); }
    if (p > 0.145 && p < 0.38) { T("النتوء", ...E(2.3, -an), { at: "l", d: 12 * z, c: C.accent, lead: true }); T("مجرى النتوء", ...E(2.5, 0.12), { at: "r", d: 16 * z, lead: true }); }
    if (p > 0.2 && p < 0.3) { cross(g, X(F - 1.5), Y(-2.95), 0.32 * u, C); T("يقف هنا", X(F - 1.5), Y(-3.3), { at: "t", d: 3 * z, c: C.power, w: 700 }); }
    if (p > 0.53 && p < 0.63) { T("حلقات لينة", X(F - st / 2), Y(-1.5), { at: "t", d: 1.25 * u, c: C.sys, lead: true }); if (p > 0.6) T("الماء يقف", X(F + 0.9), Y(2.6), { at: "b", d, c: C.ctrl }); }
    if (p > 0.69 && p < 0.82) { T("أخفض نقطة", X(low.x + 0.4), Y(low.y + 1.3), { at: "r", d, c: C.ctrl }); T("حلقة التقطير", X(low.x), Y(low.y - 1.7), { at: "t", d }); }
    if (back > 0.9) { disc(g, X(F + 0.05), Y(0), 0.62 * u, null, C.power, 2.6 * z); T("لا تلامس", X(F + 0.05), Y(-0.5), { at: "t", d: 2.2 * u, c: C.power, lead: true, w: 700 }); T("دبوس متراجع", X(F - 1.5), Y(0.2), { at: "b", d: 2.5 * u, c: cu, lead: true }); }
  },
};
