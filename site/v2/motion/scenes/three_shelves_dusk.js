// P250: Class G as three shelves of height, flown through one evening. Left: the true height ladder with the airplane on it. Beside it the two things the rule asks for, each at one scale: how far you must see (a
// beam over the ground with a house at every mile) and how far a cloud must stay from you (the zone around the cloud). The sun sinks all the time: the rule changes not at sunset but when the sun is six degrees down.
import { cl, seg, segLin, lerp, alpha, mix, side, line, box, cloud, house, disc, label, fade, arrow, z1, fs1 } from "../draw.js";
const L = { "نهار": "Day", "شفق: ما زال نهاراً": "Twilight: still day", "ليل": "Night", "الرؤية": "Visibility", "البعد عن السحب": "Distance from clouds", "خارج السحب فقط": "Only clear of clouds", "هنا يبدأ الليل": "Night starts here" }, N = Object.keys(L);
const AT = [0, 0.16, 0.31, 0.46, 0.62, 0.82, 2];
export default {
  id: "three_shelves_dusk", kind: "flight", dur: 34, labels: L, facts: ["vfr.class_g_low", "vfr.high_altitude", "vfr.class_g_day_vis", "vfr.vis_basic", "vfr.vis_high", "vfr.cloud_below", "vfr.cloud_above", "vfr.cloud_horizontal", "vfr.high_cloud_vertical", "vfr.high_cloud_horizontal"],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), fs = fs1(W, H), wide = W / H > 1.5, n = AT.findIndex((a, i) => p < AT[i + 1]), lw = Math.max(98 * z, W * (wide ? 0.2 : 0.27)), bg = alpha(C.bg, 0.8), f = (k) => env.fact("vfr." + k);
    // the flight and the light: height in feet, the sun's height in degrees, and the three rules that follow from them
    const al = lerp(700, 4500, seg(p, 0.32, 0.4)) + 7000 * seg(p, 0.47, 0.55) - 7000 * seg(p, 0.62, 0.68) - 3800 * seg(p, 0.83, 0.92), el = lerp(17, 8, segLin(p, 0.1, 0.62)) - 8 * segLin(p, 0.62, 0.69) - 6 * segLin(p, 0.69, 0.775) - 6 * segLin(p, 0.775, 0.9), nt = seg(p, 0.775, 0.8), hi = cl((al - 9800) / 500, 0, 1), bx = Math.max(nt, cl((al - 1150) / 300, 0, 1)), vis = lerp(lerp(1, 3, nt), 5, hi), day = cl((el + 8) / 16, 0, 1), air = mix(C.bg, C.ctrl, 0.08 + 0.3 * day), low = mix(air, C.accent, 0.3 * cl(1 - Math.abs(el + 1) / 9, 0, 1));
    const grad = (x, y, w, h) => { const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, air); q.addColorStop(1, low); g.fillStyle = q; g.fillRect(x, y, w, h); };
    // the ladder: one true scale from the ground to the floor of E
    const gy = H - 12 * z, Y = (a) => gy - a / 16200 * (gy - 4), T = [0, 1200, 10000, 14500]; grad(0, 0, lw, H); g.fillStyle = mix(C.bg, C.hyd, 0.22); g.fillRect(0, gy, lw, H - gy);
    const now = al > 10000 ? 2 : al > 1200 ? 1 : 0; for (let i = 0; i < 3; i++) { const u = seg(p, 0.02 + i * 0.035, 0.05 + i * 0.035); g.fillStyle = alpha(C.ink, (n && i === now ? 0.2 : 0.05) * u); g.fillRect(0, Y(T[i + 1]), lw, Y(T[i]) - Y(T[i + 1])); }
    g.fillStyle = alpha(C.sys, 0.28); g.fillRect(0, 0, lw, Y(T[3])); line(g, [[0, Y(T[3])], [lw, Y(T[3])]], C.sys, 2.4); label(g, "E", lw / 2, Y(T[3]) / 2, { s: fs + 2, w: 700, c: C.sys });
    [[1, "class_g_low"], [2, "high_altitude"]].forEach(([i, k]) => fade(g, seg(p, 0.02 + i * 0.03, 0.06 + i * 0.03), () => { line(g, [[0, Y(T[i])], [lw, Y(T[i])]], C.ink, 1.8, { dash: [6, 4] }); label(g, f(k), lw / 2, Y(T[i]) - 11 * z, { s: fs - 1, w: 700, c: C.ink, bg, mw: lw - 8 }); }));
    label(g, "G", 14 * z, Y(7600), { s: 19 * z, w: 700, c: C.ink }); if (n) side(g, lw * 0.54, Y(al), 34 * z, 0, C, { flip: true, prop: true, hi: { fuselage: C.accent } }); line(g, [[lw, 0], [lw, H]], C.line, 3);
    // first rule: how far you must see
    const x0 = lw + 3, w = W - x0, vw = wide ? w * 0.5 : w, vh = wide ? H : H * 0.53, hz = wide ? H * 0.68 : vh - 40 * z, ax = x0 + 24 * z, sm = (vw - 66 * z) / 5, X = (m) => ax + m * sm, ay = hz - 21 * z;
    g.save(); g.beginPath(); g.rect(x0, 0, vw, vh); g.clip(); grad(x0, 0, vw, hz); g.fillStyle = mix(C.bg, C.hyd, 0.1 + 0.14 * day); g.fillRect(x0, hz, vw, vh - hz);
    const deg = 3.3 * z, sx = x0 + vw - 15 * z, sy = hz - el * deg; if (el < 0) disc(g, sx, sy, 8 * z, null, C.accent, 1.6); else disc(g, sx, sy, 8 * z, C.accent); line(g, [[x0, hz], [x0 + vw, hz]], mix(C.bg, C.hyd, 0.6), 1.8);
    if (n) { const e = X(vis); g.fillStyle = alpha(C.accent, 0.3); g.beginPath(); g.moveTo(ax, ay); g.lineTo(e, ay - 13 * z); g.lineTo(e, hz); g.closePath(); g.fill(); line(g, [[e, ay - 15 * z], [e, hz + 3]], C.accent, 2.6); }
    for (let i = 1; i < 6; i++) fade(g, !n || i <= vis + 0.05 ? 1 : 0.35, () => { house(g, X(i) - 7 * z, hz + 1, 9 * z, C); if (day < 0.4) disc(g, X(i) - 7 * z, hz - 3 * z, 1.8 * z, C.accent); });
    if (n) { side(g, ax - 3 * z, ay, 32 * z, 0, C, { flip: true, prop: true }); label(g, f(hi > 0.5 ? "vis_high" : nt > 0.5 ? "vis_basic" : "class_g_day_vis"), X(vis), ay - 25 * z, { s: fs + 2, w: 700, c: C.accent, bg }); if (n === 5) { line(g, [[X(1), hz + 3], [X(1), hz + 12 * z]], C.muted, 2); label(g, f("class_g_day_vis"), X(1), hz + 22 * z, { s: fs - 1, w: 700, c: C.muted }); } }
    if (n === 4) { const q = seg(p, 0.7, 0.73); fade(g, q, () => { line(g, [[x0 + 6 * z, hz + 6 * deg], [x0 + vw, hz + 6 * deg]], C.ink, 1.6, { dash: [4, 4] }); label(g, env.t(N[6]), x0 + vw * 0.42, hz + 6 * deg, { s: fs - 1, w: 700, c: C.ink, bg }); }); }
    const st = el >= 0 ? 0 : p < 0.775 ? 1 : 2; label(g, env.t(N[n ? st : 3]), x0 + vw / 2, fs + 2, { s: fs, w: 700, c: st === 1 ? C.accent : C.ink, bg }); g.restore();
    // second rule: how far the cloud must be, both ways at one scale
    const bx0 = wide ? x0 + vw + 3 : x0, by = wide ? 0 : vh + 3, bw = W - bx0, bh = H - by, cx = bx0 + bw / 2 - 14 * z, cy = by + bh * 0.5, cw = 50 * z, k = (bw - cw - 40 * z) / 2 / 5280, up = 1000 * bx * k, dn = lerp(500, 1000, hi) * bx * k, sd = lerp(2000, 5280, hi) * bx * k, ch = 11 * z;
    g.save(); g.beginPath(); g.rect(bx0, by, bw, bh); g.clip(); grad(bx0, by, bw, bh); if (n && bx > 0.02) box(g, cx - cw / 2 - sd, cy - ch - up, cw + 2 * sd, 2 * ch + up + dn, 3, alpha(C.caution, 0.2), C.caution, 1.6); cloud(g, cx, cy, cw, C, { dark: day < 0.35 });
    if (n) { const u = segLin(p, AT[n], Math.min(1, AT[n + 1])), px = lerp(bx0 - 20 * z, cx - cw * 0.35, Math.min(1, u * 1.5)), py = cy + ch + dn + 11 * z; side(g, px, py, 30 * z, 0, C, { flip: true, prop: true });
      if (bx > 0.9) { const o = { s: fs - 1, w: 700, c: C.ink, bg }, e = cx + cw / 2; arrow(g, cx, cy - ch, cx, cy - ch - up, C.ink, 1.8, 6); arrow(g, cx + 6, cy + ch, cx + 6, cy + ch + dn, C.ink, 1.8, 6); arrow(g, e, cy, e + sd, cy, C.ink, 1.8, 6); label(g, f(hi > 0.5 ? "high_cloud_vertical" : "cloud_above"), cx, cy - ch - up - 11 * z, o); label(g, f(hi > 0.5 ? "high_cloud_vertical" : "cloud_below"), cx + 32 * z, cy + ch + dn + 11 * z, o); label(g, f(hi > 0.5 ? "high_cloud_horizontal" : "cloud_horizontal"), hi > 0.5 ? e + sd / 2 : e + sd + Math.max(32 * z, 30), cy - (hi > 0.5 ? 12 * z : 0), o); }
      else if (bx < 0.1) label(g, env.t(N[5]), cx, cy + bh * 0.36, { s: fs, w: 700, c: C.ink, bg, mw: bw - 10 }); }
    label(g, env.t(N[4]), bx0 + bw / 2, by + fs + 1, { s: fs - 1, w: 700, c: C.muted, bg, mw: bw - 10 }); g.restore(); line(g, wide ? [[bx0 - 2, 0], [bx0 - 2, H]] : [[lw, vh + 1], [W, vh + 1]], C.line, 3);
  },
};
