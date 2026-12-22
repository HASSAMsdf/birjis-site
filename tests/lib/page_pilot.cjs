// The scripted test pilot of tests/sim/lib/cold_flight.mjs, ported to the flight page (Phase 6, core 2: decisions ق177–ق178). A
// test helper, not a product file: the Playwright tests inject it into /c172/flight/ and it flies the page's own loop through the
// page's controls only: the switches by window.__flight.set (the cockpit's taps) and window.__flight.sys.release (the end of a
// held spring position: the starter, the standby battery's TEST), the yoke, the pedals, the throttle, the flaps and the parking
// brake by window.__sim.input, the time by window.__sim.step(4) with the page paused (30 Hz control, as the cold flight and the
// circuit test). It reads window.__sim.state(), window.__flight.sys (sw, out, engine) and window.__flight.env (the loop's env).
// Never a teleport: the only placing is the mission's own start (sim/mission.js setup through the page's «ابدأ»).
//
// The phases, laws and method constants are the cold flight's (its comments explain them): the IM's before-start and start, the
// chocks off by the walk-around (a mission's), the taxi to the hold-short line of runway 27 by pure pursuit on the taxiway
// centrelines, the run-up with the parking brake SET (both magnetos), the line-up, the takeoff at spd.rotate, a closed left
// circuit with the test pilot (tests/sim/lib/pilot.mjs, bundled), the approach on a 3° path to an aim point, the flare, the
// rollout, the taxi back to the ramp's first spot by A2, the shutdown and the securing. A few page-only phases hand the test the
// things it does on the page's own screens: "walk" (the walk-around's cards), "install" (the securing's chocks and pitot cover
// from the mission panel), "hold" (the engine idling after the start, mission 1), "glide" (the engine failure of mission 6).
//
// module.exports = { bundle(ROOT) → the IIFE text that sets window.__pilotLib (createPilot, tailStrikeDeg),
//                    config(ROOT, plan) → C (the world's places, the cold flight's method constants, the airframe's contacts),
//                    script (a function of C: `(${script})(${JSON.stringify(C)})` in the page sets window.__mpilot) }
// window.__mpilot = { run(n) → { phase, done, t, ... } (at most n control ticks, stops at a phase change), go(phase), S (the
//   script's state: phase log, samples, the flight model's events), get phase }
const path = require('path'), fs = require('fs');

function bundle(ROOT) {
  const esbuild = require(path.join(ROOT, 'node_modules/esbuild'));
  return esbuild.buildSync({ entryPoints: [path.join(ROOT, 'tests/sim/lib/pilot.mjs')], bundle: true, format: 'iife', globalName: '__pilotLib', write: false, logLevel: 'silent' }).outputFiles[0].text;
}

// plan: { start: the script's first phase ("preflight" | "before_start" | "takeoff" | "final"), afterStart: "hold" (mission 1) |
// "chocks" (go on to the taxi), aim_m (the approach's aim point past the threshold; the cold flight's AIM_M by default),
// glide: true (mission 6: on the engine failure the best-glide speed straight ahead and the landing), taxiIn: true (after the
// rollout the taxi back to the ramp, the shutdown and the securing; else the rollout stops on the runway), kias: true (S.kiasAir:
// the KIAS of every control tick in the air) }
// Phase 7 (decision ق195, tests/flight_missions_fly_test.js: every mission from its start to its debrief), all off by default (the
// flights above are unchanged step for step): careful: true (the pilot waits for what a list asks before he goes on: the idle RPM
// after the start and after the run-up, the brake check in the first seconds of the taxi, the taxi light before it), afterStart:
// "careful" (mission 9: the engine idles until the after-start list is done, then the chocks and the taxi), lineupStop
// (mission 2: lined up, stopped), straight (mission 3: the climb goes on straight ahead), xwind: true (the crosswind technique: a
// crab down to XW_SLIP_FT, then the wing low and the nose on the runway with the pedals, the yoke into the wind on the roll),
// emergency: "list" | null (missions 6 and 7: the script does the open emergency list's items, once LOW VOLTS shows in mission 7),
// trip: true (mission 8: XSDR 09, XKAMR, XNKL 05), short (a deliberately bad flight: the climb speed, the pattern height, the
// cruise height or the glide speed off by { vy_kt, tpa_ft, cruise_ft, glide_kt }), skipRunup (mission 2 past the run-up), track: true (S.track: the flight
// model's own state at every control tick, what the test judges the mission's measured values against). start may also be "ramp_running"
// (mission 2), "downwind" (mission 7) and "hold_lineup" (mission 8).
async function config(ROOT, plan = {}) {
  const J = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
  const world = J('data/world.json');
  const { flightData, createColdFlight, CTL_EVERY } = await import(path.join(ROOT, 'tests/sim/lib/cold_flight.mjs'));
  const { STEP } = await import(path.join(ROOT, 'sim/loop.js'));
  const D = flightData();
  const cf = createColdFlight({ values: D.values, data: D.data });
  const APT = world.airports[0], RWY = APT.runways[0], END27 = RWY.ends.find((e) => e.id === '27');
  const tw = (id) => APT.taxiways.find((t) => t.id === id).points;
  const af = { contacts: cf.fdm.af.contacts.filter((c) => ['tail', 'main_l', 'main_r'].includes(c.id)).map((c) => ({ id: c.id, pos_s: c.pos_s.slice(), radius: c.radius })) };
  return {
    CTL_EVERY, STEP, FT: 0.3048, G0: 9.80665, BALL_K: cf.P.v('airdata.ball_k'), af,
    THR: END27.thr, HDG: END27.hdg, ELEV: APT.elev_ft, TPA: APT.tpa_ft, PARK: APT.parking[0], HOLD: APT.hold_short.find((h) => h.rwy === '27'),
    A2: tw('A2'), A3: tw('A3'), TA: tw('A'),
    // the cold flight's method constants (tests/sim/lib/cold_flight.mjs), unchanged
    GLIDE_DEG: 3, AIM_M: 300, XWIND_AGL_FT: 500, STEADY_AGL_FT: 350, DOWNWIND_Z_M: 900, BASE_PAST_M: 2500, FINAL_Z_M: 450,
    ROLL_ELEV: 0.25, ROT_DEG: 10, ROT_DPS: 3, PATTERN_KIAS: 85, ABEAM: [75, 10], BASE: [70, 20], PILOT_KCAS0: 70, TAXI_THR: 0.08,
    LEVEL_THR0: 0.55, SLOW_KT_S: 1, BRAKE: 0.45,
    // the trip (mission 8): the departure end 09, the checkpoint, the arrival runway, the method's cruise and final
    TRIP: (() => {
      const dep = RWY.ends.find((e) => e.id === '09'), arr = world.airports.find((a) => a.ident === 'XNKL'), e05 = arr.runways[0].ends.find((e) => e.id === '05');
      return { DEP: { thr: dep.thr, hdg: dep.hdg }, FIX: world.intersections.find((x) => x.ident === 'XKAMR').pos, ARR: { thr: e05.thr, hdg: e05.hdg, elev: arr.elev_ft, pos: arr.pos }, CRUISE_KIAS: 100, DESC_KIAS: 90, FINAL_NM: 3.5, TURN_LEAD_M: 700 };
    })(),
    // the crosswind technique's method constants: the height the crab becomes a wing-low slip, the slip's bank limit
    // and the light toe brakes of the roll: with the wing held down the upwind wheel carries more, and braking hard on both turns the
    // nose into the wind faster than the pedals turn it back (mission 5d with BRAKE: 13 m off, off the runway; ق195)
    XW_SLIP_FT: 100, XW_BANK_MAX: 12, XW_BRAKE: 0.2,
    plan: { start: 'preflight', afterStart: 'chocks', aim_m: null, glide: false, taxiIn: false, kias: false, careful: false, lineupStop: false, straight: false, xwind: false, emergency: null, trip: false, short: null, skipRunup: false, track: false, ...plan },
  };
}

// ------------------------------------------------------------------------------------------------ the script in the page
function script(C) {
  const { createPilot } = window.__pilotLib;
  const F = window.__flight, sim = window.__sim, P = F.P, DEG = Math.PI / 180;
  const HC = C.CTL_EVERY * C.STEP;
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const wrap180 = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
  const r1 = (x) => Math.round(x * 10) / 10;
  const AIM_M = Number.isFinite(C.plan.aim_m) ? C.plan.aim_m : C.AIM_M;
  const THR = C.THR, ELEV = C.ELEV, TPA = C.TPA + ((C.plan.short || {}).tpa_ft || 0), PARK = C.PARK, HOLD = C.HOLD, XAIM = THR[0] - AIM_M;
  const kcasOf = ([kias, flaps]) => P.kcasFromKias(kias, flaps);
  const lo = P.v('spd.approach_flaps_full')[0], hi = P.v('spd.approach_flaps_full')[1];
  const BAD = C.plan.short || {};
  const CIRCUIT = { climb: [P.v('spd.vy_sl') + (BAD.vy_kt || 0), 0], pattern: [C.PATTERN_KIAS, 0], abeam: C.ABEAM, base: C.BASE, final: [(lo + hi) / 2, P.v('flaps.max_deg')] };
  const pilot = createPilot({ kcas: C.PILOT_KCAS0 });
  let st = sim.state();
  // the flight model as the pilot reads it (fdm.sens(), fdm.env(), fdm.af), from the hook's state
  const fdm = {
    af: C.af,
    sens: () => ({ w_b: [st.p_dps * DEG, st.q_dps * DEG, st.r_dps * DEG], pitch_deg: st.pitch, roll_deg: st.roll, hdg_deg: st.hdg, onGround: st.onGround,
      kcas: st.kcas, f_b: [0, -(st.slip * C.G0) / C.BALL_K, 0] }),
    env: () => ({ x_m: st.x_m, z_m: st.z_m, agl_ft: st.agl_ft, msl_ft: st.msl_ft, vs_fpm: st.vs_fpm, gs_kt: st.gs_kt, kcas: st.kcas, hdg_deg: st.hdg }),
  };
  const sys = () => F.sys, out = () => F.sys.out, sw = () => F.sys.sw;
  const set = (id, v) => F.set(id, v);              // a switch, as the cockpit's tap
  const release = (id) => F.sys.release(id);        // the end of a held spring position (the cockpit's hold button)
  const inp = {};                                   // the flight controls this tick (one __sim.input)
  const yoke = (el, ail) => { inp.yoke = [el, ail]; };
  const pedals = (r, bl, br) => { inp.pedals = [r, bl, br]; };
  const thr = (x) => { inp.throttle = x; };
  const flaps = (d) => { inp.flaps = d; };
  const park = (v) => { inp.park = v; };
  const kias = () => P.kiasFromKcas(st.kcas, st.flaps_deg);

  let S = {
    phase: C.plan.start, t0: st.t, n: 0, done: false, path: null, seg: 0, thrI: 0, rot: false, thCmd: 0, td: null, slow: null,
    log: [{ name: C.plan.start, t: r1(st.t) }], events: [], crash: null, mark: {}, missionPhase: null, jump: 0, prev: [st.x_m, st.z_m],
    track: [], xwI: { a: 0, r: 0 }, em: { t0: null, k: 0 }, brk: null,
    kiasAir: [],   // the KIAS of every control tick in the air (the mission samples at the same instants: sim/hook.js MISSION_EVERY)
    samples: { maxCrossTrack_m: 0, runup: null, liftoff: null, climb_steady: null, downwind: null, gate300: null, touchdown: null, stop: null, clear: null, shutdown: null, taxiMaxKt: 0, fail: null },
  };
  const tIn = () => st.t - S.t0;
  function go(name) { S.phase = name; S.t0 = st.t; S.mark = {}; S.log.push({ name, t: r1(st.t) }); }
  const once = (k) => (S.mark[k] ? false : (S.mark[k] = true));
  function slowTo(goal) { S.slow = { cmd: st.kcas, goal }; }
  // the throttle of a steady RPM standing still, full rich, in this air (sim/engine.js steadyRpm, bisection)
  function throttleFor(rpm) {
    const rho = (F.env && F.env.rho) || 1.225;
    let a = 0, b = 1;
    for (let i = 0; i < 30; i++) { const m = 0.5 * (a + b); if (sys().engine.steadyRpm({ throttle: m, mixture: 1, rho, tas_ms: 0 }) < rpm) a = m; else b = m; }
    return 0.5 * (a + b);
  }
  function segDist(x, z, a, b) {
    const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz;
    const f = L2 > 0 ? clamp(((x - a[0]) * dx + (z - a[1]) * dz) / L2, 0, 1) : 0;
    return Math.hypot(x - a[0] - f * dx, z - a[1] - f * dz);
  }
  // ---- ground: follow a polyline by pure pursuit, speed by throttle and toe brakes, steering by the pedals (the cold flight's)
  function setPath(pts) { S.path = pts; S.seg = 0; S.thrI = 0.12; }
  function follow({ vmax = 12, vturn = 6, look = 10, stopAtEnd = true }) {
    const p = S.path, x = st.x_m, z = st.z_m;
    let a, b, u, L, along;
    for (;;) {
      a = p[S.seg]; b = p[S.seg + 1];
      L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
      along = (x - a[0]) * u[0] + (z - a[1]) * u[1];
      if (along > L && S.seg < p.length - 2) { S.seg++; continue; }
      break;
    }
    let cross = Infinity;
    for (let j = 0; j < p.length - 1; j++) cross = Math.min(cross, segDist(x, z, p[j], p[j + 1]));
    S.samples.maxCrossTrack_m = Math.max(S.samples.maxCrossTrack_m, cross);
    let rem = look, i = S.seg, pos = clamp(along, 0, L), tx, tz;
    for (;;) {
      const aa = p[i], bb = p[i + 1], LL = Math.hypot(bb[0] - aa[0], bb[1] - aa[1]);
      if (pos + rem <= LL || i === p.length - 2) { const f = Math.min(LL, pos + rem) / LL; tx = aa[0] + (bb[0] - aa[0]) * f; tz = aa[1] + (bb[1] - aa[1]) * f; break; }
      rem -= LL - pos; pos = 0; i++;
    }
    let left = L - along;
    for (let j = S.seg + 1; j < p.length - 1; j++) left += Math.hypot(p[j + 1][0] - p[j][0], p[j + 1][1] - p[j][1]);
    let corner = Infinity;
    if (S.seg < p.length - 2) {
      const c = p[S.seg + 2], v2 = [c[0] - b[0], c[1] - b[1]], n2 = Math.hypot(v2[0], v2[1]);
      const ang = Math.acos(clamp((u[0] * v2[0] + u[1] * v2[1]) / n2, -1, 1)) / DEG;
      if (ang > 20) corner = L - along;
    }
    const gs = st.gs_kt;
    let vT = vmax;
    if (corner < 35) vT = Math.min(vT, vturn);
    if (stopAtEnd) vT = Math.min(vT, Math.max(0, Math.sqrt(Math.max(0, left - 1.5) * 2 * 0.6) / 0.5144));
    const brg = Math.atan2(tx - x, -(tz - z)) / DEG;
    const err = wrap180(brg - st.hdg);
    const rud = clamp(err / 25 - 1.5 * st.r_dps * DEG, -1, 1);
    let bl = 0, br = 0;
    if (Math.abs(err) > 40 && gs < 6) { if (err > 0) br = 0.25; else bl = 0.25; }
    const dv = vT - gs;
    S.thrI = clamp(S.thrI + 0.01 * dv * HC, 0, 0.35);
    let th = clamp(S.thrI + 0.03 * dv, 0, 0.45);
    if (dv < -1.5) { const k = clamp(0.25 * (-dv - 1.5), 0, 1); bl = Math.max(bl, k); br = Math.max(br, k); th = 0; S.thrI = Math.max(0, S.thrI - 0.05 * HC); }
    if (vT === 0) { th = 0; bl = br = 1; }
    if (C.plan.careful && S.brk !== 'done') {   // the brake check: both toe brakes a moment, just after the aircraft moves
      if (S.brk === null && gs > 2) S.brk = st.t;
      if (typeof S.brk === 'number') { if (st.t - S.brk < 0.7) { bl = Math.max(bl, 0.35); br = Math.max(br, 0.35); th = 0; } else S.brk = 'done'; }
    }
    thr(th); pedals(rud, bl, br); yoke(0, 0);
    S.samples.taxiMaxKt = Math.max(S.samples.taxiMaxKt, gs);
    return { left, gs, err, done: stopAtEnd && left < 3 && gs < 0.3 };
  }
  // ---- air: the test pilot; the power by the caller's law
  function fly(power) {
    if (S.xw) crab();
    const c = pilot.step(HC, fdm);
    if (S.xw && st.agl_ft < C.XW_SLIP_FT) slip(c);
    yoke(c.elevator, c.aileron); pedals(c.rudder, 0, 0);
    if (power === 'full') thr(1);
    else if (power === 'idle') thr(0);
    else {
      const err = power - st.vs_fpm;
      S.thrI = clamp(S.thrI + 0.00005 * err * HC, 0.05, 0.9);
      thr(clamp(S.thrI + 0.00025 * err, 0, 1));
    }
  }
  // the crosswind (plan.xwind): the heading that keeps the track on the centreline (a crab), then, low, the wing down into the wind
  // to stop the drift and the pedals to keep the nose along the runway (AFH ch. 9's wing-low method)
  const offOf = (rw) => { const h = rw.hdg * DEG; return (st.x_m - rw.thr[0]) * Math.cos(h) + (st.z_m - rw.thr[1]) * Math.sin(h); };
  function crab() {
    const rw = S.xw, off = offOf(rw), drift = wrap180(st.trk - st.hdg);
    S.xwD = S.xwD === undefined ? drift : S.xwD + (drift - S.xwD) * Math.min(1, HC / 2);
    pilot.set({ rwy: null, hdg_deg: rw.hdg - clamp(0.4 * off, -20, 20) - S.xwD });
  }
  function slip(c) {
    const rw = S.xw, off = offOf(rw), lat = st.gs_kt * 0.5144 * Math.sin(wrap180(st.trk - rw.hdg) * DEG);   // m/s, + to the right
    const err = clamp(-0.25 * off, -2, 2) - lat;
    if (!st.onGround) S.xwI.a = clamp(S.xwI.a + 1.2 * err * HC, -C.XW_BANK_MAX, C.XW_BANK_MAX);
    const phi = clamp(S.xwI.a + 4 * err, -C.XW_BANK_MAX, C.XW_BANK_MAX);
    const hE = wrap180(rw.hdg - st.hdg);
    S.xwI.r = clamp(S.xwI.r + 0.06 * hE * HC, -0.8, 0.8);
    S.xwI.k = clamp((S.xwI.k || 0) + 0.02 * (phi - st.roll) * HC, -0.6, 0.6);
    c.aileron = clamp(S.xwI.k + 0.05 * (phi - st.roll) - 0.4 * st.p_dps * DEG, -1, 1);
    c.rudder = clamp(S.xwI.r + 0.06 * hE - 1.0 * st.r_dps * DEG, -1, 1);
  }
  const pathAgl = (distM) => Math.min((TPA - ELEV) * C.FT, distM * Math.tan(C.GLIDE_DEG * DEG)) / C.FT;
  function vsFor(distM, gsKt) {
    const hc = pathAgl(distM), h = st.msl_ft - ELEV;
    const slope = hc < TPA - ELEV ? -gsKt * 101.27 * Math.tan(C.GLIDE_DEG * DEG) : 0;
    return clamp(slope + 2 * (hc - h), -900, 700);
  }
  // the trip's descent: the 3° path to the arrival's aim point, never above the cruise height
  function tripVs(distM) {
    const A = C.TRIP.ARR, top = P.v('game.mission.cruise_ft') - A.elev, hc = Math.min(top, distM * Math.tan(C.GLIDE_DEG * DEG) / C.FT), h = st.msl_ft - A.elev;
    return clamp((hc < top ? -st.gs_kt * 101.27 * Math.tan(C.GLIDE_DEG * DEG) : 0) + 2 * (hc - h), -900, 700);
  }
  // the item the mission waits for has been right for a moment (its own dwell and a little more), so the list has moved past it
  function listQuiet(id) {
    const c = F.mission.current();
    if (c && c.list === id && c.auto && c.now !== true) S.mark.quiet = st.t;
    if (S.mark.quiet === undefined) S.mark.quiet = st.t;
    return st.t - S.mark.quiet >= 2.5;
  }
  // ---- the emergency lists (plan.emergency "list"): the items a pilot does with the switches, two seconds apart, in the list's
  // order: mission 6 (engine failure after takeoff) and mission 7 (LOW VOLTS: from the annunciator the pilot sees)
  const DO = {
    em_fail_after_to: [() => { inp.mixture = 0; }, () => set('fuel.shutoff', 'OFF'), () => set('eng.mags', 'OFF'), () => { set('elec.alt', 'OFF'); set('elec.bat', 'OFF'); }],
    em_low_volts: [() => { set('elec.avn1', 'OFF'); set('elec.avn2', 'OFF'); }, () => set('cb.alt_field', 'IN'), () => set('elec.alt', 'OFF'), () => set('elec.alt', 'ON'),
      () => {}, () => { set('elec.avn1', 'ON'); set('elec.avn2', 'ON'); }],
  };
  function emergency() {
    const id = C.plan.glide ? 'em_fail_after_to' : 'em_low_volts', L = DO[id], E = S.em;
    if (E.t0 === null) {
      if (id === 'em_low_volts' && !(out().annun || []).includes('LOW VOLTS')) return;   // the pilot acts on what he sees
      E.t0 = st.t; S.samples.em = { seen_t: r1(st.t), agl_ft: r1(st.agl_ft) };
    }
    if (E.k < L.length && st.t - E.t0 >= 2 * (E.k + 1)) { L[E.k](); E.k++; if (E.k === L.length) Object.assign(S.samples.em, { done_t: r1(st.t), volts: r1(out().elec.mainV), low: (out().annun || []).includes('LOW VOLTS') }); }
  }

  // the taxi routes, from the world's taxiway centrelines (A2 north off the ramp, A east, A3 south to the hold-short line)
  const rampExit = [C.A2[0][0], C.A2[0][1] + 15];
  const OUT = [[PARK.pos[0], PARK.pos[1]], [PARK.pos[0], rampExit[1]], rampExit, C.A2[1], C.TA[1], [C.A3[1][0], HOLD.pos[1] + 11]];
  const LINEUP = [OUT[OUT.length - 1], [THR[0], THR[1] + 10], [THR[0] - 17, THR[1]], [THR[0] - 32, THR[1]]];

  const PH = {
    // the cabin's preflight items: the battery on (the fuel gauges, the flaps), then off; the walk-around is the test's (its cards)
    preflight() {
      if (once('bat')) set('elec.bat', 'ON');
      if (tIn() >= 3 && once('batoff')) set('elec.bat', 'OFF');
      if (tIn() >= 6) go('walk');
    },
    walk() {},          // the test walks around the aircraft on the page's walk-around cards and boards; then go("before_start")
    before_start() {
      const t = tIn();
      if (once('items')) {
        S.park0 = [st.x_m, st.z_m];
        thr(P.v('start.throttle_open_in') / P.v('eng.throttle_travel_in'));
        inp.mixture = 0;
        set('elec.stby', 'TEST');
      }
      if (t >= P.v('start.stby_test_s') && once('arm')) { release('elec.stby'); set('elec.stby', 'ARM'); }
      if (t >= P.v('start.stby_test_s') + 1 && once('master')) { set('elec.bat', 'ON'); set('elec.alt', 'ON'); set('lights.beacon', 'ON'); }
      if (t >= P.v('start.stby_test_s') + 2 && once('prime')) { set('fuel.pump', 'ON'); inp.mixture = 1; }
      if (t >= P.v('start.stby_test_s') + 2 + P.v('engine.prime_s')[0] && once('primed')) { inp.mixture = 0; set('fuel.pump', 'OFF'); go('start'); }
    },
    start() {
      if (once('crank')) set('eng.mags', 'START');
      if (out().eng.running && once('fire')) { inp.mixture = 1; release('eng.mags'); S.mark.fire_t = tIn(); }
      if (tIn() > 10 && !out().eng.running) { S.crash = { cause: 'no_start' }; S.done = true; return; }
      if (S.mark.fire && out().eng.oilP >= P.v('oil.press_green')[0]) {
        S.samples.oil_s = r1(tIn() - S.mark.fire_t);
        thr(C.TAXI_THR);
        set('elec.avn1', 'ON'); set('elec.avn2', 'ON'); set('lights.nav', 'ON'); set('lights.taxi', 'ON');
        go(C.plan.afterStart === 'careful' ? 'hold' : C.plan.afterStart);
      }
    },
    // the engine idling after the start; careful: the throttle back to an idle in the green band until the after-start list is
    // seen (its RPM item), then on
    hold() {
      if (!C.plan.careful) { thr(C.TAXI_THR); return; }
      if (once('th')) S.mark.th = throttleFor(0.5 * (P.v('engine.ground_rpm')[0] + P.v('engine.ground_rpm')[1]));
      thr(S.mark.th);
      if (C.plan.afterStart === 'careful' && listQuiet('after_start')) go('chocks');
    },
    // mission 2: the engine idles on the ramp; the taxi light on, then off the brakes
    ramp_running() {
      if (once('items')) { set('lights.taxi', 'ON'); }
      thr(0.05);
      if (tIn() >= 3) go('chocks');
    },
    // a mission's chocks came off in the walk-around: the parking brake off, the taxi
    chocks() { park('OFF'); setPath(C.plan.skipRunup ? OUT.concat(LINEUP.slice(1)) : OUT); go('taxi_out'); },
    taxi_out() {
      const r = follow({ vmax: 12, vturn: 6, look: 12 });
      if (r.done && C.plan.skipRunup) { park('SET'); pedals(0, 0, 0); go('stopped'); return; }
      if (r.done) { park('SET'); pedals(0, 0, 0); S.samples.hold = { x_m: r1(st.x_m), z_m: r1(st.z_m) }; go('runup'); }
    },
    // the run-up at the hold-short line: parking brake SET, engine.runup_rpm, the magnetos one at a time
    runup() {
      const t = tIn(), o = out();
      if (once('pos')) S.mark.pos = [st.x_m, st.z_m];
      const rpmT = P.v('engine.runup_rpm');
      if (once('set')) S.mark.th = throttleFor(rpmT);
      if (t < 8) { S.mark.th = clamp(S.mark.th + 1e-5 * (rpmT - o.eng.rpm), 0, 1); thr(S.mark.th); return; }
      if (once('both0')) S.mark.both = o.eng.rpm;
      if (t < 12) { if (once('L')) set('eng.mags', 'L'); return; }
      if (once('Lr')) { S.mark.l = o.eng.rpm; set('eng.mags', 'BOTH'); }
      if (t < 15) return;
      if (once('R')) set('eng.mags', 'R');
      if (t < 19) return;
      if (once('Rr')) {
        S.mark.r = o.eng.rpm; set('eng.mags', 'BOTH');
        S.samples.runup = { rpm: r1(S.mark.both), drop_l: r1(S.mark.both - S.mark.l), drop_r: r1(S.mark.both - S.mark.r), moved_m: Math.hypot(st.x_m - S.mark.pos[0], st.z_m - S.mark.pos[1]) };
      }
      if (t < 22) return;
      if (C.plan.careful) {   // idle first (the list's), the strobes, a moment, then the parking brake off in lineup
        thr(0);
        if (once('idle')) { S.mark.idle_t = t; set('lights.strobe', 'ON'); }
        if (t - S.mark.idle_t < 4) return;
      }
      thr(C.TAXI_THR);
      go('lineup');
    },
    lineup() {
      if (once('go')) { park('OFF'); set('lights.strobe', 'ON'); set('lights.land', 'ON'); setPath(LINEUP); }
      if (C.plan.careful && tIn() < 2) { thr(0); return; }   // the brake off, the aircraft still a moment
      const r = follow({ vmax: 6, vturn: 5, look: 8 });
      if (r.done && C.plan.lineupStop) { park('SET'); pedals(0, 0, 0); go('stopped'); return; }
      if (r.done) { pilot.set({ kcas: kcasOf(CIRCUIT.climb), rwy: { thr: THR, hdg_deg: C.HDG }, hdg_deg: undefined, flare_ft: 0 }); go('takeoff'); }
    },
    takeoff() {
      if (C.plan.careful && tIn() < 2) { if (once('ll')) set('lights.land', 'ON'); return; }   // the landing light before the throttle
      thr(1);
      if (once('setup') && C.plan.start === 'takeoff') { flaps(0); park('OFF'); pilot.set({ kcas: kcasOf(CIRCUIT.climb), rwy: { thr: THR, hdg_deg: C.HDG }, hdg_deg: undefined, flare_ft: 0 }); }
      if (!S.mark.air) {
        const c = pilot.step(HC, fdm);
        pedals(c.rudder, 0, 0);
        if (!S.rot && kias() >= P.v('spd.rotate')) { S.rot = true; S.thCmd = st.pitch; }
        if (S.rot) S.thCmd = Math.min(C.ROT_DEG, S.thCmd + C.ROT_DPS * HC);
        const q = st.q_dps * DEG;
        const el = S.rot ? clamp(C.ROLL_ELEV + 0.15 * (S.thCmd - st.pitch) - 6 * q, -1, 1) : clamp(0.15 * (2 - st.pitch) - 6 * q, -1, C.ROLL_ELEV);
        yoke(el, c.aileron);
        if (!st.onGround && st.agl_ft > 5 && once('air')) pilot.set({ pitch_ref_deg: st.pitch });
        return;
      }
      fly('full');
      if (C.plan.trip && st.agl_ft >= C.XWIND_AGL_FT) { go('trip_climb'); return; }
      if (C.plan.straight) return;
      if (st.agl_ft >= C.STEADY_AGL_FT) {
        const a = S.samples.climb_steady || (S.samples.climb_steady = { n: 0, fpm: 0, kias: 0 });
        if (a.n !== undefined) { a.n++; a.fpm += st.vs_fpm; a.kias += kias(); }
      }
      if (st.agl_ft >= C.XWIND_AGL_FT && !C.plan.glide) {
        const a = S.samples.climb_steady;
        if (a && a.n) S.samples.climb_steady = { fpm: r1(a.fpm / a.n), kias: r1(a.kias / a.n) };
        pilot.set({ rwy: null, hdg_deg: 180 }); go('crosswind');
      }
    },
    crosswind() {
      if (st.msl_ft < TPA - 60) fly('full');
      else { if (once('lvl')) { pilot.set({ kcas: kcasOf(CIRCUIT.pattern) }); S.thrI = C.LEVEL_THR0; } fly(vsFor(1e9, st.gs_kt)); }
      if (st.z_m >= C.DOWNWIND_Z_M - 250) { pilot.set({ hdg_deg: 90 }); go('downwind'); }
    },
    downwind() {
      const xb = THR[0] + C.BASE_PAST_M;
      if (C.plan.start === 'downwind' && !S.started) { S.started = true; S.mark.lvl = true; S.thrI = 0.4; pilot.set({ kcas: kcasOf([P.v('game.pattern.downwind_kias'), 0]), rwy: null, hdg_deg: 90 }); }
      if (st.msl_ft < TPA - 60 && !S.mark.lvl) fly('full');
      else {
        if (once('lvl')) { pilot.set({ kcas: kcasOf(CIRCUIT.pattern) }); if (S.thrI < 0.3) S.thrI = C.LEVEL_THR0; }
        if (st.x_m >= THR[0] && once('abeam')) {
          flaps(CIRCUIT.abeam[1]); slowTo(kcasOf(CIRCUIT.abeam));
          S.samples.downwind = { msl_ft: r1(st.msl_ft), kias: r1(kias()), z_m: r1(st.z_m) };
        }
        fly(vsFor((xb - st.x_m) + st.z_m + (xb - XAIM), st.gs_kt));
      }
      if (st.x_m >= xb - 200) { pilot.set({ hdg_deg: 0 }); flaps(CIRCUIT.base[1]); slowTo(kcasOf(CIRCUIT.base)); go('base'); }
    },
    base() {
      fly(vsFor(st.z_m + (st.x_m - XAIM), st.gs_kt));
      if (st.z_m <= C.FINAL_Z_M) {
        flaps(CIRCUIT.final[1]);
        pilot.set({ rwy: { thr: THR, hdg_deg: C.HDG }, flare_ft: 20, tau_s: 3 }); slowTo(kcasOf(CIRCUIT.final));
        go('final');
      }
    },
    final() {
      if (C.plan.xwind && !S.xw) S.xw = { thr: THR, hdg: C.HDG };
      if (once('setup') && C.plan.start === 'final') { flaps(CIRCUIT.final[1]); pilot.set({ kcas: kcasOf(CIRCUIT.final), rwy: { thr: THR, hdg_deg: C.HDG }, hdg_deg: undefined, flare_ft: 20, tau_s: 3 }); S.thrI = 0.3; }
      if (st.agl_ft < 20 || S.mark.idle) { S.mark.idle = true; fly('idle'); }
      else fly(vsFor(Math.hypot(st.x_m - XAIM, st.z_m - THR[1]), st.gs_kt));
      if (st.agl_ft < 300 && st.agl_ft > 200 && once('gate')) S.samples.gate300 = { kias: r1(kias()), cl_m: r1(st.z_m - THR[1]), vs_fpm: Math.round(st.vs_fpm) };
      if (S.td) go('rollout');
    },
    // mission 6: the engine stopped in the climb; best glide straight ahead, the flare, the landing (the failure's list is the
    // test's to read, the script does none of its items)
    glide() {
      if (once('setup')) { pilot.set({ kcas: kcasOf([P.v('spd.best_glide') + (BAD.glide_kt || 0), 0]), flare_ft: 20, tau_s: 3 }); }
      if (C.plan.emergency === 'list') emergency();
      fly('idle');
      if (S.td) go('rollout');
    },
    // on the wheels: idle, the attitude held while the nose comes down, then the toe brakes; a mission at its home field goes on up A2
    rollout() {
      const c = pilot.step(HC, fdm);
      thr(0);
      const brake = tIn() > 2 ? (S.xw ? C.XW_BRAKE : C.BRAKE) : 0;
      if (S.xw) {   // the yoke turned into the wind as the speed falls, the centreline by the pedals (the pilot's ground law)
        pilot.set({ rwy: { thr: S.xw.thr, hdg_deg: S.xw.hdg }, hdg_deg: undefined });
        const w = wrap180(st.wind.dir - st.hdg), into = st.wind.kt > 0.5 ? Math.sign(Math.sin(w * DEG)) : 0;
        c.aileron = clamp(into * (0.3 + 0.1 * tIn()), -1, 1);
      }
      yoke(tIn() > 2 ? 0 : c.elevator, c.aileron);
      pedals(c.rudder, brake, brake);
      const stopKt = C.plan.taxiIn ? 12 : 0.5;
      if (st.gs_kt < stopKt && tIn() > 3) {
        S.samples.stop = { x_m: r1(st.x_m), z_m: r1(st.z_m), gs_kt: r1(st.gs_kt) };
        if (!C.plan.taxiIn) { park('SET'); pedals(0, 0, 0); go('stopped'); return; }
        const exit = [[st.x_m, THR[1]], [C.A2[2][0] + 18, THR[1]], [C.A2[2][0], THR[1] + 12], [C.A2[2][0], HOLD.pos[1] + 24]];
        setPath(exit.concat([[C.A2[0][0], rampExit[1]], [PARK.pos[0], rampExit[1]], [PARK.pos[0], PARK.pos[1]]]));
        go('taxi_clear');
      }
    },
    stopped() { thr(0); },
    // ---- mission 8: from the hold-short line of 09 onto the runway, the takeoff, the climb on course, the checkpoint, the second
    // leg, the descent to a straight-in final of XNKL 05
    hold_lineup() {
      const D = C.TRIP.DEP;
      if (once('go')) { park('OFF'); set('lights.strobe', 'ON'); set('lights.land', 'ON'); setPath([[st.x_m, st.z_m], [D.thr[0], 10], [D.thr[0] + 17, D.thr[1]], [D.thr[0] + 32, D.thr[1]]]); }
      const r = follow({ vmax: 6, vturn: 5, look: 8 });
      if (r.done) { pilot.set({ kcas: kcasOf(CIRCUIT.climb), rwy: { thr: D.thr, hdg_deg: D.hdg }, hdg_deg: undefined, flare_ft: 0 }); go('takeoff'); }
    },
    trip_climb() {
      const goal = P.v('game.mission.cruise_ft') + (BAD.cruise_ft || 0);
      fly('full');
      if (st.msl_ft >= goal - 60) { pilot.set({ kcas: kcasOf([C.TRIP.CRUISE_KIAS, 0]) }); S.thrI = C.LEVEL_THR0; go('trip_leg'); }
    },
    trip_leg() {
      const T = C.TRIP, goal = P.v('game.mission.cruise_ft') + (BAD.cruise_ft || 0), leg2 = !!S.leg2;
      const to = leg2 ? T.ARR.pos : T.FIX, dx = to[0] - st.x_m, dz = to[1] - st.z_m, d = Math.hypot(dx, dz);
      pilot.set({ rwy: null, hdg_deg: ((Math.atan2(dx, -dz) / DEG) + 360) % 360 });
      fly(clamp(4 * (goal - st.msl_ft), -500, 700));
      if (!leg2 && d < T.TURN_LEAD_M) S.leg2 = true;
      if (leg2 && S.missionPhase === 'descent') { slowTo(kcasOf([T.DESC_KIAS, 0])); go('trip_descent'); }
    },
    trip_descent() {
      const T = C.TRIP, u = [Math.sin(T.ARR.hdg * DEG), -Math.cos(T.ARR.hdg * DEG)], L = T.FINAL_NM * 1852;
      const F0 = [T.ARR.thr[0] - u[0] * L, T.ARR.thr[1] - u[1] * L];
      const dx = F0[0] - st.x_m, dz = F0[1] - st.z_m, d = Math.hypot(dx, dz);
      pilot.set({ rwy: null, hdg_deg: ((Math.atan2(dx, -dz) / DEG) + 360) % 360 });
      fly(tripVs(d + L));
      if (d < 2500 && once('f10')) { flaps(CIRCUIT.abeam[1]); slowTo(kcasOf(CIRCUIT.abeam)); }
      if (d < 600) { S.rwa = T.ARR; pilot.set({ rwy: { thr: T.ARR.thr, hdg_deg: T.ARR.hdg }, hdg_deg: undefined }); flaps(CIRCUIT.base[1]); go('trip_final'); }
    },
    trip_final() {
      const T = C.TRIP, u = [Math.sin(T.ARR.hdg * DEG), -Math.cos(T.ARR.hdg * DEG)], aim = [T.ARR.thr[0] + u[0] * AIM_M, T.ARR.thr[1] + u[1] * AIM_M];
      const d = Math.hypot(st.x_m - aim[0], st.z_m - aim[1]);
      if (d < 4500 && once('full')) { flaps(CIRCUIT.final[1]); pilot.set({ flare_ft: 20, tau_s: 3 }); slowTo(kcasOf(CIRCUIT.final)); }
      if (st.agl_ft < 20 || S.mark.idle) { S.mark.idle = true; fly('idle'); } else fly(tripVs(d));
      if (S.td) go('rollout');
    },
    taxi_clear() {
      if (once('flaps')) { flaps(0); set('lights.land', 'OFF'); set('lights.strobe', 'OFF'); }
      const r = follow({ vmax: 10, vturn: 6, look: 9 });
      if (r.done) {
        S.samples.clear = { x_m: r1(st.x_m), z_m: r1(st.z_m), hdg: r1(st.hdg) };
        park('SET'); pedals(0, 0, 0);
        go('shutdown');
      }
    },
    // the IM's shutdown: avionics off, mixture idle cut-off, magnetos off, master off
    shutdown() {
      const t = tIn();
      if (once('avn')) { thr(0); set('elec.avn1', 'OFF'); set('elec.avn2', 'OFF'); set('lights.strobe', 'OFF'); set('lights.land', 'OFF'); set('lights.taxi', 'OFF'); }
      if (t >= 2 && once('cut')) inp.mixture = 0;
      if (t >= 2 && !out().eng.running && out().eng.rpm < 1 && once('mags')) { set('eng.mags', 'OFF'); S.mark.stopped = t; }
      if (S.mark.mags && t >= S.mark.stopped + 1 && once('master')) {
        set('lights.beacon', 'OFF'); set('lights.nav', 'OFF'); set('elec.alt', 'OFF'); set('elec.bat', 'OFF'); set('elec.stby', 'OFF');
        S.samples.shutdown = { t_stop_s: r1(S.mark.stopped - 2) };
      }
      if (S.mark.master && t >= S.mark.stopped + 3) go('secure');
    },
    // the mission says secure: the test puts the chocks and the pitot cover back from the mission panel (phase "install")
    secure() { if (S.missionPhase === 'secure') go('install'); },
    install() {},
    wait() {},
    done() {},
  };
  function tick() {
    st = sim.state();
    for (const k of Object.keys(inp)) delete inp[k];
    if (C.plan.emergency === 'list' && !C.plan.glide) emergency();
    PH[S.phase]();
    if (S.slow && S.slow.cmd > S.slow.goal) { S.slow.cmd = Math.max(S.slow.goal, S.slow.cmd - C.SLOW_KT_S * HC); pilot.set({ kcas: S.slow.cmd }); }
    if (Object.keys(inp).length) sim.input(inp);
    sim.step(C.CTL_EVERY);
    S.n += C.CTL_EVERY;
    for (const e of sim.events()) {
      S.events.push(e);
      if (e.kind === 'liftoff' && !S.samples.liftoff) S.samples.liftoff = { t: e.t, kias: r1(kias()), x_m: r1(st.x_m) };
      if (e.kind === 'touchdown' && !S.td) { S.td = { ...e }; S.samples.touchdown = { ...e }; }
    }
    st = sim.state();
    S.jump = Math.max(S.jump, Math.hypot(st.x_m - S.prev[0], st.z_m - S.prev[1]));   // the largest move in one tick (no teleport)
    S.prev = [st.x_m, st.z_m];
    if (!st.onGround && C.plan.kias) S.kiasAir.push(r1(kias()));
    // the flight model's own state after this tick, at the instant the mission sampled its instruments (sim/hook.js MISSION_EVERY)
    if (C.plan.track) S.track.push([st.t, kias(), st.msl_ft, st.agl_ft, st.hdg, st.x_m, st.z_m, st.onGround ? 1 : 0, st.flaps_deg, st.rpm, st.gs_kt, st.trk].map((x) => Math.round(x * 1000) / 1000));
    if (st.crashed && !S.crash) { S.crash = st.crashed; S.done = true; }
    // the mission's phase and its end (read every 15 ticks: half a second)
    if ((S.n / C.CTL_EVERY) % 15 === 0 || ['secure', 'wait', 'glide', 'takeoff', 'hold', 'trip_leg'].includes(S.phase)) {
      const ms = F.mission.state();
      if (ms) {
        S.missionPhase = ms.phase;
        if (ms.over) { S.over = ms.over; S.done = true; }
        if (C.plan.glide && !S.mark.failSeen && ms.fired && ms.fired.length) {
          S.mark.failSeen = true; S.samples.fail = { agl_ft: r1(st.agl_ft), kias: r1(kias()), t: r1(st.t), phase: ms.phase };
          if (S.phase === 'takeoff' || S.phase === 'crosswind') go('glide');
        }
      }
    }
  }
  // run up to n control ticks; stops early at a phase change or the end
  function run(n) {
    const from = S.phase;
    for (let i = 0; i < n && !S.done && S.phase === from; i++) tick();
    return { phase: S.phase, done: S.done, over: S.over || null, missionPhase: S.missionPhase, t: st.t, hdg: st.hdg, agl_ft: st.agl_ft, msl_ft: st.msl_ft, kias: kias(), x_m: st.x_m, z_m: st.z_m, gs_kt: st.gs_kt, rpm: st.rpm, crash: S.crash };
  }
  window.__mpilot = { run, go(p) { st = sim.state(); go(p); return S.phase; }, get S() { return S; }, get phase() { return S.phase; } };
  return true;
}

module.exports = { bundle, config, script };
