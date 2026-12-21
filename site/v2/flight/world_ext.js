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
//   discPixels(n, tip) / blobPixels(n) → Uint8Array RGBA   the turning propeller's disc and the ground shadow under the aircraft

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
// a soft dark ellipse for the ground under the aircraft (no shadow maps, ق134): alpha falls off as 1 − r² (RGBA, n × n)
export function blobPixels(n = 64) {
  const px = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = ((i + 0.5) / n) * 2 - 1, v = ((j + 0.5) / n) * 2 - 1, r2 = u * u + v * v, o = (j * n + i) * 4;
    px[o] = px[o + 1] = px[o + 2] = 0; px[o + 3] = Math.round(clamp(1 - r2, 0, 1) ** 1.5 * 255);
  }
  return px;
}
// how dark the ground shadow is at a height above the ground (m): full on the ground, gone by span × BLOB_FADE (UI constants)
export const BLOB_ALPHA = 0.42, BLOB_FADE = 1.2;
export function blobAlpha(agl_m, span_m) {
  const h = Math.max(0, num(agl_m)), far = Math.max(1e-6, span_m * BLOB_FADE);
  return BLOB_ALPHA * clamp(1 - h / far, 0, 1);
}
