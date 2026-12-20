// A small stand-in for sim/loop.js (step F13) so the autopilot's tests (F12) can fly the whole chain in Node: the systems
// (with the avionics, so the AFCS inside them gives out.ap), the autopilot's servos, the fdm, the air data. It follows the
// contract's loop order exactly (docs/flight-contract.md «Later steps», sim/loop.js), so F13 can replace it:
//   (1) ctl from sys.out (+ flaps_deg, trim); the chocks are the fdm's own state (setChocks)
//   (2) autopilot.step(h, sys.out.ap, the last fdm.sens(), ctl): its elevator / aileron ADD to the pilot's
//   (3) fdm.step(h, { ctl, eng, fuel }) with eng and fuel from sys.out
//   (4) airdata.step(h, fdm.sens(), sys.out)
//   (5) env = { ...fdm.env(), ias_kt, vs_fpm, palt_ft and alt_ft from the ADC, ap_elev, ap_ail, ap_trim, the page's arrays }
//   (6) sys.step(h, env)
// Two stand-ins for step F9 (the systems hook, built at the same time on the other lane), each used only while the systems
// do not do it themselves, and counted so a test can say which path ran:
//   - eng.torque_nm: sys.out.eng.torque_nm when it is a number, else sim/engine.js propTorque(rpm, tas, rho) (the same
//     formula sim/trim.js uses), so a trimmed state stays trimmed in the loop;
//   - the autotrim: when env.ap_trim ≠ 0 and sys.step did not move the trim wheel (out.trim unchanged, not at its stop),
//     the loop moves it at sys.met_trim_rate that way through sys.set("ctl.trim") — what F9 does inside the systems.
//     With trimStandIn: false the loop never does it (the test of the systems' own path after the merge).
//
// createMiniLoop({ P, sys, fdm, airdata, autopilot, engine, arrays, trimStandIn = true }) → loop
//   loop.step(h) → { servo, env }     loop.run(seconds, h = 1/120, each?) → the number of steps (each(loop) after every step)
//   loop.servo / loop.env / loop.ad   the last step's autopilot output, env and air data
//   loop.standIn = { torque, trim }   how many steps used each stand-in
import { createEngine } from "../../../sim/engine.js";

const num = (x) => typeof x === "number" && Number.isFinite(x);

export function createMiniLoop({ P, sys, fdm, airdata, autopilot, engine, arrays = {}, trimStandIn = true }) {
  const E = engine || createEngine(P);
  const metRate = P.v("sys.met_trim_rate");
  const standIn = { torque: 0, trim: 0 };
  const loop = { servo: null, env: null, ad: null, standIn, step, run };

  function step(h) {
    const out = sys.out;
    // (1) the pilot's controls as the systems give them
    const ctl = { ...out.ctl, flaps_deg: out.flaps_deg, trim: out.trim };
    // (2) the servos, from the last step's AFCS commands and attitude
    const sens0 = fdm.sens();
    const servo = autopilot.step(h, out.ap, sens0, ctl);
    const ctlIn = { ...ctl, elevator: ctl.elevator + servo.elevator, aileron: ctl.aileron + servo.aileron };
    // (3) the flight model, with the engine and the fuel of the systems
    const e = out.eng || {};
    let torque = e.torque_nm;
    if (!num(torque)) { torque = E.propTorque(num(e.rpm) ? e.rpm : 0, sens0.tas_ms, sens0.rho); standIn.torque++; }
    const eng = { thrust_n: num(e.thrust_n) ? e.thrust_n : 0, torque_nm: torque, rpm: num(e.rpm) ? e.rpm : 0 };
    const fuel = out.fuel ? { l_gal: out.fuel.l_gal, r_gal: out.fuel.r_gal } : undefined;
    fdm.step(h, fuel ? { ctl: ctlIn, eng, fuel } : { ctl: ctlIn, eng });
    // (4) the air data
    const ad = airdata.step(h, fdm.sens(), out);
    // (5) the env of the systems
    const env = {
      ...fdm.env(), ias_kt: ad.adc.ias_kt, vs_fpm: ad.adc.vs_fpm, palt_ft: ad.adc.palt_ft, alt_ft: ad.adc.palt_ft,
      ap_elev: servo.ap_elev, ap_ail: servo.ap_ail, ap_trim: servo.ap_trim, ...arrays,
    };
    // (6) the systems
    const trim0 = out.trim;
    sys.step(h, env);
    if (trimStandIn && servo.ap_trim !== 0 && sys.out.trim === trim0) {
      const t1 = Math.max(-1, Math.min(1, trim0 + servo.ap_trim * metRate * h));
      if (t1 !== trim0) { sys.set("ctl.trim", t1); standIn.trim++; }
    }
    loop.servo = servo; loop.env = env; loop.ad = ad;
    return { servo, env };
  }
  function run(seconds, h = 1 / 120, each) {
    const n = Math.round(seconds / h);
    for (let i = 0; i < n; i++) { step(h); if (each) each(loop); }
    return n;
  }
  return loop;
}
