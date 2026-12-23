// E051: the flaps come down on the aircraft, setting by setting, with the wing's section beside it: the slot opens and air passes through.
import { cl, seg, D2R, alpha, mix, label, line, arrow, path, curve } from "../kit.js";
// deflection as a share of the full travel: up, then three stops with a hold on each (the stops are the handbook's settings, thirds of the travel)
const share = (p) => (seg(p, 0.1, 0.24) + seg(p, 0.42, 0.56) + seg(p, 0.72, 0.86)) / 3;
const UP = [[0, 0.02], [0.03, 0.07], [0.1, 0.108], [0.2, 0.128], [0.32, 0.132], [0.45, 0.122], [0.6, 0.098], [0.72, 0.074]], LO = [[0.68, -0.012], [0.5, -0.028], [0.3, -0.038], [0.12, -0.036], [0.03, -0.02]];
const FL = [[0, 0.004], [0.012, 0.03], [0.05, 0.05], [0.1, 0.048], [0.29, 0.002], [0.1, -0.012], [0.02, -0.014]];
const smooth = (g, pts) => { g.beginPath(); const n = pts.length; g.moveTo((pts[0][0] + pts[n - 1][0]) / 2, (pts[0][1] + pts[n - 1][1]) / 2); for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } g.closePath(); };
export default {
  id: "flaps_extend", kind: "model", dur: 16, three: "aircraft",
  labels: { "الجناح": "Wing", "القلابة": "Flap", "الشق": "Slot", "القلابات مرفوعة": "Flaps up" },
  facts: ["flaps.setting_10", "flaps.setting_20", "flaps.setting_30"],
  rect: (W, H) => (W / H > 1.35 ? [0, 0, W * 0.56, H] : [0, 0, W, H * 0.5]),
  view: (p, C) => ({ anim: { wing_flaps: share(p) }, ghost: "rest", glow: { wing_flaps: C.accent }, cam: { fit: ["wing_flaps"], dir: [-1, 0.2, 0.42], k: 1.02, fov: 26 } }),
  over(g, W, H, p, C, env) {
    const wide = W / H > 1.35, B = wide ? [W * 0.56, 0, W * 0.44, H] : [0, H * 0.5, W, H * 0.5], s = share(p), n = Math.round(s * 3 * 100) / 100;
    line(g, wide ? [[B[0], 12], [B[0], H - 12]] : [[12, B[1]], [W - 12, B[1]]], C.line, 1);
    // the section: x to the right is aft (the nose of the wing on the left)
    const k = Math.min((B[2] - 28) / 1.12, (B[3] - 74) / 0.42), ox = B[0] + (B[2] - 1.06 * k) / 2, oy = B[1] + B[3] * 0.5, P = (x, y) => [ox + x * k, oy - y * k];
    const a = s * 30 * D2R, px = 0.7 + 0.055 * s, py = 0.012 - 0.03 * s, fl = (x, y) => P(px + x * Math.cos(a) + y * Math.sin(a), py - x * Math.sin(a) + y * Math.cos(a));
    // air: over the top, under the wing, and through the slot once it is open
    const air = (pts, on, c, w) => { if (on <= 0.02) return; pts = curve(pts); const q = path(pts), N = 5; line(g, pts, alpha(c, 0.28 * on), w); for (let i = 0; i < N; i++) { const u = (i / N + p * 6) % 1, m = q.at(u), z = Math.sin(u * Math.PI) * on; if (z < 0.05) continue; g.globalAlpha = z; arrow(g, m.x - Math.cos(m.a) * 9, m.y - Math.sin(m.a) * 9, m.x + Math.cos(m.a) * 5, m.y + Math.sin(m.a) * 5, c, 2, 7); g.globalAlpha = 1; } };
    const dn = Math.sin(a) * 0.3, top = [[-0.06, 0.05], [0.04, 0.14], [0.2, 0.185], [0.4, 0.18], [0.62, 0.145], [0.8, 0.09 - dn * 0.35], [0.94, 0.03 - dn * 0.85], [1.04, -0.02 - dn * 1.25]], bot = [[-0.06, -0.05], [0.1, -0.085], [0.35, -0.085], [0.6, -0.065], [0.8, -0.075 - dn * 0.6], [1.0, -0.08 - dn * 1.35]];
    air(top.map((q) => P(...q)), 1, C.ctrl, 1.5); air(bot.map((q) => P(...q)), 1, C.ctrl, 1.5);
    const slot = [P(0.56, -0.055), P(0.66, -0.035), P(px - 0.012, 0.015), fl(0.02, 0.062), fl(0.1, 0.075), fl(0.2, 0.05), fl(0.32, 0.03)]; air(slot, cl(s * 2.2, 0, 1), C.accent, 2.5);
    g.lineJoin = "round"; g.lineWidth = 1.6; smooth(g, [...UP, ...LO].map((q) => P(...q))); g.fillStyle = mix(C.panel, C.struct, 0.5); g.fill(); g.strokeStyle = C.ink; g.stroke();
    smooth(g, FL.map((q) => fl(...q))); g.fillStyle = mix(C.panel, C.accent, 0.55); g.fill(); g.strokeStyle = C.accent; g.stroke();
    const w = P(0.34, 0.045); label(g, env.t("الجناح"), w[0], w[1], { s: 13, c: C.ink, w: 600 });
    const f = fl(0.2, -0.05), fy = Math.min(B[1] + B[3] - 34, f[1] + 20); label(g, env.t("القلابة"), Math.min(f[0], B[0] + B[2] - 32), fy, { s: 13, c: C.accent, w: 600, bg: alpha(C.bg, 0.8) });
    if (s > 0.2) { const q = P(0.6, -0.15 - 0.02 * s), r = P(0.7, 0.0); g.globalAlpha = cl((s - 0.2) * 6, 0, 1); line(g, [[q[0], q[1] - 9], [r[0] - 2, r[1] + 6]], C.ink, 1.2); label(g, env.t("الشق"), q[0] - 6, q[1], { s: 13, c: C.ink, w: 600, bg: alpha(C.bg, 0.8) }); g.globalAlpha = 1; }
    // the setting reached (none is written while the flaps travel between two stops)
    const at = Math.abs(n - Math.round(n)) < 0.02 ? Math.round(n) : -1, txt = at === 0 ? env.t("القلابات مرفوعة") : at > 0 ? env.fact("flaps.setting_" + at * 10) : ""; if (txt) label(g, txt, B[0] + B[2] / 2, B[1] + 22, { s: 16, w: 700, c: at ? C.accent : C.muted });
  },
};
