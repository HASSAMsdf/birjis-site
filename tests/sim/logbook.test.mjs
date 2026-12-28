// node --test tests/sim/ : the pilot's logbook (Phase 6, M6; decisions ق12, ق21, ق165). The pure core sim/logbook.js (the
// flight's clock from the flight model's events and the hour meter, one entry per flight, the summary, the shapes, the old
// app's rows) and the storage site/v2/flight/logbook.js on a fake storage (a corrupt key is never written over, an old key is
// never written, the log keeps 200 entries, the summary stays small enough to ride in every progress PUT), and the HTML view.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createFlightTimer, buildEntry, addFlight, addEntry, emptySummary, emptyLog, checkSummary, checkLog, setStudent, legacyRows,
  parseProgress, better, LOG_MAX, LAST_N, MISSIONS_MAX, SUMMARY_MAX, GRADES } from "../../sim/logbook.js";
import { createLogbook, notSavedText, PROGRESS_KEY, LOG_KEY, OLD_KEYS } from "../../site/v2/flight/logbook.js";
import { logbookHTML } from "../../site/v2/flight/logbook_view.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const P = makeParams(JSON.parse(fs.readFileSync(ROOT + "data/c172s-training-values.json", "utf8")));
const MIN_AIR = P.v("game.log_min_air_s");
const lo = (t) => ({ t, kind: "liftoff", wheel: "nose" });
const td = (t, wheel = "main_l") => ({ t, kind: "touchdown", wheel, sink_fps: 2 });
const crash = (t) => ({ t, kind: "crash", cause: "terrain" });

// a fake localStorage that records every write and can refuse them
function fakeStorage(init = {}, { throwOnSet = false, throwOnGet = false } = {}) {
  const m = new Map(Object.entries(init)), writes = [], removes = [];
  return { writes, removes, map: m,
    getItem(k) { if (throwOnGet) throw new Error("denied"); return m.has(k) ? m.get(k) : null; },
    setItem(k, v) { if (throwOnSet) throw new Error("QuotaExceededError"); writes.push(k); m.set(k, String(v)); },
    removeItem(k) { removes.push(k); m.delete(k); } };
}
const flightOf = (o = {}) => ({ date: "2026-12-21T10:00:00.000Z", mission: "pattern", dep: "XSDR", arr: "XSDR",
  times: { hobbs_h: 0.42, air_h: 0.3, landings: 1, crashed: false }, result: { points: 90, grade: "A", criteria: [{ id: "pattern_alt", pass: false, deducted: 10, measured: 1800.94, limit: [1500, 1700], rule_id: "out_of_band", acs_id: "acs.pattern_alt_ft" }] }, stamp: true, ...o });

test("the logbook's game row and the pure module", () => {
  const r = P.entry("game.log_min_air_s");
  assert.equal(r.source, "قيمة لعبة"); assert.equal(r.sourceUrl, ""); assert.equal(r.verified, false); assert.match(r.condition, /[؀-ۿ]/);
  assert.ok(MIN_AIR > 0);
  const src = fs.readFileSync(ROOT + "sim/logbook.js", "utf8").replace(/\/\/[^\n]*/g, "");
  assert.equal([...src.matchAll(/^\s*import\s/gm)].length, 0, "sim/logbook.js imports nothing");
  for (const bad of ["Math.random", "Date.now", "new Date", "performance.now", "document.", "window.", "localStorage"]) assert.ok(!src.includes(bad), bad);
});

test("the flight's clock: air time between liftoff and touchdown, bounces, touch-and-go, crash, air start", () => {
  // a pattern: liftoff at 40 s, touchdown at 400 s (three wheels), stop
  let k = createFlightTimer({ minAirS: MIN_AIR, t: 0, onGround: true, hobbs_h: 1250 });
  k.update({ t: 40, hobbs_h: 1250.01, events: [lo(40)] });
  assert.equal(k.times().airborne, true);
  k.update({ t: 400, hobbs_h: 1250.11, events: [td(400), td(400.05, "main_r"), td(401, "nose")] });
  let x = k.times(); assert.equal(x.air_s, 360); assert.equal(x.landings, 0, "a landing waits for the flight to go on or end"); assert.equal(x.pending, true);
  x = k.finish(520); assert.equal(x.landings, 1); assert.equal(x.air_h, Math.round(360 / 3600 * 1000) / 1000); assert.equal(x.hobbs_h, 0.11);
  // a bounce after the touchdown: still one landing; a hop at the takeoff: none
  k = createFlightTimer({ minAirS: MIN_AIR });
  k.update({ events: [lo(10), td(10 + MIN_AIR / 2), lo(15), td(300), lo(300.5), td(302)] });
  assert.equal(k.finish(400).landings, 1);
  // a touch-and-go: two landings
  k = createFlightTimer({ minAirS: MIN_AIR });
  k.update({ events: [lo(10), td(300), lo(320), td(600)] });
  assert.equal(k.times().landings, 1); assert.equal(k.finish(700).landings, 2); assert.equal(k.times().air_s, 290 + 280);
  // a crash at the touchdown: no landing; a crash in the air closes the air time
  k = createFlightTimer({ minAirS: MIN_AIR });
  k.update({ events: [lo(10), td(300), crash(300)] });
  assert.deepEqual([k.finish(301).landings, k.times().crashed], [0, true]);
  k = createFlightTimer({ minAirS: MIN_AIR });
  k.update({ events: [lo(10), crash(100)] });
  x = k.finish(200); assert.equal(x.air_s, 90); assert.equal(x.landings, 0);
  // an air start (the final): airborne from the start, one landing
  k = createFlightTimer({ minAirS: MIN_AIR, t: 5, onGround: false });
  k.update({ t: 125, events: [td(125)] });
  x = k.finish(200); assert.equal(x.air_s, 120); assert.equal(x.landings, 1);
  // exit in the air: the air time runs to the end, no landing
  k = createFlightTimer({ minAirS: MIN_AIR });
  k.update({ events: [lo(10)] }); x = k.finish(70); assert.deepEqual([x.air_s, x.landings, x.airborne], [60, 0, false]);
  // the hour meter: only forward; new systems (it goes back to the start value) begin a new base
  k = createFlightTimer({ minAirS: MIN_AIR, hobbs_h: 1250 });
  for (const h of [1250.05, 1250.1, 1250, 1250.02, 1250.02]) k.update({ hobbs_h: h });
  assert.equal(k.times().hobbs_h, 0.12);
  // serialize/restore gives the same clock
  const a = createFlightTimer({ minAirS: MIN_AIR }); a.update({ events: [lo(10), td(300)] });
  const b = createFlightTimer({ minAirS: MIN_AIR }); b.restore(a.serialize());
  assert.deepEqual(b.finish(400), a.finish(400));
  assert.throws(() => createFlightTimer({}), /minAirS/);
});

test("one flight → one entry: the shapes, the criteria compacted, a crash earns no stamp", () => {
  const e = buildEntry(flightOf());
  assert.deepEqual(Object.keys(e), ["date", "mission", "dep", "arr", "hobbs_h", "air_h", "landings", "grade", "points", "crashed", "stamp", "criteria"]);
  assert.deepEqual(e.criteria, [{ id: "pattern_alt", pass: false, ded: 10, val: 1800.9, lim: [1500, 1700], rule: "out_of_band" }]);
  assert.equal(e.grade, "A"); assert.equal(e.points, 90); assert.equal(e.stamp, true);
  assert.equal(buildEntry(flightOf({ times: { hobbs_h: 0.2, air_h: 0.1, landings: 0, crashed: true } })).stamp, false);
  const f = buildEntry(flightOf({ result: null, dep: "nope", arr: "<b>", mission: "free" }));
  assert.deepEqual([f.grade, f.points, f.dep, f.arr, f.criteria.length], [null, null, null, null, 0]);
  assert.throws(() => buildEntry(flightOf({ date: 12 })), /date/);
  assert.throws(() => buildEntry(flightOf({ mission: "<script>" })), /mission/);
  assert.equal(buildEntry(flightOf({ result: { grade: "Z", points: 300 } })).grade, null);
  assert.equal(buildEntry(flightOf({ result: { grade: "S", points: 300 } })).points, 100);
  // a passing criterion keeps only what is not a default
  assert.deepEqual(buildEntry(flightOf({ result: { grade: "S", points: 100, criteria: [{ id: "takeoff_vy", pass: true, deducted: 0, measured: 76.43, limit: [68.9, 83.9], rule_id: "ok" }, { id: "brake_check", pass: true, deducted: 0, measured: null, limit: null, rule_id: "ok" }] } })).criteria,
    [{ id: "takeoff_vy", val: 76.4, lim: [68.9, 83.9] }, { id: "brake_check" }]);
});

test("the summary: best grade, attempts, hours, the first stamp, the last ten, the caps and the size", () => {
  assert.deepEqual(better({ grade: "B", points: 75 }, { grade: "A", points: 85 }), { grade: "A", points: 85 });
  assert.deepEqual(better({ grade: "A", points: 90 }, { grade: "A", points: 85 }), { grade: "A", points: 90 });
  assert.deepEqual(better({ grade: null, points: null }, { grade: "C", points: 10 }), { grade: "C", points: 10 });
  let s = emptySummary();
  const before = JSON.stringify(s);
  s = addFlight(s, buildEntry(flightOf({ result: { grade: "B", points: 72, criteria: [] }, stamp: false, date: "2026-12-20T09:00:00Z" })));
  assert.equal(JSON.stringify(emptySummary()), before, "addFlight does not change its argument");
  s = addFlight(s, buildEntry(flightOf()));
  s = addFlight(s, buildEntry(flightOf({ result: { grade: "C", points: 40, criteria: [] }, date: "2026-12-22T09:00:00Z" })));
  const m = s.missions.pattern;
  assert.deepEqual({ best: m.best, points: m.points, n: m.n, stamp: m.stamp, landings: m.landings }, { best: "A", points: 90, n: 3, stamp: "2026-12-21", landings: 3 });
  assert.equal(m.hobbs_h, 1.26); assert.equal(s.total.n, 3); assert.equal(s.last[0].date, "2026-12-22");
  assert.ok(checkSummary(s));
  // the worst case: MISSIONS_MAX missions with long ids and big numbers, the last ten, a student: under SUMMARY_MAX
  let w = setStudent(emptySummary(), { name: "ط".repeat(80), call: "yi-abc-1234567" });
  assert.equal(w.student.name.length, 40); assert.equal(w.student.call, "YI-ABC-12345");
  for (let i = 0; i < MISSIONS_MAX + 5; i++) w = addFlight(w, buildEntry(flightOf({ mission: `mission_with_a_long_name_${String(i).padStart(3, "0")}`, times: { hobbs_h: 123.456, air_h: 99.999, landings: 7 }, result: { grade: "S", points: 100 } })));
  for (let i = 0; i < 400; i++) w = addFlight(w, buildEntry(flightOf({ mission: "mission_with_a_long_name_000", times: { hobbs_h: 123.456, air_h: 99.999, landings: 7 } })));
  assert.equal(Object.keys(w.missions).length, MISSIONS_MAX, "a 33rd mission adds no row");
  assert.equal(w.total.n, MISSIONS_MAX + 5 + 400, "but every flight counts in the totals");
  assert.ok(w.last.length <= LAST_N && w.last.length >= 1);
  const size = JSON.stringify(w).length;
  assert.ok(size <= SUMMARY_MAX, `summary ${size} chars ≤ ${SUMMARY_MAX}`);
  assert.ok(checkSummary(w));
  // the progress PUT that common.js syncUp sends: the whole object, the flight field a small part of it
  const put = JSON.stringify({ lessons: {}, parts: [], badges: [], days: [], flight: w });
  assert.ok(put.length < SUMMARY_MAX + 100, `progress body ${put.length} chars`);
  // shapes that are refused
  for (const bad of [null, [], { v: 2, missions: {}, total: {}, last: [] }, { ...emptySummary(), total: { n: -1, hobbs_h: 0, air_h: 0, landings: 0 } },
    { ...emptySummary(), missions: { "Bad Id": { best: null, points: null, n: 0, hobbs_h: 0, air_h: 0, landings: 0 } } },
    { ...emptySummary(), missions: { x: { best: "Q", points: null, n: 0, hobbs_h: 0, air_h: 0, landings: 0 } } },
    { ...emptySummary(), last: Array(LAST_N + 1).fill({ date: "2026-12-21", mission: "x", grade: null, hobbs_h: 0, air_h: 0, landings: 0 }) }])
    assert.equal(checkSummary(bad), false, JSON.stringify(bad).slice(0, 80));
});

test("the detailed log keeps the newest 200 entries", () => {
  let l = emptyLog();
  for (let i = 0; i < LOG_MAX + 25; i++) l = addEntry(l, buildEntry(flightOf({ date: `2026-12-21T10:${String(i % 60).padStart(2, "0")}:00Z`, times: { hobbs_h: i / 1000, air_h: 0, landings: 0 } })));
  assert.equal(l.entries.length, LOG_MAX); assert.equal(l.entries[0].hobbs_h, 25 / 1000); assert.ok(checkLog(l));
  assert.equal(checkLog({ v: 1, entries: [{ date: "x" }] }), false);
});

// the cockpit written to the logbook while its flight may still go on (hidden by the app, the page closed, the list opened)
test("asOf: the flight as if it ended now, the clock going on: a landing is counted once and an air stretch is not cut", () => {
  const k = createFlightTimer({ minAirS: MIN_AIR, hobbs_h: 1250 });
  k.update({ t: 40, hobbs_h: 1250.01, events: [lo(40)] });
  const half = k.asOf(40 + MIN_AIR / 2);
  assert.deepEqual([half.air_s, half.landings, half.done], [MIN_AIR / 2, 0, true]);
  assert.deepEqual([k.times().airborne, k.times().done], [true, false], "the clock is as it was");
  k.update({ t: 400, hobbs_h: 1250.1, events: [td(400)] });
  assert.equal(k.asOf(400).landings, 1); assert.equal(k.asOf(401).landings, 1);
  assert.deepEqual([k.times().landings, k.times().pending], [0, true], "asked twice, still the one landing that waits");
  k.update({ t: 700, hobbs_h: 1250.2, events: [lo(420), td(700)] });
  const end = k.finish(710);
  assert.deepEqual([end.landings, end.air_s, end.hobbs_h], [2, 360 + 280, 0.2]);
  assert.deepEqual(k.asOf(900), end, "ended is ended");
});

test("one flight written again as it goes on: one entry with its newest numbers, never counted twice", () => {
  const st = fakeStorage(), lb = createLogbook({ storage: st, P });
  const free = (hobbs_h, air_h, landings, min = 0, crashed = false) => ({ date: `2026-12-21T10:${String(min).padStart(2, "0")}:00.000Z`, mission: "free", dep: "XSDR", arr: "XSDR", times: { hobbs_h, air_h, landings, crashed }, result: null, stamp: false });
  lb.record(flightOf());
  const r1 = lb.record(free(0.1, 0.05, 0, 1)), r2 = lb.record(free(0.3, 0.2, 1, 9), r1);
  let b = lb.read();
  assert.deepEqual([b.summary.total.n, b.summary.total.hobbs_h, b.summary.total.air_h, b.summary.total.landings], [2, 0.72, 0.5, 2]);
  assert.deepEqual([b.summary.missions.free.n, b.summary.missions.free.hobbs_h, b.summary.missions.free.landings], [1, 0.3, 1]);
  assert.deepEqual(b.summary.last.map((x) => [x.mission, x.hobbs_h]), [["free", 0.3], ["pattern", 0.42]]);
  assert.deepEqual(b.entries.map((e) => [e.mission, e.hobbs_h, e.landings]), [["pattern", 0.42, 1], ["free", 0.3, 1]]);
  // a crash after it was written: the landing that waited for its confirmation is taken back
  const r3 = lb.record(free(0.31, 0.21, 0, 10, true), r2);
  b = lb.read();
  assert.deepEqual([b.summary.total.n, b.summary.total.landings, b.entries.length, b.entries[1].crashed], [2, 1, 2, true]);
  // another flight in between (another tab): it stays, the first one is still the one changed
  lb.record(free(0.05, 0, 0, 20));
  lb.record(free(0.4, 0.3, 0, 30, true), r3);
  b = lb.read();
  assert.deepEqual(b.entries.map((e) => e.hobbs_h), [0.42, 0.4, 0.05]);
  assert.deepEqual([b.summary.total.n, b.summary.total.hobbs_h], [3, 0.87]);
  assert.ok(checkSummary(b.summary)); assert.ok(checkLog(JSON.parse(st.map.get(LOG_KEY))));
  // what a place did not take the first time is a new flight there, not a change of an equal one; emptied since, it is written whole
  const full = { summary: { ok: false, why: "storage" }, log: { ok: false, why: "storage" } };
  const st2 = fakeStorage(), lb2 = createLogbook({ storage: st2, P });
  const x = lb2.record(free(0.1, 0, 0));
  assert.equal(lb2.record(free(0.1, 0, 0), { ...x, ...full }).summary.ok, true);
  assert.deepEqual([lb2.read().summary.total.n, lb2.read().entries.length], [2, 2]);
  st2.map.clear();
  lb2.record(free(0.2, 0, 0), x);
  assert.deepEqual([lb2.read().summary.total.n, lb2.read().summary.total.hobbs_h, lb2.read().entries.length], [1, 0.2, 1]);
});

test("storage: record writes the summary into the progress object and the log; other fields and old keys are untouched", () => {
  const prog = { lessons: { E001: { done: true, score: 80, at: 1 } }, parts: ["cowl"], badges: ["first_lesson"], days: ["2026-12-01"], extra: 7 };
  const st = fakeStorage({ [PROGRESS_KEY]: JSON.stringify(prog), [OLD_KEYS.flyBest]: '{"st":2,"sink":243.6}', [OLD_KEYS.xp]: JSON.stringify({ f: 40, l: 20, m: 30, aw: { "c7land:c172": 1, "land:1700000000000": 1, "land:1700000001000": 1, "lesson:E001": 1 } }) });
  const lb = createLogbook({ storage: st, P });
  const r = lb.record(flightOf());
  assert.deepEqual([r.summary.ok, r.log.ok], [true, true]);
  const saved = JSON.parse(st.map.get(PROGRESS_KEY));
  for (const k of Object.keys(prog)) assert.deepEqual(saved[k], prog[k], `progress.${k} kept`);
  assert.equal(saved.flight.missions.pattern.best, "A");
  assert.equal(JSON.parse(st.map.get(LOG_KEY)).entries.length, 1);
  assert.deepEqual([...new Set(st.writes)].sort(), [LOG_KEY, PROGRESS_KEY].sort(), "only the two new places are written");
  assert.deepEqual(st.removes, []);
  const b = lb.read();
  assert.deepEqual(b.state, { progress: "ok", flight: "ok", log: "ok" });
  assert.deepEqual(b.legacy, [{ id: "old_best_landing", stars: 2, sink_fpm: 244 }, { id: "old_cessna_landing" }, { id: "old_landings", n: 2 }]);
  assert.ok(lb.setStudent({ name: "سارة", call: "yi-sdr" }));
  assert.deepEqual(lb.read().summary.student, { name: "سارة", call: "YI-SDR" });
  // the timer with the values file's bounce limit
  const k = lb.timer({ t: 0, onGround: true }); k.update({ events: [lo(1), td(1 + MIN_AIR - 0.5), lo(5), td(100)] });
  assert.equal(k.finish(110).landings, 1);
  // a missing progress key: a new object in common.js's shape
  const st2 = fakeStorage(); createLogbook({ storage: st2, P }).record(flightOf());
  const p2 = JSON.parse(st2.map.get(PROGRESS_KEY));
  assert.deepEqual([p2.lessons, p2.parts, p2.badges, p2.days], [{}, [], [], []]); assert.ok(checkSummary(p2.flight));
});

test("storage: a corrupt key is ignored and never written over; a refusing storage does not throw", () => {
  const badProg = "{not json", badLog = '{"v":1,"entries":[{"date":"oops"}]}';
  const st = fakeStorage({ [PROGRESS_KEY]: badProg, [LOG_KEY]: badLog, [OLD_KEYS.flyBest]: "nope{", [OLD_KEYS.xp]: "[1,2]" });
  const lb = createLogbook({ storage: st, P });
  const r = lb.record(flightOf());
  assert.deepEqual([r.summary.ok, r.summary.why, r.log.ok, r.log.why], [false, "progress_corrupt", false, "log_corrupt"]);
  assert.equal(st.map.get(PROGRESS_KEY), badProg); assert.equal(st.map.get(LOG_KEY), badLog); assert.deepEqual(st.writes, []);
  const b = lb.read();
  assert.deepEqual(b.state, { progress: "corrupt", flight: "empty", log: "corrupt" }); assert.deepEqual(b.legacy, []); assert.equal(b.summary.total.n, 0);
  assert.equal(lb.setStudent({ name: "x" }), false);
  // a good progress object with a broken flight field: the field is left as it is; the log is still written
  const badFlight = JSON.stringify({ lessons: {}, parts: [], badges: [], days: [], flight: { v: 1, missions: "x" } });
  const st2 = fakeStorage({ [PROGRESS_KEY]: badFlight });
  const r2 = createLogbook({ storage: st2, P }).record(flightOf());
  assert.deepEqual([r2.summary.ok, r2.summary.why, r2.log.ok], [false, "flight_corrupt", true]);
  assert.equal(st2.map.get(PROGRESS_KEY), badFlight);
  assert.equal(parseProgress(badFlight).flight, "corrupt");
  // a newer version of the summary (v 2) is not ours to rewrite either
  assert.equal(parseProgress(JSON.stringify({ flight: { ...emptySummary(), v: 2 } })).flight, "corrupt");
  // storage that throws on write (quota) or on read (blocked): no exception, nothing claimed
  const st3 = fakeStorage({}, { throwOnSet: true });
  const r3 = createLogbook({ storage: st3, P }).record(flightOf());
  assert.deepEqual([r3.summary.ok, r3.log.ok], [false, false]);
  // what the player is told (ق205): a refusing storage with its reason, a corrupt one without it, nothing when one place took it
  assert.match(notSavedText(r3), /^تعذّر حفظ الرحلة في دفتر الطيار على هذا الجهاز: .+\.$/);
  assert.equal(notSavedText(r), "تعذّر حفظ الرحلة في دفتر الطيار على هذا الجهاز.");
  assert.deepEqual([notSavedText(r2), notSavedText(null)], ["", ""]);
  const lb4 = createLogbook({ storage: fakeStorage({}, { throwOnGet: true }), P });
  assert.equal(lb4.read().summary.total.n, 0);
  assert.doesNotThrow(() => createLogbook({ storage: null, P }).record(flightOf()));
  // a browser that blocks site storage throws on the property itself (ق205): the default storage is none, the logbook empty
  const had = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { configurable: true, get() { throw new Error("SecurityError"); } });
  try {
    const lb5 = createLogbook({ P });
    assert.equal(lb5.read().summary.total.n, 0);
    assert.deepEqual(lb5.record(flightOf()).summary, { ok: false, why: "storage" });
  } finally { if (had) Object.defineProperty(globalThis, "localStorage", had); else delete globalThis.localStorage; }
});

test("the old app's rows: only their own shapes", () => {
  const CX = '{"aw":{"c7land:c172":1}}', best = { id: "old_best_landing", stars: 3, sink_fpm: 120 };
  assert.deepEqual(legacyRows({ flyBestC172: '{"st":3,"sink":120}' }), [best]);
  for (const bad of ['{"st":4,"sink":1}', '{"st":1.5,"sink":1}', '{"st":1,"sink":-3}', '"x"', "null", "{"]) assert.deepEqual(legacyRows({ flyBestC172: bad }), [], bad);
  // the mixed records of the old app (atlas-fly-best, land:): the Cessna's only when no airliner landed on this device
  assert.deepEqual(legacyRows({ flyBest: '{"st":3,"sink":120}' }), []);
  assert.deepEqual(legacyRows({ flyBest: '{"st":3,"sink":120}', xp: CX }), [best, { id: "old_cessna_landing" }]);
  assert.deepEqual(legacyRows({ flyBest: '{"st":3,"sink":120}', xp: '{"aw":{"c7land:c172":1,"landac:b737":1,"land:1":1,"land:2":1}}' }), [{ id: "old_cessna_landing" }]);
  assert.deepEqual(legacyRows({ flyBestC172: '{"st":3,"sink":120}', flyBest: '{"st":1,"sink":500}', xp: '{"aw":{"c7land:c172":1,"landac:b737":1}}' }), [best, { id: "old_cessna_landing" }]);
  assert.deepEqual(legacyRows({ xp: '{"aw":{"landac:a380":1,"c7land:c172":0}}' }), []);
  assert.deepEqual(legacyRows({ xp: '{"aw":{"c7land:c172":1}}' }), [{ id: "old_cessna_landing" }]);
  assert.deepEqual(legacyRows({}), []);
});

test("the view: Arabic headings, Latin numbers in <bdi dir=ltr>, escaped values, old rows, the corrupt note", () => {
  let s = emptySummary();
  s = addFlight(s, buildEntry(flightOf()));
  s = addFlight(s, buildEntry(flightOf({ mission: "first_takeoff", result: { grade: "S", points: 100 }, stamp: false })));
  s = setStudent(s, { name: "<img src=x onerror=alert(1)>", call: "YI-SDR" });
  const html = logbookHTML({ summary: s, entries: [], legacy: [{ id: "old_best_landing", stars: 2, sink_fpm: 244 }, { id: "old_cessna_landing" }], state: { progress: "ok", flight: "ok", log: "corrupt" } },
    { titles: { pattern: "دورة المطار" }, order: ["first_takeoff", "pattern"] });
  assert.ok(html.includes("دفتر الطيار") && html.includes("من التطبيق القديم") && html.includes("دورة المطار"));
  assert.ok(!html.includes("<img"), "the student's name is escaped");
  assert.ok(html.includes('<bdi dir="ltr">0.8</bdi>'), "the hours, one decimal, Latin, in <bdi dir=ltr>");
  assert.ok(html.includes('<bdi dir="ltr">A</bdi>') && html.includes('<bdi dir="ltr">S</bdi>'));
  assert.ok(html.indexOf('data-mission="first_takeoff"') < html.indexOf('data-mission="pattern"'), "the ladder's order");
  assert.ok(html.includes('مهمة <bdi dir="ltr">first_takeoff</bdi>'), "a mission without a title: its id, Latin");
  assert.ok(html.includes("سجل الرحلات المفصّل") && html.includes("لم يُكتب فوقه"));
  assert.ok(!/[٠-٩]/.test(html), "no Arabic-Indic digits");
  assert.ok(html.includes('<bdi dir="ltr">244</bdi>'));
  // a crosswind mission's name carries its wind (mission_view.js missionName): Latin, isolated
  const wind = logbookHTML({ summary: s, entries: [], legacy: [], state: {} }, { titles: { pattern: "هبوط بريح جانبية 10 kt" } });
  assert.ok(wind.includes('هبوط بريح جانبية <bdi dir="ltr">10 kt</bdi>'));
  const empty = logbookHTML({ summary: emptySummary(), legacy: [], state: {} });
  assert.ok(empty.includes("لم تطر بعد") && !empty.includes("<table"));
  // the stylesheet: logical properties only in the logbook's rules
  const css = fs.readFileSync(ROOT + "site/v2/flight/flight.css", "utf8").split("\n").filter((l) => l.startsWith(".fl-log")).join("\n");
  assert.ok(css.length > 500 && !/(^|[^-])(left|right)\s*:|margin-(left|right)|padding-(left|right)|text-align:\s*(left|right)/.test(css));
  assert.ok(GRADES.every((g) => css.includes(`.fl-log-g-${g.toLowerCase()}`)));
});
