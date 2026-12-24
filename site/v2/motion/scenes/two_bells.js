// P177: the same flight of three legs and the same forced landing in the second leg, on two strips with one common time. Above: one plan to the last airport. Below: a plan for each leg, closed at the first stop.
// The bell of a plan rings half an hour after its own arrival time: below soon after the second leg, in daylight; above a whole leg later, in the dark.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, side, ground, person, hills, tree, line, arrow, disc, box, poly, tick, label, fade, bolt } from "../draw.js";
const A = [0.13, 0.355, 0.58, 0.805], HALF = 0.075, DOWN = 0.485, at = (p) => p < 0.36 ? lerp(A[0], A[1], segLin(p, 0.14, 0.31)) : p < 0.53 ? lerp(A[1], 0.545, segLin(p, 0.36, 0.53)) : p < 0.75 ? lerp(0.545, 0.735, segLin(p, 0.55, 0.73)) : lerp(0.735, 0.95, segLin(p, 0.75, 0.95));
const hash = (i) => { const v = Math.sin(i * 12.9898 + 4) * 43758.5; return v - Math.floor(v); };
export default {
  id: "two_bells", kind: "flight", dur: 28,
  labels: { "خطة واحدة": "One plan", "خطة لكل مرحلة": "A plan for each leg", "هبوط اضطراري": "Forced landing", "مغلقة": "Closed", "بدأ البحث": "Search begins", "لا أحد يعرف": "Nobody knows" },
  facts: ["flightplan.sar_after_eta"],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), t = at(p), dark = seg(t, 0.75, 0.87), sh = H / 2, tb = Math.max(19 * z, sh * 0.17), X = (u) => u * W, len = Math.min(58 * z, sh * 0.42);
    const strip = (k) => {
      const y0 = k * sh, gy = y0 + sh - tb - 4 * z, hS = gy - y0, ring = A[k ? 2 : 3] + HALF, on = seg(t, ring - 0.004, ring + 0.012);
      // the sky darkens with the common time
      g.save(); g.beginPath(); g.rect(0, y0, W, sh); g.clip(); const q = g.createLinearGradient(0, y0, 0, gy); q.addColorStop(0, mix(mix(C.bg, C.ctrl, 0.42), C.bg, dark * 0.95)); q.addColorStop(1, mix(mix(C.bg, C.ctrl, 0.62), mix(C.bg, C.accent, 0.2 * (1 - dark)), seg(t, 0.74, 0.87))); g.fillStyle = q; g.fillRect(0, y0, W, hS + 2);
      const sx = lerp(0.62, 0.99, cl(t / 0.86)), sy = lerp(y0 + hS * 0.2, gy + 12 * z, cl((t - 0.05) / 0.85) ** 3); disc(g, X(sx), sy, 9 * z, mix(C.fuel, C.accent, 0.8)); if (dark > 0.3) for (let i = 0; i < 16; i++) disc(g, hash(i) * W, y0 + hash(i + 40) * hS * 0.6, 1.3, alpha(C.ink, dark * 0.9));
      hills(g, 0, gy, W, hS * 0.36, C, { k: 2, c: mix(C.bg, C.hyd, 0.3 - dark * 0.14) }); g.fillStyle = mix(C.bg, C.hyd, 0.36 - dark * 0.16); g.fillRect(0, gy - 3 * z, W, sh); for (const u of [0.22, 0.27, 0.42, 0.54, 0.66, 0.71]) tree(g, X(u), gy, 17 * z, C);
      for (const u of A) { box(g, X(u) - 19 * z, gy - 3 * z, 38 * z, 4 * z, 1, C.muted); box(g, X(u) + 8 * z, gy - 18 * z, 5 * z, 15 * z, 1, C.struct); box(g, X(u) + 5 * z, gy - 23 * z, 11 * z, 6 * z, 1, C.struct); }
      // the airplane: up, along, down; then in the field
      const dn = t >= DOWN, G = ground(len), top0 = gy - hS * 0.62, prof = (a, b, c) => cl(Math.min((t - a) / 0.05, (b - t) / c)), hgt = dn ? 0 : t <= A[1] ? prof(A[0], A[1], 0.06) : prof(A[1], DOWN, 0.075), e = hgt * hgt * (3 - 2 * hgt), x = X(dn ? DOWN : t), y = lerp(gy - 3 * z - G, top0, e), up = !dn && t > A[0] && hgt < 1, first = t < A[1] ? A[0] : A[1], pitch = !up || hgt <= 0 ? 0 : t - first < 0.05 ? 7 : -4;
      side(g, x, y, len, pitch, C, { flip: true, prop: !(t > 0.41), gear: true }); if (t > 0.41 && !dn) cross1(x + len * 0.42, y - len * 0.22); if (dn) { person(g, X(DOWN) - len * 0.62, gy, 22 * z, C); }
      // the search airplane, from the next airport to the field
      if (on > 0) { const s = segLin(t, ring + 0.005, ring + 0.055), ax = lerp(X(k ? A[2] : A[2]), X(DOWN) + len * 0.35, s), ay = gy - hS * 0.62 * Math.sin(Math.min(1, s * 1.6) * 1.57); poly(g, [[ax - 4 * z, ay], [ax - 60 * z, gy], [ax - 18 * z, gy]], alpha(C.accent, 0.28)); side(g, ax, ay, 34 * z, 0, C, { prop: true, hi: { fuselage: C.accent, wing: C.accent } }); if (s >= 1 && k) tick(g, X(DOWN) - len * 0.62, gy - 31 * z, 7 * z, C); }
      g.restore();
      // the time the plans cover, and the bell
      const by = y0 + sh - tb, h = tb * 0.5; box(g, 0, by - 3 * z, W, tb + 3 * z, 0, C.panel); (k ? [[0, 1], [1, 2], [2, 3]] : [[0, 3]]).forEach(([a, b]) => { const u0 = A[a], u1 = A[b], closed = k && a === 0 && t >= A[1], live = t >= u0 && !closed && !(k && a === 2 && t > DOWN), c = closed ? C.hyd : live ? C.ctrl : C.muted; const gone = k && a === 2 ? 1 - seg(t, DOWN, DOWN + 0.04) * 0.85 : 1; box(g, X(u0) + 2, by + 2 * z, X(u1) - X(u0) - 4, h, 3, alpha(c, 0.16 * gone), alpha(c, gone), 1.6, live || closed ? {} : { dash: [4, 4] }); if (live || closed) box(g, X(u0) + 2, by + 2 * z, Math.max(0, X(Math.min(t, u1)) - X(u0) - 4), h, 3, alpha(c, 0.6)); if (closed) tick(g, X(u1) - 12 * z, by + 2 * z + h / 2, 6 * z, C); });
      const late = A[k ? 2 : 3]; if (t > late) box(g, X(late) + 1, by + 2 * z, Math.max(0, X(Math.min(t, ring)) - X(late) - 1), h, 2, alpha(C.power, 0.75)); const ring1 = k && t < A[1] ? A[1] + HALF : ring, bx = X(ring1), yb = by + 2 * z + h / 2, w = on > 0 && t < ring + 0.05 ? Math.sin(p * 500) * 0.25 : 0, r = 7.5 * z;
      g.save(); g.translate(bx, yb - r); g.rotate(w); const cb = on > 0 ? C.power : C.muted; poly(g, [[-r * 0.95, r * 1.5], [-r * 0.65, r * 0.9], [-r * 0.6, r * 0.35], [-r * 0.3, 0], [r * 0.3, 0], [r * 0.6, r * 0.35], [r * 0.65, r * 0.9], [r * 0.95, r * 1.5]], cb); disc(g, 0, r * 1.75, r * 0.26, cb); g.restore();
      T(k ? "خطة لكل مرحلة" : "خطة واحدة", X(0.02), y0 + 14 * z, { at: "r", d: 2, w: 700, c: C.ctrl }); if (on > 0 && t < ring + 0.09) T("بدأ البحث", X(late + HALF / 2) + (k ? 1 : -1) * 27 * z, by - 18 * z, { at: k ? "r" : "l", d: 2, c: C.power, w: 700 });
      if (t > late + 0.05 && t < late + 0.3) T(env.fact("flightplan.sar_after_eta"), X(late + HALF / 2), by - 18 * z, { at: "c", c: C.power, raw: true });
    }, cross1 = (x, y) => { line(g, [[x - 5 * z, y - 5 * z], [x + 5 * z, y + 5 * z]], C.power, 3); line(g, [[x - 5 * z, y + 5 * z], [x + 5 * z, y - 5 * z]], C.power, 3); };
    strip(0); strip(1); line(g, [[0, sh], [W, sh]], C.ink, 2.5); for (const k of [0, 1]) line(g, [[X(t), k * sh + sh - tb - 3 * z], [X(t), k * sh + sh]], C.ink, 2.4);
    if (p > 0.29 && p < 0.36) T("مغلقة", X(A[1]) - 12 * z, H - tb - 14 * z, { at: "l", d: 4, c: C.hyd, w: 700 }); if (t > DOWN && t < 0.6) T("هبوط اضطراري", X(DOWN), sh - tb - len * 0.62, { at: "t", d: 5 * z, w: 700 }); if (t > 0.66 && t < 0.87) T("لا أحد يعرف", X(DOWN), sh - tb - len * 0.62, { at: "t", d: 5 * z, w: 700 });
  },
};
