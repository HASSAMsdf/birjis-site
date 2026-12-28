// E266: three papers about one airplane. The manufacturer's letter and its bulletin arrive, and the way to the runway stays open: the owner decides. The authority's directive arrives with a time to comply, and
// it takes the bulletin into itself: not a letter of the bulletin has changed, but now it binds. The time runs out with nothing done and the way closes; the work is done, written and signed, and it opens (FAA-H-8083-31B p. 2-58, 8083-30B p. 2-33).
import { cl, seg, segLin, lerp, alpha, mix, split, z1, tags, line, poly, disc, box, bar, doc, side, sideAt, ground, person, wrench, tick, cross, cloud, sky, run, fade } from "../draw.js";
const FLY = [[0.055, 0.155], [0.22, 0.32], [0.395, 0.495], [0.555, 0.655], [0.92, 1.01]];
export default {
  id: "bulletin_gate", kind: "diagram", dur: 26,
  labels: { "الصانع": "Manufacturer", "السلطة": "Authority", "رسالة الخدمة": "Service letter", "نشرة الخدمة": "Service bulletin", "توجيه الصلاحية": "Directive", "مهلة الامتثال": "Compliance time", "الطريق مفتوح": "The way is open", "غير صالحة للطيران": "Not airworthy", "صارت ملزمة": "Now binding", "نُفّذ وسُجّل": "Done and recorded" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = W > H * 2.1 ? split(W, H, 0.56) : [[0, 0, W, H * 0.53], [0, H * 0.53, W, H * 0.47]], wide = B[0] > 0, z = z1(W, H), T = tags(g, W, H, C, env), rtl = env.lang !== "en", R = rtl ? 1 : -1;
    const shut = seg(p, 0.665, 0.69) * (1 - seg(p, 0.9, 0.92)), work = p > 0.715 && p < 0.89, sgn = seg(p, 0.85, 0.89), pull = seg(p, 0.505, 0.555);
    // the apron, and the airplane that goes out on the left and comes back from the right
    g.save(); g.beginPath(); g.rect(...A); g.clip(); sky(g, ...A, C, { top: 0.1, low: 0.24 }); cloud(g, A[2] * 0.2, A[3] * 0.2, A[2] * 0.15, C, { c: alpha(C.ink, 0.12) }); cloud(g, A[2] * 0.84, A[3] * 0.13, A[2] * 0.12, C, { c: alpha(C.ink, 0.1) });
    const gy = A[3] - 9 * z, len = Math.min(A[2] * 0.5, A[3] * 1.05), x0 = A[2] * 0.665, px = x0 - len * 0.36 - 15 * z, up = A[3] * 0.42; run(g, 0, gy, A[2], C, 9 * z);
    const f = FLY.find(([a, b]) => p > a && p < b), q = f ? segLin(p, ...f) : 0, end = f === FLY[4], out = -len * 0.75; let x = x0, h = 0, pitch = 0;
    if (f) { if (end || q < 0.5) { const u = end ? q : q * 2; x = lerp(x0, end ? A[2] * 0.3 : out, u * u); h = up * seg(u, 0.3, 0.8); pitch = 9 * seg(u, 0.25, 0.45); } else { const u = 2 - q * 2; x = lerp(x0, A[2] + len * 0.6, u * u); h = up * seg(u, 0.35, 0.95); pitch = -2 * seg(u, 0.35, 0.5); } }
    // the barrier on the way: up is open, down is shut
    const bh = 30 * z, bl = Math.min(px - 12, 96 * z), th = (1 - shut) * 1.45, bx = (u) => [px - Math.cos(th) * bl * u, gy - bh * 0.8 - Math.sin(th) * bl * u], bc = shut > 0.5 ? C.power : C.hyd;
    box(g, px - 5 * z, gy - bh, 10 * z, bh, 2, mix(C.panel, C.struct, 0.6), C.ink, 1.3); if (shut > 0.95) line(g, [[bx(1)[0], bx(1)[1]], [bx(1)[0], gy]], C.muted, 3 * z); for (let i = 0; i < 7; i++) line(g, [bx(i / 7), bx((i + 1) / 7)], i % 2 ? C.ink : bc, 6 * z, { cap: "butt" }); disc(g, px, gy - bh * 0.8, 4.5 * z, bc, C.ink, 1.3);
    side(g, x, gy - ground(len) - h, len, pitch, C, { prop: !!f });
    // the work: at the engine, by the bulletin's steps
    if (work) { const w = sideAt("cowling_baffling", x0, gy - ground(len), len), ph = Math.min(A[3] * 0.4, 70 * z), mx = w[0] - 4 * z, a = 0.5 * Math.sin(segLin(p, 0.72, 0.84) * 26) * (p < 0.84 ? 1 : 0); person(g, mx, gy, ph, C, { face: 1, c: C.ink, vest: C.accent, reach: [w[0] + 9 * z, w[1] - 1] }); wrench(g, w[0] + 9 * z, w[1] - 2, 19 * z, 2.4 + a, C, C.accent); }
    g.restore();
    if (shut > 0.6 && !work) T("غير صالحة للطيران", A[2] * 0.5, 8, { at: "b", c: C.power, w: 700, s: T.fs * 1.1 }); else if (p > 0.93) T("نُفّذ وسُجّل", A[2] * 0.66, 8, { at: "b", c: C.hyd, w: 700, s: T.fs * 1.1 }); else if (shut < 0.4 && p > 0.04 && p < 0.36) T("الطريق مفتوح", px, gy - bh * 1.05 - bl, { at: "tl", d: 4, c: C.hyd });
    // who writes: the works on the right, the authority on the left; the papers stand under the one who wrote them
    line(g, wide ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 1.5);
    const m = B[2] * 0.035, cw = (B[2] - m * 2) / 3, X = (i) => B[0] + m + cw * (rtl ? 2.5 - i : i + 0.5), ih = Math.min(B[3] * 0.19, 42 * z), iy = B[1] + ih + 6 * z, sh = Math.min(cw * 0.86, B[3] * 0.38), sw = sh * 0.84, sy = iy + 9 * z, two = (X(0) + X(1)) / 2, on = seg(p, 0.33, 0.36);
    { const w = ih * 1.5, y = iy, c = p < 0.33 ? C.ctrl : C.muted, l = two - w / 2; g.save(); poly(g, [[l, y], [l, y - ih * 0.5], [l + w * 0.24, y - ih * 0.74], [l + w * 0.24, y - ih * 0.5], [l + w * 0.48, y - ih * 0.74], [l + w * 0.48, y - ih * 0.5], [l + w * 0.72, y - ih * 0.74], [l + w * 0.72, y - ih], [l + w * 0.86, y - ih], [l + w * 0.86, y - ih * 0.5], [l + w, y - ih * 0.5], [l + w, y]], mix(C.panel, c, 0.4), c, 1.5); for (const u of [0.16, 0.42, 0.68]) box(g, l + w * u, y - ih * 0.32, w * 0.14, ih * 0.16, 1, alpha(C.ink, 0.5)); g.restore(); }
    fade(g, 0.25 + 0.75 * on, () => { const w = ih * 1.25, y = iy, c = on > 0.5 ? C.accent : C.muted, l = X(2) - w / 2; poly(g, [[l - w * 0.06, y - ih * 0.62], [X(2), y - ih], [l + w * 1.06, y - ih * 0.62]], mix(C.panel, c, 0.45), c, 1.5); for (let i = 0; i < 4; i++) box(g, l + w * (0.06 + i * 0.25), y - ih * 0.6, w * 0.13, ih * 0.48, 0, mix(C.panel, c, 0.55), c, 1); box(g, l - w * 0.04, y - ih * 0.12, w * 1.08, ih * 0.12, 0, mix(C.panel, c, 0.45), c, 1.2); });
    if (p < 0.33) T("الصانع", two + ih * 0.75 * R, iy - ih * 0.3, { at: rtl ? "r" : "l", d: 6, c: C.ctrl }); else T("السلطة", X(2) + ih * 0.7 * R, iy - ih * 0.35, { at: rtl ? "r" : "l", d: 6, c: C.accent });
    const sheet = (i, from, t0, c, name, o = {}) => { const u = seg(p, t0, t0 + 0.035); if (u <= 0) return; const cx = lerp(from, X(i) + (o.dx || 0), u), k = lerp(0.35, 1, u), y = lerp(iy - ih * 0.4, sy + (o.dy || 0), u); doc(g, cx - sw * k / 2, y, sw * k, sh * k, C, { lines: 5, c, tab: c, lw: o.lw || 1.8 }); if (u > 0.95 && name) T(name, cx, y + sh, { at: "b", d: 4, c, mw: cw * 0.94 }); return [cx, y]; };
    const late = shut > 0.4 && sgn < 0.9, dc = late ? C.power : sgn > 0.9 ? C.hyd : C.accent, side1 = (X(2) + sw * 0.78 * R - X(1)) * pull;
    fade(g, p < 0.33 ? 1 : 0.5, () => sheet(0, two, 0.01, C.ctrl, p < 0.33 ? "رسالة الخدمة" : null));
    const bind = pull > 0.6; sheet(1, two, 0.17, bind ? dc : C.ctrl, pull > 0.05 ? null : "نشرة الخدمة", { dx: side1, dy: 9 * z * pull, lw: bind ? 2.6 : 1.8 });
    const d = sheet(2, X(2), 0.35, dc, bind ? null : "توجيه الصلاحية", { lw: 2.6 }); if (d && pull > 0.9) { const k = [d[0] + sw * 0.39 * R, sy + 4 * z]; box(g, k[0] - 4 * z, k[1] - 9 * z, 8 * z, 20 * z, 4 * z, null, C.ink, 2); if (sgn > 0) tick(g, d[0] - sw * 0.2, sy + sh * 0.83, 10 * z * sgn, C); else if (late) cross(g, d[0] - sw * 0.2, sy + sh * 0.83, 10 * z, C); T(sgn > 0.9 ? "توجيه الصلاحية" : "صارت ملزمة", k[0], sy + sh + 7 * z, { at: "b", d: 3, c: dc, w: 700, mw: cw * 1.7 }); }
    // the time to comply
    const tv = seg(p, 0.385, 0.395); fade(g, tv * (1 - seg(p, 0.89, 0.92)), () => { const bw = B[2] - m * 2 - (wide ? 0 : cw * 1.15), y = B[1] + B[3] - 17 * z, l = wide ? B[0] + m : rtl ? B[0] + m : B[0] + m + cw * 1.15, u = segLin(p, 0.395, 0.665); box(g, l, y, bw, 10 * z, 5 * z, mix(C.panel, C.bg, 0.4), C.muted, 1.3); g.save(); g.beginPath(); g.rect(rtl ? l + bw * (1 - u) : l, y + 1, bw * u, 10 * z - 2); g.clip(); box(g, l + 1.5, y + 1.5, bw - 3, 10 * z - 3, 4 * z, u > 0.99 ? C.power : C.accent); g.restore(); T("مهلة الامتثال", wide ? l + bw / 2 : rtl ? l + bw : l, y + 5 * z, { at: wide ? "t" : rtl ? "r" : "l", d: wide ? 8 : 6, c: u > 0.99 ? C.power : C.ink }); });
  },
};
