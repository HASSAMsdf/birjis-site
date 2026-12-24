// P002: the period of recent experience looks back from today. The takeoffs and landings drift back as the days go; when they leave the period the passengers stay on the ground. Solo circuits bring them back. At night only full-stop landings at night count.
import { seg, segLin, lerp, alpha, mix, z1, tags, side, ground, line, arrow, disc, box, person, tick, cross, fade, sky } from "../draw.js";
// [the moment p on which it is flown (0 = already on the tape), its place on the tape at p = 0 in shares of the period behind today]
const OLD = [0.92, 0.71, 0.5], NEW = [0.5, 0.55, 0.6], days = (p) => 0.4 * seg(p, 0.17, 0.34) + 0.7 * segLin(p, 0.5, 0.66);
export default {
  id: "recent_landings", kind: "diagram", dur: 24,
  labels: { "داخل المدة": "Inside the period", "اليوم": "Today", "بداية المدة": "Start of the period", "خرجت من المدة": "Out of the period", "الركاب معك": "Passengers with you", "الركاب على الأرض": "Passengers stay", "منفرداً": "Solo", "هبوط حتى التوقف الكامل ليلاً": "Full-stop landings at night" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), night = seg(p, 0.82, 0.88), gy = H * 0.5, ty = H * 0.77, th = H * 0.15, x1 = W * 0.86, x0 = W * 0.27, d = days(p), X = (u) => x1 - u * (x1 - x0);
    sky(g, 0, 0, W, gy, C, { top: lerp(0.24, 0.06, night), low: lerp(0.4, 0.12, night) }); if (night > 0.1) fade(g, night, () => { for (let i = 0; i < 26; i++) disc(g, (i * 83.7 + 20) % W, (i * 37.3) % (gy * 0.8), i % 4 ? 0.8 : 1.3, C.ink); disc(g, W * 0.9, H * 0.09, 11 * z, C.ink); disc(g, W * 0.9 + 5 * z, H * 0.09 - 3 * z, 10 * z, mix(C.bg, C.ctrl, 0.08)); }); if (night < 0.9) fade(g, 1 - night, () => disc(g, W * 0.9, H * 0.09, 11 * z, C.accent));
    g.fillStyle = mix(C.panel, C.struct, 0.3); g.fillRect(0, gy, W, 5 * z);
    // the marks on the tape: age in shares of the period
    const marks = [...OLD.map((a) => a + d), ...NEW.map((q) => (p >= q + 0.045 ? 0.11 + d - days(q + 0.045) : -1))], inside = (a) => a >= 0 && a <= 1, n = marks.filter(inside).length;
    // the airplane: circuits alone, or with the passengers
    const len = Math.min(W * 0.46, H * 0.5), fly = NEW.findIndex((q) => p >= q && p < q + 0.05), solo = p > 0.4 && p < 0.66, up = fly >= 0 ? Math.sin(Math.PI * segLin(p, NEW[fly], NEW[fly] + 0.05)) : 0, ax = W * 0.36 - up * W * 0.05, ay = gy - ground(len) - up * H * 0.12; side(g, ax, ay, len, up * 5, C, { prop: true });
    const board = p < 0.4 ? 1 - seg(p, 0.27, 0.34) : seg(p, 0.68, 0.76) * (1 - seg(p, 0.86, 0.93)), ph = H * 0.155, door = ax + len * 0.02;
    disc(g, ax - len * 0.045, ay - len * 0.035, len * 0.021, C.accent); for (const i of [0, 1]) { const u = board, px = lerp(W * (0.79 + i * 0.11), door + (0.02 + i * 0.05) * len, u), a = 1 - seg(u, 0.75, 0.95); if (a > 0.02) fade(g, a, () => person(g, px, gy, ph, C, { face: -1, walk: u > 0.02 && u < 0.98 ? p * 240 : 0 })); if (u > 0.8) fade(g, seg(u, 0.8, 1), () => disc(g, ax + (0.012 + i * 0.05) * len, ay - len * 0.035, len * 0.021, C.hyd)); }
    if (board > 0.95 && n > 2) { tick(g, W * 0.84, gy - ph * 0.62, 12 * z, C); T("الركاب معك", W * 0.84, gy - ph * 0.62 - 12 * z, { at: "t", d: 5, c: C.hyd }); } if (board < 0.05 && (n < 3 || night > 0.5)) { cross(g, W * 0.695, gy - ph * 0.45, 9 * z, C); T("الركاب على الأرض", W * 0.82, gy - ph, { at: "t", d: 5, c: C.power, mw: W * 0.33 }); } if (solo) T("منفرداً", ax, ay - len * 0.16, { at: "t", d: 5, c: C.accent });
    // how many of them are inside the period now
    for (let i = 0; i < 3; i++) { const cx = W * 0.09 + i * 21 * z, cy = H * 0.09, on = night > 0.5 ? 0 : i < n; disc(g, cx, cy, 8 * z, on ? C.hyd : alpha(C.bg, 0.5), on ? C.hyd : C.muted, 2); }
    T("داخل المدة", W * 0.09 + 50 * z, H * 0.09, { at: "r", d: 6, c: C.ink });
    // the tape: the period from today backwards
    line(g, [[W * 0.02, ty], [W * 0.98, ty]], C.line, th); for (let i = 0; i < 40; i++) { const u = X((i - 6) * 0.055 + (d % 0.055)); if (u > W * 0.02 && u < x1) line(g, [[u, ty + th * 0.3], [u, ty + th * 0.48]], C.muted, 1.2); } box(g, x0, ty - th * 0.62, x1 - x0, th * 1.24, 7, alpha(night > 0.5 ? C.ctrl : C.hyd, 0.13), night > 0.5 ? C.ctrl : C.hyd, 2.4);
    marks.forEach((a) => { if (a < 0) return; const u = X(a); if (u < 6) return; const good = inside(a) && night < 0.5, c = good ? C.hyd : C.muted; fade(g, u < W * 0.12 ? segLin(u, 6, W * 0.12) : 1, () => { side(g, u, ty - th * 0.1, Math.min(44 * z, W * 0.115), 3, C, { fill: good ? mix(C.bg, C.hyd, 0.6) : mix(C.bg, C.struct, 0.3), edge: c }); }); if (night > 0.6 && inside(a)) line(g, [[u - 13 * z, ty + th * 0.18], [u + 13 * z, ty - th * 0.42]], C.ink, 2.6); });
    if (night < 0.6) arrow(g, x1, ty + th * 1.05, x0 + 4, ty + th * 1.05, p < 0.17 ? C.accent : C.muted, p < 0.17 ? 2.6 : 1.8, 9); line(g, [[x1, ty - th * 0.85], [x1, ty + th * 0.75]], C.accent, 3.4); T("اليوم", x1, ty - th * 0.85, { at: "t", d: 2, c: C.accent }); T("بداية المدة", x0, ty - th * 0.62, { at: "t", d: 3, c: C.ink });
    if (n < 3 && p < 0.5 && p > 0.3) T("خرجت من المدة", W * 0.14, ty + th * 0.55, { at: "b", d: 3, c: C.accent, mw: W * 0.25 }); if (night > 0.6) T("هبوط حتى التوقف الكامل ليلاً", (x0 + x1) / 2, ty + th * 1.02, { at: "c", c: C.ctrl });
  },
};
