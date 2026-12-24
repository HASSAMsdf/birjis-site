// E175: one task of one card on the real left main wheel of the 172S. The wheel goes on its axle, the nut is set, and each step is signed as it is done; the shift ends and the empty box says where the work
// stands; a colleague (another pen) fits the cotter pin and signs; a second person looks at the pin and signs the check; only then does the fairing hide it. Last, the wrong way: every box signed at the end
// from memory, and under the fairing a nut without its pin (FAA-H-8083-30B p. 14-14, 14-16 and 14-30; FAA-H-8083-31B p. 13-71). The end of the axle is drawn by hand in the lens, larger than life.
import { cl, seg, ease, lerp, alpha, mix, split, z1, tags, line, poly, disc, box, lens, badge, label, cross, fade, at, PI2 } from "../draw.js";
const { sin, cos } = Math, parts = (W, H) => split(W, H, W / H > 1.35 ? 0.48 : 0.49), ROW = ["ركّب العجلة", "اضبط صامولة المحور", "ركّب المسمار الفاصل", "ركّب غطاء العجلة"];
const bad = (p) => p >= 0.84, whl = (p) => (bad(p) ? 1 : ease(seg(p, 0.14, 0.2))), nutT = (p) => (bad(p) ? 1 : seg(p, 0.25, 0.31)), pin = (p) => (bad(p) ? 0 : ease(seg(p, 0.54, 0.58))), cover = (p) => (bad(p) ? 1 : ease(seg(p, 0.735, 0.775)));
// row, column (0 done, 1 checked), when, whose pen
const SIGN = [[0, 0, 0.205, "ctrl"], [1, 0, 0.315, "ctrl"], [2, 0, 0.585, "hyd"], [2, 1, 0.69, "accent"], [3, 0, 0.78, "hyd"]], WRONG = [[0, 0, 0.86, "ctrl"], [1, 0, 0.875, "ctrl"], [2, 0, 0.89, "ctrl"], [2, 1, 0.905, "ctrl"], [3, 0, 0.92, "ctrl"]];
export default {
  id: "sign_as_you_go", kind: "model", dur: 27, three: "aircraft", rect: (W, H) => parts(W, H)[0],
  labels: { "بطاقة المهمة": "Task card", "نفّذ": "Done", "تحقّق": "Checked", "ركّب العجلة": "Fit the wheel", "اضبط صامولة المحور": "Set the axle nut", "ركّب المسمار الفاصل": "Fit the cotter pin", "ركّب غطاء العجلة": "Fit the wheel fairing", "هنا توقف العمل": "The work stopped here", "طرف المحور": "End of the axle", "عمل غير مكتمل": "Not complete", "المسمار الفاصل": "Cotter pin", "بلا مسمار": "No pin" },
  facts: [],
  view(p) { const w = 1 - whl(p), c = 1 - cover(p); const off = [0, 0, -0.34 * w]; return { move: { main_wheel_tire: off, wheel_half: off, wheel_bearing: off, tire_valve: off, brake_disc: off, wheel_fairing: [0.1 * c, 0.75 * c, -0.5 * c] }, ghost: c > 0.6 ? ["wheel_fairing"] : [], solid: w > 0.02 ? ["main_axle"] : [], cam: { fit: ["main_axle"], side: "L", dir: [0.5, 0.22, -1], k: 6.3, fov: 20 } }; },
  over(g, W, H, p, C, env) {
    const [A, B] = parts(W, H), wide = B[0] > 0, z = z1(W, H), T = tags(g, W, H, C, env), ltr = env.lang === "en", q = env.at("main_axle", "L") || [A[0] + A[2] / 2, A[1] + A[3] / 2], no = bad(p), err = no ? seg(p, 0.93, 0.95) : 0;
    // the end of the axle: nut, slots, pin
    const low = A[3] > A[2] * 1.15, R = low ? A[2] * 0.22 : Math.min(A[2] * 0.2, A[3] * 0.27), x = A[0] + A[2] - R * 1.25 - 4, y = low ? A[3] - R * 1.3 - 6 : R + 8, n = nutT(p), sh = no ? seg(p, 0.86, 0.89) : seg(p, 0.215, 0.24);
    if (sh > 0) fade(g, sh, () => {
      line(g, [[q[0], q[1]], [x - R * 0.75, y + R * (low ? -0.65 : 0.6)]], C.ink, 1.4); lens(g, x, y, R, C, () => {
        const s = R / 60; box(g, x - R, y - R, 2 * R, 2 * R, 0, mix(C.bg, C.struct, 0.35)); disc(g, x, y, 50 * s, mix(C.panel, C.struct, 0.55), C.muted, 1.3);
        at(x, y, (n - 1) * 2.1, () => { const o = lerp(1.25, 1, n); const c = (i, r) => [cos(i * PI2 / 6) * r * s * o, sin(i * PI2 / 6) * r * s * o], N = [0, 1, 2, 3, 4, 5]; poly(g, N.map((i) => c(i, 34)), mix(C.struct, C.ink, 0.25), C.ink, 1.6); for (const i of N) { line(g, [c(i + 0.5, 18), c(i + 0.5, 29)], mix(C.bg, C.struct, 0.2), 7 * s, { cap: "butt" }); } }, g);
        disc(g, x, y, 17 * s, mix(C.panel, C.ink, 0.55), C.ink, 1.4); line(g, [[x, y - 17 * s], [x, y + 17 * s]], C.bg, 5 * s, { cap: "butt" });
        const k = pin(p); if (k > 0) { const d = -70 * s * (1 - k); line(g, [[x, y - 34 * s + d], [x, y + 30 * s + d]], C.accent, 5 * s); disc(g, x, y - 38 * s + d, 6 * s, null, C.accent, 3.4 * s); if (k > 0.95) for (const e of [-1, 1]) line(g, [[x, y + 30 * s], [x + e * 13 * s, y + 38 * s]], C.accent, 3.6 * s); }
        if (err) line(g, [[x, y - 36 * s], [x, y + 36 * s]], alpha(C.power, err), 3 * s, { dash: [5, 4] });
      }); if (err) disc(g, x, y, R, null, alpha(C.power, err), 3);
    });
    T.keep([x - R, y - R, 2 * R, 2 * R]); if (p > 0.24 && p < 0.38) T("طرف المحور", x - R, y, { at: "l", d: 8 * z }); if (p > 0.58 && p < 0.72) T("المسمار الفاصل", x - R, y, { at: "l", d: 8 * z, c: C.accent }); if (err > 0.5) T("بلا مسمار", x - R, y, { at: "l", d: 8 * z, c: C.power });
    // unfinished work is marked on the aircraft too
    const tg = ease(seg(p, 0.4, 0.43)) - seg(p, 0.52, 0.535); if (tg > 0) fade(g, tg, () => { const w = 92 * z, h = 26 * z, a = q[0] - w / 2, b = q[1] + 20 * z; line(g, [[q[0], b + 5 * z], [q[0] - 4 * z, q[1]], [q[0] + 4 * z, q[1]], [q[0], b + 5 * z]], C.ink, 1.4); box(g, a, b, w, h, 4, C.accent, C.bg, 1.5); label(g, env.t("عمل غير مكتمل"), q[0], b + h / 2 + 1, { s: 12 * z, w: 700, c: C.bg, mw: w - 8 }); });
    // the card
    const m = wide ? 12 : 8, bx = B[0] + (wide ? 4 : m), by = B[1] + (wide ? m : 4), bw = B[2] - (wide ? m + 4 : 2 * m), bh = B[3] - (wide ? 2 * m : 4 + m), h = bh / 5, cw = bw * 0.19, X = (u) => (ltr ? bx + u : bx + bw - u), fs = Math.max(11.5, Math.min(15 * z, 16, h * 0.46)), cell = (c) => X(bw - cw * (1.5 - c)), Y = (r) => by + h * (r + 1.5);
    const txt = (t, u, yy, o) => label(g, env.t(t), X(u), yy, { s: fs, a: ltr ? "left" : "right", c: C.ink, ...o });
    box(g, bx, by, bw, bh, 7, mix(C.panel, C.bg, 0.2), C.muted, 1.5); box(g, bx + 1, by + 1, bw - 2, h - 2, 6, alpha(C.ctrl, 0.16)); txt("بطاقة المهمة", 12, by + h / 2, { w: 700, mw: bw * 0.55 }); ["نفّذ", "تحقّق"].forEach((t, c) => label(g, env.t(t), cell(c), by + h / 2, { s: fs * 0.92, c: C.muted, mw: cw - 4 }));
    const stop = p > 0.39 && p < 0.52, S = no ? WRONG : SIGN, cur = no ? -1 : p < 0.13 ? -1 : p < 0.215 ? 0 : p < 0.33 ? 1 : p < 0.72 ? 2 : 3;
    ROW.forEach((t, r) => {
      const yy = Y(r), er = r === 2 && err; line(g, [[bx, yy - h / 2], [bx + bw, yy - h / 2]], C.line, 1.2); if (r === cur || er) box(g, bx + 2, yy - h / 2 + 2, bw - 4, h - 4, 5, alpha(er ? C.power : C.accent, 0.13), er ? C.power : C.accent, 1.3);
      badge(g, String(r + 1), X(18), yy, Math.min(10, h * 0.32), C, C.muted); txt(t, 34, yy, { mw: bw - cw * 2 - 42 });
      for (const c of r === 2 ? [0, 1] : r === 3 && stop ? [] : [0]) { const e = cell(c); box(g, e - cw / 2 + 4, yy - h / 2 + 5, cw - 8, h - 10, 3, C.bg, C.muted, 1); }
    });
    // the signatures, each drawn by its pen as it is put
    const k0 = Math.min(cw - 18, 52 * z);
    for (const [r, c, t, col] of S) { const u = seg(p, t, t + (no ? 0.013 : 0.03)); if (!u) continue; const e = cell(c), yy = Y(r), v = r * 1.3 + c * 2 + col.length, f = (i) => [e - k0 / 2 + k0 * i, yy + (sin(i * 17 + v) * (1 - i * 0.7) + sin(i * 31 + v * 2) * 0.35) * h * 0.2], P = []; for (let i = 0; i <= 40 * u; i++) P.push(f(i / 40)); line(g, P, C[col], 2.2); if (u < 1) { const o = f(u), a = [o[0] + 15 * z, o[1] - 22 * z]; line(g, [o, a], C[col], 5 * z); } }
    if (stop) { const e = cell(0); box(g, e - cw / 2 + 2, Y(2) - h / 2 + 3, cw - 4, h - 6, 3, null, C.accent, 2.4); T("هنا توقف العمل", e, Y(2) + h / 2, { at: "b", d: 6, c: C.accent }); }
    if (err > 0.5) cross(g, X(bw - cw * 2 - 12), Y(2), 8 * z, C);
  },
};
