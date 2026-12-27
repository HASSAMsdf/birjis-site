// E224: a hydrometer drawn full from a cell: the float rides high in strong acid and sinks in weak acid. The left one is the reference; on the right a flat cell, then the same good cell cold, then the good cell just after water was added.
import { seg, lerp, alpha, mix, split, z1, tags, label, line, lens, box, disc, poly, rr, fade } from "../draw.js";
export default {
  id: "hydrometer_float", kind: "diagram", dur: 22,
  labels: { "العوامة": "Float", "شحن عالٍ": "High", "ضعيف": "Low", "خلية مشحونة": "Charged cell", "خلية فارغة": "Flat cell", "المشحونة وهي باردة": "Charged but cold", "المشحونة بعد إضافة ماء": "Charged, water just added", "ماء": "Water", "الحقيقة": "True", "القراءة": "Reading" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const T = tags(g, W, H, C, env), z = z1(W, H), [A, B] = [[0, 0, W / 2, H], [W / 2, 0, W / 2, H]], yB = H * 0.63, yT = H * 0.13, ys = H * 0.36, S = H * 0.24, bl = H * 0.1, bw = Math.min(W * 0.17, H * 0.2);
    const cy = H * 0.72, ch = H * 0.17, acid = (k) => mix(C.bg, C.sys, 0.18 + 0.5 * k);
    // one hydrometer: x its middle, u how far it is drawn full, f where the surface stands on the stem (0 its top .. 1 its foot), k the strength of what is in it; o: water, truth
    const one = (x, u, f, k, o = {}) => {
      const cw = Math.min(W * 0.4, H * 0.75), top = lerp(yB + 4, ys, u);
      box(g, x - cw / 2, cy, cw, ch, 5, mix(C.bg, C.panel, 0.6), C.muted, 2); g.fillStyle = acid(o.cell == null ? k : o.cell); g.fillRect(x - cw / 2 + 2, cy + ch * 0.2, cw - 4, ch * 0.8 - 2);
      if (o.water) { g.fillStyle = mix(C.bg, C.ctrl, 0.6); g.fillRect(x - cw / 2 + 2, cy + ch * 0.2, cw - 4, ch * 0.36); }
      const tip = cy + ch * (o.water ? 0.45 : 0.62); box(g, x - 3.5 * z, yB + 8 * z, 7 * z, tip - yB - 8 * z, 2, alpha(C.ink, 0.25), C.ink, 1.3);
      // the glass and the rubber bulb
      const glass = () => { g.beginPath(); g.moveTo(x - bw / 2, yT); g.lineTo(x - bw / 2, yB); g.lineTo(x - 4 * z, yB + 12 * z); g.lineTo(x + 4 * z, yB + 12 * z); g.lineTo(x + bw / 2, yB); g.lineTo(x + bw / 2, yT); g.closePath(); };
      glass(); g.fillStyle = alpha(C.ink, 0.06); g.fill(); g.save(); glass(); g.clip(); g.fillStyle = o.water ? mix(C.bg, C.ctrl, 0.55) : acid(k); g.fillRect(x - bw, top, bw * 2, H); g.restore();
      const sq = 1 - 0.35 * (1 - u); g.beginPath(); g.ellipse(x, yT - H * 0.055, bw * 0.4 * sq, H * 0.055, 0, 0, Math.PI * 2); g.fillStyle = mix(C.panel, C.struct, 0.6); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 1.4; g.stroke(); box(g, x - bw * 0.56, yT - 5 * z, bw * 1.12, 8 * z, 2, C.struct, C.ink, 1.1);
      // the float rests on the foot of the glass until the liquid carries it
      const ft = Math.min(top - f * S, yB - S - bl), sw = Math.max(9, bw * 0.26), col = [C.struct, mix(C.panel, C.hyd, 0.45), C.hyd];
      for (let i = 0; i < 3; i++) { g.fillStyle = col[i]; g.fillRect(x - sw / 2, ft + i * S / 3, sw, S / 3 + 0.5); } for (let i = 0; i <= 12; i++) line(g, [[x - sw / 2, ft + i * S / 12], [x - sw / 2 + sw * (i % 4 ? 0.4 : 0.75), ft + i * S / 12]], C.bg, 1.2, { cap: "butt" });
      box(g, x - sw / 2, ft, sw, S, 2, null, C.ink, 1.3); rr(g, x - bw * 0.31, ft + S, bw * 0.62, bl, bw * 0.24); g.fillStyle = mix(C.panel, C.ink, 0.55); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 1.3; g.stroke(); for (let i = 0; i < 5; i++) disc(g, x + (i - 2) * bw * 0.09, ft + S + bl * 0.74, bw * 0.05, C.ink);
      glass(); g.strokeStyle = C.ink; g.lineWidth = 1.8; g.stroke();
      if (u > 0.05) line(g, [[x - bw / 2, top], [x + bw / 2, top]], C.ink, 1.6); return { ft, top };
    };
    const xa = A[2] * 0.575, xb = B[0] + B[2] * 0.46, u0 = seg(p, 0.03, 0.14), HI = 0.76, a = one(xa, u0, HI, 1);
    const mark = (x, y, s, c) => poly(g, [[x + s * (bw / 2 + 3), y], [x + s * (bw / 2 + 14 * z), y - 6 * z], [x + s * (bw / 2 + 14 * z), y + 6 * z]], c);
    fade(g, seg(p, 0.12, 0.16), () => mark(xa, ys, 1, C.accent));
    const nm = (t, x, c) => T.keep(label(g, env.t(t), x, (cy + ch + H) / 2, { s: T.fs, w: 700, c, mw: W * 0.47 }));
    T.keep([xa - bw / 2 - 4, 0, bw + 22 * z, yB]); T.keep([xb - bw / 2 - 18 * z, 0, bw + 22 * z, yB]); nm("خلية مشحونة", xa, C.ink);
    if (p < 0.24) { T("ضعيف", xa - 8, a.ft + S / 6, { at: "l", d: bw / 2 - 4, c: C.muted, mw: xa - bw / 2 - 12 }); T("شحن عالٍ", xa - 8, a.ft + S * 5 / 6, { at: "l", d: bw / 2 - 4, c: C.hyd, mw: xa - bw / 2 - 12 }); T("العوامة", xa + bw * 0.3, a.ft + S + bl / 2, { at: "r", d: bw * 0.35, c: C.ink }); }
    // first a closer look at the stem where the surface cuts it
    fade(g, seg(p, 0.15, 0.18) * (1 - seg(p, 0.22, 0.24)), () => { const R = Math.min(W * 0.17, H * 0.21), X = xb, Y = H * 0.4, sw = R * 0.5, st = R * 0.36; line(g, [[xa + bw / 2 + 15 * z, ys], [X - R, Y]], alpha(C.accent, 0.6), 1.3);
      lens(g, X, Y, R, C, () => { g.fillStyle = acid(1); g.fillRect(X - R, Y, 2 * R, R); for (let i = -4; i < 4; i++) { g.fillStyle = i < -1 ? mix(C.panel, C.hyd, 0.45) : C.hyd; g.fillRect(X - sw / 2, Y + (i + 0.3) * st, sw, st + 0.5); line(g, [[X - sw / 2, Y + (i + 0.3) * st], [X - sw / 2 + sw * (i % 4 ? 0.4 : 0.75), Y + (i + 0.3) * st]], C.bg, 2, { cap: "butt" }); } line(g, [[X - R, Y], [X + R, Y]], C.ink, 2.2); });
      poly(g, [[X + sw / 2 + 3, Y], [X + sw / 2 + 14 * z, Y - 6 * z], [X + sw / 2 + 14 * z, Y + 6 * z]], C.accent); T.keep([X - R, Y - R, 2 * R, 2 * R]); T("القراءة", X, Y - R, { at: "t", d: 4, c: C.accent }); });
    // the right one, three times: each is drawn full anew
    const run = (t0, t1) => [seg(p, t0, t0 + 0.02) * (1 - seg(p, t1 - 0.02, t1)), seg(p, t0 + 0.02, t0 + 0.12)];
    const [k1, u1] = run(0.24, 0.5); fade(g, k1, () => { const r = one(xb, u1, 0.16, 0.12); if (u1 > 0.9) mark(xb, ys, -1, C.accent); if (k1 > 0.8) { nm("خلية فارغة", xb, C.ink); if (u1 > 0.9) T("ضعيف", xb + bw / 2, r.ft + S / 6, { at: "r", d: 5, c: C.accent, mw: W - xb - bw / 2 - 14 }); } });
    const [k2, u2] = run(0.5, 0.76); fade(g, k2, () => { const r = one(xb, u2, 0.94, 1); if (u2 > 0.9) mark(xb, ys, -1, C.accent);
      // the cold: a thermometer with a low column, and frost on the case
      const tx = xb + bw / 2 + 26 * z, ty = yB - 2 * z; box(g, tx - 4 * z, ty - H * 0.24, 8 * z, H * 0.24, 4, C.panel, C.ink, 1.2); line(g, [[tx, ty - H * 0.05], [tx, ty]], C.ctrl, 4 * z); disc(g, tx, ty + 3 * z, 8 * z, C.ctrl, C.ink, 1.2);
      for (let i = 0; i < 7; i++) { const X = xb + (i - 3) * Math.min(W * 0.055, H * 0.1), Y = cy + 2; for (let j = 0; j < 3; j++) { const q = j * Math.PI / 3; line(g, [[X - Math.cos(q) * 5 * z, Y - Math.sin(q) * 5 * z], [X + Math.cos(q) * 5 * z, Y + Math.sin(q) * 5 * z]], C.ctrl, 1.4); } }
      if (k2 > 0.8) { nm("المشحونة وهي باردة", xb, C.ctrl); const u = seg(p, 0.64, 0.69), yt = r.ft + HI * S; if (u > 0.05) fade(g, u, () => { line(g, [[xb - bw / 2, yt], [xb + bw / 2 + 4, yt]], C.hyd, 2, { dash: [5, 4] }); T("الحقيقة", xb + bw / 2, yt, { at: "r", d: 6, c: C.hyd, mw: W - xb - bw / 2 - 12 }); }); } });
    const [k3, u3] = run(0.76, 1.2); fade(g, k3, () => { one(xb, u3, 0.08, 0.1, { water: true, cell: 1 }); if (u3 > 0.9) mark(xb, ys, -1, C.accent); if (k3 > 0.8) { nm("المشحونة بعد إضافة ماء", xb, C.ctrl); T("ماء", xb + bw / 2, (ys + yB) / 2, { at: "r", d: 8, c: C.ctrl }); } });
  },
};
