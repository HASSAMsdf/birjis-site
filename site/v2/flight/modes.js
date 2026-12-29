// The five modes of the flat cockpit (site/v2/cockpit/embed.js: explore, «أين الجهاز؟», checklist, simple simulation, failures)
// on the live 3D cockpit. Arabic RTL HTML only; this file carries no paid text: the checklist steps and the simulation and failure
// explanations (content/c172/cockpit-modes.json) arrive only at run time from loadModes() (GET /api/cockpit/1).
//
// createModes({ root, controls, hotspots, cockpit, rig, sys, ui, paid, loadModes, facts, store, variant, P? }) ->
//   { set(name), name, onTap(id) -> bool, onGroup(groupId, ids) -> bool, tick(dt), state(), setPaid(p), setSys(sys),
//     setVariant(v), setLive(fn), destroy() }
//   root      the element the mode tabs and the mode box are drawn in (main.js places it)
//   controls  data/cockpit-controls.json (or its array) · hotspots content/c172/cockpit.json (or its array)
//   cockpit   { setHighlight(ids, kind "select"|"step"|"ok"|"no") }: an empty ids array clears that kind
//   rig       { setPreset(name), focus(ids, o) }: a checklist step frames its own elements whole (hotmap.js aimAt over cockpit.layout), a
//             wrong quiz answer moves the camera to the right element's "camera" preset
//   sys       sim/systems.js: the fail mode acts on it (sys.set / sys.fail), the checklist watches sys.sw and sys.out for a step's wanted
//             positions (CHECK_WANTS below)
//   ui        site/v2/flight/ui.js: ui.card(id, sys) on a tap, ui.sheet(ids, { pick }) for the quiz's group targets, ui.feedback()
//   paid      bool (decision 1): explore is free, the other four show the lock box of embed.js DEFAULT_LOCK while !paid
//   loadModes () -> Promise<the paid texts | null>, asked once while paid · facts the "birjis:facts" map · store {get(k), set(k, v)}
//   P         optional sim/params.js: with it the simulated airspeed goes through indicatedAirspeed() below, like the explore view
//             of main.js: the published calibration of the static source in use (alternate while air.alt_static is ON), 0 while
//             the pitot is blocked (sys.fail("pitot_blocked"))
//   onStep    (i) => void: a checklist step opens (main.js puts out what «أرني» lit before it)
//   onCold    () => void: «ابدأ التشغيل من الصفر», the button over a checklist begun with the engine running; without it no button
// onTap(id): call it first for every tap on an element; true = the mode used the tap (a quiz answer: do not act on the element),
//   false = act on it as usual. Outside an answered quiz it opens ui.card(id, sys) (not for the current checklist step's own element:
//   the step's line is its feedback; the tap itself ticks nothing): after acting, main.js calls ui.update(sys).
// The checklist ticks a step by what its elements are set TO, never by their having moved (review eyes1): a step whose wanted positions
//   are known ticks itself when they come true; when they were right as it opened nobody set them, so the student confirms with «أكّد»
//   (as in the missions' lists, sim/checklist.js); every other step (look at, check, more than one position) has «تمّ». A new systems
//   object (setSys) is another aircraft: the list starts again at step 1.
// onGroup(groupId, ids): call it for a group target; true = the mode opened its own chooser (the quiz), else open the sheet.
// tick(dt): once a frame (sim view, VSI lag, checklist auto-tick, failure buttons). state().simView: in the sim and fail modes
//   (paid) the values the displays should show instead of the flight state, while the systems keep running:
//   { air: { ias_kt, tas_kt, gs_kt, alt_ft, vs_fpm, pitch_deg, roll_deg, hdg_deg, trk_deg, slip, turn_dps }, sb: { ias_kt, alt_ft,
//   pitch_deg, roll_deg }, rpm, vs_true_fpm, altStaticApplied, source: "sim"|"fail" }; null otherwise.
// setLive(fn): free flight (main.js, review F1 of the free-flight core): fn() → { turn_dps, vsi_fpm, vs_fpm, lag } of the aircraft
//   flying. While set, simView is always null (the displays show the aircraft, never the sliders), the simulation mode has no
//   sliders and its line (turn rate, the standard-rate chip, the VSI against the true vertical speed) reads the aircraft, the
//   failures act on the flying aircraft's systems as on the cockpit screen, and the hints leave out the line that says the
//   displays draw a representative flight. null (the cockpit screen) = the sliders, as before.
import { esc, bidi, factHTML, controlsList, hotspotList, LOCK_SVG } from "./ui.js";
import { isaSigma, G0, KT } from "../../../sim/atmosphere.js";
import { indicatedAirspeed } from "../../../sim/airdata.js";
import { evalExpect } from "../../../sim/checklists.js";
import { aimAt } from "./hotmap.js";
import { BEZELS } from "./layout.js";

export const MODES = ["explore", "quiz", "check", "sim", "fail"];
export const MODE_AR = { explore: "استكشاف", quiz: "أين الجهاز؟", check: "قائمة الفحص", sim: "محاكاة", fail: "أعطال" };
export const QUIZ_N = 10;
export const BADGE_SCORE = 9;
// a display drawn as one frame in the flat cockpit (embed.js FRAMES): a tap on a device inside the frame answers a question about the
// display. [x0, y0, x1, y1] in panel units: the PFD and MFD bezels and the audio panel (layout.js BEZELS).
const bezel = (id) => { const [x, y, w, h] = BEZELS.find((b) => b.id === id).r; return [x, y, x + w, y + h]; };
export const FRAME_RECTS = { pfd: bezel("pfd"), mfd: bezel("mfd"), audio_panel: bezel("audio") };
const DEFAULT_LOCK = () => `<div class="locked"><div class="lk" aria-hidden="true">${LOCK_SVG}</div><h3>هذا الوضع يحتاج كود تفعيل</h3><p class="muted">الاستكشاف مفتوح للجميع. الاختبار وقائمة الفحص والمحاكاة والأعطال تنفتح بكود قسم سيسنا 172.</p><a class="btn" href="/account/?next=%2Fc172%2Fflight%2F#code">عندي كود</a></div>`;
const safeStorage = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };

// ---- pure helpers (tests/sim/modes.test.mjs)
export const variantRows = (rows, variant) => rows.filter((c) => !c.variant || c.variant === variant);
// the quiz's hotspots: those of this variant that an element of this variant points to (so there is always something to tap)
export function quizPool(rows, hotspots, variant) {
  const used = new Set(variantRows(rows, variant).map((c) => c.hotspot).filter(Boolean));
  return hotspotList(hotspots).filter((h) => used.has(h.id) && (!Array.isArray(h.variants) || h.variants.includes(variant))).map((h) => h.id);
}
// display hotspot -> the elements inside its frame (other hotspots), from their "at" centres
export function frameSets(rows) {
  const F = {};
  for (const [hs, [x0, y0, x1, y1]] of Object.entries(FRAME_RECTS)) {
    const s = new Set(rows.filter((c) => c.hotspot !== hs && Array.isArray(c.at) && c.at[0] >= x0 && c.at[0] <= x1 && c.at[1] >= y0 && c.at[1] <= y1).map((c) => c.id));
    if (s.size) F[hs] = s;
  }
  return F;
}
export function quizOk(need, id, byId, frames) {
  const c = byId.get(id);
  return !!c && (c.hotspot === need || !!(frames[need] && frames[need].has(id)));
}
export function pickQuiz(pool, n = QUIZ_N, rand = Math.random) {
  const a = pool.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a.slice(0, n);
}
// the checklist steps of one panel: { hs, phase, step } (the texts stay the objects' own; nothing is copied into code)
export function stepsFor(T, panel = "nxi") {
  return (T && Array.isArray(T.checklist) ? T.checklist : []).filter((s) => s && Array.isArray(s.panels) && s.panels.includes(panel))
    .map((s) => ({ hs: (s.hotspots && s.hotspots[panel]) || "", phase: s.phase_ar, step: s.step_ar }));
}
// What each step of the NXi panel's list asks for, in the list's order (the steps' words are paid and stay on the server: here are only
// ids and state keys). hs = the step's hotspot: another list, or another order, and no step ticks itself. want = a condition of
// sim/checklists.js on the positions the step's own words name; without one the step has no single position to see (a look, a check, a
// test and then a position, a value that is not given): the student ticks it. ids = the elements it speaks of, where they are fewer than
// the hotspot's. The numbers are the data's (v:...).
const at = (key, is) => ({ sw: key, is }), every = (is, ...keys) => ({ all: keys.map((k) => at(k, is)) });
export const CHECK_WANTS = [
  { hs: "" },
  { hs: "parking_brake", want: at("ctl.park", "SET") },
  { hs: "cb_ess_bus", want: at("cb.*", "IN") },
  { hs: "electrical_switches", want: every("OFF", "lights.beacon", "lights.land", "lights.taxi", "lights.nav", "lights.strobe", "elec.pitot_heat") },
  { hs: "avionics_switch", want: every("OFF", "elec.avn1", "elec.avn2") },
  { hs: "fuel_selector", want: at("fuel.selector", "BOTH") },
  { hs: "fuel_shutoff_valve", want: at("fuel.shutoff", "ON") },
  { hs: "throttle" },
  { hs: "mixture", want: { sw: "eng.mixture", max: "v:eng.mix_cutoff_pos" } },
  { hs: "stby_batt_switch" },
  { hs: "eis_strip" },
  { hs: "" },
  { hs: "master_switch", want: every("ON", "elec.bat", "elec.alt") },
  { hs: "electrical_switches", ids: ["beacon"], want: at("lights.beacon", "ON") },
  { hs: "ignition_switch", want: { all: [{ out: "eng.running", is: true }, at("eng.mags", "BOTH")] } },   // the key is back at BOTH and the engine runs: it was at START
  { hs: "eis_strip" },
  { hs: "avionics_switch", want: every("ON", "elec.avn1", "elec.avn2") },
  { hs: "crs_baro", ids: ["baro"] },
  { hs: "flap_lever_indicator", want: at("ctl.flaps_cmd", "v:flaps.positions[0]") },
  { hs: "parking_brake", want: at("ctl.park", "OFF") },
];
// the rows of CHECK_WANTS for these steps, or bare hotspots (every step the student's own) when the list is not that one
export const wantsFor = (steps) => (steps.length === CHECK_WANTS.length && steps.every((s, i) => s.hs === CHECK_WANTS[i].hs) ? CHECK_WANTS : steps.map((s) => ({ hs: s.hs })));
// The list as it is worked through, without a picture. holds(want) → true / false / null (evalExpect on the systems). how = where the open
// step stands: "done", "hand" (the student's own tick), "set" (right since it opened: to confirm), "wait" (not right yet: it ticks
// itself). open(i), look() (→ true when how changed), confirm()
export function checkRun(steps, holds) {
  const wants = wantsFor(steps);
  const R = {
    steps, wants, i: 0, done: new Set(), how: "hand",
    open(i) { R.i = i; const w = wants[i].want, r = w ? holds(w) : null; R.how = R.done.has(i) ? "done" : r === null ? "hand" : r ? "set" : "wait"; },
    look() {
      if (R.how !== "wait" && R.how !== "set") return false;
      const r = holds(wants[R.i].want), was = R.how;
      if (r === false) R.how = "wait"; else if (r && was === "wait") R.confirm();
      return R.how !== was;
    },
    confirm() { R.done.add(R.i); R.how = "done"; },
  };
  R.open(0);
  return R;
}
const verified = (facts, k) => { const f = facts && facts[k]; return f && f.status === "verified" ? f : null; };
// the standard-rate turn (verified fact phak.standard_rate), or null: no chip without it
export function stdRate(facts) { const f = verified(facts, "phak.standard_rate"); const v = f ? Number(f.value) : NaN; return v > 0 ? v : null; }
// the VSI lag as a first-order time constant: the verified fact phak.vsi_lag ("6–9" s to show the new rate) is taken as three time
// constants (95 %) at its middle; 0 (no lag) without the fact
export function lagTau(facts) {
  const f = verified(facts, "phak.vsi_lag");
  if (!f || (f.unit && f.unit !== "s")) return 0;
  const r = String(f.value).split(/[–—-]/).map((x) => Number(x.trim())).filter((x) => Number.isFinite(x) && x > 0);
  return r.length ? r.reduce((a, b) => a + b, 0) / r.length / 3 : 0;
}
// ISA temperature (°C) and density ratio at a pressure altitude in ft: they live in sim/atmosphere.js (the same bits as the
// functions written here before), exported from here too for the callers that import them from modes.js
export { isaTempC, isaSigma } from "../../../sim/atmosphere.js";
// The airspeed the instruments show: indicatedAirspeed lives in sim/airdata.js now (the pitot-static model, ق88), the same
// function; exported from here too for the callers that import it from modes.js (main.js, tools/flight/controls_check.mjs)
export { indicatedAirspeed };
// turn rate in °/s from bank and airspeed (coordinated turn: g·tan(bank)/TAS), with a 30 kt floor as in embed.js
export function turnRate(iasKt, bankDeg, altFt = 0) {
  const tas = (Math.max(30, Number(iasKt) || 0) * KT) / Math.sqrt(isaSigma(altFt));
  return ((G0 * Math.tan(((Number(bankDeg) || 0) * Math.PI) / 180)) / tas) * (180 / Math.PI);
}
// one step of the simple simulation: heading from the turn rate, altitude from the set VS, the VSI reading lagging the VS
export function simAdvance(S, dt, tau = 0) {
  const h = Math.max(0, Number(dt) || 0);
  S.rate = turnRate(S.ias, S.roll, S.alt);
  S.hdg = (((S.hdg + S.rate * h) % 360) + 360) % 360;
  S.alt = Math.max(0, S.alt + (S.vs / 60) * h);
  S.vsShown += (S.vs - S.vsShown) * (tau > 0 ? 1 - Math.exp(-h / tau) : 1);
  return S;
}

// The failures mode (tests/sim/modes.test.mjs runs these on the real systems): which failures this variant offers, whether one is
// on, what a press does to the systems, and the hints when its effect cannot show yet. Three failures, all real systems paths:
//   alt_static  the ALT STATIC AIR valve (the alt_static control, air.alt_static): the instruments on the cabin static source
//   vac         the vacuum system (sys.fail("vacuum")), 2017-2022 only: the 2023+ panel has no vacuum system (its standby is the GI 275)
//   backup      the DISPLAY BACKUP button (display_backup, disp.backup): the real reversionary mode (out.disp.reversion, the PFD
//               shows the engine strip: out.av.pfd.shows "pfd_eis")
export const FAIL_AR = { alt_static: "مصدر الضغط الساكن البديل", vac: "فشل الفاكيوم", backup: "زر <bdi>DISPLAY BACKUP</bdi>" };
export const failList = (variant) => ["alt_static", ...(variant === "2017-2022" ? ["vac"] : []), "backup"];
export function failIsOn(sys, f) {
  const sw = sys && sys.sw ? sys.sw : {};
  if (f === "alt_static") return sw["air.alt_static"] === "ON";
  if (f === "vac") return !!(sys && sys.out && sys.out.fail && sys.out.fail.vacuum);
  if (f === "backup") return sw["disp.backup"] === "ON";
  return false;
}
export function failToggle(sys, f) {
  if (!sys) return false;
  const on = failIsOn(sys, f);
  if (f === "alt_static") sys.set("alt_static", on ? "OFF" : "ON");
  else if (f === "vac") sys.fail("vacuum", !on);
  else if (f === "backup") sys.set("display_backup", on ? "OFF" : "ON");
  return failIsOn(sys, f);
}
// The engine does not run in the simulation and failures modes unless the pilot started it: the displays draw the sliders' flight
// while the engine's own annunciations stay on, red OIL PRESSURE (and LOW VOLTS on the battery alone, LOW VACUUM in 2017-2022). One
// line, in our words, says this is expected (the picture boards, step L1c). [] while the engine runs or both screens are dark.
export const ENGINE_OFF_ANNUN = ["OIL PRESSURE", "LOW VOLTS", "LOW VACUUM"];
export function engineOffHint(sys) {
  const o = (sys && sys.out) || {}, pw = o.pwr || {};
  if (!(pw.pfd || pw.mfd) || !o.eng || o.eng.running) return [];
  const on = ENGINE_OFF_ANNUN.filter((n) => (o.annun || []).includes(n));
  return on.length ? [`المحرك متوقف فعلاً في هذا الوضع والشاشات تعرض طيراناً تمثيلياً فقط، لذلك ضغط الزيت صفر وظهور <bdi dir="ltr">${on.join(", ")}</bdi> متوقَّع وليس عطلاً.`] : [];
}
// the hints of the failures mode: [text] for each failure that is on but cannot show its effect in this state, then engineOffHint
export function failHints(sys, variant, { live = false } = {}) {
  const out = (sys && sys.out) || {}, lines = [];
  if (failList(variant).includes("vac") && failIsOn(sys, "vac") && out.eng && !out.eng.running) lines.push("المحرك متوقف، فالفاكيوم صفر أصلاً: شغّل المحرك لترى أثر العطل على الأفق الاحتياطي.");
  if (failIsOn(sys, "backup") && out.pwr && !out.pwr.pfd) lines.push("الكهرباء مقطوعة عن الشاشتين: شغّل <bdi>BAT</bdi> لترى أثر الزر.");
  return live ? lines : [...lines, ...engineOffHint(sys)];   // in free flight the displays show the aircraft: no «representative flight» line
}
// the hint of the simulation mode: the sliders drive what the displays draw. One screen without power is no loss (the other one
// goes to the reversionary PFD with the engine strip, out.disp.reversion), so the hint is for both dark; the 2017-2022 standby
// dials need no power and show the sliders anyway
// both screens dark: say so; in 2017-2022 the standby airspeed and altimeter need no power, but the standby attitude indicator
// turns on the engine's vacuum and shows its GYRO flag below sys.gyro_flag_vac_inhg (review B6-B R9; main.js aiFlag)
export function simHints(sys, variant, P, { live = false } = {}) {
  const o = (sys && sys.out) || {}, pw = o.pwr || null, lines = [];
  if (!pw) return lines;
  if (pw.pfd || pw.mfd) return live ? [] : engineOffHint(sys);
  let sb = "";
  if (variant === "2017-2022") {
    const gyroMin = P && typeof P.v === "function" ? P.v("sys.gyro_flag_vac_inhg") : Infinity;
    const vacOk = Number(o.vac_inhg) >= gyroMin;
    sb = "؛ وعدّادا السرعة والارتفاع الاحتياطيان يعملان الآن لأنهما لا يحتاجان كهرباء"
      + (vacOk ? "، والأفق الاحتياطي يعمل بفاكيوم المحرك" : "، أما الأفق الاحتياطي فيدور بفاكيوم المحرك وعليه علم <bdi>GYRO</bdi> حتى يشتغل المحرك");
  }
  lines.push(`الكهرباء مقطوعة عن الشاشتين: شغّل <bdi>BAT</bdi> لترى السرعة والارتفاع والميلان والدورات عليهما${sb}.`);
  return lines;
}
// what the displays show in the simulation and failures modes, from the six sliders S (ias, alt, pitch, roll, vsShown, rpm, hdg,
// rate) and the systems' out: the slider is the airspeed with the normal static source, the instruments show it through the static
// source in use (indicatedAirspeed), 0 with the pitot blocked
export function simViewOf(S, out, P, source) {
  const o = out || {}, flaps = Number(o.flaps_deg) || 0;
  let kcas = S.ias, applied = false;
  if (P && typeof P.kcasFromKias === "function") try { kcas = P.kcasFromKias(S.ias, flaps, false); applied = !!o.alt_static; } catch {}
  const ias = indicatedAirspeed(P, kcas, { flapsDeg: flaps, altStatic: !!o.alt_static, pitotBlocked: !!(o.fail && o.fail.pitot_blocked) });
  const tas = S.ias / Math.sqrt(isaSigma(S.alt));
  return {
    air: { ias_kt: ias, tas_kt: tas, gs_kt: tas, alt_ft: S.alt, vs_fpm: S.vsShown, pitch_deg: S.pitch, roll_deg: S.roll, hdg_deg: S.hdg, trk_deg: S.hdg, slip: 0, turn_dps: S.rate },
    sb: { ias_kt: ias, alt_ft: S.alt, pitch_deg: S.pitch, roll_deg: S.roll },
    rpm: S.rpm, vs_true_fpm: S.vs, altStaticApplied: applied, source,
  };
}

// ---------------------------------------------------------------- DOM part (browser only)
const CSS = `:where(.fl-modes){letter-spacing:0;line-height:1.6}
:where(.fl-mtabs){margin:0 0 10px}
:where(.fl-mtabs) button{min-height:44px}
:where(.fl-modebox) h3{margin:4px 0 8px;line-height:1.4}
:where(.fl-modebox) .toolbar .btn{min-height:44px}
:where(.fl-ckstep){font-size:18px;margin:0 0 6px}
:where(.fl-tick){margin:0 0 6px;color:var(--muted)}
:where(.fl-tick[data-how="done"]){color:var(--ok,#52C28A)}
:where(.fl-ckphase){margin:0 0 6px;font-size:14px;color:var(--muted)}
:where(.fl-ckphase) strong{color:var(--ink)}
:where(.fl-ckcold){display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 10px;margin:0 0 8px;padding-block-end:8px;border-block-end:1px solid var(--line)}
:where(.fl-ckcold[hidden]){display:none}
:where(.fl-ckcold p){flex:1 1 160px;margin:0}
.fl-modebox [data-f][aria-pressed="true"],.fl-modebox [data-f][aria-pressed="true"]:hover{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}`;
function ensureCss() {
  if (typeof document === "undefined" || document.getElementById("fl-modes-css")) return;
  const s = document.createElement("style");
  s.id = "fl-modes-css";
  s.textContent = CSS;
  document.head.append(s);
}
let uid = 0;

export function createModes(o = {}) {
  const root = o.root;
  if (!root) throw new Error("modes: a root element is required");
  const cockpit = o.cockpit || null, rig = o.rig || null, ui = o.ui || null, P = o.P || null;
  const FA = o.facts || {}, store = o.store || safeStorage, loadFn = typeof o.loadModes === "function" ? o.loadModes : null;
  const ROWS = controlsList(o.controls), byId = new Map(ROWS.map((c) => [c.id, c]));
  const HSL = hotspotList(o.hotspots), HS = Object.fromEntries(HSL.map((h) => [h.id, h]));
  let sys = o.sys || null, variant = o.variant === "2023+" ? "2023+" : "2017-2022", PAID = !!o.paid, dead = false, modeName = "explore";
  let TEXTS;   // undefined = not asked yet · "loading" · null = not available here · the object once it arrived
  let VR = [], FR = {}, POOL = [];
  const index = () => { VR = variantRows(ROWS, variant); FR = frameSets(VR); POOL = quizPool(ROWS, HSL, variant); };
  index();
  const STD = stdRate(FA), TAU = lagTau(FA);
  const timers = new Set();
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); if (!dead) fn(); }, ms); timers.add(t); };
  const clearTimers = () => { for (const t of timers) clearTimeout(t); timers.clear(); };

  ensureCss();
  const n = ++uid;
  root.innerHTML = `<div class="fl-modes" dir="rtl" lang="ar"><div class="tabs fl-mtabs" role="tablist" aria-label="وضع القمرة">${MODES.map((m) => `<button type="button" role="tab" data-m="${m}" id="fl-mt-${n}-${m}" aria-selected="false" aria-controls="fl-mb-${n}">${esc(MODE_AR[m])}</button>`).join("")}</div><div class="fl-modebox" id="fl-mb-${n}" role="tabpanel" aria-live="polite"></div></div>`;
  const box = root.querySelector(".fl-modebox"), tabs = [...root.querySelectorAll("[data-m]")];

  // ---- lights and camera
  const lit = { select: [], step: [], ok: [], no: [] };
  function light(kind, ids) { lit[kind] = ids.slice(); try { cockpit?.setHighlight?.(ids.slice(), kind); } catch {} }
  function clearLights() { for (const k of ["step", "ok", "no"]) if (lit[k].length) light(k, []); }
  function go(id) { const c = byId.get(id); if (c && c.camera) try { rig?.setPreset?.(c.camera); } catch {} }
  // a step's elements, whole and near enough to press, with the panel round them (a preset split in parts may cut them, review eyes9);
  // every element in sight keeps its button
  function aim(ids) {
    try { const a = rig && rig.focus && cockpit && cockpit.layout ? aimAt(ids, cockpit.layout, rig.viewport) : null; if (a && rig.focus(a.ids, { points: a.points, open: true })) return; } catch {}
    if (ids[0]) go(ids[0]);
  }
  const elsOf = (hs) => VR.filter((c) => c.hotspot === hs).map((c) => c.id);
  const fb = () => { try { ui?.feedback?.(); } catch {} };

  // ---- the paid texts (as embed.js: asked once while paid; a retry after a failure)
  function texts() { if (TEXTS && typeof TEXTS === "object") return TEXTS; if (TEXTS === undefined && PAID && loadFn) loadTexts(); return null; }
  function loadTexts() { TEXTS = "loading"; Promise.resolve().then(() => loadFn()).then((d) => d, () => null).then((d) => { if (!dead && TEXTS === "loading") setTexts(d); }); }
  function setTexts(d) { if (dead) return; TEXTS = d && typeof d === "object" && Array.isArray(d.checklist) ? d : null; if (["check", "sim", "fail"].includes(modeName)) set(modeName); }
  const noTexts = () => `<div class="callout warn fl-flush"><strong class="ct">نصوص هذا الوضع لم تصل بعد</strong>تصل من الخادم بعد التأكد أن قسم سيسنا 172 مفتوح على حسابك.${loadFn ? ' <button type="button" class="btn ghost" data-ckretry>أعد المحاولة</button>' : ""}</div>`;
  const waitBox = () => (TEXTS === "loading" ? '<p class="muted">جارٍ تحميل نصوص هذا الوضع…</p>' : noTexts());

  // ---- modes
  function set(m) {
    if (dead || !MODES.includes(m)) return;
    modeName = m;
    clearTimers();
    for (const b of tabs) b.setAttribute("aria-selected", String(b.dataset.m === m));
    box.setAttribute("aria-labelledby", `fl-mt-${n}-${m}`);
    clearLights();
    if (m !== "quiz") QZ = null;
    if (m !== "explore" && !PAID) { box.innerHTML = DEFAULT_LOCK(); return; }
    if (m === "explore") box.innerHTML = '<p class="muted">اضغط أي جهاز أو مفتاح: تظهر بطاقته بما هو وماذا يفعل الطيار به. المفاتيح والأذرع والمقابض والراديو والطيار الآلي الأساسي تعمل الآن، ومفاتيح الشاشتين ونوافذهما وصفحاتهما تعمل.</p>';
    else if (m === "quiz") {
      // the quiz is answered from the cockpit only (a hit button, or the chooser of a group button, ق72): a sheet or a card left open
      // by another mode would act on an element instead of answering, so they close
      try { ui?.closeSheet?.(); ui?.closeCard?.(); } catch {}
      quizStart();
    }
    else if (m === "check") checkStart();
    else simUI(m);
  }

  // «أين الجهاز؟»
  let QZ = null;
  function quizStart() { QZ = { ids: pickQuiz(POOL), i: 0, score: 0, wait: false }; quizAsk(); }
  function quizAsk() {
    if (dead || modeName !== "quiz" || !QZ) return;
    if (QZ.i >= QZ.ids.length) {
      box.innerHTML = `<h3>النتيجة: <bdi>${QZ.score}</bdi> من <bdi>${QZ.ids.length}</bdi></h3><button type="button" class="btn" data-qz-again>مرة ثانية</button>`;
      if (QZ.score >= BADGE_SCORE) badge();
      return;
    }
    const h = HS[QZ.ids[QZ.i]];
    box.innerHTML = `<p class="muted">السؤال <bdi>${QZ.i + 1}</bdi> من <bdi>${QZ.ids.length}</bdi> · النقاط <bdi>${QZ.score}</bdi></p><h3>أين: ${bidi(h.name_ar)}؟</h3><p class="muted fl-qz-en" dir="ltr" lang="en">${esc(h.name_en)}</p><p data-qz-fb aria-live="assertive"></p>`;
    inSight(box.querySelector("p"));
  }
  // in a low drawer (a phone on its side) the answer, then the next question, comes in sight; nothing moves where all of it is seen
  function inSight(el) {
    try {
      const p = box.closest(".fl-dbody"); if (!p || !el || !el.offsetHeight) return;
      const r = p.getBoundingClientRect(), q = el.getBoundingClientRect();
      if (q.bottom + 8 > r.bottom) p.scrollTop += Math.ceil(q.bottom + 8 - r.bottom); else if (q.top - 8 < r.top) p.scrollTop -= Math.ceil(r.top - q.top + 8);
    } catch {}
  }
  // the same badge rule and key as embed.js (birjis-v2-progress, "cockpit_master" at 9 or more)
  function badge() {
    try {
      const p = JSON.parse(store.get("birjis-v2-progress") || "null") || { lessons: {}, parts: [], badges: [], days: [] };
      if (!Array.isArray(p.badges)) p.badges = [];
      if (!p.badges.includes("cockpit_master")) { p.badges.push("cockpit_master"); store.set("birjis-v2-progress", JSON.stringify(p)); }
    } catch {}
  }
  function quizAnswer(id) {
    if (!QZ || QZ.wait || QZ.i >= QZ.ids.length) return;
    const need = QZ.ids[QZ.i], ok = quizOk(need, id, byId, FR), right = elsOf(need), out = box.querySelector("[data-qz-fb]");
    light("ok", right);
    if (!ok) { light("no", [id]); if (right[0]) go(right[0]); }   // the right one is lit in green, and brought into view
    if (ok) QZ.score++;
    if (out) out.innerHTML = ok ? "صحيح!" : `ليس هذا. المطلوب مضاء بالأخضر: ${bidi(HS[need].name_ar)}`;
    inSight(out);
    QZ.i++;
    QZ.wait = true;
    fb();
    later(() => { if (!QZ) return; QZ.wait = false; light("ok", []); light("no", []); quizAsk(); }, ok ? 700 : 1800);
  }

  // checklist: the paid steps of the NXi panel; the step's elements light ("step") and the camera frames them; how a step is ticked:
  // CHECK_WANTS and checkRun above. «السابق» and «التالي» stay, ticked or not
  let CK = null;   // checkRun's list, with ids = the open step's elements, cold = the engine was seen stopped since the list began
  const TICK_AR = { done: "✓ تمّ هذا البند. اضغط «التالي».", hand: "نفّذه، ثم اضغط «تمّ».", set: "صحيح من البداية: أكّده.", wait: "اضبط المضيء كما يقول البند، فيُعلَّم وحده." };
  const holds = (want) => (sys ? evalExpect(want, { sw: sys.sw, out: sys.out }, { P, controls: ROWS }) : null);
  const engineOn = () => !!(sys && sys.out && sys.out.eng && sys.out.eng.running);
  function checkStart() {
    const T = texts();
    if (!T) { box.innerHTML = waitBox(); return; }
    const steps = stepsFor(T, "nxi");
    if (!steps.length) { box.innerHTML = noTexts(); return; }
    if (!CK || CK.steps.length !== steps.length) CK = Object.assign(checkRun(steps, holds), { ids: [], cold: false });
    else CK.steps = steps;
    showStep(CK.i);
  }
  function showStep(i) {
    const { steps } = CK, s = steps[i], w = CK.wants[i], ids = s.hs ? elsOf(s.hs).filter((id) => !w.ids || w.ids.includes(id)) : [];
    CK.open(i); CK.ids = ids;
    o.onStep?.(i);
    if (ids.length) aim(ids);
    box.innerHTML = `<p class="fl-ckphase"><strong>للتعليم فقط</strong> · ${bidi(s.phase)} · الخطوة <bdi>${i + 1}</bdi> من <bdi>${steps.length}</bdi> · أُنجز <bdi data-ck-count></bdi></p>
<p class="fl-ckstep">${factHTML(s.step, FA)}</p>
<p class="fl-tick" data-tick role="status"></p>
<div class="fl-ckcold" data-ck-warm hidden><p>المحرك يعمل، وهذه القائمة تبدأ من طائرة مطفأة.</p><button type="button" class="btn ghost" data-ck-cold>ابدأ التشغيل من الصفر</button></div>
<div class="toolbar fl-ckbar"><button type="button" class="btn ghost" data-ck-prev${i ? "" : " disabled"}>السابق</button>${ids.length ? '<button type="button" class="btn ghost" data-ck-goto>خذني إليه</button>' : ""}<button type="button" class="btn" data-ck-tick hidden></button><button type="button" class="btn" data-ck-next>${i < steps.length - 1 ? "التالي" : "من البداية"}</button></div>
<p class="muted">استخدم دائماً قائمة <bdi>POH</bdi> الفعلية لطائرتك. هذه الخطوات بكلماتنا لفهم المنطق.</p>`;
    showHow(); showWarm(); reveal();
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(reveal);   // again once the words are in the page's language (i18n.js): English may take a line more
  }
  // the open step whole in the drawer, over its buttons: on a small upright phone the row of scenarios and the line of a running engine
  // left only the buttons in sight, with no sentence of what is to be done (review SCR-1)
  function reveal() {
    if (modeName !== "check") return;
    try {
      const p = box.closest(".fl-panel"), ph = box.querySelector(".fl-ckphase"), t = box.querySelector("[data-tick]"), bar = box.querySelector(".fl-ckbar");
      if (!p || !ph || !p.offsetHeight) return;
      const r = p.getBoundingClientRect(), up = ph.getBoundingClientRect().top - r.top - 8;
      if (up < 0 || t.getBoundingClientRect().bottom + bar.offsetHeight + 8 > r.bottom) p.scrollTop += up;
    } catch {}
  }
  // where the open step stands: its line, its lights, the student's own button, the count
  function showHow() {
    const how = CK.how, t = box.querySelector("[data-tick]"), k = box.querySelector("[data-ck-tick]"), nx = box.querySelector("[data-ck-next]"), own = how === "hand" || how === "set";
    light("ok", how === "done" ? CK.ids : []);
    light("step", how === "done" ? [] : CK.ids);
    if (!t) return;
    t.textContent = TICK_AR[how]; t.dataset.how = how;
    if (!own && document.activeElement === k) nx.focus({ preventScroll: true });
    k.hidden = !own; if (own) k.textContent = how === "set" ? "أكّد" : "تمّ";
    nx.classList.toggle("ghost", own);
    box.querySelector("[data-ck-count]").textContent = String(CK.done.size);
  }
  // a list that began with the engine running (review eyes2): one line says so and offers the cold aircraft; the switch itself changes
  // nothing of the aircraft. Not once the engine has stopped: from there the list is worked through as it is
  function showWarm() { const e = box.querySelector("[data-ck-warm]"), on = !!o.onCold && !CK.cold && engineOn(); if (e && e.hidden === on) e.hidden = !on; }

  // simple simulation and failures: the six sliders of embed.js set what the displays show (state().simView) while the systems run
  const S = { ias: 90, alt: 3000, pitch: 2, roll: 0, hdg: 90, vs: 0, rpm: 2300, vsShown: 0, rate: 0 };
  let live = null;   // free flight: () => the flying aircraft's readings (setLive); the sliders and simView are not used then
  const LV = { rate: 0, vsShown: 0, vs: 0, lag: false };   // the last readings of the aircraft (live), for the mode's line
  const LIVE_NOTE = "في الطيران الحر تعرض الشاشات طائرتك كما تطير، لذلك لا منزلقات هنا (تظهر في «استكشاف» والطائرة على الأرض). هذا السطر من طيرانك الآن:";
  let failLast = "", outAcc = 0, outHtml = "", hintHtml = "";
  const failOn = (f) => failIsOn(sys, f);
  const FAILS = () => failList(variant).map((f) => [f, FAIL_AR[f]]);
  function effect(f) { const T = texts(), x = T && T.failures ? T.failures[f] : null; return x ? factHTML(x.effect_ar, FA) : ""; }
  function simUI(m) {
    const T = texts();
    const sl = (k, label, min, max, step = 1) => `<label class="field">${label} <output data-o="${k}"><bdi dir="ltr">${S[k]}</bdi></output><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${S[k]}"></label>`;
    if (m === "sim" && live) {
      box.innerHTML = `${T ? `<p class="muted">${factHTML(T.sim_intro_ar, FA)}</p>` : waitBox()}
<p class="muted" data-live-note>${LIVE_NOTE}</p><p class="muted" data-sim-out></p><p class="muted" data-sim-hint></p>`;
    } else if (m === "sim") {
      box.innerHTML = `${T ? `<p class="muted">${factHTML(T.sim_intro_ar, FA)}</p>` : waitBox()}
<div class="sims">${sl("ias", "السرعة <bdi>IAS (kt)</bdi>", 0, 170)}${sl("alt", "الارتفاع <bdi>(ft)</bdi>", 0, 12000, 50)}${sl("pitch", "الميل الطولي <bdi>°</bdi>", -20, 20)}${sl("roll", "الميلان <bdi>°</bdi>", -45, 45)}${sl("vs", "معدل الصعود <bdi>(ft/min)</bdi>", -1500, 1500, 50)}${sl("rpm", "<bdi>RPM</bdi>", 0, 2800, 10)}</div>
<p class="muted" data-sim-out></p><p class="muted" data-sim-hint></p>`;
    } else {
      box.innerHTML = `${T ? `<p class="muted">${factHTML(T.fail_intro_ar, FA)}</p>` : waitBox()}<div class="toolbar">${FAILS().map(([f, label]) => `<button type="button" class="btn ghost" data-f="${f}" aria-pressed="${failOn(f)}">${label}</button>`).join("")}</div><p data-fail-out></p><p class="muted" data-fail-hint></p><p class="muted" data-sim-out></p>`;
      const on = FAILS().map(([f]) => f).filter(failOn), f = on.includes(failLast) ? failLast : on[0], out = box.querySelector("[data-fail-out]");
      if (f && out) out.innerHTML = effect(f);   // drawn again with a failure still on: its explanation is back
    }
    outHtml = hintHtml = "";
    renderOut();
  }
  function toggleFail(f) {
    if (!sys) return;
    try { failToggle(sys, f); } catch {}
    fb();
    const now = failOn(f), out = box.querySelector("[data-fail-out]");
    if (now) failLast = f;
    if (out) out.innerHTML = now ? effect(f) : "";
    syncFails();
    try { ui?.update?.(sys); } catch {}
  }
  function syncFails() {
    for (const b of box.querySelectorAll("[data-f]")) { const v = String(failOn(b.dataset.f)); if (b.getAttribute("aria-pressed") !== v) b.setAttribute("aria-pressed", v); }
    hint("[data-fail-hint]", failHints(sys, variant, { live: !!live }));
  }
  function hint(sel, lines) {
    const h = box.querySelector(sel);
    if (!h) return;
    const html = lines.join(" ");
    if (html !== hintHtml) { hintHtml = html; h.innerHTML = html; }
  }
  function renderOut() {
    const o = box.querySelector("[data-sim-out]");
    if (!o) return;
    const R = live ? LV : S, lag = live ? LV.lag : TAU > 0;   // free flight: the aircraft's own turn rate and VSI
    const r = R.rate, chip = STD && Math.abs(Math.abs(r) - STD) < 0.3 ? ' <span class="chip ok">انعطاف بالمعدل القياسي</span>' : "";
    const html = `معدل الانعطاف <bdi dir="ltr">${r.toFixed(1)}°/s</bdi>${chip} · <bdi>VSI</bdi> يُظهر <bdi dir="ltr">${Math.round(R.vsShown)}</bdi> من <bdi dir="ltr">${Math.round(R.vs)} ft/min</bdi>${lag ? " (يتأخر قليلاً)" : ""}`;
    if (html !== outHtml) { outHtml = html; o.innerHTML = html; }
    const a = box.querySelector('input[data-k="alt"]'), ao = box.querySelector('[data-o="alt"] bdi');   // the altitude follows the set VS
    if (a && document.activeElement !== a) { const v = String(Math.round(S.alt / 50) * 50); if (a.value !== v) a.value = v; if (ao && ao.textContent !== v) ao.textContent = v; }
  }
  function simView() {
    if (!PAID || live || (modeName !== "sim" && modeName !== "fail")) return null;
    return simViewOf(S, sys && sys.out, P, modeName);
  }

  // ---- events
  root.querySelector(".fl-mtabs").addEventListener("click", (e) => { const b = e.target.closest("[data-m]"); if (b && !(o.onPick && o.onPick(b.dataset.m))) set(b.dataset.m); });
  root.querySelector(".fl-mtabs").addEventListener("keydown", (e) => {   // arrows move between the tabs (RTL: left = next)
    const i = tabs.indexOf(document.activeElement);
    if (i < 0 || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
    e.preventDefault();
    const d = (e.key === "ArrowLeft") === (getComputedStyle(root.querySelector(".fl-mtabs")).direction === "rtl") ? 1 : -1;
    const shown = tabs.filter((t) => t.offsetParent || t === tabs[i]);   // the page shows no tab for what the bar's switch holds (flight.css)
    shown[(shown.indexOf(tabs[i]) + d + shown.length) % shown.length].focus();
  });
  box.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || dead) return;
    if (b.hasAttribute("data-ckretry")) { if (TEXTS === null) TEXTS = undefined; set(modeName); }
    else if (b.hasAttribute("data-qz-again")) quizStart();
    else if (b.hasAttribute("data-ck-cold")) o.onCold?.();
    else if (CK && b.hasAttribute("data-ck-prev")) showStep(Math.max(0, CK.i - 1));
    else if (CK && b.hasAttribute("data-ck-next")) showStep((CK.i + 1) % CK.steps.length);
    else if (CK && b.hasAttribute("data-ck-goto")) aim(CK.ids);
    else if (CK && b.hasAttribute("data-ck-tick")) { CK.confirm(); fb(); showHow(); }
    else if (b.dataset.f) toggleFail(b.dataset.f);
  });
  box.addEventListener("input", (e) => {
    const r = e.target.closest("input[data-k]");
    if (!r || !(r.dataset.k in S)) return;
    S[r.dataset.k] = Number(r.value);
    const o = box.querySelector(`[data-o="${r.dataset.k}"] bdi`);
    if (o) o.textContent = r.value;
  });

  function onTap(id) {
    if (dead || !byId.has(id)) return false;
    if (modeName === "quiz" && PAID && QZ && QZ.i < QZ.ids.length) { quizAnswer(id); return true; }
    // the checklist's own element: the step's line in the mode panel is its feedback, and the card (docked over that panel, ق57) would
    // hide it, so no card then (and an open one closes)
    if (modeName === "check" && PAID && CK && CK.ids.includes(id)) { light("select", [id]); try { ui?.closeCard?.(); } catch {} return false; }
    light("select", [id]);
    try { ui?.card?.(id, sys); } catch {}
    return false;
  }
  function onGroup(groupId, ids) {
    if (dead || !(modeName === "quiz" && PAID && QZ && QZ.i < QZ.ids.length)) return false;
    if (QZ.wait) return true;
    try { ui?.sheet?.(ids, { sys, title: "أيّها تقصد؟", pick: (id) => quizAnswer(id) }); } catch {}
    return true;
  }
  function tick(dt) {
    if (dead || !PAID) return;
    if (modeName === "check" && CK) { if (!engineOn()) CK.cold = true; if (CK.look()) showHow(); showWarm(); }
    if (modeName === "sim" || modeName === "fail") {
      const h = Math.min(0.25, Math.max(0, Number(dt) || 0));
      if (live) {   // free flight: the line reads the aircraft (the sliders' state stays as it was)
        let L = null;
        try { L = live(); } catch {}
        const v = (x) => (Number.isFinite(Number(x)) ? Number(x) : 0);
        if (L) { LV.rate = v(L.turn_dps); LV.vsShown = v(L.vsi_fpm); LV.vs = v(L.vs_fpm); LV.lag = !!L.lag; }
      } else simAdvance(S, h, TAU);
      outAcc += h;
      if (outAcc >= 0.25) { outAcc = 0; renderOut(); }
      if (modeName === "fail") syncFails();
      else hint("[data-sim-hint]", simHints(sys, variant, P, { live: !!live }));
    }
  }

  set("explore");
  if (PAID && loadFn) loadTexts();

  return {
    set,
    get name() { return modeName; },
    onTap, onGroup, tick, reveal,
    state() {
      return {
        mode: modeName, paid: PAID, variant,
        texts: TEXTS === undefined ? "none" : TEXTS === "loading" ? "loading" : TEXTS ? "ready" : "unavailable",
        simView: simView(),
        quiz: modeName === "quiz" && QZ ? { ids: QZ.ids.slice(), i: QZ.i, score: QZ.score } : null,
        check: modeName === "check" && CK ? { i: CK.i, n: CK.steps.length, done: [...CK.done].sort((a, b) => a - b), ids: CK.ids.slice(), how: CK.how } : null,
        fail: { alt_static: failOn("alt_static"), vacuum: failOn("vac"), backup: failOn("backup") },
      };
    },
    // a sign-in or a payment after the start: the open mode is drawn again (lock box or the mode itself)
    setPaid(p) {
      if (dead) return;
      const was = PAID;
      PAID = !!p;
      if (PAID && !was && TEXTS === null) TEXTS = undefined;
      if (PAID && TEXTS === undefined && loadFn) loadTexts();
      if (was !== PAID) set(modeName);
    },
    setSys(s) { if (dead) return; if (s !== sys) CK = null; sys = s || null; if (modeName === "check" && PAID) checkStart(); if (modeName === "fail") syncFails(); },
    // free flight (review F1): fn() → { turn_dps, vsi_fpm, vs_fpm, lag } of the flying aircraft, or null for the cockpit screen
    setLive(fn) { if (dead) return; const was = !!live; live = typeof fn === "function" ? fn : null; if (was !== !!live && (modeName === "sim" || modeName === "fail")) set(modeName); },
    // a tick of the checklist was made on the other panel (its elements differ): the list starts again on this one (ق72)
    setVariant(v) { if (dead) return; const nv = v === "2023+" ? "2023+" : "2017-2022"; if (nv !== variant) CK = null; variant = nv; index(); QZ = null; set(modeName); },
    destroy() {
      if (dead) return;
      clearTimers();
      clearLights();
      if (lit.select.length) light("select", []);
      dead = true;
      root.innerHTML = "";
    },
  };
}
