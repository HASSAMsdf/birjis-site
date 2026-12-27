// E213: one flight, three propellers. First the Cessna's own blade on the aircraft, seen from its tip; then the three hubs side by side in the same view (nose to the left, the blade moves up): one piece, a clamp, bearings with a
// piston. The clamp opens while the engine stands; then climb, level flight and descent with the same throttle: the air comes at another angle each time, so either the needle moves or the blade does. Angles are only illustrative.
import { cl, seg, lerp, alpha, mix, tags, fade, line, poly, disc, box, arrow, dial, side, ground, run, sky, hills, wind, plunger, cog, pipe, z1, PI2, D2R } from "../draw.js";
const { sin, cos } = Math, K = Math.tan(22 * D2R);
const by = (p, a, b, c, d) => a + (b - a) * seg(p, 0.5, 0.56) + (c - b) * seg(p, 0.66, 0.72) + (d - c) * seg(p, 0.82, 0.87);   // climb, level, descent, level again
const V = (p) => by(p, 0.55, 1, 1.45, 1), N = (p) => seg(p, 0.33, 0.37) * by(p, 0.78, 1, 1.24, 1), SET = (p) => 1 - 0.24 * seg(p, 0.88, 0.93), NC = (p) => seg(p, 0.33, 0.37) * SET(p);
export default {
  id: "angle_or_rpm", kind: "model", dur: 28, three: "aircraft",
  labels: { "مروحة السيسنا": "The Cessna's propeller", "ثابتة الخطوة": "Fixed-pitch", "معدَّلة على الأرض": "Ground-adjustable", "ثابتة السرعة": "Constant-speed", "المشبك": "Clamp", "الدورات": "RPM", "الخانق": "Throttle", "ذراع المروحة": "Propeller control", "المنظم": "Governor", "الهواء": "Air", "صعود": "Climb", "مستوٍ": "Level", "نزول": "Descent", "المحرك واقف": "Engine stopped" },
  facts: [],
  view(p) { const z = seg(p, 0.02, 0.12); return { only: ["propeller", "propeller_tip", "crankshaft"], ghost: ["spinner"], cam: { fit: ["propeller"], dir: [lerp(1, 0.02, z), lerp(0.1, -0.342, z), lerp(-0.6, -0.94, z)], k: lerp(1.05, 0.42, z), fov: lerp(26, 10, z) } }; },
  over(g, W, H, p, C, env) {
    const T = tags(g, W, H, C, env), z = z1(W, H), q0 = Math.max(0, p - 0.33), f = seg(p, 0.135, 0.17), cw = W / 3;
    if (f < 0.5) { const a = env.at("propeller"); if (a) fade(g, 1 - 2 * f, () => T("مروحة السيسنا", a[0], a[1], { at: "b", d: lerp(56, 100, seg(p, 0.02, 0.12)) * z, lead: true })); }
    if (f <= 0) return; g.fillStyle = alpha(C.bg, f); g.fillRect(0, 0, W, H);
    fade(g, f, () => {
      // the flight
      const h = 58 * z, fly = p > 0.32, v = V(p), up = by(p, 1, 0, -1, 0) * seg(p, 0.33, 0.37), len = 74 * z, x0 = W / 2; g.save(); g.beginPath(); g.rect(0, 0, W, h); g.clip(); sky(g, 0, 0, W, h, C); hills(g, 0, h, W, 24 * z, C, { k: -p * 9 });
      if (!fly) run(g, 0, h - 6 * z, W, C, 6 * z); else wind(g, [0, 0, W, h], 0, p * 1400, alpha(C.ink, 0.35), { n: 12, len: 20 * z });
      side(g, x0, fly ? h * 0.5 - up * 6 * z : h - 6 * z - ground(len), len, up * 11, C, { spin: fly }); g.restore(); T.keep([x0 - len / 2, 0, len, h]);
      if (p < 0.82) T(!fly ? "المحرك واقف" : up > 0.4 ? "صعود" : up < -0.4 ? "نزول" : "مستوٍ", x0 + len * 0.62, h * 0.4, { at: "r", d: 4 * z, w: 700, c: C.ink });
      const loose = seg(p, 0.2, 0.225) - seg(p, 0.28, 0.305), Y = 140 * z, L = 43 * z, metal = mix(C.panel, C.struct, 0.62), oil = C.hyd;
      ["ثابتة الخطوة", "معدَّلة على الأرض", "ثابتة السرعة"].forEach((name, i) => {
        const x = W * (1 - (i + 0.5) / 3), n = i === 2 ? NC(p) : N(p), phi = Math.atan(K * v / Math.max(0.5, i === 2 ? SET(p) : by(p, 0.78, 1, 1.24, 1))), b = i === 2 ? phi + 8 * D2R : lerp(i ? 14 : 30, 30, seg(p, 0.23, 0.275)) * D2R, c = i === 2 ? C.accent : i === 1 && loose > 0.02 ? C.accent : C.muted;
        const S = (t, q) => [x - (sin(b) * t + cos(b) * q) * L, Y - (cos(b) * t - sin(b) * q) * L];
        if (i) line(g, [[x + cw / 2, h + 6 * z], [x + cw / 2, H - 6 * z]], C.line, 1.2);
        if (fly) wind(g, [x - cw / 2 + 3, Y - 60 * z, cw - 6, 118 * z], Math.PI / 2 - phi, p * 2600, alpha(C.ctrl, 0.75), { n: 17, len: 16 * z });
        // the shaft, then the hub: one piece with the blade, a clamp, or a ring of balls with its piston
        box(g, x + 10 * z, Y - 8 * z, cw / 2 - 12 * z, 16 * z, 0, metal, C.muted, 1.2);
        if (!i) box(g, x - 17 * z, Y - 19 * z, 34 * z, 38 * z, 9 * z, C.struct, C.ink, 1.2);
        else if (i === 1) for (const s of [-1, 1]) { const o = s * (2.2 + 6 * loose) * z; g.beginPath(); g.arc(x + o, Y, 23 * z, s > 0 ? -Math.PI / 2 : Math.PI / 2, s > 0 ? Math.PI / 2 : Math.PI * 1.5); g.closePath(); g.fillStyle = metal; g.fill(); g.strokeStyle = c === C.accent ? c : C.ink; g.lineWidth = 1.5; g.stroke(); for (const k of [-1, 1]) box(g, x + o - (s < 0 ? 4 : 0) * z, Y + k * 27 * z - 4 * z, 4 * z, 8 * z, 1, C.ink); }
        else { const px = x - 34 * z - 60 * (b - 30 * D2R) * z, pin = [x - 13 * z * cos(b * 1.6), Y - 13 * z * sin(b * 1.6)]; box(g, x - 56 * z, Y - 13 * z, 36 * z, 26 * z, 5 * z, C.panel, C.ink, 1.3); g.fillStyle = alpha(oil, 0.55); g.fillRect(px, Y - 11.5 * z, x - 21.5 * z - px, 23 * z); box(g, px - 5 * z, Y - 11.5 * z, 5 * z, 23 * z, 1, C.ink);
          disc(g, x, Y, 23 * z, metal, C.ink, 1.4); for (let k = 0; k < 12; k++) { const t = k / 12 * PI2 - b * 0.5; disc(g, x + cos(t) * 19 * z, Y + sin(t) * 19 * z, 3.1 * z, C.ink); } line(g, [[px, Y], pin], C.ink, 3 * z);
          const gx = x + cw / 2 - 17 * z, gy = Y + 40 * z; pipe(g, [[gx, gy], [gx, Y], [x - 18 * z, Y]], C, oil, 1, q0 * 260, { w: 4 * z, gap: 13 * z, r: 2 * z }); cog(g, gx, gy, 11 * z, q0 * 60, 9, C, C.hyd); if (fly && p < 0.5) T("المنظم", gx, gy + 11 * z, { at: "b", d: 2 * z, c: C.hyd }); }
        // the blade's section and its angle from the plane of rotation
        g.beginPath(); g.moveTo(x, Y); g.arc(x, Y, L * 1.3, -Math.PI / 2 - b, -Math.PI / 2); g.closePath(); g.fillStyle = alpha(c, 0.32); g.fill(); line(g, [[x, Y - L * 1.36], [x, Y + L * 1.25]], C.muted, 1.4, { dash: [5, 5] }); line(g, [S(0, 0), S(1.36, 0)], c, 2.4 * z);
        const q = []; for (let k = 0; k <= 14; k++) q.push(S(1 - 2 * (k / 14) ** 2, 0.62 * (k / 14) ** 0.9 * (1 - (k / 14) ** 2) ** 0.8)); poly(g, q, C.struct, C.ink, 1.6); if (!i) box(g, x - 9 * z, Y - 9 * z, 18 * z, 18 * z, 5 * z, C.struct);
        // what the pilot reads and holds
        const dy = 236 * z, r = 27 * z; dial(g, x, dy, r, n * 0.6, C, { red: 0.82 }); if (fly && (i < 2) === p < 0.84) disc(g, x, dy, r + 4 * z, null, C.accent, 2.4 * z);
        if (i === 2) { const m = lerp(135, 405, SET(p) * 0.6) * D2R, k = [x + cos(m) * (r + 2), dy + sin(m) * (r + 2)]; poly(g, [k, [k[0] + cos(m - 0.5) * 9 * z, k[1] + sin(m - 0.5) * 9 * z], [k[0] + cos(m + 0.5) * 9 * z, k[1] + sin(m + 0.5) * 9 * z]], C.ctrl); }
        // pulled back is to the right, for the nose is to the left
        const ky = 296 * z, knob = (X, v, c) => { g.save(); g.translate(x + X * z, ky); g.scale(-1, 1); plunger(g, 0, 0, 8 * z, v, C, c); g.restore(); }; knob(i === 2 ? -40 : -14, fly ? 0.12 : 0.62, C.struct); if (i === 2) knob(12, 0.12 + 0.6 * seg(p, 0.88, 0.93), C.ctrl);
        T(name, x, 70 * z, { at: "c", w: 700, c: i === 2 && fly ? C.accent : C.ink });
        if (i === 1 && loose > 0.3) T("المشبك", x, Y + 34 * z, { at: "b", d: 4 * z, c: C.accent }); if (!i && p > 0.82) T("الخانق", x, 316 * z, { at: "c", c: C.muted }); if (!i && p > 0.52 && p < 0.65) T("الهواء", x + 26 * z, Y - 40 * z, { at: "c", c: C.ctrl }); if (i === 2 && p > 0.82) T("ذراع المروحة", x + 14 * z, 316 * z, { at: "c", c: C.ctrl });
        if (i === 1 && p > 0.67 && p < 0.82) T("الدورات", x, 277 * z, { at: "c", c: C.accent });
      });
    });
  },
};
