// E180: the eight spark plugs of the 172S engine from above (nose to the left). The evening man seats all by hand and tightens six; which two are left is only in his head. He goes, and what he knew goes with him: eight plugs that look alike,
// the cowling is closed and gas blows past two of them. Then the same evening with a handover: sheet, tag, both at the engine, the words said back, and the two are tightened (FAA-H-8083-30B p. 14-14 and 14-16; FAA-H-8083-32B p. 4-38).
import { cl, seg, ease, lerp, alpha, mix, split, z1, tags, line, poly, disc, box, person, nut, wrench, tick, cross, fade, label, badge } from "../draw.js";
const { sin, cos, min, max } = Math, lay = (W, H) => split(W, H, W / H > 1.35 ? 0.57 : 0.55), ROW = ["ست شمعات مشدودة", "شمعتان باليد فقط", "التالي: شدّهما"];
export default {
  id: "what_he_knew", kind: "diagram", dur: 27,
  labels: { "ست شمعات مشدودة": "Six plugs tight", "شمعتان باليد فقط": "Two only by hand", "التالي: شدّهما": "Next: tighten them", "ما يعرفه المغادر": "What he knows", "ما يعرفه القادم": "What the next one knows", "ثماني شمعات متشابهة": "Eight plugs, all alike", "بلا تسليم": "No handover", "عمل غير مكتمل": "Not complete", "غاز حار يتسرب": "Hot gas escapes", "أعادها بلغته": "Said back", "تسليم المناوبة": "Shift turnover" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = lay(W, H), wide = B[0] > 0, z = z1(W, H), T = tags(g, W, H, C, env), fs = max(12, 14 * z), ltr = env.lang === "en", t2 = p >= 0.45, Lb = (t, x, y, c, mw, o) => label(g, env.t(t), x, y, { s: fs, w: 600, c, mw, ...o });
    line(g, wide ? [[B[0], 12], [B[0], H - 12]] : [[12, B[1]], [W - 12, B[1]]], C.line, 1);
    // ---- the engine: propeller at the left, two cylinders on each side
    const s = min(A[2] / 300, A[3] / 190), cx = A[0] + A[2] / 2 + 6 * s, cy = A[1] + A[3] / 2, X = (u) => cx + u * s, Y = (v) => cy + v * s, metal = mix(C.panel, C.struct, 0.55), dk = mix(C.bg, C.struct, 0.3);
    box(g, X(-124), Y(-80), 10 * s, 160 * s, 5 * s, dk, C.muted, 1.2); line(g, [[X(-114), Y(0)], [X(-88), Y(0)]], C.struct, 12 * s); box(g, X(-90), Y(-20), 205 * s, 40 * s, 6 * s, metal, C.muted, 1.4);
    const PL = []; for (const u of [-52, 50]) for (const e of [-1, 1]) { box(g, X(u - 32), Y(e < 0 ? -66 : 20), 64 * s, 46 * s, 3, dk, C.muted, 1); for (let i = 0; i < 7; i++) line(g, [[X(u - 32), Y(e * (25 + i * 6))], [X(u + 32), Y(e * (25 + i * 6))]], C.struct, 1.6 * s); box(g, X(u - 28), Y(e < 0 ? -84 : 62), 56 * s, 22 * s, 4 * s, metal, C.ink, 1.3); for (const d of [-1, 1]) PL.push([X(u + d * 14), Y(e * 73), PL.length]); }
    // PL in the order front right, front left, rear right, rear left: the last two are the ones not tightened
    const done = (i) => (i > 5 ? (t2 ? seg(p, 0.855 + (i - 6) * 0.035, 0.875 + (i - 6) * 0.035) : 0) : t2 ? 1 : seg(p, 0.03 + i * 0.02, 0.045 + i * 0.02)), know = t2 ? seg(p, 0.5, 0.54) : 1 - seg(p, 0.225, 0.27);
    for (const [x, y, i] of PL) { const k = done(i), c = k > 0.5 ? C.hyd : C.accent; nut(g, x, y, 9 * s, k * 1.05, C, C.struct); if (know > 0 && (k > 0.5 || p > 0.15)) disc(g, x, y, 13 * s, null, alpha(c, know), 3 * s); }
    // the wrench goes from plug to plug
    const w1 = t2 ? null : p < 0.15 ? cl((p - 0.03) / 0.02, 0, 5.99) : null, wi = p > 0.85 && p < 0.925 ? (p < 0.89 ? 6 : 7) : w1 == null ? -1 : Math.floor(w1); if (wi >= 0) { const q = PL[wi], a = (q[1] < cy ? 1 : -1) * (0.6 + done(wi) * 1.05); wrench(g, q[0], q[1], 62 * s, a, C, C.ink); }
    const bx = (PL[6][0] + PL[7][0]) / 2, by = PL[6][1];
    // no handover: the cowling closes over it, and gas blows past the two
    const cov = t2 ? seg(p, 0.945, 0.985) : ease(seg(p, 0.315, 0.35)); if (cov > 0) for (const e of [-1, 1]) { const h = 92 * s, y = cy + (e < 0 ? -h : 0) + e * (1 - cov) * 16 * s; fade(g, cov * (t2 ? 0.55 : 0.94), () => { box(g, X(-108), y, 236 * s, h, 7 * s, mix(C.panel, C.ink, 0.16), C.muted, 1.5); line(g, [[X(-98), cy], [X(118), cy]], C.bg, 2); }); }
    if (!t2 && p > 0.36) { const k = seg(p, 0.36, 0.39); for (let j = 0; j < 5; j++) { const u = (p * 14 + j / 5) % 1; disc(g, bx + sin(j * 4 + u * 3) * 20 * s, by - (4 + u * 44) * s, (5 + u * 11) * s, alpha(C.power, k * 0.85 * (1 - u))); } for (const i of [6, 7]) disc(g, PL[i][0], PL[i][1], 9 * s, null, alpha(C.power, k), 2.5 * s); if (k > 0.9) T("غاز حار يتسرب", bx - 34 * s, by - 8 * s, { at: "l", d: 4, c: C.power }); }
    if (!t2 && p > 0.285 && p < 0.315) T("ثماني شمعات متشابهة", cx + 12 * s, cy, { at: "c" });
    const tg = t2 ? ease(seg(p, 0.565, 0.59)) - seg(p, 0.925, 0.94) : 0; if (tg > 0) fade(g, tg, () => { const w = 104 * z, h = 24 * z, y = cy - h / 2; line(g, [[bx, y + h], [bx, by - 14 * s]], C.ink, 1.4); box(g, bx - w * 0.62, y, w, h, 4, C.accent, C.bg, 1.4); label(g, env.t("عمل غير مكتمل"), bx - w * 0.12, cy, { s: fs * 0.95, w: 700, c: C.bg, mw: w - 8 }); });
    // ---- the two people and the sheet
    const tall = B[3] > B[2] * 0.95, m = 10, sw = tall ? B[2] - m * 2 : B[2] * 0.54, sh = tall ? B[3] * 0.44 : B[3] - m * 2, sx = B[0] + (B[2] - sw) / 2, sy = B[1] + m, fl = B[1] + B[3] - 14, ph = tall ? min(B[3] * 0.4, B[2] * 0.62) : B[3] * 0.6, xa = B[0] + B[2] * (tall ? 0.26 : 0.11), xb = B[0] + B[2] * (tall ? 0.74 : 0.89), rh = sh / 4;
    const go = t2 ? seg(p, 0.83, 0.86) : seg(p, 0.225, 0.28), come = t2 ? seg(p, 0.46, 0.5) : seg(p, 0.27, 0.31), point = t2 && p > 0.6 && p < 0.68, said = t2 ? seg(p, 0.69, 0.71) : 0;
    if (go < 1) fade(g, 1 - go, () => person(g, xa - go * 50 * z, fl, ph, C, { face: go ? -1 : 1, walk: go ? p * 260 : 0, vest: C.ctrl, reach: point ? [xa + ph * 0.24, fl - ph * 0.95] : t2 ? null : [xa + ph * 0.2, fl - ph * 0.6] }));
    if (come > 0) fade(g, come, () => person(g, xb + (1 - come) * 50 * z, fl, ph, C, { face: -1, walk: come < 1 ? p * 260 : 0, vest: C.hyd, reach: said > 0 && p < 0.83 ? [xb - ph * 0.22, fl - ph * 0.66] : p > 0.85 && t2 ? [xb - ph * 0.2, fl - ph * 0.9] : null }));
    if (point) { const q = s * (1 + 0.05 * sin(p * 160)); box(g, bx - 33 * q, by - 19 * q, 66 * q, 38 * q, 12 * s, alpha(C.accent, 0.22), C.accent, 2.5 * s); }
    // what is known: in his head (dashed) or on the sheet (paper)
    const gone = !t2 && p > 0.27, head = t2 ? null : gone ? "ما يعرفه القادم" : "ما يعرفه المغادر", paper = mix(C.bg, "#E9DFC6", 0.92);
    fade(g, t2 ? seg(p, 0.46, 0.48) : gone ? seg(p, 0.29, 0.31) : 1 - seg(p, 0.225, 0.265), () => {
      const pc = t2 ? "#1B1B1F" : C.ink; if (t2) box(g, sx, sy, sw, sh, 5, paper, C.ink, 1.4); else { g.setLineDash([6, 5]); box(g, sx, sy, sw, sh, 14, alpha(C.panel, 0.7), gone ? C.muted : C.ctrl, 1.8); g.setLineDash([]); }
      Lb(head || "تسليم المناوبة", sx + sw / 2, sy + rh * 0.55, t2 ? pc : gone ? C.muted : C.ctrl, sw - 14, { w: 700 });
      if (gone) return label(g, "?", sx + sw / 2, sy + rh * 2.5, { s: 38 * z, w: 700, mono: true, c: C.muted });
      ROW.forEach((t, i) => { const k = t2 ? seg(p, 0.5 + i * 0.022, 0.515 + i * 0.022) : i === 0 ? seg(p, 0.14, 0.155) : i === 1 ? seg(p, 0.16, 0.175) : 0; if (!k) return; const y = sy + rh * (i + 1.45), on = t2 && ((point && i === 1) || (p > 0.69 && p < 0.72 + i * 0.03 && p > 0.69 + i * 0.03)), ix = ltr ? sx + 15 * z : sx + sw - 15 * z, dn = t2 && (i === 0 || p > 0.925) ? 1 : 0;
        fade(g, k, () => { if (on) box(g, sx + 3, y - rh * 0.45, sw - 6, rh * 0.9, 5, alpha(C.accent, t2 ? 0.45 : 0.14)); if (i === 0 || dn) tick(g, ix, y, 8 * z, C, "#1F8A5B"); else badge(g, i === 1 ? "!" : "›", ix, y, 8 * z, C); Lb(t, sx + sw / 2 + (ltr ? 11 : -11) * z, y, pc, sw - 46 * z); });
        const r = t2 ? seg(p, 0.7 + i * 0.03, 0.715 + i * 0.03) : 0; if (r && p < 0.85) fade(g, r, () => disc(g, ltr ? sx + sw - 13 * z : sx + 13 * z, y, 5 * z, C.hyd)); });
    });
    if (said > 0 && p < 0.835) T("أعادها بلغته", xb, fl - ph, { at: "tl", d: 8, c: C.hyd });
  },
};
