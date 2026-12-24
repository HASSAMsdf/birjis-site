// P140: the turntable of AWH fig. 10-3 (p. 10-3 to 10-5): a pencil goes straight along a fixed ruler; on the still disc its trace is straight, on the disc that turns anticlockwise (the Earth from above the North Pole) the trace bends,
// and whoever stands on the disc sees it bend to his right. Then a climb: the wind about 2,000 ft up is 20 to 40 degrees to the right of the surface wind and stronger (PHAK p. 12-12); it turns back on the way down.
// Each round dial is the wind at its own height seen from above, north up: the solid arrow blows with the wind, the dashed one is the surface wind. The aircraft flies west (left), into the wind.
import { seg, lerp, alpha, mix, z1, tags, sky, side, ground, line, arrow, poly, disc, fade, at, tree, house, run, label, D2R } from "../draw.js";
export default {
  id: "turntable_wind", kind: "diagram", dur: 34,
  labels: { "قرص ساكن": "Disc stands still", "القرص يدور": "Disc turns", "مسطرة ثابتة": "Fixed ruler", "أثر القلم": "Pencil trace", "أنت هنا": "You are here", "إلى الأمام": "Straight ahead", "إلى اليمين": "To the right", "قرب الأرض": "Near the ground", "في الأعلى": "Higher up" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), two = seg(p, 0.54, 0.57), arc = (x, y, r, a, b, c, w) => { const q = []; for (let i = 0; i <= 20; i++) { const u = lerp(a, b, i / 20) * D2R; q.push([x + Math.sin(u) * r, y - Math.cos(u) * r]); } line(g, q, c, w); const e = q[20], t = b * D2R + (b > a ? 0 : Math.PI), h = Math.min(9 * z, r * 0.3), X = Math.cos(t), Y = Math.sin(t); poly(g, [[e[0] + X * h, e[1] + Y * h], [e[0] - Y * h * 0.6, e[1] + X * h * 0.6], [e[0] + Y * h * 0.6, e[1] - X * h * 0.6]], c); };
    if (two < 1) fade(g, 1 - two, () => {
      const cx = W / 2, cy = H * 0.5, R = Math.min(W * 0.36, H * 0.345), END = 64, s = p < 0.155 ? seg(p, 0.02, 0.12) : seg(p, 0.19, 0.31), spin = p < 0.155 ? 0 : END * s, ride = END * seg(p, 0.36, 0.45), on = seg(p, 0.45, 0.49), out = 1 - seg(p, 0.35, 0.39), ink = p < 0.155 ? 1 - seg(p, 0.143, 0.155) : 1;
      at(cx, cy, ride * D2R, () => {   // the eye stays in the room, then it turns with the disc
        at(0, 0, -spin * D2R, () => {
          disc(g, 0, 0, R, mix(C.panel, C.ctrl, 0.3), C.muted, 2.5 * z); for (const k of [0.36, 0.68]) disc(g, 0, 0, R * k, null, alpha(C.ctrl, 0.5), 1.2); for (let i = 0; i < 12; i++) { const a = i * 30 * D2R; line(g, [[Math.sin(a) * R * 0.1, -Math.cos(a) * R * 0.1], [Math.sin(a) * R, -Math.cos(a) * R]], alpha(C.ctrl, 0.35), 1); }
          poly(g, [[-7 * z, -R - 11 * z], [7 * z, -R - 11 * z], [0, -R + 2 * z]], C.accent);   // the mark on the rim
          if (on > 0) fade(g, on, () => line(g, [[0, -R * 0.14], [0, -R * 0.98]], C.ink, 2 * z, { dash: [5 * z, 5 * z] }));
          const q = []; for (let i = 0; i <= 40; i++) { const k = s * i / 40, a = (p < 0.155 ? 0 : END * k) * D2R; q.push([Math.sin(a) * R * k, -Math.cos(a) * R * k]); } if (s > 0.01) line(g, q, alpha(C.accent, ink), 4 * z);
          disc(g, 0, 0, 4.5 * z, C.struct, C.ink, 1.2);
        }, g);
        if (out > 0) fade(g, out, () => {   // the ruler that does not turn, and the pencil along its edge
          poly(g, [[1.5 * z, R * 0.16], [15 * z, R * 0.16], [15 * z, -R - 16 * z], [1.5 * z, -R - 16 * z]], alpha(C.struct, 0.55), C.ink, 1.2); for (let i = 1; i < 14; i++) line(g, [[1.5 * z, R * 0.16 - i * R * 0.092], [(i % 2 ? 5 : 8) * z, R * 0.16 - i * R * 0.092]], C.bg, 1);
          at(0, -R * s, -0.75, () => { poly(g, [[0, 0], [-4 * z, -10 * z], [4 * z, -10 * z]], C.ink); poly(g, [[-4 * z, -10 * z], [4 * z, -10 * z], [4 * z, -40 * z], [-4 * z, -40 * z]], C.accent, C.bg, 1); }, g);
        });
      }, g);
      const turning = p > 0.155 && p < 0.35; if (turning) for (const a of [-60, 60, 180]) arc(cx, cy, R + 12 * z, a, a - 34, C.sys, 2.6 * z);
      if (p < 0.35) { T("مسطرة ثابتة", cx + 15 * z, cy - R - 10 * z, { at: "r", d: 9 * z, mw: W * 0.34 }); T(turning ? "القرص يدور" : "قرص ساكن", cx, cy + R + 10 * z, { at: "b", d: 7 * z, c: turning ? C.sys : C.ink, w: 700 }); if (s > 0.98) { const a = -spin * 0.55 * D2R; T("أثر القلم", cx + Math.sin(a) * R * 0.45 - 4 * z, cy - Math.cos(a) * R * 0.45, { at: "l", d: 12 * z, c: C.accent, w: 700 }); } }
      if (on > 0.02) fade(g, on, () => { arc(cx, cy, R + 14 * z, 8, END - 6, C.accent, 3 * z); disc(g, cx, cy, 6 * z, C.ink); g.beginPath(); g.ellipse(cx, cy + 2 * z, 13 * z, 5.5 * z, 0, 0, 7); g.fillStyle = C.sys; g.fill(); disc(g, cx, cy, 5 * z, C.ink); T("أنت هنا", cx, cy + 8 * z, { at: "b", d: 8 * z }); T("إلى الأمام", cx - 8 * z, cy - R - 5 * z, { at: "l", d: 8 * z, mw: W * 0.3 }); const a = 36 * D2R; T("إلى اليمين", cx + Math.sin(a) * (R + 20 * z), cy - Math.cos(a) * (R + 20 * z), { at: "r", d: 6 * z, c: C.accent, w: 700, mw: W * 0.32 }); });
    });
    if (two > 0) fade(g, two, () => {
      const gy = H * 0.91, L = Math.min(96 * z, W * 0.27), up = seg(p, 0.69, 0.82), dn = seg(p, 0.86, 0.97), h = up - dn * 0.8, r = Math.min(H * 0.137, W * 0.15), X = W - r - 14 * z, x = Math.max(W * 0.27, X - r - 230 * z), y = lerp(gy - ground(L) + 1, H * 0.2, h), run0 = (up * 0.55 + dn * 0.45) * 1500 * z;
      sky(g, 0, 0, W, gy, C); g.fillStyle = mix(C.bg, C.hyd, 0.18); g.fillRect(0, gy, W, H - gy);
      for (let i = -3; i < 13; i++) { const u = run0 - (110 + i * 150) * z; if (u > -40 * z) fade(g, (X - r - 12 * z - u) / 30 / z, () => (i % 3 ? tree : house)(g, u, gy, 24 * z, C)); }
      run(g, -30 * z + run0, gy, x + L * 1.4, C, 6); run(g, run0 - 1500 * z - W * 0.35, gy, W * 0.5, C, 6);   // the runway it leaves, and the runway it comes back to
      side(g, x, y, L, h > 0.01 ? (dn > 0 ? -2 : 7 * seg(p, 0.69, 0.72) * (1 - seg(p, 0.8, 0.83))) : 0, C, { prop: true, flap: dn * 20 });
      const lit = h < 0.3 ? 0 : h < 0.72 ? 1 : 2; line(g, [[x + L * 0.66, y], [X - r - 4 * z, y]], alpha(C.ink, h > 0.05 ? 0.5 : 0), 1.4, { dash: [4, 5] });
      [0, 1, 2].forEach((i) => { const Y = H * (0.755 - i * 0.292), seen = i ? seg(up, i * 0.42 - 0.22, i * 0.42) : 1, a = i * 15, k = [0.5, 0.7, 0.9][i] * r, d = (90 + a) * D2R, v = [Math.sin(d), -Math.cos(d)]; if (seen < 0.02) return;
        fade(g, seen * (dn > 0.5 && i !== lit ? 0.45 : 1), () => { disc(g, X, Y, r, mix(C.panel, C.bg, 0.4), i === lit ? C.accent : C.muted, i === lit ? 3 * z : 1.5); label(g, "N", X, Y - r * 0.7, { s: Math.max(11, 12 * z), w: 700, mono: true, c: C.muted });
          if (i) line(g, [[X - r * 0.82, Y], [X + r * 0.82, Y]], alpha(C.ink, 0.75), 1.6 * z, { dash: [3, 4] }); arrow(g, X - v[0] * k, Y - v[1] * k, X + v[0] * k, Y + v[1] * k, C.sys, (2.6 + i) * z, 11 * z); if (i === 2) arc(X, Y, r * 0.62, 91, 90 + a - 9, C.accent, 2 * z); });
        if (i === lit && i !== 1) T(i ? "في الأعلى" : "قرب الأرض", X - r - 2 * z, up < 0.3 ? Y - r * 0.3 : y + 20 * z, { at: "l", d: 8 * z, c: C.sys, w: 700, mw: W * 0.3 }); });
    });
  },
};
