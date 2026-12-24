// E133, two pictures. First a wire end-on with a ring of small compasses: they point to the earth's north until conventional current comes toward the viewer, then stand counterclockwise around the wire; reversed current turns them round.
// Then the same wire wound into the coil of a contactor: seen from the front the current in the turns runs to the right, so the north pole is at the top (right hand). The iron plunger is pulled in, the thick contact closes, the spring opens it again.
import { cl, seg, lerp, alpha, mix, z1, tags, line, arrow, disc, box, spring, label, path, PI2 } from "../draw.js";
const amp = (p) => seg(p, 0.05, 0.13) - 2 * seg(p, 0.24, 0.34), coil = (p) => seg(p, 0.5, 0.55) - seg(p, 0.84, 0.87), pull = (p) => seg(p, 0.655, 0.7) - seg(p, 0.86, 0.9);
export default {
  id: "compass_ring", kind: "diagram", dur: 23,
  labels: { "التيار نحوك": "Current toward you", "التيار يبتعد": "Current away", "المجال": "Field", "ملف": "Coil", "قلب من حديد": "Iron core", "تيار صغير": "Small current", "تيار كبير": "Large current", "النابض": "Spring", "المفتاح": "Switch" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), cu = "#B8652A";
    const needle = (x, y, r, dx, dy) => { const a = Math.atan2(dy, dx), c = Math.cos(a) * r * 0.78, s = Math.sin(a) * r * 0.78, k = 0.26; disc(g, x, y, r, C.panel, C.muted, 1.5); for (const [d, q] of [[1, C.ctrl], [-1, C.ink]]) { g.beginPath(); g.moveTo(x + d * c, y + d * s); g.lineTo(x - s * k, y + c * k); g.lineTo(x + s * k, y - c * k); g.closePath(); g.fillStyle = q; g.fill(); } disc(g, x, y, r * 0.09, C.bg); };
    if (p < 0.445) {
      const I = amp(p), A = Math.abs(I), x = W / 2, y = H / 2, R = Math.min(H * 0.385, W * 0.36), dir = I < 0 ? -1 : 1;
      for (let i = 1; i <= 4; i++) { const r = R * (0.3 + i * 0.175); if (A > 0.03) { g.beginPath(); g.arc(x, y, r, 0, PI2); g.strokeStyle = alpha(C.sys, A * (0.85 - i * 0.14)); g.lineWidth = (3.4 - i * 0.5) * z; g.stroke(); if (i % 2) for (const b of [0.2, 0.2 + PI2 / 3, 0.2 + 2 * PI2 / 3]) { const e = b + i, tx = Math.sin(e) * dir, ty = -Math.cos(e) * dir, X = x + Math.cos(e) * r, Y = y + Math.sin(e) * r; arrow(g, X - tx * 5 * z, Y - ty * 5 * z, X + tx * 7 * z, Y + ty * 7 * z, alpha(C.sys, A), 3 * z, 10 * z); } } }
      for (let i = 0; i < 8; i++) { const a = (i + 0.5) * PI2 / 8, X = x + Math.cos(a) * R, Y = y + Math.sin(a) * R; needle(X, Y, 20 * z, Math.sin(a) * I * 1.1, -Math.cos(a) * I * 1.1 - 0.16); }
      const w = 25 * z; disc(g, x, y, w, mix(C.panel, C.sys, 0.35), C.sys, 1.6); disc(g, x, y, w * 0.72, mix(cu, C.accent, A * 0.35), null); if (A > 0.05) { if (I > 0) disc(g, x, y, w * 0.24 * A, C.bg); else for (const d of [-1, 1]) line(g, [[x - w * 0.36 * A, y - d * w * 0.36 * A], [x + w * 0.36 * A, y + d * w * 0.36 * A]], C.bg, 4.5 * z); }
      if (A > 0.5) T(I > 0 ? "التيار نحوك" : "التيار يبتعد", x, y + w, { at: "b", d: 5, c: C.accent }); return;
    }
    // the contactor
    const I = coil(p), u = pull(p), x = W * 0.47, a = Math.min(52 * z, W * 0.16), y0 = H * 0.4, y1 = H * 0.7, n = 6, ph = (y1 - y0) / n, yt = H * 0.185, lift = (1 - u) * H * 0.07, yd = yt + 9 * z + lift;
    let k = 0; for (let i = 0; i < 40; i++) k += coil(0.445 + (p - 0.445) * (i + 0.5) / 40) * (p - 0.445) / 40; k *= 1100 * z;
    // field: out of the top, down outside, in at the bottom
    if (I > 0.03) for (const d of [-1, 1]) for (let i = 0; i < 3; i++) { if (u < 0.5 && i === 2) continue; const w = (24 + i * 23) * z, q = []; for (let j = 0; j <= 24; j++) { const t = j / 24 * Math.PI, m = (y0 + y1) / 2, hh = (y1 - y0) / 2 + (10 + i * 11) * z; q.push([x + d * (a * 0.3 + (a * 0.7 + w) * Math.sin(t)), m - Math.cos(t) * hh]); } line(g, q, alpha(C.sys, I * (0.55 + 0.35 * u)), (2 + u) * z); const e = path(q).at(0.5); arrow(g, e.x, e.y - 7 * z, e.x, e.y + 8 * z, alpha(C.sys, I), 2.6 * z, 10 * z); }
    // heavy terminals, disc, rod, core, spring
    const tx = a * 0.95; for (const d of [-1, 1]) { line(g, [[x + d * W * 0.42, yt], [x + d * tx * 0.55, yt]], cu, 13 * z, { cap: "butt" }); box(g, x + d * tx * 0.72 - 10 * z, yt - 11 * z, 20 * z, 22 * z, 4, mix(cu, C.ink, 0.25), C.ink, 1.3); }
    line(g, [[x, yd], [x, y1 + 20 * z + lift]], mix(C.struct, C.ink, 0.2), 6 * z); for (let i = 0; i < n; i++) line(g, [[x + a, y0 + ph * (i + 0.45)], [x - a, y0 + ph * (i + 0.95)]], mix(cu, C.bg, 0.6), ph * 0.45);
    const ct = y0 + 12 * z + lift, cb = y1 + 22 * z + lift; box(g, x - a * 0.42, ct, a * 0.84, cb - ct, 3, mix(C.struct, C.sys, 0.3 * I), C.ink, 1.5); box(g, x - a * 0.72, cb - 3 * z, a * 1.44, 8 * z, 2, mix(C.struct, C.ink, 0.2), C.ink, 1.2); for (const d of [-1, 1]) spring(g, x + d * a * 0.58, y1 + 3 * z, x + d * a * 0.58, cb - 3 * z, 4, 5 * z, C.muted, 1.8 * z);
    box(g, x - tx, yd, tx * 2, 9 * z, 3, mix(cu, C.ink, 0.3), C.ink, 1.3);
    if (u > 0.95) { const q = path([[x - W * 0.42, yt], [x - tx * 0.72, yt], [x - tx * 0.72, yd + 5 * z], [x + tx * 0.72, yd + 5 * z], [x + tx * 0.72, yt], [x + W * 0.42, yt]]), m = Math.round(q.len / (17 * z)); for (let i = 0; i < m; i++) { const e = q.at((i / m + p * 9) % 1); disc(g, e.x, e.y, 4.6 * z, C.accent, C.bg, 1); } }
    // thin circuit: switch, coil from the top turn to the bottom turn, back to the airframe
    const sx = 40 * z; line(g, [[8 * z, y0 - 24 * z], [sx - 16 * z, y0 - 24 * z]], cu, 2.6 * z); line(g, [[sx + 16 * z, y0 - 24 * z], [sx + 22 * z, y0 - 24 * z], [sx + 22 * z, y0 + 2 * z], [x - a, y0 + 2 * z]], cu, 2.6 * z);
    const on = seg(p, 0.49, 0.51) - seg(p, 0.835, 0.845), sa = (1 - on) * 0.6; line(g, [[sx - 15 * z, y0 - 24 * z], [sx - 15 * z + Math.cos(sa) * 30 * z, y0 - 24 * z - Math.sin(sa) * 30 * z]], C.ink, 3.4 * z); for (const d of [-1, 1]) disc(g, sx + d * 15 * z, y0 - 24 * z, 3.6 * z, C.ink);
    const run = [[8 * z, y0 - 24 * z], [sx + 22 * z, y0 - 24 * z], [sx + 22 * z, y0 + 2 * z], [x - a, y0 + 2 * z]]; for (let i = 0; i < n; i++) { const t = y0 + ph * i + 2 * z, q = [[x - a, t], [x + a, t + ph * 0.45]]; line(g, q, cu, ph * 0.5); if (I > 0.05) for (let j = 0; j < 4; j++) { const v = (j / 4 + k / (2 * a) / 1.4) % 1; disc(g, lerp(q[0][0], q[1][0], v), lerp(q[0][1], q[1][1], v), 2.7 * z, alpha(C.accent, I), alpha(C.bg, I), 0.8); } }
    const back = [[x - a, y1 + 1], [sx, y1 + 1], [sx, y1 + 22 * z]]; line(g, back, cu, 2.6 * z); for (let i = 0; i < 3; i++) line(g, [[sx - (13 - i * 4.5) * z, y1 + (22 + i * 5) * z], [sx + (13 - i * 4.5) * z, y1 + (22 + i * 5) * z]], C.ink, 2.2);
    if (I > 0.5) for (const q of [path(run), path(back)]) { const m = Math.max(2, Math.round(q.len / (20 * z))); for (let i = 0; i < m; i++) { const e = q.at((i / m + k / q.len) % 1); disc(g, e.x, e.y, 2.6 * z, C.accent); } }
    // poles, compass
    if (I > 0.3) { label(g, "N", x - a * 0.72, y0 - 11 * z, { s: 17 * z, w: 700, mono: true, c: C.ctrl, bg: C.bg }); label(g, "S", x - a * 0.98, y1 + 16 * z, { s: 17 * z, w: 700, mono: true, c: C.ink }); }
    const cx = Math.min(x + a + 100 * z, W - 26 * z), cy = (y0 + y1) / 2; needle(cx, cy, 20 * z, 0.12, I * 1.3 - 0.4);
    T.keep([x - a, y0, 2 * a, y1 - y0]); T.keep([cx - 21 * z, cy - 21 * z, 42 * z, 42 * z]); T.keep([x - tx, yt - 12 * z, 2 * tx, yd - yt + 24 * z]);
    if (p < 0.64) { T("تيار صغير", lerp(sx, x - a, 0.36), y0 + 4 * z, { at: "b", d: 6, c: C.accent }); }
    if (u > 0.9) T("تيار كبير", x, yt - 12 * z, { at: "t", d: 5, c: C.accent });
    if (p < 0.64 || p > 0.88) T("النابض", x + a * 0.8, y1 + 12 * z, { at: "r", d: 12, c: C.muted }); else T("قلب من حديد", x + a * 0.75, cb, { at: "r", d: 8 });
    if (p > 0.84) T("المفتاح", sx, y0 - 46 * z, { at: "t", d: 0 });
  },
};
