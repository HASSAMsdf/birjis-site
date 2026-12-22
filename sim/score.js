// sim/score.js: the game's grading (Phase 6, docs/flight-contract.md «Phase 6 / lane A»). Pure: no DOM, no three.js, no
// JSON import, no clock, no randomness; the values come in as P (sim/params.js), the flight as samples and events.
//
// A mission picks criteria from CRITERIA by id (or "chk.*" for every checklist it closes). Each criterion is judged over
// the samples of the phases it belongs to, against the tolerance of an acs.* row of data/c172s-training-values.json (the
// ACS, FAA-S-ACS-6C) and the game's score.* rows (window, grace, weight). Only a verified acs.* row deducts: a criterion
// whose row is not verified gives a coach note and never costs a point (decision ق150). The same holds for every other
// row that decides it (criterionRows: the target, the limit, a window such as limit.sink_fps or score.brake_check_s):
// one of them unverified and the criterion is a coach note (result: verified false, unverified [rows]; review A-3).
//
//   band     a value against a target and the acs row's [low, high] (relative to it): Vy +10/-5 in the climb, pattern
//            altitude ±100. Judged from the phase's start once captured (first inside, or score.capture_s after the
//            start). A stretch outside longer than score.grace_s fails it ("Consistently exceeding tolerances or failure
//            to take prompt corrective action", ACS p. 69); a shorter one is a note. measured = the worst value.
//   max/min  a value against a limit (the engine's red lines, the acs row itself: 1500 ft AGL), the same grace
//   event    a limit event of the flight model (overspeed, flap overspeed, over-g, tail strike, runway excursion, stall,
//            crash); a stall in the landing's flare over the runway is spared (rule flare_stall, a note)
//   sink     the touchdowns' sink rate against limit.sink_fps (hard); above score.sink_smooth_frac of it a firm-landing note
//   touchdown  the first touchdown's distance past the mission's aim point (ctx.aim_ft) against acs.touchdown_ft
//   brake    the brake check: the toe brakes within score.brake_check_s of the aircraft first moving (acs.taxi_brake_check)
//   measure  a value the mission measures itself (the hold-short line, a roll-out heading, a checkpoint's distance, the
//            walk-around's defect and coverings, the run-up's magnetos): max (at most the limit), min (at least), or a band
//            around a target; limitValue in place of the acs row's value when the row is a procedural item (true)
//   chk      a checklist the runner (sim/checklist.js) closed: missed items × score.w_chk_item and items out of order ×
//            score.w_chk_order, at most score.w_chk_cap; manual items never deduct, nor do preset items (right since the
//            list opened, not confirmed by the pilot): both are notes, never counted as done
//
// createScorer({ P, criteria, ctx, listAcs }) -> scorer
//   ctx: the mission's targets (tpa_ft, aim_ft, pattern_kias, cruise_ft, hdg_deg, entry_ft, entry_kias, entry_hdg,
//        slow_kias, bank_deg) ; listAcs: data/checklists.json list_acs (list id -> acs.* row)
//   criteria: ids, or { id, phases, ... } to change a catalogue entry for this mission
//   phase(name | [names])  the mission's phase; the criteria of that phase are judged from here
//   sample(s)              s = sampleOf(env, sys, P): one moment of the flight (s.t is the flight's clock)
//   event(e)               an event of the flight model, of the systems, or of the checklist runner (list_closed)
//   measure(id, value)     a measure criterion's value
//   target(key, value)     a target of ctx, from here on (a new leg's heading)
//   miss(names)            scorer phases (or criterion ids) the flight passed over: their criteria never judged are marked
//                          leg_missed and cost their own weight (a circuit not flown, ق216)
//   live()                 the band and limit criteria now outside, with how long: the coach warns before a deduction
//   edges()                the band criteria of the phase at their last judged sample: { id, value, lo, hi, mid, frac,
//                          inside } (frac = |value − mid| / half the band: 1 at the edge), for the coach (sim/assist.js)
//   result({ aids })       { points, grade, aids, criteria: [{ id, acs_id, measured, limit, pass, deducted, rule_id,
//                          verified, unverified?, coach, out_s, n }] }; it does not change the state (it may be called
//                          mid-flight)
//   serialize() / restore(o)
// gradeOf(points, aids, P): S at score.grade_min[0] (100) with no aid, then A, B at grade_min[1], [2], C below.
// scoreIssues(P): the catalogue's rows exist, its acs rows' tolerances have the shape the kind needs (tests).
// criterionRows(d, ctx): the rows that decide a criterion (its verified flag is theirs together).
const isObj = (o) => !!o && typeof o === "object" && !Array.isArray(o);
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const wrap180 = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
const wrap360 = (a) => ((a % 360) + 360) % 360;
const r1 = (x) => (typeof x === "number" && Number.isFinite(x) ? Math.round(x * 10) / 10 : x);
const FT_PER_M = 1 / 0.3048;
function clone(o) {
  if (Array.isArray(o)) return o.map(clone);
  if (isObj(o)) { const r = {}; for (const k of Object.keys(o)) r[k] = clone(o[k]); return r; }
  return o;
}

// ---- the targets: functions of the sample, the mission's targets (ctx) and the values (P)
const lerpBy = (P, a, b, x, x0, x1) => P.v(a) + (P.v(b) - P.v(a)) * clamp((x - x0) / (x1 - x0), 0, 1);
const T = {
  vy: (s, c, P) => lerpBy(P, "spd.vy_sl", "spd.vy_10000", s.msl_ft, 0, 10000),
  vx: (s, c, P) => lerpBy(P, "spd.vx_sl", "spd.vx_10000", s.msl_ft, 0, 10000),
  // the IM's approach band with the flaps up and with full flaps, in between by the flaps' angle
  approach: (s, c, P) => {
    const up = P.v("spd.approach_flaps_up"), full = P.v("spd.approach_flaps_full"), f = clamp((s.flaps || 0) / P.v("flaps.max_deg"), 0, 1);
    return [up[0] + (full[0] - up[0]) * f, up[1] + (full[1] - up[1]) * f];
  },
  ctx: (k) => (s, c) => (Number.isFinite(c[k]) ? c[k] : null),
  val: (id) => (s, c, P) => P.v(id),
  patternKias: (s, c, P) => (Number.isFinite(c.pattern_kias) ? c.pattern_kias : P.v("game.pattern.downwind_kias")),
};
const V = {
  kias: (s) => s.kias, msl: (s) => s.msl_ft, agl: (s) => s.agl_ft, hdg: (s) => s.hdg, absRoll: (s) => Math.abs(s.roll),
  rpm: (s) => s.rpm, cht: (s) => s.cht, oilT: (s) => s.oilT, oilP: (s) => s.oilP, powerPct: (s) => s.power_pct,
};
const ALL = ["*"];
const VY = ["spd.vy_sl", "spd.vy_10000"];
const LANDING_PHASES = ["final", "final_short", "landing", "landing_short", "glide"];
const FLARE_STALL = (e, S, P) => LANDING_PHASES.some((p) => S.phase.includes(p)) && Number.isFinite(S.agl) && S.agl <= P.v("score.stall_flare_agl_ft");
const GROUND_LIMIT = (s, st, P) => !s.running || st.runT == null || s.t - st.runT < P.v("engine.oil_press_rise_s")[1];

// the catalogue: what each criterion judges, against which acs row, with which weight, in which phases by default
export const CRITERIA = {
  // takeoff and climb (PA.IV.A, PA.IV.E, PA.IV.N)
  takeoff_vy: { kind: "band", acs: "acs.takeoff_vy_kt", w: "score.w_band", phases: ["climb"], value: V.kias, target: T.vy, rows: VY, air: true, capture: true },
  short_climb_vx: { kind: "band", acs: "acs.short_climb_vx_kt", w: "score.w_band", phases: ["climb_vx"], value: V.kias, target: T.vx, rows: ["spd.vx_sl", "spd.vx_10000"], air: true, capture: true },
  goaround_vy: { kind: "band", acs: "acs.goaround_vy_kt", w: "score.w_band", phases: ["go_around"], value: V.kias, target: T.vy, rows: VY, air: true, capture: true },
  // the traffic pattern (PA.III.B): level on the downwind until abeam the touchdown point
  pattern_alt: { kind: "band", acs: "acs.pattern_alt_ft", w: "score.w_band", phases: ["downwind"], value: V.msl, target: T.ctx("tpa_ft"), air: true, capture: true },
  pattern_spd: { kind: "band", acs: "acs.pattern_spd_kt", w: "score.w_band", phases: ["downwind"], value: V.kias, target: T.patternKias, rows: (c) => (Number.isFinite(c.pattern_kias) ? [] : ["game.pattern.downwind_kias"]), air: true, capture: true },
  // the approach and the landing (PA.IV.B, PA.IV.F)
  approach_spd: { kind: "band", acs: "acs.approach_spd_kt", w: "score.w_band", phases: ["final"], value: V.kias, target: T.approach, rows: ["spd.approach_flaps_up", "spd.approach_flaps_full", "flaps.max_deg"], air: true, capture: true, floor: true },
  short_approach_spd: { kind: "band", acs: "acs.short_approach_spd_kt", w: "score.w_band", phases: ["final_short"], value: V.kias, target: T.val("spd.short_approach"), rows: ["spd.short_approach"], air: true, capture: true, floor: true },
  touchdown_zone: { kind: "touchdown", acs: "acs.touchdown_ft", w: "score.w_touchdown", phases: ["final", "final_short", "landing"] },
  short_touchdown_zone: { kind: "touchdown", acs: "acs.short_touchdown_ft", w: "score.w_touchdown", phases: ["final_short", "landing_short"] },
  touchdown_sink: { kind: "sink", acs: "acs.landing_control", w: "score.w_hard_landing", phases: ["final", "final_short", "landing", "landing_short", "glide"], rows: ["limit.sink_fps"] },
  tail_strike: { kind: "event", acs: "acs.landing_control", w: "score.w_tail_strike", phases: ALL, events: ["tail_strike"], measure: (e) => e.pitch_deg },
  excursion: { kind: "event", acs: "acs.landing_control", w: "score.w_excursion", phases: ["takeoff", "final", "final_short", "landing", "landing_short"], events: ["runway_excursion"], measure: (e) => e.gs_kt },
  // the emergency glide (PA.IX.B)
  best_glide: { kind: "band", acs: "acs.best_glide_kt", w: "score.w_band", phases: ["glide"], value: V.kias, target: T.val("spd.best_glide"), rows: ["spd.best_glide"], air: true, capture: true },
  // navigation (PA.VI.A-C)
  nav_alt: { kind: "band", acs: "acs.nav_alt_ft", w: "score.w_band", phases: ["cruise"], value: V.msl, target: T.ctx("cruise_ft"), air: true, capture: true },
  nav_hdg: { kind: "band", acs: "acs.nav_hdg_deg", w: "score.w_band", phases: ["cruise"], value: V.hdg, target: T.ctx("hdg_deg"), air: true, capture: true, angle: true },
  nav_route: { kind: "measure", acs: "acs.nav_route_nm", w: "score.w_band", phases: ALL, max: true },
  nav_eta: { kind: "measure", acs: "acs.nav_eta_min", w: "score.w_band", phases: ALL, max: true, abs: true },
  // steep turns (PA.V.A)
  steep_alt: { kind: "band", acs: "acs.steep_turn_alt_ft", w: "score.w_band", phases: ["steep_turn"], value: V.msl, target: T.ctx("entry_ft"), air: true },
  steep_spd: { kind: "band", acs: "acs.steep_turn_spd_kt", w: "score.w_band", phases: ["steep_turn"], value: V.kias, target: T.ctx("entry_kias"), air: true },
  steep_bank: { kind: "band", acs: "acs.steep_turn_bank_tol_deg", w: "score.w_band", phases: ["steep_turn"], value: V.absRoll, target: T.val("acs.steep_turn_bank_deg"), rows: ["acs.steep_turn_bank_deg"], air: true, capture: true },
  steep_rollout: { kind: "measure", acs: "acs.steep_turn_rollout_deg", w: "score.w_band", phases: ALL, target: T.ctx("entry_hdg"), angle: true },
  // slow flight and stalls (PA.VII.A-C)
  slow_alt: { kind: "band", acs: "acs.slow_flight_alt_ft", w: "score.w_band", phases: ["slow_flight"], value: V.msl, target: T.ctx("entry_ft"), air: true, capture: true },
  slow_hdg: { kind: "band", acs: "acs.slow_flight_hdg_deg", w: "score.w_band", phases: ["slow_flight"], value: V.hdg, target: T.ctx("hdg_deg"), air: true, capture: true, angle: true },
  slow_spd: { kind: "band", acs: "acs.slow_flight_spd_kt", w: "score.w_band", phases: ["slow_flight"], value: V.kias, target: T.ctx("slow_kias"), air: true, capture: true },
  slow_bank: { kind: "band", acs: "acs.slow_flight_bank_deg", w: "score.w_band", phases: ["slow_flight"], value: V.absRoll, target: (s, c) => (Number.isFinite(c.bank_deg) ? c.bank_deg : 0), air: true, capture: true },
  slow_stall_agl: { kind: "min", acs: "acs.slow_stall_min_agl_ft", w: "score.w_band", phases: ["slow_flight", "stall_entry"], value: V.agl, limit: "acs.slow_stall_min_agl_ft", air: true },
  stall_hdg: { kind: "band", acs: "acs.stall_hdg_deg", w: "score.w_band", phases: ["stall_entry"], value: V.hdg, target: T.ctx("hdg_deg"), air: true, angle: true },
  stall_bank: { kind: "band", acs: "acs.stall_bank_tol_deg", w: "score.w_band", phases: ["stall_entry"], value: V.absRoll, target: (s, c) => (Number.isFinite(c.bank_deg) ? c.bank_deg : 0), air: true },
  stall_bank_max: { kind: "max", acs: "acs.stall_bank_max_deg", w: "score.w_band", phases: ["stall_entry"], value: V.absRoll, limit: "acs.stall_bank_max_deg", air: true },
  power_on_stall: { kind: "min", acs: "acs.power_on_stall_min_pct", w: "score.w_band", phases: ["power_on_stall"], value: V.powerPct, limit: "acs.power_on_stall_min_pct", rows: ["engine.power"], air: true },
  // the aircraft's and the engine's limits, in every phase (ACS p. 69: an unsafe act)
  overspeed: { kind: "event", acs: "acs.unsat_safety", w: "score.w_overspeed", phases: ALL, events: ["overspeed"], measure: (e) => e.kias, limit: "spd.vne" },
  flap_overspeed: { kind: "event", acs: "acs.unsat_safety", w: "score.w_flap_overspeed", phases: ALL, events: ["flap_overspeed"], measure: (e) => e.kias, rows: ["spd.vfe_10", "spd.vfe_full", "flaps.positions"] },
  over_g: { kind: "event", acs: "acs.unsat_safety", w: "score.w_over_g", phases: ALL, events: ["over_g"], measure: (e) => e.nz, rows: ["load.pos_flaps_up", "load.neg_flaps_up", "load.pos_flaps_down"] },
  // an inadvertent stall; in the landing's flare over the runway (a landing phase, under score.stall_flare_agl_ft at the
  // last sample) it is the touchdown at the stall speed: a note, not a deduction (review A-5)
  stall: { kind: "event", acs: "acs.unsat_safety", w: "score.w_stall", phases: ALL, events: ["stall"], measure: () => 1, spare: FLARE_STALL, spareRule: "flare_stall" },
  crash: { kind: "event", acs: "acs.unsat_safety", w: "score.w_crash", phases: ALL, events: ["crash"], measure: (e) => e.cause, rule: "crash" },
  eng_rpm: { kind: "max", acs: "acs.unsat_safety", w: "score.w_eng_limit", phases: ALL, value: V.rpm, limit: "engine.rpm_max" },
  eng_cht: { kind: "max", acs: "acs.unsat_safety", w: "score.w_eng_limit", phases: ALL, value: V.cht, limit: ["cht.green", 1] },
  eng_oil_t: { kind: "max", acs: "acs.unsat_safety", w: "score.w_eng_limit", phases: ALL, value: V.oilT, limit: "oil.temp_max" },
  eng_oil_p_hi: { kind: "max", acs: "acs.unsat_safety", w: "score.w_eng_limit", phases: ALL, value: V.oilP, limit: "oil.press_max" },
  // the low red line of the oil pressure, once the engine has run engine.oil_press_rise_s[1] (the IM's time for it to rise)
  eng_oil_p_lo: { kind: "min", acs: "acs.unsat_safety", w: "score.w_eng_limit", phases: ALL, value: V.oilP, limit: ["oil.press_red_low", 1], skip: GROUND_LIMIT },
  // the ground (PA.II.D)
  brake_check: { kind: "brake", acs: "acs.taxi_brake_check", w: "score.w_brake_check", phases: ["before_taxi", "taxi"], rows: ["score.brake_check_s", "score.brake_min", "score.taxi_moving_kt"] },
  taxi_excursion: { kind: "event", acs: "acs.taxi_control", w: "score.w_excursion", phases: ["taxi", "taxi_in"], events: ["runway_excursion"], measure: (e) => e.gs_kt },
  hold_short: { kind: "measure", acs: "acs.taxi_hold_line", w: "score.w_hold_short", phases: ALL, max: true, limitValue: 0, rule: "past_hold_line" },
  // the walk-around (PA.II.A): the planted defect found and put right (1), no cover, tie-down or chock left on when the
  // pilot boards (0 left); the run-up (PA.II.F): both magnetos checked one at a time at the run-up RPM (2)
  preflight_defect: { kind: "measure", acs: "acs.preflight_inspect", w: "score.w_preflight", phases: ALL, min: true, limitValue: 1, rule: "defect_missed" },
  preflight_covers: { kind: "measure", acs: "acs.preflight_inspect", w: "score.w_preflight", phases: ALL, max: true, limitValue: 0, rule: "covers_left" },
  runup_check: { kind: "measure", acs: "acs.before_takeoff_checklist", w: "score.w_runup", phases: ALL, min: true, limitValue: 2, rule: "runup_missed", rows: ["engine.runup_rpm", "game.mission.runup_rpm_tol", "game.mission.mag_check_s"] },
};

// the sample the scorer reads: loop.env (the fdm's env with the instruments' airspeed) and the systems' state
export function sampleOf(env, sys, P) {
  const o = (sys && sys.out) || {}, sw = (sys && sys.sw) || {}, e = o.eng || {};
  const flaps = Number.isFinite(o.flaps_deg) ? o.flaps_deg : 0;
  const kias = Number.isFinite(env.ias_kt) ? env.ias_kt : P.kiasFromKcas(env.kcas, flaps);
  const ped = Array.isArray(sw["ctl.pedals"]) ? sw["ctl.pedals"] : [0, 0, 0];
  return {
    t: env.t, kias, msl_ft: env.msl_ft, agl_ft: env.agl_ft, alt_ft: env.alt_ft, vs_fpm: env.vs_fpm, gs_kt: env.gs_kt,
    hdg: env.hdg_deg, trk: env.trk_deg, roll: env.roll_deg, pitch: env.pitch_deg, onGround: !!env.onGround, x: env.x_m, z: env.z_m,
    flaps, rpm: e.rpm, cht: e.cht_f, oilT: e.oilT_f, oilP: e.oilP, running: !!e.running,
    power_pct: Number.isFinite(e.power_hp) ? (100 * e.power_hp) / P.v("engine.power") : undefined,
    brake: Math.max(Number(ped[1]) || 0, Number(ped[2]) || 0), park: sw["ctl.park"] === "SET",
  };
}

export function gradeOf(points, aids, P) {
  const [s, a, b] = P.v("score.grade_min");
  if (points >= s && !(aids > 0)) return "S";
  if (points >= a) return "A";
  if (points >= b) return "B";
  return "C";
}

const rowValue = (P, ref) => (Array.isArray(ref) ? P.v(ref[0])[ref[1]] : P.v(ref));

/** Every row of the values file that decides whether a criterion passes: its acs row, its limit row, and the rows of its
 *  target, limit or window (d.rows; a function of the mission's ctx when the mission may give the target itself). The
 *  rows that only soften the judgement (score.grace_s, score.capture_s, score.approach_floor_agl_ft, the oil pressure's
 *  rise time) are not among them: they can let a stretch pass, never fail one (review A-3). */
export function criterionRows(d, ctx = {}, acs = d.acs) {
  const out = [];
  const add = (r) => { if (typeof r === "string" && !out.includes(r)) out.push(r); };
  add(acs);
  if (d.limit) add(Array.isArray(d.limit) ? d.limit[0] : d.limit);
  for (const r of typeof d.rows === "function" ? d.rows(ctx || {}) : d.rows || []) add(r);
  return out;
}

export function createScorer({ P, criteria, ctx = {}, listAcs = {} } = {}) {
  if (!P || typeof P.v !== "function") throw new Error("score: needs the params");
  if (!Array.isArray(criteria) || !criteria.length) throw new Error("score: needs the criteria");
  const GRACE = P.v("score.grace_s"), CAPTURE = P.v("score.capture_s"), FLOOR = P.v("score.approach_floor_agl_ft");
  const MOVING = P.v("score.taxi_moving_kt"), BRAKE_S = P.v("score.brake_check_s"), BRAKE_MIN = P.v("score.brake_min");
  // the mission's criteria: the catalogue's, with the mission's changes; "chk.*" = every checklist closed
  const DEF = {};
  let chkAll = false;
  for (const c of criteria) {
    const o = typeof c === "string" ? { id: c } : c;
    if (o.id === "chk.*") { chkAll = true; continue; }
    if (o.id.startsWith("chk.")) { DEF[o.id] = { kind: "chk", list: o.id.slice(4), phases: ALL, ...o }; continue; }
    const base = CRITERIA[o.id];
    if (!base) throw new Error(`score: unknown criterion ${o.id}`);
    DEF[o.id] = { ...base, ...o };
  }
  const chkDef = (list) => ({ kind: "chk", list, phases: ALL });

  const newState = () => ({ n: 0, active: false, t0: null, captured: false, run: null, fails: 0, brief: 0, out_s: 0, worst: null, failWorst: null, hits: [], meas: [], tds: [], moveT: null, brakeT: null, chk: [], last: null });
  let S = { t: 0, phase: [], ctx: clone(ctx), runT: null, crit: {} };
  for (const id of Object.keys(DEF)) S.crit[id] = newState();

  const inPhase = (d) => d.phases.includes("*") || d.phases.some((p) => S.phase.includes(p));
  const acsOf = (id, d) => (d.kind === "chk" ? listAcs[d.list] : d.acs);
  // close an open stretch outside the band at time t
  function endRun(st, t) {
    if (!st.run) return;
    st.out_s += Math.max(0, t - st.run.t0);
    if (st.run.failed) { if (!st.failWorst || st.run.worst.score > st.failWorst.score) st.failWorst = st.run.worst; }
    else st.brief++;
    st.run = null;
  }
  function phase(names) {
    S.phase = (Array.isArray(names) ? names : [names]).filter((x) => typeof x === "string");
    for (const [id, d] of Object.entries(DEF)) {
      const st = S.crit[id], now = inPhase(d);
      if (now && !st.active) { st.active = true; st.t0 = S.t; st.captured = !d.capture; st.moveT = null; }
      else if (!now && st.active) { st.active = false; endRun(st, S.t); st.last = null; }
    }
  }
  // the band of a band criterion at this sample: [low, high] absolute (angles: relative to the target, see judge)
  function bandOf(d, s) {
    const tg = d.target(s, S.ctx, P);
    if (tg == null) return null;
    const [a, b] = Array.isArray(tg) ? tg : [tg, tg];
    if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
    const tol = P.v(d.acs);
    return { lo: a + tol[0], hi: b + tol[1], mid: (a + b) / 2, tol };
  }
  function judge(id, d, st, s) {
    if (d.air && s.onGround) { st.last = null; return endRun(st, s.t); }
    if (d.floor && !(s.agl_ft >= FLOOR)) { st.last = null; return endRun(st, s.t); }
    if (d.skip && d.skip(s, S, P)) { st.last = null; return endRun(st, s.t); }
    const v = d.value(s);
    if (!Number.isFinite(v)) return;
    let inside, dev, limit, mid, b = null;
    if (d.kind === "band") {
      b = bandOf(d, s);
      // no target (a turn between two courses): nothing to judge, and the next one is captured anew (ق216)
      if (!b) { st.last = null; if (d.capture) { st.captured = false; st.t0 = s.t; } return endRun(st, s.t); }
      if (d.angle) {
        const r = wrap180(v - b.mid);
        inside = r >= b.tol[0] && r <= b.tol[1];
        dev = r < b.tol[0] ? r - b.tol[0] : r > b.tol[1] ? r - b.tol[1] : 0;
        limit = [wrap360(b.lo), wrap360(b.hi)];
        mid = Math.abs(r);
      } else {
        inside = v >= b.lo && v <= b.hi;
        dev = v < b.lo ? v - b.lo : v > b.hi ? v - b.hi : 0;
        limit = [b.lo, b.hi];
        mid = Math.abs(v - b.mid);
      }
    } else {
      const L = rowValue(P, d.limit);
      inside = d.kind === "max" ? v <= L : v >= L;
      dev = inside ? 0 : v - L;
      limit = L;
      mid = d.kind === "max" ? v - L : L - v;
    }
    if (b) { st.last = { value: v, lo: limit[0], hi: limit[1], dev: d.angle ? wrap180(v - b.mid) : v - b.mid, half: (b.hi - b.lo) / 2, inside, t: s.t }; }
    if (!st.captured) { if (inside || s.t - st.t0 >= CAPTURE - 1e-9) st.captured = true; else return; }
    st.n++;
    const w = { value: v, limit, dev, score: dev !== 0 ? 1e9 + Math.abs(dev) : mid, t: s.t };
    if (!st.worst || w.score > st.worst.score) st.worst = w;
    if (!inside) {
      if (!st.run) st.run = { t0: s.t, failed: false, worst: w };
      else if (w.score > st.run.worst.score) st.run.worst = w;
      if (!st.run.failed && s.t - st.run.t0 > GRACE + 1e-9) { st.run.failed = true; st.fails++; }
    } else endRun(st, s.t);
  }
  function sample(s) {
    if (!s || !Number.isFinite(s.t)) return;
    S.t = s.t;
    S.agl = Number.isFinite(s.agl_ft) ? s.agl_ft : null;
    if (s.running && S.runT == null) S.runT = s.t;
    if (!s.running) S.runT = null;
    for (const [id, d] of Object.entries(DEF)) {
      const st = S.crit[id];
      if (!st.active) continue;
      if (d.kind === "band" || d.kind === "max" || d.kind === "min") judge(id, d, st, s);
      else if (d.kind === "brake") {
        // the first movement of the phase, then the toe brakes within the window
        if (st.moveT == null && s.gs_kt > MOVING && !s.park) st.moveT = s.t;
        if (st.moveT != null && st.brakeT == null && s.brake >= BRAKE_MIN) { st.brakeT = s.t; st.n++; st.meas.push(r1(s.t - st.moveT)); }
        if (st.moveT != null && st.brakeT == null && s.t - st.moveT > BRAKE_S && !st.hits.length) { st.n++; st.hits.push({ t: s.t, value: null }); }
      }
    }
  }
  function event(e) {
    if (!isObj(e) || typeof e.kind !== "string") return;
    if (Number.isFinite(e.t) && e.t > S.t) S.t = e.t;
    if (e.kind === "list_closed" && typeof e.list === "string") {
      const id = "chk." + e.list;
      if (!DEF[id] && chkAll) { DEF[id] = chkDef(e.list); S.crit[id] = newState(); }
      if (DEF[id]) { const st = S.crit[id]; st.n++; st.chk.push({ missed: (e.missed || []).slice(), out_of_order: (e.out_of_order || []).slice(), unchecked: (e.unchecked || []).slice(), unconfirmed: (e.unconfirmed || []).slice(), preset: (e.preset || []).slice() }); }
      return;
    }
    for (const [id, d] of Object.entries(DEF)) {
      const st = S.crit[id];
      if (!st.active) continue;
      if (d.kind === "event" && d.events.includes(e.kind)) {
        if (d.spare && d.spare(e, S, P)) st.spared = (st.spared || 0) + 1;
        else { st.n++; st.hits.push({ t: e.t, value: d.measure(e) }); }
      }
      else if ((d.kind === "sink" || d.kind === "touchdown") && e.kind === "touchdown") {
        st.n++;
        st.tds.push({ t: e.t, sink_fps: e.sink_fps, x_from_thr_m: e.x_from_thr_m, rwy: e.rwy || null, cl_dev_m: e.cl_dev_m });
      }
    }
  }
  function measure(id, value) {
    const d = DEF[id];
    if (!d || d.kind !== "measure") throw new Error(`score: ${id} is not a measure criterion of this mission`);
    if (!S.crit[id].active || !Number.isFinite(value)) return;
    S.crit[id].n++;
    S.crit[id].meas.push(value);
  }
  function target(key, value) { S.ctx[key] = value; }
  function miss(names) { for (const [id, d] of Object.entries(DEF)) if (d.kind !== "event" && (names.includes(id) || d.phases.some((p) => names.includes(p)))) S.crit[id].missed = true; }
  phase([]);   // the criteria of every phase ("*") are judged from the start

  // ---- the result of one criterion (a pure function of its state)
  function resultOf(id, d, st0) {
    const st = clone(st0);
    if (st.run) endRun(st, S.t);
    const acs = acsOf(id, d);
    // it deducts only when its acs row and every row that decides it are verified (ق150, review A-3)
    const rows = acs ? criterionRows(d, S.ctx, acs) : [];
    const unverified = rows.filter((k) => !(P.has(k) && P.entry(k).verified === true));
    const verified = !!acs && !unverified.length;
    const r = { id, acs_id: acs || null, measured: null, limit: null, pass: null, deducted: 0, rule_id: "not_judged", verified, coach: false, out_s: r1(st.out_s), n: st.n };
    if (unverified.length) r.unverified = unverified;
    const W = (k) => P.v(k);
    let lost = 0;
    if (st.missed && !st.n) { r.pass = false; r.rule_id = "leg_missed"; lost = W(d.w); }
    else if (d.kind === "band" || d.kind === "max" || d.kind === "min") {
      if (!st.n) return r;
      const w = st.fails ? st.failWorst : st.worst;
      r.measured = r1(w.value); r.limit = Array.isArray(w.limit) ? w.limit.map(r1) : r1(w.limit);
      if (st.fails) { r.pass = false; r.rule_id = d.kind === "band" ? "out_of_band" : "over_limit"; lost = W(d.w); }
      else { r.pass = true; r.rule_id = st.brief ? "brief_out" : "ok"; r.coach = st.brief > 0; }
    } else if (d.kind === "event") {
      if (!st.n) { r.pass = true; r.rule_id = st.spared ? d.spareRule : "ok"; r.coach = !!st.spared; r.n = 0; return r; }
      const vals = st.hits.map((h) => h.value);
      r.measured = vals.every((x) => typeof x === "number") ? r1(Math.max(...vals)) : vals[0];
      r.limit = d.limit ? rowValue(P, d.limit) : null;
      r.pass = false; r.rule_id = d.rule || "limit_event"; lost = W(d.w);
    } else if (d.kind === "sink") {
      if (!st.tds.length) return r;
      const sink = Math.max(...st.tds.map((x) => Number(x.sink_fps) || 0)), L = P.v("limit.sink_fps");
      r.measured = r1(sink); r.limit = L;
      if (sink > L) { r.pass = false; r.rule_id = "hard_landing"; lost = W(d.w); }
      else { r.pass = true; r.rule_id = sink > P.v("score.sink_smooth_frac") * L ? "firm_landing" : "ok"; r.coach = r.rule_id !== "ok"; }
    } else if (d.kind === "touchdown") {
      const td = st.tds[0];
      if (!td) return r;
      if (!td.rwy || !Number.isFinite(td.x_from_thr_m)) { r.pass = false; r.rule_id = "td_off_runway"; lost = W(d.w); }
      else {
        if (!Number.isFinite(S.ctx.aim_ft)) return r;
        const past = td.x_from_thr_m * FT_PER_M - S.ctx.aim_ft, [lo, hi] = P.v(d.acs);
        r.measured = r1(past); r.limit = [lo, hi];
        if (past < lo) { r.pass = false; r.rule_id = "td_short"; lost = W(d.w); }
        else if (past > hi) { r.pass = false; r.rule_id = "td_long"; lost = W(d.w); }
        else { r.pass = true; r.rule_id = "ok"; }
      }
    } else if (d.kind === "brake") {
      if (!st.n) return r;
      if (st.meas.length && !st.hits.length) { r.measured = st.meas[0]; r.limit = BRAKE_S; r.pass = true; r.rule_id = "ok"; }
      else { r.measured = st.meas.length ? st.meas[0] : null; r.limit = BRAKE_S; r.pass = false; r.rule_id = "brake_late"; lost = W(d.w); }
    } else if (d.kind === "measure") {
      if (!st.meas.length) return r;
      const v = st.meas[st.meas.length - 1];
      r.measured = r1(v);
      if (d.max || d.min) {
        const L = d.limitValue != null ? d.limitValue : P.v(d.acs), x = d.abs ? Math.abs(v) : v;
        r.limit = L; r.pass = d.max ? x <= L : x >= L;
        r.rule_id = r.pass ? "ok" : d.rule || (d.max ? "over_limit" : "under_limit");
      } else {
        const tg = d.target({}, S.ctx, P);
        if (!Number.isFinite(tg)) return r;
        const tol = P.v(d.acs), dv = d.angle ? wrap180(v - tg) : v - tg;
        r.limit = d.angle ? [wrap360(tg + tol[0]), wrap360(tg + tol[1])] : [tg + tol[0], tg + tol[1]];
        r.pass = dv >= tol[0] && dv <= tol[1]; r.rule_id = r.pass ? "ok" : "out_of_band";
      }
      if (!r.pass) lost = W(d.w);
    } else if (d.kind === "chk") {
      if (!st.chk.length) return r;
      const missed = st.chk.flatMap((c) => c.missed), ooo = st.chk.flatMap((c) => c.out_of_order);
      // a preset item the pilot never confirmed (right since its list opened) is a note like an unconfirmed manual one
      const notes = st.chk.flatMap((c) => [...c.unchecked, ...c.unconfirmed, ...(c.preset || [])]);
      r.measured = missed.length; r.limit = 0; r.items = { missed, out_of_order: ooo, unchecked: st.chk.flatMap((c) => c.unchecked), unconfirmed: st.chk.flatMap((c) => c.unconfirmed), preset: st.chk.flatMap((c) => c.preset || []) };
      lost = Math.min(W("score.w_chk_cap"), missed.length * W("score.w_chk_item") + ooo.length * W("score.w_chk_order"));
      r.pass = !missed.length;
      r.rule_id = missed.length ? "chk_missed" : ooo.length ? "chk_order" : notes.length ? "chk_unconfirmed" : "ok";
      r.coach = !missed.length && (ooo.length > 0 || notes.length > 0);
    }
    if (lost > 0) { if (verified) r.deducted = lost; else r.coach = true; }
    return r;
  }
  function result({ aids = 0 } = {}) {
    const list = Object.entries(DEF).map(([id, d]) => resultOf(id, d, S.crit[id]));
    const lost = list.reduce((a, r) => a + r.deducted, 0);
    const points = Math.max(0, 100 - lost);
    return { points, grade: gradeOf(points, aids, P), aids, criteria: list };
  }
  function edges() {
    const out = [];
    for (const [id, d] of Object.entries(DEF)) {
      const st = S.crit[id];
      if (d.kind !== "band" || !st.active || !st.last || !st.captured) continue;
      const L = st.last, frac = L.half > 0 ? Math.abs(L.dev) / L.half : 0;
      out.push({ id, value: r1(L.value), lo: r1(L.lo), hi: r1(L.hi), dev: r1(L.dev), frac: Math.round(frac * 100) / 100, inside: L.inside });
    }
    return out;
  }
  function live() {
    const out = [];
    for (const [id, d] of Object.entries(DEF)) {
      const st = S.crit[id];
      if (!st.active || !st.run) continue;
      out.push({ id, out_s: r1(S.t - st.run.t0), dev: r1(st.run.worst.dev), value: r1(st.run.worst.value), limit: st.run.worst.limit, failed: st.run.failed, grace_s: GRACE });
    }
    return out;
  }
  return {
    phase, sample, event, measure, target, miss, result, live, edges,
    criteria: () => Object.keys(DEF),
    get t() { return S.t; },
    serialize: () => clone(S),
    restore(o) {
      if (!isObj(o) || !isObj(o.crit)) throw new Error("score: bad state");
      for (const id of Object.keys(o.crit)) if (!DEF[id]) { if (id.startsWith("chk.") && chkAll) DEF[id] = chkDef(id.slice(4)); else throw new Error(`score: the state has ${id}, not a criterion of this mission`); }
      S = clone(o);
    },
  };
}

// the catalogue against the values: every row it names exists, the band criteria's acs rows are [low, high] with low <= 0
// <= high, the limits are numbers, every weight is a score.w_* row
export function scoreIssues(P) {
  const out = [];
  const has = (id) => P.has(id);
  for (const [id, d] of Object.entries(CRITERIA)) {
    if (!has(d.acs)) { out.push(`${id}: no row ${d.acs}`); continue; }
    if (!d.acs.startsWith("acs.")) out.push(`${id}: ${d.acs} is not an acs.* row`);
    if (!/^score\.w_/.test(d.w) || !has(d.w)) out.push(`${id}: weight ${d.w}`);
    if (!Array.isArray(d.phases) || !d.phases.length) out.push(`${id}: no phases`);
    const v = P.v(d.acs);
    const pair = Array.isArray(v) && v.length === 2 && v.every(Number.isFinite) && v[0] <= 0 && v[1] >= 0;
    if ((d.kind === "band" || d.kind === "touchdown" || (d.kind === "measure" && !d.max && !d.min)) && !pair) out.push(`${id}: ${d.acs} is not a [low, high] tolerance around 0`);
    if (d.kind === "measure" && (d.max || d.min) && d.limitValue == null && !Number.isFinite(v)) out.push(`${id}: ${d.acs} is not a number`);
    if (d.kind === "max" || d.kind === "min") {
      const ref = d.limit, ok = Array.isArray(ref) ? has(ref[0]) && Number.isFinite(P.v(ref[0])[ref[1]]) : has(ref) && Number.isFinite(P.v(ref));
      if (!ok) out.push(`${id}: limit ${ref}`);
    }
    if (d.kind === "event" && d.limit && !has(d.limit)) out.push(`${id}: limit ${d.limit}`);
    for (const r of criterionRows(d, {})) if (!has(r)) out.push(`${id}: row ${r}`);
  }
  for (const k of ["score.grace_s", "score.capture_s", "score.approach_floor_agl_ft", "score.taxi_moving_kt", "score.brake_check_s", "score.brake_min", "score.sink_smooth_frac", "score.w_chk_item", "score.w_chk_order", "score.w_chk_cap", "score.grade_min", "limit.sink_fps", "game.pattern.downwind_kias", "score.stall_flare_agl_ft"]) if (!has(k)) out.push(`missing ${k}`);
  return out;
}
