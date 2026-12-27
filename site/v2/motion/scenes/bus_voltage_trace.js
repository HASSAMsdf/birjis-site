// E226: a recorder draws the bus voltage and, under it, the field current. Above them the regulator is a balance: the reference against the bus; its tilt moves the field. A light goes on, the engine slows down until the field is at its ceiling, speeds up again, then the balance breaks and the voltage runs away until the protection cuts the field.
import { seg, lerp, cl, alpha, mix, z1, tags, line, box, disc, poly, dial, lamp, annun, cross, at, plot, axes, D2R } from "../draw.js";
const V = (t) => 28 - 2 * (seg(t, 0.12, 0.14) - seg(t, 0.17, 0.24)) - 4.6 * (seg(t, 0.36, 0.52) - seg(t, 0.64, 0.68)) + 0.5 * (seg(t, 0.67, 0.68) - seg(t, 0.69, 0.71)) + 4.2 * (seg(t, 0.76, 0.85) - seg(t, 0.86, 0.9)) - 3.9 * seg(t, 0.86, 0.9) - 0.4 * seg(t, 0.9, 1);
const F = (t) => (0.3 + 0.18 * seg(t, 0.14, 0.23) + 0.52 * (seg(t, 0.34, 0.45) - seg(t, 0.67, 0.71)) + 0.52 * seg(t, 0.745, 0.78)) * (1 - seg(t, 0.855, 0.865));
const TRIP = 31.75;   // elec.overvolt_trip: the line stands at its true place on the scale
const RPM = (t) => 0.72 - 0.52 * (seg(t, 0.33, 0.5) - seg(t, 0.63, 0.68));
export default {
  id: "bus_voltage_trace", kind: "diagram", dur: 24,
  labels: { "المرجع": "Reference", "القضيب": "Bus", "جهد القضيب": "Bus voltage", "تيار المجال": "Field current", "حد الفصل": "Trip", "الدورات": "RPM", "السقف": "Ceiling" },
  facts: ["elec.system", "elec.low_volts"],
  draw(g, W, H, p, C, env) {
    const T = tags(g, W, H, C, env), z = z1(W, H), t = p, v = V(t), f = F(t), bust = seg(t, 0.735, 0.75), cut = seg(t, 0.86, 0.87);
    const x0 = 16 * z, x1 = W - Math.max(74 * z, 70), top = H * 0.34, vh = H * 0.36, fy = H * 0.78, fh = H * 0.16, y = (q) => (34.5 - q) / 12.5;
    // the balance: the reference weight on the left, the bus on the right
    const bx = W * 0.32, by = H * 0.14, L = Math.min(W * 0.17, H * 0.26), a = bust > 0 ? -24 * bust : cl((v - 28) * 5, -10, 10), pan = (s) => [bx + s * L * Math.cos(a * D2R), by + s * L * Math.sin(a * D2R)];
    poly(g, [[bx, by + 2], [bx - 12 * z, H * 0.265], [bx + 12 * z, H * 0.265]], mix(C.panel, C.struct, 0.6), C.muted); const [r, b] = [pan(-1), pan(1)], bc = v > 30 || v < 24.5 ? C.power : C.hyd;
    if (bust > 0.5) { line(g, [r, [bx - 5 * z, by - 3 * z]], C.struct, 5 * z); line(g, [[bx + 6 * z, by + 6 * z], [bx + L * 0.8, by + L * 0.42]], C.struct, 5 * z); } else line(g, [r, b], C.struct, 5 * z); disc(g, bx, by, 4.5 * z, C.ink);
    const ph = H * 0.075; for (const [q, c, o] of [[r, C.ink, 0], [bust > 0.5 ? [bx + L * 0.8, by + L * 0.42] : b, bc, 1]]) { for (const s of [-1, 1]) line(g, [q, [q[0] + s * 15 * z, q[1] + ph]], C.muted, 1.2); line(g, [[q[0] - 18 * z, q[1] + ph], [q[0] + 18 * z, q[1] + ph]], C.struct, 3.5 * z); const h = 16 * z; box(g, q[0] - 9 * z, q[1] + ph - h - 1, 18 * z, h, 3, o ? mix(C.panel, c, 0.75) : mix(C.panel, C.ink, 0.75), C.ink, 1.1); }
    T("المرجع", bx - L, Math.min(by, r[1]) - 4 * z, { at: "t", d: 2 }); T("القضيب", bx + L, Math.min(by, bust > 0.5 ? by : b[1]) - 4 * z, { at: "t", d: 2, c: bc }); if (bust > 0.5) cross(g, bx, H * 0.215, 9 * z, C);
    // what changed: the light and the engine speed
    const R = Math.min(W * 0.075, H * 0.085), lx = W * 0.66, dx = W * 0.85; lamp(g, lx, by, R * 0.72, C.accent, seg(t, 0.115, 0.13) * cl((v - 20) / 8, 0.4, 1), C); for (const s of [-1, 1]) line(g, [[lx - R * 0.4, by - s * R * 0.4], [lx + R * 0.4, by + s * R * 0.4]], C.ink, 1.3); dial(g, dx, by, R, RPM(t), C, { ticks: 6 }); T("الدورات", dx, by + R, { at: "b", d: 5, c: C.muted });
    // the two traces, drawn as time goes
    const A = { X: (u) => lerp(x0, x1, u), Y: (u) => top + u * vh }, S = (q) => top + y(q) * vh; box(g, x0, top, x1 - x0, vh, 4, mix(C.bg, C.panel, 0.55), C.line, 1.2); box(g, x0, fy, x1 - x0, fh, 4, mix(C.bg, C.panel, 0.55), C.line, 1.2);
    for (let i = 1; i < 12; i++) { const X = lerp(x0, x1, i / 12); line(g, [[X, top], [X, top + vh]], C.line, 1); line(g, [[X, fy], [X, fy + fh]], C.line, 1); }
    g.fillStyle = alpha(C.hyd, 0.2); g.fillRect(x0, S(28.7), x1 - x0, S(27.3) - S(28.7)); line(g, [[x0, S(24.5)], [x1, S(24.5)]], C.caution, 1.8, { dash: [6, 5] }); line(g, [[x0, S(TRIP)], [x1, S(TRIP)]], C.power, 1.8, { dash: [6, 5] });
    const N = 220, tr = [], fi = []; for (let i = 0; i <= N && i / N <= t; i++) { tr.push([A.X(i / N), S(V(i / N))]); fi.push([A.X(i / N), fy + fh - 3 - (fh - 8) * F(i / N)]); } const e = A.X(t), ev = S(v), ef = fy + fh - 3 - (fh - 8) * f; tr.push([e, ev]); fi.push([e, ef]);
    poly(g, [[x0, fy + fh - 2], ...fi, [e, fy + fh - 2]], alpha(C.ctrl, 0.3)); line(g, fi, C.ctrl, 2.6); line(g, tr, C.ink, 2.8); line(g, [[e, top], [e, fy + fh]], alpha(C.accent, 0.45), 1.3); disc(g, e, ev, 5 * z, bc, C.ink, 1.4); disc(g, e, ef, 5 * z, C.ctrl, C.ink, 1.4);
    line(g, [[x0, fy + 5], [x1, fy + 5]], C.muted, 1.3, { dash: [3, 4] });
    T.keep([x0, top, x1 - x0, vh]); T.keep([x0, fy, x1 - x0, fh]); const n = (s, Y, c, o) => T(s, x1, Y, { at: "r", d: 5, c, mw: W - x1 - 9, ...o });
    n(env.fact("elec.system"), S(28), C.hyd, { raw: true }); n(env.fact("elec.low_volts"), S(24.5), C.caution, { raw: true }); n("حد الفصل", S(TRIP), C.power); T("جهد القضيب", A.X(0.77), top, { at: "t", d: 4 }); T("تيار المجال", A.X(0.77), fy, { at: "t", d: 2, c: C.ctrl }); if (f > 0.93) n("السقف", fy + 6, C.muted);
    const low = Math.max(seg(t, 0.5, 0.51) - seg(t, 0.645, 0.65), seg(t, 0.885, 0.89)); if (v < 24.5) annun(g, "LOW VOLTS", A.X(0.27), S(30.2), "warn", low, C); if (cut > 0.5) cross(g, e, fy + fh * 0.45, 8 * z, C);
  },
};
