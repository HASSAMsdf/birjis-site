// P023: which way does the current go at the battery? On the real parts under the cowling: the battery turns the starter; the alternator then feeds everything and pushes current into the battery (+);
// a full battery takes almost none; when the alternator stops the current comes out of the battery (−) and the low-voltage alert appears; with loads off it comes out more slowly.
import { seg, lerp, alpha, split, z1, tags, dial, pipe, line, cross, label, rocker, bar } from "../draw.js";
const alt = (p) => seg(p, 0.2, 0.25) - seg(p, 0.6, 0.63), start = (p) => seg(p, 0.03, 0.06) - seg(p, 0.17, 0.2), shed = (p) => seg(p, 0.83, 0.9);
export default {
  id: "charge_sign", kind: "model", dur: 22, three: "aircraft",
  labels: { "البطارية": "Battery", "المولد المتناوب": "Alternator", "بادئ التشغيل": "Starter", "تيار البطارية": "Battery current", "شحن": "Charging", "تفريغ": "Discharging", "الشاشات": "Displays", "الراديو": "Radio", "الأضواء": "Lights", "التسخين": "Heating", "إلى الأجهزة": "To the equipment" },
  facts: [],
  rect: (W, H) => split(W, H, W / H > 1.35 ? 0.58 : 0.55)[0],
  view: (p, C) => ({ anim: { propeller: -(0.5 * seg(p, 0.05, 0.18) * 3 + 60 * Math.max(0, p - 0.17)) }, only: ["cowling_baffling", "crankcase", "cylinder_assembly", "rocker_box_cover", "propeller", "spinner", "firewall", "battery", "alternator_belt", "starter_motor", "power_distribution_jbox", "g1000_displays_gi275", "engine_mount", "windshield"], ghost: ["cowling_baffling", "windshield", "crankcase", "cylinder_assembly", "rocker_box_cover", "firewall", "engine_mount", "spinner"],
    glow: { battery: C.hyd, alternator_belt: alt(p) > 0.5 ? C.accent : C.struct, starter_motor: start(p) > 0.5 ? C.accent : C.struct, power_distribution_jbox: C.struct }, cam: { fit: ["battery", "alternator_belt", "starter_motor", "power_distribution_jbox", "g1000_displays_gi275", "spinner"], dir: [0.12, 0.42, 1], k: 0.88, fov: 26 } }),
  over(g, W, H, p, C, env) {
    const wide = W / H > 1.35, [A, B] = split(W, H, wide ? 0.58 : 0.55), z = z1(W, H), T = tags(g, W, H, C, env), a = alt(p), s = start(p), sh = shed(p), full = seg(p, 0.42, 0.56), k = p * 700 * z, dead = seg(p, 0.6, 0.64), on = seg(p, 0.24, 0.28);
    const Q = (id) => env.at(id), b = Q("battery"), al = Q("alternator_belt"), st = Q("starter_motor"), jb = Q("power_distribution_jbox"), pn = Q("g1000_displays_gi275"), low = Math.max(jb[1], st[1]) + 26 * z;
    // the wires: battery - distribution box, box - starter, box - alternator, box - panel
    const wire = (pts, c, amt, back) => { line(g, pts, alpha(C.muted, 0.4), 4 * z); if (amt > 0.03) { g.save(); g.globalAlpha = Math.min(1, 0.35 + amt); pipe(g, pts, C, c, 1, k, { w: 4.5 * z, gap: 16 * z, back, bare: true, r: 2.4 * z }); g.restore(); } };
    wire([b, [b[0], jb[1]], jb], a > 0.5 ? C.hyd : C.accent, a > 0.5 ? 0.9 - 0.84 * full : Math.max(s, 0.3 * (1 - on), dead * (1 - 0.6 * sh)), a > 0.5); wire([[jb[0], jb[1] + 4], [jb[0], low], [st[0], low], st], C.accent, s); wire([[al[0] + 9 * z, al[1]], [al[0] + 9 * z, low + 12 * z], [jb[0] - 8 * z, low + 12 * z], [jb[0] - 8 * z, jb[1] + 4]], C.accent, a); wire([[jb[0] - 5 * z, jb[1]], [pn[0], jb[1]], pn], C.accent, Math.max(0.3, on) * (1 - 0.55 * sh));
    if (dead > 0.5) cross(g, al[0], al[1], 11 * z, C); T.keep([b[0] - 14 * z, b[1] - 12 * z, 28 * z, 24 * z]);
    // how full the battery is
    const lv = 0.8 - 0.35 * seg(p, 0.03, 0.18) + 0.55 * seg(p, 0.22, 0.54) - 0.42 * seg(p, 0.6, 0.79) - 0.08 * seg(p, 0.81, 1), lb = [b[0] - 38 * z, b[1] - 17 * z, 11 * z, 34 * z]; bar(g, ...lb, lv, C, { up: true, c: lv < 0.62 && dead > 0.5 ? C.caution : C.hyd }); T.keep(lb);
    T("البطارية", b[0], b[1] - 12 * z, { at: "t", d: 6, c: C.hyd }); if (s > 0.4) T("بادئ التشغيل", ...st, { at: "tr", d: 20 * z, c: C.accent }); if (p > 0.22) T("المولد المتناوب", al[0], al[1] - 14 * z, { at: "tl", d: 14 * z, c: dead > 0.5 ? C.power : C.accent }); if (on > 0.5 && p < 0.6) T("إلى الأجهزة", ...pn, { at: "tb", d: 24 * z, c: C.muted });
    // the battery ammeter: zero in the middle; it means nothing until the engine runs
    line(g, wide ? [[B[0], 10], [B[0], H - 10]] : [[10, B[1]], [W - 10, B[1]]], C.line, 1); const r = wide ? Math.min(B[2] * 0.3, H * 0.2) : Math.min(B[2] * 0.2, B[3] * 0.36), dx = wide ? B[0] + B[2] / 2 : B[2] * 0.25, dy = wide ? H * 0.27 : B[1] + B[3] * 0.44, v = 0.5 + 0.36 * a * (1 - 0.9 * full) - dead * (0.34 - 0.2 * sh), live = p > 0.2, sg = v > 0.56 ? 1 : v < 0.47 ? -1 : 0;
    g.save(); if (!live) g.globalAlpha = 0.4; dial(g, dx, dy, r, live ? v : null, C, { arcs: [[0, 0.48, C.caution], [0.52, 1, C.hyd]], ticks: 8, c: sg < 0 ? C.caution : C.hyd }); label(g, "0", dx, dy - r * 0.6, { s: 13 * z, w: 700, mono: true, c: C.ink }); label(g, "−", dx - r * 0.45, dy + r * 0.45, { s: 18 * z, w: 700, c: C.caution }); label(g, "+", dx + r * 0.45, dy + r * 0.45, { s: 18 * z, w: 700, c: C.hyd }); g.restore();
    T.keep([dx - r, dy - r, 2 * r, 2 * r]); T("تيار البطارية", dx, dy + r, { at: "b", d: 3, c: live ? C.ink : C.muted }); if (live && sg && p > 0.24) { const u = [dx + r * 0.86, dy - r * 0.94]; T(sg > 0 ? "شحن" : "تفريغ", ...u, { at: "rt", d: 1, c: sg > 0 ? C.hyd : C.caution }); }
    // what takes the current
    const N = ["الشاشات", "الراديو", "الأضواء", "التسخين"], x0 = wide ? B[0] + B[2] * 0.12 : B[2] * 0.52, y0 = wide ? H * 0.7 : B[1] + B[3] * 0.3, dh = wide ? H * 0.32 / 2 : B[3] * 0.6 / 2, dw = (wide ? B[2] * 0.82 : B[2] * 0.46) / 2;
    N.forEach((n, i) => { const x = x0 + (i % 2) * dw + 8 * z, y = y0 + ((i / 2) | 0) * dh, w = i > 1 ? on * (1 - sh) : i ? on : 1; rocker(g, x, y, 24 * z, w, C, C.accent); label(g, env.t(n), x + 13 * z, y, { s: T.fs, a: "left", w: 600, c: w > 0.5 ? C.ink : C.muted, mw: dw - 26 * z }); });
    if (dead > 0.7) label(g, "LOW VOLTS", wide ? B[0] + B[2] / 2 : B[2] * 0.73, wide ? H * 0.6 : B[1] + 18 * z, { s: 13 * z, w: 700, mono: true, c: C.power, bg: alpha(C.power, 0.16) });
  },
};
