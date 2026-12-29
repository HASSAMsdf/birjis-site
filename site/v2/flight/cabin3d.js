// The cabin round the pilot (cockpit3d.js builds it once): the padded glareshield over the panel, the windshield with its slim frame,
// the doors with their windows, the headliner with the lights and the speaker, visors, vents, belts, seats, carpet; and the pedestal's
// sides. Furniture only: nothing here is a control, nothing has a card. Sizes come from layout.js `cabin` (glare.js cabinRows:
// data/c172s-training-values.json ck.*, measured in the information manual's figures 6-6 and 7-2); what stands there and what it looks
// like is told in the manual's section 7 (doors and windows PDF 220-221, seats and belts 216-219, defroster and vents 251-253, the
// overhead console 249 and 261). Colours are UI constants: the manual does not name them.
import * as THREE from "three";
import { Soft, range, outline } from "./softgeo.js";
import { glareSurface, lerpRow } from "./glare.js";
import { SURF } from "./mats3d.js";

// cabin and hardware colours (UI)
export const CAB = { hood: "#17181a", carpet: "#53545a", firewall: "#1a1b1d", under: "#1e1f21", kick: "#55565a", wall: "#8f8f8d", wallUp: "#b9b6af", roof: "#cfccc5", trim: "#a9a7a1", seal: "#151618", post: "#a19f99",
  seat: "#6d6b68", seatSide: "#4b4a49", seatBase: "#2a2b2e", strap: "#232427", metal: "#a4a7ab", plastic: "#1f2022", lens: "#e9e6da", grille: "#0d0e0f", visor: "#8b8880", tunnel: "#4c4d52", pedSide: "#44474c",
  bezelSide: "#1c1e22", housing: "#121314", rim: "#1b1d21", hourBox: "#101113", bracket: "#2b2e33" };

const mix = (a, b, t) => a + (b - a) * t, smooth = (t) => t * t * (3 - 2 * t);
const HEAD = [0, 0.8, 0.8];   // a point inside the cabin: walls, floor and ceiling face it

export function buildCabin({ L, group, G, mats }) {
  const C = L.cabin, low = !mats.high, S = glareSurface(C), k = low ? 0.6 : 1;
  const shell = new Soft(k), fit = new Soft(low ? k : 0.82), glass = new Soft(k);   // the walls; what stands in the cabin (it casts the soft shadow); the windows
  const fw = C.firewallZ, D = C.door, dw = C.doorWin, rw = C.rearWin, [sideEnd, postLow, postTop] = C.wsSide, back = C.back;
  const yRoof = (z) => lerpRow(C.roof, z), ySide = (z) => Math.min(D.y1, yRoof(z) - 0.075), yFloor = (z) => lerpRow(C.floor, z);
  // the wall at z and y: narrower at the floor, a little narrower at the headliner
  const half = (z, y) => lerpRow(C.half, z) * (y < 0.7 ? 1 - 0.14 * (1 - y / 0.7) ** 1.4 : 1 - 0.035 * ((y - 0.7) / 0.385));
  const W = (sx, z, y, out = 0) => [sx * (half(z, y) + out), y, z];
  const n = (x) => shell.n(x);

  // ---- the glareshield: the top from the lip to the windshield, the soft roll of the lip, the padding under it down to the panel
  {
    const h = C.hood, r = h.roll / 2, zl = C.glareLip, m = low ? 44 : 64, at = range(m, (i) => S.rim(-1 + 2 * i)), prof = [];
    const topRow = (t) => at.map((q) => { const end = Math.abs(q.x) > h.half - 1e-4; return end ? [mix(q.x, Math.sign(q.x) * half(0, q.y), t), q.y, mix(zl - r, 0, t)] : [q.x, S.y(q.x, t), mix(zl - r, S.z(q.x, 1), t)]; });
    for (const t of low ? [1, 0.6, 0.25, 0.08] : [1, 0.8, 0.6, 0.4, 0.24, 0.12, 0.05]) prof.push(topRow(t));
    const roll = (d, z) => at.map((q) => [q.x - q.nx * d, q.y - q.ny * d, z]);
    for (const a of range(low ? 5 : 9, (t) => t * Math.PI)) prof.push(roll(r * (1 - Math.cos(a)), zl - r + r * Math.sin(a)));
    // the padding under the lip: thick over the panel, thin at the ends, where it follows the edge of the panel's face
    for (const [a, b, z] of [[0.003, 0.001, zl - 0.03], [0.014, -0.004, zl * 0.35], [0.04, -0.016, 0.0005]]) prof.push(at.map((q) => { const d = h.roll + mix(b, a, Math.abs(q.ny)); return [q.x - q.nx * d, q.y - q.ny * d, z]; }));
    fit.paint(CAB.hood, SURF.hood).rows(prof, { from: [0, 0.75, 0.02] });
    for (const i of [0, m]) fit.poly(prof.map((row) => [row[i][0], h.endY, row[i][2]]), [prof[0][i][0], 0, 0]);   // the ends, cut square
    // the defroster's outlets near the windshield, and the screen of the avionics fan
    const [dx, dl, dt] = C.defroster, on = (x, t, up) => [x, S.y(x, t) + up, mix(zl - r, S.z(x, 1), t)];
    for (const sx of [-1, 1]) {
      const slot = (grow, up) => range(8, (i) => range(3, (j) => on(sx * dx + (i - 0.5) * (dl + grow), dt + (j - 0.5) * (0.055 + grow * 4), up)));
      fit.paint(CAB.plastic, SURF.plastic).rows(slot(0.008, 0.002), { to: [0, 2, 0] }); fit.paint(CAB.grille, SURF.dark).rows(slot(0, 0.0032), { to: [0, 2, 0] });
      if (!low) for (let i = 1; i < 9; i++) fit.paint(CAB.plastic, SURF.plastic).rows([on(sx * dx + (i / 9 - 0.5) * dl - 0.0009, dt - 0.026, 0.0042), on(sx * dx + (i / 9 - 0.5) * dl + 0.0009, dt - 0.026, 0.0042)].map((p, q) => [p, on(sx * dx + (i / 9 - 0.5) * dl + (q ? 0.0009 : -0.0009), dt + 0.026, 0.0042)]), { to: [0, 2, 0] });
    }
    if (!low) { const c = on(0, 0.62, 0.0022), up = [0, 1, 0.12]; fit.paint(CAB.plastic, SURF.plastic).disc(c, 0.028, up, 22); fit.paint(CAB.grille, SURF.dark).disc([c[0], c[1] + 0.0012, c[2]], 0.024, up, 22); }
  }

  // the windshield's lower edge along the side wall, from beside the hood to the door post
  const sillAt = (z) => { const f = S.foot(C.halfW), t = Math.min(1, Math.max(0, (z - f[0]) / (postLow[0] - f[0]))); return mix(f[1], postLow[1], smooth(t)); };
  // ---- the windshield: one curved pane from door post to door post
  {
    const lowEdge = range(n(30), (u) => { const a = Math.abs(2 * u - 1), sx = Math.sign(2 * u - 1) || 1, q = 0.66; if (a <= q) { const x = C.halfW * (1 - (1 - a / q) ** 1.35) * sx, f = S.foot(x); return [x, f[1], f[0]]; }
      const z = mix(S.foot(C.halfW)[0], postLow[0], (a - q) / (1 - q)); return W(sx, z, sillAt(z)); });
    const bow = range(n(30), (u) => bowAt(dense(2 * u - 1)));
    glass.rows(range(low ? 4 : 7, (v) => lowEdge.map((p, i) => { const q = bow[i], b = Math.sin(Math.PI * v) * 0.05; return [mix(p[0], q[0], v), mix(p[1], q[1], v) + b * 0.6, mix(p[2], q[2], v) - b]; })), { from: HEAD });
    // its seal: the top of it is the line the pilot looks over (glare.js foot)
    shell.paint(CAB.seal, SURF.rubber).tube(lowEdge.map((p) => [p[0], p[1] - 0.005, p[2] + 0.004]), [0.007, 0.006], { seg: 6 });
    // its frame, one slim rounded strip: up the left door post, over the top, down the right one
    const post = (sx) => [[sx * (half(postLow[0], 0.6) - 0.002), 0.6, postLow[0] + 0.012], ...range(n(6), (v) => { const z = mix(postLow[0], postTop[0], v), y = mix(postLow[1] - 0.02, postTop[1], v); return [sx * (half(z, y) - 0.004), y, z + 0.01]; })];
    const over = range(n(34), (u) => { const p = bowAt(dense(2 * u - 1)); return [p[0] * 0.992, p[1] - 0.003, p[2] + 0.01]; });
    shell.paint(CAB.post, SURF.plastic).tube([...post(-1).slice(0, -1), ...over, ...post(1).reverse().slice(1)], [0.017, 0.011], { up: (p) => [p[0], p[1] - 0.85, p[2] - 0.85], seg: 12, e: 0.8 });
  }
  function dense(s) { return Math.sign(s) * (1 - (1 - Math.abs(s)) ** 1.6); }   // points closer together at the ends
  function bowAt(u) {   // the windshield's upper edge; u −1 … 1 of its half width
    const z = mix(C.roof[0][0], postTop[0], u * u), x = u * half(z, D.y1); return [x, ceiling(x, z), z];
  }
  function ceiling(x, z) { const y0 = ySide(z), u = Math.min(1, Math.abs(x) / half(z, y0)); return y0 + (yRoof(z) - y0) * (1 - u ** 2.6) ** (1 / 1.7); }

  // ---- the walls: under the windshield, the door and the rear side, each a frame round its window
  const ring = (sx, win, outer, { frame = CAB.wallUp } = {}) => {
    const c = win.reduce((a, p) => [a[0] + p[0] / win.length, a[1] + p[1] / win.length], [0, 0]);
    // where the line from the window's middle through its edge meets the wall's outer edge
    const hit = (p) => { const d = [p[0] - c[0], p[1] - c[1]]; let t = 9; for (let i = 0; i < outer.length; i++) { const a = outer[i], b = outer[(i + 1) % outer.length], e = [b[0] - a[0], b[1] - a[1]], den = d[0] * e[1] - d[1] * e[0]; if (Math.abs(den) < 1e-9) continue; const s = ((a[0] - c[0]) * e[1] - (a[1] - c[1]) * e[0]) / den, w = ((a[0] - c[0]) * d[1] - (a[1] - c[1]) * d[0]) / den; if (s > 0 && w > -1e-6 && w < 1 + 1e-6 && s < t) t = s; } return [c[0] + d[0] * t, c[1] + d[1] * t]; };
    const N = win.map((p, i) => { const a = win[(i + win.length - 1) % win.length], b = win[(i + 1) % win.length], e = [b[1] - a[1], a[0] - b[0]], l = Math.hypot(...e) || 1, s = (e[0] * (p[0] - c[0]) + e[1] * (p[1] - c[1])) < 0 ? -1 : 1; return [(s * e[0]) / l, (s * e[1]) / l]; });
    const at = (d, out) => win.map((p, i) => W(sx, p[0] + N[i][0] * d, p[1] + N[i][1] * d, out));
    shell.paint(CAB.seal, SURF.rubber).rows([at(-0.004, 0.02), at(0, 0.008), at(0.004, 0.001), at(0.007, 0)], { wrap: true, to: HEAD });
    shell.paint(CAB.trim, SURF.plastic).rows([at(0.007, 0), at(0.009, -0.006), at(0.015, -0.0085), at(0.024, -0.007), at(0.03, 0)], { wrap: true, to: HEAD });
    const far = win.map(hit); shell.paint(frame, SURF.plastic).rows([0, 0.5, 1].map((t) => win.map((p, i) => { const q = [p[0] + N[i][0] * 0.03, p[1] + N[i][1] * 0.03], w = far[i]; const a = [mix(q[0], w[0], t), mix(q[1], w[1], t)]; return W(sx, a[0], a[1]); })), { wrap: true, to: HEAD });
    glass.rows([win.map((p) => W(sx, p[0], p[1], 0.014)), win.map(() => W(sx, c[0], c[1], 0.014))], { wrap: true, to: HEAD });
  };
  const belt = 0.62, zd0 = D.z0, step = low ? 0.2 : 0.1, seg = 6;
  for (const sx of [-1, 1]) {
    // beside the footwell: the kick panel and the trim over it
    const zs = range(n(8), (t) => mix(fw, zd0, t)), topY = (z) => sillAt(z) + 0.001;
    const wallRows = (y0, y1, m, zz = zs) => range(m, (v) => zz.map((z) => { const a = typeof y0 === "function" ? y0(z) : y0, b = typeof y1 === "function" ? y1(z) : y1; return W(sx, z, mix(a, b, v)); }));
    shell.paint(CAB.kick, SURF.carpet).rows(wallRows(0, 0.34, 3), { to: HEAD });
    shell.paint(CAB.wall, SURF.plastic).rows(wallRows(0.34, topY, 3), { to: HEAD });
    // the door: its window, then the padded panel with the arm rest, the handle and the pocket
    const win = outline([[dw.z0, dw.y0], [dw.z0t, dw.y1], [dw.z1, dw.y1], [dw.z1, dw.y0]], dw.r, step, seg);
    ring(sx, win, [[zd0, belt], [postLow[0], postLow[1]], [postTop[0], postTop[1]], [D.z1, D.y1], [D.z1, belt]]);
    const zz = range(n(9), (t) => mix(zd0, D.z1, t));
    shell.paint(CAB.wall, SURF.leather).rows(range(3, (v) => zz.map((z) => W(sx, z, mix(0.4, belt, v), -0.012 * Math.sin(Math.PI * Math.min(1, v * 1.02))))), { to: HEAD });
    shell.paint(CAB.kick, SURF.carpet).rows(wallRows(yFloor, 0.4, 3, zz), { to: HEAD });
    shell.paint(CAB.trim, SURF.plastic).tube(zz.map((z) => W(sx, z, belt, -0.002)), [0.008, 0.012], { seg: 8 });
    // the gap at the door's front and rear edge (its upper edge lies under the headliner's trim)
    // under the belt it lies on the walls as they are drawn, flat between their rows, on the one that stands further into the cabin; its foot is in the carpet
    const lv = (a, b, m, out = () => 0) => range(m, (v) => [mix(a, b, v), out(v)]), bulge = (v) => -0.012 * Math.sin(Math.PI * Math.min(1, v * 1.02));
    const seam = (z, ...walls) => {
      const rows = walls.map((w) => w.map(([y, o]) => [y, half(z, y) + o])), ys = [...new Set(rows.flat().map((r) => r[0]))].filter((y) => y >= yFloor(z) && y <= belt).sort((a, b) => a - b);
      return ys.map((y) => [sx * (Math.min(...rows.map((r) => lerpRow(r, y))) - 0.0005), y, z]);
    };
    const doorRows = (z) => [...lv(yFloor(z), 0.4, 3), ...lv(0.4, belt, 3, bulge)];
    const up = (edge) => edge.flatMap((p, i) => (i ? range(4, (t) => [mix(edge[i - 1][0], p[0], t), mix(edge[i - 1][1], p[1], t)]).slice(1) : [p])).map((p) => W(sx, p[0], p[1], -0.0015));
    for (const gap of [
      [...seam(zd0, doorRows(zd0), [...lv(0, 0.34, 3), ...lv(0.34, topY(zd0), 3)]), ...up([[zd0, belt], [zd0, postLow[1] - 0.03], [postTop[0] + 0.012, D.y1 - 0.02]]).slice(1)],
      [...seam(D.z1, doorRows(D.z1), [...lv(yFloor(D.z1) - 0.01, 0.4, 2), ...lv(0.4, belt, 1)]), ...up([[D.z1, belt], [D.z1, D.y1 - 0.02]]).slice(1)],
    ]) shell.paint(CAB.seal, SURF.rubber).tube(gap, [0.0035, 0.0035], { seg: 5, up: [0.3, 0.2, 1], caps: false });
    door(sx);
    // behind the door: the rear window, the lower panel
    const rear = outline([[rw.z0, rw.y0], [rw.z0, rw.y1], [mix(rw.z0, rw.z1, 0.55), rw.y1 - 0.012], [rw.z1, mix(rw.y0, rw.y1, 0.32)], [rw.z1 - 0.07, rw.y0 + 0.01]], 0.06, step, seg);
    const zt = [D.z1, 1.45, 1.65, back.z0], zr = range(n(8), (t) => mix(D.z1, back.z1, t));
    ring(sx, rear, [[D.z1, belt], [D.z1, D.y1], ...zt.slice(1).map((z) => [z, ySide(z)]), [back.z1, back.y1 - 0.03], [back.z1, belt]]);
    shell.paint(CAB.wall, SURF.plastic).rows(wallRows(0.4, belt, 1, zr), { to: HEAD }); shell.paint(CAB.kick, SURF.carpet).rows(wallRows((z) => yFloor(z) - 0.01, 0.4, 2, zr), { to: HEAD });
    // the strip from the side's upper edge over the rear window's frame
    shell.paint(CAB.wallUp, SURF.plastic).rows([zr.map((z) => W(sx, z, z < back.z0 ? ySide(z) - 0.004 : mix(ySide(back.z0), back.y1 - 0.03, (z - back.z0) / (back.z1 - back.z0)))), zr.map((z) => { const p = z < back.z0 ? ySide(z) : mix(back.y0 - 0.02, back.y1, (z - back.z0) / (back.z1 - back.z0)); return [sx * (z < back.z0 ? half(z, p) : 0.34), p, z]; })], { to: HEAD });
  }

  // ---- overhead: the headliner, the rear window, the bulkhead; under foot: the carpet
  shell.paint(CAB.roof, SURF.cloth).rows(range(n(12), (t) => { const row = range(n(20), (s) => { const u = dense(2 * s - 1), f = bowAt(u), z = mix(f[2], back.z0, t), x = u * half(z, ySide(z)); return t === 0 ? f : [x, ceiling(x, z), z]; }), skirt = (p) => [p[0] * 1.012, p[1] - 0.02, p[2]]; return [skirt(row[0]), ...row, skirt(row[row.length - 1])]; }), { to: HEAD });
  {
    const pane = outline([[-0.33, 0], [-0.3, 1], [0.3, 1], [0.33, 0]].map(([x, v]) => [x, v * 0.55]), 0.06, 0.2, seg), P = (x, v, o = 0) => { const t = 1 - v / 0.55; return [x, mix(back.y0, back.y1, t) + o, mix(back.z0, back.z1, t) + o]; };
    glass.rows([pane.map((p) => P(p[0], p[1] * 0.94 + 0.016, 0.005)), pane.map(() => P(0, 0.27, 0.005))], { wrap: true, to: HEAD });
    shell.paint(CAB.wallUp, SURF.plastic).rows([pane.map((p) => P(p[0], p[1] * 0.94 + 0.016)), pane.map((p) => P(Math.sign(p[0]) * 0.36, p[1] > 0.275 ? 0.55 : 0))], { wrap: true, to: HEAD });
    const zb = back.z1, hb = half(zb, 0.5);
    shell.paint(CAB.wall, SURF.carpet).rows([[[-hb, 0.1, zb], [hb, 0.1, zb]], [[-hb, back.y1, zb], [hb, back.y1, zb]]], { to: HEAD });
    shell.paint(CAB.carpet, SURF.carpet).rows(range(n(16), (t) => { const z = mix(fw, zb, t); return range(6, (s) => [(2 * s - 1) * half(z, 0.01), yFloor(z), z]); }), { to: HEAD });
    shell.paint(CAB.firewall, SURF.paint).rows([[[-0.5, 0, fw], [0.5, 0, fw]], [[-0.5, 0.7, fw], [0.5, 0.7, fw]]], { to: HEAD });
    shell.paint(CAB.under, SURF.dark).rows([[[-C.halfW, C.yB, fw], [C.halfW, C.yB, fw]], [[-C.halfW, C.yB, C.zB], [C.halfW, C.yB, C.zB]]], { to: [0, -1, 0] });
  }
  overhead(); pedestal(); for (const sx of [-1, 1]) frontSeat(sx); rearSeat();

  // ---- the furniture
  function door(sx) {
    const [hz, hy, len] = C.handle, x = (z, y, o) => W(sx, z, y, -o), ax = [[0, 0, 1], [0, 1, 0], [1, 0, 0]];
    // the arm rest, the handle in front of it (one piece with it in this aircraft), its recessed plate
    fit.paint(CAB.seatSide, SURF.leather).pill(x(hz + 0.05 + len / 2, hy - 0.055, 0.03), [len / 2, 0.022, 0.034], { e: [0.45, 0.3], ax, seg: [22, 8] });
    fit.paint(CAB.plastic, SURF.plastic).pill(x(hz - 0.01, hy - 0.045, 0.008), [0.06, 0.038, 0.014], { e: [0.3, 0.3], ax, seg: [18, 6] });
    fit.paint(CAB.metal, SURF.metal).tube([[0, -0.012], [0, 0.034], [0.03, 0.046], [0.075, 0.048], [0.112, 0.046]].map(([a, o]) => x(hz - 0.035 + a, hy - 0.04 + a * 0.05, o)), [0.0055, 0.011], { up: [0, 1, 0], seg: 8 });
    // the pocket low on the door, and the latch of the window that opens
    fit.paint(CAB.kick, SURF.leather).pill(x(0.72, 0.23, 0.008), [0.17, 0.085, 0.02], { e: [0.35, 0.25], ax, seg: [20, 8] });
    const zl = mix(dw.z0, dw.z1, 0.5); fit.paint(CAB.plastic, SURF.plastic).pill(x(zl, dw.y0 - 0.012, 0.01), [0.024, 0.011, 0.008], { e: [0.3, 0.3], ax, seg: [14, 6] }).pill(x(zl + 0.012, dw.y0 + 0.008, 0.02), [0.006, 0.02, 0.005], { e: [0.4, 0.4], ax, seg: [10, 6] });
    // the outlet low on the side wall, the vent near the windshield's upper corner
    const nose = (c, r, d) => {
      fit.paint(CAB.plastic, SURF.plastic).lathe(c, d, [[1.12, -0.3], [1.12, 0.16], [1.02, 0.3], [0.98, 0.62], [0.9, 0.72], [0.8, 0.66], [0.72, 0.2]].map((q) => [q[0] * r, q[1] * r]), low ? 24 : 32);   // round close to the eye, on a phone too
      const at = (h) => { const l = Math.hypot(...d); return c.map((v, i) => v + (d[i] / l) * h * r); };
      fit.paint(CAB.grille, SURF.dark).disc(at(0.22), r * 0.74, d, 24); fit.paint(CAB.plastic, SURF.plastic).lathe(at(0.22), d, [[0.34, 0], [0.34, 0.2], [0.24, 0.28], [0, 0.3]].map((q) => [q[0] * r, q[1] * r]), low ? 18 : 24);
    };
    const [vx, vy, vz, vr] = C.vent, d = [-sx * 0.45, -0.5, 0.74], c = [sx * vx, vy + 0.012, vz];
    fit.paint(CAB.post, SURF.plastic).tube([[0.034, 0.05, -0.06], [0.026, 0.034, -0.04], [0.012, 0.014, -0.016]].map((q) => [c[0] + sx * q[0], c[1] + q[1], c[2] + q[2]]), [vr * 1.5, vr * 1.35], { up: [0, 1, 0.4], seg: 32 }); nose(c, vr, d);
    nose(W(sx, 0.13, 0.42, -0.002), 0.024, [-sx, 0, 0]);
  }

  function overhead() {
    const [oz, ow, ol, ot] = C.overhead, y = yRoof(oz) - ot * 0.35;
    fit.paint(CAB.wallUp, SURF.plastic).pill([0, y, oz], [ow / 2, ot / 2, ol / 2], { e: [0.35, 0.3], seg: [30, 10] });
    const yb = y - ot / 2;
    // the two lights that turn in their sockets, their switch between them, the speaker's grille behind
    for (const sx of [-1, 1]) {
      const c = [sx * ow * 0.27, yb + 0.004, oz - ol * 0.24]; fit.paint(CAB.plastic, SURF.plastic).pill(c, [0.027, 0.012, 0.027], { e: [0.8, 1], seg: [18, 8] });
      fit.paint(CAB.lens, SURF.smooth).pill([c[0] + sx * 0.003, c[1] - 0.007, c[2] - 0.004], [0.016, 0.008, 0.016], { e: [0.9, 1], seg: [16, 6] });
    }
    fit.paint(CAB.plastic, SURF.plastic).pill([0, yb, oz - ol * 0.26], [0.008, 0.005, 0.008], { e: [0.4, 1], seg: [10, 4] });
    const g = [0, yb - 0.001, oz + ol * 0.2]; fit.paint(CAB.trim, SURF.plastic).disc([g[0], g[1] + 0.0005, g[2]], 0.058, [0, -1, 0], 28); fit.paint(CAB.grille, SURF.dark);
    if (low) fit.disc([g[0], g[1] - 0.0006, g[2]], 0.05, [0, -1, 0], 24); else for (let q = 0; q < 61; q++) { const r = 0.0068 * Math.sqrt(q), a = q * 2.399963; fit.disc([g[0] + r * Math.cos(a), g[1] - 0.0006, g[2] + r * Math.sin(a)], 0.0023, [0, -1, 0], 6); }
    // the two sun visors, up
    const [vz, vx, vw, vd] = C.visor;
    for (const sx of [-1, 1]) {
      const y0 = ceiling(vx + vw * 0.32, vz) - 0.012, tilt = -Math.sign(sx) * 0.14, ax = [[Math.cos(tilt), Math.sin(tilt), 0], [-Math.sin(tilt), Math.cos(tilt), 0], [0, -0.16, 0.987]];
      fit.paint(CAB.visor, SURF.cloth).pill([sx * vx, y0 - 0.006, vz + vd / 2], [vw / 2, 0.0075, vd / 2], { e: [0.55, 0.22], ax, seg: [28, 6] });
      fit.paint(CAB.metal, SURF.metal).tube([[sx * mix(vx - vw / 2 - 0.02, vx + vw * 0.3, 0.25), mix(ceiling(vx - vw / 2, vz) - 0.012, y0 + 0.006, 0.25), vz + 0.012], [sx * (vx + vw * 0.3), y0 + 0.006, vz + 0.012]], [0.003, 0.003], { seg: 6 });
    }
  }

  function pedestal() {
    const [x0, x1] = C.pedX, tH = C.tunnelH, z0 = C.pedEndZ, z1 = C.seat.z + C.seat.depth / 2 + 0.08;
    for (const [px, to] of [[x0, [-9, 0.3, 0.2]], [x1, [9, 0.3, 0.2]]]) fit.paint(CAB.pedSide, SURF.paint).poly(C.pedSide.map(([z, y]) => [px, y, z]), to);
    // the tunnel between the seats, carpeted, its edges round
    const r = 0.018, sec = [[x0, 0], [x0, tH - r], ...range(4, (t) => [x0 + r * (1 - Math.cos((t * Math.PI) / 2)), tH - r * (1 - Math.sin((t * Math.PI) / 2))]).slice(1), ...range(4, (t) => [x1 - r * (1 - Math.sin((t * Math.PI) / 2)), tH - r * (1 - Math.cos((t * Math.PI) / 2))]), [x1, 0]];
    fit.paint(CAB.tunnel, SURF.carpet).rows([z0, mix(z0, z1, 0.5), z1].map((z) => sec.map(([x, y]) => [x, y, z])), { from: [(x0 + x1) / 2, 0, mix(z0, z1, 0.5)] });
    for (const [z, to] of [[z0, -9], [z1, 9]]) fit.poly(sec.map(([x, y]) => [x, y, z]), [0, 0, to]);
  }

  // a front seat: the base with its rails, the cushion with its bolsters and seams, the back leaning aft, the head rest, the belts
  function frontSeat(sx) {
    const s = C.seat, x = sx * s.x, w = s.w / 2, d = s.depth / 2, zc = s.z, top = s.cushionY, t = s.cushionT, inner = -sx;
    for (const q of [-1, 1]) { fit.paint(CAB.metal, SURF.metal).pill([x + q * w * 0.62, 0.012, zc + 0.02], [0.011, 0.012, d + 0.1], { e: [0.2, 0.2], seg: [8, 4] }); fit.paint(CAB.seatBase, SURF.paint).pill([x + q * w * 0.62, 0.095, zc], [0.014, 0.08, d * 0.86], { e: [0.2, 0.2], seg: [12, 4] }); }
    fit.paint(CAB.seatBase, SURF.plastic).pill([x, top - t - 0.012, zc], [w * 0.9, 0.024, d * 0.92], { e: [0.3, 0.25], seg: [20, 6] });
    const leather = SURF.leather, puff = (m) => (q) => [q[0], q[1] * m, q[2]];
    fit.paint(CAB.seat, leather).pill([x, top - t / 2 - 0.004, zc], [w * 0.8, t / 2, d], { e: [0.42, 0.28], seg: [34, 12], warp: (q) => { const f = q[2] / d; return [q[0], q[1] + 0.02 * smooth(Math.max(0, -f)) - (q[1] > 0 ? 0.006 * Math.cos(Math.min(1, Math.abs(q[2] + 0.02) / 0.03) * Math.PI / 2) : 0), q[2]]; }, tint: (p) => 1 - 0.35 * Math.exp(-(((p[2] - zc + 0.02) / 0.006) ** 2)) });
    for (const q of [-1, 1]) fit.paint(CAB.seatSide, leather).pill([x + q * w * 0.86, top - t / 2 + 0.006, zc], [w * 0.2, t / 2 + 0.004, d], { e: [0.75, 0.4], seg: [26, 12], warp: (p) => [p[0], p[1] + 0.02 * smooth(Math.max(0, -p[2] / d)), p[2]] });
    void puff;
    // the back: narrower at the shoulders, leaning
    const lean = 0.2, hb = (s.backY - top + 0.06) / 2, cb = [x, top - 0.05 + hb * Math.cos(lean), zc + d - 0.02 + hb * Math.sin(lean)], ax = [[1, 0, 0], [0, 0, 1], [0, 1, 0]].map((a) => { const [, y, z] = a; return [a[0], y * Math.cos(lean) - z * Math.sin(lean), y * Math.sin(lean) + z * Math.cos(lean)]; });   // local z up the back, local y out of its rear
    const taper = (q) => [q[0] * (1 - 0.2 * smooth(Math.max(0, q[2] / hb))), q[1] - 0.012 * Math.cos((q[2] / hb) * 1.2), q[2]];
    fit.paint(CAB.seat, leather).pill(cb, [w * 0.74, 0.045, hb], { e: [0.45, 0.3], ax, seg: [34, 12], warp: taper, tint: (p) => 1 - 0.35 * Math.exp(-(((p[1] - top - 0.3) / 0.006) ** 2)) });
    for (const q of [-1, 1]) fit.paint(CAB.seatSide, leather).pill(cb, [w * 0.19, 0.056, hb], { e: [0.75, 0.4], ax, seg: [22, 12], warp: (p) => { const r = taper([p[0] + q * w * 0.8, p[1], p[2] * 0.9 - hb * 0.08]); return [r[0], r[1] - 0.006, r[2]]; } });
    const on = (u, v, o) => [0, 1, 2].map((i) => cb[i] + ax[0][i] * u + ax[2][i] * v + ax[1][i] * o);
    for (const q of [-1, 1]) fit.paint(CAB.metal, SURF.metal).tube([on(q * 0.05, hb - 0.02, 0), on(q * 0.05, hb + 0.05, 0)], [0.005, 0.005], { up: [1, 0, 0], seg: 7, caps: false });
    const hh = (s.headY - s.backY) / 2 - 0.004; fit.paint(CAB.seat, leather).pill(on(0, hb + 0.03 + hh, -0.012), [0.125, 0.045, hh], { e: [0.6, 0.45], ax, seg: [26, 10] });
    // the belt: from the reel over the middle of the cabin down over the inner shoulder, across the back to the lap, the buckle inboard
    const [rx, rz] = C.reel, reel = [inner * -rx, yRoof(rz) - 0.012, rz], sh = on(inner * w * 0.52, hb * 0.93, -0.05);
    fit.paint(CAB.plastic, SURF.plastic).pill(reel, [0.026, 0.016, 0.034], { e: [0.35, 0.35], seg: [14, 6] });
    const strap = (pts, up) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "centripetal"); fit.paint(CAB.strap, SURF.strap).tube(c.getPoints(n(18)).map((v) => v.toArray()), [0.023, 0.0011], { up, seg: 6, e: 0.6 }); };
    strap([[reel[0], reel[1] - 0.012, reel[2]], [mix(reel[0], sh[0], 0.6), mix(reel[1], sh[1], 0.7), mix(reel[2], sh[2], 0.5)], [sh[0], sh[1] + 0.03, sh[2] + 0.004], on(inner * w * 0.36, hb * 0.55, -0.058), on(inner * -w * 0.2, -hb * 0.3, -0.055), on(-inner * w * 0.86, -hb * 0.72, -0.075)], [0, 0.2, 1]);
    strap([[x - inner * w * 0.98, top - 0.06, zc + d * 0.7], [x - inner * w * 0.8, top + 0.03, zc + d * 0.55], [x - inner * w * 0.2, top + 0.012, zc + d * 0.35], [x + inner * w * 0.62, top + 0.026, zc + d * 0.45]], [0, 1, 0]);
    fit.paint(CAB.metal, SURF.metal).pill([x + inner * w * 0.72, top + 0.028, zc + d * 0.47], [0.03, 0.005, 0.021], { e: [0.3, 0.3], seg: [12, 5] }); fit.paint(CAB.plastic, SURF.plastic).pill([x + inner * w * 1.02, top - 0.005, zc + d * 0.55], [0.02, 0.042, 0.016], { e: [0.35, 0.35], seg: [12, 6] });
  }

  function rearSeat() {
    const r = C.rearSeat, w = r.w / 2 - 0.03, y0 = yFloor(r.z), d = 0.23;
    fit.paint(CAB.seatBase, SURF.carpet).pill([0, (y0 + r.cushionY - 0.12) / 2, r.z], [w * 0.94, (r.cushionY - 0.12 - y0) / 2 + 0.02, d * 0.85], { e: [0.2, 0.2], seg: [16, 5] });
    fit.paint(CAB.seat, SURF.leather).pill([0, r.cushionY - 0.065, r.z], [w, 0.065, d], { e: [0.45, 0.22], seg: [40, 10], tint: (p) => 1 - 0.35 * Math.exp(-((p[0] / 0.007) ** 2)) });
    const lean = 0.22, hb = (r.backY - r.cushionY + 0.05) / 2, ax = [[1, 0, 0], [0, -Math.sin(lean), Math.cos(lean)], [0, Math.cos(lean), Math.sin(lean)]];
    for (const q of [-1, 1]) {
      const cb = [q * w * 0.5, r.cushionY - 0.05 + hb * Math.cos(lean), r.z + d + 0.02 + hb * Math.sin(lean)]; fit.paint(CAB.seat, SURF.leather).pill(cb, [w * 0.495, 0.055, hb], { e: [0.5, 0.28], ax, seg: [30, 10] });
      fit.paint(CAB.seat, SURF.leather).pill([cb[0], r.backY + 0.055, cb[2] + 0.075], [0.12, 0.045, 0.045], { e: [0.6, 0.5], seg: [20, 8] });
      fit.paint(CAB.strap, SURF.strap).tube([W(q, r.z + 0.24, ySide(r.z + 0.24) - 0.03, -0.012), [q * w * 0.72, r.backY + 0.02, r.z + d + 0.03], [q * w * 0.45, r.cushionY + 0.18, r.z + d - 0.04], [q * w * 0.12, r.cushionY + 0.01, r.z + d - 0.06]], [0.023, 0.0012], { up: [0, 0.2, 1], seg: 6, e: 0.6 });
    }
  }

  const add = (g, mat, name) => { const m = new THREE.Mesh(G(g.geometry()), mat); m.name = name; group.add(m); return m; };
  const mShell = add(shell, mats.cabin, "cabin"), mFit = add(fit, mats.cabin, "cabin-furniture"), mGlass = add(glass, mats.glass, "glass");
  mGlass.renderOrder = 2; mFit.renderOrder = 1; mShell.renderOrder = 2;   // what hides the walls first: their hidden parts are not shaded
  mats.casts(mFit); mFit.receiveShadow = mShell.receiveShadow = true;
  return { shell: mShell, furniture: mFit, glass: mGlass };
}
