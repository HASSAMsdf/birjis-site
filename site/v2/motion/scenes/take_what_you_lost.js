// P294: the 172S panel with its displays, the three standby dials under them and the compass above. One case after another: the horizon and the heading card gone, the two tapes gone, both displays dark, the vacuum weak.
// Amber: where the lost reading is taken from now. Green: what is still good, so the eye stays on it. Every instrument tells the same flight (level, with a small slow swing), so the substitute shows what was lost.
import { cl, seg, lerp, alpha, mix, split, z1, tags, line, box, disc, poly, label, fade, horizon, dial, compass, screen, annun, path, arrow, PI2 } from "../draw.js";
const CASES = [[0.18, 0.345], [0.375, 0.545], [0.575, 0.745], [0.775, 1.1]];
export default {
  id: "take_what_you_lost", kind: "cockpit", dur: 28,
  labels: { "البوصلة": "Compass", "السرعة": "Airspeed", "الموقف": "Attitude", "الارتفاع": "Altitude" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), on = CASES.map(([a, b]) => seg(p, a, a + 0.02) * (1 - seg(p, b, b + 0.02))), [att, air, dark, vac] = on, wide = W / H > 1.35, k = Math.sin(p * PI2 * 4), pit = 2.2 * k, spd = 0.5 - 0.03 * k, alt = 0.5 + 0.045 * Math.sin(p * PI2 * 4 - 1.2);
    g.fillStyle = mix(C.bg, C.panel, 0.6); g.fillRect(0, 0, W, H);
    // ---- the places: compass, two displays, the lane for the arrows, three dials with their names
    const ch = cl(H * 0.085, 24, 34), lane = cl(H * 0.075, 16, 30), nm = T.fs + 7, room = H - ch - lane - nm - 22 * z, sh = room * (wide ? 0.54 : 0.555), R = Math.min((room - sh) / 2 - 2, W * 0.145), sw = Math.min(W * 0.455, sh * 1.75), gap = cl(W * 0.055, 18, 34), y0 = ch + 14 * z, mx = W / 2, x0 = mx - gap / 2 - sw, x1 = mx + gap / 2, cy = y0 + sh + 6 + lane + R, dx = Math.min(W * 0.33, R * 3.1), D = [mx - dx, mx, mx + dx];
    // ---- the compass above
    const cw = ch * 2.3, cx = mx - cw / 2, cY = 5; box(g, cx, cY, cw, ch, 6, "#000000", C.muted, 1.6); for (let i = -3; i <= 3; i++) if (i) line(g, [[mx + i * cw * 0.13, cY + ch * 0.62], [mx + i * cw * 0.13, cY + ch * 0.86]], C.ink, 1.3); label(g, "N", mx, cY + ch * 0.62, { s: Math.max(12, ch * 0.42), w: 700, mono: true, c: C.accent }); line(g, [[mx, cY + 1], [mx, cY + ch * 0.32]], C.ink, 2);
    // ---- the flight display: horizon, two tapes, heading card; the other one: a map
    const tw = sw * 0.17, ty = y0 + sh * 0.1, th = sh * 0.56, hr = sh * 0.17, hy = y0 + sh * 0.79, hx = x0 + sw / 2;
    screen(g, x0, y0, sw, sh, C); screen(g, x1, y0, sw, sh, C);
    fade(g, 1 - dark, () => {
      fade(g, 1 - att, () => { horizon(g, x0, y0, sw, sh, pit, 0, C, { r: 3 }); compass(g, hx, hy, hr, 0, C, { names: { N: "N", E: " ", S: " ", W: " " } }); });
      fade(g, 1 - air, () => [[x0 + 4, spd, 1], [x0 + sw - 4 - tw, alt, 2.6]].forEach(([x, v, n], i) => { g.save(); box(g, x, ty, tw, th, 2, alpha("#000000", 0.55), alpha(C.ink, 0.5), 1); g.beginPath(); g.rect(x, ty, tw, th); g.clip(); for (let j = -9; j < 10; j++) { const Y = ty + th / 2 + (j + (v - 0.5) * 9 * n) * th * 0.13; line(g, [[i ? x : x + tw, Y], [i ? x + tw * (j % 2 ? 0.28 : 0.5) : x + tw * (j % 2 ? 0.72 : 0.5), Y]], C.ink, 1.4); } g.restore(); box(g, x - 1, ty + th * 0.42, tw + 2, th * 0.16, 2, "#000000", C.ink, 1.3); line(g, [[x + tw * 0.25, ty + th / 2], [x + tw * 0.75, ty + th / 2]], C.ink, 2.2); }));
      const X = (a, b, w, h) => { for (const s of [-1, 1]) line(g, [[a - w, b - s * h], [a + w, b + s * h]], C.power, 3.4); };
      fade(g, att, () => { X(hx, ty + th * 0.5, sw * 0.24, th * 0.42); disc(g, hx, hy, hr, null, C.muted, 1.4); X(hx, hy, hr * 0.62, hr * 0.62); }); fade(g, air, () => { for (const x of [x0 + 4, x0 + sw - 4 - tw]) { box(g, x, ty, tw, th, 2, "#000000", C.muted, 1); X(x + tw / 2, ty + th / 2, tw * 0.36, th * 0.4); } });
      box(g, x1, y0, sw, sh, 3, mix("#000000", C.hyd, 0.2)); line(g, [[x1 + sw * 0.12, y0 + sh * 0.88], [x1 + sw * 0.5, y0 + sh * 0.56], [x1 + sw * 0.62, y0 + sh * 0.12]], C.accent, 2.4); poly(g, [[x1 + sw * 0.5, y0 + sh * 0.46], [x1 + sw * 0.5 + 6 * z, y0 + sh * 0.62], [x1 + sw * 0.5 - 6 * z, y0 + sh * 0.62]], C.ink);
      annun(g, "LOW VACUUM", hx, y0 + 12 * z, "caut", vac, C, { s: 12, mw: sw * 0.6 });
    });
    // ---- what stays good on the display
    const good = (x, y, w, h, a) => fade(g, a, () => box(g, x, y, w, h, 4, null, C.hyd, 3)); good(x0 - 3, y0 - 3, sw + 6, sh + 6, Math.max(seg(p, 0.03, 0.06) * (1 - seg(p, 0.165, 0.18)), vac * seg(p, 0.8, 0.83))); for (const x of [x0 + 4, x0 + sw - 4 - tw]) good(x - 2, ty - 2, tw + 4, th + 4, att); good(x0 + tw + 10, y0 + 3, sw - 2 * tw - 20, sh - 6, air);
    // ---- the standby dials: the middle one leans when its gyroscope slows down
    const lean = 27 * seg(p, 0.83, 0.94); dial(g, D[0], cy, R, spd, C, { ticks: 8, arcs: [[0.3, 0.75, C.hyd]], c: C.ink }); horizon(g, D[1] - R, cy - R, 2 * R, 2 * R, pit * (1 - vac), -lean, C, { r: R }); dial(g, D[2], cy, R, alt, C, { ticks: 10, a0: 90, a1: 450, c: C.ink });
    ["السرعة", "الموقف", "الارتفاع"].forEach((n, i) => label(g, env.t(n), D[i], cy + R + nm / 2 + 3, { s: T.fs, w: 600, c: (i === 1 ? att : air) + dark > 0.5 ? C.accent : C.muted, mw: dx - 6 })); label(g, env.t("البوصلة"), cx + cw + 8 * z, cY + ch / 2, { s: T.fs, w: 600, c: att + dark > 0.5 ? C.accent : C.muted, a: "left" });
    if (vac > 0.5) { const q = seg(p, 0.79, 0.82); fade(g, q, () => { label(g, "GYRO", D[1], cy + R * 0.56, { s: Math.max(12, R * 0.28), w: 700, mono: true, c: "#FFFFFF", bg: C.power }); disc(g, D[1], cy, R + 4, null, C.power, 3); }); }
    // ---- where the lost reading is taken from now
    const ring = (i, a) => fade(g, a, () => disc(g, D[i], cy, R + 4, null, C.accent, 3.6)), cring = (a) => fade(g, a, () => box(g, cx - 3, cY - 3, cw + 6, ch + 6, 8, null, C.accent, 3.4)), go = (q, u, k) => { if (u * k > 0.02) fade(g, k, () => { const r = path(q).part(0, u), a = r[r.length - 2], b = r[r.length - 1]; line(g, r, C.accent, 3); if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 4) arrow(g, ...a, ...b, C.accent, 3, 10); }); };
    const Y1 = y0 + sh + 6 + lane * 0.36, end = cy - R - 6, u1 = seg(p, 0.215, 0.265), u2 = seg(p, 0.25, 0.3), u3 = seg(p, 0.41, 0.47);
    go([[hx - sw * 0.16, ty + th * 0.8], [hx - sw * 0.16, Y1], [mx, Y1], [mx, end]], u1, att); go([[hx + hr * 0.8, hy], [mx, hy], [mx, cY + ch + 5]], u2, att); go([[x0 + 4 + tw / 2, ty + th * 0.92], [x0 + 4 + tw / 2, Y1], [D[0], Y1], [D[0], end]], u3, air); go([[x0 + sw - 4 - tw / 2, ty + th * 0.92], [x0 + sw - 4 - tw / 2, Y1], [D[2], Y1], [D[2], end]], u3, air);
    ring(1, Math.max(att * seg(p, 0.255, 0.27), dark * seg(p, 0.635, 0.65))); ring(0, Math.max(air * seg(p, 0.46, 0.475), dark * seg(p, 0.615, 0.63))); ring(2, Math.max(air * seg(p, 0.46, 0.475), dark * seg(p, 0.655, 0.67))); cring(Math.max(att * seg(p, 0.29, 0.305), dark * seg(p, 0.675, 0.69)));
  },
};
