// E187: heat joins the head to the barrel, and heat straightens the bore (PP p. 1-14, 1-15). Above (or on the left) the real barrel, head and base nuts of the front right cylinder, seen from above with the nose up the page;
// below a cut through the same cylinder the same way round: the exhaust valve is on the nose's side. Every difference in size, the choke and the spread of the fins are drawn far larger than they are.
import { seg, segLin, lerp, alpha, mix, z1, tags, fit, line, arrow, box, poly, pipe } from "../draw.js";
const wide = (W, H) => W / H > 1.35, joined = (p) => seg(p, 0.22, 0.31), hotHead = (p) => seg(p, 0.1, 0.17) * (1 - seg(p, 0.32, 0.4)), cold = (p) => seg(p, 0.11, 0.18) * (1 - seg(p, 0.32, 0.4)), run = (p) => seg(p, 0.6, 0.7);
export default {
  id: "bore_straightens", kind: "diagram", dur: 24, three: "aircraft",
  labels: { "البرميل": "Barrel", "الرأس": "Head", "أسنان لولبية": "Threads", "ساخن فيتسع": "Hot, so it widens", "بارد فيضيق": "Cold, so it narrows", "وصلة محكمة": "Gastight joint", "أضيق هنا": "Narrower here", "الفراغ متساوٍ": "Even gap", "الطرف الأسخن": "The hotter end", "جهة العادم": "Exhaust side", "جهة السحب": "Intake side", "صواميل القاعدة": "Base nuts", "المكبس": "Piston" },
  facts: [],
  rect: (W, H) => (wide(W, H) ? [0, 0, W * 0.36, H] : [0, 0, W, H * 0.37]),
  view(p, C) {
    const off = 0.075 * (1 - joined(p)), h = hotHead(p) > 0.4, c = cold(p) > 0.4, bore = p > 0.43 && p < 0.8, fin = p >= 0.8;
    return { only: ["cylinder_barrel", "cylinder_head", "cylinder_base_nut", ...(fin ? ["exhaust_valve"] : [])], ghost: bore || fin ? ["cylinder_head"] : [], move: { cylinder_head: [0, 0, off] },
      glow: { ...(h ? { cylinder_head: C.accent } : {}), ...(c ? { cylinder_barrel: C.ctrl } : {}), ...(fin ? { exhaust_valve: C.accent } : {}) },
      cam: { fit: ["cylinder_base_nut", "valve_spring_retainer"], dir: [-0.6, lerp(0.8, 1.5, p), 0.12], k: 1.6, fov: 26 } };
  },
  over(g, W, H, p, C, env) {
    const w = wide(W, H), z = z1(W, H), T = tags(g, W, H, C, env), F = fit(w ? [W * 0.36, 0, W * 0.64, H] : [0, H * 0.36, W, H * 0.64], 270, 178, w ? 6 : 4), k = F.s, P = F.P, st = mix(C.panel, C.struct, 0.75), al = mix(C.panel, C.struct, 0.42);
    const off = 62 * (1 - joined(p)), eh = 0.085 * hotHead(p), eb = 0.075 * cold(p), r = run(p), Y = (y, e = 0) => 89 + y * (1 + e), ch = (x) => 9 * seg(x, 62, 146) * (1 - r), PL = (q, f, e) => poly(g, q.map((a) => P(...a)), f, e, 1.4), hb = mix(st, C.accent, 0.7 * r);
    // the crankcase wall, the barrel's flange and its nuts
    for (const s of [-1, 1]) { PL([[0, Y(s * 47)], [12, Y(s * 47)], [12, Y(s * 86)], [0, Y(s * 86)]], mix(C.panel, C.struct, 0.25), C.muted); PL([[13, Y(s * 44)], [21, Y(s * 44)], [21, Y(s * 68)], [13, Y(s * 68)]], st, C.muted); PL([[21, Y(s * 56)], [29, Y(s * 56)], [29, Y(s * 65)], [21, Y(s * 65)]], mix(C.panel, C.ink, 0.6), C.ink); }
    // the barrel: its wall is thicker inside toward the head, its fins are cut from the same metal, its end is threaded
    const X = [4, 40, 62, 76, 90, 104, 118, 132, 146]; g.save();
    for (const s of [-1, 1]) {
      const cb = cold(p) > 0.02 ? mix(st, C.ctrl, 0.8 * cold(p)) : st; for (let i = 0; i < 6; i++) PL([[36 + i * 12, Y(s * 44, -eb)], [39.5 + i * 12, Y(s * 44, -eb)], [39 + i * 12, Y(s * 58, -eb)], [37 + i * 12, Y(s * 58, -eb)]], cb, C.muted);
      const grd = g.createLinearGradient(F.X(30), 0, F.X(146), 0); grd.addColorStop(0, cb); grd.addColorStop(1, r > 0.01 ? hb : cb);
      const thr = []; for (let i = 0; i <= 8; i++) thr.push([112 + i * 4.25, Y(s * (i % 2 ? 41.4 : 44), -eb)]);
      poly(g, [...X.map((x) => [x, Y(s * (37 - ch(x)), -eb)]), ...thr.reverse(), [4, Y(s * 44, -eb)]].map((a) => P(...a)), grd, C.ink, 1.3);
    }
    g.restore();
    // the head: it slides over the threads; more and deeper fins on the exhaust valve's side
    const ha = mix(al, C.accent, 0.75 * hotHead(p)), hx = (x) => x + off, hot = seg(p, 0.8, 0.87);
    for (const s of [-1, 1]) {
      const n = s < 0 ? 12 : 7, d = s < 0 ? 84 : 70, g1 = 84 / n; for (let i = 0; i < n; i++) { const x = hx(113 + i * g1), c = s < 0 ? mix(ha, C.accent, 0.75 * hot) : ha; PL([[x, Y(s * 55, eh)], [x + 4, Y(s * 55, eh)], [x + 3.2, Y(s * d, eh)], [x + 0.8, Y(s * d, eh)]], c, s < 0 && hot > 0.5 ? C.accent : C.muted); }
      const thr = []; for (let i = 0; i <= 8; i++) thr.push([hx(112 + i * 4.25), Y(s * (i % 2 ? 41.4 : 44), eh)]); PL([...thr, [hx(146), Y(s * 37, eh)], [hx(156), Y(s * 33, eh)], [hx(163), Y(s * 24, eh)], [hx(167), 89 - s], [hx(196), 89 - s], [hx(196), Y(s * 57, eh)], [hx(112), Y(s * 57, eh)]], ha, null); line(g, [...thr, [hx(146), Y(s * 37, eh)], [hx(156), Y(s * 33, eh)], [hx(163), Y(s * 24, eh)], [hx(167), Y(0)]].map((a) => P(...a)), C.ink, 1.4); line(g, [[hx(112), Y(s * 44, eh)], [hx(112), Y(s * 57, eh)], [hx(196), Y(s * 57, eh)], [hx(196), Y(0)]].map((a) => P(...a)), C.muted, 1.4);
      const e = s < 0, vy = s * 16, vc = e ? mix(mix(C.panel, C.ink, 0.7), C.accent, hot) : mix(C.panel, C.ink, 0.7); PL([[hx(160), Y(vy - 12)], [hx(163.5), Y(vy - 12)], [hx(170), Y(vy - 2.4)], [hx(206), Y(vy - 2.4)], [hx(206), Y(vy + 2.4)], [hx(170), Y(vy + 2.4)], [hx(163.5), Y(vy + 12)], [hx(160), Y(vy + 12)]], vc, C.ink); }
    // the straight line to compare the wall with, and the piston going up and down in the bore
    const pi = seg(p, 0.42, 0.46); if (pi > 0.01) { g.save(); g.globalAlpha *= pi; for (const s of [-1, 1]) line(g, [P(24, Y(s * 37)), P(150, Y(s * 37))], C.ink, 1.5, { dash: [6, 5] });
      const u = p < 0.62 ? seg(p, 0.47, 0.56) : 0.5 + 0.5 * Math.cos(segLin(p, 0.64, 0.775) * Math.PI * 4), px = lerp(48, 108, u); if (p < 0.6) box(g, ...P(48, Y(-26)), 36 * k, 52 * k, 3 * k, null, C.muted, 1.4); if (p < 0.8) { box(g, ...P(px, Y(-26)), 36 * k, 52 * k, 3 * k, mix(C.panel, C.ink, 0.5), C.ink, 1.3); line(g, [P(6, Y(0)), P(px + 12, Y(0))], mix(C.panel, C.ink, 0.65), 9 * k); for (const i of [20, 26, 32]) for (const s of [-1, 1]) line(g, [P(px + i, Y(s * 18)), P(px + i, Y(s * (36 - ch(px + i))))], C.bg, 1.8 * k); } g.restore(); }
    // the heat that leaves by the fins
    if (hot > 0.05) { for (const [x, y, n] of [[126, -1, 1], [147, -1, 1], [168, -1, 1], [189, -1, 1], [150, 1, 0], [180, 1, 0]]) pipe(g, [P(lerp(x, 166, 0.55), Y(y * 34)), P(x, Y(y * (n ? 86 : 72)))], C, C.accent, hot, p * 900 * k, { w: n ? 4 * k : 2.2 * k, gap: 13 * k, bare: true }); }
    // names; the ones in the free corners at the left have a line to what they name
    const n = (t, x, y, o) => T(t, ...P(x, y), { at: "c", ...o }), hi = { c: C.accent, w: 700 }, far = (t, s, x, y, o = hi) => { line(g, [P(100, Y(s * 73)), P(x, Y(y))], alpha(o.c, 0.8), 1.4); n(t, 68, Y(s * 73), o); };
    if (p < 0.1) { n("البرميل", 68, Y(0)); n("الرأس", hx(182), Y(0), { bg: C.bg }); far("أسنان لولبية", -1, 128, -45); line(g, [P(44, Y(80)), P(28, Y(63))], C.muted, 1.4); n("صواميل القاعدة", 78, Y(80)); }
    else if (p < 0.25) { far("ساخن فيتسع", 1, hx(126), 52); n("بارد فيضيق", 68, Y(0), { c: C.ctrl, w: 700 }); }
    else if (p > 0.33 && p < 0.44) far("وصلة محكمة", 1, 128, 44);
    else if (p > 0.46 && p < 0.6) { far("أضيق هنا", 1, 140, 33); far("المكبس", -1, 120, -20, { c: C.ink }); }
    else if (p > 0.64 && p < 0.79) { far("الطرف الأسخن", -1, 138, -41); far("الفراغ متساوٍ", 1, 112, 31, { c: C.hyd, w: 700 }); }
    else if (p > 0.82) { n("جهة العادم", 66, Y(-73), hi); n("جهة السحب", 66, Y(73)); }
  },
};
