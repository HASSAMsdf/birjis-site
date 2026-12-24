// E141: one cylinder through its four strokes. Beside it the crankshaft gear and the camshaft gear, twice as big, so it makes one turn while the crank makes two; the strip below is the whole cycle, half a turn of the crank to each stroke.
// Valves are drawn opening and closing inside their own stroke (the real timing is E145). In the power stroke the gas pushes; in the other three the turning crank moves the piston.
import { cl, seg, lerp, alpha, mix, z1, tags, cylinder, cog, poly, disc, box, line, arrow, label, PI2, D2R } from "../draw.js";
const S = [0, 0.2, 0.4, 0.6, 0.8], q = (a) => a * a * (3 - 2 * a);
const ang = (p) => (p >= 0.8 ? 720 + 1185 * cl((p - 0.8) / 0.2, 0, 1) : 180 * (Math.floor(p / 0.2 + 1e-9) + q(cl(((p % 0.2) - 0.012) / 0.182, 0, 1))));
export default {
  id: "two_turns", kind: "diagram", dur: 24,
  labels: { "السحب": "Intake", "الانضغاط": "Compression", "القدرة": "Power", "العادم": "Exhaust", "عمود المرفق": "Crankshaft", "عمود الكامات": "Camshaft", "الدوران يحرك المكبس": "Rotation moves the piston", "الغاز يدفع المكبس": "Gas pushes the piston", "الهواء والوقود": "Air and fuel", "الغاز المحترق": "Burned gas" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), A = ang(p), a = ((A % 720) + 720) % 720, n = Math.min(3, Math.floor(a / 180 + (p < 0.8 && p % 0.2 > 0.19 ? -0.01 : 0))), u = cl((a - n * 180) / 180, 0, 1), inl = n === 0 ? cl(Math.sin(u * Math.PI) * 1.7, 0, 1) : 0, exh = n === 3 ? cl(Math.sin(u * Math.PI) * 1.7, 0, 1) : 0, fire = n === 2 ? 1 - u * 0.75 : n === 1 && u > 0.93 ? 0.4 : 0, fast = p >= 0.8;
    const sh = 34 * z, sy = H - sh - 10 * z, s = Math.min((sy - 36 * z) / 2.98, W * 0.24), x = W * 0.33, y = sy - 14 * z - s * 0.52, burnt = mix(C.bg, C.struct, 0.75), gas = n === 0 ? mix(C.bg, C.ctrl, 0.55) : n === 1 ? mix(C.bg, C.ctrl, 0.55 + 0.45 * u) : n === 2 ? mix(burnt, C.accent, 1 - u) : burnt;
    // pipes at the head, then the cylinder
    const top = y - s * 1.98; for (const k of [-1, 1]) { const X = x + k * s * 0.23; line(g, [[X, top - s * 0.04], [X + k * s * 0.1, top - s * 0.2], [X + k * s * 0.62, top - s * 0.24]], mix(C.panel, C.struct, 0.35), s * 0.2, { cap: "butt" }); }
    const c = cylinder(g, x, y, s, A % 360, C, { inl, exh, fire, fill: gas });
    const dots = (k, on, col, out) => { if (on < 0.05) return; for (let i = 0; i < 9; i++) { let v = ((i / 9 + p * 46) % 1); if (out) v = 1 - v; const w = v * 1.25, X = w < 0.75 ? x + k * s * lerp(0.95, 0.3, w / 0.75) : x + k * s * 0.23 * lerp(1.2, 0.7 + 0.5 * Math.sin(i * 2.4), (w - 0.75) / 0.5), Y = w < 0.75 ? top - s * 0.24 : lerp(top - s * 0.2, Math.min(c.py - s * 0.3, top + s * 0.55), (w - 0.75) / 0.5); if (Y < c.py - s * 0.26) disc(g, X, Y, 3 * z, col); } };
    dots(-1, inl, C.ctrl, false); dots(1, exh, mix(C.struct, C.ink, 0.35), true);
    if (n === 1 && u > 0.93 || n === 2 && u < 0.3) for (let i = 0; i < 6; i++) { const b = i * Math.PI / 3 + 0.3; line(g, [[x + Math.cos(b) * s * 0.09, top + s * 0.08 + Math.sin(b) * s * 0.06], [x + Math.cos(b) * s * 0.2, top + s * 0.1 + Math.abs(Math.sin(b)) * s * 0.12]], C.accent, 2.4 * z); }
    // what does the pushing
    if (n === 2) { for (const k of [-1, 1]) arrow(g, x + k * s * 0.24, c.py - s * 0.62 < top + 4 ? top + 6 : c.py - s * 0.62, x + k * s * 0.24, c.py - s * 0.27, C.accent, 4 * z, 11 * z); }
    else { const r = s * 0.58, a0 = (A % 360 - 90 + 14) * D2R, a1 = a0 + 0.95; g.beginPath(); g.arc(x, y, r, a0, a1); g.strokeStyle = C.hyd; g.lineWidth = 4 * z; g.stroke(); const e = [x + Math.cos(a1) * r, y + Math.sin(a1) * r]; arrow(g, e[0], e[1], e[0] - Math.sin(a1) * 13 * z, e[1] + Math.cos(a1) * 13 * z, C.hyd, 3 * z, 12 * z); }
    T.keep([x - s * 0.6, top - s * 0.3, s * 1.2, s * 2.9]);
    // the two gears; the pie behind each hand shows how far it has turned since the cycle began (meshed gears turn opposite ways)
    const gx = W * 0.78, r1 = Math.min(W * 0.075, sy * 0.105), r2 = r1 * 2, g1 = sy - 30 * z - r1, g2 = g1 - r1 * 0.95 - r2 * 0.95, pie = (X, Y, r, d, col, k = 1) => { disc(g, X, Y, r, mix(C.bg, C.panel, 0.8)); g.beginPath(); g.moveTo(X, Y); g.arc(X, Y, r, -Math.PI / 2, -Math.PI / 2 + k * cl(d, 0.001, 0.999) * PI2, k < 0); g.closePath(); g.fillStyle = alpha(col, 0.75); g.fill(); };
    const tooth = Math.PI / 20; cog(g, gx, g2, r2, -A / 2 * D2R - Math.PI / 2 + tooth, 20, C, mix(C.panel, C.ctrl, 0.6)); cog(g, gx, g1, r1, A * D2R - Math.PI / 2, 10, C, mix(C.panel, C.hyd, 0.6));
    pie(gx, g2, r2 * 0.58, a / 720, C.ctrl, -1); pie(gx, g1, r1 * 0.58, (a % 360) / 360, C.hyd); { const b = -A / 2 * D2R - Math.PI / 2; line(g, [[gx, g2], [gx + Math.cos(b) * r2 * 0.74, g2 + Math.sin(b) * r2 * 0.74]], C.ink, 3 * z); const d = A * D2R - Math.PI / 2; line(g, [[gx, g1], [gx + Math.cos(d) * r1 * 0.74, g1 + Math.sin(d) * r1 * 0.74]], C.ink, 3 * z); }
    for (const i of [0, 1]) disc(g, gx + r1 + (13 + i * 14) * z, g1, 4.6 * z, a >= 360 * i + 1 ? C.hyd : null, C.hyd, 1.6); T.keep([gx - r2, g2 - r2, 2 * r2, g1 + r1 - g2 + r2]);
    T("عمود الكامات", gx, g2 - r2, { at: "t", d: 4, c: C.ctrl }); T("عمود المرفق", gx, g1 + r1, { at: "b", d: 4, c: C.hyd });
    // the strip of the cycle
    const x0 = 10 * z, w = (W - 20 * z) / 4, N = ["السحب", "الانضغاط", "القدرة", "العادم"]; N.forEach((t, i) => { const on = i === n; box(g, x0 + i * w + 1.5, sy, w - 3, sh, 5, on ? (i === 2 ? C.accent : mix(C.panel, C.hyd, 0.55)) : mix(C.bg, C.panel, 0.8), on ? C.ink : C.muted, on ? 1.8 : 1.1); label(g, env.t(t), x0 + (i + 0.5) * w, sy + sh / 2, { s: 14 * z, w: on ? 700 : 500, c: on ? (i === 2 ? C.bg : C.ink) : C.muted, mw: w - 10 }); });
    const cx = x0 + a / 720 * 4 * w; poly(g, [[cx, sy - 1], [cx - 7 * z, sy - 11 * z], [cx + 7 * z, sy - 11 * z]], C.ink);
    const y0 = top - s * 0.36; if (!fast && n === 0) T("الهواء والوقود", x - s * 0.5, y0, { at: "t", d: 0, c: C.ctrl }); if (!fast && n === 3) T("الغاز المحترق", x + s * 0.5, y0, { at: "t", d: 0, c: C.ink });
    if (n === 2 || !fast) T(n === 2 ? "الغاز يدفع المكبس" : "الدوران يحرك المكبس", gx, 20 * z, { at: "c", c: n === 2 ? C.accent : C.hyd, mw: W * 0.42 });
  },
};
