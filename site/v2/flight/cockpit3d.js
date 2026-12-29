// Cessna 172S live cockpit in three.js (docs/flight-contract.md): the panel's painted faces (panelpaint.js), every control
// of data/cockpit-controls.json as an instanced 3D part that moves with sys.sw, the yokes and the pedals, the screens fed by
// displays.js, the cabin shell, and the highlight copies. WebGLRenderer, plain ES module, no DOM besides canvases.
//
//   const cp = createCockpit({ P, controls, variant, quality, detail, lights })   quality: "high" | "low" (phones): the size of the panel's paint,
//                                           the materials, and (or detail) the sides of the drawn controls
//   scene.add(cp.group)                     the cockpit frame (layout.js): +x right, +y up from the cabin floor, +z towards the pilot
//   cp.update(sys.sw, sys.out, { dt, held, servo }) → true when something moved or lit (held = sys.held: a key held down stays pressed;
//                                           servo = the autopilot's { elevator, aileron } shares: the drawn wheel follows them)
//   cp.setScreens(displays)                 { pfd, mfd, gi275, standby, compass, aoa } canvases (createDisplays() returns them)
//   cp.markDirty(displays.tick(now, view))  uploads only the screens that were redrawn
//   cp.setVariant("2017-2022" | "2023+")    the standby instruments of each variant (repaints the panel)
//   cp.setHighlight(ids, kind)              kind "select" | "step" | "ok" | "no"; [] clears that kind. Priority no > ok > select > step
//   cp.screenRects(camera, cssW, cssH)      [{ id, x, y, w, h, visible, copy }] CSS px, one per drawn copy (yoke and pedals: 2); a push-pull
//                                           knob where it stands now, with `reach` { x, y, w, h } = all of its travel (its card keeps clear of it)
//   cp.pick(ndcX, ndcY, camera)             the id under that point, or null
//   cp.repaint()                            after the canvas font has loaded
//   cp.lightLevels()                        the levels of lights.js now (panel, ped, stby, chart, disp) and the point lights' intensities
//   cp.setRenderer(r), cp.setTime("day" | "dusk" | "night"), cp.setSun(kin) → true when the light moved   the cabin's light (mats3d.js)
//   cp.dispose()                            frees every geometry, material and texture it made (the displays' canvases are theirs)
//
// Numbers about the aircraft come from P (ck.*, eng.throttle_travel_in, sys.device_min_v; layout.js reads the rest). Colours,
// tween times, line widths and highlight looks are UI constants. No Arabic is drawn here: every painted letter is Latin.

import * as THREE from "three";
import { mergeGeometries } from "three-v2/examples/jsm/utils/BufferGeometryUtils.js";
import { createLayout, BEZELS, COL, TEST_LAMP_DU, TRIM_IND, handlePivot } from "./layout.js";
import { lightLevels } from "./lights.js";
import { D2R, lin, num, clamp, GB, prim, M, T, S, RX, RZ, mul, ZERO, basisM, linkM } from "./geo3d.js";
import { KIND_GEO, ROCK, capGeometry, rockerGeometry, yokeGeometry, yokeParts, cordGeometry, pedalGeometry, pedalParts, selectorGeometry, keyGeometry, fixedGeometry, partMatrix, posOnly } from "./parts3d.js";
import { wheelOf } from "./yokegeo.js";
import { isToggle } from "./toggles.js";
import { buildCabin } from "./cabin3d.js";
import { buildHardware } from "./hardware3d.js";
import { createMats } from "./mats3d.js";
import { compassSolids, compassFace } from "./compass3d.js";

const SHADE_STEP = 0.02;   // of the wheel's travel: a smaller move than this redraws no shadow (UI)
export const HIGHLIGHT_KINDS = ["step", "select", "ok", "no"];   // later wins
export const HIGHLIGHT_COLOURS = { select: "#4fd1ff", step: "#ffc21a", ok: "#3ce35a", no: "#ff3434" };
const LAMP_ON = "#63f58a", LAMP_BAR_OFF = "#26292d", LAMP_TEST_OFF = "#1d3324", LAMP_ELT_ON = "#ff4b3a", LAMP_ELT_OFF = "#3a1c1a";

// which instanced parts an element is made of: [kind, role]. "cap" becomes capUp or capLo by the canvas its paint is on, "rock" (a
// rocker's paddle) capLo on the lower one.
function rolesOf(c) {
  const a = c.art || "", pos = c.positions;
  if (a === "key" || a === "key_red") return [["cap", "key"], ["lamp", "glow"]];
  if (a === "key_lit") return [["cap", "key"], ["lamp", "bar"]];
  if (isToggle(c)) return c.id === "stby_batt" ? [["toggle", "bat"], ["lamp", "test"]] : [["toggle", "bat"]];
  if (a.startsWith("rocker")) {
    const big = c.at && c.at[3] >= 40, r = [[big ? "rock" : "cap", "rocker"]]; if (big) r.push(["mark", "flip"]); if (c.id === "elt") r.push(["lamp", "elt"]); return r;
  }
  if (a === "pullhandle") return [["cap", "pull"], ["shaft", "pullShaft"]];
  if (a.startsWith("pullknob")) return [[a === "pullknob_red" && pos && pos.push_pull ? "mixture" : "throttle", "pullRound"], ["shaft", "pullShaft"]];   // cabin heat and air, alternate static, fuel shutoff: small round knobs
  if (a === "knob" || a === "knob_small" || a === "knob_inner") return c.type === "momentary" ? [["knob", "knob"]] : [["knob", "knob"], ["mark", "pointer"]];
  if (a === "knob_outer") return [["knob", "outer"], ["mark", "outerMark"]];
  if (a === "breaker") return [["breaker", "breaker"]];
  if (a === "met_half") return [["cap", "rocker"]];   // one half of the manual electric trim switch on the wheel: a small rocker
  if (a === "key_switch") return [["key", "keyBlade"]];
  if (a === "outlet" || a === "jack") return [["knob", "plug"]];
  if (a === "flap_lever") return [["mark", "flapStem"], ["paddle", "flapHandle"], ["mark", "flapInd"]];
  if (a === "trim_wheel") return [["wheel", "trim"], ["mark", "trimInd"]];
  if (a === "fuel_selector") return [["fsel", "fsHandle"]];
  if (a === "yoke") return [["yoke", "yoke"], ["shaft", "yokeShaft"], ["cord", "yokeCord"]];
  if (a === "pedals") return [["pedal", "pedL"], ["pedal", "pedR"], ["shaft", "armL"], ["shaft", "armR"]];
  if (a === "mic") return [["mic", "micBody"], ["mark", "micKey"]];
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
  // the materials and the light of the cabin (mats3d.js); quality "low" = a phone: plain materials, no reflections, no shadow map
  const mats = createMats({ cabin: C, level: opts.quality, wing: [v("wing.chord_line_h") - v("cabin.floor_h"), v("wing.root_le_x") - v("panel.x"), v("wing.root_le_x") - v("panel.x") + v("wing.chord_root"), v("wing.tip_end_y")], MT, TX });

  // ---- numbers
  const keyDepth = v("ck.key_depth"), keyTravel = v("ck.key_travel"), tilt = v("ck.rocker_tilt_deg") * D2R;
  const [knobH, outerH] = v("ck.knob_h"), clickRad = v("ck.knob_click_deg") * D2R, rangeRad = v("ck.knob_range_deg") * D2R;
  const cbPop = v("ck.breaker_pop_m"), ignDeg = v("ck.ignition_deg"), fsDeg = v("ck.fuel_selector_deg");
  const trimTurns = v("ck.trim_wheel_turns"), bezelDepth = v("ck.bezel_depth");
  const wheel = wheelOf(P), yokeShaftD = v("ck.yoke_shaft_d"), rudderBar = v("ck.pedal_arm"), [capDepth] = v("ck.pull_cap"), pullShaftD = v("ck.pull_shaft_d"), [flapT, flapZ] = v("ck.flap_handle");
  const pushKnob = v("ck.push_knob"), lock = v("ck.friction_lock"), toggleSize = v("ck.toggle"), trimOut = v("ck.trim_out");
  const hi = (opts.detail || opts.quality) !== "low";   // the drawing's detail: fewer sides on a phone
  const minV = has("sys.device_min_v") ? v("sys.device_min_v") : 0;

  // ---- the static paint as textures
  const Q = opts.quality || "high", ps = L.paintState;
  const paint = ps && ps.upperCanvas && ps.Q === Q ? ps : L.paint(Q);   // a layout painted at this quality is reused
  const mkTex = (canvas) => { const t = TX(new THREE.CanvasTexture(canvas)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = opts.anisotropy || (Q === "low" ? 4 : 8); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; };
  const texUp = paint.upperCanvas ? mkTex(paint.upperCanvas) : null, texLo = paint.lowerCanvas ? mkTex(paint.lowerCanvas) : null;
  const matUp = mats.panel(texUp), matLo = mats.panel(texLo);

  // panel point in cockpit space (upper face) and the rounded outline of a bezel
  const PU = (u, vv, z = 0) => { const t = L.toCockpit(u, vv, "upper"); return [t.p[0], t.p[1], z]; };
  function roundRect(x, y, w, h, r, seg = 5) {
    const out = [], cs = [[x + w - r, y + r, -90], [x + w - r, y + h - r, 0], [x + r, y + h - r, 90], [x + r, y + r, 180]];
    for (const [cx, cy, a0] of cs) for (let i = 0; i <= seg; i++) { const a = (a0 + (90 * i) / seg) * D2R; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    return out;
  }

  // ---- the panel faces (textured): the pieces of layout.js's paint, each on its plane and `lift` off it; two meshes, one per canvas
  const onPlane = (reg, u, vv, z) => { const t = L.toCockpit(u, vv, reg); return [t.p[0], t.p[1] + t.n[1] * z, t.p[2] + t.n[2] * z]; };
  for (const [canvas, mat] of [["upper", matUp], ["lower", matLo]]) {
    const gb = new GB({ uv: true, color: false });
    for (const f of L.faces) if (f.canvas === canvas) gb.poly(f.pts.map(([u, vv]) => onPlane(f.region, u, vv, f.lift)).reverse(), null, f.pts.map(([u, vv]) => L.uvAt(f.cell, u, vv)).reverse());
    const m = new THREE.Mesh(G(gb.geometry()), mat); m.name = "panel-" + canvas; group.add(m);
  }

  // ---- the cabin shell and the glass (cabin3d.js)
  for (const m of group.children) m.receiveShadow = true;   // the panel faces
  buildCabin({ L, group, G, mats });

  // ---- hardware (hardware3d.js): bezel edges, the compass and AoA housings, the hour meter box; per variant the standby gauge rims / GI 275 frame
  const byId = L.byId, rectOf = (id) => (byId.get(id) ? L.rect(byId.get(id)) : null);
  const housing = { hour_meter: 0.003 }, stand = L.onGlare;   // the compass and the AoA indicator stand on the glareshield (glaretop.js, compass3d.js)
  const hw = buildHardware({ L, G, mats, depth: bezelDepth, housing, onPlane }), hwVar = hw.variants;
  { const gb = new GB(); compassSolids(gb, stand, P, lin); const m = new THREE.Mesh(G(gb.geometry()), mats.part("hardware", MT(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })))); m.name = "stand"; m.receiveShadow = true; group.add(m); }
  group.add(hw.common, ...Object.values(hwVar));

  // ---- screens (MeshBasic, the displays' canvases); the hour meter has its own small canvas
  const screens = {};
  const scrMat = () => mats.screen(MT(new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false })));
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
  if (byId.get("magnetic_compass")) {   // not a lit screen: its card is lit by the cabin and by its own lamp, as everything else in there
    const m = new THREE.Mesh(G(compassFace(stand, P)), MT(new THREE.MeshLambertMaterial({ color: 0x000000 }))); m.name = "screen-compass"; group.add(m); screens.compass = { mesh: m, tex: null, electronic: false };
  }
  if (byId.get("aoa")) { const a = stand.aoa, r = rectOf("aoa"); screenQuad("aoa", r[0], r[1], r[2] - 6, r[3] - 6, 0); const q = PU(r[0], r[1]); screens.aoa.mesh.position.set(a.x - q[0], a.y - q[1], a.z + 0.0005); }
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
  const pedInfo = L.pedals(0);
  const solid = () => MT(new THREE.MeshLambertMaterial({ vertexColors: true }));   // what each kind is made of: mats3d.js KIND, by its name
  const kindDefs = {
    capUp: { geo: () => capGeometry(), mat: () => uvMat(texUp), uv: true },
    capLo: { geo: () => capGeometry(), mat: () => uvMat(texLo), uv: true },
    rock: { geo: () => rockerGeometry(), mat: () => uvMat(texUp), uv: true },
    knob: { geo: () => KIND_GEO.knob(hi), mat: solid },
    throttle: { geo: () => KIND_GEO.throttle(hi), mat: solid },
    mixture: { geo: () => KIND_GEO.mixture(hi), mat: solid },
    shaft: { geo: () => KIND_GEO.shaft(hi), mat: solid },
    mark: { geo: KIND_GEO.mark, mat: solid },
    breaker: { geo: () => KIND_GEO.breaker(hi), mat: solid },
    toggle: { geo: () => KIND_GEO.toggle(hi, toggleSize), mat: solid },
    wheel: { geo: () => KIND_GEO.wheel(hi), mat: solid },
    paddle: { geo: () => KIND_GEO.paddle(hi), mat: solid },
    fsel: { geo: () => selectorGeometry(hi), mat: solid },
    key: { geo: () => keyGeometry(rectOf("ignition") ? rectOf("ignition")[2] * s : 0.026, hi), mat: solid },
    mic: { geo: () => KIND_GEO.mic(hi), mat: solid },
    yoke: { geo: () => yokeGeometry(wheel, hi), mat: solid },
    cord: { geo: () => cordGeometry(v("ck.yoke_cord_d"), hi), mat: solid },
    pedal: { geo: () => pedalGeometry(pedInfo.w, pedInfo.h, hi), mat: solid },
    lamp: { geo: KIND_GEO.lamp, mat: () => MT(new THREE.MeshBasicMaterial({ toneMapped: false })) },
  };

  for (const [name, d] of Object.entries(kindDefs)) { const plain = d.mat; d.mat = () => mats.part(name, plain()); }   // the cabin's light on every kind of part
  // elements
  const elements = [], els = new Map();
  const outerAt = new Map(L.rows.filter((c) => c.art === "knob_outer").map((c) => [L.rect(c).slice(0, 2).join(","), c]));
  for (const c of L.rows) {
    if (!c.at && c.art !== "pedals") continue;
    const e = { c, id: c.id, copies: L.copies(c), slots: [], frames: [], baseM: [], boxes: [], sig: null, pulse: 0, last: undefined, mount: L.mountOf(c), ok: L.inVariant(c) };
    for (let k = 0; k < e.copies; k++) { const f = L.frame(c, k); e.frames.push(f); e.baseM.push(f ? basisM(f) : M()); }
    const capKind = (k) => ((L.uvRect(c) || {}).canvas === "lower" ? "capLo" : k === "rock" ? "rock" : "capUp");
    for (let k = 0; k < e.copies; k++) for (const [kind, role] of rolesOf(c)) e.slots.push({ kind: kind === "cap" || kind === "rock" ? capKind(kind) : kind, role, copy: k, i: -1, matrix: M(), hidden: false });
    if (c.art === "knob_inner") { const o = outerAt.get(L.rect(c).slice(0, 2).join(",")); e.zOff = o ? outerH : 0; }
    elements.push(e); els.set(c.id, e);
  }
  for (const e of elements) for (const sl of e.slots) { const k = (kinds[sl.kind] ||= { n: 0 }); sl.i = k.n++; }
  for (const [name, k] of Object.entries(kinds)) {
    const d = kindDefs[name]; k.geo = G(d.geo()); k.pos = G(posOnly(k.geo));
    if (d.uv) k.geo.setAttribute("uvRect", new THREE.InstancedBufferAttribute(new Float32Array(k.n * 4), 4));
    k.mesh = new THREE.InstancedMesh(k.geo, d.mat(), k.n); k.mesh.name = "ck-" + name; k.mesh.frustumCulled = false; k.mesh.receiveShadow = true; if (["yoke", "cord", "pedal", "shaft"].includes(name)) mats.casts(k.mesh);
    k.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < k.n; i++) k.mesh.setColorAt(i, new THREE.Color(1, 1, 1));
    group.add(k.mesh);
  }
  for (const e of elements) for (const sl of e.slots) if (kindDefs[sl.kind].uv) { const r = L.uvRect(e.c); kinds[sl.kind].geo.attributes.uvRect.setXYZW(sl.i, ...(r ? r.uv : [0, 0, 0, 0])); }
  const COLOURS = { knob: "#2b2e33", knob_small: "#2b2e33", knob_inner: "#2e3136", outer: "#24272c", pullknob_black: "#17181a",
    plug: "#18191b", socket: "#0c0d0f", pointer: "#f2f2f2", outerMark: "#d0d0d0", flapStem: "#2a2c30", flapInd: "#ff9b2e", trimInd: "#ff9b2e",
    trim: "#303237", micKey: "#6a6d73", pullShaft: "#b5b9bf", yokeShaft: "#8d9198", armL: "#4a4d53", armR: "#4a4d53" };   // the other parts carry their colours in their geometry
  for (const e of elements) for (const sl of e.slots) {
    const art = e.c.art, hex = sl.role === "knob" ? COLOURS[art] : sl.role === "pullRound" ? (sl.kind === "mixture" ? null : e.id === "fuel_shutoff" ? "#a3201a" : COLOURS.pullknob_black) : sl.role === "flip" ? (art === "rocker_red" ? COL.redFlip : art === "rocker_white" ? COL.whiteFlip : COL.rockerFlip) : COLOURS[sl.role];
    if (hex) kinds[sl.kind].mesh.setColorAt(sl.i, new THREE.Color(hex));
  }

  // ---- the still pieces round them: collars, frames, rings, the rudder bars, the microphone's bracket and cord (parts3d.js)
  { const m = new THREE.Mesh(G(fixedGeometry({ L, rows: L.rows, hi, size: { collar: v("ck.yoke_collar"), lock, knob: pushKnob, toggle: toggleSize, bar: rudderBar } })), mats.part("fixed", solid())); m.name = "ck-fixed"; m.receiveShadow = true; group.add(m); }

  // ---- state → matrices
  let T0 = 0, yokesHidden = false;
  const yokeState = [{ p: 0, r: 0 }, { p: 0, r: 0 }], shaded = { p: 0, r: 0 };   // shaded: where the wheel stood when the cabin's shadows were last asked for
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
  // what of an element's state its drawing reads: true when a part of it differs from the last look (kept in e.seen). Every frame for every element: no new objects
  const put = (q, i, x) => (Object.is(q[i], x) ? false : ((q[i] = x), true));
  const flapsNow = (out) => Math.round(num(out && out.flaps_deg) * 10) / 10, trimNow = (out, val) => Math.round(num(out && typeof out.trim === "number" ? out.trim : val) * 500) / 500;
  function differs(e, sw, out, pressed) {
    const c = e.c, a = c.art, q = e.seen || (e.seen = []), val = c.state_key != null ? sw[c.state_key] : undefined, list = Array.isArray(val);
    let d = put(q, 0, pressed);
    for (let i = 0; i < 3; i++) d = put(q, 1 + i, list ? val[i] : i ? undefined : val) || d;
    if (a === "flap_lever") d = put(q, 4, flapsNow(out)) || d;
    if (a === "trim_wheel") d = put(q, 4, trimNow(out, val)) || d;
    if (e.mount || a === "yoke") { d = put(q, 5, yokeState[0].p) || d; d = put(q, 6, yokeState[0].r) || d; }
    return d;
  }
  function stateOf(e, sw, out, pressed) {
    const c = e.c, val = c.state_key != null ? sw[c.state_key] : undefined, pos = c.positions, st = { val };
    if (Array.isArray(pos)) st.idx = Math.max(0, pos.findIndex((q) => q === val || String(q) === String(val)));
    else if (pos && pos.encoder) st.clicks = num(val);
    else if (pos && pos.min !== undefined && pos.max !== undefined && !pos.axes) st.frac = clamp((num(val, num(c.default)) - pos.min) / ((pos.max - pos.min) || 1), 0, 1);
    st.pressed = pressed;
    const a = c.art;
    if (a === "flap_lever") st.flaps = flapsNow(out);
    if (a === "trim_wheel") st.trimInd = trimNow(out, val);
    if (a === "yoke") { const y = Array.isArray(val) ? val : [0, 0]; st.p = clamp(num(y[0]), -1, 1); st.r = clamp(num(y[1]), -1, 1); }
    if (a === "pedals") { const q = Array.isArray(val) ? val : [0, 0, 0]; st.rud = clamp(num(q[0]), -1, 1); st.bl = clamp(num(q[1]), 0, 1); st.br = clamp(num(q[2]), 0, 1); }
    return st;
  }
  // a rocker's (and a toggle's) tilt about its x axis: + = the top out. Two positions: ON = the top pressed in. Three: the default sits in the
  // middle, the first position at the top, the last one (TEST, RESET, NOSE UP) at the bottom.
  function rockerAngle(c, st) {
    const n = (c.positions || []).length;
    if (n === 2) return st.idx === 1 ? -tilt : tilt;
    if (n === 3) return c.positions[st.idx] === c.default ? 0 : st.idx === 2 ? tilt : -tilt;
    return 0;
  }
  // how far a push-pull knob stands off its hole now (m): the drawing, the pick box and the hit area read the same (review eyes3)
  const isPush = (c) => !!(c.positions && c.positions.push_pull), rockH = keyDepth * 2.2, _p = new THREE.Vector3();
  // a push-pull knob's size and where it stands when it is pushed in: against the friction lock, or its own collar; [diameter, depth, off the panel]
  const knobOf = (c, f) => (!isPush(c) ? [Math.min(f.w, f.h), capDepth * 1.6, 0.0012] : c.art === "pullknob_red" ? [pushKnob[2], pushKnob[3], lock[1] * 0.7] : [pushKnob[0], pushKnob[1], lock[1]]);
  // the parking brake's handle: pulled aft and turned 90 degrees down when it is set (IM 7-43), about its right end, the grip to the left (Figure 7-2 item 35)
  const pivotOf = (c, f) => (c.art === "pullhandle" ? handlePivot(f.w, f.h) : 0);
  const swing = (c, st, f) => { const p = pivotOf(c, f); return p && st && st.idx === 1 ? mul(T(p, 0, 0), RZ(Math.PI / 2), T(-p, 0, 0)) : T(0, 0, 0); };
  const pullOf = (c, st) => L.travel(c) * (c.positions && c.positions.push_pull ? 1 - (st.frac ?? 0) : st.frac !== undefined ? st.frac : st.idx === 1 ? 1 : 0);
  const FAR_END = { idx: 1 };   // the other end of a two-position handle
  // a slot's matrix in its element's frame (or, for the yoke and the pedals, in the cockpit frame)
  function localOf(e, sl, st) {
    const c = e.c, f = e.frames[sl.copy] || e.frames[0], w = f.w, h = f.h, k = f.k, role = sl.role;
    const knobAngle = () => (st.clicks !== undefined ? -st.clicks * clickRad : st.frac !== undefined ? -(st.frac - 0.5) * rangeRad : 0);
    const press = st.pressed ? keyTravel : 0;
    switch (role) {
      case "key": return mul(T(0, 0, -press), S(w, h, keyDepth));
      case "glow": return mul(T(0, h * 0.3, keyDepth - press + 0.0003), S(w * 0.5, h * 0.13, 1));
      case "bar": return mul(T(0, h / 2 + 4 * k, 0.0004), S(w * 0.36, 2.6 * k, 1));   // on the audio panel just above its key, so the key keeps its words
      case "test": return mul(T(TEST_LAMP_DU * k, 0, 0.0004), S(10 * k, 10 * k, 1));
      case "elt": return mul(RX(rockerAngle(c, st)), T(0, 0, rockH * (c.at[3] >= 40 ? ROCK.mid : 1) + 0.0004), S(9 * k, 9 * k, 1));   // the annunciator in the middle of the rocker
      case "rocker": return mul(RX(rockerAngle(c, st)), S(w, h, rockH));
      case "bat": return mul(T(0, 0, 0.0006), RX((rockerAngle(c, st) / tilt) * toggleSize[3] * D2R));
      case "flip": {   // the lighter half on the protruding end (the flat cockpit's .flip), none in a 3-position switch's middle: it lies on that half of the face
        const a = rockerAngle(c, st); if (a === 0) return ZERO.clone(); const sg = a > 0 ? 1 : -1, y = ROCK.y * h, rise = Math.atan2((ROCK.end - ROCK.mid) * rockH, y);
        return mul(RX(a), T(0, (sg * y) / 2, ((ROCK.end + ROCK.mid) / 2) * rockH), RX(sg * rise), T(0, 0, 0.0002), S(w - 6 * k, y / Math.cos(rise) - 3 * k, 0.0003));
      }
      case "socket": return mul(T(0, 0, 0.0002), S(w * 0.94, h * 0.94, 0.0003));
      case "pull": case "pullRound": case "pullShaft": {
        const pull = pullOf(c, st), [D, H, z0] = knobOf(c, f);
        if (role === "pullShaft") return pull + z0 > 1e-4 ? mul(T(pivotOf(c, f), 0, 0), S(pullShaftD, pullShaftD, pull + z0 + 0.002)) : ZERO.clone();
        if (role === "pullRound") return mul(T(0, 0, pull + z0), S(D, D, H));
        return mul(T(0, 0, pull), swing(c, st, f), S(w, h, capDepth));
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
      case "keyBlade": return RZ(-num(ignDeg[st.idx]) * D2R);
      case "plug": return st.idx === 1 ? S(w * 0.8, w * 0.8, 0.025) : ZERO.clone();
      case "flapStem": case "flapHandle": {
        const r = L.rect(c), y = -(L.flapDetentV(c, st.idx) - r[1]) * k;
        return role === "flapStem" ? mul(T(0, y, flapZ * 0.34), S(flapT * 0.34, flapT * 0.5, flapZ * 0.68)) : mul(T(0, y, flapZ - flapT), S(w * 0.98, flapT * 0.42, flapT * 1.65));
      }
      case "flapInd": { const r = L.rect(c), y = -(L.flapIndicatorV(c, st.flaps) - r[1]) * k; return mul(T(-w / 2 - 38 * k, y, 0.0015), S(9 * k, 4 * k, 0.003)); }
      case "trim": { const R = h / 2; return mul(T(0, 0, -(1 - trimOut) * R), RX(num(st.val) * trimTurns * 2 * Math.PI), S(w * 0.72, 2 * R, 2 * R)); }
      case "trimInd": return mul(T(-w / 2 - TRIM_IND.du * k, -(TRIM_IND.dv + st.trimInd * (TRIM_IND.half - 4)) * k, 0.0015), S(8 * k, 3.5 * k, 0.003));
      case "fsHandle": return mul(RZ(-num(fsDeg[st.idx]) * D2R), S(w, w, w));
      case "micBody": return mul(T(0, 0, 0.0025), S(w, h, w * 0.55));
      case "micKey": return mul(T(-w * 0.47 + (st.pressed ? 0.0012 : 0), h * 0.16, 0.0025 + w * 0.26), S(0.003, h * 0.22, w * 0.3));
      case "yoke": return yokeM(sl.copy);
      case "yokeShaft": { const y = L.yoke(sl.copy); return mul(T(y.root[0], y.root[1], 0), S(yokeShaftD, yokeShaftD, y.hub[2] + yokeState[0].p * y.travel + wheel.housing.back)); }
      case "yokeCord": { const y = L.yoke(sl.copy), b = _p.set(0, wheel.housing.bottom * 0.9, wheel.housing.back * 0.5).applyMatrix4(yokeM(sl.copy)); return linkM([y.root[0], y.root[1] - 0.045, 0.001], [b.x, b.y, b.z], 1); }
      case "pedL": case "pedR": {
        const q = L.pedals(sl.copy), left = role === "pedL", p = left ? q.left : q.right, dz = (left ? 1 : -1) * st.rud * q.travel, toe = (left ? st.bl : st.br) * q.toeDeg;
        const tl = q.tiltDeg * D2R;
        return mul(T(p[0], p[1] - (q.h / 2) * Math.cos(tl), p[2] + dz), RX(-(tl + toe * D2R)));
      }
      case "armL": case "armR": {   // from the rudder bar to the pedal's hinge
        const q = L.pedals(sl.copy), left = role === "armL", p = left ? q.left : q.right;
        return linkM([p[0], rudderBar[0], p[2] - rudderBar[1]], [p[0], p[1] - (q.h / 2) * Math.cos(q.tiltDeg * D2R), p[2] + (left ? 1 : -1) * st.rud * q.travel], 0.013);
      }
    }
    return ZERO.clone();
  }
  const baseOf = (e, copy) => (e.c.art === "yoke" || e.c.art === "pedals" ? M() : e.mount ? mul(yokeM(e.mount.yoke), T(...L.yoke(e.mount.yoke).hub.map((x) => -x)), e.baseM[0]) : e.baseM[copy]);

  // pick boxes: { m (box → cockpit, no scale), inv, h: [hx, hy, hz], part? }; a number = metres off the panel, a function = of the element's frame
  const DEPTH = { key: keyDepth, key_lit: keyDepth, key_red: keyDepth, met_half: 0.01, knob: knobH, knob_small: knobH, knob_inner: knobH + outerH, knob_outer: outerH,
    pullhandle: capDepth * 2.5, breaker: cbPop * 2.6, key_switch: 0.031, counter: 0.004, outlet: 0.005, jack: 0.005, flap_lever: flapZ + flapT * 0.7, trim_wheel: (f) => (trimOut * f.h) / 2, fuel_selector: (f) => f.w * 0.58, mic: (f) => 0.003 + f.w * 0.56,
    screen: 0.002, screen_part: 0.003, screen_small: 0.002, gauge: bezelDepth + 0.002, compass: stand.compass.d + 0.002, aoa: stand.aoa.d + 0.002 };
  const mkBox = (m, h) => ({ m, inv: m.clone().invert(), h });
  const wheelBoxes = yokeParts(wheel).map((q) => ({ m: partMatrix(q), h: q.s.map((x) => x / 2) })), pedalBox = pedalParts(pedInfo.w, pedInfo.h)[0];
  function boxesOf(e, copy, st) {
    const c = e.c, f = e.frames[copy];
    if (c.art === "yoke") { if (yokesHidden) return []; const ym = yokeM(copy); return wheelBoxes.map((q) => mkBox(mul(ym, q.m), q.h)); }
    if (c.art === "pedals") return e.slots.filter((sl) => sl.copy === copy && sl.kind === "pedal").map((sl) => mkBox(mul(sl.matrix, T(...pedalBox.c)), pedalBox.s.map((x) => x / 2)));
    if (!f) return [];
    const pull = pullOf(c, st), knob = capBox(e, copy, pull, st), len = pull + knobOf(c, f)[2];
    return pull > 1e-4 ? [knob, mkBox(mul(baseOf(e, copy), T(pivotOf(c, f), 0, len / 2)), [pullShaftD / 2, pullShaftD / 2, len / 2])] : [knob];   // pulled out: the knob where it is, and its shaft
  }
  // the box of an element's face, standing `out` metres off the panel
  function capBox(e, copy, out, st = null) {
    const c = e.c, f = e.frames[copy];
    if (isPush(c)) { const [D, H, z0] = knobOf(c, f), d = H + (out ? 0 : z0); return mkBox(mul(baseOf(e, copy), T(0, 0, out + z0 + H - d / 2)), [D / 2, D / 2, d / 2]); }   // pushed in: down to the panel
    const D = DEPTH[c.art], d = typeof D === "function" ? D(f) : D ?? (isToggle(c) ? toggleSize[0] : c.art && c.art.startsWith("rocker") ? rockH + (f.h / 2) * Math.sin(tilt) : c.art && c.art.startsWith("pullknob") ? capDepth * 1.6 + 0.0012 : 0.006);
    if (c.art === "breaker" && st && st.idx === 1) out += cbPop;   // popped: its button stands further out
    return mkBox(mul(baseOf(e, copy), swing(c, st, f), T(0, 0, out + d / 2)), [f.w / 2, f.h / 2, d / 2]);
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
  compassLight.position.set(stand.compass.x, stand.compass.y + 0.012, stand.compass.z + 0.045);
  function placeStbyLight() {   // the centre of this variant's standby instruments (the three gauges, or the GI 275)
    const ids = L.variant === "2017-2022" ? ["sb_asi", "sb_ai", "sb_alt"] : ["gi275"], rs = ids.map(rectOf).filter(Boolean);
    if (!rs.length) return;
    const u = rs.reduce((a, r) => a + r[0], 0) / rs.length, vv = rs.reduce((a, r) => a + r[1], 0) / rs.length;
    stbyLight.position.set(...PU(u, vv).slice(0, 2), 0.12);
  }
  const chart = new THREE.PointLight("#fff1dc", 0, 0.7, 2); { const y = L.yoke(0); chart.position.set(y.hub[0], y.hub[1] + wheel.housing.bottom - 0.01, y.hub[2]); } chart.name = "chart-light"; group.add(chart);
  if (opts.lights !== false) mats.lights(group);
  let lightSig = "";
  // the display dimmer at or below its auto_at position (data/cockpit-controls.json) is the automatic mode: full brightness here
  const dispDim = byId.get("dim_displays"), dispAuto = dispDim && Number.isFinite(dispDim.auto_at) ? dispDim.auto_at : -Infinity;
  let levels = lightLevels({}, null, { minV, dispAuto });
  function lighting(sw, out) {
    const L2 = lightLevels(sw, out, { minV, dispAuto });
    let same = !!lightSig; for (const k in L2) if (!same || !Object.is(L2[k], lightSig[k])) { same = false; break; }
    if (same) return false; lightSig = levels = L2;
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
    // the wheel stands where the elevator and the ailerons stand: the pilot's hand and, with the autopilot flying, its servos (sim/loop.js)
    const yv = Array.isArray(sw["ctl.yoke"]) ? sw["ctl.yoke"] : [0, 0], sv = o.servo || {};
    yokeState[0].p = clamp(num(yv[0]) + num(sv.elevator), -1, 1); yokeState[0].r = clamp(num(yv[1]) + num(sv.aileron), -1, 1);
    const moved = [];
    for (const e of elements) {
      const pressed = pressedNow(e, sw, held);
      if (!differs(e, sw, out, pressed) && !e.old) continue;
      e.old = false; place(e, stateOf(e, sw, out, pressed)); moved.push(e.id); changed = true;
    }
    if (lamps(out)) changed = true;
    if (lighting(sw, out)) changed = true;
    if (out && out.eng && drawHours(out.eng.hobbs_h)) changed = true;
    // the shadows follow what moved; the wheel under the autopilot's small corrections (every frame) leaves them until it shows
    const ys = yokeState[0], shake = Math.abs(ys.p - shaded.p) < SHADE_STEP && Math.abs(ys.r - shaded.r) < SHADE_STEP && moved.every((id) => { const c = L.byId.get(id); return c.art === "yoke" || !!L.mountOf(c); });
    for (const k of dirtyKinds) { kinds[k].mesh.instanceMatrix.needsUpdate = true; if (kinds[k].mesh.castShadow && !shake) { mats.stale(); shaded.p = ys.p; shaded.r = ys.r; } }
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
    mats.bezels(BEZELS.filter((b) => !b.variant || b.variant === vr).map((b) => [...PU(b.r[0] + b.r[2] / 2, b.r[1] + b.r[3] / 2).slice(0, 2), (b.r[2] / 2) * s, (b.r[3] / 2) * s]));   // the shade round them
    for (const e of elements) { e.ok = L.inVariant(e.c); e.old = true; }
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
    for (const e of elements) e.old = true; update(sw0, null, { dt: 0 });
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
    // the middle of a box's face towards the pilot, on the screen: where a finger aims
    const faceAt = (b) => { _v3.set(0, 0, b.h[2]).applyMatrix4(b.m); _v4.set(_v3.x, _v3.y, _v3.z, 1).applyMatrix4(_vp); return [((_v4.x / _v4.w + 1) / 2) * cssW, ((1 - _v4.y / _v4.w) / 2) * cssH]; };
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
        if (far) { const q = extent([capBox(e, k, 0), capBox(e, k, far), capBox(e, k, far, FAR_END), bx[0]]); if (rec.visible && bx.length > 1) rec.aim = faceAt(bx[0]); if (!q.behind) rec.reach = { x: q.x0, y: q.y0, w: q.x1 - q.x0, h: q.y1 - q.y0 }; }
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

  // where a control's travel lies on the screen, for the hand that drags it from x, y (drag3d.js): in CSS px of the scene
  //   the wheel { span } its width · a pedal { side, h, t, heel } which one (−1 left), its height, where along it the hand took it (0 hinge,
  //   1 toe), whether its foot is in sight
  //   a push-pull knob, the flap lever { a, b } its two ends (pushed in → pulled out, 0 → FULL) · the trim wheel { a, b } the way of its
  //   near side for +1 of trim · a knob { c, clickDeg } its centre. null = not to be seen
  function grip(id, camera, cssW, cssH, x, y) {
    const e = els.get(id); if (!e || !e.ok || !e.boxes.some((b) => b.length)) return null;
    group.updateWorldMatrix(true, false); camera.updateMatrixWorld();
    _vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(group.matrixWorld);
    const px = (m, a, b, z) => { _v3.set(a, b, z).applyMatrix4(m); _v4.set(_v3.x, _v3.y, _v3.z, 1).applyMatrix4(_vp); return _v4.w > 1e-6 ? [((_v4.x / _v4.w + 1) / 2) * cssW, ((1 - _v4.y / _v4.w) / 2) * cssH] : null; };
    const far = (p) => (p ? Math.hypot(p[0] - x, p[1] - y) : Infinity), c = e.c, least = (list, f) => list.reduce((a, b) => (f(b) < f(a) ? b : a));
    if (c.art === "yoke") {
      const both = e.boxes.map((_, k) => { const m = yokeM(k), h = L.yoke(k).width / 2; return { c: px(m, 0, 0, 0), l: px(m, -h, 0, 0), r: px(m, h, 0, 0) }; }).filter((q) => q.c && q.l && q.r);
      if (!both.length) return null;
      const q = least(both, (w) => far(w.c)); return { span: Math.hypot(q.r[0] - q.l[0], q.r[1] - q.l[1]) };
    }
    if (c.art === "pedals") {
      const all = e.slots.filter((s) => s.kind === "pedal").map((s) => { const a = px(s.matrix, 0, 0, 0), b = px(s.matrix, 0, pedInfo.h, 0); return a && b ? { side: s.role === "pedL" ? -1 : 1, a, b, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] } : null; }).filter(Boolean);
      if (!all.length) return null;
      const q = least(all, (w) => far(w.m)), u = [q.b[0] - q.a[0], q.b[1] - q.a[1]], h = Math.hypot(...u) || 1;
      return { side: q.side, h, heel: q.a[1] < cssH - 8 && q.a[1] > 0, t: ((x - q.a[0]) * u[0] + (y - q.a[1]) * u[1]) / (h * h) };
    }
    const k = least(e.frames.map((_, i) => i), (i) => far(px(baseOf(e, i), 0, 0, 0))), m = baseOf(e, k), f = e.frames[k], ends = (a, b) => (a && b ? { a, b } : null);
    if (c.art === "flap_lever") { const r = L.rect(c), at = (i) => px(m, 0, -(L.flapDetentV(c, i) - r[1]) * f.k, flapZ); return ends(at(0), at(c.positions.length - 1)); }
    if (c.art === "trim_wheel") {
      const R = f.h / 2, z = trimOut * R, a = px(m, 0, 0, z), b = px(m, 0, -0.005, z); if (!a || !b) return null;
      const s = (trimTurns * 2 * Math.PI * R) / 0.005; return { a, b: [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s] };
    }
    const far1 = L.travel(c); if (far1) { const z = knobOf(c, f)[2]; return ends(px(m, 0, 0, z), px(m, 0, 0, z + far1)); }
    const o = px(m, 0, 0, knobH); return o ? { c: o, clickDeg: clickRad / D2R } : null;
  }

  // the camera presets that look at the panel hide both yokes (and the keys on them), as the eye preset shows them
  function setYokesHidden(on) {
    on = !!on; if (on === yokesHidden) return false; yokesHidden = on;
    for (const e of elements) if (onYoke(e)) e.old = true;
    update(lastSw || {}, lastOut, { dt: 0 });
    return true;
  }
  function repaint() { L.repaint(); if (texUp) texUp.needsUpdate = true; if (texLo) texLo.needsUpdate = true; }
  function stats() {
    const inst = {}; for (const [k, q] of Object.entries(kinds)) inst[k] = q.n;
    let meshes = 0, triangles = 0; group.traverse((o) => { if (o.isMesh && o.visible) { meshes++; const g = o.geometry; triangles += ((g.index ? g.index.count : (g.attributes.position || {}).count || 0) / 3) * (o.isInstancedMesh ? o.count : 1); } });
    return { meshes, triangles, level: mats.level, instanced: inst, elements: elements.length, paint: { upper: paint.upper, lower: paint.lower, Q: paint.Q } };
  }
  function dispose() {
    for (const k of Object.values(kinds)) k.mesh.dispose();
    mats.dispose();
    for (const g of owned.geo) g.dispose(); for (const m of owned.mat) m.dispose(); for (const t of owned.tex) t.dispose();
    owned.geo.clear(); owned.mat.clear(); owned.tex.clear();
    if (group.parent) group.parent.remove(group);
    group.clear();
  }

  return {
    group, layout: L, ids: elements.map((e) => e.id),
    get variant() { return L.variant; },
    get yokesHidden() { return yokesHidden; },
    // the cabin's light (mats3d.js): the renderer for the reflections, the time of day, the sun as the aircraft turns (true = draw again), the shadow map
    setRenderer: mats.setRenderer, setTime: mats.setTime, setSun: mats.sun, setShadow: mats.shadow, level: mats.level,
    update, setScreens, markDirty, setVariant, setHighlight, setYokesHidden, screenRects, pick, grip, repaint, stats, dispose,
    lightLevels: () => ({ ...levels, lights: { stby: stbyLight.intensity, compass: compassLight.intensity, chart: chart.intensity } }),
    highlights: () => Object.fromEntries(HIGHLIGHT_KINDS.map((k) => [k, [...hl[k]]])),
    // for tests: the instance matrices (column-major arrays) and the lamp colours of an element's parts
    boxes: (id) => { const e = els.get(id); return e ? e.boxes.flat().map((b) => ({ m: b.m.toArray(), h: b.h.slice() })) : null; },   // for tests: the pick boxes (centre and axes, half sizes)
    parts: (id) => { const e = els.get(id); return e ? e.slots.map((sl) => ({ kind: sl.kind, role: sl.role, copy: sl.copy, hidden: sl.hidden, m: sl.matrix.toArray().map((x) => +x.toFixed(6)),
      colour: sl.kind === "lamp" && kinds.lamp.mesh.instanceColor ? [0, 1, 2].map((j) => +kinds.lamp.mesh.instanceColor.getComponent(sl.i, j).toFixed(3)) : null })) : null; },
  };
}
