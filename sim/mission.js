// sim/mission.js: the game's missions (Phase 6, docs/flight-contract.md «Phase 6 / lane A part 2», decisions ق155–ق159).
// Pure: no DOM, no three.js, no JSON import, no clock, no randomness but the seeded sim/rng.js; the missions (data/missions.json), the checklists'
// structure (data/checklists.json), the world (data/world.json) and the values (P) are passed in, the flight comes in as
// snapshots of the loop. Same snapshots = same events, bit for bit (serialize / restore continue a mission exactly).
//
// A mission is a list of phases (data/missions.json missions[].phases, the catalogue in its "phases": each phase opens the
// lists of data/checklists.json phases its ck names and judges the criteria of sim/score.js its sc names). The machine moves
// to the next phase when that phase's gate (below) has held for game.mission.gate_dwell_s, measured on the flight itself:
// every phase is done with the cockpit's real controls (the walk-around with walk / fix, the securing with install); there
// is no button that skips a phase. It drives sim/checklist.js and sim/score.js, fires the mission's failures at their
// triggers, and ends with mission_done (the result and the logbook entry) or mission_failed (a crash, or abort()).
//
// The gates (the next phase's entry; "done" by the phase before it), every number a row of the values file:
//   before_start  the pilot boarded (board(): every walk-around point seen)       start   the key at START, or running
//   before_taxi   running, oil pressure at the bottom of the green               taxi    moving, parking brake off
//   runup         stopped, the nose near a hold-short line of the departure runway   before_takeoff  from the run-up: brake
//                 off and moving; from the taxi (run-up skipped): on the runway  takeoff  on the runway, aligned, throttle
//   climb         airborne, game.mission.climb_agl_ft up                        crosswind / base  within turn_deg of the
//   leg's heading; downwind / approach within leg_align_deg (approach: before the threshold, final_lat_m of the centreline)
//   landing       a touchdown (at once)                    rollout  on the wheels  taxi_in  slower than game.mission.slow_kt
//   shutdown      stopped at a parking spot, parking brake SET                   secure  engine stopped, mixture idle cut-off,
//                 key OFF, master OFF, parking brake SET (still so at the done: the stamp)
//   cruise        at the cruise altitude (its acs.nav_alt_ft low edge)           descent  game.mission.descent_nm from the
//   destination   glide  only by a failure (its then)      go_around (from approach)  full throttle and climbing, when the
//                 list has a crosswind or an approach to go back to (not a failure's glide-landing then-list)
//   done          after preflight: boarded; before_taxi: the after-start list done (or no item in after_start_max_s); before_takeoff:
//                 lined up; climb: at the pattern altitude (acs.pattern_alt_ft low edge); rollout: slower than slow_kt;
//                 secure: the chocks and the pitot cover put back (install), the aircraft still secured
// The legs passed over (ق216): from a leg of the circuit onto the final of the arrival runway goes on to the approach (a circuit
// flown to the other side), and a touchdown anywhere from any airborne phase, slowed under slow_kt, goes on to the rollout, so a
// landing always ends the mission; the criteria of the legs between that were never judged are marked leg_missed (scorer.miss)
//
// createMission({ P, missions, structure, world, controls, variant, id, seed, attempt, aids }) -> mission
//   setup()            { sys: "cold" | "running" | "air" | null, teleport, park, wind: { dir_deg, kt, gust_kt, turb } | null }:
//                      what the driver does before begin() (the wind before the teleport, so a trim flies in it)
//   begin(snap)        the first phase; returns events (effects: the chocks of the covers, a failure of a cover)
//   update(snap)       one frame: snap = { env: loop.env, sys: { sw, out }, events: the loop's drained events, nose_m? };
//                      the clock is env.t. Returns the events of this frame (below)
//   walk(point) / fix(item) / board()       the walk-around (on the ground, the engine stopped)
//   install(item)      the securing (secure phase)        tick(item, by) / skip(item)   the checklist runner's, passed on
//   aids               the aid level, one of the mission's aids.levels: "all" | "some" | "none" (sim/assist.js, ق159)
//   aid(kind)          a hint shown or «خذني إليه» used ("hint" | "take_me"): counted, an S needs none (ق150)
//   current()          { list, item, control, auto, now } the item the pilot is on (emergency lists first; the runner's
//                      cursor, else the first manual item not ticked; control: its first control id, now: its expect now,
//                      true / false / null); takeMe() the same, counted as an aid;
//                      null with the aids "none" or a mission without «خذني إليه» (aids.take_me false)
//   abort() / end()    give up (mission_failed "aborted"); end the free flight (mission_done with its logbook entry)
//   state()            { id, phase, phases, t, over, reason, walk, aids, aid_level, live, lists, fired, logbook, result }
//   result()           the scorer's result now ({ points, grade, aids, criteria }); null for the free flight
//   logbook()          the entry, only after mission_done: { mission, dep, arr, hobbs_h, air_h, landings, grade, points,
//                      (hours, air time and landings from sim/logbook.js createFlightTimer: a bounce shorter than
//                      game.log_min_air_s is air time but no landing, one rule with the page's logbook; review C-1)
//                      aids, secured }
//   defect             the planted defect's id (tests and the debrief; the page shows it only once seen)
//   serialize() / restore(o)
// Events: { src: "mission", kind, t, ... }: phase_change { from, to }, criterion_warn { id, value, limit },
//   criterion_fail { id, rule_id, measured, limit }, failure_fired { fail, opens }, walk_seen { point, items },
//   item_fixed { item }, item_installed { item }, refused { what, why }, effect { do: "chocks" | "fail" | "wind", ... },
//   mission_done { result, logbook }, mission_failed { reason, result }; and the checklist runner's, { src: "checklist" }.
//
// Exports beside it: applyEffects(loop, events) (the driver's side of the effects), missionSnap(loop, events, extra),
// noseAhead(P, fdm), defectOf(missions, seed, attempt), unlocked(missions, id, grades), resolveRef(P, ref), missionIssues(...)
import { createChecklist } from "./checklist.js";
import { createScorer, sampleOf, gradeOf } from "./score.js";
import { createRng } from "./rng.js";
import { createFlightTimer } from "./logbook.js";

const isObj = (o) => !!o && typeof o === "object" && !Array.isArray(o);
const DEG = Math.PI / 180;
const M_PER_NM = 1852, FT_PER_M = 1 / 0.3048;
const wrap180 = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
const norm360 = (a) => ((a % 360) + 360) % 360;
const r1 = (x) => Math.round(x * 10) / 10;
const r3 = (x) => Math.round(x * 1000) / 1000;
const dirOf = (hdg) => [Math.sin(hdg * DEG), -Math.cos(hdg * DEG)];   // x east, z south
function clone(o) {
  if (Array.isArray(o)) return o.map(clone);
  if (isObj(o)) { const r = {}; for (const k of Object.keys(o)) r[k] = clone(o[k]); return r; }
  return o;
}
const GRADES = ["S", "A", "B", "C"];
// the gates that need no dwell: an event, a press
const INSTANT = new Set(["before_start", "start", "landing"]);
// the legs of the circuit, and every airborne phase a landing may come from without the approach before it (ق216)
const CIRCUIT = new Set(["climb", "crosswind", "downwind", "base"]), ALOFT = new Set([...CIRCUIT, "go_around", "cruise", "descent"]);

/** "v:row" or "v:row[i]" -> the row's value; a number or anything else passes through. */
export function resolveRef(P, ref) {
  if (typeof ref !== "string" || !ref.startsWith("v:")) return ref;
  const m = /^v:([a-z0-9_.]+)(?:\[(\d+)\])?$/.exec(ref);
  if (!m) throw new Error(`mission: bad value reference ${ref}`);
  const v = P.v(m[1]);
  return m[2] === undefined ? v : v[Number(m[2])];
}

/** The planted defect of an attempt: a seeded draw, never the previous attempt's (decision ق17, ق155). */
export function defectOf(missions, seed = 1, attempt = 1) {
  const list = ((missions && missions.walkaround && missions.walkaround.defects) || []).map((d) => d.id);
  if (!list.length) return null;
  let prev = null;
  const n = Math.max(1, Math.floor(Number(attempt) || 1));
  for (let a = 1; a <= n; a++) {
    const rng = createRng((Math.imul((Number(seed) >>> 0) || 1, 2654435761) ^ Math.imul(a, 40503)) >>> 0);
    const pool = list.filter((d) => d !== prev);
    prev = rng.pick(pool.length ? pool : list);
  }
  return prev;
}

/** The side of the circuit a mission flies: the traffic field of its arrival runway's end (else its departure's), "L" or "R"; null without one. */
export function trafficOf(world, def) {
  const a = (def.arr && def.arr.rwy ? def.arr : def.dep) || {}, apt = (world.airports || []).find((x) => x.ident === a.apt);
  const e = apt && (apt.runways || []).flatMap((r) => r.ends || []).find((x) => x.id === a.rwy);
  return e ? (e.traffic === "R" ? "R" : "L") : null;
}

/** A mission is open when it has no unlock rule, or its previous mission's best grade is at least min_grade. */
export function unlocked(missions, id, grades = {}) {
  const m = ((missions && missions.missions) || []).find((x) => x.id === id);
  if (!m) return false;
  const u = m.unlock;
  if (!u) return true;
  const g = grades && grades[u.after];
  return GRADES.includes(g) && GRADES.indexOf(g) <= GRADES.indexOf(u.min_grade || "C");
}

/** The snapshot update() reads, from the loop (sim/loop.js) and the events the caller drained this frame. */
export function missionSnap(loop, events = [], extra = {}) {
  const sys = loop.sys;
  return { env: loop.env, sys: { sw: sys.sw, out: sys.out }, events, ...extra };
}
/** How far the spinner tip stands ahead of the CG (m), as sim/hook.js has it: the hold-short line is judged at the nose. */
export function noseAhead(P, fdm) { return P.v("cg.datum_x") - fdm.detail().mass.cg_s[0]; }

/** The driver's side of the mission's effects: the fdm's chocks, a systems failure, the wind. */
export function applyEffects(loop, events) {
  for (const e of events || []) {
    if (!e || e.kind !== "effect") continue;
    if (e.do === "chocks") loop.setChocks(!!e.on);
    else if (e.do === "fail") loop.sys.fail(e.name, !!e.on);
    else if (e.do === "wind") loop.fdm.wind.set({ dir_deg: e.dir_deg, kt: e.kt, gust_kt: e.gust_kt || 0, turb: e.turb || 0 });
  }
}

// ---------------------------------------------------------------- the world's geometry the gates need
function airportOf(world, ident) {
  const a = (world.airports || []).find((x) => x.ident === ident);
  if (!a) throw new Error(`mission: no airport ${ident}`);
  return a;
}
function runwayOf(apt, rw) {
  for (const r of apt.runways || []) {
    const e = (r.ends || []).find((x) => x.id === rw);
    if (e) {
      const other = r.ends.find((x) => x !== e);
      return { e, other, width_m: r.width_m, len_m: Math.hypot(other.thr[0] - e.thr[0], other.thr[1] - e.thr[1]) };
    }
  }
  throw new Error(`mission: ${apt.ident} has no runway ${rw}`);
}
// a place in a runway end's frame: along its landing direction from the threshold, across (+ right of the centreline)
function rwyPlace(R, x, z) {
  const u = dirOf(R.e.hdg), dx = x - R.e.thr[0], dz = z - R.e.thr[1];
  return { along: dx * u[0] + dz * u[1], off: dx * -u[1] + dz * u[0] };
}

export function createMission({ P, missions, structure, world, controls = null, variant = null, id, seed = 1, attempt = 1, aids = "all" } = {}) {
  if (!P || typeof P.v !== "function") throw new Error("mission: needs the params");
  if (!isObj(missions) || !Array.isArray(missions.missions)) throw new Error("mission: needs data/missions.json");
  if (!isObj(world)) throw new Error("mission: needs the world");
  const DEF = missions.missions.find((m) => m.id === id);
  if (!DEF) throw new Error(`mission: unknown mission ${id}`);
  const GRADED = DEF.graded !== false;
  const LEVELS = (DEF.aids && DEF.aids.levels) || ["all", "some", "none"];
  if (!LEVELS.includes(aids)) throw new Error(`mission: aid level ${aids} is not one of ${LEVELS.join(", ")}`);
  const LEVEL = aids, TAKE_ME = LEVEL !== "none" && !(DEF.aids && DEF.aids.take_me === false);
  const V = (k) => P.v(k);
  const DWELL = V("game.mission.gate_dwell_s"), STOP = V("game.mission.stop_kt"), SLOW = V("game.mission.slow_kt");
  const MOVING = V("score.taxi_moving_kt"), TO_THR = V("game.mission.takeoff_throttle"), CLIMB_AGL = V("game.mission.climb_agl_ft");
  const TURN = V("game.mission.turn_deg"), LEG = V("game.mission.leg_align_deg"), ALIGN = V("game.mission.align_deg");
  const FINAL_LAT = V("game.mission.final_lat_m"), HOLD_NEAR = V("game.mission.hold_near_m"), PARK_NEAR = V("game.mission.park_near_m");
  const W = missions.walkaround || { points: [], covers: [], defects: [], install: [] };

  // the mission's phases: ids (the catalogue's) or { id, ck, sc } (the mission's own lists / scorer phases for it)
  const phaseDef = (p) => {
    const pid = typeof p === "string" ? p : p.id;
    if (pid === "done") return { id: "done", ck: [], sc: [] };
    const base = missions.phases && missions.phases[pid];
    if (!base) throw new Error(`mission: unknown phase ${pid}`);
    return { id: pid, ck: (isObj(p) && p.ck) || base.ck, sc: (isObj(p) && p.sc) || base.sc };
  };
  const PH = (DEF.phases || []).map(phaseDef);
  const extraPhase = (pid) => phaseDef(pid);

  // the places: the departure and the arrival (an airport, a runway end), the route's legs
  const depApt = DEF.dep && DEF.dep.apt ? airportOf(world, DEF.dep.apt) : null;
  const arrApt = DEF.arr && DEF.arr.apt ? airportOf(world, DEF.arr.apt) : depApt;
  const DEP = depApt && DEF.dep.rwy ? runwayOf(depApt, DEF.dep.rwy) : null;
  const ARR = arrApt && DEF.arr && DEF.arr.rwy ? runwayOf(arrApt, DEF.arr.rwy) : DEP;
  const ARR_APT = arrApt;
  const fixPos = (leg) => {
    if (leg.fix) { const f = (world.intersections || []).find((x) => x.ident === leg.fix); if (!f) throw new Error(`mission: no fix ${leg.fix}`); return f.pos; }
    return airportOf(world, leg.apt).pos;
  };
  const ROUTE = (DEF.route || []).map((l) => ({ ...l, pos: fixPos(l) }));
  // every hold-short line of the departure runway (its "rwy" names it, alone or as "09/27"): the pilot may hold at any of
  // them (XSDR 27: A3 at the threshold and A2 at mid-field; review A-1)
  const holdsOf = (apt, R) => {
    if (!apt || !R) return [];
    return (apt.hold_short || []).filter((x) => String(x.rwy).split("/").includes(R.e.id)).map((h) => {
      // toward the runway: the nearest point of the centreline from the line's middle
      const u = dirOf(R.e.hdg), along = (h.pos[0] - R.e.thr[0]) * u[0] + (h.pos[1] - R.e.thr[1]) * u[1];
      const c = [R.e.thr[0] + along * u[0], R.e.thr[1] + along * u[1]], L = Math.hypot(c[0] - h.pos[0], c[1] - h.pos[1]) || 1;
      return { pos: h.pos, toward: [(c[0] - h.pos[0]) / L, (c[1] - h.pos[1]) / L] };
    });
  };
  const HOLDS = holdsOf(depApt, DEP);
  // the pattern's headings at the arrival end: a left-hand circuit turns left (crosswind = runway − 90)
  const PAT = ARR ? (() => {
    const H = ARR.e.hdg, left = trafficOf(world, DEF) === "L";
    return { rwy: H, xwind: norm360(left ? H - 90 : H + 90), down: norm360(H + 180), base: norm360(left ? H + 90 : H - 90) };
  })() : null;
  const tpaOf = (apt) => (apt ? apt.tpa_ft : null);
  const AIM_FT = world.standards && world.standards.markings && world.standards.markings.aiming_start_ft ? world.standards.markings.aiming_start_ft.v : null;
  const CRUISE_FT = DEF.cruise_ft !== undefined ? resolveRef(P, DEF.cruise_ft) : null;

  // the criteria: ids, "@set" (missions.criteria_sets), "chk.<list>" or "chk.*"
  const crit = [];
  for (const c of DEF.criteria || []) {
    if (typeof c === "string" && c.startsWith("@")) crit.push(...((missions.criteria_sets || {})[c.slice(1)] || []));
    else crit.push(c);
  }
  const ctx = { tpa_ft: tpaOf(ARR_APT || depApt), aim_ft: AIM_FT };
  if (Number.isFinite(CRUISE_FT)) ctx.cruise_ft = CRUISE_FT;
  const scorer = GRADED && crit.length ? createScorer({ P, criteria: crit, ctx, listAcs: (structure && structure.list_acs) || {} }) : null;
  const ck = createChecklist({ structure, P, controls, variant });
  const has = (cid) => !!scorer && scorer.criteria().includes(cid);
  const measure = (cid, v) => { if (has(cid)) scorer.measure(cid, v); };

  // the failures: the mission's, with their numbers resolved
  const failOf = (f) => ({ fail: f.fail, opens: f.opens || null, then: f.then || null, at: { phase: (f.at && f.at.phase) || "*", agl_ft: f.at && f.at.agl_ft !== undefined ? resolveRef(P, f.at.agl_ft) : null, after_s: f.at && f.at.after_s !== undefined ? resolveRef(P, f.at.after_s) : null } });

  // the walk-around of this attempt: the covers on at the start, the planted defect
  const st0 = DEF.start || {};
  const coversOn = st0.covers === "all" ? W.covers.map((c) => c.id) : Array.isArray(st0.covers) ? st0.covers.slice() : [];
  const DEFECT = st0.defect ? defectOf(missions, seed, attempt) : null;
  const itemDef = (item) => W.covers.find((c) => c.id === item) || W.defects.find((d) => d.id === item) || null;

  // ---- the state: plain data (serialize)
  let S = {
    t: null, t0: null, idx: -1, cur: null, list: PH.map((p) => p.id), over: null, reason: null, gateT: 0, phaseT0: 0,
    aids: 0, live: [], failed: {}, fired: [], failures: (DEF.failures || []).map(failOf),
    walk: { seen: [], covers: coversOn, defect: DEFECT, fixed: false, boarded: false, installed: [] },
    eff: { hold: null, fail: {} }, td: false, airborne: null, up: null, down: [], missed: [],
    abeam: false, runup: { both: null, side: null, sideT: 0, checked: [] }, leg: 0, crs: null, eta: null, cp: null, pass: null, away: false, xtk: 0, etaWorst: null, endPos: null,
    start: null, logbook: null, result: null, prog: null,
  };

  // the flight's clock for the logbook (sim/logbook.js, the page's rule too: review C-1), made at begin()
  let TM = null;
  const hobbsOf = (sn) => (sn.sys.out.eng && Number.isFinite(sn.sys.out.eng.hobbs_h) ? sn.sys.out.eng.hobbs_h : null);
  const out = [];   // this call's events
  const ev = (kind, o = {}) => out.push({ src: "mission", kind, t: r3(S.t || 0), ...o });
  const ckEv = (list) => {
    for (const e of list) {
      out.push({ src: "checklist", ...e });
      if (e.kind === "list_closed" && scorer) scorer.event(e);
    }
  };

  // ---- effects of the covers and the defect
  function effects() {
    const holdNow = S.walk.covers.some((c) => itemDef(c) && itemDef(c).effect && itemDef(c).effect.hold);
    if (holdNow !== S.eff.hold) { S.eff.hold = holdNow; ev("effect", { do: "chocks", on: holdNow }); }
    // the failures a cover or the defect holds while on (the pitot cover, a blocked pitot)
    const want = {};
    for (const c of S.walk.covers) { const d = itemDef(c); if (d && d.effect && d.effect.fail) want[d.effect.fail] = true; }
    if (S.walk.defect && !S.walk.fixed) { const d = itemDef(S.walk.defect); if (d && d.effect && d.effect.fail) want[d.effect.fail] = true; }
    for (const name of new Set([...Object.keys(S.eff.fail), ...Object.keys(want)])) {
      const on = !!want[name];
      if (!!S.eff.fail[name] !== on) { S.eff.fail[name] = on; ev("effect", { do: "fail", name, on }); }
    }
  }

  function setup() {
    if (!DEF.start) return { sys: null, teleport: null, park: null, wind: null };
    const w = DEF.weather && DEF.weather.wind;
    let wind = null;
    if (w) {
      const apt = ARR_APT || depApt, R = w.rwy ? runwayOf(apt, w.rwy) : ARR;
      const rel = resolveRef(P, w.rel_deg || 0), kt = resolveRef(P, w.kt);
      wind = { dir_deg: norm360(R.e.hdg + rel), kt, gust_kt: w.gust_kt ? resolveRef(P, w.gust_kt) : 0, turb: w.turb ? resolveRef(P, w.turb) : 0 };
    }
    return { sys: DEF.start.sys || null, teleport: DEF.start.teleport || null, park: DEF.start.park || null, wind };
  }

  // ---- the phase machine
  function enter(pid, def) {
    const from = S.cur;
    S.cur = pid; S.gateT = 0; S.phaseT0 = S.t;
    S.missed = S.missed.filter((p) => p !== pid);
    if (pid === "done") { ev("phase_change", { from, to: pid }); return finish(); }
    ckEv(ck.phase(def.ck));
    if (scorer) scorer.phase(def.sc);
    if (pid === "downwind") S.abeam = false;
    if (pid === "cruise") { S.pass = null; startLeg(0); }
    if (pid === "climb") S.away = false;
    if (pid === "runup") S.runup = { both: null, side: null, sideT: 0, checked: [] };
    ev("phase_change", { from, to: pid });
  }
  function go(i) {
    const prev = S.cur;
    exitActions(prev, S.list[i]);
    S.idx = i;
    enter(S.list[i], S.list[i] === "done" ? null : phaseAt(i));
  }
  // on to a later phase of the list, the ones between passed over (ق216); a landing the scorer did not hear, out of its phases, is
  // told to it at the rollout, but a touchdown on another runway than the arrival's is no landing of this mission
  function skipTo(i) {
    const over = S.list.slice(S.idx + 1, i), down = S.down;
    S.down = [];
    go(i);
    S.missed.push(...over.filter((p) => !S.missed.includes(p)));
    if (S.cur === "rollout" && scorer) for (const e of down) if (e.kind !== "touchdown" || !e.rwy || e.there) scorer.event(e);
  }
  // the mission's own entry for that place of the list (its ck / sc), or the catalogue's (a failure's then)
  const phaseAt = (i) => (i < PH.length && PH[i].id === S.list[i] ? PH[i] : extraPhase(S.list[i]));

  // the measures taken when a phase ends
  function exitActions(prev, next) {
    if (prev === "preflight") {
      measure("preflight_defect", S.walk.defect && !S.walk.fixed ? 0 : 1);
      measure("preflight_covers", S.walk.covers.length);
      // an undrained fuel sample: the flight will have its failure
      const d = S.walk.defect && !S.walk.fixed ? itemDef(S.walk.defect) : null;
      if (d && d.effect && d.effect.armed) S.failures.push(failOf(d.effect.armed));
    }
    if (prev === "taxi" || (prev === "runup" && next === "before_takeoff")) {
      if (prev === "taxi") measure("hold_short", r1(holdPast() * FT_PER_M));
      if (prev === "taxi" && next !== "runup") measure("runup_check", 0);
    }
    if (prev === "runup") measure("runup_check", S.runup.checked.length);
    if (prev === "cruise") { measure("nav_route", r1(S.xtk / M_PER_NM)); if (S.etaWorst !== null) measure("nav_eta", S.etaWorst); }
  }
  function finish() {
    for (const l of ck.openLists()) ckEv(ck.close(l));
    S.over = "done";
    if (scorer && S.missed.length) scorer.miss([...S.missed.flatMap((p) => extraPhase(p).sc), ...(S.missed.includes("cruise") ? ["nav_route", "nav_eta"] : [])]);
    const res = scorer ? scorer.result({ aids: S.aids }) : null;
    S.result = res;
    diffCriteria();
    S.logbook = logEntry(res, S.cur === "done" && S.list.includes("secure"));
    ev("mission_done", { result: clone(res), logbook: clone(S.logbook) });
  }
  function fail(reason) {
    if (S.over) return;
    for (const l of ck.openLists()) ckEv(ck.close(l));
    S.over = "failed"; S.reason = reason;
    const res = scorer ? scorer.result({ aids: S.aids }) : null;
    S.result = res;
    diffCriteria();
    ev("mission_failed", { reason, result: clone(res) });
  }
  function nearestApt(x, z) {
    let best = null, bd = Infinity;
    for (const a of world.airports || []) { const d = Math.hypot(a.pos[0] - x, a.pos[1] - z); if (d < bd) { bd = d; best = a; } }
    return best && bd < 5 * M_PER_NM ? best.ident : null;
  }
  function logEntry(res, secured) {
    const p = S.endPos || S.start || [0, 0];
    const tm = TM ? TM.finish(S.t) : { hobbs_h: 0, air_h: 0, air_s: 0, landings: 0 };
    return {
      mission: DEF.id, dep: S.start ? nearestApt(S.start[0], S.start[1]) : null, arr: nearestApt(p[0], p[1]),
      hobbs_h: r1(tm.hobbs_h), air_h: r1(tm.air_h),
      air_s: Math.round(tm.air_s), landings: tm.landings, grade: res ? res.grade : null, points: res ? res.points : null, aids: S.aids, secured: !!secured,
    };
  }

  // ---- the geometry of a snapshot
  let snap = null;   // the snapshot being judged (not state: every update brings its own)
  const E = () => snap.env, SW = () => snap.sys.sw, O = () => snap.sys.out;
  const gs = () => Number(E().gs_kt) || 0;
  const onGround = () => !!E().onGround;
  const hdgNear = (h, tol) => Math.abs(wrap180(E().hdg_deg - h)) <= tol;
  const noseOf = () => { const n = Number.isFinite(snap.nose_m) ? snap.nose_m : S.nose_m || 0, d = dirOf(E().hdg_deg); return [E().x_m + d[0] * n, E().z_m + d[1] * n]; };
  // the hold line nearest the nose, how far the nose is past it (+ toward the runway), and whether it is near one
  function holdAt() {
    const n = noseOf();
    let best = null, bd = Infinity;
    for (const h of HOLDS) { const d = Math.hypot(n[0] - h.pos[0], n[1] - h.pos[1]); if (d < bd) { bd = d; best = h; } }
    return best ? { d: bd, past: (n[0] - best.pos[0]) * best.toward[0] + (n[1] - best.pos[1]) * best.toward[1] } : null;
  }
  function holdPast() { const h = holdAt(); return h ? h.past : 0; }
  function holdNear() { const h = holdAt(); return !!h && h.d <= HOLD_NEAR; }
  // on the runway's pavement, at the nose (a pilot lines up with the nose at the threshold)
  function onRunway(R) { if (!R) return false; const n = noseOf(), p = rwyPlace(R, n[0], n[1]); return Math.abs(p.off) <= R.width_m / 2 && p.along >= 0 && p.along <= R.len_m; }
  function onFinal(R) { if (!R) return false; const p = rwyPlace(R, E().x_m, E().z_m); return p.along < 0 && Math.abs(p.off) <= FINAL_LAT && hdgNear(R.e.hdg, LEG); }
  const nearPark = (apt) => !!apt && (apt.parking || []).some((p) => Math.hypot(p.pos[0] - E().x_m, p.pos[1] - E().z_m) <= PARK_NEAR);
  const throttle = () => Number(SW()["eng.throttle"]) || 0;
  // how long a list has stood still: the seconds since its last item was done, set or skipped, or since the phase began
  // (ق196: the after-start list is never cut off while the pilot works on it)
  function idleOf(list) {
    const n = ck.state(list).items.filter((i) => i.done || i.preset || i.skipped).length;
    if (!S.prog || S.prog.n !== n || S.prog.t < S.phaseT0) S.prog = { n, t: S.t };
    return S.t - S.prog.t;
  }
  const running = () => !!(O().eng && O().eng.running);

  // the aircraft secured (the IM's securing): the engine stopped, the mixture at idle cut-off, the magnetos, the battery and
  // the alternator OFF, the parking brake SET (review A-2). The secure phase needs it, and so does its end (the stamp)
  function secured() {
    const sw = SW(), o = O();
    return !running() && !(o.eng.rpm > 1) && sw["eng.mags"] === "OFF" && sw["elec.bat"] === "OFF" && sw["elec.alt"] === "OFF" &&
      sw["ctl.park"] === "SET" && Number(sw["eng.mixture"]) <= V("eng.mix_cutoff_pos");
  }
  function gate(next, prev) {
    const e = E(), sw = SW(), o = O();
    switch (next) {
      case "before_start": return S.walk.boarded;
      case "start": return sw["eng.mags"] === "START" || running();
      case "before_taxi": return running() && o.eng.oilP >= V("oil.press_green")[0];
      case "taxi": return onGround() && gs() > MOVING && sw["ctl.park"] !== "SET";
      case "runup": return onGround() && gs() < STOP && holdNear();
      case "before_takeoff": return prev === "runup" ? sw["ctl.park"] !== "SET" && gs() > MOVING : onRunway(DEP);
      case "takeoff": return onGround() && onRunway(DEP) && hdgNear(DEP.e.hdg, ALIGN) && throttle() >= TO_THR;
      case "climb": return !onGround() && e.agl_ft >= CLIMB_AGL;
      case "crosswind": return !onGround() && hdgNear(PAT.xwind, TURN);
      case "downwind": return !onGround() && hdgNear(PAT.down, LEG);
      case "base": return !onGround() && hdgNear(PAT.base, TURN);
      case "approach": return !onGround() && onFinal(ARR);
      case "landing": return S.td;
      case "rollout": return onGround();
      case "taxi_in": return onGround() && gs() < SLOW;
      case "shutdown": return onGround() && gs() < STOP && nearPark(ARR_APT) && sw["ctl.park"] === "SET";
      case "secure": return secured();
      case "cruise": return !onGround() && Number.isFinite(CRUISE_FT) && e.msl_ft >= CRUISE_FT + V("acs.nav_alt_ft")[0];
      case "descent": return !!ARR_APT && Math.hypot(ARR_APT.pos[0] - e.x_m, ARR_APT.pos[1] - e.z_m) <= V("game.mission.descent_nm") * M_PER_NM;
      case "glide": return false;
      case "done":
        if (prev === "preflight") return S.walk.boarded;
        if (prev === "before_taxi") return ck.state("after_start").done || idleOf("after_start") >= V("game.mission.after_start_max_s");
        if (prev === "before_takeoff") return onGround() && onRunway(DEP) && hdgNear(DEP.e.hdg, ALIGN) && gs() < STOP;
        if (prev === "climb") return !onGround() && e.msl_ft >= tpaOf(depApt) + V("acs.pattern_alt_ft")[0];
        if (prev === "rollout") return onGround() && gs() < SLOW;
        if (prev === "secure") return secured() && W.install.every((x) => S.walk.installed.includes(x));
        return false;
      default: return false;
    }
  }
  const instant = (next, prev) => INSTANT.has(next) || (next === "done" && prev === "preflight");

  // ---- the run-up's magnetos: each one alone at the run-up RPM for mag_check_s, from BOTH within runup_rpm_tol
  function runupTrack(dt) {
    const sw = SW(), o = O(), mags = sw["eng.mags"], rpm = (o.eng && o.eng.rpm) || 0, R = S.runup;
    if (mags === "BOTH") { R.both = rpm; R.side = null; R.sideT = 0; return; }
    if (mags !== "L" && mags !== "R") { R.side = null; R.sideT = 0; return; }
    if (R.side !== mags) { R.side = mags; R.sideT = 0; R.okBoth = R.both !== null && Math.abs(R.both - V("engine.runup_rpm")) <= V("game.mission.runup_rpm_tol"); }
    R.sideT += dt;
    if (R.okBoth && running() && R.sideT >= V("game.mission.mag_check_s") - 1e-9 && !R.checked.includes(mags)) R.checked.push(mags);
  }
  // ---- the trip's legs: the course from the leg's start to its fix, the ETA at the leg's start, the cross-track
  function legFrom(i) { return i === 0 ? (depApt ? depApt.pos : [E().x_m, E().z_m]) : ROUTE[i - 1].pos; }
  function startLeg(i) {
    S.leg = i; S.cp = null;
    if (!ROUTE[i]) return;
    const a = legFrom(i), b = ROUTE[i].pos, crs = norm360(Math.atan2(b[0] - a[0], -(b[1] - a[1])) / DEG);
    S.crs = r1(crs);
    if (scorer) { scorer.target("hdg_deg", S.crs); scorer.phase([]); scorer.phase(["cruise"]); }
    const d = Math.hypot(b[0] - E().x_m, b[1] - E().z_m), v = Math.max(1, gs()) * M_PER_NM / 3600;
    S.eta = ROUTE[i].fix && !passed(i) ? S.t + d / v : null;
  }
  // the corner at route point i: how far (m) the aircraft is past it along the leg that ends there and along the leg that begins there.
  // The two together reach 0 where the legs are equally far, on either side (the corner's bisector): the point is passed (ق216)
  function corner(i) {
    const unit = (a, b) => { const n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / n, (b[1] - a[1]) / n]; };
    const f = ROUTE[i].pos, x = E().x_m - f[0], z = E().z_m - f[1], u1 = unit(legFrom(i), f), u2 = ROUTE[i + 1] ? unit(f, ROUTE[i + 1].pos) : u1;
    return [x * u1[0] + z * u1[1], x * u2[0] + z * u2[1]];
  }
  const passed = (i) => { const [a, b] = corner(i); return a + b >= 0; };
  // The checkpoint's passage is the closest approach inside checkpoint_nm (over the fix, or where the turn toward the
  // next one began); farther off, abeam of it, where the next leg is as near as this one (corner, ق216). The time of the closest
  // approach plus what was left at the groundspeed, or farther off the last time the fix came abeam (cp.ab; still ahead there: what is
  // left along the leg), so a wait before it counts (ق218), against the leg's ETA (minutes late). The next leg starts there, and
  // the cross-track is measured against the leg being flown (the passage first).
  function legTrack() {
    let L = ROUTE[S.leg];
    if (!L) return;
    const d = Math.hypot(L.pos[0] - E().x_m, L.pos[1] - E().z_m), ring = V("game.mission.checkpoint_nm") * M_PER_NM;
    if (L.fix) {
      const ahead = -corner(S.leg)[0];
      if (!S.cp || d <= S.cp.d) S.cp = { d, t: S.t, gs: gs(), left: d, ab: S.cp ? S.cp.ab : null };
      if (ahead > 0) S.cp.ab = null; else if (!S.cp.ab) S.cp.ab = { t: S.t, gs: gs(), left: 0 };
      if (S.cp.d > ring && passed(S.leg) && !S.cp.ab) S.cp.ab = { t: S.t, gs: gs(), left: ahead };
    }
    if (L.fix && (S.cp.d <= ring ? d > S.cp.d : passed(S.leg))) {
      const at = S.cp.d <= ring ? S.cp : S.cp.ab, late = S.eta === null ? null : r1((at.t + at.left / (Math.max(1, at.gs) * M_PER_NM / 3600) - S.eta) / 60);
      if (late !== null && (S.etaWorst === null || Math.abs(late) > Math.abs(S.etaWorst))) S.etaWorst = late;
      if (S.leg + 1 >= ROUTE.length) { S.cp = null; S.leg = ROUTE.length; return; }
      startLeg(S.leg + 1);
      S.pass = [E().x_m, E().z_m];
      L = ROUTE[S.leg];
    }
    // at the corner of a checkpoint (ahead or just passed) the aircraft is turning from one course to the next, led or begun
    // overhead: no heading is judged inside its ring (ق196), nor abeam of it, with the ring's margin on both legs, nor inside the
    // turn where both legs are beside the aircraft (ق216). Never without an end (ق218): only inside the route's limit from the
    // checkpoint, and once it is passed the ring's distance from where it was passed
    const near = [S.leg - 1, S.leg].some((i) => {
      if (!ROUTE[i] || !ROUTE[i].fix) return false;
      const [a, b] = corner(i), p = ROUTE[i].pos, by = Math.hypot(p[0] - E().x_m, p[1] - E().z_m) <= V("acs.nav_route_nm") * M_PER_NM;
      if (by && a < 0 && b > 0) return true;
      return i === S.leg ? by && a >= -ring && b <= ring : !!S.pass && Math.hypot(S.pass[0] - E().x_m, S.pass[1] - E().z_m) <= ring;
    });
    if (scorer) scorer.target("hdg_deg", near ? null : S.crs);
    const a = legFrom(S.leg), b = L.pos, dx = b[0] - a[0], dz = b[1] - a[1], n = Math.hypot(dx, dz) || 1;
    S.xtk = Math.max(S.xtk, Math.abs(((E().x_m - a[0]) * dz - (E().z_m - a[1]) * dx) / n));
  }

  // ---- the criteria's warnings and failures, as they happen
  function diffCriteria() {
    if (!scorer) return;
    const live = scorer.live(), ids = live.map((l) => l.id);
    for (const l of live) if (!S.live.includes(l.id)) ev("criterion_warn", { id: l.id, value: l.value, limit: l.limit });
    S.live = ids;
    const res = scorer.result({ aids: S.aids });
    for (const c of res.criteria) if (c.pass === false && !S.failed[c.id]) { S.failed[c.id] = true; ev("criterion_fail", { id: c.id, rule_id: c.rule_id, measured: c.measured, limit: c.limit, deducted: c.deducted }); }
  }

  // ---- one frame
  function take(sn) {
    snap = sn;
    if (!isObj(sn) || !isObj(sn.env) || !isObj(sn.sys)) throw new Error("mission: update needs { env, sys, events }");
    if (Number.isFinite(sn.nose_m)) S.nose_m = sn.nose_m;
  }
  function begin(sn) {
    take(sn);
    out.length = 0;
    S.t = sn.env.t; S.t0 = sn.env.t; S.phaseT0 = sn.env.t;
    S.start = [sn.env.x_m, sn.env.z_m];
    S.airborne = !sn.env.onGround;
    TM = createFlightTimer({ minAirS: P.v("game.log_min_air_s"), t: sn.env.t, onGround: !!sn.env.onGround, hobbs_h: hobbsOf(sn) });
    effects();
    if (PH.length) go(0);
    return out.splice(0);
  }
  function update(sn) {
    if (S.over || S.t === null) return [];
    take(sn);
    out.length = 0;
    const t = sn.env.t, dt = Math.max(0, t - S.t);
    S.t = t;
    S.endPos = [sn.env.x_m, sn.env.z_m];
    // the flight model's events: the logbook, the scorer, a crash (after the others of the frame: a crash's touchdown counts)
    let crashed = false;
    const fdmEv = (sn.events || []).filter((e) => isObj(e) && (!e.src || e.src === "fdm"));
    if (TM) TM.update({ t, hobbs_h: hobbsOf(sn), events: fdmEv });
    for (const e of fdmEv) {
      if (e.kind === "liftoff") { S.airborne = true; S.td = false; S.up = t; }
      if (e.kind === "touchdown") { S.airborne = false; S.td = true; }
      if (scorer) scorer.event(e);
      // a landing out of the approach and landing phases: kept for the rollout (skipTo); a hop shorter than the logbook's row is one landing
      if (e.kind === "touchdown" && ALOFT.has(S.cur)) {
        if (S.up !== null && t - S.up >= V("game.log_min_air_s")) S.down = [];
        S.down.push({ ...e, there: !!ARR && e.rwy === ARR.e.id && nearestApt(sn.env.x_m, sn.env.z_m) === ARR_APT.ident });
      } else if (e.kind === "runway_excursion" && S.td && ALOFT.has(S.cur)) S.down.push({ ...e });
      if (e.kind === "crash") crashed = true;
    }
    if (crashed) { fail("crash"); return out.splice(0); }
    ckEv(ck.update(sn.sys, dt));
    if (scorer) scorer.sample(sampleOf(sn.env, sn.sys, P));
    if (!PH.length) return out.splice(0);   // the free flight: the logbook only
    // the failures at their triggers
    for (const f of S.failures) {
      if (S.fired.includes(f.fail)) continue;
      if (f.at.phase !== "*" && f.at.phase !== S.cur) continue;
      if (f.at.agl_ft !== null && !(sn.env.agl_ft >= f.at.agl_ft && !sn.env.onGround)) continue;
      if (f.at.after_s !== null && !(S.t - S.t0 >= f.at.after_s)) continue;
      S.fired.push(f.fail);
      ev("effect", { do: "fail", name: f.fail, on: true });
      ev("failure_fired", { fail: f.fail, opens: f.opens });
      if (f.opens) ckEv(ck.open(f.opens));
      if (f.then) { S.list = S.list.slice(0, S.idx + 1).concat(f.then); go(S.idx + 1); }
    }
    if (S.cur === "runup") runupTrack(dt);
    if (S.cur === "climb" && DEP && !onGround() && !hdgNear(DEP.e.hdg, LEG)) S.away = true;   // it has turned away from the runway
    if (S.cur === "cruise") legTrack();
    if (S.cur === "downwind" && !S.abeam && ARR && AIM_FT !== null) {
      // level until abeam the aim point (AFH: the descent begins there): the scorer's downwind criteria stop judging
      const p = rwyPlace(ARR, E().x_m, E().z_m);
      if (p.along <= AIM_FT / FT_PER_M) { S.abeam = true; if (scorer) scorer.phase(["base"]); }
    }
    // the next phase's gate, held for the dwell (or at once: an event, a press). A go-around from the approach (full power
    // and climbing) goes back to the crosswind leg of the circuit (or to the approach of a straight-in)
    // a failure's then-list without a circuit (glide, landing, rollout: the engine has failed) has nowhere to go around to:
    // there the landing goes on (review A-6)
    const gaBack = S.list.includes("crosswind") ? "crosswind" : S.list.includes("approach") ? "approach" : null;
    const climbAway = !onGround() && throttle() >= TO_THR && E().vs_fpm > 0;
    const goAround = !!gaBack && (S.cur === "approach" || S.cur === "landing") && climbAway;
    // the run-up passed over: from the taxi straight onto the departure runway (its gate from the taxi) goes on to
    // before_takeoff; leaving the taxi there measures the hold line and a run-up of no magneto (exitActions)
    const skipRunup = !goAround && S.cur === "taxi" && S.list[S.idx + 1] === "runup" && S.list[S.idx + 2] === "before_takeoff" && !gate("runup", S.cur) && gate("before_takeoff", S.cur);
    // the legs passed over (ق216): down and slow from any airborne phase is the rollout; from the circuit onto the final, the approach
    const iRoll = S.list.indexOf("rollout"), iApp = S.list.indexOf("approach"), iTo = S.list.indexOf("takeoff");
    // a takeoff given up after the lift-off (ق218): straight ahead, down and slow on the departure runway again. It is no landing: the
    // takeoff is still to be flown, and what touched down is forgotten
    const again = !goAround && S.cur === "climb" && !S.away && iTo >= 0 && iTo < S.idx && iRoll > S.idx && S.td && onRunway(DEP) && hdgNear(DEP.e.hdg, LEG) && gate("taxi_in", S.cur);
    const over = goAround || again ? 0 : ALOFT.has(S.cur) && iRoll > S.idx && S.td && gate("taxi_in", S.cur) ? iRoll
      : CIRCUIT.has(S.cur) && iApp > S.idx + 1 && S.list.slice(S.idx + 1, iApp).every((p) => CIRCUIT.has(p)) && gate("approach", S.cur) ? iApp : 0;
    const want = goAround ? "go_around" : again ? "takeoff" : skipRunup ? "before_takeoff" : over ? S.list[over] : S.list[S.idx + 1] || null;
    // a straight-in's go-around climbs away along the final: the approach begins again once it no longer climbs at full power
    const still = S.cur === "go_around" && want === "approach" && climbAway;
    if (want && !still && (goAround || again || skipRunup || gate(want, S.cur))) {
      S.gateT += dt;
      if (instant(want, S.cur) || S.gateT >= DWELL - 1e-9) {
        if (goAround) {
          S.td = false;
          S.idx = S.list.indexOf(gaBack) - 1;
          enter("go_around", extraPhase("go_around"));
        } else if (again) { S.td = false; S.down = []; go(iTo); }
        else if (over) skipTo(over);
        else go(S.idx + (skipRunup ? 2 : 1));
      }
    } else S.gateT = 0;
    if (!S.over) diffCriteria();
    return out.splice(0);
  }

  // ---- the walk-around, the securing, the checklist's own taps
  const grounded = () => !!snap && onGround() && !running() && gs() < STOP;
  function refuse(what, why) { ev("refused", { what, why }); return out.splice(0); }
  function walk(point) {
    out.length = 0;
    if (!W.points.includes(point)) throw new Error(`mission: unknown walk-around point ${point}`);
    if (S.over || !grounded()) return refuse(point, "not_on_ground");
    if (!S.walk.seen.includes(point)) S.walk.seen.push(point);
    const items = S.walk.covers.filter((c) => itemDef(c).at === point);
    if (S.walk.defect && !S.walk.fixed && itemDef(S.walk.defect).at === point) items.push(S.walk.defect);
    ev("walk_seen", { point, items });
    return out.splice(0);
  }
  function fix(item) {
    out.length = 0;
    const d = itemDef(item);
    if (!d) throw new Error(`mission: unknown walk-around item ${item}`);
    if (S.over || !grounded()) return refuse(item, "not_on_ground");
    if (!S.walk.seen.includes(d.at)) return refuse(item, "not_seen");
    if (S.walk.covers.includes(item)) S.walk.covers = S.walk.covers.filter((c) => c !== item);
    else if (S.walk.defect === item && !S.walk.fixed) S.walk.fixed = true;
    else return refuse(item, "nothing_to_fix");
    ev("item_fixed", { item });
    effects();
    return out.splice(0);
  }
  function board() {
    out.length = 0;
    if (S.over || S.cur !== "preflight") return refuse("board", "not_preflight");
    if (!W.points.every((p) => S.walk.seen.includes(p))) return refuse("board", "walk_not_done");
    S.walk.boarded = true;
    ev("boarded", {});
    return out.splice(0);
  }
  function install(item) {
    out.length = 0;
    if (!W.install.includes(item)) throw new Error(`mission: ${item} is not put back at the securing`);
    if (S.over || S.cur !== "secure" || !grounded()) return refuse(item, "not_secure");
    if (!S.walk.installed.includes(item)) S.walk.installed.push(item);
    ev("item_installed", { item });
    return out.splice(0);
  }
  function current() {
    const open = ck.openLists();
    const order = open.filter((l) => /^em_/.test(l)).reverse().concat(open.filter((l) => !/^em_/.test(l)));
    for (const l of order) {
      const s = ck.state(l);
      // the runner's cursor (its first automatic item not done) before an unticked manual item: manual items never block
      // the list (ق151), so the cursor is what the pilot has to do next; the manual ones left when no automatic one is
      const id = s.cursor || s.current;
      if (!id) continue;
      const it = structureItem(l, id);
      return { list: l, item: id, control: it && it.controls && it.controls.length ? it.controls[0] : null, auto: !!(it && it.expect), now: (s.items.find((x) => x.id === id) || {}).now ?? null };
    }
    return null;
  }
  const ITEMS = {};
  for (const g of (structure && structure.groups) || []) for (const l of g.lists || []) for (const it of l.items || []) ITEMS[l.id + "/" + it.id] = it;
  const structureItem = (l, i) => ITEMS[l + "/" + i] || null;

  return {
    setup, begin, update, walk, fix, board, install,
    tick: (item, by = "hand") => { out.length = 0; ckEv(ck.tick(item, by)); return out.splice(0); },
    skip: (item) => { out.length = 0; ckEv(ck.skip(item)); return out.splice(0); },
    aid(kind) { if (kind !== "hint" && kind !== "take_me") throw new Error(`mission: unknown aid ${kind}`); S.aids++; return S.aids; },
    current,
    takeMe() { if (!TAKE_ME) return null; const c = current(); if (c && c.control) S.aids++; return c; },
    abort() { out.length = 0; fail("aborted"); return out.splice(0); },
    end() {
      out.length = 0;
      if (S.over) return [];
      if (GRADED && PH.length) return refuse("end", "graded_mission");
      for (const l of ck.openLists()) ckEv(ck.close(l));
      S.over = "done"; S.logbook = logEntry(null, false);
      ev("mission_done", { result: null, logbook: clone(S.logbook) });
      return out.splice(0);
    },
    result: () => (scorer ? scorer.result({ aids: S.aids }) : null),
    logbook: () => (S.over === "done" ? clone(S.logbook) : null),
    live: () => (scorer ? scorer.live() : []),
    edges: () => (scorer ? scorer.edges() : []),
    state() {
      return {
        id: DEF.id, phase: S.cur, phases: S.list.slice(), t: S.t, over: S.over, reason: S.reason, aids: S.aids, aid_level: LEVEL,
        walk: { points: W.points.slice(), seen: S.walk.seen.slice(), covers: S.walk.covers.slice(), fixed: S.walk.fixed, boarded: S.walk.boarded, installed: S.walk.installed.slice() },
        live: scorer ? scorer.live() : [], lists: ck.openLists(), fired: S.fired.slice(), logbook: S.over === "done" ? clone(S.logbook) : null,
        result: S.result ? clone(S.result) : null,
      };
    },
    get def() { return clone(DEF); },
    get defect() { return S.walk.defect; },
    get phase() { return S.cur; },
    get over() { return S.over; },
    get checklist() { return ck; },
    get scorer() { return scorer; },
    serialize: () => ({ v: 1, id: DEF.id, S: clone(S), ck: ck.serialize(), sc: scorer ? scorer.serialize() : null, tm: TM ? TM.serialize() : null }),
    restore(o) {
      if (!isObj(o) || o.v !== 1 || o.id !== DEF.id || !isObj(o.S)) throw new Error("mission: bad state");
      S = clone(o.S);
      ck.restore(o.ck);
      if (scorer) scorer.restore(o.sc);
      TM = null;
      if (isObj(o.tm)) { TM = createFlightTimer({ minAirS: P.v("game.log_min_air_s") }); TM.restore(o.tm); }
    },
  };
}

// the missions file against the catalogue, the checklists, the world and the values (tests): every phase, criterion,
// list, failure, value reference, teleport and unlock exists
export function missionIssues(missions, { P, structure, world, criteria, failures } = {}) {
  const out = [];
  if (!isObj(missions) || !Array.isArray(missions.missions)) return ["missions: no missions"];
  const ids = new Set();
  const lists = new Set(((structure && structure.groups) || []).flatMap((g) => (g.lists || []).map((l) => l.id)));
  const ckPhases = new Set(Object.keys((structure && structure.phases) || {}));
  const refOk = (r, where) => {
    if (typeof r !== "string" || !r.startsWith("v:")) { out.push(`${where}: ${String(r)} is not a v: reference to the values file`); return; }
    try { const v = resolveRef(P, r); if (!Number.isFinite(v)) out.push(`${where}: ${r} is not a number`); } catch (e) { out.push(`${where}: ${e.message}`); }
  };
  for (const [pid, p] of Object.entries(missions.phases || {})) {
    for (const c of p.ck || []) if (!ckPhases.has(c)) out.push(`phases.${pid}: unknown checklist phase ${c}`);
    if (!Array.isArray(p.sc)) out.push(`phases.${pid}: no sc`);
  }
  const W = missions.walkaround || {};
  for (const c of [...(W.covers || []), ...(W.defects || [])]) {
    if (!(W.points || []).includes(c.at)) out.push(`walkaround.${c.id}: unknown point ${c.at}`);
    const e = c.effect;
    if (e && e.fail && failures && !failures.includes(e.fail)) out.push(`walkaround.${c.id}: unknown failure ${e.fail}`);
    if (e && e.armed) { if (failures && !failures.includes(e.armed.fail)) out.push(`walkaround.${c.id}: unknown failure ${e.armed.fail}`); if (e.armed.at && e.armed.at.agl_ft !== undefined) refOk(e.armed.at.agl_ft, `walkaround.${c.id}`); }
  }
  for (const m of missions.missions) {
    const w = `missions.${m.id}`;
    if (!/^[a-z0-9_]+$/.test(m.id || "")) out.push(`${w}: bad id`);
    if (ids.has(m.id)) out.push(`${w}: duplicate id`);
    ids.add(m.id);
    if (!m.title_ar || !m.title_en) out.push(`${w}: title_ar and title_en`);
    const ph = (m.phases || []).map((p) => (typeof p === "string" ? p : p.id));
    for (const p of ph) if (p !== "done" && !(missions.phases || {})[p]) out.push(`${w}: unknown phase ${p}`);
    if (m.graded !== false && ph.length && ph[ph.length - 1] !== "done" && !(m.failures || []).some((f) => f.then && f.then[f.then.length - 1] === "done")) out.push(`${w}: does not end with done`);
    for (const c of m.criteria || []) {
      if (c.startsWith("@")) { if (!(missions.criteria_sets || {})[c.slice(1)]) out.push(`${w}: unknown criteria set ${c}`); continue; }
      if (c === "chk.*") continue;
      if (c.startsWith("chk.")) { if (!lists.has(c.slice(4))) out.push(`${w}: unknown list ${c}`); continue; }
      if (criteria && !criteria[c]) out.push(`${w}: unknown criterion ${c}`);
    }
    for (const f of m.failures || []) {
      if (failures && !failures.includes(f.fail)) out.push(`${w}: unknown failure ${f.fail}`);
      if (f.opens && !lists.has(f.opens)) out.push(`${w}: unknown list ${f.opens}`);
      if (f.at && f.at.agl_ft !== undefined) refOk(f.at.agl_ft, w);
      if (f.at && f.at.after_s !== undefined) refOk(f.at.after_s, w);
      for (const p of f.then || []) if (p !== "done" && !(missions.phases || {})[p]) out.push(`${w}: unknown phase ${p}`);
    }
    if (m.weather && m.weather.wind) { refOk(m.weather.wind.kt, w); if (m.weather.wind.rel_deg !== undefined) refOk(m.weather.wind.rel_deg, w); }
    if (m.cruise_ft !== undefined) refOk(m.cruise_ft, w);
    if (m.start && m.start.teleport && !/^(ramp|cruise_3000|(hold|rwy|final_3nm|downwind)_\w+)$/.test(m.start.teleport)) out.push(`${w}: unknown teleport ${m.start.teleport}`);
    if (m.start && !["cold", "running", "air"].includes(m.start.sys)) out.push(`${w}: start.sys`);
    for (const k of ["dep", "arr"]) if (m[k] && world) { const a = (world.airports || []).find((x) => x.ident === m[k].apt); if (!a) out.push(`${w}: unknown airport ${m[k].apt}`); else if (m[k].rwy && !(a.runways || []).some((r) => (r.ends || []).some((e) => e.id === m[k].rwy))) out.push(`${w}: ${m[k].apt} has no runway ${m[k].rwy}`); }
    for (const l of m.route || []) if (world && l.fix && !(world.intersections || []).some((x) => x.ident === l.fix)) out.push(`${w}: unknown fix ${l.fix}`);
  }
  for (const m of missions.missions) if (m.unlock && !ids.has(m.unlock.after)) out.push(`missions.${m.id}: unlock after unknown ${m.unlock.after}`);
  return out;
}
