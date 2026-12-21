#!/usr/bin/env node
// The flight model's calibration (Phase 4, F10; docs/flight-model-plan.md §3, decisions ق99–ق104). Node, deterministic.
// It measures the model against the IM's numbers and solves the free game values in the plan's order:
//   1. fdm.clmax_flaps       from the stall KCAS at flaps 0 / 10 / 30 (the 20° row stays halfway between 10 and 30)
//   2. fdm.cd0_body, fdm.e_oswald   from the best-glide speed and ratio, the propeller windmilling (ق99)
//   3. eng.prop_ct           a cubic through its zero-thrust point, flat at J = 0 and never rising (review R4), from the
//                            Vy climb and the cruise rows (ق100); stages 2 and 3 are solved together; the takeoff
//                            acceleration is measured, not fitted
//   4. gear.mu_brake         from the short-field landing ground roll (ق101), bounded below (review R1, R2)
//   5. fdm.horn_alpha_deg    the stall-warning margin centred in the IM's band (ق102)
//   6. fdm.trim_elev_deg     the trim range: the hands-off extremes use TRIM_USE of the travel (ق102)
// Stages 1–3 are coupled (the idle and windmilling thrust depend on Ct, the drag sets the cruise), so they repeat until
// nothing moves. Every value it writes stays «قيمة لعبة», verified:false, with its target row named in the condition.
//
//   node tools/flight/fdm_calibrate.mjs            report: the metrics now, the solved values and the metrics after
//   node tools/flight/fdm_calibrate.mjs --write    write the solved values into the existing rows (values only)
//   node tools/flight/fdm_calibrate.mjs --check    exit 1 when the file would change beyond the rounding
//
// The measurement functions are exported for tests/sim/fdm_calibration.test.mjs (the same definitions on both sides).

import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createFdm } from "../../sim/fdm.js";
import { createAirframe, massProps } from "../../sim/airframe.js";
import { trim } from "../../sim/trim.js";
import { createEngine } from "../../sim/engine.js";
import { FT, DEG, KT, NM, G0 } from "../../sim/atmosphere.js";
import { createPilot } from "../../tests/sim/lib/pilot.mjs";

export const ROOT = fileURLToPath(new URL("../../", import.meta.url));
export const VALUES = ROOT + "data/c172s-training-values.json";
export const H = 1 / 120;

// method constants (how the calibration measures, not aircraft numbers)
const STALL_ALT_FT = 3000;     // the stall and horn trims (CAS hardly depends on it)
const F30_DESCENT_ALT_FT = 2000; // trimExtremes' flaps-30 −400 fpm descent: at 3000 ft it is 7 RPM past full throttle (review F4)
const GLIDE_ALT_FT = 6000;     // the best-glide sweep
const SIG = 4;                 // significant digits written
const SETTLE = 0.02;           // an iteration stops when its next step is below this part of a written digit (review R6)
const ROT_MARGIN_DEG = 1;      // the takeoff rotation stops this far below the tail-strike pitch (ق100)
const ROT_EARLY_KT = 3;        // the rotation starts this many KIAS before the IM's liftoff speed
const ROT_RATE_DPS = 3;       // the rotation: the pitch command rises this fast to its target ...
const ROT_KTH = 0.15, ROT_KQ = 6;   // ... held by elevator per degree of pitch error and per rad/s of pitch rate
const ELEV_ROLL = 0.25;        // «elevator slightly tail low» on the takeoff roll: back pressure up to this fraction of
const TH_LIGHT_DEG = 2;        // travel, eased so the nose (the wheel light or just off) stays below this pitch
const APPROACH_DEG = 3;       // the landing's stabilised approach to the 50 ft point: the standard glide path (ق101),
const IDLE_FT = 50;            // with the trim's power down to this height, then idle (the IM: idle past the obstacle)
const FLARE_FT = 20, FLARE_TAU_S = 2;   // the round-out from the top of the AFH's 10–20 ft (the idle descent is steep, ق122)
const THR_BISECT = 30;         // halvings that find the throttle of the trim's RPM
const LDG_NOSE_S = 1;          // after the touchdown the elevator stays neutral this long (the nose let down) ...
const LDG_PULL_S = 0.5;        // ... then the wheel comes full back over this time (the IM's maximum-brake technique)
const TRIM_USE = 0.8;          // the hands-off trim extremes use this fraction of the trim travel (ق102)
// the solvers stop inside these (far inside the test's tolerances, and wide enough that the written rounding keeps them,
// so --check right after --write finds nothing to change)
// the wing-low crosswind landing's control law (method gains, by hand): bank per metre off the centreline and per m/s of
// drift, its limit, aileron per degree of bank error and per rad/s of roll rate, rudder per degree of heading error and
// per rad/s of yaw rate
const XW_KY = 0.5, XW_KV = 3, XW_BANK_MAX = 15, XW_KPHI = 0.05, XW_KP = 0.3, XW_KH = 0.08, XW_KR = 1.0;
const clamp1 = (x) => Math.max(-1, Math.min(1, x));
const MU_LO = 0.05, MU_HI = 1;  // stage 4 searches gear.mu_brake inside these (review R2: never an unbounded step)
const MU_BISECT = 14;          // bisections of [MU_LO, MU_HI]: about 6e-5, below the written 4th digit
const TOL_STALL_KT = 0.02, TOL_23 = [0.15, 0.005, 2, 0.05], TOL_HORN_KT = 0.03;
// stage 0 (ق119): the flight model's added wing incidence is searched inside [INC_LO, INC_HI] (deg, over the drawn rows)
// by INC_BISECT halvings (from any start the same value for the same other values: the rounds below settle it, review R6)
const INC_LO = -2, INC_HI = 6, INC_BISECT = 40;
const LEVEL_IT = 40, LEVEL_TOL = 1e-7;   // the level solve's Newton: iterations, and the residual (in g and rad/s²)
const WHEEL_CLEAR_M = 0.001;             // ... with the main tyres (struts fully extended) this far above the ground
const CT_SCAN = 200;           // points of [0, Jz] where the fitted Ct must not rise (review R4)
// the zero-thrust advance ratio the fit keeps (ق100): the F9 curve's zero (1.0001), rounded. A fixed number, not the
// file's own zero, which moved with each written rounding, so a calibration from any start gives the same values (review R6)
const CT_JZ = 1;

export const DEEP = { at: () => ({ h_m: -2000, n_w: [0, 1, 0], surf: "paved", area: null }), height: () => -2000 };
export const FLAT = { at: () => ({ h_m: 0, n_w: [0, 1, 0], surf: "paved", area: null }), height: () => 0 };

export function readJson() { return JSON.parse(fs.readFileSync(VALUES, "utf8")); }

const FT_PER_NM = NM / FT;   // the units of sim/atmosphere.js (ق98): written once there, never again here (review R7)

/** The model built from the JSON with some values replaced: params, airframe, engine, the loadings and a free-air fdm. */
export function lab(json, over = {}) {
  const j = structuredClone(json);
  for (const r of j.values) if (r.id in over) r.value = structuredClone(over[r.id]);
  const P = makeParams(j), AF = createAirframe(P), E = createEngine(P);
  function loadingFor(weight_lb, cg_in, a, b) {
    const L = (k) => ({ front_lb: [(k.f || 0) / 2, (k.f || 0) / 2], rear_lb: k.r || 0, bag_lb: [k.b || 0, 0] });
    const mom = (k) => { const m = massProps(AF, P, L(k)); return [m.weight_lb, m.weight_lb * m.cg_in]; };
    const [w0, m0] = mom({}), [wa, ma] = mom({ [a]: 1 }), [wb, mb] = mom({ [b]: 1 });
    const A = [[wa - w0, wb - w0], [ma - m0, mb - m0]], r = [weight_lb - w0, weight_lb * cg_in - m0];
    const det = A[0][0] * A[1][1] - A[0][1] * A[1][0];
    const k = { [a]: (r[0] * A[1][1] - A[0][1] * r[1]) / det, [b]: (A[0][0] * r[1] - r[0] * A[1][0]) / det };
    // a station cannot hold a negative weight (massProps would clip it to 0 and give another weight and CG, ق121)
    if (!(k[a] >= 0 && k[b] >= 0)) throw new Error(`loading ${weight_lb} lb at ${cg_in} in from ${a} and ${b}: ${JSON.stringify(k)}`);
    return L(k);
  }
  const FWD = loadingFor(P.v("weight.max_takeoff"), P.v("cg.fwd_2550_in"), "f", "r");   // 2550 lb, forward limit
  const AFT = loadingFor(2400, P.v("cg.aft_in") - 0.3, "r", "b");                          // near the aft limit
  // 2550 lb halfway between the forward and aft limits (stage 4's landings through the CG range, review R1), from the
  // front and rear seats (ق121: the rear seat and baggage needed −388 lb of baggage for it)
  const MID = loadingFor(P.v("weight.max_takeoff"), 0.5 * (P.v("cg.fwd_2550_in") + P.v("cg.aft_in")), "f", "r");
  const f = createFdm(P, { af: AF, ground: DEEP });
  // the tail-strike pitch: the tail point on the ground with the main wheels' contact (static struts, level ground)
  const tail = AF.contacts.find((c) => c.id === "tail"), main = AF.contacts.find((c) => c.id === "main_l");
  // (pos_s: x forward, z down from the datum; the main wheel's contact is its radius below its centre)
  const tailStrike_deg = Math.atan2(-tail.pos_s[2] - (-main.pos_s[2] - main.radius), main.pos_s[0] - tail.pos_s[0]) / DEG;
  return { json: j, P, AF, E, FWD, MID, AFT, f, loadingFor, tailStrike_deg };
}

const fdmAt = (L, isa_dev_c = 0, ground = DEEP) => createFdm(L.P, { af: L.AF, ground, wx: { isa_dev_c } });
const STALL_HALVINGS = 24;
const edge = (bad, lo, hi, n = 16) => { for (let i = 0; i < n; i++) { const m = 0.5 * (lo + hi); if (bad(m)) lo = m; else hi = m; } return hi; };

// ---------------------------------------------------------------- steady measurements (sim/trim.js)
const IDLE = { throttle: 0, mixture: 1 };
function idleTrim(L, kcas, flaps, bank = 0, load = L.FWD) {
  return trim(L.P, L.f, { kcas, alt_ft: STALL_ALT_FT, flaps_deg: flaps, bank_deg: bank, load, power: IDLE, handsOff: false }, { engine: L.E });
}
/** The stall KCAS: the slowest steady idle glide (wings level or a steady turn at that bank) with no stalled wing strip. */
export function stallKcas(L, flaps, bank = 0) {
  // 24 halvings: 5e-6 kt, far below one written digit of fdm.clmax_flaps (16 left a 0.0013 kt staircase, about 0.14 of a
  // digit, on which stage 1 stopped at a different point for each start: review R6)
  return edge((k) => { const r = idleTrim(L, k, flaps, bank); return !r.ok || r.stalled.l || r.stalled.r; }, 25, 110, STALL_HALVINGS);
}
/** The horn's KCAS above that stall (the same trims). */
export function hornMargin(L, flaps, vs = stallKcas(L, flaps)) {
  return edge((k) => { const r = idleTrim(L, k, flaps); return !r.ok || r.horn; }, vs, vs + 30) - vs;
}

/** The mixture lever (0..1) that gives the most RPM at full throttle in this air (leaned for maximum RPM). */
export function bestMixture(L, rho, tas_ms) {
  let best = 1, bestR = -Infinity;
  for (let i = 0; i <= 40; i++) { const m = i / 40, r = L.E.steadyRpm({ throttle: 1, mixture: m, rho, tas_ms }); if (r > bestR) { bestR = r; best = m; } }
  let lo = Math.max(0, best - 0.025), hi = Math.min(1, best + 0.025);
  for (let i = 0; i < 30; i++) {
    const a = lo + (hi - lo) * 0.382, b = lo + (hi - lo) * 0.618;
    if (L.E.steadyRpm({ throttle: 1, mixture: a, rho, tas_ms }) >= L.E.steadyRpm({ throttle: 1, mixture: b, rho, tas_ms })) hi = b; else lo = a;
  }
  return 0.5 * (lo + hi);
}
/** A full-throttle climb at a KIAS: the IM's mixture (full rich below 3000 ft, leaned for maximum RPM above). */
export function climb(L, kias, alt_ft = 0, isa_dev_c = 0, load = L.FWD, flaps = 0) {
  const f = isa_dev_c ? fdmAt(L, isa_dev_c) : L.f;
  let mixture = 1;
  if (alt_ft >= 3000) {
    const probe = trim(L.P, f, { kias, alt_ft, load, flaps_deg: flaps, power: { throttle: 1, mixture: 1 } }, { engine: L.E });
    const e = f.env();
    mixture = bestMixture(L, e.rho, probe.ok ? probe.ktas * KT : kias * KT);
  }
  const r = trim(L.P, f, { kias, alt_ft, load, flaps_deg: flaps, power: { throttle: 1, mixture } }, { engine: L.E });
  return { ...r, mixture };
}
/** The vertex of a parabola through samples [x, y] near their best y. */
function vertex(pts) {
  // least squares y = a + b x + c x^2 on centred x
  const n = pts.length, x0 = pts.reduce((s, p) => s + p[0], 0) / n;
  let S = [0, 0, 0, 0, 0], T = [0, 0, 0];
  for (const [x, y] of pts) { const d = x - x0; let p = 1; for (let k = 0; k < 5; k++) { S[k] += p; if (k < 3) T[k] += p * y; p *= d; } }
  const M = [[S[0], S[1], S[2]], [S[1], S[2], S[3]], [S[2], S[3], S[4]]];
  const det3 = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const D = det3(M), col = (i) => M.map((row, r) => row.map((v, c) => (c === i ? T[r] : v)));
  const a = det3(col(0)) / D, b = det3(col(1)) / D, c = det3(col(2)) / D;
  const xv = -b / (2 * c);
  return { x: x0 + xv, y: a + b * xv + c * xv * xv };
}
/** Sweep a function of KIAS for its best value: a 1 kt scan, then a parabola through the best ±4 kt. */
function sweep(fn, lo, hi) {
  const pts = [];
  for (let k = lo; k <= hi; k++) { const y = fn(k); if (Number.isFinite(y)) pts.push([k, y]); }
  const i = pts.reduce((b, p, j) => (p[1] > pts[b][1] ? j : b), 0);
  const near = pts.filter((p) => Math.abs(p[0] - pts[i][0]) <= 4);
  return near.length >= 3 ? vertex(near) : { x: pts[i][0], y: pts[i][1] };
}
/** Best rate (Vy) and best angle (Vx) KIAS at an altitude, ISA, full throttle. */
export function vyVx(L, alt_ft) {
  const vy = sweep((k) => { const r = climb(L, k, alt_ft); return r.ok ? r.vs_fpm : NaN; }, 55, 95);
  const vx = sweep((k) => { const r = climb(L, k, alt_ft); return r.ok ? r.gamma_deg : NaN; }, 48, 85);
  return { vy_kias: vy.x, roc_fpm: vy.y, vx_kias: vx.x, gamma_deg: vx.y };
}
/** Best glide: engine off (mixture cut-off, the propeller windmilling), flaps up, 2550 lb forward CG, at GLIDE_ALT_FT. */
export function glide(L) {
  const ratio = (k) => {
    const r = trim(L.P, L.f, { kias: k, alt_ft: GLIDE_ALT_FT, load: L.FWD, power: { throttle: 0, mixture: 0 } }, { engine: L.E });
    return r.ok ? -1 / Math.tan(r.gamma_deg * DEG) : NaN;
  };
  const b = sweep(ratio, 55, 90);
  return { kias: b.x, ratio: b.y, nm_per_1000ft: (b.y * 1000) / FT_PER_NM };
}
/** Every cruise row: the KTAS error at its RPM (level, ISA, 2550 lb forward CG). */
export function cruiseErrors(L) {
  return L.P.v("perf.cruise_table").map(([alt, rpm, , ktas]) => {
    const r = trim(L.P, L.f, { alt_ft: alt, power: { rpm }, free: "speed", load: L.FWD }, { engine: L.E });
    return r.ok ? r.ktas - ktas : NaN;
  });
}
/** The maximum level speed at sea level, ISA, 2550 lb: full throttle, or engine.rpm_max when full throttle would pass it. */
export function vmax(L) {
  const full = trim(L.P, L.f, { alt_ft: 0, power: { throttle: 1, mixture: 1 }, free: "speed", load: L.FWD }, { engine: L.E });
  const cap = L.P.v("engine.rpm_max");
  if (full.ok && full.eng.rpm <= cap) return { ktas: full.ktas, rpm: full.eng.rpm, limit: "throttle" };
  const r = trim(L.P, L.f, { alt_ft: 0, power: { rpm: cap }, free: "speed", load: L.FWD }, { engine: L.E });
  return { ktas: r.ktas, rpm: cap, limit: "rpm_max", full_rpm: full.ok ? full.eng.rpm : null };
}

// ---------------------------------------------------------------- dynamic runs (the test pilot, the engine quasi-steady)
const engQS = (L, throttle, mixture, e) => {
  const rpm = L.E.steadyRpm({ throttle, mixture, rho: e.rho, tas_ms: e.tas_ms });
  return { thrust_n: L.E.propThrust(rpm, e.tas_ms, e.rho), torque_nm: L.E.propTorque(rpm, e.tas_ms, e.rho), rpm };
};

/**
 * The IM's short-field takeoff at sea level (flaps 10, brakes held at full throttle, full rich, released; elevator
 * slightly tail low; rotation ROT_EARLY_KT before the liftoff KIAS to ROT_MARGIN_DEG under the tail-strike pitch; then
 * the climb speed to 50 ft). Distances from the brake release. acc_ft: rolled when the IAS first reaches the IM's liftoff
 * speed on the ground (the thrust's part of the roll, ق100); roll_ft: to the last wheel leaving the ground.
 */
export function takeoff(L, tempC, o = {}) {
  const { P } = L;
  const f = fdmAt(L, tempC - 15, FLAT);
  f.setState({ x_m: 0, z_m: 0, hdg_deg: 90, onGround: true, load: o.load || L.FWD });
  if (o.wind) f.wind.set(o.wind);
  const flaps = 10, vLo = P.v("spd.short_liftoff"), v50 = P.v("spd.short_50ft");
  const thRot = o.thRot ?? L.tailStrike_deg - ROT_MARGIN_DEG;
  const ctl = { elevator: 0, aileron: 0, rudder: o.rudder ?? 0, brake_l: 1, brake_r: 1, flaps_deg: flaps, trim: 0 };
  const pilot = createPilot({ kcas: P.kcasFromKias(v50, flaps), rwy: { thr: [0, 0], hdg_deg: 90 } });
  for (let i = 0; i < 2 * 120; i++) f.step(H, { ctl, eng: engQS(L, 1, 1, f.env()) });
  ctl.brake_l = ctl.brake_r = 0;
  const x0 = f.env().x_m;
  const hist = [];
  let acc = null, lo = null, at50 = null, rot = false, air = false, thCmd = 0, rudSum = 0, rudN = 0, rudMax = 0, offMax = 0;
  const ctlMax = { elevator: 0, aileron: 0, rudder: 0 };
  const ev = [];   // every event of the run (f.events() empties the fdm's queue, so the loop keeps them)
  const tmax = o.tmax_s ?? 60;
  for (let i = 0; i < tmax * 120 && !f.crashed; i++) {
    const s = f.sens(), e = f.env();
    const kias = P.kiasFromKcas(s.kcas, flaps);
    const out = pilot.step(H, f);
    if (o.rudder === undefined) ctl.rudder = out.rudder;
    ctl.aileron = out.aileron;
    if (o.aileron && !air) ctl.aileron = o.aileron(kias);   // into the wind on the ground (the caller's law)
    if (!air) {
      if (acc === null && kias >= vLo && s.onGround) acc = e.x_m - x0;
      if (!rot && kias >= vLo - ROT_EARLY_KT) { rot = true; thCmd = s.pitch_deg; }
      if (rot) thCmd = Math.min(thRot, thCmd + ROT_RATE_DPS * H);
      ctl.elevator = rot ? Math.max(-1, Math.min(1, ELEV_ROLL + ROT_KTH * (thCmd - s.pitch_deg) - ROT_KQ * s.w_b[1]))
        : Math.max(-1, Math.min(ELEV_ROLL, ROT_KTH * (TH_LIGHT_DEG - s.pitch_deg) - ROT_KQ * s.w_b[1]));
      if (o.rudder === undefined && kias > 20 && s.onGround) { rudSum += ctl.rudder; rudN++; rudMax = Math.max(rudMax, ctl.rudder); }
    } else ctl.elevator = out.elevator;
    if (!air) offMax = Math.max(offMax, Math.abs(e.z_m));
    for (const k in ctlMax) ctlMax[k] = Math.max(ctlMax[k], Math.abs(ctl[k]));
    f.step(H, { ctl, eng: engQS(L, 1, 1, f.env()) });
    const e2 = f.env();
    hist.push([f.t, e2.x_m - x0, P.kiasFromKcas(f.sens().kcas, flaps), f.sens().pitch_deg]);
    if (o.trace && i % 24 === 0) o.trace(f, ctl);
    // the liftoff: the fdm's event (after gear.wow_debounce_s in the air) dated when the last wheel left the ground
    for (const x of f.events()) {
      ev.push(x.kind);
      if (x.kind !== "liftoff" || air) continue;
      air = true;
      const hl = hist.find((h) => h[0] >= x.t - 1e-9) || hist[hist.length - 1];
      lo = { x: hl[1], kias: hl[2], pitch: hl[3], t: x.t };
      pilot.set({ pitch_ref_deg: f.sens().pitch_deg });
    }
    if (e2.agl_ft >= 50) { at50 = { x: e2.x_m - x0, kias: P.kiasFromKcas(f.sens().kcas, flaps), t: f.t }; break; }
    if (o.until_kias && kias >= o.until_kias) break;
  }
  return {
    acc_ft: acc === null ? null : acc / FT, roll_ft: lo ? lo.x / FT : null, lo_kias: lo ? lo.kias : null, lo_pitch_deg: lo ? lo.pitch : null,
    total_ft: at50 ? at50.x / FT : null, kias_50: at50 ? at50.kias : null, crashed: f.crashed, events: ev,
    rudder_mean: rudN ? rudSum / rudN : null, rudder_max: rudMax, off_max_m: offMax, tail_touched: ev.includes("tail_strike"), ctl_max: ctlMax, f,
  };
}

/**
 * The IM's short-field landing at sea level: 61 KIAS at 50 ft over the threshold (flaps 30, a stabilised APPROACH_DEG
 * approach at the trim's power, ق122), idle below IDLE_FT, the pilot's flare from FLARE_FT (vertical speed proportional
 * to the height over FLARE_TAU_S, pitch capped 1.5° under the tail strike); on the mains: full brakes, the flaps up at
 * the motor's rate, the nose let down then the wheel full back (the IM's maximum-brake technique). Distances from the
 * 50 ft point and from the touchdown. o.start_ft starts higher on the same path; o.flare_ft / o.tau_s change the flare;
 * o.post(ctl, t_since_touchdown_s, fdm) overrides the controls on the wheels (tests/sim/landings.test.mjs). Returns also
 * event_list (the fdm's event objects) and pitch_max_deg (the highest pitch of the run).
 */
export function landing(L, tempC, o = {}) {
  const { P } = L;
  const flaps = 30, v50 = P.v("spd.short_approach");
  const f = fdmAt(L, tempC - 15, FLAT);
  if (o.wind) f.wind.set(o.wind);
  const gam = o.approach_deg ?? APPROACH_DEG, h0 = o.start_ft ?? 50, wait = o.elevWait_s ?? LDG_NOSE_S, pull = o.elevPull_s ?? LDG_PULL_S;
  const a = trim(P, f, { kias: v50, alt_ft: h0, flaps_deg: flaps, gamma_deg: -gam, hdg_deg: 90, x_m: -((h0 - 50) * FT) / Math.tan(gam * DEG), z_m: 0, load: o.load || L.FWD }, { engine: L.E });
  if (!a.ok) return { ok: false, why: a.why };
  const pilot = createPilot({ kcas: a.kcas, rwy: { thr: [0, 0], hdg_deg: 90 }, ff: a.ctl, flare_ft: o.flare_ft ?? FLARE_FT, tau_s: o.tau_s ?? FLARE_TAU_S });
  // a stabilised approach (ق122): the trim's power (the throttle whose steady RPM is the trim's) down to IDLE_FT, then idle
  let lo = 0, hi = 1;
  const e0 = f.env();
  for (let i = 0; i < THR_BISECT; i++) { const m = 0.5 * (lo + hi); if (L.E.steadyRpm({ throttle: m, mixture: 1, rho: e0.rho, tas_ms: e0.tas_ms }) < a.eng.rpm) lo = m; else hi = m; }
  let throttle = h0 > IDLE_FT ? 0.5 * (lo + hi) : 0;
  const ctl = { ...a.ctl, flaps_deg: flaps, brake_l: 0, brake_r: 0 };
  const rate = P.v("sys.flaps_rate_dps");
  const x0 = f.env().x_m;
  let td = null, tdt = 0, stop = null, zPrev = f.env().z_m, offMax = 0;
  const ctlMax = { elevator: 0, aileron: 0, rudder: 0 };
  const ev = [], evFull = [];   // every event of the run (kinds, and the events themselves), as in takeoff()
  let pitchMax = -Infinity;
  for (let i = 0; i < (o.tmax_s ?? 90) * 120 && !f.crashed; i++) {
    const e = f.env(), s = f.sens();
    const out = pilot.step(H, f);
    ctl.aileron = out.aileron; ctl.rudder = out.rudder;
    if (o.wingLow) {
      // the wing-low (sideslip) crosswind technique: the rudder keeps the nose on the runway's heading, the bank holds
      // the centreline (XW_* gains, the method's); on the ground the aileron stays into the wind and the pilot's
      // rudder holds the centreline
      const vlat = (e.z_m - zPrev) / H, hdgErr = ((90 - s.hdg_deg + 540) % 360) - 180;
      if (!td) {
        const phiCmd = Math.max(-XW_BANK_MAX, Math.min(XW_BANK_MAX, -XW_KY * e.z_m - XW_KV * vlat));
        ctl.rudder = clamp1(a.ctl.rudder + XW_KH * hdgErr - XW_KR * s.w_b[2]);
        ctl.aileron = clamp1(a.ctl.aileron + XW_KPHI * (phiCmd - s.roll_deg) - XW_KP * s.w_b[0]);
      } else ctl.aileron = o.wingLow;
    }
    zPrev = e.z_m;
    if (e.agl_ft < 50 || td) offMax = Math.max(offMax, Math.abs(e.z_m));
    if (!td) ctl.elevator = out.elevator;
    else {
      const dt = f.t - tdt;
      ctl.brake_l = ctl.brake_r = o.brake ?? 1;
      ctl.flaps_deg = Math.max(0, ctl.flaps_deg - rate * H);
      ctl.elevator = dt < wait ? 0 : Math.min(1, (dt - wait) / pull);
      if (o.post) o.post(ctl, dt, f);   // a test's own after-touchdown actions over the IM's (tests/sim/landings.test.mjs)
    }
    for (const k in ctlMax) ctlMax[k] = Math.max(ctlMax[k], Math.abs(ctl[k]));
    if (o.trace && i % (o.every ?? 120) === 0) o.trace(f, ctl, !!td);   // every 120 steps (1 s), or o.every
    if (e.agl_ft < IDLE_FT) throttle = 0;
    f.step(H, { ctl, eng: engQS(L, throttle, 1, e) });
    for (const x of f.events()) { ev.push(x.kind); evFull.push(x); if (x.kind === "touchdown" && !td) { td = { ...x, x: f.env().x_m - x0 }; tdt = f.t; } }
    pitchMax = Math.max(pitchMax, f.sens().pitch_deg);
    // a crash freezes the aircraft: it is not a stop (review R2)
    if (td && !f.crashed && f.env().gs_kt < 0.5) { stop = f.env().x_m - x0; break; }
  }
  return {
    ok: stop !== null && !f.crashed, td_kias: td ? td.kias : null, td_sink_fps: td ? td.sink_fps : null, td_pitch_deg: td ? td.pitch_deg : null, wheel: td ? td.wheel : null,
    air_ft: td ? td.x / FT : null, roll_ft: stop !== null ? (stop - td.x) / FT : null, total_ft: stop !== null ? stop / FT : null,
    crashed: f.crashed, events: ev, tail_touched: ev.includes("tail_strike"), off_max_m: offMax, ctl_max: ctlMax,
    event_list: evFull, pitch_max_deg: pitchMax,
  };
}

// ---------------------------------------------------------------- the stages
const round = (x) => (x === 0 ? 0 : +x.toPrecision(SIG));
const roundV = (v) => (Array.isArray(v) ? v.map(round) : round(v));
/**
 * The written form of a value. eng.prop_ct keeps its shape when written (review R6): b0 and b3 to SIG digits, b1 = 0, and
 * b2 = −(b0 + b3) to SIG + 2 digits, so the written curve still has its zero at CT_JZ = 1 and reads back as the same (b, c).
 */
const roundId = (id, v) => {
  if (id !== "eng.prop_ct" || v[1] !== 0) return roundV(v);
  const b0 = round(v[0]), b3 = round(v[3]);
  return [b0, 0, +(-(b0 + b3)).toPrecision(SIG + 2), b3];
};
const STALL_FLAPS = [[0, 0], [10, 1], [30, 3]];            // [flaps, index in fdm.clmax_flaps]
export const targets = (P) => {
  const st = P.v("stall.table_fwd_cg");
  const row = (fl) => st.find((r) => r[0] === fl);
  return {
    stall: STALL_FLAPS.map(([fl]) => row(fl)[1][1]),                         // KCAS, 0° bank
    stallBank: STALL_FLAPS.map(([fl]) => [2, 3, 4].map((k) => row(fl)[k][1])), // 30°, 45°, 60°
    vbg: P.v("spd.best_glide"), ratio: (P.v("glide.nm_per_1000ft") * FT_PER_NM) / 1000,
    roc: P.v("perf.roc_sl"), vyKias: P.v("spd.vy_sl"),
    to: P.v("perf.short_to_sl"), ldg: P.v("perf.short_ldg_sl"),
    horn: P.v("stall.warning_margin"),
  };
};
const TEMPS = [0, 10, 20, 30, 40];

/**
 * The pitch (deg) at which the aircraft flies level at kcas with its main wheels just off the ground (the tyres on the
 * fully extended struts WHEEL_CLEAR_M up; sea level ISA, so ground effect is in), the flaps at flaps_deg, the engine output
 * (thrust along the body axis), the elevator holding zero pitch acceleration. A Newton on (pitch, elevator) through
 * fdm.deriv: sim/trim.js refuses heights within the airframe's reach. Returns { ok, pitch, elevator, stalled }.
 */
export function levelOnWheels(L, load, flaps, kcas, eng) {
  const { P, AF } = L;
  const f = createFdm(P, { af: AF, ground: FLAT });
  const mp = massProps(AF, P, load);
  const main = AF.contacts.find((c) => c.id === "main_l");
  // the tyre's bottom on the extended strut (S: x forward, z down; the strut slides along body z)
  const rx = main.pos_s[0] - mp.cg_s[0], rz = main.pos_s[2] + main.radius + P.v("gear.strut_ext_m")[main.strut] - mp.cg_s[2];
  const V = kcas * KT;   // sea level ISA: CAS = TAS
  const F = (th, el) => {
    const t = th * DEG;
    f.setState({ x_m: 0, z_m: 0, msl_m: WHEEL_CLEAR_M - rx * Math.sin(t) + rz * Math.cos(t), hdg_deg: 90, pitch_deg: th, roll_deg: 0, v_b: [V * Math.cos(t), 0, V * Math.sin(t)], w_b: [0, 0, 0], load, onGround: false });
    const d = f.deriv({ ctl: { elevator: el, aileron: 0, rudder: 0, flaps_deg: flaps, trim: 0, brake_l: 0, brake_r: 0 }, eng }, { meanWind: true });
    return { r: [(-d.f_b[0] * Math.sin(t) + d.f_b[2] * Math.cos(t)) / G0 + 1, d.dw_b[1]], d };
  };
  let x = [8, 0];
  for (let it = 0; it < LEVEL_IT; it++) {
    const a = F(x[0], x[1]);
    if (Math.hypot(...a.r) < LEVEL_TOL) {
      const st = a.d.aero.stalled;
      return { ok: Math.abs(x[1]) <= 1, pitch: x[0], elevator: x[1], stalled: st.l || st.r };
    }
    const e1 = 1e-3, e2 = 1e-4, b = F(x[0] + e1, x[1]).r, c = F(x[0], x[1] + e2).r;
    const J = [[(b[0] - a.r[0]) / e1, (c[0] - a.r[0]) / e2], [(b[1] - a.r[1]) / e1, (c[1] - a.r[1]) / e2]];
    const det = J[0][0] * J[1][1] - J[0][1] * J[1][0];
    const dx = [-(a.r[0] * J[1][1] - J[0][1] * a.r[1]) / det, -(J[0][0] * a.r[1] - a.r[0] * J[1][0]) / det];
    const cap = Math.max(Math.abs(dx[0]) / 3, Math.abs(dx[1]) / 0.3, 1);   // at most 3° of pitch, 0.3 of elevator a step
    x = [x[0] + dx[0] / cap, x[1] + dx[1] / cap];
    if (!x.every(Number.isFinite)) break;
  }
  return { ok: false };
}
/** The level pitch on the wheels at the IM's short-field liftoff (51 KIAS, flaps 10, 2550 lb forward CG, full throttle). */
export function liftoffPitch(L) {
  const { P } = L, flaps = 10, kcas = P.kcasFromKias(P.v("spd.short_liftoff"), flaps);
  const f = fdmAt(L, 0, FLAT);
  f.setState({ x_m: 0, z_m: 0, hdg_deg: 90, onGround: true, load: L.FWD });
  const e = { ...f.env(), tas_ms: kcas * KT };
  return levelOnWheels(L, L.FWD, flaps, kcas, engQS(L, 1, 1, e));
}
const INC = "fdm.wing_incidence_add_deg";
/**
 * Stage 0 (ق119): the incidence the flight model adds to the drawn wing (root and tip alike, so the drawn twist stays).
 * With the drawn rows alone (estimates with no source) the aircraft could neither lift off at the IM's short-field
 * liftoff speed nor fly near the stall in ground effect below the tail-strike pitch. The addition at which the IM's
 * liftoff (liftoffPitch) is flown at the takeoff's rotation attitude (ROT_MARGIN_DEG under the tail strike). The pitch
 * falls as the incidence grows: one bisection.
 */
export function stage0(json, cur, log) {
  const L0 = lab(json, cur), target = L0.tailStrike_deg - ROT_MARGIN_DEG;
  // no level flight below the stall at that speed (or none inside the elevator's travel): the incidence is too small
  const err = (add, must) => {
    const r = liftoffPitch(lab(json, { ...cur, [INC]: add }));
    if (r.ok && !r.stalled) return r.pitch - target;
    if (must) throw new Error(`stage 0: no level liftoff with ${add}° added: ${JSON.stringify(r)}`);
    return Infinity;
  };
  let lo = INC_LO, hi = INC_HI;
  if (!(err(lo) > 0 && err(hi) < 0)) throw new Error(`stage 0: the liftoff pitch does not cross ${target}° inside [${lo}, ${hi}]`);
  for (let i = 0; i < INC_BISECT; i++) { const m = 0.5 * (lo + hi); if (err(m) > 0) lo = m; else hi = m; }
  const add = 0.5 * (lo + hi);
  err(add, true);
  log(`  stage 0: wing incidence +${add.toFixed(4)}° over the drawn rows`);
  return { [INC]: add };
}

export function stage1(json, cur, log) {
  let c = cur["fdm.clmax_flaps"].slice();
  for (let it = 0; it < 8; it++) {
    const L = lab(json, { ...cur, "fdm.clmax_flaps": c }), T = targets(L.P);
    const vs = STALL_FLAPS.map(([fl]) => stallKcas(L, fl));
    const err = vs.map((v, i) => v - T.stall[i]);
    log(`  stage 1 it ${it}: clmax ${c.map((x) => x.toFixed(4))} stall ${vs.map((v) => v.toFixed(3))}`);
    const n = c.slice();
    STALL_FLAPS.forEach(([, k], i) => { n[k] *= (vs[i] / T.stall[i]) ** 2; });
    n[2] = 0.5 * (n[1] + n[3]);
    // met, and the next step would not move a written digit (review R6: the same digits from any start)
    if (Math.max(...err.map(Math.abs)) < TOL_STALL_KT && n.every((v, i) => Math.abs(v - c[i]) <= SETTLE * unitSig(c[i]))) return { "fdm.clmax_flaps": c };
    c = n;
  }
  throw new Error(`stage 1 did not settle: fdm.clmax_flaps ${c}`);
}

/**
 * Newton on F(x) = 0 with a forward-difference Jacobian and step halving; x0 and steps are arrays. A step is taken only
 * when it lowers the error (scaled by tol), and the result must meet tol, or it throws (review R2): a value that did not
 * converge is never written. With settle, meeting tol is not enough (review R6: tol alone leaves a valley in which each
 * start stops somewhere else): it goes on until the next Newton step moves no unknown by more than SETTLE of a unit of
 * its last written digit, so every start that converges writes the same digits.
 */
export function solveN(F, x0, steps, log, tag, tol, maxIt = 8, settle = false) {
  let x = x0.slice(), Fx = F(x), settled = !settle;
  const ok = (v) => v.every((u, i) => Math.abs(u) < tol[i]);
  if (!Fx.every(Number.isFinite)) throw new Error(`${tag}: the start ${x.map((v) => v.toPrecision(6))} gives F ${Fx}`);
  for (let it = 0; it < maxIt; it++) {
    log(`  ${tag} it ${it}: x ${x.map((v) => v.toPrecision(6))} F ${Fx.map((v) => v.toPrecision(4))}`);
    if (ok(Fx) && !settle) break;
    const n = x.length, J = [];
    for (let k = 0; k < n; k++) { const y = x.slice(); y[k] += steps[k]; const Fy = F(y); J.push(Fy.map((v, i) => (v - Fx[i]) / steps[k])); }
    // J[k][i] = dF_i/dx_k → solve Σ_k J[k][i] dx_k = −F_i
    const A = Array.from({ length: n }, (_, i) => [...J.map((col) => col[i]), -Fx[i]]);
    for (let p = 0; p < n; p++) {
      let m = p; for (let r = p + 1; r < n; r++) if (Math.abs(A[r][p]) > Math.abs(A[m][p])) m = r;
      [A[p], A[m]] = [A[m], A[p]];
      for (let r = 0; r < n; r++) if (r !== p) { const k = A[r][p] / A[p][p]; for (let c2 = p; c2 <= n; c2++) A[r][c2] -= k * A[p][c2]; }
    }
    const dx = A.map((row, i) => row[n] / row[i]);
    if (settle && ok(Fx) && dx.every((d, i) => Math.abs(d) <= SETTLE * unitSig(x[i]))) { settled = true; break; }
    let lam = 1, better = false;
    const norm = (v) => Math.hypot(...v.map((u, i) => u / tol[i]));
    for (let h = 0; h < 6 && !better; h++) {
      const xn = x.map((v, i) => v + lam * dx[i]);
      let Fn = null;
      try { Fn = dx.every(Number.isFinite) ? F(xn) : null; } catch { Fn = null; }   // a trial the model refuses is not better
      if (Fn && Fn.every(Number.isFinite) && norm(Fn) < norm(Fx)) { x = xn; Fx = Fn; better = true; } else lam /= 2;
    }
    if (!better) break;
  }
  if (!ok(Fx) || !settled) throw new Error(`${tag} did not ${ok(Fx) ? "settle" : "converge"}: x ${x.map((v) => v.toPrecision(6))} F ${Fx.map((v) => v.toPrecision(4))} (tolerance ${tol})`);
  return { x, F: Fx };
}

/** Ct = (Jz − J)(a + b J + c J²): the cubic through the fixed zero-thrust point Jz. */
export const ctFrom = (Jz, a, b, c) => [Jz * a, Jz * b - a, Jz * c - b, -c];
/**
 * The monotone cubic (review R4): Ct = (Jz − J)(b (Jz + J) + c J²), i.e. a = Jz·b, so dCt/dJ = 0 at J = 0 and the static
 * thrust is the curve's largest; ctMonotone() checks that it does not rise anywhere on [0, Jz].
 */
export const ctFromFlat = (Jz, b, c) => ctFrom(Jz, Jz * b, b, c);
/** The (b, c) of the monotone shape nearest a Ct polynomial on J 0.3..0.85 (linear least squares). */
function ctFitFlat(Jz, k) {
  const ct = (J) => k.reduce((s, v, i) => s + v * J ** i, 0);
  let s11 = 0, s12 = 0, s22 = 0, r1 = 0, r2 = 0;
  for (let i = 0; i <= 20; i++) {
    const J = 0.3 + (0.55 * i) / 20, u = (Jz - J) * (Jz + J), w = (Jz - J) * J * J, y = ct(J);
    s11 += u * u; s12 += u * w; s22 += w * w; r1 += u * y; r2 += w * y;
  }
  const det = s11 * s22 - s12 * s12;
  return [(r1 * s22 - r2 * s12) / det, (s11 * r2 - s12 * r1) / det];
}
export function ctRise(k, Jz) {
  const [k0, k1, k2, k3 = 0] = k, ct = (J) => k0 + k1 * J + k2 * J * J + k3 * J ** 3;
  let peak = 0;
  for (let i = 1; i <= CT_SCAN; i++) peak = Math.max(peak, ct((Jz * i) / CT_SCAN) / k0 - 1);
  return peak;   // the most Ct rises above its static value on [0, Jz] (0 for a curve that never rises)
}
/** The stage-3 errors: the Vy climb at sea level (fpm) and the cruise rows' mean (kt). */
export function stage3Errors(L) {
  const T = targets(L.P), cr = cruiseErrors(L);
  return [climb(L, T.vyKias, 0).vs_fpm - T.roc, cr.reduce((s, x) => s + x, 0) / cr.length];
}
/** The takeoff acceleration: rolled to the IM's liftoff KIAS, relative to the IM's ground roll, per temperature. */
export function takeoffAccErrors(L) {
  const T = targets(L.P);
  return TEMPS.map((t, i) => {
    const r = takeoff(L, t, { until_kias: L.P.v("spd.short_liftoff") + 0.5 });
    if (r.crashed || r.acc_ft === null) throw new Error(`takeoff at ${t} °C: ${r.crashed ? r.crashed.cause : "never reached the liftoff IAS"}`);
    return r.acc_ft / T.to[i][1] - 1;
  });
}
/**
 * Stages 2 and 3 together, one Newton on four unknowns: the body drag and e (the glide), and Ct as the monotone cubic
 * through its zero-thrust point (two free coefficients: the Vy climb and the cruise rows). Solved together because the
 * windmilling branch (ق99) ties the glide to Ct's slope at its zero; the zero itself stays where it was, as the
 * performance targets cannot also set it without trading the cruise thrust against the body drag through the glide (ق100).
 * The takeoff acceleration no longer shapes Ct (review R4): below J 0.3 it was the only target, and it mixes the thrust
 * with unverified ground terms (gear.mu_roll, fdm.flap_dcd), so the free curve grew a hump; it is measured, not fitted.
 */
export function stage23(json, cur, log) {
  const T = targets(lab(json, cur).P), Jz = CT_JZ;
  const F = ([cd0, e, b, c]) => {
    const L = lab(json, { ...cur, "fdm.cd0_body": cd0, "fdm.e_oswald": e, "eng.prop_ct": ctFromFlat(Jz, b, c) });
    const g = glide(L);
    return [g.kias - T.vbg, g.ratio - T.ratio, ...stage3Errors(L)];
  };
  // the start: the file's curve when it already has this shape (b1 = 0); else the curve of this shape closest to the
  // file's over the flying range (least squares on J 0.3..0.85, where the climb and cruise targets sit)
  const k = cur["eng.prop_ct"];
  const start = k[1] === 0 ? [k[0] / (Jz * Jz), -k[3]] : ctFitFlat(Jz, k);
  const r = solveN(F, [cur["fdm.cd0_body"], cur["fdm.e_oswald"], ...start], [2e-4, 5e-3, 0.002, 0.002],
    log, `stages 2+3 (Jz ${Jz.toFixed(4)})`, TOL_23, 12, true);
  const ct = ctFromFlat(Jz, r.x[2], r.x[3]), rise = ctRise(ct, Jz);
  if (rise > 0) throw new Error(`stages 2+3: the fitted Ct ${ct} rises ${(100 * rise).toFixed(2)} % above its static value`);
  return { "fdm.cd0_body": r.x[0], "fdm.e_oswald": r.x[1], "eng.prop_ct": ct };
}

/** The landing roll against the IM's, per temperature; a landing that crashes or never stops throws (review R2). */
export function landingErrors(L) {
  const T = targets(L.P);
  return TEMPS.map((t, i) => {
    const r = landing(L, t);
    if (!r.ok) throw new Error(`landing at ${t} °C: ${r.crashed ? `crash (${r.crashed.cause})` : r.why || "no stop"}`);
    return r.roll_ft / T.ldg[i][1] - 1;
  });
}
/** The nose wheel's largest angle (deg) taxiing with full right rudder and the right brake (1000 N of thrust, 20 s). */
export function diffBrakeDeg(L) {
  const f = fdmAt(L, 0, FLAT);
  f.setState({ x_m: 0, z_m: 0, hdg_deg: 90, onGround: true, load: L.FWD });
  const eng = { thrust_n: 1000, torque_nm: 0, rpm: 1200 };
  let ext = 0;
  for (let i = 0; i < 120; i++) f.step(H, { ctl: { brake_l: 0, brake_r: 0 }, eng });
  for (let i = 0; i < 20 * 120; i++) { f.step(H, { ctl: { rudder: 1, brake_l: 0, brake_r: 1 }, eng }); ext = Math.max(ext, f.detail().gear.nose_deg); }
  return ext;
}
/** A value rounded up to SIG significant digits, and one unit of its last digit (a lower bound stays met when written). */
const ceilSig = (x) => { const u = unitSig(x); return +(Math.ceil(x / u - 1e-9) * u).toPrecision(SIG); };
const unitSig = (x) => (x === 0 ? 0 : 10 ** (Math.floor(Math.log10(Math.abs(x))) - SIG + 1));
/**
 * gear.mu_brake: the smallest value at which the short-field landings with the IM's technique stop without a crash and
 * without touching the tail at the forward, middle and aft CG (0..40 °C; review R1: below about 0.43 the full-back yoke
 * rotates the middle- and aft-CG landings onto the tail, a structural crash), the forward-CG rolls (2550 lb) are on mean
 * not longer than the IM's and the differential-brake turn reaches gear.steer_brake_max_deg (plan row 20, ق101). Each of these only gets truer as the friction grows, so it is one bisection inside [MU_LO, MU_HI]
 * (review R2: the roll is one-dimensional, and a crashed landing is never read as a roll), rounded up so the written
 * value still meets it. --check keeps the file's value when it meets the test and one unit of its last digit below does not.
 */
export function stage4(json, cur, log) {
  const need = lab(json, cur).P.v("gear.steer_brake_max_deg") - 0.5, T = targets(lab(json, cur).P);
  const fail = (r) => (r.crashed ? `crash (${r.crashed.cause})` : !r.ok ? "no stop" : r.tail_touched ? "tail strike" : null);
  const why = (mu) => {
    const L = lab(json, { ...cur, "gear.mu_brake": mu });
    // the aft and middle CG first: below the bound they are the ones that fail (review R1)
    for (const [name, load] of [["aft", L.AFT], ["middle", L.MID]]) {
      for (const t of TEMPS) { const r = fail(landing(L, t, { load })); if (r) return `${name}-CG landing at ${t} °C: ${r}`; }
    }
    const runs = TEMPS.map((t) => landing(L, t));
    const bad = runs.findIndex((r) => fail(r));
    if (bad >= 0) return `${TEMPS[bad]} °C landing: ${fail(runs[bad])}`;
    const err = runs.reduce((s, r, i) => s + r.roll_ft / T.ldg[i][1] - 1, 0) / runs.length;
    if (err > 0) return `the roll ${(100 * err).toFixed(2)} % longer than the IM's`;
    const deg = diffBrakeDeg(L);
    if (deg < need) return `the differential-brake turn ${deg.toFixed(2)}°`;
    return null;
  };
  const good = (mu) => why(mu) === null;
  const file = cur["gear.mu_brake"];
  if (good(file) && !good(file - unitSig(file))) return { "gear.mu_brake": file };
  if (!good(MU_HI)) throw new Error(`stage 4: no gear.mu_brake up to ${MU_HI} works: ${why(MU_HI)}`);
  let lo = MU_LO, hi = MU_HI;
  for (let i = 0; i < MU_BISECT; i++) { const m = 0.5 * (lo + hi); if (good(m)) hi = m; else lo = m; }
  // the smallest value with SIG digits that passes (the bisection's end may sit just past a digit boundary)
  let mu = ceilSig(hi);
  if (good(+(mu - unitSig(mu)).toPrecision(SIG))) mu = +(mu - unitSig(mu)).toPrecision(SIG);
  log(`  stage 4: gear.mu_brake ${mu}; just below it: ${why(+(mu - unitSig(mu)).toPrecision(SIG))}`);
  return { "gear.mu_brake": mu };
}

export function stage5(json, cur, log) {
  const L0 = lab(json, cur), [lo, hi] = targets(L0.P).horn, mid = 0.5 * (lo + hi);
  const vs = STALL_FLAPS.map(([fl]) => stallKcas(L0, fl));
  const F = ([a]) => { const L = lab(json, { ...cur, "fdm.horn_alpha_deg": a }); const m = STALL_FLAPS.map(([fl], i) => hornMargin(L, fl, vs[i])); return [0.5 * (Math.min(...m) + Math.max(...m)) - mid]; };
  const r = solveN(F, [cur["fdm.horn_alpha_deg"]], [0.1], log, "stage 5", [TOL_HORN_KT], 8, true);
  return { "fdm.horn_alpha_deg": r.x[0] };
}

/**
 * The elevator (degrees up, + nose up) a hands-off flight needs at the corners of the normal envelope (row 16, widened
 * to the flap limits, ق102): nose down at Vne (aft CG, idle) and at each flap's limit speed (aft CG, idle and the
 * trim tests' powered −400 fpm descent; at flaps 30 also full throttle, the strongest slipstream); nose up at 1.2 Vs
 * (forward CG) flaps 0 and 30, idle and at full throttle. The flaps-30 −400 fpm descent is flown at F30_DESCENT_ALT_FT:
 * with the calibrated incidence (ق119) it needs 2496 RPM at 3000 ft where full throttle gives 2489 (full throttle there
 * descends 510 fpm), a margin of 0.3 %, not a rule; at 2000 ft it trims at 2456 RPM (review F4).
 */
export function trimExtremes(L) {
  const { P } = L;
  const el = P.v("surf.elevator_deg"), st = targets(P).stall;
  const up = (r) => (r.ctl.elevator >= 0 ? r.ctl.elevator * el[0] : r.ctl.elevator * el[1]);
  const go = (t) => { const r = trim(P, L.f, { alt_ft: STALL_ALT_FT, handsOff: false, ...t }, { engine: L.E }); return { ...t, ok: r.ok, why: r.why, deg: r.ok ? up(r) : NaN }; };
  const FULL = { throttle: 1, mixture: 1 };
  const down = [
    go({ kias: P.v("spd.vne"), load: L.AFT, power: IDLE }),
    go({ kias: P.v("spd.vfe_10"), flaps_deg: 10, load: L.AFT, power: IDLE }),
    go({ kias: P.v("spd.vfe_10"), flaps_deg: 10, load: L.AFT, vs_fpm: -400 }),
    go({ kias: P.v("spd.vfe_full"), flaps_deg: 30, load: L.AFT, power: IDLE }),
    // (the −400 fpm descent 1000 ft lower: at STALL_ALT_FT it is just past full throttle, see above)
    go({ kias: P.v("spd.vfe_full"), flaps_deg: 30, load: L.AFT, vs_fpm: -400, alt_ft: F30_DESCENT_ALT_FT }),
    go({ kias: P.v("spd.vfe_full"), flaps_deg: 30, load: L.AFT, power: FULL }),
  ];
  const upC = [
    go({ kcas: 1.2 * st[2], flaps_deg: 30, load: L.FWD, power: IDLE }),
    go({ kcas: 1.2 * st[2], flaps_deg: 30, load: L.FWD, power: FULL }),
    go({ kcas: 1.2 * st[0], load: L.FWD, power: IDLE }),
    go({ kcas: 1.2 * st[0], load: L.FWD, power: FULL }),
  ];
  const all = [...down, ...upC];
  return { noseUp_deg: Math.max(...upC.map((c) => c.deg)), noseDown_deg: Math.max(...down.map((c) => -c.deg)), ok: all.every((c) => c.ok), cases: all };
}
export function stage6(json, cur, log) {
  const t = trimExtremes(lab(json, cur));
  log(`  stage 6: hands-off needs ${t.noseDown_deg.toFixed(2)}° nose-down and ${t.noseUp_deg.toFixed(2)}° nose-up (${t.ok ? "every case trimmed" : "a case failed"})`);
  if (!t.ok) throw new Error(`stage 6: a hands-off trim failed: ${JSON.stringify(t.cases.filter((c) => !c.ok))}`);
  // a direct measure (the trims hold the elevator, not the tab), so no window around the file's value: the same
  // earlier values give the same digits from any start (review R6)
  return { "fdm.trim_elev_deg": [t.noseDown_deg / TRIM_USE, t.noseUp_deg / TRIM_USE] };
}

export const FREE = ["fdm.wing_incidence_add_deg", "fdm.clmax_flaps", "fdm.cd0_body", "fdm.e_oswald", "eng.prop_ct", "gear.mu_brake", "fdm.horn_alpha_deg", "fdm.trim_elev_deg"];
const ROUNDS = FREE.slice(0, 5);   // the values the rounds of stages 0–3 settle

/** Run every stage from the file's values; returns the rounded values and the log. */
export function calibrate(json, log = () => {}) {
  const cur = Object.fromEntries(FREE.map((id) => [id, json.values.find((r) => r.id === id).value]));
  for (let round_ = 0; round_ < 6; round_++) {
    log(`round ${round_}`);
    const before = JSON.stringify(ROUNDS.map((id) => roundId(id, cur[id]))), inc0 = cur[INC];
    Object.assign(cur, stage0(json, cur, log));
    Object.assign(cur, stage1(json, cur, log));
    Object.assign(cur, stage23(json, cur, log));
    const after = JSON.stringify(ROUNDS.map((id) => roundId(id, cur[id])));
    // settled: no written digit moved, and the incidence moved less than SETTLE of its last digit in this round
    if (before === after && Math.abs(cur[INC] - inc0) <= SETTLE * unitSig(inc0)) break;
  }
  // the later stages see the values as they will be written (rounded), so --check reproduces them
  const rounded = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, roundId(k, v)]));
  Object.assign(cur, rounded(cur));
  Object.assign(cur, rounded(stage4(json, cur, log)));
  Object.assign(cur, rounded(stage5(json, cur, log)));
  Object.assign(cur, rounded(stage6(json, cur, log)));
  return Object.fromEntries(FREE.map((id) => [id, roundId(id, cur[id])]));
}

/** The metrics a report prints (the main targets). */
export function metrics(L) {
  const T = targets(L.P);
  const g = glide(L), cr = cruiseErrors(L), vm = vmax(L);
  const to = TEMPS.map((t) => takeoff(L, t)), ld = TEMPS.map((t) => landing(L, t));
  return {
    stall: STALL_FLAPS.map(([fl]) => +stallKcas(L, fl).toFixed(2)), stall_target: T.stall,
    horn: STALL_FLAPS.map(([fl]) => +hornMargin(L, fl).toFixed(2)),
    vy_fpm: +climb(L, T.vyKias, 0).vs_fpm.toFixed(1),
    glide: { kias: +g.kias.toFixed(2), nm: +g.nm_per_1000ft.toFixed(3), ratio: +g.ratio.toFixed(3) },
    cruise: { mean: +(cr.reduce((s, x) => s + x, 0) / cr.length).toFixed(2), min: +Math.min(...cr).toFixed(2), max: +Math.max(...cr).toFixed(2) },
    vmax: { ktas: +vm.ktas.toFixed(2), rpm: Math.round(vm.rpm), limit: vm.limit },
    takeoff: to.map((r, i) => ({ T: TEMPS[i], acc: Math.round(r.acc_ft), roll: Math.round(r.roll_ft), lo_kias: +r.lo_kias.toFixed(1), total: Math.round(r.total_ft), im: T.to[i].slice(1) })),
    landing: ld.map((r, i) => ({ T: TEMPS[i], roll: Math.round(r.roll_ft), total: Math.round(r.total_ft), td_kias: +(r.td_kias ?? NaN).toFixed(1), im: T.ldg[i].slice(1) })),
    trim: trimExtremes(L),
  };
}

/** Write values into their existing rows (the value field only; one row per line). */
export function writeValues(text, values) {
  const lines = text.split("\n");
  for (const [id, v] of Object.entries(values)) {
    const i = lines.findIndex((l) => l.includes(`"id": "${id}"`));
    if (i < 0) throw new Error(`no row ${id}`);
    const re = /("value": )(\[[^\]]*\]|[-0-9.eE+]+)/;
    if (!re.test(lines[i])) throw new Error(`row ${id}: no value field`);
    lines[i] = lines[i].replace(re, `$1${Array.isArray(v) ? `[${v.join(", ")}]` : v}`);
  }
  const out = lines.join("\n");
  JSON.parse(out);
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const json = readJson();
  const quiet = args.includes("--check");
  const log = quiet ? () => {} : (s) => console.log(s);
  const t0 = performance.now();
  if (args.includes("--metrics")) { console.log(JSON.stringify(metrics(lab(json)), null, 1)); process.exit(0); }
  const vals = calibrate(json, log);
  const now = Object.fromEntries(FREE.map((id) => [id, json.values.find((r) => r.id === id).value]));
  const diff = FREE.filter((id) => JSON.stringify(now[id]) !== JSON.stringify(vals[id]));
  // beyond the rounding: more than one unit of the last written digit
  const unit = unitSig;
  const beyond = diff.filter((id) => {
    const a = [].concat(now[id]), b = [].concat(vals[id]);
    return a.length !== b.length || a.some((x, i) => Math.abs(x - b[i]) > 1.01 * Math.max(unit(x), unit(b[i])));
  });
  for (const id of FREE) console.log(`${id.padEnd(22)} ${JSON.stringify(now[id])} -> ${JSON.stringify(vals[id])}${beyond.includes(id) ? "  (changed)" : ""}`);
  console.log(`${((performance.now() - t0) / 1000).toFixed(1)} s`);
  if (args.includes("--write")) {
    const txt = fs.readFileSync(VALUES, "utf8");
    fs.writeFileSync(VALUES, writeValues(txt, Object.fromEntries(diff.map((id) => [id, vals[id]]))));
    console.log(`wrote ${diff.length} rows`);
  } else if (args.includes("--check") && beyond.length) {
    console.error(`fdm_calibrate --check: ${beyond.join(", ")} would change beyond the rounding`);
    process.exit(1);
  }
}
