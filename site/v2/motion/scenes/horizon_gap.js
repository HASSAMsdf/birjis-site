// P104: the pilot's whole view, from the left wingtip over the cowling to the right wingtip, with a reference dot on the windshield. The nose and then the wings leave the horizon and are put back with the eyes outside;
// below it the attitude indicator and the trace of the altitude, which answers late. Then the eyes stay on the instruments and the trace becomes a wave, until they go out again.
import { seg, lerp, alpha, mix, D2R, z1, tags, line, poly, disc, box, arrow, tick, cross, sky, hills, tree, horizon, at } from "../draw.js";
const L = { "نقطة المرجع": "Reference dot", "طرف الجناح": "Wingtip", "الأفق": "Horizon", "الارتفاع": "Altitude", "العين في الخارج": "Eyes outside", "العين على المؤشرات": "Eyes on the instruments" }, [DOT, TIP, HOR, ALT, OUT, IN] = Object.keys(L);
const inside = (p) => seg(p, 0.735, 0.75) - seg(p, 0.885, 0.9), pit = (p) => 5 * (seg(p, 0.15, 0.19) - seg(p, 0.27, 0.31)) - 5 * (seg(p, 0.33, 0.36) - seg(p, 0.45, 0.48)) + 8 * Math.sin((p - 0.735) * 112) * inside(p), bank = (p) => -17 * (seg(p, 0.5, 0.56) - seg(p, 0.635, 0.69));
const alts = (() => { const a = [0]; let v = 0; for (let i = 1; i <= 400; i++) { const p = i / 400; v += (pit(p) * (1 + 3 * inside(p)) - v) * 0.12; a.push(a[i - 1] + v * 0.0042 - a[i - 1] * (p > 0.9 ? 0.08 : 0.02 * inside(p))); } return a; })();
export default {
  id: "horizon_gap", kind: "flight", dur: 26, labels: L, facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), ah = H * 0.62, sw = W * 0.23, th = pit(p), b = bank(p), k = ah * 0.026, h0 = ah * 0.42, cx = W / 2, look = inside(p), G = mix(C.bg, C.hyd, 0.3), frame = mix(C.bg, C.panel, 0.9);
    // the windshield: the world turns and slides, the cowling and the dot on the glass stay
    g.save(); g.beginPath(); g.rect(sw, 0, W - 2 * sw, ah); g.clip(); const R = W + H; at(cx, h0, -b * D2R, () => { const y = th * k, w = W * 0.6; sky(g, -R, y - R, 2 * R, R, C, { top: 0.12, low: 0.42 }); g.fillStyle = G; g.fillRect(-R, y, 2 * R, R); hills(g, -w, y + 1, 2 * w, ah * 0.1, C, { c: mix(C.bg, C.hyd, 0.42) }); for (let i = -4; i < 5; i++) tree(g, i * w * 0.21 + 7, y + (8 + Math.abs(i * 7 % 3) * 9) * z, (8 + Math.abs(i * 5 % 3) * 3) * z, C); line(g, [[-R, y], [R, y]], C.ink, 2); }, g);
    const top = ah * 0.68, q = []; for (let i = 0; i <= 24; i++) { const u = i / 12 - 1; q.push([cx + u * W * 0.25, top + ah * 0.34 * Math.abs(u) ** 2.6]); } poly(g, [...q, [cx + W * 0.25, ah], [cx - W * 0.25, ah]], mix(C.panel, C.struct, 0.42), mix(C.panel, C.ink, 0.7), 2); g.restore();
    // the panes at the sides: a bank lifts the horizon on the low wing's side; the high wing reaches out over it, held by its strut
    const g0 = ah * 0.13, ys = [0, 1].map((r) => h0 + (r ? -1 : 1) * b * ah * 0.011 + th * k * 0.12), tipY = h0 - g0, ok = Math.abs(b) < 1;
    [0, 1].forEach((r) => { const X = (u) => (r ? W - sw * u : sw * u), y = ys[r]; g.save(); g.beginPath(); g.rect(r ? W - sw : 0, 0, sw, ah); g.clip(); sky(g, r ? W - sw : 0, 0, sw, y, C, { top: 0.12, low: 0.42 }); g.fillStyle = G; g.fillRect(r ? W - sw : 0, y, sw, ah); line(g, [[X(0), y], [X(1), y]], C.ink, 2);
      const body = mix(C.panel, C.struct, 0.5), e = p > 0.49 && p < 0.72 ? (ok ? C.hyd : C.accent) : mix(C.panel, C.ink, 0.7); line(g, [[X(1.02), ah * 0.62], [X(0.62), tipY - ah * 0.045]], body, 6 * z); poly(g, [[X(1.05), -ah * 0.06], [X(0.3), tipY - ah * 0.05], [X(0.22), tipY - ah * 0.02], [X(0.27), tipY], [X(1.05), ah * 0.13]], body, e, 2);
      if (p > 0.49 && p < 0.72) { const x = X(0.13); if (Math.abs(y - tipY) > 9) arrow(g, x, tipY, x, y, e, 2.6, 8); } g.restore(); });
    for (const x of [sw, W - sw]) box(g, x - 5 * z, -4, 10 * z, ah + 8, 0, frame, C.line, 1.2); g.fillStyle = frame; g.fillRect(0, ah - 6 * z, W, 6 * z);
    // the dot and its distance to the horizon
    const dy = h0 + th * k, off = Math.abs(th) > 0.6, dc = off ? C.accent : C.hyd, ax = cx + W * 0.08; disc(g, cx, h0, 5 * z, alpha(dc, 0.35), dc, 2); line(g, [[cx - 13 * z, h0], [cx - 5 * z, h0]], dc, 2); line(g, [[cx + 5 * z, h0], [cx + 13 * z, h0]], dc, 2); if (Math.abs(th) > 2 && p < 0.7) arrow(g, ax, h0, ax, dy, C.accent, 3, 9);
    // the instruments: a small attitude picture and the altitude's trace against the wanted line
    g.fillStyle = C.bg; g.fillRect(0, ah, W, H - ah); const bh = H - ah, m = 10 * z, iw = Math.min(W * 0.27, bh * 1.1); horizon(g, m, ah + m, iw, bh - 2 * m, th, b, C); box(g, m, ah + m, iw, bh - 2 * m, 6, null, C.muted, 1.4);
    const x0 = m * 2.2 + iw, xw = W - x0 - m, X = (u) => x0 + u * xw, ym = ah + bh * 0.56, Y = (v) => ym - v * bh * 0.34, tr = []; for (let i = 0; i <= 400 * p; i += 2) tr.push([X(i / 400), Y(alts[i])]); box(g, x0, ah + m, xw, bh - 2 * m, 6, mix(C.panel, C.bg, 0.5), C.muted, 1.4); line(g, [[X(0), ym], [X(1), ym]], C.hyd, 1.6, { dash: [5, 5] }); if (tr.length > 1) { line(g, tr, C.ink, 2.6); disc(g, ...tr[tr.length - 1], 4, C.ink); const w = tr.filter((v) => v[0] > X(0.75) && v[0] < X(0.93)); line(g, w, C.power, 3); }
    // where the eyes are
    const oc = 1 - look; if (oc > 0.05) box(g, 2, 2, W - 4, ah - 8 * z, 8, null, alpha(C.hyd, oc), 3); if (look > 0.05) box(g, 3, ah + 3, W - 6, bh - 6, 8, null, alpha(C.power, look), 3);
    T.keep([cx - 16 * z, h0 - 8 * z, 32 * z, 16 * z]); T(look > 0.5 ? IN : OUT, cx, 6, { at: "b", d: 4, c: look > 0.5 ? C.power : C.hyd }); if (p < 0.14 || (p > 0.17 && p < 0.47)) T(DOT, cx, h0, { at: th > 1 ? "t" : "b", d: 16 * z, c: dc }); if (p < 0.14) { T(TIP, sw * 0.5, tipY, { at: "t", d: 26 * z, mw: sw - 8 }); T(HOR, W - sw * 0.5, ys[1], { at: "b", d: 6, mw: sw - 8 }); } T(ALT, x0 + 6, ah + m + 12 * z, { at: "r", d: 0, c: C.muted });
    if (p > 0.695 && p < 0.73 || p > 0.955) tick(g, W - 22 * z, 20 * z, 9 * z, C);
  },
};
