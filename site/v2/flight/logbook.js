// The pilot's logbook in this browser's storage (Phase 6, M6; decisions ق12, ق21, ق165; the pure rules in sim/logbook.js).
//   birjis-v2-progress  field `flight` only: the summary (the other fields belong to common.js and are kept as they are)
//   birjis-flight-log   { v: 1, entries: [...] }: the detailed log, local only, at most LOG_MAX entries
//   atlas-fly-best-c172, atlas-fly-best, birjis-xp: the old app's keys, READ ONLY («من التطبيق القديم» rows); never written, never removed
// Every read and write is in try/catch. A stored value that does not parse or does not have its shape is «corrupt»: it is
// ignored and never written over (the flight still records what it can elsewhere, and read() says which key is corrupt).
// The dates come from the caller (new Date().toISOString() on the page); nothing here reads a clock.
import { createFlightTimer, buildEntry, addFlight, addEntry, setStudent as withStudent, parseStored, parseProgress, checkLog,
  legacyRows, emptySummary, emptyLog, LOG_MAX, LAST_N } from "../../../sim/logbook.js";

export const PROGRESS_KEY = "birjis-v2-progress";
export const LOG_KEY = "birjis-flight-log";
export const OLD_KEYS = { flyBestC172: "atlas-fly-best-c172", flyBest: "atlas-fly-best", xp: "birjis-xp" };
// common.js's empty progress object (progress()): a first write when the key is missing starts from the same shape
const NEW_PROGRESS = () => ({ lessons: {}, parts: [], badges: [], days: [] });

// notSavedText(r) → what the player is told when neither the summary nor the log took the flight of record()'s answer r (ق205);
// "" when one of them did, or when there was nothing to write (r null)
export function notSavedText(r) {
  if (!r || r.summary.ok || r.log.ok) return "";
  return `تعذّر حفظ الرحلة في دفتر الطيار على هذا الجهاز${r.summary.why === "storage" || r.log.why === "storage" ? ": تخزين المتصفح ممتلئ أو محجوب" : ""}.`;
}

// createLogbook({ storage, P }) → { read, record, setStudent, timer, keys }
//   storage: an object with getItem / setItem (localStorage by default, null where the browser blocks it: reading the property
//   itself throws there, ق205; Node tests pass a fake). P: makeParams(values), for game.log_min_air_s (the timer's bounce limit).
const localStore = () => { try { return globalThis.localStorage || null; } catch { return null; } };
export function createLogbook({ storage = localStore(), P = null } = {}) {
  const get = (k) => { try { return storage ? storage.getItem(k) : null; } catch { return null; } };
  const put = (k, v) => { try { if (!storage) return false; storage.setItem(k, v); return storage.getItem(k) === v; } catch { return false; } };
  const minAirS = P ? Number(P.v("game.log_min_air_s")) : null;

  // read() → { summary, entries, legacy, state: { progress, flight, log } } (state of each key: "empty" | "ok" | "corrupt")
  function read() {
    const pr = parseProgress(get(PROGRESS_KEY)), lg = parseStored(get(LOG_KEY), checkLog);
    return {
      summary: pr.value || emptySummary(), entries: lg.value ? lg.value.entries.slice() : [],
      legacy: legacyRows({ flyBestC172: get(OLD_KEYS.flyBestC172), flyBest: get(OLD_KEYS.flyBest), xp: get(OLD_KEYS.xp) }),
      state: { progress: pr.progress, flight: pr.flight, log: lg.state }, caps: { log: LOG_MAX, last: LAST_N },
    };
  }
  // the summary written into the progress object (a fresh read right before the write: another tab or common.js may have
  // changed the other fields); false when the progress key or its flight field is corrupt, or the storage refused
  function writeSummary(change) {
    const pr = parseProgress(get(PROGRESS_KEY));
    if (pr.progress === "corrupt" || pr.flight === "corrupt") return { ok: false, why: pr.progress === "corrupt" ? "progress_corrupt" : "flight_corrupt" };
    const obj = pr.obj || NEW_PROGRESS();
    const next = change(pr.value || emptySummary());
    return put(PROGRESS_KEY, JSON.stringify({ ...obj, flight: next })) ? { ok: true, summary: next } : { ok: false, why: "storage" };
  }
  // record({ date, mission, dep, arr, times, result, stamp }, prev) → { entry, summary: { ok, why? }, log: { ok, why? } }
  //   prev: record()'s answer for the same flight before it went on: its entry is changed in the places that took it, not written twice
  function record(flight, prev = null) {
    const entry = buildEntry(flight), had = (k) => (prev && prev[k] && prev[k].ok ? prev.entry : null);
    const s = writeSummary((sum) => addFlight(sum, entry, had("summary")));
    const lg = parseStored(get(LOG_KEY), checkLog);
    const l = lg.state === "corrupt" ? { ok: false, why: "log_corrupt" }
      : put(LOG_KEY, JSON.stringify(addEntry(lg.value || emptyLog(), entry, had("log")))) ? { ok: true } : { ok: false, why: "storage" };
    return { entry, summary: s.ok ? { ok: true } : { ok: false, why: s.why }, log: l };
  }
  // the student card (docs/flight-design.md «الشاشات» 1): name and call sign, in the summary
  function setStudent(st) { const r = writeSummary((sum) => withStudent(sum, st)); return r.ok; }
  // the flight's clock with the values file's bounce limit (sim/logbook.js createFlightTimer)
  function timer(o = {}) { return createFlightTimer({ ...o, minAirS: minAirS ?? o.minAirS }); }
  return { read, record, setStudent, timer, keys: { progress: PROGRESS_KEY, log: LOG_KEY, old: { ...OLD_KEYS } } };
}
