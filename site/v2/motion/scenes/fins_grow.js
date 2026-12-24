// E151: a cylinder on its side. Smooth, it stays hot; fins grow out of it, air goes down between them, a broken place glows, and a weak fire in strong air gets too cold.
import { cl, seg, lerp, alpha, mix, tags, box, disc, line, poly, bar, arrow, fade, PI2 } from "../draw.js";
const M = (v, q) => ((v % q) + q) % q, NF = 13;
export default {
  id: "fins_grow", kind: "model", dur: 22,
  labels: { "الحرارة": "Heat", "السطح": "Surface", "نار الاحتراق": "Fire inside", "زعانف": "Fins", "هواء بارد": "Cold air", "هواء ساخن": "Hot air", "بقعة ساخنة": "Hot spot", "بارد أكثر من اللازم": "Too cold", "أسطوانة ملساء": "Smooth cylinder" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const T = tags(g, W, H, C, env), wide = W / H > 1.35, z = Math.min(W / 358, H / 340), grow = seg(p, 0.18, 0.34), air = seg(p, 0.41, 0.48), brk = seg(p, 0.62, 0.67) * (1 - seg(p, 0.8, 0.84)), cold = seg(p, 0.84, 0.94);
    // heat 0..1 on the gauge
    let t = lerp(0.55, 0.96, seg(p, 0, 0.12)); t = lerp(t, 0.78, grow); t = lerp(t, 0.52, seg(p, 0.42, 0.56)); t = lerp(t, 0.13, cold);
    const px = W - (wide ? 74 : 60) * z, gx = 14 * z, bw = px - gx - 24 * z, cx = gx + bw / 2, cy = H * 0.5, rb = Math.min(H * 0.15, bw * 0.2), fin = rb * 0.72 * grow, xL = gx + bw * 0.1, xR = gx + bw * 0.93, hx = lerp(xL, xR, 0.67), hot = (v) => mix(mix(C.ctrl, C.struct, cl(v * 2.2, 0, 1)), C.power, cl((v - 0.5) / 0.46, 0, 1));
    // the air: cold above, hot below, only as wide as the gaps
    if (air > 0) { const st = (xR - xL) / NF; for (let i = 0; i < NF - 1; i++) { const x = xL + st * (i + 1); for (let k = 0; k < 4; k++) { const u = M(k / 4 + p * (9 + 5 * cold) + i * 0.17, 1), y = lerp(8, H - 8, u), inF = Math.abs(y - cy) < rb; if (inF) continue; const c = y < cy ? C.ctrl : mix(C.ctrl, C.caution, cold > 0.5 ? 0.35 : 1); line(g, [[x, y], [x, y + 13 * z]], alpha(c, 0.9 * air), 2.6 * z); } } }
    // the fins, one plate behind the other; the broken ones are short on top
    const st = (xR - xL) / NF, gone = (i) => (i >= 7 && i <= 10 ? 1 : 0); for (let i = 0; i < NF; i++) { const x = xL + st * (i + 0.5), up = rb + fin * (1 - 0.86 * brk * gone(i)), dn = rb + fin, loc = cl(t + 0.4 * brk * (gone(i) ? 1 : 0), 0, 1), w = st * 0.34; box(g, x - w / 2, cy - up, w, up + dn, 1.5, mix(C.panel, hot(loc), 0.85), alpha(C.ink, 0.55), 1); }
    // the barrel with the fire in it
    box(g, gx, cy - rb, bw, rb * 2, 7 * z, mix(C.panel, hot(t), 0.8), C.ink, 2); box(g, gx + 8 * z, cy - rb * 0.68, bw - 22 * z, rb * 1.36, 5, C.bg, C.muted, 1.4);
    if (brk > 0) { const q = g.createRadialGradient(hx, cy - rb, 2, hx, cy - rb, rb * 1.25); q.addColorStop(0, alpha(C.power, 0.95 * brk)); q.addColorStop(1, alpha(C.power, 0)); g.fillStyle = q; g.beginPath(); g.arc(hx, cy - rb, rb * 1.25, 0, PI2); g.fill(); }
    g.save(); g.beginPath(); g.rect(gx + 8 * z, cy - rb * 0.68, bw - 22 * z, rb * 1.36); g.clip(); const fr = lerp(1, 0.42, cold), fx = lerp(gx, gx + bw, 0.64); for (let k = 0; k < 3; k++) { const a = 1 - k * 0.3, r = rb * 0.62 * a * fr * (1 + 0.07 * Math.sin(p * PI2 * 40 + k)); g.fillStyle = [alpha(C.power, 0.7), C.caution, mix(C.caution, C.ink, 0.6)][k]; g.beginPath(); g.ellipse(fx, cy, r * 2.3, r, 0, 0, PI2); g.fill(); } g.restore();
    box(g, gx + 10 * z, cy - rb * 0.64, bw * 0.2, rb * 1.28, 3, mix(C.panel, C.struct, 0.6), C.muted, 1.4);
    // heat on its way out: through the wall, off the fins (many) or off the smooth skin (few)
    const n = Math.round(lerp(4, 20, grow) * lerp(1, 0.4, cold)); for (let i = 0; i < n; i++) { const u = M(i * 0.618 + p * lerp(3.4, 7, Math.max(grow * 0.5, air)), 1), s = i % 2 && air < 0.5 ? -1 : 1, x = lerp(xL + st * 0.5, xR - st * 0.5, M(i * 0.271 + 0.1, 1)), y = cy + s * (rb * 0.75 + u * (rb * 0.25 + fin + 26 * z)); disc(g, x, y, 3.2 * z, alpha(C.caution, 0.95 - 0.7 * u)); }
    // two gauges: heat, and the surface that touches the air
    const by = H * 0.13, bh = H * 0.72, w = 15 * z, x1 = px + 2, x2 = px + 32 * z; bar(g, x1, by, w, bh, t, C, { up: true, c: hot(t), arcs: [[0, 0.24, C.ctrl], [0.24, 0.78, C.hyd], [0.86, 1, C.power]] }); bar(g, x2, by, w, bh, lerp(0.1, 0.92, grow) * (1 - 0.14 * brk), C, { up: true, c: C.ink });
    T.keep([x1 - 2, by, x2 + w - x1 + 4, bh]); T("الحرارة", x1 + w / 2, by, { at: "t", d: 5, c: hot(Math.max(t, 0.3)) }); T("السطح", x2 + w / 2, by + bh, { at: "b", d: 5 });
    T.keep([gx, cy - rb - fin, bw, 2 * (rb + fin)]); if (grow < 0.3) T("أسطوانة ملساء", cx, cy + rb, { at: "b", d: 22 * z }); if (p < 0.4 || cold > 0.5) T("نار الاحتراق", fx, cy, { at: "c", bg: alpha(C.bg, 0.7) });
    if (grow > 0.7 && p < 0.42) T("زعانف", cx, cy - rb - fin, { at: "t", d: 8 }); if (air > 0.5 && brk < 0.4) { T("هواء بارد", gx + bw * 0.3, 16, { at: "c", c: C.ctrl }); if (cold < 0.4) T("هواء ساخن", gx + bw * 0.3, H - 18, { at: "c", c: C.caution }); }
    if (brk > 0.6) T("بقعة ساخنة", hx, cy - rb - fin - 4, { at: "t", d: 8, c: C.power }); if (cold > 0.8) T("بارد أكثر من اللازم", cx, H - 18, { at: "c", c: C.ctrl });
  },
};
