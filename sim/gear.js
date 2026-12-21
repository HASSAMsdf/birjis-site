// The landing gear and the hard points: the forces where the aircraft touches the ground, the nose-wheel steering, the
// brakes and the parking brake, chocks, weight on wheels, and the touchdown / liftoff / crash events
// (docs/flight-contract.md «sim/gear.js», ق75, ق87). Pure (Node + browser): no DOM, no three.js, no JSON import, no time,
// no randomness; it imports only the physical constants and units of sim/atmosphere.js and writes its own 3-vector helpers
// (it may not import sim/vec.js, lane A's file, ق74).
//
// createGear(P, contacts) → gear          contacts = airframe.contacts (the contract's table; the tests build the same list)
//   gear.loads(kin, ctl, ground) → GearLoads   pure: reads the gear state and changes nothing (every RK4 stage)
//   gear.commit(kin, ctl, ground, h) → events  once per step after the RK4 step: anchors, the nose-wheel angle, weight on
//                                              wheels, touchdown / liftoff / crash detection; the step's raw events
//   gear.serialize() / gear.restore(o)
//   GearLoads = { F_b, M_b,                    N and N·m about the CG, body axes, all contacts together
//     wheels: [{ id, load_n, comp_m, wow, slip_rad, v_roll_ms, surf, anchored }],   in contacts order
//     hard: [{ id, load_n, pen_m }],           the disk and the hard points
//     wow,                                     any wheel loaded: env.onGround
//     nose_deg }                               the nose wheel's angle (+ right), for the 3D model and the tests
//
// The model (every number a row; ق87):
// - A wheel: the axle moves on the strut along axis_s ([0, 0, 1], down): compression c = 0 at the static pose, −ext
//   (gear.strut_ext_m) when unloaded. The tyre is rigid with radius r: the strut deflection from full extension is
//   δ = −s/cosθ, s = the tyre bottom's height above the ground plane with the strut fully extended, θ = the strut's tilt
//   from the ground normal. Strut force = k·δ + c·dδ/dt (gear.strut_k, gear.strut_c), + gear.bottom_k past
//   ext + gear.strut_stroke_m (bottom-out); the ground pushes back along its normal with N = that force (≥ 0) at the contact
//   patch (the tyre's lowest point). So k·ext is the static load of each strut: the strut rows are chosen for the standard
//   loading (mass.default_load_lb, full tanks; tests/sim/gear.test.mjs checks the static pose).
// - Rolling resistance (gear.mu_roll [paved, grass]) and braking (gear.mu_brake × the toe brake 0..1 of that main wheel;
//   ctl.park folds in as full brakes) along the wheel's rolling direction; side force −min(Cα·|slip angle|, μ_peak·N·ramp)
//   (gear.c_alpha, gear.mu_peak) with the slip angle atan2(|v_lat|, |v_roll|); every friction force ramps from zero over
//   gear.v_ramp_ms of sliding speed (no hard switch, so RK4 at 1/120 s stays smooth); the total stays inside μ_peak·N.
// - Stiction anchors: a loaded wheel whose patch slides slower than CAPTURE·v_ramp (CAPTURE = ½, a method constant) gets
//   an anchor, a point on the ground, and is held to it by a spring-damper (gear.anchor_k, gear.anchor_c) instead of the
//   ramped friction: no creep, no jitter. Along the rolling direction the anchor holds up to (μ_roll + μ_brake·brake)·N
//   (rolling resistance at rest, and the brake), sideways up to μ_peak·N, together inside μ_peak·N; beyond that the anchor
//   is dragged (commit), which is sliding friction. Faster than v_ramp the anchor is dropped. Chocks (ctl.chocks): every
//   loaded wheel slower than v_ramp is anchored without a limit (the aircraft cannot move whatever the controls), and faster
//   wheels brake fully. A chocked wheel that lifts (the struts fully out: full power with the elevator rocking the aircraft
//   onto its nose or its tail) keeps its anchor and is held to it in the ground plane while its tyre's lowest point is below
//   gear.chock_h_m: the blocks are still in front of and behind it, so the aircraft cannot walk off them (F7, ق92).
// - Nose wheel: steered by the pedals, ctl.rudder × gear.steer_pedal_deg, while its strut is loaded (centred when it is
//   not); the wheel turns toward its target at gear.nose_slew_dps. Spring bungee: when the tyre's side force exceeds
//   gear.bungee_n, the wheel swivels (castors) toward the direction its patch is moving, up to gear.steer_brake_max_deg
//   either side, so a differential brake turns it further than the pedals alone (IM 7-20). An anchor holds the nose wheel
//   along its rolling direction only: sideways it keeps the tyre's force, so the aircraft can pivot about a braked main
//   wheel. Chocks hold every wheel both ways and lock the castering.
// - Hard points (kind "hard") and the propeller disk (kind "disk", its circle's point nearest the ground): a spring-damper
//   along the ground normal (gear.hard_k, gear.hard_c) and sliding friction gear.hard_mu.
// - Events ({ t, kind, … }): liftoff { wheel } (no wheel loaded for gear.wow_debounce_s; t is when the last wheel unloaded),
//   touchdown { wheel, sink_fps, pitch_deg, roll_deg, x_m, z_m } (the first loaded wheel after a liftoff, or after a start in
//   the air; x_m, z_m = its contact patch in W), hard_landing { sink_fps } (above limit.sink_fps), tail_strike { pitch_deg }
//   (the tail point touches), runway_excursion { gs_kt } (a loaded wheel on grass above limit.excursion_kt), crash
//   { cause, id }: a contact's own cause on touching (prop_strike, wingtip, belly, nose_over), structural (the tail point
//   reaching the ground faster than limit.sink_fps; with its sink_fps), gear_collapse (a strut load above gear.collapse_n), terrain
//   (a wheel reaching the ground faster than limit.sink_crash_fps; with its sink_fps, review F5 of the free-flight core). Every
//   kind fires on entering its condition and re-arms on leaving.
//   The tail's crash in the contract's table is "structural": a contact with crash "structural" or event "tail_strike" never
//   crashes by touching alone, only by the speed it hits the ground with (ق120): faster than the descent the main gear is
//   designed for (limit.sink_fps, 4.4·(W/S)^¼ of 14 CFR 23.473(d), AC 23-19A) the tail cone breaks; slower, and resting on
//   the tail at any load, it is a tail_strike (a scrape: inspection, not the end of the flight).

import { FT, KT, DEG } from "./atmosphere.js";

const VERSION = 1;
const RAD = 180 / Math.PI;
// numerical-method constants (properties of the method, not of the aircraft, ق74; every other number is a row):
const COS_MIN = 0.2;        // a strut tilted more than ~78° from the ground normal cannot carry load (the aircraft is on its side)
const SKIP_M = 0.5;         // a contact this far above the CG's ground plane cannot touch (the terrain bends by millimetres over the aircraft)
const CAPTURE = 0.5;        // hysteresis of the friction regularization: anchored below CAPTURE·v_ramp, let go above v_ramp
//                             (a wheel near the edge does not toggle every step; 0.25 or 0.75 moves a braked stop from 10 m/s
//                             by 3 cm of 27 m and a coast from 3 m/s by 11 cm of 23 m, inside the creep band; review B6)
const AXIS_EPS = 1e-9;      // the disk's axis along the ground normal (no lowest point on its rim): take the centre

// ---- 3-vector helpers (own, ق74) ----
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scl = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.sqrt(dot(a, a));
const mv = (M, v) => [dot(M[0], v), dot(M[1], v), dot(M[2], v)];
const mtv = (M, v) => [
  M[0][0] * v[0] + M[1][0] * v[1] + M[2][0] * v[2],
  M[0][1] * v[0] + M[1][1] * v[1] + M[2][1] * v[2],
  M[0][2] * v[0] + M[1][2] * v[1] + M[2][2] * v[2],
];
const nedToW = (v) => [v[1], -v[2], -v[0]];
const wToNed = (v) => [-v[2], v[0], -v[1]];
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const num = (x, d) => (x !== null && x !== "" && Number.isFinite(Number(x)) ? Number(x) : d);
const sgn = (x) => (x > 0 ? 1 : x < 0 ? -1 : 0);

export function createGear(P, contactList) {
  if (!Array.isArray(contactList) || !contactList.length) throw new Error("gear: createGear(P, contacts) needs the contact list");
  const R = {
    k: P.v("gear.strut_k"), c: P.v("gear.strut_c"), stroke: P.v("gear.strut_stroke_m"), ext: P.v("gear.strut_ext_m"),
    bottom: P.v("gear.bottom_k"), calpha: P.v("gear.c_alpha"), collapse: P.v("gear.collapse_n"),
    muRoll: P.v("gear.mu_roll"), muBrake: P.v("gear.mu_brake"), muPeak: P.v("gear.mu_peak"), vRamp: P.v("gear.v_ramp_ms"),
    ak: P.v("gear.anchor_k"), ac: P.v("gear.anchor_c"), slew: P.v("gear.nose_slew_dps"), bungee: P.v("gear.bungee_n"),
    hk: P.v("gear.hard_k"), hc: P.v("gear.hard_c"), hmu: P.v("gear.hard_mu"),
    chockH: P.v("gear.chock_h_m"), debounce: P.v("gear.wow_debounce_s"), pedalDeg: P.v("gear.steer_pedal_deg"), maxDeg: P.v("gear.steer_brake_max_deg"),
    sinkFps: P.v("limit.sink_fps"), crashFps: P.v("limit.sink_crash_fps"), excKt: P.v("limit.excursion_kt"),
  };
  const C = contactList.map((c, i) => {
    if (!c || typeof c.id !== "string" || !Array.isArray(c.pos_s)) throw new Error(`gear: contact ${i} has no id or pos_s`);
    const kind = c.kind === "wheel" || c.kind === "disk" ? c.kind : "hard";
    const o = { id: c.id, kind, pos_s: c.pos_s.slice(0, 3).map(Number), crash: c.crash || null, event: c.event || null };
    if (kind === "wheel") {
      const s = c.strut === 0 ? 0 : 1;
      Object.assign(o, { strut: s, r: Number(c.radius) || 0, axis: (c.axis_s || [0, 0, 1]).slice(0, 3).map(Number), steer: !!c.steer, brake: c.brake || null });
    } else if (kind === "disk") {
      const a = (c.axis_s || [1, 0, 0]).slice(0, 3).map(Number), l = len(a) || 1;
      Object.assign(o, { r: Number(c.radius) || 0, axis: scl(a, 1 / l) });
    }
    return o;
  });
  const wheelIdx = C.map((c, i) => (c.kind === "wheel" ? i : -1)).filter((i) => i >= 0);
  const noseI = C.findIndex((c) => c.kind === "wheel" && c.steer);
  // the contacts whose crash depends on the speed they touch with (the tail: structural above limit.sink_fps), not on touching
  const impactGated = C.map((c) => c.kind === "hard" && (c.crash === "structural" || c.event === "tail_strike"));
  // the furthest any contact reaches from the S origin plus the strut travel: the "too high to touch" shortcut
  const reach = Math.max(...C.map((c) => len(c.pos_s) + (c.r || 0))) + Math.max(...R.ext) + 1;

  const fresh = () => ({
    t: 0,
    nose_deg: 0,
    anchors: C.map(() => null),          // [x, y, z] in W, or null
    touch: C.map(() => false),           // the contact touched at the last commit
    collapsed: C.map(() => false),
    crashed: C.map(() => false),
    excursion: false,
    phase: null,                         // null (not known yet), "ground", "air"
    air_t: 0,                            // time with no wheel loaded
    unload: null,                        // { t, wheel }: when and which wheel unloaded last
  });
  let S = fresh();

  const brakeOf = (c, ctl) => {
    if (!c.brake) return 0;
    const b = c.brake === "l" ? num(ctl.brake_l, 0) : num(ctl.brake_r, 0);
    return ctl.park === true || ctl.park === "SET" ? 1 : clamp(b, 0, 1);
  };

  // Everything about one contact at a kinematic state. Pure. Returns null when it cannot touch.
  function evalContact(i, kin, ctl, ground, planeOK) {
    const c = C[i];
    const Rm = kin.R_bn, cg = kin.cg_s;
    const rb0 = sub(c.pos_s, cg);
    // the reference point: the axle at full extension, the disk's centre, or the point
    const ext = c.kind === "wheel" ? R.ext[c.strut] : 0;
    const ref = c.kind === "wheel" ? add(rb0, scl(c.axis, ext)) : rb0;
    const refW = add(kin.pos_w, nedToW(mv(Rm, ref)));
    if (planeOK) {
      // the CG's ground plane: a contact well above it cannot touch (saves the ground query)
      const g0 = kin.gnd, n0 = g0.n_w;
      const hp = g0.h_m - (n0[0] * (refW[0] - kin.pos_w[0]) + n0[2] * (refW[2] - kin.pos_w[2])) / n0[1];
      if (refW[1] - hp > SKIP_M + (c.r || 0) + ext) return null;
    }
    const g = ground.at(refW[0], refW[2]);
    const nW = g.n_w, nN = wToNed(nW), nB = mtv(Rm, nN);   // the ground normal (up) in W, NED and body
    let pB, s;
    if (c.kind === "wheel") {
      s = nW[1] * (refW[1] - g.h_m) - c.r;
    } else if (c.kind === "disk") {
      const ax = c.axis, u0 = sub(nB, scl(ax, dot(ax, nB))), ul = len(u0);
      pB = ul > AXIS_EPS ? sub(ref, scl(u0, c.r / ul)) : ref;
      const pW = add(kin.pos_w, nedToW(mv(Rm, pB)));
      s = nW[1] * (pW[1] - g.h_m);
    } else {
      pB = ref;
      s = nW[1] * (refW[1] - g.h_m);
    }
    if (c.kind === "wheel") {
      const aB = c.axis, cosT = -dot(nB, aB);
      // unloaded: s is the gap under the tyre; pB its lowest point with the strut fully out (a chock's hold, ق92)
      if (!(s < 0) || cosT < COS_MIN) return { i, c, g, nB, loaded: false, N: 0, comp: -ext, s, pB: sub(ref, scl(nB, c.r)) };
      const delta = -s / cosT;
      const vRef = add(kin.v_b, crs(kin.w_b, ref));
      const dDelta = -dot(nB, vRef) / cosT;
      const st = c.strut;
      let F = R.k[st] * delta + R.c[st] * dDelta;
      const over = delta - ext - R.stroke[st];
      if (over > 0) F += R.bottom[st] * over;
      const N = Math.max(0, F);
      const axleB = sub(ref, scl(aB, delta));
      pB = sub(axleB, scl(nB, c.r));
      return { i, c, g, nB, loaded: N > 0, N, comp: delta - ext, s, pB, delta, sink: -dot(nB, vRef) };
    }
    if (!(s < 0)) return { i, c, g, nB, loaded: false, N: 0, pen: 0, s, pB };
    const vP = add(kin.v_b, crs(kin.w_b, pB));
    const vn = dot(nB, vP);
    const N = Math.max(0, R.hk * -s - R.hc * vn);
    return { i, c, g, nB, loaded: N > 0, N, pen: -s, s, pB, vP, sink: -vn };
  }

  // The friction of a loaded wheel: rolling direction, velocities, and the force in the ground plane (body axes).
  function wheelFriction(e, kin, ctl, anchors, steerDeg) {
    const { c, nB, N, pB } = e;
    const ang = c.steer ? steerDeg * DEG : 0;
    const h0 = [Math.cos(ang), Math.sin(ang), 0];
    let er = sub(h0, scl(nB, dot(nB, h0)));
    er = scl(er, 1 / (len(er) || 1));
    const el = crs(er, nB);
    const vP = add(kin.v_b, crs(kin.w_b, pB));
    const vT = sub(vP, scl(nB, dot(nB, vP)));
    const vr = dot(vT, er), vl = dot(vT, el);
    const si = e.g.surf === "paved" ? 0 : 1;
    const muR = R.muRoll[si], muP = R.muPeak[si];
    const chocks = !!ctl.chocks;
    const b = chocks ? 1 : brakeOf(c, ctl);
    const capR = (muR + R.muBrake * b) * N, capL = muP * N;
    const slip = Math.atan2(Math.abs(vl), Math.abs(vr));
    let Fr, Fl;
    const a = anchors[e.i];
    if (a) {
      const dB = mtv(kin.R_bn, wToNed(sub(add(kin.pos_w, nedToW(mv(kin.R_bn, pB))), a)));
      const dr = dot(dB, er), dl = dot(dB, el);
      Fr = -R.ak * dr - R.ac * vr;
      // the castoring nose wheel is held along its rolling direction only: sideways it keeps the tyre's own force (the bungee
      // lets it swivel), so a parked aircraft can still pivot about a braked main wheel; chocks hold it both ways
      Fl = c.steer && !chocks ? -sgn(vl) * Math.min(R.calpha[c.strut] * slip, capL * Math.min(1, Math.abs(vl) / R.vRamp)) : -R.ak * dl - R.ac * vl;
      if (!chocks) {
        Fr = clamp(Fr, -capR, capR);
        Fl = clamp(Fl, -capL, capL);
        const t = Math.hypot(Fr, Fl);
        if (t > muP * N) { Fr *= (muP * N) / t; Fl *= (muP * N) / t; }
      }
      return { er, el, vr, vl, vT, Fr, Fl, slip, capR, capL, muP, dr, dl, chocks };
    }
    Fr = -sgn(vr) * capR * Math.min(1, Math.abs(vr) / R.vRamp);
    Fl = -sgn(vl) * Math.min(R.calpha[c.strut] * slip, capL * Math.min(1, Math.abs(vl) / R.vRamp));
    const t = Math.hypot(Fr, Fl);
    if (t > muP * N) { Fr *= (muP * N) / t; Fl *= (muP * N) / t; }
    return { er, el, vr, vl, vT, Fr, Fl, slip, capR, capL, muP, chocks };
  }

  // a wheel that lifted off while chocked is still held by its chocks (ق92)
  const chockHeld = (e, ctl) => e.c.kind === "wheel" && !!ctl.chocks && !!S.anchors[e.i] && e.s < R.chockH;

  function evaluate(kin, ctl, ground) {
    const k = kin, c0 = ctl || {};
    const agl = num(k.agl_m, NaN);
    const far = Number.isFinite(agl) && agl > 2 * reach;     // high above the ground: nothing can touch
    const planeOK = !!(k.gnd && k.gnd.n_w && k.gnd.n_w[1] > 0);
    const res = [];
    let F = [0, 0, 0], M = [0, 0, 0];
    for (let i = 0; i < C.length; i++) {
      const e = far ? null : evalContact(i, k, c0, ground, planeOK);
      const c = C[i];
      if (e && !e.loaded && chockHeld(e, c0)) {
        // a lifted wheel against its chocks: the anchor's spring-damper in the ground plane at the tyre's lowest point
        const dB = mtv(k.R_bn, wToNed(sub(add(k.pos_w, nedToW(mv(k.R_bn, e.pB))), S.anchors[i])));
        const vP = add(k.v_b, crs(k.w_b, e.pB));
        const dT = sub(dB, scl(e.nB, dot(e.nB, dB))), vT = sub(vP, scl(e.nB, dot(e.nB, vP)));
        const f = scl(add(scl(dT, R.ak), scl(vT, R.ac)), -1);
        e.f = f; e.chocked = true;
        F = add(F, f);
        M = add(M, crs(e.pB, f));
        res.push(e);
        continue;
      }
      if (!e || !e.loaded) {
        res.push(e || { i, c, loaded: false, N: 0, comp: c.kind === "wheel" ? -R.ext[c.strut] : 0, pen: 0 });
        continue;
      }
      let f = scl(e.nB, e.N);
      if (c.kind === "wheel") {
        e.fr = wheelFriction(e, k, c0, S.anchors, S.nose_deg);
        f = add(f, add(scl(e.fr.er, e.fr.Fr), scl(e.fr.el, e.fr.Fl)));
      } else {
        const vT = sub(e.vP, scl(e.nB, dot(e.nB, e.vP))), vt = len(vT);
        if (vt > 0) f = add(f, scl(vT, (-R.hmu * e.N * Math.min(1, vt / R.vRamp)) / vt));
      }
      e.f = f;
      F = add(F, f);
      M = add(M, crs(e.pB, f));
      res.push(e);
    }
    return { res, F, M };
  }

  function loads(kin, ctl, ground) {
    const { res, F, M } = evaluate(kin, ctl, ground);
    const wheels = [], hard = [];
    let wow = false;
    for (const e of res) {
      const c = e.c;
      if (c.kind === "wheel") {
        wow = wow || e.loaded;
        wheels.push({
          id: c.id, load_n: e.N, comp_m: e.loaded ? e.comp : -R.ext[c.strut], wow: !!e.loaded,
          slip_rad: e.fr ? e.fr.slip : 0, v_roll_ms: e.fr ? e.fr.vr : 0, surf: e.g ? e.g.surf : null, anchored: !!((e.loaded || e.chocked) && S.anchors[e.i]),
        });
      } else hard.push({ id: c.id, load_n: e.N, pen_m: e.loaded ? e.pen : 0 });
    }
    return { F_b: F, M_b: M, wheels, hard, wow, nose_deg: S.nose_deg };
  }

  // pitch and roll (deg) of R_bn (ZYX)
  const pitchOf = (Rm) => Math.asin(clamp(-Rm[2][0], -1, 1)) * RAD;
  const rollOf = (Rm) => Math.atan2(Rm[2][1], Rm[2][2]) * RAD;

  function commit(kin, ctl, ground, h) {
    const dt = Math.max(0, num(h, 0));
    const c0 = ctl || {};
    const { res } = evaluate(kin, c0, ground);
    const t = num(kin.t, S.t);
    S.t = t;
    const ev = [];
    const Rm = kin.R_bn;
    const vN = mv(Rm, kin.v_b);
    const gsKt = Math.hypot(vN[0], vN[1]) / KT;
    const chocks = !!c0.chocks;

    // anchors (dropped, made, dragged) and the nose wheel
    const anchors = S.anchors.slice();
    let noseFr = null, noseLoaded = false;
    for (const e of res) {
      if (e.c.kind !== "wheel") continue;
      if (!e.loaded) { if (!chockHeld(e, c0)) anchors[e.i] = null; continue; }
      const fr = e.fr;
      if (e.i === noseI) { noseFr = fr; noseLoaded = true; }
      const speed = len(fr.vT);
      let a = anchors[e.i];
      if (a && !chocks && speed > R.vRamp) a = null;
      if (!a && speed < (chocks ? R.vRamp : CAPTURE * R.vRamp)) a = add(kin.pos_w, nedToW(mv(Rm, e.pB)));
      if (a && !chocks && S.anchors[e.i]) {
        // drag the anchor so the spring alone stays inside its limits (sliding friction)
        let dr = fr.dr, dl = e.c.steer ? 0 : fr.dl;
        const lr = fr.capR / R.ak, ll = fr.capL / R.ak;
        let moved = e.c.steer;
        if (Math.abs(dr) > lr) { dr = sgn(dr) * lr; moved = true; }
        if (Math.abs(dl) > ll) { dl = sgn(dl) * ll; moved = true; }
        const lp = (fr.muP * e.N) / R.ak, d = Math.hypot(dr, dl);
        if (d > lp) { dr *= lp / d; dl *= lp / d; moved = true; }
        if (moved) {
          const pW = add(kin.pos_w, nedToW(mv(Rm, e.pB)));
          a = sub(pW, nedToW(mv(Rm, add(scl(fr.er, dr), scl(fr.el, dl)))));
        }
      }
      anchors[e.i] = a;
    }
    S.anchors = anchors;

    if (noseI >= 0) {
      const target = noseLoaded ? clamp(num(c0.rudder, 0), -1, 1) * R.pedalDeg : 0;
      const step = R.slew * dt;
      let nd = S.nose_deg;
      // the bungee yields whenever the tyre's side force passes its limit (not with chocks: the wheel cannot move)
      if (noseFr && !noseFr.chocks) {
        const exc = Math.abs(noseFr.Fl) - R.bungee;
        const ca = R.calpha[C[noseI].strut] * DEG;     // N per degree of slip
        const toward = sgn(noseFr.vl);                  // turning this way lines the wheel up with its motion
        if (exc > 0) nd += toward * Math.min(step, exc / ca);
        else {
          const dir = sgn(target - nd), gap = Math.abs(target - nd);
          nd += dir * (dir === toward || toward === 0 ? Math.min(step, gap) : Math.min(step, gap, -exc / ca));
        }
      } else {
        const gap = target - nd;
        nd += sgn(gap) * Math.min(step, Math.abs(gap));
      }
      S.nose_deg = clamp(nd, -R.maxDeg, R.maxDeg);
    }

    // contacts: touching, crashes
    let anyWow = false, firstWheel = null, maxW = null, maxN = -1;
    for (const e of res) {
      const c = e.c, was = S.touch[e.i], now = !!e.loaded;
      if (c.kind === "wheel") {
        if (now) { anyWow = true; if (e.N > maxN) { maxN = e.N; maxW = c.id; } }
        if (now && !was) {
          const sinkFps = Math.max(0, e.sink) / FT;
          if (!firstWheel || sinkFps > firstWheel.sink_fps) {
            const pW = add(kin.pos_w, nedToW(mv(Rm, e.pB)));
            firstWheel = { id: c.id, sink_fps: sinkFps, x_m: pW[0], z_m: pW[2] };
          }
          if (sinkFps > R.crashFps) ev.push({ t, kind: "crash", cause: "terrain", id: c.id, sink_fps: sinkFps });   // the sink it hit with (the crash screen's detail)
        }
        const over = now && e.N > R.collapse[c.strut];
        if (over && !S.collapsed[e.i]) ev.push({ t, kind: "crash", cause: "gear_collapse", id: c.id });
        S.collapsed[e.i] = over;
      } else {
        if (now && !was) {
          const sinkFps = Math.max(0, e.sink) / FT;
          if (c.crash && !impactGated[e.i]) ev.push({ t, kind: "crash", cause: c.crash, id: c.id });
          if (c.event === "tail_strike") ev.push({ t, kind: "tail_strike", pitch_deg: pitchOf(Rm), sink_fps: sinkFps });
          if (impactGated[e.i] && sinkFps > R.sinkFps) ev.push({ t, kind: "crash", cause: c.crash || "structural", id: c.id, sink_fps: sinkFps });
        }
      }
      S.touch[e.i] = now;
    }

    // weight on wheels, liftoff and touchdown
    // (unload = the wheel that carried the most at the last commit with weight on wheels, and when the last one let go)
    if (S.phase === null) {
      S.phase = anyWow ? "ground" : "air";
      S.air_t = 0;
    } else if (S.phase === "ground") {
      if (!anyWow) {
        if (S.air_t === 0) S.unload = { t, wheel: S.unload ? S.unload.wheel : null };
        S.air_t += dt;
        if (S.air_t >= R.debounce) {
          S.phase = "air";
          ev.push({ t: S.unload.t, kind: "liftoff", wheel: S.unload.wheel });
        }
      }
    } else if (anyWow) {
      S.phase = "ground";
      const w = firstWheel || { id: maxW, sink_fps: 0, x_m: kin.pos_w[0], z_m: kin.pos_w[2] };
      ev.push({ t, kind: "touchdown", wheel: w.id, sink_fps: w.sink_fps, pitch_deg: pitchOf(Rm), roll_deg: rollOf(Rm), x_m: w.x_m, z_m: w.z_m });
      if (w.sink_fps > R.sinkFps) ev.push({ t, kind: "hard_landing", sink_fps: w.sink_fps });
    }
    if (anyWow) { S.air_t = 0; S.unload = { t, wheel: maxW }; }

    // runway excursion: a loaded wheel on grass, moving
    const offPaved = res.some((e) => e.c.kind === "wheel" && e.loaded && e.g && e.g.surf !== "paved");
    const exc = offPaved && gsKt > R.excKt;
    if (exc && !S.excursion) ev.push({ t, kind: "runway_excursion", gs_kt: gsKt });
    S.excursion = exc;
    return ev;
  }

  function serialize() {
    return {
      v: VERSION, t: S.t, nose_deg: S.nose_deg,
      anchors: S.anchors.map((a) => (a ? a.slice() : null)),
      touch: S.touch.slice(), collapsed: S.collapsed.slice(), excursion: S.excursion,
      phase: S.phase, air_t: S.air_t, unload: S.unload ? { ...S.unload } : null,
    };
  }
  function restore(o) {
    if (!o || o.v !== VERSION) throw new Error(`gear: cannot restore version ${o && o.v}`);
    const f = fresh();
    const arr = (x, d) => C.map((_, i) => (Array.isArray(x) && i < x.length ? x[i] : d));
    S = {
      ...f,
      t: num(o.t, 0), nose_deg: clamp(num(o.nose_deg, 0), -R.maxDeg, R.maxDeg),
      anchors: arr(o.anchors, null).map((a) => (Array.isArray(a) && a.length === 3 ? a.map((x) => num(x, 0)) : null)),
      touch: arr(o.touch, false).map(Boolean), collapsed: arr(o.collapsed, false).map(Boolean),
      excursion: !!o.excursion,
      phase: o.phase === "ground" || o.phase === "air" ? o.phase : null, air_t: num(o.air_t, 0),
      unload: o.unload ? { t: num(o.unload.t, 0), wheel: o.unload.wheel == null ? null : String(o.unload.wheel) } : null,
    };
  }
  // a fresh gear state (fdm.setState after a teleport): no anchors, nothing touching, phase unknown, nose centred
  function reset() { S = fresh(); }

  return { loads, commit, serialize, restore, reset, contacts: C.map((c) => ({ ...c, pos_s: c.pos_s.slice() })) };
}
