// P209: height in the picture = airspeed. The red flood is the stall speed, vs * sqrt(load factor) (PHAK p. 5-35, AFH p. 5-19): it climbs with the pull until it reaches an airplane that is still fast, and falls the moment the pull is eased, at the same bank.
// Then the same with the wings level, seen from the side: a sudden pull out of a descent. Lift arrow = load factor; no scale but the one number.
import { cl, seg, lerp, alpha, mix, z1, tags, rear, side, sky, arrow, line, poly, label, box, fade, D2R } from "../draw.js";
const tr = (q, ...k) => { let v = k[1]; for (let i = 2; i < k.length; i += 2) v = lerp(v, k[i + 1], seg(q, k[i - 2], k[i])); return v; };
const load = (q) => tr(q, 0, 1, 0.1, 1, 0.19, 1.41, 0.24, 1.41, 0.34, 2.05, 0.37, 2.05, 0.43, 2.5, 0.5, 2.5, 0.545, 0.95, 0.64, 0.95, 0.7, 1, 0.84, 1, 0.94, 3);
const V = (q) => tr(q, 0, 92, 0.12, 92, 0.24, 90, 0.36, 81, 0.44, 74.5, 0.52, 73.5, 0.7, 86, 0.76, 86, 0.85, 91, 1, 87);
export default {
  id: "stall_flood", kind: "flight", dur: 24,
  labels: { "سرعتك": "Your speed", "سرعة الانهيار": "Stall speed", "الرفع": "Lift", "السحب": "Pull", "معامل الحمل": "Load factor" },
  facts: ["speed.vs_kias_flaps0"],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), wide = W / H > 1.35, hb = 58 * z, Hh = H - hb, Y = (v) => Hh - (v - 33) / 78 * Hh, n = load(p), v = V(p), vs = 48 * Math.sqrt(n), dead = v - vs < 1.5 && n > 2, x = W * 0.47, sh = dead ? Math.sin(p * 2600) * 2 * z : 0, y = Y(v) + sh, bank = 45 * seg(p, 0.1, 0.18) - 45 * seg(p, 0.64, 0.7), alt = seg(p, 0.735, 0.765);
    sky(g, 0, 0, W, Hh, C); for (let i = 0; i <= 7; i++) { const Q = Y(35 + i * 10), m = W * 0.012; line(g, [[m, Q], [m + (i % 2 ? 8 : 14) * z, Q]], alpha(C.ink, 0.6), 1.6); } arrow(g, W * 0.012, Hh - 6, W * 0.012, 10 * z, alpha(C.ink, 0.6), 2, 8);
    // ---- the flood, and the place where it stood without extra load
    const L = Y(vs), top = []; for (let i = 0; i <= 40; i++) top.push([W * i / 40, L + Math.sin(i * 0.9 + p * 70) * 2 * z]); const near = cl(1 - (v - vs) / 30, 0, 1); poly(g, [...top, [W, Hh], [0, Hh]], alpha(C.power, 0.3 + 0.22 * near)); line(g, top, C.power, 3.2);
    const y0 = Y(48); if (L < y0 - 5) line(g, [[W * 0.012, y0], [W, y0]], C.ink, 1.6, { dash: [7, 6] }); label(g, env.fact("speed.vs_kias_flaps0"), 30 * z, y0 + 13 * z, { s: T.fs, w: 700, mono: true, c: C.ink, a: "left", bg: alpha(C.bg, 0.72) }); T.keep([24 * z, y0 + 2, 84 * z, 24 * z]);
    // ---- your speed, the gap to the flood
    line(g, [[W * 0.012, y], [W, y]], alpha(C.ctrl, 0.85), 1.8, { dash: [3, 5] }); const gx = W * (wide ? 0.72 : 0.83); if (L - y > 26 * z) { arrow(g, gx, (y + L) / 2, gx, y + 3, C.ink, 2, 7); arrow(g, gx, (y + L) / 2, gx, L - 3, C.ink, 2, 7); }
    const span = Math.min(W * 0.5, Hh * (wide ? 0.72 : 0.86)), R = 30 * z * n * (wide ? 0.72 : 1), ed = dead ? C.power : undefined, up = Math.min(R, y - 12 * z);
    fade(g, 1 - alt, () => { rear(g, x, y, span, bank, C, { ail: 0.8 * (seg(p, 0.095, 0.115) - seg(p, 0.15, 0.18)) - 0.8 * (seg(p, 0.635, 0.655) - seg(p, 0.68, 0.7)), edge: ed, hi: dead ? { wing: C.power, body: C.power } : {} }); });
    const pit = tr(p, 0.76, -3, 0.84, -14, 0.96, 6), len = Math.min(W * 0.42, Hh * 0.8); fade(g, alt, () => side(g, x, y, len, pit, C, { flip: true, prop: true, edge: ed, turn: { elevator: tr(p, 0.76, 2, 0.83, 2, 0.87, -24) } }));
    const a = bank * D2R, Ly = 1 - alt, ax = x, dir = Ly > 0.5 ? [Math.sin(a), -Math.cos(a)] : [-Math.sin(pit * D2R), -Math.cos(pit * D2R)]; arrow(g, ax, y - 4 * z, ax + dir[0] * up, y - 4 * z + dir[1] * up, C.hyd, 4.5 * z, 12 * z);
    T.keep([x - span * 0.42, y - span * 0.3, span * 0.84, span * 0.6]); T("الرفع", ax + dir[0] * up, y - 4 * z + dir[1] * up, { at: "rl", d: 9, c: C.hyd });
    T("سرعتك", wide ? W * 0.13 : 62 * z, y, { at: "t", d: 5, c: C.ctrl }); T("سرعة الانهيار", W - (env.lang === "en" ? 58 : 60) * z, L, { at: "b", d: 7, c: C.power });
    // ---- the hand and the load
    g.fillStyle = C.bg; g.fillRect(0, Hh, W, hb); line(g, [[0, Hh], [W, Hh]], C.line, 1.5); const by = Hh + hb * 0.55, one = (X, w, t, k, c) => { label(g, env.t(t), X + w / 2, Hh + hb * 0.22, { s: T.fs, w: 700, c }); box(g, X, by - 5 * z, w, 10 * z, 5 * z, C.panel, C.muted, 1.3); g.fillStyle = c; g.fillRect(X + 2, by - 3.4 * z, (w - 4) * cl(k, 0.02, 1), 6.8 * z); };
    one(W * 0.06, W * 0.34, "السحب", (n - 0.8) / 2.6, C.accent); const X = W * 0.52, w = W * 0.42; one(X, w, "معامل الحمل", n / 4, dead ? C.power : C.hyd); for (let i = 1; i < 4; i++) { line(g, [[X + w * i / 4, by - 7 * z], [X + w * i / 4, by + 7 * z]], C.ink, 1.8); label(g, "" + i, X + w * i / 4, by + 15 * z, { s: Math.max(11, 11.5 * z), w: 600, mono: true, c: C.ink }); }
  },
};
