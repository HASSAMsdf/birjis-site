// E076: the engine-driven vane pump cut open, with its relief valve and its bypass, after figures 14-53 to 14-55 of the FAA Airframe Handbook. Inlet on the left, outlet on the right.
// Priming (rotor still, fuel from the auxiliary pump opens the bypass), normal running, the excess lifting the relief valve back to the inlet, and the auxiliary pump as the backup.
import { seg, segLin, lerp, alpha, mix, fit, z1, tags, path, line, box, disc, spring, rocker, bolt, arrow, pipe, PI2, fade } from "../draw.js";
export default {
  id: "vane_pump", kind: "flow", dur: 22,
  labels: { "مضخة المحرك": "Engine-driven pump", "المضخة الإضافية": "Auxiliary pump", "صمام التجاوز": "Bypass valve", "صمام التنفيس": "Relief valve", "الريش": "Vanes", "المدخل": "Inlet", "المخرج": "Outlet", "متوقفة": "Stopped" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, z = z1(W, H), T = tags(g, W, H, C, env), F = fit([0, 0, W, H], wide ? 134 : 100, wide ? 76 : 104, 6), ox = wide ? 78 : 50, oy = wide ? 51 : 50, { s } = F, P = (x, y) => F.P(x + ox, y + oy), Q = (a) => a.map((v) => P(...v)), c = C.fuel, k = p * 1300 * z;
    const byp = seg(p, 0.04, 0.12) - seg(p, 0.27, 0.32) + seg(p, 0.86, 0.91), run = segLin(p, 0.31, 0.83), rel = seg(p, 0.57, 0.63) - seg(p, 0.76, 0.8), on = seg(p, 0.3, 0.33) - seg(p, 0.79, 0.83), aux = seg(p, 0.02, 0.05) - seg(p, 0.27, 0.31) + seg(p, 0.85, 0.88);
    const R = 12, r = 8.6, e = 3.2, R4 = (x, y, w, h, f) => { const a = P(x, y); g.fillStyle = f; g.fillRect(a[0], a[1], w * s, h * s); };
    // the supply line through the auxiliary pump
    const ax = wide ? [-58, 1] : [-24, 38], sup = Q(wide ? [[-78, 1], [-28, 1]] : [[48, 38], [-44, 38], [-44, 1], [-28, 1]]), live = Math.max(aux, on); pipe(g, sup, C, c, live > 0.05 ? 1 : 0, k, { w: 7 * s * 0.55, gap: 20 * z, r: 2.4 * z });
    // the body and the passages in it: the upper chamber opens to the inlet, the lower one to the outlet
    const wall = mix(C.panel, C.struct, 0.5); box(g, ...P(-31, -46), 62 * s, 63 * s, 5 * s, wall, C.muted, 1.5); R4(-42, -6, 84, 14, wall);
    const inl = mix(C.bg, c, 0.3), hot = mix(C.bg, c, 0.36 + 0.3 * rel); for (const [a, b, w, h, f] of [[-42, -3.5, 32, 9, inl], [-26, -40, 8, 40, inl], [-26, -40, 40, 12, inl], [-5, -28.2, 10, 3, inl], [-12, -25.5, 38, 9.5, hot], [18, -25.5, 8, 26, hot], [10, -3.5, 32, 9, hot]]) R4(a, b, w, h, f);
    disc(g, ...P(0, 0), R * s, inl, C.ink, 1.6); R4(-13, -3, 3.4, 8, inl); R4(9.6, -3, 3.4, 8, hot);
    // rotor (its centre is above the bore's centre, so the space under it is the wide one) and the sliding vanes: the bottom moves from the inlet to the outlet
    const a0 = -run * PI2 * 4.2 + 0.5, ro = P(0, -e); for (let i = 0; i < 4; i++) { const u = [Math.cos(a0 + i * PI2 / 4), Math.sin(a0 + i * PI2 / 4)], q = -e * u[1], t = -q + Math.sqrt(q * q - e * e + R * R); line(g, Q([[u[0] * 4, u[1] * 4 - e], [u[0] * t, u[1] * t - e]]), C.accent, 1.5 * s, { cap: "butt" }); } disc(g, ...ro, r * s, mix(C.panel, C.struct, 0.85), C.ink, 1.4);
    for (let i = 0; i < 4; i++) { const u = [Math.cos(a0 + i * PI2 / 4), Math.sin(a0 + i * PI2 / 4)]; line(g, Q([[u[0] * 4, u[1] * 4 - e], [u[0] * (r + 0.4), u[1] * (r + 0.4) - e]]), C.accent, 1.5 * s, { cap: "butt" }); } disc(g, ...ro, 1.8 * s, C.ink);
    // the valve in the wall between the chambers: the relief plate held down by the strong spring, the bypass plate held up under it by the weak one
    const up = rel * 5.5, dn = byp * 4.6, plate = (x, y, w, f) => R4(x, y, w, 1.7, f), hi = (v) => (v > 0.4 ? C.accent : C.ink); spring(g, ...P(0, -45), ...P(0, -30 - up), 5, 3.6 * s, hi(rel), 2.2 * z); spring(g, ...P(0, -26 + dn - up), ...P(0, -16.4), 3, 2.4 * s, hi(byp), 1.5 * z); line(g, Q([[0, -46], [0, -50]]), C.struct, 3 * s);
    plate(-7.6, -29.9 - up, 5.2, hi(rel)); plate(2.4, -29.9 - up, 5.2, hi(rel)); plate(-4.2, -27.9 - up + dn, 8.4, hi(Math.max(byp, rel)));
    // the fuel
    const flow = (pts, a, col, w = 2.3) => { if (a < 0.03) return; const q = path(Q(pts)), n = Math.round(q.len / (15 * z)); for (let i = 0; i < n; i++) { const m = q.at((i / n + k / q.len / 1.6) % 1); disc(g, m.x, m.y, w * z, alpha(col, a)); }
      if (col === C.accent) for (const u of [0.24, 0.8]) { const m = q.at(u), d = 9 * z, X = Math.cos(m.a) * d, Y = Math.sin(m.a) * d; arrow(g, m.x - X, m.y - Y, m.x + X, m.y + Y, alpha(col, a), 3.4 * z, 16 * z); } }, bot = [170, 150, 130, 110, 90, 70, 50, 30, 10].map((d) => [Math.cos(d * PI2 / 360) * 9.4, Math.sin(d * PI2 / 360) * 9.4]), drop = mix(c, C.ink, 0.5);
    flow([[-42, 1], [-13, 1], ...bot, [13, 1], [42, 1]], on, drop); flow([[-42, 1], [-22, 1], [-22, -35], [-8, -35], [0, -31], [0, -28], [-6, -24], [-6, -20], [22, -20], [22, 1], [42, 1]], byp, C.accent); flow([[15, 1], [22, 1], [22, -21], [6.4, -21], [6.4, -26], [9.6, -31], [6, -37], [-22, -37], [-22, 1], [-13, 1]], rel, C.accent);
    if (on > 0.5) { const [X, Y] = ro, q = 5 * s; g.beginPath(); g.arc(X, Y, q, -0.5, 2.1); g.strokeStyle = C.bg; g.lineWidth = 2.8 * z; g.stroke(); const a = -0.5; arrow(g, X + Math.cos(a + 0.5) * q, Y + Math.sin(a + 0.5) * q, X + Math.cos(a) * q, Y + Math.sin(a) * q, C.bg, 2.8 * z, 10 * z); }
    // the auxiliary pump and its switch
    const [X, Y] = P(...ax), q = 9 * s; disc(g, X, Y, q, mix(C.panel, C.hyd, 0.35 * aux), aux > 0.5 ? C.hyd : C.muted, 2); bolt(g, X, Y - q * 0.62, q * 1.24, aux > 0.5 ? C.hyd : C.muted); const sw = wide ? [X, Y - q - 13 * s] : [X + q + 9 * s, Y - 10 * s]; rocker(g, ...sw, 13 * s, aux, C);
    // names
    T.keep([...P(-15, -46), 30 * s, 61 * s]); T.keep([X - q, Y - q, 2 * q, 2 * q]); T.keep([sw[0] - 5 * s, sw[1] - 7 * s, 10 * s, 14 * s]); T("المضخة الإضافية", X, Y + q, { at: "bt", d: 4, c: aux > 0.5 ? C.hyd : C.muted }); T("مضخة المحرك", ...P(wide ? 8 : 22, 17), { at: "b", d: 3 });
    T("المدخل", ...P(-37, 8), { at: "bt", d: 3, c: C.muted }); T("المخرج", ...P(38, 8), { at: "bt", d: 3, c: C.muted }); arrow(g, ...P(42, 1), ...P(wide ? 54 : 49, 1), live > 0.3 ? c : C.muted, 3 * z, 10 * z);
    if (byp > 0.5) T("صمام التجاوز", ...P(4.5, -25), { at: "r", d: 6 * z, c: C.accent }); if (rel > 0.5) T("صمام التنفيس", ...P(8, -34), { at: "r", d: 7 * z, c: C.accent }); if (on > 0.5 && rel < 0.3) T("الريش", ...P(12, 8), { at: "r", d: 3, c: C.accent }); if (on < 0.4) T("متوقفة", ...P(12, 9), { at: "r", d: 3, c: p > 0.8 ? C.power : C.muted });
  },
};
