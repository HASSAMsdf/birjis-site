// E260: a steel screw in an aluminium skin, cut open under a film of salt water. The aluminium gives its electrons through the contact and its atoms to the water, so it is the one that is eaten (FAA-H-8083-30B,
// p. 8-3, 8-4, 8-6, 8-10). Then the rule of the areas, twice at the same time: a small aluminium rivet in a large steel sheet, a small steel screw in a large aluminium sheet. Last, primer and sealant cut the path. Not to scale.
import { seg, segLin, lerp, alpha, mix, z1, fit, split, tags, line, poly, disc, box, dial, tick } from "../draw.js";
const { max, abs, exp, sin } = Math, rough = (x) => 1 + 0.16 * sin(x * 2.1) + 0.1 * sin(x * 4.7 + 1);
export default {
  id: "metal_pays", kind: "diagram", dur: 26,
  labels: { "ماء مالح": "Salt water", "ألومنيوم": "Aluminum", "فولاذ": "Steel", "إلكترونات": "Electrons", "ذرات تخرج": "Atoms leave", "مسحوق أبيض": "White powder", "البرغي سليم": "Screw untouched", "برشامة ألومنيوم": "Aluminum rivet", "برغي فولاذي": "Steel screw", "الزمن نفسه": "Same time", "طلاء أساسي": "Primer", "مانع تسرب": "Sealant", "طلاء نهائي": "Topcoat" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), t = p * 26, AL = mix(C.struct, C.ink, 0.4), ST = mix(C.bg, C.struct, 0.5), ink = C.ink, e = C.accent, wat = alpha(C.ctrl, 0.34), top = 36;
    const pool = (P, r, y, h, low = y) => { const q = []; for (let u = -1; u < 1.01; u += 0.04) q.push(P(50 + u * r, y - h * (1 - u ** 4))); poly(g, [P(50 - r, low), ...q, P(50 + r, low)], wat); line(g, q, C.ctrl, 2 * z); };
    // one joint in a cut: the sheet (its loss e1(distance from the head)), the flange under it, the fastener (its loss e2(x)); g1 the gap round the fastener
    const joint = (F, sheet, fast, e1, e2, water, o = {}) => { const { P, X, Y } = F, g1 = o.gap || 0, L = 1.2 * z, Q = (d) => max(top + e1(d), d < 8 + g1 ? top + (8 + g1 - d) * 13 / 8 : 0);
      if (water) pool(P, 110, top, water, top + 14);
      if (o.seal) poly(g, [[36 - g1, top], [44 - g1, top + 13], [44 - g1, top + 31], [56 + g1, top + 31], [56 + g1, top + 13], [64 + g1, top]].map((a) => P(...a)), alpha(C.sys, o.seal));
      for (const s of [-1, 1]) { const x = (d) => 50 + s * (6 + d), q = []; for (let i = 0; i <= 70; i++) { const d = i <= 50 ? g1 + i * 0.5 : g1 + 25 + (i - 50) * 5; q.push([x(d), Q(d)]); } const pw = q.filter((a) => a[1] > top + 0.05 && abs(a[0] - 50) < 45);
        if (o.powder && pw.length) poly(g, [...pw.map((a) => P(...a)), ...pw.slice().reverse().map((a) => P(a[0], a[1] > top + e1(abs(a[0] - 50) - 6) + 0.3 && abs(a[0] - 50) < 14 ? a[1] : top - e1(abs(a[0] - 50) - 6) * 0.42 * rough(a[0])))], ink);
        poly(g, [...q.map((a) => P(...a)), P(x(140), top + 18), P(x(g1), top + 18)], sheet, alpha(ink, 0.75), L); if (!o.thin) poly(g, [P(x(g1), top + 18), P(x(140), top + 18), P(x(140), top + 31), P(x(g1), top + 31)], mix(sheet, C.bg, 0.22), alpha(ink, 0.75), L);
        if (o.prim) { const m = q.map((a) => P(...a)); line(g, [P(x(g1), top + 31), P(x(g1), top + 18), ...m], alpha(C.hyd, o.prim), 4.4 * z, { cap: "butt" }); } }
      const h = []; for (let i = 0; i <= 40; i++) { const x = 36 + i * 0.7; h.push(P(x, Math.min(top + e2(x), top + max(0, 14 - abs(x - 50)) * 13 / 8))); } if (o.eat) poly(g, [P(36, top), P(64, top), P(56, top + 13), P(44, top + 13)], ink);
      poly(g, [...h, P(56, top + 13), P(56, top + (o.thin ? 18 : 48)), P(44, top + (o.thin ? 18 : 48)), P(44, top + 13)], fast, ink, 1.6 * z);
      if (o.thin) box(g, X(40), Y(top + 18), 20 * F.s, 5 * F.s, 3, fast, ink, 1.6 * z); else { box(g, X(37), Y(top + 31), 26 * F.s, 11 * F.s, 2, mix(ST, C.struct, 0.35), ink, 1.6 * z); if (e2(50) < 0.1) box(g, X(47), Y(top), 6 * F.s, 3 * F.s, 0, C.bg); } };
    const dot = (P, a, b, c, u, A = 1) => { const q = u < 0.5 ? [lerp(a[0], b[0], u * 2), lerp(a[1], b[1], u * 2)] : [lerp(b[0], c[0], u * 2 - 1), lerp(b[1], c[1], u * 2 - 1)], v = P(...q), k = A * Math.min(1, u * 6, (1 - u) * 6); disc(g, ...v, 4.4 * z, alpha(e, k), alpha(C.bg, k), 1); line(g, [[v[0] - 2.2 * z, v[1]], [v[0] + 2.2 * z, v[1]]], alpha(C.bg, k), 1.5 * z); };
    const none = () => 0;
    if (p < 0.43 || p > 0.735) { const end = p > 0.735, F = fit([0, 0, W, H], 100, 74, 0), { P } = F, k = end ? 0 : seg(p, 0.13, 0.4), eat = (d) => k * 15 * exp(-(((d - 7) / 6.5) ** 2)) * rough(d), run = end ? 0 : seg(p, 0.1, 0.13) * (1 - seg(p, 0.3, 0.33)), F2 = { ...F, P: (x, y) => F.P(x, y - 15), Y: (y) => F.Y(y - 15) }, R = F2.P, pr = seg(p, 0.75, 0.79), se = seg(p, 0.8, 0.84), pa = seg(p, 0.85, 0.89), wa = end ? seg(p, 0.89, 0.93) * 10 : 10;
      joint(F2, AL, ST, eat, none, 0, { gap: end ? 2 : 0.2, prim: pr, seal: se, powder: k > 0.02 }); if (pa > 0) { const a = R(-60, top - 2.6), b = R(lerp(-60, 160, pa), top - 0.4); box(g, ...a, b[0] - a[0], b[1] - a[1], 0, mix(C.panel, ink, 0.86), C.bg, 1); };
      if (wa > 0.2) pool(R, 38, end ? top - 2.6 : top, wa);
      if (run > 0) for (const s of [-1, 1]) { const m = (x, y) => [50 + s * x, y]; for (let i = 0; i < 5; i++) dot(R, m(25 - i, top + 11), m(13, top + 9), m(5 + (i % 3) * 2.4, top + 1), (t * 0.42 + i / 5) % 1, run); for (let i = 0; i < 6; i++) { const u = (t * 0.5 + i / 6) % 1, v = R(...m(21 - i * 1.4 - u * 5, top + 2 - u * 8)); disc(g, ...v, 3.2 * z, alpha(AL, run * (1 - u * 0.6)), alpha(C.ctrl, run), 1.2); } }
      if (p < 0.13) { T("ماء مالح", ...R(50, top - 9), { at: "t", d: 6, c: C.ctrl }); T("ألومنيوم", ...R(16, top + 9), { at: "c", bg: null, c: C.bg }); T("فولاذ", ...R(50, top + 22), { at: "c", bg: null }); }
      if (run > 0.5) { T("إلكترونات", ...R(76, top + 11), { at: "r", d: 2, c: e }); T("ذرات تخرج", ...R(27, top - 5), { at: "t", d: 13 * z, c: ink, lead: true }); }
      if (k > 0.8 && run < 0.4) { T("مسحوق أبيض", ...R(27, top - 5), { at: "t", d: 13 * z, lead: true }); T("البرغي سليم", ...R(50, top + 22), { at: "c", c: C.hyd }); }
      if (end) { if (pr > 0.8) T("طلاء أساسي", ...R(41, top + 24), { at: "l", d: 14 * z, c: C.hyd }); if (se > 0.8) T("مانع تسرب", ...R(58, top + 24), { at: "r", d: 14 * z, c: C.sys }); if (pa > 0.8) T("طلاء نهائي", ...R(93, top - 2.6), { at: "t", d: 14 * z, lead: true }); if (wa > 9) { T("ماء مالح", ...R(50, top - 11), { at: "t", d: 6, c: C.ctrl }); if (p > 0.94) tick(g, ...R(22, top + 9), 12 * z, C); } }
      return; }
    const k = segLin(p, 0.45, 0.7), one = p < 0.6, wd = W / H > 1.35, q = wd ? 21 : 11; split(W, H).forEach((B, i) => { const F0 = fit(B, 100 - 2 * q, 50, 0), P = (x, y) => F0.P(x - q, y - 16), F = { P, s: F0.s, X: (x) => F0.X(x - q), Y: (y) => F0.Y(y - 16) }; g.save(); g.beginPath(); g.rect(...B); g.clip();
      if (!i) joint(F, ST, AL, none, (x) => k * 15 * (1 - ((x - 50) / 17) ** 2) * rough(x), 6, { thin: 1, eat: 1 }); else joint(F, AL, ST, (d) => k * 2.6 * exp(-d / 40) * rough(d), none, 6, { thin: 1, powder: 1, gap: 0.2 });
      for (let n = 0; n < (i ? 4 : 16); n++) { const s = n % 2 ? -1 : 1, u = (t * 0.45 + n * 0.37) % 1; i ? dot(P, [50 + s * (26 + n * 4), top + 10], [50 + s * 15, top + 10], [50 + s * (2 + n), top + 1], u) : dot(P, [50 + s * 3, top + 14], [50 + s * 16, top + 12], [50 + s * (18 + n * 2.1), top + 1], u); }
      g.restore(); box(g, B[0] + 3, B[1] + 3, B[2] - 6, B[3] - 6, 6, null, one === !i ? e : C.line, one === !i ? 2.4 : 1.2);
      T(i ? "برغي فولاذي" : "برشامة ألومنيوم", ...P(wd ? 50 : 61, top + 23), { at: wd ? "b" : "r", d: 4, c: one === !i ? e : ink }); T(i ? "ألومنيوم" : "فولاذ", ...P(wd ? 31 : i ? 20 : 17, top + 14.5), { at: "c", bg: null, c: i ? C.bg : ink }); const c = [B[0] + B[2] - 26 * z, B[1] + 25 * z]; dial(g, ...c, 14 * z, k, C, { ticks: 4, a0: -90, a1: 270 }); if (one === !i) T("الزمن نفسه", c[0] - 14 * z, c[1], { at: "l", d: 6 }); });
  },
};
