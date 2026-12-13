// Procedural Cessna 172S for Birjis (original geometry written in code: no third-party model, no logos, no registration marks).
// Every one of the 100 teaching parts of content/catalog/parts.json is an Object3D named with its part_id
// (userData: {part_id, system, explode:[x,y,z], schematic}). Internal parts (spars, ribs, cables, engine internals, fuel lines…)
// are schematic and hidden until X-ray / systems / cutaway / the engine lab. Units: metres, +X forward, +Y up, +Z right.
// Proportions are approximate and for teaching only (dimensions are needs_review in content/facts).
import * as THREE from "three";
import { mergeGeometries } from "three-v2/examples/jsm/utils/BufferGeometryUtils.js";

export const SYS = { structure: "#8A9BA7", cabin: "#C9B48A", tail: "#8A9BA7", controls: "#5FA4EA", gear: "#A98AE0", engine: "#9AA3AD", oil: "#D9822B", fuel: "#E0A642", induction: "#3CC4C6", ignition: "#F0705F", prop: "#B8BEC6", electrical: "#6FA8FF", instruments: "#52C28A" };
const GROUP_SYS = { A: "structure", B: "cabin", C: "tail", D: "controls", E: "gear", F: "engine", G: "oil", H: "fuel", I: "induction", J: "ignition", K: "prop", L: "electrical", M: "instruments" };

export function materials() {
  const m = {
    paint: new THREE.MeshStandardMaterial({ color: 0xf4f5f7, roughness: 0.32, metalness: 0.05, name: "paint" }),
    stripe: new THREE.MeshStandardMaterial({ color: 0xffb23e, roughness: 0.35, metalness: 0.05, name: "stripe" }),
    stripe2: new THREE.MeshStandardMaterial({ color: 0x1b2433, roughness: 0.4, metalness: 0.05, name: "stripe2" }),
    glass: new THREE.MeshStandardMaterial({ color: 0x223040, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.38, depthWrite: false, name: "glass" }),
    metal: new THREE.MeshStandardMaterial({ color: 0xc3c8ce, roughness: 0.3, metalness: 1, name: "metal" }),                 // bare aluminium and steel
    dark: new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.55, metalness: 0.3, name: "dark" }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x121214, roughness: 0.93, metalness: 0, name: "rubber" }),              // tyres
    interior: new THREE.MeshStandardMaterial({ color: 0x4a4f57, roughness: 0.8, metalness: 0.05, name: "interior" }),
    seat: new THREE.MeshStandardMaterial({ color: 0x3b3430, roughness: 0.85, name: "seat" }),
    panel: new THREE.MeshStandardMaterial({ color: 0x1d2024, roughness: 0.6, metalness: 0.2, name: "panel" }),
    screen: new THREE.MeshStandardMaterial({ color: 0x0b1a2a, emissive: 0x0d3b66, emissiveIntensity: 0.6, roughness: 0.2, name: "screen" }),
    prop: new THREE.MeshStandardMaterial({ color: 0xa7adb5, roughness: 0.36, metalness: 0.9, name: "prop" }),                // the propeller: brushed aluminium
    exhaust: new THREE.MeshStandardMaterial({ color: 0x7a6a5c, roughness: 0.48, metalness: 0.9, name: "exhaust" }),          // heat-stained steel
    tip: new THREE.MeshStandardMaterial({ color: 0xf0705f, roughness: 0.4, name: "tip" }),
  };
  for (const [k, c] of Object.entries(SYS)) m["sys_" + k] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.35, name: "sys_" + k });
  return m;
}

// ---- geometry helpers
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function superEllipse(n, hw, hh, e = 2.6, a0 = 0, a1 = Math.PI * 2) {   // points around a rounded-rect section
  const pts = []; for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n, c = Math.cos(a), s = Math.sin(a);
    pts.push([Math.sign(c) * Math.abs(c) ** (2 / e) * hw, Math.sign(s) * Math.abs(s) ** (2 / e) * hh]); } return pts;
}
// loft of sections {x, hw, top, bot} along X; optional angle range (for window / windshield patches) and outward offset
export function loft(sections, { seg = 28, a0 = 0, a1 = Math.PI * 2, grow = 0, closeEnds = true, e = 2.6 } = {}) {
  const pos = [], idx = [], ring = seg + 1;
  sections.forEach((s) => { const hh = (s.top - s.bot) / 2, cy = (s.top + s.bot) / 2;
    for (const [z, y] of superEllipse(seg, s.hw + grow, hh + grow, s.e || e, a0, a1)) pos.push(s.x, cy + y, z); });
  for (let i = 0; i < sections.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * ring + j, b = a + ring; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  if (closeEnds && a1 - a0 >= Math.PI * 2 - 1e-6) for (const [si, flip] of [[0, true], [sections.length - 1, false]]) {
    const s = sections[si], c = pos.length / 3; pos.push(s.x, (s.top + s.bot) / 2, 0);
    for (let j = 0; j < seg; j++) { const a = si * ring + j; flip ? idx.push(c, a + 1, a) : idx.push(c, a, a + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// interpolate the fuselage section at x (for placing things on the skin)
export function sectionAt(S, x) { for (let i = 0; i < S.length - 1; i++) { const a = S[i], b = S[i + 1]; if ((x <= a.x && x >= b.x) || (x >= a.x && x <= b.x)) { const t = (x - a.x) / (b.x - a.x || 1); return { x, hw: a.hw + (b.hw - a.hw) * t, top: a.top + (b.top - a.top) * t, bot: a.bot + (b.bot - a.bot) * t }; } } return S[S.length - 1]; }
// cambered airfoil (generic teaching profile; the real 172 section type is needs_review) as [x,y] from 0..1 chord, upper then lower
function airfoil(n = 18, t = 0.12, m = 0.02, p = 0.4) {
  const up = [], lo = [];
  for (let i = 0; i <= n; i++) { const x = 0.5 * (1 - Math.cos((Math.PI * i) / n));
    const yt = 5 * t * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
    const yc = x < p ? (m / (p * p)) * (2 * p * x - x * x) : (m / ((1 - p) ** 2)) * (1 - 2 * p + 2 * p * x - x * x);
    up.push([x, yc + yt]); lo.push([x, yc - yt]); }
  return { up, lo };
}
// wing-like surface between spanwise stations {z, xle, y, c}, chord fraction c0..c1 (0 = leading edge), closed shell
export function wingLoft(stations, { c0 = 0, c1 = 1, t = 0.12, m = 0.02, n = 16, side = 1 } = {}) {
  const af = airfoil(n, t, m), sample = (arr) => { const out = []; for (let i = 0; i <= n; i++) { const u = c0 + ((c1 - c0) * i) / n;
      let k = arr.findIndex((p) => p[0] >= u); if (k <= 0) k = 1; const a = arr[k - 1], b = arr[k]; out.push([u, a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0] || 1)]); } return out; };
  const up = sample(af.up), lo = sample(af.lo), loop = [...up, ...lo.slice().reverse()];
  const pos = [], idx = [], L = loop.length;
  for (const s of stations) for (const [u, y] of loop) pos.push(s.xle - u * s.c, s.y + y * s.c, s.z * side);
  for (let i = 0; i < stations.length - 1; i++) for (let j = 0; j < L - 1; j++) { const a = i * L + j, b = a + L; side > 0 ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1); }
  for (const [si, flip] of [[0, side > 0], [stations.length - 1, side < 0]]) { const base = si * L, c = pos.length / 3, s = stations[si];
    pos.push(s.xle - ((c0 + c1) / 2) * s.c, s.y, s.z * side); for (let j = 0; j < L - 1; j++) flip ? idx.push(c, base + j + 1, base + j) : idx.push(c, base + j, base + j + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (r1, r2, h, s = 16) => new THREE.CylinderGeometry(r1, r2, h, s);
const tube = (pts, r = 0.012, s = 48) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), s, r, 8, false);
const at = (g, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz)); return g.clone().applyMatrix4(m); };
const merge = (gs) => { const ok = gs.filter(Boolean).map((g) => (g.index ? g.toNonIndexed() : g)); ok.forEach((g) => { for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k); if (!g.attributes.normal) g.computeVertexNormals(); }); return mergeGeometries(ok, false); };

// ---- the airplane
export const FUSE = [
  { x: 2.62, hw: 0.29, top: 1.30, bot: 0.82, e: 2.1 }, { x: 2.45, hw: 0.42, top: 1.40, bot: 0.70, e: 2.3 }, { x: 2.1, hw: 0.5, top: 1.47, bot: 0.62 }, { x: 1.55, hw: 0.53, top: 1.52, bot: 0.57 },
  { x: 1.1, hw: 0.56, top: 1.72, bot: 0.53 }, { x: 0.82, hw: 0.565, top: 1.86, bot: 0.52 }, { x: -0.95, hw: 0.555, top: 1.86, bot: 0.53 }, { x: -1.7, hw: 0.47, top: 1.74, bot: 0.63 },
  { x: -2.6, hw: 0.33, top: 1.47, bot: 0.80 }, { x: -3.8, hw: 0.2, top: 1.25, bot: 0.96 }, { x: -5.0, hw: 0.09, top: 1.15, bot: 1.03 }, { x: -5.55, hw: 0.035, top: 1.11, bot: 1.07, e: 2 },
];
const WING_Y = 1.93;
export const CYL = [[-0.2, 1], [-0.07, -1], [0.07, 1], [0.2, -1]];   // engine cylinders [x, side]: horizontally opposed, staggered
const WST = (side) => [{ z: 0.56, xle: 0.62, y: WING_Y, c: 1.63 }, { z: 2.65, xle: 0.62, y: WING_Y + 0.06, c: 1.63 }, { z: 5.3, xle: 0.45, y: WING_Y + 0.16, c: 1.12 }];
const chordAt = (z) => { const s = WST(1); if (z <= s[1].z) return { xle: s[0].xle, c: s[0].c, y: s[0].y + ((s[1].y - s[0].y) * (z - s[0].z)) / (s[1].z - s[0].z) };
  const t = (z - s[1].z) / (s[2].z - s[1].z); return { xle: s[1].xle + (s[2].xle - s[1].xle) * t, c: s[1].c + (s[2].c - s[1].c) * t, y: s[1].y + (s[2].y - s[1].y) * t }; };
const span = (z0, z1, n = 2) => Array.from({ length: n + 1 }, (_, i) => { const z = z0 + ((z1 - z0) * i) / n, c = chordAt(z); return { z, ...c }; });

export function buildC172() {
  const M = materials(), root = new THREE.Group(); root.name = "c172";
  const parts = new Map();
  const part = (id, meshes, o = {}) => {
    const g = new THREE.Group(); g.name = id; g.userData = { part_id: id, system: o.system, explode: o.explode || [0, 0, 0], schematic: !!o.schematic, internal: !!o.internal };
    for (const [geo, mat, name] of meshes) { if (!geo) continue; const me = new THREE.Mesh(geo, mat); me.name = name || id + "_mesh"; me.castShadow = !o.internal; g.add(me); }
    if (o.pos) g.position.set(...o.pos); (o.parent || root).add(g); parts.set(id, g); return g; };
  const sys = (id) => M["sys_" + id];

  // ===== A. airframe
  const fuseG = loft(FUSE.slice(3), { seg: 36 });
  part("fuselage", [[fuseG, M.paint], [loft(FUSE.slice(5, 10).map((s) => ({ ...s, top: s.bot + 0.13, hw: s.hw + 0.004 })), { seg: 36, a0: Math.PI * 1.05, a1: Math.PI * 1.95, closeEnds: false }), M.stripe2, "belly_stripe"],
    [loft(FUSE.slice(6, 11).map((s) => ({ ...s, hw: s.hw + 0.006 })), { seg: 36, a0: -0.18, a1: 0.18, closeEnds: false, grow: 0.004 }), M.stripe, "side_stripe_r"],
    [loft(FUSE.slice(6, 11).map((s) => ({ ...s, hw: s.hw + 0.006 })), { seg: 36, a0: Math.PI - 0.18, a1: Math.PI + 0.18, closeEnds: false, grow: 0.004 }), M.stripe, "side_stripe_l"]],
    { system: "structure", explode: [0, 0, 0] });
  const wingParts = [];
  for (const side of [1, -1]) {
    const S = side > 0 ? "_r" : "_l";
    wingParts.push([merge([wingLoft(span(0.56, 0.66, 1), { side }), wingLoft(span(0.66, 2.92), { side, c1: 0.74 }), wingLoft(span(2.92, 3.1, 1), { side }), wingLoft(span(3.1, 5.05), { side, c1: 0.76 }), wingLoft(span(5.05, 5.3, 1), { side })]), M.paint, "wing_skin" + S]);
  }
  const wing = part("wing", [], { system: "structure", explode: [0, 0.35, 0] });
  part("wing_skin", wingParts, { system: "structure", parent: wing });
  // spars, ribs (schematic, inside the wing)
  const sparG = (frac, h) => merge([1, -1].map((s) => { const a = chordAt(0.6), b = chordAt(5.2); const g = tube([[a.xle - frac * a.c, a.y + 0.02, 0.6 * s], [b.xle - frac * b.c, b.y + 0.02, 5.2 * s]], h, 8); return g; }));
  part("front_spar", [[sparG(0.24, 0.035), sys("structure")]], { system: "structure", schematic: true, internal: true, parent: wing });
  part("rear_spar", [[sparG(0.7, 0.028), sys("structure")]], { system: "structure", schematic: true, internal: true, parent: wing });
  const ribs = []; for (const s of [1, -1]) for (let z = 0.8; z < 5.2; z += 0.42) { const c = chordAt(z); ribs.push(at(box(c.c * 0.9, 0.12 * c.c * 0.8, 0.012), c.xle - c.c * 0.47, c.y + 0.015, z * s)); }
  part("wing_rib", [[merge(ribs), sys("structure")]], { system: "structure", schematic: true, internal: true, parent: wing });
  part("wingtip", [[merge([1, -1].map((s) => { const c = chordAt(5.3); return at(new THREE.SphereGeometry(0.5, 16, 8, 0, Math.PI), c.xle - c.c / 2, c.y + 0.01, 5.3 * s, 0, s > 0 ? 0 : Math.PI, 0, c.c, 0.075, 0.18); })), M.paint]], { system: "structure", explode: [0, 0, 0.3], parent: wing });
  // struts: fuselage lower side to the wing
  const strutPts = (s) => [[-0.05, 0.66, 0.5 * s], [0.05, WING_Y - 0.02, 3.0 * s]];
  part("wing_strut", [[merge([1, -1].map((s) => { const [a, b] = strutPts(s); const d = V(...b).sub(V(...a)); const g = cyl(0.035, 0.035, d.length(), 10).scale(1, 1, 2.2); const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q)); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return g; })), M.paint]], { system: "structure", explode: [0, -0.2, 0] });
  part("tailcone_bulkhead", [[merge([-2.6, -3.8, -5.0].map((x) => { const s = sectionAt(FUSE, x); return at(new THREE.TorusGeometry(1, 0.035 / Math.max(s.hw, 0.1), 6, 24), x, (s.top + s.bot) / 2, 0, 0, Math.PI / 2, 0, 1, (s.top - s.bot) / 2 * 0.96, s.hw * 0.96); })), sys("structure")]], { system: "structure", schematic: true, internal: true });
  part("stringer", [[merge([0.6, 1.4, 2.2, 3.0, 3.8, 4.6, 5.4].map((a) => tube(FUSE.slice(4).map((s) => { const hh = (s.top - s.bot) / 2, c = Math.cos(a), sn = Math.sin(a); return [s.x, (s.top + s.bot) / 2 + Math.sign(sn) * Math.abs(sn) ** (2 / 2.6) * hh * 0.97, Math.sign(c) * Math.abs(c) ** (2 / 2.6) * s.hw * 0.97]; }), 0.008, 32))), sys("structure")]], { system: "structure", schematic: true, internal: true });
  part("firewall", [[at(new THREE.CircleGeometry(1, 28), 1.53, 1.05, 0, 0, Math.PI / 2, 0, 1, 0.46, 0.5), sys("structure")]], { system: "structure", internal: true, explode: [0.2, 0, 0] });
  const mountT = []; for (const y of [0.78, 1.32]) for (const z of [-0.32, 0.32]) mountT.push(tube([[1.53, y, z], [1.82, 1.05, z * 0.6]], 0.012, 6));
  part("engine_mount", [[merge(mountT), sys("engine")]], { system: "engine", internal: true, explode: [0.6, 0, 0] });

  // ===== B. doors, windows, cabin
  part("windshield", [[loft([sectionAt(FUSE, 1.5), sectionAt(FUSE, 1.25), sectionAt(FUSE, 1.0), sectionAt(FUSE, 0.86)], { seg: 24, a0: Math.PI * 0.5 - 1.15, a1: Math.PI * 0.5 + 1.15, grow: 0.006, closeEnds: false }), M.glass]], { system: "cabin", explode: [0.25, 0.25, 0] });
  const winSide = (a0, a1) => loft([sectionAt(FUSE, 0.78), sectionAt(FUSE, 0.0), sectionAt(FUSE, -0.75)], { seg: 8, a0, a1, grow: 0.006, closeEnds: false });
  part("cabin_door", [[merge([winSide(0.22, 0.95), winSide(Math.PI - 0.95, Math.PI - 0.22)]), M.glass, "door_windows"], [merge([1, -1].map((s) => at(box(1.05, 0.04, 0.01), 0.05, 1.02, (0.565 + 0.004) * s))), M.dark, "door_seams"]], { system: "cabin", explode: [0, 0, 0.35] });
  part("baggage_compartment", [[at(box(0.9, 0.55, 0.85), -1.35, 0.95, 0), sys("cabin")]], { system: "cabin", internal: true, explode: [-0.2, 0.3, 0] });
  const seat = (x, z) => merge([at(box(0.45, 0.1, 0.45), x, 0.82, z), at(box(0.1, 0.62, 0.45), x - 0.24, 1.13, z, 0, 0, -0.18)]);
  part("seats_rails", [[merge([seat(0.15, -0.26), seat(0.15, 0.26), seat(-0.7, 0), at(box(0.7, 0.025, 0.03), 0.2, 0.66, -0.26), at(box(0.7, 0.025, 0.03), 0.2, 0.66, 0.26)]), M.seat]], { system: "cabin", internal: true, explode: [0, 0.4, 0] });
  part("safety_belts", [[merge([-0.26, 0.26].map((z) => merge([tube([[-0.06, 1.42, z - 0.15], [0.05, 1.12, z], [0.1, 0.92, z + 0.16]], 0.012, 10), tube([[0.08, 0.9, z - 0.2], [0.08, 0.9, z + 0.2]], 0.01, 6)]))), sys("cabin")]], { system: "cabin", internal: true, explode: [0, 0.45, 0] });
  // instrument panel area (cockpit parts live on it)
  const panelX = 1.18;
  root.add(Object.assign(new THREE.Mesh(at(box(0.06, 0.4, 1.0), panelX, 1.38, 0), M.panel), { name: "panel_body" }));
  part("g1000_displays_gi275", [[merge([at(box(0.012, 0.21, 0.28), panelX - 0.035, 1.42, -0.27), at(box(0.012, 0.21, 0.28), panelX - 0.035, 1.42, 0.2), at(box(0.012, 0.08, 0.08), panelX - 0.035, 1.42, -0.04)]), M.screen]], { system: "instruments", explode: [-0.3, 0.2, 0] });
  part("control_lock", [[at(box(0.18, 0.025, 0.025), panelX - 0.1, 1.3, -0.3), M.tip]], { system: "controls", internal: true, explode: [-0.3, 0, 0] });
  part("cabin_heat_air_controls", [[merge([0.06, 0.12].map((z) => at(cyl(0.012, 0.012, 0.04, 8), panelX - 0.05, 1.22, z, 0, 0, Math.PI / 2))), M.metal]], { system: "cabin", internal: true });
  part("defroster_outlets", [[merge([-0.3, 0.3].map((z) => at(box(0.04, 0.012, 0.2), 1.12, 1.585, z))), M.dark]], { system: "cabin", internal: true });

  // ===== C. tail
  const hst = (side) => wingLoft([{ z: 0.06, xle: -4.62, y: 1.12, c: 0.86 }, { z: 1.7, xle: -4.75, y: 1.12, c: 0.62 }], { side, c1: 0.6, t: 0.09, m: 0 });
  const tail = new THREE.Group(); tail.name = "tail_group"; root.add(tail);
  part("horizontal_stabilizer", [[merge([hst(1), hst(-1)]), M.paint]], { system: "tail", explode: [-0.4, 0, 0], parent: tail });
  // elevator: hinged at the stabilizer's rear (pivot group on the hinge line)
  const eHinge = -4.62 - 0.86 * 0.6, elev = part("elevator", [], { system: "tail", explode: [-0.7, 0, 0], parent: tail, pos: [eHinge, 1.12, 0] });
  const eGeo = (side) => wingLoft([{ z: 0.06, xle: -4.62, y: 1.12, c: 0.86 }, { z: 1.7, xle: -4.75, y: 1.12, c: 0.62 }], { side, c0: 0.6, t: 0.09, m: 0 }).translate(-eHinge, -1.12, 0);
  elev.add(Object.assign(new THREE.Mesh(merge([eGeo(1), eGeo(-1)]), M.paint), { name: "elevator_mesh" })); elev.userData.hinge = "z";
  part("elevator_trim_tab", [[at(box(0.12, 0.012, 0.42), -0.32, 0, 0.42), M.stripe]], { system: "controls", explode: [-0.2, 0, 0.1], parent: elev });
  const vfin = [{ z: 1.13, xle: -4.05, y: 0, c: 1.42 }, { z: 2.62, xle: -5.0, y: 0, c: 0.62 }];   // z = height here; turned upright below
  const vG = (c0, c1) => { const g = wingLoft(vfin, { c0, c1, t: 0.1, m: 0 }); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getZ(i), z = p.getY(i); p.setXYZ(i, p.getX(i), y, z); } g.computeVertexNormals(); return g; };
  const dorsal = loft([{ x: -3.3, hw: 0.04, top: 1.36, bot: 1.3 }, { x: -3.8, hw: 0.05, top: 1.55, bot: 1.2 }, { x: -4.1, hw: 0.055, top: 1.72, bot: 1.15 }], { seg: 10 });
  part("vertical_stabilizer", [[merge([vG(0, 0.66), dorsal]), M.paint], [vG(0.66, 0.66 + 0.0001) && null, M.paint]], { system: "tail", explode: [-0.4, 0.3, 0], parent: tail });
  const rHingeX = (h) => { const t = (h - 1.13) / (2.62 - 1.13); return -4.05 + (-5.0 + 4.05) * t - (1.42 + (0.62 - 1.42) * t) * 0.66; };
  const rud = part("rudder", [], { system: "tail", explode: [-0.7, 0.3, 0], parent: tail, pos: [rHingeX(1.13), 0, 0] });
  rud.add(Object.assign(new THREE.Mesh(vG(0.66, 1).translate(-rHingeX(1.13), 0, 0), M.paint), { name: "rudder_mesh" })); rud.userData.hinge = "y";
  rud.add(Object.assign(new THREE.Mesh(at(box(0.08, 0.6, 0.012), -0.42, 2.05, 0), M.stripe), { name: "rudder_stripe" }));

  // ===== D. flight controls
  for (const [id, z0, z1, c0] of [["aileron", 3.1, 5.05, 0.76], ["wing_flaps", 0.66, 2.92, 0.74]]) {
    const grp = part(id, [], { system: "controls", explode: id === "aileron" ? [-0.3, 0, 0.2] : [-0.35, -0.12, 0], parent: wing });
    for (const side of [1, -1]) { const S = side > 0 ? "_r" : "_l", a = chordAt(z0), hx = a.xle - c0 * a.c, piv = new THREE.Group(); piv.name = id + S; piv.position.set(hx, a.y, 0); piv.userData = { hinge: "z", side };
      piv.add(Object.assign(new THREE.Mesh(wingLoft(span(z0, z1), { side, c0 }).translate(-hx, -a.y, 0), M.paint), { name: id + S + "_mesh" })); grp.add(piv); }
  }
  const yoke = (z) => merge([at(new THREE.TorusGeometry(0.11, 0.014, 8, 20, Math.PI), panelX - 0.2, 1.26, z, 0, Math.PI / 2, Math.PI), at(cyl(0.016, 0.016, 0.22, 8), panelX - 0.1, 1.26, z, 0, 0, Math.PI / 2)]);
  part("control_wheel", [[merge([yoke(-0.27), yoke(0.27)]), M.dark]], { system: "controls", internal: true, explode: [-0.3, 0.2, 0] });
  part("rudder_pedals", [[merge([-0.36, -0.18, 0.18, 0.36].map((z) => at(box(0.05, 0.16, 0.09), 1.35, 0.78, z, 0, 0, 0.5))), M.metal]], { system: "controls", internal: true, explode: [0.2, -0.2, 0] });
  part("flap_switch_indicator", [[at(box(0.02, 0.06, 0.03), panelX - 0.04, 1.24, 0.08), M.metal]], { system: "controls", internal: true });
  part("trim_wheel_indicator", [[at(cyl(0.07, 0.07, 0.02, 20), 0.9, 0.86, 0, Math.PI / 2, 0, 0), M.dark]], { system: "controls", internal: true, explode: [0, 0.3, 0] });
  const cab = [tube([[1.0, 0.9, -0.27], [0.6, 1.85, -0.5], [0.0, 1.95, -3.2], [-0.25, 1.95, -3.8]], 0.007, 40), tube([[1.0, 0.9, 0.27], [0.6, 1.85, 0.5], [0.0, 1.95, 3.2], [-0.25, 1.95, 3.8]], 0.007, 40),
    tube([[0.9, 0.62, -0.05], [-1.0, 0.62, -0.05], [-3.5, 1.0, -0.05], [-4.6, 1.1, -0.05]], 0.007, 40), tube([[1.35, 0.7, 0.3], [0.5, 0.6, 0.12], [-3.0, 0.95, 0.1], [-4.4, 1.15, 0.05]], 0.007, 40)];
  part("control_cable", [[merge(cab), sys("controls")]], { system: "controls", schematic: true, internal: true });
  part("pulley", [[merge([[0.6, 1.85, -0.5], [0.6, 1.85, 0.5], [-1.0, 0.62, -0.05], [-3.5, 1.0, -0.05], [0.5, 0.6, 0.12]].map((p) => at(cyl(0.045, 0.045, 0.02, 14), ...p, Math.PI / 2, 0, 0))), M.metal]], { system: "controls", schematic: true, internal: true });
  part("bellcrank", [[merge([1, -1].map((s) => at(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 3), -0.3, 1.95, 3.85 * s, 0, 0, 0))), M.metal]], { system: "controls", schematic: true, internal: true });
  part("turnbuckle", [[merge([[0.3, 1.9, -1.8], [0.3, 1.9, 1.8], [-2.2, 0.85, -0.05], [-2.2, 0.88, 0.11]].map((p) => at(cyl(0.012, 0.012, 0.09, 8), ...p, 0, 0, Math.PI / 2))), M.tip]], { system: "controls", schematic: true, internal: true });

  // ===== E. landing gear
  const gearG = new THREE.Group(); gearG.name = "gear_group"; root.add(gearG);
  part("main_gear_strut", [[merge([1, -1].map((s) => tube([[-0.45, 0.6, 0.45 * s], [-0.5, 0.38, 0.85 * s], [-0.55, 0.2, 1.2 * s]], 0.035, 10))), M.paint]], { system: "gear", explode: [0, -0.35, 0], parent: gearG });
  const wheel = (r, w) => merge([new THREE.TorusGeometry(r * 0.7, r * 0.3, 10, 24), cyl(r * 0.55, r * 0.55, w * 0.7, 18).rotateX(Math.PI / 2)]);
  part("main_wheel_tire", [[merge([1, -1].map((s) => at(wheel(0.2, 0.16), -0.55, 0.2, 1.24 * s))), M.rubber]], { system: "gear", explode: [0, -0.45, 0], parent: gearG });
  part("nose_gear_strut", [[merge([at(cyl(0.04, 0.04, 0.42, 12), 1.86, 0.62, 0), at(cyl(0.03, 0.03, 0.2, 10), 1.86, 0.38, 0)]), M.metal]], { system: "gear", explode: [0.2, -0.35, 0], parent: gearG });
  part("nose_gear_fork", [[merge([-0.06, 0.06].map((z) => at(box(0.05, 0.2, 0.02), 1.86, 0.25, z))), M.metal]], { system: "gear", explode: [0.2, -0.45, 0], parent: gearG });
  part("nose_wheel_tire", [[at(wheel(0.17, 0.12), 1.86, 0.17, 0), M.rubber]], { system: "gear", explode: [0.2, -0.55, 0], parent: gearG });
  part("steering_bungee", [[merge([-0.12, 0.12].map((z) => tube([[1.72, 0.66, z], [1.4, 0.72, z * 1.6]], 0.012, 6))), sys("gear")]], { system: "gear", internal: true, explode: [0.3, -0.2, 0], parent: gearG });
  part("shimmy_damper", [[at(cyl(0.02, 0.02, 0.22, 10), 1.92, 0.55, 0.1, 0, 0, Math.PI / 2.4), sys("gear")]], { system: "gear", explode: [0.4, -0.3, 0.1], parent: gearG });
  part("wheel_fairing", [[merge([...[1, -1].map((s) => at(new THREE.SphereGeometry(1, 16, 10), -0.55, 0.24, 1.24 * s, 0, 0, 0, 0.42, 0.2, 0.11)), at(new THREE.SphereGeometry(1, 16, 10), 1.86, 0.2, 0, 0, 0, 0, 0.32, 0.17, 0.09)]), M.paint]], { system: "gear", explode: [0, -0.25, 0], parent: gearG });
  part("disc_brake", [[merge([1, -1].map((s) => at(box(0.06, 0.08, 0.05), -0.5, 0.2, 1.14 * s))), M.tip]], { system: "gear", internal: true, explode: [0, -0.5, 0], parent: gearG });
  part("brake_master_cylinder", [[merge([-0.36, -0.18].map((z) => at(cyl(0.014, 0.014, 0.12, 8), 1.33, 0.86, z, 0, 0, 0.5))), sys("gear")]], { system: "gear", internal: true, explode: [0.2, -0.1, 0], parent: gearG });

  // ===== F. engine (inside the cowl; scaled up in the engine lab)
  const eng = part("engine_io360", [], { system: "engine", internal: true, explode: [0.9, 0, 0], pos: [2.02, 1.05, 0] });
  part("crankcase", [[at(box(0.62, 0.3, 0.24), 0, 0, 0), M.metal]], { system: "engine", internal: true, schematic: true, parent: eng });
  const crank = part("crankshaft", [[merge([at(cyl(0.025, 0.025, 0.72, 10), 0, 0, 0, 0, 0, Math.PI / 2), ...[-0.2, -0.07, 0.07, 0.2].map((x, i) => at(box(0.03, 0.1, 0.05), x, 0.03 * (i % 2 ? 1 : -1), 0))]), sys("engine")]], { system: "engine", internal: true, schematic: true, parent: eng });
  crank.userData.spin = "x";
  const cam = part("camshaft", [[at(cyl(0.012, 0.012, 0.6, 8), 0, 0.1, 0, 0, 0, Math.PI / 2), sys("oil")]], { system: "engine", internal: true, schematic: true, parent: eng }); cam.userData.spin = "x";
  part("cylinder_assembly", [[merge(CYL.map(([x, s]) => merge([at(cyl(0.075, 0.075, 0.24, 16), x, 0, 0.27 * s, Math.PI / 2, 0, 0), ...[0, 1, 2, 3, 4].map((k) => at(cyl(0.088, 0.088, 0.008, 16), x, 0, (0.19 + k * 0.035) * s, Math.PI / 2, 0, 0))]))), M.metal]], { system: "engine", internal: true, schematic: true, parent: eng });
  part("piston_rings", CYL.map(([x, s], i) => [at(cyl(0.065, 0.065, 0.07, 16), x, 0, 0.21 * s, Math.PI / 2, 0, 0), sys("ignition"), "piston_" + (i + 1)]), { system: "engine", internal: true, schematic: true, parent: eng });
  part("connecting_rod", CYL.map(([x, s], i) => [at(box(0.02, 0.02, 0.17), x, 0, 0.1 * s), sys("engine"), "rod_" + (i + 1)]), { system: "engine", internal: true, schematic: true, parent: eng });
  part("valves", [[merge(CYL.flatMap(([x, s]) => [-0.03, 0.03].map((d) => at(cyl(0.006, 0.006, 0.08, 6), x + d, 0.03, 0.42 * s, Math.PI / 2, 0, 0)))), sys("induction")]], { system: "engine", internal: true, schematic: true, parent: eng });
  part("rocker_box_cover", [[merge(CYL.map(([x, s]) => at(box(0.12, 0.05, 0.08), x, 0.06, 0.43 * s))), M.dark]], { system: "engine", internal: true, parent: eng });
  part("intercylinder_baffle", [[merge([-0.135, 0.135].flatMap((x) => [1, -1].map((s) => at(box(0.012, 0.16, 0.2), x, 0.0, 0.28 * s)))), sys("induction")]], { system: "engine", internal: true, parent: eng });
  part("intake_pipe", [[merge(CYL.map(([x, s]) => tube([[x, -0.05, 0.36 * s], [x * 0.5, -0.2, 0.2 * s], [0, -0.26, 0.05 * s]], 0.016, 10))), sys("induction")]], { system: "induction", internal: true, parent: eng });
  part("accessory_housing", [[at(box(0.1, 0.24, 0.22), -0.36, 0, 0), M.metal]], { system: "engine", internal: true, parent: eng });
  part("tach_drive", [[at(cyl(0.015, 0.015, 0.06, 8), -0.43, 0.02, 0.06, 0, 0, Math.PI / 2), sys("instruments")]], { system: "engine", internal: true, parent: eng });

  // ===== G. oil
  part("oil_pump", [[at(box(0.06, 0.06, 0.06), -0.42, -0.08, 0), sys("oil")]], { system: "oil", internal: true, parent: eng });
  part("oil_sump_screen", [[at(box(0.4, 0.1, 0.2), 0.02, -0.21, 0), sys("oil")]], { system: "oil", internal: true, parent: eng });
  part("oil_filler_dipstick", [[at(cyl(0.012, 0.012, 0.3, 8), -0.3, 0.12, -0.1, 0.4, 0, 0.3), sys("oil")]], { system: "oil", internal: true, parent: eng });
  part("oil_filter", [[at(cyl(0.04, 0.04, 0.1, 12), -0.47, 0.06, -0.06, 0, 0, Math.PI / 2), sys("oil")]], { system: "oil", internal: true, parent: eng });
  part("oil_cooler", [[at(box(0.04, 0.14, 0.2), -0.5, 0.12, 0.28), sys("oil")]], { system: "oil", internal: true, parent: eng });
  part("oil_cooler_bypass_valve", [[at(cyl(0.015, 0.015, 0.05, 8), -0.45, 0.12, 0.2), sys("oil")]], { system: "oil", internal: true, parent: eng });

  // ===== H. fuel (tanks in the wings, lines to the engine)
  const tankG = (s) => { const a = chordAt(0.8), b = chordAt(2.5); return at(box(b.z === undefined ? 1 : 1, 1, 1), 0, 0, 0) && merge([at(box(0.8, 0.1, 1.7), a.xle - 0.62, a.y + 0.01, 1.65 * s)]); };
  part("fuel_tank", [[merge([tankG(1), tankG(-1)]), sys("fuel")]], { system: "fuel", internal: true, explode: [0, 0.5, 0] });
  part("fuel_filler_cap", [[merge([1, -1].map((s) => at(cyl(0.04, 0.04, 0.02, 14), 0.25, WING_Y + 0.155, 1.9 * s))), M.metal]], { system: "fuel", explode: [0, 0.6, 0] });
  part("fuel_vent_line", [[tube([[0.25, WING_Y, -1.6], [0.35, WING_Y - 0.1, -1.6], [0.35, WING_Y - 0.35, -1.6]], 0.008, 8), sys("fuel")]], { system: "fuel", explode: [0, 0.4, -0.2] });
  part("fuel_sampler_drain", [[merge([...[1, -1].map((s) => at(cyl(0.012, 0.012, 0.03, 8), -0.1, WING_Y - 0.08, 0.9 * s)), at(cyl(0.012, 0.012, 0.03, 8), 0.6, 0.53, 0.1)]), M.metal]], { system: "fuel", explode: [0, -0.3, 0] });
  part("fuel_selector_valve", [[at(box(0.08, 0.03, 0.08), 0.75, 0.6, 0), sys("fuel")]], { system: "fuel", internal: true, explode: [0, 0.3, 0] });
  part("fuel_shutoff_valve", [[at(cyl(0.02, 0.02, 0.05, 10), 0.95, 0.62, 0.06), sys("fuel")]], { system: "fuel", internal: true });
  part("fuel_reservoir_tank", [[at(box(0.16, 0.08, 0.14), 0.55, 0.6, 0), sys("fuel")]], { system: "fuel", internal: true });
  part("fuel_strainer", [[at(cyl(0.03, 0.03, 0.08, 10), 1.5, 0.75, -0.2), sys("fuel")]], { system: "fuel", internal: true });
  part("aux_fuel_pump", [[at(cyl(0.035, 0.035, 0.12, 12), 1.45, 0.72, 0.15, 0, 0, Math.PI / 2), sys("fuel")]], { system: "fuel", internal: true });
  part("engine_fuel_pump", [[at(box(0.06, 0.06, 0.06), -0.42, -0.08, -0.08), sys("fuel")]], { system: "fuel", internal: true, parent: eng });
  part("fuel_air_control_unit", [[at(box(0.1, 0.07, 0.1), 0.05, -0.27, 0), sys("fuel")]], { system: "fuel", internal: true, parent: eng });
  part("fuel_distribution_valve", [[at(cyl(0.025, 0.025, 0.04, 10), 0.0, 0.18, 0), sys("fuel")]], { system: "fuel", internal: true, parent: eng });
  part("fuel_injection_nozzle", [[merge(CYL.map(([x, s]) => at(cyl(0.008, 0.008, 0.03, 6), x - 0.04, 0.05, 0.36 * s))), sys("fuel")]], { system: "fuel", internal: true, parent: eng });
  // the fuel path (used by the fuel tour's flowing line): tanks -> selector -> reservoir -> shutoff -> strainer -> pumps -> FCU -> manifold -> nozzles
  const fuelPath = [[0.2, WING_Y - 0.05, -1.4], [0.6, 1.8, -0.55], [0.75, 0.62, 0], [0.55, 0.6, 0], [0.95, 0.62, 0.06], [1.5, 0.75, -0.2], [1.45, 0.72, 0.15], [1.62, 0.98, -0.08], [2.07, 0.78, 0], [2.02, 1.23, 0]];
  const fl = new THREE.Mesh(tube(fuelPath, 0.011, 120), sys("fuel")); fl.name = "fuel_lines"; fl.userData.flowPath = fuelPath; parts.get("fuel_tank").add(fl);

  // ===== I. induction, exhaust, cowl
  part("cowling_baffling", [[loft(FUSE.slice(0, 4), { seg: 36 }), M.paint], [at(new THREE.TorusGeometry(0.16, 0.02, 6, 20), 2.6, 0.92, 0, 0, Math.PI / 2, 0, 1, 0.5, 1), M.dark, "air_inlets"]], { system: "induction", explode: [0.5, 0.45, 0] });
  part("induction_air_filter", [[at(box(0.03, 0.1, 0.2), 2.58, 0.78, 0), sys("induction")]], { system: "induction", internal: true });
  part("air_box", [[at(box(0.2, 0.12, 0.22), 2.35, 0.78, 0), sys("induction")]], { system: "induction", internal: true });
  part("alternate_air_door", [[at(box(0.02, 0.06, 0.08), 2.25, 0.78, 0.12), M.tip]], { system: "induction", internal: true });
  part("exhaust_riser", [[merge(CYL.map(([x, s]) => tube([[2.02 + x, 1.0, 0.3 * s], [2.02 + x, 0.8, 0.22 * s], [2.02 + x * 0.5, 0.7, 0.12 * s]], 0.018, 10))), sys("ignition")]], { system: "induction", internal: true });
  part("muffler_heat_shroud", [[at(cyl(0.07, 0.07, 0.36, 14), 2.0, 0.67, 0, 0, 0, Math.PI / 2), M.metal]], { system: "induction", internal: true });
  part("tailpipe", [[at(cyl(0.025, 0.03, 0.22, 10), 1.75, 0.6, 0.2, 0.3, 0, 0.6), M.exhaust]], { system: "induction", explode: [0.2, -0.2, 0.1] });

  // ===== J. ignition and start
  part("magnetos", [[merge([-0.08, 0.08].map((z) => at(cyl(0.035, 0.035, 0.09, 12), -0.42, 0.1, z, 0, 0, Math.PI / 2))), sys("ignition")]], { system: "ignition", internal: true, parent: eng });
  part("ignition_harness", [[merge(CYL.map(([x, s]) => tube([[-0.42, 0.12, 0.05 * s], [x, 0.16, 0.2 * s], [x, 0.06, 0.38 * s]], 0.006, 12))), sys("ignition")]], { system: "ignition", internal: true, parent: eng });
  part("spark_plug", [[merge(CYL.flatMap(([x, s]) => [0.04, -0.04].map((d) => at(cyl(0.008, 0.008, 0.04, 6), x, d, 0.4 * s, Math.PI / 2, 0, 0)))), M.metal]], { system: "ignition", internal: true, parent: eng });
  part("ignition_switch", [[at(cyl(0.02, 0.02, 0.02, 12), panelX - 0.05, 1.2, -0.42, 0, 0, Math.PI / 2), M.metal]], { system: "ignition", internal: true });
  part("starter_motor", [[at(cyl(0.045, 0.045, 0.16, 12), 0.36, -0.12, 0.08, 0, 0, Math.PI / 2), sys("electrical")]], { system: "ignition", internal: true, parent: eng });

  // ===== K. propeller
  const prop = part("propeller", [], { system: "prop", explode: [0.9, 0, 0], pos: [2.73, 1.05, 0] });
  const blade = new THREE.Shape(); blade.moveTo(0, -0.05); blade.quadraticCurveTo(0.09, -0.06, 0.1, 0.25); blade.lineTo(0.07, 0.95); blade.quadraticCurveTo(0, 0.99, -0.06, 0.95); blade.lineTo(-0.08, 0.25); blade.quadraticCurveTo(-0.07, -0.06, 0, -0.05);
  const bg = new THREE.ExtrudeGeometry(blade, { depth: 0.012, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -0.006).rotateY(Math.PI / 2);
  const bl = merge([bg.clone().rotateX(0.2), bg.clone().rotateX(0.2).rotateX(Math.PI)]);
  const tipsG = merge([at(box(0.014, 0.06, 0.13), 0, 0.93, 0), at(box(0.014, 0.06, 0.13), 0, -0.93, 0)]);
  prop.add(Object.assign(new THREE.Mesh(bl, M.prop), { name: "propeller_blades" }), Object.assign(new THREE.Mesh(tipsG, M.tip), { name: "propeller_tips" })); prop.userData.spin = "x";
  part("spinner", [[at(new THREE.SphereGeometry(0.15, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0, 0, 0, 0, -Math.PI / 2, 1.5, 1, 1), M.paint]], { system: "prop", explode: [0.7, 0, 0], parent: prop });

  // ===== L. electrical
  part("battery", [[at(box(0.18, 0.16, 0.12), 1.62, 1.35, 0.32), sys("electrical")]], { system: "electrical", internal: true, explode: [0.3, 0.4, 0.2] });
  part("alternator_belt", [[merge([at(cyl(0.05, 0.05, 0.1, 14), 0.52, -0.06, -0.14, 0, 0, Math.PI / 2), at(new THREE.TorusGeometry(0.09, 0.008, 6, 20), 0.6, 0.02, -0.08, 0, Math.PI / 2, 0)]), sys("electrical")]], { system: "electrical", internal: true, parent: eng });
  part("alternator_control_unit", [[at(box(0.04, 0.08, 0.1), 1.55, 1.25, -0.3), sys("electrical")]], { system: "electrical", internal: true });
  part("power_distribution_jbox", [[at(box(0.06, 0.18, 0.16), 1.56, 1.1, 0.3), sys("electrical")]], { system: "electrical", internal: true });
  part("master_avionics_switches", [[at(box(0.02, 0.05, 0.07), panelX - 0.04, 1.2, -0.36), M.tip]], { system: "electrical", internal: true });
  part("external_power_receptacle", [[at(box(0.08, 0.08, 0.01), 2.0, 0.85, -0.5), M.dark]], { system: "electrical", explode: [0, 0, -0.3] });

  // ===== M. instruments and safety
  const pc = chordAt(2.9);
  part("pitot_static", [[merge([at(cyl(0.012, 0.012, 0.3, 8), pc.xle - 0.15, pc.y - 0.12, -2.9, 0, 0, Math.PI / 2), at(cyl(0.02, 0.02, 0.008, 10), -0.4, 1.25, -0.556, Math.PI / 2, 0, 0)]), M.metal]], { system: "instruments", explode: [0, -0.3, -0.2] });
  part("elt", [[at(box(0.18, 0.1, 0.1), -3.0, 1.2, 0), M.tip]], { system: "instruments", internal: true, explode: [0, 0.4, 0] });

  // stall-warning inlet (the brief's alternate parts list) stays a mesh of the wing skin, not a numbered part
  const cL = chordAt(1.6); wing.add(Object.assign(new THREE.Mesh(at(box(0.02, 0.025, 0.06), cL.xle + 0.005, cL.y, -1.6), M.dark), { name: "stall_warning_inlet" }));

  // tag systems, record every part
  const cat = {}; for (const [id, g] of parts) { cat[id] = g; g.traverse((o) => { if (o.isMesh) o.userData.part = id; }); }
  return { root, parts: cat, materials: M, groups: { wing, tail, gear: gearG, engine: eng, prop }, sys: GROUP_SYS };
}
