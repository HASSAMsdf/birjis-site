// E152: the same propeller makes one turn four times: in something solid, in fast flight, in a slow climb, standing still. The tip draws its track, the bars keep the distance,
// and the circle shows the blade cut across with the air that comes to it (blade angle fixed, angle of attack = what the slip leaves open). The aircraft goes to the left.
import { cl, seg, lerp, alpha, mix, tags, head, poly, disc, line, arrow, box, fade, label, PI2 } from "../draw.js";
const A0 = [0.01, 0.22, 0.45, 0.67], A1 = [0.14, 0.36, 0.59, 0.82], ADV = [1, 0.82, 0.5, 0], NM = ["لو كان الهواء صلباً", "طيران سريع", "صعود بطيء", "واقفة على المدرج"], SH = ["صلب", "سريع", "بطيء", "واقفة"], TB = 0.62;
export default {
  id: "one_turn_advance", kind: "model", dur: 26,
  labels: { "لو كان الهواء صلباً": "If the air were solid", "طيران سريع": "Fast flight", "صعود بطيء": "Slow climb", "واقفة على المدرج": "Standing on the runway", "صلب": "Solid", "سريع": "Fast", "بطيء": "Slow", "واقفة": "Still", "الانزلاق": "Slip", "الخطوة الهندسية": "Geometric pitch", "زاوية الهجوم": "Angle of attack", "الهواء": "Air", "أربع لفات متساوية": "Four equal turns", "الشفرة": "Blade" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const T = tags(g, W, H, C, env), end = p > 0.875, i = p < 0.205 ? 0 : p < 0.435 ? 1 : p < 0.655 ? 2 : 3, u = cl((p - A0[i]) / (A1[i] - A0[i]), 0, 1), a = ADV[i], wide = W / H > 1.35, e = seg(p, 0.875, 0.93);
    head(g, env.t(end ? "أربع لفات متساوية" : NM[i]), W, C, { c: i === 0 && !end ? C.muted : C.ink });
    // ---- the lane: one turn on its way to the left
    const lh = H * (wide ? 0.46 : 0.42), cy = 32 + lh / 2, R = lh * 0.41, xs = W * (wide ? 0.72 : 0.76), G = W * (wide ? 0.5 : 0.62), th = u * PI2, x = xs - a * G * u, k = R / 60;
    g.save(); g.beginPath(); g.rect(0, 30, W, lh); g.clip(); g.fillStyle = i ? alpha(C.ctrl, 0.07) : alpha(C.accent, 0.1); g.fillRect(0, 30, W, lh);
    if (!i) for (let n = 0; n < 9; n++) line(g, Array.from({ length: 13 }, (_, m) => [W * m / 12, 30 + lh * (n + 0.5) / 9 + 3 * Math.sin(m * 1.7 + n * 2.3)]), alpha(C.accent, 0.28), 1.2);
    else for (let n = 0; n < 26; n++) { const v = (n * 0.618 + p * (3 + 9 * (1 - a))) % 1, y = 30 + lh * ((n * 0.271 + 0.07) % 1), X = lerp(-10, W + 10, v), wake = X > x && Math.abs(y - cy) < R ? 1 + 1.6 * (1 - a) : 0.6; line(g, [[X, y], [X + 11 * wake * k, y]], alpha(C.ctrl, 0.3 + 0.2 * wake), 2); }
    line(g, [[xs, 30], [xs, 30 + lh]], C.muted, 1.4, { dash: [4, 4] }); line(g, [[xs - G, 30], [xs - G, 30 + lh]], C.accent, 1.8, { dash: [6, 4] });
    // the nose behind the propeller
    poly(g, [[x + 6 * k, cy - 15 * k], [x + 24 * k, cy - 27 * k], [W + 60, cy - 34 * k], [W + 60, cy + 40 * k], [x + 26 * k, cy + 33 * k], [x + 6 * k, cy + 15 * k]], C.panel, C.muted, 1.8);
    // the track of both tips so far
    for (const s of [-1, 1]) { const q = []; for (let n = 0; n <= 60 * u; n++) { const t = n / 60 * PI2; q.push([xs - a * G * n / 60, cy + s * R * Math.cos(t)]); } if (q.length > 1) line(g, q, s < 0 ? C.accent : alpha(C.accent, 0.4), s < 0 ? 3 : 1.8); }
    // at the end: where the fast and the slow turn had brought the propeller
    if (end) for (const n of [1, 2]) for (const s of [-1, 1]) { const X = xs - ADV[n] * G; poly(g, [[X - 5 * k, cy], [X - 2 * k, cy + s * R], [X + 5 * k, cy]], alpha(C.accent, 0.8 * e)); }
    // the blades edge on, the spinner
    const c = Math.cos(th), w = 5.5 * k; for (const s of [-1, 1]) poly(g, [[x - w, cy], [x - w * 0.5, cy + s * R * c * 0.7], [x, cy + s * R * c], [x + w * 0.8, cy + s * R * c * 0.7], [x + w, cy]], s < 0 ? C.ink : C.struct, C.bg, 1); poly(g, [[x + 7 * k, cy - 13 * k], [x - 6 * k, cy - 10 * k], [x - 17 * k, cy], [x - 6 * k, cy + 10 * k], [x + 7 * k, cy + 13 * k]], C.struct, C.ink, 1.6); g.restore();
    if (i && !end && u > 0.93) line(g, [[xs - G + 3, cy + R * 0.46], [x - 8 * k, cy + R * 0.46]], C.sys, 3);
    // ---- the bars: what each turn gave
    const by = 30 + lh + 16, bh = H - by - 10, lw = Math.min(bh * 0.98, W * 0.36), bx1 = W - lw - 24, bx0 = 14, nw = 46, full = bx1 - nw - bx0, rh = bh / 4, xe = bx1 - nw - full;
    for (let n = 0; n < 4; n++) { const y = by + rh * (n + 0.5), v = end ? 1 : n < i ? 1 : n === i ? u : 0, h = rh * 0.46, on = end || n === i; label(g, env.t(SH[n]), bx1 - nw / 2 + 4, y, { s: 12.5, w: on ? 700 : 400, c: n > i ? C.muted : C.ink }); box(g, xe, y - h / 2, full, h, 3, null, alpha(C.muted, 0.5), 1); if (v <= 0) continue;
      g.fillStyle = n ? C.accent : C.muted; g.fillRect(bx1 - nw - full * ADV[n] * v, y - h / 2, full * ADV[n] * v, h); const sl = seg(v, 0.86, 1); if (n && sl > 0) { g.fillStyle = alpha(C.sys, 0.62 * sl); g.fillRect(xe, y - h / 2, full * (1 - ADV[n]), h); } }
    line(g, [[xe, by - 4], [xe, by + bh]], C.accent, 1.8, { dash: [6, 4] });
    // ---- the circle: the blade cut across. It moves up with the turning and left with the aircraft
    const r = lw / 2, ox = W - 12 - r, oy = by + bh / 2, m = r / 62, al = Math.atan(Math.tan(TB) * lerp(i ? ADV[i - 1] : 1, a, seg(p, A0[i], A0[i] + 0.05))), dir = (t, d) => [ox - Math.sin(t) * d, oy - Math.cos(t) * d];
    disc(g, ox, oy, r, C.panel, C.muted, 2); g.save(); g.beginPath(); g.arc(ox, oy, r - 1, 0, PI2); g.clip(); line(g, [[ox, oy - r], [ox, oy + r]], C.muted, 1.2, { dash: [3, 4] });
    if (TB - al > 0.02) { const [e, f] = [-Math.PI / 2 - TB, -Math.PI / 2 - al]; g.beginPath(); g.moveTo(ox, oy); g.arc(ox, oy, 52 * m, e, f); g.closePath(); g.fillStyle = alpha(C.sys, 0.4); g.fill(); }
    const S = (t, q) => { const d = dir(TB, t * m); return [d[0] - Math.cos(TB) * q * m, d[1] + Math.sin(TB) * q * m]; }, sec = []; for (let n = 0; n <= 12; n++) { const t = 1 - n / 12; sec.push(S(lerp(-34, 34, t), 21 * Math.pow(1 - t, 0.75) * Math.pow(t, 0.42))); } sec.push(S(-34, 0), S(34, -1.5)); line(g, [S(-34, 0), S(60, 0)], C.ink, 1.4, { dash: [4, 3] }); poly(g, sec, C.struct, C.ink, 1.8);
    for (const v of end ? [1, 2, 3] : [0]) { const t = v ? Math.atan(Math.tan(TB) * ADV[v]) : al; arrow(g, ...dir(t, 60 * m), ...dir(t, 20 * m), v === 1 || v === 2 ? alpha(C.ctrl, 0.7 * e) : C.ctrl, 3, 9); } g.restore();
    // names
    if (e > 0.6) for (const n of [1, 2, 3]) T(SH[n], xs - ADV[n] * G - 6 * k, cy - R * 0.62, { at: n < 3 ? "r" : "l", d: 14 * k, c: n < 3 ? C.accent : C.ink });
    T.keep([bx0, by - 4, full, bh]); T.keep([ox - r * 0.6, oy - r, r * 1.2, 2 * r]); T("الهواء", ox + r * 0.42, oy - r * 0.55, { at: "c", c: C.ctrl, bg: alpha(C.panel, 0.85) }); if (i === 0 || end) T("الخطوة الهندسية", (xs + xs - G) / 2, 30 + lh - 13, { at: "c", c: C.accent }); if (i && TB - al > 0.2) T("زاوية الهجوم", ox, oy + r * 0.7, { at: "c", c: C.sys, bg: alpha(C.panel, 0.85) });
    if (i && !end && u > 0.93) T("الانزلاق", xs - G + G * (1 - a) / 2 - (i === 1 ? G * 0.2 : 0), cy + (i === 3 ? 0 : R * 0.72), { at: "c", c: C.sys });
  },
};
