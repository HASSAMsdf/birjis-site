// Aircraft systems of the Cessna 172S trainer (Node + browser): electrical, fuel, magnetos and
// start, the engine (sim/engine.js), oil, vacuum, flaps motor, radios, annunciations and the
// simple autopilot mode logic. A state machine, simple but honest; every number about the
// aircraft comes from P (data/c172s-training-values.json). The contract is the sim/systems.js
// section of docs/flight-contract.md.
// No three.js, no DOM, no JSON imports, no Math.random, no Date.now.
//
// Game simplifications (decision 9 in docs/flight-decisions.md, and these):
// - Buses: battery and alternator feed the main bus; ESS is fed by the main bus, or by the standby
//   battery when STBY BATT is ARM and the main bus is below elec.stby_handover (back above it +
//   sys.stby_hyst_v). Lights, pitot heat, fuel pump, flaps motor and starter on the main bus. Loads are
//   constant currents (sys.load_*), drawn while their switch is on, their breaker is IN and a source is connected.
// - Breakers (the 30 named rows of data/cockpit-controls.json, IM 7-46): out.feed[load] = the load's bus is
//   live and its breaker IN (PFD, ADC/AHRS, NAV1/GPS/ENG have two feeds, ESS and AVN 1: either one is enough).
//   What follows them: the AVN 1 / AVN 2 buses (AVN 1 / AVN 2 breakers), fuel pump, lights, pitot heat, flaps
//   motor, outlet, the starter and the hour meter (WARN), ALT FIELD, the standby battery's link to ESS (STDBY BATT),
//   and every avionics unit (decision 33, step B2): out.pwr.{pfd, mfd, com1, com2, nav1, nav2, xpdr, audio, ap,
//   adc, ahrs, dme, gps} = the feed of its own breaker(s), so the PFD, ADC/AHRS, NAV1 and COM1 work on ESS alone,
//   the MFD, XPDR, NAV2, COM2, audio panel and autopilot are on AVN 2, the DME on AVN 1 (out.pwr.radios = any of
//   the four radios, for the page's power words).
// - The avionics (step B2, decision 33): given opts.avionics (data/avionics.json) and opts.world (data/world.json),
//   createSystems makes ONE sim/avionics.js createAvionics. Every input whose state key data/avionics.json routes
//   reaches it (set, press, release, turn, move), it is stepped once per step() (and with dt 0 after each input, so
//   it always has the power of this instant) with the per-unit power above, and out.radio/ap/nav/lamps become views
//   of its out (out.av = the whole of it). One owner per behaviour: the avionics own the radios, the audio panel,
//   the AFCS (modes, HDG sync, CWS, the manual electric trim command) and the PFD knobs; the systems own the buses,
//   the engine, the trim wheel's movement (at the AFCS's command), the standby instruments and every switch position.
//   Without opts.avionics (node tests of the systems alone) the simple decision-9 logic below stays the fallback.
// - Manual electric trim (CRG p117): ctl.trim moves at sys.met_trim_rate only while both halves (ap.met_l,
//   ap.met_r) are pushed the same way, with autopilot power and AP DISC / TRIM INT not held; using it
//   disconnects the simple autopilot. One half alone does nothing.
// - Battery: open-circuit voltage from its state of charge (sys.batt_ocv_table) minus I * R.
//   It accepts charge at sys.batt_charge_k * (1 - soc) * capacity (tapers as it fills).
// - Alternator: regulates the bus at elec.normal_volts while its available current covers the
//   loads and the battery; the available current grows with RPM between sys.alt_rpm[0] and
//   [1] up to elec.alternator[1]. So LOW VOLTS can come on at low RPM with normal loads, and goes
//   off above elec.low_volts_rpm.
// - Failure "alternator" = the regulator runs away: the bus climbs at sys.overvolt_ramp_vps, HIGH
//   VOLTS shows above elec.overvolt and after sys.overvolt_trip_s the alternator is disconnected
//   (latched until ALT is switched OFF; if the failure is still there it trips again).
//   Failure "alt_field_trip" pops the ALT FIELD breaker (it can be pushed back IN).
//   Extra failure "eng_pump" (not in the contract list): the engine-driven fuel pump stops, and
//   the aux FUEL PUMP keeps the engine running.
// - Fuel quantities are the fuel in each tank (fuel.per_tank when full); the shown quantity for
//   LOW FUEL is that number. Unusable fuel (per tank: fuel.per_tank - fuel.usable_per_tank) never
//   reaches the engine. BOTH draws half from each tank while both have usable fuel.
// - PITCH TRIM (game rule): lit while the autopilot is on and the elevator force it holds
//   (env.ap_elev, -1..1, given by the flight model; absent = 0) stays above
//   sys.pitch_trim_annun[0] for sys.pitch_trim_annun[1] seconds.
// - Displays and devices are powered when their bus is at or above sys.device_min_v.
//   A switch always MOVES (sys.sw changes) even when nothing gets power.
// - Radio frequencies are kept in kHz integers. Inner knob wraps inside the MHz (no carry), outer
//   wraps inside the band (sys.com_range_mhz, sys.nav_range_mhz).
// - Knob pushes (docs/flight-contract.md, Phase 3b "Knob pushes"): press() on a control with
//   positions.push counts the push in sw[stateKey + PUSH] and holds held[stateKey] until release();
//   the systems act on the pushes they own (HDG sync), the avionics read the count.
// - Key feedback: every momentary key that is pressed lights its lamp for FLASH_S (while its unit
//   has power), whatever the key does.
// - Flight controls (step B6, decision ق67): out.ctl = the commands the flight model reads, from the wheel (ctl.yoke:
//   elevator = pitch axis, + pull; aileron = roll axis, + right), the pedals (ctl.pedals: rudder, + right; toe brakes
//   0..1 each) and the parking brake (ctl.park SET holds both main wheel brakes, IM 7-43). Nose-wheel steering on the
//   ground (IM 7-20, Ground Control): the pedals turn it through the spring bungee up to gear.steer_pedal_deg, one brake more up to
//   gear.steer_brake_max_deg; off the ground it is 0 (the aircraft's response is the flight model's, Phase 4).
// - ELT (IM 7-71, decision ق68): ON transmits at once; AUTO transmits after an impact, when env.impact_g (the longitudinal
//   deceleration in g, from the flight model) reaches elt.auto_g (a game value), and keeps transmitting; RESET stops it and
//   re-arms AUTO. out.elt = { transmitting, triggered }; the switch lamp and the avionics' 121.5 follow transmitting.
//   The impact switch fires on the rising edge of impact_g >= elt.auto_g (S.eltG, decision ق97): once per crash. The flight
//   model keeps a wreck's impact_g, so RESET then AUTO over the same wreck does not start it again; a new impact does.
// - The flight model's side (step F9, decision ق96): out.eng.thrust_n / torque_nm = the propeller (sim/engine.js) at this step's
//   RPM and the env's TAS and density, for the fdm. Autotrim: env.ap_trim (-1..1, + nose up, the autopilot's trim servo) moves
//   ctl.trim at sys.met_trim_rate per unit while the AP is engaged and its trim motor works (autotrimHeld); out.autotrim.
// - A crash (decision ق97): the flight model's crash (env.crashed, env.crash_cause = the fdm's crashed.cause) stops the engine
//   at once, whatever the cause (a prop strike, terrain, structural, ...), with the event stop { reason: "crash", cause }; while
//   the crash lasts the engine cannot turn (no start, no windmilling). It lasts until the env has no crash (the fdm's reset:
//   a setState with a pose). out.crash = null | { cause }.

import { createRng } from "./rng.js";
import { air, FT, KT, RHO0 } from "./atmosphere.js";   // unit conversions and ISA constants once (ق98)
import { createEngine } from "./engine.js";
import { createAvionics } from "./avionics.js";

const SUBSTEP = 1 / 120;     // the fixed step; larger dt is split into steps of at most this
const FLASH_S = 0.3;         // UI: a pressed key's lamp lights this long (press feedback)
const MAX_EVENTS = 256;      // events kept when nobody drains them
export const PUSH = ".push"; // sw[stateKey + PUSH]: how many times a knob with positions.push was pushed

// positions.push of a knob (encoders and continuous knobs alike), or null; an array of detents has none
const pushOf = (c) => (c && c.positions && !Array.isArray(c.positions) && c.positions.push) || null;

// The avionics failures (step B2): our name -> the name sim/avionics.js takes as input("fail", name, on). Without
// opts.avionics they are only recorded in out.fail.
export const AV_FAILURES = {
  com1_tune: "com1_tune", com2_tune: "com2_tune",
  afcs_pitch: "pitch", afcs_roll: "roll", afcs_trim: "trim", afcs_system: "system", afcs_pft: "pft",
};
export const FAILURES = [
  "vacuum", "alternator", "alt_field_trip", "mag_left_rough", "mag_right_rough", "engine",
  "pfd", "mfd", "stby_batt_flat", "pitot_blocked", "eng_pump", ...Object.keys(AV_FAILURES),
];
// the avionics units of out.pwr (sim/avionics.js PWR_KEYS) and the breaker load that feeds each one
const AV_UNITS = ["pfd", "mfd", "com1", "com2", "nav1", "nav2", "xpdr", "audio", "ap", "adc", "ahrs", "dme", "gps"];
// the audio panel's ON/OFF keys and their name in the radios' out.audio.sel
const AUDIO_SEL = [
  ["audio.com1", "com1"], ["audio.com2", "com2"], ["audio.nav1", "nav1"], ["audio.nav2", "nav2"], ["audio.dme", "dme"],
  ["audio.mkr", "mkr"], ["audio.pa", "pa"], ["audio.spkr", "spkr"], ["audio.pilot", "pilot"], ["audio.coplt", "coplt"],
];

const clamp = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);
const mod = (a, n) => ((a % n) + n) % n;
// the GI 275 standby's knob menu (2023+; not in our documents: assumed, confirm_why in the controls file): the knob scrolls it,
// a push picks. BARO UNITS switches its baro setting between inches and hectopascals; BACK closes it. 1 inHg in hPa (unit conversion)
export const GI275_MENU = ["BARO UNITS", "BACK"];
const HPA_PER_INHG = 33.8639;
const deep = (o) => JSON.parse(JSON.stringify(o));

function table(rows, x) {
  if (x <= rows[0][0]) return rows[0][1];
  for (let i = 1; i < rows.length; i++) {
    if (x <= rows[i][0]) {
      const [x0, y0] = rows[i - 1];
      const [x1, y1] = rows[i];
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
  }
  return rows[rows.length - 1][1];
}

// International Standard Atmosphere (sim/atmosphere.js), used only for the "air" start: a standard day at that height.
function isa(altFt) {
  const a = air(altFt * FT);
  return { rho: a.rho, oat_c: a.oat_c };
}

const ENV_DEFAULT = { tas_ms: 0, rho: RHO0, oat_c: 15, onGround: true, alt_ft: 0 };

export function createSystems(P, opts = {}) {
  const ctlRows = Array.isArray(opts.controls) ? opts.controls : opts.controls && opts.controls.controls;
  if (!Array.isArray(ctlRows)) throw new Error("systems: opts.controls must be data/cockpit-controls.json (or its controls array)");
  const variant = opts.variant === "2023+" ? "2023+" : "2017-2022";
  const startMode = opts.start || "cold";
  if (!["cold", "running", "air"].includes(startMode)) throw new Error(`systems: unknown start "${startMode}"`);
  const AVD = opts.avionics || null;
  const WORLD = opts.world || null;
  if (AVD && !WORLD) throw new Error("systems: opts.avionics needs opts.world (data/world.json)");

  const v = (id) => P.v(id);
  const E = createEngine(P);
  const rng = createRng(opts.seed == null ? 1 : opts.seed);

  // ---- controls index ----
  const ctlById = new Map();
  const ctlByKey = new Map();
  for (const c of ctlRows) {
    ctlById.set(c.id, c);
    if (!c.state_key) continue;
    if (!ctlByKey.has(c.state_key)) ctlByKey.set(c.state_key, []);
    ctlByKey.get(c.state_key).push(c);
  }
  function resolve(key) {
    if (ctlByKey.has(key)) return key;
    const c = ctlById.get(key);
    if (c && c.state_key) return c.state_key;
    throw new Error(`systems: unknown control "${key}"`);
  }
  const ctl = (k) => ctlByKey.get(k)[0];
  // breakers: each named row's bus, state key and loads; CB_OF[load] = its feeds
  const CB_ROWS = ctlRows.filter((c) => c.group === "breakers" && c.state_key && c.bus && Array.isArray(c.loads));
  const CB_OF = {};
  for (const c of CB_ROWS) for (const l of c.loads) (CB_OF[l] ||= []).push({ bus: c.bus, key: c.state_key });
  // spring-back legacy values of saved states (elt.mode ARM -> AUTO)
  const LEGACY = ctlRows.filter((c) => c.state_key && c.legacy);
  const AUDIO_TOGGLES = ctlRows.filter((c) => c.group === "audio" && c.type === "toggle" && Array.isArray(c.positions) && c.positions.includes("ON"));

  // ---- numbers ----
  const [battNomV, battAh] = v("elec.battery");
  const [, altMaxA] = v("elec.alternator");
  const busNormV = v("elec.normal_volts");
  const lowVolts = v("elec.low_volts");
  const overvolt = v("elec.overvolt");
  const handover = v("elec.stby_handover");
  const battR = v("sys.batt_r_ohm");
  const battOcv = v("sys.batt_ocv_table");
  const battK = v("sys.batt_charge_k");
  const stbyAh = v("sys.stby_batt_ah");
  const stbyR = v("sys.stby_r_ohm");
  const stbyOcv = v("sys.stby_ocv_table");
  const stbyK = v("sys.stby_charge_k");
  const stbyHyst = v("sys.stby_hyst_v");
  const stbyTestLoad = v("sys.stby_test_load_a");
  const stbyLampV = v("sys.stby_test_lamp_v");
  const devMin = v("sys.device_min_v");
  const [altRpm0, altRpm1] = v("sys.alt_rpm");
  const ovRamp = v("sys.overvolt_ramp_vps");
  const ovTrip = v("sys.overvolt_trip_s");
  const ovExtraMax = v("sys.ov_extra_max_v");
  const starterMinFrac = v("sys.starter_min_frac");
  const starterVMax = v("sys.starter_volt_ratio_max");
  const starterMinV = v("sys.starter_min_v");
  const L = {
    ess: v("sys.load_ess_a"),
    ap: v("sys.load_ap_a"), tx: v("sys.load_tx_a"), beacon: v("sys.load_beacon_a"),
    land: v("sys.load_land_a"), taxi: v("sys.load_taxi_a"), nav: v("sys.load_nav_a"),
    strobe: v("sys.load_strobe_a"), pitot: v("sys.load_pitot_a"), pump: v("sys.load_fuel_pump_a"),
    flaps: v("sys.load_flaps_a"), outlet: v("sys.load_outlet_a"), starter: v("sys.starter_a"),
  };
  // each unit an AVIONICS bus breaker feeds draws its own current (decision ق51): sys.load_unit_<load>_a. A unit on two AVN breakers
  // (the GPS: NAV1/ENG on AVN 1 and NAV2 on AVN 2) is counted once, on the first of its breakers that feeds it (AVN 1's first)
  const AVN_ROWS = CB_ROWS.filter((c) => c.bus === "avn1" || c.bus === "avn2");
  const UNIT_A = {};
  for (const c of AVN_ROWS) for (const l of c.loads) if (!(l in UNIT_A)) UNIT_A[l] = v(`sys.load_unit_${l}_a`);
  const starterFree = v("eng.starter_free_rpm");
  const gi275Min = v("sys.gi275_batt_min");
  const perTank = v("fuel.per_tank");
  const unusable = perTank - v("fuel.usable_per_tank");
  const lineFull = v("sys.fuel_line_gal");
  const lowFuelGal = v("annun.low_fuel_gal");
  const lowFuelDelay = v("annun.low_fuel_delay_s");
  const oilAnnun = v("annun.oil_press_psi");
  const vacLow = v("vac.low");
  const vacReg = v("eng.vac_reg_inhg");
  const vacFull = v("eng.vac_full_rpm");
  const flapsRate = v("sys.flaps_rate_dps");
  const annunList = v("annun.list");
  const [ptForce, ptDelay] = v("sys.pitch_trim_annun");
  const vsStep = v("sys.ap_vs_step_fpm");
  const vsMax = v("sys.ap_vs_max_fpm");
  const pitchStep = v("sys.ap_pitch_step_deg");
  const [pitchLo, pitchHi] = v("sys.ap_pitch_range_deg");
  const altStep = v("sys.ap_alt_step_ft");
  const altSelStep = v("sys.ap_alt_sel_step_ft");
  const altSelOuter = v("afcs.alt_sel_outer_ft");
  const metRate = v("sys.met_trim_rate");
  const [altSelLo, altSelHi] = v("sys.ap_alt_sel_range_ft");
  const comRange = v("sys.com_range_mhz").map((x) => Math.round(x * 1000));
  const navRange = v("sys.nav_range_mhz").map((x) => Math.round(x * 1000));
  const comStep = v("sys.com_step_khz");
  const navStep = v("sys.nav_step_khz");
  const baroStep = Math.round(v("sys.baro_step_inhg") * 100);
  const baroRange = v("sys.baro_range_inhg").map((x) => Math.round(x * 100));
  const baroDef = Math.round(v("sys.baro_default_inhg") * 100);
  const baroStepHpa = v("av.baro_step_hpa");
  const cabinRise = v("sys.cabin_heat_rise_c"), cabinMix = v("sys.cabin_air_mix"), cabinTau = v("sys.cabin_temp_tau_s");
  const steerPedal = v("gear.steer_pedal_deg"), steerMax = v("gear.steer_brake_max_deg");
  const eltAutoG = v("elt.auto_g");

  // ---- state (everything serialize() needs) ----
  const sw = {};
  for (const c of ctlRows) {
    if (c.state_key && !(c.state_key in sw)) sw[c.state_key] = deep(c.default === undefined ? null : c.default);
    if (c.state_key && pushOf(c)) sw[c.state_key + PUSH] = 0;
  }
  const kHz = (mhz) => Math.round(mhz * 1000);
  const [comA, comS] = v("sys.com_default_mhz");
  const [navA, navS] = v("sys.nav_default_mhz");
  let S = {
    t: 0,
    variant,
    sw,
    held: {},
    eng: E.createState({ hobbs_h: v("sys.hobbs_start_h") }),
    tempsInit: false,
    cabinC: null,      // the cabin air temperature (°C): set to the outside air at the first step
    battSoc: 1, stbySoc: 1, gi275Soc: 1, gi275On: false, gi275Batt: false,
    altTripped: false, vRegExtra: 0, ovTimer: 0, stbyFeeding: false,
    fuelL: perTank, fuelR: perTank, lineGal: lineFull, lowL: 0, lowR: 0,
    flaps: 0, flapsMoving: false, metCmd: 0,
    eltAuto: false,    // the ELT's impact switch has started it (AUTO); RESET clears it
    eltG: false,       // the impact switch is closed (impact_g >= elt.auto_g at the last step): it fires on the edge (ق97)
    crash: null,       // the cause of the flight model's crash while it lasts (ق97): the engine is stopped and cannot turn
    radio: { com: [kHz(comA), kHz(comS)], nav: [kHz(navA), kHz(navS)] },
    nav: { baro: baroDef, sb: baroDef, gi: baroDef, crs: v("sys.crs_default_deg") },
    gi275Menu: { open: false, item: 0 }, gi275Unit: "IN",
    ap: { on: false, fd: false, lmode: "ROL", vmode: "PIT", hdg: v("sys.hdg_bug_default_deg"), altSel: 0, vs: 0, altHold: 0, pitchRef: 0 },
    fail: Object.fromEntries(FAILURES.map((f) => [f, false])),
    flash: {},
    ptTimer: 0,
    env: { ...ENV_DEFAULT },
    envGiven: {},     // the numbers and booleans of the last env the caller gave (no defaults): what the avionics see
    d: null,          // derived values of the last step (read by writeOut)
    rng: 0,
  };
  if (Array.isArray(opts.fuel_gal)) {
    S.fuelL = clamp(Number(opts.fuel_gal[0]), 0, perTank);
    S.fuelR = clamp(Number(opts.fuel_gal[1]), 0, perTank);
  }

  const events = [];
  function emit(kind, extra) {
    events.push({ t: Math.round(S.t * 1000) / 1000, kind, ...extra });
    if (events.length > MAX_EVENTS) events.splice(0, events.length - MAX_EVENTS);
  }

  // ---- start modes ----
  if (startMode !== "cold") {
    const on = {
      "elec.bat": "ON", "elec.alt": "ON", "elec.avn1": "ON", "elec.avn2": "ON", "elec.stby": "ARM",
      "eng.mags": "BOTH", "eng.mixture": 1, "lights.beacon": "ON", "lights.nav": "ON", "fuel.pump": "OFF",
    };
    Object.assign(S.sw, on);
    let env;
    let targetRpm;
    if (startMode === "running") {
      env = { ...ENV_DEFAULT, ...(opts.env || {}) };
      S.envGiven = pick(opts.env);
      const gr = v("engine.ground_rpm");
      targetRpm = 0.5 * (gr[0] + gr[1]);
    } else {
      const [altFt, ktas, rpm] = v("sys.air_start");
      const a = isa(altFt);
      const air = { tas_ms: ktas * KT, rho: a.rho, oat_c: a.oat_c, onGround: false, alt_ft: altFt, ...(opts.env || {}) };
      env = { ...ENV_DEFAULT, ...air };
      S.envGiven = pick(air);
      targetRpm = rpm;
      Object.assign(S.sw, { "lights.strobe": "ON", "ctl.park": "OFF" });
    }
    // In the air the mixture is at the recommended lean for that RPM (as the cruise table assumes);
    // on the ground it is full rich. Then the throttle that gives targetRpm (bisection, steady model).
    const lean = startMode === "air" ? E.recommendedLean(targetRpm, env.rho, env.tas_ms) : null;
    const mixture = lean ? Math.round(lean.mixture * 1000) / 1000 : 1;
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 40; i++) {
      const mid = 0.5 * (lo + hi);
      const r = E.steadyRpm({ throttle: mid, mixture, rho: env.rho, tas_ms: env.tas_ms });
      if (r < targetRpm) lo = mid; else hi = mid;
    }
    S.sw["eng.throttle"] = Math.round(hi * 1000) / 1000;
    S.sw["eng.mixture"] = mixture;
    S.env = pickEnv(env);
    E.settle(S.eng, { throttle: S.sw["eng.throttle"], mixture, rho: env.rho, tas_ms: env.tas_ms, oat_c: env.oat_c });
    S.tempsInit = true;
    S.battSoc = 1;
  } else if (opts.env) {
    S.env = pickEnv({ ...ENV_DEFAULT, ...opts.env });
    S.envGiven = pick(opts.env);
  }

  // the finite numbers and the booleans of an env (what the state keeps of it)
  function pick(env) {
    const o = {};
    for (const [k, x] of Object.entries(env || {})) {
      if (typeof x === "number" && Number.isFinite(x)) o[k] = x;
      else if (typeof x === "boolean") o[k] = x;
      else if (k === "crash_cause" && typeof x === "string" && x) o[k] = x;   // the one text of the env (ق97)
    }
    return o;
  }
  function pickEnv(env) {
    return { ...ENV_DEFAULT, ...pick(env) };
  }

  // ---- the avionics (step B2) ----
  // The parked defaults of the avionics' env: the first parking spot (else the ramp spot, else the field) of the home
  // airport of data/world.json (its first airport), at its elevation, standing still.
  const HOME = (() => {
    const apt = (WORLD && Array.isArray(WORLD.airports) && WORLD.airports[0]) || null;
    const spot = (apt && Array.isArray(apt.parking) && apt.parking[0]) || (apt && apt.ramp_spot) || null;
    const pos = spot && Array.isArray(spot.pos) ? spot.pos : apt && Array.isArray(apt.pos) ? apt.pos : [0, 0];
    return { x: Number(pos[0]) || 0, z: Number(pos[1]) || 0, hdg: spot && Number.isFinite(spot.hdg) ? spot.hdg : 360, elev: apt && Number.isFinite(apt.elev_ft) ? apt.elev_ft : 0 };
  })();
  let envArrays = {};   // the arrays of the last env (traffic, radioMessages, messages): data of this step, not state
  const makeAv = (start, radioInit) => createAvionics(P, {
    data: AVD, world: WORLD, controls: { controls: ctlRows }, variant, seed: opts.seed == null ? 1 : opts.seed, start,
    checklists: opts.checklists, radioInit,
  });
  let av = AVD ? makeAv(startMode) : null;
  const avRoute = (k) => (av ? av.route(k) : null);

  // ---- electrical helpers ----
  const ocvMain = (soc) => (soc <= 1e-9 ? 0 : table(battOcv, soc));
  const ocvStby = (soc) => (soc <= 1e-9 ? 0 : table(stbyOcv, soc));
  function solveMain(IL, c) {
    if (!c.batConn && !c.altOn) return { V: 0, battA: 0, altA: 0 };
    if (c.altOn) {
      const chg = c.batConn ? Math.max(0, Math.min((c.vReg - c.ocv) / battR, c.accept)) : 0;
      if (IL + chg <= c.Imax) return { V: c.vReg, battA: chg, altA: IL + chg };
      if (!c.batConn) return { V: 0, battA: 0, altA: 0 };
      const net = c.Imax - IL;
      return { V: Math.max(0, c.ocv + net * battR), battA: net, altA: c.Imax };
    }
    if (c.ocv <= 0) return { V: 0, battA: 0, altA: 0 };
    return { V: Math.max(0, c.ocv - IL * battR), battA: -IL, altA: 0 };
  }
  const isOn = (k) => S.sw[k] === "ON";
  // a breaker is IN unless pulled (a saved state from before the row existed has no key: IN)
  const cbIn = (k) => S.sw[k] !== "OUT";
  // the load's breaker(s): any one IN (a load without a breaker row counts as IN)
  const loadCbIn = (load) => !CB_OF[load] || CB_OF[load].some((f) => cbIn(f.key));

  // ---- one fixed step ----
  function substep(dt) {
    const env = S.env;
    const prev = S.d;
    const F = S.fail;
    S.t += dt;

    if (!S.tempsInit && dt > 0) {
      const f = (Number.isFinite(env.oat_c) ? env.oat_c : 15) * 9 / 5 + 32;
      S.eng.oilT_f = f; S.eng.cht_f = f; S.eng.egt_f = f;
      S.tempsInit = true;
    }

    // Alternator failure: regulator runaway.
    if (F.alternator) S.vRegExtra = Math.min(S.vRegExtra + ovRamp * dt, ovExtraMax);
    else S.vRegExtra = 0;

    // --- electrical ---
    const batOn = isOn("elec.bat");
    const rpm = S.eng.rpm;
    const Imax = altMaxA * clamp((rpm - altRpm0) / (altRpm1 - altRpm0), 0, 1);
    const altOn = isOn("elec.alt") && batOn && S.sw["cb.alt_field"] === "IN" && !S.altTripped && Imax > 0;
    const batConn = batOn && S.battSoc > 1e-9;
    const ctx = {
      batConn, altOn, Imax, vReg: busNormV + S.vRegExtra,
      ocv: ocvMain(S.battSoc), accept: battK * (1 - S.battSoc) * battAh,
    };
    const starterOn = S.sw["eng.mags"] === "START" && batConn && loadCbIn("starter");
    const txHeld = Object.keys(S.held).some((k) => k.startsWith("radio.ptt") && S.held[k]);
    const avn1Sw = isOn("elec.avn1") && loadCbIn("avn1");
    const avn2Sw = isOn("elec.avn2") && loadCbIn("avn2");
    // the autopilot engaged and a transmitter keyed (the avionics' state of their last step, else the simple logic's)
    const apOn = av ? !!(av.out.ap && av.out.ap.on) : S.ap.on;
    // the transmitter's current is drawn where its radio is fed (IM 7-46): COM1 on ESS (so from the standby battery while it
    // feeds ESS), COM2 on AVN 2. The simple logic's one radio is COM1 (its power of the last step).
    const avTx = av && av.out.radio && av.out.radio.tx;
    const txOn = av ? !!(avTx && avTx.on) : txHeld && !!(prev && prev.pw && prev.pw.com1);
    const txCom = av ? (avTx && avTx.com) || null : "COM1";
    const txEss = txOn && txCom === "COM1" ? L.tx : 0;
    const essLoad = L.ess + txEss;
    let base = 0;
    // the AVIONICS buses: the units their switch, their bus breaker and each unit's own breaker let through (a pulled breaker
    // lowers the load); the engaged autopilot's servos and COM2's transmitter on top, on the bus that feeds them
    const avnSw = { avn1: avn1Sw, avn2: avn2Sw }, avnA = { avn1: 0, avn2: 0 }, unitBus = {};
    for (const c of AVN_ROWS) {
      if (!avnSw[c.bus] || !cbIn(c.state_key)) continue;
      for (const l of c.loads) if (!unitBus[l]) { unitBus[l] = c.bus; avnA[c.bus] += UNIT_A[l]; }
    }
    if (apOn && unitBus.ap) avnA[unitBus.ap] += L.ap;
    if (txOn && txCom !== "COM1") { if (unitBus.com2) avnA[unitBus.com2] += L.tx; else base += L.tx; }
    base += avnA.avn1 + avnA.avn2;
    if (isOn("lights.beacon") && loadCbIn("beacon")) base += L.beacon;
    if (isOn("lights.land") && loadCbIn("land")) base += L.land;
    if (isOn("lights.taxi") && loadCbIn("taxi")) base += L.taxi;
    if (isOn("lights.nav") && loadCbIn("nav_lts")) base += L.nav;
    if (isOn("lights.strobe") && loadCbIn("strobe")) base += L.strobe;
    if (isOn("elec.pitot_heat") && loadCbIn("pitot_heat")) base += L.pitot;
    if (isOn("fuel.pump") && loadCbIn("fuel_pump")) base += L.pump;
    if (S.flapsMoving) base += L.flaps;
    if (S.sw["elec.outlet"] === "PLUGGED" && loadCbIn("outlet")) base += L.outlet;
    if (starterOn) base += L.starter * clamp(1 - rpm / starterFree, starterMinFrac, 1);
    if (!batConn && !altOn) { base = 0; avnA.avn1 = 0; avnA.avn2 = 0; }

    const stbySw = S.sw["elec.stby"];
    const stbySocEff = F.stby_batt_flat ? 0 : S.stbySoc;
    const armed = stbySw === "ARM" && loadCbIn("stby_batt");    // STDBY BATT breaker: the standby battery's link to ESS
    // the standby battery controller's power and its sense of the main bus come through WARN (IM 7-46): without its power it
    // does not charge the battery; without the sense it reads the main bus as lost and connects the battery to ESS (inferred, ق35)
    const ctlPow = loadCbIn("stby_batt_ctl"), mainSense = loadCbIn("main_sense");
    const withEss = solveMain(base + essLoad, ctx);
    let feed = false;
    if (armed && stbySocEff > 1e-9) {
      if (!mainSense) feed = true;
      else if (S.stbyFeeding) feed = solveMain(base, ctx).V < handover + stbyHyst;
      else feed = withEss.V < handover;
    }
    let r;
    let essV;
    let stbyA = 0;
    if (feed) {
      r = solveMain(base, ctx);
      essV = Math.max(0, ocvStby(stbySocEff) - essLoad * stbyR);
      stbyA = -essLoad;
    } else {
      let chg = 0;
      if (armed && ctlPow && withEss.V >= handover && !F.stby_batt_flat && S.stbySoc < 1) chg = stbyK * (1 - S.stbySoc) * stbyAh;
      r = chg > 0 ? solveMain(base + essLoad + chg, ctx) : withEss;
      essV = r.V;
      stbyA = chg;
    }
    let testLamp = false;
    if (stbySw === "TEST") {
      const vt = ocvStby(stbySocEff) - stbyTestLoad * stbyR;
      testLamp = stbySocEff > 1e-9 && vt >= stbyLampV;
      stbyA = stbySocEff > 1e-9 ? -stbyTestLoad : 0;
    }
    if (feed !== S.stbyFeeding) emit("stby", { feeding: feed });
    S.stbyFeeding = feed;
    const mainV = r.V;
    if (!F.stby_batt_flat) S.stbySoc = clamp(S.stbySoc + (stbyA * dt) / (3600 * stbyAh), 0, 1);
    S.battSoc = clamp(S.battSoc + (r.battA * dt) / (3600 * battAh), 0, 1);

    // Overvoltage protection.
    if (altOn && mainV > overvolt) {
      S.ovTimer += dt;
      if (S.ovTimer >= ovTrip) {
        S.altTripped = true;
        S.ovTimer = 0;
        emit("alt_trip", { volts: Math.round(mainV * 10) / 10 });
      }
    } else S.ovTimer = 0;

    const mainPow = mainV >= devMin;
    const essPow = essV >= devMin;
    const avn1V = avn1Sw ? mainV : 0;
    const avn2V = avn2Sw ? mainV : 0;
    const avn1Pow = avn1V >= devMin;
    const avn2Pow = avn2V >= devMin;

    // what each breaker feeds: its bus live and the breaker IN (ELEC BUS 1 and 2 and X-FEED are the main bus here)
    const busLive = { ess: essPow, avn1: avn1Pow, avn2: avn2Pow, bus1: mainPow, bus2: mainPow, xfeed: mainPow };
    const feedMap = {};
    for (const c of CB_ROWS) { const on = !!busLive[c.bus] && cbIn(c.state_key); for (const l of c.loads) feedMap[l] = feedMap[l] || on; }
    const fed = (load, dflt) => (load in feedMap ? feedMap[load] : dflt);

    // GI 275 (2023+): its own battery keeps it alive in the air when ESS is lost.
    let gi275 = false;
    S.gi275Batt = false;
    if (variant === "2023+") {
      if (essPow) {
        S.gi275On = true;
        S.gi275Soc = Math.min(1, S.gi275Soc + dt / (gi275Min * 60));
        gi275 = true;
      } else if (S.gi275On && !env.onGround && S.gi275Soc > 0) {
        S.gi275Soc = Math.max(0, S.gi275Soc - dt / (gi275Min * 60));
        S.gi275Batt = true;
        gi275 = S.gi275Soc > 0;
      } else S.gi275On = false;
    }
    if (!gi275) S.gi275Menu.open = false;   // no power: its menu is gone

    // every avionics unit: the feed of its own breaker(s) (a load without a breaker row would keep its bus: none today)
    const pw = {
      pfd: fed("pfd", essPow) && !F.pfd,
      mfd: fed("mfd", avn2Pow) && !F.mfd,
      com1: fed("com1", essPow), com2: fed("com2", avn2Pow), nav1: fed("nav1", essPow), nav2: fed("nav2", avn2Pow),
      xpdr: fed("xpdr", avn2Pow), audio: fed("audio", avn2Pow), ap: fed("ap", avn2Pow),
      adc: fed("adc", essPow), ahrs: fed("ahrs", essPow), dme: fed("dme", avn1Pow), gps: fed("gps", essPow),
      // the engine and airframe unit (GEA 71: every engine and airframe sensor, IM 7-63), on both NAV 1 ENG breakers
      eng: fed("eng", essPow),
      radios: false,
      gi275,
      gi275Battery: S.gi275Batt,
      flapsMotor: fed("flaps", mainPow),
      starter: starterOn && mainV > starterMinV,
      fuelPump: isOn("fuel.pump") && fed("fuel_pump", mainPow),
      lights: {
        beacon: isOn("lights.beacon") && fed("beacon", mainPow), land: isOn("lights.land") && fed("land", mainPow),
        taxi: isOn("lights.taxi") && fed("taxi", mainPow), nav: isOn("lights.nav") && fed("nav_lts", mainPow),
        strobe: isOn("lights.strobe") && fed("strobe", mainPow),
      },
      pitotHeat: isOn("elec.pitot_heat") && fed("pitot_heat", mainPow),
    };
    pw.radios = pw.com1 || pw.com2 || pw.nav1 || pw.nav2;

    // --- fuel supply and engine ---
    const sel = S.sw["fuel.selector"];
    const lUse = S.fuelL > unusable + 1e-9;
    const rUse = S.fuelR > unusable + 1e-9;
    const tankOk = sel === "LEFT" ? lUse : sel === "RIGHT" ? rUse : lUse || rUse;
    const supply = S.sw["fuel.shutoff"] === "ON" && tankOk;
    const hobbs0 = S.eng.hobbs_h;
    // a crash of the flight model (header: decision ق97) stops the engine for as long as it lasts; it starts and ends with
    // the env, at real steps only (as the ELT's switch)
    if (dt > 0) {
      const cause = typeof env.crash_cause === "string" && env.crash_cause ? env.crash_cause : env.crashed === true ? "crash" : null;
      if (cause && !S.crash && (S.eng.running || S.eng.rpm > 0)) emit("stop", { reason: "crash", cause });
      S.crash = cause;
    }
    if (S.crash) S.eng.running = false;
    const evs = E.step(S.eng, {
      throttle: S.sw["eng.throttle"], mixture: S.sw["eng.mixture"], mags: S.sw["eng.mags"],
      starter: pw.starter && !S.crash ? clamp(mainV / battNomV, 0, starterVMax) : 0,
      supply, auxPump: pw.fuelPump, lineFuel: S.lineGal > 0, edpFail: F.eng_pump,
      failEngine: F.engine || !!S.crash, roughL: F.mag_left_rough, roughR: F.mag_right_rough,
      tas_ms: env.tas_ms, rho: env.rho, oat_c: env.oat_c, rnd: dt > 0 ? rng.next : null,
    }, dt);
    if (S.crash) {
      // the wreck's engine does not turn: a struck propeller, a broken mount (no windmilling in the wind, no cranking)
      Object.assign(S.eng, { rpm: 0, running: false, cranking: false, power_hp: 0, mapFrac: 1 });
      S.eng.thrust_n = E.propThrust(0, env.tas_ms, env.rho > 0 ? env.rho : RHO0);
    }
    for (const e of evs) emit(e.kind, e.reason ? { reason: e.reason } : e.warm !== undefined ? { warm: e.warm } : undefined);
    // the hour meter is fed through WARN; the still aircraft of the cockpit's «explore» view (env.held, sim/loop.js hold) flies
    // no hour and burns no fuel: its engine runs as it stood
    if (!loadCbIn("hobbs") || env.held) S.eng.hobbs_h = hobbs0;

    // --- ELT impact switch (header: decision ق68) ---
    // the switch closes once per impact (ق97): only its closing starts the ELT, and the closing is used up in any mode
    const eltMode = S.sw["elt.mode"];
    const eltHit = dt > 0 && Number(env.impact_g) >= eltAutoG;
    if (eltMode === "RESET") S.eltAuto = false;
    else if (eltHit && !S.eltG && eltMode === "AUTO" && !S.eltAuto) { S.eltAuto = true; emit("elt", { on: true, why: "impact" }); }
    if (dt > 0) S.eltG = eltHit;

    // --- cabin heat and fresh air (IM 7-57): CABIN HT lets in air heated by the exhaust shroud (so only with the engine running),
    // CABIN AIR fresh outside air; most heat with HT out and AIR in. The cabin follows the air let in (game values sys.cabin_*)
    if (dt > 0) {
      if (!Number.isFinite(S.cabinC)) S.cabinC = oatOf(env);   // the first real step: the outside air of the caller's env
      S.cabinC += (cabinTarget() - S.cabinC) * (1 - Math.exp(-dt / cabinTau));
    }

    // the still aircraft takes nothing out of its tanks, but the line behind a closed valve still runs dry: shutoff OFF stops its engine too
    const burn = (S.eng.ff_gph * dt) / 3600, gal = env.held ? 0 : burn;
    if (S.eng.fuelPressure) {
      S.lineGal = lineFull;
      if (gal > 0) {
        if (sel === "LEFT" || (sel === "BOTH" && lUse && !rUse)) S.fuelL = Math.max(unusable, S.fuelL - gal);
        else if (sel === "RIGHT" || (sel === "BOTH" && rUse && !lUse)) S.fuelR = Math.max(unusable, S.fuelR - gal);
        else { S.fuelL = Math.max(unusable, S.fuelL - gal / 2); S.fuelR = Math.max(unusable, S.fuelR - gal / 2); }
      }
    } else if (burn > 0 && S.lineGal > 0) S.lineGal = Math.max(0, S.lineGal - burn);
    S.lowL = S.fuelL < lowFuelGal ? S.lowL + dt : 0;
    S.lowR = S.fuelR < lowFuelGal ? S.lowR + dt : 0;

    // --- vacuum (2017-2022 only) ---
    const vac = variant === "2017-2022" ? (F.vacuum ? 0 : vacReg * Math.min(1, S.eng.rpm / vacFull)) : null;

    // --- flaps motor ---
    const cmd = Number(S.sw["ctl.flaps_cmd"]) || 0;
    const wasMoving = S.flapsMoving;
    if (pw.flapsMotor && Math.abs(S.flaps - cmd) > 1e-9) {
      const d = cmd - S.flaps;
      const stepDeg = flapsRate * dt;
      S.flaps = Math.abs(d) <= stepDeg ? cmd : S.flaps + Math.sign(d) * stepDeg;
      S.flapsMoving = S.flaps !== cmd;
      if (S.flaps === cmd && dt > 0) emit("flaps", { deg: cmd });
    } else S.flapsMoving = false;
    if (wasMoving && !S.flapsMoving && !pw.flapsMotor) emit("flaps", { deg: Math.round(S.flaps * 10) / 10, stopped: "power" });

    // --- autopilot power (the simple logic; with the avionics the AFCS disconnects itself) ---
    if (!av) {
      if (S.ap.on && !pw.ap) { S.ap.on = false; emit("ap_disc", { reason: "power" }); }
      if (S.ap.fd && (!pw.ap || !pw.pfd)) { S.ap.fd = false; S.ap.on = false; S.ap.lmode = "ROL"; S.ap.vmode = "PIT"; }
    }
    const elev = Number(env.ap_elev) || 0;
    S.ptTimer = apOn && Math.abs(elev) > ptForce ? S.ptTimer + dt : 0;

    // --- manual electric trim: both halves the same way (CRG p117), AP power, TRIM INT not held. With the avionics
    // the AFCS gives the command (out.ap.trim_cmd: it also needs its preflight test passed, and disconnects the AP);
    // the systems move the trim wheel at sys.met_trim_rate either way ---
    let metCmd;
    if (av) metCmd = pw.ap ? Math.sign(Number(av.out.ap && av.out.ap.trim_cmd) || 0) : 0;
    else {
      const ml = S.sw["ap.met_l"];
      const metWay = ml === S.sw["ap.met_r"] ? (ml === "NOSE UP" ? 1 : ml === "NOSE DN" ? -1 : 0) : 0;
      metCmd = metWay && pw.ap && !S.held["ap.disc"] ? metWay : 0;
      if (metCmd !== S.metCmd) emit("trim", { cmd: metCmd });
    }
    S.metCmd = metCmd;
    if (metCmd) {
      const tp = ctl("ctl.trim").positions;
      S.sw["ctl.trim"] = clamp((Number(S.sw["ctl.trim"]) || 0) + metCmd * metRate * dt, tp.min, tp.max);
      if (!av && S.ap.on) { S.ap.on = false; emit("ap_disc", { reason: "met" }); }
    }

    // --- autotrim (ق96): the autopilot's trim servo, env.ap_trim (-1..1, + = nose up; sim/autopilot.js through the loop), moves
    // the trim wheel at sys.met_trim_rate per unit of command (the trim motor's one speed, apsv.autotrim_thresh's row) while the
    // autopilot is engaged and its trim motor works; autotrimHeld says what stops it ---
    const apTrim = clamp(Number(env.ap_trim) || 0, -1, 1);
    const atHeld = apTrim ? autotrimHeld(metCmd, pw) : null;
    const atRate = apTrim && !atHeld ? apTrim * metRate : 0;
    if (atRate) {
      const tp = ctl("ctl.trim").positions;
      S.sw["ctl.trim"] = clamp((Number(S.sw["ctl.trim"]) || 0) + atRate * dt, tp.min, tp.max);
    }

    // --- flash timers ---
    for (const id of Object.keys(S.flash)) {
      S.flash[id] -= dt;
      if (S.flash[id] <= 0) delete S.flash[id];
    }

    // --- annunciations (in the order of annun.list) ---
    // the oil, vacuum and fuel ones come from sensors read by the engine unit (no unit: no annunciation, IM 7-63); PITCH TRIM's
    // power is the WARN breaker's (Supplement 3 p.S3-6)
    const act = {
      "OIL PRESSURE": pw.eng && S.eng.oilP <= oilAnnun,
      "LOW VACUUM": pw.eng && vac != null && vac < vacLow,
      "LOW FUEL L": pw.eng && S.lowL >= lowFuelDelay,
      "LOW FUEL R": pw.eng && S.lowR >= lowFuelDelay,
      "LOW VOLTS": mainV < lowVolts,
      "PITCH TRIM": S.ptTimer >= ptDelay && fed("ap_warn", mainPow),
      "HIGH VOLTS": mainV > overvolt,
      "STBY BAT": feed,
    };
    const annun = annunList.filter((n) => act[n]);
    if (prev) {
      for (const n of annun) if (!prev.annun.includes(n)) emit("annun", { name: n, on: true });
      for (const n of prev.annun) if (!annun.includes(n)) emit("annun", { name: n, on: false });
    }

    S.d = {
      mainV, essV, avn1V, avn2V, avn1A: avnA.avn1, avn2A: avnA.avn2, battA: r.battA, stbyA, altA: r.altA, loadA: base + (feed ? 0 : essLoad),
      altOnline: altOn, stbyFeeding: feed, testLamp, pw, vac, annun, supply, txHeld, feed: feedMap,
      autotrim: { cmd: apTrim, rate: atRate, held: atHeld },
    };
  }

  // ---- out (built from S only, so restore() reproduces it) ----
  const out = { events };
  // a load's feed at the last derived step (out.feed); a load without a breaker row: dflt
  const fedIn = (d, load, dflt) => (d && d.feed && load in d.feed ? !!d.feed[load] : dflt);
  function lampsNow(d) {
    const pw = d.pw;
    const lamps = {};
    // the ELT annunciator in the middle of its rocker lights while the ELT transmits (IM 7-68); its lamp is the "ELT warning"
    // load of the WARN breaker (IM 7-46; that this load is the lamp is inferred)
    if (eltTx() && fedIn(d, "elt_warn", d.mainV >= devMin)) lamps.elt = true;
    if (av) {
      // the audio panel's and the AFCS's lamps are the avionics' (radios, AFCS); the systems keep BACKUP and the press flash
      if (pw.pfd && S.sw["disp.backup"] === "ON") lamps.display_backup = true;
      for (const id of Object.keys(S.flash)) {
        const c = ctlById.get(id);
        if (c && keyPowered(c.state_key, pw)) lamps[id] = true;
      }
      return { ...lamps, ...(av.out.lamps || {}) };
    }
    if (pw.audio) {
      if (S.sw["audio.mic"] === "COM1") lamps.aud_com1 = true;
      if (S.sw["audio.mic"] === "COM2") lamps.aud_com2 = true;
      // the audio panel's ON/OFF keys light while ON; a COM receive key also while its radio is the MIC one (it is heard)
      for (const c of AUDIO_TOGGLES) if (S.sw[c.state_key] === "ON" || (c.state_key === "audio.com1" && lamps.aud_com1) || (c.state_key === "audio.com2" && lamps.aud_com2)) lamps[c.id] = true;
    }
    if (pw.ap) {
      if (S.ap.on) lamps.afcs_ap = true;
      if (S.ap.fd) {
        lamps.afcs_fd = true;
        if (S.ap.lmode === "HDG") lamps.afcs_hdg_mode = true;
        if (S.ap.vmode === "ALT") lamps.afcs_alt = true;
        if (S.ap.vmode === "VS") lamps.afcs_vs = true;
      }
    }
    if (pw.pfd && S.sw["disp.backup"] === "ON") lamps.display_backup = true;
    for (const id of Object.keys(S.flash)) {
      const c = ctlById.get(id);
      if (c && keyPowered(c.state_key, pw)) lamps[id] = true;
    }
    return lamps;
  }
  function keyPowered(k, pw) {
    if (k.startsWith("ap.")) return pw.ap;
    if (k.startsWith("audio.")) return pw.audio;
    if (k.startsWith("pfd.") || k.startsWith("fms.")) return pw.pfd;
    if (k.startsWith("mfd.")) return pw.mfd;
    if (k.startsWith("xpdr.")) return pw.xpdr;
    if (k.startsWith("radio.")) return pw.radios;
    return true;
  }
  const oatOf = (env) => (env && Number.isFinite(env.oat_c) ? env.oat_c : ENV_DEFAULT.oat_c);
  // the temperature the cabin tends to: the outside air, plus the heater's rise (HT knob, engine running) less what fresh air cancels
  function cabinTarget() {
    const heat = clamp(Number(S.sw["air.cabin_heat"]) || 0, 0, 1), fresh = clamp(Number(S.sw["air.cabin_air"]) || 0, 0, 1);
    return oatOf(S.env) + cabinRise * heat * (S.eng.running ? 1 : 0) * (1 - cabinMix * fresh);
  }
  // the GI 275's baro unit and setting in that unit, its menu (items, the highlighted one) and its battery charge for the menu
  function gi275View() {
    const M = S.gi275Menu, inhg = S.nav.gi / 100;
    return { unit: S.gi275Unit, hpa: Math.round(inhg * HPA_PER_INHG), menu: M.open ? { items: GI275_MENU.slice(), item: M.item } : null, batt_pct: Math.round(S.gi275Soc * 100) };
  }
  // What stops the autotrim (ق96), or null when it runs: the manual electric trim running (it disconnects the AP, IM S3-11), no
  // AUTO PILOT power, AP DISC / TRIM INT held (CRG p113: power is removed from the trim motor), the pitch trim failed (PTRM,
  // CRG p117), the AFCS failed (AP and MET unavailable, CRG p117), the AP not engaged (the automatic trim is the autopilot's,
  // CRG p113 «Overpowering»), CWS held (the servos let go; the CRG does not say it of the trim: our choice, ق96). With the
  // avionics these are the AFCS's own (out.ap.trim_interrupt, on, cws, met.available: the trim motor's availability)
  function autotrimHeld(metCmd, pw) {
    const A = av ? av.out.ap || {} : null;
    if (metCmd) return "met";
    if (!pw.ap) return "power";
    if (A ? A.trim_interrupt : S.held["ap.disc"]) return "interrupt";
    if (S.fail.afcs_trim) return "trim_fail";
    if (S.fail.afcs_system) return "system";
    if (!(A ? A.on : S.ap.on)) return "ap_off";
    if (A ? A.cws : S.held["ap.cws"]) return "cws";
    if (A && !(A.met && A.met.available)) return "unavailable";
    return null;
  }
  // the ELT transmits: switched ON, or started by its impact switch on AUTO (not while RESET is held)
  const eltTx = () => S.sw["elt.mode"] === "ON" || (!!S.eltAuto && S.sw["elt.mode"] !== "RESET");
  // the flight controls' commands (header: decision ق67)
  function ctlOut() {
    const ax = (k, n) => { const a = S.sw[k]; return Array.from({ length: n }, (_, i) => clamp(Number(Array.isArray(a) ? a[i] : 0) || 0, -1, 1)); };
    const [pitch, roll] = ax("ctl.yoke", 2);
    const [rud, bl0, br0] = ax("ctl.pedals", 3);
    const park = S.sw["ctl.park"] === "SET";
    const bl = park ? 1 : Math.max(0, bl0), br = park ? 1 : Math.max(0, br0);
    const ground = S.env.onGround !== false;
    const steer = ground ? clamp(rud * steerPedal + (br - bl) * (steerMax - steerPedal), -steerMax, steerMax) : 0;
    return { elevator: pitch, aileron: roll, rudder: rud, brake_l: bl, brake_r: br, park, steer_deg: steer };
  }
  // the propeller's thrust (N, + forward) and the torque it absorbs (N·m, + while the engine drives it) for the flight model
  // (ق96): sim/engine.js propThrust / propTorque at this step's RPM, the env's TAS and density (the same arguments engine.step
  // gives propThrust, so thrust_n has the bits of the engine state's), as trim.js computes them
  function propNow() {
    const rho = S.env.rho > 0 ? S.env.rho : RHO0;
    return { thrust_n: E.propThrust(S.eng.rpm, S.env.tas_ms, rho), torque_nm: E.propTorque(S.eng.rpm, S.env.tas_ms, rho) };
  }
  function writeOut() {
    const d = S.d;
    const e = S.eng;
    const pr = propNow();
    out.elec = {
      mainV: d.mainV, essV: d.essV, avn1V: d.avn1V, avn2V: d.avn2V, avn1A: d.avn1A || 0, avn2A: d.avn2A || 0, battA: d.battA, stbyA: d.stbyA,
      altA: d.altA, loadA: d.loadA, battSoc: S.battSoc, stbySoc: S.fail.stby_batt_flat ? 0 : S.stbySoc,
      altOnline: d.altOnline, stbyFeeding: d.stbyFeeding, testLamp: d.testLamp,
    };
    out.pwr = deep(d.pw);
    // what the engine indication reads: nothing valid without the engine unit (red X); the bus volts through their own
    // sense lines, M at the WARN breaker and E at NAV 1 ENG on ESS (IM 7-49): a pulled breaker reads 0
    out.eis = { valid: !!d.pw.eng, mainV: fedIn(d, "main_volts", true) ? d.mainV : 0, essV: fedIn(d, "ess_volts", true) ? d.essV : 0 };
    out.eng = {
      running: e.running, cranking: e.cranking, rpm: e.rpm, ff_gph: e.ff_gph, oilP: e.oilP,
      oilT_f: e.oilT_f, cht_f: e.cht_f, egt_f: e.egt_f, mapFrac: e.mapFrac, power_hp: e.power_hp,
      hobbs_h: e.hobbs_h, primed: e.primed, flooded: e.flooded, starved: e.starved,
      thrust_n: pr.thrust_n, torque_nm: pr.torque_nm, prime_s: e.W,
    };
    out.fuel = {
      l_gal: S.fuelL, r_gal: S.fuelR, pressureOk: e.fuelPressure,
      l_usable_gal: Math.max(0, S.fuelL - unusable), r_usable_gal: Math.max(0, S.fuelR - unusable),
      // fuel can flow to the engine: the shutoff valve ON and the selected tank (or one of BOTH) with usable fuel (B6)
      supply: !!(S.d && S.d.supply),
    };
    out.vac_inhg = d.vac;
    out.flaps_deg = S.flaps;
    out.cabin = { temp_c: Number.isFinite(S.cabinC) ? S.cabinC : oatOf(S.env), target_c: cabinTarget(), heating: !!S.eng.running && (Number(S.sw["air.cabin_heat"]) || 0) > 0 };
    out.flapsMoving = S.flapsMoving;
    out.trim = Number(S.sw["ctl.trim"]) || 0;
    // the autotrim of this step (ق96): the command it was given (env.ap_trim), the rate it moved the trim wheel at (1/s, + nose up)
    // and what held it (null: it ran, or there was no command)
    out.autotrim = d.autotrim ? { ...d.autotrim } : { cmd: 0, rate: 0, held: null };
    out.alt_static = S.sw["air.alt_static"] === "ON";
    out.ctl = ctlOut();
    out.elt = { transmitting: eltTx(), triggered: !!S.eltAuto };
    out.crash = S.crash ? { cause: S.crash } : null;   // ق97: the flight model's crash the engine is stopped by
    out.annun = d.annun.slice();
    out.feed = { ...(d.feed || {}) };
    if (av) {
      // views of the avionics' out (displays.js, ui.js and main.js read these names); out.av = the whole of it
      const A = av.out;
      const R = A.radio || {};
      const N = A.nav || {};
      out.av = A;
      out.radio = { ...R, tx: !!(R.tx && R.tx.on), tx_com: R.tx && R.tx.on ? R.tx.com : null };
      // the AFCS's own out.ap (it already carries the Phase 3 names lmode/vmode/hdg_bug_deg/...), and the three names the
      // PFD's status box reads: the armed lateral and vertical modes and the altitude ALT holds
      const ap = A.ap || {};
      const va = ap.vert && Array.isArray(ap.vert.armed) ? ap.vert.armed : [];
      out.ap = {
        ...ap, armed_l: (ap.lat && ap.lat.armed) || null, armed_v: va.length ? va.join(" ") : null,
        alt_ref_ft: ap.vert && ap.vert.active === "ALT" && Number.isFinite(ap.alt_ref) ? ap.alt_ref : null,
      };
      out.nav = {
        baro_inhg: N.baro_inhg, sb_baro_inhg: S.nav.sb / 100, gi275_baro_inhg: S.nav.gi / 100, gi275: gi275View(),
        crs_deg: Number.isFinite(N.crs_deg) ? N.crs_deg : null,
        cdi_src: N.cdi ? N.cdi.source : null, cdi_dots: N.cdi && Number.isFinite(N.cdi.dev_dots) ? N.cdi.dev_dots : null,
      };
      out.disp = { reversion: !!A.reversion };
    } else {
      out.radio = {
        com_active: S.radio.com[0] / 1000, com_stby: S.radio.com[1] / 1000,
        nav_active: S.radio.nav[0] / 1000, nav_stby: S.radio.nav[1] / 1000,
        mic: S.sw["audio.mic"], tx: d.txHeld && d.pw.com1,
        com_vol: Number(S.sw["radio.com_vol"]) || 0, nav_vol: Number(S.sw["radio.nav_vol"]) || 0,
      };
      out.ap = {
        on: S.ap.on, fd: S.ap.fd, lmode: S.ap.lmode, vmode: S.ap.vmode, hdg_bug_deg: S.ap.hdg,
        alt_sel_ft: S.ap.altSel, vs_fpm: S.ap.vs, alt_hold_ft: S.ap.altHold, pitch_ref_deg: S.ap.pitchRef,
        trim_cmd: S.metCmd || 0, cws: S.ap.on && !!S.held["ap.cws"],
      };
      out.nav = { baro_inhg: S.nav.baro / 100, sb_baro_inhg: S.nav.sb / 100, gi275_baro_inhg: S.nav.gi / 100, gi275: gi275View(), crs_deg: S.nav.crs };
      out.disp = { reversion: S.sw["disp.backup"] === "ON" || !d.pw.mfd || S.fail.pfd };
    }
    out.lamps = lampsNow(d);
    out.fail = { ...S.fail };
    out.t = S.t;
  }

  // ---- the avionics: their env, their power, one step, and what the systems take back ----
  // env (docs/flight-contract.md, Phase 3b): the caller's flight state, with the parked defaults of HOME where a value is
  // absent; the annunciations, the engine (EIS) and the ELT come from the systems.
  function avEnv() {
    const g = S.envGiven || {};
    const e = S.env;
    const has = (k) => typeof g[k] === "number" && Number.isFinite(g[k]);
    const num = (k, dflt) => (has(k) ? g[k] : dflt);
    const tasMs = num("tas_ms", 0);
    const rho = Number.isFinite(e.rho) && e.rho > 0 ? e.rho : ENV_DEFAULT.rho;
    const tasKt = num("tas_kt", tasMs / KT);
    const hdg = num("hdg_deg", HOME.hdg);
    const alt = num("alt_ft", HOME.elev);
    const eng = S.eng;
    const engOk = !S.d || !!S.d.pw.eng;
    const o = {
      t: num("t", S.t), x_m: num("x_m", HOME.x), z_m: num("z_m", HOME.z), alt_ft: alt, palt_ft: num("palt_ft", alt),
      ias_kt: num("ias_kt", tasKt * Math.sqrt(rho / ENV_DEFAULT.rho)), tas_kt: tasKt, gs_kt: num("gs_kt", tasKt),
      vs_fpm: num("vs_fpm", 0), hdg_deg: hdg, trk_deg: num("trk_deg", hdg), pitch_deg: num("pitch_deg", 0), roll_deg: num("roll_deg", 0),
      onGround: typeof g.onGround === "boolean" ? g.onGround : e.onGround !== false, oat_c: Number.isFinite(e.oat_c) ? e.oat_c : ENV_DEFAULT.oat_c,
      wind_dir: num("wind_dir", null), wind_kt: num("wind_kt", null), g_load: num("g_load", 1),
      traffic: Array.isArray(envArrays.traffic) ? envArrays.traffic : [],
      annun: S.d ? S.d.annun.slice() : [],
      // without the engine unit no engine number reaches the displays (only whether the starter turns, for the PFD's strip)
      eng: engOk ? { valid: true, rpm: eng.rpm, ff_gph: eng.ff_gph, egt_f: eng.egt_f, cht_f: eng.cht_f, oilT_f: eng.oilT_f, cranking: !!eng.cranking, running: !!eng.running }
        : { valid: false, cranking: !!eng.cranking, running: !!eng.running },
      eltTransmitting: eltTx(),
    };
    for (const k of ["ap_elev", "ap_ail"]) if (has(k)) o[k] = g[k];
    for (const k of ["ahrsValid", "adcValid", "interrogated", "held"]) if (typeof g[k] === "boolean") o[k] = g[k];
    if (Array.isArray(envArrays.radioMessages)) o.radioMessages = envArrays.radioMessages;
    if (Array.isArray(envArrays.messages)) o.messages = envArrays.messages;
    // the checklist file (sim/checklists.js buildChecklists: the page hands it over once the subscriber's texts are loaded)
    if (envArrays.checklists && typeof envArrays.checklists === "object") o.checklists = envArrays.checklists;
    return o;
  }
  // pwr: each unit's feed (with its failure), the PFD/MFD failures by name, and the BACKUP switch (a latching button)
  function avPwr() {
    const pw = S.d.pw;
    const o = {};
    for (const u of AV_UNITS) o[u] = !!pw[u];
    o.fail = { pfd: !!S.fail.pfd, mfd: !!S.fail.mfd };
    o.backup = S.sw["disp.backup"] === "ON";
    return o;
  }
  function avStep(dt) {
    av.step(dt, avEnv(), avPwr());
    // what happened in this step (each one once: an input's own sounds/events come back in the next step's out)
    for (const e of av.out.events || []) { const { t, kind, ...rest } = e; emit(kind, { ...rest, av: true }); }
    // the autopilot disconnect horn is powered through WARN (Supplement 3 p.S3-11)
    const horn = fedIn(S.d, "ap_warn", true);
    for (const s of av.out.sounds || []) { const { t, kind, ...rest } = s; if (kind === "ap_disconnect" && !horn) continue; emit("sound", { ...rest, sound: kind }); }
    avBack();
  }
  // The audio panel's keys and the volume knobs are the avionics' (their lamps show it): while the unit that takes them has
  // power, their switch position follows it (a key it refused, or one moved without power, shows what the unit keeps).
  // Without power a key moves freely and nothing happens.
  function avBack() {
    const A = av.out.audio;
    if (A && A.powered && A.sel) {
      for (const [k, n] of AUDIO_SEL) if (k in S.sw && typeof A.sel[n] === "boolean") S.sw[k] = A.sel[n] ? "ON" : "OFF";
      if (A.sel.mic === "COM1" || A.sel.mic === "COM2") S.sw["audio.mic"] = A.sel.mic;
    }
    const R = av.out.radio;
    const pw = S.d.pw;
    if (R && (pw.pfd || pw.mfd)) {
      const bc = R.tune && R.tune.com === "COM2" ? R.com2 : R.com1;
      const bn = R.tune && R.tune.nav === "NAV2" ? R.nav2 : R.nav1;
      if (bc && bc.powered && Number.isFinite(bc.vol) && "radio.com_vol" in S.sw) S.sw["radio.com_vol"] = bc.vol;
      if (bn && bn.powered && Number.isFinite(bn.vol) && "radio.nav_vol" in S.sw) S.sw["radio.nav_vol"] = bn.vol;
    }
  }

  function step(dt, env) {
    if (env) {
      S.env = pickEnv(env);
      S.envGiven = pick(env);
      envArrays = { traffic: env.traffic, radioMessages: env.radioMessages, messages: env.messages, checklists: env.checklists };
    }
    const d = Math.max(0, Number(dt) || 0);
    const n = Math.max(1, Math.ceil(d / SUBSTEP - 1e-9));
    const h = d / n;
    for (let i = 0; i < n; i++) substep(h);
    if (av) avStep(d);
    writeOut();
    return out;
  }
  // after an input: the derived values now, the avionics told this instant's power (a step of 0 s), then the input itself
  // forwarded to them (fwd), then out
  function commit(fwd) {
    substep(0);
    if (av) {
      avStep(0);
      if (fwd) { fwd(); avBack(); }
    }
    writeOut();
  }
  const refresh = () => commit(null);
  // forward one input to the avionics when data/avionics.json routes its state key
  // A knob or key on a display bezel (its row's unit pfd or mfd) is read by that display unit: without its power it moves and
  // does nothing (decision ق37). Called by its control id; a bare state key (shared by both bezels) is not gated here. The
  // AFCS keys on the MFD bezel keep their own rule (sim/afcs.js: they need either display).
  function bezelDead(key) {
    const own = ctlById.get(key);
    if (!own || (own.unit !== "pfd" && own.unit !== "mfd") || String(own.state_key || "").startsWith("ap.key_")) return false;
    return !!(S.d && S.d.pw) && !S.d.pw[own.unit];
  }
  function fwdOf(kind, k, arg) {
    if (!avRoute(k)) return null;
    return () => av.input(kind, k, arg);
  }

  // ---- inputs ----
  function freqTurn(pair, idx, clicks, range, stepK, outer) {
    const f = pair[idx];
    let mhz = Math.floor(f / 1000);
    let khz = f - mhz * 1000;
    const lo = Math.floor(range[0] / 1000);
    const hi = Math.floor(range[1] / 1000);
    if (outer) mhz = lo + mod(mhz - lo + clicks, hi - lo + 1);
    else khz = mod(Math.round(khz / stepK) + clicks, Math.round(1000 / stepK)) * stepK;
    pair[idx] = clamp(mhz * 1000 + khz, range[0], range[1]);
  }

  // the simple logic of the knobs (without the avionics; the single radio of this logic is radio 1, COM1/NAV1 on ESS)
  function driveTurn(k, clicks) {
    const pw = S.d.pw;
    switch (k) {
      case "radio.com_outer": if (pw.com1) freqTurn(S.radio.com, 1, clicks, comRange, comStep, true); break;
      case "radio.com_inner": if (pw.com1) freqTurn(S.radio.com, 1, clicks, comRange, comStep, false); break;
      case "radio.nav_outer": if (pw.nav1) freqTurn(S.radio.nav, 1, clicks, navRange, navStep, true); break;
      case "radio.nav_inner": if (pw.nav1) freqTurn(S.radio.nav, 1, clicks, navRange, navStep, false); break;
      case "nav.baro": if (pw.pfd || pw.mfd) S.nav.baro = clamp(S.nav.baro + clicks * baroStep, baroRange[0], baroRange[1]); break;
      case "nav.sb_baro": S.nav.sb = clamp(S.nav.sb + clicks * baroStep, baroRange[0], baroRange[1]); break;
      case "nav.gi275_baro":
        if (!pw.gi275) break;
        if (S.gi275Menu.open) S.gi275Menu.item = mod(S.gi275Menu.item + clicks, GI275_MENU.length);   // the menu: the knob scrolls it
        else if (S.gi275Unit === "HPA") S.nav.gi = clamp(((Math.round((S.nav.gi / 100) * HPA_PER_INHG) + clicks * baroStepHpa) / HPA_PER_INHG) * 100, baroRange[0], baroRange[1]);
        else S.nav.gi = clamp(S.nav.gi + clicks * baroStep, baroRange[0], baroRange[1]);
        break;
      case "nav.crs": if (pw.pfd || pw.mfd) S.nav.crs = 1 + mod(S.nav.crs - 1 + clicks, 360); break;
      case "ap.hdg_bug": if (pw.pfd || pw.mfd) S.ap.hdg = 1 + mod(S.ap.hdg - 1 + clicks, 360); break;
      case "ap.alt_sel": if (pw.pfd || pw.mfd) S.ap.altSel = clamp(S.ap.altSel + clicks * altSelStep, altSelLo, altSelHi); break;
      case "ap.alt_sel_outer": if (pw.pfd || pw.mfd) S.ap.altSel = clamp(S.ap.altSel + clicks * altSelOuter, altSelLo, altSelHi); break;
      default: break; // the other encoders (FMS): their count moves; the avionics act on it
    }
  }

  function apDefaults() {
    S.ap.lmode = "ROL";
    S.ap.vmode = "PIT";
    S.ap.pitchRef = clamp(Math.round((Number(S.env.pitch_deg) || 0) / pitchStep) * pitchStep, pitchLo, pitchHi);
  }
  function fdOn() {
    if (!S.ap.fd) { S.ap.fd = true; apDefaults(); }
  }

  function onPress(k) {
    const pw = S.d.pw;
    const env = S.env;
    switch (k) {
      case "radio.com_swap": if (pw.com1) S.radio.com.reverse(); break;
      case "radio.nav_swap": if (pw.nav1) S.radio.nav.reverse(); break;
      case "nav.gi275_baro": {   // the GI 275 knob's push: opens its menu; in the menu, picks the highlighted item
        if (!pw.gi275) break;
        const M = S.gi275Menu;
        if (!M.open) { M.open = true; M.item = 0; emit("gi275_menu", { open: true }); break; }
        const it = GI275_MENU[M.item];
        if (it === "BARO UNITS") S.gi275Unit = S.gi275Unit === "HPA" ? "IN" : "HPA";
        M.open = false;
        emit("gi275_menu", { open: false, picked: it, unit: S.gi275Unit });
        break;
      }
      case "ap.hdg_bug":
        if ((pw.pfd || pw.mfd) && Number.isFinite(env.hdg_deg)) S.ap.hdg = 1 + mod(Math.round(env.hdg_deg) - 1, 360);
        break;
      case "ap.key_ap":
        if (!pw.ap) break;
        if (S.ap.on) { S.ap.on = false; emit("ap", { on: false }); }
        else { fdOn(); S.ap.on = true; emit("ap", { on: true }); }
        break;
      case "ap.disc":
        if (S.ap.on) { S.ap.on = false; emit("ap_disc", { reason: "key" }); }
        break;
      case "ap.cws":                      // CRG p19: with the FD off, CWS turns it on (ROL, PIT); held = hand flying
        if (pw.ap && !S.ap.fd) fdOn();
        break;
      case "ap.key_fd":
        if (!pw.ap || S.ap.on) break;
        if (S.ap.fd) { S.ap.fd = false; S.ap.lmode = "ROL"; S.ap.vmode = "PIT"; } else fdOn();
        break;
      case "ap.key_hdg_mode":
        if (!pw.ap) break;
        if (S.ap.fd && S.ap.lmode === "HDG") S.ap.lmode = "ROL";
        else { fdOn(); S.ap.lmode = "HDG"; }
        break;
      case "ap.key_alt":
        if (!pw.ap) break;
        if (S.ap.fd && S.ap.vmode === "ALT") S.ap.vmode = "PIT";
        else {
          fdOn();
          S.ap.vmode = "ALT";
          S.ap.altHold = clamp(Math.round((Number(env.alt_ft) || 0) / altStep) * altStep, altSelLo, altSelHi);
        }
        break;
      case "ap.key_vs":
        if (!pw.ap) break;
        if (S.ap.fd && S.ap.vmode === "VS") S.ap.vmode = "PIT";
        else {
          fdOn();
          S.ap.vmode = "VS";
          S.ap.vs = clamp(Math.round((Number(env.vs_fpm) || 0) / vsStep) * vsStep, -vsMax, vsMax);
        }
        break;
      case "ap.key_up":
      case "ap.key_dn": {
        if (!pw.ap || !S.ap.fd) break;
        const sgn = k === "ap.key_up" ? 1 : -1;
        if (S.ap.vmode === "VS") S.ap.vs = clamp(S.ap.vs + sgn * vsStep, -vsMax, vsMax);
        else if (S.ap.vmode === "ALT") S.ap.altHold = clamp(S.ap.altHold + sgn * altStep, altSelLo, altSelHi);
        else S.ap.pitchRef = clamp(Math.round((S.ap.pitchRef + sgn * pitchStep) * 1000) / 1000, pitchLo, pitchHi);
        break;
      }
      default: break;
    }
  }

  // the end of a press the systems act on: CWS released = the references follow the aircraft (closest logical behaviour,
  // confirmed:false in the controls file)
  function onRelease(k) {
    const env = S.env;
    if (k !== "ap.cws" || !S.ap.fd) return;
    if (S.ap.vmode === "VS") S.ap.vs = clamp(Math.round((Number(env.vs_fpm) || 0) / vsStep) * vsStep, -vsMax, vsMax);
    else if (S.ap.vmode === "ALT") S.ap.altHold = clamp(Math.round((Number(env.alt_ft) || 0) / altStep) * altStep, altSelLo, altSelHi);
    else S.ap.pitchRef = clamp(Math.round((Number(env.pitch_deg) || 0) / pitchStep) * pitchStep, pitchLo, pitchHi);
  }

  function set(key, value) {
    const k = resolve(key);
    const c = ctl(k);
    const pos = c.positions;
    let val = value;
    if (c.type === "display") throw new Error(`systems: ${k} is a display`);
    if (c.counter) throw new Error(`systems: ${k} is a key: use press()/release()`);
    if (pos && pos.encoder) {
      turn(k, (Number(value) || 0) - (Number(S.sw[k]) || 0));
      return S.sw[k];
    }
    if (Array.isArray(pos)) {
      const hit = pos.find((p) => p === val || (typeof p === "number" && Number(val) === p));
      if (hit === undefined) throw new Error(`systems: ${k} has no position ${JSON.stringify(value)}`);
      val = hit;
    } else if (pos && Array.isArray(pos.axes)) {
      const arr = Array.isArray(val) ? val : [];
      val = pos.axes.map((_, i) => clamp(Number(arr[i]) || 0, pos.min, pos.max));
    } else if (pos && typeof pos.min === "number") {
      val = clamp(Number(val) || 0, pos.min, pos.max);
    }
    S.sw[k] = val;
    // Interlocks: ALT ON -> BAT ON; BAT OFF -> ALT OFF. ALT OFF resets the overvoltage latch.
    if (k === "elec.alt" && val === "ON") S.sw["elec.bat"] = "ON";
    if (k === "elec.bat" && val === "OFF") S.sw["elec.alt"] = "OFF";
    if (S.sw["elec.alt"] === "OFF") { S.altTripped = false; S.ovTimer = 0; }
    if (k === "elt.mode" && val === "RESET") S.eltAuto = false;
    commit(bezelDead(key) ? null : fwdOf("set", k, val));
    return S.sw[k];
  }

  // Key feedback: the pressed key's lamp lights for FLASH_S (lampsNow shows it while its unit has power).
  // Given a state key shared by several keys, all of them light (which one was pressed is not known).
  function flashKeys(rows) {
    for (const row of rows) S.flash[row.id] = FLASH_S;
  }

  // press(key): a momentary key (its counter +1, held until release), a select key (its value), or the
  // push of a knob with positions.push (sw[k + PUSH] +1, held until release). Returns sw[k].
  function press(key) {
    const k = resolve(key);
    const own = ctlById.get(key) && ctlById.get(key).state_key === k ? ctlById.get(key) : null;
    const c = own || ctl(k);
    if (c.value !== undefined && !c.counter) {
      flashKeys([c]);
      return set(k, c.value);
    }
    const dead = bezelDead(key);
    if (pushOf(c)) {
      S.sw[k + PUSH] = (Number(S.sw[k + PUSH]) || 0) + 1;
      S.held[k] = true;
      if (dead) { commit(null); return S.sw[k]; }
      if (!avRoute(k)) onPress(k);
      commit(fwdOf("press", k));
      return S.sw[k];
    }
    const pos = c.positions;
    if (pos && pos.encoder) return S.sw[k];   // an encoder without a push: nothing to press
    if (!c.counter) throw new Error(`systems: ${k} is not a key`);
    S.sw[k] = (Number(S.sw[k]) || 0) + 1;
    S.held[k] = true;
    if (dead) { commit(null); return S.sw[k]; }
    if (!avRoute(k)) onPress(k);
    flashKeys(own ? [own] : ctlByKey.get(k).filter((row) => row.counter));
    commit(fwdOf("press", k));
    return S.sw[k];
  }

  // release(key): ends a press or a knob push (held cleared); a spring position returns to momentary_to.
  // The avionics get the release of every key they route (a held key, a knob push, a spring position such as a MET half).
  function release(key) {
    const k = resolve(key);
    const c = ctl(k);
    const was = !!S.held[k];
    delete S.held[k];
    if (was && !avRoute(k)) onRelease(k);
    const from = S.sw[k];
    if (c.momentary_to && Object.prototype.hasOwnProperty.call(c.momentary_to, S.sw[k])) {
      S.sw[k] = c.momentary_to[S.sw[k]];
    }
    const to = S.sw[k];
    const rel = bezelDead(key) ? null : fwdOf("release", k);
    commit(rel && (() => { rel(); if (to !== from) av.input("set", k, to); }));
    return S.sw[k];
  }

  function turn(key, clicks) {
    const k = resolve(key);
    const c = ctl(k);
    const n = Math.trunc(Number(clicks) || 0);
    const pos = c.positions;
    let fwd = null;
    const dead = bezelDead(key);
    if (pos && pos.encoder) {
      S.sw[k] = (Number(S.sw[k]) || 0) + n;
      if (n !== 0 && !dead) {
        if (avRoute(k)) fwd = fwdOf("turn", k, n);
        else driveTurn(k, n);
      }
    } else if (pos && typeof pos.min === "number") {
      S.sw[k] = clamp((Number(S.sw[k]) || 0) + n * (pos.step || 0.01), pos.min, pos.max);
      if (n !== 0 && !dead) fwd = fwdOf("set", k, S.sw[k]);      // a continuous knob (volume): the avionics take its new value
    } else throw new Error(`systems: ${k} cannot be turned`);
    commit(fwd);
    return S.sw[k];
  }

  // move(key, [dx, dy]): the pan of a joystick (a knob with positions.stick), for the avionics; nothing without them
  function move(key, d) {
    const k = resolve(key);
    const c = ctl(k);
    if (!(c.positions && !Array.isArray(c.positions) && c.positions.stick)) throw new Error(`systems: ${k} is not a joystick`);
    const a = Array.isArray(d) ? d : [];
    const dv = [Math.trunc(Number(a[0]) || 0), Math.trunc(Number(a[1]) || 0)];
    commit((dv[0] || dv[1]) && !bezelDead(key) ? fwdOf("move", k, dv) : null);
    return S.sw[k];
  }

  function fail(name, on = true) {
    if (!FAILURES.includes(name)) throw new Error(`systems: unknown failure "${name}"`);
    const was = S.fail[name];
    S.fail[name] = !!on;
    if (name === "alt_field_trip" && on && !was && S.sw["cb.alt_field"] === "IN") {
      S.sw["cb.alt_field"] = "OUT";
      emit("breaker", { key: "cb.alt_field", pos: "OUT" });
    }
    if (name === "alternator" && !on) { S.vRegExtra = 0; }
    // the PFD/MFD failures reach the avionics through pwr.fail at the step below; theirs by name (AV_FAILURES)
    const avName = AV_FAILURES[name];
    commit(av && avName ? () => av.input("fail", avName, !!on) : null);
    return S.fail[name];
  }

  // serialize(): the systems' state, and the avionics' (o.av) when there are avionics
  function serialize() {
    S.rng = rng.state();
    const o = deep(S);
    if (av) o.av = av.serialize();
    return o;
  }
  // restore(obj): the state of serialize(), possibly from the other panel variant (the page keeps the
  // switches when the variant changes); the derived values (buses, vacuum, annunciations, ...) are
  // recomputed at once for this variant, so the first frame after it is already right.
  // A state without o.av (saved before step B2, or by systems without avionics) gets new avionics: radio 1's
  // frequencies from the simple logic's pair, the units running when the snapshot had a display powered; everything
  // else of the avionics (radio 2, the AFCS, the display pages) starts at its default.
  function restore(obj) {
    const { av: avSnap, ...rest } = obj || {};
    S = deep(rest);
    rng.setState(S.rng);
    S.variant = variant;
    if (!Number.isFinite(S.metCmd)) S.metCmd = 0;
    S.eltAuto = !!S.eltAuto;
    if (typeof S.eltG !== "boolean") S.eltG = Number(S.env && S.env.impact_g) >= eltAutoG;   // a state from before ق97
    if (typeof S.crash !== "string" || !S.crash) S.crash = null;
    if (!S.gi275Menu || typeof S.gi275Menu !== "object") S.gi275Menu = { open: false, item: 0 };   // a state from before the menu
    if (S.gi275Unit !== "HPA") S.gi275Unit = "IN";
    if (!S.envGiven || typeof S.envGiven !== "object") S.envGiven = pick(S.env);
    for (const f of FAILURES) if (typeof S.fail[f] !== "boolean") S.fail[f] = false;
    if (AVD) {
      if (avSnap) av.restore(avSnap);
      else {
        const r = S.radio || {};
        const pair = (a) => (Array.isArray(a) && a.length === 2 && a.every(Number.isFinite) ? a.map((x) => x / 1000) : undefined);
        const was = S.d && S.d.pw && (S.d.pw.pfd || S.d.pw.mfd);
        av = makeAv(was ? "running" : "cold", { com1: pair(r.com), nav1: pair(r.nav) });
      }
    }
    // a state saved before a row existed: its key starts at the row's default; an old position becomes its new name
    for (const c of ctlRows) {
      if (!c.state_key) continue;
      if (!(c.state_key in S.sw)) S.sw[c.state_key] = deep(c.default === undefined ? null : c.default);
      if (pushOf(c) && !(c.state_key + PUSH in S.sw)) S.sw[c.state_key + PUSH] = 0;
    }
    for (const c of LEGACY) if (Object.prototype.hasOwnProperty.call(c.legacy, S.sw[c.state_key])) S.sw[c.state_key] = c.legacy[S.sw[c.state_key]];
    refresh();
  }
  function drainEvents() {
    return events.splice(0, events.length);
  }

  refresh();
  events.length = 0;

  return {
    get sw() { return S.sw; },
    get av() { return av; },
    out,
    variant,
    engine: E,
    controls: ctlRows,
    set, press, release, turn, move, step, fail, serialize, restore, drainEvents,
    held: (key) => !!S.held[resolve(key)],
  };
}
