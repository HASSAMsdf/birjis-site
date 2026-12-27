// P257: the cabin from above, nose up, with the roof and the wing taken away: the right door is hinged at its front edge, so it bangs open and the air pushes it back until only a gap is left.
// Beside it what matters: the inside handle (CLOSE is not LOCK), the airplane from behind with and without its pilot, and the normal pattern against the hurried return. No values: a drawing.
import { seg, segLin, lerp, alpha, mix, split, z1, tags, label, top, rear, sky, tree, line, arrow, poly, disc, box, at, runTop, radio, cross, tick, path, curve, D2R } from "../draw.js";
const S = [0, 0.17, 0.4, 0.58, 0.83, 1.01], HULL = [[0.4, -2.6], [0.46, -1.5], [0.53, -0.7], [0.56, -0.38], [0.56, 0.57], [0.5, 1.2], [0.34, 2.6]];
const f3 = (v) => Math.sign(v) * Math.abs(v) ** 0.3, PAT = path([...Array(96)].map((_, i) => [50 + 38 * f3(Math.cos(1.94 - i * 0.07)), 32.5 + 17.5 * f3(Math.sin(1.94 - i * 0.07))]));
export default {
  id: "door_ajar", kind: "flight", dur: 25,
  labels: { "المفصلة": "Hinge", "هواء": "Air", "شق": "Gap", "الحزام مفكوك": "Belt undone", "الحزام مربوط": "Belt fastened", "لا أحد يطير": "Nobody is flying", "دائرة عادية": "Normal pattern", "رجوع مستعجل": "Hurried return", "الأمام": "Front" },
  facts: [],
  draw(g, W, H, p, C, env) {
    let s = 0; while (s < 4 && p >= S[s + 1]) s++; const [A, B] = split(W, H, 0.5), z = z1(W, H), T = tags(g, W, H, C, env), t = p - S[1];
    const k = Math.min(A[2] / 3.3, A[3] / 2.5), M = (x, y) => [A[0] + A[2] / 2 + (x - 0.1) * k, A[1] + A[3] * 0.5 + (y - 0.08) * k];
    // ---- the door: latched, thrown open, held near its frame by the air, then opened and closed on the ground
    const air = s < 1 ? 0 : segLin(p, S[1], S[1] + 0.01) * (1 - seg(p, S[4] - 0.02, S[4])), th = s < 1 ? 0 : s < 4 ? segLin(t, 0, 0.009) * (12 + 62 * Math.exp(-Math.max(0, t - 0.009) / 0.03)) : lerp(12, 50, seg(p, 0.835, 0.87)) * (1 - seg(p, 0.885, 0.915)), a = th * D2R;
    const D = (u, o = 0) => [0.56 + Math.sin(a) * 0.95 * u + Math.cos(a) * o, -0.38 + Math.cos(a) * 0.95 * u - Math.sin(a) * o], reach = s === 2 ? seg(p, 0.42, 0.47) : s === 3 ? 1 - seg(p, 0.58, 0.61) : 0;
    g.save(); g.beginPath(); g.rect(...A); g.clip(); g.fillStyle = mix(C.bg, C.ctrl, s === 0 || s === 4 ? 0.05 : 0.14); g.fillRect(...A);
    if (air > 0.02) for (const n of [-1, 1]) for (let i = 0; i < 6; i++) { const q = []; for (let y = -1.7; y <= 1.7; y += 0.1) q.push(M(n * (0.68 + i * 0.24 + (n > 0 ? Math.sin(a) * (seg(y, -0.45, 0.6) - 0.7 * seg(y, 0.6, 1.5)) * Math.exp(-i * 0.5) : 0)), y)); line(g, q, alpha(C.sys, air * (0.75 - i * 0.08)), 1.8, { dash: [12, 13], off: -p * 2300 - i * 9 }); }
    const hull = [...HULL.map((v) => M(...v)), ...HULL.map(([x, y]) => M(-x, y)).reverse()]; poly(g, hull, mix(C.panel, C.struct, 0.4), mix(C.panel, C.ink, 0.6), 1.6);
    poly(g, [[-0.49, -0.44], [0.49, -0.44], [0.5, 0.6], [0.44, 1.15], [-0.44, 1.15], [-0.5, 0.6]].map((v) => M(...v)), mix(C.bg, C.panel, 0.6)); line(g, [M(-0.48, -0.44), M(0.48, -0.44)], C.struct, 0.09 * k, { cap: "butt" });
    if (th > 1) line(g, [M(0.56, -0.38), M(0.56, 0.57)], mix(C.bg, C.panel, 0.6), 0.09 * k, { cap: "butt" });
    const man = (x, d, own) => { const y = 0.14, tilt = own ? reach * 0.5 : 0, sh = (n) => M(x + d + n * 0.17 * Math.cos(tilt), y + n * 0.17 * Math.sin(tilt)), c = own ? C.ink : C.muted, by = own ? reach * 40 * D2R : 0, w = M(x, -0.31); box(g, ...M(x - 0.19, -0.02), 0.38 * k, 0.42 * k, 5, mix(C.panel, C.struct, 0.5), C.muted, 1);
      const grip = (n) => [w[0] + n * 0.13 * k * Math.cos(by), w[1] + n * 0.13 * k * Math.sin(by)]; line(g, [grip(-1), grip(1)], own ? C.accent : C.muted, 4.5 * z); const e = M(...D(0.8)), hand = own ? [0, 1].map((i) => lerp(grip(1)[i], e[i], reach)) : M(x + 0.1, -0.02);
      line(g, [sh(-1), sh(1)], c, 0.15 * k); line(g, [sh(-1), own ? grip(-1) : M(x - 0.1, -0.02)], c, 0.07 * k); line(g, [sh(1), hand], own && reach > 0.1 ? C.power : c, 0.07 * k);
      const bc = own && reach > 0.2 ? null : C.hyd; if (bc) for (const n of [-0.09, 0.09]) line(g, [M(x + n, y - 0.09), M(x + n, y + 0.17)], bc, 3.4 * z); else line(g, [M(x - 0.2, y + 0.24), M(x - 0.3, y + 0.08), M(x - 0.24, y - 0.12)], C.power, 3 * z); disc(g, ...M(x + d, y + 0.02), 0.1 * k, mix(C.panel, c, 0.85), C.bg, 1); };
    man(0.27, 0, false); man(-0.27, reach * 0.2, true);
    const sc = p > 0.94 ? C.hyd : C.accent; poly(g, [D(0, -0.035), D(1, -0.035), D(1, 0.035), D(0, 0.035)].map((v) => M(...v)), sc, C.ink, 1); disc(g, ...M(0.56, -0.38), 3.6 * z, C.ink);
    const gap = M(0.58 + Math.sin(a) * 0.42, 0.6); if (air > 0.5 && th < 30) { radio(g, gap[0], gap[1], 17 * z, p * 26, C.caution, -2.6); const m = M(...D(0.62, 0.05)); arrow(g, m[0] + 34 * z, m[1] - 30 * z, m[0] + 3 * z, m[1] - 2 * z, C.sys, 3.4, 10); }
    g.restore();
    if (s === 0) T("المفصلة", ...M(0.6, -0.38), { at: "r", d: 10 * z }); if (s === 1 && p > 0.28) { T("هواء", ...M(1.02, 0.02), { at: "r", d: 22 * z, c: C.sys }); T("شق", gap[0], gap[1] + 6 * z, { at: "rb", d: 8 * z, c: C.caution }); }
    if (reach > 0.5) T("الحزام مفكوك", ...M(-0.6, 0.3), { at: "lb", d: 6 * z, c: C.power }); if (s === 3 && p > 0.62) T("الحزام مربوط", ...M(-0.6, 0.3), { at: "lb", d: 6 * z, c: C.hyd });
    // ---- what goes with it
    line(g, B[0] > 0 ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 1.5); g.save(); g.beginPath(); g.rect(...B); g.clip(); const cx = B[0] + B[2] / 2, cy = B[1] + B[3] / 2;
    if (s === 0 || s === 4) { const q = Math.min(B[2] / 240, B[3] / 170), hx = cx + 14 * q, hy = cy + 38 * q, f = s === 4 ? seg(p, 0.925, 0.96) : 0, op = s === 4 ? 1 - seg(p, 0.875, 0.9) : 0, ph = (-90 * f + 55 * op) * D2R, lit = f > 0.8 ? 0 : op > 0.5 ? 2 : 1;
      box(g, hx - 92 * q, hy - 9 * q, 160 * q, 22 * q, 9 * q, mix(C.panel, C.struct, 0.45), C.muted, 1.4);
      const col = [C.hyd, C.caution, C.power][lit]; at(hx, hy, ph, () => { box(g, -7 * q, -66 * q, 14 * q, 72 * q, 7 * q, col, C.ink, 1.3); }, g); disc(g, hx, hy, 6 * q, C.ink); ["LOCK", "CLOSE", "OPEN"].forEach((w, i) => { const e = [-90, 0, 55][i] * D2R, r = [94, 88, 92][i] * q; label(g, w, hx + Math.sin(e) * r, hy - Math.cos(e) * r - (i ? 0 : 20 * q), { s: 14 * q, w: 700, mono: true, c: i === lit ? col : C.muted }); });
      arrow(g, hx - 40 * q, hy + 32 * q, hx - 82 * q, hy + 32 * q, C.muted, 2.4, 8); T("الأمام", hx - 36 * q, hy + 32 * q, { at: "r", d: 4, c: C.muted }); if (f > 0.9) tick(g, hx, hy - 42 * q, 13 * q, C); }
    else if (s < 3) { const u = Math.min(B[2] * 0.62, B[3] * 1.05), v = seg(p, 0.43, 0.56), hz = B[1] + B[3] * 0.62, bank = 9 * Math.exp(-t / 0.035) * Math.sin(t * 95) + 52 * v, y = B[1] + B[3] * (lerp(0.55, 0.33, seg(p, 0.17, 0.36)) + 0.33 * v * v), e = u / 11; sky(g, ...B, C); g.fillStyle = mix(C.bg, C.hyd, 0.24); g.fillRect(B[0], hz, B[2], B[3]);
      for (const x of [0.08, 0.19, 0.93]) tree(g, B[0] + x * B[2], hz + 14 * z, 30 * z, C); const X = cx + v * B[2] * 0.1; rear(g, X, y, u, bank, C, {}); at(X, y, bank * D2R, () => { const o = Math.sin(a) * 0.95 * e; poly(g, [[0.54 * e, 0.12 * e], [0.54 * e + o, 0.16 * e], [0.54 * e + o, 1.02 * e], [0.54 * e, 1.12 * e]], alpha(C.accent, 0.8), C.accent, 1.5); }, g);
      if (v > 0.6) { cross(g, B[0] + 22 * z, B[1] + 22 * z, 12 * z, C); T("لا أحد يطير", X, y - 0.3 * u, { at: "tlr", d: 6, c: C.power }); } }
    else { const q = Math.min(B[2] / 100, B[3] / 64), V = (x, y) => [cx + (x - 50) * q, cy + (y - 33) * q]; g.fillStyle = mix(C.bg, C.hyd, 0.2); g.fillRect(...B); const u = lerp(0.03, 0.97, segLin(p, 0.59, 0.815)), m = PAT.at(u), way = (n, o) => line(g, PAT.part(0, n).map((v) => V(...v)), C.hyd, 2.4, o); runTop(g, ...V(50, 50), 54 * q, 6 * q, 90, C); way(1, { dash: [2, 7] }); way(u);
      line(g, curve([[82, 50], [85, 45], [82, 39], [76, 39.5], [70, 45], [62, 50]], 6).map((v) => V(...v)), C.power, 2.2, { dash: [5, 5] }); cross(g, ...V(73, 38), 7 * z, C); top(g, ...V(m.x, m.y), 25 * z, m.a / D2R + 90, C); T("رجوع مستعجل", ...V(66, 34), { at: "l", d: 2, c: C.power }); T("دائرة عادية", ...V(50, 15), { at: "tb", d: 7, c: C.hyd }); }
    g.restore();
  },
};
