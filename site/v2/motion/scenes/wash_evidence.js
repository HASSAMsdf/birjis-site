// E011: the belly before the wash. The oil trace from the engine is photographed, the cowling comes off and the tailcone is opened, then the wash takes the dirt away: the trace is gone, a crack at a rivet appears,
// and the inspection goes from front to back. Above the 3D aircraft from below, under it the framed piece of belly skin drawn large (nose to the left in both).
import { seg, lerp, alpha, mix, split, z1, tags, line, disc, box, curve, lens, fade } from "../draw.js";
const CAM = { fit: ["spinner", "rudder"], dir: [0.1, -0.8, -1], k: 1.06, fov: 28 }, ENG = ["crankcase", "cylinder_assembly", "rocker_box_cover", "oil_sump_screen", "accessory_housing", "engine_mount", "firewall", "exhaust_riser", "muffler_heat_shroud"], TAIL = ["tailcone_bulkhead", "stringer", "control_cable"];
// a point of the aircraft [forward, up, right] in metres on the 3D picture: the app's own camera (186r) once more, for the box c, s of the fitted parts
const eye = (c, s, { dir: d, k, fov }, b) => { const h = Math.tan(fov * Math.PI / 360), A = b[2] / b[3], m = Math.hypot(...d), n = d.map((v) => v / m), q = Math.hypot(n[0], n[2]), r = Math.max(s[1] / 2 / h, Math.max(s[0], s[2]) / 2 / h / A, Math.hypot(...s) * 0.42 / h / Math.max(1, A)) * k + Math.min(s[0], s[2]) / 2;
  return (f, u, t) => { const w = [f - c[0], u - c[1], t - c[2]], z = (r - w[0] * n[0] - w[1] * n[1] - w[2] * n[2]) * h; return [b[0] + b[2] * (0.5 + (w[0] * n[2] - w[2] * n[0]) / q / z / A / 2), b[1] + b[3] * (0.5 - (w[1] * q - (w[0] * n[0] + w[2] * n[2]) * n[1] / q) / z / 2)]; }; };
export default {
  id: "wash_evidence", kind: "model", dur: 22, three: "aircraft",
  labels: { "أثر الزيت": "Oil trace", "صورة الأثر": "Photo of the trace", "غطاء المحرك": "Cowling", "شق عند برشامة": "Crack at a rivet", "الجدار الناري": "Firewall", "الحواجز والمقويات": "Bulkheads and stringers", "قشرة البطن": "Belly skin" },
  facts: [],
  rect: (W, H) => split(W, H, 0.5)[0],
  view: (p, C) => { const o = seg(p, 0.34, 0.45), t = p > 0.44; return { move: { cowling_baffling: [0.3 * o, -0.95 * o, 0.7 * o] }, solid: o > 0 ? [...ENG, ...(t ? TAIL : [])] : [], ghost: t ? ["fuselage"] : [], glow: p > 0.86 ? { tailcone_bulkhead: C.accent, stringer: C.accent } : p > 0.71 && p < 0.8 ? { firewall: C.accent } : {}, cam: CAM }; },
  over(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.5), z = z1(W, H), T = tags(g, W, H, C, env), P = eye([0.068, 1.53, 0], [8.284, 1.53, 0.26], CAM, A), wide = B[0] > 0, w = seg(p, 0.54, 0.67), oil = mix(C.bg, C.accent, 0.62);
    // the trace on the belly, washed away from the front to the back, and the framed piece of skin
    const tr = []; for (let i = 0; i <= 10; i++) { const u = i / 10; if (u >= w) tr.push(P(lerp(2.95, 0.1, u), 0.5, 0)); } tr.forEach((q, i) => i && line(g, [tr[i - 1], q], oil, lerp(5, 2, i / tr.length) * z));
    const fr = [P(1.5, 0.49, -0.3), P(0.4, 0.49, -0.3), P(0.4, 0.49, 0.3), P(1.5, 0.49, 0.3)]; line(g, fr, C.ink, 1.6, { close: true });
    const sb = wide || B[2] > B[3] * 1.5, b = wide ? [B[0] + 14, 16, B[2] - 28, H * 0.5] : [12, B[1] + 8, B[2] * 0.62, B[3] - 34], c = wide ? [b[0] + b[2] * 0.25, H * 0.5 + 48, b[2] * 0.5, H * 0.5 - 80] : [b[0] + b[2] + 14, B[1] + 24, B[2] - b[2] - 38, B[3] * 0.46];
    const X = (u) => b[0] + b[2] * u, Y = (v) => b[1] + b[3] * v, R = Math.max(2.2, 2.6 * z);
    line(g, [fr[wide ? 1 : 0], [X(wide ? 0 : 0.1), Y(wide ? 0.1 : 0)]], alpha(C.ink, 0.35), 1); line(g, [fr[wide ? 2 : 1], [X(wide ? 0 : 0.9), Y(wide ? 0.9 : 0)]], alpha(C.ink, 0.35), 1);
    // the skin: two sheets with their rivets, dirt and oil where the wash (0..1) has not come yet
    const skin = (wash) => { g.save(); g.beginPath(); g.rect(...b); g.clip(); g.fillStyle = mix(C.panel, C.struct, 0.62); g.fillRect(...b); g.fillStyle = mix(C.panel, C.struct, 0.75); g.fillRect(X(0.66), b[1], b[2], b[3]); line(g, [[X(0.66), b[1]], [X(0.66), Y(1)]], C.bg, 1.4);
      for (let i = 0; i < 9; i++) { for (const u of [0.61, 0.71]) disc(g, X(u), Y((i + 0.5) / 9), R, C.struct, C.bg, 1); for (const v of [0.1, 0.9]) disc(g, X((i + 0.4) / 15), Y(v), R, C.struct, C.bg, 1); }
      const k = [X(0.61), Y(3.5 / 9)]; line(g, [k, [k[0] - 6 * z, k[1] + 4 * z], [k[0] - 10 * z, k[1] + 1 * z], [k[0] - 17 * z, k[1] + 6 * z], [k[0] - 21 * z, k[1] + 5 * z]], C.power, 1.8);
      g.beginPath(); g.rect(X(wash), b[1], b[2], b[3]); g.clip(); g.fillStyle = alpha(mix(C.bg, C.accent, 0.3), 0.74); g.fillRect(...b); for (let i = 0; i < 46; i++) disc(g, X((i * 0.377) % 1), Y((i * 0.619) % 1), (3 + (i * 7) % 9) * z, alpha(mix(C.bg, C.accent, i % 2 ? 0.16 : 0.24), 0.45));
      const s = [[0, 0.5], [0.3, 0.44], [0.6, 0.47], [0.92, 0.55]], e = [[0.92, 0.57], [0.6, 0.62], [0.3, 0.68], [0, 0.74]]; g.beginPath(); [...curve(s), ...curve(e)].forEach((q, i) => (i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1])))); g.closePath(); g.fillStyle = oil; g.fill(); line(g, curve(s).map((q) => [X(q[0]), Y(q[1] + 0.04)]), alpha(C.ink, 0.35), 1.5 * z); g.restore(); };
    skin(w); box(g, ...b, 2, null, C.muted, 1.4);
    if (w > 0 && w < 1) for (let i = 0; i < 14; i++) { const v = (i * 0.29 + p * 9) % 1; disc(g, X(w) + (((i * 0.53) % 1) - 0.5) * 22 * z, Y(v), (1.6 + i % 3) * z, alpha(C.ctrl, 0.9)); }
    // the photo: the finder closes on the trace, a flash, then the picture stays when the trace is gone
    const f = seg(p, 0.16, 0.22) * (1 - seg(p, 0.27, 0.3)); if (f > 0) fade(g, f, () => { const m = 6 * z, a = 14 * z; for (const [x, y, i, j] of [[X(0) + m, Y(0) + m, 1, 1], [X(1) - m, Y(0) + m, -1, 1], [X(0) + m, Y(1) - m, 1, -1], [X(1) - m, Y(1) - m, -1, -1]]) line(g, [[x + a * i, y], [x, y], [x, y + a * j]], C.ink, 3); });
    const fl = seg(p, 0.21, 0.225) * (1 - seg(p, 0.225, 0.25)); if (fl > 0) { g.fillStyle = alpha(C.ink, 0.75 * fl); g.fillRect(...b); }
    const cx = c[0] + c[2] / 2, cy = c[1] + c[3] / 2, u = Math.min(c[2], c[3]) * 0.2; box(g, c[0] - 5, c[1] - 5, c[2] + 10, c[3] + 10, 3, null, C.line, 1.5); box(g, cx - u, cy - u * 0.65, u * 2, u * 1.4, 4, null, C.muted, 2); disc(g, cx, cy, u * 0.42, null, C.muted, 2);
    fade(g, seg(p, 0.235, 0.28), () => { box(g, c[0] - 5, c[1] - 5, c[2] + 10, c[3] + 10, 2, C.ink); g.save(); g.beginPath(); g.rect(...c); g.clip(); g.translate(c[0], c[1]); g.scale(c[2] / b[2], c[3] / b[3]); g.translate(-b[0], -b[1]); skin(0); g.restore(); });
    // the lens goes over the clean skin from the front to the back and stops at the crack
    const n = seg(p, 0.72, 0.88), lx = lerp(X(0.1), X(0.575), n), ly = Y(3.7 / 9), lr = Math.min(32 * z, b[3] * 0.27); if (p > 0.7) lens(g, lx, ly, lr, C, () => { g.translate(lx, ly); g.scale(2.1, 2.1); g.translate(-lx, -ly); skin(1); });
    if (p > 0.235) { T.keep([c[0] - 5, c[1] - 5, c[2] + 10, c[3] + 10]); T("صورة الأثر", c[0] + c[2] / 2, c[1] + c[3] + 5, { at: "b", d: 3, mw: c[2] + 20 }); } if (n > 0.95) { T.keep([lx - lr, ly - lr, 2 * lr, 2 * lr]); T("شق عند برشامة", lx, ly + lr, { at: "b", d: 8, c: C.power, mw: b[2] * 0.9 }); }
    T.keep(b); if (p < 0.33) { const q = P(1.7, 0.5, 0); T("أثر الزيت", q[0], q[1], { at: "bT", d: 14, c: C.accent, lead: true }); }
    if (p > 0.38 && p < 0.7) { const q = env.at("cowling_baffling"); q && T("غطاء المحرك", q[0], q[1], { at: "rb", d: 24 * z, c: C.accent }); } if (p > 0.71 && p < 0.8) { const q = env.at("firewall"); q && T("الجدار الناري", q[0], q[1], { at: "b", d: 26 * z, c: C.accent, lead: true }); }
    if (p > 0.86) { const q = env.at("tailcone_bulkhead"); q && T("الحواجز والمقويات", q[0], q[1], { at: "tb", d: 22 * z, c: C.accent }); }
    T("قشرة البطن", X(0.5), Y(1), { at: "b", d: 3, c: C.muted, w: 500 });
  },
};
