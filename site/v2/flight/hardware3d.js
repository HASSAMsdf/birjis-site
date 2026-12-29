// The fixed hardware on the panel's face (cockpit3d.js builds it once): the sides of the display bezels with their rounded, chamfered
// edge and the lip round each screen, the audio panel's frame, the housings of the small instruments, and per variant the rims of the
// standby gauges or the frame of the standby display; and the sides of the panel's own plates (panelpaint.js EDGES). No control is drawn
// here (parts3d.js), no paint and no screw (panelpaint.js).
//   buildHardware({ L, G, mats, depth, housing, onPlane }) → { common, variants: { "2017-2022", "2023+" } } meshes for the cockpit's group
//     onPlane(region, u, v, z) → the point z metres off that part of the panel
//     depth    how far the bezels stand off the panel (ck.bezel_depth); housing { id: depth in metres } the boxes behind small instruments
// A bezel's face with its paint is cockpit3d.js's (its rectangle in BEZELS, depth off the panel); its edge is worked round the outside of it.
import * as THREE from "three";
import { BEZELS, COL, handlePivot } from "./layout.js";
import { Soft } from "./softgeo.js";
import { CAB } from "./cabin3d.js";
import { SURF } from "./mats3d.js";

const CHAMFER = 4;    // UI: the rounded edge's width in panel units (2 mm)
const BLACK = [0.62, 0, 1, 0.45];   // moulded plastic with a fine grain (mats3d.js SURF)

export function buildHardware({ L, G, mats, depth, housing, onPlane }) {
  const low = !mats.high, s = L.s, at = (u, v, z) => { const p = L.toCockpit(u, v, "upper").p; return [p[0], p[1], z]; };
  // a ring of points on a rounded rectangle, `d` panel units inside it, at height z
  const loop = ([x, y, w, h], r, d, z, seg = low ? 3 : 6) => {
    const X = x + d, Y = y + d, Wd = w - 2 * d, H = h - 2 * d, R = Math.max(1, r - d), out = [];
    for (const [cx, cy, a0] of [[X + Wd - R, Y + R, -90], [X + Wd - R, Y + H - R, 0], [X + R, Y + H - R, 90], [X + R, Y + R, 180]]) for (let i = 0; i <= seg; i++) { const a = ((a0 + (90 * i) / seg) * Math.PI) / 180; out.push(at(cx + Math.cos(a) * R, cy + Math.sin(a) * R, z)); }
    return out;
  };
  const round = low ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1];
  // the frame's outside: up the side, round the edge, to where the face begins; bright where the edge catches the light is the light's work
  function frame(g, r, rx, dep, { chamfer = CHAMFER, cap = false } = {}) {
    const c = Math.min(chamfer, dep / s * 0.85), rows = [loop(r, rx, -c - 1.2, 0), loop(r, rx, -c, 0.0009), ...round.map((t) => loop(r, rx, -c * Math.cos((t * Math.PI) / 2), dep - c * s * (1 - Math.sin((t * Math.PI) / 2))))];
    if (cap) { const m = at(r[0] + r[2] / 2, r[1] + r[3] / 2, dep); rows.push(rows[rows.length - 1].map(() => m)); }
    const mid = at(r[0] + r[2] / 2, r[1] + r[3] / 2, -0.02); g.rows(rows, { wrap: true, from: mid });
  }
  // the thin raised lip round a screen
  const lip = (g, r) => g.rows([loop(r, 6, -5, depth + 0.0001), loop(r, 6, -3.8, depth + 0.0009), loop(r, 6, -1.4, depth + 0.0011), loop(r, 6, 0.4, depth + 0.0002)], { wrap: true, to: at(r[0] + r[2] / 2, r[1] + r[3] / 2, 1) });

  const mesh = (g, name) => { const m = new THREE.Mesh(G(g.geometry()), mats.cabin); m.name = name; m.receiveShadow = true; return m; };
  const common = new Soft(low ? 0.6 : 1);
  common.paint(CAB.bezelSide, BLACK); for (const b of BEZELS) if (!b.variant) frame(common, b.r, b.rx, depth);
  common.paint(CAB.rim, SURF.smooth); for (const id of ["pfd", "mfd"]) { const c = L.byId.get(id); if (c && c.screen) lip(common, c.screen); }
  for (const [id, d] of Object.entries(housing)) { const c = L.byId.get(id); if (!c) continue; const [u, v, w, h] = L.rect(c); common.paint(id === "hour_meter" ? CAB.hourBox : CAB.housing, BLACK); frame(common, [u - w / 2, v - h / 2, w, h], id === "hour_meter" ? 4 : 9, d, { chamfer: id === "hour_meter" ? 3 : 7, cap: true }); }
  // the plates screwed on the panel: their sides, down to its face
  common.paint(COL.panel, SURF.paint);
  for (const e of L.edges) if (!e.bezel) {
    const n = e.pts.length, m = e.pts.reduce((q, p) => [q[0] + p[0] / n, q[1] + p[1] / n], [0, 0]);
    common.rows([0, e.lift].map((z) => e.pts.map((p) => onPlane(e.region, p[0], p[1], z))), { wrap: true, from: onPlane(e.region, m[0], m[1], 0) });
  }
  // what the parking brake's handle hangs from, under the panel: a bracket that narrows down to its pivot at the right end (Figure 7-2 item 35)
  { const c = L.byId.get("parking_brake"), r = c && L.rect(c); if (r) {
    const p = r[0] + handlePivot(r[2], r[3]), ring = (z) => [[-0.5, 1.1], [0.3, 1.1], [0.07, -0.3], [-0.12, -0.3]].map(([q, k]) => onPlane("band", p + r[2] * q, r[1] - r[3] * k, z)), mid = onPlane("band", p, r[1] - r[3] * 0.5, -0.008);
    common.paint(CAB.bracket, BLACK).rows([-0.014, -0.002].map(ring), { wrap: true, from: mid }); common.poly(ring(-0.002), onPlane("band", p, r[1], 1));
  } }
  const rims = new Soft(low ? 0.6 : 1), std = new Soft(low ? 0.6 : 1), nr = low ? 28 : 48;
  for (const c of L.rows) if (c.art === "gauge") {
    const [u, v, w] = L.rect(c), p = at(u, v, 0), R = (w / 2 + 7) * s, ring = (r, z) => Array.from({ length: nr }, (_, j) => [p[0] + r * Math.cos((2 * Math.PI * j) / nr), p[1] + r * Math.sin((2 * Math.PI * j) / nr), z]);
    rims.paint(CAB.rim, BLACK).rows([[R + 0.0008, 0], [R, 0.0012], [R - 0.0002, depth - 0.0016], [R - 0.0008, depth], [R - 0.0022, depth + 0.0006], [w / 2 * s + 0.0004, depth + 0.0004], [w / 2 * s - 0.0006, depth + 0.0003]].map(([r, z]) => ring(r, z)), { wrap: true, to: [p[0], p[1], 1] });
  }
  const g275 = BEZELS.find((b) => b.variant === "2023+");
  if (g275) { std.paint(CAB.rim, BLACK); frame(std, g275.r, g275.rx, depth, { cap: true }); const c = L.byId.get("gi275"); if (c && c.screen) { std.paint(CAB.housing, SURF.smooth); lip(std, c.screen); } }
  return { common: mesh(common, "hardware"), variants: { "2017-2022": mesh(rims, "hardware-2017-2022"), "2023+": mesh(std, "hardware-2023+") } };
}
