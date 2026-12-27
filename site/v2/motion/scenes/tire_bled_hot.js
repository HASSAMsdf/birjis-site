// E165: the two main wheels from behind, each with its own gauge. After a landing both are hot and both read above the mark. Air is let out of the left one until the needle is right; the right one is left alone.
// In the night both cool by the same amount: the right one comes back to the mark, the left one falls below it and squats. The rise of the needle and the squat are drawn larger than they are.
import { seg, ease, lerp, alpha, mix, z1, tags, fade, line, poly, disc, box, dial, sun, tick, cross, curve, label } from "../draw.js";
export default {
  id: "tire_bled_hot", kind: "flow", dur: 26,
  labels: { "بارد": "Cold", "حار بعد الهبوط": "Hot after landing", "صباح اليوم التالي": "The next morning", "الليل يبرّد": "The night cools", "أُخرج منه هواء": "Air let out", "تُرك ليبرد": "Left to cool", "ناقص": "Low", "صحيح": "Right" },
  facts: ["tire.main_pressure"],
  draw(g, W, H, p, C, env) {
    const wide = W > H * 1.35, z = z1(W, H), T = tags(g, W, H, C, env), u = Math.min(W / (wide ? 640 : 360), H / (wide ? 300 : 360)), cx = W / 2, gy = wide ? H * 0.8 : H * 0.575, half = (wide ? 118 : 100) * u, heat = seg(p, 0.13, 0.27) * (1 - seg(p, 0.58, 0.76)), bleed = seg(p, 0.36, 0.5), night = seg(p, 0.55, 0.62) * (1 - seg(p, 0.77, 0.84)), low = bleed * (1 - heat), th = 92 * u, tw = 38 * u;
    box(g, 0, 0, W, gy, 0, alpha(C.bg, 1)); if (night > 0) box(g, 0, 0, W, gy, 0, alpha(C.ctrl, 0.13 * night));
    // the hour of the day in the middle, under the belly
    const sx = wide ? W * 0.5 : cx, sy = wide ? H * 0.93 : H * 0.83;
    // belly, legs and brakes; the left side sinks a little when its tire is low
    g.save(); g.translate(cx + half, gy); g.rotate(-0.02 * low); g.translate(-cx - half, -gy); const by = gy - 118 * u, metal = mix(C.panel, C.struct, 0.62);
    poly(g, curve([[cx - 62 * u, by - 330 * u], [cx - 66 * u, by - 40 * u], [cx - 44 * u, by - 2 * u], [cx, by + 8 * u], [cx + 44 * u, by - 2 * u], [cx + 66 * u, by - 40 * u], [cx + 62 * u, by - 330 * u]]), metal, C.muted, 1.6); const ty0 = by - 46 * u; poly(g, [[cx - 4 * u, ty0], [cx - 2.5 * u, ty0 - 330 * u], [cx + 2.5 * u, ty0 - 330 * u], [cx + 4 * u, ty0]], mix(C.struct, C.panel, 0.2), C.muted, 1.2); poly(g, curve([[cx - 140 * u, ty0 - 32 * u], [cx, ty0 - 38 * u], [cx + 140 * u, ty0 - 32 * u], [cx, ty0 - 26 * u]], true), mix(C.struct, C.panel, 0.2), C.muted, 1.2); disc(g, cx, ty0 - 14 * u, 15 * u, mix(C.panel, C.struct, 0.8), C.muted, 1.4);
    for (const k of [-1, 1]) { const X = (v) => cx + k * v * u, hx = half / u; poly(g, [[X(30), by - 4 * u], [X(46), by - 12 * u], [X(hx - 24), gy - 50 * u], [X(hx - 24), gy - 40 * u]], mix(C.struct, C.panel, 0.25), C.ink, 1.4); box(g, Math.min(X(hx - 30), X(hx - 10)), gy - 49 * u, 20 * u, 8 * u, 1, C.struct, C.ink, 1); box(g, Math.min(X(hx - 32), X(hx - 26)), gy - 72 * u, 6 * u, 54 * u, 2, mix(mix(C.struct, C.ink, 0.3), C.accent, heat), C.ink, 1.2); }
    g.restore();
    line(g, [[0, gy], [W, gy]], C.muted, 3);
    for (const k of [-1, 1]) {
      const left = k < 0, x = cx + k * half, sq = 1 + (left ? low : 0) * 9 - (left ? heat * (1 - bleed) : heat) * 0.6, top = gy - th + (left ? low * 7 * u : 0), v = 0.5 + 0.17 * heat - (left ? 0.17 * bleed : 0);
      // the tire from behind; its foot grows wide when the pressure is low
      const w2 = tw / 2, foot = w2 + sq * 0.9 * u, pts = [[x - w2 * 0.62, top], [x + w2 * 0.62, top], [x + w2, top + 13 * u], [x + w2, gy - 34 * u], [x + foot, gy - 9 * u], [x + foot * 0.86, gy], [x - foot * 0.86, gy], [x - foot, gy - 9 * u], [x - w2, gy - 34 * u], [x - w2, top + 13 * u]], c = mix(mix(C.bg, C.struct, 0.42), C.accent, 0.5 * heat);
      if (heat > 0.05) for (let i = 0; i < 3; i++) { const q = (p * 9 + i / 3) % 1, yy = top - 4 * u - q * 24 * u, a = Math.sin(q * Math.PI) * heat, xx = x + (i - 1) * 13 * u; fade(g, a, () => line(g, curve([[xx, yy + 10 * u], [xx + 4 * u, yy + 5 * u], [xx - 4 * u, yy], [xx, yy - 6 * u]]), C.accent, 2.2)); }
      poly(g, curve(pts, true), c, C.ink, 1.8); for (const d of [-0.42, 0, 0.42]) line(g, [[x + d * tw, top + 8 * u], [x + d * tw, gy - 5 * u]], alpha(C.bg, 0.75), 2);
      // the gauge on its hose
      const r = (wide ? 58 : 44) * u, gx = wide ? cx + k * W * 0.36 : x - k * -4 * u, gyy = wide ? H * 0.44 : gy + 24 * u + r + 8 * z, vx = x + k * (w2 + 1), vy = gy - 46 * u; line(g, curve(wide ? [[vx, vy], [vx + k * 20 * u, vy + 6 * u], [gx - k * (r + 14 * u), gyy + 8 * u], [gx - k * r, gyy]] : [[vx, vy], [vx + k * 14 * u, vy + 6 * u], [vx + k * 16 * u, gy + 8 * u], [gx + k * r * 0.72, gyy - r * 0.7]]), C.muted, 3 * z); box(g, vx - 3, vy - 3 * u, 6, 6 * u, 1, C.accent, C.ink, 1);
      dial(g, gx, gyy, r, v, C, { arcs: [[0.47, 0.53, C.hyd]], c: Math.abs(v - 0.5) < 0.02 ? C.hyd : v > 0.5 ? C.accent : C.power }); label(g, env.fact("tire.main_pressure"), gx, gyy + r * 0.66, { s: 12 * z, w: 700, c: C.hyd });
      if (left && bleed > 0.01 && bleed < 0.99) for (let i = 0; i < 5; i++) { const q = (p * 14 + i / 5) % 1; fade(g, 1 - q, () => disc(g, vx + k * (4 + q * 34) * u, vy - (4 + q * 22 + ((i * 0.618) % 1) * 8) * u, (2.5 + q * 6) * u, alpha(C.sys, 0.4), C.sys, 1)); }
      const cap = p > 0.34 && p < 0.86, ty = wide ? gyy - r : gy - th - 30 * u; if (cap) T(left ? "أُخرج منه هواء" : "تُرك ليبرد", wide ? gx : x + k * 2 * u, ty, { at: "t", d: 8 * z, c: left ? C.sys : C.ink, mw: wide ? W * 0.28 : W * 0.32 });
      if (p > 0.87) { T(left ? "ناقص" : "صحيح", wide ? gx : x, ty, { at: "t", d: 8 * z, c: left ? C.power : C.hyd, w: 700, s: T.fs * 1.1 }); const mx = gx, my = wide ? gyy + r + 15 * z : gyy + r * 0.0; if (wide) (left ? cross : tick)(g, mx, my, 9 * z, C); }
    }
    const mr = 13 * z, iy = wide ? H * 0.9 : H * 0.8; if (night > 0.4) { disc(g, cx, iy - (wide ? 0 : 8 * z), mr, C.ink); disc(g, cx + mr * 0.45, iy - (wide ? 0 : 8 * z) - mr * 0.25, mr * 0.88, mix(C.bg, C.ctrl, wide ? 0 : 0)); } else if (!wide) sun(g, cx, iy - 8 * z, 11 * z, C);
    const say = p < 0.13 ? "بارد" : p < 0.55 ? "حار بعد الهبوط" : night > 0.4 ? "الليل يبرّد" : "صباح اليوم التالي"; if (wide) T(say, cx + (night > 0.4 ? 22 * z : 0), iy, { at: night > 0.4 ? "r" : "c", d: 0, c: p > 0.13 && p < 0.55 ? C.accent : C.ink, w: 700 }); else T(say, cx, iy + 10 * z, { at: "b", d: 6 * z, c: p > 0.13 && p < 0.55 ? C.accent : C.ink, w: 700, mw: W * 0.3 });
  },
};
