// The 3D cockpit's moving parts (cockpit3d.js instances them and moves them by sys.sw / sys.out): the unit shapes of the knobs,
// breakers, wheels and caps, the yokes and the pedals. The yoke's and the pedal's parts are also their pick and occlusion boxes.
import * as THREE from "three";
import { GB, prim, lin, M } from "./geo3d.js";

const sideRidge = (segs, lo, hi) => (c, nn) => { if (Math.abs(nn[2]) > 0.9) return nn[2] > 0 ? 1 : 0.45; const a = Math.atan2(c[1], c[0]); return Math.floor(((a + Math.PI) / (2 * Math.PI)) * segs) % 2 ? lo : hi; };
// unit kinds: knob (z 0..1, r 0.5, ridged), wheel (axis x, ribbed), breaker (z −0.5..0.5, white collar below 0), shaft, box, lamp disc
export const KIND_GEO = {
  knob: () => prim(new THREE.CylinderGeometry(0.5, 0.5, 1, 24, 1).rotateX(Math.PI / 2).translate(0, 0, 0.5), sideRidge(24, 0.8, 1)),
  wheel: () => prim(new THREE.CylinderGeometry(0.5, 0.5, 1, 32, 1).rotateZ(-Math.PI / 2), (c, nn) => (Math.abs(nn[0]) > 0.9 ? 0.55 : Math.floor(((Math.atan2(c[2], c[1]) + Math.PI) / (2 * Math.PI)) * 32) % 2 ? 0.45 : 1)),
  breaker: () => prim(new THREE.CylinderGeometry(0.5, 0.5, 1, 16, 2).rotateX(Math.PI / 2), (c, nn) => (Math.abs(nn[2]) > 0.9 ? (nn[2] > 0 ? 0.09 : 0.05) : c[2] < 0 ? 0.92 : 0.1)),
  shaft: () => prim(new THREE.CylinderGeometry(0.5, 0.5, 1, 10, 1).rotateX(Math.PI / 2).translate(0, 0, 0.5)),
  mark: () => prim(new THREE.BoxGeometry(1, 1, 1)),
  lamp: () => new THREE.CircleGeometry(0.5, 20),
};
// the textured cap: unit box (x, y −0.5..0.5, z 0..1); top face uv 0..1 (instanced uvRect picks the painted rect), sides sample
// just inside the top face's edge (the cap's rim colour) and are darker
export function capGeometry() {
  const gb = new GB({ uv: true }), S = [0.62, 0.62, 0.62], e = 0.08, a = e, b = 1 - e;
  const x0 = -0.5, x1 = 0.5, y0 = -0.5, y1 = 0.5;
  gb.quad([x0, y0, 1], [x1, y0, 1], [x1, y1, 1], [x0, y1, 1], [1, 1, 1], [[0, 0], [1, 0], [1, 1], [0, 1]]);
  gb.quad([x0, y0, 0], [x1, y0, 0], [x1, y0, 1], [x0, y0, 1], S, [[a, a], [b, a], [b, a], [a, a]]);
  gb.quad([x1, y0, 0], [x1, y1, 0], [x1, y1, 1], [x1, y0, 1], S, [[b, a], [b, b], [b, b], [b, a]]);
  gb.quad([x1, y1, 0], [x0, y1, 0], [x0, y1, 1], [x1, y1, 1], S, [[b, b], [a, b], [a, b], [b, b]]);
  gb.quad([x0, y1, 0], [x0, y0, 0], [x0, y0, 1], [x0, y1, 1], S, [[a, b], [a, a], [a, a], [a, b]]);
  return gb.geometry();
}
// the yoke: hub, bar and two horns around the wheel's centre (x right, y up, z towards the pilot); its parts are also the pick
// and occlusion boxes (the space between the horns stays open)
const AX = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
// a beam from a to b (square section t) as a part: centre, size along its own axes (z = along the beam)
function beamPart(a, b, t, col) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), z = d.map((x) => x / L);
  let x = Math.abs(z[1]) < 0.9 ? [z[2], 0, -z[0]] : [1, 0, 0]; const lx = Math.hypot(...x); x = x.map((q) => q / lx);
  const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  return { c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], s: [t, t, L], ax: [x, y, z], col };
}
export function yokeParts(W, Hh, g, hub) {
  const parts = [{ c: [0, 0, 0], s: hub, ax: AX, col: "#2e3035" }, beamPart([-(W / 2 - 1.6 * g), -0.012, -0.002], [W / 2 - 1.6 * g, -0.012, -0.002], g * 1.3, "#1b1c1f")];
  for (const sx of [-1, 1]) {
    parts.push(beamPart([sx * (W / 2 - 2.2 * g), -0.012, -0.002], [sx * (W / 2 - 0.6 * g), 0.012, -0.002], g * 1.4, "#1b1c1f"));
    parts.push(beamPart([sx * (W / 2 - 0.8 * g), 0.004, -0.002], [sx * (W / 2 - 0.2 * g), Hh - 0.015, -0.006], g * 1.6, "#1b1c1f"));
  }
  return parts;
}
// a pedal: hinge at the plate's bottom (x right, y up the plate, z towards the pilot); the arm goes up and forward to its pivot
export function pedalParts(w, h, arm) {
  return [
    { c: [0, h / 2, 0], s: [w, h, 0.012], ax: AX, col: "#7c8087", pick: true },
    ...[0.3, 0.5, 0.7].map((f) => ({ c: [0, h * f, 0.0065], s: [w * 0.8, 0.008, 0.002], ax: AX, col: "#2c2e32" })),
    beamPart([0, h * 0.9, -0.004], [0, h + arm[0], -arm[1]], 0.016, "#2a2c30"),
  ];
}
export const partsGeometry = (parts) => { const gb = new GB(); for (const p of parts) gb.box(p.c, p.s, lin(p.col), p.ax || AX); return gb.geometry(); };
export const partMatrix = (p) => { const m = M().makeBasis(new THREE.Vector3(...p.ax[0]), new THREE.Vector3(...p.ax[1]), new THREE.Vector3(...p.ax[2])); m.setPosition(p.c[0], p.c[1], p.c[2]); return m; };
export const posOnly = (g) => { const n = new THREE.BufferGeometry(); n.setAttribute("position", (g.index ? g.toNonIndexed() : g).attributes.position.clone()); return n; };

