// A scripted test pilot for the flight-model tests and the calibration (F10): pitch for speed, bank for heading, rudder for
// the ball in the air and for the centreline on the ground, and a flare law. It reads the fdm's own snapshot (sens, env,
// kin) and returns the three primary controls; the power and the flaps stay the caller's. Plain functions, no state but
// its integrators, so a run is as deterministic as the fdm (docs/flight-contract.md «Phase 4, F8», ق94).
//
// createPilot(opts) → pilot
//   opts = { kcas, hdg_deg, bank_max_deg = 25, ff: { elevator, aileron, rudder } (feed-forward: a trim's controls),
//            rwy: { thr: [x, z], hdg_deg } (the centreline to hold on the ground, and to fly to in the air),
//            flare_ft (the height where the flare law takes over pitch; 0 = never), tau_s (its sink time constant) }
// pilot.set(partial)          change any of those (a new speed, heading, runway)
// pilot.step(h, fdm) → { elevator, aileron, rudder }
//
// The gains are the method's, tuned by hand on this model (they are not aircraft numbers):
//   pitch: θ_cmd = θ_ref + KV·(V − V_cmd) + KI·∫(V − V_cmd)  (faster than wanted → nose up), elevator = ff + KTH·(θ_cmd − θ) − KQ·q
//   roll:  φ_cmd = clamp(KPSI·heading error, ±bank_max), aileron = ff + KPHI·(φ_cmd − φ) − KP·p
//   ball:  rudder = ff − KY·f_y − KYI·∫f_y (f_y the lateral specific force: the ball's push)
//   ground: rudder = ff + KG·heading error − KGC·centreline offset − KR·r, aileron into the wind is the caller's
//   flare: below flare_ft the pitch command follows the sink rate −agl/tau instead of the speed
//   centreline in the air: heading command = runway heading − clamp(KX·offset, ±30°)

const DEG = Math.PI / 180;
const KV = 0.6, KI = 0.15, KTH = 0.08, KQ = 1.0;          // deg/kt, deg/(kt·s), per deg, per rad/s
const KPSI = 1.5, KPHI = 0.04, KP = 0.3;                  // deg/deg, per deg, per rad/s
const KY = 0.15, KYI = 0.05;                              // per m/s², per (m/s²·s)
const KG = 0.06, KGC = 0.08, KR = 1.0;                    // per deg, per m, per rad/s
const KX = 0.6;                                           // deg of heading per m off the centreline (air)
const KFL = 0.02, KFLI = 0.004;                           // deg per fpm, deg per (fpm·s) in the flare
const TH_MIN = -15, TH_MAX = 20;                          // deg: the pitch commands it will ever ask for

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const wrap180 = (a) => ((((a + 180) % 360) + 360) % 360) - 180;

export function createPilot(opts = {}) {
  const o = { bank_max_deg: 25, ff: { elevator: 0, aileron: 0, rudder: 0 }, rwy: null, flare_ft: 0, tau_s: 3, ...opts };
  o.ff = { elevator: 0, aileron: 0, rudder: 0, ...(opts.ff || {}) };
  let thRef = null, iV = 0, iY = 0, iF = 0, flaring = false, thFlare = 0;

  // the runway's frame: the distance along it from the threshold and the offset (+ right of the centreline)
  function rwyPlace(x, z) {
    const r = o.rwy, h = r.hdg_deg * DEG, u = [Math.sin(h), -Math.cos(h)], rt = [Math.cos(h), Math.sin(h)];
    const dx = x - r.thr[0], dz = z - r.thr[1];
    return { along: dx * u[0] + dz * u[1], off: dx * rt[0] + dz * rt[1] };
  }

  function step(h, fdm) {
    const s = fdm.sens(), e = fdm.env();
    const [p, q, r] = s.w_b;
    if (thRef === null) thRef = s.pitch_deg;
    const out = { elevator: o.ff.elevator, aileron: o.ff.aileron, rudder: o.ff.rudder };
    let hdgCmd = o.hdg_deg ?? s.hdg_deg;
    let off = 0;
    if (o.rwy) {
      off = rwyPlace(e.x_m, e.z_m).off;
      hdgCmd = o.rwy.hdg_deg - (s.onGround ? 0 : clamp(KX * off, -30, 30));
    }
    const hdgErr = wrap180(hdgCmd - s.hdg_deg);

    if (s.onGround) {
      out.rudder = clamp(o.ff.rudder + KG * hdgErr - KGC * off - KR * r, -1, 1);
      out.aileron = clamp(o.ff.aileron - KP * p, -1, 1);
    } else {
      const phiCmd = clamp(KPSI * hdgErr, -o.bank_max_deg, o.bank_max_deg);
      out.aileron = clamp(o.ff.aileron + KPHI * (phiCmd - s.roll_deg) - KP * p, -1, 1);
      iY += h * s.f_b[1];
      out.rudder = clamp(o.ff.rudder - KY * s.f_b[1] - KYI * iY, -1, 1);
    }

    // pitch: the speed, or the sink rate in the flare
    let thCmd;
    if (o.flare_ft > 0 && !s.onGround && e.agl_ft < o.flare_ft) {
      if (!flaring) { flaring = true; thFlare = s.pitch_deg; iF = 0; }
      const vsCmd = (-e.agl_ft / o.tau_s) * 60;   // fpm
      const err = vsCmd - e.vs_fpm;               // sinking faster than wanted → positive → nose up
      iF += h * err;
      thCmd = thFlare + KFL * err + KFLI * iF;
    } else if (s.onGround && flaring) {
      thCmd = s.pitch_deg;                        // on the wheels after the flare: hold the attitude, let the nose down
    } else {
      const dv = s.kcas - o.kcas;
      if (!s.onGround) iV += h * dv;
      thCmd = thRef + KV * dv + KI * iV;
    }
    thCmd = clamp(thCmd, TH_MIN, TH_MAX);
    out.elevator = clamp(o.ff.elevator + KTH * (thCmd - s.pitch_deg) - KQ * q, -1, 1);
    return out;
  }

  function set(partial = {}) {
    if (partial.ff) o.ff = { ...o.ff, ...partial.ff };
    for (const k of Object.keys(partial)) if (k !== "ff") o[k] = partial[k];
    if ("kcas" in partial || "pitch_ref_deg" in partial) iV = 0;
    if ("pitch_ref_deg" in partial) thRef = partial.pitch_ref_deg;
  }

  // the whole pilot as plain JSON (its options and integrators), so a scripted flight can be saved and resumed bit for bit
  // (tests/sim/loop.test.mjs); restore(x) takes what serialize() gave
  function serialize() {
    return JSON.parse(JSON.stringify({ o, thRef, iV, iY, iF, flaring, thFlare }));
  }
  function restore(x) {
    const c = JSON.parse(JSON.stringify(x));
    for (const k of Object.keys(o)) delete o[k];
    Object.assign(o, c.o);
    ({ thRef, iV, iY, iF, flaring, thFlare } = c);
  }

  return { step, set, serialize, restore, get flaring() { return flaring; } };
}
