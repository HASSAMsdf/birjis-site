// P246: Class B cut open and seen from above, at one horizontal scale: each ring of the plan stands right under its layer of the section. One airplane flies along the cut: at the wide outer circle two devices are needed,
// under the floors nothing more, and the wall that reaches the ground opens only with a clearance. The row of keys lights at the border that asks for it. At the end the three ways past: over, around below, through.
import { seg, lerp, alpha, mix, tags, side, top, sky, land, line, box, poly, disc, tower, radio, lamp, label, fade, arrow, z1, PI2 } from "../draw.js";
const R = [6, 11, 16], F = [0, 3000, 6000], CE = 10000, V = 30, ALT = 1900;
const L = { "منطقة سطحية": "Surface area", "الأرضية": "Floor", "تحت الأرضية": "Below the floor", "راديو": "Radio", "مرسل مجيب": "Transponder", "تصريح": "Clearance", "انتظر": "Standby", "مصرّح لك بالدخول": "Cleared to enter", "فوقها": "Over", "تحتها وحولها": "Under and around", "عبرها": "Through" };
export default {
  id: "tiers_and_rings", kind: "diagram", dur: 32, labels: L, facts: ["airspace.class_b_ceiling_typical", "airspace.mode_c_veil"],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, z = z1(W, H), T = tags(g, W, H, C, env), n = [0.17, 0.34, 0.51, 0.67, 0.84, 2].findIndex((a) => p < a), kh = wide ? 0 : 34 * z, cw = wide ? Math.min(150, W * 0.23) : 0, w = W - cw, hh = H - kh, k = Math.min(w / 68, hh * 0.47 / 34), ph = 34 * k, sh = hh - ph, cx = w / 2, cy = sh + ph / 2, gy = sh - 9 * z, X = (u) => cx + u * k, Y = (f) => gy - f / 13800 * (gy - 6), b = C.ctrl;
    // where the airplane is: along the cut (NM), its height, its turn while it waits
    const wait = seg(p, 0.57, 0.66), a = wait * PI2, ox = 1.6 * Math.sin(a), oy = 1.6 * (1 - Math.cos(a)), x = lerp(-34.5, -23, seg(p, 0.17, 0.27)) + 12.6 * seg(p, 0.35, 0.47) + ox + 12.6 * seg(p, 0.72, 0.8), f = ALT, open = p > 0.71;
    g.save(); g.beginPath(); g.rect(0, 0, w, sh); g.clip(); sky(g, 0, 0, w, sh, C, { top: 0.08, low: 0.26 }); land(g, 0, gy, w, sh - gy, C);
    g.restore(); g.fillStyle = mix(C.bg, C.struct, 0.16); g.fillRect(0, sh, w, ph); g.save(); g.beginPath(); g.rect(0, 0, w, hh); g.clip();
    // the outer circle: two posts in the section, two arcs in the plan
    const vc = C.sys; fade(g, seg(p, 0.17, 0.21), () => { for (const s of [-1, 1]) line(g, [[X(s * V), gy], [X(s * V), Y(CE)]], vc, 1.8, { dash: [6, 5] }); line(g, [[X(-V), Y(CE)], [X(V), Y(CE)]], alpha(vc, 0.55), 1.2, { dash: [3, 6] }); g.save(); g.beginPath(); g.rect(0, sh, w, ph); g.clip(); g.beginPath(); g.arc(cx, cy, V * k, 0, PI2); g.setLineDash([6, 5]); g.strokeStyle = vc; g.lineWidth = 1.8; g.stroke(); g.restore(); });
    // the layers, each with its ring
    for (let i = 2; i >= 0; i--) { const u = seg(p, 0.01 + i * 0.042, 0.045 + i * 0.042), t = i < 2 ? F[i + 1] : CE, lit = open && n >= 3 && n < 5; if (u < 0.01) continue; fade(g, u, () => { const y0 = Y(F[i]), y1 = lerp(y0, Y(t), u), c = alpha(b, lit ? 0.4 : 0.2 + i * 0.03); box(g, X(-R[i]), y1, 2 * R[i] * k, y0 - y1, 0.1, c); disc(g, cx, cy, R[i] * k, alpha(b, lit ? 0.24 : 0.15), b, 2); for (const s of [-1, 1]) line(g, [[X(s * R[i]), cy], [X(s * R[i]), y0]], alpha(b, 0.75), 1, { dash: [2, 4] }); }); }
    fade(g, seg(p, 0.12, 0.15), () => { const q = []; for (const s of [-1, 1]) { const o = R.flatMap((r, i) => [[X(s * r), Y(F[i])], [X(s * r), Y(i < 2 ? F[i + 1] : CE)]]); q.push(...(s < 0 ? o : o.reverse())); } line(g, q, b, 2.4, { close: true }); });
    line(g, [[0, sh], [w, sh]], C.line, 2); tower(g, X(0.9), gy, 17 * z, C); box(g, cx - 1.7 * k, cy - 1.6, 3.4 * k, 3.2, 1, C.ink);
    // the wall on the airplane's way
    if (n === 3 || n === 4) { const c = open ? C.hyd : C.power; line(g, [[X(-6), gy], [X(-6), Y(F[1])]], open ? C.bg : c, 5); if (open) line(g, [[X(-6), gy], [X(-6), Y(F[1])]], c, 4, { dash: [4, 7] }); g.beginPath(); g.arc(cx, cy, 6 * k, Math.PI - 0.9, Math.PI + 0.9); g.strokeStyle = c; g.lineWidth = 4.5; if (open) g.setLineDash([4, 7]); g.stroke(); g.setLineDash([]); }
    if (n === 2) for (const [r0, r1, h] of [[11, 16, F[2]], [6, 11, F[1]]]) for (const s of [-1, 1]) line(g, [[X(s * r0), Y(h)], [X(s * r1), Y(h)]], C.accent, 4);
    // three ways past it
    const e = seg(p, 0.86, 0.95); fade(g, e, () => { const O = [[-33, 8500], [-22, 11600], [22, 11600], [33, 8500]].map(([u, h]) => [X(u), Y(h)]); line(g, O, C.ink, 2.6); arrow(g, ...O[2], ...O[3], C.ink, 2.6); line(g, [[X(-33), Y(f)], [X(-6), Y(f)]], C.accent, 2.6); line(g, [[X(-6), Y(f)], [X(6), Y(f)]], C.accent, 2.2, { dash: [3, 5] }); arrow(g, X(6), Y(f), X(33), Y(f), C.accent, 2.6);
      const q = []; for (let i = 0; i <= 24; i++) { const s = -33 + i * 2.75; q.push([X(s), cy - k * 1.3 - 7.3 * k * Math.exp(-((s / 9) ** 4))]); } line(g, q, C.accent, 2.6); arrow(g, ...q[23], ...q[24], C.accent, 2.6); arrow(g, X(-33), Y(4400), X(33), Y(4400), C.hyd, 2.6); arrow(g, X(-33), cy, X(33), cy, C.hyd, 2.6); });
    // the airplane in both pictures
    if (n > 0 && n < 5) { const len = Math.min(44 * z, 7.6 * k), c = Math.cos(a), y = Y(f), py = cy + oy * k; if (n === 3) { g.beginPath(); g.arc(X(-10.4), cy + 1.6 * k, 1.6 * k, 0, PI2); g.strokeStyle = alpha(C.ink, 0.6); g.lineWidth = 1.3; g.setLineDash([3, 4]); g.stroke(); g.setLineDash([]); } line(g, [[X(x), y + len * 0.2], [X(x), py]], alpha(C.ink, 0.35), 1, { dash: [2, 4] });
      g.save(); g.translate(X(x), y); g.scale(Math.abs(c) < 0.25 ? 0.25 * (c < 0 ? -1 : 1) : c, 1); side(g, 0, 0, len, 0, C, { flip: true, prop: true }); g.restore(); top(g, X(x), py, Math.max(15, 24 * z), 90 + a * 180 / Math.PI, C); T.keep([X(x) - len * 0.6, y - len * 0.25, len * 1.2, len * 0.5]);
      if (n === 3 && p < 0.57) radio(g, X(x) + 6, y, 30 * z, p * 40, C.ink, 0); if ((n === 3 && p > 0.57) || (n === 4 && p < 0.74)) radio(g, X(0.9) - 4, gy - 15 * z, 30 * z, p * 40, open ? C.hyd : C.accent, Math.PI); }
    g.restore();
    // the keys: which of them the airplane needs at this place
    const v = n > 0 && p > 0.215, need = [n > 2 && p > 0.52, v, v, open], K = ["راديو", "مرسل مجيب", "ADS-B Out", "تصريح"]; K.forEach((t, i) => { const bw = wide ? cw - 12 : w / 4 - 5, bh = wide ? Math.min(40 * z, H / 5.2) : kh - 8, bx = wide ? w + 6 : 2.5 + i * w / 4, by = wide ? H / 2 + (i - 2) * (bh + 8) + 4 : H - kh + 5, on = need[i], bad = i === 3 && n === 3, c = on ? (i % 3 ? vc : C.hyd) : bad ? C.power : C.muted; box(g, bx, by, bw, bh, 6, on || bad ? alpha(c, 0.18) : C.panel, c, on || bad ? 2 : 1.2); label(g, env.t(t), bx + bw / 2, by + bh / 2, { s: T.fs - (wide ? 0 : 1), w: 700, c: on || bad ? c : C.muted, mw: bw - 6 }); });
    T.keep([0, hh, W, kh]); if (n === 0) { fade(g, seg(p, 0.03, 0.06), () => T("منطقة سطحية", X(6), Y(1300), { at: "r", d: 8, c: b, w: 700 })); fade(g, seg(p, 0.12, 0.15), () => T(env.fact("airspace.class_b_ceiling_typical"), cx, Y(CE), { raw: true, at: "t", d: 4, w: 700 })); }
    if (n === 1) { line(g, [[cx, cy], [X(-V), cy]], C.accent, 1.8); T(env.fact("airspace.mode_c_veil"), X(-22.5), cy, { raw: true, at: "t", d: 12 * z, c: C.accent, w: 700 }); }
    if (n === 2) { T("الأرضية", X(16), Y(F[2]), { at: "r", d: 6, c: C.accent, w: 700 }); T("تحت الأرضية", X(x), Y(f), { at: "lt", d: 26 * z, w: 700 }); }
    if (n === 3 && p > 0.58) T("انتظر", X(-10.4), Y(f), { at: "lt", d: 30 * z, c: C.accent, w: 700 }); if (n === 4) T("مصرّح لك بالدخول", cx, Y(CE), { at: "t", d: 4, c: C.hyd, w: 700 });
    if (n === 5) fade(g, e, () => { T("فوقها", cx, Y(11600), { at: "t", d: 3, w: 700 }); T("عبرها", X(24), Y(4400), { at: "t", d: 5, c: C.hyd, w: 700 }); T("تحتها وحولها", cx, cy - 8.6 * k, { at: "t", d: 5, c: C.accent, w: 700 }); });
  },
};
