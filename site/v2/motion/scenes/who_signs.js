// E003: the one who does the work and the one who may sign are two questions. The pen goes to the signer: past the trainee to the mechanic, past the mechanic to the holder of the inspection authorization when the
// repair is major, and back to the pilot-owner for his own preventive maintenance. The hangar door opens only when the entry is written and signed.
import { cl, seg, lerp, alpha, mix, z1, tags, label, line, box, side, sideAt, ground, person, at, sky, tick, fade } from "../draw.js";
const CASE = [[0, 0.4, "main_wheel_tire"], [0.4, 0.74, "wing_strut"], [0.74, 1.3, "nose_wheel_tire"]];
export default {
  id: "who_signs", kind: "diagram", dur: 26,
  labels: { "منفّذ العمل": "Did the work", "الإعادة إلى الخدمة": "Return to service", "متدرب": "Trainee", "فني": "Mechanic", "حامل تفويض الفحص": "IA holder", "المالك الطيار": "Pilot-owner", "قيد الصيانة": "Maintenance entry", "التوقيع": "Signature", "استبدال إطار": "Tire change", "إصلاح كبير": "Major repair", "صيانة وقائية": "Preventive maintenance", "نموذج 337": "Form 337" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), n = p < 0.4 ? 0 : p < 0.74 ? 1 : 2, [a, b, part] = CASE[n], q = (u, v) => seg(p, a + u, a + v), rec = [W * 0.04, H * 0.665, W * 0.92, H * 0.315];
    const hw = W, fy = H * 0.605, sgAt = n === 0 ? 0.3 : n === 1 ? 0.265 : 0.2, open = q(sgAt, sgAt + 0.02), out = (n === 2 ? 0.1 : 0.24) * q(sgAt + 0.015, sgAt + 0.055), A = Math.min(seg(p, a, a + 0.015) + (n ? 0 : 1), 1 - (n < 2 ? seg(p, b - 0.015, b) : 0));
    // the hangar: its back wall, its door on the left and the day outside
    const dx = hw * 0.1, ty = H * 0.035; sky(g, 0, ty, dx, fy - ty, C); box(g, dx, ty, hw - dx - 6, fy - ty, 0, mix(C.bg, C.struct, 0.1)); for (let i = 1; i < 6; i++) line(g, [[dx + (hw - dx) * i / 6, ty], [dx + (hw - dx) * i / 6, fy]], alpha(C.muted, 0.13), 1);
    line(g, [[dx, ty], [hw - 6, ty]], C.muted, 3); line(g, [[0, fy], [hw, fy]], C.muted, 2); const dh = (fy - ty) * (1 - 0.86 * open); box(g, dx - 5 * z, ty, 10 * z, dh, 1, mix(C.panel, open > 0.5 ? C.hyd : C.struct, 0.6), open > 0.5 ? C.hyd : C.ink, 1.3);
    // the aircraft with the part that was worked on
    const len = Math.min(hw * 0.84, (fy - ty) * 1.72), x = hw * 0.43 - out * hw, y = fy - ground(len), hot = q(0.02, 0.04), done = q(0.145, 0.165), col = done > 0.5 ? C.hyd : C.accent;
    g.save(); g.beginPath(); g.rect(0, 0, hw - 6, H); g.clip(); fade(g, A, () => side(g, x, y, len, 0, C, { hi: hot > 0.4 ? { [part]: col } : {} }));
    // the people: the one at the work, and the one who signs
    const w = sideAt(part, x, y, len), ph = Math.min(92 * z, (fy - ty) * 0.46), wx0 = w[0] + out * hw, wk = wx0 + ph * (n === 1 ? 0.55 : 0.5), sgn = n === 2 ? wk : hw * (n === 0 ? 0.74 : 0.85), wc = n === 1 ? C.ctrl : n ? C.sys : C.muted, sc = n === 0 ? C.ctrl : n === 1 ? C.accent : C.sys, wob = Math.sin(p * 170) * 3 * z * (1 - done), hand = done < 0.5 ? [w[0] + ph * 0.1, (n === 1 ? w[1] + ph * 0.05 : w[1] - 4 * z) + wob] : null;
    fade(g, A, () => { person(g, wk, fy, ph, C, { face: -1, c: wc, reach: hand || [wk + ph * 0.2, fy - ph * 0.46] }); if (n < 2) person(g, sgn, fy, ph, C, { face: -1, c: sc }); });
    if (A > 0.6) { T(n === 0 ? "متدرب" : n === 1 ? "فني" : "المالك الطيار", wk, fy - ph, { at: "tT", d: 4, c: wc === C.muted ? C.ink : wc }); if (n < 2) T(n ? "حامل تفويض الفحص" : "فني", sgn, fy - ph, { at: "tT", d: 4, c: sc, mw: hw * 0.32 }); }
    if (n === 0 && done < 0.5 && hot > 0.5) line(g, [[sgn - ph * 0.1, fy - ph * 0.9], [w[0] + 14 * z, w[1] - 6 * z]], alpha(sc, 0.7), 1.6, { dash: [4, 5] });
    g.restore();
    // the record: the lines of the entry, then the signature
    const [rx, ry, rw, rh] = rec, wr = n === 2 ? q(0.1, 0.15) : n ? q(0.165, 0.185) : q(0.17, 0.22), sg = q(sgAt - 0.04, sgAt), rtl = env.lang !== "en", LX = (u) => (rtl ? rx + rw * (1 - u) : rx + rw * u);
    box(g, rx, ry, rw, rh, 6, mix(C.panel, C.ink, 0.07), sg > 0.9 ? C.hyd : C.muted, sg > 0.9 ? 2 : 1.5); T(n === 1 ? "نموذج 337" : "قيد الصيانة", LX(0.5), ry + 4, { at: "b", d: 0, c: C.ink, bg: null });
    const ln = 4, u0 = 0.05, u1 = n === 1 ? 0.27 : 0.58, y0 = ry + rh * 0.36, st = rh * 0.165; for (let i = 0; i < ln; i++) { const v = cl(wr * ln - i, 0, 1), Y = y0 + i * st, e = lerp(u0, u1, i % 3 === 2 ? 0.7 : 1); line(g, [[LX(u0), Y], [LX(u1), Y]], alpha(C.muted, 0.25), 2.4); if (v) line(g, [[LX(u0), Y], [LX(lerp(u0, e, v)), Y]], alpha(C.ink, 0.75), 2.4); }
    const sx = 0.8, sw = rw * 0.28, sy = ry + rh * 0.68, sign = (u, v, c) => { const P = []; for (let i = 0; i <= 26 * v; i++) { const k = i / 26; P.push([LX(u) + (k - 0.5) * sw * 0.8, sy - 13 * z - Math.sin(k * 21) * 10 * z * (1 - k * 0.6)]); } line(g, [[LX(u) - sw / 2, sy], [LX(u) + sw / 2, sy]], C.muted, 1.5); if (P.length > 1) line(g, P, c, 2.4); T(u < sx ? "منفّذ العمل" : n === 1 ? "الإعادة إلى الخدمة" : "التوقيع", LX(u), sy, { at: "b", d: 2, c: C.muted, bg: null }); return P; }; if (n === 1) sign(0.46, q(0.182, 0.202), wc); const S = sign(sx, sg, sc); if (sg > 0.95) tick(g, LX(sx) + (rtl ? -1 : 1) * sw * 0.55, sy - 10 * z, 8 * z, C);
    // the pen: from the one who worked to the one who may sign, then to the paper
    const go = n === 2 ? 1 : n ? q(0.175, 0.205) : q(0.19, 0.235), dn = q(sgAt - 0.06, sgAt - 0.04), h1 = [wk + ph * 0.2, fy - ph * 0.5], h2 = n === 2 ? h1 : [sgn - ph * 0.16, fy - ph * 0.5], hop = [lerp(h1[0], h2[0], go), lerp(h1[1], h2[1], go) - Math.sin(go * Math.PI) * ph * 0.35], tip = S.length > 1 && sg < 0.99 ? S[S.length - 1] : [LX(sx), sy - 10 * z], pen = [lerp(hop[0], tip[0], dn), lerp(hop[1], tip[1], dn)];
    if (done > 0.9 && sg < 0.999) at(...pen, -0.9, () => { line(g, [[0, 0], [22 * z, 0]], C.accent, 5 * z, { cap: "butt" }); line(g, [[0, 0], [-5 * z, 0]], C.ink, 2.4 * z); }, g);
    label(g, env.t(["استبدال إطار", "إصلاح كبير", "صيانة وقائية"][n]), dx + (hw - dx) / 2, ty + 16 * z, { s: T.fs + 1, w: 700, c: C.accent });
  },
};
