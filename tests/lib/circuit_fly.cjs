// A pilot for the page's own flight loop (CommonJS; tests/flight_circuit_test.js and tests/cockpit_unify_test.js): the pilot of
// tests/sim/lib/pilot.mjs bundled as it is, and the left circuit of tests/sim/lib/cold_flight.mjs from the line-up on runway 27, ported to
// the page. It reads window.__sim.state() and moves the controls through window.__sim.input() only; nothing of it is in the product.
//   const c = await circuit(ROOT)   { lib, CFG, world, APT, RWY, END27, L27, halfTrack_m }
//   in the page: lib as a script, then `(${circuitScript})(${JSON.stringify(c.CFG)})` gives window.__circuit { run(n), S }
const fs = require('fs'), path = require('path');
const FT = 0.3048, STOP_KT = 0.5;   // method: under STOP_KT the aircraft is stopped
async function circuit(ROOT) {
  const world = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/world.json'), 'utf8'));
  const { runwayLayout } = await import(path.join(ROOT, 'sim/markings.js'));
  const { flightData, createColdFlight, CTL_EVERY } = await import(path.join(ROOT, 'tests/sim/lib/cold_flight.mjs'));
  const { STEP } = await import(path.join(ROOT, 'sim/loop.js'));
  const APT = world.airports[0], RWY = APT.runways[0], END27 = RWY.ends.find((e) => e.id === '27');
  const L27 = runwayLayout(RWY, world.standards).ends.find((e) => e.id === '27');
  const D = flightData();
  const cf = createColdFlight({ values: D.values, data: D.data });
  const af = { contacts: cf.fdm.af.contacts.filter((c) => ['tail', 'main_l', 'main_r'].includes(c.id)).map((c) => ({ id: c.id, pos_s: c.pos_s.slice(), radius: c.radius })) };
  const ml = af.contacts.find((c) => c.id === 'main_l'), mr = af.contacts.find((c) => c.id === 'main_r');
  const esbuild = require(path.join(ROOT, 'node_modules/esbuild'));
  const lib = esbuild.buildSync({ entryPoints: [path.join(ROOT, 'tests/sim/lib/pilot.mjs')], bundle: true, format: 'iife', globalName: '__pilotLib', write: false, logLevel: 'silent' }).outputFiles[0].text;
  // the cold flight's method constants (tests/sim/lib/cold_flight.mjs), the values the page reads itself (P)
  const CFG = { CTL_EVERY, STEP, FT, G0: 9.80665, BALL_K: cf.P.v('airdata.ball_k'), af,
    THR: END27.thr, HDG: END27.hdg, ELEV: APT.elev_ft, TPA: APT.tpa_ft,
    GLIDE_DEG: 3, AIM_M: 300, XWIND_AGL_FT: 500, DOWNWIND_Z_M: 900, BASE_PAST_M: 2500, FINAL_Z_M: 450,
    ROLL_ELEV: 0.25, ROT_DEG: 10, ROT_DPS: 3, PATTERN_KIAS: 85, ABEAM: [75, 10], BASE: [70, 20], PILOT_KCAS0: 70, LEVEL_THR0: 0.55, SLOW_KT_S: 1,
    BRAKE: 0.45, STOP_KT };
  return { lib, CFG, world, APT, RWY, END27, L27, halfTrack_m: Math.abs(ml.pos_s[1] - mr.pos_s[1]) / 2 };
}
// The circuit of tests/sim/lib/cold_flight.mjs from the line-up on: its constants and laws, on the page's hook. C = the
// numbers from the test (world.json, the airframe, the values through the page's own P).
function circuitScript(C) {
  const { createPilot, tailStrikeDeg } = window.__pilotLib;
  const P = window.__flight.P, sim = window.__sim, DEG = Math.PI / 180;
  const HC = C.CTL_EVERY * C.STEP;
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const XAIM = C.THR[0] - C.AIM_M;
  const kcasOf = ([kias, flaps]) => P.kcasFromKias(kias, flaps);
  const lo = P.v('spd.approach_flaps_full')[0], hi = P.v('spd.approach_flaps_full')[1];
  const CIRCUIT = { climb: [P.v('spd.vy_sl'), 0], pattern: [C.PATTERN_KIAS, 0], abeam: C.ABEAM, base: C.BASE, final: [(lo + hi) / 2, P.v('flaps.max_deg')] };
  const TH_STRIKE = tailStrikeDeg(C.af);
  const pilot = createPilot({ kcas: C.PILOT_KCAS0 });
  let st = sim.state();
  // the flight model as the pilot reads it (fdm.sens(), fdm.env(), fdm.af), from the hook's state
  const fdm = {
    af: C.af,
    sens: () => ({ w_b: [st.p_dps * DEG, st.q_dps * DEG, st.r_dps * DEG], pitch_deg: st.pitch, roll_deg: st.roll, hdg_deg: st.hdg, onGround: st.onGround,
      kcas: st.kcas, f_b: [0, -(st.slip * C.G0) / C.BALL_K, 0] }),
    env: () => ({ x_m: st.x_m, z_m: st.z_m, agl_ft: st.agl_ft, msl_ft: st.msl_ft, vs_fpm: st.vs_fpm, gs_kt: st.gs_kt, kcas: st.kcas, hdg_deg: st.hdg }),
  };
  const S = { phase: 'takeoff', t0: st.t, thrI: 0, rot: false, thCmd: 0, mark: {}, slow: null, td: null, liftoff: null, events: [], log: [{ name: 'takeoff', t: st.t }],
    dw: { n: 0, maxDev: 0, minFt: Infinity, maxFt: -Infinity }, abeam: null, stop: null, crash: null, done: false };
  const inp = {};   // what this tick sets (one __sim.input call)
  const yoke = (el, ail) => { inp.yoke = [el, ail]; };
  const pedals = (r, bl, br) => { inp.pedals = [r, bl, br]; };
  const thr = (x) => { inp.throttle = x; };
  const flaps = (d) => { inp.flaps = d; };
  const kias = () => P.kiasFromKcas(st.kcas, st.flaps_deg);
  const tIn = () => st.t - S.t0;
  const once = (k) => (S.mark[k] ? false : (S.mark[k] = true));
  function go(name) { S.phase = name; S.t0 = st.t; S.mark = {}; S.log.push({ name, t: st.t }); }
  function slowTo(goal) { S.slow = { cmd: st.kcas, goal }; }
  function fly(power) {
    const c = pilot.step(HC, fdm);
    yoke(c.elevator, c.aileron); pedals(c.rudder, 0, 0);
    if (power === 'full') thr(1);
    else if (power === 'idle') thr(0);
    else {
      const err = power - st.vs_fpm;
      S.thrI = clamp(S.thrI + 0.00005 * err * HC, 0.05, 0.9);
      thr(clamp(S.thrI + 0.00025 * err, 0, 1));
    }
  }
  const pathAgl = (distM) => Math.min((C.TPA - C.ELEV) * C.FT, distM * Math.tan(C.GLIDE_DEG * DEG)) / C.FT;
  function vsFor(distM, gsKt) {
    const hc = pathAgl(distM), h = st.msl_ft - C.ELEV;
    const slope = hc < C.TPA - C.ELEV ? -gsKt * 101.27 * Math.tan(C.GLIDE_DEG * DEG) : 0;
    return clamp(slope + 2 * (hc - h), -900, 700);
  }
  const PH = {
    takeoff() {
      thr(1);
      if (once('setup')) { flaps(0); inp.park = 'OFF'; pilot.set({ kcas: kcasOf(CIRCUIT.climb), rwy: { thr: C.THR, hdg_deg: C.HDG }, hdg_deg: undefined, flare_ft: 0 }); }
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
      if (st.agl_ft >= C.XWIND_AGL_FT) { pilot.set({ rwy: null, hdg_deg: 180 }); go('crosswind'); }
    },
    crosswind() {
      if (st.msl_ft < C.TPA - 60) fly('full');
      else { if (once('lvl')) { pilot.set({ kcas: kcasOf(CIRCUIT.pattern) }); S.thrI = C.LEVEL_THR0; } fly(vsFor(1e9, st.gs_kt)); }
      if (st.z_m >= C.DOWNWIND_Z_M - 250) { pilot.set({ hdg_deg: 90 }); go('downwind'); }
    },
    downwind() {
      const xb = C.THR[0] + C.BASE_PAST_M;
      if (st.msl_ft < C.TPA - 60 && !S.mark.lvl) fly('full');
      else {
        if (once('lvl')) { pilot.set({ kcas: kcasOf(CIRCUIT.pattern) }); if (S.thrI < 0.3) S.thrI = C.LEVEL_THR0; }
        if (st.x_m >= C.THR[0] && once('abeam')) {
          flaps(CIRCUIT.abeam[1]); slowTo(kcasOf(CIRCUIT.abeam));
          S.abeam = { msl_ft: st.msl_ft, kias: kias(), z_m: st.z_m, t: st.t };
        }
        const dist = (xb - st.x_m) + st.z_m + (xb - XAIM);
        fly(vsFor(dist, st.gs_kt));
      }
      if (st.x_m >= xb - 200) { pilot.set({ hdg_deg: 0 }); flaps(CIRCUIT.base[1]); slowTo(kcasOf(CIRCUIT.base)); go('base'); }
    },
    base() {
      fly(vsFor(st.z_m + (st.x_m - XAIM), st.gs_kt));
      if (st.z_m <= C.FINAL_Z_M) {
        flaps(CIRCUIT.final[1]);
        pilot.set({ rwy: { thr: C.THR, hdg_deg: C.HDG }, flare_ft: 20, tau_s: 3 }); slowTo(kcasOf(CIRCUIT.final));
        go('final');
      }
    },
    final() {
      if (st.agl_ft < 20 || S.mark.idle) { S.mark.idle = true; fly('idle'); }
      else fly(vsFor(Math.hypot(st.x_m - XAIM, st.z_m - C.THR[1]), st.gs_kt));
      if (S.td) go('rollout');
    },
    // on the wheels: idle, the attitude held while the nose comes down, then the toe brakes to a stop on the runway
    rollout() {
      const c = pilot.step(HC, fdm);
      thr(0);
      const brake = tIn() > 2 ? C.BRAKE : 0;
      yoke(tIn() > 2 ? 0 : c.elevator, c.aileron);
      pedals(c.rudder, brake, brake);
      if (st.gs_kt < C.STOP_KT && tIn() > 3) { inp.park = 'SET'; pedals(0, 0, 0); S.stop = { x_m: st.x_m, z_m: st.z_m, hdg: st.hdg, t: st.t }; S.done = true; go('stopped'); }
    },
    stopped() {},
  };
  function tick() {
    st = sim.state();
    for (const k of Object.keys(inp)) delete inp[k];
    PH[S.phase]();
    if (S.slow && S.slow.cmd > S.slow.goal) { S.slow.cmd = Math.max(S.slow.goal, S.slow.cmd - C.SLOW_KT_S * HC); pilot.set({ kcas: S.slow.cmd }); }
    sim.input(inp);
    sim.step(C.CTL_EVERY);
    for (const e of sim.events()) {
      S.events.push(e);
      if (e.kind === 'liftoff' && !S.liftoff) S.liftoff = { t: e.t, kias: kias(), x_m: st.x_m };
      if (e.kind === 'touchdown' && !S.td) S.td = { ...e };
    }
    st = sim.state();
    if (st.crashed && !S.crash) { S.crash = st.crashed; S.done = true; }
    // the downwind's altitude, from the level-off to abeam the threshold
    if (S.phase === 'downwind' && S.mark.lvl && !S.abeam) {
      const d = st.msl_ft - C.TPA;
      S.dw.n++; S.dw.maxDev = Math.max(S.dw.maxDev, Math.abs(d)); S.dw.minFt = Math.min(S.dw.minFt, st.msl_ft); S.dw.maxFt = Math.max(S.dw.maxFt, st.msl_ft);
    }
  }
  // run up to n control ticks; stops early at a phase change or the end
  function run(n) {
    const from = S.phase;
    for (let i = 0; i < n && !S.done && S.phase === from; i++) tick();
    return { phase: S.phase, done: S.done, t: st.t, hdg: st.hdg, agl_ft: st.agl_ft, msl_ft: st.msl_ft, kias: kias(), x_m: st.x_m, z_m: st.z_m, gs_kt: st.gs_kt, crash: S.crash };
  }
  window.__circuit = { run, get S() { return S; }, thStrike: TH_STRIKE };
  return true;
}
module.exports = { circuit, circuitScript, FT, STOP_KT };
