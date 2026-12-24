// P001: the four operating costs of a flight stand as one pile, then go to the people aboard. The line of the equal share sinks when one more comes aboard.
// The pilot may pay over the line; under it (the friend pays for all) it is compensation.
import { seg, lerp, alpha, mix, z1, tags, side, line, arrow, box, person, cross, tick, fade } from "../draw.js";
const COST = ["الوقود", "الزيت", "رسوم المطار", "الإيجار"];
export default {
  id: "cost_share", kind: "diagram", dur: 22,
  labels: { "الوقود": "Fuel", "الزيت": "Oil", "رسوم المطار": "Airport fees", "الإيجار": "Rental", "أنت": "You", "صديقك": "Your friend", "راكب": "Passenger", "الحصة المتساوية": "Equal share", "دفعت أكثر": "You pay more", "تعويض": "Compensation", "وجهتك أنت أيضاً": "Your destination too" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), base = H * 0.735, hb = H * 0.49, gy = H * 0.965, ph = H * 0.17, col = [C.fuel, mix(C.accent, C.struct, 0.62), C.struct, C.sys];
    const go = seg(p, 0.2, 0.32), third = seg(p, 0.36, 0.46), more = seg(p, 0.52, 0.6) - seg(p, 0.66, 0.74), zero = seg(p, 0.66, 0.75) - seg(p, 0.84, 0.91), n = 1 / lerp(2, 3, third), last = seg(p, 0.88, 1);
    // what each one pays: you, your friend, the second passenger (always the whole pile together)
    const you = lerp(lerp(n, 0.55, more), 0, zero), pax2 = lerp((1 - you) * third / 2, 0, zero), pay = [you, 1 - you - pax2, pax2].map((v) => v * go), x = [lerp(0.8, 0.83, third), lerp(0.2, 0.5, third), lerp(-0.12, 0.17, third)].map((u) => u * W), bw = Math.min(W * 0.27, 150 * z);
    // the flight that these costs belong to
    const len = Math.min(W * 0.52, H * 0.5), ax = W * lerp(0.47, 0.5, last), ay = H * 0.125; if (last > 0) { const fx = W * 0.09; line(g, [[ax - len * 0.4, ay], [fx, ay]], alpha(C.hyd, last), 2.2, { dash: [6, 6] }); fade(g, last, () => { line(g, [[fx, ay + 13 * z], [fx, ay - 13 * z]], C.hyd, 2.6); box(g, fx, ay - 13 * z, 15 * z, 10 * z, 1, C.hyd); }); }
    side(g, ax, ay, len, 0, C, { prop: p < 0.62 || p > 0.86 }); if (zero > 0.6) cross(g, ax + len * 0.12, ay, 13 * z, C); if (last > 0.6) tick(g, ax + len * 0.12, ay, 13 * z, C);
    line(g, [[8, gy], [W - 8, gy]], C.line, 2); line(g, [[W * 0.02, base], [W * 0.98, base]], C.line, 2);
    // a pile of the four costs
    const pile = (cx, h, w, names, edge) => { if (h < 1) return; const lh = Math.max(0.5, h / 4 - 2); for (let i = 0; i < 4; i++) { const y = base - h * (i + 1) / 4; box(g, cx - w / 2, y + 1, w, lh, 3, mix(C.bg, col[i], 0.62), col[i], 1.2); if (names) T(COST[i], cx, y + h / 8, { at: "c", bg: null, w: 700, mw: w - 8 }); } if (edge) box(g, cx - w / 2 - 3, base - h - 3, w + 6, h + 5, 5, null, edge, 2.4); };
    // the costs drop on the pile one after the other, then the pile goes to the people
    const k = seg(p, 0, 0.13); if (go < 1) { const h = hb * (1 - go); g.save(); g.beginPath(); g.rect(0, base - h * k - 1, W, h * k + 2); g.clip(); pile(W * 0.5, h, bw * 1.15, go < 0.05 && k > 0.95); g.restore(); if (go > 0.1) for (const i of [0, 1]) arrow(g, W * 0.5 + (i ? -1 : 1) * bw * 0.45, base - h * 0.5, x[i] + (i ? 1 : -1) * bw * 0.55, base - h * 0.5, alpha(C.ink, 0.7), 2.4, 9); }
    const who = ["أنت", "صديقك", "راكب"]; pay.forEach((v, i) => { pile(x[i], v * hb, bw, false, i ? null : zero > 0.5 ? C.power : C.accent); person(g, x[i], gy, ph, C, { face: i ? 1 : -1, c: i ? undefined : C.accent, walk: i === 2 && third < 1 && third > 0 ? p * 160 : 0, reach: v > 0.02 ? [x[i] + (i ? 1 : -1) * ph * 0.2, base + 5] : undefined }); });
    if (go < 0.05) for (const i of [0, 1]) T.keep([x[i] - 14, gy - ph, 28, ph]); if (go > 0.9) T.keep([x[1] - bw / 2, base - pay[1] * hb, bw, pay[1] * hb]);
    who.forEach((t, i) => { if (i < 2 || third > 0.7) T(t, x[i] + ph * 0.26, gy - ph * 0.55, { at: "r", d: 3, mw: W * (i ? 0.2 : 0.09), c: i ? C.ink : C.accent }); });
    // the line of the equal share
    if (go > 0.6) { const y = base - hb * n; fade(g, seg(go, 0.6, 1), () => line(g, [[W * 0.015, y], [W * 0.985, y]], C.ink, 2, { dash: [8, 6] })); if (go > 0.95 && (third < 0.05 || third > 0.95)) T("الحصة المتساوية", third > 0.5 ? lerp((x[1] + x[2]) / 2, x[2], Math.min(1, zero * 3)) : W * 0.5, y, { at: "t", d: 6, mw: W * 0.32 }); }
    if (more > 0.8) { tick(g, x[0], base - pay[0] * hb - 16 * z, 10 * z, C); T("دفعت أكثر", x[0], base - pay[0] * hb - 26 * z, { at: "t", d: 3, c: C.hyd }); } if (zero > 0.8) { T("تعويض", x[0], base - hb * n * 0.5, { at: "c", c: C.power, w: 700, s: T.fs * 1.15 }); arrow(g, x[0], base - hb * n + 6, x[0], base - hb * n * 0.72, C.power, 2.6, 8); } if (last > 0.7) T("وجهتك أنت أيضاً", W * 0.09, ay + 14 * z, { at: "b", d: 4, c: C.hyd });
  },
};
