// Piston engine and fixed-pitch propeller for the Cessna 172S trainer (Node + browser).
// Our own simple model, written for this game; calibrated so that the published numbers in
// data/c172s-training-values.json come out (static RPM, idle, magneto check, cruise table power
// and fuel flow). Every model constant is an `eng.*` row there with source "قيمة لعبة".
// No three.js, no DOM, no JSON imports, no Math.random, no Date.now.
//
// Model in one paragraph
// - Throttle -> open area A(th) = Amin + (1 - Amin)(1 - cos(th * pi / 2)) (a butterfly valve).
// - Manifold fraction m (manifold / ambient pressure) from the flow balance through that area:
//   A^2 (1 - m) = c * m^2 * r^2, r = rpm / engine.rpm_max, c = eng.intake_restriction.
// - Indicated power  = K * m * sigma * r * mixEff(richness) * magEff   (sigma = rho / RHO0, ISA sea level)
//   Losses           = friction (f1 r + f2 r^2) + pumping pump * (1 - m) * r      [hp]
//   Brake power      = indicated - losses. K is derived so that brake = engine.power at
//   engine.rpm_max, full throttle, sea level, best-power mixture.
//   Working in torque (power / omega) keeps every term finite at zero RPM.
// - Mixture lever l (0 = idle cutoff, 1 = full rich) -> richness rch (1 = peak EGT):
//   rch = eng.mix_full_rich_rch * (l - cut) / (1 - cut) / sigma^eng.mix_alt_exp, so the same lever
//   gets richer with altitude ("altitude needs leaning"). Power peaks at eng.rch_best_power
//   (rich of the EGT peak); outside [eng.rch_lean_limit, eng.rch_rich_limit] the engine quits.
// - Propeller (fixed pitch, diameter prop.diameter): our own quadratic coefficients in the advance
//   ratio J = V / (n D):  Cp(J) = cp0 + cp1 J + cp2 J^2, Ct(J) = ct0 + ct1 J + ct2 J^2.
//   Absorbed power P = rho n^3 D^5 Cp(J) = rho (cp0 n^3 D^5 + cp1 n^2 V D^4 + cp2 n V^2 D^3),
//   thrust T = rho n^2 D^4 Ct(J) = rho (ct0 n^2 D^4 + ct1 n V D^3 + ct2 V^2 D^2).
//   Written as polynomials in n and V they stay finite when the propeller stops (n = 0).
//   Efficiency eta = T V / P = J Ct / Cp, so propThrust is consistent with the absorbed power:
//   T = eta * P / V in flight and T = rho n^2 D^4 ct0 standing still. Negative P = windmilling.
//   eng.prop_ct may carry a fourth coefficient b3 (Ct = b0 + b1 J + b2 J^2 + b3 J^3; its term is rho b3 V^3 D / n, used only
//   below the zero thrust, where n > 0): a fixed-pitch propeller's thrust curve is flat at low J where its blades stall
//   (F10, ق100).
//   Past the working curve's zero thrust (J > Jz: a windmilling, idling or stopped propeller) Ct follows its own quadratic
//   Ct = cs J^2 + bh J + ah with the same value (0) and slope at Jz, whose J^2 coefficient cs = eng.prop_ct_stop is the
//   stopped propeller's drag (T = rho cs V^2 D^2 at n = 0): the working quadratic's J^2 term no longer sets the drag of a
//   propeller that does not drive the aircraft (F10, ق99). Written in n and V it stays finite at n = 0 as well.
// - RPM: I dw/dt = Q_indicated - Q_losses - Q_prop + Q_starter (I = eng.inertia_kgm2), never < 0.
// - Start: "W" = fuel wetting the cylinders, in prime-seconds (1 = one second of priming at full
//   rich). The aux pump adds W with the engine stopped (rate = mixture lever), cranking adds a
//   little (eng.crank_prime_rate), cranking air with the throttle open removes it
//   (eng.flood_purge_rate * A), it evaporates slowly, and a running engine burns it.
//   A cold engine fires only with eng.prime_min_s <= W <= eng.prime_flood_s; a warm engine needs
//   no prime. W above the flood limit = flooded: it will not fire until cranking with the mixture
//   at idle cutoff and the throttle open (start.flooded_throttle) brings W back down.

import { RHO0 } from "./atmosphere.js";   // ISA sea-level density, kg/m^3: the physical constant once (ق98)

const HP_W = 745.7;          // watts per horsepower (unit conversion)
const TWO_PI = 2 * Math.PI;

const clamp = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);
const cToF = (c) => c * 9 / 5 + 32;

export const MAGS_FIRING = new Set(["L", "R", "BOTH", "START"]);

// method constants of the zero-thrust search (F10, ق100)
const J_SCAN = 0.01, J_MAX = 5;

export function createEngine(P) {
  const g = (id) => P.v(id);
  const D = g("prop.diameter");
  const ratedHp = g("engine.power");
  const rpmMax = g("engine.rpm_max");
  const wMax = (rpmMax * TWO_PI) / 60;
  const qPerHp = HP_W / wMax;               // N*m per "hp at rpm_max" (power/omega at r = 1)

  const [fric1, fric2] = g("eng.friction_hp");
  const pumpHp = g("eng.pump_loss_hp");
  const aMin = g("eng.throttle_idle_area");
  const restr = g("eng.intake_restriction");
  const [cp0, cp1, cp2] = g("eng.prop_cp");
  const [ct0, ct1, ct2, ct3 = 0] = g("eng.prop_ct");
  const cs = g("eng.prop_ct_stop");
  // the working curve's zero thrust (its first positive root: a scan in J_SCAN steps, then bisection) and its slope
  // there; the branch past it
  const ctW = (J) => ct0 + J * (ct1 + J * (ct2 + J * ct3));
  let Jz = NaN;
  for (let j = 0; ct0 > 0 && j < J_MAX; j += J_SCAN) if (ctW(j + J_SCAN) <= 0) {
    let lo = j, hi = j + J_SCAN;
    for (let i = 0; i < 60; i++) { const m = 0.5 * (lo + hi); if (ctW(m) > 0) lo = m; else hi = m; }
    Jz = 0.5 * (lo + hi); break;
  }
  if (!(ct0 > 0 && cs <= 0 && Jz > 0)) throw new Error("engine: eng.prop_ct needs ct0 > 0 and a zero below J 5, eng.prop_ct_stop <= 0");
  const bh = ct1 + 2 * ct2 * Jz + 3 * ct3 * Jz * Jz - 2 * cs * Jz;
  const ah = -cs * Jz * Jz - bh * Jz;
  const inertia = g("eng.inertia_kgm2");

  const fullRich = g("eng.mix_full_rich_rch");
  const altExp = g("eng.mix_alt_exp");
  const cutPos = g("eng.mix_cutoff_pos");
  const rBest = g("eng.rch_best_power");
  const [kRich, kLean] = g("eng.mix_power_k");
  const leanLim = g("eng.rch_lean_limit");
  const richLim = g("eng.rch_rich_limit");

  const [egtLo, egtHi] = g("eng.egt_peak_f");
  const [egtDropRich, egtDropLean] = g("eng.egt_drop_f");
  const ffK = g("eng.ff_k_gph");
  const ropF = g("eng.rec_lean_rop_f");
  const primeFf = g("eng.prime_ff_gph");

  const [magLossL, magLossR] = g("eng.mag_single_loss");
  const magRough = g("eng.mag_rough_loss");
  const magRoughBoth = g("eng.mag_rough_both_loss");
  const magJitter = g("eng.mag_rough_jitter");

  const primeMin = g("eng.prime_min_s");
  const primeFlood = g("eng.prime_flood_s");
  const primeEvap = g("eng.prime_evap_s");
  const primeBurn = g("eng.prime_burn_rate");
  const crankPrime = g("eng.crank_prime_rate");
  const floodPurge = g("eng.flood_purge_rate");
  const primeRch = g("eng.prime_rch");
  const fireMin = g("eng.fire_min_rpm");
  const stallRpm = g("eng.stall_rpm");
  const edpMin = g("eng.edp_min_rpm");
  const starterQ = g("eng.starter_torque_nm");
  const starterFree = g("eng.starter_free_rpm");

  const oilReg = g("eng.oil_p_reg_psi");
  const oilK = g("eng.oil_p_k_psi");
  const [oilViscK, oilViscRef] = g("eng.oil_visc");
  const oilPTau = g("eng.oil_p_tau_s");
  const oilRise = g("eng.oil_t_rise_f");
  const oilTTau = g("eng.oil_t_tau_s");
  const chtRise = g("eng.cht_rise_f");
  const chtExp = g("eng.cht_power_exp");
  const [chtKRich, chtKLean, chtFloor] = g("eng.cht_mix_k");
  const oilBase = g("eng.oil_t_base_frac");
  const chtTau = g("eng.cht_tau_s");
  const egtTau = g("eng.egt_tau_s");
  const coolTau = g("eng.cool_tau_s");
  const warmRise = g("eng.warm_rise_f");

  // ---- throttle and manifold ----
  function throttleArea(th) {
    const t = clamp(Number(th) || 0, 0, 1);
    return aMin + (1 - aMin) * (1 - Math.cos((t * Math.PI) / 2));
  }
  function mapFrac(th, rpm) {
    const A2 = throttleArea(th) ** 2;
    const r = Math.max(0, rpm) / rpmMax;
    const a = restr * r * r;
    if (a < 1e-12) return 1;
    return (-A2 + Math.sqrt(A2 * A2 + 4 * a * A2)) / (2 * a);
  }
  const mWot = mapFrac(1, rpmMax);
  function lossHp(r, m) {
    return fric1 * r + fric2 * r * r + pumpHp * (1 - m) * r;
  }
  // Indicated hp per unit (m * sigma * r) so that brake = rated at rpm_max, WOT, sea level.
  const K = (ratedHp + lossHp(1, mWot)) / mWot;

  // ---- mixture ----
  function leverFrac(l) {
    const x = Number(l) || 0;
    if (x <= cutPos) return 0;
    return clamp((x - cutPos) / (1 - cutPos), 0, 1);
  }
  function richness(l, rho) {
    const f = leverFrac(l);
    if (f <= 0) return 0;
    const sigma = Math.max(0.05, (rho || RHO0) / RHO0);
    return (fullRich * f) / Math.pow(sigma, altExp);
  }
  function mixEff(rch) {
    if (!(rch >= leanLim) || rch > richLim) return 0;
    const d = rch - rBest;
    return Math.max(0, d >= 0 ? 1 - kRich * d * d : 1 - kLean * d * d);
  }
  function egtDrop(rch) {
    return rch >= 1 ? egtDropRich * (rch - 1) : egtDropLean * (1 - rch);
  }
  function chtMix(rch) {
    return clamp(1 - chtKRich * Math.max(0, rch - rBest) - chtKLean * Math.max(0, 1 - rch), chtFloor, 1);
  }
  function magEff(mags, roughL, roughR) {
    if (mags === "BOTH" || mags === "START") return 1 - (roughL || roughR ? magRoughBoth : 0);
    if (mags === "L") return 1 - (roughL ? magRough : magLossL);
    if (mags === "R") return 1 - (roughR ? magRough : magLossR);
    return 0;
  }
  function roughInUse(mags, roughL, roughR) {
    if (mags === "L") return !!roughL;
    if (mags === "R") return !!roughR;
    if (mags === "BOTH" || mags === "START") return !!(roughL || roughR);
    return false;
  }

  // ---- propeller ----
  function propPower(rpm, tas_ms, rho) {
    const n = Math.max(0, rpm) / 60;
    const V = Math.max(0, tas_ms || 0);
    return rho * (cp0 * n ** 3 * D ** 5 + cp1 * n * n * V * D ** 4 + cp2 * n * V * V * D ** 3);
  }
  function propTorque(rpm, tas_ms, rho) {
    const n = Math.max(0, rpm) / 60;
    const V = Math.max(0, tas_ms || 0);
    return (rho / TWO_PI) * (cp0 * n * n * D ** 5 + cp1 * n * V * D ** 4 + cp2 * V * V * D ** 3);
  }
  /** Propeller thrust in newtons (negative = drag of a windmilling or stopped propeller). */
  function propThrust(rpm, tas_ms, rho) {
    const n = Math.max(0, rpm) / 60;
    const V = Math.max(0, tas_ms || 0);
    if (n === 0 || V > Jz * n * D) return rho * (ah * n * n * D ** 4 + bh * n * V * D ** 3 + cs * V * V * D * D);
    return rho * (ct0 * n * n * D ** 4 + ct1 * n * V * D ** 3 + ct2 * V * V * D * D + (ct3 * V * V * V * D) / n);
  }
  function advanceRatio(rpm, tas_ms) {
    const n = Math.max(0, rpm) / 60;
    return n > 0 ? Math.max(0, tas_ms || 0) / (n * D) : Infinity;
  }
  function cp(J) { return cp0 + cp1 * J + cp2 * J * J; }
  function ct(J) { return J > Jz ? ah + bh * J + cs * J * J : ctW(J); }
  /** eta = J Ct / Cp (0 standing still; meaningless once Cp <= 0). */
  function propEfficiency(J) {
    const c = cp(J);
    return c > 0 ? (J * ct(J)) / c : 0;
  }

  // ---- steady values at a given RPM (no dynamics) ----
  // Returns the engine's brake power at this RPM with these settings, the propeller's absorbed
  // power, the fuel flow and the steady EGT. Used by tests and by settle().
  function perf({ rpm, throttle, mixture, mags = "BOTH", rho = RHO0, tas_ms = 0, roughL = false, roughR = false }) {
    const r = Math.max(0, rpm) / rpmMax;
    const m = mapFrac(throttle, rpm);
    const sigma = rho / RHO0;
    const rch = richness(mixture, rho);
    const me = mixEff(rch);
    const mg = magEff(mags, roughL, roughR);
    const ind = K * m * sigma * r * me * mg;
    const brake = ind - lossHp(r, m);
    const pi = m * sigma * r * me * mg;            // indicated power / K
    const ff = rch > 0 && me > 0 ? ffK * m * sigma * r * rch : 0;
    const egt = me > 0 ? egtLo + (egtHi - egtLo) * pi - egtDrop(rch) : null;
    return {
      rpm, r, mapFrac: m, rch, mixEff: me, magEff: mg, pf: pi,
      ind_hp: ind, loss_hp: lossHp(r, m), power_hp: brake,
      prop_hp: propPower(rpm, tas_ms, rho) / HP_W, ff_gph: ff, egt_f: egt,
    };
  }

  /** RPM where brake power = propeller power (bisection), or 0 when the engine cannot run. */
  function steadyRpm(opts) {
    const net = (rpm) => {
      const p = perf({ ...opts, rpm });
      return p.power_hp - p.prop_hp;
    };
    let lo = 50;
    let hi = 4000;
    if (net(lo) <= 0) return 0;
    if (net(hi) > 0) return hi;
    for (let i = 0; i < 60; i++) {
      const mid = 0.5 * (lo + hi);
      if (net(mid) > 0) lo = mid; else hi = mid;
    }
    return 0.5 * (lo + hi);
  }

  // Throttle with which the engine delivers the propeller's power at this RPM and airspeed with
  // mixture lever l (brake power grows with throttle), or null when full throttle is not enough.
  function throttleAt(rpm, l, rho, tas_ms) {
    const need = propPower(rpm, tas_ms, rho) / HP_W;
    const at = (th) => perf({ rpm, throttle: th, mixture: l, rho, tas_ms }).power_hp;
    if (at(1) < need) return null;
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 50; i++) {
      const mid = 0.5 * (lo + hi);
      if (at(mid) < need) lo = mid; else hi = mid;
    }
    return 0.5 * (lo + hi);
  }

  /**
   * Recommended lean (eng.rec_lean_rop_f rich of peak EGT) that holds this RPM at this airspeed:
   * { throttle, mixture, egt_f, peak_egt_f, ff_gph }, or null when the RPM cannot be held.
   */
  function recommendedLean(rpm, rho = RHO0, tas_ms = 0) {
    const egtAt = (l) => {
      const th = throttleAt(rpm, l, rho, tas_ms);
      if (th == null) return null;
      const p = perf({ rpm, throttle: th, mixture: l, rho, tas_ms });
      return p.egt_f == null ? null : { th, l, egt: p.egt_f, ff: p.ff_gph };
    };
    let pk = null;
    for (let l = 0.2; l <= 1.0001; l += 0.005) {
      const a = egtAt(l);
      if (a && (!pk || a.egt > pk.egt)) pk = a;
    }
    if (!pk) return null;
    // Rich side of the peak: the lever where EGT is ropF below it. lo always holds the RPM; when
    // even full throttle cannot hold it richer than that, the richest lever that can is used.
    const target = pk.egt - ropF;
    let lo = pk.l;
    let hi = 1;
    for (let i = 0; i < 40; i++) {
      const mid = 0.5 * (lo + hi);
      const a = egtAt(mid);
      if (a && a.egt > target) lo = mid; else hi = mid;
    }
    const r = egtAt(lo) || pk;
    return { throttle: r.th, mixture: r.l, egt_f: r.egt, peak_egt_f: pk.egt, ff_gph: r.ff };
  }

  // ---- state ----
  function createState({ oat_f = 59, warm = false, hobbs_h = 0 } = {}) {
    return {
      rpm: 0, running: false, cranking: false, W: 0,
      oilP: 0, oilT_f: oat_f, cht_f: oat_f, egt_f: oat_f,
      ff_gph: 0, mapFrac: 1, power_hp: 0, thrust_n: 0,
      hobbs_h, primed: false, flooded: false, starved: false,
      fuelPressure: false, floodedSaid: false, warm,
    };
  }

  function isWarm(st, oat_f) {
    return st.cht_f >= oat_f + warmRise;
  }

  /**
   * One step. inp = { throttle, mixture, mags, starter (0..1 voltage factor, 0 = not engaged),
   *   supply (fuel from a tank through the shutoff), auxPump (aux pump running), lineFuel (fuel
   *   left in the lines), edpFail, failEngine, roughL, roughR, tas_ms, rho, oat_c, rnd }.
   * Mutates st and returns an array of events ({ kind: "start" | "stop" | "flooded", ... }).
   */
  function step(st, inp, dt) {
    const ev = [];
    const rho = inp.rho > 0 ? inp.rho : RHO0;
    const sigma = rho / RHO0;
    const oat_f = cToF(Number.isFinite(inp.oat_c) ? inp.oat_c : 15);
    const tas = Math.max(0, inp.tas_ms || 0);
    const th = clamp(Number(inp.throttle) || 0, 0, 1);
    const lFrac = leverFrac(inp.mixture);
    const ign = MAGS_FIRING.has(inp.mags) && !inp.failEngine;
    const starterOn = inp.starter > 0;

    // Fuel pressure at the injector servo: engine-driven pump (turning) or the aux pump.
    const edp = !inp.edpFail && st.rpm >= edpMin;
    const pressure = !!inp.supply && (edp || !!inp.auxPump);
    const fuelAvail = pressure || !!inp.lineFuel;
    st.fuelPressure = pressure;

    const rchLever = fuelAvail ? richness(inp.mixture, rho) : 0;
    const leverOk = rchLever > 0 && mixEff(rchLever) > 0;
    const cranking = starterOn && !st.running;
    const turning = st.rpm > 1;

    // --- prime / flood bookkeeping (W in prime-seconds) ---
    let primeFlow = 0;
    if (!st.running) {
      if (inp.supply && inp.auxPump) primeFlow += lFrac;
      if (cranking && inp.supply && edp) primeFlow += lFrac * crankPrime;
    }
    st.W += primeFlow * dt;
    if (!st.running) st.W -= (st.W / primeEvap) * dt;
    if (cranking && turning) st.W -= floodPurge * throttleArea(th) * dt;
    if (st.running) st.W -= primeBurn * dt;
    if (st.W < 0) st.W = 0;

    const warm = isWarm(st, oat_f);
    const need = warm ? 0 : primeMin;
    st.flooded = st.W > primeFlood;
    st.primed = st.W >= primeMin;

    // --- catch / stop ---
    if (!st.running) {
      // A warm engine with fuel at the mixture lever fires again as soon as it turns (a windmilling
      // restart included). While cranking it also fires on the fuel left in its hot intake (no
      // prime): it gets primeMin of W, so it keeps running about that many seconds until the
      // mixture is pushed in. A cold engine needs its prime (W).
      const fuelForCatch = warm
        ? (leverOk && fuelAvail) || (cranking && fuelAvail) || st.W > 0
        : st.W > 0 && st.W >= need;
      if (ign && st.rpm >= fireMin && !st.flooded && fuelForCatch) {
        st.running = true;
        if (warm && !leverOk && st.W < primeMin) st.W = primeMin;
        ev.push({ kind: "start", warm });
      } else if (cranking && st.flooded && !st.floodedSaid) {
        st.floodedSaid = true;
        ev.push({ kind: "flooded" });
      }
    }
    if (!cranking) st.floodedSaid = false;

    let rchEff = 0;
    if (st.running) {
      rchEff = leverOk ? rchLever : st.W > 0 ? primeRch : 0;
      let reason = null;
      if (inp.failEngine) reason = "failure";
      else if (!MAGS_FIRING.has(inp.mags)) reason = "mags";
      else if (rchEff <= 0) reason = leverFrac(inp.mixture) <= 0 ? "mixture" : fuelAvail ? (rchLever > richLim ? "rich" : "lean") : "starved";
      else if (st.rpm < stallRpm && !starterOn) reason = "stall";
      if (reason) {
        st.running = false;
        rchEff = 0;
        ev.push({ kind: "stop", reason });
      }
    }

    // --- torque balance ---
    const m = mapFrac(th, st.rpm);
    const r = st.rpm / rpmMax;
    let mg = magEff(inp.mags, inp.roughL, inp.roughR);
    if (dt > 0 && st.running && roughInUse(inp.mags, inp.roughL, inp.roughR) && inp.rnd) mg -= magJitter * inp.rnd();
    const me = st.running ? mixEff(rchEff) : 0;
    const qInd = st.running ? K * m * sigma * me * mg * qPerHp : 0;
    const qLoss = (fric1 + fric2 * r + pumpHp * (1 - m)) * qPerHp;
    const qProp = propTorque(st.rpm, tas, rho);
    const qStart = starterOn ? starterQ * inp.starter * Math.max(0, 1 - st.rpm / starterFree) : 0;
    const drive = qInd + qStart - qProp;
    let w = (st.rpm * TWO_PI) / 60;
    if (w < 1e-6 && drive <= qLoss) {
      w = 0; // static friction holds it
    } else {
      w += ((drive - qLoss) / inertia) * dt;
      if (w < 0) w = 0;
    }
    st.rpm = (w * 60) / TWO_PI;
    st.cranking = cranking;
    st.mapFrac = st.rpm > 1 ? m : 1;

    // --- outputs: power, fuel flow, thrust ---
    const indHp = st.running ? K * m * sigma * r * me * mg : 0;
    st.power_hp = st.running ? Math.max(0, indHp - lossHp(r, m)) : 0;
    if (st.running && leverOk) st.ff_gph = ffK * m * sigma * r * rchLever;
    else if (!st.running && primeFlow > 0) st.ff_gph = primeFf * primeFlow;
    else st.ff_gph = 0;
    st.thrust_n = propThrust(st.rpm, tas, rho);
    st.starved = (st.running || st.rpm > fireMin) && lFrac > 0 && !fuelAvail;

    // --- oil, CHT, EGT ---
    const pi = st.running ? m * sigma * r * me * mg : 0;  // indicated power / K
    const visc = 1 + oilViscK * Math.max(0, (oilViscRef - st.oilT_f) / 100);
    const pTarget = turning ? Math.min(oilReg, oilK * r * visc) : 0;
    st.oilP += (pTarget - st.oilP) * (1 - Math.exp(-dt / oilPTau));
    if (st.running) {
      const oilT = oat_f + oilRise * (oilBase + (1 - oilBase) * pi);
      st.oilT_f += (oilT - st.oilT_f) * (1 - Math.exp(-dt / oilTTau));
      const cht = oat_f + chtRise * Math.pow(pi, chtExp) * chtMix(rchEff);
      st.cht_f += (cht - st.cht_f) * (1 - Math.exp(-dt / chtTau));
      const egt = egtLo + (egtHi - egtLo) * pi - egtDrop(rchEff);
      st.egt_f += (egt - st.egt_f) * (1 - Math.exp(-dt / egtTau));
    } else {
      const k = 1 - Math.exp(-dt / coolTau);
      st.oilT_f += (oat_f - st.oilT_f) * k;
      st.cht_f += (oat_f - st.cht_f) * k;
      st.egt_f += (oat_f - st.egt_f) * (1 - Math.exp(-dt / chtTau));
    }
    if (st.running) st.hobbs_h += dt / 3600;
    return ev;
  }

  /** Puts a running engine at its steady state for these settings (used for "running"/"air" starts). */
  function settle(st, { throttle, mixture, mags = "BOTH", rho = RHO0, tas_ms = 0, oat_c = 15 }) {
    const rpm = steadyRpm({ throttle, mixture, mags, rho, tas_ms });
    const p = perf({ rpm, throttle, mixture, mags, rho, tas_ms });
    const oat_f = cToF(oat_c);
    const pi = p.pf;
    st.rpm = rpm;
    st.running = rpm > 0;
    st.W = 0;
    st.mapFrac = p.mapFrac;
    st.power_hp = Math.max(0, p.power_hp);
    st.ff_gph = p.ff_gph;
    st.oilT_f = oat_f + oilRise * (oilBase + (1 - oilBase) * pi);
    st.cht_f = oat_f + chtRise * Math.pow(pi, chtExp) * chtMix(p.rch);
    st.egt_f = p.egt_f == null ? oat_f : p.egt_f;
    const visc = 1 + oilViscK * Math.max(0, (oilViscRef - st.oilT_f) / 100);
    st.oilP = Math.min(oilReg, oilK * (rpm / rpmMax) * visc);
    st.thrust_n = propThrust(rpm, tas_ms, rho);
    st.fuelPressure = true;
    return st;
  }

  return {
    K, mWot, rpmMax, D, Jz,
    throttleArea, mapFrac, leverFrac, richness, mixEff, egtDrop, magEff,
    propPower, propTorque, propThrust, propEfficiency, advanceRatio, cp, ct,
    perf, steadyRpm, throttleAt, recommendedLean, createState, step, settle, isWarm,
  };
}
