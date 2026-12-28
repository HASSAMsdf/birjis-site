// Cessna 172S live cockpit: where everything sits (docs/flight-contract.md, "Coordinates").
// Plain ES module, no three.js: panel units → cockpit metres, the static panel paint (two canvases: the upper face, and the
// lower band + pedestal), and the camera presets. Browser (canvas) for the paint; the mapping and the presets also run in Node.
//
//   const L = createLayout(P, controls, { variant: "2017-2022" | "2023+" })
//   P         sim/params.js (P.v(id)); every number about the aircraft is a row of data/c172s-training-values.json:
//             ck.* (this cockpit's geometry, game rows), panel.*, seat.*, windshield.*, door.*, cabin.floor_h, fuselage.width_max.
//   controls  data/cockpit-controls.json (the object or its controls array)
//
// Cockpit frame (metres): +x to the pilot's right, +y up from the cabin floor, +z from the panel face towards the pilot.
// Panel point (u, v) in the flat cockpit's units (1600×900, site/v2/cockpit/embed.js):
//   upper face (v ≤ ck.lower_bend[0]):  x = (u − 800)·s, y = ck.panel_top − v·s, z = 0
//   lower band (below the bend, outside the pedestal): bends towards the pilot by ck.lower_bend[1]° (breakers, parking brake)
//   pedestal (ck.pedestal_u[0] ≤ u ≤ ck.pedestal_u[1], below the bend): a slope (ck.pedestal_deg from vertical) stretched down to
//     the floor tunnel (ck.tunnel_h) at v = ck.pedestal_floor_v, then the tunnel top (horizontal, facing up) for the rest. Sizes of
//     the elements there are ck.pedestal_scale × s; positions keep their x and their order.
// L.toCockpit(u, v) → { p, n, up, right, k, region }: the point, the outward normal, the panel's "up" (towards smaller v), right
// (+x) and k = metres per panel unit for sizes drawn there. Region: "upper" | "band" | "ped" | "floor".
//
// One data fix lives here: for the 12 rockers of the switch row (AT_TOPLEFT) data/cockpit-controls.json repeats the flat SVG's
// rocker(x, y, w, h) call, whose x, y is the TOP-LEFT corner, while every other row gives the centre. L.rect(c) returns the
// centre for all. If that file is corrected one day, empty AT_TOPLEFT.
//
// Arabic never goes into the canvases: every painted letter is Latin (instrument labels as on the flat panel).

import { wheelOf } from "./yokegeo.js";
import { isToggle } from "./toggles.js";

export const PANEL_W = 1600, PANEL_H = 900;
// UI (decision ق52): the paint of the keys on the control wheels (MET halves, PTT, CWS, AP/TRIM DISC) is made this many times the panel's
// size, so their legends read in the 3D view; where they sit on the grips and how big they are there is yokegeo.js key()
export const YOKE_KEY_SCALE = 1.8;
export const AT_TOPLEFT = new Set(["master_alt", "master_bat", "stby_batt", "avn_bus1", "avn_bus2", "fuel_pump", "beacon", "land", "taxi", "nav_lights", "strobe", "pitot_heat"]);

// The flat cockpit's drawn frames (site/v2/cockpit/embed.js nxi()): [x, y, w, h] top-left, corner radius, colours. Not controls.
export const BEZELS = [
  { id: "pfd", r: [30, 80, 610, 455], rx: 16, fill: "#24262a", stroke: "#3a3d44", sw: 3 },
  { id: "audio", r: [650, 80, 100, 455], rx: 10, fill: "#202226", stroke: "#3a3d44", sw: 2 },
  { id: "mfd", r: [760, 80, 610, 455], rx: 16, fill: "#24262a", stroke: "#3a3d44", sw: 3 },
  { id: "gi275", r: [1392, 190, 136, 136], rx: 18, fill: "#1b1d21", stroke: "#3a3d44", sw: 3, variant: "2023+" },
];
// Colours of the flat cockpit (embed.js / instruments.js), UI constants
export const COL = {
  panel: "#55595f", top: "#1a1b1e", lower: "#4a4e54", key: "#202328", keyStroke: "#3d4148", keyText: "#e8e8ea", red: "#8a1f1a", redFlip: "#b8322c",
  rocker: "#202328", rockerFlip: "#3a3e45", rockerStroke: "#4a4e55", label: "#c8c8cc", knob: "#2b2e33", knobRing: "#5a5f68", knobIn: "#1a1c20",
  dark: "#111111", hole: "#0c0d0f", ring: "#888888", heat: "#6b1d18", air: "#1d3f6b", shutoff: "#b8322c", plate: "#2b2e33", plateStroke: "#666666", slot: "#1a1c20",
};
// Latin labels as on the flat panel ([text, size in panel units]); c.label wins where the controls file has one
export const LABELS = {
  nav_ff: ["↔", 13], com_ff: ["↔", 13], direct_to: ["D→", 8], menu: ["MENU", 8], fpl: ["FPL", 8], proc: ["PROC", 8], clr: ["CLR", 8], ent: ["ENT", 8],
  aud_com1: ["COM1 MIC", 7], aud_com1_rx: ["COM1", 9], aud_com2: ["COM2 MIC", 7], aud_com2_rx: ["COM2", 9], aud_coplt: ["COPLT", 9], aud_play: ["PLAY", 9],
  aud_nav1: ["NAV1", 9], aud_nav2: ["NAV2", 9], aud_mkr: ["MKR", 9], aud_dme: ["DME", 9], aud_pa: ["PA", 9], aud_spkr: ["SPKR", 9], aud_pilot: ["PILOT", 9],
  display_backup: ["DISPLAY BACKUP", 8], afcs_ap: ["AP", 8], afcs_fd: ["FD", 8], afcs_nav: ["NAV", 8], afcs_alt: ["ALT", 8], afcs_vs: ["VS", 8], afcs_flc: ["FLC", 8],
  afcs_hdg_mode: ["HDG", 8], afcs_apr: ["APR", 8], afcs_vnv: ["VNV", 8], afcs_up: ["UP", 8], afcs_dn: ["DN", 8], afcs_bc: ["BC", 8], ga: ["GA", 9], ap_disc: ["AP/TRIM", 7], ptt: ["PTT", 8],
  ptt_left: ["PTT", 8], cws: ["CWS", 7],
  alt_static: ["ALT STAT", 8], cabin_heat: ["HEAT", 9], cabin_air: ["AIR", 9], parking_brake: ["PARK BRK", 8], fuel_shutoff: ["FUEL", 7], elt: ["ELT", 9],
  master_alt: ["ALT", 9], master_bat: ["BAT", 9], stby_batt: ["STBY BATT", 9], avn_bus1: ["BUS1", 9], avn_bus2: ["BUS2", 9], fuel_pump: ["FUEL PUMP", 8],
  dim_displays: ["DISP", 6, 13], dim_panel: ["PANEL", 6, 13], dim_pedestal: ["PED", 6, 13], dim_flood: ["STBY IND", 5, 13], chart_light: ["CHART", 6, 13],   // lower: the pilot looks down on these knobs, which hid their names
};
// breaker rows: hotspot → row label (embed.js cbRow labels); the controls file's cb_rows (bus, label, from_x, to_x) win when present
const CB_ROWS = { cb_ess_bus: "ESS", cb_avn_bus1: "AVN1", cb_avn_bus2: "AVN2", cb_bus1: "BUS1", cb_bus2: "BUS2", cb_xfeed: "XFEED" };
// a breaker's own label in at most two lines (split at the space nearest the middle)
export function cbLines(t) {
  const s = String(t || "").trim(); if (s.length <= 6 || !s.includes(" ")) return s ? [s] : [];
  let best = -1; for (let i = 0; i < s.length; i++) if (s[i] === " " && (best < 0 || Math.abs(i - s.length / 2) < Math.abs(best - s.length / 2))) best = i;
  return [s.slice(0, best), s.slice(best + 1)];
}
// the flap lever's slot (flat drawing): the first detent's centre below the plate top, and the step between detents (panel units)
const FLAP_TOP = 13, FLAP_STEP = 26;
export const FONT = '"IBM Plex Mono", ui-monospace, "DejaVu Sans Mono", Menlo, Consolas, monospace';
const PAD = 6;   // px between regions of the lower canvas (no mipmap bleeding)

const D2R = Math.PI / 180;
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export function createLayout(P, controls, opts = {}) {
  if (!P || typeof P.v !== "function") throw new Error("layout: P (sim/params.js) is required");
  const rows = Array.isArray(controls) ? controls : controls && controls.controls;
  const cbRowsData = !Array.isArray(controls) && controls && Array.isArray(controls.cb_rows) ? controls.cb_rows : null;
  if (!Array.isArray(rows)) throw new Error("layout: controls must be data/cockpit-controls.json (or its controls array)");
  const v = (id) => P.v(id);
  let variant = opts.variant === "2023+" ? "2023+" : "2017-2022";

  // ---- numbers (data/c172s-training-values.json) ----
  const s = v("ck.scale"), top = v("ck.panel_top");
  const [vb, bendDeg] = v("ck.lower_bend");
  const [pu0, pu1] = v("ck.pedestal_u");
  const vf = v("ck.pedestal_floor_v"), pedDeg = v("ck.pedestal_deg"), ks = v("ck.pedestal_scale"), k2 = v("ck.pedestal_floor_stretch"), tunnelH = v("ck.tunnel_h");
  const eye = v("ck.eye").slice();
  const floorH = v("cabin.floor_h"), panelX = v("panel.x");
  const halfW = v("fuselage.width_max") / 2 - v("ck.wall");
  const bezelDepth = v("ck.bezel_depth");
  const sb = Math.sin(bendDeg * D2R), cb = Math.cos(bendDeg * D2R), sa = Math.sin(pedDeg * D2R), ca = Math.cos(pedDeg * D2R);
  const yb = top - vb * s;                              // the bend line's height
  const L1 = (yb - tunnelH) / ca, zf = L1 * sa;         // the pedestal slope: length, and where it meets the tunnel
  const k1 = L1 / ((vf - vb) * s);                      // its stretch of the flat drawing's v
  const L2 = (PANEL_H - vf) * s * k2;                   // the tunnel top under the drawing's bottom rows
  const bandLen = (PANEL_H - vb) * s, zB = bandLen * sb, yB = yb - bandLen * cb;   // the lower band's end (under-panel edge)
  const uL = 800 - halfW / s, uR = 800 + halfW / s;     // the panel face reaches the cabin walls

  const regionOf = (u, vv) => (vv <= vb ? "upper" : u >= pu0 && u <= pu1 ? (vv <= vf ? "ped" : "floor") : "band");
  function toCockpit(u, vv, region) {
    const r = region || regionOf(u, vv), x = (u - 800) * s;
    if (r === "upper") return { p: [x, top - vv * s, 0], n: [0, 0, 1], up: [0, 1, 0], right: [1, 0, 0], k: s, region: r };
    if (r === "band") { const d = (vv - vb) * s; return { p: [x, yb - d * cb, d * sb], n: [0, sb, cb], up: [0, cb, -sb], right: [1, 0, 0], k: s, region: r }; }
    if (r === "ped") { const d = (Math.max(vb, vv) - vb) * s * k1; return { p: [x, yb - d * ca, d * sa], n: [0, sa, ca], up: [0, ca, -sa], right: [1, 0, 0], k: s * ks, region: r }; }
    const d = (vv - vf) * s * k2; return { p: [x, tunnelH, zf + d], n: [0, 1, 0], up: [0, 0, -1], right: [1, 0, 0], k: s * ks, region: "floor" };
  }
  // arc length along the pedestal from the bend (the pedestal canvas's vertical axis)
  const pedArc = (vv) => (vv <= vf ? (Math.max(vb, vv) - vb) * s * k1 : L1 + (vv - vf) * s * k2);

  // ---- controls ----
  const byId = new Map(rows.map((c) => [c.id, c]));
  const inVariant = (c) => !c.variant || c.variant === variant;
  function rect(c, copy = 0) {
    const a = copy ? c.also_at : c.at; if (!a) return null;
    const [x, y, w, h] = a; return AT_TOPLEFT.has(c.id) ? [x + w / 2, y + h / 2, w, h] : [x, y, w, h];
  }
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

  // an element's frame: where its face centre is, its basis and its size in metres (copy 1 = its also_at drawing)
  function frame(c, copy = 0) {
    if (c.art === "yoke") { const y = yoke(copy), b = wheel.box; return y && { p: add(y.hub, [0, (b[2] + b[3]) / 2, 0]), n: [0, 0, 1], up: [0, 1, 0], right: [1, 0, 0], k: y.k, w: y.width, h: b[3] - b[2], region: "yoke", base: 0 }; }
    if (c.art === "pedals") { const q = pedals(copy); return q && { p: q.centre, n: [0, 0, 1], up: [0, 1, 0], right: [1, 0, 0], k: s, w: 2 * pedHalf + pedW, h: pedH, region: "floor", base: 0 }; }
    const r = rect(c, copy); if (!r) return null;
    const m = mountOf(c);
    if (m) {   // on a yoke: placed in the wheel's plane at its offset on the flat drawing (wheel scale), YOKE_KEY_SCALE x the panel keys
      const y = yoke(m.yoke), k = s * YOKE_KEY_SCALE, g = wheel.key(c.id);
      if (g) return { p: add(y.hub, g.p), n: g.n, up: g.up, right: g.right, k: g.w / r[2], w: g.w, h: g.h, region: "yoke", yoke: m.yoke, base: 0 };
      return { p: add(y.hub, [m.du * y.k, -m.dv * y.k, yokeKeyZ]), n: [0, 0, 1], up: [0, 1, 0], right: [1, 0, 0], k, w: r[2] * k, h: r[3] * k, region: "yoke", yoke: m.yoke, base: 0 };
    }
    const t = toCockpit(r[0], r[1]), bz = t.region === "upper" && bezelOf(r[0], r[1]) ? bezelDepth : 0;
    return { ...t, p: add(t.p, mul(t.n, bz)), w: r[2] * t.k, h: r[3] * t.k, base: bz };
  }
  // the 4 face corners of an element (copy), plus one point out along the normal (what it occupies)
  function corners(c, copy = 0, depth = 0.01) {
    const f = frame(c, copy); if (!f) return [];
    const hw = f.w / 2, hh = f.h / 2, out = [];
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) out.push(add(add(f.p, mul(f.right, a * hw)), mul(f.up, b * hh)));
    out.push(add(f.p, mul(f.n, depth)));
    return out;
  }

  // ---- cabin numbers (the 3D model's estimates, so the cockpit fits the aircraft: windshield.*, door.*, seat.*) ----
  const X = (x) => x - panelX, H = (h) => h - floorH;   // model X (behind the spinner) → z, model H (above ground) → y
  const [wbX, wbH] = v("windshield.base"), [wtX, wtH] = v("windshield.top");
  const [dX0, dX1] = v("door.box");
  const cabin = {
    halfW, floorY: 0, s, top, vb, yb, yB, zB, bendDeg, pedDeg, tunnelH, zf, L1, L2, pu0, pu1, vf, ks, uL, uR,
    pedX: [(pu0 - 800) * s, (pu1 - 800) * s], pedEndZ: zf + L2,
    glareLip: v("ck.glare_lip"), bezelDepth,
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
  const centre = (c, i) => frame(c, i).p;
  const holds = (a, b, ia, ib) => {   // element copy a contains the centre of element copy b (in the flat drawing, or on a yoke)
    if (a.art === "yoke") { const m = mountOf(b); return !!m && m.yoke === ia; }
    const ra = rect(a, ia), rb = rect(b, ib); return !!(ra && rb && a.art !== "pedals" && b.art !== "pedals" && Math.abs(rb[0] - ra[0]) <= ra[2] / 2 && Math.abs(rb[1] - ra[1]) <= ra[3] / 2);
  };
  const SPACING_Q = 0.1;   // UI: the share of a preset's controls allowed closer than a tap target before it is split
  function spacingOf(els) {
    const inst = els.filter((c) => c.type !== "display").flatMap((c) => Array.from({ length: copies(c) }, (_, i) => ({ c, i, p: centre(c, i) })));
    const d = [];
    for (const a of inst) {
      let best = Infinity;
      for (const b of inst) {
        if (b.c === a.c || (a.c.group && b.c.group === a.c.group) || holds(a.c, b.c, a.i, b.i) || holds(b.c, a.c, b.i, a.i)) continue;
        best = Math.min(best, len(sub(a.p, b.p)));
      }
      if (Number.isFinite(best)) d.push(best);
    }
    if (!d.length) return 0;
    d.sort((x, y) => x - y);
    return d[Math.min(d.length - 1, Math.floor(SPACING_Q * d.length))];
  }
  function fitPreset(name, els, extra = {}) {
    const list = els.map((c) => ({ id: c.id, pts: Array.from({ length: copies(c) }, (_, i) => corners(c, i)).flat() })).filter((e) => e.pts.length);
    const pts = list.flatMap((e) => e.pts);
    if (!pts.length) return null;
    const cen = mul(pts.reduce(add, [0, 0, 0]), 1 / pts.length);
    const nAvg = norm(els.map((c) => (mountOf(c) ? [0, 0, 1] : frame(c).n)).reduce(add, [0, 0, 0]));   // a key on a wheel counts as the wheel: the grips' own slant would lift a tall stage's camera through the roof
    const dir = norm(add(mul(norm(sub(eye, cen)), 0.65), mul(nAvg, 0.35)));
    const yokes = els.some((c) => c.art === "yoke" || mountOf(c));
    return { name, type: "fit", target: cen, dir, points: pts, els: list, spacing: spacingOf(els), ids: list.map((e) => e.id), fov: [40, 55], yaw: [-45, 45], pitch: [-40, 40], margin: 0.06, hideYokes: !yokes, ...extra };
  }
  function presets() {
    const out = {}, pfd = byId.get("pfd"), pfdC = pfd ? frame(pfd).p : [eye[0], top - 0.15, 0];
    out.eye = { name: "eye", type: "eye", pos: eye.slice(), target: pfdC, fov: [55, 72], yaw: [-100, 100], pitch: [-50, 60], hideYokes: false };
    const names = [...new Set(rows.map((c) => c.camera).filter((n) => n && n !== "eye"))];
    for (const name of names) {
      const p = fitPreset(name, rows.filter((c) => c.camera === name && inVariant(c)));
      if (p) out[name] = p;
    }
    if (!out.yoke) {
      const near = rows.filter((c) => c.camera === "eye" && c.at && !c.floor && c.art !== "pedals" && inVariant(c));
      const p = near.some((c) => c.art === "yoke") ? fitPreset("yoke", near, { of: "eye" }) : null;
      if (p) out.yoke = p;
    }
    return out;
  }

  // ---------------------------------------------------------------------------------------------- the static paint
  // Two canvases (Q px per panel unit): "upper" = the upper face (u 0..1600, v 0..vb); "lower" = the lower band left of the
  // pedestal, the band right of it, a spare cell for the yoke-mounted keys, and the pedestal + tunnel strip unfolded (its own
  // scale: Q px per pedestal-scaled unit). Faces sample them with clamped UVs; textured controls sample their own rect (uvRect).
  function makeCanvas(w, h) {
    if (typeof document !== "undefined" && document.createElement) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
    if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
    return null;
  }
  let paintState = null;
  function paintLayout(Q) {
    const Wu = Math.ceil(PANEL_W * Q), Hu = Math.ceil(vb * Q);
    const bandH = Math.ceil((PANEL_H - vb) * Q), bl = Math.ceil(pu0 * Q), br = Math.ceil((PANEL_W - pu1) * Q);
    const pxm = Q / (s * ks), pedW = Math.ceil((pu1 - pu0) * s * pxm), pedH = Math.ceil((L1 + L2) * pxm);
    // the yoke keys' cell: their flat rects, side by side
    const yokeKeys = rows.filter((c) => mountOf(c));
    const QK = Q * YOKE_KEY_SCALE;   // painted at their drawn size, so their legends stay as sharp as the panel's
    const spareW = Math.ceil(yokeKeys.reduce((a, c) => a + rect(c)[2] + 8, 8) * QK), spareH = Math.ceil(40 * QK);
    const lowW = Math.max(bl, br + PAD + spareW) + PAD + pedW, lowH = Math.max(bandH * 2 + PAD, bandH + PAD + spareH, pedH);
    const R = {
      Q, upper: { w: Wu, h: Hu }, lower: { w: lowW, h: lowH },
      bandL: { x: 0, y: 0, w: bl, h: bandH }, bandR: { x: 0, y: bandH + PAD, w: br, h: bandH },
      spare: { x: br + PAD, y: bandH + PAD, w: spareW, h: spareH }, ped: { x: Math.max(bl, br + PAD + spareW) + PAD, y: 0, w: pedW, h: pedH, pxm },
    };
    // where an element's painted rect lands: [canvas, x0, y0, x1, y1] in px
    let sx = R.spare.x + 4 * QK; const spareAt = {};
    for (const c of yokeKeys) { const r = rect(c); spareAt[c.id] = [sx + (r[2] * QK) / 2, R.spare.y + 20 * QK]; sx += (r[2] + 8) * QK; }
    function place(c) {
      const r = rect(c); if (!r) return null; const [u, vv, w, h] = r;
      if (spareAt[c.id]) { const [x, y] = spareAt[c.id]; return { canvas: "lower", cx: x, cy: y, sc: QK, w, h }; }
      const reg = regionOf(u, vv);
      if (reg === "upper") return { canvas: "upper", cx: u * Q, cy: vv * Q, sc: Q, w, h };
      if (reg === "band") return u < pu0 ? { canvas: "lower", cx: R.bandL.x + u * Q, cy: R.bandL.y + (vv - vb) * Q, sc: Q, w, h } : { canvas: "lower", cx: R.bandR.x + (u - pu1) * Q, cy: R.bandR.y + (vv - vb) * Q, sc: Q, w, h };
      return { canvas: "lower", cx: R.ped.x + (u - pu0) * s * pxm, cy: R.ped.y + pedArc(vv) * pxm, sc: Q, w, h };
    }
    R.place = place; R.spareAt = spareAt;
    return R;
  }
  // UV rect [u0, v0, du, dv] (flipY = true, the three.js default for a canvas texture) of an element's painted face
  function uvRect(c) {
    const R = paintState; if (!R) return null; const pl = R.place(c); if (!pl) return null;
    const W = R[pl.canvas].w, Hh = R[pl.canvas].h, x0 = pl.cx - (pl.w * pl.sc) / 2, x1 = pl.cx + (pl.w * pl.sc) / 2, y0 = pl.cy - (pl.h * pl.sc) / 2, y1 = pl.cy + (pl.h * pl.sc) / 2;
    return { canvas: pl.canvas, uv: [x0 / W, 1 - y1 / Hh, (x1 - x0) / W, (y1 - y0) / Hh] };
  }
  // UV of a face point: upper (u, v) and lower regions; u is clamped to the painted range (the face continues plain to the walls)
  function uvUpper(u, vv) { const R = paintState, uu = Math.min(PANEL_W, Math.max(0, u)); return [(uu * R.Q) / R.upper.w, 1 - (Math.min(vb, Math.max(0, vv)) * R.Q) / R.upper.h]; }
  function uvBand(u, vv) {
    const R = paintState, left = u <= pu0, reg = left ? R.bandL : R.bandR, uu = left ? Math.min(pu0, Math.max(0, u)) : Math.min(PANEL_W, Math.max(pu1, u)) - pu1;
    return [(reg.x + uu * R.Q) / R.lower.w, 1 - (reg.y + (Math.min(PANEL_H, Math.max(vb, vv)) - vb) * R.Q) / R.lower.h];
  }
  function uvPed(u, vv) { const R = paintState, P2 = R.ped; return [(P2.x + (Math.min(pu1, Math.max(pu0, u)) - pu0) * s * P2.pxm) / R.lower.w, 1 - (P2.y + pedArc(vv) * P2.pxm) / R.lower.h]; }

  // -- drawing helpers, in panel units around the element's centre (ctx already translated and scaled)
  function rr(x, y, w, h, r, ctx) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else { r = Math.min(r, w / 2, h / 2); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); } }
  function box(ctx, x, y, w, h, r, fill, stroke, sw = 1) { rr(x, y, w, h, r, ctx); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.stroke(); } }
  function circ(ctx, x, y, r, fill, stroke, sw = 1) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.stroke(); } }
  function txt(ctx, t, x, y, size, fill = COL.keyText, maxW) { ctx.font = `500 ${size}px ${FONT}`; ctx.fillStyle = fill; ctx.textAlign = "center"; ctx.textBaseline = "middle"; if (maxW) ctx.fillText(t, x, y, maxW); else ctx.fillText(t, x, y); }
  // an MFD bezel key or knob (twin = its PFD counterpart) carries the PFD one's label
  const labelOf = (c) => (LABELS[c.id] ? LABELS[c.id] : c.twin && LABELS[c.twin] ? LABELS[c.twin] : c.label ? [c.label, 9] : null);
  const ROUND = (c) => c.at && Math.abs(c.at[2] - c.at[3]) < 1e-6;
  // the paint of one element around (0, 0), in its own units (w, h = its flat size)
  function decor(ctx, c, w, h) {
    const art = c.art || "", lab = labelOf(c);
    const keyCap = (fill) => { box(ctx, -w / 2, -h / 2, w, h, 4, fill, COL.keyStroke, 1); if (lab) txt(ctx, lab[0], 0, 1, lab[1], COL.keyText, w - 3); };
    if (art === "key" || art === "key_lit") return keyCap(COL.key);
    if (art === "key_red") return keyCap(COL.red);
    if (art === "pullhandle") return keyCap(COL.key);
    if (art.startsWith("pullknob")) {
      if (ROUND(c)) { circ(ctx, 0, 0, w / 2 + 3, "#222326", "#55585e", 1.5); circ(ctx, 0, 0, w / 2 - 2, "#111214"); return; }
      circ(ctx, 0, 0, Math.min(w, h) * 0.5, "#0c0d0f"); if (lab) txt(ctx, lab[0], 0, Math.min(w, h) / 2 + 9, lab[1], COL.label); return;   // a small round knob (3D): its hole and its name
    }
    if (art === "rocker" || art === "rocker_red" || art === "rocker3") {
      const red = art === "rocker_red";
      if (isToggle(c)) {   // a small bat-handle switch: its ring and its handle are 3D (parts3d.js); here only its hole and its name
        circ(ctx, 0, 0, 8, "#0c0d0f"); if (lab) txt(ctx, lab[0], 0, h / 2 + 12, lab[1], COL.label);
        if (c.id === "stby_batt") circ(ctx, 0, -h / 2 - 12, 7, "#15161a", "#55585e", 1);   // the TEST lamp's socket (the lamp is a 3D light)
        return;
      }
      box(ctx, -w / 2 - 3, -h / 2 - 3, w + 6, h + 6, 6, "#15161a");
      box(ctx, -w / 2, -h / 2, w, h, 5, red ? COL.red : COL.rocker, COL.rockerStroke, 1);
      // the lighter half (the flat cockpit's .flip) is a 3D overlay on the paddles of the switch row (cockpit3d.js); a short
      // rocker (ELT) keeps it painted on its upper half, under its label
      if (h < 40) box(ctx, -w / 2 + 3, -h / 2 + 3, w - 6, h / 2 - 3, 3, COL.rockerFlip);
      if (lab) { if (h >= 40) txt(ctx, lab[0], 0, h / 2 + 12, lab[1], COL.label); else txt(ctx, lab[0], c.id === "elt" ? -w * 0.14 : 0, 1, lab[1], COL.keyText, w - 4); }
      return;
    }
    if (art === "knob" || art === "knob_inner" || art === "knob_small") { circ(ctx, 0, 0, w / 2, COL.knob, COL.knobRing, 2); circ(ctx, 0, 0, (w / 2) * 0.55, COL.knobIn, COL.knobRing, 1); if (lab) txt(ctx, lab[0], 0, w / 2 + (lab[2] || 7), lab[1], COL.label); return; }
    if (art === "knob_outer") { circ(ctx, 0, 0, w / 2 + 1.5, "#1d1f23", COL.knobRing, 2); return; }
    if (art === "breaker") { circ(ctx, 0, 0, w / 2, COL.dark, COL.ring, 1); cbLines(c.label || (c.id === "cb_alt_field" ? "ALT FIELD" : "")).forEach((t, i) => txt(ctx, t, 0, h / 2 + 5 + i * 5.5, 5, COL.label, w + 3)); return; }
    if (art === "met_half") {   // one half of the manual electric trim switch on the wheel (the two move together)
      box(ctx, -w / 2 - 1.5, -h / 2 - 1.5, w + 3, h + 3, 4, "#15161a"); box(ctx, -w / 2, -h / 2, w, h, 4, COL.rocker, COL.rockerStroke, 1);
      ctx.fillStyle = COL.rockerFlip; ctx.fillRect(-w / 2 + 3, -1, w - 6, 2);
      // its two ways: a chevron up (nose down: the top of the rocker goes forward) and down, drawn not written
      ctx.fillStyle = COL.keyText;
      for (const sg of [-1, 1]) { const y0 = sg * (h / 2 - 3.5), d = sg * -2.5; ctx.beginPath(); ctx.moveTo(-3.2, y0 - d / 2); ctx.lineTo(3.2, y0 - d / 2); ctx.lineTo(0, y0 + d); ctx.closePath(); ctx.fill(); }
      return;
    }
    if (art === "key_switch") {
      circ(ctx, 0, 0, w / 2, COL.knobIn, COL.knobRing, 2); circ(ctx, 0, 0, w / 4, "#2a2c31", "#6a6f78", 1.5);
      const pos = Array.isArray(c.positions) ? c.positions : [], ang = P.has("ck.ignition_deg") ? v("ck.ignition_deg") : [];
      pos.forEach((t, i) => { const a = ((ang[i] ?? 0) - 90) * D2R, r = w / 2 + 6; txt(ctx, String(t), Math.cos(a) * r, Math.sin(a) * r, 6, "#d6d6da"); });
      return;
    }
    if (art === "counter") { box(ctx, -w / 2, -h / 2, w, h, 3, "#101113", COL.keyStroke, 1); return; }
    if (art === "outlet") { circ(ctx, 0, 0, w / 2, COL.dark, COL.ring, 1); circ(ctx, 0, 0, w / 2 - 5, "#000"); return; }
    if (art === "jack") { circ(ctx, 0, 0, w / 2, COL.dark, COL.ring, 1); circ(ctx, 0, 0, 3, "#000"); return; }
    if (art === "flap_lever") {
      box(ctx, -w / 2, -h / 2, w, h, 6, COL.slot); box(ctx, -3, -h / 2 + 6, 6, h - 12, 3, COL.hole);
      const pos = Array.isArray(c.positions) ? c.positions : [], last = pos.length - 1;
      pos.forEach((p, i) => { const y = -h / 2 + FLAP_TOP + i * FLAP_STEP; txt(ctx, i === last ? "FULL" : String(p), w / 2 + 20, y, 9); ctx.fillStyle = "#6a6f78"; ctx.fillRect(w / 2 - 2, y - 0.6, 6, 1.2); });
      return;
    }
    if (art === "trim_wheel") {
      box(ctx, -w / 2, -h / 2, w, h, 10, COL.slot); box(ctx, -w / 2 + 3, -h / 2 + 6, w - 6, h - 12, 8, COL.hole);
      const ix = w / 2 + 10; box(ctx, ix - 3, -h * 0.36, 6, h * 0.72, 3, COL.hole, "#3a3d44", 1);
      txt(ctx, "DN", ix + 12, -h * 0.36 + 4, 7, COL.label); txt(ctx, "UP", ix + 12, h * 0.36 - 4, 7, COL.label);
      return;
    }
    if (art === "fuel_selector") {
      circ(ctx, 0, 0, w / 2, COL.plate, COL.plateStroke, 2);
      const pos = Array.isArray(c.positions) ? c.positions : [], ang = P.has("ck.fuel_selector_deg") ? v("ck.fuel_selector_deg") : [];
      pos.forEach((t, i) => { const a = ((ang[i] ?? 0) - 90) * D2R, both = t === "BOTH", r = both ? w / 2 + 9 : w / 2 - 11; txt(ctx, both ? t : String(t)[0], Math.cos(a) * r, Math.sin(a) * r + (both ? 0 : 14), both ? 8 : 10); });   // BOTH above the dial, L and R inside it below the handle: at the dial's side the L fell off the pedestal
      return;
    }
    if (art === "mic") { box(ctx, -9, -h / 2 - 8, 18, 8, 2, "#1c1d20", "#555", 1); return; }   // the hanger clip
  }

  function paint(Q = opts.quality || 1.6) {
    const R = paintLayout(Q); paintState = R;
    const up = makeCanvas(R.upper.w, R.upper.h), lo = makeCanvas(R.lower.w, R.lower.h);
    if (!up || !lo) return R;
    R.upperCanvas = up; R.lowerCanvas = lo;
    repaint();
    return R;
  }
  function repaint() {
    const R = paintState; if (!R || !R.upperCanvas) return;
    const Q = R.Q, a = R.upperCanvas.getContext("2d"), b = R.lowerCanvas.getContext("2d");
    // -- upper face: the flat cockpit's backgrounds and frames
    a.setTransform(Q, 0, 0, Q, 0, 0);
    a.fillStyle = COL.panel; a.fillRect(0, 0, PANEL_W, vb); a.fillStyle = COL.top; a.fillRect(0, 0, PANEL_W, 66); a.fillStyle = COL.lower; a.fillRect(0, 545, PANEL_W, vb - 545);
    for (const id of ["magnetic_compass", "aoa"]) { const c = byId.get(id); if (c) { const [x, y, w, h] = rect(c); box(a, x - w / 2, y - h / 2, w, h, id === "aoa" ? 5 : 8, COL.dark); } }
    for (const bz of BEZELS) if (!bz.variant || bz.variant === variant) { const [x, y, w, h] = bz.r; box(a, x, y, w, h, bz.rx, bz.fill, bz.stroke, bz.sw); }
    for (const c of rows) if (c.screen && inVariant(c)) { const [x, y, w, h] = c.screen; a.fillStyle = "#000"; a.fillRect(x, y, w, h); }
    if (variant === "2023+" && byId.get("gi275")) { const r = rect(byId.get("gi275")); txt(a, "STBY", r[0], r[1] + r[3] / 2 + 14, 10, "#a1a1aa"); }
    for (const c of rows) if (c.art === "gauge" && inVariant(c)) { const [x, y, w] = rect(c); circ(a, x, y, w / 2 + 7, "#1b1d21", "#3a3d44", 2); circ(a, x, y, w / 2, "#0c0d0f"); }
    // -- lower canvas backgrounds
    b.setTransform(1, 0, 0, 1, 0, 0); b.fillStyle = "#3a3d42"; b.fillRect(0, 0, R.lower.w, R.lower.h);
    for (const k of ["bandL", "bandR", "spare"]) { const g = R[k]; b.fillStyle = COL.lower; b.fillRect(g.x, g.y, g.w, g.h); }
    b.fillStyle = "#44474d"; b.fillRect(R.ped.x, R.ped.y, R.ped.w, R.ped.h);
    b.fillStyle = "#3c3f44"; b.fillRect(R.ped.x, R.ped.y + L1 * R.ped.pxm, R.ped.w, L2 * R.ped.pxm);   // the tunnel top, a shade darker
    // breaker row labels (band) and the controls
    const labelAt = (t, x, y, maxW) => {
      const reg = regionOf(x, y); if (reg === "upper") { a.setTransform(Q, 0, 0, Q, 0, 0); txt(a, t, x, y, 8, COL.label, maxW); }
      else { const g = x < pu0 ? R.bandL : R.bandR, ox = x < pu0 ? x : x - pu1; b.setTransform(Q, 0, 0, Q, g.x + ox * Q, g.y + (y - vb) * Q); txt(b, t, 0, 0, 8, COL.label, maxW); }
    };
    const cbs = rows.filter((c) => c.art === "breaker" && c.at);
    if (cbRowsData && cbs.length) {   // one label per bus under its breakers (below their own two-line labels)
      for (const r of cbRowsData) { const of = cbs.filter((c) => c.bus === r.bus), y = (of.length ? rect(of[0]) : rect(cbs[0]))[1] + 28; labelAt(String(r.label || r.bus), (r.from_x + r.to_x) / 2, y, r.to_x - r.from_x + 14); }
    } else {
      const rowsCB = {};
      for (const c of cbs) if (CB_ROWS[c.hotspot]) (rowsCB[c.hotspot] ||= []).push(rect(c));
      for (const [hs, rs] of Object.entries(rowsCB)) labelAt(CB_ROWS[hs], rs.reduce((q, r) => q + r[0], 0) / rs.length, rs[0][1] + 22);
    }
    for (const c of rows) {
      if (!c.at || !inVariant(c) || c.art === "yoke") continue;
      const pl = R.place(c); if (!pl) continue;
      const ctx = pl.canvas === "upper" ? a : b;
      ctx.setTransform(pl.sc, 0, 0, pl.sc, pl.cx, pl.cy); decor(ctx, c, pl.w, pl.h);
    }
    a.setTransform(1, 0, 0, 1, 0, 0); b.setTransform(1, 0, 0, 1, 0, 0);
    R.version = (R.version || 0) + 1;
  }

  const L = {
    P, s, top, eye, rows, byId, cabin, PANEL_W, PANEL_H,
    get variant() { return variant; },
    setVariant(vr) { const n = vr === "2023+" ? "2023+" : "2017-2022"; if (n === variant) return false; variant = n; repaint(); return true; },
    inVariant, rect, region: regionOf, toCockpit, frame, corners, copies, travel, mountOf, yoke, pedals, bezelOf,
    flapDetentV(c, i) { const r = rect(c); return r[1] - r[3] / 2 + FLAP_TOP + i * FLAP_STEP; },
    flapIndicatorV(c, deg) { const r = rect(c), pos = Array.isArray(c.positions) ? c.positions : [0]; const lastDeg = Number(pos[pos.length - 1]) || 1, steps = pos.length - 1 || 1; return r[1] - r[3] / 2 + FLAP_TOP + (Math.max(0, Math.min(lastDeg, Number(deg) || 0)) / lastDeg) * steps * FLAP_STEP; },
    presets,
    // the static paint: L.paint(Q) makes the two canvases (Q px per panel unit) and returns their layout; L.repaint() after a
    // variant change or once the font has loaded; L.uvRect(c), L.uvUpper(u, v), L.uvBand(u, v), L.uvPed(u, v) for the meshes
    paint, repaint, uvRect, uvUpper, uvBand, uvPed, pedArc,
    get paintState() { return paintState; },
  };
  return L;
}
