// The pitot-static system and what the instruments show from it: the air data computer (ADC: the PFD's airspeed, altitude,
// vertical speed, true airspeed and outside air temperature), the standby airspeed indicator and altimeter on the same pitot
// head and static ports (IM 7-11), the alternate static source, blocked pitot / static failures, the slip ball, the turn
// rate and the AoA indication (docs/flight-contract.md «sim/airdata.js», ق88). Pure (Node + browser): no DOM, no three.js,
// no JSON import, no time, no randomness; it imports only sim/atmosphere.js.
//
// createAirdata(P) → ad
//   ad.step(h, sens, out) → AirData   once per fdm step. sens = fdm.sens() (the contract's object: true air, airspeed,
//                                     attitude, rates, specific force); out = sys.out (alt_static, fail, flaps_deg)
//   ad.get() → the last AirData (null before the first step)
//   ad.serialize() / ad.restore(o) / ad.reset()
//   AirData = { adc: { ias_kt, kcas, tas_kt, palt_ft, vs_fpm, oat_c }, sb: { ias_kt, palt_ft }, slip, turn_dps, aoa }
// indicatedAirspeed(P, kcas, { flapsDeg, altStatic, pitotBlocked }) → KIAS (moved here from site/v2/flight/modes.js, which
//   re-exports it): the published calibration of the static source in use, 0 with the pitot blocked.
//
// The model (every number a row; ق88):
// - Pressures. The pitot head senses p + qc (sens.p_pa, sens.qc_pa), the static ports p. Failures, from out.fail:
//   pitot_blocked        the ram inlet blocked, the drain hole open: the pitot line bleeds down to the outside static
//                        pressure and the airspeed reads 0 (as the explore view always did; FAA PHAK ch. 8)
//   pitot_drain_blocked  the ram inlet and the drain hole blocked: the pressure in the pitot line is trapped at the moment
//                        of the failure, so the airspeed follows the static pressure: it rises in a climb and falls in a
//                        descent like an altimeter (PHAK ch. 8). The trap is the pressure the line held: p + qc from a
//                        healthy line, but the static p when pitot_blocked had already bled it at the last step (the ram
//                        blocked first, the drain later: the airspeed stays 0 in level flight, review B3)
//   static_blocked       the static ports blocked: the static pressure is trapped at the moment of the failure; the
//                        altimeter freezes, the vertical speed goes to 0, the airspeed reads low in a climb, high in a
//                        descent
//   (systems.js offers pitot_blocked today; the other two are read here so the failures step can add them to its list.)
// - The alternate static source (out.alt_static, the ALT STATIC AIR valve ON) takes the static pressure from the cabin,
//   which bypasses blocked static ports. The airspeed then goes through the published alternate-source calibration
//   (asi.alt_static_flaps*: that table already holds the cabin's effect); the altimeter sees the cabin pressure, lower than
//   the outside by airdata.alt_static_cp × the dynamic pressure ½ρV² (within asi.alt_static_alt_max_ft, IM 3-29).
// - The ADC: KCAS = the CAS of the sensed impact pressure (pitot line − the airspeed's static), IAS = its calibration for the
//   static source in use (indicatedAirspeed), both through a first-order lag airdata.ias_tau_s (with the alternate source
//   the table's cabin effect is in the IAS only, so the KCAS and the TAS stay those of the outside static);
//   TAS from that KCAS with the sensed static pressure and the OAT; the pressure altitude of the sensed static pressure,
//   lagged airdata.alt_tau_s; the vertical speed = the rate of the unlagged pressure altitude through a first-order lag
//   airdata.vs_tau_s; OAT = the static air temperature (the ADC removes the probe's ram rise). The standby instruments read
//   the same pitot and static pressures with the same lags (sb).
// - Slip: the ball hangs along the apparent gravity: offset (trapezoid widths, + right) = −airdata.ball_k × the lateral
//   specific force / g0 (a right wing low at rest → right; a skid to the right → left). Not limited here (the PFD draws
//   ±1.5).
// - Turn rate (°/s): the heading rate from the body rates and the attitude, (q sin φ + r cos φ) / cos θ.
// - AoA indication 0..1: the angle of attack between airdata.aoa_deg[0] (0) and [1] (1), clamped; 0 (dark) while the true
//   calibrated airspeed (sens.kcas: the flow at the vane, not the pitot's reading) is below airdata.aoa_min_kt.

import { FT, KT, FPM, DEG, G0, GAMMA, R_AIR, C_K, paltOf, casFromQc, tasFromCas } from "./atmosphere.js";

const VERSION = 1;
const RAD = 180 / Math.PI;
const COS_MIN = 1e-3;   // numerical-method constant: near θ = ±90° the heading rate is undefined (0 is reported)

const num = (x, d) => (x !== null && x !== "" && Number.isFinite(Number(x)) ? Number(x) : d);
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const lagK = (h, tau) => (tau > 0 ? 1 - Math.exp(-h / tau) : 1);

// The airspeed the instruments show (the PFD from the air data computer and the standby ASI share the pitot head and the
// static ports, IM 7-11), from the calibrated airspeed: through the published calibration P.kiasFromKcas of the static source
// in use (asi.alt_static_* while the ALT STATIC AIR valve is ON), never below 0 (the tables' constant offset does not hold at a
// stop). A blocked pitot (sys.fail("pitot_blocked"): the ram inlet blocked, the drain hole open) reads 0, as the FAA Pilot's
// Handbook of Aeronautical Knowledge (ch. 8) describes. Without P the calibrated airspeed is shown as it is.
export function indicatedAirspeed(P, kcas, { flapsDeg = 0, altStatic = false, pitotBlocked = false } = {}) {
  if (pitotBlocked) return 0;
  const k = Math.max(0, Number(kcas) || 0);
  if (!P || typeof P.kiasFromKcas !== "function") return k;
  let i = k;
  try { i = P.kiasFromKcas(k, Number(flapsDeg) || 0, !!altStatic); } catch {}
  return Number.isFinite(i) ? Math.max(0, i) : k;
}

export function createAirdata(P) {
  if (!P || typeof P.v !== "function") throw new Error("airdata: createAirdata(P) needs the params");
  const R = {
    tIas: P.v("airdata.ias_tau_s"), tAlt: P.v("airdata.alt_tau_s"), tVs: P.v("airdata.vs_tau_s"),
    ballK: P.v("airdata.ball_k"), aoa: P.v("airdata.aoa_deg"), aoaMin: P.v("airdata.aoa_min_kt"), cp: P.v("airdata.alt_static_cp"),
  };
  const fresh = () => ({
    init: false,
    t: 0,
    ias: 0,           // kt, lagged
    kcas: 0,          // kt, lagged: the CAS of the sensed impact pressure
    palt: 0,          // ft, lagged
    vs: 0,            // ft/min, lagged
    praw: 0,          // ft, the unlagged pressure altitude of the last step (for the rate)
    pt_trap: null,    // Pa: the pressure trapped in the pitot line (pitot_drain_blocked), or null
    bled: false,      // the pitot line was bled down to the static pressure at the last step (pitot_blocked, nothing trapped)
    ps_trap: null,    // Pa: the pressure trapped behind the static ports (static_blocked), or null
  });
  let S = fresh();
  let last = null;

  function step(h, sens, out) {
    const dt = Math.max(0, num(h, 0));
    const s = sens || {}, o = out || {};
    const f = o.fail || {};
    const p = num(s.p_pa, NaN), qc = Math.max(0, num(s.qc_pa, 0));
    if (!(p > 0)) throw new Error("airdata: sens.p_pa is missing");
    const altStatic = !!o.alt_static;
    const flaps = num(o.flaps_deg, num(s.flaps_deg, 0));

    // the trapped pressures: caught when the failure starts (the pressure the line held), released when it ends
    S.pt_trap = f.pitot_drain_blocked ? (S.pt_trap === null ? (S.bled ? p : p + qc) : S.pt_trap) : null;
    S.bled = !!f.pitot_blocked && S.pt_trap === null;
    S.ps_trap = f.static_blocked ? (S.ps_trap === null ? p : S.ps_trap) : null;

    // the static pressure behind the ports, and the one the instruments get from the source in use
    const psPorts = S.ps_trap === null ? p : S.ps_trap;
    const rho = num(s.rho, 0), tas = num(s.tas_ms, 0);
    const q = 0.5 * rho * tas * tas;
    const psAlt = altStatic ? p - R.cp * q : psPorts;          // the altimeter's static
    const psIas = altStatic ? p : psPorts;                     // the airspeed's static (the alternate table holds the cabin)
    // the pitot line: trapped, or bled down to the outside static through the open drain (pitot_blocked), or p + qc
    const pt = S.pt_trap !== null ? S.pt_trap : f.pitot_blocked ? p : p + qc;
    const kcasM = casFromQc(pt - psIas) / KT;
    const iasRaw = indicatedAirspeed(P, kcasM, { flapsDeg: flaps, altStatic });
    const pRaw = paltOf(psAlt) / FT;

    if (!S.init) {
      S.ias = iasRaw;
      S.kcas = kcasM;
      S.palt = pRaw;
      S.vs = S.ps_trap === null || altStatic ? num(s.vs_ms, 0) / FPM : 0;
      S.praw = pRaw;
      S.init = true;
    } else {
      const kI = lagK(dt, R.tIas);
      S.ias += (iasRaw - S.ias) * kI;
      S.kcas += (kcasM - S.kcas) * kI;
      S.palt += (pRaw - S.palt) * lagK(dt, R.tAlt);
      const rate = dt > 0 ? (pRaw - S.praw) / (dt / 60) : 0;
      if (dt > 0) S.vs += (rate - S.vs) * lagK(dt, R.tVs);
      S.praw = pRaw;
    }
    S.t = num(s.t, S.t + dt);

    // TAS from the CAS with the sensed static and the OAT
    const ias = S.ias, kcas = S.kcas;
    const oat = num(s.oat_c, NaN);
    const T = Number.isFinite(oat) ? oat + C_K : num(s.T_k, NaN);
    const tasKt = Number.isFinite(T) && T > 0 ? tasFromCas(kcas * KT, { p: psAlt, a: Math.sqrt(GAMMA * R_AIR * T) }) / KT : kcas;

    // slip, turn rate, AoA
    const fb = Array.isArray(s.f_b) ? s.f_b : [0, 0, -G0];
    const slip = 0 - (R.ballK * num(fb[1], 0)) / G0;   // 0 − x: a centred ball is +0, not −0
    const w = Array.isArray(s.w_b) ? s.w_b : [0, 0, 0];
    const ph = num(s.roll_deg, 0) * DEG, th = num(s.pitch_deg, 0) * DEG;
    const ct = Math.cos(th);
    const turn = Math.abs(ct) < COS_MIN ? 0 : ((num(w[1], 0) * Math.sin(ph) + num(w[2], 0) * Math.cos(ph)) / ct) * RAD;
    // the AoA rests at 0 (dark) below airdata.aoa_min_kt of true calibrated airspeed: with no flow the angle is noise
    // (parked, the fdm's velocity is ~1e-5 m/s and its angle any value; review F3)
    const a = num(s.alpha_rad, 0) * RAD;
    const aoa = num(s.kcas, 0) >= R.aoaMin ? clamp((a - R.aoa[0]) / (R.aoa[1] - R.aoa[0]), 0, 1) : 0;

    last = {
      adc: { ias_kt: ias, kcas, tas_kt: tasKt, palt_ft: S.palt, vs_fpm: S.vs, oat_c: Number.isFinite(oat) ? oat : T - C_K },
      sb: { ias_kt: ias, palt_ft: S.palt },
      slip, turn_dps: turn, aoa,
    };
    return last;
  }

  function serialize() {
    return { v: VERSION, init: S.init, t: S.t, ias: S.ias, kcas: S.kcas, palt: S.palt, vs: S.vs, praw: S.praw, pt_trap: S.pt_trap, bled: S.bled, ps_trap: S.ps_trap };
  }
  function restore(o) {
    if (!o || o.v !== VERSION) throw new Error(`airdata: cannot restore version ${o && o.v}`);
    const trap = (x) => (x === null || x === undefined ? null : num(x, null));
    S = { init: !!o.init, t: num(o.t, 0), ias: num(o.ias, 0), kcas: num(o.kcas, 0), palt: num(o.palt, 0), vs: num(o.vs, 0), praw: num(o.praw, 0), pt_trap: trap(o.pt_trap), bled: !!o.bled, ps_trap: trap(o.ps_trap) };
    last = null;
  }
  // a fresh state (fdm.setState after a teleport): the next step starts the lags at the new values, nothing trapped
  function reset() { S = fresh(); last = null; }

  return { step, get: () => last, serialize, restore, reset };
}
