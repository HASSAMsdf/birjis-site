// The exterior aircraft's numbers, pure (Phase 5, W8; docs/flight-contract.md «Phase 5, lane 2»; decision ق135): where the
// model of site/v2/viewer/model.js stands in the world frame, how far each control surface turns, the propeller's angle
// and disc, the flashing lights, and the small textures drawn in code. No three.js, no DOM, no JSON import, no randomness,
// no clock: arrays in, arrays out (tests/sim/world_ext.test.mjs). exterior.js draws with them.
//
// Frames. The model (model.js): metres, +x forward, +y up, +z right; the spinner tip at x = noseX, the ground of the
// standing aircraft at y = 0. The values file's frame: X aft of the spinner tip, H above that ground, Y right, so
// X = noseX − m_x, H = m_y, Y = m_z. The structural frame of the flight model (docs/flight-contract.md «Frames and units»)
// is s = [cg.datum_x − X, Y, −H] (FRD from the CG datum); a body vector r = s − cg_s; the world W = pos_w + nedToWorld(R_bn r)
// (x east, y up MSL, z south), the same chain as world_frame.js for the cockpit.
//
//   modelToWorld(P, kin, noseX) → { A, b }       world = A·m + b (A a rotation, rows; b metres): kin = fdm.kin()
//   poseElements(P, kin, noseX, origin) → [16]   the same as a three.js Matrix4's elements (column-major), with the floating
//                                                origin of world.js taken off the translation
//   surfaceAngles(P, c) → { elev, tab, ailL, ailR, rud, flap } radians, trailing edge down (rudder: trailing edge right)
//                                                positive, by the same rows and the same mapping as sim/aero.js
//   extInputs(out, servo, o) → { elevator, aileron, rudder, trim, flaps_deg, steer_deg, rpm, lights }
//                                                what the exterior shows, from sys.out and the autopilot's servos (loop.servo)
//   propStep(angle, rpm, dt) → angle              the blades' angle (rad, 0..2π) after dt at rpm, turning as sim/aero.js's
//                                                PROP_SPIN (clockwise seen from the seat = the model's +x rotation)
//   propDisc(P, rpm, wasDisc) → boolean           blades drawn below ext.prop_disc_rpm, a disc above (a little hysteresis)
//   flashOn(t0, t1, perMin, flashS, phaseS) → boolean   a flash of perMin a minute lasting flashS lit any time in (t0, t1]:
//                                                a slow frame never skips a flash
//   lampStates(P, lights, t0, t1) → { nav, beacon, strobe, land, taxi }   which lamps are lit (lights = sys.out.pwr.lights)
//   lampColours(states) → Float32Array(LAMPS.length × 3)   each lamp's lens colour (linear RGB), lit or dark
//   discPixels(n, tip) → Uint8Array RGBA   the turning propeller's disc
//   shadowShape(P) → { fus, wing, tail, fin, caps }   the numbers of the shadow's shader, in the values file's frame (X aft of the spinner
//        tip, H above the ground of the standing aircraft, Y right; metres). fus = [X, middle H, half height, half width] stations
//        (FUS_N of them); wing = [root leading edge X, root chord, taper start Y, leading edge's way back, tip chord, tip Y, H,
//        tan(dihedral)]; tail = [H, half span, root and tip leading edge X, trailing edge X]; fin = six points [X, H] around it, convex;
//        caps = [[X, H, Y, X, H, Y, radius] …] rods and wheels
//   shadowPose(P, kin, out) → out   pure, no allocation: the aircraft's 3 × 3 (rows; model x forward, y up, z right → world) and its
//        spinner tip's ground point, 12 numbers; the same as world_ext.js modelToWorld(P, kin, 0)

import { qToMat, nedToWorld } from "../../../sim/vec.js";
import { PROP_SPIN } from "../../../sim/aero.js";

const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const D2R = Math.PI / 180;
const TAU = 2 * Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const num = (v, d = 0) => (isNum(v) ? v : d);

// model (x forward, y up, z right) → structural FRD (x forward, y right, z down)
export const S_FROM_M = [[1, 0, 0], [0, 0, 1], [0, -1, 0]];
// NED → W: x = e, y = −d, z = −n
const W_FROM_N = [[0, 1, 0], [0, 0, -1], [-1, 0, 0]];
const mm = (A, B) => A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
const mv = (M, v) => [M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2], M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2], M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2]];

function rbn(kin) {
  if (kin && Array.isArray(kin.R_bn)) return kin.R_bn;
  if (kin && Array.isArray(kin.q)) return qToMat(kin.q);
  throw new Error("world_ext: kin needs R_bn or q (fdm.kin())");
}

export function modelToWorld(P, kin, noseX) {
  if (!kin || !Array.isArray(kin.pos_w) || !Array.isArray(kin.cg_s)) throw new Error("world_ext: kin = fdm.kin() ({ pos_w, R_bn | q, cg_s })");
  if (!isNum(noseX)) throw new Error("world_ext: noseX (the model's x of the spinner tip) is a number");
  const R = rbn(kin);
  const A = mm(W_FROM_N, mm(R, S_FROM_M));
  const off = [P.v("cg.datum_x") - noseX - kin.cg_s[0], -kin.cg_s[1], -kin.cg_s[2]];
  const w = nedToWorld(mv(R, off));
  return { A, b: [kin.pos_w[0] + w[0], kin.pos_w[1] + w[1], kin.pos_w[2] + w[2]] };
}

export function poseElements(P, kin, noseX, origin = [0, 0, 0]) {
  const { A, b } = modelToWorld(P, kin, noseX);
  return [A[0][0], A[1][0], A[2][0], 0, A[0][1], A[1][1], A[2][1], 0, A[0][2], A[1][2], A[2][2], 0,
    b[0] - origin[0], b[1] - origin[1], b[2] - origin[2], 1];
}

// the control surfaces, as sim/aero.js turns them: every input held to −1..1; the elevator with the trim's equivalent
// (fdm.trim_elev_deg: the hands-off elevator floats where the tab holds it), the tab the other way (surf.trim_tab_deg)
export function surfaceAngles(P, c = {}) {
  const el = clamp(num(c.elevator), -1, 1), ai = clamp(num(c.aileron), -1, 1), ru = clamp(num(c.rudder), -1, 1), tr = clamp(num(c.trim), -1, 1);
  const E = P.v("surf.elevator_deg"), A = P.v("surf.aileron_deg"), R = P.v("surf.rudder_deg"), T = P.v("surf.trim_tab_deg"), TE = P.v("fdm.trim_elev_deg");
  const trimUp = tr >= 0 ? tr * TE[1] : tr * TE[0];
  const eUp = clamp(trimUp + (el >= 0 ? el * E[0] : el * E[1]), -E[1], E[0]);
  const ailR = ai >= 0 ? -ai * A[0] : -ai * A[1], ailL = ai >= 0 ? ai * A[1] : ai * A[0];
  const rud = ru >= 0 ? ru * R[1] : ru * R[0];
  const tab = tr >= 0 ? tr * T[1] : tr * T[0];
  const flap = clamp(num(c.flaps_deg), 0, Math.max(...P.v("flaps.positions")));   // aero.js: flapMax
  return { elev: -eUp * D2R, tab: tab * D2R, ailL: ailL * D2R, ailR: ailR * D2R, rud: rud * D2R, flap: flap * D2R, steer: num(c.steer_deg) * D2R };
}

export function extInputs(out, servo, o = {}) {
  const ctl = (out && out.ctl) || {}, s = servo || {};
  const pw = (out && out.pwr && out.pwr.lights) || {};
  return {
    elevator: num(ctl.elevator) + num(s.elevator), aileron: num(ctl.aileron) + num(s.aileron), rudder: num(ctl.rudder),
    trim: num(out && out.trim), flaps_deg: num(out && out.flaps_deg), steer_deg: isNum(o.nose_deg) ? o.nose_deg : num(ctl.steer_deg),
    rpm: num(out && out.eng && out.eng.rpm),
    lights: { nav: !!pw.nav, beacon: !!pw.beacon, strobe: !!pw.strobe, land: !!pw.land, taxi: !!pw.taxi },
  };
}

export function propStep(angle, rpm, dt) {
  const a = num(angle) + PROP_SPIN * (TAU * Math.max(0, num(rpm)) / 60) * Math.max(0, num(dt));
  return ((a % TAU) + TAU) % TAU;
}

// UI constant: the disc goes back to blades this far below the threshold (no flicker at the threshold)
const DISC_HYST = 0.9;
export function propDisc(P, rpm, wasDisc = false) {
  const on = P.v("ext.prop_disc_rpm");
  return wasDisc ? num(rpm) >= on * DISC_HYST : num(rpm) >= on;
}

export function flashOn(t0, t1, perMin, flashS, phaseS = 0) {
  if (!(perMin > 0) || !(flashS > 0) || !isNum(t0) || !isNum(t1)) return false;
  const T = 60 / perMin;
  const a = Math.min(t0, t1) - phaseS, b = Math.max(t0, t1) - phaseS;
  // lit now?
  const ph = ((b % T) + T) % T;
  if (ph < flashS) return true;
  // or a flash started (and ended) inside (a, b]
  const k = Math.floor(b / T) * T;
  return k > a && k <= b;
}

export function lampStates(P, lights = {}, t0 = 0, t1 = 0) {
  const s = P.v("ext.strobe_flash"), bc = P.v("ext.beacon_flash");
  return {
    nav: !!lights.nav, land: !!lights.land, taxi: !!lights.taxi,
    beacon: !!lights.beacon && flashOn(t0, t1, bc[0], bc[1]),
    strobe: !!lights.strobe && flashOn(t0, t1, s[0], s[1]),
  };
}

// the lamps of the model, in this order (exterior.js names the meshes: nav_light_l, nav_light_r, tail_light, strobes, beacon,
// landing_lights split into the landing and the taxi lamp by light.landing_y's order)
export const LAMPS = ["nav_l", "nav_r", "tail", "strobe", "beacon", "land", "taxi"];
// UI constants: each lamp's colour lit and dark (linear RGB): red and green position lights, white tail, strobes and
// landing/taxi lamps, the red beacon
const LAMP_ON = { nav_l: [1, 0.08, 0.05], nav_r: [0.1, 1, 0.3], tail: [1, 1, 0.95], strobe: [1, 1, 1], beacon: [1, 0.1, 0.06], land: [1, 0.97, 0.85], taxi: [1, 0.97, 0.85] };
const LAMP_OFF = { nav_l: [0.12, 0.02, 0.02], nav_r: [0.02, 0.1, 0.04], tail: [0.22, 0.22, 0.21], strobe: [0.22, 0.22, 0.22], beacon: [0.12, 0.02, 0.02], land: [0.25, 0.25, 0.24], taxi: [0.25, 0.25, 0.24] };
export const LAMP_OF = { nav_l: "nav", nav_r: "nav", tail: "nav", strobe: "strobe", beacon: "beacon", land: "land", taxi: "taxi" };
export function lampColours(states = {}) {
  const out = new Float32Array(LAMPS.length * 3);
  LAMPS.forEach((k, i) => { const c = states[LAMP_OF[k]] ? LAMP_ON[k] : LAMP_OFF[k]; out[i * 3] = c[0]; out[i * 3 + 1] = c[1]; out[i * 3 + 2] = c[2]; });
  return out;
}
export const lampOn = (k) => LAMP_ON[k].slice();

// the turning propeller seen at speed: a faint disc, denser toward the hub, the painted tips a ring (RGBA, n × n; tip = the
// tip paint's sRGB 0..255). UI drawing constants.
export function discPixels(n = 128, tip = [240, 112, 95]) {
  const px = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = ((i + 0.5) / n) * 2 - 1, v = ((j + 0.5) / n) * 2 - 1, r = Math.hypot(u, v), o = (j * n + i) * 4, isTip = r > 0.95;
    const a = r > 1 || r < 0.1 ? 0 : (isTip ? 0.2 : 0.26 - 0.19 * r) * Math.min(1, (1 - r) / 0.02);
    px[o] = isTip ? tip[0] : 150; px[o + 1] = isTip ? tip[1] : 156; px[o + 2] = isTip ? tip[2] : 164; px[o + 3] = Math.round(clamp(a, 0, 1) * 255);
  }
  return px;
}

// ---------------------------------------------------------------------------------------------------- the shadow on the ground (acshadow.js)
// the counts of the shader's arrays: stations of the body, rods and wheels
export const FUS_N = 13, CAP_N = 10;
const lerpAt = (L, x, k) => { for (let i = 1; i < L.length; i++) if (x <= L[i][0]) { const a = L[i - 1], b = L[i], t = Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0]))); return a[k] + (b[k] - a[k]) * t; } return L[L.length - 1][k]; };

export function shadowShape(P) {
  const side = P.v("fuselage.side_profile"), plan = P.v("fuselage.plan_half_width"), hub = P.v("prop.hub_h"), sr = P.v("spinner.base_diameter") / 2;
  const fus = [[0, hub, 0.02, 0.02], [P.v("spinner.length"), hub, sr, sr]];
  for (const x of [side[0][0], 0.81, 1.09, 1.53, 2, 2.5, 3.63, 4.15, 5.5, 7.13, side[side.length - 1][0]]) { const t = lerpAt(side, x, 1), b = lerpAt(side, x, 2); fus.push([x, (t + b) / 2, (t - b) / 2, lerpAt(plan, x, 1)]); }
  const wing = [P.v("wing.root_le_x"), P.v("wing.chord_root"), P.v("wing.taper_start_y"), P.v("wing.le_taper_back"), P.v("wing.chord_tip"), P.v("wing.tip_end_y"), P.v("wing.chord_line_h"), Math.tan((P.v("wing.dihedral_deg") * Math.PI) / 180)];
  const te = P.v("htail.te_x"), tail = [P.v("htail.h"), P.v("tail.h_span") / 2, P.v("htail.root_le_x"), te - P.v("htail.tip_chord"), te];
  const fb = P.v("fin.le_base"), tb = P.v("rudder.te_bottom"), fin = [fb, P.v("fin.tip"), P.v("rudder.te_top"), tb, [tb[0] - 0.4, P.v("rudder.bottom_h")], [fb[0] - 0.2, (lerpAt(side, fb[0], 1) + lerpAt(side, fb[0], 2)) / 2]];
  const nx = P.v("gear.nose_x"), mx = nx + P.v("gear.wheelbase"), y = P.v("gear.track") / 2, rn = P.v("tire.nose_diameter") / 2, rm = P.v("tire.main_diameter") / 2, wm = P.v("tire.main_width") / 2;
  const st = P.v("strut.top"), sb = P.v("strut.bottom"), sr2 = P.v("strut.chord") / 2, lt = P.v("gear.main_leg_top"), nt = P.v("gear.nose_strut_top"), caps = [];
  for (const s of [-1, 1]) {
    caps.push([sb[0], sb[2], s * sb[1], st[0], st[2], s * st[1], sr2 * 0.8]);
    caps.push([lt[0], lt[2], s * lt[1], mx, rm, s * (y - wm), 0.035]);
    caps.push([mx - rm * 0.4, rm, s * y, mx + rm * 0.4, rm, s * y, rm * 0.72]);
  }
  caps.push([nt[0], nt[1], 0, nx, rn, 0, 0.05], [nx - rn * 0.3, rn, 0, nx + rn * 0.3, rn, 0, rn * 0.75]);
  const dl = P.v("dorsal.top_line");   // the low fin in front of the tall one
  caps.push([dl[0][0], dl[0][1] - 0.06, 0, dl[2][0], dl[2][1] - 0.06, 0, 0.06]);
  caps.push([P.v("prop.plane_x"), hub, 0, P.v("prop.plane_x"), hub, 0, 0.12]);
  return { fus, wing, tail, fin, caps };
}

export function shadowPose(P, kin, out) {
  let a, b, c, d, e, f, g, h, i;   // R_bn (body → north, east, down), by rows
  if (kin.R_bn) { const R = kin.R_bn; a = R[0][0]; b = R[0][1]; c = R[0][2]; d = R[1][0]; e = R[1][1]; f = R[1][2]; g = R[2][0]; h = R[2][1]; i = R[2][2]; }
  else {
    const w = kin.q[0], x = kin.q[1], y = kin.q[2], z = kin.q[3];
    a = 1 - 2 * (y * y + z * z); b = 2 * (x * y - w * z); c = 2 * (x * z + w * y); d = 2 * (x * y + w * z); e = 1 - 2 * (x * x + z * z); f = 2 * (y * z - w * x); g = 2 * (x * z - w * y); h = 2 * (y * z + w * x); i = 1 - 2 * (x * x + y * y);
  }
  out[0] = d; out[1] = -f; out[2] = e; out[3] = -g; out[4] = i; out[5] = -h; out[6] = -a; out[7] = c; out[8] = -b;
  const o0 = P.v("cg.datum_x") - kin.cg_s[0], o1 = -kin.cg_s[1], o2 = -kin.cg_s[2];
  out[9] = kin.pos_w[0] + d * o0 + e * o1 + f * o2; out[10] = kin.pos_w[1] - (g * o0 + h * o1 + i * o2); out[11] = kin.pos_w[2] - (a * o0 + b * o1 + c * o2);
  return out;
}

