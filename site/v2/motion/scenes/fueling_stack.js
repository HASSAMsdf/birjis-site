// E163: the order of the wires at fueling, from above, exactly as the handbook gives it: ground the aircraft, ground the truck, connect the two, bond the nozzle, and only then open the cap; afterwards everything comes off in the reverse order. A pile of five plates beside the ramp shows "the last on is the first off".
import { seg, ease, lerp, alpha, mix, split, z1, tags, line, disc, box, curve, path, top, topAt, badge, label } from "../draw.js";
const ON = [0.13, 0.23, 0.33, 0.43, 0.52], OFF = [0.91, 0.85, 0.79, 0.73, 0.67], D = 0.055;
export default {
  id: "fueling_stack", kind: "flow", dur: 30,
  labels: { "المركبة": "Truck", "أسافين": "Chocks", "نقطة التأريض": "Grounding point", "تأريض الطائرة": "Ground the aircraft", "تأريض المركبة": "Ground the truck", "وصل المركبة بالطائرة": "Connect truck to aircraft", "ربط الفوهة": "Bond the nozzle", "فتح الغطاء": "Open the cap", "يتدفق الوقود": "Fuel flows", "الآن بالعكس": "Now in reverse", "كل الأسلاك مفصولة": "All wires off" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W > H * 1.35, [M, S] = split(W, H, wide ? 0.7 : 0.77), z = z1(W, H), T = tags(g, W, H, C, env), L = Math.min(M[3] * 0.93, M[2] * 0.5), cx = M[0] + M[2] - L * 0.68 - (wide ? (M[2] - L * 2) * 0.35 : 0), cy = M[1] + (M[3] - L) / 2 + L * 0.32 + 2;
    const on = (i) => seg(p, ON[i], ON[i] + D) * (1 - seg(p, OFF[i], OFF[i] + D * 0.8)), step = ON.findIndex((a) => p >= a - 0.03 && p < a + 0.095), back = OFF.findIndex((a) => p >= a - 0.01 && p < a + 0.05);
    g.fillStyle = mix(C.bg, C.panel, 0.85); g.fillRect(...M);
    // the truck beside the wing, its nose to the open ramp, so it can leave without backing
    const tw = L * 0.25, th = L * 0.72, tx = cx - L * 0.68 - tw * 0.5 - L * 0.3, go = ease(seg(p, 0.955, 1)), ty = cy + L * 0.02 + (1 - ease(seg(p, 0, 0.07))) * L * 0.75 - go * L * 0.5, body = mix(C.panel, C.sys, 0.45);
    const G0 = [cx - L * 0.68 - L * 0.14, cy + L * 0.42], Pa = [cx - L * 0.035, cy + L * 0.36], Pt = [tx + tw * 0.3, ty + th * 0.42], Pq = [tx + tw / 2, ty + th * 0.12], Pb = [cx - L * 0.05, cy + L * 0.17], F = [topAt("fuel_filler_cap", cx, cy, L, 0, 0), topAt("fuel_filler_cap", cx, cy, L, 0, 1)].sort((a, b) => a[0] - b[0])[0], Pn = [F[0] + L * 0.1, F[1] + L * 0.05];
    top(g, cx, cy, L, 0, C, {});
    const ck = seg(p, 0.075, 0.1) * (1 - seg(p, 0.94, 0.955)); if (ck) for (const [a, b] of [[-1, -0.3], [1, -0.3], [-1, 0.3], [1, 0.3]]) box(g, tx + a * tw * 0.56 - 3 * z, ty + b * th - 5 * z, 6 * z, 10 * z, 1, alpha(C.accent, ck));
    box(g, tx - tw / 2, ty - th * 0.24, tw, th * 0.74, 8 * z, body, C.ink, 1.5); box(g, tx - tw * 0.44, ty - th / 2, tw * 0.88, th * 0.22, 5 * z, mix(C.panel, C.sys, 0.7), C.ink, 1.5); box(g, tx - tw * 0.36, ty - th * 0.45, tw * 0.72, th * 0.07, 2, mix(C.bg, C.ctrl, 0.35), C.ink, 1); line(g, [[tx, ty - th * 0.2], [tx, ty + th * 0.46]], alpha(C.ink, 0.35), 1.2);
    // the grounding point in the ramp
    disc(g, G0[0], G0[1], 8 * z, C.bg, C.ink, 1.6); for (let i = 0; i < 3; i++) line(g, [[G0[0] - (4.6 - i * 1.7) * z, G0[1] + (-1 + i * 2.2) * z], [G0[0] + (4.6 - i * 1.7) * z, G0[1] + (-1 + i * 2.2) * z]], C.ink, 1.3);
    // the wires: each grows from its first end to its second; the free end is in the hand
    const sag = (a, b, k) => curve([a, [(a[0] + b[0]) / 2 + k[0] * L, (a[1] + b[1]) / 2 + k[1] * L], b]), hose = sag([tx + tw / 2, ty - th * 0.12], F, [0, -0.12]), W4 = [sag(G0, Pa, [0, 0.07]), sag(G0, Pt, [-0.02, 0.05]), sag(Pq, Pb, [0, 0.03]), sag(F, Pn, [0.02, -0.06])], cW = [C.hyd, C.hyd, C.ctrl, C.ctrl];
    const hs = seg(p, 0.4, 0.43) * (1 - seg(p, 0.775, 0.79)), flow = p > 0.58 && p < 0.65; let hand = null; if (hs > 0) { const q = path(hose); line(g, q.part(0, hs), mix(C.panel, C.struct, 0.9), 7 * z); if (flow) line(g, q.part(0, 1), C.fuel, 3 * z, { dash: [6 * z, 7 * z] }); if (hs < 1) hand = q.at(hs); }
    // the filler opening: cap on, or cap laid beside it
    const cap = on(4); disc(g, F[0], F[1], 7 * z, cap > 0.5 ? mix(C.bg, C.fuel, 0.45) : C.accent, C.ink, 1.6); if (cap > 0.02) disc(g, F[0] - cap * L * 0.09, F[1] + cap * L * 0.03, 6 * z, C.accent, C.ink, 1.4);
    if (hs === 1) box(g, F[0] - 3.5 * z, F[1] - (cap > 0.5 ? 9 : 20) * z, 7 * z, 11 * z, 2, C.struct, C.ink, 1.2);
    W4.forEach((w, i) => { const a = on(i); if (a < 0.02) return; const q = path(w), e = q.at(a); line(g, q.part(0, a), cW[i], 3 * z); for (const [x, y] of [w[0], [e.x, e.y]]) disc(g, x, y, 3.6 * z, cW[i], C.bg, 1); if (a > 0.02 && a < 0.98) hand = e; if (a > 0.6) { const m = q.at(i === 3 ? 1 : 0.5); badge(g, i + 1, m.x + (i === 3 ? 13 * z : 0), m.y + (i === 2 ? -2 : 0), 8 * z, C, cW[i]); } });
    if (cap > 0.6) badge(g, 5, F[0] - L * 0.09 - 13 * z, F[1] + L * 0.03, 8 * z, C, C.accent);
    if (cap > 0.02 && cap < 0.98) hand = { x: F[0] - cap * L * 0.09, y: F[1] };
    // the person at the free end, from above
    const home = [G0[0] - L * 0.02, G0[1] - L * 0.13], h = hand ? [hand.x - 7 * z, hand.y + 14 * z] : flow || (p > 0.5 && p < 0.7) ? [F[0] - 4 * z, F[1] + 27 * z] : home; if (p > 0.08 && p < 0.945) { if (hand) for (const q of [-5, 5]) line(g, [[h[0] + q * z, h[1] - 1], [hand.x, hand.y]], C.ink, 2.4 * z, { cap: "round" }); g.beginPath(); g.ellipse(h[0], h[1], 10 * z, 5.5 * z, 0, 0, 7); g.fillStyle = C.accent; g.fill(); disc(g, h[0], h[1], 5 * z, mix(C.ink, C.accent, 0.25), C.bg, 1.2); }
    // the pile: five plates; what goes on last comes off first
    const names = ["تأريض الطائرة", "تأريض المركبة", "وصل المركبة بالطائرة", "ربط الفوهة", "فتح الغطاء"], col = [...cW, C.accent], rtl = env.lang !== "en"; const cur = back >= 0 ? back : step;
    for (let i = 0; i < 5; i++) { const n = on(i), w = wide ? S[2] - 26 : (S[2] - 24) / 5 - 6, hh = wide ? Math.min(34 * z, (S[3] - 40) / 5 - 6) : 30 * z, x = wide ? S[0] + 13 : S[0] + 15 + (rtl ? 4 - i : i) * (w + 6), y = wide ? S[1] + S[3] - 16 - (i + 1) * (hh + 6) : S[1] + 12 * z; box(g, x, y, w, hh, 5, null, alpha(C.muted, 0.6), 1.2); if (n > 0.02) box(g, x, y - (wide ? (1 - n) * 14 : 0), w, hh, 5, alpha(col[i], 0.85 * n), null); if (i === cur) box(g, x - 2, y - 2, w + 4, hh + 4, 6, null, C.ink, 2); label(g, String(i + 1), x + w / 2, y + hh / 2 + 1, { s: 15 * z, w: 700, mono: true, c: n > 0.5 ? C.bg : C.muted }); }
    const say = p > 0.96 ? "كل الأسلاك مفصولة" : back >= 0 ? null : flow ? "يتدفق الوقود" : p >= 0.655 && p < 0.67 ? "الآن بالعكس" : step >= 0 ? names[step] : null, bx = S[0] + S[2] / 2, by = wide ? S[1] + 16 * z : S[1] + S[3] - 12 * z;
    if (p > 0.655 && p < 0.955) label(g, env.t("الآن بالعكس"), bx, by, { s: T.fs * 1.08, w: 700, c: C.accent, mw: S[2] - 16 }); else if (say) label(g, env.t(say), bx, by, { s: T.fs * 1.08, w: 700, c: p > 0.96 ? C.hyd : flow ? C.fuel : col[step] || C.ink, mw: S[2] - 16 });
    if (p > 0.05 && p < 0.125) { T("المركبة", tx, ty + th * 0.1, { at: "c", c: C.ink, mw: tw * 1.05 }); T("نقطة التأريض", G0[0], G0[1], { at: "b", d: 14 * z, c: C.ink }); T("أسافين", tx + tw * 0.56, ty - th * 0.3, { at: "r", d: 8 * z, c: C.accent }); }
  },
};
