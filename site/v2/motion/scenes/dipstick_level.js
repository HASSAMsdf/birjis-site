// E164: why the dipstick is wiped and dipped twice, and why the ground must be level. Above: the nose of the aircraft cut open, with the oil in the sump and the stick in its tube at the rear of the engine. Below: the same stick in the hand.
// First pull: smears that no one can read. Wiped, seated fully, pulled again: a clean edge. The same oil on sloping ground reads one mark too high, because the oil runs back to the stick. Then one quart is added, and the edge rises one mark.
import { seg, ease, lerp, alpha, mix, split, z1, tags, line, poly, disc, box, side, sideAt, at, curve, tick, cross, label } from "../draw.js";
const tilt = (p) => 9 * (seg(p, 0.5, 0.54) - seg(p, 0.71, 0.75)), out = (p) => seg(p, 0.05, 0.09) - seg(p, 0.29, 0.33) + seg(p, 0.37, 0.41) - seg(p, 0.55, 0.58) + seg(p, 0.6, 0.63) - seg(p, 0.87, 0.89) + seg(p, 0.9, 0.92) - seg(p, 0.965, 0.985);
export default {
  id: "dipstick_level", kind: "model", dur: 30,
  labels: { "حوض الزيت": "Oil sump", "مقياس المستوى": "Dipstick", "لطخات: لا تقرأ": "Smears: do not read", "امسح": "Wipe", "حافة واضحة": "Clear edge", "أرض مائلة": "Sloping ground", "قراءة كاذبة": "False reading", "أضف كوارتاً واحداً": "Add one quart", "الحد الأدنى": "Minimum", "الامتلاء": "Full", "أحكم الغطاء": "Secure the cap" },
  facts: ["oil.sump", "oil.min_operate"],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, W > H * 1.35 ? 0.54 : 0.62), z = z1(W, H), T = tags(g, W, H, C, env), wide = B[0] > 0, num = (k) => Number((env.fact(k).match(/\d+/) || [0])[0]), full = num("oil.sump"), min = num("oil.min_operate"), oil = mix(C.accent, "#6B3E12", 0.35);
    const a = tilt(p), th = a * Math.PI / 180, o = out(p), q0 = min + 1, q = q0 + seg(p, 0.79, 0.855), s = Math.min(A[2] / 78, A[3] / 54), len = s * 372, S0 = sideAt("oil_sump_screen", 0, 0, len), cx = A[0] + A[2] * 0.5 - 6 * s, cy = A[1] + A[3] * 0.64, U = (x, y) => [(x - 50.4) * s, (y - 100) * s];
    const sx0 = 40, sx1 = 63, yb = 113, D = 1.42, xs = 58.5, yq = (v) => yb - v * D, read = (v) => v + Math.tan(th) * (xs - (sx0 + sx1) / 2) / D;
    g.save(); g.beginPath(); g.rect(...A); g.clip();
    // the slope of the ramp, drawn as the ground far below the nose
    at(cx, cy, th, () => {
      side(g, -S0[0], -S0[1], len, 0, C, { ghost: true, hi: { crankcase: C.struct, cylinder_assembly: C.struct, propeller: C.muted } });
      const [x0, y0] = U(sx0, 98), [x1, y1] = U(sx1, yb); box(g, x0, y0, x1 - x0, y1 - y0, 6, mix(C.bg, C.panel, 0.8), null);
      g.save(); g.beginPath(); g.rect(x0 + 2, y0 + 1, x1 - x0 - 4, y1 - y0 - 3); g.clip(); const mx = (x0 + x1) / 2, my = U(0, yq(q))[1], R = (x1 - x0); poly(g, [[mx - R, my + Math.tan(th) * R], [mx + R, my - Math.tan(th) * R], [mx + R, my + 3 * R], [mx - R, my + 3 * R]], alpha(oil, 0.92), mix(oil, C.ink, 0.5), 1.6); g.restore();
      box(g, x0, y0, x1 - x0, y1 - y0, 6, null, C.ink, 2);
      // the tube and the stick in it
      const top = U(67.5, 79), bot = U(xs + 1.6, 98), tip = U(xs - 0.9, yb - 1.5), dx = top[0] - tip[0], dy = top[1] - tip[1], n = Math.hypot(dx, dy), ux = dx / n, uy = dy / n, lift = o * 60 * s; for (const k of [-1, 1]) line(g, [[top[0] - uy * k * 1.3 * s, top[1] + ux * k * 1.3 * s], [bot[0] - uy * k * 1.3 * s, bot[1] + ux * k * 1.3 * s]], C.ink, 1.5);
      if (o < 0.98) { line(g, [[tip[0] + ux * lift, tip[1] + uy * lift], [top[0] + ux * lift, top[1] + uy * lift]], C.ink, 2.6); disc(g, top[0] + ux * (lift + 1.4 * s), top[1] + uy * (lift + 1.4 * s), 2.3 * s, C.accent, C.ink, 1.4); }
      // the bottle over the tube
      const pour = seg(p, 0.755, 0.785) * (1 - seg(p, 0.855, 0.875)); if (pour > 0.02) { const bx = top[0] + 6.5 * s, by = top[1] - 1.5 * s - (1 - pour) * 16 * s; at(bx, by, 4.25, () => { box(g, -2.6 * s, -1.5 * s, 5.2 * s, 9 * s, 3, alpha(oil, 0.8), C.ink, 1.4); box(g, -1 * s, -4 * s, 2 * s, 2.6 * s, 1, C.panel, C.ink, 1.3); }, g); if (p > 0.788 && p < 0.856) line(g, [[bx - 3.6 * s, by + 1.8 * s], [top[0] + 0.3 * s, top[1] + 1.2 * s], [top[0] - 0.8 * s, top[1] + 4 * s]], oil, 3.2); }
    }, g);
    if (a > 0.3) { const L = A[2] * 0.36, gx = A[0] + A[2] * 0.5, gy = A[1] + A[3] - 8 * z; line(g, [[gx - L, gy - Math.tan(th) * L], [gx + L, gy + Math.tan(th) * L]].map(([x, y]) => [x, Math.min(A[1] + A[3] - 3, y)]), C.muted, 3); }
    g.restore(); line(g, wide ? [[B[0], 14], [B[0], H - 12]] : [[12, B[1]], [W - 12, B[1]]], C.line, 1);
    // the stick in the hand: marks from the minimum to full
    const bx0 = B[0] + 22 * z, bw = B[2] - 44 * z, by = B[1] + B[3] * (wide ? 0.5 : 0.52), h = 17 * z, X = (v) => bx0 + bw * (v - min + 1.6) / (full - min + 3.1), in2 = o > 0.5;
    const first = p < 0.2, wiped = (p > 0.27 && p < 0.33) || (p > 0.725 && p < 0.89), r = p > 0.59 && p < 0.72 ? read(q) : q, e0 = X(min - 1.4), e1 = X(full + 0.75); fadeBox();
    function fadeBox() {
      const last = p > 0.92, al = in2 ? 1 : last ? 0.6 : 0.22; g.save(); g.globalAlpha *= al; box(g, e0, by - h / 2, e1 - e0, h, 4, mix(C.panel, C.ink, 0.42), C.ink, 1.4); disc(g, e1 + 9 * z, by, 12 * z, C.accent, C.ink, 1.5);
      if (in2 || last) { if (p < 0.28) { const w = seg(p, 0.2, 0.27), cut = lerp(e1, e0, w); g.save(); g.beginPath(); g.rect(e0, by - h, cut - e0, 2 * h); g.clip(); for (let i = 0; i < 15; i++) { const t = (i * 0.618) % 1, x = lerp(e0, e1 - 8, t); g.beginPath(); g.ellipse(x, by + (((i * 0.37) % 1) - 0.5) * h * 0.5, (7 + 13 * ((i * 0.71) % 1)) * z, h * (0.2 + 0.24 * ((i * 0.53) % 1)), 0, 0, 7); g.fillStyle = alpha(oil, 0.85); g.fill(); } g.restore(); if (w > 0 && w < 1) { box(g, cut - 4 * z, by - 17 * z, 26 * z, 34 * z, 7, mix(C.ink, C.panel, 0.15), C.muted, 1.4); for (let i = 0; i < 3; i++) line(g, [[cut + (2 + i * 7) * z, by - 11 * z], [cut + (4 + i * 7) * z, by + 11 * z]], C.muted, 1.2); } } else if (!wiped) { box(g, e0 + 1, by - h / 2 + 1, X(r) - e0 - 1, h - 2, 3, oil, null); line(g, [[X(r), by - h * 0.95], [X(r), by + h * 0.95]], C.ink, 2.4); } }
      for (let v = min; v <= full; v++) { const lim = v === min ? C.power : v === full ? C.hyd : C.ink; line(g, [[X(v), by + h / 2 + 2], [X(v), by + h / 2 + 9 * z]], lim, 2); label(g, String(v), X(v), by + h / 2 + 18 * z, { s: 13 * z, mono: true, w: 700, c: lim }); } g.restore();
    }
    const say = first && in2 ? ["لطخات: لا تقرأ", C.power] : in2 && p < 0.28 ? ["امسح", C.ink] : in2 && p > 0.4 && p < 0.5 ? ["حافة واضحة", C.hyd] : in2 && p > 0.62 && p < 0.72 ? ["قراءة كاذبة", C.power] : in2 && p > 0.91 && p < 0.96 ? ["حافة واضحة", C.hyd] : null; if (say) { T(say[0], (e0 + e1) / 2, by - h / 2, { at: "t", d: 16 * z, c: say[1], w: 700, s: T.fs * 1.1 }); }
    if (p > 0.62 && p < 0.72) cross(g, X(r), by - h / 2 - 9 * z, 7 * z, C); if ((p > 0.41 && p < 0.5) || p > 0.92) tick(g, X(r), by - h / 2 - 9 * z, 7 * z, C);
    if (p < 0.045 || (p > 0.33 && p < 0.37)) { T("حوض الزيت", cx - 6 * s, cy + 13 * s, { at: "b", d: 6 * z, c: C.ink }); T("مقياس المستوى", cx + 17 * s, cy - 22 * s, { at: "r", d: 12 * z, c: C.accent }); }
    if (p < 0.045) { T("الحد الأدنى", X(min), by + h / 2 + 24 * z, { at: "b", d: 6, c: C.power }); T("الامتلاء", X(full), by + h / 2 + 24 * z, { at: "b", d: 6, c: C.hyd }); }
    if (p > 0.54 && p < 0.71) T("أرض مائلة", A[0] + A[2] * 0.78, A[1] + A[3] - 26 * z, { at: "c", c: C.muted }); if (p > 0.77 && p < 0.86) T("أضف كوارتاً واحداً", A[0] + A[2] * 0.3, A[1] + 16 * z, { at: "c", c: C.accent }); if (p > 0.985) { T("أحكم الغطاء", cx + 17 * s, cy - 24 * s, { at: "lb", d: 14 * z, c: C.hyd }); }
  },
};
