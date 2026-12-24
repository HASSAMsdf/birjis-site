// E111: one inch enlarged. It is halved six times, a bolt head covers twenty of the sixty-four parts, the parts join into five of sixteen, and the same edge drops onto a decimal scale.
import { seg, lerp, alpha, mix, z1, tags, label, line, box, poly, disc, fade } from "../draw.js";
export default {
  id: "inch_fractions", kind: "diagram", dur: 20,
  labels: { "إنش واحد": "One inch", "أنصاف": "Halves", "أرباع": "Quarters", "أثمان": "Eighths", "أجزاء من 16": "Sixteenths", "أجزاء من 32": "Thirty-seconds", "أجزاء من 64": "Sixty-fourths", "رأس البرغي": "Bolt head", "تدريج عشري": "Decimal scale", "الطول نفسه": "Same length" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), wide = W / H > 1.35, m = wide ? W * 0.05 : Math.max(18, W * 0.055), L = wide ? Math.min(W * 0.68, H * 1.14) : W - 2 * m, X = (u) => m + u * L, fx = wide ? (m + L + W) / 2 : X(0.7), fy = H * (wide ? 0.34 : 0.23), dec = seg(p, 0.83, 0.92), rh = H * 0.2, y = lerp(H * 0.62, H * 0.5, dec), cut = 5 / 16;
    const kIn = (i) => seg(p, 0.13 + 0.045 * i, 0.165 + 0.045 * i), bolt = seg(p, 0.45, 0.54), cnt = seg(p, 0.52, 0.61), j1 = seg(p, 0.66, 0.71), j2 = seg(p, 0.73, 0.78);
    // the steel rule
    box(g, m - 10, y, L + 20, rh, 5, mix(C.panel, C.struct, 0.5), C.muted, 1.5);
    for (let i = 0; i <= 64; i++) { let k = 6; for (let q = 32, n = 0; q >= 1; q /= 2, n++) if (i % q === 0) { k = n; break; } if (i % 64 === 0) k = -1; const a = k < 0 ? 1 : kIn(k); if (a < 0.02) continue;
      line(g, [[X(i / 64), y + 1], [X(i / 64), y + rh * [0.9, 0.72, 0.58, 0.45, 0.33, 0.24, 0.16][k + 1] * a]], C.ink, k < 2 ? 2 : k < 4 ? 1.5 : 1, { cap: "butt" }); }
    label(g, "0", X(0) + 9 * z, y + rh * 0.78, { s: 15 * z, w: 700, mono: true, c: C.ink }); label(g, "1", X(1) - 9 * z, y + rh * 0.78, { s: 15 * z, w: 700, mono: true, c: C.ink });
    // the parts covered by the head, joined four by four
    const sh = H * 0.05, ys = y - sh - 3; if (cnt > 0) { g.fillStyle = alpha(C.accent, 0.8); g.fillRect(X(0), ys, cut * L * cnt, sh); for (let i = 1; i < 20 * cnt; i++) {
      const sep = i % 4 === 0 ? 1 : i % 2 === 0 ? 1 - j2 : 1 - j1; if (sep > 0.02) line(g, [[X(i / 64), ys], [X(i / 64), ys + sh]], alpha(C.bg, sep), i % 4 ? 1.4 : 1.4 + j2, { cap: "butt" }); } }
    // the head: a hexagon that stands on two faces, its width across the flats is the length measured
    const hw = cut * L, R = hw / Math.sqrt(3), hx = X(cut / 2), hy = lerp(-R - 10, Math.max(R + 6, ys - R - H * 0.035), bolt);
    if (bolt > 0.01) { const P = []; for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; P.push([hx + Math.cos(a) * R, hy + Math.sin(a) * R]); } poly(g, P, mix(C.panel, C.struct, 0.75), C.ink, 1.8); disc(g, hx, hy, hw * 0.4, null, alpha(C.ink, 0.45), 1.2);
      fade(g, seg(p, 0.5, 0.54), () => { for (const u of [0, cut]) line(g, [[X(u), hy + (R / 2) * 0.9], [X(u), y]], C.accent, 1.5, { dash: [4, 4] }); }); T.keep([X(0), hy - R, hw, 2 * R]); }
    // the big fraction on the right: what the parts are called now
    const big = (a, b, al, c) => fade(g, al, () => { const s = Math.min(38 * z, H * 0.12), x = fx, Y = fy; label(g, a, x, Y - s * 0.62, { s, w: 700, mono: true, c }); line(g, [[x - s * 0.8, Y], [x + s * 0.8, Y]], c, 3); label(g, b, x, Y + s * 0.66, { s, w: 700, mono: true, c }); });
    const nm = ["أنصاف", "أرباع", "أثمان", "أجزاء من 16", "أجزاء من 32", "أجزاء من 64"], ny = fy + Math.min(38 * z, H * 0.12) * 1.75; let now = -1; for (let i = 0; i < 6; i++) if (p > 0.13 + 0.045 * i) now = i;
    if (now < 0) { label(g, env.t("إنش واحد"), X(0.5), H * 0.32, { s: 20 * z, w: 700, c: C.ink }); line(g, [[X(0), y - 16], [X(1), y - 16]], C.accent, 2.5); for (const u of [0, 1]) line(g, [[X(u), y - 24], [X(u), y - 8]], C.accent, 2.5); }
    else if (p < 0.45) { big("1", String(2 ** (now + 1)), 1, C.ink); label(g, env.t(nm[now]), fx, ny, { s: T.fs + 1, w: 700, c: C.accent }); g.fillStyle = alpha(C.accent, 0.8); g.fillRect(X(0), ys, L / 2 ** (now + 1), sh); }
    else if (cnt > 0) { const f = p < 0.66 ? [String(Math.round(cnt * 20)), "64"] : p < 0.73 ? ["10", "32"] : ["5", "16"]; big(...f, 1, C.accent); if (p > 0.73 && dec < 0.5) label(g, env.t("الطول نفسه"), fx, ny, { s: T.fs + 1, w: 700, c: C.ink }); if (dec > 0.6) label(g, "= 0.3125", fx, ny + 4, { s: 21 * z, w: 700, mono: true, c: C.accent }); }
    if (bolt > 0.9 && p < 0.66) T("رأس البرغي", hx + hw / 2, hy - R * 0.55, { at: "r", d: 8, mw: L * 0.3 });
    // the decimal scale under the rule: tenths and hundredths
    if (dec > 0.01) fade(g, dec, () => { const Y = H * 0.79, h = H * 0.11; box(g, m - 10, Y, L + 20, h, 5, C.panel, C.sys, 1.5); for (let i = 0; i <= 100; i++) line(g, [[X(i / 100), Y + 1], [X(i / 100), Y + h * (i % 10 ? (i % 5 ? 0.22 : 0.34) : 0.46)]], i % 10 ? alpha(C.ink, 0.6) : C.ink, i % 10 ? 1 : 1.8, { cap: "butt" });
      for (let i = 1; i < 10; i++) label(g, "0." + i, X(i / 10), Y + h * 0.74, { s: 11, mono: true, w: 600, c: i === 3 ? C.accent : C.muted }); const e = lerp(y, Y + h * 0.5, seg(p, 0.9, 0.96)); line(g, [[X(cut), y], [X(cut), e]], C.accent, 2.6); label(g, env.t("تدريج عشري"), X(0.7), Y + h + T.fs * 0.95, { s: T.fs, w: 600, c: C.sys }); });
  },
};
