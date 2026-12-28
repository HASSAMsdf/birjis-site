// P283: the flight risk form as a weighbridge. Every answer drops a block beside the airplane, the needle climbs through three bands; writing an easier answer only empties the block on paper (dashed outline, a false needle);
// moving the flight to the morning really takes blocks away. Then another airplane: hardly a block, a low needle, and a nearly empty tank that no question asked about.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, side, ground, land, person, sun, line, disc, box, tick, cross, label, fade, poly, D2R } from "../draw.js";
const rnd = (i, k) => Math.abs(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1;
// name, points (relative height), when it falls, when it leaves (or shrinks), the points left of the easier answer. The seven blocks add up to the evening flight of the lesson (18), and what stays to its morning (5)
const B = [["نوم قصير", 2, 0.03, 0.555, 0], ["ليل", 3, 0.07, 0.535, 1], ["طقس متوسط", 3, 0.19, 9, 1], ["لست بخير", 2, 0.218, 0.565, 0], ["استعجال", 3, 0.246, 0.575, 1], ["يوم صعب", 3, 0.274, 0.595, 0], ["بلا إحاطة", 2, 0.302, 0.615, 0]];
export default {
  id: "points_on_the_scale", kind: "diagram", dur: 26,
  labels: { "نوم قصير": "Short sleep", "لست بخير": "Feeling off", "ليل": "Night", "نهار": "Daylight", "بلا استعجال": "No hurry", "طقس متوسط": "Middling weather", "طقس جيد": "Good weather", "استعجال": "Rush", "يوم صعب": "A bad day", "بلا إحاطة": "No briefing", "منخفض": "Low", "انتبه": "Exercise caution", "قلق": "Area of concern", "على الورقة فقط": "On paper only", "الوقود: لا سؤال عنه": "Fuel: not asked", "خزان ممتلئ": "Tank full" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), gy = H * 0.86, wide = W > H * 1.4, u = (gy - 40 * z) / 18.6, two = seg(p, 0.655, 0.7), swap = p > 0.677, day = seg(p, 0.53, 0.6), L = wide ? Math.min(W * 0.32, H * 0.75) : W * 0.47;
    g.fillStyle = mix(C.bg, C.ctrl, lerp(0.08, 0.32, day)); g.fillRect(0, 0, W, gy); if (day < 1) fade(g, 1 - day, () => { for (let i = 0; i < 26; i++) disc(g, rnd(i, 1) * W, rnd(i, 2) * H * 0.6, 1.1 * z, alpha(C.ink, 0.6)); }); if (day > 0) sun(g, W * 0.09, lerp(H * 0.6, H * 0.12, day), 9 * z, C);
    land(g, 0, gy, W, H - gy, C);
    // the platform, the post and the dial
    const px = wide ? W * 0.22 : W * 0.02, pw = wide ? W * 0.62 : W * 0.96, bx = px + pw * (wide ? 0.72 : 0.7), bw = pw * (wide ? 0.26 : 0.29), dx = wide ? W * 0.45 : W * 0.375, dr = Math.min(H * 0.29, W * 0.25), dy = H * 0.05 + dr;
    let sum = 0; const rows = B.map(([n, v, t, o, k]) => { const a = swap ? +!!k : seg(p, t + 0.02, t + 0.035), c = swap ? 1 : 1 - seg(p, o, o + 0.02) * (1 - k / v), h = v * (swap ? k / v : c) * a; sum += h; return [n, v, t, o, k, a, h]; });
    const cheat = !swap ? seg(p, 0.4, 0.425) * (1 - seg(p, 0.485, 0.505)) : 0, kick = rows.reduce((s, r) => s + (swap ? 0 : Math.exp(-Math.max(0, p - r[2] - 0.035) * 160) * (p > r[2] + 0.03)), 0), val = cl((sum - cheat * 9) / 30, 0, 1), pr = 2.2 * z * kick, top = gy - 9 * z + pr;
    const ang = (q) => (180 + 180 * q) * D2R, arc = (a, b, c) => { g.beginPath(); g.arc(dx, dy, dr * 0.83, ang(a), ang(b)); g.strokeStyle = c; g.lineWidth = dr * 0.3; g.lineCap = "butt"; g.stroke(); };
    line(g, [[bx - 9 * z, gy], [bx - 9 * z, dy + 11 * z], [dx, dy + 11 * z]], C.struct, 4 * z); arc(0, 0.329, mix(C.panel, C.hyd, 0.7)); arc(0.337, 0.663, mix(C.panel, C.caution, 0.75)); arc(0.671, 1, mix(C.panel, C.power, 0.75));
    const b = val < 0.333 ? 0 : val < 0.667 ? 1 : 2; box(g, dx - dr, dy, dr * 2, 24 * z, 5, C.bg, C.muted);
    const nd = (q, c, w, d) => line(g, [[dx, dy], [dx + Math.cos(ang(q)) * dr * 0.98, dy + Math.sin(ang(q)) * dr * 0.98]], c, w, d); if (cheat > 0) nd(cl(sum / 30, 0, 1), alpha(C.ink, 0.45), 2.4 * z, { dash: [5 * z, 4 * z] }); nd(val, C.ink, 3.4 * z); disc(g, dx, dy, 6 * z, C.ink); label(g, env.t(["منخفض", "انتبه", "قلق"][b]), dx, dy + 14.5 * z, { s: Math.max(12, 14 * z), w: 700, c: [C.hyd, C.caution, C.power][b] }); T.keep([dx - dr, dy - dr, dr * 2, dr + 25 * z]);
    box(g, px, gy - 9 * z + pr, pw, 7 * z, 2, mix(C.panel, C.struct, 0.8), C.muted, 1.4); for (const f of [0.08, 0.5, 0.92]) box(g, px + pw * f - 6 * z, gy - 2 * z, 12 * z, 7 * z, 1, C.struct);
    // the airplane on the platform; the second one rolls in from the left
    const go = seg(p, 0.945, 1), ax = px + pw * (wide ? 0.38 : 0.37), sx = swap ? ax - (1 - seg(p, 0.677, 0.715)) * W * 0.8 : ax + seg(p, 0.655, 0.677) * -W * 0.9, q = side(g, sx - go * pw * 0.07, top - ground(L), L, 0, C, { prop: p > 0.945, shell: swap ? 0.4 : 1 }) || {};
    // the stack of blocks
    let y = top; rows.forEach(([n, v, t, o, k, a, h]) => { if (h < 0.05) return; const fall = swap ? 1 : segLin(p, t, t + 0.035), oy = swap ? 0 : -(1 - fall * fall) * H * 0.5, hh = v * u * (h / (v * a)), e = cheat > 0 && /قصير|بخير|است|صعب/.test(n), Y = y - hh; y = Y; fade(g, swap ? two : a, () => { const f = lerp(1, 0, e ? cheat : 0); box(g, bx, Y + oy + 1, bw, hh - 2, 4, alpha(mix(C.panel, C.accent, 0.75), f), C.accent, 1.8); if (e && cheat > 0.5) { g.save(); g.setLineDash([5 * z, 4 * z]); box(g, bx, Y + 1, bw, hh - 2, 4, C.bg, C.accent, 2); g.restore(); } const nm = k && (swap || p > o + 0.01) ? (n === "ليل" ? "نهار" : o > 1 ? "طقس جيد" : "بلا استعجال") : n; if (hh > 12.5) label(g, env.t(nm), bx + bw / 2, Y + oy + hh / 2, { s: Math.min(T.fs, Math.max(11, hh * 0.7)), w: 700, c: e && cheat > 0.5 ? C.accent : C.bg, mw: bw - 6 }); }); });
    if (y < top) T.keep([bx, y, bw, top - y]);
    // the pilot with the form
    fade(g, 1 - seg(p, 0.935, 0.95), () => { const ppx = bx + bw + (wide ? 24 : 0) * z, qx = wide ? ppx + 18 * z : px + 9 * z; person(g, qx, wide ? gy : top, Math.min(52 * z, H * 0.2), C, { face: wide ? -1 : 1 }); });
    if (cheat > 0.5) T("على الورقة فقط", bx + bw / 2, y - 4 * z, { at: "t", d: 5, c: C.caution, w: 700 });
    if (swap && p > 0.73) { const fill = seg(p, 0.88, 0.935), tx = sx - go * pw * 0.07, ty = top - ground(L) - L * 0.2, tw = L * 0.42, th = Math.max(15, L * 0.13), a = seg(p, 0.73, 0.76); fade(g, a, () => { box(g, tx - tw / 2, ty - th, tw, th, 4, C.bg, fill > 0.9 ? C.hyd : C.power, 2.4); const lv = lerp(0.12, 0.94, fill); g.fillStyle = C.fuel; g.fillRect(tx - tw / 2 + 2.5, ty - 2.5 - (th - 5) * lv, tw - 5, (th - 5) * lv); line(g, [[tx, ty], [tx, ty + L * 0.045]], C.fuel, 2 * z); }); T(fill > 0.9 ? "خزان ممتلئ" : "الوقود: لا سؤال عنه", wide ? tx - tw / 2 : tx, wide ? ty - th / 2 : ty - th, { at: wide ? "l" : "t", d: 6, c: fill > 0.9 ? C.hyd : C.power, w: 700 }); if (p > 0.8 && fill < 0.9) cross(g, tx + tw / 2 + 14 * z, ty - th / 2, 9 * z, C); }
  },
};
