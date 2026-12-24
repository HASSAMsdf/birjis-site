// E114: one US gallon of fuel is let down into one-liter bottles of the same height and depth, so that widths compare as volumes: three fill, the fourth does not.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, label, line, box, rr, arrow, fade } from "../draw.js";
const GAL = 3.785;
export default {
  id: "gallon_liters", kind: "flow", dur: 20,
  labels: { "غالون أمريكي": "US gallon", "كوارت واحد": "One quart", "لتر": "Liter", "أقل من ربع": "Under a quarter", "إلى اللتر: اضرب": "To liters: multiply", "إلى الغالون: اقسم": "To gallons: divide" },
  facts: ["unit.gallon_liters", "unit.quart_liters"],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), end = seg(p, 0.79, 0.87), u = Math.min((W - 24) / 4.75, H * 0.36), h = Math.min(u * 1.2, H * 0.29), gap = u * 0.12, jw = GAL * u, x0 = (W - (4 * u + 3 * gap)) / 2 - u * 0.05, jy = Math.max(H * 0.12, T.fs * 1.8), by = Math.min(H * 0.6, H - h - T.fs * 2.8);
    // how many liters have come down: the first quart, on to three liters, then the rest
    const out = 0.94625 * segLin(p, 0.14, 0.25) + (3 - 0.94625) * segLin(p, 0.31, 0.54) + (GAL - 3) * segLin(p, 0.61, 0.73), left = GAL - out, going = (p > 0.14 && p < 0.25) || (p > 0.31 && p < 0.54) || (p > 0.61 && p < 0.73), now = Math.min(3, Math.floor(out - 1e-6)), bx = (i) => x0 + i * (u + gap), jx = x0 + (4 * u + 3 * gap - jw) / 2;
    const full = (x, y, w, hh, lvl, edge) => { rr(g, x, y, w, hh, 6); g.fillStyle = C.panel; g.fill(); g.save(); g.clip(); const t = y + hh * (1 - lvl); g.fillStyle = alpha(C.fuel, 0.55); g.fillRect(x, t, w, hh * lvl); if (lvl > 0.004) line(g, [[x, t], [x + w, t]], C.fuel, 2.5); g.restore(); rr(g, x, y, w, hh, 6); g.strokeStyle = edge; g.lineWidth = 2; g.stroke(); };
    // the gallon: a can with a handle and its four quart marks
    line(g, [[jx + jw - 2, jy + h * 0.2], [jx + jw + u * 0.24, jy + h * 0.2], [jx + jw + u * 0.24, jy + h * 0.8], [jx + jw - 2, jy + h * 0.8]], C.struct, 7 * z);
    full(jx, jy, jw, h, left / GAL, C.ink); for (let i = 1; i < 4; i++) line(g, [[jx, jy + h * i / 4], [jx + jw * 0.07, jy + h * i / 4]], C.ink, 2); T.keep([jx, jy, jw, h]);
    // the bottles
    for (let i = 0; i < 4; i++) { const f = cl(out - i, 0, 1); box(g, bx(i) + u * 0.36, by - h * 0.13, u * 0.28, h * 0.14, 2, C.panel, C.muted, 1.6); full(bx(i), by, u, h, f, f > 0.999 ? C.fuel : C.muted); if (f > 0.999) label(g, String(i + 1), bx(i) + u / 2, by + h * 0.5, { s: 24 * z, w: 700, mono: true, c: C.ink }); }
    // the tap under the gallon and the fuel that falls into the bottle it stands over
    const tx = bx(now) + u / 2, nozzle = jy + h + 3; if (p > 0.1 && p < 0.77) { box(g, tx - u * 0.1, nozzle - 3, u * 0.2, H * 0.03, 2, C.struct, C.ink, 1.3); if (going) { const y1 = by + h * (1 - cl(out - now, 0, 1)), k = p * 900; line(g, [[tx, nozzle + H * 0.03], [tx, y1]], alpha(C.fuel, 0.75), 5 * z, { cap: "butt" }); for (let y = nozzle + H * 0.03 + (k % 16); y < y1 - 3; y += 16) line(g, [[tx, y], [tx, Math.min(y1, y + 5)]], mix(C.fuel, C.ink, 0.5), 2.2 * z); } }
    if (end < 0.5) label(g, env.t("غالون أمريكي"), jx + jw / 2, jy - T.fs * 0.95, { s: T.fs + 1, w: 700, c: C.ink });
    if (p < 0.12) for (let i = 0; i < 4; i++) label(g, env.t("لتر"), bx(i) + u / 2, by + h * 0.55, { s: T.fs, w: 600, c: C.muted });
    if (p > 0.25 && p < 0.305) { const yq = jy + h / 8; line(g, [[jx + 6, jy + 2], [jx + 6, jy + h / 4 - 2]], C.accent, 4); label(g, env.t("كوارت واحد"), jx + jw * 0.26, yq, { s: T.fs, w: 700, c: C.accent }); label(g, env.fact("unit.quart_liters"), bx(0) + u / 2, by + h + T.fs * 1.1, { s: T.fs + 1, w: 700, mono: true, c: C.accent }); }
    if (p > 0.545 && p < 0.605) T("أقل من ربع", jx + jw * 0.5, jy + h * 0.6, { at: "c", c: C.accent, w: 700, bg: null });
    if (p > 0.73) { const y = by + h + T.fs * 1.55, a = seg(p, 0.73, 0.76); fade(g, a, () => { line(g, [[bx(0), by + h + 8], [bx(3) + u * (GAL - 3), by + h + 8]], C.accent, 2.6); label(g, env.fact("unit.gallon_liters"), bx(2) - gap / 2, y, { s: T.fs + 4, w: 700, mono: true, c: C.accent }); }); }
    // the same quantity, two numbers: down multiplies, up divides
    if (end > 0.01) { const refill = seg(p, 0.83, 0.93), my = (jy + h + by) / 2 - 2, l = H * 0.075; fade(g, end, () => { rr(g, jx, jy, jw, h, 6); g.save(); g.clip(); g.fillStyle = alpha(C.fuel, 0.28 * refill); g.fillRect(jx, jy, jw, h); g.restore(); label(g, "1", jx + jw / 2, jy + h / 2, { s: 40 * z, w: 700, mono: true, c: C.ink }); label(g, env.t("غالون أمريكي"), jx + jw / 2, jy - T.fs * 0.95, { s: T.fs + 1, w: 700, c: C.ink });
      const a = jx + u * 0.16, b = jx + jw - u * 0.16; arrow(g, a, my - l, a, my + l * 0.75, C.accent, 3.4, 11); arrow(g, b, my + l * 0.75, b, my - l, C.sys, 3.4, 11);
      label(g, env.t("إلى اللتر: اضرب"), a + 12 * z, my - T.fs * 0.8, { s: T.fs, w: 700, c: C.accent, a: "left", mw: jw * 0.46 }); label(g, env.t("إلى الغالون: اقسم"), b - 12 * z, my + T.fs * 0.8, { s: T.fs, w: 700, c: C.sys, a: "right", mw: jw * 0.46 }); }); }
  },
};
