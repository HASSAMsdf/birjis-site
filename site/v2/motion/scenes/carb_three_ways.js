// E194: a float-type carburetor of an older 172 cut open (after PP Figures 2-10 to 2-18; the air goes up). The float shuts the needle when the level stands just under the nozzle. The throttle then chooses the way of the fuel:
// open, the throat draws it from the nozzle with air bubbles in it; closed, only the hole at the edge of the plate gives fuel; opened quickly, the pump piston shoots extra while the nozzle is late.
import { cl, seg, lerp, alpha, mix, fit, z1, tags, line, poly, box, disc, arrow, fade, plunger, D2R } from "../draw.js";
const cx = 228, TIP = 155, PV = 62, sm = (u) => u * u * (3 - 2 * u), half = (y) => y < 90 ? 44 : y < TIP ? lerp(44, 25, sm((y - 90) / 65)) : y < 250 ? lerp(25, 48, sm((y - TIP) / 95)) : lerp(48, 56, cl((y - 250) / 38, 0, 1));
export default {
  id: "carb_three_ways", kind: "model", dur: 26,
  labels: { "العوامة": "Float", "الصمام الإبري": "Needle valve", "الفوهة": "Nozzle", "الخانق": "Throttle", "نزف الهواء": "Air bleed", "ضغط الهواء": "Air pressure", "فوهة الخمول": "Idling jet", "ضغط منخفض": "Low pressure", "مضخة التسريع": "Accelerating pump" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, z = z1(W, H), T = tags(g, W, H, C, env), b = fit(wide ? [W * 0.29, 4, W * 0.7, H - 8] : [4, 4, W - 8, H - 8], 300, 292, 2), { s, P } = b, L = (pts, c, w, o) => line(g, pts.map((q) => P(q[0], q[1])), c, w * s, o), PO = (pts, f, e, w) => poly(g, pts.map((q) => P(q[0], q[1])), f, e, w), BX = (x, y, w, h, f, e) => { const q = P(x, y); box(g, q[0], q[1], w * s, h * s, 1, f, e, 1); };
    const fuel = alpha(C.fuel, 0.85), wall = mix(C.panel, C.struct, 0.7), hole = mix(C.bg, C.panel, 0.25), Y = Array.from({ length: 58 }, (_, i) => i * 5);
    const open = seg(p, 0.22, 0.3) * (1 - seg(p, 0.46, 0.53)) * 0.75 + seg(p, 0.7, 0.72), air = lerp(0, 0.16, seg(p, 0.19, 0.22)) + 0.84 * open, th = lerp(13, 80, open) * D2R, main = seg(p, 0.27, 0.32) * (1 - seg(p, 0.475, 0.51)) + seg(p, 0.765, 0.81), idle = seg(p, 0.545, 0.57) * (1 - seg(p, 0.71, 0.73)), run = air > 0.02 ? 1 : 0, shot = seg(p, 0.7, 0.785);
    const lev = lerp(214, 163, seg(p, 0.02, 0.16)), nd = p < 0.17 ? lerp(9, 0, seg(p, 0.05, 0.16)) : 3.2 * main + 1 * idle, k = p * 26;
    // the body: chamber, barrel, passages
    PO([[2, 100], [164, 100], [164, 0], [172, 0], [292, 0], [292, 288], [164, 288], [164, 250], [2, 250]], wall, C.muted, 1.2); PO([...Y.map((y) => [cx - half(y), y]), ...Y.slice().reverse().map((y) => [cx + half(y), y])], hole); BX(12, 110, 138, 126, hole); BX(130, 98, 8, 14, hole); BX(43, 84, 10, 24, wall, C.muted); BX(45.5, 82, 5, 30, hole);
    if (p > 0.53) fade(g, seg(p, 0.53, 0.56) * (1 - seg(p, 0.7, 0.72)), () => PO([[cx - 43, 0], [cx + 43, 0], [cx + 43, PV - 14], [cx - 43, PV + 8]], alpha(C.ctrl, 0.3)));
    // the fuel at rest and in its passages
    BX(12, lev, 138, 236 - lev, fuel); BX(46, 82, 4, 24, fuel); const col = lerp(Math.max(lev, 157), TIP, main), way = [[150, 226], [cx, 226]]; L(way, hole, 12, { cap: "butt" }); L([[cx, 231], [cx, TIP - 1]], mix(C.struct, C.ink, 0.25), 13, { cap: "butt" }); L([[cx, 226], [cx, TIP - 1]], hole, 7, { cap: "butt" }); L([[149, 226], [cx + 3.5, 226]], mix(C.struct, C.ink, 0.25), 13, { cap: "butt" }); L([[149, 226], [cx + 3.5, 226]], fuel, 7, { cap: "butt" }); L([[cx, 224], [cx, Math.min(224, col)]], fuel, 7, { cap: "butt" });
    if (shot > 0 && shot < 1) L([[122, 226], [cx, 226], [cx, TIP]], C.accent, 4, { cap: "butt" });
    for (const d of [-1, 1]) L([[160, 226 + d * 1.6], [160, 226 + d * 5]], C.ink, 3, { cap: "butt" });
    L([[174, 226], [174, 48], [187, 48]], hole, 5, { cap: "butt" }); L([[174, 226], [174, lerp(Math.max(lev, 160), 48, idle)]], fuel, 5, { cap: "butt" }); if (idle > 0.9) L([[174, 48], [186, 48]], fuel, 5, { cap: "butt" }); L([[174, 92], [186, 92]], hole, 3, { cap: "butt" });
    // the main air bleed, from the still air behind the venturi wall into the nozzle
    BX(266, 150, 14, 34, hole); L([[272, 194], [cx + 3, 194]], mix(C.struct, C.ink, 0.25), 9, { cap: "butt" }); L([[272, 182], [272, 194], [cx + 3, 194]], hole, 5, { cap: "butt" });
    // the vent and the outside air pressing on the fuel
    if (main > 0.02 && p < 0.5) fade(g, main, () => { for (const x of [66, 134]) { const q = P(x, x > 100 ? 92 : 134), w = P(x, x > 100 ? 122 : lev - 3); arrow(g, q[0], q[1], w[0], w[1], C.sys, 3 * z, 9 * z); } });
    // float on its arm, needle in its seat
    const fy = lev - 1, hg = [22, 128]; L([hg, [92, fy]], C.ink, 2.6); disc(g, ...P(...hg), 3 * s, C.ink); disc(g, ...P(92, fy), 14 * s, mix(C.accent, C.bg, 0.25), C.ink, 1.4); const ny = 110 + nd, ay = lerp(hg[1], fy, 26 / 70); PO([[48, ny - 6], [51.5, ny + 3], [51.5, Math.max(ay, ny + 5)], [44.5, Math.max(ay, ny + 5)], [44.5, ny + 3]], C.ink);
    if (nd > 0.6) for (let i = 0; i < 3; i++) { const u = (k * 1.4 + i / 3) % 1, y = lerp(106, lev, u); if (y < lev) disc(g, ...P(55 + 3 * u, y), 1.7 * s, C.fuel); }
    // the accelerating pump, linked to the throttle
    const py = lerp(186, 216, Math.max(open * 0.96, 0)), arm = [cx - 74, lerp(44, 74, open)]; BX(108, 180, 4, 50, C.struct); BX(130, 180, 4, 34, C.struct); BX(108, 230, 26, 3, C.struct); BX(112, py, 18, 6, C.ink); L([[121, py], [121, arm[1]]], C.ink, 2.4); L([[121, arm[1]], arm, [cx, PV]], alpha(C.ink, 0.6), 2, { dash: [5, 4] }); disc(g, ...P(121, arm[1]), 2.6 * s, C.ink);
    // moving things keep clear of the plate: near it they go round its edges
    const lane = (f, y) => { const n = Math.exp(-(((y - PV) / 24) ** 2)) * (1 - open); return cx + half(y) * lerp(f, (f < 0 ? -1 : 1) * 0.96, n * 0.95); }, up = (u) => 286 - 286 * u;
    if (run) for (let i = 0; i < 54; i++) { const f = ((i * 0.618) % 1) * 1.8 - 0.9, u = (k * 0.55 + i * 0.137) % 1, y = up(u), v = 9 * (44 / half(y)) ** 1.4; if (Math.abs(f) < 0.2 && y > TIP - 4) continue; if (i / 54 > 0.14 + air) continue; L([[lane(f, y), y], [lane(f, y - v), y - v]], alpha(C.sys, 0.8), 1.5); }
    // the three sprays
    const spray = (a, n, c, r, u0, u1) => { if (a > 0.02) fade(g, cl(a, 0, 1), () => { for (let i = 0; i < n; i++) { const u = lerp(u0, u1, (k * 0.9 + i * 0.5698) % 1), y = lerp(TIP - 3, 2, u), f = (((i * 0.7549) % 1) * 2 - 1) * Math.min(0.88, 0.16 + u * 1.5); disc(g, ...P(lane(f, y), y), r * s * (1 - 0.3 * u), c); } }); };
    spray(main, 46, C.fuel, 2, 0, 1); if (shot > 0 && p < 0.84) spray(1 - seg(p, 0.79, 0.83), 40, C.accent, 2.6, Math.max(0, shot * 1.2 - 0.5), Math.min(1, shot * 1.25));
    if (idle > 0.02) fade(g, idle, () => { for (let i = 0; i < 26; i++) { const u = (k * 1.1 + i * 0.5698) % 1, q = ((i * 0.7549) % 1) - 0.35; disc(g, ...P(187 + 74 * u, 48 - 46 * u ** 0.8 * (0.75 + q * 0.5) + 6 * q * u), 2 * s * (1 - 0.3 * u), C.fuel); } });
    if (main > 0.3) for (let i = 0; i < 6; i++) { const u = (k * 0.8 + i / 6) % 1; disc(g, ...P(cx + (i % 2 ? 1.4 : -1.4), lerp(193, TIP, u)), 1.3 * s, C.ink); const v = (k * 0.8 + i / 6) % 1; if (i % 2) disc(g, ...P(lerp(271, cx + 4, v), 194), 1.2 * s, C.sys); }
    // the throttle plate and the knob that turns it
    const e = [Math.cos(th) * 42.5, Math.sin(th) * 42.5]; L([[cx - e[0], PV - e[1]], [cx + e[0], PV + e[1]]], (p > 0.21 && p < 0.31) || (p > 0.45 && p < 0.54) || (p > 0.695 && p < 0.75) ? C.accent : C.ink, 4); disc(g, ...P(cx, PV), 4 * s, C.ink);
    const kx = wide ? W * 0.215 : P(146, 0)[0], ky = wide ? H * 0.8 : P(0, 271)[1], kr = (wide ? 17 : 12) * z; plunger(g, kx, ky, kr, 1 - open, C, C.ink); T("الخانق", kx - kr * 1.6, ky - kr * 1.25, { at: "t", d: 1 });
    // the level against the mouth of the nozzle
    if (p < 0.24) fade(g, seg(p, 0.13, 0.17) * (1 - seg(p, 0.21, 0.24)), () => L([[150, 163], [cx + 24, 163]], C.accent, 1.3, { dash: [4, 3] }));
    const on = (a, c) => p > a && p < c, q = (x, y) => P(x, y); if (on(0, 0.2)) { T("العوامة", ...q(92, fy - 14), { at: "t", d: 3 }); T("الصمام الإبري", ...q(48, 82), { at: "t", d: 4 }); } if (on(0.12, 0.2)) T("الفوهة", ...q(cx, TIP), { at: "t", d: 6, c: C.accent });
    if (on(0.31, 0.46)) { T("ضغط الهواء", ...q(134, 92), { at: "t", d: 4, c: C.sys }); T("نزف الهواء", ...q(262, 197), { at: "b", d: 5, c: C.sys }); } if (on(0.56, 0.695)) { T("فوهة الخمول", ...q(150, 20), { at: "l", d: 3, c: C.accent }); L([[152, 20], [178, 46]], C.accent, 1.3); T("ضغط منخفض", ...q(cx, 12), { at: "c", c: C.ctrl }); } if (on(0.695, 1)) T("مضخة التسريع", ...q(106, 205), { at: "l", d: 8, c: C.accent, lead: true });
  },
};
