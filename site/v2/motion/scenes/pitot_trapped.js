// P024: the pitot tube cut open, the capsule of the airspeed indicator and the needle. The opening closed and the drain open: the pressure leaks away, the reading falls to zero.
// Both closed: the pressure stays in, and as the aircraft climbs the static pressure around the capsule falls, so the reading rises although the speed does not. Heat melts the ice.
import { cl, seg, lerp, alpha, mix, z1, tags, fit, side, sky, line, poly, disc, box, dial, pipe, wind, arrow, label, D2R } from "../draw.js";
const rnd = (i) => { const v = Math.sin(i * 12.9898 + 1.7) * 43758.5453; return v - Math.floor(v); };
const alt = (p) => seg(p, 0.46, 0.76) - 0.55 * seg(p, 0.9, 1), heat = (p) => seg(p, 0.81, 0.83), nose = (p) => seg(p, 0.36, 0.4) - seg(p, 0.84, 0.9) + seg(p, 0.2, 0.25) - seg(p, 0.36, 0.39), drain = (p) => seg(p, 0.41, 0.45) - seg(p, 0.84, 0.89);
const real = (p) => 0.6 - 0.32 * seg(p, 0.64, 0.76) + 0.32 * seg(p, 0.91, 0.99), ice = (p) => cl(seg(p, 0.2, 0.25) - seg(p, 0.35, 0.38) + seg(p, 0.4, 0.45) - seg(p, 0.84, 0.89), 0, 1);
// what is left of the pressure in the tube above the static pressure of the place
const diff = (p) => { const v = real(p) ** 2, leak = seg(p, 0.24, 0.31) - seg(p, 0.36, 0.4), trap = seg(p, 0.42, 0.45) - seg(p, 0.85, 0.9); return lerp(v * (1 - leak), 0.36 + 0.42 * alt(p), trap); };
export default {
  id: "pitot_trapped", kind: "diagram", dur: 22,
  labels: { "أنبوب بيتو": "Pitot tube", "فتحة التصريف": "Drain hole", "جليد": "Ice", "سخان": "Heater", "الضغط الساكن": "Static pressure", "السرعة المبينة": "Indicated airspeed", "الفعلية": "Actual", "ضغط محبوس": "Trapped pressure", "تسرب": "Leak", "كبسولة": "Capsule" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, z = z1(W, H), T = tags(g, W, H, C, env), R1 = wide ? [0, 0, W * 0.52, H * 0.6] : [0, 0, W, H * 0.44], R2 = wide ? [0, H * 0.6, W * 0.52, H * 0.4] : [0, H * 0.44, W * 0.29, H * 0.56], R3 = wide ? [W * 0.53, 0, W * 0.47, H * 0.45] : [W * 0.3, H * 0.44, W * 0.33, H * 0.56], R4 = wide ? [W * 0.53, H * 0.45, W * 0.47, H * 0.55] : [W * 0.63, H * 0.44, W * 0.37, H * 0.56];
    const ic = ice(p), dr = drain(p), d = Math.max(0, diff(p)), a = alt(p), ht = heat(p), ias = Math.sqrt(d), k = p * 620 * z, wall = mix(C.panel, C.struct, 0.6);
    // the tube in the airflow, its opening to the left, into the wind
    const F = fit(R1, 212, wide ? 120 : 92, 4), { s, P } = F, L = (q, c, w) => line(g, q.map((v) => P(...v)), c, w * s); wind(g, [R1[0], R1[1], R1[2], R1[3]], 0, k * 1.4 * (0.4 + real(p)), alpha(C.sys, 0.3), { n: 16, len: 18 * z });
    poly(g, [[124, 0], [168, 0], [158, 32], [134, 32]].map((q) => P(...q)), mix(C.panel, C.struct, 0.35), C.muted, 1.4); poly(g, [[26, 38], [40, 32], [178, 32], [186, 38], [186, 64], [178, 70], [40, 70], [26, 64]].map((q) => P(...q)), wall, C.muted, 1.5); g.fillStyle = C.bg; const i0 = P(24, 43); g.fillRect(i0[0], i0[1], 150 * s, 16 * s); g.fillStyle = C.bg; const dq = P(70, 58); g.fillRect(dq[0], dq[1], 7 * s, 13 * s);
    // heater wires in the wall
    for (let i = 0; i < 13; i++) for (const y of [37.5, 64.5]) if (!(y > 50 && i === 3)) { const q = P(44 + i * 10, y); if (ht > 0.1) disc(g, ...q, 4.6 * s, alpha(C.accent, 0.3 * ht)); disc(g, ...q, 2 * s, ht > 0.1 ? C.accent : mix(C.panel, C.ink, 0.45)); }
    // the pressure in the tube: more dots, more pressure
    const n = Math.round(14 + 62 * d); for (let i = 0; i < 80; i++) if (i < n) { const u = (rnd(i) + p * 3 * (i % 2 ? 1 : -1) + 9) % 1, q = P(30 + u * 140, 45 + rnd(i + 99) * 12); disc(g, ...q, 1.7 * s, C.sys); }
    if (ic < 0.5) for (const y of [47, 51, 55]) { const u = (p * 26 + y * 0.13) % 1; arrow(g, ...P(2 + u * 8, y), ...P(20 + u * 8, y), C.sys, 2 * s, 6 * s); }
    const leak = seg(p, 0.23, 0.26) - seg(p, 0.35, 0.38), drip = Math.max(leak, 0.0); if (drip > 0.05) for (let i = 0; i < 5; i++) { const u = (i / 5 + p * 22) % 1; disc(g, ...P(73.5 + (i % 3 - 1) * 5 * u, 66 + u * 20), 1.9 * s * drip, C.accent); }
    if (ic > 0.02) { const q = [[25, 36]]; for (let i = 0; i <= 8; i++) q.push([25 - ic * (9 + 6 * Math.abs(Math.sin(i * 2.1))), 35 + i * 4]); q.push([25, 68], [34, 60], [34, 42]); poly(g, q.map((v) => P(...v)), alpha(C.ink, 0.85 * ic), C.ctrl, 1.4); } if (dr > 0.02) poly(g, [[70, 60], [77, 60], [77, 70], [80, 71], [78, 71 + 7 * dr], [73, 71 + 10 * dr], [69, 71 + 6 * dr], [67, 71], [70, 70]].map((v) => P(...v)), alpha(C.ink, 0.85 * dr), C.ctrl, 1.4);
    // the case of the instrument: static pressure around, the tube's pressure inside the capsule
    const cw = R3[2] * (wide ? 0.62 : 0.84), chh = R3[3] * (wide ? 0.52 : 0.46), cx = R3[0] + R3[2] * (wide ? 0.55 : 0.5), cy = R3[1] + R3[3] * (wide ? 0.5 : 0.44), e = P(174, 51); const top = cy - chh / 2; line(g, wide ? [e, [cx, e[1]], [cx, cy]] : [e, [P(204, 51)[0], e[1]], [P(204, 51)[0], R3[1] + 6 * z], [cx, R3[1] + 6 * z], [cx, cy]], alpha(C.sys, 0.55), 6 * z);
    box(g, cx - cw / 2, top, cw, chh, 7, mix(C.bg, C.panel, 0.8), C.muted, 1.8); const ns = Math.round(34 - 22 * a); for (let i = 0; i < ns; i++) disc(g, cx - cw / 2 + 5 + rnd(i + 7) * (cw - 10), top + 5 + rnd(i + 50) * (chh - 10), 1.6 * z, alpha(C.ink, 0.55));
    const ew = cw * 0.34, eh = chh * (0.07 + 0.38 * Math.min(1, d / 0.78)); g.beginPath(); g.ellipse(cx, cy, ew, eh, 0, 0, Math.PI * 2); g.fillStyle = mix(C.bg, C.sys, 0.3); g.fill(); g.strokeStyle = C.sys; g.lineWidth = 2.6 * z; g.stroke(); for (let i = 0; i < Math.round(8 + 26 * d); i++) { const w = rnd(i + 200) * 6.283, q = Math.sqrt(rnd(i + 300)) * 0.8; disc(g, cx + Math.cos(w) * ew * q, cy + Math.sin(w) * eh * q, 1.6 * z, C.sys); }
    line(g, [[cx, top], [cx, cy - eh]], C.sys, 5 * z); line(g, [[cx - cw / 2, top + chh - 9 * z], [cx - cw / 2 - 12 * z, top + chh - 9 * z]], alpha(C.ink, 0.6), 5 * z);
    // where the aircraft is
    sky(g, ...R2, C, { top: 0.04, low: 0.3 }); for (let i = 0; i < R2[2] * R2[3] / 260; i++) disc(g, R2[0] + 3 + rnd(i) * (R2[2] - 6), R2[1] + R2[3] - 3 - (R2[3] - 6) * rnd(i + 400) ** 1.9, 1.3 * z, alpha(C.ink, 0.5)); const len = Math.min(R2[2] * 0.86, R2[3] * 0.62); side(g, R2[0] + R2[2] * 0.42, R2[1] + R2[3] * lerp(0.8, 0.3, a), len, 1 + 5 * (seg(p, 0.46, 0.5) - seg(p, 0.9, 0.95)) + 9 * (seg(p, 0.64, 0.74) - seg(p, 0.88, 0.94)), C, { prop: true });
    // the reading, and the speed it should show
    const r = Math.min(R4[2] * 0.42, R4[3] * 0.34), x = R4[0] + R4[2] * 0.5, y = R4[1] + R4[3] * 0.44, off = Math.abs(ias - real(p)) > 0.05; if (off) { const q = lerp(135, 405, real(p)) * D2R; dial(g, x, y, r, null, C, {}); line(g, [[x, y], [x + Math.cos(q) * r * 0.74, y + Math.sin(q) * r * 0.74]], C.ink, 2.2 * z, { dash: [4, 4] }); const w = lerp(135, 405, cl(ias, 0, 1)) * D2R; line(g, [[x, y], [x + Math.cos(w) * r * 0.78, y + Math.sin(w) * r * 0.78]], C.power, 3.2 * z); disc(g, x, y, 4 * z, C.ink); } else dial(g, x, y, r, cl(ias, 0, 1), C, { c: C.hyd });
    T.keep([x - r, y - r, 2 * r, 2 * r]); T.keep([cx - cw / 2, top, cw, chh]); T("السرعة المبينة", x, y + r, { at: "b", d: 3, c: off ? C.power : C.ink }); if (off) { T("الفعلية", x, y - r, { at: "t", d: 2 }); }
    T("الضغط الساكن", cx, top + chh, { at: "b", d: 4, c: C.muted }); if (p < 0.19) { T("أنبوب بيتو", ...P(72, 32), { at: "t", d: 3, c: C.sys }); T("كبسولة", cx - 14 * z, top, { at: "t", d: 2, c: C.sys }); } if (p < 0.4) T("فتحة التصريف", ...P(78, 72), { at: "r", d: 14 * s, c: leak > 0.5 ? C.accent : C.muted }); if (ic > 0.5) T("جليد", ...P(18, 68), { at: "b", d: 3 }); if (p > 0.47 && p < 0.81) T("ضغط محبوس", ...P(110, 71), { at: "b", d: 3, c: C.sys }); if (ht > 0.5) T("سخان", ...P(110, 71), { at: "b", d: 3, c: C.accent });
  },
};
