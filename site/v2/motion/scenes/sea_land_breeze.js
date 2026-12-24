// P141: one day on a coast with an airfield (AWH 10.6.1 to 10.6.2, p. 10-9 to 10-12, fig. 10-13, 10-14 and 10-16; PHAK p. 12-7 to 12-9). By day the land is the warmer side: air rises over it, the cool sea air moves in under it as a tongue
// whose front passes the wind sock, and the aircraft lands toward the sea. By night the land is the cooler side: everything turns round, and weaker. Sea on the left; the sock points where the wind goes. Heights are drawn larger than they are.
import { cl, seg, lerp, alpha, mix, z1, tags, sky, sun, cloud, run, side, ground, tree, tower, line, arrow, bar, poly, disc, path, fade, D2R } from "../draw.js";
const COAST = 0.37;
function sock(g, x, y, h, w, C) {   // w -1..1: + the wind blows to the right; it hangs at 0
  line(g, [[x, y], [x, y - h]], C.muted, 2.6); const a = lerp(90, 12, cl(Math.abs(w) * 1.25, 0, 1)) * D2R, s = w < 0 ? -1 : 1, L = h * 0.95, q = (u, k) => { const r = lerp(h * 0.17, h * 0.08, u) * k; return [x + s * (Math.cos(a) * L * u - Math.sin(a) * r), y - h + Math.sin(a) * L * u + Math.cos(a) * r]; };
  for (let i = 0; i < 5; i++) poly(g, [q(i / 5, -1), q((i + 1) / 5, -1), q((i + 1) / 5, 1), q(i / 5, 1)], i % 2 ? C.ink : C.accent, C.bg, 0.8);
}
export default {
  id: "sea_land_breeze", kind: "diagram", dur: 32,
  labels: { "البحر": "Sea", "اليابسة": "Land", "الصباح": "Morning", "بعد الظهر": "Afternoon", "الليل": "Night", "كيس الريح": "Wind sock", "هواء دافئ يصعد": "Warm air rises", "نسيم البحر": "Sea breeze", "مقدمة النسيم": "Front of the breeze", "نسيم البر": "Land breeze", "الهبوط نحو البحر": "Landing toward the sea" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), gy = H * 0.79, cx = COAST * W, dusk = seg(p, 0.72, 0.82), noon = seg(p, 0.14, 0.28), day = seg(p, 0.32, 0.36) * (1 - seg(p, 0.71, 0.79)), nite = seg(p, 0.84, 0.9), xf = lerp(cx - 10 * z, W * 0.93, seg(p, 0.33, 0.55)), dim = p > 0.555 && p < 0.72 ? 0.5 : 1;
    const top = lerp(lerp(0.12, 0.26, noon), 0.03, dusk); sky(g, 0, 0, W, gy, C, { top, low: top + lerp(0.14, 0.07, dusk) });
    const st = seg(p, 0.02, 0.8); if (dusk < 1) fade(g, 1 - dusk, () => sun(g, lerp(0.86, 0.1, st) * W, H * (0.13 + 1.3 * (st - 0.42) ** 2), 14 * z, C));
    if (dusk > 0.2) fade(g, dusk, () => { for (let i = 0; i < 26; i++) disc(g, ((i * 0.377) % 1) * W, ((i * 0.213) % 1) * H * 0.42, 1.1, alpha(C.ink, 0.7)); disc(g, W * 0.86, H * 0.17, 13 * z, C.ink); disc(g, W * 0.86 - 6 * z, H * 0.17 - 3 * z, 12 * z, mix(C.bg, C.ctrl, 0.04)); });
    // sea and land, with a thermometer in each
    g.fillStyle = mix(C.bg, C.ctrl, lerp(0.42, 0.26, dusk)); g.fillRect(0, gy + 3 * z, cx, H - gy); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = ((i * 0.26 + j * 0.11 + p * 0.5) % 1) * (cx - 14 * z); line(g, [[x, gy + (10 + j * 14) * z], [x + 10 * z, gy + (10 + j * 14) * z]], alpha(C.ink, 0.22), 1.4); }
    poly(g, [[cx - 12 * z, H], [cx, gy + 2 * z], [cx + 16 * z, gy], [W, gy], [W, H]], mix(C.bg, C.accent, lerp(0.2 + 0.26 * noon, 0.12, dusk)));
    const hot = lerp(lerp(0.3, 0.92, noon), 0.14, dusk), th = (x, v, k) => { bar(g, x, gy + 13 * z, 11 * z, H - gy - 19 * z, v, C, { up: true, c: C.accent }); T(k, x + 15 * z, (gy + H) / 2 + 4 * z, { at: "r", d: 2, bg: null }); }; th(14 * z, lerp(0.3, 0.38, noon), "البحر"); th(cx + 30 * z, hot, "اليابسة");
    run(g, W * 0.58, gy, W * 0.34, C, 6 * z); tower(g, W * 0.95, gy, 34 * z, C); for (const i of [0, 1, 2]) tree(g, cx + (22 + i * 9) * z, gy + 1, (14 + (i % 2) * 5) * z, C);
    // the cool sea air that moves in under the warm air, thickest at its head
    const hc = H * 0.15; if (day > 0.02) fade(g, day, () => { const q = [[0, gy]]; for (let i = 0; i <= 30; i++) { const u = i / 30, x = u * xf; q.push([x, gy - hc * (0.72 + 0.4 * Math.exp(-(((xf - 24 * z - x) / (26 * z)) ** 2))) * Math.sqrt(cl((xf - x) / (20 * z), 0, 1))]); } q.push([xf, gy]); poly(g, q, alpha(C.ctrl, 0.3 * dim + 0.06), alpha(C.ctrl, 0.8 * dim), 1.6); });
    // the air that turns over: s + by day (in from the sea, up, back out, down), - by night
    const loop = (xl, xr, yt, yb, n, k, s, a, w) => fade(g, a, () => { const r = 16 * z, q = [[xl + r, yb], [xr - r, yb], [xr, yb - r], [xr, yt + r], [xr - r, yt], [xl + r, yt], [xl, yt + r], [xl, yb - r], [xl + r, yb]], P = path(s > 0 ? q : q.reverse()); for (let i = 0; i < n; i++) { const m = P.at((i / n + k) % 1), L = 13 * z, up = Math.sin(m.a) < -0.7, dn = Math.sin(m.a) > 0.7, c = up ? C.accent : dn || m.y > (yt + yb) / 2 ? C.ctrl : C.muted; arrow(g, m.x - Math.cos(m.a) * L, m.y - Math.sin(m.a) * L, m.x + Math.cos(m.a) * L * 0.4, m.y + Math.sin(m.a) * L * 0.4, c, w * z, 7 * z); } });
    if (noon > 0.3 && p < 0.38) for (let i = 0; i < 6; i++) { const x = W * (0.5 + i * 0.085), q = []; for (let j = 0; j <= 12; j++) q.push([x + Math.sin(j * 0.9 - p * 150 + i) * 3 * z, gy - 4 * z - j * 4 * z * noon]); line(g, q, alpha(C.accent, 0.85 * noon * (1 - seg(p, 0.33, 0.38))), 2 * z); }
    loop(W * 0.07, xf + 6 * z, H * 0.3, gy - 12 * z, 16, p * 6, 1, day * dim, 2.3); loop(W * 0.13, W * 0.72, H * 0.47, gy - 12 * z, 11, p * 3.4, -1, nite, 1.8);
    if (day > 0.05) { fade(g, day * (p > 0.42 ? 1 : seg(p, 0.37, 0.42)), () => cloud(g, Math.min(xf, W * 0.9), H * 0.2, 62 * z, C)); }
    const w = 0.85 * seg(p, 0.44, 0.48) * (1 - seg(p, 0.72, 0.8)) - 0.5 * nite, sx = W * 0.53; sock(g, sx, gy, 38 * z, w, C);
    if (p < 0.15) T("كيس الريح", sx, gy - 42 * z, { at: "t", d: 6 * z }); T.keep([sx - 40 * z, gy - 50 * z, 80 * z, 50 * z]);
    if (p > 0.55 && p < 0.725) { const u = seg(p, 0.555, 0.7), L = Math.min(W * 0.24, H * 0.24), x = lerp(W * 0.9, W * 0.64, u), a = cl((x / W - 0.7) / 0.2, 0, 1), y = gy - ground(L) - a * H * 0.27; fade(g, seg(p, 0.55, 0.565) * (1 - seg(p, 0.71, 0.725)), () => { line(g, [[W * 0.9, gy - ground(L) - H * 0.27], [W * 0.7, gy - ground(L)]], alpha(C.hyd, 0.7), 1.6, { dash: [5, 5] }); side(g, x, y, L, a > 0.02 ? -2 : 2 * (1 - u), C, { prop: true }); T.keep([x - L * 0.4, y - L * 0.2, L, L * 0.4]); if (u > 0.05) T("الهبوط نحو البحر", W * 0.62, H * 0.42, { at: "c", c: C.hyd, w: 700, mw: W * 0.5 }); }); }
    if (p > 0.4 && p < 0.55) { T("هواء دافئ يصعد", xf, H * 0.45, { at: "l", d: 14 * z, c: C.accent, w: 700, mw: W * 0.36 }); T("مقدمة النسيم", xf - 6 * z, gy - hc * 1.15, { at: "l", d: 24 * z, mw: W * 0.32 }); }
    if (p > 0.36 && p < 0.72) T("نسيم البحر", cx * 0.56, gy - hc * 0.36, { at: "c", c: C.ctrl, w: 700 }); if (nite > 0.6) T("نسيم البر", W * 0.42, gy - 34 * z, { at: "tc", d: 0, c: C.ctrl, w: 700 });
    T(p < 0.2 ? "الصباح" : p < 0.76 ? "بعد الظهر" : "الليل", W * 0.5, 17 * z, { at: "c", s: 14, w: 700, c: C.accent, bg: null });
  },
};
