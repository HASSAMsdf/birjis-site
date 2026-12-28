// Cessna 172S live cockpit in three.js (docs/flight-contract.md): the panel faces with the flat cockpit's paint, every control
// of data/cockpit-controls.json as an instanced 3D part that moves with sys.sw, the yokes and the pedals, the screens fed by
// displays.js, the cabin shell, and the highlight copies. WebGLRenderer, plain ES module, no DOM besides canvases.
//
//   const cp = createCockpit({ P, controls, variant, quality, lights })
//   scene.add(cp.group)                     the cockpit frame (layout.js): +x right, +y up from the cabin floor, +z towards the pilot
//   cp.update(sys.sw, sys.out, { dt, held }) → true when something moved or lit (held = sys.held: a key held down stays pressed)
//   cp.setScreens(displays)                 { pfd, mfd, gi275, standby, compass, aoa } canvases (createDisplays() returns them)
//   cp.markDirty(displays.tick(now, view))  uploads only the screens that were redrawn
//   cp.setVariant("2017-2022" | "2023+")    the standby instruments of each variant (repaints the panel)
//   cp.setHighlight(ids, kind)              kind "select" | "step" | "ok" | "no"; [] clears that kind. Priority no > ok > select > step
//   cp.screenRects(camera, cssW, cssH)      [{ id, x, y, w, h, visible, copy }] CSS px, one per drawn copy (yoke and pedals: 2); a push-pull
//                                           knob where it stands now, with `reach` { x, y, w, h } = all of its travel (its card keeps clear of it)
//   cp.pick(ndcX, ndcY, camera)             the id under that point, or null
//   cp.repaint()                            after the canvas font has loaded
//   cp.lightLevels()                        the levels of lights.js now (panel, ped, stby, chart, disp) and the point lights' intensities
//   cp.dispose()                            frees every geometry, material and texture it made (the displays' canvases are theirs)
//
// Numbers about the aircraft come from P (ck.*, eng.throttle_travel_in, sys.device_min_v; layout.js reads the rest). Colours,
// tween times, line widths and highlight looks are UI constants. No Arabic is drawn here: every painted letter is Latin.

import * as THREE from "three";
import { mergeGeometries } from "three-v2/examples/jsm/utils/BufferGeometryUtils.js";
import { createLayout, BEZELS, COL } from "./layout.js";
import { lightLevels } from "./lights.js";

const D2R = Math.PI / 180;
export const HIGHLIGHT_KINDS = ["step", "select", "ok", "no"];   // later wins
export const HIGHLIGHT_COLOURS = { select: "#4fd1ff", step: "#ffc21a", ok: "#3ce35a", no: "#ff3434" };
// cabin and hardware colours (UI)
const CAB = { floor: "#2a2b2e", firewall: "#1d1e21", under: "#232427", wall: "#4a4c51", wallLow: "#3d3f44", roof: "#8e9094", glare: "#151619",
  post: "#2b2c30", seat: "#3a3c41", seatBack: "#34363b", tunnel: "#3c3f44", pedSide: "#393c41", bezelSide: "#1c1e22", housing: "#121314", rim: "#1b1d21",
  hourBox: "#101113", glass: "#b9d3e6" };
const LAMP_ON = "#63f58a", LAMP_BAR_OFF = "#26292d", LAMP_TEST_OFF = "#1d3324", LAMP_ELT_ON = "#ff4b3a", LAMP_ELT_OFF = "#3a1c1a";

const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const num = (x, d = 0) => (typeof x === "number" && Number.isFinite(x) ? x : d);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// ---------------------------------------------------------------------------------------------------- geometry builder
// Non-indexed triangles with flat normals from the winding; colour (linear) and uv optional. Polygons are triangulated in
// their own plane, and every triangle is wound to agree with the polygon's normal (so DoubleSide lighting is right).
class GB {
  constructor({ uv = false, color = true } = {}) { this.P = []; this.N = []; this.C = color ? [] : null; this.U = uv ? [] : null; }
  tri(a, b, c, col, ua, ub, uc) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(n[0], n[1], n[2]);
    if (l < 1e-14) return;
    for (const p of [a, b, c]) { this.P.push(p[0], p[1], p[2]); this.N.push(n[0] / l, n[1] / l, n[2] / l); }
    if (this.C) { const k = col || [1, 1, 1]; for (let i = 0; i < 3; i++) this.C.push(k[0], k[1], k[2]); }
    if (this.U) this.U.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
  }
  quad(a, b, c, d, col, uv) { const u = uv || [[0, 0], [0, 0], [0, 0], [0, 0]]; this.tri(a, b, c, col, u[0], u[1], u[2]); this.tri(a, c, d, col, u[0], u[2], u[3]); }
  poly(pts, col, uvs) {
    const n = [0, 0, 0];
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); }
    const ax = Math.abs(n[0]) >= Math.abs(n[1]) && Math.abs(n[0]) >= Math.abs(n[2]) ? 0 : Math.abs(n[1]) >= Math.abs(n[2]) ? 1 : 2;
    const [i0, i1] = ax === 0 ? [1, 2] : ax === 1 ? [2, 0] : [0, 1];
    const tris = THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(p[i0], p[i1])), []);
    for (const [i, j, k] of tris) {
      const a = pts[i], b = pts[j], c = pts[k];
      const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const d = (e1[1] * e2[2] - e1[2] * e2[1]) * n[0] + (e1[2] * e2[0] - e1[0] * e2[2]) * n[1] + (e1[0] * e2[1] - e1[1] * e2[0]) * n[2];
      const uv = (q) => (uvs ? uvs[q] : [0, 0]);
      if (d >= 0) this.tri(a, b, c, col, uv(i), uv(j), uv(k)); else this.tri(a, c, b, col, uv(i), uv(k), uv(j));
    }
  }
  // a box: centre, size, colour, optional orientation (3 unit axes)
  box(c, sz, col, ax = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) {
    const P = (sx, sy, sz2) => [0, 1, 2].map((i) => c[i] + ax[0][i] * sx * sz[0] / 2 + ax[1][i] * sy * sz[1] / 2 + ax[2][i] * sz2 * sz[2] / 2);
    const f = [[[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]],
      [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]];
    for (const q of f) this.quad(...q.map((v) => P(...v)), col);
  }
  // a square beam from a to b
  beam(a, b, t, col) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), z = d.map((x) => x / L);
    let x = Math.abs(z[1]) < 0.9 ? [z[2], 0, -z[0]] : [1, 0, 0]; const lx = Math.hypot(...x); x = x.map((q) => q / lx);
    const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    this.box([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [t, t, L], col, [x, y, z]);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.N, 3));
    if (this.C) g.setAttribute("color", new THREE.Float32BufferAttribute(this.C, 3));
    if (this.U) g.setAttribute("uv", new THREE.Float32BufferAttribute(this.U, 2));
    return g;
  }
}

// three's primitives as non-indexed, no uv, with a colour attribute painted by a function of (triangle centroid, normal)
function prim(g, paint) {
  const n = g.toNonIndexed(); g.dispose(); n.deleteAttribute("uv");
  const p = n.attributes.position, nr = n.attributes.normal, col = new Float32Array(p.count * 3);
  for (let t = 0; t < p.count; t += 3) {
    const c = [0, 1, 2].map((i) => (p.getComponent(t, i) + p.getComponent(t + 1, i) + p.getComponent(t + 2, i)) / 3);
    const nn = [0, 1, 2].map((i) => (nr.getComponent(t, i) + nr.getComponent(t + 1, i) + nr.getComponent(t + 2, i)) / 3);
    const k = paint ? paint(c, nn, t / 3) : 1, kk = Array.isArray(k) ? k : [k, k, k];
    for (let i = 0; i < 3; i++) col.set(kk, (t + i) * 3);
  }
  n.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return n;
}
const sideRidge = (segs, lo, hi) => (c, nn) => { if (Math.abs(nn[2]) > 0.9) return nn[2] > 0 ? 1 : 0.45; const a = Math.atan2(c[1], c[0]); return Math.floor(((a + Math.PI) / (2 * Math.PI)) * segs) % 2 ? lo : hi; };
// unit kinds: knob (z 0..1, r 0.5, ridged), wheel (axis x, ribbed), breaker (z −0.5..0.5, white collar below 0), shaft, box, lamp disc
const KIND_GEO = {
  knob: () => prim(new THREE.CylinderGeometry(0.5, 0.5, 1, 24, 1).rotateX(Math.PI / 2).translate(0, 0, 0.5), sideRidge(24, 0.8, 1)),
  wheel: () => prim(new THREE.CylinderGeometry(0.5, 0.5, 1, 32, 1).rotateZ(-Math.PI / 2), (c, nn) => (Math.abs(nn[0]) > 0.9 ? 0.55 : Math.floor(((Math.atan2(c[2], c[1]) + Math.PI) / (2 * Math.PI)) * 32) % 2 ? 0.45 : 1)),
  breaker: () => prim(new THREE.CylinderGeometry(0.5, 0.5, 1, 16, 2).rotateX(Math.PI / 2), (c, nn) => (Math.abs(nn[2]) > 0.9 ? (nn[2] > 0 ? 0.09 : 0.05) : c[2] < 0 ? 0.92 : 0.1)),
  shaft: () => prim(new THREE.CylinderGeometry(0.5, 0.5, 1, 10, 1).rotateX(Math.PI / 2).translate(0, 0, 0.5)),
  mark: () => prim(new THREE.BoxGeometry(1, 1, 1)),
  lamp: () => new THREE.CircleGeometry(0.5, 20),
};
// the textured cap: unit box (x, y −0.5..0.5, z 0..1); top face uv 0..1 (instanced uvRect picks the painted rect), sides sample
// just inside the top face's edge (the cap's rim colour) and are darker
function capGeometry() {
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
function yokeParts(W, Hh, g, hub) {
  const parts = [{ c: [0, 0, 0], s: hub, ax: AX, col: "#2e3035" }, beamPart([-(W / 2 - 1.6 * g), -0.012, -0.002], [W / 2 - 1.6 * g, -0.012, -0.002], g * 1.3, "#1b1c1f")];
  for (const sx of [-1, 1]) {
    parts.push(beamPart([sx * (W / 2 - 2.2 * g), -0.012, -0.002], [sx * (W / 2 - 0.6 * g), 0.012, -0.002], g * 1.4, "#1b1c1f"));
    parts.push(beamPart([sx * (W / 2 - 0.8 * g), 0.004, -0.002], [sx * (W / 2 - 0.2 * g), Hh - 0.015, -0.006], g * 1.6, "#1b1c1f"));
  }
  return parts;
}
// a pedal: hinge at the plate's bottom (x right, y up the plate, z towards the pilot); the arm goes up and forward to its pivot
function pedalParts(w, h, arm) {
  return [
    { c: [0, h / 2, 0], s: [w, h, 0.012], ax: AX, col: "#7c8087", pick: true },
    ...[0.3, 0.5, 0.7].map((f) => ({ c: [0, h * f, 0.0065], s: [w * 0.8, 0.008, 0.002], ax: AX, col: "#2c2e32" })),
    beamPart([0, h * 0.9, -0.004], [0, h + arm[0], -arm[1]], 0.016, "#2a2c30"),
  ];
}
const partsGeometry = (parts) => { const gb = new GB(); for (const p of parts) gb.box(p.c, p.s, lin(p.col), p.ax || AX); return gb.geometry(); };
const partMatrix = (p) => { const m = M().makeBasis(new THREE.Vector3(...p.ax[0]), new THREE.Vector3(...p.ax[1]), new THREE.Vector3(...p.ax[2])); m.setPosition(p.c[0], p.c[1], p.c[2]); return m; };
const posOnly = (g) => { const n = new THREE.BufferGeometry(); n.setAttribute("position", (g.index ? g.toNonIndexed() : g).attributes.position.clone()); return n; };

// matrices
const M = () => new THREE.Matrix4();
const T = (x, y, z) => M().makeTranslation(x, y, z);
const S = (x, y, z) => M().makeScale(Math.max(x, 1e-6), Math.max(y, 1e-6), Math.max(z, 1e-6));
const RX = (a) => M().makeRotationX(a);
const RZ = (a) => M().makeRotationZ(a);
const mul = (...ms) => ms.reduce((a, b) => a.multiply(b), M());
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const basisM = (f) => { const m = M().makeBasis(new THREE.Vector3(...f.right), new THREE.Vector3(...f.up), new THREE.Vector3(...f.n)); m.setPosition(f.p[0], f.p[1], f.p[2]); return m; };

// which instanced parts an element is made of: [kind, role]. "cap" becomes capUp or capLo by the canvas its paint is on.
function rolesOf(c) {
  const a = c.art || "", pos = c.positions;
  if (a === "key" || a === "key_red") return [["cap", "key"], ["lamp", "glow"]];
  if (a === "key_lit") return [["cap", "key"], ["lamp", "bar"]];
  if (a === "rocker" || a === "rocker_red" || a === "rocker3") {
    const r = [["cap", "rocker"]]; if (c.at && c.at[3] >= 40) r.push(["mark", "flip"]); if (c.id === "stby_batt") r.push(["lamp", "test"]); if (c.id === "elt") r.push(["lamp", "elt"]); return r;
  }
  if (a === "pullhandle") return [["cap", "pull"], ["shaft", "pullShaft"], ["mark", "socket"]];
  if (a.startsWith("pullknob")) return c.at && Math.abs(c.at[2] - c.at[3]) < 1e-6 ? [["knob", "pullRound"], ["shaft", "pullShaft"]] : [["cap", "pull"], ["shaft", "pullShaft"], ["mark", "socket"]];
  if (a === "knob" || a === "knob_small" || a === "knob_inner") return c.type === "momentary" ? [["knob", "knob"]] : [["knob", "knob"], ["mark", "pointer"]];
  if (a === "knob_outer") return [["knob", "outer"], ["mark", "outerMark"]];
  if (a === "breaker") return [["breaker", "breaker"]];
  if (a === "met_half") return [["cap", "rocker"]];   // one half of the manual electric trim switch on the wheel: a small rocker
  if (a === "key_switch") return [["knob", "barrel"], ["mark", "keyBlade"]];
  if (a === "outlet" || a === "jack") return [["knob", "plug"]];
  if (a === "flap_lever") return [["mark", "flapStem"], ["mark", "flapHandle"], ["mark", "flapInd"]];
  if (a === "trim_wheel") return [["wheel", "trim"], ["mark", "trimInd"]];
  if (a === "fuel_selector") return [["mark", "fsHandle"], ["mark", "fsTip"]];
  if (a === "yoke") return [["yoke", "yoke"], ["shaft", "yokeShaft"]];
  if (a === "pedals") return [["pedal", "pedL"], ["pedal", "pedR"]];
  if (a === "mic") return [["mark", "micBody"], ["mark", "micKey"]];
  void pos; return [];
}

export function createCockpit(opts = {}) {
  const P = opts.P;
  if (!P || typeof P.v !== "function") throw new Error("cockpit3d: P (sim/params.js) is required");
  const L = opts.layout || createLayout(P, opts.controls, { variant: opts.variant, quality: opts.quality });
  if (opts.layout && opts.variant) L.setVariant(opts.variant);
  const v = (id) => P.v(id), has = (id) => P.has(id);
  const C = L.cabin, s = L.s;
  const group = new THREE.Group(); group.name = "cockpit";
  const owned = { geo: new Set(), mat: new Set(), tex: new Set() };
  const G = (g) => (owned.geo.add(g), g), MT = (m) => (owned.mat.add(m), m), TX = (t) => (owned.tex.add(t), t);
  const reduceMotion = !!opts.reducedMotion;

  // ---- numbers
  const keyDepth = v("ck.key_depth"), keyTravel = v("ck.key_travel"), tilt = v("ck.rocker_tilt_deg") * D2R;
  const [knobH, outerH] = v("ck.knob_h"), clickRad = v("ck.knob_click_deg") * D2R, rangeRad = v("ck.knob_range_deg") * D2R;
  const cbPop = v("ck.breaker_pop_m"), ignDeg = v("ck.ignition_deg"), fsDeg = v("ck.fuel_selector_deg");
  const trimTurns = v("ck.trim_wheel_turns"), bezelDepth = v("ck.bezel_depth");
  const yokeHub = v("ck.yoke_hub"), yokeShaftD = v("ck.yoke_shaft_d"), pedalArm = v("ck.pedal_arm"), [capDepth, roundH] = v("ck.pull_cap"), pullShaftD = v("ck.pull_shaft_d"), [flapT, flapZ] = v("ck.flap_handle");
  const minV = has("sys.device_min_v") ? v("sys.device_min_v") : 0;

  // ---- the static paint as textures
  const Q = opts.quality || 1.6, ps = L.paintState;
  const paint = ps && ps.upperCanvas && ps.Q === Q ? ps : L.paint(Q);   // a layout painted at this quality is reused
  const mkTex = (canvas) => { const t = TX(new THREE.CanvasTexture(canvas)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = opts.anisotropy || 4; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; };
  const texUp = paint.upperCanvas ? mkTex(paint.upperCanvas) : null, texLo = paint.lowerCanvas ? mkTex(paint.lowerCanvas) : null;
  const faceMat = (tex) => MT(new THREE.MeshLambertMaterial({ map: tex, emissiveMap: tex, emissive: 0x000000 }));
  const matUp = faceMat(texUp), matLo = faceMat(texLo);

  // panel point in cockpit space (upper face) and the rounded outline of a bezel
  const PU = (u, vv, z = 0) => { const t = L.toCockpit(u, vv, "upper"); return [t.p[0], t.p[1], z]; };
  function roundRect(x, y, w, h, r, seg = 5) {
    const out = [], cs = [[x + w - r, y + r, -90], [x + w - r, y + h - r, 0], [x + r, y + h - r, 90], [x + r, y + r, 180]];
    for (const [cx, cy, a0] of cs) for (let i = 0; i <= seg; i++) { const a = (a0 + (90 * i) / seg) * D2R; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    return out;
  }

  // ---- the panel faces (textured)
  {
    const gb = new GB({ uv: true, color: false }), vb = C.vb;
    const cols = [[C.uL, 0], [0, L.PANEL_W], [L.PANEL_W, C.uR]];
    for (const [u0, u1] of cols) gb.quad(PU(u0, vb), PU(u1, vb), PU(u1, 0), PU(u0, 0), null, [L.uvUpper(u0, vb), L.uvUpper(u1, vb), L.uvUpper(u1, 0), L.uvUpper(u0, 0)]);
    for (const bz of BEZELS) if (!bz.variant) { const [x, y, w, h] = bz.r, pts = roundRect(x, y, w, h, bz.rx); gb.poly(pts.map(([u, vv]) => PU(u, vv, bezelDepth)), null, pts.map(([u, vv]) => L.uvUpper(u, vv))); }
    const m = new THREE.Mesh(G(gb.geometry()), matUp); m.name = "panel-upper"; group.add(m);
  }
  {
    const gb = new GB({ uv: true, color: false }), vb = C.vb, H = L.PANEL_H, B = (u, vv) => L.toCockpit(u, vv, "band").p, Pd = (u, vv) => L.toCockpit(u, vv).p;
    for (const [u0, u1] of [[C.uL, 0], [0, C.pu0], [C.pu1, L.PANEL_W], [L.PANEL_W, C.uR]]) gb.quad(B(u0, H), B(u1, H), B(u1, vb), B(u0, vb), null, [L.uvBand(u0, H), L.uvBand(u1, H), L.uvBand(u1, vb), L.uvBand(u0, vb)]);
    for (const [v0, v1] of [[vb, C.vf], [C.vf, H]]) gb.quad(Pd(C.pu0, v1), Pd(C.pu1, v1), Pd(C.pu1, v0), Pd(C.pu0, v0), null, [L.uvPed(C.pu0, v1), L.uvPed(C.pu1, v1), L.uvPed(C.pu1, v0), L.uvPed(C.pu0, v0)]);
    const m = new THREE.Mesh(G(gb.geometry()), matLo); m.name = "panel-lower"; group.add(m);
  }

  // ---- the cabin shell (one mesh) and the glass (one mesh)
  const matPlain = MT(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  {
    const gb = new GB(), k = (h) => lin(h), hw = C.halfW, fw = C.firewallZ, top = C.top;
    const zBack = Math.max(C.seat.z + C.seat.depth + 0.25, C.doorZ[1] + 0.15), roofY = C.wsTop[1];
    const [wbz, wby] = C.wsBase, [wtz] = C.wsTop, lipY = top + 0.012, lipLow = top + 0.003;
    gb.quad([-hw, 0, fw], [hw, 0, fw], [hw, 0, zBack], [-hw, 0, zBack], k(CAB.floor));
    gb.quad([-hw, 0, fw], [hw, 0, fw], [hw, C.yB, fw], [-hw, C.yB, fw], k(CAB.firewall));
    gb.quad([-hw, C.yB, fw], [hw, C.yB, fw], [hw, C.yB, C.zB], [-hw, C.yB, C.zB], k(CAB.under));
    gb.quad([-hw, 0, zBack], [hw, 0, zBack], [hw, roofY, zBack], [-hw, roofY, zBack], k(CAB.wall));
    gb.quad([-hw, roofY, wtz], [hw, roofY, wtz], [hw, roofY, zBack], [-hw, roofY, zBack], k(CAB.roof));
    // glareshield: top from the lip to the windshield's base, the lip's face and its underside
    gb.quad([-hw, lipY, C.glareLip], [hw, lipY, C.glareLip], [hw, wby, wbz], [-hw, wby, wbz], k(CAB.glare));
    gb.quad([-hw, lipLow, C.glareLip], [hw, lipLow, C.glareLip], [hw, lipY, C.glareLip], [-hw, lipY, C.glareLip], k(CAB.glare));
    gb.quad([-hw, lipLow, 0], [hw, lipLow, 0], [hw, lipLow, C.glareLip], [-hw, lipLow, C.glareLip], k(CAB.glare));
    for (const sx of [-1, 1]) {
      const x = sx * hw, W = (z, y) => [x, y, z];
      gb.poly([W(fw, 0), W(zBack, 0), W(zBack, roofY), W(C.doorZ[1], roofY), W(C.doorZ[1], C.sillY), W(0.06, C.sillY), W(C.glareLip, lipY), W(wbz, wby), W(fw, wby)], k(CAB.wallLow));
      gb.beam([x - sx * 0.015, wby, wbz], [x - sx * 0.015, roofY, wtz], 0.03, k(CAB.post));                       // windshield post
      gb.beam([x - sx * 0.012, C.sillY, C.doorZ[0]], [x - sx * 0.012, roofY, C.doorZ[0]], 0.024, k(CAB.post));   // door frame
      gb.beam([x - sx * 0.012, C.sillY, 0.06], [x - sx * 0.012, C.sillY, C.doorZ[1]], 0.024, k(CAB.post));        // sill
      // pedestal sides and seats
      const px = sx < 0 ? C.pedX[0] : C.pedX[1], Q = (z, y) => [px, y, z];
      gb.poly([Q(0, C.yb), Q(C.zf, C.tunnelH), Q(C.pedEndZ, C.tunnelH), Q(C.pedEndZ, 0), Q(fw, 0), Q(fw, C.yb)], k(CAB.pedSide));
      const st = C.seat, cx = sx * st.x, cy = st.cushionY, ct = st.cushionT;
      gb.box([cx, cy - ct / 2, st.z + st.depth / 2], [st.w, ct, st.depth], k(CAB.seat));
      gb.box([cx, (cy - ct) / 2, st.z + st.depth / 2 + 0.03], [st.w * 0.7, cy - ct, st.depth * 0.7], k(CAB.seatBack));
      gb.box([cx, (cy + st.backY) / 2, st.z + st.depth + 0.04], [st.w, st.backY - cy, 0.09], k(CAB.seatBack));
      gb.box([cx, (st.backY + st.headY) / 2, st.z + st.depth + 0.04], [st.w * 0.55, st.headY - st.backY, 0.07], k(CAB.seat));
    }
    // the tunnel behind the pedestal's top
    const [x0, x1] = C.pedX, tH = C.tunnelH, z0 = C.pedEndZ, z1 = C.seat.z + C.seat.depth;
    gb.quad([x0, tH, z0], [x1, tH, z0], [x1, tH, z1], [x0, tH, z1], k(CAB.tunnel));
    gb.quad([x0, 0, z0], [x1, 0, z0], [x1, tH, z0], [x0, tH, z0], k(CAB.tunnel));
    for (const x of [x0, x1]) gb.quad([x, 0, z0], [x, 0, z1], [x, tH, z1], [x, tH, z0], k(CAB.tunnel));
    const m = new THREE.Mesh(G(gb.geometry()), matPlain); m.name = "cabin"; group.add(m);

    const gl = new GB({ color: false });
    gl.quad([-hw, wby, wbz], [hw, wby, wbz], [hw, roofY, wtz], [-hw, roofY, wtz]);
    for (const sx of [-1, 1]) { const x = sx * hw * 0.999, W = (z, y) => [x, y, z]; gl.poly([W(0.06, C.sillY), W(C.doorZ[1], C.sillY), W(C.doorZ[1], roofY), W(wtz, roofY), W(wbz, wby), W(C.glareLip, lipY)]); }
    const glass = new THREE.Mesh(G(gl.geometry()), MT(new THREE.MeshBasicMaterial({ color: CAB.glass, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false })));
    glass.name = "glass"; glass.renderOrder = 2; group.add(glass);
  }

  // ---- hardware: bezel sides, the compass and AoA housings, the hour meter box; per variant the standby gauge rims / GI 275 frame
  const byId = L.byId, rectOf = (id) => (byId.get(id) ? L.rect(byId.get(id)) : null);
  function bezelSides(gb, r, rx, depth, col) {
    const [x, y, w, h] = r, pts = roundRect(x, y, w, h, rx);
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; gb.quad(PU(a[0], a[1], 0), PU(b[0], b[1], 0), PU(b[0], b[1], depth), PU(a[0], a[1], depth), col); }
  }
  const housing = { magnetic_compass: 0.03, aoa: 0.015, hour_meter: 0.003 };
  {
    const gb = new GB();
    for (const bz of BEZELS) if (!bz.variant) bezelSides(gb, bz.r, bz.rx, bezelDepth, lin(CAB.bezelSide));
    for (const [id, d] of Object.entries(housing)) { const r = rectOf(id); if (r) gb.box([...PU(r[0], r[1]).slice(0, 2), d / 2], [r[2] * s, r[3] * s, d], lin(id === "hour_meter" ? CAB.hourBox : CAB.housing)); }
    const m = new THREE.Mesh(G(gb.geometry()), matPlain); m.name = "hardware"; group.add(m);
  }
  const hwVar = {};
  {
    const gA = new GB();
    for (const c of L.rows) if (c.art === "gauge") { const [x, y, w] = L.rect(c), r = (w / 2 + 7) * s; const cyl = new THREE.CylinderGeometry(r, r, bezelDepth, 40, 1).rotateX(Math.PI / 2).translate(...PU(x, y).slice(0, 2), bezelDepth / 2); const n = prim(cyl, () => 1); const p = n.attributes.position, nn = n.attributes.normal, col = lin(CAB.rim); for (let i = 0; i < p.count; i += 3) gA.tri([p.getX(i), p.getY(i), p.getZ(i)], [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)], [p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)], col); void nn; n.dispose(); }
    const gBz = new GB(), g275 = BEZELS.find((b) => b.variant === "2023+");
    if (g275) { const [x, y, w, h] = g275.r, pts = roundRect(x, y, w, h, g275.rx); bezelSides(gBz, g275.r, g275.rx, bezelDepth, lin(CAB.bezelSide)); gBz.poly(pts.map(([u, vv]) => PU(u, vv, bezelDepth)), lin(g275.fill)); }
    hwVar["2017-2022"] = new THREE.Mesh(G(gA.geometry()), matPlain); hwVar["2023+"] = new THREE.Mesh(G(gBz.geometry()), matPlain);
    for (const [k, m] of Object.entries(hwVar)) { m.name = "hardware-" + k; group.add(m); }
  }

  // ---- screens (MeshBasic, the displays' canvases); the hour meter has its own small canvas
  const screens = {};
  const scrMat = () => MT(new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false }));
  function screenQuad(name, u, vv, w, h, z) {
    const g = G(new THREE.PlaneGeometry(w * s, h * s)); g.translate(...PU(u, vv).slice(0, 2), z);
    const m = new THREE.Mesh(g, scrMat()); m.name = "screen-" + name; group.add(m); screens[name] = { mesh: m, tex: null, electronic: false };
    return m;
  }
  for (const id of ["pfd", "mfd", "gi275"]) { const c = byId.get(id); if (c && c.screen) { const [x, y, w, h] = c.screen; screenQuad(id, x + w / 2, y + h / 2, w, h, bezelDepth + 0.0004); screens[id].electronic = true; } }
  {
    const gauges = L.rows.filter((c) => c.art === "gauge"), order = ["sb_asi", "sb_ai", "sb_alt"], geos = [];
    for (const c of gauges) {
      const [x, y, w] = L.rect(c), i = Math.max(0, order.indexOf(c.id)), g = new THREE.CircleGeometry((w / 2) * s, 48);
      const uv = g.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setX(j, (i + uv.getX(j)) / 3);
      g.translate(...PU(x, y).slice(0, 2), bezelDepth + 0.0004); geos.push(g);
    }
    if (geos.length) { const g = G(mergeGeometries(geos)); geos.forEach((q) => q.dispose()); const m = new THREE.Mesh(g, scrMat()); m.name = "screen-standby"; group.add(m); screens.standby = { mesh: m, tex: null, electronic: false }; }
  }
  for (const [id, name] of [["magnetic_compass", "compass"], ["aoa", "aoa"]]) { const r = rectOf(id); if (r) screenQuad(name, r[0], r[1], r[2] - 6, r[3] - 6, housing[id] + 0.0005); }
  let hourCanvas = null, hourTex = null, hourText = "";
  {
    const r = rectOf("hour_meter");
    if (r && typeof document !== "undefined") {
      hourCanvas = document.createElement("canvas"); hourCanvas.width = 160; hourCanvas.height = 56;
      hourTex = TX(new THREE.CanvasTexture(hourCanvas)); hourTex.colorSpace = THREE.SRGBColorSpace;
      const m = screenQuad("hour", r[0], r[1], r[2] - 6, r[3] - 6, housing.hour_meter + 0.0005); m.material.map = hourTex; m.material.color.setScalar(1);
    }
  }
  function drawHours(h) {
    const t = Number.isFinite(h) ? Math.max(0, h).toFixed(1).padStart(6, "0") : "0000.0";
    if (t === hourText || !hourCanvas) return false; hourText = t;
    const x = hourCanvas.getContext("2d"), W = hourCanvas.width, H = hourCanvas.height, n = t.replace(".", "").length, cw = W / n;
    x.fillStyle = "#0b0b0c"; x.fillRect(0, 0, W, H); x.font = `600 ${Math.round(H * 0.7)}px ui-monospace, "DejaVu Sans Mono", Menlo, monospace`; x.textAlign = "center"; x.textBaseline = "middle";
    [...t.replace(".", "")].forEach((d, i) => { const last = i === n - 1; x.fillStyle = last ? "#f2f2f2" : "#151517"; x.fillRect(i * cw + 2, 4, cw - 4, H - 8); x.fillStyle = last ? "#111" : "#eaeaea"; x.fillText(d, i * cw + cw / 2, H / 2 + 1); });
    hourTex.needsUpdate = true; return true;
  }
  drawHours(0);

  // ---- the instanced controls
  const kinds = {};   // name → { mesh, n, geo }
  const uvMat = (tex) => {
    const m = MT(new THREE.MeshLambertMaterial({ map: tex, emissiveMap: tex, emissive: 0x000000, vertexColors: true }));
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 uvRect;").replace("#include <uv_vertex>",
        "#include <uv_vertex>\n#ifdef USE_MAP\n\tvMapUv = uvRect.xy + vMapUv * uvRect.zw;\n#endif\n#ifdef USE_EMISSIVEMAP\n\tvEmissiveMapUv = uvRect.xy + vEmissiveMapUv * uvRect.zw;\n#endif");
    };
    m.customProgramCacheKey = () => "ck-uvrect";
    return m;
  };
  const yokeInfo = L.yoke(0), pedInfo = L.pedals(0);
  const kindDefs = {
    capUp: { geo: () => capGeometry(), mat: () => uvMat(texUp), uv: true },
    capLo: { geo: () => capGeometry(), mat: () => uvMat(texLo), uv: true },
    knob: { geo: KIND_GEO.knob, mat: () => MT(new THREE.MeshLambertMaterial({ vertexColors: true })) },
    shaft: { geo: KIND_GEO.shaft, mat: () => MT(new THREE.MeshLambertMaterial({ vertexColors: true })) },
    mark: { geo: KIND_GEO.mark, mat: () => MT(new THREE.MeshLambertMaterial({ vertexColors: true })) },
    breaker: { geo: KIND_GEO.breaker, mat: () => MT(new THREE.MeshLambertMaterial({ vertexColors: true })) },
    wheel: { geo: KIND_GEO.wheel, mat: () => MT(new THREE.MeshLambertMaterial({ vertexColors: true })) },
    yoke: { geo: () => partsGeometry(yokeParts(yokeInfo.width, yokeInfo.horn, yokeInfo.grip, yokeHub)), mat: () => MT(new THREE.MeshLambertMaterial({ vertexColors: true })) },
    pedal: { geo: () => partsGeometry(pedalParts(pedInfo.w, pedInfo.h, pedalArm)), mat: () => MT(new THREE.MeshLambertMaterial({ vertexColors: true })) },
    lamp: { geo: KIND_GEO.lamp, mat: () => MT(new THREE.MeshBasicMaterial({ toneMapped: false })) },
  };

  // elements
  const elements = [], els = new Map();
  const outerAt = new Map(L.rows.filter((c) => c.art === "knob_outer").map((c) => [L.rect(c).slice(0, 2).join(","), c]));
  for (const c of L.rows) {
    if (!c.at && c.art !== "pedals") continue;
    const e = { c, id: c.id, copies: L.copies(c), slots: [], frames: [], baseM: [], boxes: [], sig: null, pulse: 0, last: undefined, mount: L.mountOf(c), ok: L.inVariant(c) };
    for (let k = 0; k < e.copies; k++) { const f = L.frame(c, k); e.frames.push(f); e.baseM.push(f ? basisM(f) : M()); }
    const capKind = () => ((L.uvRect(c) || {}).canvas === "lower" ? "capLo" : "capUp");
    for (let k = 0; k < e.copies; k++) for (const [kind, role] of rolesOf(c)) e.slots.push({ kind: kind === "cap" ? capKind() : kind, role, copy: k, i: -1, matrix: M(), hidden: false });
    if (c.art === "knob_inner") { const o = outerAt.get(L.rect(c).slice(0, 2).join(",")); e.zOff = o ? outerH : 0; }
    elements.push(e); els.set(c.id, e);
  }
  for (const e of elements) for (const sl of e.slots) { const k = (kinds[sl.kind] ||= { n: 0 }); sl.i = k.n++; }
  for (const [name, k] of Object.entries(kinds)) {
    const d = kindDefs[name]; k.geo = G(d.geo()); k.pos = G(posOnly(k.geo));
    if (d.uv) k.geo.setAttribute("uvRect", new THREE.InstancedBufferAttribute(new Float32Array(k.n * 4), 4));
    k.mesh = new THREE.InstancedMesh(k.geo, d.mat(), k.n); k.mesh.name = "ck-" + name; k.mesh.frustumCulled = false;
    k.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < k.n; i++) k.mesh.setColorAt(i, new THREE.Color(1, 1, 1));
    group.add(k.mesh);
  }
  for (const e of elements) for (const sl of e.slots) if (kindDefs[sl.kind].uv) { const r = L.uvRect(e.c); kinds[sl.kind].geo.attributes.uvRect.setXYZW(sl.i, ...(r ? r.uv : [0, 0, 0, 0])); }
  const COLOURS = { knob: "#2b2e33", knob_small: "#2b2e33", knob_inner: "#2e3136", outer: "#24272c", pullknob_black: "#111214", pullknob_red: "#9c1c17", pullknob: "#2b2e33", pullknob_blue: "#1d3f6b",
    barrel: "#8d9199", plug: "#18191b", socket: "#0c0d0f", pointer: "#f2f2f2", outerMark: "#d0d0d0", keyBlade: "#b9bcc2", flapStem: "#2a2c30", flapHandle: "#e9e9e9", flapInd: "#ff9b2e", trimInd: "#ff9b2e",
    trim: "#6d7076", fsHandle: "#1d1e21", fsTip: "#f4f4f4", micBody: "#1c1d20", micKey: "#6a6d73", pullShaft: "#b5b9bf", yokeShaft: "#8d9198" };
  for (const e of elements) for (const sl of e.slots) {
    const art = e.c.art, hex = sl.role === "knob" ? COLOURS[art] : sl.role === "pullRound" ? COLOURS[art] : sl.role === "flip" ? (art === "rocker_red" ? COL.redFlip : COL.rockerFlip) : COLOURS[sl.role];
    if (hex) kinds[sl.kind].mesh.setColorAt(sl.i, new THREE.Color(hex));
  }

  // ---- state → matrices
  let T0 = 0, yokesHidden = false;
  const yokeState = [{ p: 0, r: 0 }, { p: 0, r: 0 }];
  function yokeM(copy) {
    const y = L.yoke(copy), st = yokeState[0];   // both wheels are linked
    return mul(T(y.hub[0], y.hub[1], y.hub[2] + st.p * y.travel), RZ(-st.r * y.rollDeg * D2R));
  }
  const pressedNow = (e, sw, held) => {
    const c = e.c, val = c.state_key != null ? sw[c.state_key] : undefined;
    let p = !!(held && c.state_key && held(c.state_key));
    // a push key that latches its state (audio keys, BACKUP) is still a momentary button: it dips briefly when its state flips
    const latchKey = c.type === "toggle" && (c.art === "key" || c.art === "key_red" || c.art === "key_lit");
    if (c.type === "momentary" || latchKey) {
      if (e.last !== undefined && val !== e.last && (latchKey || c.value === undefined || val === c.value)) e.pulse = T0 + 0.15;
      e.last = val; if (T0 < e.pulse) p = true;
    }
    return p;
  };
  function stateOf(e, sw, out, held) {
    const c = e.c, val = c.state_key != null ? sw[c.state_key] : undefined, pos = c.positions, st = { val };
    if (Array.isArray(pos)) st.idx = Math.max(0, pos.findIndex((q) => q === val || String(q) === String(val)));
    else if (pos && pos.encoder) st.clicks = num(val);
    else if (pos && pos.min !== undefined && pos.max !== undefined && !pos.axes) st.frac = clamp((num(val, num(c.default)) - pos.min) / ((pos.max - pos.min) || 1), 0, 1);
    st.pressed = pressedNow(e, sw, held);
    const a = c.art;
    if (a === "flap_lever") st.flaps = Math.round(num(out && out.flaps_deg) * 10) / 10;
    if (a === "trim_wheel") st.trimInd = Math.round(num(out && typeof out.trim === "number" ? out.trim : val) * 500) / 500;
    if (a === "yoke") { const y = Array.isArray(val) ? val : [0, 0]; st.p = clamp(num(y[0]), -1, 1); st.r = clamp(num(y[1]), -1, 1); }
    if (a === "pedals") { const q = Array.isArray(val) ? val : [0, 0, 0]; st.rud = clamp(num(q[0]), -1, 1); st.bl = clamp(num(q[1]), 0, 1); st.br = clamp(num(q[2]), 0, 1); }
    st.sig = JSON.stringify([val, st.pressed, st.flaps, st.trimInd, e.mount ? yokeState[0] : 0, e.ok]);
    return st;
  }
  // a rocker's tilt about its x axis: + = the top out. Two positions: ON = the top pressed in. Three: the default sits in the
  // middle, the spring-loaded end (momentary_to) at the bottom, the other end at the top.
  function rockerAngle(c, st) {
    const n = (c.positions || []).length;
    if (n === 2) return st.idx === 1 ? -tilt : tilt;
    if (n === 3) { const name = c.positions[st.idx], bottom = c.momentary_to ? Object.keys(c.momentary_to)[0] : c.positions[2]; return name === c.default ? 0 : name === bottom ? tilt : -tilt; }
    return 0;
  }
  // how far a push-pull knob stands off its hole now (m): the drawing, the pick box and the hit area read the same (review eyes3)
  const pullOf = (c, st) => L.travel(c) * (c.positions && c.positions.push_pull ? 1 - (st.frac ?? 0) : st.frac !== undefined ? st.frac : st.idx === 1 ? 1 : 0);
  // a slot's matrix in its element's frame (or, for the yoke and the pedals, in the cockpit frame)
  function localOf(e, sl, st) {
    const c = e.c, f = e.frames[sl.copy] || e.frames[0], w = f.w, h = f.h, k = f.k, role = sl.role;
    const knobAngle = () => (st.clicks !== undefined ? -st.clicks * clickRad : st.frac !== undefined ? -(st.frac - 0.5) * rangeRad : 0);
    const press = st.pressed ? keyTravel : 0;
    switch (role) {
      case "key": return mul(T(0, 0, -press), S(w, h, keyDepth));
      case "glow": return mul(T(0, h * 0.3, keyDepth - press + 0.0003), S(w * 0.5, h * 0.13, 1));
      case "bar": return mul(T(0, h * 0.3, keyDepth - press + 0.0003), S(w * 0.42, h * 0.15, 1));
      case "test": return mul(T(0, h / 2 + 12 * k, 0.0004), S(10 * k, 10 * k, 1));
      case "elt": return mul(RX(rockerAngle(c, st)), T(w * 0.31, 0, keyDepth * 2 + 0.0004), S(8 * k, 8 * k, 1));   // the annunciator in the rocker, beside its name
      case "rocker": return mul(RX(rockerAngle(c, st)), S(w, h, keyDepth * 2));
      case "flip": {   // the lighter half on the protruding end (the flat cockpit's .flip), none in a 3-position switch's middle
        const a = rockerAngle(c, st); if (a === 0) return ZERO.clone();
        return mul(RX(a), T(0, (a > 0 ? 1 : -1) * (h / 4 + 0.75 * k), keyDepth * 2 + 0.0002), S(w - 6 * k, h / 2 - 3 * k, 0.0003));
      }
      case "socket": return mul(T(0, 0, 0.0002), S(w * 0.94, h * 0.94, 0.0003));
      case "pull": case "pullRound": case "pullShaft": {
        const pull = pullOf(c, st);
        if (role === "pullShaft") return pull > 1e-4 ? S(pullShaftD, pullShaftD, pull + 0.002) : ZERO.clone();
        if (role === "pullRound") return mul(T(0, 0, pull), S(w, w, roundH));
        return mul(T(0, 0, pull), S(w, h, capDepth));
      }
      case "knob": {
        const H = c.art === "knob_small" ? knobH * 0.8 : c.art === "knob_inner" ? knobH * 0.85 : knobH;
        return mul(T(0, 0, (e.zOff || 0) - (st.pressed ? keyTravel : 0)), RZ(knobAngle()), S(w, w, H));
      }
      case "pointer": {
        const H = c.art === "knob_small" ? knobH * 0.8 : c.art === "knob_inner" ? knobH * 0.85 : knobH;
        return mul(T(0, 0, (e.zOff || 0) - (st.pressed ? keyTravel : 0)), RZ(knobAngle()), T(0, w * 0.27, H + 0.0004), S(w * 0.09, w * 0.36, 0.0008));
      }
      case "outer": return mul(RZ(knobAngle()), S(w, w, outerH));
      case "outerMark": return mul(RZ(knobAngle()), T(0, w * 0.43, outerH + 0.0003), S(w * 0.06, w * 0.1, 0.0006));
      case "breaker": return mul(T(0, 0, st.idx === 1 ? cbPop : 0), S(w * 0.75, w * 0.75, cbPop * 2.5));
      case "barrel": return S(w * 0.6, w * 0.6, 0.006);
      case "keyBlade": return mul(RZ(-num(ignDeg[st.idx]) * D2R), T(0, 0, 0.006 + 0.011), S(0.0035, w * 0.5, 0.022));
      case "plug": return st.idx === 1 ? S(w * 0.8, w * 0.8, 0.025) : ZERO.clone();
      case "flapStem": case "flapHandle": {
        const r = L.rect(c), y = -(L.flapDetentV(c, st.idx) - r[1]) * k;
        return role === "flapStem" ? mul(T(0, y, 0), S(flapT / 2, flapT / 2, flapZ - flapT / 2)) : mul(T(0, y, flapZ), S(w * 0.95, flapT, flapT));
      }
      case "flapInd": { const r = L.rect(c), y = -(L.flapIndicatorV(c, st.flaps) - r[1]) * k; return mul(T(w / 2 + 6 * k, y, 0.0015), S(8 * k, 3.5 * k, 0.003)); }
      case "trim": { const R = h / 2; return mul(T(0, 0, -0.6 * R), RX(num(st.val) * trimTurns * 2 * Math.PI), S(w * 0.7, 2 * R, 2 * R)); }
      case "trimInd": return mul(T(w / 2 + 10 * k, -st.trimInd * 0.36 * h, 0.0015), S(8 * k, 3.5 * k, 0.003));
      case "fsHandle": return mul(RZ(-num(fsDeg[st.idx]) * D2R), T(0, 0, 0.009), S(w * 0.22, w * 0.95, 0.018));
      case "fsTip": return mul(RZ(-num(fsDeg[st.idx]) * D2R), T(0, w * 0.36, 0.0185), S(w * 0.12, w * 0.18, 0.0012));
      case "micBody": return mul(T(0, -h * 0.1, 0.008), S(w, h * 0.8, 0.016));
      case "micKey": return mul(T(-w / 2 - 0.0012 + (st.pressed ? 0.0012 : 0), h * 0.05, 0.008), S(0.003, h * 0.25, 0.008));
      case "yoke": return yokeM(sl.copy);
      case "yokeShaft": { const y = L.yoke(sl.copy); return mul(T(y.root[0], y.root[1], 0), S(yokeShaftD, yokeShaftD, y.hub[2] + yokeState[0].p * y.travel)); }
      case "pedL": case "pedR": {
        const q = L.pedals(sl.copy), left = role === "pedL", p = left ? q.left : q.right, dz = (left ? 1 : -1) * st.rud * q.travel, toe = (left ? st.bl : st.br) * q.toeDeg;
        const tl = q.tiltDeg * D2R;
        return mul(T(p[0], p[1] - (q.h / 2) * Math.cos(tl), p[2] + dz), RX(-(tl + toe * D2R)));
      }
    }
    return ZERO.clone();
  }
  const baseOf = (e, copy) => (e.c.art === "yoke" || e.c.art === "pedals" ? M() : e.mount ? mul(yokeM(e.mount.yoke), T(e.frames[0].p[0] - L.yoke(e.mount.yoke).hub[0], e.frames[0].p[1] - L.yoke(e.mount.yoke).hub[1], e.frames[0].p[2] - L.yoke(e.mount.yoke).hub[2])) : e.baseM[copy]);

  // pick boxes: { m (box → cockpit, no scale), inv, h: [hx, hy, hz], part? }
  const DEPTH = { key: keyDepth, key_lit: keyDepth, key_red: keyDepth, rocker: 0.01, rocker_red: 0.01, rocker3: 0.01, met_half: 0.01, knob: knobH, knob_small: knobH, knob_inner: knobH + outerH, knob_outer: outerH,
    pullhandle: capDepth * 2.5, breaker: 0.006, key_switch: 0.025, counter: 0.004, outlet: 0.005, jack: 0.005, flap_lever: 0.035, trim_wheel: 0.02, fuel_selector: 0.02, mic: 0.02,
    screen: 0.002, screen_part: 0.003, screen_small: 0.002, gauge: bezelDepth + 0.002, compass: housing.magnetic_compass + 0.002, aoa: housing.aoa + 0.002 };
  const mkBox = (m, h) => ({ m, inv: m.clone().invert(), h });
  function boxesOf(e, copy, st) {
    const c = e.c, f = e.frames[copy];
    if (c.art === "yoke") { if (yokesHidden) return []; const ym = yokeM(copy); return yokeParts(yokeInfo.width, yokeInfo.horn, yokeInfo.grip, yokeHub).map((q) => mkBox(mul(ym, partMatrix(q)), q.s.map((x) => x / 2))); }
    if (c.art === "pedals") return e.slots.filter((sl) => sl.copy === copy).map((sl) => mkBox(mul(sl.matrix, T(0, pedInfo.h / 2, 0)), [pedInfo.w / 2, pedInfo.h / 2, 0.01]));
    if (!f) return [];
    const pull = pullOf(c, st), knob = capBox(e, copy, pull);
    return pull > 1e-4 ? [knob, mkBox(mul(baseOf(e, copy), T(0, 0, pull / 2)), [pullShaftD / 2, pullShaftD / 2, pull / 2])] : [knob];   // pulled out: the knob where it is, and its shaft
  }
  // the box of an element's face, standing `out` metres off the panel
  function capBox(e, copy, out) {
    const c = e.c, f = e.frames[copy], d = c.art && c.art.startsWith("pullknob") ? 0.02 : DEPTH[c.art] ?? 0.006;
    return mkBox(mul(baseOf(e, copy), T(0, 0, out + d / 2)), [f.w / 2, f.h / 2, d / 2]);
  }
  const dirtyKinds = new Set();
  const onYoke = (e) => e.c.art === "yoke" || !!e.mount;
  function place(e, st) {
    for (const sl of e.slots) {
      if (!e.ok || (yokesHidden && onYoke(e))) { sl.matrix.copy(ZERO); sl.hidden = true; }
      else { sl.matrix.multiplyMatrices(baseOf(e, sl.copy), localOf(e, sl, st)); sl.hidden = false; }
      kinds[sl.kind].mesh.setMatrixAt(sl.i, sl.role === "glow" && !lampState.get(e.id + "glow") ? ZERO : sl.matrix); dirtyKinds.add(sl.kind);
    }
    for (let k = 0; k < e.copies; k++) e.boxes[k] = e.ok && !(yokesHidden && onYoke(e)) ? boxesOf(e, k, st) : [];
  }

  // lamps: key bars always shown (dark when off), the other keys' lamps only when lit, the STBY BATT test lamp, the ELT annunciator
  const lampState = new Map();
  function lamps(out) {
    let changed = false;
    const lit = (out && out.lamps) || {}, test = !!(out && out.elec && out.elec.testLamp);
    for (const e of elements) for (const sl of e.slots) {
      if (sl.kind !== "lamp") continue;
      const on = e.ok && (sl.role === "test" ? test : !!lit[e.id]), key = e.id + sl.role;
      if (lampState.get(key) === on) continue; lampState.set(key, on); changed = true;
      const col = sl.role === "elt" ? (on ? LAMP_ELT_ON : LAMP_ELT_OFF) : on ? LAMP_ON : sl.role === "bar" ? LAMP_BAR_OFF : LAMP_TEST_OFF;
      kinds.lamp.mesh.setColorAt(sl.i, new THREE.Color(col));
      if (sl.role === "glow") { kinds.lamp.mesh.setMatrixAt(sl.i, on ? sl.matrix : ZERO); dirtyKinds.add("lamp"); }
    }
    if (changed && kinds.lamp) kinds.lamp.mesh.instanceColor.needsUpdate = true;
    return changed;
  }

  // panel, pedestal, standby-instrument and chart lights (lights.js: their dimmers, switches and breaker feeds), display brightness.
  // The STDBY IND dimmer lights the standby gauges and the compass (IM 7-56): a small warm light in front of each. The overhead
  // flood lights have their own dimmers in the overhead console, which this cockpit does not have (no control: not drawn).
  const stbyLight = new THREE.PointLight("#ffe2b8", 0, 0.4, 2); stbyLight.name = "stby-ind-light"; group.add(stbyLight);
  const compassLight = new THREE.PointLight("#ffe2b8", 0, 0.25, 2); compassLight.name = "compass-light"; group.add(compassLight);
  {
    const r = rectOf("magnetic_compass");
    if (r) compassLight.position.set(...PU(r[0], r[1]).slice(0, 2), housing.magnetic_compass + 0.08);
  }
  function placeStbyLight() {   // the centre of this variant's standby instruments (the three gauges, or the GI 275)
    const ids = L.variant === "2017-2022" ? ["sb_asi", "sb_ai", "sb_alt"] : ["gi275"], rs = ids.map(rectOf).filter(Boolean);
    if (!rs.length) return;
    const u = rs.reduce((a, r) => a + r[0], 0) / rs.length, vv = rs.reduce((a, r) => a + r[1], 0) / rs.length;
    stbyLight.position.set(...PU(u, vv).slice(0, 2), 0.12);
  }
  const chart = new THREE.PointLight("#fff1dc", 0, 0.7, 2); { const y = L.yoke(0); chart.position.set(y.hub[0], y.hub[1] - 0.09, y.hub[2] + 0.05); } chart.name = "chart-light"; group.add(chart);
  if (opts.lights !== false) {
    const hemi = new THREE.HemisphereLight("#f4f7fb", "#4a4540", 2.4); hemi.name = "cockpit-ambient"; group.add(hemi);
    const sun = new THREE.DirectionalLight("#fff6ea", 1.4); sun.position.set(-0.6, 2.6, 1.2); sun.target.position.set(0, 0.5, 0); sun.name = "cockpit-sun"; group.add(sun, sun.target);
  }
  let lightSig = "";
  // the display dimmer at or below its auto_at position (data/cockpit-controls.json) is the automatic mode: full brightness here
  const dispDim = byId.get("dim_displays"), dispAuto = dispDim && Number.isFinite(dispDim.auto_at) ? dispDim.auto_at : -Infinity;
  let levels = lightLevels({}, null, { minV, dispAuto });
  function lighting(sw, out) {
    const L2 = lightLevels(sw, out, { minV, dispAuto });
    const sig = JSON.stringify(L2); if (sig === lightSig) return false; lightSig = sig; levels = L2;
    matUp.emissive.setScalar(0.3 * L2.panel); matLo.emissive.setScalar(0.3 * L2.ped);
    if (kinds.capUp) kinds.capUp.mesh.material.emissive.setScalar(0.3 * L2.panel);
    if (kinds.capLo) kinds.capLo.mesh.material.emissive.setScalar(0.3 * L2.ped);
    stbyLight.intensity = 0.015 * L2.stby; compassLight.intensity = 0.006 * L2.stby; chart.intensity = 0.25 * L2.chart;
    for (const sc of Object.values(screens)) if (sc.electronic && sc.tex) sc.mesh.material.color.setScalar(0.3 + 0.7 * L2.disp);
    dispBright = 0.3 + 0.7 * L2.disp;
    return true;
  }
  let dispBright = 1;

  // ---- highlight copies: one additive mesh per kind, geometry = the element's parts (slightly grown) or a frame around a display
  const hl = { select: new Set(), step: new Set(), ok: new Set(), no: new Set() }, hlMesh = {}, hlDirty = new Set();
  for (const kind of HIGHLIGHT_KINDS) {
    const m = new THREE.Mesh(G(new THREE.BufferGeometry()), MT(new THREE.MeshBasicMaterial({ color: HIGHLIGHT_COLOURS[kind], transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending,
      depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, toneMapped: false })));
    m.name = "highlight-" + kind; m.renderOrder = 10; m.visible = false; m.frustumCulled = false; group.add(m); hlMesh[kind] = m;
  }
  const rankOf = (id) => { let r = -1; HIGHLIGHT_KINDS.forEach((k, i) => { if (hl[k].has(id)) r = i; }); return r; };
  function frameGeometry(b) {
    const gb = new GB({ color: false }), [hx, hy, hz] = b.h, t = Math.max(0.0025, 0.05 * Math.min(hx, hy)), z = hz + 0.0008;
    gb.box([0, hy + t / 2, z], [2 * hx + 2 * t, t, 0.0015], null); gb.box([0, -hy - t / 2, z], [2 * hx + 2 * t, t, 0.0015], null);
    gb.box([hx + t / 2, 0, z], [t, 2 * hy, 0.0015], null); gb.box([-hx - t / 2, 0, z], [t, 2 * hy, 0.0015], null);
    const g = gb.geometry(); g.deleteAttribute("normal"); g.applyMatrix4(b.m); return g;
  }
  // a round dial (the 2017-2022 standby gauges): a ring just outside its rim, not a square frame. A square on the panel plane looks
  // tilted beside the round dial in a slanted view and cut across the rim (its sides at the dial's radius): the picture boards
  function ringGeometry(b) {
    const r0 = b.h[0] + 7 * s, t = Math.max(0.0025, 0.05 * Math.min(b.h[0], b.h[1]));
    const ring = new THREE.RingGeometry(r0, r0 + t, 48, 1), g = posOnly(ring); ring.dispose();   // position only, not indexed: merges with the others
    g.translate(0, 0, b.h[2] + 0.0008); g.applyMatrix4(b.m); return g;
  }
  const GROW = new THREE.Matrix4().makeScale(1.06, 1.06, 1.06);
  function rebuildHighlight(kind) {
    const m = hlMesh[kind], ki = HIGHLIGHT_KINDS.indexOf(kind), geos = [];
    for (const e of elements) {
      if (!e.ok || !hl[kind].has(e.id) || rankOf(e.id) !== ki) continue;
      const parts = e.slots.filter((sl) => !sl.hidden && sl.kind !== "lamp");
      if (parts.length) for (const sl of parts) { const g = kinds[sl.kind].pos.clone(); g.applyMatrix4(mul(sl.matrix.clone(), GROW)); geos.push(g); }
      else for (const bx of e.boxes) for (const b of bx) geos.push(e.c.art === "gauge" ? ringGeometry(b) : frameGeometry(b));
    }
    owned.geo.delete(m.geometry); m.geometry.dispose();
    m.geometry = G(geos.length ? mergeGeometries(geos) : new THREE.BufferGeometry()); geos.forEach((g) => g.dispose());
    m.visible = geos.length > 0;
  }
  function setHighlight(ids, kind = "select") {
    if (!hl[kind]) throw new Error("cockpit3d: highlight kind must be select | step | ok | no");
    hl[kind] = new Set((ids || []).filter((id) => els.has(id)));
    for (const k of HIGHLIGHT_KINDS) hlDirty.add(k);
    for (const k of hlDirty) rebuildHighlight(k); hlDirty.clear();
  }

  // ---- the frame loop
  let lastSw = null, lastOut = null;
  function update(sw, out, o = {}) {
    const dt = num(o.dt, 1 / 60), held = typeof o.held === "function" ? o.held : null;
    T0 += dt; sw = sw || {}; lastSw = sw; lastOut = out;
    let changed = false;
    const yv = Array.isArray(sw["ctl.yoke"]) ? sw["ctl.yoke"] : [0, 0];
    yokeState[0] = { p: clamp(num(yv[0]), -1, 1), r: clamp(num(yv[1]), -1, 1) };
    const moved = [];
    for (const e of elements) {
      const st = stateOf(e, sw, out, held);
      if (st.sig === e.sig) continue;
      e.sig = st.sig; place(e, st); moved.push(e.id); changed = true;
    }
    if (lamps(out)) changed = true;
    if (lighting(sw, out)) changed = true;
    if (out && out.eng && drawHours(out.eng.hobbs_h)) changed = true;
    for (const k of dirtyKinds) kinds[k].mesh.instanceMatrix.needsUpdate = true;
    dirtyKinds.clear();
    if (moved.length) for (const k of HIGHLIGHT_KINDS) if (hl[k].size && moved.some((id) => hl[k].has(id))) rebuildHighlight(k);
    if (hl.step.size && hlMesh.step.visible) { hlMesh.step.material.opacity = reduceMotion ? 0.55 : 0.3 + 0.35 * (0.5 + 0.5 * Math.sin(T0 * 2 * Math.PI * 1.2)); changed = true; }
    return changed;
  }

  // ---- screens from displays.js
  function setScreens(cv = {}) {
    for (const name of ["pfd", "mfd", "gi275", "standby", "compass", "aoa"]) {
      const canvas = cv[name], sc = screens[name]; if (!canvas || !sc) continue;
      if (sc.tex && sc.tex.image === canvas) continue;
      if (sc.tex) { owned.tex.delete(sc.tex); sc.tex.dispose(); }
      const t = TX(new THREE.CanvasTexture(canvas)); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.anisotropy = opts.anisotropy || 4;
      sc.tex = t; sc.mesh.material.map = t; sc.mesh.material.color.setScalar(sc.electronic ? dispBright : 1); sc.mesh.material.needsUpdate = true;
    }
  }
  function markDirty(flags = {}) { for (const [name, on] of Object.entries(flags)) if (on && screens[name] && screens[name].tex) screens[name].tex.needsUpdate = true; }

  // ---- variants
  function applyVariant() {
    const vr = L.variant;
    for (const [k, m] of Object.entries(hwVar)) m.visible = k === vr;
    if (screens.gi275) screens.gi275.mesh.visible = vr === "2023+";
    if (screens.standby) screens.standby.mesh.visible = vr === "2017-2022";
    placeStbyLight();
    for (const e of elements) { e.ok = L.inVariant(e.c); e.sig = null; }
    lampState.clear();
  }
  function setVariant(vr) {
    const changed = L.setVariant(vr);
    if (changed) { if (texUp) texUp.needsUpdate = true; if (texLo) texLo.needsUpdate = true; }
    applyVariant(); update(lastSw || {}, lastOut, { dt: 0 });
    for (const k of HIGHLIGHT_KINDS) rebuildHighlight(k);
    return changed;
  }
  applyVariant(); update({}, null, { dt: 0 });
  // place every element once from its default (the caller's first update() replaces this)
  {
    const sw0 = {}; for (const c of L.rows) if (c.state_key != null && !(c.state_key in sw0)) sw0[c.state_key] = c.default;
    for (const e of elements) e.sig = null; update(sw0, null, { dt: 0 });
  }

  // ---- projection and picking
  const _v4 = new THREE.Vector4(), _v3 = new THREE.Vector3(), _ray = new THREE.Ray(), _rc = new THREE.Raycaster(), _inv = new THREE.Matrix4(), _vp = new THREE.Matrix4();
  const CORNERS = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]];
  // ray (cockpit space, unit direction) against a pick box → distance or Infinity
  function rayBox(o, d, b) {
    const lo = _v3.copy(o).applyMatrix4(b.inv), ld = d.clone().transformDirection(b.inv);
    let t0 = -Infinity, t1 = Infinity;
    for (let i = 0; i < 3; i++) {
      const oo = lo.getComponent(i), dd = ld.getComponent(i), h = b.h[i];
      if (Math.abs(dd) < 1e-12) { if (oo < -h || oo > h) return Infinity; continue; }
      let a = (-h - oo) / dd, c = (h - oo) / dd; if (a > c) [a, c] = [c, a];
      t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) return Infinity;
    }
    return t1 < 0 ? Infinity : Math.max(0, t0);
  }
  const yokeBoxes = () => elements.filter((e) => e.c.art === "yoke").flatMap((e) => e.boxes.map((bx, k) => ({ k, bx })));
  function screenRects(camera, cssW, cssH) {
    group.updateWorldMatrix(true, false); camera.updateMatrixWorld();
    _vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(group.matrixWorld);
    _inv.copy(group.matrixWorld).invert();
    const cam = camera.getWorldPosition(new THREE.Vector3()).applyMatrix4(_inv), yb = yokeBoxes(), out = [];
    // where boxes are on the screen: what they span, and how many of their n corners lie behind the camera
    const extent = (list) => {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, behind = 0, n = 0;
      for (const b of list) for (const q of CORNERS) {
        _v3.set(q[0] * b.h[0], q[1] * b.h[1], q[2] * b.h[2]).applyMatrix4(b.m); _v4.set(_v3.x, _v3.y, _v3.z, 1).applyMatrix4(_vp); n++;
        if (_v4.w <= 1e-6) { behind++; continue; }
        const x = ((_v4.x / _v4.w + 1) / 2) * cssW, y = ((1 - _v4.y / _v4.w) / 2) * cssH;
        x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
      }
      return { x0, y0, x1, y1, behind, n };
    };
    for (const e of elements) {
      if (!e.ok) continue;
      for (let k = 0; k < e.copies; k++) {
        const bx = e.boxes[k] || []; if (!bx.length) continue;
        const { x0, y0, x1, y1, behind, n } = extent(bx);
        const cen = new THREE.Vector3().setFromMatrixPosition(bx[0].m);
        if (bx.length > 1) { cen.set(0, 0, 0); for (const b of bx) cen.add(new THREE.Vector3().setFromMatrixPosition(b.m)); cen.multiplyScalar(1 / bx.length); }
        if (behind === n) { out.push({ id: e.id, x: 0, y: 0, w: 0, h: 0, visible: false, copy: k }); continue; }
        const flat = e.c.art !== "yoke" && e.c.art !== "pedals" && !e.mount;
        const nrm = new THREE.Vector3().setFromMatrixColumn(bx[0].m, 2);
        const facing = !flat || nrm.dot(cam.clone().sub(cen)) > 0;
        let occluded = false;
        if (e.c.art !== "yoke") {
          const d = cen.clone().sub(cam), dist = d.length(); d.normalize();
          for (const { k: yk, bx: ybx } of yb) { if (e.mount && e.mount.yoke === yk) continue; for (const b of ybx) if (rayBox(cam, d, b) < dist - 0.01) { occluded = true; break; } if (occluded) break; }
        }
        const onScreen = x1 > 0 && y1 > 0 && x0 < cssW && y0 < cssH;
        const rec = { id: e.id, x: x0, y: y0, w: x1 - x0, h: y1 - y0, visible: behind === 0 && facing && !occluded && onScreen, copy: k }, far = L.travel(e.c);
        if (far) { const q = extent([capBox(e, k, 0), capBox(e, k, far)]); if (!q.behind) rec.reach = { x: q.x0, y: q.y0, w: q.x1 - q.x0, h: q.y1 - q.y0 }; }
        out.push(rec);
      }
    }
    return out;
  }
  function pick(ndcX, ndcY, camera) {
    group.updateWorldMatrix(true, false); camera.updateMatrixWorld();
    _rc.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
    _inv.copy(group.matrixWorld).invert(); _ray.copy(_rc.ray).applyMatrix4(_inv); _ray.direction.normalize();
    const hits = [];
    for (const e of elements) { if (!e.ok) continue; for (const bx of e.boxes) for (const b of bx) { const t = rayBox(_ray.origin, _ray.direction, b); if (t < Infinity) hits.push({ id: e.id, t, a: b.h[0] * b.h[1] }); } }
    if (!hits.length) return null;
    const tMin = Math.min(...hits.map((h) => h.t));
    return hits.filter((h) => h.t <= tMin + 0.003).sort((a, b) => a.a - b.a)[0].id;
  }

  // the camera presets that look at the panel hide both yokes (and the keys on them), as the eye preset shows them
  function setYokesHidden(on) {
    on = !!on; if (on === yokesHidden) return false; yokesHidden = on;
    for (const e of elements) if (onYoke(e)) e.sig = null;
    update(lastSw || {}, lastOut, { dt: 0 });
    return true;
  }
  function repaint() { L.repaint(); if (texUp) texUp.needsUpdate = true; if (texLo) texLo.needsUpdate = true; }
  function stats() {
    const inst = {}; for (const [k, q] of Object.entries(kinds)) inst[k] = q.n;
    let meshes = 0; group.traverse((o) => { if (o.isMesh && o.visible) meshes++; });
    return { meshes, instanced: inst, elements: elements.length, paint: { upper: paint.upper, lower: paint.lower, Q: paint.Q } };
  }
  function dispose() {
    for (const k of Object.values(kinds)) k.mesh.dispose();
    for (const g of owned.geo) g.dispose(); for (const m of owned.mat) m.dispose(); for (const t of owned.tex) t.dispose();
    owned.geo.clear(); owned.mat.clear(); owned.tex.clear();
    if (group.parent) group.parent.remove(group);
    group.clear();
  }

  return {
    group, layout: L, ids: elements.map((e) => e.id),
    get variant() { return L.variant; },
    get yokesHidden() { return yokesHidden; },
    update, setScreens, markDirty, setVariant, setHighlight, setYokesHidden, screenRects, pick, repaint, stats, dispose,
    lightLevels: () => ({ ...levels, lights: { stby: stbyLight.intensity, compass: compassLight.intensity, chart: chart.intensity } }),
    highlights: () => Object.fromEntries(HIGHLIGHT_KINDS.map((k) => [k, [...hl[k]]])),
    // for tests: the instance matrices (column-major arrays) and the lamp colours of an element's parts
    parts: (id) => { const e = els.get(id); return e ? e.slots.map((sl) => ({ kind: sl.kind, role: sl.role, copy: sl.copy, hidden: sl.hidden, m: sl.matrix.toArray().map((x) => +x.toFixed(6)),
      colour: sl.kind === "lamp" && kinds.lamp.mesh.instanceColor ? [0, 1, 2].map((j) => +kinds.lamp.mesh.instanceColor.getComponent(sl.i, j).toFixed(3)) : null })) : null; },
  };
}
