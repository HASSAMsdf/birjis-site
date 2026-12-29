// The end of a flight, pure core (docs/flight-decisions.md ق264): when an aircraft that was in the air has touched down and has
// all but stopped for a few seconds, what kind of landing it was. Free flight's end card reads it (site/v2/flight/endcard.js);
// a mission's end is its own scorer's (sim/score.js), a crash has its own screen.
// Pure: no DOM, no JSON import, no clock (the flight model's time comes in).
//
// createLandingWatch({ P, world, t, onGround }) -> { update(f), state(), reset({ t, onGround }), serialize(), restore(o) }
//   P, world   sim/params.js and data/world.json (the runways' aiming point)
//   update({ t, onGround, gs_kt, events })   once a frame with the flight model's events of the frame (sim/gear.js, sim/fdm.js:
//        liftoff, touchdown { sink_fps, rwy, airport, x_from_thr_m, cl_dev_m }, runway_excursion, tail_strike, crash)
//        -> the landing, once, in the frame that ends the wait; null otherwise
//   landing = { safe, why: [reasons], airport, rwy, sink_fps, sink: "soft"|"firm"|"hard", limit_fps, cl_ft, center_ft, center: bool|null,
//        past_ft, zone: "in"|"short"|"long"|null, zone_ft: [lo, hi], air_s, touches }
//        why: "off_runway" (touched down beside a runway), "hard" (sink above limit.sink_fps), "excursion" (left the paved ground
//        after it), "tail_strike". safe = none of them. The centre line and the touchdown zone are said, never held against safe.
// A stretch in the air shorter than game.log_min_air_s belongs to the landing before it (a bounce): its touches are one landing,
// the hardest counts, the place is the first one's (as sim/score.js reads it). In the air for less than that in all, and nothing
// unsafe: no landing (null). A crash ends the watch until the next liftoff.

export const FT_PER_M = 3.280839895;
const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const r1 = (v) => Math.round(v * 10) / 10;

export function createLandingWatch({ P, world = null, t = 0, onGround = true } = {}) {
  if (!P || typeof P.v !== "function") throw new Error("createLandingWatch: P (sim/params.js) is required");
  const STOP_KT = P.v("game.landing.stop_kt"), STOP_S = P.v("game.landing.stop_s"), CENTER_FT = P.v("game.landing.center_ft");
  const MIN_AIR = P.v("game.log_min_air_s"), LIM = P.v("limit.sink_fps"), SOFT = P.v("score.sink_smooth_frac") * LIM, ZONE = P.v("acs.touchdown_ft");
  const mk = world && world.standards && world.standards.markings && world.standards.markings.aiming_start_ft;
  const AIM = mk && isNum(mk.v) ? mk.v : null;
  const fresh = (at, ground) => ({ t: at, up: ground ? null : at, air_s: 0, td: null, slow: null });
  let S = fresh(isNum(t) ? t : 0, !!onGround);

  function touch(e, at) {
    const air = S.up === null ? 0 : Math.max(0, at - S.up);
    S.up = null; S.air_s = (S.td && air < MIN_AIR ? S.air_s : 0) + air; S.slow = null;
    if (!S.td || air >= MIN_AIR) S.td = { t: at, sink_fps: 0, airport: e.airport || null, rwy: e.rwy || null, x_m: isNum(e.x_from_thr_m) ? e.x_from_thr_m : null, cl_m: isNum(e.cl_dev_m) ? e.cl_dev_m : null, touches: 0, off: !e.rwy, exc: false, exc_kt: null, tail: false, tail_deg: null };
    S.td.touches++; S.td.sink_fps = Math.max(S.td.sink_fps, isNum(e.sink_fps) ? e.sink_fps : 0);
  }
  function update({ t: now, onGround: ground, gs_kt, events } = {}) {
    for (const e of Array.isArray(events) ? events : []) {
      if (!e) continue;
      const at = isNum(e.t) ? e.t : S.t;
      if (e.kind === "liftoff") { S.up = at; S.slow = null; }
      else if (e.kind === "touchdown") touch(e, at);
      else if (e.kind === "runway_excursion" && S.td) { if (!S.td.exc) S.td.exc_kt = isNum(e.gs_kt) ? e.gs_kt : null; S.td.exc = true; }
      else if (e.kind === "tail_strike" && S.td) { S.td.tail = true; if (isNum(e.pitch_deg)) S.td.tail_deg = Math.max(S.td.tail_deg ?? -90, e.pitch_deg); }
      else if (e.kind === "crash") { S.td = null; S.up = null; S.slow = null; }
    }
    if (isNum(now)) S.t = now;
    if (!S.td || S.up !== null) return null;
    if (ground === false || !(isNum(gs_kt) && Math.abs(gs_kt) <= STOP_KT)) { S.slow = null; return null; }
    if (S.slow === null) { S.slow = S.t; return null; }
    if (S.t - S.slow < STOP_S) return null;
    const L = judge(S.td, S.air_s), hop = S.air_s < MIN_AIR && L.safe;
    S = fresh(S.t, true);
    return hop ? null : L;   // a hop of a second off the runway (a takeoff given up) is no flight, as in the logbook; one that ended badly is said
  }
  function judge(d, air_s) {
    const why = [];
    if (d.off) why.push("off_runway");
    if (d.sink_fps > LIM) why.push("hard");
    if (d.exc && !d.off) why.push("excursion");
    if (d.tail) why.push("tail_strike");
    const cl_ft = d.off || d.cl_m === null ? null : Math.abs(d.cl_m) * FT_PER_M;
    const past = d.off || d.x_m === null || AIM === null ? null : d.x_m * FT_PER_M - AIM;
    return {
      safe: !why.length, why, airport: d.airport, rwy: d.rwy,
      sink_fps: r1(d.sink_fps), sink: d.sink_fps > LIM ? "hard" : d.sink_fps > SOFT ? "firm" : "soft", limit_fps: LIM,
      cl_ft: cl_ft === null ? null : r1(cl_ft), cl_side: cl_ft === null ? null : d.cl_m > 0 ? "right" : d.cl_m < 0 ? "left" : null, center_ft: CENTER_FT, center: cl_ft === null ? null : cl_ft <= CENTER_FT,
      past_ft: past === null ? null : Math.round(past), zone: past === null ? null : past < ZONE[0] ? "short" : past > ZONE[1] ? "long" : "in", zone_ft: ZONE.slice(),
      air_s: r1(air_s), touches: d.touches,
      exc_kt: d.exc && !d.off && d.exc_kt !== null ? r1(d.exc_kt) : null, tail_deg: d.tail && d.tail_deg !== null ? r1(d.tail_deg) : null,
    };
  }
  return {
    update, reset({ t: at = 0, onGround: g = true } = {}) { S = fresh(isNum(at) ? at : 0, !!g); },
    state: () => ({ airborne: S.up !== null, landed: !!S.td, waiting: S.slow !== null }),
    serialize: () => JSON.parse(JSON.stringify(S)), restore(o) { if (o && typeof o === "object") S = { ...fresh(0, true), ...JSON.parse(JSON.stringify(o)) }; },
  };
}
