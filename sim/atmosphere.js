// The air around the aircraft: the ICAO standard atmosphere in the troposphere, a day that differs from it (an altimeter
// setting and an ISA deviation), and the air-data relations (impact pressure, calibrated and true airspeed).
// Pure (Node + browser): no imports, no DOM, no time, no randomness. SI units inside; the ft / inHg / kt helpers are for
// the callers that speak the pilot's units. Every physical constant of the flight model is written here, once
// (docs/flight-contract.md, «Phase 4: flight model», ق74 and ق77); aircraft and game numbers never are.

// ---- physical constants: ICAO standard atmosphere (ICAO Doc 7488, ISO 2533), troposphere ----
export const T0 = 288.15;          // K, sea-level temperature
export const T0_C = 15;            // °C, the same temperature as the published tables write it
export const C_K = 273.15;         // K at 0 °C
export const P0 = 101325;          // Pa, sea-level pressure
export const L_TROP = 0.0065;      // K/m, temperature lapse rate up to the tropopause
export const H_TROP = 11000;       // m, the tropopause: the top of this model
export const H_MIN = -500;         // m, the lowest pressure altitude this model gives (below every real airport)
export const G0 = 9.80665;         // m/s², standard gravity
export const R_AIR = 287.05287;    // J/(kg·K), the gas constant of dry air as ICAO writes it
export const GAMMA = 1.4;          // ratio of specific heats of air
export const EXP_P = 5.25588;      // = G0/(R_AIR·L_TROP) to six figures, the exponent of the published barometric formula
export const RHO0 = P0 / (R_AIR * T0);              // kg/m³, sea-level density (1.2250)
export const A0 = Math.sqrt(GAMMA * R_AIR * T0);    // m/s, sea-level speed of sound (340.29)
export const STD_INHG = 29.92126;  // inHg, the standard altimeter setting (= P0)

// ---- unit conversions (exact by definition, except INHG_PA which follows P0 and STD_INHG) ----
export const FT = 0.3048;          // m per ft
export const IN = 0.0254;          // m per inch
export const NM = 1852;            // m per nautical mile
export const KT = 1852 / 3600;     // m/s per knot
export const FPM = FT / 60;        // m/s per ft/min
export const LB = 0.45359237;      // kg per pound (mass)
export const LBF = LB * G0;        // N per pound-force
export const DEG = Math.PI / 180;  // rad per degree
export const INHG_PA = P0 / STD_INHG;  // Pa per inHg
export const HPA_PA = 100;         // Pa per hPa

const H_SCALE = T0 / L_TROP;       // m: the height where the linear lapse would reach 0 K (44 330.8 m)
const HFT = H_SCALE / FT;          // the same in ft (145 442.16 ft)
const INV_EXP = 1 / EXP_P;
// numerical method only (they do not change the model's answer): the Newton tolerance and cap of paltAt, and the guard
// that keeps an absurd ISA deviation from driving the temperature to 0 K
const NEWTON_TOL_M = 1e-9, NEWTON_MAX = 30, DEV_MAX_C = 100;
// the working range of paltAt, wider than the model so the clamp to H_MIN … H_TROP acts after it, and below H_SCALE so the
// logarithm stays defined whatever the inputs
const BRACKET_LO = H_MIN - 10000, BRACKET_HI = H_TROP + 10000;

const clampH = (h) => Math.min(H_TROP, Math.max(H_MIN, h));
const num = (x, d) => (Number.isFinite(Number(x)) && x !== null && x !== "" ? Number(x) : d);

/** ISA pressure (Pa) at a pressure altitude in m (clamped to H_MIN … H_TROP). */
export function pressureAt(palt_m) {
  return P0 * Math.pow(1 - clampH(num(palt_m, 0)) / H_SCALE, EXP_P);
}

/** Pressure altitude (m) of a static pressure in Pa: the inverse of pressureAt (clamped to H_MIN … H_TROP). */
export function paltOf(p_pa) {
  const p = num(p_pa, P0);
  if (!(p > 0)) return H_TROP;
  return clampH(H_SCALE * (1 - Math.pow(p / P0, INV_EXP)));
}

/** ISA temperature (°C) at a pressure altitude in ft (the helper modes.js had, the same bits). */
export function isaTempC(altFt) {
  const h = clampH((Number(altFt) || 0) * FT);
  return T0_C - L_TROP * h;
}

/** Standard-day density ratio ρ/ρ0 at a pressure altitude in ft: (T/T0)^(EXP_P − 1) (the helper modes.js had, the same bits). */
export function isaSigma(altFt) {
  return Math.pow((isaTempC(altFt) + C_K) / T0, EXP_P - 1);
}

// The pressure altitude (m) at the height where an altimeter set to qnh (Pa) reads ref_m: the station pressure is the one
// the ISA gives at ref_m on a day whose sea-level pressure is qnh.
function paltRef(qnh_pa, ref_m) {
  return Math.min(BRACKET_HI, Math.max(BRACKET_LO, H_SCALE * (1 - Math.pow(qnh_pa / P0, INV_EXP) * (1 - ref_m / H_SCALE))));
}

// The pressure altitude (m) at height h_m (MSL) in a column whose temperature is the ISA one plus dev (K) at every pressure
// altitude, anchored at (ref_m, pr). Hydrostatic: dh = (T/T_isa)·dpalt, so
//   h − ref = (palt − pr) + (dev/L)·ln((H − pr)/(H − palt))   with H = T0/L.
// dev = 0 gives palt = h − ref + pr exactly; otherwise Newton (the function is monotonic: f' = 1 + dev/T_isa > 0).
function paltAt(h_m, ref_m, pr, dev) {
  let x = h_m - ref_m + pr;
  if (dev === 0) return x;
  x = Math.min(BRACKET_HI, Math.max(BRACKET_LO, x));
  for (let i = 0; i < NEWTON_MAX; i++) {
    const f = x - pr + (dev / L_TROP) * Math.log((H_SCALE - pr) / (H_SCALE - x)) - (h_m - ref_m);
    const d = 1 + dev / (T0 - L_TROP * x);
    const nx = Math.min(BRACKET_HI, Math.max(BRACKET_LO, x - f / d));
    if (Math.abs(nx - x) < NEWTON_TOL_M) { x = nx; break; }
    x = nx;
  }
  return x;
}

/**
 * The air at height h_m above MSL.
 * wx = { qnh_inhg | qnh_hpa (default standard), isa_dev_c (default 0) | oat_ref_c (the temperature at ref_m, °C),
 *        ref_m (default 0: where the QNH was set, a station elevation) }
 * → { p, T, rho, a, sigma, palt_m, palt_ft, dalt_ft, oat_c, isa_dev_c }   (Pa, K, kg/m³, m/s, ρ/RHO0, m, ft, ft, °C, °C)
 * The ISA deviation is the same at every height and measured at the pressure altitude, as the performance tables use it.
 * Without wx: a standard day at h_m (palt = h).
 */
export function air(h_m, wx = {}) {
  const w = wx || {};
  const h = num(h_m, 0);
  const ref = clampH(num(w.ref_m, 0));   // a station inside the model's range
  const qnh = Number(w.qnh_inhg) > 0 ? Number(w.qnh_inhg) * INHG_PA : Number(w.qnh_hpa) > 0 ? Number(w.qnh_hpa) * HPA_PA : P0;
  const pr = paltRef(qnh, ref);
  let dev = w.oat_ref_c != null && Number.isFinite(Number(w.oat_ref_c))
    ? Number(w.oat_ref_c) - (T0_C - L_TROP * clampH(pr))
    : num(w.isa_dev_c, 0);
  dev = Math.min(DEV_MAX_C, Math.max(-DEV_MAX_C, dev));
  const palt = clampH(paltAt(h, ref, pr, dev));
  const p = P0 * Math.pow(1 - palt / H_SCALE, EXP_P);
  const T = T0 - L_TROP * palt + dev;
  const rho = p / (R_AIR * T);
  const sigma = rho / RHO0;
  return {
    p, T, rho,
    a: Math.sqrt(GAMMA * R_AIR * T),
    sigma,
    palt_m: palt,
    palt_ft: palt / FT,
    dalt_ft: densityAltFt(sigma),
    oat_c: T - C_K,
    isa_dev_c: dev,
  };
}

/** Density altitude (ft) of a density ratio: the standard-day height with that density (not clamped). */
export function densityAltFt(sigma) {
  const s = num(sigma, 1);
  if (!(s > 0)) return HFT;
  return HFT * (1 - Math.pow(s, 1 / (EXP_P - 1)));
}

/** Pressure altitude (ft) of a place at elev_ft whose altimeter setting is qnh_inhg (no setting: the elevation). */
export function pressureAlt(elevFt, qnhInHg) {
  const q = Number(qnhInHg), e = Number(elevFt) || 0;
  if (!(q > 0)) return e;
  return HFT * (1 - Math.pow(q / STD_INHG, INV_EXP) * (1 - e / HFT));
}

/** What an altimeter set to baro_inhg reads at a pressure altitude in ft: the inverse of pressureAlt (no setting: palt). */
export function indicatedAlt(pressureAltFt, baroInHg) {
  const b = Number(baroInHg);
  if (!(b > 0)) return pressureAltFt;
  return HFT * (1 - Math.pow(STD_INHG / b, INV_EXP) * (1 - pressureAltFt / HFT));
}

// ---- air data: subsonic, compressible (isentropic) flow; a = an air() result ----
const K1 = (GAMMA - 1) / 2, KE = GAMMA / (GAMMA - 1), KI = (GAMMA - 1) / GAMMA;

/** Impact pressure qc (Pa) for a true airspeed (m/s) in the air a: the pitot minus the static pressure (≥ 0, either sign of tas). */
export function qcFromTas(tas_ms, a) {
  const M = num(tas_ms, 0) / a.a;
  return a.p * (Math.pow(1 + K1 * M * M, KE) - 1);
}

/** Calibrated airspeed (m/s) of an impact pressure: the airspeed that gives this qc at sea level on a standard day (qc ≤ 0: 0). */
export function casFromQc(qc_pa) {
  const qc = num(qc_pa, 0);
  if (!(qc > 0)) return 0;
  return A0 * Math.sqrt((Math.pow(qc / P0 + 1, KI) - 1) / K1);
}

/** True airspeed (m/s) for a calibrated airspeed (m/s) in the air a (cas ≤ 0: 0). */
export function tasFromCas(cas_ms, a) {
  const c = num(cas_ms, 0);
  if (!(c > 0)) return 0;
  const mc = c / A0;
  const qc = P0 * (Math.pow(1 + K1 * mc * mc, KE) - 1);
  return a.a * Math.sqrt((Math.pow(qc / a.p + 1, KI) - 1) / K1);
}

/** Calibrated airspeed (m/s) for a true airspeed (m/s) in the air a (≥ 0, either sign of tas). */
export function casFromTas(tas_ms, a) {
  return casFromQc(qcFromTas(tas_ms, a));
}
