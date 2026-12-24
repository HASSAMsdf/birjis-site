// E140: the landing light wire of the left wing, seen from above, with its three faults: broken between two ribs (no current, breaker in), a short inside the lamp's plug and a bare wire on a rib (large current, breaker out);
// then the same measurement tells the last two apart with the power off: plug pulled, wire to airframe. Wing, ribs and airframe are metal, so they are the way back.
import { cl, seg, lerp, alpha, mix, z1, tags, line, arrow, disc, box, poly, label, bolt, cross, pipe, rocker, cog } from "../draw.js";
const S = [0, 0.19, 0.37, 0.56, 0.76];
export default {
  id: "three_faults", kind: "diagram", dur: 24,
  labels: { "ضلع": "Rib", "قطع": "Open", "قصر في الموصل": "Short in the plug", "تماس مع الضلع": "Ground on the rib", "التيار": "Current", "يعود عبر الهيكل": "Back through the airframe", "الموصل منزوع": "Plug pulled", "القاطع": "Breaker", "حد القاطع": "Breaker limit", "انقطع التيار": "Current stopped", "إلى الهيكل": "To the airframe" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), cu = "#B8652A", i = S.filter((s) => p >= s).length - 1, u = (p - S[i]) / ((S[i + 1] || 1) - S[i]), k = p * 1500 * z, metal = mix(C.panel, C.struct, 0.28), R = (x) => W - x;
    const xa = W * 0.03, xf = W * 0.29, xt = W * 0.985, le = H * 0.34, te = H * 0.73, wy = le + 34 * z, X = [0.4, 0.55, 0.7].map((v) => W * v), xl = W * 0.85, rib = X[1], ly = le + 14 * z;
    g.save(); g.translate(W, 0); g.scale(-1, 1);   // drawn to the right, turned over: it is the left wing
    // the wing from above (nose up), its ribs, the cabin beside it
    poly(g, [[xf, le], [xt - 14 * z, le + 3 * z], [xt, le + 16 * z], [xt, te - 14 * z], [xt - 10 * z, te - 4 * z], [xf, te]], mix(C.bg, C.struct, 0.2), C.muted, 1.6);
    for (const x of [...X, W * 0.93]) box(g, x - 4 * z, le + 3 * z, 8 * z, te - le - 8 * z, 1, metal, C.muted, 1);
    box(g, xa, H * 0.17, xf - xa, H * 0.62, 12 * z, mix(C.bg, C.panel, 0.75), C.muted, 1.6);
    // states: i 0 sound, 1 open, 2 short in the plug, 3 ground on the rib, 4 the test
    const hit = i === 1 ? seg(u, 0.12, 0.2) : i === 2 || i === 3 ? seg(u, 0.14, 0.2) : i === 4 ? 1 : 0, trip = i === 2 || i === 3 ? seg(u, 0.42, 0.47) : i === 4 ? 1 : 0, cur = i === 0 ? 1 : i === 1 ? 1 - hit : i < 4 ? lerp(1, hit > 0.5 ? 2.6 : 1, hit) * (1 - trip) : 0, flt = (i === 2 || i === 3) && hit > 0.5, big = flt && trip < 0.5, on = cur > 0 && !flt ? cur : 0;
    const bx = xa * 0.6 + xf * 0.4, bus = H * 0.225, bk = H * 0.33, sw = H * 0.45, bare = i === 3 ? seg(u, 0.02, 0.12) : i === 4 ? 1 : 0;
    line(g, [[xa + 10 * z, bus], [xf - 10 * z, bus]], cu, 7 * z, { cap: "butt" });
    const pull = i === 4 ? seg(u, 0.08, 0.2) : 0, wire = [[bx, bus], [bx, wy], [xl - (26 + pull * 16) * z, wy]], hot = flt ? C.power : C.accent; line(g, wire, mix(C.panel, C.ink, 0.45), 6 * z);
    for (const x of X) { const bad = x === rib && bare; line(g, [[x - 8 * z, wy - 6 * z], [x + 8 * z, wy - 6 * z]], bad ? metal : C.sys, 3.4 * z); line(g, [[x - 8 * z, wy + 6 * z], [x + 8 * z, wy + 6 * z]], bad ? metal : C.sys, 3.4 * z); }
    if (bare) line(g, [[rib - 9 * z, wy], [rib + 9 * z, wy]], cu, 6 * z * bare);
    const cutx = (X[1] + X[2]) / 2; if (i === 1 && hit) { g.fillStyle = mix(C.bg, C.struct, 0.2); g.fillRect(cutx - 9 * z * hit, wy - 5 * z, 18 * z * hit, 10 * z); for (const s of [-1, 1]) for (const d of [-0.5, 0, 0.5]) line(g, [[cutx + s * 9 * z, wy + d * 3 * z], [cutx + s * 4 * z, wy + d * 11 * z]], cu, 1.5); }
    // plug, lamp in the leading edge, beam forward
    const px = xl - 26 * z - 0, dx = pull * 16 * z, pin = [xl - 8 * z, wy - 5 * z];
    if (on) { g.save(); const q = g.createLinearGradient(0, ly, 0, H * 0.03); q.addColorStop(0, alpha(C.accent, 0.5 * on)); q.addColorStop(1, alpha(C.accent, 0)); g.fillStyle = q; g.beginPath(); g.moveTo(xl - 9 * z, ly - 6 * z); g.lineTo(xl - 40 * z, H * 0.03); g.lineTo(Math.min(W, xl + 46 * z), H * 0.03); g.lineTo(xl + 9 * z, ly - 6 * z); g.fill(); g.restore(); }
    line(g, [[xl - 5 * z, ly + 8 * z], [xl - 5 * z, wy]], C.muted, 3 * z); line(g, [[xl + 7 * z, ly + 8 * z], [xl + 7 * z, wy + 24 * z]], C.muted, 3 * z); disc(g, xl, ly, 12 * z, on ? mix(C.panel, C.accent, 0.4 + 0.6 * on) : C.panel, C.ink, 1.6);
    box(g, xl - 14 * z, wy - 9 * z, 28 * z, 15 * z, 3, C.panel, C.ink, 1.4); box(g, px - 14 * z - dx, wy - 8 * z, 20 * z, 14 * z, 3, mix(C.panel, C.struct, 0.6), C.ink, 1.4); if (i === 2 && hit) line(g, [[xl - 5 * z, wy - 2 * z], [xl + 7 * z, wy - 2 * z]], C.power, 4 * z);
    const gy = wy + 26 * z; for (let n = 0; n < 3; n++) line(g, [[xl + 7 * z - (8 - n * 3) * z, gy + n * 4 * z], [xl + 7 * z + (8 - n * 3) * z, gy + n * 4 * z]], C.ink, 2 * z);
    // the current: out on the wire, back (thin, everywhere) through the metal
    const run = (q, c, f, r) => pipe(g, q, C, c, 1, k * f, { bare: true, w: 5 * z, gap: 17 * z, r: r * z });
    if (cur > 0.02) { const end = i === 3 && hit > 0.5 ? [[rib, wy]] : [[xl - 5 * z, wy], ...(i === 2 && hit > 0.5 ? [] : [[xl - 5 * z, ly], [xl + 7 * z, ly]]), [xl + 7 * z, wy], [xl + 7 * z, gy]]; run([[bx, bus], [bx, wy], ...end], hot, big ? 2.2 : 1, big ? 4 : 2.6);
      const ex = i === 3 && hit > 0.5 ? rib : xl + 7 * z, yy = te - 16 * z; pipe(g, [[ex, i === 3 && hit > 0.5 ? wy + 8 * z : gy + 12 * z], [ex, yy], [xf + 6 * z, yy]], C, hot, 1, k * (big ? 2.2 : 1), { bare: true, w: 1.5, gap: 26 * z, r: (big ? 3 : 1.8) * z }); }
    if (trip > 0.5 && i < 4) line(g, i === 3 ? [[bx, bk + 12 * z], [bx, wy], [rib, wy], [rib, te - 20 * z]] : [[bx, bk + 12 * z], [bx, wy], [xl + 7 * z, wy], [xl + 7 * z, gy]], C.power, 2, { dash: [2, 7] });
    if (big) bolt(g, i === 2 ? xl + 20 * z : rib + 13 * z, wy - 4 * z, 26 * z, C.power);
    // breaker and switch
    box(g, bx - 15 * z, bk - 12 * z, 30 * z, 24 * z, 4, C.panel, C.muted, 1.4); const out = trip; box(g, bx - 8 * z - out * 13 * z, bk - 7 * z, 16 * z, 14 * z, 3, out > 0.5 ? C.power : mix(C.panel, C.ink, 0.35), C.ink, 1.3);
    g.restore(); label(g, "LAND", R(bx) - 20 * z, bk, { s: 11 * z, mono: true, w: 600, c: C.muted, a: "right" });
    // the current as a bar with the breaker's limit (after the trip it is empty and a red mark shows how far it went), or the ohmmeter
    const by = H * 0.87, bw = W * 0.5, x0 = W * 0.08, end = x0 + bw;
    if (i < 4) { box(g, x0, by, bw, 13 * z, 6, mix(C.panel, C.bg, 0.4), C.muted, 1.3); const v = cl(cur / 2.8, 0, 1); if (trip > 0.5) line(g, [[x0 + bw * 2.6 / 2.8, by - 3 * z], [x0 + bw * 2.6 / 2.8, by + 16 * z]], C.power, 2.4); if (v > 0.01) box(g, x0, by, bw * v, 13 * z, 6, hot); line(g, [[x0 + bw * 0.6, by - 4 * z], [x0 + bw * 0.6, by + 17 * z]], C.caution, 2.4); T("التيار", end, by + 6 * z, { at: "r", d: 9, c: big ? C.power : cur > 0.05 ? C.accent : C.muted }); T.keep([x0, by - 4 * z, bw, 21 * z]); if (i === 2 || i === 3) { T("حد القاطع", x0 + bw * 0.6, by - 4 * z, { at: "t", d: 3, c: C.caution }); if (trip > 0.98) T("انقطع التيار", x0 + bw * 0.28, by + 6 * z, { at: "c", c: C.muted }); } }
    else { const m = seg(u, 0.26, 0.4), my = H * 0.88, mm = W * 0.45, w1 = R(W * 0.34), w2 = R(X[2]); box(g, mm - 46 * z, my - 17 * z, 92 * z, 34 * z, 7, mix(C.panel, C.caution, 0.16), C.muted, 1.6); box(g, mm - 38 * z, my - 11 * z, 76 * z, 22 * z, 3, "#0B0F12"); if (m > 0.95) label(g, "≈ 0 Ω", mm, my, { s: 15 * z, mono: true, w: 700, c: C.power });
      const a = [lerp(mm + 30 * z, w1, m), lerp(H * 0.8, wy, m)], b = [lerp(mm - 30 * z, w2, m), lerp(H * 0.8, te - 24 * z, m)]; line(g, [[mm + 46 * z, my], [lerp(mm + 46 * z, w1, m), my], a], "#D9483B", 3.4 * z); line(g, [[mm - 46 * z, my], [lerp(mm - 46 * z, w2, m), my], b], C.struct, 3.4 * z); disc(g, a[0], a[1], 5 * z, "#D9483B", C.ink); disc(g, b[0], b[1], 5 * z, C.struct, C.ink); T.keep([mm - 48 * z, my - 18 * z, 96 * z, 36 * z]); if (m > 0.95) { pipe(g, [[w1, wy], [R(rib), wy], [R(rib), te - 24 * z], [w2, te - 24 * z]], C, C.sys, 1, k, { bare: true, w: 3 * z, gap: 15 * z, r: 2.6 * z }); } }
    const up = le - 8 * z; if (i === 0) T("ضلع", R(X[0]), te, { at: "b", d: 5, c: C.muted }); if (i === 0) T("يعود عبر الهيكل", R(X[2]), te, { at: "b", d: 5, c: C.accent }); if (i === 1 && hit > 0.9) T("قطع", R(cutx), up, { at: "t", d: 2, c: C.accent }); if (i === 2 && hit > 0.9) T("قصر في الموصل", R(xl), up - 6, { at: "t", d: 2, c: C.power }); if (i === 3 && hit > 0.9) T("تماس مع الضلع", R(rib), up, { at: "t", d: 2, c: C.power }); if (i === 4 && pull > 0.9) T("الموصل منزوع", R(xl), up - 6, { at: "t", d: 2, c: C.ink });
    if (i < 4) T("القاطع", R(bx), H * 0.17, { at: "t", d: 5, c: trip > 0.5 ? C.power : C.muted });
  },
};
