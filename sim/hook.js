// The test and tool hook of the live Cessna 172S: __sim on the flight page's global object, and the same object in the Node tests
// (docs/flight-model-plan.md §3.1, docs/flight-contract.md «Phase 4, F14»; decision ق115). It drives the page's own loop
// (sim/loop.js): pause and step it, read the state, place the aircraft, trim it, move the cockpit's controls, set the wind,
// the chocks, drain the flight model's events, save and restore. Pure: no DOM, three.js, JSON import, time or randomness.
//
// createSimHook({ P, loop, world, makeSys, onSys }) → hook
//   loop      createLoop(...) of sim/loop.js (the page's)
//   world     the parsed data/world.json (the teleports' places)
//   makeSys(start, env)  a new systems object of the page's variant for that start ("cold" | "running" | "air") and env;
//                        the air start and the air teleports restart the systems with it (optional: without it they throw)
//   onSys(sys)           told when the hook replaced the systems (the page re-wires its cockpit, modes and cards)
// hook.pause() / resume() / paused      the frame stops stepping; rendering and inputs go on
// hook.step(n = 1) → state()            n fixed 1/120 s steps, paused only (it throws while running)
// hook.state() → { t, x_m, y_m, z_m, alt_ft (the ADC's pressure altitude), msl_ft, agl_ft, kias (ADC), kcas, ktas, gs_kt,
//   vs_fpm (true), pitch, roll, hdg (0..360), trk (the GPS's, as loop.env: the heading when still), alpha_deg, beta_deg,
//   p_dps, q_dps, r_dps, nz, slip, turn_dps, aoa (dark when still: airdata.aoa_min_kt), onGround,
//   wheels: [{ id, load_n, comp_m }], flaps_deg, rpm, thrust_n, fuel_gal, mass_kg, cg_in, wind: { dir, kt }, horn, crashed,
//   chocks, paused, held (loop.held), steps, seed }
// hook.setState(partial) → state()      x_m, z_m; msl_ft | agl_ft | alt_ft (pressure, the fdm's weather); hdg, pitch, roll;
//   (agl_ft as state() gives it: the airframe's ground datum, 0 standing on the wheels)
//   kias | kcas | ktas (the airspeed in the mean wind at the new place, along the level line of the body's x–z plane: no
//   sideslip, no climb, so the angle of attack is the pitch wings level; gusts and turbulence not counted); onGround (on
//   the ground there); t; controls (as
//   input()); flaps (the systems' motor run there, the aircraft held). { trimmed: true, ... } is trim() with the rest
//   (it throws when the trim fails, nothing changed). The air data and the servos start fresh (loop.setState).
// hook.teleport(name | { airport, runway, at }) → state()   "ramp", "hold_09", "rwy_27", "final_3nm_27", "downwind_27",
//   "cruise_3000" (= airStart()); the object form names another airport of the world and at = ramp | hold | rwy |
//   final_3nm | downwind. On the ground: standing still there, the throttle closed, the parking brake SET, the yoke and
//   the pedals centred (the chocks, flaps and engine as they were); hold_XX puts the spinner tip on the hold-short line
//   (the whole aircraft on the holding side). In the air: trim() there (a trim that fails throws, nothing changed).
// hook.airStart() → trim result         the systems' "air" start (sys.air_start: altitude, true airspeed, RPM) over the home
//   airport, heading its first runway's heading, and the flight model trimmed level there hands-off (sim/trim.js)
// hook.trim({ kias | kcas | ktas, alt_ft, flaps, vs_fpm, bank, hdg, x_m, z_m }) → trim result (ok, why, ...)
//   level by default; the engine running (an air start of the systems when it is not); the RPM the trim needs set by the
//   throttle (engine.throttleAt at the mixture in use), the trim wheel, the yoke's roll and the rudder as the trim gives
//   them (hands-off in pitch); the chocks off. A trim that fails (ok: false) changes nothing: not the systems, the chocks,
//   the controls nor the aircraft (review F1)
// hook.input({ yoke, pedals, throttle, mixture, flaps, trim, park, ... }) → sys.sw   through sys.set (the 3D levers move)
// hook.wind({ dir, kt, gust_kt, turb }) → wind.get()      the fdm's air mass (sim/wind.js)
// hook.seed(n?) → the seed in use      with n: the turbulence restarts from that seed (the wind's settings kept)
// hook.chocks(on?) → on                 the fdm's chocks
// hook.events() → [...]                 drain the flight model's events (the page drains the systems' for its toasts)
// hook.serialize() / restore(o)         the loop's: { v, sys, fdm, airdata, autopilot } (the wind is inside the fdm's)
//
// Missions (Phase 6, sim/mission.js; createSimHook({ ..., missions, checklists }) with data/missions.json and
// data/checklists.json, else hook.mission.start throws). Nothing below runs until a mission is started:
// hook.mission.start(id, { seed, attempt, aids }) → state()   the mission's start (its systems, wind, teleport, parking
//   brake), then its first phase; from here hook.step(n) drives it every MISSION_EVERY steps (the page's input rate)
// hook.mission.drive(events?) → its events   one update of the mission now: the page calls it once per frame with the
//   flight model's events it drained itself; without them the hook drains them and keeps them for hook.events()
// hook.mission.state() / events() (drain) / result() / logbook() / current() / takeMe() / aid(kind)
//   takeMe() is null, and counts no aid, while the aircraft is held (loop.hold): the mission stands still
//   The coach (sim/assist.js, ق159) rides along at the mission's aid level: each drive() its lines join the mission's
//   events as { src: "assist", kind: "coach", rule, cls, target?, ... }; a hint (aid: true) is counted (mission.aid)
// hook.mission.coachShown(on?) → on   the page tells whether the coach's line can be seen (false while the walk-around's or
//   the radio's card covers it): hidden, the coach says nothing, counts no hint and the item's waiting clock holds (P6C-2)
// hook.mission.walk(point) / fix(item) / board() / install(item) / tick(item) / skip(item) / abort() / end()
//   While the loop is held (loop.hold, the still aircraft of the page's other views) the mission stands: drive() and these
//   steps do nothing and give no event, its clock (the loop's t) does not move; abort() and end() still end it
// hook.mission.serialize() / restore(o)   { id, seed, attempt, aids, n, state, assist }: with hook.serialize() of the loop,
//   a mission and its coach continue bit for bit
// hook.mission.active / runner / coach   a mission running (not over) / the sim/mission.js object / the sim/assist.js one
import { trim as trimSolve } from "./trim.js";
import { createEngine } from "./engine.js";
import { createWind } from "./wind.js";
import { air, tasFromCas, FT, KT, NM, DEG } from "./atmosphere.js";
import { createMission, missionSnap, applyEffects } from "./mission.js";
import { createAssist, assistView } from "./assist.js";

const SETTLE_S = 5;           // numerical: the systems alone, the aircraft held, until the engine's RPM settles (s)
const FLAPS_MAX_S = 20;       // numerical: the longest the flap motor is given to reach its angle with the aircraft held (s)
const MAX_STEPS = 120 * 600;  // numerical housekeeping: step(n) at most ten minutes at once
const H = 1 / 120;
const LEVEL_MIN = 0.05;       // numerical: below this cos(bank)·cos(pitch) setState's airspeed is along the body's x axis
const MISSION_EVERY = 4;      // numerical: step(n) updates a running mission every 4 steps (30 Hz, the page's input rate)
const MISSION_BUF = 4096;     // numerical housekeeping: the mission events kept for mission.events()

const num = (x) => (typeof x === "number" && Number.isFinite(x) ? x : null);
const norm360 = (a) => ((a % 360) + 360) % 360;
const round = (x, k = 1e6) => Math.round(x * k) / k;

export function createSimHook({ P, loop, world, makeSys, onSys, missions = null, checklists = null } = {}) {
  if (!P || typeof P.v !== "function") throw new Error("hook: createSimHook needs the params P");
  if (!loop || typeof loop.step !== "function") throw new Error("hook: createSimHook needs the loop");
  const W = world || { airports: [] };
  const E = createEngine(P);
  const fdm = loop.fdm;

  // ---------------------------------------------------------------- reading
  function state() {
    const e = fdm.env(), s = fdm.sens(), d = fdm.detail(), ad = loop.ad, o = loop.sys.out || {}, le = loop.env;
    const eng = o.eng || {}, fuel = o.fuel || {};
    return {
      t: e.t, x_m: e.x_m, y_m: e.msl_ft * FT, z_m: e.z_m,
      alt_ft: ad ? ad.adc.palt_ft : e.palt_ft, msl_ft: e.msl_ft, agl_ft: e.agl_ft,
      kias: ad ? ad.adc.ias_kt : d.kias, kcas: e.kcas, ktas: e.tas_kt, gs_kt: e.gs_kt, vs_fpm: e.vs_fpm,
      pitch: e.pitch_deg, roll: e.roll_deg, hdg: norm360(e.hdg_deg), trk: norm360(le.trk_deg),
      alpha_deg: s.alpha_rad / DEG, beta_deg: s.beta_rad / DEG, p_dps: s.w_b[0] / DEG, q_dps: s.w_b[1] / DEG, r_dps: s.w_b[2] / DEG,
      nz: s.nz, slip: ad ? ad.slip : 0, turn_dps: ad ? ad.turn_dps : 0, aoa: ad ? ad.aoa : 0, onGround: !!e.onGround,
      wheels: (d.gear && d.gear.wheels ? d.gear.wheels : []).map((w) => ({ id: w.id, load_n: w.load_n, comp_m: w.comp_m })),
      flaps_deg: num(o.flaps_deg) ?? 0, rpm: num(eng.rpm) ?? 0, thrust_n: num(eng.thrust_n) ?? 0,
      fuel_gal: (num(fuel.l_gal) ?? 0) + (num(fuel.r_gal) ?? 0), mass_kg: d.mass.m, cg_in: d.mass.cg_in,
      wind: { dir: e.wind_dir, kt: e.wind_kt }, horn: !!s.horn, crashed: fdm.crashed, chocks: fdm.chocks,
      paused: loop.paused, held: !!loop.held, steps: loop.steps, seed: fdm.wind.seed,
    };
  }

  // ---------------------------------------------------------------- the systems, held still
  // The env the systems would get from the loop at this state (the air data as the instruments would settle there)
  function envNow() {
    const e = fdm.env(), a = air(e.msl_ft * FT, fdm.serialize().wx || {});
    return { ...e, ias_kt: P.kiasFromKcas(e.kcas, loop.sys.out.flaps_deg || 0), vs_fpm: e.vs_fpm, palt_ft: a.palt_ft, alt_ft: a.palt_ft, ap_elev: 0, ap_ail: 0, ap_trim: 0 };
  }
  // the systems alone for s seconds with the aircraft held where it is (the engine settles, the flap motor runs)
  function settle(seconds, until) {
    const env = envNow(), n = Math.round(seconds / H);
    for (let i = 0; i < n; i++) { if (until && until()) break; loop.sys.step(H, env); }
  }
  function setFlaps(deg) {
    const sys = loop.sys;
    sys.set("ctl.flaps_cmd", deg);
    settle(FLAPS_MAX_S, () => Math.abs((sys.out.flaps_deg || 0) - deg) < 0.01);
  }

  // ---------------------------------------------------------------- placing
  const wxOf = () => fdm.serialize().wx || {};
  // the MSL height (m) of a pressure altitude with the fdm's weather (bisection: the pressure altitude grows with height)
  function mslOfPalt(paltFt) {
    let lo = -500, hi = 11000;
    const wx = wxOf();
    for (let i = 0; i < 60; i++) { const m = 0.5 * (lo + hi); if (air(m, wx).palt_ft < paltFt) lo = m; else hi = m; }
    return 0.5 * (lo + hi);
  }
  function tasOf(p, flapsDeg, msl_m) {
    const a = air(msl_m, wxOf());
    if (num(p.ktas) !== null) return p.ktas * KT;
    const kcas = num(p.kcas) !== null ? p.kcas : P.kcasFromKias(p.kias, flapsDeg);
    return tasFromCas(kcas * KT, a);
  }
  function setState(p = {}) {
    if (!p || typeof p !== "object") throw new Error("hook: setState(partial) needs an object");
    if (p.trimmed) return mustTrim(trim(p), "setState({ trimmed })"), state();
    if (p.controls) input(p.controls);
    if (num(p.flaps) !== null) setFlaps(p.flaps);
    const f = {};
    if (num(p.t) !== null) f.t = p.t;
    for (const k of ["x_m", "z_m"]) if (num(p[k]) !== null) f[k] = p[k];
    const e = fdm.env();
    const x = f.x_m ?? e.x_m, z = f.z_m ?? e.z_m;
    if (num(p.msl_ft) !== null) f.msl_m = p.msl_ft * FT;
    // agl_ft is the fdm's: the height of the airframe's ground datum (0 standing on the wheels), the CG cg_s[2] above it
    else if (num(p.agl_ft) !== null) f.msl_m = fdm.ground.at(x, z).h_m + p.agl_ft * FT - fdm.detail().mass.cg_s[2];
    else if (num(p.alt_ft) !== null) f.msl_m = mslOfPalt(p.alt_ft);
    if (num(p.hdg) !== null) f.hdg_deg = p.hdg;
    if (num(p.pitch) !== null) f.pitch_deg = p.pitch;
    if (num(p.roll) !== null) f.roll_deg = p.roll;
    const speed = num(p.kias) !== null || num(p.kcas) !== null || num(p.ktas) !== null;
    if (speed) f.w_b = [0, 0, 0];
    if (p.onGround === true) { f.onGround = true; f.w_b = [0, 0, 0]; }
    else if (p.onGround === false) f.onGround = false;
    loop.setState(f);
    if (speed) loop.setState({ v_b: airVelocity(tasOf(p, loop.sys.out.flaps_deg || 0, fdm.kin().pos_w[1])) });
    return state();
  }
  // the CG's velocity over the ground (body axes, the fdm's v_b) that gives this true airspeed at the aircraft's new place
  // and attitude (review F2): the air velocity along the level line of the body's x–z plane (no sideslip, no climb: the
  // angle of attack is the pitch with the wings level), plus the mean wind there (fdm.deriv's wind_b: no gusts, no
  // turbulence, as the trim's air). Near a vertical x–z plane (|bank| or |pitch| near 90°) the air comes along the body's x
  // axis.
  function airVelocity(tas) {
    const R = fdm.kin().R_bn;
    const a = R[2][2] > LEVEL_MIN ? Math.atan2(-R[2][0], R[2][2]) : 0;   // down component R[2][0]·cos a + R[2][2]·sin a = 0
    const w = fdm.deriv({}, { meanWind: true }).wind_b;
    return [tas * Math.cos(a) + w[0], w[1], tas * Math.sin(a) + w[2]];
  }

  // the trimmed flight of a target: the systems' engine running, the RPM, the trim wheel and the controls as the trim says.
  // Nothing changes unless the trim succeeds (review F1): the air-start systems are a candidate until then, the chocks stay,
  // and a trim the throttle cannot give puts the fdm back where it was (sim/trim.js restores it on its own failures).
  // opt.air: the systems' air start even with the engine running (airStart)
  function trim(t = {}, opt = {}) {
    const flaps = num(t.flaps) ?? 0;
    const e0 = fdm.env();
    const x_m = num(t.x_m) ?? e0.x_m, z_m = num(t.z_m) ?? e0.z_m, hdg = num(t.hdg) ?? norm360(e0.hdg_deg);
    const alt_ft = num(t.alt_ft) ?? e0.palt_ft;
    const tgt = { alt_ft, x_m, z_m, hdg_deg: hdg, flaps_deg: flaps, bank_deg: num(t.bank) ?? 0 };
    for (const k of ["kias", "kcas", "ktas"]) if (num(t[k]) !== null) tgt[k] = t[k];
    if (!("kias" in tgt || "kcas" in tgt || "ktas" in tgt)) tgt.kcas = e0.kcas;
    if (num(t.vs_fpm) !== null) tgt.vs_fpm = t.vs_fpm;
    if (num(t.gamma_deg) !== null) tgt.gamma_deg = t.gamma_deg;
    // the engine must turn: an air start of the systems where the aircraft goes (strobes on, parking brake off, the mixture
    // at the recommended lean of the cruise table), when it does not; made here, put in the loop only once the trim holds
    let fresh = null;
    if (opt.air || !(loop.sys.out.eng && loop.sys.out.eng.running)) {
      if (typeof makeSys !== "function") throw new Error("hook: this page cannot restart the systems (no makeSys)");
      const msl = mslOfPalt(alt_ft), a = air(msl, wxOf());
      fresh = makeSys("air", { tas_ms: tasOf(tgt, flaps, msl), rho: a.rho, oat_c: a.oat_c, onGround: false, alt_ft });
    }
    const sys = fresh || loop.sys;
    tgt.fuel = { l_gal: sys.out.fuel.l_gal, r_gal: sys.out.fuel.r_gal };
    const saved = fdm.serialize();
    let r = trimSolve(P, fdm, tgt);
    if (r.ok && Math.abs(r.ctl.trim) > 1) r = trimSolve(P, fdm, { ...tgt, handsOff: false, trim: Math.sign(r.ctl.trim) });
    if (!r.ok) { fdm.restore(saved, { keepEvents: true }); return r; }
    const mix = sys.sw["eng.mixture"], s0 = fdm.sens();
    const th = E.throttleAt(r.eng.rpm, mix, s0.rho, s0.tas_ms);
    if (th === null) {
      fdm.restore(saved, { keepEvents: true });
      return { ...r, ok: false, why: `no throttle gives ${round(r.eng.rpm, 10)} RPM at this mixture` };
    }
    // the trim holds: the new systems (the page re-wires its cockpit to them), the chocks out, the controls
    if (fresh) { loop.setSys(fresh); if (typeof onSys === "function") onSys(fresh); }
    fdm.setChocks(false);
    sys.set("eng.throttle", th);
    sys.set("ctl.trim", r.ctl.trim);
    sys.set("ctl.yoke", [r.ctl.elevator, r.ctl.aileron]);
    sys.set("ctl.pedals", [r.ctl.rudder, 0, 0]);
    if (sys.sw["ctl.park"] !== "OFF") sys.set("ctl.park", "OFF");
    if (Math.abs((sys.out.flaps_deg || 0) - flaps) > 0.01) setFlaps(flaps);
    settle(SETTLE_S);
    loop.setState(r.state);
    return r;
  }

  function airStart() {
    const [altFt, ktas] = P.v("sys.air_start");
    const apt = W.airports[0] || null;
    const pos = apt && Array.isArray(apt.pos) ? apt.pos : [0, 0];
    const hdg = apt && apt.runways && apt.runways[0] ? apt.runways[0].ends[0].hdg : 0;
    return trim({ ktas, alt_ft: altFt, x_m: pos[0], z_m: pos[1], hdg }, { air: true });
  }
  // the methods that answer with state(), not with the trim's result: a trim that fails throws (nothing has changed)
  function mustTrim(r, what) {
    if (!r.ok) throw new Error(`hook: ${what}: the trim failed (${r.why}); nothing changed`);
    return r;
  }

  // ---------------------------------------------------------------- teleports
  function airportOf(id) {
    const a = id ? W.airports.find((x) => x.ident === id) : W.airports[0];
    if (!a) throw new Error(`hook: no airport ${id}`);
    return a;
  }
  function endOf(apt, rw) {
    for (const r of apt.runways || []) for (const e of r.ends || []) if (e.id === rw) return { r, e };
    throw new Error(`hook: ${apt.ident} has no runway ${rw}`);
  }
  // the unit vector of an end's landing direction in the world's x (east), z (south) frame
  const dirOf = (hdg) => [Math.sin(hdg * DEG), -Math.cos(hdg * DEG)];
  // standing still there (review F5): the throttle closed, the parking brake SET, the yoke and the pedals centred, through
  // the cockpit (the levers move); the flaps, the trim, the engine and the chocks as they were
  function ground(x, z, hdg) {
    const sys = loop.sys;
    sys.set("eng.throttle", 0);
    sys.set("ctl.yoke", [0, 0]);
    sys.set("ctl.pedals", [0, 0, 0]);
    if (sys.sw["ctl.park"] !== "SET") sys.set("ctl.park", "SET");
    return setState({ x_m: x, z_m: z, hdg, onGround: true });
  }
  // how far the spinner tip (the aircraft's foremost point: X = 0 of the values' frame) stands ahead of the CG (m)
  const noseAhead = () => P.v("cg.datum_x") - fdm.detail().mass.cg_s[0];
  function teleport(where) {
    let apt, at, rw;
    if (typeof where === "string") {
      if (where === "cruise_3000") { mustTrim(airStart(), "teleport cruise_3000"); return state(); }
      const m = /^(ramp|hold|rwy|final_3nm|downwind)(?:_(\w+))?$/.exec(where);
      if (!m) throw new Error(`hook: unknown teleport "${where}"`);
      apt = airportOf(null); at = m[1]; rw = m[2];
    } else if (where && typeof where === "object") {
      apt = airportOf(where.airport); at = where.at; rw = where.runway;
    } else throw new Error("hook: teleport(name | { airport, runway, at })");
    if (at === "ramp") { const p = apt.parking[0]; return ground(p.pos[0], p.pos[1], p.hdg); }
    const { e } = endOf(apt, rw);
    const d = dirOf(e.hdg);
    if (at === "rwy") return ground(e.thr[0], e.thr[1], e.hdg);
    if (at === "hold") {
      const h = (apt.hold_short || []).find((x) => x.rwy === rw || String(x.rwy).split("/").includes(rw));
      if (!h) throw new Error(`hook: no hold-short line for ${rw}`);
      // facing the runway: toward the nearest point of its centreline
      const along = (h.pos[0] - e.thr[0]) * d[0] + (h.pos[1] - e.thr[1]) * d[1];
      const c = [e.thr[0] + along * d[0], e.thr[1] + along * d[1]];
      const hdg = norm360(Math.atan2(c[0] - h.pos[0], -(c[1] - h.pos[1])) / DEG);
      // the whole aircraft on the holding side: the spinner tip on the line (hold_short.pos is the holding-side edge of
      // its last solid line, sim/markings.js), the CG that far behind it (AIM 2-3-5: no part beyond the marking)
      const f = dirOf(hdg), back = noseAhead();
      return ground(h.pos[0] - f[0] * back, h.pos[1] - f[1] * back, hdg);
    }
    const elev = num(e.elev_ft) ?? apt.elev_ft;
    if (at === "final_3nm") {
      // the end's glide path: its ILS glide slope, else an approach's vertical path, else the standard visual path (PAPI)
      const ils = (W.navaids || []).find((n) => n.apt === apt.ident && n.rwy === rw && n.gs);
      const app = ((apt.procedures && apt.procedures.approaches) || []).find((p) => p.rwy === rw && p.gp);
      const std = (W.standards && W.standards.papi) || {};
      const gp = ils ? ils.gs : app ? app.gp : { angle_deg: std.path_deg.v, tch_ft: std.tch_ft.v };
      const ang = gp.angle_deg, tch = gp.tch_ft;
      const dist = 3 * NM;
      const msl = elev * FT + tch * FT + dist * Math.tan(ang * DEG);
      const flapsMax = P.v("flaps.max_deg");
      const [lo, hi] = P.v("spd.approach_flaps_full");
      const kias = 0.5 * (lo + hi);
      const alt_ft = air(msl, wxOf()).palt_ft;
      mustTrim(trim({ kias, alt_ft, flaps: flapsMax, gamma_deg: -ang, hdg: e.hdg, x_m: e.thr[0] - d[0] * dist, z_m: e.thr[1] - d[1] * dist }), `teleport final_3nm_${rw}`);
      return state();
    }
    if (at === "downwind") {
      const [off, kias] = P.v("sys.teleport_downwind");
      // the traffic side: a left-hand circuit has the downwind on the left of the landing direction
      const left = (e.traffic || "L") === "L";
      const side = left ? [d[1], -d[0]] : [-d[1], d[0]];   // left of (dx, dz) in x east, z south: (dz, −dx)
      const alt_ft = air(apt.tpa_ft * FT, wxOf()).palt_ft;   // the pattern altitude is MSL
      mustTrim(trim({ kias, alt_ft, flaps: 0, hdg: norm360(e.hdg + 180), x_m: e.thr[0] + side[0] * off, z_m: e.thr[1] + side[1] * off }), `teleport downwind_${rw}`);
      return state();
    }
    throw new Error(`hook: unknown teleport place "${at}"`);
  }

  // ---------------------------------------------------------------- inputs, air, chocks, events, snapshots
  const INPUT_KEYS = { yoke: "ctl.yoke", pedals: "ctl.pedals", throttle: "eng.throttle", mixture: "eng.mixture", flaps: "ctl.flaps_cmd", trim: "ctl.trim", park: "ctl.park" };
  function input(o = {}) {
    if (!o || typeof o !== "object") throw new Error("hook: input({ yoke, pedals, throttle, ... })");
    const sys = loop.sys;
    for (const [k, v] of Object.entries(o)) {
      const id = INPUT_KEYS[k] || k;
      sys.set(id, v);
    }
    return sys.sw;
  }
  function wind(o = {}) {
    const w = fdm.wind, cur = w.get();
    w.set({ dir_deg: num(o.dir) ?? cur.dir_deg, kt: num(o.kt) ?? cur.kt, gust_kt: num(o.gust_kt) ?? 0, turb: num(o.turb) ?? 0 });
    return w.get();
  }
  function seed(n) {
    const w = fdm.wind;
    if (n === undefined || n === null) return w.seed;
    if (!Number.isFinite(Number(n))) throw new Error("hook: seed(n) needs a number");
    const fresh = createWind(P, { seed: Number(n) });
    fresh.set(w.get());
    w.restore(fresh.serialize());
    return w.seed;
  }
  function chocks(on) {
    if (on !== undefined) loop.setChocks(!!on);
    return loop.chocks;
  }

  // ---------------------------------------------------------------- missions (sim/mission.js)
  // coachOn: the page shows the coach's line (false while a card covers it: the walk-around's, the radio's); the coach says
  // nothing and counts no hint meanwhile (sim/assist.js shown, review P6C-2). The page's, kept across a start
  let MS = null, AS = null, mArgs = null, mN = 0, mBuf = [], fBuf = [], coachOn = true;
  function mNew(a) {
    if (!missions || !checklists) throw new Error("hook: this page has no missions (createSimHook({ missions, checklists }))");
    return createMission({ P, missions, structure: checklists, world: W, controls: loop.sys.controls, variant: loop.sys.variant, ...a });
  }
  function mKeep(evs) {
    applyEffects(loop, evs);
    for (const e of evs) mBuf.push(e);
    if (mBuf.length > MISSION_BUF) mBuf.splice(0, mBuf.length - MISSION_BUF);
    return evs;
  }
  function mStart(id, o = {}) {
    const a = { id, seed: num(o.seed) ?? 1, attempt: num(o.attempt) ?? 1, aids: o.aids || "all" };
    const m = mNew(a);
    const su = m.setup();
    if (su.sys) {
      if (typeof makeSys !== "function") throw new Error("hook: this page cannot restart the systems (no makeSys)");
      // an air start is a cold aircraft that the teleport's trim restarts in the air (as the free flight's starts)
      const s = makeSys(su.sys === "air" ? "cold" : su.sys, su.sys === "running" ? { onGround: true, tas_ms: 0 } : undefined);
      loop.setSys(s);
      if (typeof onSys === "function") onSys(s);
      loop.setChocks(false);
      // the mission's weather (calm when it has none), before the teleport: an air start trims in it
      const w = su.wind || { dir_deg: 0, kt: 0, gust_kt: 0, turb: 0 };
      wind({ dir: w.dir_deg, kt: w.kt, gust_kt: w.gust_kt, turb: w.turb });
      if (su.teleport) teleport(su.teleport);
      if (su.park) loop.sys.set("ctl.park", su.park);
    }
    loop.events();
    MS = m; AS = createAssist({ P, level: a.aids, structure: checklists }); mArgs = a; mN = 0; mBuf = []; fBuf = [];
    mKeep(m.begin(missionSnap(loop, [], { nose_m: noseAhead() })));
    return m.state();
  }
  function drive(events) {
    if (!MS || MS.over || loop.held) return [];   // the held aircraft (sim/loop.js hold): the mission's time stands with it
    let evs = events;
    if (!Array.isArray(evs)) { evs = loop.events("fdm"); for (const e of evs) fBuf.push(e); }
    const snap = missionSnap(loop, evs), mev = MS.update(snap);
    // the coach sees the frame's flight-model events (the stall horn) and the mission's (failures, checklist order)
    const lines = AS.update({ ...assistView(P, MS, snap, evs.concat(mev)), shown: coachOn });
    for (const l of lines) if (l.aid) MS.aid("hint");
    return mKeep(mev.concat(lines));
  }
  // the steps of a mission count only while it goes on: held (the «explore» and «checklist» views), nothing is done, ticked or graded
  const moving = (f) => (loop.held ? (need(), []) : mKeep(f()));
  const need = () => { if (!MS) throw new Error("hook: no mission (mission.start first)"); return MS; };
  const mission = {
    start: mStart, drive,
    coachShown(on) { if (on !== undefined) coachOn = !!on; return coachOn; },
    state: () => (MS ? MS.state() : null),
    events() { const o = mBuf; mBuf = []; return o; },
    result: () => need().result(),
    logbook: () => need().logbook(),
    current: () => need().current(),
    takeMe: () => (loop.held ? (need(), null) : need().takeMe()),   // held: the help of a mission that stands still costs nothing and gives nothing
    aid: (k) => need().aid(k),
    walk: (p) => moving(() => need().walk(p)),
    fix: (i) => moving(() => need().fix(i)),
    board: () => moving(() => need().board()),
    install: (i) => moving(() => need().install(i)),
    tick: (i, by) => moving(() => need().tick(i, by)),
    skip: (i) => moving(() => need().skip(i)),
    abort: () => mKeep(need().abort()),
    end: () => mKeep(need().end()),
    serialize: () => (MS ? { ...mArgs, n: mN, state: MS.serialize(), assist: AS.serialize() } : null),
    restore(o) {
      if (!o || typeof o.id !== "string" || !o.state) throw new Error("hook: mission.restore needs mission.serialize()");
      const m = mNew({ id: o.id, seed: o.seed, attempt: o.attempt, aids: o.aids });
      m.restore(o.state);
      const as = createAssist({ P, level: o.aids || "all", structure: checklists });
      if (o.assist) as.restore(o.assist);
      MS = m; AS = as; mArgs = { id: o.id, seed: o.seed, attempt: o.attempt, aids: o.aids }; mN = num(o.n) ?? 0; mBuf = []; fBuf = [];
      return m.state();
    },
    get active() { return !!MS && !MS.over; },
    get runner() { return MS; },
    get coach() { return AS; },
  };

  return {
    pause() { loop.pause(); return true; },
    resume() { loop.resume(); return false; },
    get paused() { return loop.paused; },
    step(n = 1) {
      if (!loop.paused) throw new Error("hook: pause() before step(n)");
      const k = Math.floor(Number(n));
      if (!(k >= 1 && k <= MAX_STEPS)) throw new Error(`hook: step(n) takes 1..${MAX_STEPS}`);
      for (let i = 0; i < k; i++) {
        loop.step();
        if (MS && !MS.over && !loop.held && ++mN % MISSION_EVERY === 0) drive();
      }
      return state();
    },
    state, setState, teleport, trim, airStart, input, wind, seed, chocks,
    // the flight model's events (those a mission's drive() drained for itself first, in order)
    events() { const o = fBuf.concat(loop.events("fdm")); fBuf = []; return o; },
    mission,
    serialize: () => loop.serialize(),
    restore(o) { loop.restore(o); return state(); },
    get loop() { return loop; },
  };
}
