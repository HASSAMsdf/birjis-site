// E162: which fuel may go into this tank. Five fuels in clear cups before a white card, in their real colours; each comes with its own nozzle to the filler opening. The placard decides: 100LL and 100 go in, 80 and 82UL are refused although they would fit, and the jet nozzle is too wide for the opening.
import { seg, ease, lerp, alpha, mix, split, z1, tags, line, poly, disc, box, pipe, curve, tick, cross, arrow, label } from "../draw.js";
export default {
  id: "fuel_match", kind: "flow", dur: 30,
  labels: { "أحمر": "Red", "أخضر": "Green", "أزرق": "Blue", "بنفسجي": "Purple", "بلون القش": "Straw", "اللوحة": "Placard", "فتحة التعبئة": "Filler opening", "الدرجة غير مطابقة": "Grade does not match", "الدرجة مطابقة": "Grade matches", "فوهة أعرض من الفتحة": "Nozzle too wide" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, W > H * 1.35 ? 0.52 : 0.42), z = z1(W, H), T = tags(g, W, H, C, env), wide = B[0] > 0;
    const F = [["80", "أحمر", "#D8343F", 0], ["100", "أخضر", "#2FA356", 1], ["100LL", "أزرق", "#3D8FE0", 1], ["82UL", "بنفسجي", "#8A54C8", 0], ["JET A", "بلون القش", "#DCCB86", 0]];
    const t0 = 0.17, dt = 0.155, k = p < t0 || p >= t0 + 5 * dt ? -1 : Math.floor((p - t0) / dt), u = k < 0 ? 0 : (p - t0 - k * dt) / dt, past = (i) => p > t0 + i * dt + dt * 0.55;
    // the cups before a white card
    const cw = A[2] / 5, ch = Math.min(A[3] * 0.56, cw * 1.35, 120), cy = A[1] + (wide ? A[3] * 0.5 - ch * 0.5 : 30 * z), card = "#F1EFE8";
    box(g, A[0] + 3, cy - ch * 0.12, A[2] - 6, ch * 1.2, 5, card, C.line, 1);
    F.forEach(([n, name, c, ok], i) => { const x = A[0] + cw * (i + 0.5), w = Math.min(cw * 0.3, ch * 0.32), y0 = cy + ch * 0.04, y1 = cy + ch * 0.96, on = k === i, X = (v, s) => x + s * lerp(w * 1.05, w * 0.78, v), fy = 0.26;
      poly(g, [[X(fy, -1), lerp(y0, y1, fy)], [X(fy, 1), lerp(y0, y1, fy)], [X(1, 1), y1], [X(1, -1), y1]], alpha(c, i === 4 ? 0.5 : 0.86), null); line(g, [[X(fy, -1), lerp(y0, y1, fy)], [X(fy, 1), lerp(y0, y1, fy)]], mix(c, "#1A1A1A", 0.35), 1.4); line(g, [[X(0, -1), y0], [X(1, -1), y1], [X(1, 1), y1], [X(0, 1), y0]], "#4A4E57", 2);
      line(g, [[X(0.36, -1) + w * 0.3, lerp(y0, y1, 0.36)], [X(0.8, -1) + w * 0.3, lerp(y0, y1, 0.8)]], alpha("#FFFFFF", 0.55), 2.4);
      if (on) box(g, x - cw * 0.42, cy - ch * 0.12, cw * 0.84, ch * 1.2, 5, null, C.accent, 3);
      label(g, n, x, y1 + ch * 0.12 + 13 * z, { s: Math.max(11, 13 * z), mono: true, w: 700, c: on ? C.accent : C.ink });
      if (past(i)) (ok ? tick : cross)(g, x, cy - ch * 0.12 - 2, 9 * z, C);
      if (p < t0 || on) T(name, x, y1 + ch * 0.12 + 24 * z, { at: "b", d: 6, c: C.ink, mw: cw * 1.02 }); });
    // the wing at the filler opening, cut open
    const s = Math.min(B[2] / 7.4, B[3] / 6.6), ox = B[0] + B[2] * 0.42, oy = B[1] + B[3] * 0.53, skin = mix(C.panel, C.struct, 0.6), P = (x, y) => [ox + x * s, oy + y * s], lv = k === 1 || k === 2 ? ease(seg(u, 0.42, 0.85)) : 0, col = k < 0 ? "#3D8FE0" : F[k][2];
    box(g, ox - 2.7 * s, oy, 6 * s, 2 * s, 4, mix(C.bg, C.panel, 0.7), C.muted, 1.4); if (lv > 0.01) { const h = 1.3 * s * lv; g.fillStyle = alpha(col, 0.8); g.fillRect(ox - 2.7 * s + 2, oy + 2 * s - h - 2, 6 * s - 4, h); }
    g.fillStyle = mix(C.bg, C.panel, 0.7); g.fillRect(ox - 0.42 * s, oy - 2, 0.84 * s, 5); for (const [a, b] of [[-3, -0.55], [0.55, 3.6]]) box(g, ox + a * s, oy - 0.16 * s, (b - a) * s, 0.3 * s, 2, skin, C.ink, 1.3); for (const q of [-1, 1]) box(g, ox + q * 0.55 * s - (q > 0 ? 0 : 0.14 * s), oy - 0.42 * s, 0.14 * s, 0.95 * s, 1, skin, C.ink, 1.2);
    // the placard beside the opening
    const [lx, ly] = P(1.35, -1.72), lw = 1.9 * s, lh = 1.3 * s; line(g, [[lx + lw / 2, ly + lh], [lx + lw / 2, oy - 0.16 * s]], C.muted, 1.4); box(g, lx, ly, lw, lh, 4, card, C.ink, 1.6); for (const [t, y, i] of [["100LL", 0.3, 2], ["100", 0.72, 1]]) { box(g, lx + lw * 0.09, ly + lh * (y - 0.16), lw * 0.16, lh * 0.32, 2, F[i][2]); label(g, t, lx + lw * 0.6, ly + lh * y + 1, { s: Math.max(11, lh * 0.27), mono: true, w: 700, c: "#1A1A1A" }); }
    // the nozzle: a band in the colour of its fuel, a spout, a hose
    if (k >= 0) { const jet = k === 4, ok = F[k][3], stop = ok ? 0.55 : jet ? -0.44 : -0.9, down = ease(seg(u, 0, 0.34)) * (1 - ease(seg(u, 0.88, 1))), ty = lerp(-2.6, stop, down), sw = (jet ? 0.78 : 0.3) * s, [nx, ny] = P(0, ty), dark = mix(C.panel, C.ink, 0.22), hy = ny - 2.0 * s;
      pipe(g, curve([[nx, hy + 4], [nx - 0.1 * s, hy - 0.45 * s], [nx - 0.9 * s, hy - 0.55 * s], [nx - 2.4 * s, hy + 0.2 * s], [wide ? B[0] + 6 : -10, hy + 1.1 * s]]), C, C.struct, 0, { w: 9 * z, bare: 1 });
      box(g, nx - sw, ny - 1.15 * s, 2 * sw, 1.15 * s, 1, mix(C.panel, C.struct, 0.85), C.ink, 1.4); box(g, nx - 0.62 * s, ny - 2.05 * s, 1.24 * s, 1.0 * s, 5, dark, C.ink, 1.5); box(g, nx - 0.62 * s, ny - 1.75 * s, 1.24 * s, 0.4 * s, 0, jet ? "#16171B" : col, C.ink, 1.2);
      if (ok && lv > 0.01 && lv < 0.99) { const yb = oy + 2 * s - 1.3 * s * lv; line(g, [[nx, ny], [nx, yb]], alpha(col, 0.95), sw * 1.1); }
      if (jet && down > 0.9) for (const q of [-1, 1]) line(g, [[nx + q * 0.4 * s, oy - 0.43 * s], [nx + q * 0.95 * s, oy - 0.43 * s]], C.power, 4);
      if (!jet && u > 0.24 && u < 0.9) line(g, [[nx + 0.68 * s, ny - 1.55 * s], [lx - 3, ly + lh * (k === 2 ? 0.3 : k === 1 ? 0.72 : 0.5)]], ok ? C.hyd : C.power, 2, { dash: [5, 4] });
      if (u > 0.36) T(jet ? "فوهة أعرض من الفتحة" : ok ? "الدرجة مطابقة" : "الدرجة غير مطابقة", ox + 0.3 * s, oy + 2 * s, { at: "b", d: 7, c: ok ? C.hyd : C.power, mw: 5.6 * s }); }
    if (p < t0) { T("فتحة التعبئة", ox, oy - 0.45 * s, { at: "t", d: 16 * z, lead: true, c: C.muted }); T("اللوحة", lx + lw / 2, ly, { at: "t", d: 6, c: C.ink }); }
  },
};
