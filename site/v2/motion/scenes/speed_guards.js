// P224: every reference speed of the 172S on one ruler, with the part it protects lit on the real aircraft above it. Lower walls (stall), circles (climb targets) and upper walls (flaps, manoeuvring, rough air, never exceed).
// A white point, the speed now, slides on the ruler: it slows before the flaps go down, the elevator makes one full movement at VA and the wall comes down as the aircraft gets lighter, gusts strike the wing under VNO.
import { cl, seg, segLin, lerp, alpha, mix, z1, tags, line, disc, box, arrow, poly } from "../draw.js";
const LO = 30, HI = 172, S = { VS0: ["speed.vs_kias_flaps30", 40], VS1: ["speed.vs_kias_flaps0", 48], VX: ["speed.vx_sl", 62], VY: ["speed.vy_sl", 74], F2: ["speed.vfe_10_30", 85], F1: ["speed.vfe_10", 110], VA: ["speed.va_2550", 105], VL: ["speed.va_1900", 90], VNO: ["speed.vno", 129], VNE: ["speed.vne", 163] };
const flap = (p) => (p < 0.16 ? seg(p, 0.055, 0.11) : p < 0.31 ? 1 - seg(p, 0.16, 0.2) : p < 0.5 ? seg(p, 0.375, 0.405) / 3 + (seg(p, 0.435, 0.47) * 2) / 3 : 1 - seg(p, 0.5, 0.53)), elev = (p) => 0.5 - 0.5 * (seg(p, 0.545, 0.565) - seg(p, 0.58, 0.6));
const KT = [[0, 56], [0.05, 51], [0.06, 51], [0.12, 43], [0.17, 44], [0.215, 62], [0.24, 62], [0.275, 74], [0.31, 74], [0.33, 118], [0.35, 118], [0.373, 104], [0.41, 104], [0.434, 79], [0.49, 79], [0.535, 102], [0.585, 102], [0.62, 87], [0.67, 87], [0.71, 122], [0.83, 122], [0.92, 158], [1, 158]];
const kt = (p) => { const i = Math.max(1, KT.findIndex((k) => k[0] >= p)); return lerp(KT[i - 1][1], KT[i][1], seg(p, KT[i - 1][0], KT[i][0])); }, band = (W, H) => Math.max(118, H * 0.36);
const DIR = [[0, -1, 0.5, 0.34, 0.93], [0.17, 0.75, 0.3, 1, 0.8], [0.32, -1, 0.5, 0.34, 0.93], [0.51, -0.9, 0.75, 0.6, 0.94], [0.68, 1, 0.06, 0.3, 0.86], [0.84, 0.85, 0.5, 0.95, 0.8]];
export default {
  id: "speed_guards", kind: "model", dur: 28, three: "aircraft",
  labels: { "القلّابات": "Flaps", "الرافع": "Elevator", "العارضة الأمامية": "Front spar", "الدعامة": "Strut", "هبّات": "Gusts", "أخف": "Lighter", "أرضية": "Floor", "هدف": "Target", "سقف": "Ceiling", "الطائرة كلها": "The whole airplane" },
  facts: Object.values(S).map((a) => a[0]),
  rect: (W, H) => [0, 0, W, H - band(W, H)],
  view(p, C) {
    let d = DIR[0].slice(1); for (let i = 1; i < DIR.length; i++) { const u = seg(p, DIR[i][0] - 0.02, DIR[i][0] + 0.02); d = d.map((v, j) => lerp(v, DIR[i][j + 1], u)); } const n = p < 0.16 ? 0 : p < 0.31 ? 1 : p < 0.5 ? 2 : p < 0.67 ? 3 : p < 0.83 ? 4 : 5;
    return { anim: { wing_flaps: cl(flap(p), 0, 1), elevator: elev(p), propeller: p * 60 }, ghost: n === 3 || n === 4 ? ["wing_skin"] : [], glow: [{ wing_flaps: C.accent }, { propeller: C.hyd }, { wing_flaps: C.accent }, { elevator: C.accent, front_spar: C.accent }, { front_spar: C.accent, rear_spar: C.accent, wing_strut: C.accent }, Object.fromEntries(["wing_skin", "fuselage", "horizontal_stabilizer", "vertical_stabilizer", "windshield", "aileron", "wing_flaps", "elevator", "rudder", "wing_strut"].map((k) => [k, C.power]))][n], cam: { fit: ["wing_skin", "fuselage", "rudder", "propeller"], dir: d.slice(0, 3), k: d[3], fov: 24 } };
  },
  over(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), hb = band(W, H), y0 = H - hb, y = y0 + hb * 0.56, X = (v) => lerp(W * 0.05, W * 0.95, (v - LO) / (HI - LO)), n = p < 0.16 ? 0 : p < 0.31 ? 1 : p < 0.5 ? 2 : p < 0.67 ? 3 : p < 0.83 ? 4 : 5, th = 9 * z, v = kt(p), full = flap(p) > 0.36;
    g.fillStyle = C.panel; g.fillRect(0, y0, W, hb); line(g, [[0, y0], [W, y0]], C.line, 1.2); g.fillStyle = mix(C.panel, C.struct, 0.55); g.fillRect(X(LO), y - th / 2, X(HI) - X(LO), th); for (let k = 40; k <= 170; k += 10) line(g, [[X(k), y + th / 2], [X(k), y + th / 2 + (k % 50 ? 4 : 8) * z]], C.muted, 1);
    // a wall: a post with teeth on the forbidden side (dir -1 below, +1 above); a target: a circle on the ruler
    const wall = (x, dir, c, on, a = 1) => { g.globalAlpha = a; const h = (on ? 24 : 12) * z; if (on) { g.fillStyle = alpha(c, 0.2); const e = dir > 0 ? X(HI) : X(LO); g.fillRect(Math.min(x, e), y - th / 2, Math.abs(e - x), th); } line(g, [[x, y - h], [x, y + h * 0.7]], c, on ? 3.6 : 2); for (let i = 0; i < (on ? 5 : 3); i++) { const q = y - h + (h * 1.7 * i) / (on ? 4.4 : 2.6); line(g, [[x, q + 5 * z], [x + dir * 6 * z, q]], c, 1.4); } g.globalAlpha = 1; };
    const aim = (x, c, on) => { disc(g, x, y, (on ? 8 : 5) * z, on ? alpha(c, 0.35) : C.panel, c, on ? 3 : 2); };
    // what is known so far stays on the ruler, dim; the speed of the step is lit
    const old = C.muted, L = []; const mark = (k, from, to, nm, dir, c, x = X(S[k][1]), up = true) => { if (p < from) return; const on = p < to; if (dir) wall(x, dir, on ? c : old, on); else aim(x, on ? c : old, on); L.push([nm, x, on, c, k, up]); };
    mark("VS1", 0.01, 0.075, "VS1", -1, C.accent, X(48), false); mark("VS0", 0.075, 0.16, "VS0", -1, C.accent, X(lerp(48, 40, seg(p, 0.075, 0.11)))); mark("VX", 0.18, 0.31, "VX", 0, C.hyd); mark("VY", 0.235, 0.31, "VY", 0, C.hyd, X(74), p > 0.31);
    if (p > 0.32) { const u = seg(p, 0.42, 0.436), on = p < 0.5; mark(u > 0.5 ? "F2" : "F1", 0.32, 0.5, "VFE", 1, C.accent, X(lerp(110, 85, u))); if (on && u > 0.5) wall(X(110), 1, old, false, 0.6); }
    if (p > 0.51) { const u = seg(p, 0.59, 0.62); mark(u > 0.5 ? "VL" : "VA", 0.51, 0.67, "VA", 1, C.accent, X(p < 0.67 ? lerp(105, 90, u) : 105)); if (n === 3 && u > 0.5) { wall(X(105), 1, old, false, 0.6); arrow(g, X(104), y + 20 * z, X(91), y + 20 * z, C.accent, 2.4, 7); T("أخف", X(106), y + 20 * z, { at: "r", d: 5, c: C.accent }); } }
    mark("VNO", 0.68, 0.83, "VNO", 1, C.accent); mark("VNE", 0.84, 2, "VNE", 1, C.power);
    disc(g, X(v), y, 12 * z, alpha(C.ink, 0.25)); disc(g, X(v), y, 6.5 * z, C.ink, C.bg, 1.5); const last = n === 5 && p > 0.9;
    for (const [nm, x, on, c, k, up] of L) if (on) T(`${nm}  ${env.fact(S[k][0])}`, cl(x, 62, W - 62), up ? y - 25 * z : y + 20 * z, { at: up ? "t" : "b", d: 3, c, w: 700, raw: true, mw: 150 }); else if (n !== 3 || nm !== "VFE") T(nm, x, up ? y - 12 * z : y + 9 * z, { at: up ? "t" : "b", d: 1, c: last ? C.ink : old, raw: true, s: 12, bg: null });
    T(["أرضية", "هدف", "سقف", "سقف", "سقف", "سقف"][n], n ? W - 8 : W - 8, y0 + hb * 0.88, { at: "l", d: 0, c: n === 5 ? C.power : n === 1 ? C.hyd : C.accent, w: 700 });
    // names of the lit parts, and the gusts under the wing
    const N = (id, t, at, d, c = C.accent) => { const q = env.at(id, "R"); if (q) T(t, q[0], q[1], { at, d, c, lead: true }); };
    if (n === 0 || n === 2) N("wing_flaps", "القلّابات", "tb", 18 * z); if (n === 3) { N("elevator", "الرافع", "bt", 22 * z); N("front_spar", "العارضة الأمامية", "tb", 14 * z); }
    if (n === 4) { N("wing_strut", "الدعامة", "bt", 34 * z); const q = env.at("aileron", "R"), r = env.at("aileron", "L"); if (q && r) { for (const i of [0, 0.7, 1.4, 3.6, 4.3, 5]) { const t = i / 5, x = lerp(r[0], q[0], t), yy = lerp(r[1], q[1], t) + 5 * z, f = (p * 34 + i * 0.37) % 1, a = Math.sin(f * Math.PI); arrow(g, x, yy + (44 - 22 * f) * z, x, yy + (22 - 16 * f) * z, alpha(C.sys, a), 3 * z, 9 * z); } T("هبّات", r[0], r[1] + 46 * z, { at: "b", d: 3, c: C.sys }); } }
    if (n === 5) T("الطائرة كلها", W / 2, y0 - 6, { at: "t", d: 0, c: C.power, w: 700 });
  },
};
