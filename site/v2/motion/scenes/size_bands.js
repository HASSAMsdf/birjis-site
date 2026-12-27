// E177: the size of a part read as the height of its top edge, much enlarged. Five pins of one order do not come out alike; the two limits (more room above the written size than below it) sort them. The hole has a range of its own,
// above the pin's: so the largest pin still has a clearance in the smallest hole. A pin over its limit enters a large hole and stops at a small one. Last, a part larger than its hole is pressed in and stays
// (FAA-H-8083-30B p. 4-9 and 4-17). Heights are in steps of the picture, no numbers.
import { seg, lerp, alpha, mix, tags, z1, line, arrow, box, tick, cross, cl } from "../draw.js";
const PINS = [0.7, 3.2, -0.45, 1.8, -1.9], UP = 2.2, LOW = -0.8, H0 = 3.3, H1 = 5.6;
export default {
  id: "size_bands", kind: "diagram", dur: 25,
  labels: { "المقاس المكتوب": "Written size", "الحد الأعلى": "Upper limit", "الحد الأدنى": "Lower limit", "مدى المسمار": "Range of the pin", "مدى الثقب": "Range of the hole", "أصغر خلوص": "Least clearance", "أكبر خلوص": "Most clearance", "فوق الحد": "Over the limit", "لا يدخل": "Does not enter", "أكبر من الثقب": "Larger than the hole", "ثابتة بالكبس": "Fixed by pressing", "مكبّر كثيراً": "Much enlarged" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), u = H * 0.043, y0 = H * 0.5, B = H * 0.88, Y = (v) => y0 - v * u, m = W * 0.03, hx = W * 0.5, hr = W * 0.97, top = H * 0.1, steel = mix(C.panel, C.struct, 0.75);
    // a round bar lying on the base line, broken in its height: only its upper edge is to scale
    const bar = (x, w, v, c, a = 1) => { if (a <= 0) return; g.save(); g.globalAlpha *= a; const t = Y(v), q = g.createLinearGradient(0, t, 0, B); [[0, 0.25], [0.35, 0.75], [1, 0.12]].forEach(([k, s]) => q.addColorStop(k, mix(C.bg, C.struct, s))); box(g, x, t, w, B - t, 3, q, C.muted, 1.2); line(g, [[x + 1, t], [x + w - 1, t]], c, 3.4 * z, { cap: "butt" });
      const e = []; for (let i = 0; i <= 10; i++) e.push([x + w * i / 10, H * 0.765 + (i % 2 ? 2.5 : -2.5) * z]); line(g, e, C.bg, 6 * z, { cap: "butt" }); g.restore(); };
    const band = (x0, x1, a, b, c, k) => { if (k <= 0) return; g.fillStyle = alpha(c, 0.2 * k); g.fillRect(x0, Y(b), (x1 - x0) * k, Y(a) - Y(b)); for (const v of [a, b]) line(g, [[x0, Y(v)], [lerp(x0, x1, k), Y(v)]], c, 1.8 * z, { cap: "butt" }); };
    line(g, [[m, B], [W - m, B]], C.muted, 2); T("مكبّر كثيراً", W / 2, B, { at: "b", c: C.muted, d: 5 * z, w: 500 });
    const lim = seg(p, 0.17, 0.23), go = seg(p, 0.345, 0.385), nx = W * 0.7;
    if (go < 1) {   // the five pins and the limits of the pin
      const w = W * 0.1; g.save(); g.globalAlpha = 1 - go; PINS.forEach((v, i) => { const r = seg(p, 0.01 + i * 0.018, 0.05 + i * 0.018), x = m + W * 0.012 + i * W * 0.13, bad = v > UP || v < LOW, j = seg(p, 0.23 + i * 0.016, 0.245 + i * 0.016); bar(x, w, lerp(-7, v, r), j ? (bad ? C.power : C.hyd) : C.accent); if (j) { const q = [x + w / 2, Y(v) + (v < LOW ? 17 : -15) * z, 8.5 * z * j, C]; bad ? cross(g, ...q) : tick(g, ...q); } });
      line(g, [[m, y0], [W - m, y0]], C.ink, 1.6 * z, { dash: [8 * z, 4 * z] }); band(m, W - m, LOW, UP, C.accent, lim); g.restore(); if (p < 0.17) T("المقاس المكتوب", W - m - 44 * z, y0, { at: "t", d: 6 * z }); else if (p < 0.345) { T("الحد الأعلى", W - m - 38 * z, Y(UP), { at: "t", d: 5 * z, c: C.accent }); T("الحد الأدنى", W - m - 38 * z, Y(LOW), { at: "b", d: 5 * z, c: C.accent }); }
    }
    if (go > 0) {
      const a4 = seg(p, 0.55, 0.61), a5 = seg(p, 0.69, 0.71), back = seg(p, 0.775, 0.8), a6 = seg(p, 0.86, 0.885), hv = p < 0.84 ? lerp(H0, H1, a4 - back) : lerp(H0, 4.4, a6), press = p > 0.875;
      const v = press ? 7.4 : p > 0.7 ? 4.5 : lerp(UP, LOW, a4), inn = p < 0.7 ? seg(p, 0.41, 0.48) : press ? 0 : seg(p, 0.72, 0.755) - seg(p, 0.765, 0.785) + 0.38 * seg(p, 0.8, 0.82), L = W * 0.33, xp = lerp(m + W * 0.02, hx + W * 0.075, inn), pr = seg(p, 0.91, 0.97), vis = p < 0.69 ? go : p < 0.7 ? 1 - a5 : p < 0.86 ? seg(p, 0.7, 0.72) : press ? seg(p, 0.88, 0.9) : 1 - a6, red = p > 0.7 && !press;
      g.save(); g.globalAlpha = go; const X0 = lerp(W, hx, go), dx = X0 - hx;
      const xx = press ? lerp(xp, hx + W * 0.075, pr) : red && p > 0.8 ? Math.min(xp, hx - L) : xp;
      bar(xx, L, v, red ? C.power : press ? C.hyd : C.accent, vis);
      // the block cut open: roof, end wall, floor; its roof is the size of the hole
      const roof = Y(hv), cut = [[hx + dx, top], [hr + dx, top], [hr + dx, B + 1], [hr - W * 0.045 + dx, B + 1], [hr - W * 0.045 + dx, roof], [hx + dx, roof]]; g.beginPath(); cut.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.closePath(); g.fillStyle = mix(C.panel, C.struct, 0.45); g.fill(); g.save(); g.clip(); for (let i = 0; i < 40; i++) line(g, [[hx + i * 13 * z - H, B], [hx + i * 13 * z, B - H]], alpha(C.ink, 0.16), 1); g.restore(); line(g, cut, C.muted, 1.5, { close: true }); line(g, [[hx + dx, roof], [hr - W * 0.045 + dx, roof]], C.ctrl, 3.4 * z, { cap: "butt" });
      // the part pressed in overlaps the metal round it
      if (press) { const x1 = Math.max(hx, xx), x2 = Math.min(xx + L, hr - W * 0.045); if (xx + L > hx) { g.fillStyle = alpha(C.accent, 0.45); g.fillRect(x1, Y(v), x2 - x1, roof - Y(v)); line(g, [[x1, Y(v)], [x2, Y(v)]], C.accent, 1.6, { dash: [5, 3] }); } if (pr < 1) arrow(g, xx - 1, (Y(v) + B) / 2, xx + W * 0.09, (Y(v) + B) / 2, C.accent, 6 * z, 15 * z); }
      g.restore();
      const tw = hr - W * 0.045; if (!press) { band(m, hx - 4, LOW, UP, C.accent, go * (1 - a6)); band(hx + 2, tw, H0, H1, C.ctrl, go * (1 - a6)); }
      if (go > 0.95 && p < 0.7) { T("مدى المسمار", m + W * 0.14, Y(UP), { at: "t", d: 6 * z, c: C.accent }); T("مدى الثقب", nx, Y(H1), { at: "t", d: 6 * z, c: C.ctrl }); }
      const gap = (n) => { const x = hx + W * 0.2, a = Y(v), b = roof; line(g, [[x - 7 * z, a], [x + 7 * z, a]], C.ink, 1.5); line(g, [[x, a], [x, b]], C.ink, 2.6 * z); T(n, x, a, { at: "b", d: 9 * z }); }; if (p > 0.48 && p < 0.55) gap("أصغر خلوص"); if (p > 0.61 && p < 0.69) gap("أكبر خلوص");
      if (red && p > 0.72 && p < 0.86) T("فوق الحد", m + W * 0.14, Y(v), { at: "t", d: 7 * z, c: C.power }); if (p > 0.815 && p < 0.86) { cross(g, hx, Y(v) + 3, 11 * z, C); T("لا يدخل", nx, Y(1.2), { at: "c", c: C.power }); }
      if (press && p > 0.89) { if (pr < 0.5) T("أكبر من الثقب", m + W * 0.19, Y(v), { at: "t", d: 7 * z }); else { T("أكبر من الثقب", hx + W * 0.075, Y((v + hv) / 2), { at: "l", d: W * 0.12, c: C.accent, lead: true }); T("ثابتة بالكبس", nx, H * 0.62, { at: "c", c: C.hyd }); } }
    }
  },
};
