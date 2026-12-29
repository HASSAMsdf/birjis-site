// Cessna 172S live cockpit: where everything sits (docs/flight-contract.md, "Coordinates").
// Plain ES module, no three.js: panel units → cockpit metres, the camera presets, and the panel's paint (panelpaint.js: two canvases). The mapping
// and the presets also run in Node.
//
//   const L = createLayout(P, controls, { variant: "2017-2022" | "2023+", quality: "high" | "low" })
//   P         sim/params.js (P.v(id)); every number about the aircraft is a row of data/c172s-training-values.json:
//             ck.* (this cockpit's geometry), panel.*, seat.*, windshield.*, door.*, cabin.floor_h, fuselage.width_max.
//   controls  data/cockpit-controls.json (the object or its controls array): at = [middle u, middle v, width, height] in panel units
//
// Cockpit frame (metres): +x to the pilot's right, +y up from the cabin floor, +z from the panel face towards the pilot.
// Panel units: u to the right (800 = the middle of the aircraft), v down from the panel's top; s = ck.scale metres. Places were measured on the
// photograph of the panel (IM Figure 7-2, PDF 207: tools/flight/mk_controls.mjs says how). One scale everywhere. The drawing folds at three lines:
//   upper (v ≤ ck.lower_bend[0]):  x = (u − 800)·s, y = ck.panel_top − v·s, z = 0
//   band  (below the bend):        leans towards the pilot by ck.lower_bend[1]° (magnetos, breakers, throttle, flaps, cabin heat and air);
//                                  the panel ends at v = ck.panel_bottom_v, what hangs under it (the parking brake) goes on in the same plane
//   ped   (ck.pedestal_u, below the panel):  the pedestal's slope, ck.pedestal_deg from vertical, down to v = ck.pedestal_floor_v
//   foot  (below that):            the fuel selector's face, ck.pedestal_foot = [its length, its degrees from vertical]
// The panel's face runs to the cabin's walls; what lies past its rounded outline (ck.panel_outline, cabin.outline) is painted near black.
// The wheels' own places in the drawing lie under the panel, clear of everything: a control inside one is mounted on that wheel (mountOf).
// L.toCockpit(u, v) → { p, n, up, right, k, region }: the point, the outward normal, the panel's "up" (towards smaller v), right
// (+x) and k = metres per panel unit for sizes drawn there. Region: "upper" | "band" | "ped" | "foot".

import { createPanelPaint, YOKE_KEY_SCALE, LABELS, COL, cbLines, TEST_LAMP_DU, TRIM_IND } from "./panelpaint.js";
export { YOKE_KEY_SCALE, LABELS, COL, cbLines, TEST_LAMP_DU, TRIM_IND };
import { cabinRows } from "./glare.js";
import { glareTop } from "./glaretop.js";
import { wheelOf } from "./yokegeo.js";

// the frames of the displays and the audio panel (measured on the photograph): [u, v, w, h] top-left, corner radius. Not controls.
export const BEZELS = [
  { id: "pfd", r: [50, 60, 610, 396], rx: 9 },
  { id: "audio", r: [689, 60, 66, 396], rx: 5 },
  { id: "mfd", r: [782, 60, 610, 396], rx: 9 },
  { id: "gi275", r: [1412, 272, 136, 136], rx: 18, fill: "#1b1d21", variant: "2023+" },
];
// the flap lever's slot: the first detent below the slot's top, and the step between detents (panel units)
const FLAP_TOP = 14, FLAP_STEP = 26;
export const handlePivot = (w, h) => (w - h) / 2;   // the parking brake's handle turns about its right end (Figure 7-2 item 35): how far right of its middle, from its width and height
const TOGGLE_WORDS = [28, -36, 67];   // UI (panel units): the words painted round a toggle switch that stands alone (STBY BATT, its bracket, OFF and the lamp beside it: panelpaint.js) reach this far above it, to its left and to its right

const D2R = Math.PI / 180;
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export function createLayout(P, controls, opts = {}) {
  if (!P || typeof P.v !== "function") throw new Error("layout: P (sim/params.js) is required");
  const rows = Array.isArray(controls) ? controls : controls && controls.controls;
  const camOrder = Object.keys((!Array.isArray(controls) && controls && controls.cameras) || {});
  const cbRowsData = !Array.isArray(controls) && controls && Array.isArray(controls.cb_rows) ? controls.cb_rows : null;
  if (!Array.isArray(rows)) throw new Error("layout: controls must be data/cockpit-controls.json (or its controls array)");
  const v = (id) => P.v(id);
  let variant = opts.variant === "2023+" ? "2023+" : "2017-2022";

  // ---- numbers (data/c172s-training-values.json) ----
  const s = v("ck.scale"), top = v("ck.panel_top");
  const [vb, bendDeg] = v("ck.lower_bend"), vp = v("ck.panel_bottom_v");
  const [pu0, pu1] = v("ck.pedestal_u"), vs = v("ck.pedestal_floor_v"), pedDeg = v("ck.pedestal_deg"), [footLen, footDeg] = v("ck.pedestal_foot"), v1 = vs + footLen;
  const eye = v("ck.eye").slice();
  const floorH = v("cabin.floor_h"), panelX = v("panel.x");
  const halfW = v("fuselage.width_max") / 2 - v("ck.wall");
  const bezelDepth = v("ck.bezel_depth");
  const uL = 800 - halfW / s, uR = 800 + halfW / s;     // the panel's face reaches the cabin walls
  // the planes the drawing folds into: where each begins (y, z) and its lean from vertical
  const plane = (v0, y0, z0, deg) => { const a = deg * D2R, sa = Math.sin(a), ca = Math.cos(a); return { v0, y0, z0, sa, ca, at: (vv) => { const d = (vv - v0) * s; return [y0 - d * ca, z0 + d * sa]; } }; };
  const upperP = plane(0, top, 0, 0), bandP = plane(vb, ...upperP.at(vb), bendDeg), pedP = plane(vp, ...bandP.at(vp), pedDeg), footP = plane(vs, ...pedP.at(vs), footDeg);
  const PLANES = { upper: upperP, band: bandP, ped: pedP, foot: footP };
  const [yb] = upperP.at(vb), [yB, zB] = bandP.at(vp), [yS, zS] = pedP.at(vs), [yF, zF] = footP.at(v1);

  const regionOf = (u, vv) => (vv <= vb ? "upper" : vv <= vp || u < pu0 || u > pu1 ? "band" : vv <= vs ? "ped" : "foot");
  function toCockpit(u, vv, region) {
    const r = region || regionOf(u, vv), q = PLANES[r], [y, z] = q.at(vv);
    return { p: [(u - 800) * s, y, z], n: [0, q.sa, q.ca], up: [0, q.ca, -q.sa], right: [1, 0, 0], k: s, region: r };
  }

  // ---- controls ----
  const byId = new Map(rows.map((c) => [c.id, c]));
  const inVariant = (c) => !c.variant || c.variant === variant;
  const rect = (c, copy = 0) => { const a = copy ? c.also_at : c.at; return a ? a.slice() : null; };
  const inRect = (r, u, vv) => u >= r[0] && u <= r[0] + r[2] && vv >= r[1] && vv <= r[1] + r[3];
  const bezelOf = (u, vv) => BEZELS.find((b) => (!b.variant || b.variant === variant) && inRect(b.r, u, vv));
  // the yoke copies: elements whose centre lies in a yoke's flat rect are mounted on that yoke (the pilot's keys, the right wheel's PTT)
  const yokeRow = rows.find((c) => c.art === "yoke");
  const yokeRects = yokeRow ? [rect(yokeRow, 0), yokeRow.also_at ? rect(yokeRow, 1) : null].filter(Boolean) : [];
  function mountOf(c) {
    if (!c.at || c.art === "yoke") return null;
    const r = rect(c); for (let i = 0; i < yokeRects.length; i++) { const y = yokeRects[i]; if (Math.abs(r[0] - y[0]) <= y[2] / 2 && Math.abs(r[1] - y[1]) <= y[3] / 2) return { yoke: i, du: r[0] - y[0], dv: r[1] - y[1] }; }
    return null;
  }
  const copies = (c) => (c.art === "pedals" ? 2 : c.also_at ? 2 : 1);
  // how far the knob of a push-pull element stands off its hole when it is pulled out (m); 0 for every other element
  const travel = (c) => (!String(c.art).startsWith("pull") ? 0 : c.positions && c.positions.push_pull ? v("eng.throttle_travel_in") * 0.0254 : v("ck.pull_travel_m"));

  // yoke geometry: the shaft leaves the panel at (at.u, ck.yoke_v); the wheel sits ck.yoke_z towards the pilot
  const yokeV = v("ck.yoke_v"), yokeZ = v("ck.yoke_z"), [yokeW, yokeHorn, yokeGrip] = v("ck.yoke_size");
  const wheel = wheelOf(P), yokeKeyZ = wheel.housing.front + 0.004;   // the switches on the grips (yokegeo.js); any other key on a wheel stands on its pad
  function yoke(copy = 0) {
    const r = yokeRects[copy]; if (!r) return null;
    const root = toCockpit(r[0], yokeV, "upper").p;
    return { root, hub: [root[0], root[1], yokeZ], width: yokeW, horn: yokeHorn, grip: yokeGrip, k: yokeW / r[2], travel: v("ck.yoke_travel_m"), rollDeg: v("ck.yoke_roll_deg") };
  }
  // pedals: one pair under each yoke
  const [pedHalf] = [v("ck.pedal_pair_half")], [pedW, pedH] = v("ck.pedal_size"), [pedY, pedZ] = v("ck.pedal_pos");
  function pedals(copy = 0) {
    const r = yokeRects[copy] || yokeRects[0]; if (!r) return null;
    const x = (r[0] - 800) * s;
    return { centre: [x, pedY, pedZ], left: [x - pedHalf, pedY, pedZ], right: [x + pedHalf, pedY, pedZ], w: pedW, h: pedH, tiltDeg: v("ck.pedal_tilt_deg"), travel: v("ck.pedal_travel_m"), toeDeg: v("ck.toe_brake_deg") };
  }

  let onGlare = null; const glare = () => (onGlare ||= glareTop(P, cabin, (id) => { const c = byId.get(id), r = c ? rect(c) : [0, 0, 0, 0]; return [r[2] * s, r[3] * s]; }));
  // an element's frame: where its face centre is, its basis and its size in metres (copy 1 = its also_at drawing)
  function frame(c, copy = 0) {
    if (c.art === "yoke") { const y = yoke(copy), b = wheel.box; return y && { p: add(y.hub, [0, (b[2] + b[3]) / 2, 0]), n: [0, 0, 1], up: [0, 1, 0], right: [1, 0, 0], k: y.k, w: y.width, h: b[3] - b[2], region: "yoke", base: 0 }; }
    if (c.art === "pedals") { const q = pedals(copy); return q && { p: q.centre, n: [0, 0, 1], up: [0, 1, 0], right: [1, 0, 0], k: s, w: 2 * pedHalf + pedW, h: pedH, region: "floor", base: 0 }; }
    const r = rect(c, copy); if (!r) return null;
    const g = c.id === "magnetic_compass" ? glare().compass : c.id === "aoa" ? glare().aoa : null;   // these two stand on the glareshield (glaretop.js)
    if (g) return { p: [g.x, g.y - g.low / 2, g.z - g.d], n: [0, 0, 1], up: [0, 1, 0], right: [1, 0, 0], k: s, w: g.w, h: g.h + g.low, region: "glare", base: g.d };
    const m = mountOf(c);
    if (m) {   // on a yoke: placed in the wheel's plane at its offset on the flat drawing (wheel scale), YOKE_KEY_SCALE x the panel keys
      const y = yoke(m.yoke), k = s * YOKE_KEY_SCALE, g = wheel.key(c.id);
      if (g) return { p: add(y.hub, g.p), n: g.n, up: g.up, right: g.right, k: g.w / r[2], w: g.w, h: g.h, region: "yoke", yoke: m.yoke, base: 0 };
      return { p: add(y.hub, [m.du * y.k, -m.dv * y.k, yokeKeyZ]), n: [0, 0, 1], up: [0, 1, 0], right: [1, 0, 0], k, w: r[2] * k, h: r[3] * k, region: "yoke", yoke: m.yoke, base: 0 };
    }
    const t = toCockpit(r[0], r[1]), bz = t.region === "upper" && bezelOf(r[0], r[1]) ? bezelDepth : painter.liftAt(t.region, r[0], r[1]);
    return { ...t, p: add(t.p, mul(t.n, bz)), w: r[2] * t.k, h: r[3] * t.k, base: bz };
  }
  // the 4 face corners of an element (copy), plus one point out along the normal (what it occupies); the 8 of a housing on the glareshield
  function corners(c, copy = 0, depth = 0.01) {
    const f = frame(c, copy); if (!f) return [];
    const hw = f.w / 2, hh = f.h / 2, out = [];
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) out.push(add(add(f.p, mul(f.right, a * hw)), mul(f.up, b * hh)));
    if (f.region === "glare") for (const q of out.slice()) out.push(add(q, mul(f.n, f.base)));   // a housing: its front face too
    else out.push(add(f.p, mul(f.n, depth)));
    return out;
  }

  // ---- cabin numbers (the 3D model's estimates, so the cockpit fits the aircraft: windshield.*, door.*, seat.*) ----
  const X = (x) => x - panelX, H = (h) => h - floorH;   // model X (behind the spinner) → z, model H (above ground) → y
  const [wbX, wbH] = v("windshield.base"), [wtX, wtH] = v("windshield.top");
  const [dX0, dX1] = v("door.box");
  const cabin = {
    halfW, floorY: 0, s, top, vb, vp, yb, yB, zB, bendDeg, pedDeg, tunnelH: v("ck.tunnel_h"), pu0, pu1, vs, v1, uL, uR,
    pedX: [(pu0 - 800) * s, (pu1 - 800) * s], pedEndZ: zF, zf: zS,
    // the pedestal's outline from the side, [z, y] from under the panel down its slope and its foot to the floor and back to the firewall
    pedSide: [[zB, yB], [zS, yS], [zF, yF], [zF, 0], [-v("ck.footwell_m"), 0], [-v("ck.footwell_m"), yB]],
    // the edge of the panel's face, [half width, y] in metres from the top down (its rounded shoulders come first)
    outline: v("ck.panel_outline").map(([d, vv]) => [d * s, (vv <= vb ? upperP : bandP).at(vv)[0]]),
    glareLip: v("ck.glare_lip"), bezelDepth, ...cabinRows(v),
    wsBase: [X(wbX), H(wbH)], wsTop: [X(wtX), H(wtH)], wsBaseHalf: v("windshield.base_half_y"), wsSideCornerY: H(v("windshield.side_corner_h")),
    doorZ: [X(dX0), X(dX1)], sillY: H(v("door.window_sill_h")),
    seat: { x: v("seat.front_y"), z: X(v("seat.front_x")), w: v("seat.width"), depth: v("ck.seat_depth"), cushionT: v("ck.seat_cushion_t"), cushionY: H(v("seat.cushion_top_h")), backY: H(v("seat.back_top_h")), headY: H(v("seat.headrest_top_h")) },
    firewallZ: -v("ck.footwell_m"),
  };

  // ---- camera presets ----
  // eye: fixed at ck.eye, looking at the PFD. The others frame the elements whose `camera` is that preset, seen from the eye's side.
  // fov = vertical field of view in degrees [landscape, portrait] (a portrait fit keeps a wider one, so the camera stays in the
  // cabin when it backs off to fit the width); yaw/pitch = head-look limits in degrees, relative to the preset's own direction
  // (the rig also keeps the pitch within ±85°); hideYokes = the yokes stand between this view and the panel (the rig asks the
  // cockpit to hide them): every fit preset but one that holds a yoke or a key mounted on one.
  // els = [{ id, pts }] its elements (every copy's corners), so the rig can fit them or split them on a narrow screen; spacing = the
  // first decile (SPACING_Q) of the distances (metres) from each operable element to the nearest other operable element of the
  // preset that a tap must tell apart from it: not one of its own designated group (a group opens one sheet for all), not a
  // display, and not one that holds it or sits on it (a knob on a display, a key on a wheel). camera.js splits a preset where
  // fitting it whole makes that spacing smaller than a 44 px target. Data-driven: positions, "camera", "group" and "type".
  // "yoke": a near view of the wheels, derived from the eye's own elements (camera "eye", not on the floor: the wheels, the keys
  // mounted on them, the hand microphone) unless the data declares a "yoke" camera itself; `of` = the preset it comes from.
  // "selector": in the same way a near view of the fuel selector and the shut-off valve, from the pedestal's own view (camera "fuel").
  const centre = (c, i) => frame(c, i).p;
  const holds = (a, b, ia, ib) => {   // element copy a contains the centre of element copy b (in the flat drawing, or on a yoke)
    if (a.art === "yoke") { const m = mountOf(b); return !!m && m.yoke === ia; }
    const ra = rect(a, ia), rb = rect(b, ib); return !!(ra && rb && a.art !== "pedals" && b.art !== "pedals" && Math.abs(rb[0] - ra[0]) <= ra[2] / 2 && Math.abs(rb[1] - ra[1]) <= ra[3] / 2);
  };
  const SPACING_Q = 0.1;   // UI: the share of a preset's controls allowed closer than a tap target before it is split
  // the controls of one group do not count (one button opens them all), but in the view named after the group they do: there each is to be read
  function spacingOf(els, view) {
    const inst = els.filter((c) => c.type !== "display").flatMap((c) => Array.from({ length: copies(c) }, (_, i) => ({ c, i, p: centre(c, i) })));
    const d = [];
    for (const a of inst) {
      let best = Infinity;
      for (const b of inst) {
        if (b.c === a.c || (a.c.group && a.c.group !== view && b.c.group === a.c.group) || holds(a.c, b.c, a.i, b.i) || holds(b.c, a.c, b.i, a.i)) continue;
        best = Math.min(best, len(sub(a.p, b.p)));
      }
      if (Number.isFinite(best)) d.push(best);
    }
    if (!d.length) return 0;
    d.sort((x, y) => x - y);
    return d[Math.min(d.length - 1, Math.floor(SPACING_Q * d.length))];
  }
  // where the parking brake's handle stands when it is set (pulled aft, its grip down): the corners a view of it alone takes in too
  function hang(c) {
    if (c.art !== "pullhandle") return []; const f = frame(c), p = handlePivot(f.w, f.h), o = add(f.p, mul(f.n, travel(c) + 0.01));   // 0.01: its own thickness (m)
    return [[-1, f.h / 2], [1, f.h / 2], [-1, f.h / 2 - f.w], [1, f.h / 2 - f.w]].map(([s, y]) => add(add(o, mul(f.right, p + (s * f.h) / 2)), mul(f.up, y)));
  }
  function fitPreset(name, els, extra = {}) {
    // a toggle switch that stands alone (STBY BATT): the words painted over it come into the view with it
    const over = (c) => { if (c.art !== "toggle" || c.group) return []; const f = frame(c); return [TOGGLE_WORDS[1], TOGGLE_WORDS[2]].map((u) => add(add(f.p, mul(f.right, u * f.k)), mul(f.up, f.h / 2 + TOGGLE_WORDS[0] * f.k))); };
    const list = els.map((c) => ({ id: c.id, stands: frame(c)?.region === "glare", hang: hang(c), pts: [...Array.from({ length: copies(c) }, (_, i) => corners(c, i)).flat(), ...over(c)] })).filter((e) => e.pts.length);
    const pts = list.flatMap((e) => e.pts);
    if (!pts.length) return null;
    const cen = mul(pts.reduce(add, [0, 0, 0]), 1 / pts.length);
    const nAvg = norm(els.map((c) => (mountOf(c) ? [0, 0, 1] : frame(c).n)).reduce(add, [0, 0, 0]));   // a key on a wheel counts as the wheel: the grips' own slant would lift a tall stage's camera through the roof
    const dir = norm(add(mul(norm(sub(eye, cen)), 0.65), mul(nAvg, 0.35)));
    const yokes = els.some((c) => c.art === "yoke" || mountOf(c));
    return { name, type: "fit", target: cen, dir, points: pts, els: list, spacing: spacingOf(els, name), ids: list.map((e) => e.id), fov: [40, 55], yaw: [-45, 45], pitch: [-40, 40], margin: 0.06, hideYokes: !yokes, ...extra };
  }
  function presets() {
    const out = {}, pfd = byId.get("pfd"), pfdC = pfd ? frame(pfd).p : [eye[0], top - 0.15, 0];
    out.eye = { name: "eye", type: "eye", pos: eye.slice(), target: pfdC, fov: [55, 72], yaw: [-100, 100], pitch: [-50, 60], hideYokes: false };
    const names = [...new Set([...camOrder, ...rows.map((c) => c.camera)].filter((n) => n && n !== "eye"))];   // in the data's order: the bar shows them so
    for (const name of names) {
      const p = fitPreset(name, rows.filter((c) => c.camera === name && inVariant(c)));
      if (p) out[name] = p;
    }
    if (!out.yoke) {
      const near = rows.filter((c) => c.camera === "eye" && c.at && !c.floor && c.art !== "pedals" && inVariant(c));
      const p = near.some((c) => c.art === "yoke") ? fitPreset("yoke", near, { of: "eye" }) : null;
      if (p) out.yoke = p;
    }
    if (!out.selector) {
      const near = rows.filter((c) => c.camera === "fuel" && /^fuel_/.test(c.id) && inVariant(c)), p = near.length ? fitPreset("selector", near, { of: "fuel" }) : null;
      if (p) out.selector = p;
    }
    return out;
  }

  // ---- the static paint (panelpaint.js)
  const cbRows = cbRowsData || [];
  const painter = createPanelPaint({ rows, byId, rect, inVariant, mountOf, BEZELS, P, cbRows, bezelDepth, variant: () => variant, flap: [FLAP_TOP, FLAP_STEP],
    collar: (c) => c.at[2] / 2 + (c.positions && c.positions.push_pull ? 15 : 9), box: { uL, uR, vb, vp, vs, v1, pu0, pu1, outline: v("ck.panel_outline") } });

  const L = {
    P, s, top, eye, rows, byId, cabin,
    get variant() { return variant; },
    setVariant(vr) { const n = vr === "2023+" ? "2023+" : "2017-2022"; if (n === variant) return false; variant = n; painter.repaint(); return true; },
    inVariant, rect, region: regionOf, toCockpit, frame, corners, copies, travel, hang, mountOf, yoke, pedals, bezelOf,
    flapDetentV(c, i) { const r = rect(c); return r[1] - r[3] / 2 + FLAP_TOP + i * FLAP_STEP; },
    flapIndicatorV(c, deg) { const r = rect(c), pos = Array.isArray(c.positions) ? c.positions : [0]; const lastDeg = Number(pos[pos.length - 1]) || 1, steps = pos.length - 1 || 1; return r[1] - r[3] / 2 + FLAP_TOP + (Math.max(0, Math.min(lastDeg, Number(deg) || 0)) / lastDeg) * steps * FLAP_STEP; },
    presets, get onGlare() { return glare(); },   // what stands on the glareshield (glaretop.js)
    plateOf: (c) => { const r = c.bus && cbRows.find((q) => q.bus === c.bus); return r ? r.from_x : null; },   // the breakers stand on two plates, left and right of the wheel's column
    // the static paint: L.paint(quality) makes the two canvases and says where each cell is; L.repaint() after a variant change or once the font has
    // loaded; L.uvRect(c) and L.uvAt(cell, u, v) for the meshes; L.faces and L.edges: the painted pieces cockpit3d.js builds
    paint: (q = opts.quality || "high") => painter.paint(q), repaint: painter.repaint, uvRect: painter.uvRect, uvAt: painter.uvAt, liftAt: painter.liftAt, faces: painter.faces, edges: painter.edges, cells: painter.cells,
    get paintState() { return painter.state; },
  };
  return L;
}
