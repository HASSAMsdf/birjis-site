// The flight dynamics of the Cessna 172S (Node + browser): one rigid body in six degrees of freedom, integrated by the
// classic fourth-order Runge–Kutta method at a fixed step, with the aerodynamic and propeller loads of sim/aero.js, the
// landing gear of sim/gear.js, gravity and the moving air of sim/wind.js; the limits and events of the flight; the env the
// systems read and the sensor snapshot the air data read. Pure: no DOM, three.js, JSON import, time or randomness of its own
// (the turbulence draws from wind.js's seeded generator, saved with the state). Every aircraft number is a row (P.v); the
// constants written here are physics (from sim/atmosphere.js) or numerical-method ones, each said so where it stands.
// Contract: docs/flight-contract.md, «Phase 4: flight model», sim/fdm.js and «Phase 4, F7». Decisions ق74, ق90–ق92.
//
// createFdm(P, { af, ground, wind, wx, world, seed, state, aero, gear }) → fdm
//   af      createAirframe(P) (made here when missing)          ground  createGround(world, nav) or any { at(x, z) }
//   wind    createWind(P, { seed }) (made here with `seed`, default 1, when missing)
//   wx      the weather of atmosphere.air (QNH, ISA deviation; default a standard day)
//   world   the parsed world file (optional): its bounds (event `bounds`) and runways (touchdown place)
//   state   a setState partial for the start (default: standing on the ground at x = z = 0, heading north)
//   aero, gear   false switches that load off (tests of the integrator only; the aircraft always has both)
// fdm.step(h, inp)   inp = { ctl, eng, fuel, load }: one RK4 step of h seconds (the loop's 1/120 s)
//   ctl  = { elevator, aileron, rudder, brake_l, brake_r, park, flaps_deg, trim }   (sys.out.ctl + flaps_deg + trim)
//   eng  = { thrust_n, torque_nm, rpm }   fuel = { l_gal, r_gal } (tank totals)   load = { front_lb, rear_lb, bag_lb }
//   Every input keeps its last value when missing (the state holds it).
// fdm.kin() / sens() / env() / detail()   the snapshot of the state after the last step (fresh objects)
// fdm.deriv(inp, { meanWind }) → { dv_b, dw_b, f_b, nz, wind_b, aero, mass }  the accelerations at the current state (no
//   change; the trim solver); meanWind: true evaluates them in the mean wind alone (no gusts, no turbulence: the trim's air)
// fdm.events()       drain the events: gear's raw ones (enriched) and the fdm's own
// fdm.setState(partial) / setChocks(on) / serialize() / restore(o, { keepEvents }); fdm.af, fdm.wind, fdm.gear, fdm.ground
//   (restore clears the pending events unless keepEvents: a trim that gives up must not drop them)
//
// The rigid body (frames of the contract): pos_w the CG in W, q body → NED, v_b the CG's velocity over the ground in body
// axes, w_b the body rates.  pos_w' = W(R_bn v_b),  q' = ½ q ⊗ [0, w_b],  v_b' = F/m + R_bnᵀ[0, 0, g0] − w_b × v_b,
// w_b' = I⁻¹ (M − w_b × I w_b), with F, M = aero + propeller + gear. The four stages each re-evaluate the loads (the gear
// included) with the inputs and the mass held over the step; the quaternion is renormalised after the step. Then the gear
// commits (anchors, weight on wheels, its events), the wind advances its turbulence once, and the end state is evaluated
// once more for the snapshot and the limits. Mass, CG and inertia come from airframe.massProps every step (fuel burn): when
// the CG moves inside the airframe the airframe stays where it is and the CG point moves (pos_w and v_b follow it).

import { air, qcFromTas, casFromQc, G0, FT, KT, FPM, DEG } from "./atmosphere.js";
import { qNorm, qToMat, qFromEuler, qToEuler, qDeriv, nedToWorld } from "./vec.js";
import { createAirframe, massProps } from "./airframe.js";
import { aeroLoads } from "./aero.js";
import { createGear } from "./gear.js";
import { createWind } from "./wind.js";

const VERSION = 1;
const RAD = 180 / Math.PI;
const MAX_EVENTS = 256;   // numerical housekeeping: events kept when nobody drains them (the oldest go first)

const num = (x, d) => (x !== null && x !== "" && x !== undefined && Number.isFinite(Number(x)) ? Number(x) : d);
const z0 = (x) => x + 0;                                  // −0 → +0 (JSON writes −0 as 0: a restored run must match)
const vec3 = (a, d) => (Array.isArray(a) && a.length >= 3 ? [num(a[0], d[0]), num(a[1], d[1]), num(a[2], d[2])] : d.slice());
const finite = (a) => a.every((x) => Number.isFinite(x));

// the inputs the state keeps (plain JSON; the last value stays when an input is missing)
const CTL_KEYS = ["elevator", "aileron", "rudder", "brake_l", "brake_r", "steer_deg", "flaps_deg", "trim"];
const freshCtl = () => ({ elevator: 0, aileron: 0, rudder: 0, brake_l: 0, brake_r: 0, steer_deg: 0, flaps_deg: 0, trim: 0, park: false });
const freshEng = () => ({ thrust_n: 0, torque_nm: 0, rpm: 0 });
const freshFlags = () => ({ horn: false, stalled: false, overspeed: false, flapOver: false, overG: false, inAir: false, bounds: false });

export function createFdm(P, opts = {}) {
  if (!P || typeof P.v !== "function") throw new Error("fdm: createFdm(P, opts) needs the params");
  const af = opts.af || createAirframe(P);
  const ground = opts.ground;
  if (!ground || typeof ground.at !== "function") throw new Error("fdm: createFdm needs a ground ({ at(x, z) })");
  const wind = opts.wind || createWind(P, { seed: num(opts.seed, 1) });
  const gear = createGear(P, af.contacts);
  const world = opts.world || null;
  const model = { aero: opts.aero !== false, gear: opts.gear !== false };
  const heightAt = typeof ground.height === "function" ? ground.height : (x, z) => ground.at(x, z).h_m;
  // below this CG height the ground's normal and surface are fetched for the gear (kin.gnd); above it nothing of the airframe
  // can touch (numerical housekeeping: twice the farthest contact from the CG datum, plus the strut travel and a margin)
  const nearM = 2 * Math.max(...af.contacts.map((c) => Math.hypot(c.pos_s[0], c.pos_s[1], c.pos_s[2]) + (c.radius || 0))) + 10;

  // the limits (rows; the IM 2-4/2-11 numbers) and the stall-warning threshold
  const L = {
    vne: P.v("spd.vne"), vfe10: P.v("spd.vfe_10"), vfeFull: P.v("spd.vfe_full"), flap10: P.v("flaps.positions")[1],
    posUp: P.v("load.pos_flaps_up"), negUp: P.v("load.neg_flaps_up"), posDown: P.v("load.pos_flaps_down"),
    ult: P.v("limit.ultimate_factor"), horn: P.v("fdm.horn_alpha_deg") * DEG,
  };
  const bounds = world && world.bounds && Array.isArray(world.bounds.x) && Array.isArray(world.bounds.z) ? world.bounds : null;

  // ---------------------------------------------------------------- state
  const fresh = () => ({
    t: 0, pos_w: [0, 0, 0], q: [1, 0, 0, 0], v_b: [0, 0, 0], w_b: [0, 0, 0], cg_s: null,
    chocks: false, crashed: null, load: null, fuel: null, wx: {}, ctl: freshCtl(), eng: freshEng(), impact_g: 0, flags: freshFlags(),
  });
  let S = fresh();
  let EV = [];
  let LAST = null;            // the snapshot of the end state (recomputed after every step, setState and restore)
  const aOut = [null, null];  // reused AeroOut objects: one for the RK4 stages (read at once), one for the snapshot

  const emit = (e) => { EV.push(e); if (EV.length > MAX_EVENTS) EV.splice(0, EV.length - MAX_EVENTS); };
  // massProps of the state's loading and fuel (kept while they stay the same numbers)
  let mpKey = null, mpVal = null;
  function mass() {
    const f = S.fuel, l = S.load;
    const k = [f ? f.l_gal : -1, f ? f.r_gal : -1, l];
    if (mpKey && mpKey[0] === k[0] && mpKey[1] === k[1] && mpKey[2] === k[2]) return mpVal;
    mpKey = k; mpVal = massProps(af, P, l || undefined, f || undefined);
    return mpVal;
  }
  const ctlOf = () => ({ ...S.ctl, chocks: S.chocks });

  function applyInputs(inp) {
    if (!inp) return;
    const c = inp.ctl;
    if (c && typeof c === "object") {
      for (const k of CTL_KEYS) if (k in c) S.ctl[k] = num(c[k], S.ctl[k]);
      if ("park" in c) S.ctl.park = c.park === true || c.park === "SET";
    }
    const e = inp.eng;
    if (e && typeof e === "object") for (const k of ["thrust_n", "torque_nm", "rpm"]) if (k in e) S.eng[k] = num(e[k], 0);
    if (inp.fuel && typeof inp.fuel === "object") S.fuel = { l_gal: num(inp.fuel.l_gal, 0), r_gal: num(inp.fuel.r_gal, 0) };
    if (inp.load && typeof inp.load === "object") S.load = sanitizeLoad(inp.load);
  }
  function sanitizeLoad(o) {
    const a2 = (x) => [num(x && x[0], 0), num(x && x[1], 0)];
    return { front_lb: a2(o.front_lb), rear_lb: num(o.rear_lb, 0), bag_lb: a2(o.bag_lb) };
  }

  // when the CG moves inside the airframe (fuel burn, a new loading) the airframe stays put: the CG point moves
  function followCg(mp) {
    const c = mp.cg_s;
    if (!S.cg_s) { S.cg_s = c.slice(); return; }
    const d = [c[0] - S.cg_s[0], c[1] - S.cg_s[1], c[2] - S.cg_s[2]];
    if (d[0] === 0 && d[1] === 0 && d[2] === 0) return;
    const R = qToMat(S.q);
    const dn = [R[0][0] * d[0] + R[0][1] * d[1] + R[0][2] * d[2], R[1][0] * d[0] + R[1][1] * d[1] + R[1][2] * d[2], R[2][0] * d[0] + R[2][1] * d[1] + R[2][2] * d[2]];
    const dw = nedToWorld(dn), w = S.w_b;
    S.pos_w = [S.pos_w[0] + dw[0], S.pos_w[1] + dw[1], S.pos_w[2] + dw[2]];
    S.v_b = [S.v_b[0] + w[1] * d[2] - w[2] * d[1], S.v_b[1] + w[2] * d[0] - w[0] * d[2], S.v_b[2] + w[0] * d[1] - w[1] * d[0]];
    S.cg_s = c.slice();
  }

  // ---------------------------------------------------------------- the loads and the derivatives at one state
  // y = { p, q, v, w }; returns the derivatives and what the loads were made of
  function evalAt(y, t, mp, ctl, eng, which, meanOnly) {
    const qn = qNorm(y.q), R = qToMat(qn);
    const hg = heightAt(y.p[0], y.p[2]);
    const agl = y.p[1] - hg;
    const gnd = agl < nearM ? ground.at(y.p[0], y.p[2]) : { h_m: hg, n_w: [0, 1, 0], surf: null, area: null };
    const kin = { t, pos_w: y.p, q: qn, R_bn: R, v_b: y.v, w_b: y.w, cg_s: mp.cg_s, m: mp.m, agl_m: agl, gnd };
    const ai = air(y.p[1], S.wx);
    const wv = meanOnly ? meanAir(agl) : wind.at({ agl_m: agl, R_bn: R });
    let Fx = 0, Fy = 0, Fz = 0, Mx = 0, My = 0, Mz = 0, ao = null, gl = null;
    if (model.aero) {
      ao = aeroLoads(af, mp, kin, ai, wv, ctl, eng, aOut[which] || undefined);
      aOut[which] = ao;
      Fx += ao.F_b[0]; Fy += ao.F_b[1]; Fz += ao.F_b[2]; Mx += ao.M_b[0]; My += ao.M_b[1]; Mz += ao.M_b[2];
    }
    if (model.gear) {
      gl = gear.loads(kin, ctl, ground);
      Fx += gl.F_b[0]; Fy += gl.F_b[1]; Fz += gl.F_b[2]; Mx += gl.M_b[0]; My += gl.M_b[1]; Mz += gl.M_b[2];
    }
    const m = mp.m, v = y.v, w = y.w, I = mp.I, Ii = mp.Iinv;
    // specific force (non-gravitational acceleration) and gravity in body axes (R_bnᵀ [0, 0, g0])
    const fx = Fx / m, fy = Fy / m, fz = Fz / m;
    const gx = R[2][0] * G0, gy = R[2][1] * G0, gz = R[2][2] * G0;
    const dv = [fx + gx - (w[1] * v[2] - w[2] * v[1]), fy + gy - (w[2] * v[0] - w[0] * v[2]), fz + gz - (w[0] * v[1] - w[1] * v[0])];
    const Iw = [I[0][0] * w[0] + I[0][1] * w[1] + I[0][2] * w[2], I[1][0] * w[0] + I[1][1] * w[1] + I[1][2] * w[2], I[2][0] * w[0] + I[2][1] * w[1] + I[2][2] * w[2]];
    const rx = Mx - (w[1] * Iw[2] - w[2] * Iw[1]), ry = My - (w[2] * Iw[0] - w[0] * Iw[2]), rz = Mz - (w[0] * Iw[1] - w[1] * Iw[0]);
    const dw = [Ii[0][0] * rx + Ii[0][1] * ry + Ii[0][2] * rz, Ii[1][0] * rx + Ii[1][1] * ry + Ii[1][2] * rz, Ii[2][0] * rx + Ii[2][1] * ry + Ii[2][2] * rz];
    const vn = [R[0][0] * v[0] + R[0][1] * v[1] + R[0][2] * v[2], R[1][0] * v[0] + R[1][1] * v[1] + R[1][2] * v[2], R[2][0] * v[0] + R[2][1] * v[1] + R[2][2] * v[2]];
    return { dp: nedToWorld(vn), dq: qDeriv(y.q, w), dv, dw, f_b: [fx, fy, fz], v_ned: vn, kin, air: ai, wind: wv, aero: ao, gear: gl };
  }
  // the mean wind alone at a height, as wind.at gives the air (NED, m/s; FROM dir_deg): what a trim balances (review R4)
  function meanAir(agl) {
    const wm = wind.mean(agl), to = (wm.dir_deg + 180) * DEG, m = wm.kt * KT;
    return { w_ned: [m * Math.cos(to) + 0, m * Math.sin(to) + 0, 0], rot_b: [0, 0, 0] };
  }
  const yOf = () => ({ p: S.pos_w, q: S.q, v: S.v_b, w: S.w_b });
  const yAdd = (y, d, k) => ({
    p: [y.p[0] + d.dp[0] * k, y.p[1] + d.dp[1] * k, y.p[2] + d.dp[2] * k],
    q: [y.q[0] + d.dq[0] * k, y.q[1] + d.dq[1] * k, y.q[2] + d.dq[2] * k, y.q[3] + d.dq[3] * k],
    v: [y.v[0] + d.dv[0] * k, y.v[1] + d.dv[1] * k, y.v[2] + d.dv[2] * k],
    w: [y.w[0] + d.dw[0] * k, y.w[1] + d.dw[1] * k, y.w[2] + d.dw[2] * k],
  });
  const rk = (a, b, c, d, key, i, h) => (h / 6) * (a[key][i] + 2 * b[key][i] + 2 * c[key][i] + d[key][i]);

  // ---------------------------------------------------------------- the snapshot of the current state
  function snapshot() {
    const mp = mass();
    const ctl = ctlOf();
    const e = evalAt(yOf(), S.t, mp, ctl, S.eng, 1);
    const R = e.kin.R_bn, v = S.v_b, wn = e.wind.w_ned;
    // the air-relative velocity at the CG (as aero.js makes it), airspeeds
    const va = [v[0] - (R[0][0] * wn[0] + R[1][0] * wn[1] + R[2][0] * wn[2]) + 0, v[1] - (R[0][1] * wn[0] + R[1][1] * wn[1] + R[2][1] * wn[2]) + 0,
      v[2] - (R[0][2] * wn[0] + R[1][2] * wn[1] + R[2][2] * wn[2]) + 0];
    const tas = Math.hypot(va[0], va[1], va[2]);
    const alpha = Math.atan2(va[2], va[0]), beta = Math.atan2(va[1], Math.hypot(va[0], va[2]));
    const qc = qcFromTas(tas, e.air), kcas = casFromQc(qc) / KT;
    const flaps = S.ctl.flaps_deg > 0 ? S.ctl.flaps_deg : 0;
    const [psi, th, ph] = qToEuler(e.kin.q);
    const vn = e.v_ned, gs = Math.hypot(vn[0], vn[1]);
    let trk = gs > 0 ? Math.atan2(vn[1], vn[0]) * RAD : psi * RAD;
    if (trk < 0) trk += 360;
    if (trk >= 360) trk -= 360;
    const ao = e.aero;
    const wow = e.gear ? !!e.gear.wow : false;
    LAST = {
      mp, ctl, air: e.air, wind: e.wind, kin: e.kin, f_b: e.f_b, nz: -e.f_b[2] / G0, dv: e.dv, dw: e.dw,
      va_b: va, tas, alpha, beta, qc, kcas, flaps, psi, theta: th, phi: ph, v_ned: vn, gs, trk, wow,
      // the limits in KCAS at this flap angle (the IM's KIAS limits through the published calibration: no bisection per step)
      vneK: P.kcasFromKias(L.vne, flaps), vfeK: flaps > 0 ? P.kcasFromKias(flaps > L.flap10 ? L.vfeFull : L.vfe10, flaps) : Infinity,
      _kias: null,
      aero: ao ? {
        F_b: ao.F_b.slice(), M_b: ao.M_b.slice(), alpha_rad: ao.alpha_rad, beta_rad: ao.beta_rad, tas_ms: ao.tas_ms, qbar_pa: ao.qbar_pa,
        CL: ao.CL, CD: ao.CD, alpha_horn_rad: ao.alpha_horn_rad, stalled: { l: ao.stalled.l, r: ao.stalled.r },
        eps_rad: ao.eps_rad, slip_dv_ms: ao.slip_dv_ms, ge_phi: ao.ge_phi, Di_n: ao.Di_n,
      } : null,
      gear: e.gear,
      horn: ao ? ao.alpha_horn_rad > L.horn : false,
      stalled: ao ? { l: ao.stalled.l, r: ao.stalled.r } : { l: false, r: false },
    };
    return LAST;
  }
  // the indicated airspeed of the true air (the published calibration; computed when asked)
  const kiasOf = (s) => (s._kias === null ? (s._kias = Math.max(0, P.kiasFromKcas(s.kcas, s.flaps))) : s._kias);

  // ---------------------------------------------------------------- one step
  function step(h, inp) {
    const dt = num(h, 0);
    if (!(dt > 0)) return;
    applyInputs(inp);
    if (S.crashed) { S.t = S.t + dt; snapshot(); return; }
    const mp = mass();
    followCg(mp);
    const ctl = ctlOf(), eng = S.eng;
    const y = yOf(), t = S.t;
    const k1 = evalAt(y, t, mp, ctl, eng, 0);
    const k2 = evalAt(yAdd(y, k1, dt / 2), t + dt / 2, mp, ctl, eng, 0);
    const k3 = evalAt(yAdd(y, k2, dt / 2), t + dt / 2, mp, ctl, eng, 0);
    const k4 = evalAt(yAdd(y, k3, dt), t + dt, mp, ctl, eng, 0);
    const p = [0, 1, 2].map((i) => z0(y.p[i] + rk(k1, k2, k3, k4, "dp", i, dt)));
    const q = qNorm([0, 1, 2, 3].map((i) => y.q[i] + rk(k1, k2, k3, k4, "dq", i, dt))).map(z0);
    const v = [0, 1, 2].map((i) => z0(y.v[i] + rk(k1, k2, k3, k4, "dv", i, dt)));
    const w = [0, 1, 2].map((i) => z0(y.w[i] + rk(k1, k2, k3, k4, "dw", i, dt)));
    if (!finite(p) || !finite(q) || !finite(v) || !finite(w)) throw new Error(`fdm: the state is no longer finite at t = ${t}`);
    S.pos_w = p; S.q = q; S.v_b = v; S.w_b = w; S.t = t + dt;

    // the gear commits once (anchors, weight on wheels, the nose wheel, its events); the air advances once
    const R = qToMat(q);
    const hg = heightAt(p[0], p[2]);
    const gnd = p[1] - hg < nearM ? ground.at(p[0], p[2]) : { h_m: hg, n_w: [0, 1, 0], surf: null, area: null };
    const kinEnd = { t: S.t, pos_w: p, q, R_bn: R, v_b: v, w_b: w, cg_s: mp.cg_s, m: mp.m, agl_m: p[1] - gnd.h_m, gnd };
    const gEv = model.gear ? gear.commit(kinEnd, ctl, ground, dt) : [];
    {
      const wn = wind.at({ agl_m: kinEnd.agl_m, R_bn: R }).w_ned;
      const vn = [R[0][0] * v[0] + R[0][1] * v[1] + R[0][2] * v[2], R[1][0] * v[0] + R[1][1] * v[1] + R[1][2] * v[2], R[2][0] * v[0] + R[2][1] * v[1] + R[2][2] * v[2]];
      wind.step(dt, { agl_m: kinEnd.agl_m, tas_ms: Math.hypot(vn[0] - wn[0], vn[1] - wn[1], vn[2] - wn[2]) });
    }
    const u0 = y.v[0];
    const s = snapshot();
    S.impact_g = Math.max(0, -s.f_b[0]) / G0;
    limits(s, gEv);
    if (S.crashed) {
      // a crash stops the aircraft where it is: the stop itself is the impact the ELT's switch feels (ق91)
      S.impact_g = Math.max(S.impact_g, Math.abs(u0) / (dt * G0));
      S.v_b = [0, 0, 0]; S.w_b = [0, 0, 0];
      snapshot();
    }
  }

  // ---------------------------------------------------------------- limits and events
  // where on a runway the aircraft is: its CG (x, z) along and across the runway; the runway is the one under the wheel that
  // touched (ax, az), else the one under the CG. Not the wheel's own patch: a centred landing on one main wheel would read
  // half the track off the centreline (review R1)
  function runwayPlace(x, z, hdgDeg, ax, az) {
    if (!world) return null;
    let g = ground.at(ax, az);
    if (!g.area || g.area.kind !== "runway") g = ground.at(x, z);
    if (!g.area || g.area.kind !== "runway") return null;
    const ap = (world.airports || []).find((a) => a.ident === g.area.airport);
    const rw = ap && (ap.runways || []).find((r) => r.id === g.area.id);
    if (!rw || !Array.isArray(rw.ends) || !rw.ends.length) return null;
    // the end whose heading is nearest the aircraft's: the runway it is using
    let best = null, bd = Infinity;
    for (const e of rw.ends) {
      const d = Math.abs((((num(e.hdg, 0) - hdgDeg) % 360) + 540) % 360 - 180);
      if (d < bd) { bd = d; best = e; }
    }
    const hr = num(best.hdg, 0) * DEG, u = [Math.sin(hr), -Math.cos(hr)], rgt = [Math.cos(hr), Math.sin(hr)];   // along, right (x, z)
    const dx = x - best.thr[0], dz = z - best.thr[1];
    return { airport: g.area.airport, rwy: best.id, x_from_thr_m: dx * u[0] + dz * u[1], cl_dev_m: dx * rgt[0] + dz * rgt[1] };
  }

  function limits(s, gEv) {
    const F = S.flags;
    let crash = null;
    for (const e of gEv) {
      const o = { ...e };
      if (e.kind === "touchdown" || e.kind === "liftoff") o.kias = kiasOf(s);
      if (e.kind === "touchdown") {
        const rp = runwayPlace(S.pos_w[0], S.pos_w[2], s.psi * RAD, num(e.x_m, S.pos_w[0]), num(e.z_m, S.pos_w[2]));
        if (rp) Object.assign(o, rp);
        F.inAir = false;
      }
      if (e.kind === "liftoff") F.inAir = true;
      emit(o);
      if (e.kind === "crash" && !crash) crash = { cause: e.cause, t: e.t, id: e.id };
    }
    const t = S.t;
    // the stall horn (pneumatic: it needs no power) and the stall of a wing, in the air (a gust over a slow wing on the
    // ground is not the stall the debrief counts; the horn sounds wherever the vane lifts, ق91)
    if (s.horn !== F.horn) { F.horn = s.horn; emit({ t, kind: "stall_horn", on: s.horn }); }
    const st = (s.stalled.l || s.stalled.r) && !s.wow;
    if (st && !F.stalled) emit({ t, kind: "stall", side: s.stalled.l && s.stalled.r ? "both" : s.stalled.l ? "l" : "r" });
    F.stalled = st;
    // speeds: the indicated airspeed of the true air (the instruments' failures are airdata.js's business)
    const flaps = s.flaps;
    const over = s.kcas > s.vneK;
    if (over && !F.overspeed) emit({ t, kind: "overspeed", kias: kiasOf(s) });
    F.overspeed = over;
    const fo = s.kcas > s.vfeK;
    if (fo && !F.flapOver) emit({ t, kind: "flap_overspeed", kias: kiasOf(s), flaps_deg: flaps });
    F.flapOver = fo;
    // the flight load factor (IM 2-11), in the air only: on the wheels the gear has its own limits (ق91)
    const air = !s.wow, down = s.flaps > 0;
    const pos = down ? L.posDown : L.posUp, neg = down ? 0 : L.negUp;
    const og = air && (s.nz > pos || s.nz < neg);
    if (og && !F.overG) emit({ t, kind: "over_g", nz: s.nz, limit: s.nz > pos ? pos : neg });
    F.overG = og;
    if (air && !crash && (s.nz > L.ult * pos || s.nz < L.ult * L.negUp)) {
      emit({ t, kind: "crash", cause: "structural", nz: s.nz });
      crash = { cause: "structural", t, id: null };
    }
    // the world's edge: a warning, never a crash
    if (bounds) {
      const x = S.pos_w[0], z = S.pos_w[2];
      const out = x < bounds.x[0] || x > bounds.x[1] || z < bounds.z[0] || z > bounds.z[1];
      if (out && !F.bounds) emit({ t, kind: "bounds", x_m: x, z_m: z });
      F.bounds = out;
    }
    if (crash) S.crashed = { cause: crash.cause, t: crash.t, id: crash.id == null ? null : crash.id };
  }
  // the flags of a state without events (after setState and restore: a teleport is not a transition)
  function quietFlags(s) {
    const F = S.flags, down = s.flaps > 0;
    F.horn = s.horn; F.stalled = (s.stalled.l || s.stalled.r) && !s.wow; F.overspeed = s.kcas > s.vneK;
    F.flapOver = s.kcas > s.vfeK;
    F.overG = !s.wow && (s.nz > (down ? L.posDown : L.posUp) || s.nz < (down ? 0 : L.negUp));
    F.inAir = !s.wow;
    F.bounds = !!bounds && (S.pos_w[0] < bounds.x[0] || S.pos_w[0] > bounds.x[1] || S.pos_w[2] < bounds.z[0] || S.pos_w[2] > bounds.z[1]);
  }

  // ---------------------------------------------------------------- the snapshot's views (fresh objects)
  function kin() {
    const k = LAST.kin;
    return { t: S.t, pos_w: S.pos_w.slice(), q: S.q.slice(), R_bn: k.R_bn.map((r) => r.slice()), v_b: S.v_b.slice(), w_b: S.w_b.slice(),
      cg_s: LAST.mp.cg_s.slice(), m: LAST.mp.m, agl_m: k.agl_m, gnd: { ...k.gnd, n_w: k.gnd.n_w.slice() } };
  }
  // the height of the standing aircraft's ground plane above the terrain: 0 parked on level ground (ق90)
  const aglFt = () => (LAST.kin.agl_m + LAST.mp.cg_s[2]) / FT;
  function sens() {
    const s = LAST, a = s.air;
    return {
      t: S.t, p_pa: a.p, T_k: a.T, rho: a.rho, oat_c: a.oat_c, palt_ft: a.palt_ft,
      msl_ft: S.pos_w[1] / FT, agl_ft: aglFt(),
      tas_ms: s.tas, alpha_rad: s.alpha, beta_rad: s.beta, qc_pa: s.qc, kcas: s.kcas,
      vs_ms: -s.v_ned[2], gs_ms: s.gs, trk_deg: s.trk,
      hdg_deg: s.psi * RAD, pitch_deg: s.theta * RAD, roll_deg: s.phi * RAD, w_b: S.w_b.slice(),
      f_b: s.f_b.slice(), nz: s.nz, horn: s.horn, onGround: s.wow, flaps_deg: S.ctl.flaps_deg,
    };
  }
  function env() {
    const s = LAST, a = s.air, wm = wind.mean(s.kin.agl_m);
    return {
      t: S.t, x_m: S.pos_w[0], z_m: S.pos_w[2], msl_ft: S.pos_w[1] / FT, agl_ft: aglFt(), alt_ft: a.palt_ft, palt_ft: a.palt_ft,
      tas_ms: s.tas, tas_kt: s.tas / KT, gs_kt: s.gs / KT, vs_fpm: -s.v_ned[2] / FPM, kcas: s.kcas,
      hdg_deg: s.psi * RAD, trk_deg: s.trk, pitch_deg: s.theta * RAD, roll_deg: s.phi * RAD,
      rho: a.rho, oat_c: a.oat_c, onGround: s.wow, wind_dir: wm.dir_deg, wind_kt: wm.kt,
      g_load: s.nz, impact_g: S.impact_g, crashed: !!S.crashed, crash_cause: S.crashed ? S.crashed.cause : null,
    };
  }
  function detail() {
    const s = LAST;
    return {
      mass: { m: s.mp.m, weight_lb: s.mp.weight_lb, cg_in: s.mp.cg_in, cg_s: s.mp.cg_s.slice(), inEnvelope: s.mp.inEnvelope, overweight: s.mp.overweight },
      aero: s.aero ? JSON.parse(JSON.stringify(s.aero)) : null,
      gear: s.gear ? JSON.parse(JSON.stringify(s.gear)) : null,
      va_b: s.va_b.slice(), kcas: s.kcas, kias: kiasOf(s), crashed: S.crashed ? { ...S.crashed } : null, chocks: S.chocks, flags: { ...S.flags },
    };
  }

  // the accelerations at the current state with these inputs (pure: nothing changes; the trim solver's residuals). wind_b:
  // the air's velocity used, in body axes (R_bnᵀ w_ned); with meanWind the gusts and the turbulence are left out
  function deriv(inp, o) {
    const keep = { ctl: { ...S.ctl }, eng: { ...S.eng }, fuel: S.fuel, load: S.load };
    applyInputs(inp);
    try {
      const mp = mass();
      const e = evalAt(yOf(), S.t, mp, ctlOf(), S.eng, 0, !!(o && o.meanWind));
      const R = e.kin.R_bn, wn = e.wind.w_ned;
      const wind_b = [0, 1, 2].map((i) => R[0][i] * wn[0] + R[1][i] * wn[1] + R[2][i] * wn[2]);
      return { dv_b: e.dv.slice(), dw_b: e.dw.slice(), f_b: e.f_b.slice(), nz: -e.f_b[2] / G0, wind_b, aero: e.aero ? { alpha_rad: e.aero.alpha_rad, beta_rad: e.aero.beta_rad, CL: e.aero.CL, CD: e.aero.CD, stalled: { ...e.aero.stalled }, alpha_horn_rad: e.aero.alpha_horn_rad } : null, mass: { m: mp.m, cg_s: mp.cg_s.slice() } };
    } finally {
      S.ctl = keep.ctl; S.eng = keep.eng; S.fuel = keep.fuel; S.load = keep.load;
    }
  }

  // ---------------------------------------------------------------- setState, serialize, restore
  const POSE = ["pos_w", "q", "v_b", "w_b", "hdg_deg", "pitch_deg", "roll_deg", "x_m", "z_m", "msl_m", "onGround"];
  function setState(o = {}) {
    if (!o || typeof o !== "object") return;
    if ("t" in o) S.t = num(o.t, S.t);
    if ("chocks" in o) S.chocks = !!o.chocks;
    if ("wx" in o) S.wx = o.wx && typeof o.wx === "object" ? JSON.parse(JSON.stringify(o.wx)) : {};
    if ("load" in o) S.load = o.load ? sanitizeLoad(o.load) : null;
    if ("fuel" in o) S.fuel = o.fuel ? { l_gal: num(o.fuel.l_gal, 0), r_gal: num(o.fuel.r_gal, 0) } : null;
    applyInputs({ ctl: o.ctl, eng: o.eng });
    const pose = POSE.some((k) => k in o);
    if (pose) {
      const mp = mass();
      S.cg_s = mp.cg_s.slice();
      if ("pos_w" in o) S.pos_w = vec3(o.pos_w, S.pos_w);
      if ("x_m" in o) S.pos_w[0] = num(o.x_m, S.pos_w[0]);
      if ("z_m" in o) S.pos_w[2] = num(o.z_m, S.pos_w[2]);
      if ("msl_m" in o) S.pos_w[1] = num(o.msl_m, S.pos_w[1]);
      if ("q" in o && Array.isArray(o.q) && o.q.length === 4) S.q = qNorm(o.q.map((x) => num(x, 0)));
      // onGround: true is the static pose: wings level and the pitch 0 unless the partial gives them (or a q); the last
      // flight's attitude would put the aircraft on the ground banked and nose high (review R2)
      const level = o.onGround === true && !("q" in o);
      if ("hdg_deg" in o || "pitch_deg" in o || "roll_deg" in o || level) {
        const [ps, th, ph] = qToEuler(S.q);
        S.q = qFromEuler(num(o.hdg_deg, ps * RAD) * DEG, num(o.pitch_deg, level ? 0 : th * RAD) * DEG, num(o.roll_deg, level ? 0 : ph * RAD) * DEG);
      }
      if (o.onGround === true) {
        // the static pose: the tyres on the ground under the CG (the struts settle from there)
        S.pos_w[1] = ground.at(S.pos_w[0], S.pos_w[2]).h_m - mp.cg_s[2];
        S.v_b = [0, 0, 0]; S.w_b = [0, 0, 0];
      }
      if ("v_b" in o) S.v_b = vec3(o.v_b, [0, 0, 0]);
      if ("w_b" in o) S.w_b = vec3(o.w_b, [0, 0, 0]);
      S.pos_w = S.pos_w.map(z0); S.q = S.q.map(z0); S.v_b = S.v_b.map(z0); S.w_b = S.w_b.map(z0);
      S.crashed = null;
      S.impact_g = 0;
      gear.reset();
    }
    if ("crashed" in o) S.crashed = o.crashed ? { cause: String(o.crashed.cause || "terrain"), t: num(o.crashed.t, S.t), id: o.crashed.id == null ? null : String(o.crashed.id) } : null;
    quietFlags(snapshot());
  }
  const setChocks = (on) => { S.chocks = !!on; snapshot(); };

  function serialize() {
    return JSON.parse(JSON.stringify({
      v: VERSION, t: S.t, pos_w: S.pos_w, q: S.q, v_b: S.v_b, w_b: S.w_b, cg_s: S.cg_s, chocks: S.chocks, crashed: S.crashed,
      load: S.load, fuel: S.fuel, wx: S.wx, ctl: S.ctl, eng: S.eng, impact_g: S.impact_g, flags: S.flags,
      gear: gear.serialize(), wind: wind.serialize(),
    }));
  }
  function restore(o, opt) {
    if (!o || o.v !== VERSION) throw new Error(`fdm: cannot restore version ${o && o.v}`);
    const f = fresh();
    S = {
      ...f,
      t: num(o.t, 0), pos_w: vec3(o.pos_w, [0, 0, 0]), q: Array.isArray(o.q) && o.q.length === 4 ? o.q.map((x) => num(x, 0)) : [1, 0, 0, 0],
      v_b: vec3(o.v_b, [0, 0, 0]), w_b: vec3(o.w_b, [0, 0, 0]), cg_s: Array.isArray(o.cg_s) ? vec3(o.cg_s, [0, 0, 0]) : null,
      chocks: !!o.chocks, crashed: o.crashed ? { cause: String(o.crashed.cause), t: num(o.crashed.t, 0), id: o.crashed.id == null ? null : String(o.crashed.id) } : null,
      load: o.load ? sanitizeLoad(o.load) : null, fuel: o.fuel ? { l_gal: num(o.fuel.l_gal, 0), r_gal: num(o.fuel.r_gal, 0) } : null,
      wx: o.wx && typeof o.wx === "object" ? JSON.parse(JSON.stringify(o.wx)) : {},
      impact_g: num(o.impact_g, 0),
    };
    applyInputs({ ctl: o.ctl, eng: o.eng });
    if (o.flags && typeof o.flags === "object") for (const k of Object.keys(f.flags)) S.flags[k] = !!o.flags[k];
    gear.restore(o.gear);
    wind.restore(o.wind);
    if (!(opt && opt.keepEvents)) EV = [];
    snapshot();
  }

  function events() { const e = EV; EV = []; return e; }

  // the start
  setState({ ...(opts.wx ? { wx: opts.wx } : {}), ...(opts.state && typeof opts.state === "object" ? opts.state : { x_m: 0, z_m: 0, hdg_deg: 0, onGround: true }) });
  EV = [];

  return {
    step, kin, sens, env, detail, deriv, events, setState, setChocks, serialize, restore,
    af, wind, gear, ground,
    get t() { return S.t; }, get crashed() { return S.crashed ? { ...S.crashed } : null }, get chocks() { return S.chocks; },
  };
}
