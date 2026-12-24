// P180: oxygen on its way from the lung to the cell, carried round by the red blood cells. Four breaks, one result: little crosses from the air, the seats are taken by another gas, the blood hardly moves, or the cell
// does not take what arrives. The glow of the cell is what it gets.
import { cl, seg, lerp, alpha, mix, z1, tags, line, disc, arrow, path, rr, box, cross, PI2 } from "../draw.js";
const AT = [0.2, 0.4, 0.6, 0.8], ON = (p, i) => seg(p, AT[i] - 0.02, AT[i] + 0.03) - (i < 3 ? seg(p, AT[i + 1] - 0.05, AT[i + 1] - 0.015) : 0);
const RUN = (p) => { const n = 60; let s = 0; for (let i = 0; i < n; i++) s += 1 - 0.86 * ON(p * (i + 0.5) / n, 2); return s * p / n; };
export default {
  id: "oxygen_chain", kind: "flow", dur: 24,
  labels: { "الرئة": "Lung", "خلية الجسم": "Body cell", "القلب": "Heart", "الأكسجين": "Oxygen", "القليل يعبر": "Little crosses", "أول أكسيد الكربون": "Carbon monoxide", "الدم يكاد يقف": "Blood barely moves", "لا تستعمله": "Cannot use it", "الطريق سليم": "The way is sound", "بسبب الارتفاع": "Hypoxic", "الدموي": "Hypemic", "الركودي": "Stagnant", "النسيجي": "Histotoxic" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), o2 = C.sys, [high, co, slow, tox] = [0, 1, 2, 3].map((i) => ON(p, i)), bad = Math.max(high, co, slow, tox), now = [high, co, slow, tox].findIndex((v) => v > 0.5);
    const top = 46 * z, bot = H - 44 * z, lx = W * 0.305, rx = W * 0.695, tw = 34 * z, my = (top + bot) / 2, hh = bot - top, r = Math.min(40 * z, (rx - lx) / 2);
    // the loop: up beside the lung, across, down beside the cell, back under
    const q = []; const arc = (cx, cy, a) => { for (let i = 0; i <= 8; i++) { const b = a + i / 8 * PI2 / 4; q.push([cx + Math.cos(b) * r, cy + Math.sin(b) * r]); } }; arc(lx + r, top + r, Math.PI); arc(rx - r, top + r, -Math.PI / 2); arc(rx - r, bot - r, 0); arc(lx + r, bot - r, Math.PI / 2); q.push(q[0]); const L = path(q);
    // the lung: a sac whose wall touches the vessel; the cell on the other side
    const sx = lx * 0.5 - tw * 0.18, sr = lx * 0.42, sh = hh * 0.4, cx = rx + (W - rx) * 0.5 + tw * 0.18, glow = 1 - 0.8 * bad;
    const pump = 1 + 0.07 * Math.sin(RUN(p) * 150) * (1 - 0.6 * slow); g.fillStyle = mix(C.panel, o2, 0.1); g.beginPath(); g.ellipse(sx, my, sr, sh, 0, 0, PI2); g.fill(); g.strokeStyle = mix(C.muted, C.accent, high); g.lineWidth = 3 * z; g.stroke();
    for (let k = 3; k > 0; k--) { g.fillStyle = alpha(C.hyd, 0.09 * glow); g.beginPath(); g.ellipse(cx, my, sr * (0.95 + k * 0.1), sh * (0.95 + k * 0.08), 0, 0, PI2); g.fill(); } rr(g, cx - sr, my - sh, 2 * sr, 2 * sh, 26 * z); g.fillStyle = mix(C.panel, C.hyd, 0.1 + 0.42 * glow); g.fill(); g.strokeStyle = tox > 0.5 ? C.accent : mix(C.muted, C.hyd, glow); g.lineWidth = 3 * z; g.stroke(); disc(g, cx, my, sr * 0.36, mix(C.panel, C.hyd, 0.2 + 0.7 * glow), mix(C.muted, C.hyd, glow), 2);
    line(g, L.part(0, 1), mix(C.panel, C.struct, slow > 0.5 ? 0.75 : 0.6), tw + 5 * z); line(g, L.part(0, 1), mix(C.bg, C.struct, 0.16), tw); if (slow > 0.02) line(g, L.part(0, 1), alpha(C.accent, 0.9 * slow), 1.6, { dash: [3 * z, 12 * z], off: -RUN(p) * 900 });
    // the air in the lung: fewer dots when the pressure is low
    const n = Math.round(26 * (1 - 0.72 * high)), dr = 3.6 * z; for (let i = 0; i < n; i++) { const a = i * 2.39996, R = Math.sqrt((i + 0.5) / 26) * 0.86, j = Math.sin(p * 70 + i * 1.7) * 2 * z; disc(g, sx + Math.cos(a) * R * sr + j, my + Math.sin(a) * R * sh - j, dr, o2); }
    // the red cells, four seats each: a seat fills beside the lung and empties beside the cell
    const N = Math.max(6, Math.round(L.at(0) && (2 * (rx - lx) + 2 * hh) / (72 * z))), side = (bot - top - 2 * r) / (2 * (bot - top + rx - lx) - 8 * r + PI2 * r);
    for (let i = 0; i < N; i++) { const lap = RUN(p) * 3.1 + i / N, u = lap % 1, A = L.at(u), B = L.at((u + 0.004) % 1), th = Math.atan2(B.y - A.y, B.x - A.x), v = (u + side + 0.02) % 1, seats = [[-0.27, -0.24], [0.27, -0.24], [-0.27, 0.24], [0.27, 0.24]];
      g.save(); g.translate(A.x, A.y); g.rotate(th); rr(g, -19 * z, -13 * z, 38 * z, 26 * z, 13 * z); g.fillStyle = mix(C.panel, "#B4574A", 0.62); g.fill(); g.strokeStyle = mix(C.panel, "#E39A8C", 0.8); g.lineWidth = 1.5; g.stroke(); g.restore();
      seats.forEach(([sxx, syy], k) => { const X = A.x + Math.cos(th) * sxx * 36 * z - Math.sin(th) * syy * 28 * z, Y = A.y + Math.sin(th) * sxx * 36 * z + Math.cos(th) * syy * 28 * z, inn = cl((v - 0.02 - k * side * 0.17) / (side * 0.3), 0, 1), out = cl((v - 0.5 - 0.02 - k * side * 0.17) / (side * 0.3), 0, 1); disc(g, X, Y, 4.4 * z, C.bg); if (co > 0.05 && k < 3) { box(g, X - 4 * z * co, Y - 4 * z * co, 8 * z * co, 8 * z * co, 1.5, C.caution); return; } if (high > 0.5 && k > 0) return;
        if (tox > 0.6) disc(g, X, Y, dr, o2); else if (inn > 0 && out <= 0) disc(g, lerp(sx + sr * 0.8, X, inn), lerp(lerp(A.y, my, 0.3), Y, inn), dr, o2); else if (out > 0) { if (out < 1) disc(g, lerp(X, cx - sr * 0.45, out), lerp(Y, lerp(A.y, my, 0.4), out), dr, alpha(o2, 1 - out * 0.5)); } }); }
    // the heart that drives it, on the way back
    const hx = (lx + rx) / 2, hs = 17 * z * pump; g.fillStyle = mix(C.panel, "#B4574A", 0.85); g.strokeStyle = slow > 0.5 ? C.accent : "#E39A8C"; g.lineWidth = 2; g.beginPath(); g.moveTo(hx, bot + hs * 0.95); g.bezierCurveTo(hx - hs * 1.6, bot - hs * 0.1, hx - hs * 0.8, bot - hs * 1.25, hx, bot - hs * 0.4); g.bezierCurveTo(hx + hs * 0.8, bot - hs * 1.25, hx + hs * 1.6, bot - hs * 0.1, hx, bot + hs * 0.95); g.fill(); g.stroke();
    if (tox > 0.5) cross(g, rx + tw * 0.62, my, 11 * z, C, C.accent);
    T.keep([lx - tw / 2, top - tw / 2, rx - lx + tw, tw]); T.keep([hx - 20 * z, bot - 22 * z, 40 * z, 40 * z]);
    const mw = rx - lx - tw - 6 * z; T(now < 0 ? "الطريق سليم" : ["بسبب الارتفاع", "الدموي", "الركودي", "النسيجي"][now], W / 2, my - (now < 0 ? 0 : 12 * z), { at: "c", c: now < 0 ? C.hyd : C.accent, mw, w: 700, s: T.fs * (now < 0 ? 1 : 1.12) }); if (now >= 0) T(["القليل يعبر", "أول أكسيد الكربون", "الدم يكاد يقف", "لا تستعمله"][now], W / 2, my + 14 * z, { at: "c", c: now === 1 ? C.caution : C.ink, mw });
    T("الرئة", sx, my - sh, { at: "t", d: 5 * z, c: now === 0 ? C.accent : C.ink }); T("خلية الجسم", cx, my - sh, { at: "t", d: 5 * z, c: now === 3 ? C.accent : C.ink }); T("القلب", hx, bot - 20 * z, { at: "t", d: 6 * z, c: now === 2 ? C.accent : C.muted }); if (now < 1) T("الأكسجين", sx, my + sh, { at: "b", d: 6 * z, c: o2 });
  },
};
