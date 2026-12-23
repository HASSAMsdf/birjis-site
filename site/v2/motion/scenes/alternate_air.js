// E079: the intake of the real aircraft above; below it the air box cut open: the filter keeps the dust out, ice closes it and the engine's own suction pulls the alternate door open,
// then the same door, no longer closing tightly, lets dust in past a clean filter.
import { cl, seg, lerp, alpha, mix, split, fit, z1, tags, line, poly, disc, arrow, path, bar, box, label, at, D2R } from "../draw.js";
const PARTS = ["induction_air_filter", "air_box", "alternate_air_door", "fuel_air_control_unit", "intake_pipe"];
export default {
  id: "alternate_air", kind: "model", dur: 20, three: "aircraft",
  labels: { "المرشح": "Filter", "صندوق الهواء": "Air box", "الباب البديل": "Alternate door", "إلى الأسطوانات": "To the cylinders", "جليد": "Ice", "وحدة الوقود والهواء": "Fuel/air unit", "شفط المحرك": "Engine suction", "هواء دافئ غير مرشّح": "Warm unfiltered air", "غبار": "Dust", "القدرة": "Power", "غبار خلف المرشح": "Dust behind the filter" },
  facts: ["induction.alt_air_power_loss"],
  rect: (W, H) => split(W, H, W / H > 1.35 ? 0.33 : 0.42)[0],
  view(p, C) { const id = p < 0.24 ? PARTS[p < 0.05 ? 0 : p < 0.1 ? 1 : p < 0.16 ? 3 : 4] : p < 0.42 ? PARTS[0] : PARTS[2];
    return { ghost: ["cowling_baffling", "spinner", "propeller", "nose_gear_strut", "nose_gear_fork", "nose_wheel_tire", "crankcase", "cylinder_assembly"], only: ["cowling_baffling", "spinner", "crankcase", "cylinder_assembly", ...PARTS], glow: { [id]: C.accent }, cam: { fit: PARTS, dir: [0.5, 0.22, 1], k: 1.02, fov: 28 } }; },
  over(g, W, H, p, C, env) {
    const wide = W / H > 1.35, B0 = split(W, H, wide ? 0.33 : 0.42)[1], z = z1(W, H), T = tags(g, W, H, C, env); line(g, wide ? [[B0[0], 12], [B0[0], H - 12]] : [[12, B0[1]], [W - 12, B0[1]]], C.line, 1);
    const F = fit(B0, 330, wide ? 190 : 176, 6), s = F.s, P = (x, y) => F.P(330 - x, y + (wide ? 8 : 0)), L = (pts, c, w = 3) => line(g, pts.map((q) => P(...q)), c, w * s);
    const ice = seg(p, 0.27, 0.38) * (1 - seg(p, 0.64, 0.69)), sw = seg(p, 0.42, 0.52) * (1 - seg(p, 0.66, 0.71)), ajar = seg(p, 0.67, 0.71) * (1 - seg(p, 0.93, 0.97)), door = 46 * sw + 13 * ajar, wall = mix(C.panel, C.struct, 0.7), dust = mix(C.accent, C.struct, 0.45), k = p * 900;
    // the warm air under the cowling, over the box
    const nose = [[66, 4], [46, 14], [32, 30], [26, 50]]; poly(g, [[330, 4], ...nose, [204, 50], [222, 68], [266, 68], [300, 34], [330, 34]].map((q) => P(...q)), alpha(C.accent, 0.07 + 0.09 * sw)); L([[330, 4], ...nose], mix(C.panel, C.struct, 0.5), 3.4);
    // a stream of short streaks along the points, its strength a; what: specks of dust among them
    const flow = (pts, c, amt, n, speck) => { if (amt < 0.03) return; const q = path(pts.map((v) => P(...v))); for (let i = 0; i < n; i++) { const u = (i / n + k * s / q.len) % 1, e = Math.min(1, u + 13 * s / q.len), f = Math.min(1, u * 8, (1 - u) * 8) * amt; if (speck) { const m = q.at(u); disc(g, m.x, m.y + ((i * 7) % 5 - 2) * s, 1.9 * s, alpha(dust, f)); } else line(g, q.part(u, e), alpha(c, 0.85 * f), 1.8 * s); } };
    const back = (y, x0) => [[x0, y], [196, y], [222, 84 + (y - 84) * 0.4], [262, 84 + (y - 84) * 0.4], [290, 84], [322, 46]];
    const on = 1 - ice; for (const y of [62, 77, 92, 107]) { flow([[2, y], [64, y]], C.sys, on, 4); flow(back(y, 80), C.sys, on * (1 - 0.35 * ajar), 9); } for (const y of [66, 84, 101]) flow([[2, y], [62, y]], 0, on, 3, true);
    // through the door: warm, and with whatever dust is under the cowling
    const via = (d) => [[134 + d, 8], [124 + d * 0.6, 48], [118 + d * 0.3, 80], [136, 108 - d * 0.6], [176, 104 - d], [222, 88 - d * 0.2], [262, 86 - d * 0.1], [290, 84 - d * 0.2], [322, 48 - d * 0.3]]; for (const d of [0, 13, 26]) flow(via(d), C.accent, sw, 8); for (const d of [0, 14]) { flow(via(d), C.accent, ajar * 0.6, 5); flow(via(d), 0, ajar + 0.5 * sw, 6, true); }
    // the walls: the inlet, the box, the throttle body with its plate, the pipe to the cylinders
    L([[2, 50], [120, 50]], wall); L([[164, 50], [204, 50], [222, 68], [266, 68], [300, 34]], wall); L([[2, 118], [204, 118], [222, 100], [274, 100], [326, 58]], wall); at(...P(243, 84), 0, () => line(g, [[-11 * s, -3 * s], [11 * s, 3 * s]], C.fuel, 3 * s), g); disc(g, ...P(243, 84), 2.6 * s, C.fuel);
    // the filter: folded paper in its frame, the dust it holds on its front
    const f = []; for (let i = 0; i <= 14; i++) f.push(P(i % 2 ? 78 : 66, 54 + i * 60 / 14)); line(g, f, p < 0.24 ? C.accent : C.ink, 2 * s); for (const y of [50, 118]) box(g, ...P(82, y - 4), 20 * s, 8 * s, 2, wall); const got = cl(0.25 + p * 2.6, 0, 1) * (1 - 0.8 * seg(p, 0.64, 0.7));
    for (let i = 0; i < 26; i++) if (i / 26 < got) disc(g, ...P(63 - (i * 5) % 7 * 0.7, 56 + (i * 23) % 57), 1.7 * s, dust);
    if (ice > 0.02) { const q = []; for (let i = 0; i <= 16; i++) q.push(P(62 - ice * (13 + 9 * Math.abs(Math.sin(i * 1.9))), 52 + i * 4)); q.push(P(70, 116), P(70, 52)); poly(g, q, alpha(C.ink, 0.82 * ice), C.ctrl, 1.4); }
    // the alternate door: its hinge is at the back edge, it opens inwards; its seal
    const h = P(164, 50); at(...h, 0, () => { const an = door * D2R; line(g, [[0, 0], [44 * s * Math.cos(an), 44 * s * Math.sin(an)]], door > 1 || p > 0.6 ? C.accent : C.ink, 4 * s); }, g); disc(g, ...h, 3.4 * s, C.ink); for (const x of [118, 121]) disc(g, ...P(x, 46), 1.8 * s, C.muted);
    // the engine's pull behind the closed filter
    const pull = seg(p, 0.3, 0.38) * (1 - seg(p, 0.44, 0.5)); if (pull > 0.05) for (const x of [104, 134, 164]) { const u = P(x, 88), v = P(x + 22 * pull, 88); arrow(g, ...u, ...v, alpha(C.ink, pull), 2.6 * s, 8 * s); }
    const left = seg(p, 0.72, 0.84); for (let i = 0; i < 16; i++) if (i / 16 < left) disc(g, ...P(92 + (i * 37) % 104, 115.4 - (i % 3) * 1.6), 1.8 * s, dust);
    // the power at full throttle
    const by = 146, x0 = P(204, by), w = 116 * s, low = seg(p, 0.28, 0.38) * (1 - seg(p, 0.45, 0.55)), v = 0.96 * (1 - 0.1 * sw) * (1 - 0.6 * low); bar(g, x0[0], x0[1], w, 13 * s, v, C, { c: low > 0.2 ? C.power : sw > 0.1 ? C.accent : C.hyd }); label(g, env.t("القدرة"), x0[0] + w + 8 * s, x0[1] + 6 * s, { s: T.fs, a: "left", c: C.muted });
    if (sw > 0.9) T("−" + env.fact("induction.alt_air_power_loss"), x0[0] - 4, x0[1] + 6 * s, { raw: true, at: "l", d: 8, c: C.accent, w: 700 });
    T.keep([...P(204, by), w + 60, 13 * s]); const mid = P(142, 84); T.keep([mid[0] - 22 * s, mid[1] - 22 * s, 60 * s, 44 * s]);
    if (p < 0.24) { T("المرشح", ...P(72, 118), { at: "b", d: 6, c: C.accent }); T("صندوق الهواء", ...P(150, 118), { at: "b", d: 6 }); T("وحدة الوقود والهواء", ...P(246, 118), { at: "b", d: 6, mw: 104 * s }); T("إلى الأسطوانات", ...P(312, 40), { at: "tb", d: 10, c: C.muted }); T("غبار", ...P(30, 50), { at: "t", d: 8, c: dust }); }
    else if (p < 0.43) { T("جليد", ...P(44, 118), { at: "b", d: 6, c: C.ctrl }); T("شفط المحرك", ...P(150, 118), { at: "b", d: 6 }); T("الباب البديل", ...P(142, 48), { at: "t", d: 8 }); }
    else if (p < 0.65) { T("هواء دافئ غير مرشّح", ...P(130, 12), { at: "t", d: 0, c: C.accent }); T("الباب البديل", ...P(200, 34), { at: "c", c: C.accent }); T("جليد", ...P(44, 118), { at: "b", d: 6, c: C.ctrl }); }
    else { T("الباب البديل", ...P(150, 24), { at: "tl", d: 4, c: C.accent }); if (left > 0.5) T("غبار خلف المرشح", ...P(140, 118), { at: "b", d: 6, c: dust }); else T("المرشح", ...P(72, 118), { at: "b", d: 6 }); }
  },
};
