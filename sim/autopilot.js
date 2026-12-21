// The GFC 700 servo law of the Cessna 172S trainer: what the autopilot's pitch, roll and pitch-trim servos do with the flight
// director's commands (docs/flight-contract.md «Later steps» and «Phase 4, F12»; decisions ق105–ق107). The mode logic and
// the commands are sim/afcs.js's (out.ap); this module only moves the controls. Pure (Node + browser): no DOM, no three.js,
// no JSON import, no time, no randomness; it imports only sim/atmosphere.js. serialize()/restore() carry the whole state.
//
// createAutopilot(P) → ap
//   ap.step(h, apOut, sens, ctl) → { elevator, aileron, ap_elev, ap_ail, ap_trim }
//     h      the step (s), 1/120 in the loop
//     apOut  sys.out.ap (the AFCS's out.ap): on, cws, trim_interrupt, cmd_pitch_deg, cmd_roll_deg, met.available,
//            vert.active (the VS terms, ق123)
//     sens   fdm.sens() of the last step: pitch_deg, roll_deg, w_b (body rates, rad/s) — the attitude the AHRS gives —
//            and nz, tas_ms (the VS path rate, ق123)
//     ctl    the pilot's controls of this step (sys.out.ctl + trim): ctl.trim tells the trim servo where its stops are and
//            the pitch servo how far the trim moved (it holds the elevator), ctl.elevator the pilot's share of the elevator
//   elevator, aileron   what the servos add to the pilot's ctl.elevator / ctl.aileron (fractions of full travel, + = nose up
//                       / right wing down); aero.js clamps the sum to −1..1
//   ap_elev, ap_ail     the servo effort, −1..1 of the servo's most (its clutch's torque): the AFCS's ELE/AIL mistrim alerts
//                       (afcs.mistrim_frac for afcs.mistrim_s) and the systems' PITCH TRIM annunciation read it
//   ap_trim             the trim servo: −1 (nose down), 0 or +1 (nose up); the systems move ctl.trim at sys.met_trim_rate
//                       that way, as they do for the manual electric trim (out.ap.trim_cmd has the same scale)
//   ap.state() → { engaged, pitch: { effort, integ }, roll: { effort, integ }, load, trim, trim_seen }   (tests, debug overlay)
//   ap.serialize() / ap.restore(o) / ap.reset()
//
// The law (every number an apsv.* row, game values; ق105):
// - Engaged = out.ap.on and not CWS. Not engaged (AP off, AP DISC, CWS held, an AFCS disconnect): every output is 0 at once
//   and the servo state is cleared — the clutches open and the controls are the pilot's (CRG p113: AP DISC removes the power
//   from the servo motors, the engage solenoids and the trim motor). Engaging again starts from no effort.
// - Pitch: error e = cmd_pitch_deg − θ; the servo wants u = Kp·e + I + Kd·ė, I += Ki·e·h (held while u is at a stop in the
//   error's direction: no wind-up). ė = L·ċ − θ̇: θ̇ the Euler pitch rate from the body rates (the AHRS's), ċ the command's
//   own rate (from the last step, never more than the AFCS's afcs.cmd_rate_dps[0]) and L = apsv.cmd_lead[0] < 1. The
//   AFCS's vertical modes command θ + (wanted − measured flight-path angle) (sim/afcs.js fromVs; FLC θ + k·ΔV), so there
//   ċ ≈ θ̇ − γ̇ and ė ≈ −(1 − L)·θ̇ − L·γ̇: a part of the rate term damps the pitch motion, the rest the flight path (from the
//   1-s-lagged ADC VS). With L = 1 (as first built) it damped no pitch at all in those modes and the gains porpoised at
//   1.4 × the rows; with L = 0 the servo chased every pitch-rate gust near its rate limit and held ALT 3–5 × worse in
//   light turbulence (review R3, ق105). The effort follows u at most apsv.rate[0] of its range per second and never past ±1 (the
//   clutch's torque); the elevator gets effort × apsv.authority[0] of its travel.
// - Roll the same with cmd_roll_deg, φ, φ̇, apsv.roll_gains, afcs.cmd_rate_dps[1], apsv.cmd_lead[1] (1: the roll commands
//   come from heading, track or course, never from φ, so the whole command rate leads and the term still damps φ̇),
//   apsv.rate[1], apsv.authority[1].
// - The pitch servo holds the elevator while the trim moves (review R2, ق106): aero.js adds the trim to the elevator
//   (fdm.trim_elev_deg on top of surf.elevator_deg), so each step the trim wheel moved (ctl.trim against the last engaged
//   step's, whoever moved it: the autotrim, the hand wheel) the effort and its integrator move by the amount that keeps
//   pilot + servo + trim on the same elevator angle. A stiff servo does that: the elevator stays, only the load on the
//   servo changes. It is a change of load at a held surface, not a servo motion, so apsv.rate does not limit it; the
//   clutch's torque (±1) does. Without it every autotrim run moved the elevator at the trim's rate and the servo caught
//   up only after the nose had moved (about 1.5° of pitch and 160 fpm per run).
// - In those vertical modes the pitch error is the flight-path (or speed) error, so the pitch gains are also the gains of
//   the ALT/VS/FLC loops (ق105).
// - VS (out.ap.vert.active "VS", ق123): the command chases the ADC vertical speed, which lags the aircraft by
//   airdata.vs_tau_s, and the flight path itself lags the pitch; at the entry the pitch ran on past what the new VS needs
//   and the integrator wound up on the long error (700 fpm selected at full power: 919 fpm, +219). Two terms, in VS only:
//   (1) flight-path damping: the rate term also opposes the path's own rate, γ̇ = (g/V)(nz·cos φ − cos θ) from the AHRS's
//   normal acceleration, through a first-order lag of apsv.vs_path_tau_s (review F3: unfiltered, every gust of light
//   turbulence reached the servo, 0.47/s of travel against its 0.5/s limit), times apsv.vs_path_damp; the lag starts
//   from the raw rate at each VS entry; (2) the integrator only adds while |e| ≤ apsv.vs_int_band_deg,
//   so it trims the last fraction of a degree and does not store the entry. The ALT, FLC, PIT and path modes are unchanged.
// - Autotrim: while engaged, the pitch effort through a first-order lag of apsv.autotrim_tau_s is the sustained load; the
//   trim servo runs the load's way once |load| exceeds apsv.autotrim_thresh[0] (a short gust does not move the trim) and
//   stops as soon as the effort itself falls below apsv.autotrim_thresh[1] or changes sign — the load is relieved — and
//   the sustained load starts again from zero (stopping on the lagged load runs the trim past and hunts). So the
//   trim takes the sustained load off the pitch servo (the IM's KAP 140 supplement: the autotrim relieves the pitch servo's
//   load; CRG p113: overpowering the pitch controls makes the autotrim run).
//   It stays off while AP DISC / TRIM INT is held (out.ap.trim_interrupt), when the trim servo is not available
//   (out.ap.met.available false: a trim failure, the AFCS failed, no power, the preflight test not passed) and at the trim
//   wheel's stop in the direction it would run. With the trim failed the pitch servo keeps the load and the mistrim alerts
//   come (CRG p117). ق106.

import { DEG, G0 } from "./atmosphere.js";

const VERSION = 3;   // 2: tp, the trim of the last engaged step (R2); 3: gf, VS's filtered path rate (F3). restore() takes 2 too
const COS_MIN = 1e-3;   // numerical-method constant: near θ = ±90° the Euler roll rate is undefined (the body roll rate is used)
const V_MIN_MS = 20;    // numerical-method constant: the path rate's speed is never taken below this (no division by ~0 on the ground)

const num = (x, d) => (typeof x === "number" && Number.isFinite(x) ? x : d);
const clamp = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);
const wrap180 = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
const sgn = (x) => (x > 0 ? 1 : x < 0 ? -1 : 0);
const pos0 = (x) => (x === 0 ? 0 : x);   // −0 → +0: a JSON round trip must give the same bits

export function createAutopilot(P) {
  if (!P || typeof P.v !== "function") throw new Error("autopilot: createAutopilot(P) needs the params");
  const pair = (id, n) => {
    const a = P.v(id);
    if (!Array.isArray(a) || a.length !== n || !a.every((x) => typeof x === "number" && Number.isFinite(x))) throw new Error(`autopilot: ${id} must be ${n} numbers`);
    return a;
  };
  const G = { pitch: pair("apsv.pitch_gains", 3), roll: pair("apsv.roll_gains", 3) };
  const [rateP, rateR] = pair("apsv.rate", 2);
  const [authP, authR] = pair("apsv.authority", 2);
  const [trimOn, trimOff] = pair("apsv.autotrim_thresh", 2);
  const trimTau = P.v("apsv.autotrim_tau_s");
  if (typeof trimTau !== "number" || !(trimTau >= 0)) throw new Error("autopilot: apsv.autotrim_tau_s must be a number ≥ 0");
  const [cmdRateP, cmdRateR] = pair("afcs.cmd_rate_dps", 2);
  const [leadP, leadR] = pair("apsv.cmd_lead", 2);   // the part of the command's own rate that leads (R3)
  const vsDamp = P.v("apsv.vs_path_damp"), vsBand = P.v("apsv.vs_int_band_deg"), vsTau = P.v("apsv.vs_path_tau_s");   // VS only (ق123, F3)
  if (!(typeof vsDamp === "number" && vsDamp >= 0)) throw new Error("autopilot: apsv.vs_path_damp must be a number ≥ 0");
  if (!(typeof vsBand === "number" && vsBand > 0)) throw new Error("autopilot: apsv.vs_int_band_deg must be a number > 0");
  if (!(typeof vsTau === "number" && vsTau >= 0)) throw new Error("autopilot: apsv.vs_path_tau_s must be a number ≥ 0");
  if (!(leadP >= 0 && leadP <= 1 && leadR >= 0 && leadR <= 1)) throw new Error("autopilot: apsv.cmd_lead must be within 0..1");
  // aero.js's elevator: the trim's angle (fdm.trim_elev_deg: [at the nose-down end, at the nose-up end]) plus the control's
  // (surf.elevator_deg: [up, down]), + = elevator up = nose up; the same mapping here so the held angle is exact
  const [trimDn, trimUp] = pair("fdm.trim_elev_deg", 2);
  const [elevUp, elevDn] = pair("surf.elevator_deg", 2);
  const trimDeg = (t) => (t >= 0 ? t * trimUp : t * trimDn);
  const elevDeg = (e) => (e >= 0 ? e * elevUp : e * elevDn);
  const elevOf = (d) => (d >= 0 ? d / elevUp : d / elevDn);

  const fresh = () => ({ engaged: false, pitch: { x: 0, i: 0, c: null }, roll: { x: 0, i: 0, c: null }, load: 0, trim: 0, tp: null, gf: null });
  let S = fresh();

  // one servo: PID on the attitude error (the rate term on a part `lead` of the command's own rate minus the attitude rate),
  // the integrator held at a stop and outside ±band, then the effort's rate and torque limits
  function servo(s, g, rate, h, cmd, cur, curRate, cmdRateMax, lead, wrap, band = Infinity) {
    const [kp, ki, kd] = g;
    const err = wrap ? wrap180(cmd - cur) : cmd - cur;
    const cRate = s.c === null || !(h > 0) ? 0 : lead * clamp((wrap ? wrap180(cmd - s.c) : cmd - s.c) / h, -cmdRateMax, cmdRateMax);
    s.c = cmd;
    const dErr = cRate - curRate;
    const u0 = kp * err + s.i + kd * dErr;
    if (!(Math.abs(u0) >= 1 && sgn(u0) === sgn(err)) && Math.abs(err) <= band) s.i = clamp(s.i + ki * err * h, -1, 1);
    const u = clamp(kp * err + s.i + kd * dErr, -1, 1);
    s.x = clamp(s.x + clamp(u - s.x, -rate * h, rate * h), -1, 1);
  }

  function step(h, apOut, sens, ctl) {
    const dt = Math.max(0, num(h, 0));
    const a = apOut || {};
    const sn = sens || {};
    const engaged = !!a.on && !a.cws;
    const cp = num(a.cmd_pitch_deg, null), cr = num(a.cmd_roll_deg, null);
    if (!engaged || cp === null || cr === null) {
      S = fresh();
    } else {
      S.engaged = true;
      const th = num(sn.pitch_deg, 0) * DEG, ph = num(sn.roll_deg, 0) * DEG;
      const w = Array.isArray(sn.w_b) ? sn.w_b : [0, 0, 0];
      const p = num(w[0], 0), q = num(w[1], 0), r = num(w[2], 0);
      // the trim moved since the last engaged step: hold the elevator, the load changes (R2)
      const tr = clamp(num(ctl && ctl.trim, 0), -1, 1);
      if (S.tp !== null && tr !== S.tp && authP > 0) {
        const pil = num(ctl && ctl.elevator, 0);
        const e0 = clamp(pil + S.pitch.x * authP, -1, 1);
        const dx = (elevOf(elevDeg(e0) - (trimDeg(tr) - trimDeg(S.tp))) - e0) / authP;
        S.pitch.x = clamp(S.pitch.x + dx, -1, 1);
        S.pitch.i = clamp(S.pitch.i + dx, -1, 1);
      }
      S.tp = tr;
      const c = Math.cos(th);
      const thDot = (q * Math.cos(ph) - r * Math.sin(ph)) / DEG;
      const phDot = (Math.abs(c) < COS_MIN ? p : p + (Math.sin(th) / c) * (q * Math.sin(ph) + r * Math.cos(ph))) / DEG;
      // VS (ق123): the path's rate from the normal acceleration damps too, and the integrator works only near the target
      const vs = !!(a.vert && a.vert.active === "VS");
      let gDot = 0;
      if (vs) {
        const g = ((num(sn.nz, 1) * Math.cos(ph) - c) * G0) / Math.max(num(sn.tas_ms, 0), V_MIN_MS) / DEG;
        S.gf = S.gf === null ? g : S.gf + (g - S.gf) * (vsTau > 0 ? 1 - Math.exp(-dt / vsTau) : 1);
        gDot = S.gf;
      } else S.gf = null;
      servo(S.pitch, G.pitch, rateP, dt, cp, num(sn.pitch_deg, 0), thDot + vsDamp * gDot, cmdRateP, leadP, false, vs ? vsBand : Infinity);
      servo(S.roll, G.roll, rateR, dt, cr, num(sn.roll_deg, 0), phDot, cmdRateR, leadR, true);
      // the trim servo: the pitch effort through a first-order lag (the sustained load), a latch with two thresholds, off
      // without its power or with TRIM INT held
      const x = S.pitch.x;
      S.load += (x - S.load) * (trimTau > 0 ? 1 - Math.exp(-dt / trimTau) : 1);
      const trimOk = !a.trim_interrupt && !(a.met && a.met.available === false);
      if (!trimOk) S.trim = 0;
      else if (S.trim !== 0 && (sgn(x) !== S.trim || Math.abs(x) < trimOff)) { S.trim = 0; S.load = 0; }   // relieved: stop now
      if (trimOk && S.trim === 0 && Math.abs(S.load) > trimOn && sgn(x) === sgn(S.load)) S.trim = sgn(S.load);
    }
    const tr = num(ctl && ctl.trim, 0);
    const atStop = (S.trim > 0 && tr >= 1) || (S.trim < 0 && tr <= -1);
    return {
      elevator: pos0(S.pitch.x * authP), aileron: pos0(S.roll.x * authR),
      ap_elev: pos0(S.pitch.x), ap_ail: pos0(S.roll.x), ap_trim: atStop ? 0 : S.trim,
    };
  }

  function state() {
    return { engaged: S.engaged, pitch: { effort: S.pitch.x, integ: S.pitch.i }, roll: { effort: S.roll.x, integ: S.roll.i }, load: S.load, trim: S.trim, trim_seen: S.tp };
  }
  const axOut = (s) => ({ x: pos0(s.x), i: pos0(s.i), c: s.c === null ? null : pos0(s.c) });
  function serialize() {
    return { v: VERSION, engaged: S.engaged, pitch: axOut(S.pitch), roll: axOut(S.roll), load: pos0(S.load), trim: S.trim, tp: S.tp === null ? null : pos0(S.tp), gf: S.gf === null ? null : pos0(S.gf) };
  }
  function restore(o) {
    if (!o || (o.v !== VERSION && o.v !== 2)) throw new Error(`autopilot: cannot restore version ${o && o.v}`);
    const ax = (s) => ({ x: clamp(num(s && s.x, 0), -1, 1), i: clamp(num(s && s.i, 0), -1, 1), c: num(s && s.c, null) });
    const tp = num(o.tp, null);
    // a version-2 save has no filtered path rate: the next VS step starts it from the raw rate, as at a VS entry
    S = { engaged: !!o.engaged, pitch: ax(o.pitch), roll: ax(o.roll), load: clamp(num(o.load, 0), -1, 1), trim: sgn(num(o.trim, 0)), tp: tp === null ? null : clamp(tp, -1, 1), gf: num(o.gf, null) };
  }
  function reset() { S = fresh(); }

  return { step, state, serialize, restore, reset };
}
