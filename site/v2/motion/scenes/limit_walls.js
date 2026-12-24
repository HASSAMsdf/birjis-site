// E017: two limits run together, operating hours (the upper wall) and calendar years (the wall on the right). A busy trainer reaches the hours first, a parked aircraft the years first while its cylinder rusts inside.
// For a private operator the limit is a recommendation (dashed): going on needs steady trends; a binding paper makes it a real wall. A life-limited part is replaced at its wall and the new one starts from zero.
import { seg, lerp, cl, alpha, mix, split, z1, tags, sky, land, line, disc, box, doc, axes, side, hangar, fade, cog, cloud } from "../draw.js";
const HV = 0.74, YU = 0.8;
export default {
  id: "limit_walls", kind: "diagram", dur: 26,
  labels: { "السنوات": "Years", "ساعات التشغيل": "Operating hours", "حد الساعات": "Hour limit", "حد السنوات": "Year limit", "تطير كثيراً": "Flies a lot", "واقفة طويلاً": "Parked for long", "تآكل داخلي": "Corrosion inside", "مؤشرات مستقرة": "Steady trends", "إلزامي": "Mandatory", "قطعة محددة العمر": "Life-limited part", "قطعة جديدة": "New part", "استهلاك الزيت": "Oil consumption", "الانضغاط": "Compression", "تحليل الزيت": "Oil analysis" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.6), z = z1(W, H), T = tags(g, W, H, C, env), wide = B[0] > 0, life = p > 0.83, bind = seg(p, 0.71, 0.74), hard = life || bind > 0.5, m = 24 * z, wc = hard ? C.power : C.accent;
    const b = [A[0] + m, A[1] + (wide ? 34 : 26) * z, A[2] - m * 1.5, A[3] - (wide ? 70 : 52) * z], { X, Y } = axes(g, b, C, { xn: env.t("السنوات"), yn: env.t("ساعات التشغيل") }); g.fillStyle = alpha(C.hyd, 0.07); g.fillRect(X(0), Y(HV), X(YU) - X(0), Y(0) - Y(HV));
    // a wall: dashed while it only advises, thick and hatched once it binds
    const wall = (a, e) => { line(g, [a, e], wc, (hard ? 4.5 : 2.4) * z, hard ? {} : { dash: [8, 6] }); if (hard) for (let i = 0; i < 24; i++) { const k = (i + 0.4) / 24, x = lerp(a[0], e[0], k), y = lerp(a[1], e[1], k); line(g, [[x, y], [x + 7 * z, y - 7 * z]], alpha(wc, 0.75), 1.5); } };
    wall([X(0), Y(HV)], [X(YU), Y(HV)]); if (!life) wall([X(YU), Y(HV)], [X(YU), Y(0)]);
    const run = (u0, v0, u1, v1, k, c, o) => { const e = [X(lerp(u0, u1, k)), Y(lerp(v0, v1, k))]; line(g, [[X(u0), Y(v0)], e], c, 3.4 * z, o); disc(g, ...e, 5 * z, c, C.bg, 1.5); return e; }, ring = (e) => disc(g, ...e, (10 + 4 * Math.abs(Math.sin(p * 90))) * z, null, wc, 2.4);
    g.save(); g.beginPath(); g.rect(...B); g.clip(); g.fillStyle = C.panel; g.fillRect(...B); g.restore(); line(g, wide ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 1.5);
    T("حد الساعات", X(0.62), Y(HV), { at: p < 0.555 ? "t" : "b", d: 6 * z, c: wc });
    if (life) { // the used part goes out with a tag, the new one starts from zero
      const n = seg(p, 0.945, 1), k = seg(p, 0.905, 0.95), r = Math.min(B[2] * 0.2, B[3] * 0.24), cx = B[0] + B[2] / 2, y = B[1] + B[3] * 0.5, x = cx - B[2] * 0.25 * k;
      run(0, 0, 0.4, HV, seg(p, 0.84, 0.9), C.ctrl); if (k > 0) { line(g, [[X(0.4), Y(HV)], [X(0.4), Y(HV * (1 - k))]], C.power, 2.4 * z, { dash: [4, 5] }); cog(g, lerp(W + r, cx + B[2] * 0.25, k), y, r, k * 4, 12, C, C.hyd); } if (n > 0) T("قطعة جديدة", ...run(0.4, 0, 0.62, 0.41, n, C.hyd), { at: "r", d: 9 * z, c: C.hyd });
      cog(g, x, y, r, 0, 12, C, k > 0 ? C.muted : C.ctrl); if (k > 0) { line(g, [[x, y - r * 0.6], [x, y - r * 1.4]], C.ink, 1.6); box(g, x - r * 0.45, y - r * 1.75, r * 0.9, r * 0.5, 2, C.power, C.ink, 1); } T("قطعة محددة العمر", x, y + r, { at: "b", d: 7 * z, c: k > 0 ? C.muted : C.ctrl }); return; }
    // both dots move with the same calendar: t is the share of the years
    const t = seg(p, 0.03, 0.17) * 0.1 + seg(p, 0.2, 0.34) * 0.24 + seg(p, 0.4, 0.51) * 0.46, h = Math.min(t, 0.34) / 0.34, e2 = run(0, 0, YU, 0.17, t / YU, p > 0.555 ? alpha(C.sys, 0.3) : C.sys), e1 = run(0, 0, 0.34, HV, h, C.ctrl);
    if (p < 0.555) {
      T("حد السنوات", X(YU), Y(0.5), { at: "l", d: 7 * z, c: wc }); if (p > 0.33) ring(p < 0.45 ? e1 : e2); if (p > 0.1) { T("تطير كثيراً", e1[0], e1[1] + (p > 0.2 ? 19 * z : 0), { at: "r", d: 11 * z, c: C.ctrl }); T("واقفة طويلاً", e2[0], e2[1] - (p < 0.45 ? 0 : 22 * z), { at: p < 0.45 ? "r" : "l", d: 11 * z, c: C.sys }); }
      for (let i = 0; i < 2; i++) { const f = wide ? [B[0], B[1] + i * B[3] / 2, B[2], B[3] / 2] : [B[0] + i * B[2] / 2, B[1], B[2] / 2, B[3]], cx = f[0] + f[2] / 2, gy = f[1] + f[3] * 0.8, u = Math.min(f[2], f[3] * 1.5); g.save(); g.globalAlpha = p < 0.2 || p > 0.38 === i > 0 ? 1 : 0.35; g.beginPath(); g.rect(...f); g.clip(); sky(g, ...f, C); land(g, f[0], gy, f[2], f[3], C);
        if (!i) { cloud(g, f[0] + f[2] * (1.3 - (p * 7 % 1) * 1.6), f[1] + f[3] * 0.22, u * 0.3, C); side(g, cx, f[1] + f[3] * 0.48, u * 0.62, 2, C, { prop: p * 90 }); }
        else { g.lineJoin = g.lineCap = "round"; hangar(g, cx - u * 0.1, gy, u * 0.82, u * 0.4, C); side(g, cx - u * 0.12, gy - u * 0.105, u * 0.55, 0, C, {}); const r = u * 0.2, x = f[0] + f[2] - r - 6, y = f[1] + r + 6, q = seg(p, 0.41, 0.52), v = mix(C.panel, C.struct, 0.8); // the bore of a cylinder that stands still
          if (q > 0) { g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.fillStyle = C.bg; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.fillStyle = v; g.fillRect(x - r, y - r, r * 0.45, 2 * r); g.fillRect(x + r * 0.55, y - r, r, 2 * r); box(g, x - r * 0.52, y + r * 0.15, r * 1.04, r, 2, C.struct, C.muted, 1); for (let j = 0; j < 14; j++) disc(g, x + (j % 2 ? 1 : -1) * r * (0.55 + (j * 3 % 4) * 0.02), y - r * 0.8 + j * r * 0.07, r * (0.05 + (j * 5 % 3) * 0.025) * cl(q * 2.4 - j * 0.1, 0, 1), mix(C.power, C.accent, 0.35)); } g.restore(); g.save(); if (q > 0) disc(g, x, y, r, null, C.ink, 2.2); if (p > 0.44) T("تآكل داخلي", x - r, y, { at: "lb", d: 5 * z, c: C.power }); }
        g.restore(); box(g, f[0] + 1.5, f[1] + 1.5, f[2] - 3, f[3] - 3, 2, null, i ? C.sys : C.ctrl, 2.4); }
      return; }
    if (bind > 0.5) ring(e1); else { run(0.34, HV, 0.45, 0.98, seg(p, 0.575, 0.66), C.ctrl, { dash: [3, 6] }); T("مؤشرات مستقرة", X(0.45), Y(0.92), { at: "r", d: 13 * z, c: C.hyd }); }
    fade(g, 1 - bind, () => ["استهلاك الزيت", "الانضغاط", "تحليل الزيت"].forEach((n, i) => { const w = wide ? B[2] - 24 : B[2] / 3 - 12, h = wide ? B[3] / 3 - 14 : B[3] - 14, x = B[0] + (wide ? 12 : 6 + i * B[2] / 3), y = B[1] + (wide ? 8 + i * B[3] / 3 : 7), q = [], k = seg(p, 0.56 + i * 0.03, 0.63 + i * 0.03); box(g, x, y, w, h, 6, C.bg, C.line, 1.5); for (let j = 0; j <= 12 * k; j++) { q.push([x + 10 + (w - 20) * j / 12, y + h * (0.62 + 0.035 * Math.sin(j * 2.1 + i * 2))]); if (j % 3 === 0) disc(g, ...q[j], 2.8 * z, C.hyd); } line(g, q, C.hyd, 2.2); if (bind < 0.05) T(n, x + w / 2, y + 2, { at: "b", d: 2, w: 500, mw: w - 6 }); }));
    fade(g, bind, () => { const h = Math.min(B[3] * (wide ? 0.7 : 0.84), B[2] * 0.8), w = h * 0.74, x = B[0] + B[2] * (wide ? 0.5 : 0.36) - w / 2, y = B[1] + (B[3] - h) * (wide ? 0.75 : 0.5) + (1 - bind) * 20; doc(g, x, y, w, h, C, { c: C.power, tab: C.power }); if (bind > 0.5) T("إلزامي", wide ? x + w / 2 : x + w, wide ? y : y + h / 2, { at: wide ? "t" : "r", d: 9 * z, c: C.power }); });
  },
};
