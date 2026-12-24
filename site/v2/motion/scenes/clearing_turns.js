// P108: from above, the directions the pilot has looked at are painted on a ring round the aircraft. Straight ahead the part behind the tail stays open, and an aircraft comes up in it; a quarter turn to the left brings it
// to the side window's view, it passes, and a quarter turn back leaves the whole ring looked at. Beside it the aircraft from behind: the high wing hides what is above it, so the wing on the turn's side is raised first.
import { seg, alpha, mix, D2R, split, z1, tags, top, rear, line, poly, disc, tick, arrow } from "../draw.js";
const L = { "لا تراه": "Not seen", "نظرت إليه": "Looked at", "طائرة خلفك": "Traffic behind", "محجوب": "Hidden", "ارفع وانظر": "Raise and look", "منظر من الخلف": "Seen from behind" }, [NO, YES, TRAF, HID, LOOK, REAR] = Object.keys(L);
const VIEW = 135, hdg = (p) => -90 * seg(p, 0.24, 0.42) + 90 * seg(p, 0.68, 0.83), bank = (p) => 13 * (seg(p, 0.1, 0.14) - seg(p, 0.215, 0.24)) - 27 * (seg(p, 0.24, 0.27) - seg(p, 0.39, 0.42)) - 13 * (seg(p, 0.62, 0.645) - seg(p, 0.66, 0.68)) + 27 * (seg(p, 0.68, 0.71) - seg(p, 0.8, 0.83));
// where this aircraft and the other one (faster, straight north) are, in parts of the ring's radius
const WAY = (() => { const o = [[0, 0, -0.36, 1.0]]; for (let i = 1; i <= 200; i++) { const [x, y, a, b] = o[i - 1], h = hdg(i / 200) * D2R, d = 0.015; o.push([x + d * Math.sin(h), y - d * Math.cos(h), a - d * Math.sin(h), b - d * (1.3 - Math.cos(h))]); } return o; })();
export default {
  id: "clearing_turns", kind: "flight", dur: 26, labels: L, facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.64), z = z1(W, H), T = tags(g, W, H, C, env), wide = B[0] > 0, cx = A[0] + A[2] / 2, cy = A[1] + A[3] / 2, R = Math.min(A[2], A[3]) * 0.45, h = hdg(p), w = WAY[Math.round(p * 200)];
    // the ground slides under the aircraft
    g.save(); g.beginPath(); g.rect(...A); g.clip(); g.fillStyle = mix(C.bg, C.hyd, 0.13); g.fillRect(...A); const q = R * 0.8; for (let i = -3; i < 4; i++) for (let j = -3; j < 4; j++) { const I = Math.floor(w[0] * R / q) + i, J = Math.floor(w[1] * R / q) + j, k = ((I * 7 + J * 13) % 5 + 5) % 5; g.fillStyle = mix(C.bg, k % 2 ? C.hyd : C.struct, 0.1 + 0.03 * k); g.fillRect(cx + I * q - w[0] * R + 1, cy + J * q - w[1] * R + 1, q - 3, q - 3); }
    // what the eyes reach now, and the ring of what has been looked at
    const a = (d) => (d - 90) * D2R, arc = (r, d0, d1, c, lw, dash) => { g.beginPath(); g.arc(cx, cy, r, a(d0), a(d1)); g.strokeStyle = c; g.lineWidth = lw; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
    g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R * 0.96, a(h - VIEW), a(h + VIEW)); g.closePath(); g.fillStyle = alpha(C.ctrl, 0.2); g.fill(); const lo = (p > 0.42 ? -90 : h) - VIEW, full = lo < -224; arc(R, lo, VIEW, C.hyd, 5 * z); if (!full) arc(R, VIEW, 360 + lo, C.power, 5 * z, [6, 6]);
    // the other aircraft, a ghost until the view reaches it
    const ox = cx + w[2] * R, oy = cy + w[3] * R, br = Math.atan2(w[2], -w[3]) / D2R, rel = ((br - h + 540) % 360) - 180, seen = Math.abs(rel) < VIEW - 2, S = R * 0.42; g.globalAlpha = seen ? 1 : 0.4; top(g, ox, oy, S * 0.86, 0, C, seen ? { fill: mix(C.bg, C.accent, 0.55), edge: C.accent } : {}); g.globalAlpha = 1; if (seen && p < 0.6) line(g, [[cx, cy], [ox, oy]], alpha(C.accent, 0.8), 1.6, { dash: [5, 5] });
    top(g, cx, cy, S, h, C); g.restore(); T.keep([cx - S * 0.4, cy - S * 0.4, S * 0.8, S * 0.8]);
    if (p < 0.24) T(NO, cx + R * 0.16, cy + R * 0.98, { at: "tr", d: 5, c: C.power }); if (p > 0.35 && p < 0.6) T(TRAF, ox, oy, { at: "blr", d: S * 0.42, c: C.accent }); if (p < 0.09 || full && p > 0.6) T(YES, cx, cy - R, { at: "b", d: 6, c: C.hyd }); if (p > 0.88) tick(g, cx + R * 0.7, cy + R * 0.7, 12 * z, C);
    // ---- from behind: the line from the eye past the wing's tip; above it the wing is in the way
    line(g, wide ? [[B[0], 0], [B[0], H]] : [[0, B[1]], [W, B[1]]], C.line, 2); const bk = bank(p), sp = Math.min(B[2] * 0.6, B[3] * 1.35), u = sp / 11, X = B[0] + B[2] / 2, Yy = B[1] + B[3] * (wide ? 0.5 : 0.58), b = bk * D2R, E = [X - 0.45 * u * Math.sin(b), Yy + 0.45 * u * Math.cos(b)], far = Math.max(B[2], B[3]), side = p < 0.45 ? -1 : 1;
    g.save(); g.beginPath(); g.rect(...B); g.clip(); line(g, [[B[0], E[1]], [B[0] + B[2], E[1]]], alpha(C.ink, 0.35), 1.4, { dash: [5, 6] });
    for (const s of [-1, 1]) { const t = [X + s * 5.5 * u * Math.cos(b) + 0.34 * u * Math.sin(b), Yy + s * 5.5 * u * Math.sin(b) - 0.34 * u * Math.cos(b)], m = Math.hypot(t[0] - E[0], t[1] - E[1]), e = [E[0] + (t[0] - E[0]) / m * far, E[1] + (t[1] - E[1]) / m * far], n = [E[0] + 0.5 * s * u, E[1] - far]; poly(g, [E, e, [e[0], E[1] - far], n], alpha(C.power, s === side ? 0.2 : 0.08)); if (s === side) { poly(g, [E, e, [e[0], E[1] + far], [E[0], E[1] + far]], alpha(C.ctrl, 0.12)); line(g, [E, e], alpha(C.ctrl, 0.9), 2); } }
    rear(g, X, Yy, sp, bk, C); disc(g, ...E, 3.4 * z, C.ctrl); g.restore();
    const lift = p > 0.1 && p < 0.235 || p > 0.62 && p < 0.675; if (lift) { const x = X + side * 5.1 * u; arrow(g, x, Yy + 1.4 * u, x, Yy - 0.4 * u, C.accent, 3.4 * z, 10 * z); T(LOOK, x, Yy + 1.6 * u, { at: "b", d: 4, c: C.accent }); } T(HID, X + side * B[2] * 0.3, B[1] + 6, { at: "b", d: 2, c: C.power }); if (p < 0.09) T(REAR, X, B[1] + B[3] - 6, { at: "t", d: 2, c: C.muted, w: 500 });
  },
};
