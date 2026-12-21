// The airframe of the Cessna 172S for the flight model (Node + browser): geometry, aerodynamic panels, ground-contact points,
// and mass, CG and inertia for a loading. Pure: imports only vec.js and atmosphere.js; no DOM, three.js, JSON import, time or
// randomness. Every aircraft number comes from data/c172s-training-values.json through P.v(id); the constants written here are
// numerical-method ones (integration steps, a bisection), each said so where it stands.
// Contract: docs/flight-contract.md, «Phase 4: flight model», sim/airframe.js. Decisions ق74, ق75, ق79, ق80.
//
// Frames. The data file's frame: X metres aft of the spinner tip, Y metres off the centreline (+ right), H metres above the
// ground with the aircraft standing (IM Figure 1-1). The structural frame S (FRD, fixed to the airframe, origin at the CG datum
// cg.datum_x on the centreline at ground level): s = [cg.datum_x − X, Y, −H]. A station arm a (inches aft of the datum) is
// s_x = −a·IN. Body positions are r = s − cg_s (the CG of the loading).
//
// The panels (strip theory; aero.js reads them, nothing else does). Each wing side has 6 strips: a centre strip from the
// centreline to the flap (the lift carried across the cabin roof, as the reference area counts it), 2 strips over the flap
// span (flap.span_y) and 3 equal strips from the flap's end to the tip cap (they carry the aileron, aileron.span_y). The
// horizontal tail has 2 strips a side, the fin 2 strips (below and above the kink of its leading edge). A panel is
//   { id, kind: "wing"|"htail"|"fin", side: −1 left | 0 | 1 right, y0, y1 (its span stations: |Y| for wing and tail, H for the
//     fin), area (m²), chord (the strip's mean aerodynamic chord, m), pos_s (the quarter-chord point at the strip's area
//     centroid, S), x_s (chordwise, forward), y_s (the right-handed third axis: y_s = z_s × x_s), z_s (the panel's "down"
//     normal: lift acts along −z_s at a positive angle), inc_rad (chord angle to body x, + nose up), ctl: null | "flap" |
//     "aileron" | "elevator" | "rudder", ctl_frac (share of the strip's area the surface spans), ctl_E (the surface's chord
//     over the local chord, area weighted), surf: "wing"|"htail"|"fin", corners_s: [LE inboard, LE outboard, TE outboard,
//     TE inboard] }
// Geometry interpretations (the same ones site/v2/viewer/model.js draws): the wing chord is wing.chord_root out to
// wing.taper_start_y, then straight to wing.chord_tip at wing.tip_station_y, and the tip cap keeps that chord to
// wing.tip_end_y; the leading edge moves back wing.le_taper_back over the taper; the incidence goes straight from
// wing.incidence_root_deg at the fuselage side (fuselage.width_max/2) to wing.incidence_tip_deg at wing.tip_station_y,
// and the flight model adds fdm.wing_incidence_add_deg to both (a calibrated game value, ق119: the drawing keeps the two
// rows, the aero strips are turned by the sum); the dihedral rises from the fuselage side. Along X the flight model's wing sits wing.shift_m forward of the drawn one, so that
// its MAC starts at the IM's cg.lemac_in (ق80). The wingtip contact keeps the contract's formula (dihedral from the centreline,
// 1.6 cm higher). The tailplane has a straight trailing edge (htail.te_x) and a straight leading edge from htail.root_le_x to
// the tip chord; the elevator has a constant chord (elevator.chord) behind a straight hinge. The fin runs from the rudder's
// lowest trailing-edge point (rudder.te_bottom) to fin.tip; its leading edge is the fin.le_base → fin.tip line, upright
// below fin.le_base; its trailing edge is the rudder's (rudder.te_bottom → rudder.te_top, then level to the top); the rudder
// is behind the straight hinge line rudder.hinge_bottom → rudder.hinge_top. The dorsal fin is left to the body terms.

import { FT, IN, LB, DEG } from "./atmosphere.js";
import { inv3 } from "./vec.js";

const FT2 = FT * FT;
// numerical method only: integration steps per strip, mass stations of the wing (each side) and of the fuselage, and the
// bracket and iteration cap of the bisection that places the fuselage mass
const N_INT = 200, N_WING_MASS = 24, N_FUSE_MASS = 48, TILT_MAX = 60, TILT_ITERS = 200;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
// a table of rows [x, v1, v2 …] read at x, straight lines between rows, the end rows held beyond
function tab(T, x, col = 1) {
  if (x <= T[0][0]) return T[0][col];
  for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { const a = T[i - 1], b = T[i]; return lerp(a[col], b[col], (x - a[0]) / (b[0] - a[0])); }
  return T[T.length - 1][col];
}
// midpoint integration of f over [a, b] (numerical method)
function integrate(f, a, b, n = N_INT) {
  const h = (b - a) / n;
  let s = 0;
  for (let i = 0; i < n; i++) s += f(a + (i + 0.5) * h);
  return s * h;
}
const deepFreeze = (o) => { if (o && typeof o === "object" && !Object.isFrozen(o)) { Object.freeze(o); for (const k of Object.keys(o)) deepFreeze(o[k]); } return o; };

/** Static airframe data built once from the rows (not state, never serialized; deep-frozen). */
export function createAirframe(P) {
  const v = (id) => P.v(id);
  const datum_x = v("cg.datum_x");
  const S = (X, Y, H) => [datum_x - X, Y, -H];

  // ---------------------------------------------------------------- wing planform
  const W = {
    le0: v("wing.root_le_x"), c0: v("wing.chord_root"), c1: v("wing.chord_tip"), yT: v("wing.taper_start_y"), yE: v("wing.tip_station_y"),
    yEnd: v("wing.tip_end_y"), back: v("wing.le_taper_back"), h0: v("wing.chord_line_h"), gam: v("wing.dihedral_deg") * DEG,
    i0: (v("wing.incidence_root_deg") + v("fdm.wing_incidence_add_deg")) * DEG, i1: (v("wing.incidence_tip_deg") + v("fdm.wing_incidence_add_deg")) * DEG,
    yF: v("fuselage.width_max") / 2,
  };
  const wk = (y) => clamp((y - W.yT) / (W.yE - W.yT), 0, 1);
  const wChord = (y) => lerp(W.c0, W.c1, wk(y));
  const wLE = (y) => W.le0 + W.back * wk(y);
  const wH = (y) => W.h0 + Math.tan(W.gam) * Math.max(0, y - W.yF);
  const wInc = (y) => lerp(W.i0, W.i1, clamp((y - W.yF) / (W.yE - W.yF), 0, 1));

  const wingArea = 2 * integrate(wChord, 0, W.yEnd, 4 * N_INT);
  const macInt = 2 * integrate((y) => wChord(y) ** 2, 0, W.yEnd, 4 * N_INT);
  const mac = macInt / wingArea;
  const macLE = (2 * integrate((y) => wLE(y) * wChord(y), 0, W.yEnd, 4 * N_INT)) / wingArea;   // X of the MAC's leading edge
  const macY = (2 * integrate((y) => y * wChord(y), 0, W.yEnd, 4 * N_INT)) / wingArea;
  // The wing's place along the body (ق80): the IM's weighing form puts the leading edge of the MAC at cg.lemac_in aft of the
  // datum; the drawn wing (wing.root_le_x against cg.datum_x, both measured off Figure 1-1) puts it wShift metres further aft.
  // The aerodynamic panels, the stall-warning inlet and the wing's own mass follow the IM (moved forward by wShift); the 3D
  // model and the contact table keep the drawing. wLEa is the leading edge the flight model uses.
  const wShift = macLE - (datum_x + v("cg.lemac_in") * IN);
  const wLEa = (y) => wLE(y) - wShift;
  const S_ref = v("wing.area") * FT2;
  const b_ref = v("wing.span");

  // ---------------------------------------------------------------- tailplane
  const T = { h: v("htail.h"), le0: v("htail.root_le_x"), te: v("htail.te_x"), ct: v("htail.tip_chord"), s: v("tail.h_span") / 2,
    ec: v("elevator.chord"), ey0: v("elevator.inboard_y"), inc: v("fdm.htail_incidence_deg") * DEG };
  const tLE = (y) => lerp(T.le0, T.te - T.ct, clamp(y / T.s, 0, 1));
  const tChord = (y) => T.te - tLE(y);
  const htArea = 2 * integrate(tChord, 0, T.s, 4 * N_INT);

  // ---------------------------------------------------------------- fin and rudder (span = height H)
  const FB = v("fin.le_base"), FTp = v("fin.tip"), RH0 = v("rudder.hinge_bottom"), RH1 = v("rudder.hinge_top");
  const RT0 = v("rudder.te_bottom"), RT1 = v("rudder.te_top");
  const fH0 = RT0[1], fH1 = FTp[1];
  const fLE = (h) => (h >= FB[1] ? lerp(FB[0], FTp[0], (h - FB[1]) / (FTp[1] - FB[1])) : FB[0]);
  const fTE = (h) => (h <= RT1[1] ? lerp(RT0[0], RT1[0], (h - RT0[1]) / (RT1[1] - RT0[1])) : RT1[0]);
  const fHinge = (h) => lerp(RH0[0], RH1[0], (h - RH0[1]) / (RH1[1] - RH0[1]));
  const fChord = (h) => fTE(h) - fLE(h);
  const finArea = integrate(fChord, fH0, fH1, 4 * N_INT);
  const finHeight = fH1 - fH0;

  // the three lifting surfaces: area, span, aspect ratio (the fin's with the fuselage as a reflection plane: A = 2h²/S)
  const surfaces = {
    wing: { S: S_ref, b: b_ref, A: (b_ref * b_ref) / S_ref },
    htail: { S: htArea, b: 2 * T.s, A: (4 * T.s * T.s) / htArea },
    fin: { S: finArea, b: finHeight, A: (2 * finHeight * finHeight) / finArea },
  };

  // ---------------------------------------------------------------- panels
  const panels = [];
  const flapY = v("flap.span_y"), flapC = v("flap.chord"), ailY = v("aileron.span_y"), ailC = v("aileron.chord");
  // ∫ f over the part of [a, b] inside [lo, hi] (exact edges, no step function under the integral)
  const over = (f, a, b, lo, hi) => { const x0 = Math.max(a, lo), x1 = Math.min(b, hi); return x1 > x0 ? integrate(f, x0, x1) : 0; };

  function wingStrip(side, y0, y1, id) {
    const A = integrate(wChord, y0, y1);
    const yc = integrate((y) => y * wChord(y), y0, y1) / A;
    const cm = integrate((y) => wChord(y) ** 2, y0, y1) / A;
    const fA = over(wChord, y0, y1, flapY[0], flapY[1]) / A;
    const aA = over(wChord, y0, y1, ailY[0], ailY[1]) / A;
    let ctl = null, frac = 0, E = 0;
    if (fA > 0) { ctl = "flap"; frac = fA; E = over(() => flapC, y0, y1, flapY[0], flapY[1]) / (fA * A); }
    else if (aA > 0) { ctl = "aileron"; frac = aA; E = over(() => ailC, y0, y1, ailY[0], ailY[1]) / (aA * A); }
    const dih = Math.atan2(wH(y1) - wH(y0), y1 - y0);
    const c = Math.cos(dih), s = Math.sin(dih);
    const Y = side * yc;
    panels.push({
      id, kind: "wing", surf: "wing", side, y0, y1, area: A, chord: cm,
      pos_s: S(wLEa(yc) + wChord(yc) / 4, Y, wH(yc)),
      x_s: [1, 0, 0], y_s: [0, c, -side * s], z_s: [0, side * s, c],
      inc_rad: wInc(yc), ctl, ctl_frac: frac, ctl_E: E,
      corners_s: [S(wLEa(y0), side * y0, wH(y0)), S(wLEa(y1), side * y1, wH(y1)), S(wLEa(y1) + wChord(y1), side * y1, wH(y1)), S(wLEa(y0) + wChord(y0), side * y0, wH(y0))],
    });
  }
  const outEdges = [flapY[1], lerp(flapY[1], W.yEnd, 1 / 3), lerp(flapY[1], W.yEnd, 2 / 3), W.yEnd];
  for (const [side, n] of [[-1, "l"], [1, "r"]]) {
    wingStrip(side, 0, flapY[0], `wing_${n}_c`);
    wingStrip(side, flapY[0], (flapY[0] + flapY[1]) / 2, `wing_${n}_f1`);
    wingStrip(side, (flapY[0] + flapY[1]) / 2, flapY[1], `wing_${n}_f2`);
    for (let k = 0; k < 3; k++) wingStrip(side, outEdges[k], outEdges[k + 1], `wing_${n}_a${k + 1}`);
  }

  function tailStrip(side, y0, y1, id) {
    const A = integrate(tChord, y0, y1);
    const yc = integrate((y) => y * tChord(y), y0, y1) / A;
    const cm = integrate((y) => tChord(y) ** 2, y0, y1) / A;
    const eA = over(tChord, y0, y1, T.ey0, T.s) / A;
    const E = eA > 0 ? over(() => T.ec, y0, y1, T.ey0, T.s) / (eA * A) : 0;
    panels.push({
      id, kind: "htail", surf: "htail", side, y0, y1, area: A, chord: cm,
      pos_s: S(tLE(yc) + tChord(yc) / 4, side * yc, T.h),
      x_s: [1, 0, 0], y_s: [0, 1, 0], z_s: [0, 0, 1],
      inc_rad: T.inc, ctl: eA > 0 ? "elevator" : null, ctl_frac: eA, ctl_E: E,
      corners_s: [S(tLE(y0), side * y0, T.h), S(tLE(y1), side * y1, T.h), S(T.te, side * y1, T.h), S(T.te, side * y0, T.h)],
    });
  }
  for (const [side, n] of [[-1, "l"], [1, "r"]]) {
    tailStrip(side, 0, T.s / 2, `htail_${n}_1`);
    tailStrip(side, T.s / 2, T.s, `htail_${n}_2`);
  }

  function finStrip(h0, h1, id) {
    const A = integrate(fChord, h0, h1);
    const hc = integrate((h) => h * fChord(h), h0, h1) / A;
    const cm = integrate((h) => fChord(h) ** 2, h0, h1) / A;
    const E = integrate((h) => Math.max(0, fTE(h) - Math.max(fHinge(h), fLE(h))), h0, h1) / A;   // rudder area over strip area
    panels.push({
      id, kind: "fin", surf: "fin", side: 0, y0: h0, y1: h1, area: A, chord: cm,
      pos_s: S(fLE(hc) + fChord(hc) / 4, 0, hc),
      x_s: [1, 0, 0], y_s: [0, 0, -1], z_s: [0, 1, 0],
      inc_rad: 0, ctl: "rudder", ctl_frac: 1, ctl_E: E,
      corners_s: [S(fLE(h0), 0, h0), S(fLE(h1), 0, h1), S(fTE(h1), 0, h1), S(fTE(h0), 0, h0)],
    });
  }
  finStrip(fH0, FB[1], "fin_1");
  finStrip(FB[1], fH1, "fin_2");

  // ---------------------------------------------------------------- fuselage (body terms of aero.js)
  const prof = v("fuselage.side_profile"), plan = v("fuselage.plan_half_width");
  const bX0 = prof[0][0], bX1 = prof[prof.length - 1][0];
  const sideA = integrate((X) => tab(prof, X, 1) - tab(prof, X, 2), bX0, bX1, 4 * N_INT);
  const sideCx = integrate((X) => X * (tab(prof, X, 1) - tab(prof, X, 2)), bX0, bX1, 4 * N_INT) / sideA;
  const sideCh = integrate((X) => 0.5 * (tab(prof, X, 1) ** 2 - tab(prof, X, 2) ** 2), bX0, bX1, 4 * N_INT) / sideA;
  const planA = integrate((X) => 2 * tab(plan, X, 1), bX0, bX1, 4 * N_INT);
  const planCx = integrate((X) => X * 2 * tab(plan, X, 1), bX0, bX1, 4 * N_INT) / planA;
  const planCh = integrate((X) => 2 * tab(plan, X, 1) * 0.5 * (tab(prof, X, 1) + tab(prof, X, 2)), bX0, bX1, 4 * N_INT) / planA;
  const body = { side_m2: sideA, plan_m2: planA, side_c_s: S(sideCx, 0, sideCh), plan_c_s: S(planCx, 0, planCh), length_m: bX1 - bX0 };

  // ---------------------------------------------------------------- propeller
  const R = v("prop.diameter") / 2;
  const propH = v("prop.ground_clearance") + R;
  const prop = { centre_s: S(v("prop.plane_x"), 0, propH), radius: R, axis_b: [1, 0, 0], disk_m2: Math.PI * R * R, inertia_kgm2: v("eng.inertia_kgm2") };

  // ---------------------------------------------------------------- contacts (the contract's table, formulas only)
  const nx = v("gear.nose_x"), mxX = nx + v("gear.wheelbase"), tr = v("gear.track") / 2;
  const rN = v("tire.nose_diameter") / 2, rM = v("tire.main_diameter") / 2;
  let tailPt = null;
  for (const [X, , Hb] of prof) {
    if (X <= mxX) continue;
    const k = Hb / (X - mxX);
    if (!tailPt || k < tailPt.k) tailPt = { X, H: Hb, k };
  }
  let bellyPt = null;
  for (const [X, , Hb] of prof) if (X > nx && X < mxX && (!bellyPt || Hb < bellyPt.H)) bellyPt = { X, H: Hb };
  const tipX = W.le0 + W.back + W.c1 / 2, tipH = W.h0 + W.yEnd * Math.tan(W.gam);
  const contact = (o) => ({ radius: null, width: null, axis_s: null, steer: null, brake: null, strut: null, event: null, crash: null, ...o });
  const contacts = [
    contact({ id: "nose", kind: "wheel", pos_s: S(nx, 0, rN), radius: rN, width: v("tire.nose_width"), axis_s: [0, 0, 1], steer: true, brake: null, strut: 0 }),
    contact({ id: "main_l", kind: "wheel", pos_s: S(mxX, -tr, rM), radius: rM, width: v("tire.main_width"), axis_s: [0, 0, 1], steer: false, brake: "l", strut: 1 }),
    contact({ id: "main_r", kind: "wheel", pos_s: S(mxX, tr, rM), radius: rM, width: v("tire.main_width"), axis_s: [0, 0, 1], steer: false, brake: "r", strut: 1 }),
    contact({ id: "prop", kind: "disk", pos_s: prop.centre_s.slice(), radius: R, axis_s: [1, 0, 0], crash: "prop_strike" }),
    contact({ id: "tail", kind: "hard", pos_s: S(tailPt.X, 0, tailPt.H), event: "tail_strike", crash: "structural" }),
    contact({ id: "belly", kind: "hard", pos_s: S(bellyPt.X, 0, bellyPt.H), crash: "belly" }),
    contact({ id: "wingtip_l", kind: "hard", pos_s: S(tipX, -W.yEnd, tipH), crash: "wingtip" }),
    contact({ id: "wingtip_r", kind: "hard", pos_s: S(tipX, W.yEnd, tipH), crash: "wingtip" }),
    contact({ id: "fin_top", kind: "hard", pos_s: S(FTp[0], 0, FTp[1]), crash: "nose_over" }),
  ];

  // ---------------------------------------------------------------- loading stations (S frame)
  const seatY = v("seat.front_y"), occH = v("seat.cushion_top_h") + v("mass.occupant_h_m"), bagH = v("mass.bag_h_m");
  const arm = (a, y, H) => [-a * IN, y, -H];
  const mid = (r) => (r[0] + r[1]) / 2;
  const fuelY = v("mass.fuel_y_m");
  const stations = {
    front_s: [arm(v("station.front_in"), -seatY, occH), arm(v("station.front_in"), seatY, occH)],
    rear_s: arm(v("station.rear_in"), 0, occH),
    fuel_s: [arm(v("station.fuel_in"), -fuelY, W.h0), arm(v("station.fuel_in"), fuelY, W.h0)],
    bag_s: [arm(mid(v("station.bag_a_in")), 0, bagH), arm(mid(v("station.bag_b_in")), 0, bagH)],
  };

  // ---------------------------------------------------------------- the empty aircraft: lumped masses for the inertia
  const empty = emptyMasses(P, { S, W, wChord, wLE: wLEa, wH, T, tChord, tLE, fLE, fChord, fH0, fH1, prof, plan, bX0, bX1, propH, nx, mxX, tr, rN, rM });

  // ---------------------------------------------------------------- the rows aero.js reads (af carries them: aeroLoads has no P)
  const coef = {};
  for (const id of ["fdm.clmax_flaps", "fdm.clmax_neg", "fdm.tail_clmax", "fdm.stall_round_deg", "fdm.stall_drop", "fdm.post_stall_blend_deg",
    "fdm.cd0_body", "fdm.cd0_section", "fdm.e_oswald", "fdm.flap_dcd", "fdm.flap_dcm", "fdm.ctl_eff", "fdm.tail_eta", "fdm.eps0_deg",
    "fdm.sidewash_k", "fdm.body_cma", "fdm.body_cnb", "fdm.body_cyb", "fdm.body_cd_side", "fdm.pfactor_k", "fdm.swirl_k", "fdm.slip_frac",
    "fdm.trim_elev_deg", "fdm.low_speed_ms", "fdm.stall_flag_min_ms", "fdm.horn_y_m", "surf.elevator_deg", "surf.aileron_deg", "surf.rudder_deg", "flaps.positions",
    "wing.camber_ratio", "wing.camber_position", "flap.span_y"]) coef[id] = v(id);

  // the stall-warning inlet on the left wing's leading edge (IM 7-62), at fdm.horn_y_m from the centreline
  const hy = v("fdm.horn_y_m");
  const hornDih = Math.atan2(wH(hy + 0.01) - wH(hy - 0.01), 0.02);
  const horn = { pos_s: S(wLEa(hy), -hy, wH(hy)), inc_rad: wInc(hy), y_s: [0, Math.cos(hornDih), Math.sin(hornDih)], z_s: [0, -Math.sin(hornDih), Math.cos(hornDih)], flap: hy >= flapY[0] && hy <= flapY[1] };

  return deepFreeze({
    datum_x,
    wing: { S: S_ref, b: b_ref, A: (b_ref * b_ref) / S_ref, mac, mac_le_s: S(macLE - wShift, 0, W.h0)[0], mac_y: macY, S_panels: wingArea, dihedral_rad: W.gam, shift_m: wShift },
    surfaces,
    panels,
    body,
    contacts,
    prop,
    stations,
    horn,
    empty,
    coef,
  });
}

// The empty aircraft as lumped masses (all mass.* rows are game values): the engine at engine.center_x on the shaft line, the
// wings spread over the planform by area, the tail over its surfaces, the gear at the axles, and the rest of the empty weight
// spread along the fuselage by cross-section area (an elliptic section from the side and plan profiles), tilted along X
// (weights ∝ area·e^(λX), λ by bisection) so that the empty CG is cg.empty_in, and shifted up or down as a whole so that its
// height is cg.empty_h. Returns { m, cg_s, I (about cg_s), items } (items: the point masses, for tests and drawings).
function emptyMasses(P, g) {
  const v = (id) => P.v(id);
  const { S } = g;
  const mE = v("weight.empty_standard") * LB;
  const cgE = [-v("cg.empty_in") * IN, 0, -v("cg.empty_h")];
  const items = [];   // { m, s:[...], J:[Jxx, Jyy, Jzz] (own inertia about its centre, S axes) , part }
  // wing: N_WING_MASS strips a side, mass ∝ area, at mass.struct_chord_frac of the local chord (the tails' masses too) on the
  // chord line, own inertia of a thin rectangle (masses ∝ each strip's area, divided by the sum of those areas so that they
  // add up to the row exactly)
  const fc = v("mass.struct_chord_frac");
  const spread = (n, a, b, f) => { const e = Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n)), A = e.slice(1).map((x, i) => integrate(f, e[i], x, 20)); const tot = A.reduce((s, x) => s + x, 0); return A.map((x, i) => ({ y0: e[i], y1: e[i + 1], k: x / tot })); };
  const mW = v("mass.wing_lb") * LB;
  for (const { y0, y1, k } of spread(N_WING_MASS, 0, g.W.yEnd, g.wChord)) {
    const dy = y1 - y0, yc = (y0 + y1) / 2, c = g.wChord(yc), m = 0.5 * mW * k;
    for (const sd of [-1, 1]) items.push({ part: "wing", m, s: S(g.wLE(yc) + fc * c, sd * yc, g.wH(yc)), J: [(m * dy * dy) / 12, (m * c * c) / 12, (m * (c * c + dy * dy)) / 12] });
  }
  // tail: horizontal (both halves) and vertical, mass ∝ area over strips
  const [mHt, mVt] = v("mass.tail_lb").map((x) => x * LB);
  const nT = 8;
  for (const { y0, y1, k } of spread(nT, 0, g.T.s, g.tChord)) {
    const yc = (y0 + y1) / 2, c = g.tChord(yc), m = 0.5 * mHt * k;
    for (const sd of [-1, 1]) items.push({ part: "htail", m, s: S(g.tLE(yc) + fc * c, sd * yc, g.T.h), J: [0, 0, 0] });
  }
  for (const { y0, y1, k } of spread(nT, g.fH0, g.fH1, g.fChord)) {
    const hc = (y0 + y1) / 2;
    items.push({ part: "fin", m: mVt * k, s: S(g.fLE(hc) + fc * g.fChord(hc), 0, hc), J: [0, 0, 0] });
  }
  // gear at the axles
  const [mNg, mMg] = v("mass.gear_lb").map((x) => x * LB);
  items.push({ part: "gear", m: mNg, s: S(g.nx, 0, g.rN), J: [0, 0, 0] });
  for (const sd of [-1, 1]) items.push({ part: "gear", m: mMg / 2, s: S(g.mxX, sd * g.tr, g.rM), J: [0, 0, 0] });
  // engine (with propeller and mount) on the shaft line
  items.push({ part: "engine", m: v("mass.engine_lb") * LB, s: S(v("engine.center_x"), 0, g.propH), J: [0, 0, 0] });

  // the rest along the fuselage
  let mO = 0, mxO = 0, mzO = 0;
  for (const it of items) { mO += it.m; mxO += it.m * it.s[0]; mzO += it.m * it.s[2]; }
  const mR = mE - mO;
  if (!(mR > 0)) throw new Error("airframe: mass.* components exceed weight.empty_standard");
  const xTarget = (mE * cgE[0] - mxO) / mR;   // S-frame x of the rest's centroid
  const st = [];
  for (let i = 0; i < N_FUSE_MASS; i++) {
    const X = g.bX0 + ((i + 0.5) * (g.bX1 - g.bX0)) / N_FUSE_MASS;
    const top = tab(g.prof, X, 1), bot = tab(g.prof, X, 2), hw = tab(g.plan, X, 1);
    st.push({ X, s: S(X, 0, (top + bot) / 2), A: (Math.PI * hw * (top - bot)) / 2, a: hw, b: (top - bot) / 2 });
  }
  const sMid = st[0].s[0] + (st[st.length - 1].s[0] - st[0].s[0]) / 2, L = g.bX1 - g.bX0;
  const centroid = (lam) => { let w = 0, wx = 0; for (const q of st) { const k = q.A * Math.exp((lam * (q.s[0] - sMid)) / L); w += k; wx += k * q.s[0]; } return wx / w; };
  let lo = -TILT_MAX, hi = TILT_MAX;
  if (!(centroid(lo) < xTarget && xTarget < centroid(hi))) throw new Error("airframe: the empty CG cannot be reached by the fuselage mass");
  for (let i = 0; i < TILT_ITERS && hi - lo > 1e-12; i++) { const m = (lo + hi) / 2; if (centroid(m) < xTarget) lo = m; else hi = m; }
  const lam = (lo + hi) / 2;
  let wSum = 0; for (const q of st) wSum += q.A * Math.exp((lam * (q.s[0] - sMid)) / L);
  const dX = L / N_FUSE_MASS;
  const fus = st.map((q) => { const m = (mR * q.A * Math.exp((lam * (q.s[0] - sMid)) / L)) / wSum; return { part: "fuselage", m, s: q.s.slice(), J: [(m * (q.a * q.a + q.b * q.b)) / 4, (m * q.b * q.b) / 4 + (m * dX * dX) / 12, (m * q.a * q.a) / 4 + (m * dX * dX) / 12] }; });
  let mz = 0; for (const f of fus) mz += f.m * f.s[2];
  const dz = (mE * cgE[2] - mzO - mz) / mR;   // the whole fuselage mass moved by dz so the empty CG height is cg.empty_h
  for (const f of fus) f.s[2] += dz;
  items.push(...fus);

  // inertia of the empty aircraft about cgE (symmetric: the products with y are zero by construction)
  let Ixx = 0, Iyy = 0, Izz = 0, Ixz = 0;
  for (const it of items) {
    const x = it.s[0] - cgE[0], y = it.s[1] - cgE[1], z = it.s[2] - cgE[2];
    Ixx += it.m * (y * y + z * z) + it.J[0];
    Iyy += it.m * (x * x + z * z) + it.J[1];
    Izz += it.m * (x * x + y * y) + it.J[2];
    Ixz += it.m * x * z;
  }
  return { m: mE, cg_s: cgE, I: [[Ixx, 0, -Ixz], [0, Iyy, 0], [-Ixz, 0, Izz]], fuse_dz_m: dz, fuse_tilt: lam, items };
}

/**
 * Mass, CG and inertia of a loading (contract MassProps). load = { front_lb: [left, right], rear_lb, bag_lb: [a, b] }
 * (default mass.default_load_lb), fuel = { l_gal, r_gal } tank totals with the unusable fuel (default: full tanks).
 */
export function massProps(af, P, load, fuel) {
  const v = (id) => P.v(id);
  const dl = v("mass.default_load_lb");
  const L = load || { front_lb: [dl[0], dl[1]], rear_lb: dl[2], bag_lb: [dl[3], dl[4]] };
  const per = v("fuel.per_tank");
  const F = fuel || { l_gal: per, r_gal: per };
  const unus = v("fuel.unusable") / 2, lbg = v("fuel.lb_per_gal");
  const num = (x) => (Number.isFinite(Number(x)) ? Math.max(0, Number(x)) : 0);
  const fl = [num(L.front_lb && L.front_lb[0]), num(L.front_lb && L.front_lb[1])];
  const rear = num(L.rear_lb);
  const bag = [num(L.bag_lb && L.bag_lb[0]), num(L.bag_lb && L.bag_lb[1])];
  const fuelLb = [Math.max(0, num(F.l_gal) - unus) * lbg, Math.max(0, num(F.r_gal) - unus) * lbg];
  const st = af.stations;
  // the added point masses, in mirrored pairs where there are two
  const add = [
    [fl[0], st.front_s[0]], [fl[1], st.front_s[1]], [rear, st.rear_s],
    [bag[0], st.bag_s[0]], [bag[1], st.bag_s[1]], [fuelLb[0], st.fuel_s[0]], [fuelLb[1], st.fuel_s[1]],
  ];
  const E = af.empty;
  let lb = E.m / LB, m = E.m;
  let sx = E.m * E.cg_s[0], sy = 0, sz = E.m * E.cg_s[2];
  for (const [w, s] of add) { if (!w) continue; const k = w * LB; lb += w; m += k; sx += k * s[0]; sy += k * s[1]; sz += k * s[2]; }
  const symmetric = fl[0] === fl[1] && fuelLb[0] === fuelLb[1];
  const cg = [sx / m, symmetric ? 0 : sy / m, sz / m];
  // parallel axes: the empty tensor moved from its CG to cg, plus every added point mass about cg
  const I = E.I.map((r) => r.slice());
  const pa = (k, d) => {
    const [x, y, z] = d;
    I[0][0] += k * (y * y + z * z); I[1][1] += k * (x * x + z * z); I[2][2] += k * (x * x + y * y);
    I[0][1] -= k * x * y; I[1][0] -= k * x * y; I[0][2] -= k * x * z; I[2][0] -= k * x * z; I[1][2] -= k * y * z; I[2][1] -= k * y * z;
  };
  pa(E.m, [E.cg_s[0] - cg[0], E.cg_s[1] - cg[1], E.cg_s[2] - cg[2]]);
  for (const [w, s] of add) if (w) pa(w * LB, [s[0] - cg[0], s[1] - cg[1], s[2] - cg[2]]);
  if (symmetric) { I[0][1] = I[1][0] = I[1][2] = I[2][1] = 0; }
  const cg_in = -cg[0] / IN;
  const fwdA = v("cg.fwd_1950_in"), fwdB = v("cg.fwd_2550_in"), [wA, wB] = v("cg.fwd_line_lb"), aft = v("cg.aft_in"), mtow = v("weight.max_takeoff");
  const cg_fwd_in = lb <= wA ? fwdA : lb >= wB ? fwdB : lerp(fwdA, fwdB, (lb - wA) / (wB - wA));
  const overweight = lb > mtow;
  return {
    m, cg_s: cg, I, Iinv: inv3(I), weight_lb: lb, cg_in,
    cg_fwd_in, cg_aft_in: aft,
    inEnvelope: !overweight && cg_in >= cg_fwd_in && cg_in <= aft,
    overweight,
  };
}

/**
 * The textbook radius-of-gyration estimate the lumped masses are checked against (±30 %, plan §2.5): Ixx = m(Rx·b/2)²,
 * Iyy = m(Ry·L/2)², Izz = m(Rz·(b + L)/4)² with inertia.rgyr_ref = [Rx, Ry, Rz], b = wing.span, L = fuselage.length_overall.
 */
export function rgyrInertia(P, m) {
  const [Rx, Ry, Rz] = P.v("inertia.rgyr_ref"), b = P.v("wing.span"), L = P.v("fuselage.length_overall");
  return [m * ((Rx * b) / 2) ** 2, m * ((Ry * L) / 2) ** 2, m * ((Rz * (b + L)) / 4) ** 2];
}
