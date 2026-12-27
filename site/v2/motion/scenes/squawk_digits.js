// P163: from code 2700 to 7200 on a table of codes (row = first digit, column = second): first digit first passes through 7700 and the controller's alarm; second digit first passes through 2200 (AIM 4-1-20e).
import { seg, segLin, alpha, mix, lerp, z1, tags, label, line, disc, box, fade, tick, cross, arrow, screen, D2R } from "../draw.js";
// the two digits along the run: down column 7 (wrong), then again by way of 2200 (right), and back
const D = (p) => (p < 0.56 ? [2 + 5 * seg(p, 0.23, 0.36), 7 - 5 * seg(p, 0.44, 0.51)] : [2 + 5 * seg(p, 0.71, 0.79) - 5 * seg(p, 0.85, 0.9), 7 - 5 * seg(p, 0.6, 0.67) + 5 * seg(p, 0.91, 0.96)]);
export default {
  id: "squawk_digits", kind: "cockpit", dur: 22,
  labels: { "الأول": "First", "الثاني": "Second", "المطلوب": "Wanted", "إنذار": "Alarm", "شاشة المراقب": "Controller's screen", "رمزك": "Your code" },
  facts: ["xpdr.emergency_code"],
  draw(g, W, H, p, C, env) {
    const wide = W / H > 1.35, z = z1(W, H), T = tags(g, W, H, C, env), GW = wide ? Math.min(W * 0.56, H * 1.05) : W * 0.66, GH = wide ? H : H * 0.7;
    const R = wide ? [GW, 0, W - GW, H * 0.6] : [GW, 0, W - GW, GH], K = wide ? [GW, H * 0.6, W - GW, H * 0.4] : [0, GH, W, H - GH], [a, b] = D(p), al = p < 0.56 ? seg(p, 0.355, 0.37) * (1 - seg(p, 0.455, 0.475)) : 0;
    // the table: rows the first digit, columns the second
    const c = Math.min((GW - 40 * z) / 8, (GH - 40 * z) / 8), x0 = (GW - 8 * c) / 2 + 9 * z, y0 = (GH - 8 * c) / 2 + 9 * z, X = (j) => x0 + (j + 0.5) * c, Y = (i) => y0 + (i + 0.5) * c;
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const red = i === 7 && j > 4, on = red ? seg(p, 0.11, 0.17) : 0; box(g, x0 + j * c + 1.2, y0 + i * c + 1.2, c - 2.4, c - 2.4, 3, red ? mix(C.panel, C.power, 0.12 + 0.4 * on) : i === Math.round(a) || j === Math.round(b) ? mix(C.panel, C.struct, 0.3) : C.panel, red && on > 0.4 ? C.power : C.line, red ? 1.5 : 1); }
    for (let i = 0; i < 8; i++) { const s = Math.max(12, Math.min(16, c * 0.5)); label(g, String(i), x0 - 11 * z, Y(i), { s, w: Math.round(a) === i ? 800 : 500, mono: true, c: Math.round(a) === i ? C.accent : C.muted }); label(g, String(i), X(i), y0 - 11 * z, { s, w: Math.round(b) === i ? 800 : 500, mono: true, c: Math.round(b) === i ? C.sys : C.muted }); }
    // the code that is asked for, and the road travelled
    const want = p > 0.12 ? seg(p, 0.12, 0.17) : 0; if (want) box(g, x0 + 2 * c + 1, y0 + 7 * c + 1, c - 2, c - 2, 3, alpha(C.hyd, 0.22 * want), alpha(C.hyd, want), 2.4);
    const w0 = Math.max(3, c * 0.13), bad = alpha(C.power, p < 0.56 ? 0.95 : 0.35), P1 = [X(7), Y(2)], P2 = [X(7), Y(7)], P3 = [X(2), Y(7)], P4 = [X(2), Y(2)];
    if (p > 0.23) { const u = seg(p, 0.23, 0.36), v = seg(p, 0.44, 0.51); line(g, [P1, [P1[0], lerp(P1[1], P2[1], u)]], bad, w0, { dash: [c * 0.2, c * 0.2] }); if (v) line(g, [P2, [lerp(P2[0], P3[0], v), P2[1]]], bad, w0, { dash: [c * 0.2, c * 0.2] }); }
    if (p > 0.6) { const u = seg(p, 0.6, 0.67), v = seg(p, 0.71, 0.79); line(g, [P1, [lerp(P1[0], P4[0], u), P1[1]]], C.hyd, w0); if (v) line(g, [P4, [P4[0], lerp(P4[1], P3[1], v)]], C.hyd, w0); }
    if (p > 0.85) { const m = (P, Q) => { const t = [0.42, 0.62]; arrow(g, ...t.map((k) => [lerp(P[0], Q[0], k), lerp(P[1], Q[1], k)]).flat(), C.hyd, w0, c * 0.42); }; m(P3, P4); if (p > 0.91) m(P4, P1); }
    if (p > 0.38) cross(g, X(7) + c * 0.32, Y(7) - c * 0.32, Math.max(6, c * 0.2), C); if (p > 0.67) tick(g, X(2) - c * 0.32, Y(2) - c * 0.32, Math.max(6, c * 0.2), C);
    disc(g, X(b), Y(a), c * 0.3, al ? C.power : C.accent, C.ink, 2);
    if (want && p < 0.22) T("المطلوب", X(2), Y(7) - c * 0.5, { at: "t", d: 3, c: C.hyd }); if (p < 0.105) T("رمزك", X(7), Y(2) + c * 0.5, { at: "b", d: 3, c: C.accent });
    // the four places of the set
    const n = [Math.round(a), Math.round(b), 0, 0], u = Math.min(K[2] / 5.4, (K[3] - 9 * z - 32) / 1.2), sx = K[0] + K[2] / 2 - 2 * u, sy = K[1] + 9 * z, mv = [Math.abs(D(p + 0.004)[0] - D(p - 0.004)[0]) > 0.01, Math.abs(D(p + 0.004)[1] - D(p - 0.004)[1]) > 0.01];
    screen(g, sx - 4, sy, 4 * u + 8, u * 1.18, C); n.forEach((d, i) => { const q = i === 0 ? C.accent : i === 1 ? C.sys : "#9fb0b8"; if (mv[i]) box(g, sx + i * u + 3, sy + 3, u - 6, u * 1.18 - 6, 5, alpha(q, 0.25), q, 1.6); label(g, String(d), sx + (i + 0.5) * u, sy + u * 0.6, { s: u * 0.82, w: 700, mono: true, c: q }); });
    ["الأول", "الثاني"].forEach((t, i) => label(g, env.t(t), sx + (i + 0.5) * u, sy + u * 1.18 + 17, { s: Math.max(12, T.fs - 1), w: 600, c: i ? C.sys : C.accent }));
    // the controller's screen: this aircraft and its code; the alarm
    const r = Math.min(R[2] * 0.42, (R[3] - 60) / 2.3), rx = R[0] + R[2] / 2 - (wide ? 0 : 3), ry = R[1] + R[3] * 0.5, sw = p * 1300 * D2R;
    if (al) for (const k of [0, 0.5]) { const q = (p * 26 + k) % 1; g.beginPath(); g.arc(rx, ry, r * (1.02 + 0.13 * q), 0, 7); g.strokeStyle = alpha(C.power, al * (1 - q)); g.lineWidth = 3; g.stroke(); }
    disc(g, rx, ry, r, "#04130f", al ? C.power : C.muted, 3); for (const k of [0.33, 0.66]) disc(g, rx, ry, r * k, null, alpha(C.hyd, 0.35), 1); for (let i = 0; i < 14; i++) line(g, [[rx, ry], [rx + Math.cos(sw - i * 0.045) * r * 0.97, ry + Math.sin(sw - i * 0.045) * r * 0.97]], alpha(C.hyd, 0.42 * (1 - i / 14)), 2);
    const bx = rx - r * 0.3 + r * 0.55 * segLin(p, 0, 1), by = ry + r * 0.36 - r * 0.2 * segLin(p, 0, 1), q = al ? C.power : "#7CF2B0"; box(g, bx - 4 * z, by - 4 * z, 8 * z, 8 * z, 1, q); line(g, [[bx, by], [rx, ry - r * 0.2]], alpha(q, 0.7), 1.2);
    label(g, n[0] === 7 && n[1] === 7 ? env.fact("xpdr.emergency_code") : n.join(""), rx, ry - r * 0.36, { s: Math.max(13, r * 0.32), w: 700, mono: true, c: q, bg: "rgba(0,0,0,.7)" });
    T.keep([rx - r, ry - r, 2 * r, 2 * r]); fade(g, al, () => label(g, env.t("إنذار"), rx, ry - r * 1.1 - 13, { s: Math.max(13, Math.min(17, 16 * z)), w: 700, c: C.power })); T("شاشة المراقب", rx, ry + r * 1.1, { at: "b", d: 2, c: C.muted, mw: R[2] - 6 });
  },
};
