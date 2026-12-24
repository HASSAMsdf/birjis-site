// E178: three alternators off three aircraft look the same on the bench. Turned over, one is cracked; the tag tied at the removal says so: good, removed for access - does not charge - cracked. Each goes to its own place and
// the good one, with its tag, to an aircraft. Then the same three with the tags gone: nothing on the metal tells them apart, so none is fitted (FAA-H-8083-32B p. 10-1 and 10-2; AC 43.13-1B p. 7-5 and 9-36).
import { seg, lerp, alpha, mix, z1, line, label, box, disc, side, tick, cross, fade, head, at, PI2 } from "../draw.js";
const { cos, sin, PI } = Math, TXT = [["صالحة", "فُكت للوصول"], ["للإصلاح", "لا تشحن"], ["مرفوضة", "غلافها مشقوق"]], BIN = ["رف الصالح", "ورشة الإصلاح", "المرفوضات"];
export default {
  id: "tag_tells", kind: "model", dur: 25,
  labels: { "صالحة": "Good", "للإصلاح": "To repair", "مرفوضة": "Rejected", "فُكت للوصول": "Off for access", "لا تشحن": "No charge", "غلافها مشقوق": "Cracked case", "رف الصالح": "Good shelf", "ورشة الإصلاح": "Repair shop", "المرفوضات": "Rejects", "ثلاثة مولدات متشابهة": "Three alternators, all alike", "تنتظر مولداً": "Needs one", "بلا بطاقات": "No tags", "مجهولة، لا تُركّب": "Unknown, do not fit" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), X = (i) => W * (i + 0.5) / 3, r = Math.min(W * 0.12, H * 0.125), BENCH = [1, 2, 0], col = [C.hyd, C.accent, C.power], lost = p >= 0.76, y1 = H * 0.5, y2 = H * 0.48, al = Math.min(W * 0.3, H * 0.62);
    const steel = mix(C.panel, C.struct, 0.62), dark = mix(C.bg, C.struct, 0.22), ltr = env.lang === "en";
    // an alternator: t turned over 0..1 (its back shows the crack)
    const alt = (x, y, t, crack) => { const k = Math.max(0.05, Math.abs(cos(t * PI))), back = cos(t * PI) < 0; g.save(); g.translate(x, y); g.scale(k, 1); for (const e of [-1, 1]) { line(g, [[0, e * r * 0.8], [e * r * 0.25, e * r * 1.2]], steel, r * 0.4); disc(g, e * r * 0.25, e * r * 1.2, r * 0.11, C.bg, C.muted, 1); } disc(g, 0, 0, r, steel, C.ink, 1.6);
      for (let i = 0; i < 10; i++) { const a = i / 10 * PI2; line(g, [[cos(a) * r * 0.66, sin(a) * r * 0.66], [cos(a + 0.12) * r * 0.86, sin(a + 0.12) * r * 0.86]], dark, r * 0.13); }
      if (back) { disc(g, 0, 0, r * 0.4, mix(steel, C.bg, 0.25), C.muted, 1.2); for (const e of [-1, 1]) disc(g, e * r * 0.2, r * 0.05, r * 0.09, "#B8652A", C.ink, 1); if (crack) line(g, [[-0.95, -0.3], [-0.6, -0.12], [-0.5, -0.36], [-0.15, -0.16], [0.02, -0.4], [0.3, -0.22]].map((q) => q.map((v) => v * r)), C.power, 3 * z); }
      else { disc(g, 0, 0, r * 0.5, dark, C.muted, 1.5); disc(g, 0, 0, r * 0.4, mix(C.panel, C.struct, 0.85), C.muted, 1.2); disc(g, 0, 0, r * 0.14, C.ink); } g.restore(); };
    const tag = (i, x, y, k, mute) => { if (k <= 0) return; const w = Math.min(W * 0.285, 150 * z), h = 50 * z; line(g, [[x, y + r * 0.95], [x + 4 * z, y + r * 1.35], [x, y + r * 1.62]], C.ink, 1.5); g.save(); g.translate(x, y + r * 1.62); g.scale(k, k); box(g, -w / 2, 0, w, h, 5, mix(C.bg, "#E9DFC6", 0.92), col[i], 2); disc(g, 0, 5 * z, 2.4 * z, C.bg); g.restore();
      if (k > 0.98 && !mute) { label(g, env.t(TXT[i][0]), x, y + r * 1.62 + 18 * z, { s: 14 * z, w: 700, c: "#1B1B1F", mw: w - 10 }); label(g, env.t(TXT[i][1]), x, y + r * 1.62 + 36 * z, { s: 12 * z, c: "#1B1B1F", mw: w - 10 }); } };
    if (!lost) {
      const off = seg(p, 0.02, 0.1), leave = seg(p, 0.42, 0.47), go = seg(p, 0.47, 0.56), use = seg(p, 0.61, 0.7);
      for (let i = 0; i < 3; i++) fade(g, 1 - leave, () => { side(g, X(i) - al * 0.14, H * 0.13, al, 0, C, { prop: 0 }); });
      if (p < 0.17 && p > 0.1) label(g, env.t("ثلاثة مولدات متشابهة"), W / 2, H * 0.83, { s: 15 * z, w: 700, c: C.ink, mw: W - 20 });
      // the three places, and the aircraft that waits
      if (leave > 0) fade(g, leave, () => { for (let i = 0; i < 3; i++) { const w = W * 0.31, x = X(i) - w / 2, y = H * 0.3; box(g, x, y, w, H * 0.67, 7, alpha(col[i], 0.1), col[i], 1.8); label(g, env.t(BIN[i]), X(i), H * 0.91, { s: 13 * z, w: 700, c: col[i], mw: w - 8 }); } });
      fade(g, seg(p, 0.575, 0.6), () => { side(g, X(0), H * 0.15, al * 1.25, 0, C, { prop: 0 }); if (use < 0.9) label(g, env.t("تنتظر مولداً"), X(1.5), H * 0.15, { s: 14 * z, w: 700, c: C.accent, mw: W * 0.4 }); });
      [2, 1, 0].forEach((i) => { const t = i === 2 ? seg(p, 0.17, 0.2) - seg(p, 0.38, 0.41) : seg(p, 0.17, 0.2) - seg(p, 0.205, 0.235), x = X(lerp(BENCH[i], i, go)), y = lerp(lerp(H * 0.13, y1, off), y2, go) - (i ? 0 : use * H * 0.33), k = seg(p, 0.24 + i * 0.045, 0.27 + i * 0.045); if (i === 0 && use > 0.97) return tick(g, X(1.2), H * 0.15, 14 * z, C);
        g.save(); if (!i) { g.globalAlpha = 1 - seg(p, 0.675, 0.7); } alt(x, y, t, i === 2); tag(i, x, y, k, go > 0 && go < 1); g.restore(); });
    } else {
      const f = seg(p, 0.77, 0.83), q = seg(p, 0.87, 0.91), y = H * 0.36; head(g, env.t("بلا بطاقات"), W, C, { s: 15 * z, y: H * 0.07 }); box(g, W * 0.03, y + r * 1.45, W * 0.94, 7 * z, 2, mix(C.panel, C.struct, 0.6), C.muted, 1.2);
      for (let i = 0; i < 3; i++) { alt(X(i), y, 0); if (f < 1) at(f * (i - 1) * W * 0.12, f * H * 0.45, f * (i - 1.4) * 0.5, () => { g.globalAlpha *= 1 - f; tag(i, X(i), y, 1); }, g); fade(g, seg(p, 0.83, 0.86), () => label(g, "?", X(i), y + r * 1.45 + 34 * z, { s: 30 * z, w: 700, mono: true, c: C.accent })); }
      fade(g, q, () => { const w = W * 0.9, h = H * 0.2, yy = H * 0.735; box(g, W / 2 - w / 2, yy, w, h, 8, alpha(C.power, 0.12), C.power, 2); label(g, env.t("مجهولة، لا تُركّب"), W / 2 + (ltr ? 14 : -14) * z, yy + h / 2, { s: 16 * z, w: 700, c: C.ink, mw: w * 0.7 }); cross(g, ltr ? W / 2 - w * 0.4 : W / 2 + w * 0.4, yy + h / 2, 13 * z, C); });
    }
  },
};
