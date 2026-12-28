// The pilot's logbook, pure core (Phase 6, M6; decisions ق12, ق21, ق165; docs/flight-contract.md «Phase 6, lane B part 2»).
// Pure: no DOM, no three.js, no JSON import, no Math.random, no Date.now. The page passes the dates (ISO strings), the
// flight model's events and the systems' hour meter; site/v2/flight/logbook.js reads and writes the browser's storage.
//
// Two stores, both written by site/v2/flight/logbook.js only:
//   - the summary, field `flight` of localStorage `birjis-v2-progress` (ق12): per mission the best grade, the attempts, the
//     hours and landings and the stamp; the totals; the last LAST_N flights; the student's name and call sign. common.js
//     syncUp sends the whole progress object and the server keeps only lessons/parts/badges/days (ق21), so the summary is
//     kept under SUMMARY_MAX characters.
//   - the detailed log, local only: `birjis-flight-log` = { v: 1, entries: [{ date, mission, dep, arr, hobbs_h, air_h,
//     landings, grade, points, crashed, stamp, criteria }] }, at most LOG_MAX entries (the oldest go first).
// Hours: the hour meter is the delta of sys.out.eng.hobbs_h (it runs while the engine runs and its WARN feed is in); the air
// time runs from a liftoff event to the next touchdown event of the flight model (sim/gear.js). An air stretch shorter than
// game.log_min_air_s (a bounce, a hop) adds air time but no landing; a landing counts once the flight goes on after it (a
// touch-and-go) or ends without a crash.
// The old app's keys are read here only as raw strings and are never written: atlas-fly-best = { st: stars 0..3, sink: fpm }
// (src/js/168-p8f~per-frame.js flyScore, the best landing of any aircraft), atlas-fly-best-c172 = the same for the Cessna alone,
// birjis-xp = { f, l, m, aw: { key: 1 } } (src/js/140-x_fly_gate~lv.js; aw["c7land:c172"] = a Cessna landing, aw["landac:<key>"] =
// an airliner's landing, aw["land:<time>"] = one landing of any aircraft).

export const LOG_V = 1;
export const LOG_MAX = 200;        // detailed entries kept in birjis-flight-log (the plan, ق21)
export const LAST_N = 10;          // flights in the summary's own short list (ق21)
export const MISSIONS_MAX = 32;    // mission rows the summary holds; a flight of a 33rd mission still counts in the totals
export const SUMMARY_MAX = 8192;   // characters of the summary's JSON at most (it rides in every progress PUT, ق21)
export const CRIT_MAX = 40;        // criteria kept in one detailed entry
export const NAME_MAX = 40;        // characters of the student's name
export const CALL_MAX = 12;        // characters of the student's call sign
export const GRADES = ["S", "A", "B", "C"];   // sim/score.js gradeOf: S best, C last

const ID_RE = /^[a-z0-9_]{1,40}$/;                       // a mission id (data/missions.json)
const APT_RE = /^[A-Z0-9]{2,6}$/;                        // an airport ident (data/world.json)
const DATE_RE = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})?)?$/;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const CALL_RE = /^[A-Z0-9-]{1,12}$/;
const isNum = (x) => typeof x === "number" && Number.isFinite(x);
const isObj = (o) => !!o && typeof o === "object" && !Array.isArray(o);
const r3 = (x) => Math.round(x * 1000) / 1000;
const r1 = (x) => Math.round(x * 10) / 10;
const nonNeg = (x) => isNum(x) && x >= 0;
const count = (x) => Number.isInteger(x) && x >= 0;
const dayOf = (date) => String(date).slice(0, 10);

export const gradeRank = (g) => { const i = GRADES.indexOf(g); return i < 0 ? GRADES.length : i; };
// the better of two (grade, points) pairs: the higher grade, then the higher points; a tie keeps the first
export function better(a, b) {
  if (!a || a.grade == null) return b && b.grade != null ? b : a;
  if (!b || b.grade == null) return a;
  const ra = gradeRank(a.grade), rb = gradeRank(b.grade);
  if (rb < ra) return b;
  if (rb === ra && isNum(b.points) && (!isNum(a.points) || b.points > a.points)) return b;
  return a;
}

// ---- the flight's clock: hour meter, air time, landings ----
// createFlightTimer({ minAirS, t, onGround, hobbs_h }) → { update({ t, hobbs_h, events }), finish(t), asOf(t), times(), serialize(), restore(o) }
//   t, onGround: the flight model's time and whether the aircraft stands on its wheels when the flight starts (an air start
//   begins airborne); hobbs_h: sys.out.eng.hobbs_h then. update(): every frame (or step) with the events drained that frame
//   (sim/loop.js events(): { t, kind } with kind liftoff / touchdown / crash among others). A hour meter that goes back (new
//   systems: «أعد», an air start) starts a new base; only forward movement counts.
export function createFlightTimer({ minAirS, t = 0, onGround = true, hobbs_h = null } = {}) {
  if (!nonNeg(minAirS)) throw new Error("createFlightTimer: minAirS (game.log_min_air_s) is required");
  let S = { t: isNum(t) ? t : 0, ground: !!onGround, seg: onGround ? null : (isNum(t) ? t : 0), air_s: 0, hobbs_h: 0,
    hob: isNum(hobbs_h) ? hobbs_h : null, pending: false, landings: 0, crashed: false, done: false, segments: 0 };
  function closeAir(at) { if (!S.ground && S.seg != null) { const d = Math.max(0, at - S.seg); S.air_s += d; S.ground = true; S.seg = null; S.segments++; return d; } return null; }
  function update({ t: now, hobbs_h: h, events } = {}) {
    if (S.done) return times();
    for (const e of Array.isArray(events) ? events : []) {
      if (!e || typeof e.kind !== "string") continue;
      const et = isNum(e.t) ? e.t : S.t;
      if (e.kind === "liftoff") { if (S.ground && !S.crashed) { S.ground = false; S.seg = et; } }
      else if (e.kind === "touchdown") {
        const d = closeAir(et);
        if (d != null && d >= minAirS - 1e-9) { if (S.pending) S.landings++; S.pending = true; }
      } else if (e.kind === "crash") { closeAir(et); S.crashed = true; S.pending = false; }
      if (et > S.t) S.t = et;
    }
    if (isNum(now) && now > S.t) S.t = now;
    if (isNum(h)) { if (S.hob != null && h >= S.hob) S.hobbs_h += h - S.hob; S.hob = h; }
    return times();
  }
  // the end of the flight (shutdown, «خروج», a crash screen): an air stretch still open counts to `at`, a landing waiting for
  // its confirmation counts unless the flight crashed
  function finish(at) {
    if (S.done) return times();
    const end = isNum(at) ? Math.max(at, S.t) : S.t;
    closeAir(end); S.t = end;
    if (S.pending && !S.crashed) S.landings++;
    S.pending = false; S.done = true;
    return times();
  }
  // the flight as if it ended at `at`, the clock left as it is: what is written while the flight may still go on (the cockpit
  // hidden, the page closed, the logbook opened)
  function asOf(at) { const keep = JSON.stringify(S), x = finish(at); S = JSON.parse(keep); return x; }
  function times() {
    const air = S.air_s + (!S.ground && S.seg != null ? Math.max(0, S.t - S.seg) : 0);
    return { hobbs_h: r3(S.hobbs_h), air_h: r3(air / 3600), air_s: Math.round(air * 10) / 10, landings: S.landings,
      pending: S.pending, crashed: S.crashed, airborne: !S.ground, done: S.done, segments: S.segments };
  }
  return { update, finish, asOf, times, serialize: () => JSON.parse(JSON.stringify(S)), restore(o) { if (isObj(o)) S = { ...S, ...JSON.parse(JSON.stringify(o)) }; } };
}

// ---- one flight → one detailed entry ----
// buildEntry({ date, mission, dep, arr, times, result, stamp }) → the entry, or throws on a bad date / mission id
//   times: createFlightTimer().finish(t) (hobbs_h, air_h, landings, crashed); result: sim/score.js result() or null (free
//   flight): { points, grade, criteria: [{ id, pass, deducted, measured, limit, rule_id }] }; stamp: the mission's stamp
//   was earned (the mission module decides: passed and the aircraft secured, plan §5).
export function buildEntry({ date, mission, dep = null, arr = null, times, result = null, stamp = false } = {}) {
  if (typeof date !== "string" || !DATE_RE.test(date)) throw new Error("buildEntry: date must be an ISO date string");
  if (typeof mission !== "string" || !ID_RE.test(mission)) throw new Error("buildEntry: bad mission id");
  const tm = isObj(times) ? times : {};
  const grade = result && GRADES.includes(result.grade) ? result.grade : null;
  const points = result && isNum(result.points) ? Math.max(0, Math.min(100, Math.round(result.points))) : null;
  const num = (x) => (isNum(x) ? r1(x) : Array.isArray(x) && x.length === 2 && x.every(isNum) ? x.map(r1) : null);
  const criteria = (result && Array.isArray(result.criteria) ? result.criteria : []).filter((c) => isObj(c) && typeof c.id === "string" && /^[a-z0-9_.*]{1,40}$/.test(c.id))
    .slice(0, CRIT_MAX).map((c) => {   // { id, pass, ded, val, lim, rule }, a field at its default left out (pass true, ded 0, no value, rule "ok")
      const o = { id: c.id }, ded = isNum(c.deducted) ? Math.max(0, Math.round(c.deducted)) : 0, val = num(c.measured), lim = num(c.limit);
      const rule = typeof c.rule_id === "string" && /^[a-z_]{1,30}$/.test(c.rule_id) ? c.rule_id : null;
      if (c.pass === false) o.pass = false; if (ded) o.ded = ded; if (val != null) o.val = val; if (lim != null) o.lim = lim; if (rule && rule !== "ok") o.rule = rule;
      return o; });
  return {
    date, mission, dep: typeof dep === "string" && APT_RE.test(dep) ? dep : null, arr: typeof arr === "string" && APT_RE.test(arr) ? arr : null,
    hobbs_h: nonNeg(tm.hobbs_h) ? r3(tm.hobbs_h) : 0, air_h: nonNeg(tm.air_h) ? r3(tm.air_h) : 0,
    landings: count(tm.landings) ? tm.landings : 0, grade, points, crashed: !!tm.crashed, stamp: !!stamp && !tm.crashed, criteria,
  };
}

// ---- the summary (birjis-v2-progress.flight) ----
export function emptySummary() { return { v: LOG_V, missions: {}, total: { n: 0, hobbs_h: 0, air_h: 0, landings: 0 }, last: [] }; }
const lastOf = (e) => ({ date: dayOf(e.date), mission: e.mission, grade: e.grade, hobbs_h: e.hobbs_h, air_h: e.air_h, landings: e.landings, ...(e.stamp ? { stamp: true } : {}), ...(e.crashed ? { crashed: true } : {}) });
// addFlight(summary, entry, prev) → a new summary (the old one is not changed); null summary = a new one
//   prev: the entry the same flight was written with before it went on (a free flight; a graded one is over when it is written):
//   its row in `last` is replaced and the sums take the difference, the flight not counted again. No such row there = a new flight
export function addFlight(summary, entry, prev = null) {
  const s = JSON.parse(JSON.stringify(summary && checkSummary(summary) ? summary : emptySummary()));
  const e = entry, row = prev ? JSON.stringify(lastOf(prev)) : null, at = row ? s.last.findIndex((l) => JSON.stringify(l) === row) : -1;
  const was = at < 0 ? { n: 0, hobbs_h: 0, air_h: 0, landings: 0 } : { ...prev, n: 1 };
  const sum = (o) => {
    o.n += 1 - was.n; o.landings = Math.max(0, o.landings + e.landings - was.landings);
    for (const k of ["hobbs_h", "air_h"]) o[k] = Math.max(0, r3(o[k] + e[k] - was[k]));
  };
  sum(s.total);
  let m = s.missions[e.mission];
  if (!m && Object.keys(s.missions).length < MISSIONS_MAX) m = s.missions[e.mission] = { best: null, points: null, n: 0, hobbs_h: 0, air_h: 0, landings: 0 };
  if (m) {
    sum(m);
    const b = better({ grade: m.best, points: m.points }, { grade: e.grade, points: e.points });
    m.best = b.grade ?? null; m.points = b.grade != null && isNum(b.points) ? b.points : null;
    if (e.stamp && !m.stamp) m.stamp = dayOf(e.date);
  }
  if (at < 0) s.last = [lastOf(e), ...s.last].slice(0, LAST_N); else s.last[at] = lastOf(e);
  while (JSON.stringify(s).length > SUMMARY_MAX && s.last.length > 1) s.last.pop();
  return s;
}
export function setStudent(summary, { name, call } = {}) {
  const s = JSON.parse(JSON.stringify(summary && checkSummary(summary) ? summary : emptySummary()));
  const nm = typeof name === "string" ? name.replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, NAME_MAX) : "";
  const cs = typeof call === "string" ? call.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, CALL_MAX) : "";
  if (nm || cs) s.student = { ...(nm ? { name: nm } : {}), ...(cs ? { call: cs } : {}) }; else delete s.student;
  return s;
}
// the shapes, checked strictly: a stored value that does not pass is «corrupt» and is never written over
const gradeOk = (g) => g === null || GRADES.includes(g);
const pointsOk = (p) => p === null || (isNum(p) && p >= 0 && p <= 100);
export function checkSummary(s) {
  if (!isObj(s) || s.v !== LOG_V || !isObj(s.missions) || !isObj(s.total) || !Array.isArray(s.last)) return false;
  const t = s.total; if (!count(t.n) || !nonNeg(t.hobbs_h) || !nonNeg(t.air_h) || !count(t.landings)) return false;
  const ids = Object.keys(s.missions); if (ids.length > MISSIONS_MAX) return false;
  for (const id of ids) { const m = s.missions[id];
    if (!ID_RE.test(id) || !isObj(m) || !gradeOk(m.best) || !pointsOk(m.points) || !count(m.n) || !nonNeg(m.hobbs_h) || !nonNeg(m.air_h) || !count(m.landings)) return false;
    if (m.stamp !== undefined && !(typeof m.stamp === "string" && DAY_RE.test(m.stamp))) return false; }
  if (s.last.length > LAST_N) return false;
  for (const l of s.last) if (!isObj(l) || !DAY_RE.test(String(l.date)) || !ID_RE.test(String(l.mission)) || !gradeOk(l.grade) || !nonNeg(l.hobbs_h) || !nonNeg(l.air_h) || !count(l.landings)) return false;
  if (s.student !== undefined) { const st = s.student;
    if (!isObj(st) || (st.name !== undefined && !(typeof st.name === "string" && st.name.length <= NAME_MAX)) || (st.call !== undefined && !(typeof st.call === "string" && CALL_RE.test(st.call)))) return false; }
  return JSON.stringify(s).length <= SUMMARY_MAX;
}
// ---- the detailed log (birjis-flight-log) ----
export function emptyLog() { return { v: LOG_V, entries: [] }; }
export function checkEntry(e) {
  return isObj(e) && typeof e.date === "string" && DATE_RE.test(e.date) && typeof e.mission === "string" && ID_RE.test(e.mission)
    && (e.dep === null || APT_RE.test(String(e.dep))) && (e.arr === null || APT_RE.test(String(e.arr)))
    && nonNeg(e.hobbs_h) && nonNeg(e.air_h) && count(e.landings) && gradeOk(e.grade) && pointsOk(e.points ?? null)
    && Array.isArray(e.criteria) && e.criteria.length <= CRIT_MAX && e.criteria.every((c) => isObj(c) && typeof c.id === "string");
}
export function checkLog(o) { return isObj(o) && o.v === LOG_V && Array.isArray(o.entries) && o.entries.length <= LOG_MAX && o.entries.every(checkEntry); }
// addEntry(log, entry, prev): prev as for addFlight, the same flight's entry replaced in its place
export function addEntry(log, entry, prev = null) {
  const l = log && checkLog(log) ? log : emptyLog();
  const row = prev ? JSON.stringify(prev) : null, at = row ? l.entries.findIndex((x) => JSON.stringify(x) === row) : -1;
  return { v: LOG_V, entries: at < 0 ? [...l.entries, entry].slice(-LOG_MAX) : l.entries.map((x, i) => (i === at ? entry : x)) };
}

// ---- reading a stored string ----
// parseStored(raw, check) → { state: "empty" | "ok" | "corrupt", value }: raw is what storage.getItem gave (null = no key)
export function parseStored(raw, check) {
  if (raw == null) return { state: "empty", value: null };
  let v; try { v = JSON.parse(raw); } catch { return { state: "corrupt", value: null }; }
  if (!check(v)) return { state: "corrupt", value: null };
  return { state: "ok", value: v };
}
// the flight summary inside the progress object's string: { progress: state of the whole key, flight: state of the field }
export function parseProgress(raw) {
  if (raw == null) return { progress: "empty", flight: "empty", obj: null, value: null };
  let p; try { p = JSON.parse(raw); } catch { return { progress: "corrupt", flight: "empty", obj: null, value: null }; }
  if (!isObj(p)) return { progress: "corrupt", flight: "empty", obj: null, value: null };
  if (p.flight === undefined) return { progress: "ok", flight: "empty", obj: p, value: null };
  return checkSummary(p.flight) ? { progress: "ok", flight: "ok", obj: p, value: p.flight } : { progress: "ok", flight: "corrupt", obj: p, value: null };
}

// ---- the old app's rows («من التطبيق القديم»), read only ----
// legacyRows({ flyBestC172, flyBest, xp }) → [{ id, ... }]: raw strings of atlas-fly-best-c172, atlas-fly-best and birjis-xp (null when
// absent); a key that does not parse or does not have the old app's shape gives no row (and is never written).
// Only the Cessna's rows (the owner, 2026-12-23: the site shows the Cessna alone). atlas-fly-best and the land: marks mix every
// aircraft of the old app, so they are shown only when the marks say that all of this device's landings were the Cessna's: a
// c7land: mark and no landac: one (landac: = an airliner's landing).
export function legacyRows({ flyBestC172 = null, flyBest = null, xp = null } = {}) {
  const rows = [];
  let aw = {};
  try { const x = xp == null ? null : JSON.parse(xp); if (isObj(x) && isObj(x.aw)) aw = x.aw; } catch { /* ignored */ }
  const has = (pre) => Object.keys(aw).some((k) => k.startsWith(pre) && aw[k]);
  const onlyCessna = has("c7land:") && !has("landac:");
  const best = (raw) => {
    try {
      const b = raw == null ? null : JSON.parse(raw);
      return isObj(b) && Number.isInteger(b.st) && b.st >= 0 && b.st <= 3 && isNum(b.sink) && b.sink >= 0 && b.sink < 1e5
        ? { id: "old_best_landing", stars: b.st, sink_fpm: Math.round(b.sink) } : null;
    } catch { return null; }   // a corrupt old key gives no row
  };
  const b = best(flyBestC172) || (onlyCessna ? best(flyBest) : null);
  if (b) rows.push(b);
  if (aw["c7land:c172"]) rows.push({ id: "old_cessna_landing" });
  const n = onlyCessna ? Object.keys(aw).filter((k) => k.startsWith("land:") && aw[k]).length : 0;
  if (n > 0) rows.push({ id: "old_landings", n });
  return rows;
}
