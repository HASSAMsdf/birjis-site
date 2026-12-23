// E081: the windshield from the seat. Moisture of the cabin sits on the cold glass; heat alone reaches only the floor until the slide valve of each defrost outlet is open.
import { cl, seg, lerp, alpha, mix, z1, tags, sky, land, hills, runEye, line, poly, disc, box, plunger, pipe, arrow, rr } from "../draw.js";
export default {
  id: "windshield_defog", kind: "cockpit", dur: 20,
  labels: { "ضباب من الداخل": "Fog on the inside", "صمام الفتحة مغلق": "Outlet valve closed", "هواء دافئ": "Warm air", "جليد من الخارج": "Ice on the outside", "إلى الأرضية": "To the floor", "الجدار الناري": "Firewall", "مغلق بإحكام": "Closed tightly" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const T = tags(g, W, H, C, env), z = z1(W, H), gh = H * 0.62, wide = W / H > 1.35, k = p * 760, knob = seg(p, 0.15, 0.22) * (1 - seg(p, 0.86, 0.92)), hot = seg(p, 0.2, 0.27) * (1 - seg(p, 0.9, 0.95)), gate = seg(p, 0.4, 0.46), warm = hot * gate, front = 1.5 * seg(p, 0.45, 0.66), ice = seg(p, 0.7, 0.78), O = [0.27, 0.73];
    // the glass and what is behind it: the runway of the approach
    const G = [[W * 0.1, 8], [W * 0.9, 8], [W * 0.985, gh], [W * 0.015, gh]]; g.save(); g.beginPath(); G.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.closePath(); g.clip();
    const hy = gh * 0.42; sky(g, 0, 0, W, hy, C, { top: 0.3, low: 0.55 }); land(g, 0, hy, W, gh - hy, C); hills(g, 0, hy, W, 26 * z, C, { c: mix(C.bg, C.hyd, 0.4) }); runEye(g, W * 0.5, hy - 4, gh + 30, W * 0.2, C);
    // the fog: drops that go where the warm air has been, from the outlets upwards
    const far = (x, y) => Math.min(...O.map((o) => Math.hypot((x - o * W) / W * 1.7, (gh - y) / gh * 0.95))), nx = 34, ny = 18; for (let n = 0; n < 6; n++) { const f = front - n * 0.03, q = [[W, 0], [0, 0]]; for (let i = 0; i <= 60; i++) { const x = W * i / 60; q.push([x, gh - gh * Math.max(0, ...O.map((o) => f > 0 ? Math.sqrt(Math.max(0, f * f - ((x - o * W) / W * 1.7) ** 2)) / 0.95 : 0))]); } poly(g, q, alpha(C.ink, 0.15)); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { if ((i * 3 + j * 5) % 4 > 1) continue; const x = (i + 0.5 + (j % 2) * 0.4) * W / nx + (i * 7 + j * 3) % 5 - 2, y = gh - (j + 0.5) * gh / ny + (i * 3 + j * 5) % 5 - 2, a = 1 - cl((front - far(x, y)) / 0.12, 0, 1); if (a > 0.02) disc(g, x, y, (0.9 + (i * 5 + j) % 3 * 0.55) * z, alpha(C.bg, 0.3 * a)); }
    // the warm air washing up the glass
    if (warm > 0.02) for (const o of O) for (let i = -2; i <= 2; i++) { const x = o * W + i * 7 * z, h = gh * (0.66 - 0.06 * Math.abs(i)), q = []; for (let n = 0; n <= 10; n++) { const u = n / 10; q.push([x + i * W * 0.036 * u * (1.4 - 0.4 * u) , gh - u * h]); } pipe(g, q, C, C.accent, warm, k, { w: 2.6 * z, gap: 26 * z, bare: true, r: 2.2 * z }); }
    // ice outside: it stays
    if (ice > 0.02) for (const [x, y, r] of [[0.16, 0.1, 0.13], [0.32, 0.06, 0.1], [0.5, 0.05, 0.12], [0.68, 0.06, 0.1], [0.85, 0.1, 0.13], [0.1, 0.32, 0.08], [0.91, 0.32, 0.08]]) { const q = []; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, R = r * W * ice * (i % 2 ? 0.62 : 1); q.push([x * W + Math.cos(a) * R, y * gh + Math.sin(a) * R * (wide ? 0.4 : 0.55)]); } poly(g, q, alpha(C.ink, 0.62), mix(C.ctrl, C.ink, 0.4), 1.4); }
    g.restore(); poly(g, G, null, mix(C.panel, C.struct, 0.9), 5);
    // the top of the panel with the two outlets and their slide valves
    const by = gh + 4, ph = H - by; box(g, 0, by, W, 24 * z, 0, mix(C.panel, C.bg, 0.3)); line(g, [[0, by + 24 * z], [W, by + 24 * z]], C.line, 1.5);
    const my = by + ph * 0.6, ox = O.map((o) => o * W), mid = W * 0.36, w = 8 * z;
    const full = seg(p, 0.22, 0.3) * (hot > 0.02 ? 1 : 0);
    pipe(g, [[W * 0.985, my], [ox[0], my]], C, C.accent, p < 0.15 ? 0 : hot > 0.02 ? seg(p, 0.19, 0.25) : 0, k, { w }); for (const o of ox) pipe(g, [[o, my], [o, by + 12 * z]], C, C.accent, full, Math.max(0, p - 0.42) * 760, { w }); pipe(g, [[mid, my], [mid, H - 16 * z]], C, C.accent, full, k, { w }); if (hot > 0.3) for (const e of [-1, 0, 1]) arrow(g, mid + e * 5 * z, H - 17 * z, mid + e * 20 * z, H - 4 * z, alpha(C.accent, hot), 2.4 * z, 7 * z);
    for (const o of ox) { const m = 21 * z, y = by + 5 * z; box(g, o - m, y, 2 * m, 9 * z, 3, warm > 0.3 ? alpha(C.accent, 0.5) : C.bg, C.muted, 1.4); box(g, o - m + 2 * m * 0.94 * gate, y, 2 * m * (1 - 0.94 * gate), 9 * z, 2, p < 0.38 && p > 0.2 ? C.accent : C.struct); disc(g, o - m + 2 * m * (0.5 + 0.44 * gate), y + 4.5 * z, 3.6 * z, C.ink); }
    // the firewall with its valve: the knob pulls it open through a cable
    const fx = W * 0.86, op = hot > 0.02 || knob > 0.02 ? knob : 0, ky = my + (H - my) * 0.62, kx = fx - 58 * z; box(g, fx - 3 * z, by + 24 * z, 6 * z, my - w - by - 24 * z, 0, C.struct); box(g, fx - 3 * z, my + w, 6 * z, H - my - w, 0, C.struct); const a = Math.PI / 2 * (1 - op); line(g, [[fx - Math.cos(a) * 10 * z, my - Math.sin(a) * 10 * z], [fx + Math.cos(a) * 10 * z, my + Math.sin(a) * 10 * z]], C.ink, 4 * z); disc(g, fx, my, 3 * z, C.ink);
    line(g, [[kx + 6 * z, ky], [fx - 8 * z, ky], [fx - 8 * z, my + 11 * z]], C.muted, 1.6, { dash: [4, 3] }); plunger(g, kx, ky, 8 * z, knob, C, C.accent);
    T.keep([kx - 40 * z, ky - 9 * z, 50 * z, 18 * z]); T("CABIN HT", kx - 34 * z, ky, { raw: true, at: "l", d: 4, mono: true, w: 700, c: knob > 0.5 ? C.accent : C.muted, s: T.fs - 1 });
    const xf = (ox[1] + 22 * z + W) / 2, gm = [W * 0.5, gh * 0.5]; if (p < 0.2) T("ضباب من الداخل", ...gm, { at: "c" }); else if (p < 0.4) { T("صمام الفتحة مغلق", W / 2, by + 12 * z, { at: "c", c: C.accent, mw: ox[1] - ox[0] - 48 * z }); T("إلى الأرضية", mid, H - 14 * z, { at: "l", d: 24 * z }); T("الجدار الناري", xf, by + 12 * z, { at: "c", c: C.muted, mw: W - ox[1] - 40 * z }); T("ضباب من الداخل", ...gm, { at: "c" }); }
    else if (p < 0.69) T("هواء دافئ", W * 0.5, gh * 0.72, { at: "c", c: C.accent }); else if (p < 0.86) T("جليد من الخارج", W * 0.5, gh * 0.24, { at: "c" }); else { T("جليد من الخارج", W * 0.5, gh * 0.24, { at: "c" }); if (hot < 0.3) { disc(g, fx, my, 15 * z, null, C.hyd, 2); T("مغلق بإحكام", xf, by + 12 * z, { at: "c", c: C.hyd, mw: W - ox[1] - 40 * z }); } }
  },
};
