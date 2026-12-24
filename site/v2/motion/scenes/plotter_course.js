// P171: a course measured with a plotter, as on PHAK p. 16-13 (figure 16-18 A). An invented piece of chart, true to scale: 1 unit = 1 NM, north up, meridians 25 NM apart; the course is 53 NM long in the direction 031.
// The hole goes on the crossing with the meridian near the middle, the plotter turns about the hole until its edge lies along the course. The scales grow counter-clockwise from the edge: outer 0..180 (arrow to the right end),
// inner 180..360 (arrow to the left end). A number v stands at the direction 031 - v, so the meridian (0) goes through 031 and 211. Last: the zero of the NM edge on the departure, the reading at the destination.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, top, runTop, line, arrow, disc, box, poly, curve, label, fade, D2R } from "../draw.js";
const B = 31, LEN = 53, SN = Math.sin(B * D2R), CS = Math.cos(B * D2R), on = (s, d = 0) => [s * SN + d * CS, s * CS - d * SN], MX = 12.5, HOLE = MX / SN, HY = HOLE * CS, R = 15, HALF = 30;
export default {
  id: "plotter_course", kind: "diagram", dur: 26,
  labels: { "مطار الوادي": "Wadi airport", "مطار التلال": "Tilal airport", "خط الطول": "Meridian", "الثقب": "Hole", "الحافة على الخط": "Edge on the line", "الذهاب": "Outbound", "العودة": "Return" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), wide = W / H > 1.35, T = tags(g, W, H, C, env), K = Math.min((H - 14) / 57, W / 47), ox = wide ? W * 0.3 - 16 * K : W - 8 - 35 * K, oy = 8 + 47 * K, out = C.accent, inn = C.sys, last = p > 0.87;
    const come = seg(p, 0.16, 0.26), slide = seg(p, 0.87, 0.92), read = seg(p, 0.47, 0.53), far = seg(p, 0.86, 0.88), back = seg(p, 0.755, 0.785) * (1 - far), go = Math.max(seg(p, 0.62, 0.65) * (1 - seg(p, 0.755, 0.785)), far), edge = seg(p, 0.42, 0.44) * (1 - read);
    const lr = wide ? Math.min(H * 0.35, W * 0.19) : Math.min(66 * z, (ox + 2 * K) * 0.56), k2 = lr * 0.235, lx = wide ? W * 0.76 : lr + 5, ly = lr + 6, skin = mix(C.bg, C.ink, 0.24);
    // the plotter: hole at (x, y), k px to a mile, its right end toward the direction b; near: inside the magnifier
    const tool = (x, y, k, b, near) => { g.save(); g.translate(x, y); g.rotate((b - 90) * D2R); const r = R * k, h = 8 * k, f = near ? cl(lr * 0.2, 12, 24) : cl(11 * z, 11, 14), q = (v, u) => [r * u * Math.cos(v * D2R), -r * u * Math.sin(v * D2R)], X = (s) => (s - HALF) * k, num = (t, x, y, a, c, bg, m = 1) => { g.save(); g.translate(x, y); g.rotate(a * D2R); label(g, String(t), 0, 0, { s: f * m, w: 700, mono: true, c, bg }); g.restore(); };
      g.beginPath(); g.moveTo(X(0), 0); g.lineTo(-r, 0); g.arc(0, 0, r, Math.PI, 0); g.lineTo(X(60), 0); g.lineTo(X(60), h); g.lineTo(X(0), h); g.closePath(); g.fillStyle = alpha(mix(C.bg, C.ink, 0.36), 0.6); g.fill(); g.strokeStyle = alpha(C.ink, 0.85); g.lineWidth = 1.6; g.stroke();
      line(g, [[X(0), 0], [X(60), 0]], alpha(mix(C.ink, out, edge), 0.45 + 0.55 * edge), 1.2 + 2 * edge); if (last) line(g, [[X(0), 0], [X(LEN * slide), 0]], out, near ? 4 : 3); else if (read > 0) line(g, [[0, 0], q(b, read)], out, near ? 2.6 : 3);
      const oc = mix(C.ink, out, read), ic = mix(C.ink, inn, read), oa = 1 - 0.72 * Math.max(back, far), ia = 1 - 0.72 * go, st = near ? 10 : 30, L = r * 0.17;
      for (let v = 0; v <= 180; v += near ? 1 : 10) line(g, [q(v, 0.995), q(v, v % 10 ? (v % 5 ? 0.96 : 0.94) : 0.91)], alpha(C.ink, v % 10 ? 0.7 : 1), v % 10 ? 1 : 1.6);
      for (const v of [30, ...Array.from({ length: 180 / st - 1 }, (_, i) => (i + 1) * st).filter((v) => v !== 30)]) for (const [t, u, c, a] of [[v, 0.815, oc, oa], [v + 180, 0.635, ic, ia]]) if (near || r > 80 || u > 0.7 || v % 90 === 0) fade(g, a, () => num(t, ...q(v, u), 90 - v, c, v === 30 && p > 0.44 ? skin : null, near && u < 0.7 ? 0.86 : 1));
      fade(g, oa, () => arrow(g, -L, -r * 0.46, L, -r * 0.46, oc, 2.8, 9)); fade(g, ia, () => arrow(g, L, -r * 0.3, -L, -r * 0.3, ic, 2.8, 9));   // the arrows of the two scales, along the edge
      for (let s = 0; s <= 60; s += near ? 1 : 5) line(g, [[X(s), 0], [X(s), (s % 5 ? 0.6 : 1.1) * k]], C.ink, s % 5 ? 1 : 1.6); for (let s = 0; s < 70; s += near ? 1 : 5) line(g, [[X(s * 0.869), h], [X(s * 0.869), h - (s % 5 ? 0.5 : 1) * k]], alpha(C.ink, 0.5), 1);
      const d = Math.max(2.4 * k, near ? 0 : 14); for (let s = 0; s < 60; s += near ? 5 : 10) if (s || !near) num(s, X(s || 1.4), d, 0, last ? out : C.ink); if (!near) num("NM", X(5.6), d, 0, last ? out : C.muted);
      disc(g, 0, 0, near ? lr * 0.14 : 3.4 * z, near ? null : C.bg, p > 0.15 && p < 0.47 ? out : C.ink, near ? 3 : 2.2); g.restore(); };
    // the chart with everything on it, 1 mile = k px, (x0, y0) the departure
    const s0 = lerp(HOLE, HALF, slide), chart = (x0, y0, k, near) => { const P = ([a, b]) => [x0 + a * k, y0 - b * k], ln = (a, b, c, w) => line(g, [P(a), P(b)], c, w), so = (q) => curve(q.map(P), 6); g.fillStyle = mix(C.bg, C.hyd, 0.17); g.fillRect(-5, -5, W + 10, H + 10);
      if (!near) { poly(g, so([[-24, 40], [-14, 46], [-4, 40], [-6, 30], [-16, 22], [-26, 28], [-24, 40]]), alpha(C.caution, 0.13), alpha(C.caution, 0.3), 1); line(g, so([[-30, 8], [-14, 12], [-4, 7], [8, -3], [20, -4], [34, 6], [70, 2], [120, 10], [180, 4]]), mix(C.bg, C.ctrl, 0.5), 4.5 * z); }
      for (let m = -3; m < 6; m++) if (m) ln([MX + m * 25, -30], [MX + m * 25, 70], alpha(C.muted, 0.5), 1.1); for (const y of [5, 35]) ln([-90, y], [140, y], alpha(C.muted, 0.35), 1.1);
      ln([MX, -30], [MX, 70], last ? alpha(C.muted, 0.7) : mix(C.muted, out, seg(p, 0.08, 0.12) * (1 - 0.5 * edge)), near ? 2.6 : 2.4); ln([0, 0], on(LEN * seg(p, 0.01, 0.07)), C.ink, near ? 3.4 : 2.6);
      if (come > 0) { const a = 1 - come, c = P(on(s0)); tool(c[0] + a * W * 0.5, c[1] + a * H * 0.5, k, lerp(78, B, seg(p, 0.33, 0.43)), near); } return P; };
    const P = chart(ox, oy, K), [ax, ay] = P([0, 0]), D = P(on(LEN)), X = P(on(HOLE));
    runTop(g, ax, ay, 22 * z, 7 * z, 60, C, { bars: false }); runTop(g, D[0], D[1], 22 * z, 7 * z, 100, C, { bars: false });
    // who flies which way
    const air = (s, h, c) => { const q = P(on(s)); top(g, q[0], q[1], 38 * z, h, C, { fill: c, edge: C.bg }); }; if (p > 0.62 && p < 0.755) air(lerp(1, 39.4, segLin(p, 0.625, 0.735)), B, out); if (p >= 0.755 && p < 0.865) air(lerp(52, 9.4, segLin(p, 0.765, 0.845)), B + 180, inn);
    // the magnifier: on the hole, then along the meridian to the arc, last on the destination
    const u = seg(p, 0.92, 0.955), d1 = on(LEN, 1.4), c = [lerp(MX, d1[0], u), lerp(HY + R * 0.77 * read, d1[1], u)], open = seg(p, 0.1, 0.13);
    if (open > 0.02) { const q = P(c), rr = lr * open, ring = lr * K / k2, a = Math.atan2(ly - q[1], lx - q[0]), E = [Math.cos(a), Math.sin(a)]; disc(g, ...q, ring, null, C.ink, 1.6); line(g, [[q[0] + E[0] * ring, q[1] + E[1] * ring], [lx - E[0] * rr, ly - E[1] * rr]], alpha(C.ink, 0.45), 1.3);
      g.save(); g.beginPath(); g.arc(lx, ly, rr, 0, 7); g.clip(); const N = chart(lx - c[0] * k2, ly + c[1] * k2, k2, true); if (last) { line(g, [N(on(LEN)), N(on(LEN, 1.4))], out, 3.4); disc(g, ...N(on(LEN)), lr * 0.08, out, C.bg); } g.restore(); disc(g, lx, ly, rr, null, C.ink, 2.6); }
    T.keep([lx - lr, ly - lr, 2 * lr, 2 * lr]);
    // the two readings
    const pw = 58 * cl(z, 1, 1.5), ph = 27 * cl(z, 0.95, 1.5); [["031", "الذهاب", out, go, back], ["211", "العودة", inn, back, go]].forEach(([n, t, k, a, b], i) => { const x = lx + (wide ? (i - 0.5) * pw * 1.44 : 0), y = 2 * lr + 14 + ph / 2 + (wide ? 0 : i * (ph + 26 * z)); fade(g, seg(p, 0.53, 0.57) * (1 - 0.65 * b), () => { box(g, x - pw / 2, y - ph / 2, pw, ph, 6, mix(C.bg, C.panel, 0.9), k, 1.4 + 1.8 * a); label(g, n, x, y, { s: ph * 0.68, w: 700, mono: true, c: k }); if (p > 0.62) label(g, env.t(t), x, y + ph / 2 + 11 * z, { s: T.fs, w: 600, c: C.ink, bg: alpha(C.bg, 0.6) }); }); });
    if (p < 0.33 || last) { T("مطار الوادي", ax, ay, { at: "lb", d: 13 * z }); T("مطار التلال", ...D, { at: "l", d: 15 * z }); } if (p > 0.1 && p < 0.155) T("خط الطول", X[0], P([0, 5])[1], { at: "r", d: 8 * z, c: out }); if (p > 0.24 && p < 0.33) T("الثقب", ...X, { at: "lT", d: 24 * z, c: out, lead: true }); if (p > 0.42 && p < 0.47) T("الحافة على الخط", ...P(on(44)), { at: "lt", d: 12 * z, c: out });
  },
};
