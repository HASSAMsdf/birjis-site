// P267: two clocks around one aircraft. The outer ring is the controller's: it lies on the track and stays where it was when he spoke. The inner ring is yours: it turns with the nose.
// The traffic never moves. Wind from the left turns the nose left, and the same traffic is read one hour later on the inner ring (drawn larger than life: AIM 4-1-15); a turn to the right during the call does more of the same, the other way.
import { cl, seg, lerp, alpha, mix, z1, tags, top, wind, line, arrow, disc, label, box, D2R } from "../draw.js";
const nose = (p) => -30 * (seg(p, 0.2, 0.28) - seg(p, 0.53, 0.58)) + 90 * seg(p, 0.62, 0.7), eye = (p) => (p < 0.53 ? lerp(60 + nose(p), 60, seg(p, 0.38, 0.45)) : p < 0.6 ? 60 : lerp(60 + nose(p), 60, seg(p, 0.77, 0.86)));
export default {
  id: "two_clock_rings", kind: "flight", dur: 26,
  labels: { "ساعة المراقب": "Controller's clock", "ساعتك": "Your clock", "الحركة": "Traffic", "الريح": "Wind", "سماء فارغة": "Empty sky", "المسار": "Track" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, z = z1(W, H), T = tags(g, W, H, C, env), r = wide ? Math.min(H * 0.43, W * 0.26) : Math.min(W * 0.37, H * 0.37), x = wide ? W * 0.38 : W * 0.5, y = wide ? H * 0.52 : H - r - 12 * z, q = (d, k) => [x + Math.sin(d * D2R) * r * k, y - Math.cos(d * D2R) * r * k], n = nose(p), L = eye(p), hit = Math.abs(L - 60) < 7, mine = ((Math.round((L - n) / 30) + 11) % 12) + 1;
    g.fillStyle = mix(C.bg, C.ctrl, 0.1); g.fillRect(0, 0, W, H); const w = seg(p, 0.17, 0.22) * (1 - seg(p, 0.52, 0.55)); if (w > 0.02) wind(g, [0, 0, W, H], 0, p * 1000 * z, alpha(C.sys, 0.5 * w), { n: 22, len: 20 });
    // the look: a wedge from the seat; first where your own ring says 2, then where the traffic is
    const c = hit ? C.accent : C.muted, a0 = (L - 100) * D2R, a1 = (L - 80) * D2R; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r * 1.3, a0, a1); g.closePath(); g.fillStyle = alpha(c, hit ? 0.34 : 0.26); g.fill();
    // a ring: a band with its twelve hours, turned by `t`
    const ring = (k, wd, t, col, on) => { g.beginPath(); g.arc(x, y, r * k, 0, 7); g.strokeStyle = alpha(mix(C.panel, col, 0.3), 0.92); g.lineWidth = r * wd; g.stroke(); for (const s of [-0.5, 0.5]) disc(g, x, y, r * (k + s * wd), null, col, 1.4); for (let i = 1; i <= 12; i++) { const m = q(i * 30 + t, k), h = i === on; if (h) disc(g, m[0], m[1], r * wd * 0.49, col); label(g, i, m[0], m[1], { s: cl(r * wd * 0.62, 11, 19), w: 700, mono: true, c: h ? C.bg : i === 12 ? C.ink : mix(C.ink, C.panel, 0.25) }); } };
    ring(0.9, 0.18, 0, C.hyd, 2); ring(0.68, 0.18, n, c, mine);
    line(g, [q(0, 0.2), q(0, 0.58)], C.hyd, 2, { dash: [5, 4] }); const t = q(60, 1.25); line(g, [q(60, 0.12), q(60, 1.12)], alpha(C.ink, 0.6), 1.4, { dash: [3, 4] }); top(g, x, y, r * 0.72, n, C, { prop: true }); top(g, t[0], t[1], r * 0.32, 270, C, { fill: mix(C.panel, C.ctrl, 0.6), prop: true }); if (hit) disc(g, t[0], t[1], r * 0.23, null, C.accent, 2.4);
    // what he said and what you read: two tiles in the colours of the two rings
    const tw = Math.max(62 * z, 58), th = 40 * z, tile = (u, v, num, col, name) => { box(g, u - tw / 2, v - th / 2, tw, th, 8, mix(C.panel, col, 0.18), col, 2); label(g, num, u, v + 1, { s: 25 * z, w: 700, mono: true, c: col }); label(g, env.t(name), u, v + th / 2 + 12 * z, { s: T.fs, w: 700, c: col, mw: wide ? W * 0.24 : W * 0.3 }); T.keep([u - tw / 2, v - th / 2, tw, th + 24 * z]); };
    tile(wide ? W * 0.84 : W * 0.15, wide ? H * 0.3 : 48 * z, 2, C.hyd, "ساعة المراقب"); tile(wide ? W * 0.84 : W * 0.85, wide ? H * 0.66 : 48 * z, mine, c, "ساعتك"); const say = [wide ? W * 0.84 : W * 0.5, wide ? H * 0.1 : 13 * z], talk = p < 0.14 || (p > 0.58 && p < 0.72); label(g, "TRAFFIC 2 O'CLOCK", say[0], say[1], { s: 13 * z, w: 700, mono: true, c: talk ? C.ink : C.muted, mw: wide ? W * 0.3 : W - 20 });
    T.keep([x - r * 0.99, y - r * 0.99, r * 1.98, r * 1.98]); T("الحركة", t[0], t[1], { at: "bt", d: r * 0.24, c: hit ? C.accent : C.ctrl }); if (w > 0.4) { const u = 9 * z, v = wide ? H * 0.42 : H * 0.36; arrow(g, u, v, u + 38 * z, v, C.sys, 4, 12); T("الريح", u + 19 * z, v, { at: "t", d: 7 * z, c: C.sys }); } if (L < 34 || L > 125) { const e = q(L, 1.12); T("سماء فارغة", e[0] - (L < 100 ? 30 * z : 0), e[1], { at: L > 100 ? "rb" : "tr", d: 6, c: C.muted }); }
    if (p < 0.17) { const e = q(0, 1); T("المسار", e[0], e[1], { at: "t", d: 5, c: C.hyd }); }
  },
};
