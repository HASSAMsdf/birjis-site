// The air mass the aircraft flies in: a mean wind with a boundary-layer profile, seeded turbulence and discrete gusts.
// Pure (Node + browser): no DOM, no three.js, no JSON import, no time, no global random numbers; the only randomness is one
// createRng(seed) of sim/rng.js, whose state is saved with the rest (docs/flight-contract.md, «sim/wind.js», ق74, ق85).
//
// createWind(P, { seed }) → wind      seed: an integer 1..2³²−1 gives its own sequence; others fold as sim/rng.js does
//                                     (0 → 1, 1.7 → 1, 2³² + 5 → 5); wind.seed is the seed in use (ق89)
//   wind.set({ dir_deg, kt, gust_kt = 0, turb = 0 })   the mean wind FROM dir_deg (true = magnetic here) at wind.ref_h_m above
//        the ground; gust_kt > 0: seeded 1−cos gusts of that size (kt above the mean, at the same height); turb 0 none, 1 light,
//        2 moderate, 3 severe. dir_deg and kt keep their value when missing; gust_kt and turb default to 0.
//   wind.gust({ kt, dur_s, dir_deg })    one 1−cos gust from the next step (missions); dir_deg defaults to the mean wind's
//   wind.step(h, { agl_m, tas_ms })      once per fdm step (after RK4): the turbulence filters and the gust timeline advance
//   wind.at({ agl_m, R_bn }) → { w_ned, rot_b }   the air's velocity in NED (m/s): the mean wind through the profile at agl_m,
//        plus the gusts (same profile) and the turbulence of the last step (held over the step, so every RK4 stage of one step
//        sees the same turbulence); rot_b is [0, 0, 0] (ق85: the panel model sees one air velocity at the CG)
//   wind.mean(agl_m) → { dir_deg, kt }  the mean wind at that height (env.wind_dir, env.wind_kt), no gusts, no turbulence
//   wind.get() → { dir_deg, kt, gust_kt, turb }   the settings
//   wind.serialize() / wind.restore(o)   settings, time, filter states, gust timeline, the rng state
//
// The model (every number a row of the training-values file, data/c172s-training-values; ق85):
// - Profile: speed(h) = kt·(min(h, wind.bl_top_ft)/wind.ref_h_m)^wind.profile_exp (the 1/7 power law), 0 at or below the
//   ground; constant above the top of the boundary layer.
// - Turbulence in the Dryden form of MIL-F-8785C §3.7 with first-order filters: each component is a first-order Gauss–Markov
//   process x ← a·x + σ·√(1 − a²)·n, a = exp(−V·h/L), n a standard normal (Box–Muller on the rng). This discrete form keeps
//   the variance σ² exactly whatever the step, and the correlation time L/V of the spatial scale L flown through at V.
//   Low altitude (below turb.low_top_ft above the ground, h not below turb.h_min_ft): σ_w = turb.sigma_w_k·W20 (W20 =
//   turb.w20_kt for the level), σ_u = σ_v = σ_w/(c0 + c1·h)^e_σ, L_w = h, L_u = L_v = h/(c0 + c1·h)^e_L (h in ft; c0, c1 =
//   turb.low_coef, e_L, e_σ = turb.low_exp). Medium/high altitude (from turb.high_base_ft): σ = turb.sigma_high_fps for
//   the level, L = turb.l_high_ft for all three. In between both are interpolated linearly in height. The low-altitude
//   components are in the frame of the mean wind (u along the direction it blows to, v to its right, w down); above,
//   the turbulence is isotropic, so the same frame serves. V = max(tas_ms, turb.v_min_ms) (a parked aircraft in calm air
//   still sees the turbulence change).
// - Gusts: g(τ) = kt·½·(1 − cos(2πτ/T)) for 0 ≤ τ ≤ T, horizontal, FROM their direction. With gust_kt > 0 the next gust
//   starts gust.gap_s after the last one started ([shortest, longest], uniform), lasts gust.rise_s ([shortest, longest]) and
//   comes from the mean direction ± gust.dir_spread_deg (uniform). Their sum is held over the step, like the turbulence.
// No wind (kt 0, turb 0, gust_kt 0) gives exactly [0, 0, 0].

import { createRng } from "./rng.js";
import { FT, KT, DEG } from "./atmosphere.js";

const VERSION = 1;
const TWO_PI = 2 * Math.PI;
const num = (x, d) => (x !== null && x !== "" && Number.isFinite(Number(x)) ? Number(x) : d);
const norm360 = (d) => ((d % 360) + 360) % 360;
const pos0 = (x) => x + 0;   // −0 → +0, so "no wind" is exactly [0, 0, 0]

export function createWind(P, opts = {}) {
  const refH = P.v("wind.ref_h_m");
  const pExp = P.v("wind.profile_exp");
  const blTop = P.v("wind.bl_top_ft") * FT;
  const w20 = P.v("turb.w20_kt");
  const sigHigh = P.v("turb.sigma_high_fps");
  const lHigh = P.v("turb.l_high_ft") * FT;
  const lowTop = P.v("turb.low_top_ft");
  const highBase = P.v("turb.high_base_ft");
  const [c0, c1] = P.v("turb.low_coef");
  const [eL, eS] = P.v("turb.low_exp");
  const kW = P.v("turb.sigma_w_k");
  const hMin = P.v("turb.h_min_ft");
  const vMin = P.v("turb.v_min_ms");
  const [durLo, durHi] = P.v("gust.rise_s");
  const [gapLo, gapHi] = P.v("gust.gap_s");
  const spread = P.v("gust.dir_spread_deg");

  const rng = createRng(num(opts.seed, 1));
  const S = {
    seed: rng.seed,        // the starting seed (kept for the record; the rng state below is what continues the sequence)
    set: { dir_deg: 0, kt: 0, gust_kt: 0, turb: 0 },
    t: 0,
    x: [0, 0, 0],          // turbulence u, v, w (m/s) in the mean-wind frame
    next_gust_t: null,     // when the next seeded gust starts (s), null without gusts
    gusts: [],             // [{ t0, dur, kt, dir_deg }]: running gusts, oldest first
    gv: [0, 0],            // the gusts' sum at the reference height, NED north/east (m/s), held over the step
  };

  // the profile factor: speed at agl / speed at the reference height
  function prof(agl_m) {
    const h = num(agl_m, 0);
    if (!(h > 0)) return 0;
    return Math.pow(Math.min(h, blTop) / refH, pExp);
  }
  // σ (m/s) and L (m) of u, v, w at a height above the ground (m) for a turbulence level 1..3
  function turbParams(agl_m, level) {
    const hft = Math.max(hMin, num(agl_m, 0) / FT);
    const i = level - 1;
    const low = (h) => {
      const den = c0 + c1 * h;
      const sw = kW * w20[i] * KT;
      const su = sw / Math.pow(den, eS);
      const lu = (h / Math.pow(den, eL)) * FT;
      return { s: [su, su, sw], l: [lu, lu, h * FT] };
    };
    const sh = sigHigh[i] * FT;
    const high = { s: [sh, sh, sh], l: [lHigh, lHigh, lHigh] };
    if (hft <= lowTop) return low(hft);
    if (hft >= highBase) return high;
    const a = low(lowTop), f = (hft - lowTop) / (highBase - lowTop);
    const mix = (p, q) => p.map((v, k) => v + (q[k] - v) * f);
    return { s: mix(a.s, high.s), l: mix(a.l, high.l) };
  }
  function gauss() {
    const u1 = 1 - rng.next();     // (0, 1]: the logarithm stays finite
    const u2 = rng.next();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(TWO_PI * u2);
  }
  const between = (lo, hi) => lo + (hi - lo) * rng.next();

  function set(o = {}) {
    const s = S.set;
    s.dir_deg = norm360(num(o.dir_deg, s.dir_deg));
    s.kt = Math.max(0, num(o.kt, s.kt));
    s.gust_kt = Math.max(0, num(o.gust_kt, 0));
    s.turb = Math.min(3, Math.max(0, Math.round(num(o.turb, 0))));
    if (s.turb === 0) S.x = [0, 0, 0];
    if (s.gust_kt === 0) { S.next_gust_t = null; S.gusts = []; S.gv = [0, 0]; }
    return get();
  }
  const get = () => ({ ...S.set });

  function gust(o = {}) {
    const kt = Math.max(0, num(o.kt, 0)), dur = num(o.dur_s, 0);
    if (!(kt > 0) || !(dur > 0)) return;
    S.gusts.push({ t0: S.t, dur, kt, dir_deg: norm360(num(o.dir_deg, S.set.dir_deg)) });
  }

  function step(h, sens = {}) {
    const dt = num(h, 0);
    if (!(dt > 0)) return;
    S.t += dt;
    const lvl = S.set.turb;
    if (lvl > 0) {
      const { s, l } = turbParams(sens.agl_m, lvl);
      const V = Math.max(Math.abs(num(sens.tas_ms, 0)), vMin);
      const x = S.x.slice();
      for (let k = 0; k < 3; k++) {
        const a = Math.exp((-V * dt) / l[k]);
        x[k] = a * x[k] + s[k] * Math.sqrt(1 - a * a) * gauss();
      }
      S.x = x;
    }
    if (S.set.gust_kt > 0) {
      if (S.next_gust_t === null) S.next_gust_t = S.t + between(gapLo, gapHi);
      while (S.t >= S.next_gust_t) {
        const dur = between(durLo, durHi);
        const dir = norm360(S.set.dir_deg + (2 * rng.next() - 1) * spread);
        S.gusts.push({ t0: S.next_gust_t, dur, kt: S.set.gust_kt, dir_deg: dir });
        S.next_gust_t += between(gapLo, gapHi);
      }
    }
    let gn = 0, ge = 0;
    const keep = [];
    for (const g of S.gusts) {
      const tau = S.t - g.t0;
      if (tau > g.dur) continue;
      keep.push(g);
      if (tau <= 0) continue;
      const v = g.kt * KT * 0.5 * (1 - Math.cos((TWO_PI * tau) / g.dur));
      const to = (g.dir_deg + 180) * DEG;
      gn += v * Math.cos(to);
      ge += v * Math.sin(to);
    }
    S.gusts = keep;
    S.gv = [gn, ge];
  }

  function at(o = {}) {
    const f = prof(o.agl_m);
    const to = (S.set.dir_deg + 180) * DEG, c = Math.cos(to), s = Math.sin(to);
    const m = S.set.kt * KT * f;
    let n = m * c + S.gv[0] * f, e = m * s + S.gv[1] * f, d = 0;
    if (S.set.turb > 0) {
      const [u, v, w] = S.x;
      n += u * c - v * s;
      e += u * s + v * c;
      d += w;
    }
    return { w_ned: [pos0(n), pos0(e), pos0(d)], rot_b: [0, 0, 0] };
  }

  const mean = (agl_m) => ({ dir_deg: S.set.dir_deg, kt: S.set.kt * prof(agl_m) });

  function serialize() {
    return {
      v: VERSION, seed: S.seed, rng: rng.state(), set: { ...S.set }, t: S.t, x: S.x.slice(),
      next_gust_t: S.next_gust_t, gusts: S.gusts.map((g) => ({ ...g })), gv: S.gv.slice(),
    };
  }
  function restore(o) {
    if (!o || o.v !== VERSION) throw new Error(`wind: cannot restore version ${o && o.v}`);
    rng.setState(o.rng);
    S.seed = num(o.seed, S.seed);
    S.set = { dir_deg: norm360(num(o.set.dir_deg, 0)), kt: num(o.set.kt, 0), gust_kt: num(o.set.gust_kt, 0), turb: num(o.set.turb, 0) };
    S.t = num(o.t, 0);
    S.x = [0, 1, 2].map((k) => num(o.x && o.x[k], 0));
    S.next_gust_t = o.next_gust_t === null || o.next_gust_t === undefined ? null : num(o.next_gust_t, null);
    S.gusts = (o.gusts || []).map((g) => ({ t0: num(g.t0, 0), dur: num(g.dur, 1), kt: num(g.kt, 0), dir_deg: num(g.dir_deg, 0) }));
    S.gv = [num(o.gv && o.gv[0], 0), num(o.gv && o.gv[1], 0)];
  }

  return { set, get, gust, step, at, mean, serialize, restore, turbParams, get seed() { return S.seed; } };
}
