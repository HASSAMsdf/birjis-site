// P282: one trip from the side, right to left. PAVE hangs a letter on each hazard (perceive); the moon ties three of them together, the friend pulls and the pilot says "probably" (process, CARE); then the night itself is
// changed for a morning and three letters fall at once, the route is lifted, the friend gets a message and the light breeze is accepted (perform, TEAM). In the air a cloud grows over the hills and the circle starts again.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, side, ground, land, run, house, person, cloud, sun, poly, at, line, arrow, disc, box, badge, tick, label, fade, path, curve } from "../draw.js";
const LST = { "أدرك": "PAVE", "حلّل": "CARE", "نفّذ": "TEAM" }, h1 = (i, k) => Math.abs(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1;
// the word of the moment, and which letters of its list are lit
const NOW = [[0, "أدرك", "PAVE"], [0.16, "حلّل", "C"], [0.32, "حلّل", "CARE"], [0.47, "نفّذ", "E"], [0.63, "نفّذ", "MA"], [0.79, "أدرك", "V"], [0.885, "حلّل", "A"], [0.92, "نفّذ", "E"]];
export default {
  id: "night_to_morning", kind: "flight", dur: 26,
  labels: { "أدرك": "Perceive", "حلّل": "Process", "نفّذ": "Perform", "يوم طويل": "A long day", "ضوء معطل": "Light out", "تلال مظلمة": "Dark hills", "صديق ينتظر": "A friend waits", "الليل يجمعها": "The night ties them", "غالباً بخير": "Probably okay", "بديل: الصباح": "Alternative: morning", "الضغط": "The pressure", "الصباح": "Morning", "سأتصل حين أصل": "I'll call when I arrive", "نسيم خفيف": "Light breeze", "سحب تنمو": "Clouds building" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), gy = H * 0.83, L = Math.min(W * 0.2, H * 0.3), day = seg(p, 0.48, 0.56), hh = H * 0.33, ax = W * 0.77, ay = gy - ground(L), px = W * 0.94, fx = W * 0.07, hx = W * 0.44, htop = gy - hh * 0.86;
    let k = 0; while (k < 7 && p >= NOW[k + 1][0]) k++; const [t0, word, lit] = NOW[k];
    // sky, stars, moon, sun
    g.fillStyle = mix(C.bg, C.ctrl, lerp(0.07, 0.42, day)); g.fillRect(0, 0, W, gy); if (day < 1) fade(g, 1 - day, () => { for (let i = 0; i < 40; i++) disc(g, h1(i, 1) * W, h1(i, 2) * gy * 0.75, 1.1 * z, alpha(C.ink, 0.6)); });
    const mx = W * 0.2, my = H * 0.24 + day * H * 0.75; if (day < 0.98) { disc(g, mx, my, 15 * z, mix(C.ink, C.bg, 0.1)); disc(g, mx + 7 * z, my - 4 * z, 13 * z, mix(C.bg, C.ctrl, 0.07)); } if (day > 0) sun(g, W * 0.2, lerp(gy, H * 0.25, day), 12 * z, C);
    poly(g, curve([[0.2, 0], [0.27, 0.42], [0.33, 0.5], [0.39, 0.84], [0.44, 0.88], [0.5, 0.6], [0.56, 0.55], [0.66, 0]].map(([a, b]) => [a * W, gy - b * hh])), mix(C.bg, C.hyd, lerp(0.1, 0.42, day)), alpha(C.hyd, 0.35)); land(g, 0, gy, W, H - gy, C); run(g, W * 0.66, gy, W * 0.33, C, 5 * z); run(g, 0, gy, W * 0.17, C, 5 * z);
    house(g, W * 0.15, gy, 24 * z, C); if (day < 0.5) box(g, W * 0.15 - 4 * z, gy - 11 * z, 8 * z, 7 * z, 1, C.accent);
    // the route: low over the crests, then lifted
    const lift = seg(p, 0.64, 0.7), yr = lerp(htop - 9 * z, H * 0.335, lift), R = path(curve([[ax, ay], [W * 0.68, lerp(gy - hh * 0.35, H * 0.52, lift)], [W * 0.57, yr + 10 * z], [hx, yr], [W * 0.3, yr + 6 * z], [W * 0.17, gy - hh * 0.4], [W * 0.09, ay]], 8));
    line(g, R.part(0, 1), p > 0.63 ? alpha(C.accent, p < 0.79 ? 0.9 : 0.4) : alpha(C.ink, 0.45), 2 * z, { dash: [6 * z, 6 * z] });
    // the breeze at the other end, accepted
    if (p > 0.7) { const x = W * 0.225; line(g, [[x, gy], [x, gy - 26 * z]], C.muted, 2 * z); at(x, gy - 24 * z, 0.75, () => poly(g, [[0, -4 * z], [20 * z, -2 * z], [20 * z, 2 * z], [0, 4 * z]], C.sys), g); }
    if (p < 0.785) person(g, px, gy, 40 * z, C, { face: -1 }); person(g, fx, gy, 36 * z, C, { reach: [fx + 12 * z, gy - (31 + (p < 0.66) * 4 * Math.sin(p * 170)) * z] });
    // the airplane: parked, then the last round: out, a cloud, back to where it came from
    const out = seg(p, 0.79, 0.88), grow = seg(p, 0.83, 0.9), back = seg(p, 0.925, 1), UO = 0.33, e0 = R.at(UO), S = path(curve([[e0.x, e0.y], [W * 0.59, H * 0.36], [W * 0.63, H * 0.34], [W * 0.75, H * 0.6], [ax + W * 0.03, ay]])); const q = back > 0 ? S.at(back) : R.at(out * UO), f = lerp(1, -1, seg(back, 0, 0.25));
    if (grow > 0) for (const [dx, dy, w] of [[0, 0, 125], [-0.09, 0.05, 95]]) cloud(g, W * 0.37 + dx * W, H * 0.4 + dy * H - 14 * z * grow, w * z * (0.4 + 0.6 * grow), C, { c: alpha(mix(C.bg, C.ink, 0.5), 0.9 * grow) });
    if (out > 0) line(g, R.part(0, out * UO), back > 0 ? alpha(C.muted, 0.7) : C.accent, 3 * z); line(g, S.part(0, back), C.accent, 3 * z); g.save(); g.translate(q.x, q.y); g.scale(f || 0.1, 1); side(g, 0, 0, L, out > 0.02 && back < 0.02 ? 7 * (1 - seg(p, 0.86, 0.89)) : 0, C, { prop: p > 0.79 }); g.restore();
    // the header: the word and the letters of its list
    const cx = W / 2, wy = Math.max(13, 15 * z), by = wy + 25 * z, bw = 21 * z, all = LST[word]; T.keep([cx - 2.4 * bw, 0, 4.8 * bw, by + 13 * z]); label(g, env.t(word), cx, wy, { s: T.fs + 3, w: 700, c: C.accent, bg: alpha(C.bg, 0.85) });
    [...all].forEach((c, i) => { const o = k === 0 ? p > 0.02 + 0.03 * i : lit.includes(c) && p > t0 + 0.01, X = cx + (i - 1.5) * bw * 1.12; box(g, X - bw / 2, by - bw / 2, bw, bw, 4, o ? C.accent : C.bg, o ? C.accent : C.muted, 1.4); label(g, c, X, by, { s: 13 * z, w: 700, mono: true, c: o ? C.bg : C.muted }); });
    // the hazards, each with its letter
    const gone = [0.54, 0.555, 0.57, 0.7], B = [["P", px, gy - 58 * z, "يوم طويل"], ["A", ax - 4 * z, ay - L * 0.17 - 17 * z, "ضوء معطل"], ["V", hx, htop - 21 * z, "تلال مظلمة"], ["E", fx, gy - 53 * z, "صديق ينتظر"]], tie = (p > 0.17) * (1 - seg(p, 0.32, 0.35) * 0.7) * (1 - seg(p, 0.47, 0.49)), big = seg(p, 0.17, 0.25);
    if (tie > 0) for (const i of [0, 1, 2]) line(g, [[mx, my], [lerp(mx, B[i][1], big), lerp(my, B[i][2], big)]], alpha(C.caution, 0.75 * tie), 2.4 * z);
    B.forEach(([c, x, y, n], i) => { const a = seg(p, 0.02 + i * 0.03, 0.04 + i * 0.03), ok = seg(p, gone[i], gone[i] + 0.02), off = i < 3 ? seg(p, 0.625, 0.645) : seg(p, 0.77, 0.79); if (a <= 0 || off >= 1) return; const r = (10.5 + (i < 3 ? 5 * big : 4 * seg(p, 0.33, 0.38))) * z * a; fade(g, 1 - off, () => { if (ok < 0.5) { disc(g, x, y, r * 1.45, alpha(C.caution, 0.2 * (0.4 + big))); badge(g, c, x, y, r, C, C.caution); } else tick(g, x, y, r, C); }); T.keep([x - r, y - r, 2 * r, 2 * r]);
      if (k === 0 && a > 0.5) T(n, x, i === 0 || i === 3 ? gy + 6 * z : y, { at: i === 1 ? "lt" : i === 2 ? "t" : "b", d: i === 1 || i === 2 ? r + 4 : 4, c: C.caution, w: 700 }); });
    if (k === 1) T("الليل يجمعها", mx, my, { at: "bl", d: 20 * z, c: C.caution, w: 700 });
    // the reality question: the bubble, who pushes, and the other way
    const bub = (t, x, y, tx, ty, c) => { line(g, [[x, y], [tx, ty]], c, 2.4 * z); const m = T(t, x, y, { at: "c", w: 700, c, bg: C.bg }); if (m) box(g, m[0] - 4, m[1] - 2, m[2] + 8, m[3] + 4, 9, null, c, 2); };
    if (k === 2) { const e = seg(p, 0.34, 0.4), y0 = gy + 17 * z; arrow(g, fx + 14 * z, y0, lerp(fx + 14 * z, px - 8 * z, e), y0, C.caution, 4 * z, 11 * z); if (e > 0.6) T("الضغط", W / 2, y0, { at: "c", c: C.caution, w: 700, bg: mix(C.bg, C.hyd, 0.05) }); bub("غالباً بخير", W * 0.8, H * 0.42, px - 4 * z, gy - 74 * z, C.caution); if (p > 0.39) { sun(g, W * 0.09, H * 0.44, 8 * z, C); T("بديل: الصباح", W * 0.09, H * 0.44, { at: "br", d: 17 * z, c: C.accent, w: 700 }); } }
    if (k === 3) T("الصباح", W * 0.2, H * 0.25, { at: "rb", d: 22 * z, c: C.accent, w: 700 });
    if (k === 4) { if (p > 0.68) bub("سأتصل حين أصل", W * 0.23, H * 0.52, fx + 6 * z, gy - 40 * z, C.hyd); if (p > 0.72) T("نسيم خفيف", W * 0.225, gy + 6 * z, { at: "b", d: 4, c: C.sys, w: 700 }); }
    if (k > 4 && grow > 0.4) T("سحب تنمو", W * 0.36, H * 0.4 - 18 * z, { at: "c", w: 700, bg: "rgba(0,0,0,0)", c: C.bg });
  },
};
