// P161: a spoken letter or digit as beads: a dot is a short consonant, a bar is a long vowel with its sound written on it. The beads fall through the noise of the frequency: the dots are lost, the bars come through.
// B, D, P leave three equal bars; Bravo, Delta, Papa leave three different rows; nine and five leave the same bar, niner and fife do not. A picture of the idea, not a measured sound. Words of AIM TBL 4-2-2, call sign made up.
import { cl, seg, lerp, alpha, mix, z1, tags, side, ground, box, disc, label, line, fade, tick } from "../draw.js";
const SETS = [[["B", ".EE"], ["D", ".EE"], ["P", ".EE"]], [["B", ".EE"], ["D", ".EE"], ["P", ".EE"]], [["Bravo", ".AH.OH"], ["Delta", ".EH.AH"], ["Papa", ".AH.AH"]], [["nine", ".AI."], ["five", ".AI."]], [["niner", ".AI.ER"], ["fife", ".AI."]]], AT = [0, 0.15, 0.35, 0.54, 0.72, 0.86], ID = [["0", "ZEE-RO"], ["1", "WUN"], ["2", "TOO"], ["A", "AL-FAH"]];
export default {
  id: "sound_through_noise", kind: "diagram", dur: 30, facts: [],
  labels: { "تقول": "You say", "ضجيج": "Noise", "تردد هادئ": "Quiet", "يصل": "What arrives" },
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), Q = { EE: C.sys, AH: C.accent, OH: C.hyd, EH: "#B58CF0", AI: C.sys, ER: C.accent }, k = AT.findLastIndex((a) => p >= a), y1 = H * 0.33, yn = H * 0.545, nh = H * 0.13, y2 = H * 0.76;
    if (k >= 0 && k < 5) {
      const S = SETS[k], a = AT[k], b = AT[k + 1], u = seg(p, a, b), n = S.length, noise = k ? 1 : 0, out = 1 - seg(u, 0.95, 1);
      // the frequency: a calm band, or a wild one
      box(g, 8 * z, yn - nh / 2, W - 16 * z, nh, 8 * z, mix(C.bg, noise ? C.power : C.hyd, 0.12), alpha(noise ? C.power : C.hyd, 0.45), 1.2); const N = Math.round(W / (4.2 * z)), t = Math.floor(p * 260); g.beginPath(); for (let i = 3; i < N - 2; i++) { const r = Math.abs(Math.sin(i * 12.9898 + t * 78.233) * 43758.5453) % 1, h = noise ? nh * 0.42 * (0.25 + 0.75 * r) : nh * 0.035 * (1 + r), x = i * W / N; g.moveTo(x, yn - h); g.lineTo(x, yn + h); } g.strokeStyle = alpha(noise ? C.power : C.hyd, noise ? 0.55 : 0.6); g.lineWidth = 1.5 * z; g.stroke();
      S.forEach(([w, s], i) => {
        const x = W * (i + 1) / (n + 1) + (n === 3 ? (i - 1) * W * 0.055 : 0), f = seg(u, 0.16 + i * 0.05, 0.66 + i * 0.05), y = lerp(y1, y2, f), bw = 37 * z, bh = 25 * z, dr = 4.6 * z, gap = 3.5 * z, parts = s.match(/\.|[A-Z]+/g), tw = parts.reduce((q, v) => q + (v === "." ? dr * 2 : bw) + gap, -gap), big = w.length === 1, live = seg(u, 0, 0.05) * out; let X = x - tw / 2;
        fade(g, live, () => { box(g, x - (big ? 19 : 38) * z, H * 0.085, (big ? 38 : 76) * z, 36 * z, 8 * z, alpha(C.ink, 0.08), alpha(C.ink, 0.5), 1.4); label(g, w, x, H * 0.085 + 18.5 * z, { s: (big ? 24 : 19) * z, w: 700, mono: true, c: C.ink }); line(g, [[x, H * 0.085 + 38 * z], [x, y1 - bh / 2 - 4 * z]], alpha(C.muted, 0.6), 1.5, { dash: [3, 4] });
          // a ghost stays above; the beads fall; in the noise the dots fade
          for (const v of parts) { const dot = v === ".", wd = dot ? dr * 2 : bw, lost = dot && noise ? 1 - seg(y, yn - nh * 0.55, yn + nh * 0.1) : 1; if (dot) { disc(g, X + dr, y1, dr, null, alpha(C.ink, 0.35), 1); if (lost > 0.02) disc(g, X + dr + (1 - lost) * 7 * z * Math.sin(p * 900 + i), y, dr, alpha(C.ink, lost)); } else { box(g, X, y1 - bh / 2, wd, bh, 7 * z, null, alpha(Q[v], 0.35), 1); box(g, X, y - bh / 2, wd, bh, 7 * z, mix(C.bg, Q[v], 0.42), Q[v], 1.8); label(g, v, X + wd / 2, y + 1, { s: 14.5 * z, w: 700, mono: true, c: C.ink }); } X += wd + gap; }
          const r = seg(u, 0.72 + i * 0.05, 0.76 + i * 0.05), good = k !== 1 && k !== 3; if (r) fade(g, r, () => { const yy = H * 0.905; if (good) { label(g, w, x - 10 * z, yy, { s: (big ? 19 : 17) * z, w: 700, mono: true, c: C.hyd }); tick(g, x + (big ? 15 : w.length * 5.4 + 9) * z, yy, 8 * z, C); } else label(g, "?", x, yy, { s: 26 * z, w: 700, c: C.power }); }); });
      });
      const e = env.lang === "ar" ? W - 12 * z : 12 * z, d = env.lang === "ar" ? "l" : "r"; fade(g, Math.max(1 - seg(u, 0.18, 0.22), seg(u, 0.57, 0.61)), () => T(noise ? "ضجيج" : "تردد هادئ", W / 2, yn - nh / 2, { at: "c", c: noise ? C.power : C.hyd, s: 13 }));   // the band's name steps aside while the beads fall past it
      if (u > 0.76) T("يصل", e, y2 - 26 * z, { at: d, d: 0, s: 13, c: C.muted }); T("تقول", e, H * 0.045, { at: d, d: 0, s: 13, c: C.muted });
    } else if (k >= 5) {
      const u = seg(p, 0.86, 0.985), len = Math.min(W * 0.86, H * 1.15), gy = H * 0.56, X = W * 0.5 - len * 0.13, Y = gy - ground(len), D = [0.13, 0.33, 0.53, 0.73].map((a) => seg(u, a, a + 0.08)); line(g, [[0, gy], [W, gy]], alpha(C.muted, 0.6), 1.5); side(g, X, Y, len, 0, C, { fill: "#E9EDF0", edge: "#59626B" });
      const rx = X + len * 0.245, ry = Y + len * 0.004, st = len * 0.034; ID.forEach(([c, w], i) => { const cx = W / 2 + (i - 1.5) * Math.min(W * 0.235, 92 * z), hw = Math.min(W * 0.11, 42 * z), y = H * 0.7, x0 = rx + (i - 1.5) * st; label(g, c, x0, ry, { s: len * 0.05, w: 700, mono: true, c: "#15324F" }); if (D[i]) { line(g, [[x0, ry + len * 0.028], [lerp(x0, cx, D[i]), lerp(ry + len * 0.028, y - 3 * z, D[i])]], alpha(C.accent, 0.8), 1.4, { dash: [3, 4] }); fade(g, D[i], () => { box(g, cx - hw, y, hw * 2, 58 * z, 8 * z, alpha(C.accent, 0.14), C.accent, 1.6); label(g, c, cx, y + 19 * z, { s: 21 * z, w: 700, mono: true, c: C.accent }); label(g, w, cx, y + 43 * z, { s: 14.5 * z, w: 700, mono: true, c: C.ink, mw: hw * 2 - 6 }); }); } });
    }
  },
};
