// E085: two engines. The magneto above makes its own electricity from the engine's turning; the electronic ignition below knows where the crank is and picks the moment, but it needs power:
// the airplane's system goes dark, the magneto fires on, the circuit stops until its backup source feeds it.
import { cl, seg, alpha, mix, z1, tags, line, poly, disc, box, bolt, cog, pipe, lamp, cell, doc, cross, D2R, PI2, label } from "../draw.js";
export default {
  id: "ignition_power", kind: "diagram", dur: 20,
  labels: { "مغناطيس": "Magneto", "إلكتروني": "Electronic", "كهرباء الطائرة": "Airplane electrics", "حساس المرفق": "Crank sensor", "الدائرة": "Circuit", "ملف الإشعال": "Ignition coil", "شمعة": "Plug", "مصدر احتياطي": "Backup source", "بلا طاقة": "No power", "عمود المرفق": "Crankshaft" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const T = tags(g, W, H, C, env), z = z1(W, H), h = H / 100, x = (u) => W * u, turns = p * 9, a = turns * PI2, bus = 1 - seg(p, 0.44, 0.48), back = seg(p, 0.78, 0.84), live = Math.max(bus, back), r = Math.min(13 * h, W * 0.105), Y1 = 21 * h, YB = 50 * h, Y2 = 80 * h, k = p * 800, wire = { w: 3.4 * z, gap: 18 * z, r: 2 * z };
    // each engine fires twice a turn, one after the other: a flash that lasts a part of the turn
    const f = 1 - (turns * 2 % 1), sp = cl(f * 1.6, 0.25, 1); box(g, 4, 2, W - 8, 37 * h, 8, alpha(C.panel, 0.55)); box(g, 4, 61 * h, W - 8, 38.4 * h, 8, alpha(C.panel, 0.55));
    const plug = (y, on) => { const X = x(0.9); box(g, X - 9 * z, y - 15 * z, 18 * z, 14 * z, 2, mix(C.panel, C.ink, 0.6)); box(g, X - 6 * z, y - 1 * z, 12 * z, 12 * z, 1, C.struct, C.ink, 1); line(g, [[X, y + 11 * z], [X, y + 15 * z]], C.ink, 2.4 * z); line(g, [[X + 6 * z, y + 11 * z], [X + 6 * z, y + 22 * z], [X - 2 * z, y + 22 * z]], C.ink, 2.2 * z); if (on) { disc(g, X, y + 19 * z, 17 * z * sp, alpha(C.accent, 0.35)); bolt(g, X - 1 * z, y + 12 * z, 19 * z, C.accent); } };
    // the magneto: driven by the crank, a magnet between two shoes
    const cx = x(0.13), mx = x(0.47); line(g, [[cx, Y1], [mx, Y1]], C.struct, 7 * z); for (let i = 0; i < 5; i++) { const u = (i / 5 + turns * 0.4) % 1; line(g, [[cx + r + (mx - cx - 2 * r) * u, Y1 - 3 * z], [cx + r + (mx - cx - 2 * r) * u + 4 * z, Y1 + 3 * z]], C.ink, 1.4); } cog(g, cx, Y1, r, a, 12, C);
    for (const e of [-1, 1]) box(g, mx + e * r * 1.3 - r * 0.32, Y1 - r * 0.9, r * 0.64, r * 1.8, 3, mix(C.panel, C.struct, 0.7), C.muted, 1.2); for (const e of [0, 1]) { g.beginPath(); g.moveTo(mx, Y1); g.arc(mx, Y1, r * 0.86, a + e * Math.PI - 1.1, a + e * Math.PI + 1.1); g.closePath(); g.fillStyle = e ? C.ctrl : C.struct; g.fill(); } disc(g, mx, Y1, 3 * z, C.ink); pipe(g, [[mx + r * 1.65, Y1], [x(0.9) - 9 * z, Y1], [x(0.9), Y1 - 8 * z]], C, C.accent, 1, k, wire); plug(Y1, true);
    // the airplane's own electrics: battery and lights
    const bw = Math.min(16 * h, 60 * z), lit = bus; line(g, [[x(0.13), YB], [x(0.9), YB]], C.line, 7 * z); if (lit > 0.02) line(g, [[x(0.13), YB], [x(0.9), YB]], alpha(C.hyd, lit), 7 * z); cell(g, x(0.13) - bw / 2, YB - 6.5 * h, bw, 13 * h, 0.85 * lit + 0.02, C); for (const u of [0.74, 0.82, 0.9]) lamp(g, x(u), YB - 5.4 * h, 5.5 * z, C.hyd, lit, C); if (bus < 0.5) cross(g, x(0.34), YB, 10 * z, C);
    // the electronic ignition: toothed wheel, sensor, circuit, coil
    const ex = x(0.44), bs = r * 1.05, co = x(0.67), pw = live > 0.5; cog(g, cx, Y2, r, a, 12, C); box(g, cx + r + 4 * z, Y2 - 5 * z, 13 * z, 10 * z, 2, pw ? C.sys : C.muted); pipe(g, [[cx + r + 17 * z, Y2], [ex - bs, Y2]], C, C.sys, pw ? 1 : 0, k, wire); pipe(g, [[ex + bs, Y2], [co - bs * 0.7, Y2]], C, C.sys, pw ? 1 : 0, k, wire); pipe(g, [[co + bs * 0.7, Y2], [x(0.9) - 9 * z, Y2], [x(0.9), Y2 - 8 * z]], C, C.accent, pw ? 1 : 0, k, wire);
    pipe(g, [[ex, YB + 3 * z], [ex, Y2 - bs]], C, C.hyd, bus > 0.5 ? 1 : 0, k, wire); box(g, ex - bs, Y2 - bs, 2 * bs, 2 * bs, 4, mix(C.panel, pw ? C.sys : C.struct, 0.3), pw ? C.sys : C.muted, 2); for (const i of [-1, 0, 1]) for (const e of [-1, 1]) line(g, [[ex + i * bs * 0.5, Y2 + e * bs], [ex + i * bs * 0.5, Y2 + e * (bs + 4 * z)]], C.muted, 2); box(g, ex - bs * 0.5, Y2 - bs * 0.5, bs, bs, 2, pw ? alpha(C.sys, 0.4 + 0.5 * f) : C.bg, C.muted, 1.2);
    for (let i = 0; i < 6; i++) line(g, [[co - bs * 0.62 + i * bs * 0.25, Y2 - bs * 0.62], [co - bs * 0.7 + i * bs * 0.25, Y2 + bs * 0.62]], pw ? C.accent : C.muted, 3 * z); plug(Y2, pw);
    // the backup source of its own
    if (p > 0.6) { const q = [x(0.6), 66 * h]; line(g, [[q[0], q[1]], [ex + bs * 0.5, q[1]], [ex + bs * 0.5, Y2 - bs]], C.line, 3.4 * z, { dash: back > 0.05 ? null : [4, 5] }); if (back > 0.05) pipe(g, [[q[0], q[1]], [ex + bs * 0.5, q[1]], [ex + bs * 0.5, Y2 - bs]], C, C.accent, back, k, wire); box(g, q[0] - 1, q[1] - 7 * z, 30 * z, 14 * z, 3, mix(C.panel, C.accent, 0.2 + 0.5 * back), C.accent, 1.6); label(g, "+", q[0] + 14 * z, q[1], { s: 13 * z, w: 700, c: C.ink }); T.keep([q[0], q[1] - 8 * z, 32 * z, 16 * z]); }
    for (const [t, y] of [["مغناطيس", 5.4 * h], ["إلكتروني", 64.6 * h]]) T(t, x(0.27), y, { at: "c", w: 700, bg: null }); T.keep([cx - r, Y2 - r, 2 * r, 2 * r]);
    T("كهرباء الطائرة", x(0.56), YB - 5.4 * h, { at: "c", c: bus > 0.5 ? C.hyd : C.power });
    if (p < 0.24) { T("عمود المرفق", cx, Y1 + r, { at: "b", d: 2, c: C.muted }); }
    else if (p < 0.44) { T("حساس المرفق", cx + x(0.04), H - T.fs * 0.8, { at: "c", c: C.sys, mw: x(0.26) }); T("الدائرة", ex, H - T.fs * 0.8, { at: "c", c: C.sys }); T("ملف الإشعال", co + x(0.02), H - T.fs * 0.8, { at: "c", c: C.accent, mw: x(0.27) }); }
    else { if (!pw) T("بلا طاقة", ex, H - T.fs * 0.8, { at: "c", c: C.power }); if (p > 0.62) T("مصدر احتياطي", x(0.6) + 30 * z, 66 * h, { at: "r", d: 5, c: C.accent, mw: x(0.4) - 46 * z }); }
  },
};
