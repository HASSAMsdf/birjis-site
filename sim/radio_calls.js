// Radio calls of the flight game (Phase 6, M8; decisions ق167, ق168; docs/flight-contract.md «Phase 6, lane B part 2»): the calls a
// pilot makes at the training airfields of data/world.json and the answers of a fictional tower, ground or unicom, as template ids
// and slots. The words themselves (the English radio phrase, its Arabic meaning and why it is said) are paid text: GET /api/cockpit/1
// → modes.flight_radio (content/c172/cockpit-modes.json); here only ids, slots and the spoken values (runway, frequency, call sign,
// taxiways), adapted from the FAA Aeronautical Information Manual, chapter 4 (source "AIM" of content/sources.json): 4-1-9
// (self-announce on the CTAF, the airport's name at the start and at the end; a closed tower: the CTAF), 4-2-3 and 4-2-4 (who is
// called, then who calls; the aircraft type and its registration letters), 4-2-7 (phonetic alphabet), 4-2-8 (each digit spoken,
// "point" in a frequency), 4-2-10 and 4-2-11 (wind direction in three digits, speed digit by digit), 4-3-2 (the legs of the
// pattern), 4-3-10 (ready for departure), 4-3-18 (taxi request: who, where, VFR), 4-3-21 (clear of the runway, then ground).
// Pure: no DOM, three.js, JSON import, clock or randomness. Whether a call is heard is decided by sim/radios.js (the real COM,
// its power, its active frequency and the real PTT), never by this module: update() reads the radios' out.
//
// CALLS[id] = { to: "gnd"|"twr"|"ctaf"|"unicom", kind: "towered"|"ctaf", slots, reply: replyId|null, ground: true|false|null, name_ar, name_en }
// REPLIES[id] = { from: "gnd"|"twr"|"unicom", slots }
// spellDigits("27") → "two seven" · spellFreq(121.85) → "one two one point eight five" · spellLetters("A3") → "Alfa three"
// spellRunway("09") → "zero niner" · spellWind(dirDeg, kt) → "calm" | "two seven zero at one zero" · spellCallsign(cs)
// fieldOf(world, x_m, z_m) → the nearest airport · runwayInUse(world, apt) → the runway end the field uses (its ILS end, else its first)
// stationsOf(apt, { towerOpen }) → { kind, gnd, twr, ctaf, unicom }: each { mhz, name_en, name_ar } or null
// taxiRoute(apt, rwy) → ["A2", "A", "A3"]: from the ramp's taxiway to the runway end's hold-short taxiway, along shared points
// placeOf(apt, x_m, z_m) → "ramp" | "hold" | "runway" | "taxiway" | "away" (where the aircraft is, for the location slot and the order)
// callsAt(ctx) → the call ids of this field (towered with the tower open, or the CTAF ones) in the order they are made
// slotsOf(id, ctx) → { station, callsign, loc, rwy, twy, route, field, gnd_freq, wind } (spoken English) and slotsArOf(id, ctx) (Arabic page)
// slotsArOf(base, apt, place) → the Arabic page's values of the same slots (callSlotsAr / replySlotsAr per call or reply)
// fill(template, slots) → the text, every {slot} replaced (an unknown or missing slot throws)
// createRadioCalls({ world, P, callsign }) → rc:
//   rc.setContext(ctx)   ctx = { x_m, z_m, onGround, towerOpen, wind: { dir_deg, kt } | null } (once a frame is plenty)
//   rc.select(id)        the call the player is about to make (null: none)
//   rc.update(t, radio)  radio = { ptt: held, tx: { on, com, mhz }, com: { powered } } read from the systems' out every frame;
//                        a PTT release ends a transmission → event radio_call { id, mhz, heard, why } and, when the station
//                        heard it and the call has an answer, a reply due P.v("game.radio.reply_s") later
//   rc.messages(t, textOf) env.radioMessages for the loop: [{ mhz, text, t, dur_s }] from a reply's time for its duration (radios.js
//                        plays a message once, on a powered COM tuned to its frequency); text = textOf(reply) (the page: the paid
//                        English words filled), else "rx:<id>:<n>"; dur_s = the radios' rule for a text (av.msg_dur_s)
//   rc.heard(audioHeard, t) the radios' out.audio.heard of this frame → event radio_heard once per reply heard; a reply that ends
//                        unheard → event radio_missed (its log entry: why "not_heard")
//   rc.log() → the last LOG_N entries { n, t, dir: "tx"|"rx", id, mhz, heard, why, slots }; rc.events() drains, rc.state(), rc.suggest()
//   rc.serialize() / rc.restore(s)
import { FREQ_TOL_KHZ } from "./radios.js";

const DIGIT = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "niner"];   // AIM 4-2-7 (9 = niner)
const ALPHA = { A: "Alfa", B: "Bravo", C: "Charlie", D: "Delta", E: "Echo", F: "Foxtrot", G: "Golf", H: "Hotel", I: "India", J: "Juliett",
  K: "Kilo", L: "Lima", M: "Mike", N: "November", O: "Oscar", P: "Papa", Q: "Quebec", R: "Romeo", S: "Sierra", T: "Tango", U: "Uniform",
  V: "Victor", W: "Whiskey", X: "X-ray", Y: "Yankee", Z: "Zulu" };   // AIM 4-2-7, TBL 4-2-7
const SIDE = { L: "left", R: "right", C: "center" };
// the game's aircraft: its type and registration letters (AIM 4-2-4: the type, then the registration's letters); a fictional
// registration in the X series like the airfields' idents (data/world.json), letters only
export const CALLSIGN = Object.freeze({ type: "Cessna", reg: "XBJ" });
export const LOG_N = 12;   // UI: the radio log keeps this many entries
const HOLD_M = 40;         // method: "holding short" within this distance (m) of a hold-short line's point (data/world.json hold_short)

export const SLOTS = ["station", "callsign", "loc", "rwy", "twy", "route", "field", "gnd_freq", "wind"];
const P_ = (to, kind, slots, reply, ground, name_ar, name_en) => Object.freeze({ to, kind, slots: Object.freeze(slots), reply, ground, name_ar, name_en });
export const CALLS = Object.freeze({
  // a field with its tower open: ground, then the tower (AIM 4-3-18, 4-3-10, 4-3-2, 4-3-21)
  taxi_req: P_("gnd", "towered", ["station", "callsign", "loc"], "taxi_clr", true, "طلب التحرك على الأرض", "Taxi request"),
  ready: P_("twr", "towered", ["station", "callsign", "rwy"], "takeoff_clr", true, "جاهز للإقلاع", "Ready for departure"),
  crosswind: P_("twr", "towered", ["station", "callsign", "rwy"], "roger", false, "تقرير الضلع العرضي", "Crosswind report"),
  downwind: P_("twr", "towered", ["station", "callsign", "rwy"], "report_base", false, "تقرير ضلع الريح الخلفية", "Downwind report"),
  base: P_("twr", "towered", ["station", "callsign", "rwy"], "roger", false, "تقرير الضلع الأساسي", "Base report"),
  final: P_("twr", "towered", ["station", "callsign", "rwy"], "land_clr", false, "تقرير الاقتراب النهائي", "Final report"),
  clear_rwy: P_("twr", "towered", ["station", "callsign", "rwy", "twy"], "contact_gnd", true, "خارج المدرج", "Clear of the runway"),
  // a field without an operating tower: self-announce on the CTAF, the airport's name first and last (AIM 4-1-9); a unicom asked
  // for the wind and the runway where the field has one (the game's unicom answers on the CTAF, AIM 4-1-9: a CTAF may be a UNICOM)
  ctaf_taxi: P_("ctaf", "ctaf", ["field", "callsign", "loc", "rwy"], null, true, "إعلان: التحرك نحو المدرج", "Self-announce: taxiing"),
  unicom_req: P_("unicom", "ctaf", ["field", "callsign", "loc", "rwy"], "unicom_adv", true, "سؤال الأرضية عن الريح والمدرج", "Unicom: wind and runway"),
  ctaf_depart: P_("ctaf", "ctaf", ["field", "callsign", "rwy"], null, true, "إعلان: الإقلاع", "Self-announce: departing"),
  ctaf_downwind: P_("ctaf", "ctaf", ["field", "callsign", "rwy"], null, false, "إعلان: ضلع الريح الخلفية", "Self-announce: downwind"),
  ctaf_base: P_("ctaf", "ctaf", ["field", "callsign", "rwy"], null, false, "إعلان: الضلع الأساسي", "Self-announce: base"),
  ctaf_final: P_("ctaf", "ctaf", ["field", "callsign", "rwy"], null, false, "إعلان: الاقتراب النهائي", "Self-announce: final"),
  ctaf_clear: P_("ctaf", "ctaf", ["field", "callsign", "rwy"], null, true, "إعلان: خارج المدرج", "Self-announce: clear of the runway"),
});
export const CALL_IDS = Object.keys(CALLS);
const R_ = (from, slots) => Object.freeze({ from, slots: Object.freeze(slots) });
export const REPLIES = Object.freeze({
  taxi_clr: R_("gnd", ["callsign", "station", "rwy", "route"]),
  takeoff_clr: R_("twr", ["callsign", "rwy"]),
  roger: R_("twr", ["callsign"]),
  report_base: R_("twr", ["callsign"]),
  land_clr: R_("twr", ["callsign", "rwy"]),
  contact_gnd: R_("twr", ["callsign", "gnd_freq"]),
  unicom_adv: R_("unicom", ["callsign", "field", "wind", "rwy"]),
});
export const REPLY_IDS = Object.keys(REPLIES);
// the pattern order of each kind: what comes after the last call (rc.suggest)
const ORDER = { towered: ["taxi_req", "ready", "crosswind", "downwind", "base", "final", "clear_rwy"], ctaf: ["ctaf_taxi", "ctaf_depart", "ctaf_downwind", "ctaf_base", "ctaf_final", "ctaf_clear"] };

const isNum = (x) => typeof x === "number" && Number.isFinite(x);
const title = (s) => String(s || "").toLowerCase().replace(/(^|[\s-])([a-z])/g, (m, a, b) => a + b.toUpperCase());
export const kHz = (mhz) => Math.round(Number(mhz) * 1000);
export const sameFreq = (a, b) => isNum(Number(a)) && isNum(Number(b)) && Math.abs(kHz(a) - kHz(b)) <= FREQ_TOL_KHZ;

// ---- the spoken values
export function spellDigits(s) {
  const d = String(s ?? "");
  if (!/^\d+$/.test(d)) throw new Error(`radio_calls: spellDigits("${d}") wants digits`);
  return [...d].map((c) => DIGIT[+c]).join(" ");
}
export function spellFreq(mhz) {   // AIM 4-2-8: each digit, the decimal point spoken "point", trailing zeros of the kHz left out
  if (!isNum(Number(mhz))) throw new Error("radio_calls: spellFreq wants MHz");
  const k = kHz(mhz), a = Math.floor(k / 1000), b = String(k % 1000).padStart(3, "0").replace(/0+$/, "");
  return `${spellDigits(String(a))} point ${spellDigits(b || "0")}`;
}
export function spellLetters(s) {   // a taxiway or a registration: letters by the phonetic alphabet, digits one by one
  const t = String(s || "").toUpperCase();
  if (!/^[A-Z0-9]+$/.test(t)) throw new Error(`radio_calls: spellLetters("${s}")`);
  return [...t].map((c) => (/\d/.test(c) ? DIGIT[+c] : ALPHA[c])).join(" ");
}
export function spellRunway(id) {   // "27" → "two seven", "18L" → "one eight left"
  const m = /^(\d{1,2})([LRC]?)$/.exec(String(id || ""));
  if (!m) throw new Error(`radio_calls: spellRunway("${id}")`);
  return spellDigits(m[1].padStart(2, "0")) + (m[2] ? " " + SIDE[m[2]] : "");
}
export function spellWind(dirDeg, kt) {   // AIM 4-2-10 (three digits of the direction), 4-2-11 (speed digit by digit); no wind: calm
  if (!isNum(kt) || kt < 0.5 || !isNum(dirDeg)) return "calm";
  const d = ((Math.round(dirDeg / 10) * 10) % 360) || 360;
  return `${spellDigits(String(d).padStart(3, "0"))} at ${spellDigits(String(Math.round(kt)))}`;
}
export const spellCallsign = (cs = CALLSIGN) => `${cs.type} ${spellLetters(cs.reg)}`;

// ---- the field
export function fieldOf(world, x, z) {
  let best = null, bd = Infinity;
  for (const a of (world && world.airports) || []) { const d = Math.hypot(a.pos[0] - x, a.pos[1] - z); if (d < bd) { bd = d; best = a; } }
  return best;
}
export function runwayInUse(world, apt) {   // the same rule as the free flight's starts (freeflight.js homeEnd): the ILS end, else the first
  const ends = (apt.runways || []).flatMap((r) => (r.ends || []).map((e) => e.id));
  const ils = ((world && world.navaids) || []).find((n) => n.apt === apt.ident && n.gs && ends.includes(n.rwy));
  return ils ? ils.rwy : ends[0];
}
const fq = (apt, type) => (apt.freqs || []).find((f) => f.type === type) || null;
const st = (f, name_en, name_ar) => (f ? { mhz: f.mhz, name_en, name_ar } : null);
export function fieldWord(apt) {   // the field's name on the radio: the CTAF's station name without TRAFFIC, else the city
  const c = fq(apt, "CTAF");
  return title(c && /\sTRAFFIC$/.test(c.name_en) ? c.name_en.replace(/\sTRAFFIC$/, "") : apt.city_en || apt.ident);
}
export function stationsOf(apt, { towerOpen = true } = {}) {
  if (!apt) return { kind: null, gnd: null, twr: null, ctaf: null, unicom: null };
  const field = fieldWord(apt);
  if (apt.towered && towerOpen) {
    const g = fq(apt, "GND"), t = fq(apt, "TWR");
    return { kind: "towered", gnd: st(g, g && title(g.name_en), g && g.name_ar), twr: st(t, t && title(t.name_en), t && t.name_ar), ctaf: null, unicom: null };
  }
  // AIM 4-1-9: a tower temporarily closed or part-time: self-announce on the CTAF; here the tower's frequency (the CTAF may be a tower
  // frequency, 4-1-9 a) — the game's rule for the training field (ق168)
  const c = fq(apt, "CTAF") || fq(apt, "TWR");
  const ctaf = st(c, `${field} traffic`, c && c.type === "CTAF" ? c.name_ar : `حركة ${apt.name_ar}`);
  const unicom = !apt.towered && c ? st(c, `${field} unicom`, `محطة معلومات ${apt.name_ar}`) : null;
  return { kind: "ctaf", gnd: null, twr: null, ctaf, unicom };
}
const onSeg = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz; const u = L2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L2)) : 0; return Math.hypot(a[0] + u * dx - p[0], a[1] + u * dz - p[1]); };
const touches = (A, B) => A.points.some((p) => B.points.some((q, i) => i > 0 && onSeg(p, B.points[i - 1], q) < 1)) || B.points.some((p) => A.points.some((q, i) => i > 0 && onSeg(p, A.points[i - 1], q) < 1));
const inPoly = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const nearPoly = (p, poly) => inPoly(p, poly) || poly.some((q, i) => onSeg(p, poly[(i + poly.length - 1) % poly.length], q) < 1);
export function taxiRoute(apt, rwy) {
  const tw = apt.taxiways || [], hl = apt.hold_short || [], hs = hl.find((h) => h.rwy === rwy) || hl.find((h) => h.rwy.split("/").includes(rwy));   // its own line, else one shared by both ends
  if (!tw.length || !hs) return [];
  const ramp = (apt.ramps || [])[0];
  const start = tw.find((t) => ramp && t.points.some((p) => nearPoly(p, ramp.points))) || tw[0];
  // breadth first over the taxiways that share a point (a point of one on a segment of the other)
  const prev = new Map([[start.id, null]]), q = [start];
  while (q.length) { const a = q.shift(); if (a.id === hs.twy) break; for (const b of tw) if (!prev.has(b.id) && touches(a, b)) { prev.set(b.id, a.id); q.push(b); } }
  if (!prev.has(hs.twy)) return [];
  const out = []; for (let id = hs.twy; id != null; id = prev.get(id)) out.unshift(id);
  return out;
}
export function placeOf(apt, x, z) {
  if (!apt) return "away";
  const p = [x, z];
  if ((apt.ramps || []).some((r) => nearPoly(p, r.points))) return "ramp";
  for (const h of apt.hold_short || []) if (Math.hypot(h.pos[0] - x, h.pos[1] - z) < HOLD_M) return "hold";
  for (const r of apt.runways || []) if (onSeg(p, r.a, r.b) < (r.width_m || 0) / 2) return "runway";
  for (const t of apt.taxiways || []) if (t.points.some((q, i) => i > 0 && onSeg(p, t.points[i - 1], q) < (t.width_m || 0))) return "taxiway";
  return "away";
}

// ---- the calls of a context, their slots
export function callsAt(ctx = {}) {
  const S = ctx.stations || (ctx.apt ? stationsOf(ctx.apt, ctx) : null);
  if (!S || !S.kind) return [];
  return S.kind === "towered" ? ORDER.towered.slice() : [...ORDER.ctaf.slice(0, 1), ...(S.unicom ? ["unicom_req"] : []), ...ORDER.ctaf.slice(1)];
}
function locOf(apt, x, z, rwy) {
  const at = placeOf(apt, x, z);
  if (at === "ramp") { const r = (apt.ramps || [])[0]; return `${title(r.id)} ramp`; }
  if (at === "hold") {   // a midfield hold-short line belongs to both ends ("09/27"): the end in use
    const h = (apt.hold_short || []).reduce((b, h2) => (Math.hypot(h2.pos[0] - x, h2.pos[1] - z) < Math.hypot(b.pos[0] - x, b.pos[1] - z) ? h2 : b));
    return `holding short runway ${spellRunway(h.rwy.includes("/") ? rwy : h.rwy)} at ${spellLetters(h.twy)}`;
  }
  if (at === "taxiway") return "on the taxiway";
  if (at === "runway") return "on the runway";
  return "on the field";
}
// the spoken English of each slot (the tower, the unicom and the pilot say these); ctx = { world, apt, x_m, z_m, towerOpen, wind, callsign }
export function slotsOf(ctx = {}) {
  const { world, apt } = ctx;
  if (!apt) return null;
  const S = stationsOf(apt, ctx), rwy = ctx.rwy || runwayInUse(world, apt), x = ctx.x_m ?? apt.pos[0], z = ctx.z_m ?? apt.pos[1];
  const exitTwy = nearestExit(apt, x, z);
  return {
    station: null,   // per call: the station called (calls) or calling (replies), filled by callSlots / replySlots
    callsign: spellCallsign(ctx.callsign || CALLSIGN), loc: locOf(apt, x, z, rwy), rwy: spellRunway(rwy),
    twy: exitTwy ? spellLetters(exitTwy) : "the taxiway", route: taxiRoute(apt, rwy).map(spellLetters).join(", ") || "the parallel taxiway",
    field: fieldWord(apt), gnd_freq: S.gnd ? spellFreq(S.gnd.mhz) : (fq(apt, "GND") ? spellFreq(fq(apt, "GND").mhz) : ""), wind: spellWind(ctx.wind && ctx.wind.dir_deg, ctx.wind && ctx.wind.kt),
    _rwy: rwy, _stations: S, _twy: exitTwy, _route: taxiRoute(apt, rwy), _wind: ctx.wind || null, _callsign: ctx.callsign || CALLSIGN,
  };
}
function nearestExit(apt, x, z) {   // the taxiway the aircraft leaves the runway on: the hold-short taxiway nearest to it
  let best = null, bd = Infinity;
  for (const h of apt.hold_short || []) { const d = Math.hypot(h.pos[0] - x, h.pos[1] - z); if (d < bd) { bd = d; best = h.twy; } }
  return best;
}
const stationOf = (S, who) => (who === "gnd" ? S.gnd : who === "twr" ? S.twr : who === "unicom" ? S.unicom : S.ctaf);
export function callSlots(id, base) {
  const c = CALLS[id]; if (!c || !base) return null;
  const s = stationOf(base._stations, c.to);
  return Object.fromEntries(c.slots.map((k) => [k, k === "station" ? (s ? s.name_en : "") : base[k]]));
}
export function replySlots(id, base) {
  const r = REPLIES[id]; if (!r || !base) return null;
  const s = stationOf(base._stations, r.from);
  return Object.fromEntries(r.slots.map((k) => [k, k === "station" ? (s ? s.name_en : "") : base[k]]));
}
// the same slots for the Arabic meaning (radio_tx_ar): the stations and the field by their Arabic names (data/world.json), the
// place in Arabic, the runway, taxiways, frequency and call sign as written (Latin, the page puts them in <bdi dir="ltr">)
const PLACE_AR = { ramp: "في ساحة الوقوف", hold: "عند خط الانتظار", runway: "على المدرج", taxiway: "على ممر التحرك", away: "في المطار" };
export function slotsArOf(base, apt, place) {
  if (!base || !apt) return null;
  const S = base._stations, gnd = fq(apt, "GND"), w = base._wind;
  return {
    station: null, callsign: `${(base._callsign || CALLSIGN).type} ${(base._callsign || CALLSIGN).reg}`, loc: PLACE_AR[place] || PLACE_AR.away, rwy: base._rwy,
    twy: base._twy || "", route: (base._route || []).join("، "), field: apt.name_ar, gnd_freq: gnd ? String(gnd.mhz) : "",
    wind: w && isNum(w.kt) && w.kt >= 0.5 && isNum(w.dir_deg) ? `${Math.round(w.dir_deg)}° / ${Math.round(w.kt)} kt` : "هادئة", _stations: S,
  };
}
const stationArOf = (S, who) => { const s = stationOf(S, who); return s ? s.name_ar : ""; };
export function callSlotsAr(id, ar) { const c = CALLS[id]; return c && ar ? Object.fromEntries(c.slots.map((k) => [k, k === "station" ? stationArOf(ar._stations, c.to) : ar[k]])) : null; }
export function replySlotsAr(id, ar) { const r = REPLIES[id]; return r && ar ? Object.fromEntries(r.slots.map((k) => [k, k === "station" ? stationArOf(ar._stations, r.from) : ar[k]])) : null; }
export function fill(tpl, slots) {
  if (typeof tpl !== "string") throw new Error("radio_calls: fill(template) wants a string");
  return tpl.replace(/\{(\w+)\}/g, (m, k) => { if (!SLOTS.includes(k)) throw new Error(`radio_calls: unknown slot {${k}}`); if (!slots || slots[k] == null) throw new Error(`radio_calls: slot {${k}} has no value`); return String(slots[k]); });
}
export const slotsIn = (tpl) => [...new Set([...String(tpl || "").matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort();

// ---- the calls made during a flight
export function createRadioCalls({ world, P, callsign } = {}) {
  if (!world || !P) throw new Error("radio_calls: createRadioCalls({ world, P })");
  const REPLY_S = P.v("game.radio.reply_s"), MIN_S = P.v("game.radio.ptt_min_s");
  const [PER_CHAR, MSG_MIN, MSG_MAX] = P.v("av.msg_dur_s");   // sim/radios.js msgDur: the same length for the same text
  const durOf = (text) => Math.min(MSG_MAX, Math.max(MSG_MIN, String(text).length * PER_CHAR));
  const S = { sel: null, ctx: null, ptt: false, t0: 0, txOn: false, tx: null, due: [], n: 0, log: [], ev: [], last: null };
  let base = null, apt = null;
  function setContext(ctx = {}) {
    apt = fieldOf(world, ctx.x_m ?? 0, ctx.z_m ?? 0);
    S.ctx = { x_m: ctx.x_m ?? 0, z_m: ctx.z_m ?? 0, onGround: !!ctx.onGround, towerOpen: ctx.towerOpen !== false, wind: ctx.wind || null };
    base = apt ? slotsOf({ world, apt, ...S.ctx, callsign }) : null;
    if (S.sel && !callsAt({ stations: base && base._stations }).includes(S.sel)) S.sel = null;
    return info();
  }
  function info() {
    if (!base) return { apt: null, kind: null, calls: [] };
    const st = base._stations;
    return { apt: apt.ident, name_ar: apt.name_ar, name_en: apt.name_en, towered: !!apt.towered, kind: st.kind, rwy: base._rwy, stations: { gnd: st.gnd, twr: st.twr, ctaf: st.ctaf, unicom: st.unicom }, calls: callsAt({ stations: st }), place: placeOf(apt, S.ctx.x_m, S.ctx.z_m) };
  }
  const push = (e) => { S.log.push(e); while (S.log.length > LOG_N) S.log.shift(); };
  const emit = (e) => { S.ev.push(e); if (S.ev.length > 64) S.ev.shift(); return e; };
  function select(id) { if (id != null && !CALLS[id]) throw new Error(`radio_calls: unknown call ${id}`); S.sel = id || null; return S.sel; }
  const arBase = () => (base && apt ? slotsArOf(base, apt, placeOf(apt, S.ctx.x_m, S.ctx.z_m)) : null);
  function stationFor(id) { const c = CALLS[id]; return c && base ? stationOf(base._stations, c.to) : null; }
  // radio = { ptt, tx: { on, com, mhz }, com: { powered } }
  function update(t, radio = {}) {
    const ptt = !!radio.ptt, tx = radio.tx || {};
    if (ptt && !S.ptt) { S.ptt = true; S.t0 = t; S.txOn = false; S.tx = null; }
    if (S.ptt && tx.on) { if (!S.txOn) { S.txOn = true; S.tx = { com: tx.com, mhz: tx.mhz, t0: t }; } else S.tx.mhz = tx.mhz; }
    if (!ptt && S.ptt) { S.ptt = false; endTx(t, radio); }
  }
  function endTx(t, radio) {
    const id = S.sel, dur = S.txOn ? t - S.tx.t0 : t - S.t0, s = id ? stationFor(id) : null;
    let why = "ok";
    // nothing went out: no power; a tap shorter than a call (released before the radios keyed the transmitter: the page holds
    // the PTT for at least one frame); else the audio panel sends to no COM
    if (!S.txOn) why = radio.com && radio.com.powered === false ? "no_power" : dur + 1e-9 < MIN_S ? "short" : "no_tx";
    else if (!id) why = "no_call";
    else if (!s) why = "no_station";
    else if (!sameFreq(S.tx.mhz, s.mhz)) why = "wrong_freq";
    else if (dur + 1e-9 < MIN_S) why = "short";
    const heard = why === "ok";
    const n = ++S.n, slots = id && base ? callSlots(id, base) : null, slots_ar = id && base ? callSlotsAr(id, arBase()) : null;
    push({ n, t, dir: "tx", id, mhz: S.txOn ? S.tx.mhz : null, heard, why, slots, slots_ar });
    emit({ kind: "radio_call", n, t, id, mhz: S.txOn ? S.tx.mhz : null, to: id ? CALLS[id].to : null, heard, why, dur_s: Math.round(dur * 1000) / 1000 });
    if (heard) {
      S.last = id;
      const rid = CALLS[id].reply;
      if (rid) S.due.push({ n: ++S.n, id: rid, call: id, mhz: s.mhz, t: t + REPLY_S, slots: replySlots(rid, base), slots_ar: replySlotsAr(rid, arBase()) });
    }
    S.txOn = false; S.tx = null;
  }
  // the replies as the radios carry them: from their time for their duration, then gone (heard or not)
  function messages(t, textOf) {
    const out = [];
    for (const d of S.due.slice()) {
      if (d.t > t + 1e-9) continue;
      if (d.text == null) {
        let tx = null; try { tx = typeof textOf === "function" ? textOf(d) : null; } catch { tx = null; }
        d.text = typeof tx === "string" && tx ? tx : `rx:${d.id}:${d.n}`; d.dur = durOf(d.text);
        push({ n: d.n, t, dir: "rx", id: d.id, mhz: d.mhz, heard: false, why: "sent", slots: d.slots, slots_ar: d.slots_ar });
      }
      if (t >= d.t + d.dur - 1e-9) {   // over: the radios have played it (or nobody could)
        S.due = S.due.filter((x) => x !== d);
        const e = S.log.find((x) => x.n === d.n && x.dir === "rx");
        if (e && !e.heard) { e.why = "not_heard"; emit({ kind: "radio_missed", n: d.n, t, id: d.id, mhz: d.mhz }); }
        continue;
      }
      out.push({ mhz: d.mhz, text: d.text, t: d.t, dur_s: d.dur });
    }
    return out;
  }
  // out.audio.heard: { com, mhz, text, vol, left_s } of each message heard now; a reply is matched by its words and frequency
  function heard(list = [], t = 0) {
    for (const h of list || []) {
      const d = S.due.find((x) => x.text != null && x.text === h.text && sameFreq(x.mhz, h.mhz));
      if (!d) continue;
      const e = S.log.find((x) => x.n === d.n && x.dir === "rx");
      if (e && !e.heard) { e.heard = true; e.why = "ok"; emit({ kind: "radio_heard", n: d.n, t, id: d.id, mhz: h.mhz, com: h.com }); }
    }
  }
  // the call that comes next: after the last one heard, in the pattern's order; on the ground a ground call, in the air an air one
  function suggest() {
    const inf = info(), calls = inf.calls; if (!calls.length) return null;
    const ord = ORDER[inf.kind] || [], last = S.last === "unicom_req" ? "ctaf_taxi" : S.last, i = last ? ord.indexOf(last) : -1;
    let next = ord[(i + 1) % ord.length];
    const firstAir = ord.findIndex((id) => CALLS[id].ground === false);
    if (S.ctx && !S.ctx.onGround && CALLS[next].ground) next = ord[firstAir];
    // on the ground with an air call next: after the departure call it stays the first leg (said once airborne); after the air
    // legs, the aircraft has landed: clear of the runway
    else if (S.ctx && S.ctx.onGround && CALLS[next].ground === false && i >= firstAir) next = ord[ord.length - 1];
    return calls.includes(next) ? next : calls[0];
  }
  return {
    setContext, select, update, messages, heard, suggest, info,
    get selected() { return S.sel; }, get transmitting() { return S.txOn; },
    base: () => base, station: stationFor,
    log: () => S.log.map((e) => ({ ...e, slots: e.slots && { ...e.slots }, slots_ar: e.slots_ar && { ...e.slots_ar } })),
    // the slots of a call now (the card shows the phrase before it is said): English and Arabic
    slotsOf: (id) => (CALLS[id] && base ? { en: callSlots(id, base), ar: callSlotsAr(id, arBase()) } : null),
    events: () => S.ev.splice(0),
    state: () => ({ sel: S.sel, ptt: S.ptt, tx: S.txOn ? { ...S.tx } : null, due: S.due.map((d) => ({ n: d.n, id: d.id, call: d.call, mhz: d.mhz, t: d.t, sent: d.text != null })), last: S.last, n: S.n }),
    serialize: () => JSON.parse(JSON.stringify({ v: 1, sel: S.sel, due: S.due, n: S.n, log: S.log, last: S.last })),
    restore(s) { if (!s || s.v !== 1) return false; S.sel = s.sel && CALLS[s.sel] ? s.sel : null; S.due = Array.isArray(s.due) ? s.due : []; S.n = s.n | 0; S.log = Array.isArray(s.log) ? s.log.slice(-LOG_N) : []; S.last = s.last && CALLS[s.last] ? s.last : null; S.ptt = false; S.txOn = false; S.tx = null; return true; },
  };
}
