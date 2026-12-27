// The four environments of the Cessna viewer as light. Each one is a small scene made of code (a gradient dome and a few lamps),
// rendered once through PMREMGenerator.fromScene into the image-based lighting of that environment: no image file, nothing fetched.
// Colours are linear; a lamp is a plain surface whose colour is above 1 (the generator renders without tone mapping).
import * as THREE from "three";

const lamp = (r, g, b, k) => { const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); m.color.setRGB(r * k, g * k, b * k); return m; };
function panel(s, m, w, h, [x, y, z], rx = 0, ry = 0) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); s.add(p); }
// a dome whose colour runs through the stops [t, [r, g, b]] from straight down (t = 0) over the horizon (0.5) to straight up (1)
function dome(s, stops, r = 60) {
  const g = new THREE.SphereGeometry(r, 32, 24), p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const t = Math.acos(Math.max(-1, Math.min(1, -p.getY(i) / r))) / Math.PI; let k = 0; while (k < stops.length - 2 && t > stops[k + 1][0]) k++;
    const [t0, a] = stops[k], [t1, b] = stops[k + 1], u = Math.min(1, Math.max(0, (t - t0) / (t1 - t0))); for (let j = 0; j < 3; j++) c[i * 3 + j] = a[j] + (b[j] - a[j]) * u; }
  g.setAttribute("color", new THREE.BufferAttribute(c, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
}
const SCENES = {
  // the plain pale backdrop the page opens with: an even day-lit room, a wide softbox overhead and the key on the camera's side
  light(s) {
    dome(s, [[0, [0.34, 0.35, 0.37]], [0.45, [0.5, 0.52, 0.55]], [0.52, [0.72, 0.76, 0.82]], [1, [0.85, 0.9, 0.98]]]);
    panel(s, lamp(1, 0.99, 0.97, 3), 20, 10, [0, 15, 0], Math.PI / 2);
    panel(s, lamp(1, 0.97, 0.92, 3), 12, 7, [8, 8, -18]);
  },
  // a dark photo studio: a wide softbox overhead, a key on the camera's side, a cool strip behind, a weak fill
  studio(s) {
    dome(s, [[0, [0.26, 0.26, 0.275]], [0.3, [0.15, 0.15, 0.16]], [0.47, [0.035, 0.036, 0.04]], [0.54, [0.04, 0.042, 0.05]], [1, [0.075, 0.078, 0.09]]]);   // below the horizon: the floor under the softbox throws light back up, so the undersides are not black
    panel(s, lamp(1, 0.985, 0.96, 7), 20, 10, [0, 15, 0], Math.PI / 2);
    panel(s, lamp(1, 0.96, 0.9, 6), 12, 7, [8, 8, -18]);
    panel(s, lamp(0.82, 0.9, 1, 5), 3, 12, [-20, 7, 7], 0, Math.PI / 2);
    panel(s, lamp(1, 1, 1, 1.2), 14, 5, [2, 4, 19]);
  },
  // a hangar: grey walls and a concrete floor, five lamp strips under the roof (the ones drawn in the scene), daylight through the open door
  hangar(s) {
    const wall = new THREE.MeshBasicMaterial({ side: THREE.BackSide }), roof = wall.clone(), floor = wall.clone(); wall.color.setRGB(0.11, 0.115, 0.125); roof.color.setRGB(0.05, 0.052, 0.058); floor.color.setRGB(0.2, 0.2, 0.19);
    const room = new THREE.Mesh(new THREE.BoxGeometry(44, 11, 34), [wall, wall, roof, floor, wall, wall]); room.position.y = 4.3; s.add(room);
    for (let i = -2; i <= 2; i++) panel(s, lamp(1, 0.95, 0.84, 16), 0.9, 10, [i * 6, 9.6, 0], Math.PI / 2);
    panel(s, lamp(0.8, 0.9, 1, 3.2), 16, 7, [21.8, 3, 0], 0, Math.PI / 2);
  },
  // in the air: a blue sky that pales to the horizon, haze and far ground below, and the sun
  sky(s) {
    dome(s, [[0, [0.09, 0.11, 0.1]], [0.4, [0.26, 0.31, 0.3]], [0.495, [0.95, 1.08, 1.2]], [0.53, [1.1, 1.3, 1.6]], [0.62, [0.62, 0.86, 1.4]], [0.8, [0.26, 0.48, 1.05]], [1, [0.12, 0.27, 0.8]]]);
    const sun = new THREE.Mesh(new THREE.SphereGeometry(2.4, 16, 12), lamp(1, 0.94, 0.82, 260)); sun.position.set(...ENVS.sky.sun[2]).setLength(52); s.add(sun);
  },
};
// what the viewer sets with each environment: the strength of its image-based light, a soft sky/ground light [sky, ground, strength]
// and the one direct light [colour, strength, where it comes from]
export const ENVS = {
  light: { ibl: 0.42, hemi: [0xffffff, 0x8a93a0, 0.2], sun: [0xfff8ee, 1.5, [5, 9, -6]] },
  studio: { ibl: 0.45, hemi: [0xdfe8ff, 0x20242b, 0.15], sun: [0xffffff, 1.2, [5, 9, -6]] },
  hangar: { ibl: 0.5, hemi: [0xfff1dc, 0x2a2c30, 0.15], sun: [0xfff0da, 0.8, [1.5, 10, -2.5]] },
  sky: { ibl: 0.5, hemi: [0xbfd9ff, 0x4a5a52, 0.15], sun: [0xfff3df, 2, [6, 10, -7]] },
};
// the environment map of one environment; the little scene is thrown away after the one render
export function makeEnv(pmrem, kind) {
  const s = new THREE.Scene(); SCENES[kind](s);
  const rt = pmrem.fromScene(s, 0.035, 0.1, 100, { position: new THREE.Vector3(0, 1.2, 0) });
  s.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [].concat(o.material)) m.dispose(); });
  return rt;
}
