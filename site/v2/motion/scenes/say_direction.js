// E179: the elevator cable of the 172S has been changed. From the seat the wheel comes back freely and to its stop, and nobody looks at the tail. A second person at the tail says what he sees: the elevator goes down, and it should go up.
// Why: the two cables sit on each other's end of the horn. Put right, the whole check is made again, both ways; then his eye goes over the turnbuckles, and one has no wire (FAA-H-8083-31B p. 2-39 and 2-52). The cables are a drawing, not the aircraft's own run.
import { cl, seg, ease, lerp, alpha, mix, split, z1, tags, line, arrow, poly, disc, box, person, tick, cross, fade, at, label, D2R } from "../draw.js";
const { cos, sin, abs, min, max } = Math, pull = (p) => seg(p, 0.04, 0.11) - seg(p, 0.205, 0.23) + seg(p, 0.27, 0.34) - seg(p, 0.43, 0.46) + seg(p, 0.48, 0.52) - seg(p, 0.55, 0.57) + seg(p, 0.665, 0.7) - 2 * seg(p, 0.75, 0.79) + seg(p, 0.82, 0.84), swap = (p) => ease(seg(p, 0.58, 0.625)), bad = (p) => p < 0.6;
const parts = (W, H) => split(W, H, W / H > 1.35 ? 0.54 : 0.53), far = (p) => p < 0.215 || p >= 0.83;
export default {
  id: "say_direction", kind: "model", dur: 26, three: "aircraft", rect: (W, H) => parts(W, H)[0],
  labels: { "في المقصورة": "In the cabin", "عند الذيل": "At the tail", "حركة حرة": "Moves freely", "إلى المصدّ": "To the stop", "الاتجاه؟": "Direction?", "نزلت!": "It went down!", "ترتفع": "Goes up", "تنزل": "Goes down", "المطلوب": "Should go", "تسحبه العجلة": "Pulled by the wheel", "دفة الارتفاع": "Elevator", "مؤمّنة": "Safetied", "بلا سلك أمان": "No safety wire" },
  facts: [],
  view(p, C) {
    const e = 0.5 - 0.5 * pull(p) * (bad(p) ? -1 : 1), c = abs(pull(p)) < 0.1 ? C.accent : bad(p) ? C.power : C.hyd;
    if (far(p)) return { anim: { elevator: e }, ghost: "rest", glow: p < 0.5 ? { control_wheel: C.accent, elevator: C.muted } : { turnbuckle: C.accent, control_cable: C.muted }, cam: { fit: ["fuselage", "rudder"], dir: [0, 0.12, -1], k: 0.95, fov: 24 } };
    return { anim: { elevator: e }, glow: { elevator: c }, cam: { fit: ["horizontal_stabilizer", "elevator"], dir: [-0.55, 0.3, -1], k: 1, fov: 24, key: 2 } };
  },
  over(g, W, H, p, C, env) {
    const [A, B] = parts(W, H), wide = B[0] > 0, z = z1(W, H), T = tags(g, W, H, C, env), q = pull(p), wrong = bad(p), E = env.at("elevator", "L"), ltr = env.lang === "en";
    const fs = max(12, 14 * z), Lb = (t, x, y, c, mw, o) => label(g, env.t(t), x, y, { s: fs, w: 600, c, mw, ...o }), mark = (ok, x, y, r) => (ok ? tick : cross)(g, x, y, r * z, C);
    line(g, wide ? [[B[0], 12], [B[0], H - 12]] : [[12, B[1]], [W - 12, B[1]]], C.line, 1); T.keep(B);
    // the way the trailing edge goes, beside it
    if (!far(p) && E && abs(q) > 0.4 && (p < 0.44 || p > 0.66)) { const up = (q > 0) !== wrong, d = up ? -1 : 1, x = min(A[0] + A[2] - 26 * z, E[0] + A[2] * 0.3), y = E[1], c = wrong ? C.power : C.hyd, L = min(A[3] * 0.24, 60 * z); arrow(g, x, y + d * 6, x, y + d * L, c, 5, 14); if (wrong) { arrow(g, x, y - 8, x, y - L, C.muted, 3, 11); T("المطلوب", x, y - L, { at: "tl", d: 8 }); } }
    const cards = (k, tail) => fade(g, k, () => {
      const m = 10, w = wide ? B[2] - m * 2 : (B[2] - m * 3) / 2, h = wide ? (B[3] - m * 3) / 2 : B[3] - m * 2;
      let x, y; const card = (i, t, c) => { x = B[0] + m + (wide ? 0 : i * (w + m)); y = B[1] + m + (wide ? i * (h + m) : 0); box(g, x, y, w, h, 8, alpha(c, 0.07), c, 1.6); Lb(t, x + w / 2, y + 17 * z, c, w - 12, { w: 700 }); };
      const row = (i, t, ok) => { const Y = y + h - (1 - i) * 27 * z - 18 * z; Lb(t, x + w / 2 + (ltr ? 11 : -11) * z, Y, ok < 0 ? C.power : C.ink, w - 42 * z); const X = ltr ? x + 15 * z : x + w - 15 * z; if (ok) mark(ok > 0, X, Y, 8); else disc(g, X, Y, 8 * z, null, C.muted, 1.5); };
      // the seat: panel, wheel from the side, hand
      card(0, "في المقصورة", C.ctrl); const cy = y + h * 0.42, u = min(w * 0.2, h * 0.16), px = x + w / 2 - u * 1.6, wx = px + u * (1.25 + 0.75 * q); line(g, [[px, cy - u * 1.1], [px, cy + u * 1.1]], C.struct, 7 * z); line(g, [[px, cy], [wx, cy]], C.muted, 5 * z); line(g, [[wx + u * 0.12, cy - u * 0.72], [wx, cy], [wx + u * 0.12, cy + u * 0.72]], C.accent, 6 * z); if (abs(q) > 0.3) arrow(g, wx + (q > 0 ? 0.35 : 1.45) * u, cy, wx + (q > 0 ? 1.55 : 0.35) * u, cy, C.accent, 3.4, 10);
      row(0, "حركة حرة", +(p > 0.09)); row(1, "إلى المصدّ", +(p > 0.13));
      card(1, "عند الذيل", tail ? (wrong && q > 0.6 ? C.power : C.accent) : C.muted); if (!tail) { label(g, "?", x + w / 2, y + h * 0.5, { s: 34 * z, w: 700, mono: true, c: C.muted }); return; }
      const ph = h * 0.44, gx = x + w * 0.76, gy = y + h * 0.67, ey = gy - ph * 0.55, eu = min(w * 0.2, ph * 0.6), ex = gx - w * 0.17 - eu * 1.2; person(g, gx, gy, ph, C, { face: -1, vest: C.accent, reach: [gx - ph * 0.3, gy - ph * (0.62 + (wrong ? -1 : 1) * 0.26 * q)] });
      at(ex, ey, (wrong ? 1 : -1) * q * 24 * D2R, () => poly(g, [[0, -6 * z], [eu, 0], [0, 6 * z]], abs(q) < 0.1 ? C.accent : wrong ? C.power : C.hyd), g); poly(g, [[ex - 1, ey - 6 * z], [ex - 1, ey + 6 * z], [ex - eu * 1.4, ey]], mix(C.panel, C.struct, 0.7), C.muted, 1);
      if (abs(q) < 0.6) row(1, "الاتجاه؟", 0); else row(1, wrong ? "نزلت!" : q > 0 ? "ترتفع" : "تنزل", wrong ? -1 : 1);
    });
    if (p < 0.45) cards(1, p > 0.215); else if (p > 0.65 && p < 0.83) cards(seg(p, 0.65, 0.665), true);
    else if (p < 0.65) fade(g, seg(p, 0.45, 0.47) - seg(p, 0.64, 0.65), () => {
      // the two cables at the horn
      const hx = B[0] + B[2] * 0.6, hy = B[1] + B[3] * 0.54, a = min(B[3] * 0.27, B[2] * 0.2), L = B[2] * 0.33, s = swap(p), th = -(wrong ? -1 : 1) * q * 22 * D2R, end = (e) => [hx - e * a * sin(th), hy + e * a * cos(th)], x0 = B[0] + 8, lp = (u) => { const o = end(-1 + 2 * u); return [o[0] - sin(u * Math.PI) * a * 0.5, o[1]]; }, P = lp(1 - s), Q = lp(s), live = q > 0.3;
      const ca = (o, y, c, w) => line(g, [[x0, y], [hx - a * 1.7, y], [hx - a * 0.55, o[1]], o], c, w); ca(Q, hy + a, C.struct, 4 * z); ca(P, hy - a, C.accent, 5 * z);
      const ec = !live ? C.ink : wrong ? C.power : C.hyd; at(hx, hy, th, () => { poly(g, [[0, -a * 0.22], [L, 0], [0, a * 0.22]], mix(C.panel, ec, 0.6), ec, 1.6); line(g, [[0, -a], [0, a]], C.ink, 7 * z); }, g); disc(g, hx, hy, 6 * z, C.bg, C.ink, 2); for (const [o, c] of [[P, C.accent], [Q, C.struct]]) disc(g, ...o, 6 * z, c, C.bg, 1.5);
      if (live) { arrow(g, x0 + 62 * z, hy - a - 11 * z, x0 + 8, hy - a - 11 * z, C.accent, 3.6, 11); const d = wrong ? 1 : -1; arrow(g, hx + L * 1.03, hy, hx + L * 1.03, hy + d * a * 0.9, ec, 4, 12); }
      Lb("تسحبه العجلة", x0 + 4, hy - a - 29 * z, C.accent, B[2] * 0.45, { a: "left" }); Lb("دفة الارتفاع", hx + L * 0.55, hy + (wrong ? -1 : 1) * a * 0.75, C.ink, B[2] * 0.36);
      if (s === 1 || !s) mark(s, hx - a * (s ? 1.1 : 1.95), hy, 12);
    });
    else fade(g, seg(p, 0.835, 0.85), () => {
      // two turnbuckles, and the lens that goes along them
      const w = B[2] * 0.6, cx = B[0] + B[2] * 0.4, h = min(B[3] * 0.1, 15 * z), Y = [B[1] + B[3] * 0.24, B[1] + B[3] * 0.7], wire = seg(p, 0.955, 0.985);
      Y.forEach((y, i) => { line(g, [[B[0] + 6, y], [B[0] + B[2] - 6, y]], C.struct, 4 * z); line(g, [[cx - w * 0.36, y], [cx + w * 0.36, y]], C.ink, 6 * z); box(g, cx - w * 0.24, y - h, w * 0.48, h * 2, h * 0.7, mix(C.panel, C.struct, 0.85), C.ink, 1.5); disc(g, cx, y, h * 0.32, C.bg, C.ink, 1.2);
        const k = i ? wire : 1, n = 60, f = (e) => { const r = []; for (let j = 0; j <= n * k; j++) { const u = j / n; r.push([cx + (u - 0.5) * w * 0.7, y + e * sin(u * 22) * h * (0.45 + 0.75 * cl(1 - abs(u - 0.5) * 2.6, 0, 1))]); } return r; }; if (k > 0.02) for (const e of [-1, 1]) line(g, f(e), C.accent, 1.8 * z);
        const X = B[0] + B[2] * 0.86; if (p > (i ? 0.92 : 0.875)) { const ok = k === 1; mark(ok, X, y - 15 * z, 10); Lb(ok ? "مؤمّنة" : "بلا سلك أمان", X, y + 14 * z, ok ? C.hyd : C.power, B[2] * 0.27); } });
      const t = seg(p, 0.885, 0.915), r = min(B[3] * 0.19, w * 0.2), lx = cx + w * (0.2 - 0.3 * seg(p, 0.85, 0.88) + 0.12 * t), ly = lerp(Y[0], Y[1], t), o = 1 - seg(p, 0.945, 0.955); if (o > 0) { g.globalAlpha *= o; disc(g, lx, ly, r, null, C.ink, 3); line(g, [[lx + r * 0.73, ly + r * 0.73], [lx + r * 1.4, ly + r * 1.4]], C.ink, 5); }
    });
  },
};
