// P112: a right turn from north to east, seen from behind, with the heading card beside it. The bank angle is cut in half and one half is laid on the card before the heading wanted: when that edge comes under the mark the wings begin to
// level, and the turn dies away exactly on the heading. Then the same rollout begun on the heading itself, and a small turn with a small bank and a small lead. The headings are worked out from the bank, step by step.
import { cl, lerp, seg, segLin, alpha, D2R, split, z1, tags, rear, sky, land, compass, line, fade } from "../draw.js";
const RO = 0.151, CASE = [[0, 0, 30, 0.36], [0.56, 75, 30, 0.632], [0.8, 83, 10, 0.832]], KR = 208 / Math.tan(30 * D2R);   // start, heading there, bank, where the rollout begins
const bankAt = (k, p) => k[2] * (1 - segLin(p, k[3], k[3] + RO)), hdgAt = (k, p) => { let h = k[1]; const n = 80; for (let i = 0; i < n; i++) h += KR * Math.tan(bankAt(k, k[0] + (p - k[0]) * (i + 0.5) / n) * D2R) * (p - k[0]) / n; return h; };
export default {
  id: "rollout_heading", kind: "flight", dur: 24,
  labels: { "زاوية الميلان": "Bank angle", "نصفها": "Half of it", "نصف الميلان": "Half the bank", "الاتجاه المطلوب": "Heading wanted", "ابدأ الخروج هنا": "Begin the rollout here", "تجاوز الاتجاه": "Past the heading", "على الاتجاه": "On the heading" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.5), z = z1(W, H), T = tags(g, W, H, C, env), n = p < 0.56 ? 0 : p < 0.8 ? 1 : 2, k = CASE[n], b = bankAt(k, p), h = hdgAt(k, p), out = p >= k[3], end = p >= k[3] + RO, late = n === 1;
    const span = Math.min(A[2] * 0.78, A[3] * 1.25), x = A[0] + A[2] / 2, y = A[1] + A[3] * 0.5, r = Math.min(B[2] * 0.34, B[3] * 0.37), cx = B[0] + B[2] / 2, cy = B[1] + B[3] * 0.59;
    // ---- from behind: the bank, cut in half
    g.save(); g.beginPath(); g.rect(...A); g.clip(); sky(g, ...A, C); land(g, A[0], y + span * 0.03, A[2], A[3], C); g.restore();
    line(g, [[x - span * 0.52, y], [x + span * 0.56, y]], alpha(C.ink, 0.6), 1.4, { dash: [5, 5] }); rear(g, x, y, span, b, C, { ail: out && !end ? -0.8 : 0, rud: out && !end ? -0.8 : 0 });
    const wedge = (X, Y, R, a0, a1, c, a) => { g.beginPath(); g.moveTo(X, Y); g.arc(X, Y, R, a0 * D2R, a1 * D2R); g.closePath(); g.fillStyle = alpha(c, a); g.fill(); g.strokeStyle = c; g.lineWidth = 1.8; g.stroke(); };
    const m = n === 0 ? seg(p, 0.215, 0.28) : 1, cut = n === 0 ? seg(p, 0.165, 0.19) : 1, R0 = span * 0.52; if (!end) { wedge(x, y, R0, 0, b / 2, C.sys, 0.4); if (m < 1 || out) wedge(x, y, R0, b / 2, b, cut > 0.5 && !out ? C.accent : C.sys, cut > 0.5 && !out ? 0.55 : 0.4); else line(g, [[x, y], [x + R0 * Math.cos(b * D2R), y + R0 * Math.sin(b * D2R)]], C.sys, 1.8); }
    T.keep([x - span * 0.5, y - span * 0.12, span * 0.62, span * 0.34]);
    // ---- the card: the half bank stands before the heading wanted and turns with the card
    g.fillStyle = C.bg; g.fillRect(...B); line(g, B[0] > 0 ? [[B[0], 8], [B[0], H - 8]] : [[8, B[1]], [W - 8, B[1]]], C.line, 1.5); const t0 = 90 - h - 90;
    if (m >= 1) wedge(cx, cy, r, t0 - k[2] / 2, t0, C.accent, 0.38); compass(g, cx, cy, r, h, C, { bug: 90, plane: false }); if (m >= 1) wedge(cx, cy, r, t0 - k[2] / 2, t0, C.accent, 0.34); line(g, [[cx, cy - r * 0.9], [cx, cy - r * 1.06]], C.ink, 3);
    if (m > 0 && m < 1) wedge(lerp(x, cx, m), lerp(y, cy, m), lerp(R0, r, m), lerp(b / 2, t0 - 15, m), lerp(b, t0, m), C.accent, 0.55);
    const q = (d, f) => [cx + Math.cos((d - h - 90) * D2R) * r * f, cy + Math.sin((d - h - 90) * D2R) * r * f]; T.keep([cx - r * 0.99, cy - r * 0.72, 1.98 * r, 1.44 * r]); T.keep([cx - r * 0.72, cy - r * 0.99, 1.44 * r, 1.98 * r]);
    // ---- the names
    if (!out && n !== 1) T(cut > 0.5 && m === 0 ? "نصفها" : "زاوية الميلان", Math.min(x + R0 * Math.cos(b * 0.7 * D2R), A[0] + A[2] - T.fs * 3.4), y + R0 * Math.sin(b * D2R), { at: "bt", d: 7, c: cut > 0.5 && m === 0 ? C.accent : C.sys });
    const e = q(90, 1.03); if (n === 0 && !out && (m === 0 || m >= 1)) { const o = m ? q(82.5, 1.02) : e, X = B[0] + B[2] - T.fs * 4.6, Y = B[1] + 6 + T.fs; line(g, [[X, Y + 8], o], alpha(C.accent, 0.7), 1.3); T(m ? "نصف الميلان" : "الاتجاه المطلوب", X, Y, { at: "c", c: C.accent }); } if (!late && m >= 1 && out && p < k[3] + 0.06) T("ابدأ الخروج هنا", cx, cy - r, { at: "t", d: 9, c: C.accent });
    if (h > 90.6) fade(g, seg(p, 0.65, 0.68), () => T("تجاوز الاتجاه", cx, cy - r, { at: "t", d: 10, c: C.power })); else if (end) T("على الاتجاه", cx, cy - r, { at: "t", d: 10, c: C.hyd });
  },
};
