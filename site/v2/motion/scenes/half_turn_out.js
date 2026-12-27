// P261: from above. An airplane flying by eye goes into cloud. First only the wings are kept level; the red track is the pilot who trusts his feeling: a small bank that he does not
// notice grows into a tightening spiral. The other pilot looks at the attitude indicator, makes one shallow half turn to the left and comes out where he came in.
import { cl, seg, segLin, lerp, alpha, mix, split, z1, tags, top, horizon, compass, tree, tower, line, disc, box, radio, fade, D2R } from "../draw.js";
export default {
  id: "half_turn_out", kind: "flight", dur: 26,
  labels: { "هواء صافٍ": "Clear air", "الغيوم": "Cloud", "صدّق إحساسه": "Trusted his feeling", "مؤشر الموقف": "Attitude indicator", "الاتجاه": "Heading", "اتجاه العودة": "Way back", "المراقبة": "Controller" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.62), wide = B[0] > 0, z = z1(W, H), T = tags(g, W, H, C, env), [ax, ay, aw, ah] = A, S = Math.min(aw, ah * 1.42), cx = ax + aw / 2, X = (u) => cx + (u - 0.5) * S, y0 = ay + ah * 0.5 + S * 0.05, r = S * 0.132, len = S * 0.15;
    // ---- the map: ground on the left, cloud on the right
    g.save(); g.beginPath(); g.rect(...A); g.clip(); g.fillStyle = mix(C.bg, C.hyd, 0.2); g.fillRect(...A); for (let i = 0; i < 6; i++) tree(g, ax + ((i * 47) % 100) / 100 * (X(0.3) - ax), ay + ah * (0.14 + i * 0.16), 11 * z, C); line(g, [[X(0.24), ay], [X(0.17), ay + ah * 0.5], [X(0.25), ay + ah]], alpha(C.ctrl, 0.45), 3 * z);
    const grey = mix(C.bg, C.ink, 0.3), e0 = X(0.4); g.fillStyle = grey; g.fillRect(e0, ay, ax + aw - e0, ah); for (let i = 0; i < 9; i++) disc(g, e0 + ((i * 37) % 13) * z, ay + ah * i / 8, (15 + ((i * 23) % 10)) * z, grey); for (let i = 0; i < 12; i++) disc(g, lerp(e0 + 26 * z, ax + aw, ((i * 41) % 97) / 97), ay + ah * (((i * 29) % 83) / 83), (13 + ((i * 17) % 12)) * z, alpha(C.ink, 0.05));
    // the way of the airplane
    const x1 = 0.5, x2 = 0.57, pos = (q) => { if (q < 0.46) return [X(lerp(0.06, x1, segLin(q, 0, 0.27))), y0, 90]; if (q < 0.51) return [X(lerp(x1, x2, segLin(q, 0.46, 0.51))), y0, 90]; const t = segLin(q, 0.51, 0.77), a = t * Math.PI; if (t < 1) return [X(x2) + Math.sin(a) * r, y0 - r + Math.cos(a) * r, 90 - t * 180]; return [X(lerp(x2, 0.12, segLin(q, 0.77, 1))), y0 - 2 * r, -90]; };
    const way = (a, b) => { const q = []; for (let i = 0; i <= 60; i++) q.push(pos(lerp(a, b, i / 60)).slice(0, 2)); return q; }, me = pos(p), what = p > 0.29 && p < 0.47; line(g, way(0, p), alpha(C.hyd, 0.95), 2.6 * z, { dash: [7, 5] });
    // the other pilot: the bank grows, the circle tightens, the airplane sinks
    const gu = segLin(p, 0.3, 0.45), gone = 1 - seg(p, 0.47, 0.52); let gb = 0, gh = 0; if (gu > 0 && gone > 0) fade(g, gone, () => { const q = [[X(x1), y0]]; let h = 90, n = Math.round(90 * gu); for (let i = 0; i < n; i++) { const u = i / 90, [a, b] = q[q.length - 1], d = S * 0.0098 * (1 - 0.35 * u); h += 1 + 10.5 * u * u + 2 * u; q.push([a + Math.sin(h * D2R) * d, b - Math.cos(h * D2R) * d]); } line(g, q, C.power, 2.6 * z, { dash: [5, 4] }); gh = h; const w = q[q.length - 1]; top(g, w[0], w[1], len * (1 - 0.35 * gu), h, C, { fill: alpha(C.power, 0.6), edge: C.power }); if (gu > 0.3) T("صدّق إحساسه", X(x1 + 0.2), y0, { at: "t", d: 12 * z, c: C.power }); }); if (what) gb = gu;
    T.keep([me[0] - len / 2, me[1] - len / 2, len, len]); fade(g, what ? 0.45 : 1, () => top(g, me[0], me[1], len, me[2], C, { edge: C.ink })); if (p > 0.84) { tower(g, X(0.1), ay + ah - 8, 44 * z, C); radio(g, me[0], me[1] + len * 0.25, Math.max(20, (ay + ah - 60 * z - me[1]) * 0.7), p * 9, C.accent, Math.PI / 2); }
    if (p < 0.27) T("هواء صافٍ", X(0.19), ay + 16 * z, { at: "c" }); if (p < 0.29 || p > 0.5) T("الغيوم", X(0.84), ay + ah - 14 * z, { at: "c" }); if (p > 0.86) T("المراقبة", X(0.1) + 12 * z, ay + ah - 24 * z, { at: "r", d: 4, c: C.accent }); g.restore();
    // ---- the two instruments that he believes
    g.fillStyle = C.bg; g.fillRect(...B); line(g, wide ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 1.5);
    const tall = B[3] > B[2] * 1.2, cw = tall ? B[2] : B[2] / 2, ch = tall ? B[3] / 2 : B[3], R = Math.min(cw * 0.4, (ch - 36 * z) * 0.48), P = (i) => [B[0] + cw * ((tall ? 0 : i) + 0.5), B[1] + ch * (tall ? i : 0) + R + 12 * z], bank = gb ? 58 * gb * gb : -10 * (seg(p, 0.505, 0.54) - seg(p, 0.735, 0.775)), pit = gb ? -13 * gb * gb : 0, a = P(0), b = P(1), on = p > 0.17;
    box(g, a[0] - R * 1.25 - 4, a[1] - R - 4, R * 2.5 + 8, R * 2 + 8, 9, null, gb > 0.3 ? C.power : on ? C.accent : C.muted, 2.6); horizon(g, a[0] - R * 1.25, a[1] - R, R * 2.5, R * 2, pit, bank, C);
    const hd = gb ? gh : me[2]; compass(g, b[0], b[1], R, (hd + 360) % 360, C); if (on) { const d = (270 - hd - 90) * D2R, m = [b[0] + Math.cos(d) * R, b[1] + Math.sin(d) * R]; disc(g, m[0], m[1], 5.5 * z, C.accent, C.bg, 1.5); }
    T("مؤشر الموقف", a[0], a[1] + R + 4, { at: "b", d: 5, c: on ? C.accent : C.muted, mw: cw - 8 }); T(on ? "اتجاه العودة" : "الاتجاه", b[0], b[1] + R + 4, { at: "b", d: 5, c: on ? C.accent : C.muted, mw: cw - 8 });
  },
};
