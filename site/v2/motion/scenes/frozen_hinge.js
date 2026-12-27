// E158: one long pin through the interleaved lugs of a piano hinge. The pin goes in, the surface swings about it; water stays between steel and aluminium and the pin seizes where no eye sees it; force breaks a lug; then the same hinge, lubricated and worked.
import { seg, ease, lerp, alpha, mix, split, fit, z1, tags, line, poly, disc, box, fade, arrow, cross, tick, at, D2R } from "../draw.js";
const N = 6, LW = 0.36;
export default {
  id: "frozen_hinge", kind: "explode", dur: 26,
  labels: { "المسمار": "Pin", "أذن": "Lug", "السطح الثابت": "Fixed surface", "السطح المتحرك": "Moving surface", "ماء": "Water", "تآكل مختبئ": "Hidden corrosion", "انكسرت الأذن": "The lug broke", "مزيّت يطرد الماء": "Lubricant drives out the water", "من الطرف": "From the end", "من الأمام": "From the front" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, W > H * 1.35 ? 0.66 : 0.6), z = z1(W, H), T = tags(g, W, H, C, env), U = fit([A[0], A[1] + 14, A[2], A[3] - 14], 2.5, 1.5, 8), P = U.P, s = U.s;
    const steel = mix(C.panel, C.struct, 0.62), alu = mix(C.panel, C.ctrl, 0.45), pinC = mix(C.panel, C.ink, 0.75);
    const join = seg(p, 0.02, 0.09), pin = seg(p, 0.1, 0.19), wet = seg(p, 0.41, 0.5) * (1 - 0.7 * seg(p, 0.55, 0.62)) * (1 - seg(p, 0.82, 0.86)), rust = seg(p, 0.48, 0.6) * (1 - seg(p, 0.79, 0.82)), broke = seg(p, 0.71, 0.74) * (1 - seg(p, 0.79, 0.82)), oil = seg(p, 0.82, 0.88), push = seg(p, 0.63, 0.7) * (1 - seg(p, 0.77, 0.79));
    const sw = (a, b) => Math.sin(seg(p, a, b) * Math.PI * 2) * 32, th = sw(0.22, 0.39) + sw(0.87, 0.99), xray = seg(p, 0.42, 0.48);
    const x0 = 0.17, yc = 0.72, r = 0.115, d = (1 - join) * 0.16, X = (i) => x0 + i * LW, cr = broke * 0.035, tilt = -16 * broke;
    line(g, B[0] > 0 ? [[B[0], 16], [B[0], H - 12]] : [[12, B[1]], [W - 12, B[1]]], C.line, 1);
    // the two leaves: the fixed one above, the moving one below (foreshortened as it turns)
    const k = Math.cos(th * D2R), yb = yc + r * 0.5 + d;
    box(g, ...P(x0, 0.12 - d), N * LW * s, (yc - r * 0.6 - 0.12) * s, 3, steel, C.ink, 1.3); poly(g, [P(x0, yb + cr), P(x0 + N * LW, yb + cr), P(x0 + N * LW, yb + 0.55 * k + cr), P(x0, yb + 0.55 * k + cr)], alu, C.ink, 1.3);
    for (let i = 0; i < 4; i++) { disc(g, ...P(x0 + 0.3 + i * 0.52, 0.26 - d), 3.4 * z, mix(steel, C.ink, 0.3), C.ink, 1); disc(g, ...P(x0 + 0.3 + i * 0.52, yb + 0.46 * k + cr), 3.4 * z, mix(alu, C.ink, 0.3), C.ink, 1); }
    // lugs, and the pin through them (seen inside once the lugs turn clear)
    const px = lerp(N * LW + 0.35, 0, pin), rod = () => { g.save(); g.beginPath(); g.rect(A[0], A[1], A[2], A[3]); g.clip(); box(g, ...P(x0 - 0.05 + px, yc - 0.034), (N * LW + 0.1) * s, 0.068 * s, 2, pinC, C.ink, 1); g.restore(); };
    rod();
    for (let i = 0; i < N; i++) { const up = i % 2 === 0, c = up ? steel : alu, y = yc - r + (up ? -d : d), hurt = i === 3 && broke; g.globalAlpha = 1 - 0.5 * xray * (pin > 0.9 ? 1 : 0); box(g, ...P(X(i) + 0.008, y), (LW - 0.016) * s, 2 * r * s, 4, c); g.globalAlpha = 1; box(g, ...P(X(i) + 0.008, y), (LW - 0.016) * s, 2 * r * s, 4, null, hurt ? C.power : C.ink, hurt ? 2.4 : 1.3);
      if (rust > 0) for (let n = 0; n < 5; n++) disc(g, ...P(X(i) + 0.05 + n * 0.065, yc + (n % 2 ? 0.03 : -0.03)), (0.022 + 0.008 * ((n * 3 + i) % 3)) * s * rust, C.power);
      if (oil > 0) box(g, ...P(X(i) + 0.012, yc - 0.062), (LW - 0.024) * s * oil, 0.026 * s, 1, C.sys), box(g, ...P(X(i) + 0.012, yc + 0.036), (LW - 0.024) * s * oil, 0.026 * s, 1, C.sys); }
    if (broke) line(g, [[0.01, 0], [0.09, 0.035], [0.15, -0.01], [0.23, 0.04], [0.29, 0], [0.35, 0.03]].map(([a, b]) => P(X(3) + a, yb + b)), C.power, 4 * z);
    // water: drops that fall and stay in the gaps
    if (wet > 0) for (let i = 1; i < N; i++) { const f = seg(p, 0.4 + i * 0.012, 0.46 + i * 0.012), y = lerp(0.02, yc - r + 0.02, f); fade(g, wet, () => { disc(g, ...P(X(i), y), 4.2 * z, C.ctrl, C.ink, 0.8); if (f > 0.95) line(g, [P(X(i), yc - r), P(X(i), yc + r)], C.ctrl, 3.4); }); }
    // from the end: one ring, the pin, the two leaves
    const cx = B[0] + B[2] * 0.5, cy = B[1] + B[3] * 0.54, R = Math.min(B[2] * 0.13, B[3] * 0.17), L = Math.min(B[2] * 0.42, B[3] * 0.72);
    at(cx, cy, 0, () => box(g, -L, -R * 0.3, L - R * 0.4, R * 0.6, 2, steel, C.ink, 1.3), g);
    for (const a of [-32, 32]) line(g, [[cx, cy], [cx + Math.cos(a * D2R) * L, cy + Math.sin(a * D2R) * L]], C.line, 1.2, { dash: [4, 4] });
    at(cx, cy, (th + tilt) * D2R, () => box(g, R * (0.4 + 0.75 * broke), -R * 0.3, L - R * 0.4, R * 0.6, 2, alu, broke ? C.power : C.ink, 1.3), g);
    disc(g, cx, cy, R, mix(steel, alu, 0.5), C.ink, 1.5); disc(g, cx, cy, R * 0.66, rust > 0.02 ? mix(C.bg, C.power, rust) : oil > 0.02 ? mix(C.bg, C.sys, oil) : wet > 0.02 ? mix(C.bg, C.ctrl, wet) : C.bg, C.ink, 1); if (pin > 0.9) disc(g, cx, cy, R * 0.44, pinC, C.ink, 1);
    if (push > 0) arrow(g, cx + L * 0.8, cy + L * 0.62, cx + L * 0.8, cy + L * (0.62 - 0.36 * push), C.power, 4 * z, 11 * z);
    // names
    T("من الأمام", A[0] + A[2] / 2, A[1] + 12, { at: "c", c: C.muted, w: 500 }); T("من الطرف", cx, B[1] + 14, { at: "c", c: C.muted, w: 500 });
    if (p < 0.2) { T("السطح الثابت", ...P(1.25, 0.4 - d), { at: "c", bg: null }); T("السطح المتحرك", ...P(1.25, 1.09 + d), { at: "c", bg: null }); if (join > 0.9) T("المسمار", ...P(Math.min(2.44, x0 + N * LW + 0.03 + px * 0.5), yc), { at: "b", d: 20 * z, lead: true, c: C.accent }); }
    if (p > 0.22 && p < 0.4) { T("أذن", ...P(X(1) + LW / 2, yc - r), { at: "t", d: 12 * z, lead: true }); T("المسمار", cx, cy, { at: "b", d: R * 1.5, lead: true, c: C.accent }); }
    if (p > 0.43 && p < 0.55) T("ماء", ...P(X(1), yc - r), { at: "t", d: 14 * z, lead: true, c: C.ctrl });
    if (p > 0.56 && p < 0.66) T("تآكل مختبئ", ...P(X(2) + 0.18, yc), { at: "b", d: 0.24 * s, lead: true, c: C.power });
    if (broke > 0.7) { T("انكسرت الأذن", ...P(X(3) + 0.18, yb), { at: "b", d: 0.2 * s, lead: true, c: C.power }); cross(g, cx + L * 0.8, cy - L * 0.42, 10 * z, C); }
    if (oil > 0.5) T("مزيّت يطرد الماء", ...P(X(2) + 0.2, yc + 0.04), { at: "b", d: 0.24 * s, lead: true, c: C.sys }); if (p > 0.985) tick(g, cx + L * 0.8, cy - L * 0.42, 10 * z, C);
  },
};
