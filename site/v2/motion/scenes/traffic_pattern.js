// P063: one left-hand circuit, seen from above and behind the runway: legs, height over the ground, and the way in at 45° to the downwind.
// The rectangle is a drawing, not to scale (the heights are stretched so that the climb and the descent can be seen).
import { cl, seg, lerp, ease, alpha, mix, label, line, arrow, path, PI2 } from "../kit.js";
// ground plan (x to the right of the landing direction, y along it): runway from (0,-0.5) to (0,0.5), left-hand circuit
const D = -1.15, R = 0.24, TOP = 1.05, BOT = -1.2, RW = 0.5, HT = 0.36;
const LEG = [["ضلع المغادرة", 0], ["الضلع المستعرض", 0.2], ["الضلع الموازي", 0.34], ["الضلع الأساسي", 0.68], ["الاقتراب النهائي", 0.8]];
const arc = (cx, cy, a0, a1) => Array.from({ length: 11 }, (_, i) => { const a = a0 + (a1 - a0) * i / 10; return [cx + R * Math.cos(a), cy + R * Math.sin(a)]; });
const TRACK = [[0, -0.42], [0, TOP - R], ...arc(-R, TOP - R, 0, Math.PI / 2), ...arc(D + R, TOP - R, Math.PI / 2, Math.PI), [D, 0.35], [D, -0.42], ...arc(D + R, BOT + R, Math.PI, Math.PI * 1.5), ...arc(-R, BOT + R, Math.PI * 1.5, PI2), [0, -0.42], [0, 0.12]];
const Q = path(TRACK), SEG = Q.len, uAt = (x, y, from) => { let b = 0, bd = 9; for (let i = 0; i <= 400; i++) { const u = i / 400; if (u < from) continue; const m = Q.at(u), d = Math.hypot(m.x - x, m.y - y); if (d < bd) { bd = d; b = u; } } return b; };
const ABEAM = uAt(D, -0.42, 0.3), FIN = uAt(0, BOT + R, 0.6), TD = uAt(0, -0.36, 0.8), LIFT = 0.06, LEVEL = uAt(D, TOP - R, 0.2), TURN = uAt(0, TOP - R, 0.05);
// the run: which share of the track at p, so that each leg starts with its step
const KEY = [[0, 0], [0.2, uAt(0, TOP - R, 0.05)], [0.34, LEVEL], [0.54, ABEAM], [0.68, uAt(D, BOT + R, 0.4)], [0.8, FIN], [0.95, TD], [1, 1]];
const run = (p) => { let i = 0; while (i < KEY.length - 2 && p > KEY[i + 1][0]) i++; return lerp(KEY[i][1], KEY[i + 1][1], (p - KEY[i][0]) / (KEY[i + 1][0] - KEY[i][0])); };
// most of the climb is done before the first turn: it begins near pattern height (within 300 ft of it, AFH chapter 8), not low
const height = (u) => (u < LIFT ? 0 : u < TURN ? HT * 0.78 * (u - LIFT) / (TURN - LIFT) : u < LEVEL ? HT * (0.78 + 0.22 * (u - TURN) / (LEVEL - TURN)) : u < ABEAM ? HT : u < TD ? HT * (1 - (u - ABEAM) / (TD - ABEAM)) : 0);
export default {
  id: "traffic_pattern", kind: "flight", dur: 24,
  labels: { "ضلع المغادرة": "Departure", "الضلع المستعرض": "Crosswind", "الضلع الموازي": "Downwind", "الضلع الأساسي": "Base", "الاقتراب النهائي": "Final", "الدخول": "Entry", "الريح": "Wind", "نقطة الملامسة": "Touchdown point" },
  facts: [],
  draw(g, W, H, p, C, env) {
    // the camera: from behind the runway, to its right, looking down over the circuit
    const z = Math.min(W / 358, H / 330), fs = cl(13 * z, 12, 16), wide = W / H > 1.35, yaw = wide ? -0.85 : -0.22, tilt = wide ? 0.72 : 0.9, cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt);
    const V0 = (x, y, h) => { x += 0.52; y += 0.05; const a = x * cy - y * sy, b = x * sy + y * cy, k = 4.2 / (4.2 + b * ct - h * st); return [a * k, -(b * st + h * ct) * k]; };
    // the whole circuit fits the stage, with room for the names of the legs around it
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (let i = 0; i <= 60; i++) { const m = Q.at(i / 60); for (const h of [0, height(i / 60)]) { const q = V0(m.x, m.y, h); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); } }
    const mx = 34 * z, mt = 34 * z, mb = 38 * z, S = Math.min((W - 2 * mx) / (x1 - x0), (H - mt - mb) / (y1 - y0)), ox = W / 2 - (x0 + x1) / 2 * S, oy = mt + (H - mt - mb - (y1 - y0) * S) / 2 - y0 * S, V = (x, y, h = 0) => { const q = V0(x, y, h); return [ox + q[0] * S, oy + q[1] * S]; };
    const poly = (pts, c) => { g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.closePath(); g.fillStyle = c; g.fill(); };
    poly([[-4, -2.6], [3.4, -2.6], [3.4, 4], [-4, 4]].map((q) => V(...q)), mix(C.bg, C.hyd, 0.12));
    for (let i = -8; i <= 8; i++) { line(g, [V(i * 0.42, -2.6), V(i * 0.42, 4)], alpha(C.ink, 0.05), 1); line(g, [V(-4, i * 0.42), V(3.4, i * 0.42)], alpha(C.ink, 0.05), 1); }
    // the runway, its centreline, its threshold, the touchdown point
    const rw = 0.055; poly([[-rw, -RW], [rw, -RW], [rw, RW], [-rw, RW]].map((q) => V(...q)), mix(C.bg, C.struct, 0.62)); for (let y = -0.32; y < RW - 0.05; y += 0.1) line(g, [V(0, y), V(0, y + 0.05)], C.ink, 1.6 * z); for (const x of [-0.034, -0.012, 0.012, 0.034]) line(g, [V(x, -RW + 0.02), V(x, -RW + 0.09)], C.ink, 1.6 * z);
    // the wind sock: the wind comes from ahead of the landing, so it points back
    { const b = V(0.24, 0.05), t = V(0.24, 0.05, 0.16); line(g, [b, t], C.ink, 1.8); const n = V(0.24, -0.17, 0.13); poly([[t[0] - 6 * z, t[1]], [t[0] + 6 * z, t[1]], [n[0] + 2 * z, n[1]], [n[0] - 2 * z, n[1]]], C.accent); const w0 = V(0.24, -0.2, 0.1), w1 = V(0.24, -0.46, 0.1); arrow(g, ...w0, ...w1, C.accent, 2 * z, 8 * z); label(g, env.t("الريح"), w1[0] + (wide ? 12 : 4) * z, w1[1] + (wide ? 3 : 12) * z, { s: Math.max(11, fs - 1), c: C.ink, a: wide ? "left" : "center" }); }
    const u = run(p), M = Array.from({ length: 121 }, (_, i) => i / 120), at3 = (v) => { const m = Q.at(v); return V(m.x, m.y, height(v)); }, gr = (v) => { const m = Q.at(v); return V(m.x, m.y); };
    // the circuit: its shadow on the ground, the whole path, and what is flown already
    line(g, M.map(gr), alpha("#000", 0.45), 3 * z); for (let i = 6; i < 120; i += 6) if (height(M[i]) > 0.02) line(g, [gr(M[i]), at3(M[i])], alpha(C.ink, 0.14), 1);
    line(g, M.map(at3), alpha(C.ctrl, 0.5), 2 * z, { dash: [6, 5] }); const done = M.filter((v) => v < u).map(at3); done.push(at3(u)); line(g, done, C.accent, 3 * z);
    let leg = 0; LEG.forEach((l, i) => { if (p >= l[1] - 1e-6) leg = i; });
    // the way in: at 45° to the middle of the downwind leg
    const inA = seg(p, 0.38, 0.44); if (inA > 0) { const a = V(D - 0.34, 0.45, HT), b = V(D - 0.03, 0.14, HT); g.globalAlpha = inA; line(g, [a, b], C.sys, 2.4 * z, { dash: [5, 4] }); const an = Math.atan2(b[1] - a[1], b[0] - a[0]), h = 9 * z; poly([b, [b[0] - h * Math.cos(an - 0.45), b[1] - h * Math.sin(an - 0.45)], [b[0] - h * Math.cos(an + 0.45), b[1] - h * Math.sin(an + 0.45)]], C.sys); label(g, env.t("الدخول"), Math.max(30, a[0]), a[1] - 11 * z, { s: fs, w: 600, c: C.sys, bg: alpha(C.bg, 0.7) }); g.globalAlpha = 1; }
    // abeam the touchdown point: where the power comes back
    const ab = seg(p, 0.5, 0.55) * (1 - seg(p, 0.66, 0.7)); if (ab > 0) { g.globalAlpha = ab; line(g, [V(D, -0.36), V(0, -0.36)], alpha(C.ink, 0.8), 1.5, { dash: [4, 4] }); const q = V(0, -0.36); g.beginPath(); g.ellipse(q[0], q[1], 7 * z, 4 * z, 0, 0, PI2); g.strokeStyle = C.ink; g.lineWidth = 2; g.stroke(); label(g, env.t("نقطة الملامسة"), V(-0.5, -0.36)[0], V(-0.5, -0.36)[1] + 13 * z, { s: Math.max(11, fs - 1), c: C.ink, bg: alpha(C.bg, 0.7) }); g.globalAlpha = 1; }
    // the names of the legs: the one flown now stands out
    const POS = [[0, 0.72, 0.2, -1], [-0.58, TOP, HT, 0], [D, -0.12, HT, 1], [-0.58, BOT, 0.1, 0], [0, -0.86, 0.08, -1]];   // place and the side of the track the name stands on (inside the circuit)
    if (wide) { POS[3] = [-0.88, BOT, 0.14, -1]; POS[4] = [0, -0.92, 0.06, 1]; }   // on a wide stage the two legs lie side by side along its foot: base to the left of its track, final to the right
    LEG.forEach(([nm], i) => { const [x, y, h, sd] = POS[i], q = V(x, y, h), me = i === leg, o = { s: me ? fs + 0.5 : fs, w: me ? 700 : 500, c: me ? C.accent : mix(C.muted, C.ink, 0.3), a: sd ? (sd > 0 ? "left" : "right") : "center", bg: alpha(C.bg, me ? 0.85 : 0.5) }; label(g, env.t(nm), q[0] + sd * 13 * z, q[1] + (sd ? 0 : i === 1 ? -17 * z : 24 * z), o); });
    // the aircraft: a small solid shape that turns, climbs and banks with the path
    const m = Q.at(u), m2 = Q.at(Math.min(1, u + 0.02)), m0 = Q.at(Math.max(0, u - 0.02)), h = height(u), hd = m.a; let dt = m2.a - m0.a; while (dt > Math.PI) dt -= PI2; while (dt < -Math.PI) dt += PI2; const bank = cl(-dt * 1.6, -0.5, 0.5), pit = cl((height(Math.min(1, u + 0.02)) - height(Math.max(0, u - 0.02))) * 3, -0.2, 0.25);
    const sc = 0.15, T3 = (f, r, k) => { const r2 = r * Math.cos(bank) + k * Math.sin(bank), k2 = -r * Math.sin(bank) + k * Math.cos(bank), f2 = f * Math.cos(pit) - k2 * Math.sin(pit), k3 = f * Math.sin(pit) + k2 * Math.cos(pit); return V(m.x + (f2 * Math.cos(hd) + r2 * Math.sin(hd)) * sc, m.y + (f2 * Math.sin(hd) - r2 * Math.cos(hd)) * sc, h + (k3 + 0.16) * sc); };
    const sh = V(m.x, m.y); if (h > 0.01) { line(g, [sh, V(m.x, m.y, h)], alpha(C.ink, 0.5), 1.2); g.beginPath(); g.ellipse(sh[0], sh[1], 9 * z, 5 * z, 0, 0, PI2); g.fillStyle = alpha("#000", 0.5); g.fill(); }
    const ink = C.ink, dk = mix(C.ink, C.bg, 0.3); poly([T3(-0.9, 0, 0), T3(-0.95, -0.36, 0.02), T3(-0.72, -0.36, 0.02), T3(-0.62, 0, 0), T3(-0.72, 0.36, 0.02), T3(-0.95, 0.36, 0.02)], dk); poly([T3(0.75, -0.02, 0), T3(0.4, -0.13, 0), T3(-0.3, -0.12, 0), T3(-0.95, 0, 0.02), T3(-0.3, 0.12, 0), T3(0.4, 0.13, 0)], dk); poly([T3(-0.6, 0, 0.03), T3(-0.92, 0, 0.42), T3(-1.0, 0, 0.42), T3(-0.95, 0, 0.02)], ink); poly([T3(0.3, -1, 0.2), T3(0.02, -1, 0.2), T3(-0.02, 0, 0.17), T3(0.02, 1, 0.2), T3(0.3, 1, 0.2), T3(0.34, 0, 0.17)], ink);
  },
};
