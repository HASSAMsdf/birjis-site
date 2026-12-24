// E105: a main wheel is pulled with its brake set: friction grows with the pull, then the tire breaks loose and slides with less, then the brake is released and it rolls with almost none; last, the rollers inside the bearing.
import { seg, segLin, lerp, alpha, mix, split, z1, tags, fade, disc, line, arrow, label, axes, PI2 } from "../draw.js";
const F = (t) => (t < 0.32 ? 0.9 * t / 0.32 : t < 0.36 ? lerp(0.9, 0.62, (t - 0.32) / 0.04) : t < 0.66 ? 0.62 : t < 0.7 ? lerp(0.62, 0.07, (t - 0.66) / 0.04) : 0.07);
export default {
  id: "friction_steps", kind: "diagram", dur: 20,
  labels: { "الشد": "Pull", "الاحتكاك": "Friction", "ساكن": "Static", "انزلاقي": "Sliding", "تدحرجي": "Rolling", "المكبح مشدود": "Brake set", "المكبح محرَّر": "Brake released", "أثر الانزلاق": "Skid mark", "بكرات مخروطية": "Tapered rollers", "المحور": "Axle", "العجلة": "Wheel", "الزمن": "Time" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.56), z = z1(W, H), T = tags(g, W, H, C, env), t = p < 0.3 ? p / 0.3 * 0.32 : p < 0.55 ? lerp(0.32, 0.66, (p - 0.3) / 0.25) : p < 0.78 ? lerp(0.66, 1, (p - 0.55) / 0.23) : 1, f = F(t);
    const gy = A[1] + A[3] * 0.86, r = Math.min(A[3] * 0.3, A[2] * 0.2), cx = A[0] + A[2] * 0.52, cy = gy - r, slide = segLin(p, 0.32, 0.55) * r * 1.5, roll = Math.max(0, p - 0.575) * r * 16, free = seg(p, 0.55, 0.59), go = slide + roll, inn = seg(p, 0.79, 0.85), a = -roll / r;
    // the ground slides past under the wheel; the black mark is where the tire slid
    fade(g, 1 - inn, () => {
    g.save(); g.beginPath(); g.rect(A[0], A[1], A[2], A[3]); g.clip();
    line(g, [[A[0], gy], [A[0] + A[2], gy]], C.muted, 3); for (let i = -30; i < 14; i++) { const X = cx + i * r * 0.7 + go; line(g, [[X, gy + 3], [X - r * 0.16, gy + r * 0.16]], C.line, 2); }
    if (slide > 2) line(g, [[cx + roll, gy + 1], [cx + go + r * 0.12, gy + 1]], C.caution, 5 * z, { cap: "butt" }); g.restore();
    // the wheel, its disc and the caliper on the fixed leg
    const flat = 0.06 * seg(p, 0.34, 0.55); line(g, [[cx + r * 0.1, cy], [cx + r * 0.75, cy - r * 1.75]], C.struct, r * 0.16);
    g.save(); g.translate(cx, cy); g.rotate(a); g.beginPath(); g.arc(0, 0, r, PI2 / 4 + flat * 5, PI2 / 4 - flat * 5 + PI2); g.closePath(); g.fillStyle = mix(C.bg, C.struct, 0.35); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 2; g.stroke(); disc(g, 0, 0, r * 0.62, mix(C.panel, C.struct, 0.55), C.muted, 1.5); for (let i = 0; i < 5; i++) { const q = i / 5 * PI2; disc(g, Math.cos(q) * r * 0.42, Math.sin(q) * r * 0.42, r * 0.09, C.bg); } g.restore(); disc(g, cx, cy, r * 0.17, C.panel, C.ink, 1.6);
    const cal = free > 0.5 ? C.muted : C.accent; g.beginPath(); g.arc(cx, cy, r * 0.57, -0.95, 0.05); g.strokeStyle = alpha(cal, 0.9); g.lineWidth = r * 0.17; g.stroke();
    });
    // the pull and the friction, always equal: nothing speeds up
    const L = f * A[2] * 0.3 + 3, on = f > 0.02; if (inn < 0.5) { if (on) { arrow(g, cx - r * 1.12, cy, cx - r * 1.12 - L, cy, C.ctrl, 5 * z, 13 * z); arrow(g, cx + r * 0.25, gy - 6 * z, cx + r * 0.25 + L, gy - 6 * z, C.accent, 5 * z, 13 * z); }
      T.keep([cx - r, cy - r, 2 * r, 2 * r]); T("الشد", Math.min(cx - r * 1.12 - L / 2, cx - r * 1.12 - 18 * z), cy, { at: "t", d: 9 * z, c: C.ctrl }); T("الاحتكاك", Math.max(cx + r * 0.25 + L * 0.5, cx + r * 1.02), gy - 25 * z, { at: "r", d: 5 * z, c: C.accent, mw: A[2] * 0.26 });
      T(free > 0.5 ? "المكبح محرَّر" : "المكبح مشدود", cx, cy - r * 1.32, { at: "l", d: r * 0.1, c: free > 0.5 ? C.ink : C.accent, mw: A[2] * 0.36 }); if (p > 0.4 && p < 0.55) T("أثر الانزلاق", cx + r * 1.4, gy + 2, { at: "b", d: 6, c: C.caution }); }
    // inside the hub: the outer ring turns with the wheel, the rollers roll round the axle
    fade(g, inn, () => { const R = Math.min(A[3] * (W / H > 2 ? 0.35 : 0.44), A[2] * 0.3), Y = A[1] + A[3] * 0.5, X = A[0] + A[2] * 0.42, w = -(p - 0.8) * 5; disc(g, X, Y, R * 1.06, C.bg); disc(g, X, Y, R, mix(C.bg, C.struct, 0.5), C.ink, 2); for (let i = 0; i < 6; i++) { const q = w + i / 6 * PI2; line(g, [[X + Math.cos(q) * R * 0.86, Y + Math.sin(q) * R * 0.86], [X + Math.cos(q) * R * 0.97, Y + Math.sin(q) * R * 0.97]], C.muted, 3); } disc(g, X, Y, R * 0.82, C.panel, C.muted, 1.5);
      const ro = R * 0.82, ri = R * 0.44, rr = (ro - ri) / 2, cage = w * ro / (ro + ri), sp = w * ro / rr * 0.5; for (let i = 0; i < 9; i++) { const q = cage + i / 9 * PI2, x = X + Math.cos(q) * (ri + rr), y = Y + Math.sin(q) * (ri + rr); disc(g, x, y, rr * 0.94, mix(C.panel, C.accent, 0.55), C.accent, 1.8); const e = i / 9 * PI2 + sp; line(g, [[x, y], [x + Math.cos(e) * rr * 0.8, y + Math.sin(e) * rr * 0.8]], C.bg, 2.4); }
      disc(g, X, Y, ri, mix(C.panel, C.struct, 0.6), C.ink, 1.8); T("المحور", X, Y, { at: "c", c: C.ink, bg: null, mw: ri * 1.9 }); if (X - R - A[0] > 64 * z) T("العجلة", X - R * 0.9, Y - R * 0.45, { at: "l", d: 12 * z, c: C.ink, mw: A[2] * 0.22 }); else T("العجلة", X, Y + R, { at: "b", d: 6 * z, c: C.ink }); T("بكرات مخروطية", X + R * 0.62, Y - R * 0.2, { at: "r", d: R * 0.55, lead: true, c: C.accent, mw: A[2] * 0.27 }); });
    // the force against time
    const b = [B[0] + 26 * z, B[1] + B[3] * 0.16, B[2] - 44 * z, B[3] * (B[0] ? 0.62 : 0.6)], Q = axes(g, b, C, {}), pts = []; for (let i = 0; i <= 100; i++) { const u = i / 100; if (u > t) break; pts.push([Q.X(u), Q.Y(F(u))]); } pts.push([Q.X(t), Q.Y(f)]); line(g, pts, C.accent, 3.2); disc(g, Q.X(t), Q.Y(f), 5 * z, C.accent, C.bg, 1.5);
    if (t > 0.1) label(g, env.t("ساكن"), Q.X(0.16), Q.Y(0) + 13 * z, { s: T.fs, w: 600, c: t < 0.33 ? C.accent : C.ink }); if (t > 0.4) label(g, env.t("انزلاقي"), Q.X(0.51), Q.Y(0) + 13 * z, { s: T.fs, w: 600, c: t < 0.67 ? C.accent : C.ink }); if (t > 0.75) label(g, env.t("تدحرجي"), Q.X(0.85), Q.Y(0) + 13 * z, { s: T.fs, w: 600, c: C.accent });
    label(g, env.t("الاحتكاك"), b[0] + 4, b[1] - 12 * z, { s: T.fs, w: 600, c: C.muted, a: B[0] ? "center" : "left" });
  },
};
