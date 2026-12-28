// The fixed-step loop of the live Cessna 172S (Node + browser): the one place that ties the systems (sim/systems.js, with
// the avionics and the AFCS inside them), the autopilot's servos (sim/autopilot.js), the flight model (sim/fdm.js) and the
// air data (sim/airdata.js) together, in the contract's order, at 1/120 s. Pure: no DOM, three.js, JSON import, time or
// randomness (the turbulence is the fdm's wind's, seeded); the page's frame and the Node tests drive the same object.
// Contract: docs/flight-contract.md «Later steps» (sim/loop.js) and «Phase 4, F13»; decision ق113.
//
// createLoop({ P, sys, fdm, airdata, autopilot, arrays }) → loop
//   sys        createSystems(P, ...)            fdm  createFdm(P, ...)       airdata  createAirdata(P)
//   autopilot  createAutopilot(P)               arrays  the page's per-step data for the avionics (optional): traffic,
//              radioMessages, messages, checklists (only these four keys are copied into the env)
// loop.step(h = STEP) → { env, servo, ad }   one step, whatever the pause:
//   (1) ctl = { ...sys.out.ctl, flaps_deg: sys.out.flaps_deg, trim: sys.out.trim }; the chocks are the fdm's state (setChocks)
//   (2) servo = autopilot.step(h, sys.out.ap, the last step's fdm.sens(), ctl); its elevator / aileron ADD to the pilot's
//   (3) fdm.step(h, { ctl, eng: { thrust_n, torque_nm, rpm } of sys.out.eng, fuel: { l_gal, r_gal } of sys.out.fuel })
//   (4) ad = airdata.step(h, fdm.sens(), sys.out)
//   (5) env = { ...fdm.env(), ias_kt, vs_fpm, palt_ft and alt_ft from the ADC, ap_elev, ap_ail, ap_trim, the arrays }; its
//       trk_deg is the GPS's: the heading below sys.gps_trk_min_kt of ground speed
//   (6) sys.step(h, env)
//   then the step's events (the fdm's, then the systems') go to the loop's queue, each with src "fdm" or "sys".
// loop.advance(dt) → steps          the page's frame: dt (s, at most MAX_FRAME) into an accumulator, STEP steps while it
//                                   holds one, at most MAX_STEPS a frame (a long stall is dropped, not replayed); 0 and
//                                   the accumulator emptied while paused
// loop.alpha / loop.prevKin         the page's render blend (docs/flight-design.md «ترتيب التحديث في الإطار»: the frame is
//                                   drawn between the two last states): prevKin = fdm.kin() taken just before the LAST step
//                                   of the last advance() that stepped, alpha = the accumulator's part of a step (0..1), so
//                                   the frame shows prevKin → kin at alpha. prevKin is null after a step() called alone (the
//                                   hook's step(n)), a setState, a restore or a pause (then the page draws kin as it is)
// loop.pause() / resume() / paused  the frame loop stops stepping; step() still steps (the hook's step(n))
// loop.hold(on) / loop.held         the still aircraft of the cockpit's «explore» and «checklist» views (docs/cockpit-unify-contract.md
//                                   §4): while held a step steps the systems alone (engine, electrics, avionics, displays live)
//                                   with the env of the aircraft as it stands: nothing of the flight model, the air data's lags,
//                                   the servos or the wind moves, loop.t stands, and no fuel leaves the tanks, no hour is metered
//                                   and no flight time or distance counted (env.held, sim/systems.js and sim/avionics.js); what
//                                   stops an engine stops it, the fuel shutoff once its line has run dry included. The servos'
//                                   efforts read 0 there (no load to alert about, no autotrim) and stay as they were inside, so
//                                   on release the flight goes on from the same attitude, speed, altitude and vertical speed with
//                                   the same elevator; what the user moved meanwhile (throttle, flaps, trim, modes) acts from then.
//                                   It is the page's view, not the aircraft's state: serialize() does not say it, and restore()
//                                   and setState() leave it (a teleport while held: the air data settles at the new place once).
//                                   A held loop advances its frames as another one (paused stops it) and has no prevKin
// loop.setOverlay(o)                values laid over the held env (the «simulation» sliders on the ground); release drops them
// loop.clock                        loop.t plus the time held: the clock of what blinks on the displays
// loop.events(src?) → [...]         drain the queue (only the events of one src when given: "fdm" or "sys"); the oldest
//                                   go first when nobody drains (MAX_EVENTS)
// loop.setArrays(a)                 replace the page's arrays (the same four keys)
// loop.setState(partial)            fdm.setState(partial), then the air data and the servos start fresh (a teleport or a
//                                   trim is not a motion: no lag carries the old place, no servo effort the old attitude)
// loop.setChocks(on) / loop.chocks  the fdm's chocks
// loop.setSys(s)                    another systems object in place of the first (the page's variant switch and the air
//                                   start make a new one); the flight model, the air data and the servos go on
// loop.env                          a copy of the env handed to sys.step at the last step; before any step, and after a
//                                   setState or a restore until the next step: fdm.env() with the page's arrays
// loop.servo / loop.ad              the last step's autopilot output and air data (null before the first step, and after a
//                                   setState or a restore until the next step)
// loop.t / loop.steps               the fdm's time; the steps since createLoop or the last restore
// loop.serialize() → { v: 1, sys, fdm, airdata, autopilot }   plain JSON;  loop.restore(o) (throws on another v)
// loop.sys / fdm / airdata / autopilot   the parts

export const STEP = 1 / 120;
export const MAX_STEPS = 8;      // the page's frame: steps at most per frame (method constant, as main.js had it)
export const MAX_FRAME = 0.25;   // the page's frame: the longest dt it takes (s; a background tab comes back without a burst)
const MAX_EVENTS = 512;          // numerical housekeeping: events kept when nobody drains them
const VERSION = 1;
const ARRAY_KEYS = ["traffic", "radioMessages", "messages", "checklists"];

const num = (x, d = 0) => (typeof x === "number" && Number.isFinite(x) ? x : d);
// the GPS's track in the env: the heading below sys.gps_trk_min_kt of ground speed (a still aircraft has no track, and the
// direction of a velocity of ~1e-5 m/s is noise: it flipped between 0 and 180 parked; review F3)
const gpsTrack = (e, min) => (num(e.gs_kt, Infinity) < min && typeof e.hdg_deg === "number" ? { ...e, trk_deg: e.hdg_deg } : e);

export function createLoop({ P, sys: sys0, fdm, airdata, autopilot, arrays } = {}) {
  let sys = sys0;
  if (!P || typeof P.v !== "function") throw new Error("loop: createLoop needs the params P");
  for (const [k, o, f] of [["sys", sys, "step"], ["fdm", fdm, "step"], ["airdata", airdata, "step"], ["autopilot", autopilot, "step"]]) {
    if (!o || typeof o[f] !== "function") throw new Error(`loop: createLoop needs ${k}`);
  }
  const TRK_MIN = P.v("sys.gps_trk_min_kt");
  let A = {};
  let paused = false, acc = 0, steps = 0;
  let env = null, servo = null, ad = null;
  let prevKin = null;   // the render blend: fdm.kin() before the last step of the last advance() that stepped
  let Q = [];
  let held = false, heldS = 0, over = null;   // the still aircraft: held now, the seconds held so far, the sliders' env

  function setArrays(a) {
    A = {};
    for (const k of ARRAY_KEYS) if (a && a[k] !== undefined && a[k] !== null) A[k] = a[k];
  }
  setArrays(arrays);

  function push(list, src) {
    for (const e of list) Q.push({ ...e, src });
    if (Q.length > MAX_EVENTS) Q.splice(0, Q.length - MAX_EVENTS);
  }
  // whatever the fdm and the systems hold now (a press between two steps leaves its event in the systems' queue)
  function collect() {
    push(fdm.events(), "fdm");
    push(sys.drainEvents(), "sys");
  }

  // the systems alone, the aircraft as it stands (hold): the instruments' air data is the last step's; after a teleport there
  // is none yet, and the air data's first step after its reset settles at the place without a lag
  function stepHeld(h) {
    if (!ad) ad = airdata.step(h, fdm.sens(), sys.out);
    env = {
      ...gpsTrack(fdm.env(), TRK_MIN), ias_kt: ad.adc.ias_kt, vs_fpm: ad.adc.vs_fpm, palt_ft: ad.adc.palt_ft, alt_ft: ad.adc.palt_ft,
      ap_elev: 0, ap_ail: 0, ap_trim: 0, ...over, ...A, held: true,
    };
    sys.step(h, env);
    steps++; heldS += h;
    collect();
    return { env, servo, ad };
  }

  function step(h = STEP) {
    prevKin = null;   // a step alone (the hook's step(n)) leaves nothing to blend from; advance() sets it after
    if (held) return stepHeld(h);
    const out = sys.out;
    // (1) the pilot's controls as the systems give them (the yoke, the pedals with the nose-wheel steering, the toe and
    //     parking brakes), the flap motor's real angle and the trim wheel
    const ctl = { ...out.ctl, flaps_deg: out.flaps_deg, trim: out.trim };
    // (2) the servos, from the AFCS's commands of the last systems step and the attitude of the last fdm step
    servo = autopilot.step(h, out.ap, fdm.sens(), ctl);
    const ctlIn = servo.elevator === 0 && servo.aileron === 0 ? ctl
      : { ...ctl, elevator: ctl.elevator + servo.elevator, aileron: ctl.aileron + servo.aileron };
    // (3) the flight model with the propeller and the fuel of the systems' last step (one step late: ق96)
    const e = out.eng || {};
    const eng = { thrust_n: num(e.thrust_n), torque_nm: num(e.torque_nm), rpm: num(e.rpm) };
    const inp = { ctl: ctlIn, eng };
    if (out.fuel) inp.fuel = { l_gal: num(out.fuel.l_gal), r_gal: num(out.fuel.r_gal) };
    fdm.step(h, inp);
    // (4) the pitot-static system and the attitude sensors
    ad = airdata.step(h, fdm.sens(), out);
    // (5) the env of the systems: the fdm's, the instruments' airspeed, altitude and vertical speed (lagged, the static
    //     source in use), the servos' efforts and trim command, the page's arrays
    env = {
      ...gpsTrack(fdm.env(), TRK_MIN), ias_kt: ad.adc.ias_kt, vs_fpm: ad.adc.vs_fpm, palt_ft: ad.adc.palt_ft, alt_ft: ad.adc.palt_ft,
      ap_elev: servo.ap_elev, ap_ail: servo.ap_ail, ap_trim: servo.ap_trim, ...A,
    };
    // (6) the systems (engine, fuel, electrics, flaps motor, avionics with the AFCS)
    sys.step(h, env);
    steps++;
    collect();
    return { env, servo, ad };
  }

  function advance(dt) {
    if (paused) { acc = 0; return 0; }
    acc += Math.min(Math.max(0, num(dt)), MAX_FRAME);
    let n = 0;
    while (acc >= STEP && n < MAX_STEPS) {
      // the last step of this frame (what is left after it is less than a step, or the cap): the state before it is kept
      const last = acc - STEP < STEP || n === MAX_STEPS - 1;
      const pk = last && !held && typeof fdm.kin === "function" ? fdm.kin() : null;
      step(STEP); acc -= STEP; n++;
      if (pk) prevKin = pk;
    }
    if (n === MAX_STEPS) acc = Math.min(acc, STEP);
    return n;
  }

  function hold(on) {
    if (!!on === held) return held;
    held = !!on;
    acc = 0; prevKin = null; over = null;   // no blend across the change, and no part of a step kept from the other side
    if (!held) env = null;                  // until the next step, loop.env is the fdm's again (nothing of the held env)
    return held;
  }

  function events(src) {
    collect();
    if (!src) { const all = Q; Q = []; return all; }
    const mine = Q.filter((e) => e.src === src);
    Q = Q.filter((e) => e.src !== src);
    return mine;
  }

  function setState(partial) {
    prevKin = null;
    fdm.setState(partial);
    airdata.reset();
    autopilot.reset();
    ad = null; servo = null; env = null;   // until the next step, loop.env is the fdm's at the new state (not the last step's)
  }

  function serialize() {
    return { v: VERSION, sys: sys.serialize(), fdm: fdm.serialize(), airdata: airdata.serialize(), autopilot: autopilot.serialize() };
  }
  function restore(o) {
    if (!o || o.v !== VERSION) throw new Error(`loop: cannot restore version ${o && o.v}`);
    sys.restore(o.sys);
    fdm.restore(o.fdm);
    airdata.restore(o.airdata);
    autopilot.restore(o.autopilot);
    sys.drainEvents();
    Q = []; env = null; servo = null; ad = null; acc = 0; steps = 0; prevKin = null;
  }

  return {
    step, advance, events, setArrays, setState, serialize, restore, hold,
    get held() { return held; },
    setOverlay(o) { over = held && o && typeof o === "object" ? { ...o } : null; },
    get clock() { return fdm.t + heldS; },
    pause() { paused = true; acc = 0; prevKin = null; },
    resume() { paused = false; acc = 0; },
    get paused() { return paused; },
    get alpha() { return Math.min(1, Math.max(0, acc / STEP)); },
    get prevKin() { return prevKin; },
    setChocks(on) { fdm.setChocks(!!on); },
    setSys(s) {
      if (!s || typeof s.step !== "function") throw new Error("loop: setSys needs a systems object");
      collect();   // the old systems' pending events stay in the queue
      sys = s;
    },
    get chocks() { return fdm.chocks; },
    get env() { return env ? { ...env } : { ...gpsTrack(fdm.env(), TRK_MIN), ...A }; },
    get servo() { return servo; },
    get ad() { return ad; },
    get t() { return fdm.t; },
    get steps() { return steps; },
    get sys() { return sys; }, fdm, airdata, autopilot,
  };
}
