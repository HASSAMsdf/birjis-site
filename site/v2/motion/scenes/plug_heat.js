// E084: the heat range of a spark plug. The heat of the insulator's tip can only leave where the insulator sits in the shell: a long way in a hot plug, a short one in a cold plug.
import { cl, seg, lerp, alpha, mix, split, fit, z1, tags, line, poly, disc, box, path, bolt, bar, label } from "../draw.js";
export default {
  id: "plug_heat", kind: "diagram", dur: 20,
  labels: { "شمعة ساخنة": "Hot plug", "شمعة باردة": "Cold plug", "طريق طويل": "Long path", "طريق قصير": "Short path", "طرف العازل": "Insulator tip", "رأس الأسطوانة": "Cylinder head", "ترسبات": "Deposits", "نظيف": "Clean", "اشتعال مسبق": "Preignition", "حرارة المحرك": "Engine heat", "محرك بارد التشغيل": "Engine running cool", "محرك حار": "Engine running hot", "طرف أبرد": "Cooler tip" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const T = tags(g, W, H, C, env), z = z1(W, H), foot = 30 * z, hot = seg(p, 0.68, 0.78), cool = seg(p, 0.44, 0.52) * (1 - seg(p, 0.66, 0.72)), k = p * 620, bx = [0, W / 2].map((x) => [x, 16 * z, W / 2, H - foot - 16 * z]);
    line(g, [[W / 2, 10], [W / 2, H - foot - 6]], C.line, 1);
    for (const i of [0, 1]) {
      const F = fit(bx[i], 170, 262, 4), s = F.s, P = F.P, X = 85, seat = i ? 168 : 112, tip = 204, L = (q, c, w) => line(g, q.map((v) => P(...v)), c, w * s), me = (v) => P(...v), head = mix(C.panel, C.struct, 0.42), shell = mix(C.panel, C.struct, 0.85), cer = mix(C.panel, C.ink, 0.72);
      // how warm the tip is: it keeps what it cannot get rid of
      const warm = seg(p, 0.02, 0.16) * (i ? lerp(1, 0.32, seg(p, 0.22, 0.36)) : 1) * (1 - 0.35 * cool) * (1 + (i ? 0.2 : 0.35) * hot), t = cl(warm, 0, 1);
      // the head in section, its fins, the chamber below
      for (const e of [-1, 1]) { poly(g, [[X + e * 27, 118], [X + e * 80, 118], [X + e * 80, 200], [X + e * 27, 200]].map(me), head, C.muted, 1.2); for (let f = 0; f < 3; f++) box(g, ...P(e < 0 ? 5 : X + 44, 88 + f * 10), 36 * s, 4 * s, 1, head); box(g, ...P(X + e * 56 - 5, 88), 10 * s, 31 * s, 0, head); }
      const gl = g.createRadialGradient(...P(X, 226), 2, ...P(X, 226), 70 * s); gl.addColorStop(0, alpha(C.accent, 0.3 + 0.35 * hot)); gl.addColorStop(1, alpha(C.accent, 0)); g.fillStyle = gl; const c0 = P(8, 200); g.fillRect(c0[0], c0[1], 154 * s, 58 * s);
      // the shell with its thread, the seat inside it, the ground electrode
      for (const e of [-1, 1]) { poly(g, [[X + e * 12, 62], [X + e * 30, 62], [X + e * 30, 116], [X + e * 26, 118], [X + e * 26, 202], [X + e * 17, 202], [X + e * 17, seat + 6], [X + e * 12, seat - 2]].map(me), shell, C.ink, 1.1); for (let q = 0; q < 9; q++) L([[X + e * 26, 126 + q * 8], [X + e * 29.5, 130 + q * 8]], C.muted, 1.4); }
      poly(g, [[X - 16, 22], [X + 16, 22], [X + 16, 62], [X - 16, 62]].map(me), null, C.muted, 1.4);
      // the insulator: held in the shell down to the seat, free below it
      const ins = [[X - 9, 16], [X + 9, 16], [X + 11.5, seat - 2], [X + 9, seat + 7], [X + 6.5, tip], [X - 6.5, tip], [X - 9, seat + 7], [X - 11.5, seat - 2]].map(me); const lg = g.createLinearGradient(0, P(0, tip)[1], 0, P(0, seat - 26)[1]), glow = hot && !i ? mix(C.accent, C.power, 0.55 * hot) : C.accent; lg.addColorStop(0, mix(cer, glow, t)); lg.addColorStop(1, mix(cer, glow, t * 0.08)); poly(g, ins, lg, C.ink, 1.1); L([[X, 10], [X, tip + 5]], mix(C.struct, C.ink, 0.4), 3.4); L([[X + 21, 202], [X + 21, 219], [X - 3, 219]], C.ink, 4.4);
      // the way of the heat: up the insulator, across the seat, into the shell and the head
      const way = mix(C.accent, C.ink, 0.45), on = seg(p, 0.2, 0.36) * (1 - 0.6 * cool); if (on > 0.03) for (const e of [-1, 1]) { const q = path([[X + e * 3.5, tip - 2], [X + e * 6, seat + 4], [X + e * 21, seat - 3], [X + e * 24, Math.max(126, seat - 6)], [X + e * 60, Math.max(130, seat - 4)]].map(me)), nn = Math.round(q.len / (17 * s)); line(g, q.part(0, seg(p, 0.2, i ? 0.27 : 0.36)), alpha(way, 0.6 * on), 2.8 * s); for (let a = 0; a < nn; a++) { const u = (a / nn + k * s * (i ? 1.25 : 0.6) / q.len) % 1; if (u > seg(p, 0.2, i ? 0.27 : 0.36)) continue; const m = q.at(u); disc(g, m.x, m.y, 2.9 * s, alpha(way, on)); } }
      // the soot that a cool tip cannot burn off
      const soot = (i ? seg(p, 0.48, 0.62) * (1 - seg(p, 0.72, 0.84)) : 0.35 * seg(p, 0.46, 0.52) * (1 - seg(p, 0.55, 0.63))) , N = 34; for (let a = 0; a < N; a++) if (a / N < soot) { const y = lerp(seat + 12, tip + 1, ((a * 13) % N) / N), e = a % 2 ? 1 : -1; disc(g, ...P(X + e * (7.6 + (a % 3) * 0.9), y), (1.7 + (a % 3) * 0.6) * s, mix(C.bg, C.ink, 0.2 + (a % 3) * 0.12)); }
      // the spark at its own moment; in a hot engine the glowing tip lights the mixture before it
      const sp = Math.max(1 - Math.abs(p - 0.08) / 0.05, 0); if (sp > 0) bolt(g, ...P(X, tip + 4), 13 * s, alpha(C.accent, sp)); if (hot > 0.4 && !i) { const f = seg(p, 0.76, 0.86); for (let a = 0; a < 9; a++) { const u = (0.12 + a * 0.095) * Math.PI, r0 = 9 * s, r1 = (14 + 22 * f + 4 * Math.sin(a * 2.3 + p * 60)) * s, o = P(X, tip); line(g, [[o[0] + Math.cos(u) * r0, o[1] + Math.sin(u) * r0], [o[0] + Math.cos(u) * r1, o[1] + Math.sin(u) * r1]], mix(C.accent, C.power, a % 2 ? 0.6 : 0.2), 3 * s); } }
      T.keep([...P(X - 31, 14), 62 * s, 204 * s]); label(g, env.t(i ? "شمعة باردة" : "شمعة ساخنة"), bx[i][0] + bx[i][2] / 2, 12 * z, { s: T.fs + 1, w: 700, c: i ? C.ctrl : C.accent }); const under = P(X, 250), o = { at: "c", mw: bx[i][2] - 14 };
      if (p < 0.2) { if (i) { const q = P(X, tip); line(g, [q, [under[0], under[1] - 8 * z]], C.accent, 1.4); T("طرف العازل", ...under, { ...o, c: C.accent }); label(g, env.t("رأس الأسطوانة"), W / 2, P(0, 160)[1], { s: T.fs, w: 600, c: C.ink, bg: alpha(C.bg, 0.82) }); } }
      else if (p < 0.44) T(i ? "طريق قصير" : "طريق طويل", ...under, { ...o, c: C.accent }); else if (p < 0.68) T(i ? "ترسبات" : "نظيف", ...under, { ...o, c: i ? C.ink : C.hyd }); else if (hot > 0.8) T(i ? "طرف أبرد" : "اشتعال مسبق", ...under, { ...o, c: i ? C.hyd : C.power });
    }
    // the engine: cool or hot
    const e = lerp(lerp(0.5, 0.18, cool), 0.93, hot), y = H - foot + 2 * z; bar(g, W * 0.04, y, W * 0.55, 12 * z, e, C, { c: hot > 0.5 ? C.power : cool > 0.5 ? C.ctrl : C.accent }); const nm = cool > 0.5 ? "محرك بارد التشغيل" : hot > 0.5 ? "محرك حار" : "حرارة المحرك"; label(g, env.t(nm), W * 0.79, y + 6 * z, { s: T.fs, w: 700, c: C.ink, mw: W * 0.36 });
  },
};
