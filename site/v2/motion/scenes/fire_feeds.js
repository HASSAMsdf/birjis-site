// P096: a fire lives on what feeds it. Engine fire: the fuel line is cut by the mixture and the shutoff valve, then the heat and air are closed so the smoke stays ahead of the firewall. Electrical fire: the master is off and the screen still lives, because the standby battery feeds the essential bus; it is turned off too, and the smoke let out at the end.
import { cl, seg, alpha, mix, split, z1, tags, line, arrow, disc, box, plunger, rocker, cell, screen, horizon, pipe, path, bolt } from "../draw.js";
const two = (W, H) => split(W, H, W > H * 1.35 ? 0.64 : 0.6), E0 = 0.545, M = "المفتاح الرئيسي", V = "التدفئة والهواء", cut = (p) => seg(p, 0.23, 0.27), shut = (p) => seg(p, 0.41, 0.45);
export default {
  id: "fire_feeds", kind: "model", dur: 24, three: "aircraft",
  labels: { "الخليط": "Mixture", "صمام قطع الوقود": "Fuel shutoff", [M]: "Master switch", [V]: "Heat and air", "الوقود يغذيها": "Fuel feeds it", "دخان إلى المقصورة": "Smoke to the cabin", "الجدار الناري": "Firewall", "البطارية الاحتياطية": "Standby battery", "شاشة الطيران": "Flight display", "حريق كهربائي": "Electrical fire", "الدخان يخرج": "Smoke leaves" },
  facts: [],
  rect: (W, H) => two(W, H)[0],
  view(p, C) {
    const el = p >= E0, on = p < 0.79;
    return { ghost: "rest", solid: ["cylinder_assembly", "crankcase", "muffler_heat_shroud", "engine_fuel_pump", "fuel_air_control_unit", "fuel_strainer", "fuel_reservoir_tank", el ? "power_distribution_jbox" : "firewall"],
      glow: el ? { g1000_displays_gi275: on ? C.sys : C.struct, battery: p < 0.62 ? C.accent : C.struct } : { firewall: p > 0.4 ? C.hyd : C.struct, fuel_shutoff_valve: C.accent, cabin_heat_air_controls: C.accent }, cam: { fit: ["cowling_baffling", "firewall", "fuel_reservoir_tank", "windshield"], dir: [0.12, 0.12, -1], k: 0.86, fov: 26 } };
  },
  over(g, W, H, p, C, env) {
    const [A, B] = two(W, H), z = z1(W, H), T = tags(g, W, H, C, env), wide = B[0] > 0, a = (id, dx = 0, dy = 0) => { const q = env.at(id); return q ? [q[0] + dx * z, q[1] + dy * z] : [A[0] + A[2] / 2, A[1] + A[3] / 2]; }, el = p >= E0, flow = (q, c, u, k) => pipe(g, q, C, c, u, k * p * 1300 * z, { w: 4.5 * z, gap: 16 }), puff = (pts, k, n, r, al) => { const q = path(pts); for (let i = 0; i < n; i++) { const u = (i / n + k) % 1, m = q.at(u); disc(g, m.x + Math.sin(i * 2.4 + k * 9) * r * 0.5, m.y + Math.cos(i * 1.7) * r * 0.4, r * (0.5 + 0.8 * u), alpha(C.ink, al * Math.sin(Math.PI * cl(u * 0.92 + 0.08, 0, 1)))); } };
    const flame = (x, y, h) => { for (let i = 0; i < 10; i++) { const o = i < 5, s = o ? 1 : 0.55, j = i % 5 - 2, X = x + j * h * 0.25, w = h * 0.2 * s, k = s * h * (0.62 + 0.3 * Math.sin(p * 330 + j * 2.1)) * (1 - Math.abs(j) * 0.16); g.beginPath(); g.moveTo(X - w, y); g.quadraticCurveTo(X - w * 1.2, y - k * 0.55, X + w * 0.8, y - k); g.quadraticCurveTo(X + w * 1.4, y - k * 0.5, X + w, y); g.fillStyle = o ? C.power : C.accent; g.fill(); } };
    const fw = a("firewall"), sh = a("muffler_heat_shroud"), ht = a("cabin_heat_air_controls"), pn = a("g1000_displays_gi275");
    if (!el) {
      // the fuel line, from the reservoir through the shutoff valve to the engine
      const c = cut(p), v = a("fuel_shutoff_valve"), L = [a("fuel_reservoir_tank"), a("aux_fuel_pump"), v], R = [v, a("fuel_strainer"), a("engine_fuel_pump"), a("fuel_air_control_unit")]; flow(L, C.fuel, 1, c > 0.5 ? 0 : 1); flow(R, C.fuel, c < 0.5 ? 1 : 0, 1); disc(g, ...v, 6 * z, c > 0.5 ? C.bg : C.fuel, C.accent, 2.4); if (c > 0.5) line(g, [[v[0], v[1] - 9 * z], [v[0], v[1] + 9 * z]], C.accent, 3.4);
      const f = 1 - 0.55 * seg(p, 0.27, 0.34) - 0.45 * seg(p, 0.47, 0.525), s = 1 - shut(p); if (f > 0.03) flame(sh[0] - 8 * z, sh[1] + 6 * z, 58 * z * f);
      // the smoke: through the heat into the cabin, or stopped ahead of the firewall
      const st = [sh[0] + 4 * z, sh[1] - 20 * z], gate = [fw[0], ht[1] + 8 * z]; if (s > 0.02) puff([gate, ht, [ht[0] + 46 * z, ht[1] - 26 * z], [ht[0] + 96 * z, ht[1] - 62 * z]], p * 9, 9, 13 * z, 0.4 * s); if (f > 0.03) puff([st, [gate[0] - 14 * z, gate[1]], [gate[0] - 9 * z, gate[1] + 34 * z], [gate[0] - 2 * z, gate[1] + 74 * z]], p * 9, 8, 9 * z, 0.4 * f);
      if (p < 0.24) T("الوقود يغذيها", (L[0][0] + v[0]) / 2, v[1], { at: "tb", d: 12 * z, c: C.fuel }); if (s > 0.5) T("دخان إلى المقصورة", ht[0] + 62 * z, ht[1] - 48 * z, { at: "tr", d: 14 * z, c: C.ink }); else T("الجدار الناري", fw[0], fw[1] - 60 * z, { at: "tr", d: 5, c: C.hyd });
    } else {
      const m = seg(p, 0.61, 0.63), off = seg(p, 0.77, 0.79), out = seg(p, 0.88, 1), src = [pn[0] + 4 * z, ht[1] + 4 * z], w = [a("battery"), a("power_distribution_jbox"), src]; flow(w, C.accent, m < 0.5 ? 1 : 0, 1);
      const s = 1 - 0.75 * off; puff([src, [src[0] + 22 * z, src[1] - 30 * z], [src[0] + 48 * z, src[1] - 58 * z], [src[0] + 100 * z, src[1] - 70 * z]], p * 8, 9, 13 * z, 0.45 * (1 - out) * Math.max(s, 0.45)); if (s > 0.3) bolt(g, src[0], src[1] - 14 * z, (24 + 4 * Math.sin(p * 400)) * z, C.power);
      if (p < 0.86) T("حريق كهربائي", src[0], src[1] + 8 * z, { at: "bB", d: 12 * z, c: C.power }); else { arrow(g, src[0] + 34 * z, src[1] - 22 * z, src[0] + 92 * z, src[1] - 48 * z, C.hyd, 3, 10); T("الدخان يخرج", src[0] + 74 * z, src[1] - 30 * z, { at: "b", d: 6, c: C.hyd }); }
    }
    // the controls, in the order they are used
    line(g, wide ? [[B[0], 12], [B[0], H - 12]] : [[12, B[1]], [W - 12, B[1]]], C.line, 1); const n = wide ? 2 : 4, cw = B[2] / n, ch = wide ? B[3] / 2 : B[3], K = Math.min(cw * 0.72, ch * 0.42), P = (i) => [B[0] + cw * ((i % n) + 0.5), B[1] + ch * ((wide ? i >> 1 : 0) + 0.42)], put = (i, t, live, f) => { const q = P(i); box(g, q[0] - K * 0.62, q[1] - K * 0.62, K * 1.24, K * 1.24, 9, live ? alpha(C.accent, 0.13) : mix(C.bg, C.panel, 0.7), live ? C.accent : C.line, live ? 2.2 : 1.2); f(...q); T(t, q[0], q[1] + K * 0.62, { at: "b", d: 6, c: live ? C.accent : C.ink, mw: cw - (wide ? 24 * z : 6) }); };
    const knob = (v, c) => (x, y) => plunger(g, x + K * 0.3, y, K * 0.2, v, C, c), sw = (v) => (x, y) => rocker(g, x, y, K * 0.86, v, C);
    if (!el) { put(0, "الخليط", p > 0.17 && p < 0.35, knob(seg(p, 0.18, 0.23), C.power)); put(1, "صمام قطع الوقود", p > 0.17 && p < 0.35, knob(seg(p, 0.23, 0.27), C.power)); put(2, M, p > 0.35, sw(1 - seg(p, 0.36, 0.39))); put(3, V, p > 0.35, knob(1 - shut(p), C.struct)); return; }
    const arm = 1 - seg(p, 0.76, 0.78), q1 = P(1), q2 = P(2), air = seg(p, 0.87, 0.91) + 0.8 * (1 - seg(p, 0.8, 0.83)); put(0, M, p < 0.68, sw(1 - seg(p, 0.6, 0.62)));
    put(1, "البطارية الاحتياطية", p > 0.68 && p < 0.84, (x, y) => { cell(g, x - K * 0.5, y - K * 0.3, K * 0.5, K * 0.66, 0.9, C); rocker(g, x + K * 0.28, y, K * 0.62, arm, C, C.accent); }); put(2, "شاشة الطيران", false, (x, y) => { const w = K * 0.94, h = K * 0.7; screen(g, x - w / 2, y - h / 2, w, h, C); if (arm > 0.4) horizon(g, x - w / 2, y - h / 2, w, h, 2, 0, C); }); put(3, V, p > 0.84, knob(cl(air, 0, 1), C.struct));
    const k = K * 0.62, x1 = q1[0], y1 = q1[1], x2 = q2[0], y2 = q2[1], mx = (x1 + x2) / 2; if (p > 0.61) flow(wide ? [[x1 - k, y1], [mx, y1], [mx, y2], [x2 + k, y2]] : [[x1, y1 - k], [x1, y1 - k * 1.35], [x2, y1 - k * 1.35], [x2, y2 - k]], C.accent, arm > 0.5 ? 1 : 0, 1);
  },
};
