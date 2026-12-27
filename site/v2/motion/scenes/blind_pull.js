// E241: how a pull-type blind rivet is filled. Cut through two sheets above a closed space: the tool pulls the stem up, its wide end spreads the end of the sleeve (blind head), the sheets close up, the shank fills the hole,
// the stem breaks at its groove and its lower part stays as a plug. Then two rivets side by side: friction only, and a locking collar pressed into the head. Vibration shakes the first plug out; in shear the empty tube is
// crushed and the filled one holds. The gap and the sliding are enlarged. FAA-H-8083-31B, ch. 4, p. 4-47, 4-48 (Figure 4-102); FAA-H-8083-30B, ch. 7, p. 7-57 to 7-59; AC 43.13-1B, p. 4-19a, 4-19b.
import { seg, lerp, alpha, mix, z1, tags, box, line, poly, arrow, fade, tick, cross } from "../draw.js";
const { min, sin, PI } = Math;
export default {
  id: "blind_pull", kind: "explode", dur: 28,
  labels: { "قضيب السحب": "Stem", "الجلبة": "Sleeve", "لا تصله اليد": "No hand reaches here", "الرأس الأعمى": "Blind head", "أداة السحب": "Pulling tool", "حشوة": "Plug", "انكسر عند الحز": "Broke at groove", "احتكاك فقط": "Friction only", "طوق قفل": "Locking collar", "سقطت الحشوة": "Plug fell out", "أنبوب فارغ": "Empty tube", "ممتلئ": "Filled" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), s = min(W / 9.2, H / 8.6), y0 = H - 4.75 * s, Y = (y) => y0 + y * s, two = seg(p, 0.5, 0.56), cA = lerp(W / 2, W * 0.26, two), cB = lerp(W * 1.3, W * 0.74, two), mid = (cA + cB) / 2;
    const slv = mix(C.panel, C.ink, 0.66), stm = mix(C.panel, C.ctrl, 0.62), A = mix(C.panel, C.struct, 0.7), B = mix(C.panel, C.sys, 0.42), sk = seg(p, 0.86, 0.94), shake = p > 0.64 && p < 0.74 ? sin(p * 900) * 0.05 : 0, UP = -H / s;
    // the closed space and the skin that shuts it
    box(g, 0, Y(4.2), W, H, 0, mix(C.panel, C.struct, 0.45), null); line(g, [[0, Y(4.2)], [W, Y(4.2)]], C.muted, 1.5);
    const rivet = (cx, x0, x1, o) => {
      const { pull: u, brk, lock, fall, sh } = o, X = (x) => cx + x * s, gap = 0.34 * (1 - seg(u, 0.35, 0.85)), a = 0.75, b0 = a + gap, b1 = b0 + 0.75, fill = seg(u, 0.5, 1), R = lerp(0.9, 1, fill), tail = lerp(2.95, 2.3, u), bul = seg(u, 0.05, 0.8), d = 0.26 * sh, D = (y) => (y < a ? -d : y > b0 ? d : lerp(-d, d, (y - a) / (b0 - a || 1)));
      // the sheets, each with its hole
      for (const [q0, q1, f, e, dx] of [[0, a, A, C.ink, -d], [b0, b1, B, C.sys, d]]) for (const m of [0, 1]) { const l = m ? X(1 + dx) : x0, r = m ? x1 : X(-1 + dx); if (r > l) { box(g, l, Y(q0), r - l, (q1 - q0) * s, 0, f, null); line(g, [[l, Y(q0)], [r, Y(q0)]], e, 1.5); line(g, [[l, Y(q1)], [r, Y(q1)]], e, 1.5); line(g, [[m ? l : r, Y(q0)], [m ? l : r, Y(q1)]], C.muted, 1.2); } }
      if (gap > 0.05) for (const m of [-1, 1]) line(g, [[X(m * 1.5), Y(a + gap / 2)], [m < 0 ? x0 : x1, Y(a + gap / 2)]], alpha(C.caution, 0.55), Math.max(2, gap * s * 0.35), [5, 5]);
      // the sleeve: two cut walls with the head on top and the blind head below; empty and loaded, it is crushed
      const ri = lerp(0.48, 0.6, fill), em = seg(fall, 0.02, 0.15), cr = sh * em, bend = (y) => cr * 0.33 * Math.exp(-(((y - 0.75) / 0.5) ** 2)), wall = (m) => { const P = []; P.push([m * 0.5, -0.8], [m * 1.15, -0.72], [m * 1.75, -0.38], [m * 1.95, 0], [m * R, 0]); for (let y = 0.1; y <= b1; y += 0.13) P.push([m * (R - bend(y) * 0.5), y]); P.push([m * lerp(R, 1.55, bul), b1 + 0.02], [m * lerp(R, 1.72, bul), lerp(b1 + 0.35, b1 + 0.3, bul)], [m * lerp(R, 1.35, bul), lerp(b1 + 0.8, b1 + 0.62, bul)], [m * 0.92, tail], [m * ri, tail]); for (let y = b1; y > 0; y -= 0.13) P.push([m * (ri - bend(y)), y]); P.push([m * 0.5, -0.3]); return P.map((v) => [X(v[0] + (v[1] < 0 ? -d : D(v[1]))), Y(v[1])]); };
      if (o.hole !== false) poly(g, [[-ri, -0.78], [ri, -0.78], [ri, tail], [-ri, tail]].map((v) => [X(v[0] + D(v[1])), Y(v[1])]), C.bg, null);
      for (const m of [-1, 1]) poly(g, wall(m), slv, cr > 0.3 ? C.power : C.ink, cr > 0.3 ? 2 : 1.4);
      // the stem: wide end, plug, groove, pulling part. The groove ends level with the head
      const hd = tail, ny = lerp(-0.12, -0.8, u), wd = lerp(0.46, 0.58, fill); const plug = [[-0.44, ny + 0.02], [0.44, ny + 0.02], [wd, 0.2], [wd, hd], [0.92, hd + 0.1], [0.92, hd + 0.72], [-0.92, hd + 0.72], [-0.92, hd + 0.1], [-wd, hd], [-wd, 0.2]];
      const fy = fall * fall * (4.2 - 0.95 - hd - 0.2), rot = fall > 0.55 ? (fall - 0.55) / 0.45 : 0; g.save(); if (fall > 0) { const px = X(0), py = Y(1); g.translate(px, py + fy * s * (1 - rot) + rot * (4.2 - 0.92 - 1) * s); g.rotate(rot * PI / 2); g.translate(-px, -py); g.globalAlpha = 1 - seg(p, 0.8, 0.84); }
      poly(g, plug.map((v) => [X(v[0] + (fall ? 0 : D(v[1]) * 0.5)), Y(v[1])]), stm, C.ctrl, 1.6); g.restore();
      // the part that goes away with the tool
      const go = brk * 1.7 + 3 * seg(p, 0.455, 0.5); if (!two) { const top = UP, by = ny - go; box(g, X(-0.44), Y(top), 0.88 * s, (by - top) * s, 0, stm, C.ctrl, 1.6); for (let y = by - 0.75; y > -4; y -= 0.3) line(g, [[X(-0.44), Y(y)], [X(0.44), Y(y - 0.12)]], alpha(C.bg, 0.7), 1.6); if (u > 0.9 || brk > 0) line(g, [[X(-0.44), Y(by)], [X(-0.15), Y(by - 0.12)], [X(0.12), Y(by + 0.06)], [X(0.44), Y(by)]], C.accent, 2.6); else line(g, [[X(-0.44), Y(ny)], [X(0.44), Y(ny)]], C.accent, 2.2); }
      if (o.tool > 0) { const ty = lerp(-3.2, -0.86, o.tool) - go; for (const m of [-1, 1]) poly(g, [[m * 0.52, ty], [m * 1.05, ty], [m * 1.5, ty - 0.7], [m * 1.5, UP], [m * 0.52, UP]].map((v) => [X(v[0]), Y(v[1])]), mix(C.panel, C.struct, 0.75), C.ink, 1.4); }
      if (lock > 0) for (const m of [-1, 1]) poly(g, [[m * 0.44, -0.86], [m * 0.84, -0.86], [m * 0.68, -0.38], [m * 0.46, -0.3]].map((v) => [X(v[0]), Y(v[1] - (1 - lock) * 1.2)]), mix(C.panel, C.hyd, 0.75), C.hyd, 1.4);
      return X;
    };
    const u = seg(p, 0.15, 0.26), bk = seg(p, 0.34, 0.41), fall = seg(p, 0.7, 0.765);
    g.save(); g.translate(shake * s, 0);
    if (two > 0) rivet(cB, mid, W + 9, { pull: 1, brk: 1, lock: seg(p, 0.55, 0.585), fall: 0, sh: 0, tool: 0 });
    const X = rivet(cA, -9, two > 0 ? mid : W + 9, { pull: u, brk: bk, lock: 0, fall, sh: sk, tool: two ? 0 : seg(p, 0.02, 0.07) }); g.restore();
    if (two > 0.9) line(g, [[mid, Y(-1.6)], [mid, Y(4.1)]], C.bg, 3);
    if (p > 0.15 && p < 0.32) { arrow(g, X(2.1), Y(-1.2), X(2.1), Y(-2.5), C.accent, 3.2); for (const m of [-1, 1]) arrow(g, X(m * 1.28), Y(-1.9), X(m * 1.28), Y(-1.0), C.accent, 3); }
    // names
    if (p < 0.14) { T("قضيب السحب", X(0.5), Y(-0.98), { at: "r", d: 50, c: C.ctrl, lead: true }); T("الجلبة", X(0.9), Y(2.35), { at: "r", d: 30, lead: true }); T("لا تصله اليد", X(-2.9), Y(3.2), { at: "c", c: C.muted, w: 500 }); }
    if (p > 0.24 && p < 0.32) { T("الرأس الأعمى", X(1.72), Y(1.85), { at: "r", d: 14, c: C.accent }); T("أداة السحب", X(-1.55), Y(-2.2), { at: "l", d: 10, c: C.ink, w: 500 }); }
    if (p > 0.4 && p < 0.46) { line(g, [[X(0.3), Y(-0.92)], [X(1.1), Y(-1.5)]], C.accent, 1.4); T("انكسر عند الحز", X(1.1), Y(-1.5), { at: "r", d: 5, c: C.accent }); T("حشوة", X(0), Y(0.75), { at: "c", bg: 1, c: C.ctrl }); }
    if (p > 0.56 && p < 0.69) { T("احتكاك فقط", cA, Y(-0.9), { at: "t", d: 14, c: C.ctrl }); T("طوق قفل", cB, Y(-0.9), { at: "t", d: 14, c: C.hyd }); }
    if (p > 0.755) { if (p < 0.83) T("سقطت الحشوة", cA, Y(-0.9), { at: "t", d: 14, c: C.power }); else { T("أنبوب فارغ", cA, Y(-0.9), { at: "t", d: 14 + 0.9 * s, c: C.power }); T("ممتلئ", cB, Y(-0.9), { at: "t", d: 14 + 0.9 * s, c: C.hyd }); } }
    if (p > 0.84) { for (const c of [cA, cB]) { arrow(g, c + 1.2 * s, Y(-1.25), c - 1.2 * s, Y(-1.25), C.accent, 3); arrow(g, c - 1.2 * s, Y(3.3), c + 1.2 * s, Y(3.3), C.accent, 3); } if (p > 0.92) { cross(g, cA, Y(-3.15), 11 * z, C); tick(g, cB, Y(-3.15), 11 * z, C); } }
  },
};
