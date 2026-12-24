// P165: an invented airport from above (north up). Runway 9-27 and Runway 14-32 begin close together (HS 2); taxiway B from the apron leads straight onto 9-27 unless you turn left onto A (HS 1).
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, label, line, disc, box, poly, path, arrow, top, compass, cross, fade, D2R } from "../draw.js";
const R14 = [[88, 104], [204, 242]], ROUTE = path([[300, 254], [300, 142], [297, 134], [289, 130], [78, 130], [69, 127], [66, 118], [66, 78], [69, 69], [78, 66], [152, 66]]), U1 = ROUTE.u(1) * 0.9, U2 = ROUTE.u(4) - 0.128, U3 = ROUTE.u(6);
const WAY = (p) => U1 * seg(p, 0.39, 0.46) + (U2 - U1) * seg(p, 0.53, 0.67) + (U3 - U2) * seg(p, 0.75, 0.83) + (1 - U3) * seg(p, 0.86, 0.95), Z1 = (p) => seg(p, 0.39, 0.45) * (1 - seg(p, 0.53, 0.6)), Z2 = (p) => seg(p, 0.62, 0.7);
export default {
  id: "hot_spot_route", kind: "diagram", dur: 24,
  labels: { "الساحة": "Apron", "خط الانتظار": "Holding line", "ليس من هنا": "Not this way", "ليس مدرجك": "Not your runway", "اتجاهك": "Your heading" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const IN = (q) => q[0] > 24 && q[0] < W - 24 && q[1] > 18 && q[1] < H - 18, s0 = Math.min(W / 356, H / 268), a = Z1(p), b = Z2(p), k = 1 + 1.05 * a + 0.95 * b, S = s0 * k, cx = lerp(lerp(182, 286, a), 112, b), cy = lerp(lerp(158, 126, a), 108, b), P = (x, y) => [W / 2 + (x - cx) * S, H / 2 + (y - cy) * S], z = z1(W, H), T = tags(g, W, H, C, env), tw = Math.max(11, 13 * S), rw = 21 * S, st = mix(C.panel, C.struct, 0.55), blk = mix(C.bg, C.ink, 0.12);
    g.fillStyle = mix(C.bg, C.hyd, 0.13); g.fillRect(0, 0, W, H);
    // taxiways and the apron first, the runways over them
    const tx = (...q) => { line(g, q.map((e) => P(...e)), st, tw); line(g, q.map((e) => P(...e)), alpha(C.caution, 0.75), Math.max(1, S)); };
    const ap = P(258, 224); box(g, ...ap, 84 * S, 52 * S, 4, st); tx([300, 240], [300, 70]); tx([300, 130], [66, 130], [66, 70]); tx([204, 130], [204, 70]);
    const NN = []; const rway = (q, no, nx) => { line(g, q.map((e) => P(...e)), blk, rw, { cap: "butt" }); line(g, q.map((e) => P(...e)), alpha(C.ink, 0.6), 1.2 * k, { cap: "butt", dash: [7 * S, 6 * S] }); NN.push(...no.map((n, i) => [n, ...nx[i]])); };
    rway(R14, ["14", "32"], [[97, 115], [195, 231]]); rway([[48, 66], [340, 66]], ["9", "27"], [[119, 66], [326, 66]]);
    // the four-line holding positions, solid side toward the taxiway
    const hold = (x, y, h, m = 1) => { const n = tw * 0.62; for (const [o, d] of [[0, 0], [2.6, 0], [5.2, 1], [7.8, 1]]) { const e = o * m * Math.max(0.55, S * 0.42), q = P(x, y); line(g, h ? [[q[0] - n, q[1] - e], [q[0] + n, q[1] - e]] : [[q[0] - e, q[1] - n], [q[0] - e, q[1] + n]], C.caution, Math.max(1, S * 0.7), d ? { dash: [3 * S, 2.4 * S], cap: "butt" } : { cap: "butt" }); } };
    hold(300, 95, 1); hold(204, 95, 1); hold(132, 130, 0); hold(88, 130, 0, -1); hold(66, 93, 1);
    if (k < 1.5) fade(g, 1 - (k - 1) * 2, () => { const n = P(66, 216), m = P(66, 180); arrow(g, ...n, ...m, C.muted, 2.4 * z, 9 * z); label(g, "N", n[0], n[1] + 10 * z, { s: T.fs, w: 700, mono: true, c: C.muted }); for (const [x, w] of [[262, 14], [282, 9], [322, 16]]) box(g, ...P(x, 280), w * S, 12 * S, 2, st, C.muted, 1); });
    // the traced route
    const u = WAY(p), dr = seg(p, 0.22, 0.34); if (dr > 0) line(g, ROUTE.part(u, Math.max(u, dr)).map((e) => P(...e)), C.accent, 3.4 * Math.sqrt(k) * z, { dash: [9, 7] });
    for (const [n, x, y] of NN) { const q = P(x, y); if (IN(q)) T.keep(label(g, n, ...q, { s: cl(13 * S, 13, 24), w: 700, mono: true, c: C.ink, bg: blk })); }
    for (const [n, x, y] of [["B", 300, 188], ["A", 228, 130], ["A", 176, 130]]) { const q = P(x, y); if (!IN(q) || (n === "A" && (x > 200 === b > 0.4 || p > 0.86))) continue; label(g, n, ...q, { s: cl(11 * S, 12, 18), w: 700, mono: true, c: "#141414", bg: C.caution }); }
    // the hot spots
    const hs = (n, x, y, rx, ry, t0) => { const o = seg(p, t0, t0 + 0.05); if (o <= 0) return; const q = P(x, y); fade(g, o, () => { g.beginPath(); g.ellipse(q[0], q[1], rx * S * (1.5 - 0.5 * o), ry * S * (1.5 - 0.5 * o), 0, 0, 7); g.strokeStyle = C.accent; g.lineWidth = 3 * z; g.stroke(); }); const f = n === "HS 1", e = [q[0] + (f ? -0.72 : -0.6) * rx * S, q[1] + ry * S * (f ? 0.78 : 0.8)]; if (o > 0.6 && IN(e) && !(f && b > 0.1)) T(n, ...e, { raw: true, at: f ? "l" : "b", d: 7 * z, c: C.accent, w: 700 }); };
    hs("HS 1", 300, 118, 24, 34, 0.1); hs("HS 2", 90, 106, 46, 42, 0.14);
    // what the wrong way would be
    const bad = (q, t0, t1, n, d) => { const o = seg(p, t0, t0 + 0.04) * (1 - seg(p, t1, t1 + 0.03)); if (o > 0.02) fade(g, o, () => { const e = P(...q[0]), f = P(...q[1]); line(g, [e, f], C.power, 4 * z, { dash: [8, 7] }); cross(g, ...f, 10 * z, C); if (o > 0.6) T(n, ...f, { at: d, d: 13 * z, c: C.power }); }); };
    bad([[300, 116], [300, 74]], 0.455, 0.52, "ليس من هنا", "lr"); bad([[116, 137], [146, 173]], 0.76, 0.855, "ليس مدرجك", "rb");
    if (p > 0.4 && p < 0.62) { const v = segLin(p, 0.4, 0.6), q = P(lerp(140, 340, v), 66); top(g, ...q, 30 * S, 90, C, { fill: C.ink }); }
    if (a > 0.9 || (p > 0.68 && p < 0.75)) { const q = a > 0.9 ? P(309, 95) : P(140, 146); T("خط الانتظار", ...q, { at: "rb", d: 5 * z, c: C.caution }); }
    // the aircraft
    const m = ROUTE.at(u), q = P(m.x, m.y), h = m.a / D2R + 90; top(g, ...q, cl(23 * S, 24, 60), h, C, { fill: C.accent }); if (p < 0.21) T("الساحة", ...P(258, 252), { at: "l", d: 5, c: C.muted });
    // the rose shows the heading at the end
    const o = seg(p, 0.86, 0.9); if (o > 0) fade(g, o, () => { const r = Math.min(W * 0.16, H * 0.2), x = W - r - 14, y = H - r - 14; disc(g, x, y, r + 12, alpha(C.bg, 0.85)); compass(g, x, y, r, h, C, {}); label(g, env.t("اتجاهك"), x, y - r - 20, { s: T.fs, w: 600, c: C.ink, bg: alpha(C.bg, 0.85) }); });
  },
};
