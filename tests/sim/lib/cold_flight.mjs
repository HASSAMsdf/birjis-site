// A scripted flight from cold and dark to shutdown, flown through sim/loop.js and the cockpit's own controls (sys.set /
// press / release, as the page's buttons and the systems tests do): the before-start and start items, chocks off, a taxi
// to runway 27 with the pedals' nose-wheel steering and the toe brakes, the run-up with the parking brake SET, a takeoff on
// 27, a closed left-hand circuit with the test pilot (tests/sim/lib/pilot.mjs), the approach and landing on 27, the
// rollout, a taxi clear of the runway at A2 and the shutdown (decision ق114). A test helper, not a sim module: its gains
// are the method's, tuned by hand on this model, not aircraft numbers. The aircraft's own numbers (the IM's speeds and
// limits, the engine's run-up, the start's timings) and the airport's come from the values file (P.v) or data/world.json:
// Vy for the climb, spd.rotate, engine.runup_rpm, the middle of spd.approach_flaps_full at flaps.max_deg on final. The
// rest of the circuit is the script's technique, named below as method constants (review F6): the pattern speed, the
// flap steps and their speeds (each under its IM flap limit, spd.vfe_10 / spd.vfe_full: tests/sim/loop.test.mjs checks
// it), the taxi and level-off throttle settings; circuitOf(P) gives the speeds and flaps the circuit flies.
//
// createColdFlight({ P, data: { controls, avionics, world }, seed, variant }) → flight
//   flight.run(each?)     every step until the shutdown is done (each(flight) after every step); returns flight.report
//   flight.step()         one loop step, with the controls updated every CTL_EVERY steps (the page's input rate)
//   flight.done / phase / report / loop / sys / fdm
//   flight.serialize() / restore(o)   the loop's state and the script's (phase, integrators, the test pilot), plain JSON
//
// report = { phases: [{ name, t }], events: [...], samples: {...}, mission: [...] }: what the test asserts on.
// flightData() → { values, data } from the project's files; endOf(flight) → the JSON two runs must agree on.
//
// With opts.mission = { missions, structure, id, seed, attempt, leave: [items], forget: [switch ids] } the flight is a
// mission of sim/mission.js (Phase 6, the full flight m9_full): before the before-start items the cabin's preflight items
// (the battery on, then off) and the walk-around (walk every point, fix what it shows but the items in leave, board), the
// chocks off by the walk-around (not by the script), after the landing the landing light and the strobes off, the taxi
// back to the ramp's first parking spot, the shutdown there and the securing (the chocks and the pitot cover put back).
// The mission is updated every CTL_EVERY steps with the events the script drained (flight.mission is the runner,
// report().mission its events); the script stops when the mission is over. forget: switches the script never sets.
import { makeParams } from "../../../sim/params.js";
import { createSystems } from "../../../sim/systems.js";
import { createFdm } from "../../../sim/fdm.js";
import { createAirdata } from "../../../sim/airdata.js";
import { createAutopilot } from "../../../sim/autopilot.js";
import { createGround } from "../../../sim/ground.js";
import { createNav } from "../../../sim/nav.js";
import { createLoop, STEP } from "../../../sim/loop.js";
import { FT, DEG } from "../../../sim/atmosphere.js";
import { createPilot } from "./pilot.mjs";
import { createMission, missionSnap, applyEffects, noseAhead } from "../../../sim/mission.js";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

// the project's data files the flight needs (the values, the controls, the avionics, the world)
export function flightData() {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const J = (f) => JSON.parse(fs.readFileSync(root + f, "utf8"));
  return { values: J("data/c172s-training-values.json"), data: { controls: J("data/cockpit-controls.json"), avionics: J("data/avionics.json"), world: J("data/world.json") } };
}
// what two runs must agree on at the end, bit for bit: the loop's whole state, the script's report and its step count
export function endOf(flight) { return JSON.stringify({ loop: flight.loop.serialize(), report: flight.report(), n: flight.n }); }

export const CTL_EVERY = 4;   // the controls are moved every 4 steps (30 Hz: a page's input rate), the loop runs at 120 Hz
// a slower speed is flown down to at this rate (kt/s), not stepped: a 10 kt step made the pitch-for-speed law pull 9° up in
// the turn to base, an accelerated alpha that blew the stall horn once the wing's incidence was set (ق122)
const SLOW_KT_S = 1;
const HC = CTL_EVERY * STEP;
const GLIDE_DEG = 3;          // method: the approach path the script flies (the ILS 27 glide slope's angle in world.json)
const AIM_M = 300;            // method: the aim point past the threshold (tests/sim/trim.test.mjs's approach)
const XWIND_AGL_FT = 500;     // method: the crosswind turn
const STEADY_AGL_FT = 350;    // method: the steady climb's sample starts here (the liftoff's extra speed is gone by then)
const DOWNWIND_Z_M = 900;     // method: the downwind leg's distance from the centreline
const BASE_PAST_M = 2500;     // method: the base turn, this far past the threshold on the downwind
const FINAL_Z_M = 450;        // method: the turn to final (the pilot's centreline intercept takes over)
const ROLL_ELEV = 0.25, ROT_DEG = 10, ROT_DPS = 3;  // method: the takeoff (tools/flight/fdm_calibrate.mjs's technique)
const PATTERN_KIAS = 85;      // method: the crosswind and downwind speed, flaps up (a pilot's choice inside the IM's limits)
const ABEAM = [75, 10];       // method: abeam the threshold on the downwind, [KIAS, flaps °]
const BASE = [70, 20];        // method: the base leg, [KIAS, flaps °]
const PILOT_KCAS0 = 70;       // method: the test pilot's first speed, a placeholder (the line-up sets Vy before it flies)
const TAXI_THR = 0.08;        // method: the throttle after the start and after the run-up (a fast idle for the taxi)
const LEVEL_THR0 = 0.55;      // method: the power integrator's start at the level-off (fly()'s VS law takes over)
// the circuit's speeds and flaps (KIAS, degrees): the script's technique, and the IM's approach speed with full flaps
export function circuitOf(P) {
  const [lo, hi] = P.v("spd.approach_flaps_full");
  return { climb: [P.v("spd.vy_sl"), 0], pattern: [PATTERN_KIAS, 0], abeam: ABEAM.slice(), base: BASE.slice(), final: [(lo + hi) / 2, P.v("flaps.max_deg")] };
}

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const wrap180 = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
const r1 = (x) => Math.round(x * 10) / 10;
function segDist(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz;
  const f = L2 > 0 ? clamp(((x - a[0]) * dx + (z - a[1]) * dz) / L2, 0, 1) : 0;
  return Math.hypot(x - a[0] - f * dx, z - a[1] - f * dz);
}

export function createColdFlight({ P: P0, values, data, seed = 1, variant = "2017-2022", mission: MO = null } = {}) {
  const P = P0 || makeParams(values);
  const W = data.world;
  const APT = W.airports[0];
  const RWY = APT.runways[0];
  const END27 = RWY.ends.find((e) => e.id === "27");
  const THR = END27.thr, ELEV = APT.elev_ft, TPA = APT.tpa_ft;
  const PARK = APT.parking[0];
  const HOLD = APT.hold_short.find((h) => h.rwy === "27");
  const A2 = APT.taxiways.find((t) => t.id === "A2"), A3 = APT.taxiways.find((t) => t.id === "A3"), TA = APT.taxiways.find((t) => t.id === "A");
  const XAIM = THR[0] - AIM_M;   // runway 27 lands toward −x

  const sys = createSystems(P, { controls: data.controls, variant, seed, start: "cold", avionics: data.avionics, world: W });
  const fdm = createFdm(P, { ground: createGround(W, createNav(W)), world: W, seed,
    state: { x_m: PARK.pos[0], z_m: PARK.pos[1], hdg_deg: PARK.hdg, onGround: true } });
  fdm.setChocks(true);
  const loop = createLoop({ P, sys, fdm, airdata: createAirdata(P), autopilot: createAutopilot(P) });
  const pilot = createPilot({ kcas: PILOT_KCAS0 });
  // the mission (opts.mission): its runner, its first phase now (the covers' chocks, the pitot cover's failure)
  const M = MO ? createMission({ P, missions: MO.missions, structure: MO.structure, world: W, controls: data.controls, variant, id: MO.id, seed: MO.seed ?? 1, attempt: MO.attempt ?? 1 }) : null;
  const FORGET = new Set((MO && MO.forget) || []), LEAVE = new Set((MO && MO.leave) || []);
  const mEv = [];
  let pend = [];
  function mKeep(evs) { applyEffects(loop, evs); for (const e of evs) mEv.push(e); return evs; }
  if (M) mKeep(M.begin(missionSnap(loop, [], { nose_m: noseAhead(P, fdm) })));
  const CIRCUIT = circuitOf(P), kcasOf = ([kias, flaps]) => P.kcasFromKias(kias, flaps);

  // the taxi routes, from the world's taxiway centrelines (A2 north off the ramp, A east, A3 south to the hold-short line)
  const rampExit = [A2.points[0][0], A2.points[0][1] + 15];
  const OUT = [[PARK.pos[0], PARK.pos[1]], [PARK.pos[0], rampExit[1]], rampExit, A2.points[1], TA.points[1], [A3.points[1][0], HOLD.pos[1] + 11]];
  const LINEUP = [OUT[OUT.length - 1], [THR[0], THR[1] + 10], [THR[0] - 17, THR[1]], [THR[0] - 32, THR[1]]];

  // the script's state: plain JSON (serialize)
  let S = {
    phase: M ? "preflight" : "before_start", t0: 0, n: 0, done: false, path: null, seg: 0, thrI: 0, trimI: 0, rot: false, thCmd: 0, td: null,
    log: [], ev: [], samples: { chockDrift_m: 0, runup: null, maxCrossTrack_m: 0, roll: null, climb_fpm: null, climb_steady: null, downwind: null,
      touchdown: null, stop: null, clear: null, shutdown: null, ctlMax: 0, taxiMaxKt: 0 }, park0: null, mark: {},
  };

  const out = () => sys.out;
  const env = () => fdm.env();
  const sens = () => fdm.sens();
  const tIn = () => fdm.t - S.t0;
  function go(name) { S.phase = name; S.t0 = fdm.t; S.log.push({ name, t: r1(fdm.t) }); S.mark = {}; }
  const once = (k) => (S.mark[k] ? false : (S.mark[k] = true));
  const yoke = (pitch, roll) => sys.set("ctl.yoke", [pitch, roll]);
  if (FORGET.size) { const swSet = sys.set; sys.set = (id, v) => (FORGET.has(id) ? sys.sw : swSet(id, v)); }   // never moved
  const pedals = (rud, bl, br) => sys.set("ctl.pedals", [rud, bl, br]);
  const kias = () => P.kiasFromKcas(sens().kcas, out().flaps_deg);
  // the throttle of a steady RPM standing still, full rich, in this air (sim/engine.js steadyRpm, bisection)
  function throttleFor(rpm) {
    const e = env();
    let lo = 0, hi = 1;
    for (let i = 0; i < 30; i++) { const m = 0.5 * (lo + hi); if (sys.engine.steadyRpm({ throttle: m, mixture: 1, rho: e.rho, tas_ms: 0 }) < rpm) lo = m; else hi = m; }
    return 0.5 * (lo + hi);
  }

  // ---- ground: follow a polyline by pure pursuit, speed by throttle and toe brakes, steering by the pedals
  function setPath(pts) { S.path = pts; S.seg = 0; S.thrI = 0.12; }
  function follow({ vmax = 12, vturn = 6, look = 10, stopAtEnd = true }) {
    const e = env(), s = sens(), p = S.path;
    const x = e.x_m, z = e.z_m;
    // the segment we are on, and our place along it
    let a, b, u, L, along;
    for (;;) {
      a = p[S.seg]; b = p[S.seg + 1];
      L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
      along = (x - a[0]) * u[0] + (z - a[1]) * u[1];
      if (along > L && S.seg < p.length - 2) { S.seg++; continue; }
      break;
    }
    // how far the aircraft is from the route's centrelines (the nearest of its segments: a corner is cut, not left)
    let cross = Infinity;
    for (let j = 0; j < p.length - 1; j++) cross = Math.min(cross, segDist(x, z, p[j], p[j + 1]));
    S.samples.maxCrossTrack_m = Math.max(S.samples.maxCrossTrack_m, cross);
    // the lookahead point
    let rem = look, i = S.seg, pos = clamp(along, 0, L), tx, tz;
    for (;;) {
      const aa = p[i], bb = p[i + 1], LL = Math.hypot(bb[0] - aa[0], bb[1] - aa[1]);
      if (pos + rem <= LL || i === p.length - 2) { const f = Math.min(LL, pos + rem) / LL; tx = aa[0] + (bb[0] - aa[0]) * f; tz = aa[1] + (bb[1] - aa[1]) * f; break; }
      rem -= LL - pos; pos = 0; i++;
    }
    // the distance left, and the next corner
    let left = L - along;
    for (let j = S.seg + 1; j < p.length - 1; j++) left += Math.hypot(p[j + 1][0] - p[j][0], p[j + 1][1] - p[j][1]);
    let corner = Infinity;
    if (S.seg < p.length - 2) {
      const c = p[S.seg + 2], v2 = [c[0] - b[0], c[1] - b[1]], n2 = Math.hypot(v2[0], v2[1]);
      const ang = Math.acos(clamp((u[0] * v2[0] + u[1] * v2[1]) / n2, -1, 1)) / DEG;
      if (ang > 20) corner = L - along;
    }
    const gs = e.gs_kt;
    let vT = vmax;
    if (corner < 35) vT = Math.min(vT, vturn);
    if (stopAtEnd) vT = Math.min(vT, Math.max(0, Math.sqrt(Math.max(0, left - 1.5) * 2 * 0.6) / 0.5144));
    // steering: the pedals toward the lookahead point (a tight turn adds the inside brake)
    const brg = Math.atan2(tx - x, -(tz - z)) / DEG;
    const err = wrap180(brg - e.hdg_deg);
    const rud = clamp(err / 25 - 1.5 * s.w_b[2], -1, 1);
    let bl = 0, br = 0;
    if (Math.abs(err) > 40 && gs < 6) { if (err > 0) br = 0.25; else bl = 0.25; }
    // speed: the throttle's integral holds it, the toe brakes take off the excess
    const dv = vT - gs;
    S.thrI = clamp(S.thrI + 0.01 * dv * HC, 0, 0.35);
    let thr = clamp(S.thrI + 0.03 * dv, 0, 0.45);
    if (dv < -1.5) { const k = clamp(0.25 * (-dv - 1.5), 0, 1); bl = Math.max(bl, k); br = Math.max(br, k); thr = 0; S.thrI = Math.max(0, S.thrI - 0.05 * HC); }
    if (vT === 0) { thr = 0; bl = br = 1; }
    sys.set("eng.throttle", thr);
    pedals(rud, bl, br);
    yoke(0, 0);
    S.samples.taxiMaxKt = Math.max(S.samples.taxiMaxKt, gs);
    return { left, gs, err, done: stopAtEnd && left < 3 && gs < 0.3 };
  }

  // ---- air: the test pilot (pitch for speed, bank for heading, rudder for the ball); the power by the caller's law
  function fly(power) {
    const c = pilot.step(HC, fdm);
    yoke(c.elevator, c.aileron);
    pedals(c.rudder, 0, 0);
    S.samples.ctlMax = Math.max(S.samples.ctlMax, Math.abs(c.elevator), Math.abs(c.aileron), Math.abs(c.rudder));
    if (power === "full") sys.set("eng.throttle", 1);
    else if (power === "idle") sys.set("eng.throttle", 0);
    else {
      // power for the vertical speed the path wants (fpm)
      const vs = env().vs_fpm, err = power - vs;
      S.thrI = clamp(S.thrI + 0.00005 * err * HC, 0.05, 0.9);
      sys.set("eng.throttle", clamp(S.thrI + 0.00025 * err, 0, 1));
    }
  }
  // the height the approach wants: the glide path to the aim point along what is left of the circuit (downwind, base, final)
  function pathAgl(distM) { return Math.min((TPA - ELEV) * FT, distM * Math.tan(GLIDE_DEG * DEG)) / FT; }
  function vsFor(distM, gsKt) {
    const e = env(), hc = pathAgl(distM), h = e.msl_ft - ELEV;
    const slope = hc < TPA - ELEV ? -gsKt * 101.27 * Math.tan(GLIDE_DEG * DEG) : 0;   // fpm per kt (6076.12/60)
    return clamp(slope + 2 * (hc - h), -900, 700);
  }

  const PH = {
    // the mission's preflight (IM pp. 4-7 to 4-11): the cabin's battery check, then the walk-around point by point, each
    // cover and the defect put right as it is seen (but those in leave), then aboard
    preflight() {
      const t = tIn(), pts = M.state().walk.points;
      if (once("bat")) sys.set("elec.bat", "ON");
      if (t >= 3 && once("batoff")) sys.set("elec.bat", "OFF");
      if (t < 6) return;
      const k = Math.floor(t - 6);
      if (k < pts.length && once("walk" + k)) {
        for (const e of mKeep(M.walk(pts[k]))) if (e.kind === "walk_seen") for (const it of e.items) if (!LEAVE.has(it)) mKeep(M.fix(it));
      }
      if (k >= pts.length + 1 && once("board")) { mKeep(M.board()); go("before_start"); }
    },
    // cold and dark on the ramp, the chocks in: the IM's before-start items, then the start
    before_start() {
      const t = tIn();
      if (once("items")) {
        S.park0 = [env().x_m, env().z_m];
        sys.set("eng.throttle", P.v("start.throttle_open_in") / P.v("eng.throttle_travel_in"));
        sys.set("eng.mixture", 0);
        sys.set("elec.stby", "TEST");
      }
      if (t >= P.v("start.stby_test_s") && once("arm")) { sys.release("elec.stby"); sys.set("elec.stby", "ARM"); }
      if (t >= P.v("start.stby_test_s") + 1 && once("master")) { sys.set("elec.bat", "ON"); sys.set("elec.alt", "ON"); sys.set("lights.beacon", "ON"); }
      if (t >= P.v("start.stby_test_s") + 2 && once("prime")) { sys.set("fuel.pump", "ON"); sys.set("eng.mixture", 1); }
      if (t >= P.v("start.stby_test_s") + 2 + P.v("engine.prime_s")[0] && once("primed")) { sys.set("eng.mixture", 0); sys.set("fuel.pump", "OFF"); go("start"); }
    },
    start() {
      if (once("crank")) sys.set("eng.mags", "START");
      if (out().eng.running && once("fire")) { sys.set("eng.mixture", 1); sys.release("eng.mags"); S.mark.fire_t = tIn(); }
      if (tIn() > 10 && !out().eng.running) throw new Error("the engine did not start");
      if (S.mark.fire && out().eng.oilP >= P.v("oil.press_green")[0]) {
        S.samples.oil_s = r1(tIn() - S.mark.fire_t);
        sys.set("eng.throttle", TAXI_THR);
        sys.set("elec.avn1", "ON"); sys.set("elec.avn2", "ON"); sys.set("lights.nav", "ON"); sys.set("lights.taxi", "ON");
        go("chocks");
      }
    },
    // chocks away; the parking brake off; the taxi
    chocks() {
      const e = env();
      S.samples.chockDrift_m = Math.hypot(e.x_m - S.park0[0], e.z_m - S.park0[1]);
      if (!M) loop.setChocks(false);   // a mission's chocks came off in the walk-around
      sys.set("ctl.park", "OFF");
      setPath(OUT);
      go("taxi_out");
    },
    taxi_out() {
      const r = follow({ vmax: 12, vturn: 6, look: 12 });
      if (r.done) { sys.set("ctl.park", "SET"); pedals(0, 0, 0); go("runup"); }
    },
    // the run-up at the hold-short line: parking brake SET, 1800 RPM, the magnetos one at a time
    runup() {
      const t = tIn(), o = out(), e = env();
      if (once("pos")) S.mark.pos = [e.x_m, e.z_m];
      const rpmT = P.v("engine.runup_rpm");
      // the throttle that gives 1800 RPM standing here (what the pilot finds on the tachometer), then trimmed by the tachometer
      if (once("set")) sys.set("eng.throttle", throttleFor(rpmT));
      if (t < 8) { sys.set("eng.throttle", clamp(sys.sw["eng.throttle"] + 1e-5 * (rpmT - o.eng.rpm), 0, 1)); return; }
      if (once("both0")) S.mark.both = o.eng.rpm;
      if (t >= 8 && t < 12) { if (once("L")) sys.set("eng.mags", "L"); return; }
      if (once("Lr")) { S.mark.l = o.eng.rpm; sys.set("eng.mags", "BOTH"); }
      if (t < 15) return;
      if (once("R")) sys.set("eng.mags", "R");
      if (t < 19) return;
      if (once("Rr")) {
        S.mark.r = o.eng.rpm; sys.set("eng.mags", "BOTH");
        const moved = Math.hypot(e.x_m - S.mark.pos[0], e.z_m - S.mark.pos[1]);
        S.samples.runup = { rpm: r1(S.mark.both), drop_l: r1(S.mark.both - S.mark.l), drop_r: r1(S.mark.both - S.mark.r), moved_m: moved,
          vac_inhg: r1(o.vac_inhg), mainV: r1(o.elec.mainV), annun: o.annun.slice() };
      }
      if (t < 22) return;
      // the trim wheel stays where the cold aircraft had it (its default): the IM's TAKEOFF mark is a band on the wheel,
      // not a number in our sources, and the test pilot holds the attitude with the elevator
      sys.set("eng.throttle", TAXI_THR);
      go("lineup");
    },
    lineup() {
      if (once("go")) { sys.set("ctl.park", "OFF"); sys.set("lights.strobe", "ON"); sys.set("lights.land", "ON"); setPath(LINEUP); }
      const r = follow({ vmax: 6, vturn: 5, look: 8 });
      if (r.done) { pilot.set({ kcas: kcasOf(CIRCUIT.climb), rwy: { thr: THR, hdg_deg: END27.hdg }, hdg_deg: undefined, flare_ft: 0 }); go("takeoff"); }
    },
    // full power on the centreline, the nose up at the rotation speed, the test pilot's climb at Vy from the liftoff
    takeoff() {
      const s = sens(), e = env();
      sys.set("eng.throttle", 1);
      if (!S.mark.air) {
        const c = pilot.step(HC, fdm);
        pedals(c.rudder, 0, 0);
        // the roll slightly tail low (the nose light), the rotation at spd.rotate to ROT_DEG at ROT_DPS
        if (!S.rot && kias() >= P.v("spd.rotate")) { S.rot = true; S.thCmd = s.pitch_deg; }
        if (S.rot) S.thCmd = Math.min(ROT_DEG, S.thCmd + ROT_DPS * HC);
        const el = S.rot ? clamp(ROLL_ELEV + 0.15 * (S.thCmd - s.pitch_deg) - 6 * s.w_b[1], -1, 1)
          : clamp(0.15 * (2 - s.pitch_deg) - 6 * s.w_b[1], -1, ROLL_ELEV);
        yoke(el, c.aileron);
        S.samples.rollMaxOff_m = Math.max(S.samples.rollMaxOff_m || 0, Math.abs(e.z_m - THR[1]));
        if (!s.onGround && e.agl_ft > 5 && once("air")) { pilot.set({ pitch_ref_deg: s.pitch_deg }); S.samples.roll = { x_m: r1(S.mark.x0 - e.x_m) }; }
        if (once("x0")) S.mark.x0 = e.x_m;
        return;
      }
      fly("full");
      // the climb: its peak from 200 to 400 ft (the speed still bleeding off from the liftoff to Vy), and the steady climb
      // at Vy, the mean from STEADY_AGL_FT to the crosswind turn (review F4)
      if (e.agl_ft >= 200 && e.agl_ft < 400) S.samples.climb_fpm = Math.max(S.samples.climb_fpm || 0, e.vs_fpm);
      if (e.agl_ft >= STEADY_AGL_FT) {
        const a = S.samples.climb_steady || (S.samples.climb_steady = { n: 0, fpm: 0, kias: 0, rpm: 0 });
        a.n++; a.fpm += e.vs_fpm; a.kias += kias(); a.rpm += out().eng.rpm;
      }
      if (e.agl_ft >= XWIND_AGL_FT) {
        const a = S.samples.climb_steady;
        if (a) S.samples.climb_steady = { fpm: r1(a.fpm / a.n), kias: r1(a.kias / a.n), rpm: Math.round(a.rpm / a.n), lb: r1(fdm.detail().mass.weight_lb) };
        pilot.set({ rwy: null, hdg_deg: 180 }); go("crosswind");
      }
    },
    crosswind() {
      const e = env();
      if (e.msl_ft < TPA - 60) fly("full");
      else { if (once("lvl")) { pilot.set({ kcas: kcasOf(CIRCUIT.pattern) }); S.thrI = LEVEL_THR0; } fly(vsFor(1e9, e.gs_kt)); }
      if (e.z_m >= DOWNWIND_Z_M - 250) { pilot.set({ hdg_deg: 90 }); go("downwind"); }
    },
    downwind() {
      const e = env();
      const xb = THR[0] + BASE_PAST_M;
      if (e.msl_ft < TPA - 60 && !S.mark.lvl) fly("full");
      else {
        if (once("lvl")) { pilot.set({ kcas: kcasOf(CIRCUIT.pattern) }); if (S.thrI < 0.3) S.thrI = LEVEL_THR0; }
        if (e.x_m >= THR[0] && once("abeam")) {
          sys.set("ctl.flaps_cmd", CIRCUIT.abeam[1]); slowTo(kcasOf(CIRCUIT.abeam));
          S.samples.downwind = { msl_ft: r1(e.msl_ft), kias: r1(kias()), z_m: r1(e.z_m) };
        }
        const dist = (xb - e.x_m) + e.z_m + (xb - XAIM);
        fly(vsFor(dist, e.gs_kt));
      }
      if (e.x_m >= xb - 200) { pilot.set({ hdg_deg: 0 }); sys.set("ctl.flaps_cmd", CIRCUIT.base[1]); slowTo(kcasOf(CIRCUIT.base)); go("base"); }
    },
    base() {
      const e = env();
      fly(vsFor(e.z_m + (e.x_m - XAIM), e.gs_kt));
      if (e.z_m <= FINAL_Z_M) {
        sys.set("ctl.flaps_cmd", CIRCUIT.final[1]);
        pilot.set({ rwy: { thr: THR, hdg_deg: END27.hdg }, flare_ft: 20, tau_s: 3 }); slowTo(kcasOf(CIRCUIT.final));
        go("final");
      }
    },
    final() {
      const e = env();
      if (e.agl_ft < 20 || S.mark.idle) { if (!S.mark.idle) S.samples.flare_t = fdm.t; S.mark.idle = true; fly("idle"); }
      else fly(vsFor(Math.hypot(e.x_m - XAIM, e.z_m - THR[1]), e.gs_kt));
      if (e.agl_ft < 300 && e.agl_ft > 200 && once("gate")) S.samples.gate300 = { kias: r1(kias()), cl_m: r1(e.z_m - THR[1]), vs_fpm: Math.round(e.vs_fpm) };
      if (S.td) go("rollout");
    },
    // on the wheels: idle, the pilot's attitude hold lets the nose down, then the toe brakes; the exit at A2
    rollout() {
      const e = env();
      const c = pilot.step(HC, fdm);
      sys.set("eng.throttle", 0);
      const brake = tIn() > 2 ? 0.45 : 0;
      yoke(tIn() > 2 ? 0 : c.elevator, c.aileron);
      pedals(c.rudder, brake, brake);
      if (e.gs_kt < 12) {
        S.samples.stop = { x_m: r1(e.x_m), gs_kt: r1(e.gs_kt) };
        // the exit is A2's centreline (the taxiway from the runway to the ramp), past its hold-short line; a mission goes on
        // up A2 to the ramp and the first parking spot
        const exit = [[e.x_m, THR[1]], [A2.points[2][0] + 18, THR[1]], [A2.points[2][0], THR[1] + 12], [A2.points[2][0], HOLD.pos[1] + 24]];
        setPath(M ? exit.concat([[A2.points[0][0], rampExit[1]], [PARK.pos[0], rampExit[1]], [PARK.pos[0], PARK.pos[1]]]) : exit);
        go("taxi_clear");
      }
    },
    taxi_clear() {
      if (once("flaps")) { sys.set("ctl.flaps_cmd", 0); if (M) { sys.set("lights.land", "OFF"); sys.set("lights.strobe", "OFF"); } }
      const r = follow({ vmax: 10, vturn: 6, look: 9 });
      if (r.done) {
        const e = env();
        S.samples.clear = { x_m: r1(e.x_m), z_m: r1(e.z_m), hdg: r1(e.hdg_deg) };
        sys.set("ctl.park", "SET"); pedals(0, 0, 0);
        go("shutdown");
      }
    },
    // the IM's shutdown: avionics off, mixture idle cut-off, magnetos off, master off
    shutdown() {
      const t = tIn();
      if (once("avn")) { sys.set("eng.throttle", 0); sys.set("elec.avn1", "OFF"); sys.set("elec.avn2", "OFF"); sys.set("lights.strobe", "OFF"); sys.set("lights.land", "OFF"); sys.set("lights.taxi", "OFF"); }
      if (t >= 2 && once("cut")) sys.set("eng.mixture", 0);
      if (t >= 2 && !out().eng.running && out().eng.rpm < 1 && once("mags")) { sys.set("eng.mags", "OFF"); S.mark.stopped = t; }
      if (S.mark.mags && t >= S.mark.stopped + 1 && once("master")) {
        sys.set("lights.beacon", "OFF"); sys.set("lights.nav", "OFF"); sys.set("elec.alt", "OFF"); sys.set("elec.bat", "OFF"); sys.set("elec.stby", "OFF");
        S.samples.shutdown = { t_stop_s: r1(S.mark.stopped - 2) };
      }
      if (S.mark.master && t >= S.mark.stopped + 3) { if (M) go("secure"); else { S.done = true; go("done"); } }
    },
    // the mission's securing: once the mission says secure, the chocks and the pitot cover go back on; then it is over
    secure() {
      if (M.phase === "secure" && once("install")) for (const it of ["chocks", "pitot_cover"]) mKeep(M.install(it));
    },
    done() {},
  };

  // the pilot's speed command walks down to S.slow.goal at SLOW_KT_S from the speed flown when it was set
  function slowTo(goal) { S.slow = { cmd: fdm.env().kcas, goal }; }
  function control() {
    PH[S.phase]();
    if (S.slow && S.slow.cmd > S.slow.goal) {
      S.slow.cmd = Math.max(S.slow.goal, S.slow.cmd - SLOW_KT_S * CTL_EVERY * STEP);
      pilot.set({ kcas: S.slow.cmd });
    }
  }
  function step() {
    if (S.n % CTL_EVERY === 0) control();
    loop.step();
    S.n++;
    for (const e of loop.events()) {
      if (M) pend.push(e);
      S.ev.push(e.src === "fdm" ? { ...e } : { src: "sys", kind: e.kind, t: e.t });
      if (e.src === "fdm" && e.kind === "touchdown" && !S.td) { S.td = e; S.samples.touchdown = { ...e }; }
      if (e.src === "fdm" && e.kind === "liftoff" && !S.samples.liftoff) S.samples.liftoff = { t: e.t, kias: r1(kias()), x_m: r1(fdm.env().x_m) };
    }
    if (M && S.n % CTL_EVERY === 0 && !M.over) { const evs = pend; pend = []; mKeep(M.update(missionSnap(loop, evs))); if (M.over) { S.done = true; if (S.phase !== "done") go("done"); } }
    if (fdm.crashed) throw new Error(`crashed in ${S.phase}: ${JSON.stringify(fdm.crashed)}`);
  }
  function run(each, maxS = 1500) {
    const n = Math.round(maxS / STEP);
    for (let i = 0; i < n && !S.done; i++) { step(); if (each) each(api); }
    if (!S.done) throw new Error(`the flight did not end within ${maxS} s (phase ${S.phase})`);
    return report();
  }
  function report() { return M ? { phases: S.log, events: S.ev, samples: S.samples, mission: mEv } : { phases: S.log, events: S.ev, samples: S.samples }; }
  function serialize() { return JSON.parse(JSON.stringify({ loop: loop.serialize(), script: S, pilot: pilot.serialize(), mission: M ? M.serialize() : null, pend, mEv: M ? mEv : null })); }
  function restore(o) {
    const c = JSON.parse(JSON.stringify(o));
    loop.restore(c.loop);
    S = c.script;
    pilot.restore(c.pilot);
    if (M) { M.restore(c.mission); pend = c.pend; mEv.length = 0; mEv.push(...c.mEv); }
  }
  const api = {
    run, step, serialize, restore, report,
    get done() { return S.done; }, get phase() { return S.phase; }, get n() { return S.n; },
    loop, sys, fdm, P, mission: M,
  };
  return api;
}
