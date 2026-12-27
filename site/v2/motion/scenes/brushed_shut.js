// E218: liquid penetrant on the same crack twice. On the left it is cleaned with solvent: its mouth is open, the dye seeps in during the dwell time, stays when the surface is wiped, and the developer draws
// it out into a line. On the right a wire brush has dragged the soft metal over the mouth: nothing goes in, the developer stays white, and the crack is still there (FAA-H-8083-30B, ch. 10; AC 43.13-1B,
// Table 5-5). Above, what the inspector sees beside a bolt hole; below, the crack cut through, greatly enlarged. The dye is red because the real one is.
import { seg, lerp, alpha, mix, z1, tags, line, disc, box, poly, dial, PI2 } from "../draw.js";
const rnd = (i) => { const v = Math.sin(i * 91.3 + 1.7) * 43758.5; return v - Math.floor(v); };
// the crack's half width (share of the column) at the depth v (0 the mouth, 1 the tip), and how it wanders
const hw = (v) => 0.052 * (1 - v) ** 0.8 + 0.004, wx = (v) => 0.03 * Math.sin(v * 7) * v;
export default {
  id: "brushed_shut", kind: "diagram", dur: 26,
  labels: { "ثقب البرغي": "Bolt hole", "شق فيه وسخ": "Crack with dirt", "مذيب وقماش": "Solvent and cloth", "فرشاة سلكية": "Wire brush", "الفم مفتوح": "Mouth open", "الفم مغلق": "Mouth closed", "السائل النافذ": "Penetrant", "زمن التشرب": "Dwell time", "بقي في الشق": "Stays in the crack", "لم يدخل شيء": "Nothing went in", "المظهِّر": "Developer", "إشارة": "Indication", "لا إشارة": "No indication", "الشق باقٍ": "Crack still there" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), wide = W / H > 1.35, nm = (a, b) => p > a && p < b, dye = C.power, metal = mix(C.panel, C.struct, 0.62), dirt = mix(C.bg, C.accent, 0.3), white = mix(C.ink, C.struct, 0.08);
    const cln = seg(p, 0.16, 0.27), app = seg(p, 0.34, 0.38), dw = seg(p, 0.38, 0.49), wip = seg(p, 0.53, 0.62), dev = seg(p, 0.67, 0.72), out = seg(p, 0.73, 0.82), see = seg(p, 0.84, 0.94);
    line(g, [[W / 2, 10], [W / 2, H - 10]], C.line, 1.4);
    [0, 1].forEach((bad) => {
      const w = W / 2, x0 = bad * w, R = wide ? Math.min(w * 0.2, H * 0.3) : Math.min(w * 0.36, H * 0.155), dx = x0 + (wide ? w * 0.23 : w / 2), dy = wide ? H * 0.52 : H * 0.2, sx = x0 + (wide ? w * 0.47 : 6), sw = wide ? w * 0.51 : w - 12, ys = wide ? H * 0.27 : H * 0.59, yb = H - 8, cx = sx + sw / 2, D = (yb - ys) * 0.78, P = (v, s) => [cx + (wx(v) + s * hw(v)) * sw, ys + v * D], V = (a, b, s) => Array.from({ length: 15 }, (_, i) => P(lerp(a, b, i / 14), s)), slit = (a, b, c) => { if (b - a > 0.01) poly(g, [...V(a, b, -1), ...V(a, b, 1).reverse()], c); };
      const X = (u) => sx + u * sw, xc = X(lerp(-0.1, 0.82, cln)), xw = X(lerp(-0.1, 0.82, wip)), shut = bad ? seg(cln, 0.5, 0.72) : 0;
      // ---- the cut: metal, crack, what is in it
      g.save(); g.beginPath(); g.rect(sx, 0, sw, H); g.clip(); g.fillStyle = metal; g.fillRect(sx, ys, sw, yb - ys); slit(0, 1, C.bg); const full = bad ? 1 : 1 - seg(cln, 0.45, 0.9); for (let i = 0; i < 46; i++) if (rnd(i) < full) { const v = 0.03 + rnd(i + 60) * 0.9; disc(g, ...P(v, (rnd(i + 120) - 0.5) * 1.5), 2.3 * z, dirt); }
      if (!bad) slit(0, dw * 0.98, alpha(dye, 1 - 0.4 * out));
      line(g, [[sx, ys], P(0, -1)], C.ink, 1.6); line(g, [P(0, 1), [sx + sw, ys]], C.ink, 1.6);
      if (shut) { const a = P(0, -1), b = P(0, 1), t = 0.05 * D; poly(g, [[a[0] - 14 * z, ys], [a[0], ys - 2 * z], [lerp(a[0], b[0] + 10 * z, shut), ys - 2 * z], [lerp(a[0], b[0] + 2 * z, shut), ys + t], [a[0], ys + t]], mix(metal, C.ink, 0.35), C.ink, 1.2); }
      // on the surface: dirt, then the dye, then the developer
      const lay = (a, b, h, c) => { if (b - a > 1) { g.fillStyle = c; g.fillRect(a, ys - h, b - a, h); } }; if (cln < 1) { lay(cln ? Math.max(sx, xc) : sx, sx + sw, 5 * z, dirt); }
      if (app && wip < 1) lay(wip ? Math.max(sx, xw) : sx, lerp(sx, sx + sw, app), 9 * z, alpha(dye, 0.9)); const h = 13 * z * dev; if (dev) { lay(sx, sx + sw, h, white); if (!bad && out) { const a = lerp(0.05, 0.13, out) * sw, q = []; for (let i = 0; i <= 16; i++) { const t = i / 8 - 1; q.push([cx + t * a, ys - h * out * (1 - t * t) ** 0.5]); } poly(g, q, dye); } }
      // the tools
      const tool = (x, bru) => { const y = ys - 4 * z; if (bru) { for (let i = -4; i < 5; i++) line(g, [[x + i * 4 * z, y - 18 * z], [x + i * 4.6 * z - 3 * z, y + 4 * z]], C.ink, 1.3); box(g, x - 22 * z, y - 32 * z, 44 * z, 15 * z, 4, mix(C.panel, C.accent, 0.6), C.ink, 1.3); } else { g.beginPath(); g.ellipse(x, y - 8 * z, 24 * z, 11 * z, 0, 0, PI2); g.fillStyle = mix(C.panel, C.ctrl, 0.7); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 1.3; g.stroke(); } };
      if (nm(0.15, 0.335)) tool(xc, bad); if (nm(0.52, 0.655)) tool(xw, 0); g.restore();
      // ---- above: what the inspector sees beside the hole
      const E = [dx + R * 0.72, dy - R * 0.5], S = [dx - R * 0.12, dy + R * 0.16], M = [dx + R * 0.32, dy - R * 0.24]; line(g, wide ? [[dx + R, dy - R * 0.3], [sx, ys]] : [[dx, dy + R], [cx, ys - 44 * z]], alpha(C.ink, 0.3), 1.2);
      g.save(); g.beginPath(); g.arc(dx, dy, R, 0, PI2); g.clip(); g.fillStyle = mix(metal, C.ink, 0.12); g.fillRect(dx - R, dy - R, 2 * R, 2 * R); for (let i = 0; i < 26; i++) if (cln < 1) { const u = rnd(i + 200) * 2 - 1; if (u > cln * 2 - 1 || !cln) disc(g, dx + u * R, dy + (rnd(i + 230) * 2 - 1) * R, (3 + 5 * rnd(i)) * z, alpha(dirt, 0.8)); }
      if (bad && cln > 0.5) for (let i = -9; i < 10; i++) line(g, [[dx - R, dy + i * R * 0.11], [dx + R, dy + (i - 1) * R * 0.11]], alpha(C.ink, 0.14), 1);
      const wash = (a, b, c) => { g.fillStyle = c; g.fillRect(lerp(dx - R, dx + R, a), dy - R, (b - a) * 2 * R, 2 * R); }; if (app && wip < 1) wash(wip, app, alpha(dye, 0.85)); if (dev) wash(0, 1, alpha(white, dev));
      const crack = [S, [M[0] - R * 0.1, M[1] + R * 0.02], M, E]; if (!shut && !app) line(g, crack, alpha(C.bg, 0.4 + 0.3 * cln), 1.2 * z); if (!bad) { if (wip > 0.6 && dev < 0.5) line(g, crack, dye, 1.2 * z); if (out) line(g, crack, dye, lerp(0.8, 5, out * 0.35 + see * 0.65) * z); }
      disc(g, dx - R * 0.42, dy + R * 0.42, R * 0.36, C.bg, C.muted, 2); g.restore(); disc(g, dx, dy, R, null, see > 0.5 ? (bad ? C.caution : C.hyd) : C.ink, 2.4 + 1.6 * see); T.keep([dx - R, dy - R, 2 * R, 2 * R]);
      // ---- the names
      const name = (t, c, o) => T(t, dx, dy + R, { at: "b", d: 5, c, mw: w * (wide ? 0.44 : 0.92), ...o }), low = (t, c) => T(t, P(1, 0)[0], ys + D, { at: "b", d: 3 * z, c, mw: sw * 0.95 });
      if (p < 0.15) { name("ثقب البرغي", C.ink); if (!bad) low("شق فيه وسخ", C.accent); } if (nm(0.17, 0.33)) { name(bad ? "فرشاة سلكية" : "مذيب وقماش", bad ? C.accent : C.ctrl); if (cln > 0.9) low(bad ? "الفم مغلق" : "الفم مفتوح", bad ? C.caution : C.hyd); }
      if (nm(0.37, 0.52)) name("السائل النافذ", dye); if (nm(0.62, 0.66)) low(bad ? "لم يدخل شيء" : "بقي في الشق", bad ? C.caution : dye); if (nm(0.7, 0.84)) name("المظهِّر", C.ink); if (see > 0.4) { name(bad ? "لا إشارة" : "إشارة", bad ? C.caution : C.hyd); if (bad) low("الشق باقٍ", C.caution); }
    });
    // the dwell time, without a number: the instructions give it
    if (nm(0.37, 0.52)) { const r = Math.min(24 * z, H * 0.09), x = W / 2, y = wide ? H * 0.84 : H * 0.5; dial(g, x, y, r, null, C, { a0: -90, a1: 270, ticks: 12 }); g.beginPath(); g.moveTo(x, y); g.arc(x, y, r * 0.78, -PI2 / 4, -PI2 / 4 + PI2 * 0.92 * dw); g.closePath(); g.fillStyle = alpha(C.accent, 0.6); g.fill(); T("زمن التشرب", x, y - r, { at: "t", d: 2, c: C.accent }); }
  },
};
