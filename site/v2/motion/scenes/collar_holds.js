// E254: how a self-locking nut holds, and where it cannot. A nut half cut open: threads below, a collar without a thread above, narrower than the bolt. The nut runs down by finger; the bolt forces its way into the collar,
// presses its thread into it and pushes it up, so the two threads bear on the side that carries the load and vibration does not turn it. Heat chars the collar: no friction, a finger turns the nut. On a joint that turns, a pin
// goes through a castle nut and the bolt instead. FAA-H-8083-30B, ch. 7, p. 7-42 to 7-46, Fig. 7-28; AC 43.13-1B, par. 7-64 and 8-9. The play between the threads is drawn far larger than it is.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, box, line, poly, arrow, tick, cross, bar, wrench, hand, fit } from "../draw.js";
const { sin, cos, PI, abs, max, min } = Math, PT = 9, R = 24, RR = 19, RC = 21.2, H1 = 38, H2 = 15, NW = 47, SEAT = 126;
export default {
  id: "collar_holds", kind: "model", dur: 28,
  labels: { "طوق بلا سن": "Collar, no thread", "سن الصامولة": "Nut thread", "البرغي": "Bolt", "يُدفع إلى أعلى": "Pushed up", "الجهة التي تحمل": "The side that carries", "الطوق تفحم": "Charred collar", "المسمار الفاصل": "Cotter pin", "صامولة تاجية": "Castle nut", "المفصل يدور": "The joint turns", "مقاومة الدوران": "Resistance to turning", "المسمار يسد الطريق": "The pin blocks the way" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), F = fit([0, 0, W, H - 34 * z], 150, 150, 2), { s, X, Y } = F, met = mix(C.panel, C.struct, 0.75), nutC = mix(C.panel, C.struct, 0.45), cx = 75;
    const cas = p > 0.825, char = seg(p, 0.655, 0.7), swing = 0.2 + 0.85 * sin(segLin(p, 0.89, 0.975) * PI * 4);
    // the nut's way down: by finger to the collar, by wrench to the seat; then spun up again when the collar is burnt; a castle nut comes down at the end
    const up = cas ? lerp(-90, 0, seg(p, 0.825, 0.865)) : -21 * (1 - seg(p, 0.16, 0.27)) - 34 * (1 - seg(p, 0.33, 0.47)) - 36 * seg(p, 0.715, 0.79) - 90 * seg(p, 0.803, 0.825), yb = SEAT + up, yt = yb - H1, yc = yt - H2, tipY = 54;
    const shake = p > 0.55 && p < 0.625 ? sin(p * 900) * 1.3 : 0, a = -up / PT * 2 * PI, grip = cas ? 0 : cl((yt - tipY) / H2, 0, 1) * (1 - char);
    g.save(); g.translate(0, shake * s * 0.6);
    // teeth: 0 at the root, 1 at the crest, fixed on the bolt
    const tooth = (y) => { const u = (((y % PT) / PT) + 1) % 1; return 1 - abs(2 * u - 1); }, br = (y) => lerp(RR, R, tooth(y)) - max(0, tipY + 6 - y) * 0.7, P = (r, y) => [X(cx + r), Y(y)];
    // what it holds: a plate, or the end of a lever that swings about the bolt
    if (!cas) box(g, X(4), Y(SEAT + 3), 142 * s, 12 * s, 0, mix(C.panel, C.ctrl, 0.42), C.ink, 1.4); else { const E = (t, r = 68) => P(r * cos(t), SEAT + 8 + 13 * sin(t)), q = [], e = E(swing), k = 5.5 + 1.6 * sin(swing); for (let t = -0.75; t <= 1.16; t += 0.1) q.push(E(t, 71)); line(g, q, C.accent, 2.4 * z); arrow(g, ...q[2], ...q[0], C.accent, 2.4 * z, 9 * z); arrow(g, ...q[q.length - 3], ...q[q.length - 1], C.accent, 2.4 * z, 9 * z);
      poly(g, [P(6, SEAT + 3.5), [e[0], e[1] - k * s], [e[0], e[1] + k * s], P(6, SEAT + 14)], mix(C.panel, C.ctrl, 0.6), C.ink, 1.4); box(g, X(cx - 36), Y(SEAT + 3), 72 * s, 12 * s, 4, mix(C.panel, C.ctrl, 0.5), C.ink, 1.4); }
    box(g, X(cx - NW - 3), Y(SEAT), (2 * NW + 6) * s, 3.4 * s, 0, met, C.ink, 1.2); box(g, X(cx - 38), Y(SEAT + 15), 76 * s, 9 * s, 2, met, C.ink, 1.3);
    // the bolt: its thread all the way up, its end chamfered
    const L = [], ys = []; for (let y = tipY; y <= SEAT + 0.01; y += PT / 2) ys.push(y); for (const y of ys) L.push(P(-br(y), y)); poly(g, [...L, ...ys.slice().reverse().map((y) => P(lerp(RR, R, 1 - tooth(y)) - max(0, tipY + 6 - y) * 0.7, y))], met, C.ink, 1.4);
    for (let y = Math.ceil(tipY / PT) * PT + PT; y < SEAT - 2; y += PT) line(g, [P(-RR, y), P(RR, y - PT / 2)], alpha(C.bg, 0.5), 1.6); // a right-hand thread: it rises to the right
    // the nut, left half cut open: play between the threads until the collar pushes it up
    const play = 2 * (1 - grip), edge = (y) => -lerp(RR, R, tooth(y - play)) - 0.8, cut = [P(edge(yb), yb)]; for (let k = Math.floor((yb - play) / PT * 2 - 0.01); k * PT / 2 + play > yt; k--) cut.push(P(edge(k * PT / 2 + play), k * PT / 2 + play)); cut.push(P(edge(yt), yt)); poly(g, [P(-NW, yb), ...cut, P(-NW, yt)], nutC, C.ink, 1.5);
    if (!cas) { const col = []; for (let y = yt; y >= yc - 0.01; y -= PT / 6) { const b = y > tipY ? br(y) : 0; col.push(P(-(char > 0.02 ? lerp(max(RC, b), R + 2.6, char) : max(RC, b)), y)); } poly(g, [P(-NW + 5, yt), ...col, P(-NW + 5, yc)], mix(C.accent, "#1a1210", char * 0.85), C.ink, 1.3); poly(g, [P(-NW, yt), P(-NW, yc - 1), P(-NW + 6, yc - 5), P(-RC - 4, yc - 5), P(-RC - 4, yc), P(-NW + 5, yc), P(-NW + 5, yt)], nutC, C.ink, 1.4); }
    // the right half from outside: its edges move as it turns
    const h0 = cas ? yt : yc - 1; box(g, X(cx), Y(h0), NW * s, (yb - h0) * s, 0, met, C.ink, 1.5); if (!cas) poly(g, [P(0, h0), P(NW, h0), P(NW - 6, h0 - 4), P(0, h0 - 4)], met, C.ink, 1.4); for (let i = 0; i < 6; i++) { const q = (cas ? 0 : a) + i * PI / 3 + 0.35, x = NW * sin(q); if (cos(q) > 0 && x > 1.5 && x < NW - 1) line(g, [P(x, h0), P(x, yb)], C.ink, 1.5); }
    if (cas) { const i = seg(p, 0.865, 0.89), d = lerp(-100, 0, i), y = yt - 7, pin = (x0, x1, c) => line(g, [P(d + x0, y), P(d + x1, y)], c, 5 * s); box(g, X(cx - 44), Y(yt - 14), 13 * s, 14 * s, 1, nutC, C.muted, 1.2); if (p > 0.862) { pin(-49, 0, C.accent); line(g, [P(d - 55, y - 3), P(d - 49, y)], C.accent, 5 * s); pin(0, 50, C.accent); }
      for (const [x0, x1] of [[0, 15], [31, 45]]) box(g, X(cx + x0), Y(yt - 14), (x1 - x0) * s, 14 * s, 1, met, C.ink, 1.4); if (i > 0.98) { pin(0, 45, alpha(C.accent, 0.4)); line(g, [P(49, y), P(52, y + 10)], C.accent, 4 * s); } }
    // which flanks bear, and the push on the collar
    if (grip > 0.97) for (let y = Math.ceil((yt + 3) / PT) * PT; y < yb - 3; y += PT) line(g, [P(-R - 0.2, y + PT / 2 + 0.3), P(-RR - 0.6, y + PT - 0.2)], C.hyd, 3 * z); if (grip > 0.97 && p > 0.5) arrow(g, X(cx - 34), Y(yt + 9), X(cx - 34), Y(yc + 2), C.hyd, 4 * z, 11 * z);
    g.restore();
    // the hand that turns it: a finger, or a wrench
    const nx = X(cx + NW), ny = Y(cl((yt + yb) / 2, 20, 130)); if (!cas) { if (p > 0.33 && p < 0.49) wrench(g, nx + 8 * z, ny, 62 * z, 0, C, C.struct); else if ((p > 0.13 && p < 0.29) || (p > 0.705 && p < 0.815)) hand(g, nx + 4 * z, ny, 24 * z, C); }
    // how much it resists; the pin does not resist, it blocks
    const by = H - 20 * z, bw = min(W * 0.4, 190 * z), bx = W / 2 - 6 * z; if (!cas) { bar(g, bx, by - 6 * z, bw, 12 * z, grip, C, { c: C.accent }); T("مقاومة الدوران", bx, by, { at: "l", d: 8, mw: bx - 14 }); } else if (p > 0.89) T("المسمار يسد الطريق", W / 2, by, { at: "c", c: C.hyd });
    const mk = [cas ? W / 2 + 92 * z : bx + bw + 18 * z, by, 10 * z, C]; if (p > 0.715 && !cas) cross(g, ...mk); else if ((p > 0.6 && p < 0.65) || p > 0.97) tick(g, ...mk);
    // names
    if (p < 0.15) { const w = W / H > 1.35; T("طوق بلا سن", X(cx - (w ? 40 : 34)), Y(w ? yc + 7 : yc - 4), { at: w ? "l" : "t", d: w ? 9 * s + 8 : 8, c: C.accent, lead: w }); T("سن الصامولة", X(cx - 26), Y(yb - 8), { at: "b", d: 22 * s, lead: true }); T("البرغي", X(cx + 2), Y(SEAT - 12), { at: "c" }); }
    if (p > 0.5 && p < 0.65) { T("يُدفع إلى أعلى", X(cx - 34), Y(yc - 4), { at: "t", d: 6, c: C.hyd }); T("الجهة التي تحمل", X(cx - 22), Y(yb - 7), { at: "b", d: 13 * s, c: C.hyd, lead: true }); } if (char > 0.9 && !cas && p < 0.8) T("الطوق تفحم", X(cx - 34), Y(yc - 4), { at: "t", d: 6, c: C.power });
    if (cas && p > 0.89) { T("المسمار الفاصل", X(cx), Y(tipY), { at: "t", d: 8, c: C.accent }); T("صامولة تاجية", X(cx + 20), Y(yb - 14), { at: "c" }); T("المفصل يدور", X(cx), Y(SEAT + 9), { at: "c" }); }
  },
};
