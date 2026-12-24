// P049: droplets that are still liquid below freezing meet the wing's leading edge. Small ones freeze where they strike: rough milky ice that grows forward. Large ones spread and run back before they
// freeze: smooth clear ice, behind the leading edge too. Then a clean and an iced wing are raised together: the iced one stalls at a smaller angle, perhaps with no warning. Section NACA 2412; thicknesses
// and angles are only drawn.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, split, line, arrow, poly, disc, cross, D2R, PI2 } from "../draw.js";
const hal = (i, b) => { let f = 1, r = 0; for (i++; i > 0; i = Math.floor(i / b)) { f /= b; r += f * (i % b); } return r; };
const yt = (x) => 0.6 * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4), yc = (x) => (x < 0.4 ? 0.125 * (0.8 * x - x * x) : 0.0556 * (0.2 + 0.8 * x - x * x));
// the skin: s from -1 (the trailing edge below) through 0 (the nose) to 1 (the trailing edge above); y upward
const S = (s) => [s * s, yc(s * s) + Math.sign(s) * yt(s * s)], NR = (s) => { const a = S(s - 0.012), b = S(s + 0.012), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
const ICE = [(s, i) => 0.05 * Math.exp(-((s / 0.17) ** 4)) * (0.72 + 0.5 * hal(i * 7 % 31, 2)), (s) => (0.013 + 0.016 * (Math.exp(-(((s - 0.15) / 0.06) ** 2)) + Math.exp(-(((s + 0.15) / 0.06) ** 2)))) * seg(0.47 - Math.abs(s), 0, 0.12)];
export default {
  id: "ice_shapes", kind: "diagram", dur: 24,
  labels: { "قطرات صغيرة": "Small droplets", "قطرات كبيرة": "Large drops", "جليد خشن": "Rime ice", "جليد شفاف": "Clear ice", "نظيف": "Clean", "عليه جليد": "Iced", "انهيار": "Stall", "المنبه": "Warning", "زاوية الهجوم": "Angle of attack" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), Q = split(W, H, 0.5), two = p > 0.605, wing = [mix(C.panel, C.struct, 0.55), C.ink];
    Q.forEach((b, j) => {
      const mid = b[1] + b[3] * 0.54, gw = seg(p, j ? 0.39 : 0.16, j ? 0.57 : 0.34); g.save(); g.beginPath(); g.rect(...b); g.clip(); g.fillStyle = mix(C.bg, C.struct, two ? 0.06 : 0.2); g.fillRect(...b);
      const tall = b[3] > b[2] * 0.9, c = two ? Math.min(b[2] * (tall ? 0.8 : 0.68), b[3] * 1.15) : Math.min(b[2] * (tall ? 2.4 : 1.7), b[3] * 3.4), al = two ? (j ? lerp(3, 10, seg(p, 0.64, 0.74)) : lerp(3, 10, seg(p, 0.64, 0.74)) + 7 * seg(p, 0.83, 0.94)) * D2R : 0, sep = !two ? 0 : j ? seg(p, 0.72, 0.78) : seg(p, 0.93, 0.98), ox = two ? b[0] + b[2] * (tall ? 0.4 : 0.5) : b[0] + b[2] * 0.36 + c * 0.3, P = (x, y) => { const u = (x - 0.3) * c, v = -y * c; return [ox + u * Math.cos(al) - v * Math.sin(al), mid + u * Math.sin(al) + v * Math.cos(al)]; }, M = two ? 1 : 0.62, skin = []; for (let i = -40; i <= 40; i++) skin.push(P(...S(i / 40 * M)));
      const ice = (k, a) => { const q = [], o = [], w = k ? 0.47 : 0.24; for (let i = 0; i <= 44; i++) { const s = lerp(-w, w, i / 44), e = S(s), n = NR(s), t = ICE[k](s, i) * a; q.push(P(...e)); o.push(P(e[0] + n[0] * t, e[1] + n[1] * t)); } poly(g, [...q, ...o.reverse()], k ? alpha(C.sys, 0.42) : mix(C.bg, C.ink, 0.86), k ? C.ink : mix(C.bg, C.ink, 0.6), k ? 1.6 : 1); };
      if (!two) {
        poly(g, skin, ...wing, 2);
        // the droplets: those that meet the nose stop on it, the others go round it
        const R = (j ? 4.4 : 1.7) * z, n = j ? 26 : 70, hb = c * 0.045, x0 = b[0] - 10, nose = P(0, 0)[0], on = j ? p < 0.6 : 1; for (let i = 0; i < n && on; i++) { const y0 = (hal(i, 3) - 0.5) * b[3] * 1.05, s = (p * 6 + hal(i, 2)) % 1, hit = Math.abs(y0) < hb, x = lerp(x0, hit ? nose + (y0 / hb) ** 2 * c * 0.012 - R : b[0] + b[2] + 10, hit ? Math.min(1, s * 2.4) : s), k = seg(x, nose - c * 0.12, nose + c * 0.24); if (hit && s > 0.42) continue; disc(g, x, mid + y0 + (hit ? 0 : Math.sign(y0) * c * 0.075 * k * Math.exp(-Math.abs(y0) / (c * 0.16))), R, C.ctrl); }
        if (j && gw > 0) for (let i = 0; i < 14; i++) { const s = (p * 7 + i / 7) % 1, q = (i < 7 ? 1 : -1) * (0.05 + 0.4 * s), e = S(q), m = NR(q), f = P(e[0] + m[0] * 0.022, e[1] + m[1] * 0.022), t = P(...S(q + 0.02)), u = P(...S(q)); g.save(); g.translate(...f); g.rotate(Math.atan2(t[1] - u[1], t[0] - u[0])); g.scale(1.9, 0.75); disc(g, 0, 0, R * (1 - 0.55 * s), alpha(C.ctrl, 1 - 0.6 * s)); g.restore(); }
        if (gw > 0) ice(j, gw); if (j && gw > 0.05) for (const q of [1, -1]) { const w = []; for (let i = 0; i <= 10; i++) { const s = q * (0.2 + 0.024 * i), e = S(s), m = NR(s); w.push(P(e[0] + m[0] * 0.055, e[1] + m[1] * 0.055)); } line(g, w, C.accent, 2.6 * z); arrow(g, ...w[8], ...w[10], C.accent, 2.6 * z, 11 * z); }
      } else {
        // the air round the whole section: it follows the skin, or leaves it near the nose
        const fl = (u, gp) => { const q = [], sg = u ? 1 : -1; for (let i = 0; i <= 52; i++) { const t = lerp(-0.6, 1.6, i / 52), k = cl(t, 0, 1), e = P(k, yc(k) + sg * (yt(k) + gp)); let y = e[1], x = e[0]; if (t < 0) { x += t * c; y += seg(-t, 0, 0.6) * c * (0.1 + al * 0.35); } if (t > 1) { x += (t - 1) * c; y += (t - 1) * c * al * 0.4 * (1 - 0.6 * sep); } if (u) y -= sep * c * 0.25 * seg(t, 0.03, 1.1); q.push([x, y]); } const mv = (a) => a.map((v, i) => [v[0], [-2, -1, 0, 1, 2].reduce((s, d) => s + a[cl(i + d, 0, 52)][1], 0) / 5]); return mv(mv(q)); };
        for (const [u, gp] of [[1, 0.05], [1, 0.12], [1, 0.2], [0, 0.05], [0, 0.13], ...(tall ? [[1, 0.31], [1, 0.44], [0, 0.23], [0, 0.35]] : [])]) line(g, fl(u, gp), alpha(C.sys, 0.9), 2.2 * z, { dash: [13 * z, 7 * z], off: -p * 2600 * z });
        if (sep > 0.05) for (let i = 0; i < 6; i++) { const t = 0.32 + i * 0.2, e = P(Math.min(t, 1), 0.06), r = c * (0.03 + 0.012 * i) * sep, x = e[0] + Math.max(0, t - 1) * c, y = e[1] - r * 0.9, q = []; for (let k = 0; k <= 16; k++) { const a = k / 16 * 5.2 + p * 90 + i; q.push([x + Math.cos(a) * r * (0.35 + k / 24), y + Math.sin(a) * r * (0.35 + k / 24)]); } line(g, q, C.power, 2 * z); }
        poly(g, skin, ...wing, 1.8); if (j) { ice(1, 1.5); }
        // the angle between the chord and the wind
        const n = P(0, 0), L = c * (tall ? 0.2 : 0.36), t = P(1, 0), k = [n[0] - L, n[1] - L * Math.tan(al)]; line(g, [k, t], C.accent, 1.8, { dash: [5, 4] }); arrow(g, t[0] - c * 1.36, t[1], t[0] - c * 0.02, t[1], C.sys, 2.4 * z, 9 * z); g.beginPath(); g.moveTo(...t); g.arc(...t, c * 1.12, Math.PI, Math.PI + al); g.closePath(); g.fillStyle = alpha(C.accent, 0.2); g.fill();
        // the horn: it sounds on the clean wing before the stall
        const hx = b[0] + b[2] - 26 * z, hy = b[1] + b[3] - 20 * z, ring = !j && p > 0.87; poly(g, [[hx - 9 * z, hy - 3 * z], [hx - 4 * z, hy - 3 * z], [hx + 3 * z, hy - 9 * z], [hx + 3 * z, hy + 9 * z], [hx - 4 * z, hy + 3 * z], [hx - 9 * z, hy + 3 * z]], ring ? C.accent : C.muted); if (ring) for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(hx + 3 * z, hy, (5 + 5 * ((i + p * 60) % 3)) * z, -0.8, 0.8); g.strokeStyle = C.accent; g.lineWidth = 2; g.stroke(); } if (j && sep > 0.5) cross(g, hx + 13 * z, hy, 7 * z, C);
      }
      g.restore();
      if (!two) { T(j ? "قطرات كبيرة" : "قطرات صغيرة", b[0] + 6, b[1] + 13 * z, { at: "r", d: 0, c: C.ctrl, w: 700 }); if (gw > 0.6) { const e = P(j ? 0.02 : 0.012, 0); T(j ? "جليد شفاف" : "جليد خشن", ...e, { at: "r", d: 8, w: 700 }); } }
      else { T(j ? "عليه جليد" : "نظيف", b[0] + 6, b[1] + 13 * z, { at: "r", d: 0, w: 700 }); const hx = b[0] + b[2] - 36 * z, hy = b[1] + b[3] - 20 * z; T("المنبه", hx, hy, { at: "l", d: 3, c: !j && p > 0.87 ? C.accent : C.muted }); if (sep > 0.6) T("انهيار", b[0] + b[2] - 6, b[1] + 13 * z, { at: "l", d: 0, c: C.power, w: 700 }); if (!j) T("زاوية الهجوم", b[0] + 6, b[1] + b[3] - 16 * z, { at: "r", d: 0, c: C.accent, mw: b[2] * 0.5 }); }
    });
    line(g, Q[1][0] ? [[Q[1][0], 0], [Q[1][0], H]] : [[0, Q[1][1]], [W, Q[1][1]]], C.line, 2); const dip = seg(p, 0.585, 0.605) - seg(p, 0.61, 0.63); if (dip > 0.01) { g.fillStyle = alpha(C.bg, 0.9 * dip); g.fillRect(0, 0, W, H); }
  },
};
