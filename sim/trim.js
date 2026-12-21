// Steady flight of the flight model (Node + browser): Newton's method on the fdm's own accelerations, so a trimmed state is
// steady in sim/fdm.js itself, whatever the aerodynamics (level flight, a climb, a glide, a coordinated turn). Pure: no DOM,
// three.js, JSON import, time or randomness; the same fdm state and target give the same bits.
// Contract: docs/flight-contract.md «Phase 4, F8: sim/trim.js and the test pilot». Decision ق93.
//
// trim(P, fdm, target, opts) → result      (the fdm is left in the trimmed state when ok, as it was when not)
// target = {
//   kcas | kias | ktas            the airspeed (not with free: "speed"); kias goes through the published calibration
//   alt_ft                        the pressure altitude (with the fdm's wx)
//   vs_fpm | gamma_deg            the flight path (default level; not with free: "gamma", where it is the answer)
//   bank_deg = 0                  a steady turn at that bank, the ball centred (right bank = right turn)
//   hdg_deg = 0, x_m = 0, z_m = 0 where (the terrain below only matters for ground effect)
//   flaps_deg = 0, load, fuel     as fdm.step takes them (default: the fdm's own)
//   power                         { thrust_n, torque_nm, rpm } held | { rpm } the propeller at that RPM | { throttle,
//                                 mixture, mags } the engine's steady RPM at each trial speed; missing: the RPM is solved
//   free = "power" | "gamma" | "speed"   what the solver finds besides the attitude and the controls (default "power",
//                                 or "gamma" when power is given and no flight path is)
//   handsOff = true               elevator 0 and the trim wheel (ctl.trim) solved; false: the elevator solved with
//                                 ctl.trim = target.trim (default 0)
// }
// opts = { engine (createEngine(P), made when needed), maxIter }
// result = { ok, why, iterations, residual, state (an fdm.setState partial), ctl, eng, kcas, kias, ktas, alt_ft,
//   msl_ft, vs_fpm, gamma_deg, alpha_deg, beta_deg, pitch_deg, roll_deg, turn_dps, nz, CL, CD, stalled, horn }
//
// The unknowns: α, β (the air's angles at the CG), θ, the turn rate ψ̇, the elevator (or the trim wheel), the aileron, the
// rudder, and one of the propeller's RPM (free "power") or the airspeed (free "speed"). The residuals: the six body
// accelerations of fdm.deriv (the translational three relative to the air: dv_b + w_b × wind_b), the lateral specific force
// (the ball), and with a set flight path the climb rate. A free
// "gamma" drops both the climb-rate residual and its unknown: θ settles where the forces balance. Jacobian by central
// differences, Gaussian elimination with partial pivoting, a step held inside a box and halved until the residual falls.
// A steady turn has constant body-axis velocities and rates: w_b = ψ̇·[−sin θ, sin φ cos θ, cos φ cos θ].
// The air is the fdm's mean wind (wind.mean at the height): fdm.deriv's meanWind leaves the gusts and the turbulence out of
// every residual, whatever their state in the fdm (which the trim leaves as it was; review R4).

import { air, tasFromCas, casFromTas, G0, FT, KT, FPM, DEG } from "./atmosphere.js";
import { qFromEuler, qToMat } from "./vec.js";
import { createEngine } from "./engine.js";

// numerical-method constants (properties of the solver, not of the aircraft):
const TOL = 1e-7;              // every residual below this (m/s², rad/s², m/s): converged
const MAX_ITER = 40;           // Newton iterations
const HALVINGS = 12;           // step halvings in the line search
const H_ALT = [-500, 11000];   // m: the MSL search range for the pressure altitude (atmosphere.js's own range)
const LD_GUESS = 10;           // the lift-to-drag ratio of the first guess for the propeller (any sane value converges)
const CL_GUESS = 0.5;          // the lift coefficient of the first guess for a free airspeed
const A_GUESS = 4.5;           // per radian: the lift slope of the first guess for α
const RPM_HI = 4000;           // the top of the first guess's RPM search (engine.js's steadyRpm searches the same range)
const MIX_GRID = 20;           // steps of the mixture lever 0..1 in the search for the engine's best full-throttle RPM
const MIX_REFINE = 30;         // golden-section steps around the best grid point (the lever to about 1e-6)
const RPM_PROBE = 2400;        // the RPM at which the best lever is looked for (any running RPM: the lever does not depend on it)

const num = (x, d) => (x !== null && x !== "" && x !== undefined && Number.isFinite(Number(x)) ? Number(x) : d);
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

// Gaussian elimination with partial pivoting: A x = b (A, b copied). null when singular (with the column that failed).
function solve(A, b) {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  const scale = Math.max(1e-300, ...A.map((r) => Math.max(...r.map(Math.abs))));
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (!(Math.abs(M[p][c]) > 1e-13 * scale)) return { x: null, col: c };
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = c + 1; r < n; r++) {
      const f = M[r][c] / M[c][c];
      if (f !== 0) for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = M[r][n];
    for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k];
    x[r] = s / M[r][r];
  }
  return { x, col: -1 };
}

export function trim(P, fdm, target = {}, opts = {}) {
  if (!P || typeof P.v !== "function" || !fdm || typeof fdm.deriv !== "function") throw new Error("trim: trim(P, fdm, target) needs the params and an fdm");
  const saved = fdm.serialize();
  try {
    return trimFrom(P, fdm, target || {}, opts || {}, saved);
  } catch (err) {
    // a misuse found after the target's load went in leaves the fdm as it was too, its pending events included (review R8)
    fdm.restore(saved, { keepEvents: true });
    throw err;
  }
}

function trimFrom(P, fdm, t, opts, saved) {
  if (!Number.isFinite(Number(t.alt_ft))) throw new Error("trim: target.alt_ft (the pressure altitude) is required");
  const wx = saved.wx || {};
  const handsOff = t.handsOff !== false;
  const power = t.power && typeof t.power === "object" ? t.power : null;
  const hasPath = t.vs_fpm !== undefined || t.gamma_deg !== undefined;
  const free = t.free || (power && !hasPath ? "gamma" : "power");
  if (!["power", "gamma", "speed"].includes(free)) throw new Error(`trim: free must be power, gamma or speed, not ${free}`);
  if (free === "power" && power) throw new Error("trim: free power with a power given");
  if (free !== "power" && !power) throw new Error(`trim: free ${free} needs target.power`);
  const flaps = Math.max(0, num(t.flaps_deg, 0));
  const phi = num(t.bank_deg, 0) * DEG, psi = num(t.hdg_deg, 0) * DEG;
  const X = num(t.x_m, 0), Z = num(t.z_m, 0);
  const trimHeld = clamp(num(t.trim, 0), -1, 1);
  let E = opts.engine || null;
  const engine = () => (E = E || createEngine(P));

  // the MSL height of the pressure altitude, with the fdm's weather (bisection: palt grows with height)
  const palt = num(t.alt_ft, 0);
  let lo = H_ALT[0], hi = H_ALT[1];
  for (let i = 0; i < 60; i++) { const mid = 0.5 * (lo + hi); if (air(mid, wx).palt_ft < palt) lo = mid; else hi = mid; }
  const Y = 0.5 * (lo + hi);
  const A = air(Y, wx);
  const ground = fdm.ground;
  const hG = typeof ground.height === "function" ? ground.height(X, Z) : ground.at(X, Z).h_m;
  // a steady flight needs the airframe clear of the ground: no contact within its reach of the CG datum
  const reach = Math.max(...fdm.af.contacts.map((c) => Math.hypot(c.pos_s[0], c.pos_s[1], c.pos_s[2]) + (c.radius || 0)));
  if (Y - hG < reach) {
    return { ok: false, why: `below the terrain's clearance: ${((Y - hG) / FT).toFixed(0)} ft above the ground at that place (pass x_m, z_m or a lower ground)`, iterations: 0, residual: Infinity };
  }

  // the load and fuel go in once (the mass is the same for every trial)
  const lf = {};
  if (t.load) lf.load = t.load;
  if (t.fuel) lf.fuel = t.fuel;
  if (Object.keys(lf).length) fdm.setState(lf);
  const mp = fdm.deriv({}).mass;
  const W = mp.m * G0, S = fdm.af.wing.S;

  // the speed
  const casOf = () => (t.kcas !== undefined ? num(t.kcas, 0) : t.kias !== undefined ? P.kcasFromKias(num(t.kias, 0), flaps) : null);
  let V0;
  if (free === "speed") V0 = Math.sqrt((2 * W) / (A.rho * S * CL_GUESS));
  else if (t.ktas !== undefined) V0 = num(t.ktas, 0) * KT;
  else {
    const c = casOf();
    if (!(c > 0)) throw new Error("trim: target needs kcas, kias or ktas (or free: \"speed\")");
    V0 = tasFromCas(c * KT, A);
  }
  const gam = t.gamma_deg !== undefined ? num(t.gamma_deg, 0) * DEG : null;
  const vsSet = t.vs_fpm !== undefined ? num(t.vs_fpm, 0) * FPM : null;
  const climb = (V) => (gam !== null ? V * Math.sin(gam) : vsSet !== null ? vsSet : 0);   // m/s up, wanted

  // the propeller for a trial: thrust, torque and RPM at this airspeed
  function engOf(V, rpmFree) {
    if (free === "power") { const e = engine(); const r = Math.max(0, rpmFree); return { thrust_n: e.propThrust(r, V, A.rho), torque_nm: e.propTorque(r, V, A.rho), rpm: r }; }
    if (power.thrust_n !== undefined) return { thrust_n: num(power.thrust_n, 0), torque_nm: num(power.torque_nm, 0), rpm: num(power.rpm, 0) };
    const e = engine();
    const r = power.rpm !== undefined ? Math.max(0, num(power.rpm, 0))
      : e.steadyRpm({ throttle: clamp(num(power.throttle, 0), 0, 1), mixture: clamp(num(power.mixture, 1), 0, 1), mags: power.mags || "BOTH", rho: A.rho, tas_ms: V });
    return { thrust_n: e.propThrust(r, V, A.rho), torque_nm: e.propTorque(r, V, A.rho), rpm: r };
  }

  // the most RPM the engine turns the propeller at at full throttle, at this air and TAS: engine.js steadyRpm with the
  // mixture lever of the most brake power at full throttle (engine.js's mixture acts through the richness alone, so that
  // lever depends on the air, not on the RPM or the speed: a grid over the lever, then a golden-section search)
  let bestLever = null;
  function fullRpm(V) {
    const e = engine();
    if (bestLever === null) {
      const pw = (l) => e.perf({ rpm: RPM_PROBE, throttle: 1, mixture: l, mags: "BOTH", rho: A.rho, tas_ms: 0 }).power_hp;
      let bl = 1, bp = -Infinity;
      for (let i = 0; i <= MIX_GRID; i++) { const l = i / MIX_GRID, w = pw(l); if (w > bp) { bp = w; bl = l; } }
      const g = (Math.sqrt(5) - 1) / 2;
      let a = Math.max(0, bl - 1 / MIX_GRID), c = Math.min(1, bl + 1 / MIX_GRID);
      let l1 = c - g * (c - a), l2 = a + g * (c - a), w1 = pw(l1), w2 = pw(l2);
      for (let i = 0; i < MIX_REFINE; i++) {
        if (w1 < w2) { a = l1; l1 = l2; w1 = w2; l2 = a + g * (c - a); w2 = pw(l2); } else { c = l2; l2 = l1; w2 = w1; l1 = c - g * (c - a); w1 = pw(l1); }
      }
      bestLever = bp >= Math.max(w1, w2) ? bl : w1 >= w2 ? l1 : l2;
    }
    return e.steadyRpm({ throttle: 1, mixture: bestLever, mags: "BOTH", rho: A.rho, tas_ms: V });
  }

  // the unknowns: [α, β, θ, ψ̇, elevator|trim, aileron, rudder, (rpm | V)]
  const iP = free === "gamma" ? -1 : 7;
  const n = free === "gamma" ? 7 : 8;
  const fd = [1e-6, 1e-6, 1e-6, 1e-7, 1e-6, 1e-6, 1e-6, free === "power" ? 1e-3 : 1e-5];
  const box = [5 * DEG, 5 * DEG, 5 * DEG, 0.1, 0.5, 0.5, 0.5, free === "power" ? 500 : 10];

  function build(x) {
    const V = free === "speed" ? Math.max(1, x[7]) : V0;
    const [al, be, th, pd] = x;
    const R = qToMat(qFromEuler(psi, th, phi));
    const va = [V * Math.cos(al) * Math.cos(be), V * Math.sin(be), V * Math.sin(al) * Math.cos(be)];
    // the mean wind at that height (from its direction), in body axes
    const wm = fdm.wind.mean(Y - hG), wd = wm.dir_deg * DEG, ws = wm.kt * KT;
    const wn = [-ws * Math.cos(wd), -ws * Math.sin(wd), 0];
    const v = [0, 1, 2].map((i) => va[i] + R[0][i] * wn[0] + R[1][i] * wn[1] + R[2][i] * wn[2]);
    const w = [-pd * Math.sin(th), pd * Math.sin(phi) * Math.cos(th), pd * Math.cos(phi) * Math.cos(th)];
    const ctl = { elevator: handsOff ? 0 : x[4], trim: handsOff ? x[4] : trimHeld, aileron: x[5], rudder: x[6], flaps_deg: flaps, brake_l: 0, brake_r: 0, park: false };
    const eng = engOf(V, free === "power" ? x[7] : 0);
    return { V, R, v, w, ctl, eng, q: qFromEuler(psi, th, phi) };
  }
  function resid(x) {
    const b = build(x);
    fdm.setState({ pos_w: [X, Y, Z], q: b.q, v_b: b.v, w_b: b.w });
    const d = fdm.deriv({ ctl: b.ctl, eng: b.eng }, { meanWind: true });
    // the air-relative acceleration d(v_b − wind_b)/dt = dv_b + w_b × wind_b (a uniform wind's body components turn with
    // the body): zero in a steady turn in a wind, where the velocity over the ground keeps turning (review R3)
    const w = b.w, wb = d.wind_b;
    const r = [d.dv_b[0] + (w[1] * wb[2] - w[2] * wb[1]), d.dv_b[1] + (w[2] * wb[0] - w[0] * wb[2]), d.dv_b[2] + (w[0] * wb[1] - w[1] * wb[0]),
      ...d.dw_b, d.f_b[1]];
    if (free !== "gamma") {
      const vUp = -(b.R[2][0] * b.v[0] + b.R[2][1] * b.v[1] + b.R[2][2] * b.v[2]);
      r.push(vUp - climb(b.V));
    }
    return { r, d, b };
  }
  const norm = (r) => Math.max(...r.map(Math.abs));

  // the first guess
  const x = new Array(n).fill(0);
  {
    const V = V0, qd = 0.5 * A.rho * V * V;
    // a free flight path: the excess of the given power over the guessed drag
    const g0 = free === "gamma" ? Math.asin(clamp((engOf(V, 0).thrust_n - W / LD_GUESS) / W, -0.5, 0.5)) : Math.asin(clamp(climb(V) / V, -1, 1));
    x[0] = clamp(W / (qd * S * A_GUESS), -0.1, 0.25);
    x[2] = x[0] + g0;
    x[3] = phi !== 0 ? (G0 * Math.tan(phi)) / V : 0;
    if (free === "power") {
      // the RPM whose thrust is the guessed drag plus the climb's share of the weight
      const need = W * (Math.sin(g0) + 1 / LD_GUESS), e = engine();
      let a = 0, c = RPM_HI;
      for (let i = 0; i < 50; i++) { const m = 0.5 * (a + c); if (e.propThrust(m, V, A.rho) < need) a = m; else c = m; }
      x[7] = 0.5 * (a + c);
    } else if (free === "speed") x[7] = V0;
    // α from the lift wanted over the airframe's own lift at α = 0 (camber, flaps and wing incidence: one evaluation), so
    // the guess starts on the attached-flow side of the lift curve whatever the zero-lift angle (ق118: a guess that
    // ignored it began past the stall with the flaps down, and the post-stall branch caught the Newton steps)
    const cl0 = resid([0, 0, g0, ...x.slice(3)]).d.aero.CL;
    x[0] = clamp((W / (qd * S) - cl0) / A_GUESS, -0.1, 0.25);
    x[2] = x[0] + g0;
  }

  let cur = resid(x), it = 0, why = null;
  for (; it < num(opts.maxIter, MAX_ITER); it++) {
    if (norm(cur.r) < TOL) break;
    const J = cur.r.map(() => new Array(n).fill(0));
    for (let j = 0; j < n; j++) {
      const xp = x.slice(), xm = x.slice();
      xp[j] += fd[j]; xm[j] -= fd[j];
      const rp = resid(xp).r, rm = resid(xm).r;
      for (let i = 0; i < rp.length; i++) J[i][j] = (rp[i] - rm[i]) / (2 * fd[j]);
    }
    const sol = solve(J, cur.r.map((v) => -v));
    if (!sol.x) {
      const names = ["alpha", "beta", "pitch", "turn rate", handsOff ? "trim" : "elevator", "aileron", "rudder", free === "power" ? "rpm" : "airspeed"];
      why = `singular (${names[sol.col]}: a control at its stop or a stall)`;
      break;
    }
    let dx = sol.x, k = 1;
    for (let j = 0; j < n; j++) k = Math.min(k, box[j] / Math.max(1e-300, Math.abs(dx[j])));
    dx = dx.map((v) => v * k);
    let lam = 1, next = null;
    for (let h = 0; h <= HALVINGS; h++, lam /= 2) {
      const xt = x.map((v, j) => v + lam * dx[j]);
      const rt = resid(xt);
      if (norm(rt.r) < norm(cur.r)) { next = { xt, rt }; break; }
    }
    if (!next) { why = "no descent (the line search failed)"; break; }
    for (let j = 0; j < n; j++) x[j] = next.xt[j];
    cur = next.rt;
    // a control held at its stop has no say (aero holds every input to −1..1): keep the unknowns where they act
    let held = false;
    for (let j = 4; j < 7; j++) if (Math.abs(x[j]) > 1) { x[j] = clamp(x[j], -1, 1); held = true; }
    if (held) cur = resid(x);
  }
  const res = norm(cur.r);
  let ok = res < TOL;
  if (!ok && !why) why = `not converged in ${it} iterations (residual ${res})`;
  const b = cur.b, d = cur.d;
  // a control the iterations held at its stop (aero holds every input to −1..1): when the solver then gives up, that is the
  // reason to report, not the line search's or the Jacobian's symptom (review R7). A trim that converges with a control
  // exactly at its stop is a real one.
  if (!ok) {
    for (const [k, v] of [[handsOff ? "trim" : "elevator", x[4]], ["aileron", x[5]], ["rudder", x[6]]]) {
      if (Math.abs(v) >= 1) { why = `${k} at its stop (${v}): ${why}`; break; }
    }
  }
  if (ok && free === "power" && x[7] < 0) { ok = false; why = "negative RPM"; }
  // a steady flight the engine cannot give: more RPM than full throttle (the best mixture lever) turns the propeller at this
  // air and speed, or more than its limit engine.rpm_max (review R6)
  const rpmFull = free === "power" ? fullRpm(cur.b.V) : null;
  if (ok && free === "power") {
    const lim = P.v("engine.rpm_max");
    if (x[7] > rpmFull) { ok = false; why = `beyond the engine: ${x[7].toFixed(0)} RPM needed, full throttle gives ${rpmFull.toFixed(0)} here`; }
    else if (x[7] > lim) { ok = false; why = `above engine.rpm_max: ${x[7].toFixed(0)} RPM needed, the limit is ${lim}`; }
  }

  const vUp = -(b.R[2][0] * b.v[0] + b.R[2][1] * b.v[1] + b.R[2][2] * b.v[2]);
  const kcas = casFromTas(b.V, A) / KT;
  const out = {
    ok, why: ok ? null : why, iterations: it, residual: res, rpm_full: rpmFull,
    state: { pos_w: [X, Y, Z], q: b.q, v_b: b.v, w_b: b.w },
    ctl: b.ctl, eng: b.eng,
    kcas, kias: P.kiasFromKcas(kcas, flaps), ktas: b.V / KT, alt_ft: A.palt_ft, msl_ft: Y / FT,
    vs_fpm: vUp / FPM, gamma_deg: Math.asin(clamp(vUp / b.V, -1, 1)) / DEG,
    alpha_deg: x[0] / DEG, beta_deg: x[1] / DEG, pitch_deg: x[2] / DEG, roll_deg: phi / DEG, turn_dps: x[3] / DEG,
    nz: d.nz, CL: d.aero ? d.aero.CL : null, CD: d.aero ? d.aero.CD : null,
    stalled: d.aero ? { ...d.aero.stalled } : null, horn: d.aero ? d.aero.alpha_horn_rad > P.v("fdm.horn_alpha_deg") * DEG : null,
  };
  if (ok) {
    fdm.setState({ ...out.state, ctl: out.ctl, eng: out.eng });
  } else {
    fdm.restore(saved, { keepEvents: true });   // the events that were waiting to be drained stay (review R8)
  }
  return out;
}
