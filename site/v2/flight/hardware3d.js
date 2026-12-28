// The fixed hardware on the panel's face (cockpit3d.js builds it once): the sides of the display bezels with their rounded, chamfered
// edge and the lip round each screen, the audio panel's frame, the screws of the panel, the housings of the small instruments, and per
// variant the rims of the standby gauges or the frame of the standby display. No control is drawn here (parts3d.js), no paint (layout.js).
//   buildHardware({ L, G, mats, low, depth, housing }) → { common, variants: { "2017-2022", "2023+" } } meshes for the cockpit's group
//     depth    how far the bezels stand off the panel (ck.bezel_depth); housing { id: depth in metres } the boxes behind small instruments
//   bezelFace(r, rx)  the flat part of a bezel inside its chamfer, as [x, y, w, h, corner] in the panel's units: the panel's paint is on it
import * as THREE from "three";
import { BEZELS } from "./layout.js";
import { Soft, range } from "./softgeo.js";
import { CAB } from "./cabin3d.js";
import { SURF } from "./mats3d.js";
import { glareSurface } from "./glare.js";

const CHAMFER = 5;    // UI: the chamfer's width in panel units (2.5 mm)
export const bezelFace = ([x, y, w, h], rx) => [x + CHAMFER, y + CHAMFER, w - 2 * CHAMFER, h - 2 * CHAMFER, Math.max(3, rx - CHAMFER)];
const BLACK = [0.62, 0, 1, 0.45];   // moulded plastic with a fine grain (mats3d.js SURF)

export function buildHardware({ L, G, mats, depth, housing }) {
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
    const c = Math.min(chamfer, dep / s * 0.85), rows = [loop(r, rx, -1.2, 0), loop(r, rx, 0, 0.0009), ...round.map((t) => loop(r, rx, c * (1 - Math.cos((t * Math.PI) / 2)), dep - c * s * (1 - Math.sin((t * Math.PI) / 2))))];
    if (cap) { const m = at(r[0] + r[2] / 2, r[1] + r[3] / 2, dep); rows.push(rows[rows.length - 1].map(() => m)); }
    const mid = at(r[0] + r[2] / 2, r[1] + r[3] / 2, -0.02); g.rows(rows, { wrap: true, from: mid });
  }
  // the thin raised lip round a screen
  const lip = (g, r) => g.rows([loop(r, 6, -5, depth + 0.0001), loop(r, 6, -3.8, depth + 0.0009), loop(r, 6, -1.4, depth + 0.0011), loop(r, 6, 0.4, depth + 0.0002)], { wrap: true, to: at(r[0] + r[2] / 2, r[1] + r[3] / 2, 1) });
  // a screw with its washer: a low dome with a cross in it
  function screw(g, u, v, z, r = 0.0034) {
    const p = at(u, v, z); g.paint("#7d8085", SURF.metal).rows([0, 0.5, 1].map((t) => range(low ? 8 : 14, (a) => { const q = r * [1.42, 1.36, 1.02][Math.round(t * 2)]; return [p[0] + q * Math.cos(a * 2 * Math.PI), p[1] + q * Math.sin(a * 2 * Math.PI), z + [0, 0.0007, 0.0009][Math.round(t * 2)]]; })), { to: [p[0], p[1], 1] });
    g.paint("#4a4c50", SURF.metal).pill([p[0], p[1], z + 0.0007], [r, r * 0.45, r], { e: [0.7, 1], ax: [[1, 0, 0], [0, 0, 1], [0, 1, 0]], seg: [low ? 8 : 14, 5] });
    if (low) return; const a = (u * 7 + v * 13) % 1.5, w = r * 0.62, t = r * 0.13, zz = z + 0.0007 + r * 0.46;
    g.paint("#0a0b0c", SURF.dark); for (const b of [a, a + Math.PI / 2]) { const c = Math.cos(b), q = Math.sin(b); g.poly([[w, t], [-w, t], [-w, -t], [w, -t]].map(([i, j]) => [p[0] + i * c - j * q, p[1] + i * q + j * c, zz]), [p[0], p[1], 1]); }
  }

  const mesh = (g, name) => { const m = new THREE.Mesh(G(g.geometry()), mats.cabin); m.name = name; m.receiveShadow = true; return m; };
  const common = new Soft(low ? 0.6 : 1);
  common.paint(CAB.bezelSide, BLACK); for (const b of BEZELS) if (!b.variant) frame(common, b.r, b.rx, depth);
  common.paint(CAB.rim, SURF.smooth); for (const id of ["pfd", "mfd"]) { const c = L.byId.get(id); if (c && c.screen) lip(common, c.screen); }
  for (const [id, d] of Object.entries(housing)) { const c = L.byId.get(id); if (!c) continue; const [u, v, w, h] = L.rect(c); common.paint(id === "hour_meter" ? CAB.hourBox : CAB.housing, BLACK); frame(common, [u - w / 2, v - h / 2, w, h], id === "hour_meter" ? 4 : 9, d, { chamfer: id === "hour_meter" ? 3 : 7, cap: true }); }
  // the panel's screws: along its edges and between the units, but never on a control or a frame (the places are an estimate from the
  // photograph, Figure 7-2; the controls' places decide)
  const S = glareSurface(L.cabin), busy = [...BEZELS.map((b) => [b.r[0] + b.r[2] / 2, b.r[1] + b.r[3] / 2, b.r[2], b.r[3]]), ...L.rows.filter((c) => c.at && c.art !== "yoke").flatMap((c) => [L.rect(c), c.also_at && L.rect(c, 1)]).filter(Boolean)];
  for (const [u, v] of [[70, 44], [335, 44], [640, 44], [960, 44], [1290, 44], [1480, 70], [16, 230], [16, 420], [16, 600], [16, 735], [1584, 230], [1584, 420], [1584, 600], [1584, 735], [645, 560], [1385, 560], [420, 742], [1180, 742]]) {
    if (busy.some((r) => Math.abs(u - r[0]) < r[2] / 2 + 14 && Math.abs(v - r[1]) < r[3] / 2 + 14)) continue;
    const p = at(u, v, 0); if (p[1] > S.y(p[0], 0) - 0.05) continue; screw(common, u, v, 0);
  }
  const rims = new Soft(low ? 0.6 : 1), std = new Soft(low ? 0.6 : 1), nr = low ? 28 : 48;
  for (const c of L.rows) if (c.art === "gauge") {
    const [u, v, w] = L.rect(c), p = at(u, v, 0), R = (w / 2 + 7) * s, ring = (r, z) => Array.from({ length: nr }, (_, j) => [p[0] + r * Math.cos((2 * Math.PI * j) / nr), p[1] + r * Math.sin((2 * Math.PI * j) / nr), z]);
    rims.paint(CAB.rim, BLACK).rows([[R + 0.0008, 0], [R, 0.0012], [R - 0.0002, depth - 0.0016], [R - 0.0008, depth], [R - 0.0022, depth + 0.0006], [w / 2 * s + 0.0004, depth + 0.0004], [w / 2 * s - 0.0006, depth + 0.0003]].map(([r, z]) => ring(r, z)), { wrap: true, to: [p[0], p[1], 1] });
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = (w / 2 + 9) * 0.78; screw(rims, u + a * (q + 4), v + b * (q + 4), 0, 0.0026); }
  }
  const g275 = BEZELS.find((b) => b.variant === "2023+");
  if (g275) { std.paint(CAB.rim, BLACK); frame(std, g275.r, g275.rx, depth, { cap: true }); const c = L.byId.get("gi275"); if (c && c.screen) { std.paint(CAB.housing, SURF.smooth); lip(std, c.screen); } }
  return { common: mesh(common, "hardware"), variants: { "2017-2022": mesh(rims, "hardware-2017-2022"), "2023+": mesh(std, "hardware-2023+") } };
}
