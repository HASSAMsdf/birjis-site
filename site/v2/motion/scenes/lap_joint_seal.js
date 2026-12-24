// E159: one lap joint of two skins, cut open, twice. Without sealant the rain creeps between the sheets and down the rivet and rots the inside; with it: a thin layer between the sheets, a rivet put in wet, a bead along the edge, and the same rain runs off.
import { seg, ease, lerp, alpha, mix, split, fit, z1, tags, line, poly, disc, box, path, fade, curve } from "../draw.js";
export default {
  id: "lap_joint_seal", kind: "flow", dur: 28,
  labels: { "بلا مانع": "No sealant", "مع المانع": "With sealant", "في الخارج": "Outside", "في الداخل": "Inside", "تآكل": "Corrosion", "بين اللوحين": "Between the sheets", "البرشامة المبللة": "Wet rivet", "خيط على الحافة": "Bead on the edge", "مطر": "Rain" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.5), z = z1(W, H), T = tags(g, W, H, C, env), steel = mix(C.panel, C.struct, 0.62), s2 = mix(C.panel, C.struct, 0.42), wide = B[0] > 0;
    line(g, wide ? [[B[0], 14], [B[0], H - 12]] : [[12, B[1]], [W - 12, B[1]]], C.line, 1);
    const joint = (b, sealed) => {
      const U = fit([b[0], b[1] + 16, b[2], b[3] - 16], 2.5, 1.06, 6), P = U.P, s = U.s, on = sealed ? 1 : 0;
      const lay = on * seg(p, 0.3, 0.4), press = on * seg(p, 0.42, 0.47), riv = on ? seg(p, 0.5, 0.57) : 1, buck = on ? seg(p, 0.57, 0.6) : 1, bead = on * seg(p, 0.65, 0.76), gap = lerp(on ? 0.2 : 0.045, 0.045, on ? press : 1);
      const yl = 0.6, t = 0.09, yu = yl - gap - t, see = on ? seg(p, 0.26, 0.31) : 1; if (see <= 0) return;
      fade(g, see, () => {
        g.fillStyle = alpha(C.ink, 0.05); g.fillRect(...P(0, yl + t), 2.5 * s, 0.32 * s);
        box(g, ...P(0.02, yl), 1.74 * s, t * s, 1, s2, C.ink, 1.3); box(g, ...P(0.74, yu), 1.74 * s, t * s, 1, steel, C.ink, 1.3);
        // the layer between, squeezed out a little when the sheets close
        if (lay > 0) box(g, ...P(0.76 - 0.03 * press, yl - Math.max(0.045, 0.05)), (0.98 + 0.06 * press) * lay * s, 0.05 * s, 2, C.sys);
        if (press > 0.5) for (const x of [0.72, 1.79]) disc(g, ...P(x, yl - 0.022), 0.032 * s * press, C.sys);
        // the rivet: it goes in from outside with its shank wet
        const rx = 1.24, dy = -0.42 * (1 - riv), wetR = on * (riv > 0.02 ? 1 : 0); if (riv > 0.01) { const y = yu + dy; if (wetR) box(g, ...P(rx - 0.085, y - 0.02), 0.17 * s, (2 * t + 0.045 + 0.03) * s, 3, C.sys);
          box(g, ...P(rx - 0.055, y), 0.11 * s, (2 * t + 0.045 + 0.07 * (1 - buck)) * s, 0, mix(C.panel, C.ink, 0.7), C.ink, 1); g.beginPath(); g.ellipse(...P(rx, y), 0.15 * s, 0.09 * s, 0, Math.PI, 0); g.closePath(); g.fillStyle = mix(C.panel, C.ink, 0.7); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 1.2; g.stroke(); if (buck > 0) box(g, ...P(rx - 0.11, yl + t), 0.22 * s, 0.06 * s * buck, 3, mix(C.panel, C.ink, 0.7), C.ink, 1.2);
          if (wetR && riv > 0.9) for (const k of [-1, 1]) disc(g, ...P(rx + k * 0.155, yu - 0.012), 0.024 * s, C.sys); }
        if (bead > 0) { const n = P(0.74, yl); poly(g, [[n[0], n[1] - (0.045 + t * 0.95) * s * bead], [n[0], n[1]], [n[0] - 0.16 * s * bead, n[1]]], C.sys, mix(C.sys, C.ink, 0.4), 1.2); }
      });
      // rain: it falls, runs along the lower sheet to the edge, and then in, or off the bead and away over the top sheet
      const w = on ? seg(p, 0.8, 0.84) : seg(p, 0.02, 0.05) * (1 - 0.65 * seg(p, 0.24, 0.3)), k = (on ? p - 0.8 : p) * 1700 * z, c = C.ctrl;
      if (w > 0) { g.save(); g.beginPath(); g.rect(b[0], b[1] + 24, b[2], P(0, yu - 0.06)[1] - b[1] - 24); g.clip(); for (let i = 0; i < 16; i++) { const x = b[0] + ((i * 61.7) % (b[2] - 16)) + 8, y = b[1] + 20 + ((i * 47.3 + k * 0.5) % Math.max(20, b[3] * 0.5)); line(g, [[x, y], [x - 1.5, y + 7 * z]], alpha(c, 0.75 * w), 1.8 * z); } g.restore();
        const film = [P(0.04, yl - 0.012), P(on ? 0.58 : 0.74, yl - 0.012)], over = [P(2.46, yu - 0.012), P(1.42, yu - 0.012)]; line(g, film, alpha(c, w), 4 * z); line(g, over, alpha(c, w), 4 * z);
        if (!on) { const u = seg(p, 0.05, 0.17), q = path([P(0.74, yl - 0.022), P(1.76, yl - 0.022), P(1.8, yl + 0.1), P(1.8, yl + 0.3)]), v = path([P(1.4, yu - 0.012), P(1.32, yu + 0.02), P(1.32, yl + t), P(1.33, yl + 0.32)]); line(g, q.part(0, u), alpha(c, w), 4.6 * z); line(g, v.part(0, u), alpha(c, w), 4 * z);
          const r = seg(p, 0.16, 0.24); for (const [x, y, a] of [[0.95, 0, 0.03], [1.06, 0.012, 0.022], [1.42, 0, 0.032], [1.52, -0.01, 0.024], [1.62, 0.006, 0.034], [1.72, 0.07, 0.03], [1.78, 0.03, 0.026]]) disc(g, ...P(x, yl + y), a * s * r, C.power); } }
      if (!on && p >= 0.24 && w > 0) { const r = 1; for (const [x, y, a] of [[1.62, 0.006, 0.034]]) disc(g, ...P(x, yl + y), a * s * r, C.power); }
      T(on ? "مع المانع" : "بلا مانع", b[0] + b[2] / 2, b[1] + 13, { at: "c", c: on ? C.sys : C.power });
      if (p < 0.27 && !on) { T("في الخارج", ...P(2.1, yu - 0.07), { at: "t", d: 8, c: C.muted }); T("في الداخل", ...P(0.5, yl + 0.27), { at: "c", c: C.muted }); if (p > 0.18) T("تآكل", ...P(1.6, yl), { at: "b", d: 0.22 * s, lead: true, c: C.power }); }
      if (on) { if (p > 0.34 && p < 0.49) T("بين اللوحين", ...P(1.0, yl - 0.02), { at: "b", d: 0.18 * s, lead: true, c: C.sys }); if (p > 0.54 && p < 0.64) T("البرشامة المبللة", ...P(rxOf(), yl + 0.02), { at: "b", d: 0.18 * s, lead: true, c: C.sys }); if (p > 0.69) T("خيط على الحافة", ...P(0.7, yl - 0.02), { at: "b", d: 0.18 * s, lead: true, c: C.sys }); }
    }, rxOf = () => 1.32;
    joint(A, false); joint(B, true);
  },
};
