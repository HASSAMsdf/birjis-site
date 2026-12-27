// E161: how charge leaves the airplane. Rain leaves negative charge on the skin; it runs to the trailing edges and leaves the wicks quietly; with a broken bonding strap it jumps at the hinge and the radio hears it; lightning takes the same road and burns the hinge, unless the strap carries it round.
import { seg, ease, lerp, alpha, mix, split, z1, tags, line, poly, disc, box, path, fade, bolt, top, topAt, curve, label } from "../draw.js";
export default {
  id: "charge_way_out", kind: "flow", dur: 32,
  labels: { "شحنة سالبة": "Negative charge", "فتيلة تفريغ": "Static wick", "المفصلة": "Hinge", "شريط الربط": "Bonding jumper", "الشريط مقطوع": "Broken jumper", "صوت الراديو": "Radio sound", "الصاعقة": "Lightning", "احتراق": "Burning", "سطح ثابت": "Fixed surface", "سطح متحرك": "Moving surface" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, W > H * 1.35 ? 0.56 : 0.58), z = z1(W, H), T = tags(g, W, H, C, env), wide = B[0] > 0, L = Math.min(A[3] * 0.94, A[2] * 0.7), cx = A[0] + A[2] / 2, cy = A[1] + (A[3] - L) / 2 + L * 0.32;
    const steel = mix(C.panel, C.struct, 0.62), alu = mix(C.panel, C.ctrl, 0.4), broke = seg(p, 0.4, 0.43) * (1 - seg(p, 0.79, 0.82)), rainy = 1 - seg(p, 0.6, 0.63), storm = seg(p, 0.6, 0.64);
    const hit = (a) => seg(p, a, a + 0.05) * (1 - seg(p, a + 0.11, a + 0.15)), H1 = hit(0.64), H2 = hit(0.84), strike = Math.max(H1, H2), glow = storm ? 0.1 + 0.22 * strike : 0;
    line(g, wide ? [[B[0], 14], [B[0], H - 12]] : [[12, B[1]], [W - 12, B[1]]], C.line, 1);
    if (glow) { g.fillStyle = alpha(C.accent, glow * 0.5); g.fillRect(...A); }
    if (rainy > 0) for (let i = 0; i < 38; i++) { const x = A[0] + 6 + ((i * 0.618) % 1) * (A[2] - 12), y = A[1] + 4 + ((i * i * 0.137 + p * 11) % 1) * (A[3] - 18); line(g, [[x, y], [x, y + 9 * z]], alpha(C.ctrl, 0.55 * rainy), 1.3); }
    top(g, cx, cy, L, 0, C, {});
    // the wicks: short rods behind the trailing edges
    const wk = []; for (const n of [0, 1]) { const q = topAt("aileron", cx, cy, L, 0, n), e = topAt("elevator", cx, cy, L, 0, n), sg = q[0] > cx ? 1 : -1; wk.push([q[0] + sg * L * 0.06, q[1] + L * 0.022], [q[0] + sg * L * 0.15, q[1] + L * 0.018], [e[0] + (e[0] > cx ? 1 : -1) * L * 0.07, e[1] + L * 0.026]); }
    for (const [x, y] of wk) line(g, [[x, y], [x, y + L * 0.045]], C.ink, 2 * z);
    // negative charge: it gathers where the rain hits, and later runs to a wick and leaves
    const go = p > 0.18 ? 1 : 0, N = 26; if (p < 0.62) for (let i = 0; i < N; i++) { const u = ((i * 0.618) % 1) * 2 - 1, body = i % 5 === 0, sx = body ? cx + ((i % 3) - 1) * L * 0.02 : cx + u * L * 0.62, sy = body ? cy + L * (0.05 + 0.5 * ((i * 0.37) % 1)) : cy - L * 0.045 + L * 0.07 * ((i * 0.41) % 1), born = seg(p, 0.01 + i * 0.005, 0.03 + i * 0.005);
      let w = wk[0], bd = 1e9; for (const q of wk) { const d = Math.hypot(q[0] - sx, q[1] - sy) + (body && q[1] < cy + L * 0.3 ? 400 : 0); if (d < bd) { bd = d; w = q; } }
      const v = go ? ((p - 0.18) * 11 + i / N) % 1 : 0, stuck = broke > 0.5 && i % 2 === 0, m = stuck ? 0 : ease(cl2(v / 0.62)), out = stuck ? 0 : Math.max(0, (v - 0.62) / 0.38), x = lerp(sx, w[0], m), y = lerp(sy, w[1] + L * 0.04, m) + out * L * 0.1;
      fade(g, born * (1 - out), () => { disc(g, x, y, 4.6 * z, C.ctrl, C.bg, 1); line(g, [[x - 2.4 * z, y], [x + 2.4 * z, y]], C.bg, 1.5); }); }
    // lightning: in at one tip, along the skin, out at the tail
    const w0 = wk.reduce((a, b) => (b[0] < a[0] ? b : a)), t0 = wk.filter((q) => q[1] > cy + L * 0.3).reduce((a, b) => (b[0] > a[0] ? b : a));
    if (strike > 0.02) { bolt(g, Math.max(A[0] + 16, w0[0] - L * 0.02), A[1] + 4, Math.max(20, cy - L * 0.06 - A[1] - 4), alpha(C.accent, strike)); const q = path([[w0[0], cy - L * 0.03], [cx, cy - L * 0.02], [cx, t0[1] - L * 0.05], [t0[0], t0[1] - L * 0.03], [t0[0], t0[1] + L * 0.05]]); line(g, q.part(0, strike), alpha(C.accent, 0.9), 5 * z); }
    // the hinge between a fixed and a moving surface, enlarged
    const h = wide ? [B[0], B[1], B[2], B[3] * 0.6] : [B[0], B[1], B[2] * 0.58, B[3]], r = wide ? [B[0], B[1] + B[3] * 0.62, B[2], B[3] * 0.38] : [B[0] + B[2] * 0.58, B[1], B[2] * 0.42, B[3]], hx = h[0] + h[2] / 2, hy = h[1] + h[3] * 0.4, u = Math.min(h[2] / 2.3, h[3] / 1.25);
    box(g, hx - u, hy - 0.13 * u, 0.86 * u, 0.26 * u, 3, steel, C.ink, 1.3); box(g, hx + 0.14 * u, hy - 0.13 * u, 0.86 * u, 0.26 * u, 3, alu, C.ink, 1.3); disc(g, hx, hy, 0.13 * u, mix(steel, C.power, 0.9 * H1), C.ink, 1.5); disc(g, hx, hy, 0.05 * u, C.ink);
    const st = curve([[hx - 0.42 * u, hy + 0.13 * u], [hx - 0.24 * u, hy + 0.36 * u], [hx, hy + 0.42 * u], [hx + 0.24 * u, hy + 0.36 * u], [hx + 0.42 * u, hy + 0.13 * u]]), sp = path(st), sc = mix(C.panel, C.accent, 0.55);
    if (broke < 0.5) { line(g, st, sc, 6 * z); line(g, st, C.ink, 1.2, { dash: [2, 4] }); } else { line(g, sp.part(0, 0.4), sc, 6 * z); line(g, sp.part(0.62, 1), sc, 6 * z); }
    for (const k of [-1, 1]) disc(g, hx + k * 0.42 * u, hy + 0.1 * u, 0.045 * u, C.bg, C.ink, 1.4);
    if (p > 0.03 && p < 0.61) for (let i = 0; i < 7; i++) { const v = ((go ? p * 9 : 0) + i / 7) % 1; let x = hx - 0.95 * u + v * 1.9 * u, y = hy; if (broke < 0.5) { if (Math.abs(x - hx) < 0.42 * u) { const q = sp.at((x - hx) / (0.84 * u) + 0.5); x = q.x; y = q.y; } } else if (x > hx - 0.2 * u && x < hx + 0.2 * u) continue; if (!go && x > hx - 0.45 * u && x < hx + 0.45 * u) continue; disc(g, x, y, 4.6 * z, C.ctrl, C.bg, 1); line(g, [[x - 2.4 * z, y], [x + 2.4 * z, y]], C.bg, 1.5); }
    const pulse = broke > 0.5 && p < 0.61 && Math.floor(p * 70) % 2 === 0; if (pulse) for (const k of [-1, 0, 1]) line(g, [[hx - 0.16 * u, hy + k * 0.05 * u], [hx - 0.05 * u, hy - 0.22 * u + k * 0.03 * u], [hx + 0.04 * u, hy - 0.12 * u], [hx + 0.16 * u, hy + k * 0.05 * u]], C.accent, 2);
    if (H1 > 0.05) { line(g, [[hx - u, hy], [hx + u, hy]], alpha(C.accent, H1), 6 * z); for (let i = 0; i < 9; i++) { const a = i * 0.7; line(g, [[hx + Math.cos(a) * 0.15 * u, hy + Math.sin(a) * 0.15 * u], [hx + Math.cos(a) * (0.22 + 0.1 * (i % 3)) * u * H1 + Math.cos(a) * 0.1 * u, hy + Math.sin(a) * 0.36 * u * H1]], C.power, 2.4); } }
    if (H2 > 0.05) { line(g, [[hx - u, hy], [hx - 0.42 * u, hy]], alpha(C.accent, H2), 6 * z); line(g, st, alpha(C.accent, H2), 7 * z); line(g, [[hx + 0.42 * u, hy], [hx + u, hy]], alpha(C.accent, H2), 6 * z); }
    // what the headset hears
    const n = Math.max(broke * (p < 0.61 ? 1 : 0), strike), rx = r[0] + 14, rw = r[2] - 28, ry = r[1] + r[3] * 0.56, amp = Math.min(r[3] * 0.26, 34 * z); box(g, rx, ry - amp * 1.2, rw, amp * 2.4, 6, mix(C.panel, C.bg, 0.5), C.muted, 1.2); const wv = []; for (let i = 0; i <= 60; i++) { const a = i + p * 260, noise = Math.sin(a * 12.9) * Math.sin(a * 4.1) + 0.6 * Math.sin(a * 7.7), clean = Math.sin(a * 0.42) * 0.42; wv.push([rx + 6 + (rw - 12) * i / 60, ry + amp * lerp(clean, cl1(noise), n)]); } line(g, wv, n > 0.4 ? C.power : C.hyd, 1.8);
    // names
    T("صوت الراديو", r[0] + r[2] / 2, ry - amp * 1.2, { at: "t", d: 6, c: C.muted });
    if (p < 0.17) { T("شحنة سالبة", cx + L * 0.34, cy - L * 0.06, { at: "tb", d: 12 * z, c: C.ctrl }); T("سطح ثابت", hx - 0.55 * u, hy - 0.13 * u, { at: "t", d: 6, c: C.muted }); T("سطح متحرك", hx + 0.55 * u, hy - 0.13 * u, { at: "t", d: 6, c: C.muted }); T("المفصلة", hx, hy + 0.45 * u, { at: "b", d: 8, c: C.ink }); }
    if (p > 0.22 && p < 0.38) { T("فتيلة تفريغ", w0[0], w0[1] + L * 0.05, { at: "b", d: 18 * z, lead: true }); T("شريط الربط", hx, hy + 0.45 * u, { at: "b", d: 8, c: C.accent }); }
    if (p > 0.44 && p < 0.61) T("الشريط مقطوع", hx, hy + 0.45 * u, { at: "b", d: 8, c: C.power });
    if (H1 > 0.4) { T("احتراق", hx, hy + 0.45 * u, { at: "b", d: 8, c: C.power }); T("الصاعقة", w0[0] + L * 0.1, A[1] + 22, { at: "r", d: 14, c: C.accent }); }
    if (p > 0.84) T("شريط الربط", hx, hy + 0.45 * u, { at: "b", d: 8, c: C.accent });
  },
};
const cl2 = (v) => Math.max(0, Math.min(1, v)), cl1 = (v) => Math.max(-1, Math.min(1, v));
