// E130: a light circuit laid out as one path (bus, breaker-side ammeter, switch, joint, lamp, second ammeter, airframe) with its voltage drawn over it as the height of a staircase.
// Healthy: nearly the whole height goes down at the lamp and both ammeters agree. A bad joint makes a step of its own and the lamp dims. The voltmeter's leads go across the switch, then across the joint. Open joint: the whole height stands there.
import { cl, seg, lerp, alpha, mix, z1, tags, line, poly, disc, box, dial, lamp, fade, label, path } from "../draw.js";
const bad = (p) => seg(p, 0.23, 0.34), open = (p) => seg(p, 0.81, 0.86), vm = (p) => seg(p, 0.44, 0.48), move = (p) => seg(p, 0.6, 0.68);
export default {
  id: "voltage_stairs", kind: "diagram", dur: 22,
  labels: { "الناقل": "Bus", "المفتاح": "Switch", "الوصلة": "Joint", "المصباح": "Lamp", "الهيكل": "Airframe", "الجهد": "Voltage", "التيار نفسه": "Same current", "الفولتميتر": "Voltmeter", "حصة المصباح": "The lamp's share", "حصة مسروقة": "Stolen share", "الجهد كله هنا": "All of it here" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), b = bad(p), o = open(p), j = lerp(lerp(0.015, 0.42, b), 1, o), s = 0.015 * (1 - o), l = 1 - j - s, I = l / 0.97 * (1 - o);
    const X = (u) => lerp(26 * z, W - 26 * z, u), xs = X(0.3), xj = X(0.53), xl = X(0.76), a1 = X(0.15), a2 = X(0.915), y = H * 0.665, top = 42 * z, bot = H * 0.49, Y = (v) => lerp(bot, top, v);
    let k = 0; for (let i = 0; i < 60; i++) { const q = p * (i + 0.5) / 60, B = bad(q), O = open(q); k += (1 - lerp(0.015, 0.42, B) - 0.015) / 0.97 * (1 - O) * p / 60; } k *= 1100 * z;
    // the staircase
    const w = 15 * z, st = [[X(0), Y(1)], [xs - w, Y(1)], [xs + w, Y(1 - s)], [xj - w, Y(1 - s)], [xj + w, Y(1 - s - j)], [xl - w, Y(l)], [xl + w, Y(0)], [X(1), Y(0)]]; poly(g, [...st, [X(1), bot], [X(0), bot]], alpha(C.sys, 0.13)); line(g, [[X(0), bot], [X(1), bot]], C.line, 1.5); line(g, st, C.sys, 4 * z);
    for (const x of [xs, xj, xl]) line(g, [[x, bot], [x, y - 24 * z]], alpha(C.muted, 0.35), 1.2, { dash: [3, 5] });
    const dots = (pts, r) => { const q = path(pts), n = Math.round(q.len / (30 * z)); for (let i = 0; i < n; i++) { const e = q.at((i / n + k / q.len) % 1); disc(g, e.x, e.y, r, C.accent); } }; if (o < 0.98) fade(g, 1 - o, () => dots(st, 3.6 * z));
    // the path under it
    const wire = [[X(0), y], [X(1), y]]; line(g, wire, C.struct, 5 * z); if (o < 0.98) fade(g, 1 - o, () => dots(wire, 3 * z)); box(g, X(0) - 8 * z, y - 25 * z, 16 * z, 50 * z, 3, mix(C.panel, C.accent, 0.45), C.accent, 1.6);
    for (let i = 0; i < 3; i++) line(g, [[X(1) + 2 * z + i * 6 * z, y - (15 - i * 5) * z], [X(1) + 2 * z + i * 6 * z, y + (15 - i * 5) * z]], C.ink, 2.4);
    for (const x of [a1, a2]) { disc(g, x, y, 17 * z, C.panel); dial(g, x, y, 17 * z, 0.62 * I + 0.02, C, { c: C.accent, ticks: 0 }); }
    box(g, xs - 17 * z, y - 11 * z, 34 * z, 22 * z, 4, C.panel, C.muted, 1.5); line(g, [[xs - 11 * z, y], [xs + 11 * z, y]], C.ink, 3.2 * z); disc(g, xs - 11 * z, y, 3.2 * z, C.ink); disc(g, xs + 11 * z, y, 3.2 * z, C.ink);
    const gap = o * 9 * z; box(g, xj - 17 * z, y - 12 * z, 34 * z, 24 * z, 4, C.bg, null); for (const d of [-1, 1]) { line(g, [[xj + d * 17 * z, y], [xj + d * (4 * z + gap), y]], C.struct, 5 * z); disc(g, xj + d * (5 * z + gap), y, 7 * z, mix(C.panel, C.struct, 0.7), b > 0.5 ? C.power : C.muted, 1.6); }
    fade(g, b, () => { for (let i = 0; i < 12; i++) { const a = i * 2.4, q = Math.sqrt(i / 12) * 12 * z; disc(g, xj + Math.cos(a) * q + (Math.cos(a) > 0 ? gap : -gap), y - 5 * z + Math.sin(a) * q * 0.7, 2.6 * z, mix(C.sys, C.ink, 0.45)); } });
    const br = cl(l / 0.97, 0, 1) ** 1.6 * (1 - o); disc(g, xl, y, 18 * z, C.bg); lamp(g, xl, y, 16 * z, C.accent, br, C); for (const d of [-1, 1]) line(g, [[xl - 9 * z, y - 9 * d * z], [xl + 9 * z, y + 9 * d * z]], br > 0.5 ? C.bg : C.muted, 1.8);
    // the voltmeter: its two leads across the switch, then across the joint
    const r = Math.min(35 * z, (H - y) * 0.31), mx = (xs + xj) / 2 + move(p) * (xj - xs) * 0.5, my = H - r - 7 * z, c = lerp(xs, xj, move(p)), v = vm(p), read = lerp(s, j, move(p)); fade(g, v, () => { for (const d of [-1, 1]) { line(g, [[mx + d * r * 0.75, my - r * 0.66], [c + d * 24 * z, y + 24 * z], [c + d * 21 * z, y + 4 * z]], d < 0 ? C.power : C.muted, 2.6 * z); disc(g, c + d * 21 * z, y + 3 * z, 3.4 * z, C.ink); } dial(g, mx, my, r, 0.05 + 0.85 * read, C, { c: C.sys }); });
    if (v > 0.5) { T.keep([mx - r, my - r, 2 * r, 2 * r]); T.keep([c - 28 * z, y, 56 * z, 26 * z]); T("الفولتميتر", mx + r, my + r * 0.4, { at: "r", d: 7, c: C.sys }); }
    for (const x of [a1, xs, xj, xl, a2]) T.keep([x - 17 * z, y - 18 * z, 34 * z, 36 * z]);
    // the shares, as brackets on the stairs, and the names
    const br2 = (x, v0, v1, c2) => { line(g, [[x, Y(v0) + 3], [x, Y(v1) - 3]], c2, 2.6); for (const q of [v0, v1]) line(g, [[x - 5 * z, Y(q)], [x + 5 * z, Y(q)]], c2, 2.6); };
    T("الجهد", X(0) + 8 * z, Y(1), { at: "t", d: 5, c: C.sys }); if (l > 0.2) { br2(xl + 29 * z, l, 0, C.accent); T("حصة المصباح", xl + 24 * z, Y(l) , { at: "tT", d: 7, c: C.accent }); }
    if (b > 0.5 && o < 0.5) { br2(xj + 28 * z, 1 - s, l, C.power); T("حصة مسروقة", xj + 28 * z, Y(1), { at: "t", d: 6, c: C.power }); } if (o > 0.6) { br2(xj + 28 * z, 1, 0, C.power); T("الجهد كله هنا", xj + 36 * z, Y(0.5), { at: "r", d: 5, c: C.power }); }
    if (p < 0.24) { T("التيار نفسه", (a1 + a2) / 2, H - 26 * z, { at: "c", c: C.accent }); for (const x of [a1, a2]) line(g, [[(a1 + a2) / 2 + (x > W / 2 ? 46 : -46) * z, H - 26 * z], [x, H - 26 * z], [x, y + 21 * z]], alpha(C.accent, 0.7), 1.8); }
    if (p < 0.22) { T("الناقل", X(0) + 4 * z, y + 27 * z, { at: "b", d: 4 }); T("الهيكل", X(1), y + 24 * z, { at: "b", d: 4 }); } else if (p < 0.45) { T("المفتاح", xs, y + 13 * z, { at: "b", d: 5 }); T("المصباح", xl, y + 18 * z, { at: "b", d: 5 }); T("الوصلة", xj, y + 13 * z, { at: "b", d: 5, c: C.power }); } else if (o > 0.5) T("الوصلة", xj, y - 14 * z, { at: "t", d: 5, c: C.power });
  },
};
