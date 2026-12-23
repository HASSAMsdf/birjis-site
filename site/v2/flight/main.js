// /c172/flight/: the live Cessna 172S cockpit, the free flight screen and the start screen of the flight game (docs/flight-design.md
// «الشاشات» 1, 2 and 4, docs/flight-contract.md). The start screen offers the cockpit and free flight (the missions, the full flight and
// the logbook get their cards when they do something: decision ق138). The cockpit screen runs the live aircraft through sim/loop.js at a
// fixed 1/120 s step (the systems, the autopilot's servos, the flight model and the air data; F14, decision ق116), the chocks in on the
// ramp, draws the panel with cockpit3d.js and displays.js, and puts the hit buttons (hits.js), the card and bottom sheet (ui.js) and the
// five modes (modes.js) over it. The free flight screen (Phase 5, W7: docs/flight-contract.md «Phase 5, core (free flight)», decisions
// ق138–ق149) is the same cockpit screen on the same loop, started at one of seven places of the home airport (freeflight.js), with the
// chocks out, the world drawn under the cockpit (world.js, renderLayered), the flight controls over the stage's edges (controls.js), the
// outside cameras (extcam.js, exterior.js), the sounds (audio.js), the settings (settings.js), a small bar, the touchdown toasts and the
// crash screen; on a phone it asks for landscape.
//
// Gating (decision ق1): the same line as site/v2/cockpit/main.js. Explore is free; the other modes and free flight are for section 1 or
// an admin, and the modes' texts come only from GET /api/cockpit/1 (loadModes), never from this bundle. To change who may play, change
// gate().
// Every control is a plain input forwarded to sys.set / press / release / turn (decision ق23). The env handed to sys.step is the
// loop's (the flight model's, with the air data's airspeed, altitude and vertical speed); the instruments read the air data.
// window.__flight is the test hook of the contract (tests/flight_cockpit_test.js, tests/flight_free_test.js); window.__sim is
// sim/hook.js on this page's loop (tests/flight_sim_hook_test.js).
import * as THREE from "three";
import FACTS from "birjis:facts";   // content/facts + facts.d as {key:{value,unit,status}} (a virtual module of tools/pages/build.mjs)
import VALUES from "../../../data/c172s-training-values.json" with { type: "json" };
import CONTROLS from "../../../data/cockpit-controls.json" with { type: "json" };
import CK from "../../../content/c172/cockpit.json" with { type: "json" };
import WORLD from "../../../data/world.json" with { type: "json" };
import AVIONICS from "../../../data/avionics.json" with { type: "json" };
import CHECKLISTS from "../../../data/checklists.json" with { type: "json" };   // the MFD checklists' structure (no text: step B6-A)
import MISSIONS from "../../../data/missions.json" with { type: "json" };       // the missions' structure and titles (no text: Phase 6)
import { me as whoAmI } from "../common.js";
import { makeParams } from "../../../sim/params.js";
import { createSystems } from "../../../sim/systems.js";
import { createFdm } from "../../../sim/fdm.js";
import { createAirdata } from "../../../sim/airdata.js";
import { createAutopilot } from "../../../sim/autopilot.js";
import { createGround } from "../../../sim/ground.js";
import { createNav } from "../../../sim/nav.js";
import { createLoop, MAX_FRAME, MAX_STEPS, STEP } from "../../../sim/loop.js";
import { createSimHook } from "../../../sim/hook.js";
import { pressureAlt, indicatedAlt, STD_INHG, RHO0, FT } from "../../../sim/atmosphere.js";   // ISA: the physical constants once
import { createDisplays, pokeFirst } from "./displays.js";
import { createCockpit } from "./cockpit3d.js";
import { createCameraRig, partWords, zoomSets } from "./camera.js";
import { createHits, nearestFirst, NEAR_CAP } from "./hits.js";   // NEAR_CAP: an ad hoc cluster's sheet lists at most this many
import { createUI, sheetKind, springs, esc, factHTML, bidi } from "./ui.js";
import { createModes, isaTempC, isaSigma } from "./modes.js";
import { buildChecklists } from "../../../sim/checklists.js";
import { checklistPanel, missionListsHTML, CHK_CSS } from "./chk_panel.js";
import { createWorld, renderLayered } from "./world.js";
import { cameraPose } from "./world_frame.js";
import { createExterior } from "./exterior.js";
import { extInputs } from "./world_ext.js";
import { createExtCam } from "./extcam.js";
import { createControls } from "./controls.js";
import { createSettings, settingsForm } from "./settings.js";
import { createAudio, soundParams, audioConsts } from "./audio.js";
import { freeStarts, startById, applyStart, hashOf, idOfHash, partsHTML, partsText, stateParts, fdmToast, crashInfo, blendKin } from "./freeflight.js";
import { createStageClock, createFrameStats, createDprGovernor, createSlowWatch, hudLines, STAGES, DPR_CAP } from "./perf.js";
import { createWalkaround, pickItems, ITEMS, ITEM_IDS, POINTS as WALK_POINTS } from "../../../sim/walkaround.js";
import { createRng } from "../../../sim/rng.js";
import { createWalkUI } from "./walkaround.js";
import { createRadioCalls } from "../../../sim/radio_calls.js";
import { radioCardHTML, radioLogHTML, sayText, AR as RADIO_AR } from "./radio_view.js";
import { createMission, unlocked, resolveRef, trafficOf } from "../../../sim/mission.js";
import { createLogbook, notSavedText } from "./logbook.js";
import { logbookHTML } from "./logbook_view.js";
import { ladderHTML, briefHTML, topHTML, coachHTML, progressHTML, debriefHTML, itemHTML, listName, missionName, PHASE_AR } from "./mission_view.js";
import { goalOf, LEG_MISSED_AR } from "./mission_goal.js";
import { RULE_AR } from "./mission_view.js";

const P = makeParams(VALUES);
const ROWS = CONTROLS.controls, byId = new Map(ROWS.map((c) => [c.id, c])), GROUP_NAMES = CONTROLS.groups || {};
const PRESETS = Object.entries(CONTROLS.cameras || {});   // [name, Arabic label] in the data's order
// UI words for the views the rig adds itself: a derived preset with no label in the data, and the halves of a split preset
const VIEW_AR = { yoke: "المقودان" };
const VAR_KEY = "birjis-ck-var", VARIANTS = ["2023+", "2017-2022"];   // the flat cockpit's key and default (embed.js)
const SEED = 1;           // the systems' and the turbulence's seed on this page (window.__sim.seed(n) changes the turbulence's)
const LONG_MS = 500;      // UI: a press this long on a spring position's element holds it (START, TEST, RESET)
const KNOB_PX = 12;       // UI: vertical drag per knob click
const LOOK_PX = 10;       // UI: a press that moves this far on empty space is a head look
const SKY = "#9cc3e6";    // UI: the sky seen through the windshield
// keys that act while held down (transmit on either wheel's PTT or the hand mic; A/P TRIM DISC held = trim interrupt; CWS held = steer by hand)
const HELD_KEYS = new Set(["ptt", "ptt_left", "hand_mic", "ap_disc", "cws"]);
const APT = (WORLD.airports || [])[0] || null;
const PARK = (APT && APT.parking && APT.parking[0]) || { pos: [0, 0], hdg: 360 };
// pressureAlt(elevFt, qnhInHg): the pressure altitude (ft) of a place at elevFt where the altimeter setting is qnhInHg, and its
// inverse indicatedAlt(pressureAltFt, baroInHg), what an altimeter set to baro reads: sim/atmosphere.js (ISA, ICAO constants)
// The home airport of data/world.json: its elevation, and its altimeter setting when the world gives one (qnh_inhg). None today,
// so a standard day: QNH = the standard altimeter setting (av.std_baro_inhg, what STD BARO sets), and the altimeters set to it read
// the field elevation on the ramp.
const FIELD_FT = Number(APT && APT.elev_ft) || 0;
const FIELD_QNH = Number(APT && APT.qnh_inhg) > 0 ? Number(APT.qnh_inhg) : P.has("av.std_baro_inhg") ? Number(P.v("av.std_baro_inhg")) : STD_INHG;
const FIELD_PA = pressureAlt(FIELD_FT, FIELD_QNH);
// The parked environment, what __flight.env gives on the start screen (no aircraft yet): standing on the ramp of the home airport,
// still air, ISA at its pressure altitude (physical constants, not aircraft numbers). On the cockpit screen the env is the loop's.
const PARKED_ENV = { tas_ms: 0, rho: RHO0 * isaSigma(FIELD_PA), oat_c: isaTempC(FIELD_PA), onGround: true, alt_ft: FIELD_PA, hdg_deg: PARK.hdg, vs_fpm: 0, pitch_deg: 0, roll_deg: 0,
  x_m: PARK.pos[0], z_m: PARK.pos[1] };
// The weather of the flight model: the home airport's altimeter setting at its elevation (a standard day when the world gives none)
const WX = { qnh_inhg: FIELD_QNH, ref_m: FIELD_FT * FT };
// the page's per-step data for the avionics (sim/loop.js setArrays): the MFD checklists' file
const ARR = { checklists: null };
let GROUND = null;       // the terrain and the paved areas of the world (sim/ground.js), made on the first cockpit screen
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
const RM = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
// ---- free flight (Phase 5, W7)
const STARTS = freeStarts(WORLD, P);   // the seven starts of the home airport (freeflight.js)
const FLY_HITS_MS = 100;    // UI: in flight the hit buttons follow the moving yoke at most this often (ms; ق144)
const FLY_HEAD_UP_DEG = 8;  // UI: in flight the eye starts with the head raised this much from the PFD, to see out (ق142)
// UI: the cockpit's two lights (cockpit3d.js) at each time of day, a share of their day intensity (ق164): dim enough at night
// that the airfield lights and the displays stand out, light enough that the controls stay readable
const COCKPIT_LIGHT = { day: 1, dusk: 0.6, night: 0.3 };
const FDM_KEEP = 512;       // the flight model's events kept for window.__sim.events() in flight (as sim/loop.js MAX_EVENTS)
const COARSE = typeof matchMedia === "function" ? matchMedia("(pointer: coarse)") : null;   // a touch screen: quality "auto" = low
// a phone held upright: free flight is landscape only (ق149), the cockpit screen keeps working upright
const FLY_ROTATE_MAX_W = 600;   // UI: px, the widest screen still treated as a phone held upright
const ROT = typeof matchMedia === "function" ? matchMedia(`(orientation: portrait) and (max-width: ${FLY_ROTATE_MAX_W}px)`) : null;
const qualityOf = (q) => (q === "low" || q === "high" ? q : COARSE && COARSE.matches ? "low" : "high");
// the frame budget (Phase 5, W10; plan §4 «Performance»; perf.js): ?perf=1 shows the HUD and adds a User Timing measure
// («fl:<stage>») around each stage of every flight frame, for a trace on a phone through remote debugging; the stage times
// themselves are always kept (a few performance.now() calls a frame) for the adaptive pixel ratio and __flight.perf()
const PERF_ON = (() => { try { return new URLSearchParams(location.search).get("perf") === "1"; } catch { return false; } })();
const PERF_HUD_MS = 500;    // UI: the HUD is written at most this often (and the User Timing entries cleared then)
// the radio calls (Phase 6, M8, ق168): the cockpit's transmit keys (data/cockpit-controls.json rows whose state is radio.ptt*: the
// wheels' PTT, the hand microphone, as sim/radios.js reads them); the card's hold-to-talk key holds the right wheel's, "ptt"
const PTT_KEYS = ROWS.filter((c) => /^radio\.ptt/.test(c.state_key || "")).map((c) => c.state_key), PTT_ID = "ptt";
// the walk-around (ق166): offered on the ground below this ground speed with the engine below this RPM (UI: «standing, engine
// off»), the failures its items may hold, and the free flight's seed step per walk-around (a free flight's own draws)
const WALK_GS_KT = 1, WALK_RPM = 50, WALK_FAILS = ["pitot_blocked"], WALK_SEED_K = 7919;
// the pixel ratio of quality "high": the screen's, at most DPR_CAP (1.5); "low" draws at 1 (ق143); the adaptive pixel ratio
// drops "high" to 1 on a slow device and puts it back (perf.js createDprGovernor)
const dprCap = () => Math.min((typeof window !== "undefined" && window.devicePixelRatio) || 1, DPR_CAP);
const dprOf = (q) => (q === "low" ? 1 : dprCap());
// ---- the missions (Phase 6, core 1: docs/flight-contract.md «Phase 6, core (mission screens)», decisions ق170–ق176)
const MIS = MISSIONS.missions.filter((m) => m.graded !== false);   // the ladder, in the file's order
const misById = new Map(MISSIONS.missions.map((m) => [m.id, m]));
const FULL_ID = "m9_full";      // the full flight's card on the start screen (its own unlock rule)
const BOOK = createLogbook({ P });   // the pilot's logbook in this browser (birjis-v2-progress.flight, birjis-flight-log)
const COACH_MS = 6000;          // UI: a coach line stays this long (the coach itself says at most one line per game.coach.min_gap_s)
const MPAINT_MS = 250;          // UI: the mission's top bar and side panel are rewritten at most this often (and only when changed)
const MLOG_KEEP = 500;          // the mission events kept for window.__flight.mission.events()
// a checklist item's first control (data/checklists.json): its public name when the subscriber's line is not here, and «خذني إليه»
const ITEM_CTL = new Map();
for (const g of CHECKLISTS.groups || []) for (const l of g.lists || []) for (const it of l.items || []) if (!ITEM_CTL.has(it.id) && it.controls && it.controls.length) ITEM_CTL.set(it.id, it.controls[0]);
// the refusals of sim/mission.js in Arabic (a tap the mission does not take now)
const REFUSE_AR = { walk_not_done: "أكمل جولة الفحص أولاً", not_on_ground: "على الأرض والمحرك متوقف فقط", not_seen: "افحص مكانه في الجولة أولاً",
  not_secure: "في مرحلة التأمين فقط", not_preflight: "في الفحص الخارجي فقط", nothing_to_fix: "لا شيء يُصلح هنا" };
const INSTALL_AR = { chocks: "ضع حواجز العجلة", pitot_cover: "ضع غطاء أنبوب البيتوت" };
const gradesNow = () => { try { const m = BOOK.read().summary.missions || {}; return Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v.best])); } catch { return {}; } };
const isOpen = (id) => unlocked(MISSIONS, id, gradesNow());
const attemptOf = (id) => { try { const m = (BOOK.read().summary.missions || {})[id]; return (m && m.n ? m.n : 0) + 1; } catch { return 1; } };
RULE_AR.leg_missed = LEG_MISSED_AR;   // the debrief's words for a leg passed over (ق216)
// the place of a mission's numbers the briefing names: the pattern altitude of its airport and the side of its circuit, its cruise altitude
function ctxOf(def) {
  const apt = (WORLD.airports || []).find((a) => a.ident === ((def.arr && def.arr.apt) || (def.dep && def.dep.apt))) || APT;
  const o = { tpa_ft: apt && Number.isFinite(apt.tpa_ft) ? apt.tpa_ft : null };
  o.traffic = trafficOf(WORLD, def);
  if (def.cruise_ft !== undefined) try { o.cruise_ft = resolveRef(P, def.cruise_ft); } catch {}
  return o;
}
// the airport within 5 NM of a place (the logbook's dep / arr of a free flight, as sim/mission.js nearestApt)
function aptNear(x, z) {
  let best = null, bd = Infinity;
  for (const a of WORLD.airports || []) { const d = Math.hypot(a.pos[0] - x, a.pos[1] - z); if (d < bd) { bd = d; best = a; } }
  return best && bd < 5 * 1852 ? best.ident : null;
}
const misHash = (h, pre) => { const m = new RegExp(`^#${pre}-([a-z0-9_]+)$`).exec(String(h || "")); return m && misById.has(m[1]) && misById.get(m[1]).graded !== false ? m[1] : null; };

// decision ق1: explore is free; the other modes (and later the missions) need section 1 or an admin
async function gate() {
  const me = (await whoAmI()).user || null;
  return !!(me && (me.admin || me.ent?.["1"]?.live));
}
// the paid mode texts: null on 401/402, a network error or a broken answer (as site/v2/cockpit/main.js)
async function loadModes() {
  try { const r = await fetch("/api/cockpit/1", { credentials: "same-origin" }); return r.ok ? (await r.json()).modes || null : null; } catch { return null; }
}
// one request for the modes' texts and the MFD checklists' texts (both in the same answer); a failure is asked again next time
let modesP = null;
function modesOnce() { if (!modesP) modesP = loadModes().then((m) => { if (!m) modesP = null; return m; }); return modesP; }
// The MFD checklists (step B6-A, decision ق62): the public structure (data/checklists.json) and the subscriber's texts (mfd_checklists of
// GET /api/cockpit/1) make the unit's checklist file, handed to the avionics in the env of every step (ARR.checklists through the
// loop's arrays). Without it (a
// free explorer, or the texts not here yet) the unit has no file: CHKLIST is not available and the page says NO CHECKLIST FILE.
const CHK = { texts: null, loading: false };
function feedChecklists() {
  if (!PAID || CHK.texts || CHK.loading) { if (CHK.texts) { ARR.checklists = buildChecklists(CHECKLISTS, CHK.texts, { variant, P }); if (C) C.loop.setArrays(ARR); } return; }
  CHK.loading = true;
  modesOnce().then((m) => {
    CHK.loading = false;
    CHK.texts = m && m.mfd_checklists && typeof m.mfd_checklists === "object" ? m.mfd_checklists : null;
    ARR.checklists = CHK.texts ? buildChecklists(CHECKLISTS, CHK.texts, { variant, P }) : null;
    if (C) { C.loop.setArrays(ARR); C.dirty = true; try { C.ui.update(C.sys); } catch {} }
  }, () => { CHK.loading = false; });
}
// the flight game's texts (modes.flight_game and modes.mfd_checklists of the same answer): the briefings, the coach's lines, the
// debrief's tips, the checklists' lines; asked only on a mission's screens (never for a visitor, never on the start screen)
const GAME = { texts: null, mfd: null };
function gameTexts() {
  if (!PAID) return Promise.resolve(null);
  return modesOnce().then((m) => {
    if (m && m.flight_game && typeof m.flight_game === "object") GAME.texts = m.flight_game;
    if (m && m.mfd_checklists && typeof m.mfd_checklists === "object") GAME.mfd = m.mfd_checklists;
    return GAME.texts;
  }, () => null);
}

let PAID = false, GATED = false, GATE = null;   // GATED: the sign-in answer is here (gate() resolved)
let variant = VARIANTS.includes(store.get(VAR_KEY)) ? store.get(VAR_KEY) : "2023+";
let C = null;            // the open cockpit screen, or null on the start screen
let lastLeave = null;    // { start, end, same } renderer.info.memory around the last cockpit screen
let pushed = false;      // the #cockpit / #fly-<start> history entry is ours
const root = document.getElementById("flight");
// a screen of this page shows from its top under the sticky header, whose height differs (one line on the site, two lines on a narrow phone in the Claude copy)
{ const head = document.querySelector("header.top,.rv-top"), fit = () => { root.style.scrollMarginBlockStart = `${Math.ceil(head.getBoundingClientRect().height) + 10}px`; };
  if (root && head) { fit(); try { new ResizeObserver(fit).observe(head); } catch {} } }
const noticeEl = document.getElementById("flNotice");
if (noticeEl && P.notice) noticeEl.textContent = P.notice;

function start() {
  renderStart();
  GATE = gate().then((p) => { PAID = p; }, () => { PAID = false; }).then(() => {
    GATED = true;
    if (C) { C.modes.setPaid(PAID); feedChecklists(); C.ui.update(C.sys); }
    renderStart();
  });
  window.addEventListener("popstate", route);
  route();
}
// the screen of the address: #cockpit = the cockpit, #fly-<start> = free flight from that start (a subscriber's), #play-<mission> = a
// mission in flight (ق170); #missions (the ladder), #mission-<id> (its briefing) and #logbook are screens of the start page
// (renderStart reads the address); else the start screen
const flyIdOf = (h) => { const id = idOfHash(h); return id && startById(STARTS, id) ? id : null; };
function route() {
  const h = location.hash;
  let left = false;
  if (C && h !== C.hash) { leave({ fromHistory: true }); left = true; }
  if (C) return;
  if (h === "#cockpit") enter({ push: false });
  else if (flyIdOf(h)) flyWhenAllowed(flyIdOf(h), false);
  else if (misHash(h, "play")) playWhenAllowed(misHash(h, "play"), false);
  else if (!left) renderStart();   // leave() drew the screen of the address already
}
// a click on a link of the start page to one of its screens (#missions, #mission-<id>, #logbook, back to the start): a history
// entry of ours, then the screen (the browser's back button comes back through popstate → route)
function nav(hash) {
  const url = location.pathname + location.search + (hash && hash !== "#" ? hash : "");
  if (location.hash !== (hash === "#" ? "" : hash)) history.pushState(null, "", url);
  startMsg = logMsg = "";
  renderStart({ top: true });
}
// a mission waits for the sign-in answer like free flight; a visitor (or a mission still locked) gets its briefing screen, where the
// lock shows; the test hook may start any mission (o.force) for a subscriber
function playWhenAllowed(id, push, gesture = false, o = {}) {
  const go = () => {
    if (C) return;
    if (PAID && (o.force || isOpen(id))) { enter({ push, mission: id, gesture, attempt: o.attempt, aids: o.aids }); return; }
    if (misHash(location.hash, "play")) history.replaceState(null, "", location.pathname + location.search + "#mission-" + id);
    renderStart();
  };
  if (GATED) go(); else if (GATE) GATE.then(go);
}
// free flight waits for the sign-in answer; a visitor without section 1 stays on the start screen, where the card shows the lock
function flyWhenAllowed(id, push, gesture = false) {
  const go = () => {
    if (C) return;
    if (PAID) { enter({ push, fly: id, gesture }); return; }
    if (flyIdOf(location.hash)) history.replaceState(null, "", location.pathname + location.search);
    renderStart();
    try { root.querySelector(".fl-free")?.scrollIntoView({ block: "nearest" }); } catch {}
  };
  if (GATED) go(); else if (GATE) GATE.then(go);
}

// ---------------------------------------------------------------- start screen
// The start screen's cards (decisions ق138, ق171): the cockpit (free to explore), the missions, the full flight, free flight and the
// pilot's logbook. The last four are for section 1 or an admin (gate(), ق1): a visitor sees the lock with the subscribe link; before
// the sign-in answer a waiting line. The missions, the briefing and the logbook are screens of this page (#missions,
// #mission-<id>, #logbook); a mission in flight is the flight screen (#play-<id>).
const WAIT_HTML = '<p class="muted" role="status">نتأكد من حسابك…</p>';
const lockHTML = (what, cls = "") => `<div class="locked ${cls}"><div class="lk" aria-hidden="true">🔒</div><p>${what} يحتاج كود تفعيل لقسم سيسنا 172. استكشاف القمرة مفتوح للجميع.</p><a class="btn" href="/account/?next=%2Fc172%2Fflight%2F#code">عندي كود</a></div>`;
function freeCard() {
  const body = !GATED ? WAIT_HTML
    : PAID ? `<div class="fl-starts" role="group" aria-label="من أين تبدأ الرحلة؟">${STARTS.map((st) => `<button type="button" class="fl-startbtn" data-fly="${esc(st.id)}"><span class="fl-st-t">${partsHTML(st.title, esc)}</span><span class="fl-st-n">${partsHTML(st.note, esc)}</span></button>`).join("")}</div>`
    : lockHTML("الطيران الحر", "fl-flylock");
  return `<section class="card fl-free" aria-labelledby="flFreeT"><h3 id="flFreeT" data-en="Free flight">طيران حر</h3><p class="muted">الطائرة نفسها بقمرتها الحيّة حول المطار التدريبي: كل مفتاح ومقبض يعمل، والعالم يظهر من النوافذ، مع أدوات تحكم باللمس ولوحة المفاتيح وكاميرا من الخلف ومن البرج وأصوات المحرك والريح. اختر من أين تبدأ؛ على الهاتف أمسكه بالعرض.</p>${body}</section>`;
}
// the missions' cards: the ladder (with how far the pilot is), the full flight (mission 9, open by its own rule), the logbook
function missionCards() {
  const book = PAID ? (() => { try { return BOOK.read(); } catch { return null; } })() : null;
  const done = book ? MIS.filter((m) => { const x = book.summary.missions[m.id]; return x && x.best; }).length : 0;
  const full = misById.get(FULL_ID), fullOpen = PAID && isOpen(FULL_ID), after = full && full.unlock ? misById.get(full.unlock.after) : null;
  const misBody = !GATED ? WAIT_HTML : PAID ? `<p class="fl-mc-k">أنجزت ${ltrN(done)} من ${ltrN(MIS.length)}</p><a class="btn" href="#missions" data-nav data-en="Open the missions">افتح المهمات</a>` : lockHTML("المهمات", "fl-mlock");
  const fullBody = !GATED ? WAIT_HTML : !PAID ? lockHTML("الرحلة الكاملة", "fl-mlock")
    : fullOpen ? `<a class="btn" href="#mission-${FULL_ID}" data-nav data-en="Briefing">الإيجاز</a>`
    : `<p class="fl-mis-lock"><span aria-hidden="true">🔒</span> تُفتح بعد «${after ? missionName(P, after)[0] : ""}» بدرجة <bdi dir="ltr">${esc((full && full.unlock && full.unlock.min_grade) || "C")}</bdi> أو أعلى.</p><a class="btn ghost" href="#missions" data-nav>المهمات</a>`;
  const t = book ? book.summary.total : null;
  const logBody = !GATED ? WAIT_HTML : !PAID ? lockHTML("دفتر الطيار", "fl-mlock")
    : `<p class="fl-mc-k">${t && t.n ? `${ltrN(t.n)} رحلة · ${ltrN(t.landings)} هبوط` : "لم تطر بعد على هذا الجهاز"}</p><a class="btn" href="#logbook" data-nav data-en="Open the logbook">افتح الدفتر</a>`;
  return [
    `<section class="card fl-mcard" data-card="missions" aria-labelledby="flMisT"><h3 id="flMisT" data-en="Missions">المهمات</h3><p class="muted">سلّم من مهمات قصيرة: الفحص الخارجي، التشغيل، التاكسي، الإقلاع، دورة المطار، الريح الجانبية، الأعطال، ورحلة بين مطارين. لكل مهمة إيجاز ومدرّب وقائمة فحص تؤشّر نفسها، وتقييم بمعايير الاختبار العملي.</p>${misBody}</section>`,
    `<section class="card fl-mcard" data-card="full" aria-labelledby="flFullT"><h3 id="flFullT" data-en="Full flight">رحلة كاملة</h3><p class="muted">${esc(full ? full.title_ar : "")}: من الجولة حول الطائرة وتشغيلها إلى الإقلاع ودورة المطار والهبوط ثم إيقافها وتأمينها، بكل القوائم.</p>${fullBody}</section>`,
    `<section class="card fl-mcard" data-card="logbook" aria-labelledby="flLogT"><h3 id="flLogT" data-en="Pilot logbook">دفتر الطيار</h3><p class="muted">كل رحلة بساعات المحرك والطيران ومرات الهبوط، وأفضل درجة لكل مهمة، محفوظة في هذا المتصفح.</p>${logBody}</section>`,
    freeCard(),   // last, over the whole row (flight.css): its seven starts make it much taller than the others
  ];
}
const ltrN = (n) => `<bdi dir="ltr">${nf.format(Number(n) || 0)}</bdi>`;
let startMsg = "";   // the message above the screen's body, whichever it is (no WebGL, or its context lost: ق206), kept when the sign-in answer redraws it
let retryTo = {};    // what the message's «أعد المحاولة» opens (ق206): { fly }, { mission, attempt, aids }, {} the cockpit
let logMsg = "";     // above it: a free flight the logbook could not save (ق205); gone with the next screen or flight
let lastSub = "start";   // the start page's screen drawn last ("brief:<id>" for a briefing): a new one scrolls into view
// which screen of the start page the address names: "start", "missions", "brief" (#mission-<id>) or "logbook"
const subOf = (h) => (h === "#missions" ? "missions" : h === "#logbook" ? "logbook" : misHash(h, "mission") ? "brief" : "start");
function renderStart(o = {}) {
  if (!root) return;
  let sub = subOf(location.hash);
  // a visitor (or anyone before the sign-in answer, who sees the waiting lines) is on the start screen, where the cards show the lock;
  // after the answer a visitor's address goes back to the start page's own
  if (sub !== "start" && !(GATED && PAID)) { if (GATED) history.replaceState(null, "", location.pathname + location.search); sub = "start"; }
  // a locked mission's briefing: the ladder, which says what opens it
  if (sub === "brief" && !isOpen(misHash(location.hash, "mission"))) { history.replaceState(null, "", location.pathname + location.search + "#missions"); sub = "missions"; }
  const act = document.activeElement, had = root.contains(act) ? (act.hasAttribute("data-enter") ? "[data-enter]" : act.dataset.fly ? `[data-fly="${act.dataset.fly}"]` : act.dataset.mission ? `[data-mission="${act.dataset.mission}"]` : act.hasAttribute("data-go") ? "[data-go]" : act.hasAttribute("data-retry") ? "[data-retry]" : null) : null;
  const tools = '<div class="toolbar"><a class="btn ghost" href="/c172/">سيسنا 172</a><a class="btn ghost" href="/c172/cockpit/">القمرة المسطّحة</a></div>';
  const back = (href, ar, en) => `<div class="toolbar fl-sub-nav"><a class="btn ghost" href="${href}" data-nav data-en="${en}"><span class="dir-icon" aria-hidden="true">←</span> ${ar}</a></div>`;
  let body;
  if (sub === "missions") {
    let sum = null; try { sum = BOOK.read().summary; } catch {}
    body = `${back("#", "البداية", "Start")}${ladderHTML({ missions: MISSIONS, P, summary: sum, isOpen })}`;
  } else if (sub === "logbook") {
    let book = null; try { book = BOOK.read(); } catch {}
    const titles = Object.fromEntries(MISSIONS.missions.map((m) => [m.id, missionName(P, m)[2]]));
    body = `${back("#", "البداية", "Start")}${logbookHTML(book, { titles, order: MISSIONS.missions.map((m) => m.id) })}`;
  } else if (sub === "brief") {
    const id = misHash(location.hash, "mission"), def = misById.get(id), sets = createSettings().get(), attempt = attemptOf(id);
    let setup = null;
    try { setup = createMission({ P, missions: MISSIONS, structure: CHECKLISTS, world: WORLD, controls: ROWS, variant, id, seed: SEED, attempt, aids: sets.aids }).setup(); } catch {}
    body = `${back("#missions", "كل المهمات", "All missions")}${briefHTML({ def, P, texts: GAME.texts, mfd: GAME.mfd, setup, qnh_inhg: FIELD_QNH, time: sets.time, aids: sets.aids, ctx: ctxOf(def), attempt })}`;
    if (!GAME.texts) gameTexts().then(() => { if (!C && GAME.texts && subOf(location.hash) === "brief" && misHash(location.hash, "mission") === id) renderStart(); });
  } else {
    body = `<div class="grid fl-cards"><a class="card fl-go" href="#cockpit" data-enter><h3 data-en="Cockpit">القمرة</h3><p class="muted">قمرة ثلاثية الأبعاد بنسختي اللوحة <bdi dir="ltr">2017-2022</bdi> و<bdi dir="ltr">2023+</bdi>: المفاتيح والأذرع والمقابض والراديو والطيار الآلي بأنماطه الأساسية تعمل، والشاشات تتبع الأنظمة. مفاتيح الشاشتين ونوافذهما تعمل، وصفحات الشاشة متعددة الوظائف تعمل: الخريطة وخطة الطيران والإجراءات والأقرب ومعلومات النقاط والصفحات المساعدة وصفحات المحرك.</p><span class="chip ok">${PAID ? "كل الأوضاع مفتوحة لك" : "الاستكشاف مفتوح للجميع، وبقية الأوضاع بكود"}</span></a>
${missionCards().join("\n")}
</div>`;
  }
  root.innerHTML = `<div class="fl-start" dir="rtl" lang="ar" data-sub="${sub}">
${logMsg && `<p class="fl-log-warn" role="alert">${logMsg}</p>`}${startMsg}${body}
${tools}
</div>`;
  root.querySelector("[data-enter]")?.addEventListener("click", (e) => { e.preventDefault(); enter({ push: true }); });
  for (const b of root.querySelectorAll("[data-fly]")) b.addEventListener("click", () => flyWhenAllowed(b.dataset.fly, true, true));
  for (const a of root.querySelectorAll("a[data-nav], a.fl-mis[href]")) a.addEventListener("click", (e) => { e.preventDefault(); nav(a.getAttribute("href")); });
  const retry = root.querySelector("[data-retry]");
  if (retry) retry.addEventListener("click", () => enter({ ...retryTo, push: true, gesture: true }));
  const go = root.querySelector("[data-go]");
  if (go) {
    const id = misHash(location.hash, "mission");
    for (const r of root.querySelectorAll('input[name="aids"]')) r.addEventListener("change", () => { if (r.checked) createSettings().set({ aids: r.value }); });
    go.addEventListener("click", () => { const r = root.querySelector('input[name="aids"]:checked'); playWhenAllowed(id, true, true, { aids: r ? r.value : undefined }); });
  }
  // the same screen drawn again (the sign-in answer, the briefing's texts) keeps the focus where it was; a new screen (another
  // briefing too, «التالي» of the debrief) shows from its top, even when the focus was on a button of the screen before it
  const key = sub === "brief" ? "brief:" + misHash(location.hash, "mission") : sub, fresh = o.top || key !== lastSub;
  if (had && !fresh) root.querySelector(had)?.focus();
  else if (fresh) {   // a new screen of the page: its heading takes the focus (a screen reader starts there) and shows
    try { const hd = root.querySelector(sub === "start" ? "[data-enter]" : "h2"); if (hd && sub !== "start") hd.tabIndex = -1; hd?.focus({ preventScroll: true }); root.scrollIntoView({ block: "start" }); } catch {}
  }
  lastSub = key;
}
function noGL(why, to = {}) {
  const text = why === "lost" ? "توقّف الرسم ثلاثي الأبعاد على هذا الجهاز (فُقد سياق <bdi>WebGL</bdi>)." + (to.mission ? (to.attempt ? " المحاولة التي انقطعت لم تُقيَّم." : "") + " «أعد المحاولة» يبدأ المهمة نفسها من أولها." : to.fly ? " «أعد المحاولة» يبدأ الرحلة نفسها من أولها." : "")
    : why === "init" ? "تعذّر تشغيل القمرة الحيّة على هذا الجهاز."
    : "القمرة الحيّة تحتاج <bdi>WebGL2</bdi>، وهذا المتصفح أو الجهاز لا يوفّره الآن.";
  startMsg = `<div class="err fl-nogl" role="alert" data-why="${esc(why)}"><p>${text} جرّب <a href="/c172/cockpit/">القمرة المسطّحة</a>: فيها الأجهزة نفسها والأوضاع الخمسة.</p><button type="button" class="btn ghost" data-retry>أعد المحاولة</button></div>`;
  retryTo = to;
  renderStart();
  try { root.querySelector("[data-retry]").focus({ preventScroll: true }); root.scrollIntoView({ block: "start" }); } catch {}
}
function webgl2() {
  try { const c = document.createElement("canvas"); const gl = c.getContext("webgl2"); if (gl) gl.getExtension("WEBGL_lose_context")?.loseContext(); return !!gl; } catch { return false; }
}

// ---------------------------------------------------------------- cockpit screen
let BUILD = null;   // what enter() made so far ({ app, inerted, renderer }), so a failure half-way can be undone
function enter(o = {}) {
  if (C) return;
  if (o.fly && (!PAID || !startById(STARTS, o.fly))) return;   // free flight: section 1 or an admin only (ق1, ق138)
  if (o.mission && (!PAID || !misById.has(o.mission) || misById.get(o.mission).graded === false)) return;   // a mission: the same (ق170)
  if (!webgl2()) { noGL("webgl", o); return; }
  try { openCockpit(o); }
  catch (e) {
    console.error("flight: the cockpit could not start", e);
    if (C) leave();
    else if (BUILD) {
      try { BUILD.renderer?.dispose(); BUILD.renderer?.forceContextLoss(); } catch {}
      BUILD.app?.remove();
      for (const el of BUILD.inerted || []) el.inert = false;
      document.documentElement.classList.remove("fl-lock");
    }
    noGL("init", o);
  }
  BUILD = null;
}
// the flight bar's icons (inline SVG, no file; media icons are not mirrored in RTL)
const ICON = {
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5l11 7-11 7z"/></svg>',
  cam: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 7h12v10H3zM16 10.5l5-3v9l-5-3z"/></svg>',
  snd: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  mute: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d="M15.5 9.5l5 5M20.5 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  rot: '<svg class="fl-rot-ic" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><rect x="17" y="5" width="14" height="24" rx="3" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M9 33a17 9 0 0 0 30 0" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><path d="M34 31l5 2-2 5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  walk: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="13" cy="4.5" r="2"/><path d="M11 8.5l-3 3v4h2v-3l1.5-1.5 1 4-2.5 6h2.3l2.2-5 1.5 2v3h2v-3.8l-2.2-3.2.7-3 1.3 1.6 2.7.6v-2l-1.9-.4-2.4-3a1.8 1.8 0 0 0-1.6-.7z"/></svg>',
  radio: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3a8 8 0 0 0-8 8v6a2 2 0 0 0 2 2h2.5v-7H6v-1a6 6 0 0 1 12 0v1h-2.5v7H18a2 2 0 0 0 2-2v-6a8 8 0 0 0-8-8z"/></svg>',
  set: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="9" cy="7" r="2.5"/><circle cx="15" cy="12" r="2.5"/><circle cx="8" cy="17" r="2.5"/></svg>',
};
const CAM_AR = { cockpit: "من المقعد", chase: "من الخلف", tower: "من البرج" };   // the camera button's modes (extcam.js MODES)
// the walk-around's covers still on after it closes (review B-3): the toast and the walk button's name (the tie-downs keep their
// point's name, sim/walkaround.js POINTS)
const WALK_BTN_AR = "جولة الفحص الخارجي", WALK_LEFT_TXT = "ما زال على الطائرة: ";
const WALK_LEFT_AR = { pitot_cover: "غطاء أنبوب البيتوت", chocks: "حواجز العجلة" };
const nf = new Intl.NumberFormat("en-US");
// the «slower than real time» badge of the flight bar (ق161): Arabic on the page; its English twin in title and data-en (the flight
// page has no English mode yet: this is the line an English page shows)
const SLOW_TXT = { ar: "الطيران أبطأ من الحقيقي", en: "Flying slower than real time" };
function openCockpit({ push = true, fly = null, gesture = false, mission = null, attempt = null, aids = null } = {}) {
  // a mission (ق170) is the free flight screen with the mission's start, its top bar, coach, checklist panel and debrief
  const MDEF = mission ? misById.get(mission) : null;
  const FLY = fly ? startById(STARTS, fly) : MDEF ? { id: MDEF.id, mission: MDEF, air: !!(MDEF.start && MDEF.start.sys === "air") } : null;
  const app = document.createElement("div");
  app.className = "fl-app";
  if (FLY) app.dataset.fly = FLY.id;
  if (MDEF) app.dataset.mission = MDEF.id;
  app.setAttribute("dir", "rtl"); app.setAttribute("lang", "ar");
  app.setAttribute("role", "region"); app.setAttribute("aria-label", MDEF ? `المهمة: ${MDEF.title_ar}` : FLY ? "الطيران الحر" : "القمرة الحيّة");
  const varSel = `<select data-var dir="ltr" aria-label="نسخة اللوحة">${VARIANTS.map((v) => `<option value="${v}"${v === variant ? " selected" : ""}>\u2066${v}\u2069</option>`).join("")}</select>`;
  // the flight bar (ق139): exit, pause and the other flight buttons; the panel's version moves into the settings
  const bar = FLY ? `<div class="fl-bar fl-fbar"><button type="button" class="btn ghost fl-back" data-leave>خروج</button>
<h2 class="fl-title"${MDEF ? ` data-en="${esc(MDEF.title_en)}">${esc(MDEF.title_ar)}` : ' data-en="Free flight">طيران حر'}</h2>
<div class="fl-fbtns" role="group" aria-label="أدوات الطيران"><button type="button" class="fl-ib" data-pause aria-pressed="false" aria-label="إيقاف مؤقت" title="إيقاف مؤقت (P)">${ICON.pause}</button><button type="button" class="fl-ib" data-walk aria-pressed="false" aria-label="جولة الفحص الخارجي" title="جولة الفحص الخارجي" hidden>${ICON.walk}</button><button type="button" class="fl-ib" data-radio aria-pressed="false" aria-label="الراديو" title="نداءات الراديو">${ICON.radio}</button><button type="button" class="fl-ib" data-cam aria-label="الكاميرا: ${CAM_AR.cockpit}" title="الكاميرا (C)">${ICON.cam}</button><button type="button" class="fl-ib" data-snd aria-pressed="false" aria-label="كتم الصوت" title="كتم الصوت">${ICON.snd}</button><button type="button" class="fl-ib" data-set aria-haspopup="dialog" aria-expanded="false" aria-label="الإعدادات" title="الإعدادات">${ICON.set}</button></div><p class="fl-slow" data-slow role="status" title="${SLOW_TXT.en}" data-en="${SLOW_TXT.en}" hidden>${SLOW_TXT.ar}</p></div>`
    : `<div class="fl-bar"><button type="button" class="btn ghost fl-back" data-leave><span class="dir-icon" aria-hidden="true">←</span> رجوع</button>
<h2 class="fl-title">القمرة</h2>
<label class="fl-var"><span>اللوحة</span> ${varSel}</label></div>`;
  app.innerHTML = `${bar}
<div class="fl-presets" role="group" aria-label="زاوية النظر"></div>
<div class="fl-stage" dir="ltr"${FLY ? ' data-cam="cockpit"' : ""}><div class="fl-hitlayer"></div><div class="fl-uiroot"></div>${MDEF ? `<div class="fl-mstack"><div class="fl-mtop" dir="rtl" lang="ar" role="group" aria-label="المهمة الآن"></div><div class="fl-chip" dir="rtl" lang="ar" role="status" aria-live="polite"></div><p class="fl-coach" dir="rtl" lang="ar" role="status" aria-live="polite" hidden></p></div>`
    : FLY ? '<div class="fl-chip" dir="rtl" lang="ar" role="status" aria-live="polite"></div>' : ""}</div>
<div class="fl-panel">${MDEF ? '<section class="fl-mpanel" aria-label="المهمة"></section>' : ""}<div class="fl-modesroot"${MDEF ? " hidden" : ""}></div><p class="fl-small">${esc(P.notice)}</p></div><div class="fl-dock"></div>${MDEF ? `
<div class="fl-debrief" role="dialog" aria-modal="true" aria-labelledby="flDbT" hidden><div class="fl-db-box"></div></div>` : ""}${FLY ? `
<div class="fl-crash" role="alertdialog" aria-modal="true" aria-labelledby="flCrashT" aria-describedby="flCrashD" hidden><div class="fl-crash-box"><h2 id="flCrashT">تحطّمت الطائرة</h2><p id="flCrashD" data-cause></p><p class="fl-crash-d" data-detail hidden></p><div class="fl-crash-btns"><button type="button" class="btn" data-again>أعد</button><button type="button" class="btn ghost" data-crash-leave>خروج</button></div></div></div>
<div class="fl-rotate" role="alertdialog" aria-modal="true" aria-labelledby="flRotT" aria-describedby="flRotD" hidden><div class="fl-rotate-box">${ICON.rot}<h2 id="flRotT">أدر الهاتف أفقياً</h2><p id="flRotD">${MDEF ? "المهمة" : "الطيران الحر"} بالعرض فقط، والطيران متوقف حتى تديره. القمرة تعمل بالطول من شاشة البداية.</p><button type="button" class="btn ghost" data-rot-leave>خروج</button></div></div>` : ""}`;
  document.body.append(app);
  document.documentElement.classList.add("fl-lock");
  startMsg = "";
  const inerted = [...document.body.children].filter((e) => e !== app && !e.inert && e.tagName !== "SCRIPT");   // the page behind is out of the tab order
  for (const e of inerted) e.inert = true;
  BUILD = { app, inerted };
  const stage = app.querySelector(".fl-stage"), hitLayer = app.querySelector(".fl-hitlayer");

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true });
  } catch {
    app.remove(); document.documentElement.classList.remove("fl-lock"); for (const e of inerted) e.inert = false; noGL("webgl"); return;
  }
  BUILD.renderer = renderer;
  // free flight's settings (settings.js, local only) and the world's quality: "auto" = low on a touch screen (ق143); low draws
  // at one device pixel per CSS pixel
  const store2 = FLY ? createSettings() : null;
  const quality = FLY ? qualityOf(store2.get().quality) : null;
  renderer.setPixelRatio(FLY ? dprOf(quality) : Math.min(window.devicePixelRatio || 1, DPR_CAP));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const canvas = renderer.domElement;
  canvas.className = "fl-canvas";
  canvas.setAttribute("aria-hidden", "true");
  stage.prepend(canvas);
  const mem = () => ({ geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, programs: renderer.info.programs ? renderer.info.programs.length : 0 });
  const memStart = mem();

  const size = () => ({ w: Math.max(1, Math.round(stage.clientWidth)), h: Math.max(1, Math.round(stage.clientHeight)) });
  let { w, h } = size();
  renderer.setSize(w, h, false);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY);
  const camera = new THREE.PerspectiveCamera(55, w / h, 0.01, 100);

  // the systems with the avionics wired in (step B2, decision ق33): the display units, the radios and the AFCS of sim/avionics.js
  const mkSys = (v, start = "cold", env) => createSystems(P, { controls: CONTROLS, variant: v, seed: SEED, start, env, avionics: AVIONICS, world: WORLD });
  let sys = mkSys(variant);
  // the live aircraft (F14, decision ق116): standing at the home airport's parking spot with the chocks in, so that nothing on this
  // screen (a run-up, a mode, a failure) makes it roll away; the loop steps the systems, the servos, the flight model and the air data
  if (!GROUND) GROUND = createGround(WORLD, createNav(WORLD));
  const fdm = createFdm(P, { ground: GROUND, world: WORLD, seed: SEED, wx: WX, state: { x_m: PARK.pos[0], z_m: PARK.pos[1], hdg_deg: PARK.hdg, onGround: true } });
  fdm.setChocks(true);
  const loop = createLoop({ P, sys, fdm, airdata: createAirdata(P), autopilot: createAutopilot(P), arrays: ARR });
  const displays = createDisplays({ P, variant, airport: APT, world: WORLD });
  const cockpit = createCockpit({ P, controls: CONTROLS, variant, reducedMotion: !!(RM && RM.matches) });
  scene.add(cockpit.group);
  cockpit.setScreens(displays);
  const rig = createCameraRig(camera, cockpit.layout, { viewport: { w, h }, preset: "eye", cockpit });

  const S = { app, stage, renderer, scene, camera, cockpit, displays, rig, loop, raf: 0, last: 0, t: 0, frames: 0, dirty: true, relayout: true,
    yokeSig: "", inerted, selected: null, hover: null, longT: 0, holding: null, swallow: null, drag: null, knobAcc: new Map(), sheetSel: false, memStart, mem, off: [],
    fly: FLY, mis: MDEF, hash: MDEF ? `#play-${MDEF.id}` : FLY ? hashOf(FLY.id) : "#cockpit", back: MDEF ? `#mission-${MDEF.id}` : "", fdm, settings: store2, quality, time: FLY ? store2.get().time : "day", fdmBuf: [], hitsAt: 0, chip: "", ctlSet: false, draw: null };
  C = S;
  Object.defineProperty(S, "sys", { get: () => sys });
  // window.__sim on this loop; an air start or an air teleport makes new systems ("air" start) that the screen takes over here
  S.hook = createSimHook({ P, loop, world: WORLD, makeSys: (start, env) => mkSys(variant, start, env), onSys: (ns) => adoptSys(ns), missions: MISSIONS, checklists: CHECKLISTS });
  function adoptSys(ns) {
    sys = ns;
    endHold();
    S.modes.setSys(sys);
    displays.invalidate();
    S.ui.update(sys);
    S.relayout = true; S.dirty = true;
  }

  // ---- inputs: every control is a plain input to sys (decision ق23)
  const after = () => { S.dirty = true; try { S.ui.update(sys); } catch {} };
  function input(kind, id, a) {
    try {
      if (kind === "set") sys.set(id, a);
      else if (kind === "press") sys.press(id);
      else if (kind === "release") sys.release(id);
      else if (kind === "turn") sys.turn(id, a);
      else if (kind === "move") sys.move(id, a);
    } catch { /* an input this control does not take (e.g. set on a key) is ignored */ }
    pokeScreens(id);
    after();
  }
  // a key or a knob of a screen's bezel is answered on the next frame (displays.poke, ق160): that screen first, the other after
  // (a knob of one bezel can move a bug shown on both); the heading, altitude, course and baro knobs of the MFD's bezel set
  // what the PFD shows, so they poke the PFD first (displays.js pokeFirst, review B-1)
  function pokeScreens(id) { try { displays.poke(pokeFirst(byId.get(id))); } catch {} }
  S.pokeScreens = pokeScreens;
  const quizOn = () => PAID && S.modes && S.modes.name === "quiz";
  const nonSpring = (c) => c.positions.filter((p) => !springs(c).includes(p));
  const groupIds = (c) => (c.group ? ROWS.filter((x) => x.group === c.group && cockpit.layout.inVariant(x)).map((x) => x.id) : []);
  const dirs = new Map();   // rotary: the direction of the next step (it turns back at either end)
  function stepPosition(c) {
    const ps = nonSpring(c), cur = sys.sw[c.state_key];
    let i = ps.findIndex((p) => p === cur || (typeof p === "number" && Number(cur) === p));
    if (i < 0) i = 0;
    let next;
    if (c.type === "rotary") {
      let d = dirs.get(c.id) || 1;
      if (i + d < 0 || i + d >= ps.length) d = -d;
      dirs.set(c.id, d);
      next = ps[Math.max(0, Math.min(ps.length - 1, i + d))];
    } else next = ps[(i + 1) % ps.length];
    input("set", c.id, next);
  }
  // the wheels' sheet also holds the keys mounted on them (A/P TRIM DISC, PTT, ...): data-driven, from where the keys sit (layout.js)
  const mounted = () => ROWS.filter((c) => { try { return cockpit.layout.inVariant(c) && !!cockpit.layout.mountOf(c); } catch { return false; } }).map((c) => c.id);
  const withMounted = (ids) => (ids.some((id) => byId.get(id) && byId.get(id).art === "yoke") ? [...new Set([...ids, ...mounted()])] : ids);
  function openSheet(ids, opener, extra = {}) {
    if (S.setForm) closeSettings();
    ids = withMounted(ids);
    try { cockpit.setHighlight(ids, "select"); } catch {}
    S.sheetSel = true;
    S.ui.sheet(ids, {
      ...extra,
      sys,
      // in flight the yoke and the pedals of a sheet go through the flight controls (ق191): over the trimmed rest, with the auto-rudder off
      set: (id, v) => { if (S.ctl && S.ctl.hand(id, v)) after(); else input("set", id, v); },
      press: (id) => input("press", id), release: (id) => input("release", id), turn: (id, n) => input("turn", id, n),
      move: (id, d) => input("move", id, d),
      returnFocus: opener || null,
      onClose: () => { S.sheetSel = false; try { cockpit.setHighlight(S.selected ? [S.selected] : [], "select"); } catch {} S.dirty = true; },
    });
  }
  function onActivate(id, ev) {
    const c = byId.get(id);
    if (!c) return;
    S.selected = id;
    if (S.swallow === id) {   // the click that ends a long press or a held key: it already acted, so only the card shows
      S.swallow = null;
      try { S.modes.onTap(id); } catch {}
      S.dirty = true;
      return;
    }
    let used = false;
    try { used = S.modes.onTap(id); } catch {}
    S.ui.feedback();
    S.dirty = true;
    if (used) return;
    const kind = sheetKind(c);
    // an element whose only resting position is one (a MET half: NOSE DN / NOSE UP spring back to OFF) has no tap step: its group's
    // sheet opens, where the halves are held together (decision ق52)
    if (kind === "positions" && nonSpring(c).length < 2) { const g = groupIds(c).length ? groupIds(c) : [id]; openSheet(g, ev && ev.currentTarget, { zoom: zoomsOf(g) }); }
    else if (kind === "positions") stepPosition(c);
    else if (kind === "press") { input("press", id); input("release", id); }
    else if (kind !== "display") openSheet([id], ev && ev.currentTarget, c.art === "yoke" ? { zoom: zoomsOf([id]) } : {});   // the wheel's sheet holds its keys: their zooms
  }
  // the zoom of a group's sheet (decision ق53): the camera frames those elements, so that each gets a button of its own there. One
  // zoom per frame that can show them (zoomSets, ق56): the panel elements with the wheels hidden, and each wheel's keys on their wheel
  const zoomTo = (list, frame) => () => { if (C !== S) return; try { rig.focus(list, frame ? { frame } : {}); } catch {} S.relayoutHits(); S.dirty = true; };
  const ZOOM_AR = "كبّر المنطقة";
  function zoomsOf(list) {
    let sets = [];
    try { sets = zoomSets(withMounted(list), cockpit.layout); } catch {}
    return sets.map((z) => {
      const gs = [...new Set(z.frame.map((id) => byId.get(id) && byId.get(id).group))];
      const name = z.wheel != null && gs.length === 1 && GROUP_NAMES[gs[0]] ? GROUP_NAMES[gs[0]] : z.wheel != null ? "مفاتيح المقود" : "";
      return { label: name ? `كبّر ${name}` : ZOOM_AR, ids: z.ids.slice(), fn: zoomTo(z.ids, z.frame) };
    });
  }
  function onGroup(groupId, ids, ev) {
    let used = false;
    try { used = S.modes.onGroup(groupId, ids); } catch {}
    if (used) return;
    S.ui.feedback();
    if (groupId === "near") {   // an ad hoc cluster (hits.js): its controls straight away, nearest the finger first, at most NEAR_CAP of
      const opener = ev && ev.currentTarget;   // them (each element is first when tapped at its centre: two taps), and a zoom to them
      let at = null, rects = [];
      if (ev && ev.detail > 0) try {   // a tap or a click (not a key): what is nearest the finger comes first
        const L = hitLayer.getBoundingClientRect();
        at = { x: ev.clientX - L.left, y: ev.clientY - L.top }; rects = S.rects();
      } catch {}
      const { shown, more } = nearestFirst(ids, rects, at, NEAR_CAP);
      // the zoom frames the WHOLE cluster (not only the listed ones): after it every element of it has a button there (ق56)
      openSheet(shown, opener, {
        title: "العناصر تحت إصبعك",
        note: more > 0 ? `الأقرب ${shown.length} من ${ids.length}: للبقية اضغط قربها، أو كبّر المنطقة فتظهر أزرار كل العناصر.` : "",
        zoom: zoomsOf(ids),
      });
      return;
    }
    openSheet(ids, ev && ev.currentTarget, { zoom: zoomsOf(ids) });   // a designated group's members share a button because they crowd
  }
  function endHold() {
    clearTimeout(S.longT); S.longT = 0;
    if (S.holding) { const id = S.holding; S.holding = null; input("release", id); }
  }
  function onDown(id) {
    endHold();
    S.swallow = null;
    const c = byId.get(id);
    if (!c || quizOn()) return;
    if (HELD_KEYS.has(id)) { S.holding = id; S.swallow = id; input("press", id); S.ui.feedback(); return; }
    // a long press holds: a spring position (START, TEST, RESET) of an element that also rests elsewhere, or any momentary key (the
    // COM transfer key held for 121.5, CLR held, UP/DN repeating): the key goes down at LONG_MS and up when the finger lifts
    const spr = Array.isArray(c.positions) ? springs(c) : [];
    if (spr.length && nonSpring(c).length >= 2) S.longT = setTimeout(() => { S.longT = 0; S.holding = id; S.swallow = id; input("set", id, spr[0]); S.ui.feedback(); }, LONG_MS);
    else if (sheetKind(c) === "press" && c.value === undefined) S.longT = setTimeout(() => { S.longT = 0; S.holding = id; S.swallow = id; input("press", id); S.ui.feedback(); }, LONG_MS);
  }
  function onSlide() { clearTimeout(S.longT); S.longT = 0; }   // the press became a drag (a head look): no long press
  function onUp(id, e) {
    if (e && e.type === "pointerup" && !(e.target.closest && e.target.closest(".fl-hit"))) S.swallow = null;   // lifted off the key: no click follows
    clearTimeout(S.longT); S.longT = 0;
    if (S.holding) { const h = S.holding; S.holding = null; input("release", h); }
  }
  function onHover(id) {
    S.hover = id;
    if (S.sheetSel) return;
    try { cockpit.setHighlight(id ? [id] : S.selected ? [S.selected] : [], "select"); } catch {}
    S.dirty = true;
  }
  function onDrag(id, d) {
    if (d.phase === "start") { clearTimeout(S.longT); S.longT = 0; S.swallow = null; }
    if (d.phase === "end") { S.knobAcc.delete(id); return; }
    let a = (S.knobAcc.get(id) || 0) - d.dy;   // up = turn forward
    while (Math.abs(a) >= KNOB_PX) { const n = a > 0 ? 1 : -1; input("turn", id, n); S.ui.feedback(); a -= n * KNOB_PX; }
    S.knobAcc.set(id, a);
  }

  // the card over the mode panel, never over the scene (decision ق57): the next element is one tap away whatever card is open
  if (!document.getElementById("fl-chk-css")) { const st = document.createElement("style"); st.id = "fl-chk-css"; st.textContent = CHK_CSS; document.head.append(st); }
  // in flight the bottom sheet docks too (ق140): the stage's edges hold the flight controls, and a sheet over them would hide them
  S.ui = createUI({ root: app.querySelector(".fl-uiroot"), cardRoot: app.querySelector(".fl-dock"), sheetRoot: FLY ? app.querySelector(".fl-dock") : null, controls: CONTROLS, hotspots: CK, facts: FACTS, values: P, avionics: AVIONICS, sys,
    extra: (c, sy) => checklistPanel(c, sy, { paid: PAID, texts: CHK.texts, loading: CHK.loading, facts: FACTS, values: P }),
    onControl: (id) => openSheet([id], null),
    onCardClose: () => { S.selected = null; if (!S.sheetSel) try { cockpit.setHighlight(S.hover ? [S.hover] : [], "select"); } catch {} S.dirty = true; } });
  S.modes = createModes({ root: app.querySelector(".fl-modesroot"), controls: CONTROLS, hotspots: CK, cockpit, rig, sys, ui: S.ui, paid: PAID, loadModes: modesOnce, facts: FACTS, store, variant, P });
  // in free flight the five modes stay (every one works in flight), and «محاكاة» / «أعطال» read the aircraft flying: no sliders, the
  // turn rate and the VSI of the air data, the failures on the live systems (review F1; modes.js setLive)
  const VSI_LAG = P.v("airdata.vs_tau_s") > 0;
  if (FLY) S.modes.setLive(() => { const ad = loop.ad, E = loop.env || {}; return { turn_dps: ad ? ad.turn_dps : 0, vsi_fpm: ad ? ad.adc.vs_fpm : Number(E.vs_fpm) || 0, vs_fpm: Number(E.vs_fpm) || 0, lag: VSI_LAG }; });
  feedChecklists();
  S.hits = createHits(hitLayer, { controls: CONTROLS, onActivate, onGroup, onDown, onUp, onHover, onDrag, onSlide });

  // ---- head look: a drag on empty space (or one that leaves a hit button)
  const on = (el, type, fn, o) => { el.addEventListener(type, fn, o); S.off.push(() => el.removeEventListener(type, fn, o)); };
  let told = null;   // the system toast on show, { msgs, names, until } (toasts() below); declared here: the flight's rotate message hushes it at once
  on(stage, "pointerdown", (e) => {
    if ((e.pointerType === "mouse" && e.button > 0) || e.target.closest(".fl-ui")) return;
    S.drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, lx: e.clientX, ly: e.clientY, on: false };
  });
  on(stage, "pointermove", (e) => {
    const d = S.drag;
    if (!d || d.id !== e.pointerId) return;
    if (!d.on) {
      if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) <= LOOK_PX) return;
      d.on = true; S.swallow = null;
      endHold();
      try { stage.setPointerCapture(e.pointerId); } catch {}
    }
    const cm = S.extcam ? S.extcam.mode : "cockpit";   // in flight: the chase camera turns around the aircraft, the tower's does not
    if (cm === "cockpit") rig.look(e.clientX - d.lx, e.clientY - d.ly);
    else if (cm === "chase" && S.extcam.look(e.clientX - d.lx, e.clientY - d.ly)) S.dirty = true;
    d.lx = e.clientX; d.ly = e.clientY;
  });
  const dragEnd = (e) => { if (S.drag && S.drag.id === e.pointerId) S.drag = null; };
  for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) on(stage, t, dragEnd);

  // ---- bar: back, variant, views (the rig's presets in the data's order, a derived one after its source, the halves of a split one)
  on(app.querySelector("[data-leave]"), "click", () => { if (pushed && location.hash === S.hash) history.back(); else leave(); });
  const varEl = app.querySelector("[data-var]");
  if (varEl) on(varEl, "change", (e) => setVariant(e.target.value));
  const preBox = app.querySelector(".fl-presets");
  let preBtns = [], preSig = "";
  const baseOfView = (v) => (CONTROLS.cameras && CONTROLS.cameras[v.name]) || VIEW_AR[v.name] || v.name;
  // a part of a split view is named by where it lies in the whole (partWords: its cuts' path), and numbered left to right / top to
  // bottom where two parts would read the same (decision ق54)
  const labelsOfViews = (vs) => {
    const out = new Map();
    const byName = new Map();
    for (const v of vs) { if (!byName.has(v.name)) byName.set(v.name, []); byName.get(v.name).push(v); }
    for (const [, list] of byName) {
      if (list.length < 2 || list.every((v) => !(v.parts > 1))) { for (const v of list) out.set(v, baseOfView(v)); continue; }
      const words = list.map((v) => partWords(v.path, v.axis, v.part));
      const seen = new Map();
      for (const w of words) seen.set(w, (seen.get(w) || 0) + 1);
      const n = new Map();
      list.forEach((v, i) => { const w = words[i]; const k = (n.get(w) || 0) + 1; n.set(w, k); out.set(v, `${baseOfView(v)}: ${seen.get(w) > 1 ? `${w} ${k}` : w}`); });
    }
    return out;
  };
  function orderedViews() {
    const all = rig.views(), out = [], take = (f) => { for (const v of all) if (!out.includes(v) && f(v)) out.push(v); };
    for (const [k] of PRESETS) { take((v) => v.name === k); take((v) => v.of === k); }
    take(() => true);
    return out;
  }
  function renderPresets() {
    const vs = orderedViews(), sig = vs.map((v) => `${v.name}.${v.part}/${v.parts}`).join(" ");
    if (sig === preSig) return;
    preSig = sig;
    const had = preBox.contains(document.activeElement) ? document.activeElement.dataset : null;
    const labs = labelsOfViews(vs);
    preBox.innerHTML = vs.map((v) => `<button type="button" class="fl-pre" data-preset="${esc(v.name)}" data-part="${v.part}" aria-pressed="false">${esc(labs.get(v))}</button>`).join("");
    preBtns = [...preBox.querySelectorAll("[data-preset]")];
    if (had) (preBtns.find((b) => b.dataset.preset === had.preset && b.dataset.part === had.part) || preBtns.find((b) => b.dataset.preset === had.preset))?.focus({ preventScroll: true });
  }
  on(preBox, "click", (e) => {
    const b = e.target.closest("[data-preset]");
    if (!b) return;
    if (S.walkUI && S.walkUI.isOpen) walkClose(false);   // a cockpit view leaves the walk-around, as the camera button does
    if (S.extcam && S.extcam.mode !== "cockpit") { S.extcam.setMode("cockpit"); camChanged(); }   // a view of the cockpit: back in the seat
    rig.setPreset(b.dataset.preset, { part: Number(b.dataset.part) || 0 }); S.ui.feedback();
  });
  // the pressed view button is scrolled into the list's view, the list only (the side column of a phone on its side cut it in half)
  const reveal = (b) => {
    const r = b.getBoundingClientRect(), q = preBox.getBoundingClientRect();
    if (r.top < q.top || r.bottom > q.bottom) preBox.scrollTop += r.top < q.top ? r.top - q.top - 6 : r.bottom - q.bottom + 6;
    if (r.left < q.left || r.right > q.right) preBox.scrollLeft += r.left < q.left ? r.left - q.left - 12 : r.right - q.right + 12;
  };
  // in flight, outside the seat (the chase or tower camera) no view of the cockpit is pressed
  const syncPresets = () => { const seat = !S.extcam || S.extcam.mode === "cockpit"; for (const b of preBtns) { const v = String(seat && b.dataset.preset === rig.preset && Number(b.dataset.part) === rig.part); if (b.getAttribute("aria-pressed") !== v) { b.setAttribute("aria-pressed", v); if (v === "true") reveal(b); } } };
  S.off.push(rig.onChange((ev) => { S.relayout = true; S.dirty = true; if (ev.phase === "resize") renderPresets(); if (ev.phase === "start" || ev.phase === "resize") syncPresets(); }));
  renderPresets();
  syncPresets();

  // ---- free flight (ق138–ق149): the world under the cockpit, the controls over the stage's edges, the bar, the start
  const chipEl = app.querySelector(".fl-chip"), crashEl = app.querySelector(".fl-crash"), rotEl = app.querySelector(".fl-rotate"), dbEl = app.querySelector(".fl-debrief");
  // the two modal dialogs of the flight screen (the rotate message over everything, then the crash screen): while one shows, the
  // rest of the screen is inert, so that Tab and a screen reader stay in it (review F3 of the free-flight core)
  const syncInert = () => { const top = S.rotate ? rotEl : S.crash ? crashEl : S.db && dbEl ? dbEl : null; for (const c of app.children) c.inert = !!top && c !== top; };
  const exitFly = () => { if (pushed && location.hash === S.hash) history.back(); else leave(); };
  // the crash screen (ق148): the cause in Arabic (freeflight.js crashInfo), «أعد» = the same start again on the same page (applyStart:
  // fresh systems, the teleport clears the crash, the chocks out), «خروج» = the start screen. The loop and the sounds stop meanwhile.
  function showCrash(ev) {
    const c = ev || fdm.crashed || {};
    S.crash = { cause: String(c.cause || ""), id: c.id == null ? null : String(c.id) };
    const info = crashInfo(c);
    loop.pause();
    endHold();
    S.ctl.enable(false);
    S.ui.closeSheet(); closeSettings(); hushToasts();
    crashEl.querySelector("[data-cause]").textContent = info.cause;
    const d = crashEl.querySelector("[data-detail]");
    d.innerHTML = info.detail ? partsHTML(info.detail, esc) : ""; d.hidden = !info.detail;
    crashEl.hidden = false;
    syncInert();
    try { crashEl.querySelector("[data-again]").focus({ preventScroll: true }); } catch {}
    S.dirty = true; flyChrome();
  }
  function again() {
    if (!S.crash && !S.db) return;
    restartFly();
  }
  // «أعد» of the crash screen and of the debrief, and the mission panel's own restart: the same start again on this page; a
  // mission's next attempt (its own defect, ق17)
  function restartFly() {
    if (S.crash) { crashEl.hidden = true; S.crash = null; }
    if (S.db) { S.db = null; dbEl.hidden = true; }
    syncInert();
    if (S.mis) S.attempt++;
    S.start();
    S.snd = null;
    S.ctl.enable(!S.rotate);
    S.extcam.resetLook({ instant: true });
    if (!S.rotate) loop.resume();
    S.dirty = true; flyChrome();
    try { app.querySelector("[data-pause]").focus({ preventScroll: true }); } catch {}
  }
  // the crash screen, the rotate message and a mission's debrief hold the flight: no resume under them (review P6C-1)
  function setPaused(on) {
    if (on) loop.pause();
    else if (!S.crash && !S.rotate && !S.db) loop.resume();
    S.dirty = true;
    flyChrome();
  }
  const togglePause = () => setPaused(!loop.paused);
  function syncSound() {
    const b = app.querySelector("[data-snd]");
    if (!b || !S.settings) return;
    const m = !!S.settings.get().muted;
    if (b.getAttribute("aria-pressed") !== String(m)) { b.setAttribute("aria-pressed", String(m)); b.innerHTML = m ? ICON.mute : ICON.snd; }
  }
  // the settings sheet (ق146), docked over the mode panel like the cards: settings.js's form (hand, overlay, gamepad, auto-rudder,
  // the yoke's sensitivity, invert, volume, mute, time of day, quality) and the panel's version (the cockpit's own key, not a flight setting)
  function openSettings() {
    if (S.setForm || !S.fly) return;
    S.ui.closeSheet(); S.ui.closeCard(); S.ctl.closeSheet();   // the card too: it lay over the settings, which seemed not to open
    S.setForm = settingsForm(app.querySelector(".fl-dock"), S.settings, { onClose: closeSettings });
    const el = S.setForm.el;
    el.setAttribute("role", "dialog");
    const fs = document.createElement("fieldset");
    fs.innerHTML = `<legend>اللوحة</legend><label class="fl-set-row fl-set-col"><span>نسخة اللوحة</span><select data-var aria-label="نسخة اللوحة" dir="ltr">${VARIANTS.map((v) => `<option value="${v}"${v === variant ? " selected" : ""}>${v}</option>`).join("")}</select></label>`;
    el.insertBefore(fs, el.querySelector("[data-note]"));
    fs.querySelector("select").addEventListener("change", (e) => setVariant(e.target.value));
    el.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); closeSettings(); } });
    app.querySelector("[data-set]").setAttribute("aria-expanded", "true");
    try { el.querySelector("input, select")?.focus({ preventScroll: true }); } catch {}
  }
  function closeSettings() {
    if (!S.setForm) return;
    S.setForm.destroy(); S.setForm = null;
    const b = app.querySelector("[data-set]");
    if (b) { b.setAttribute("aria-expanded", "false"); try { b.focus({ preventScroll: true }); } catch {} }
  }
  // a quality change rebuilds the world (and the outside model, at its next use) at that quality
  function setQuality(q) {
    S.quality = q;
    S.gov.reset(dprOf(q));
    renderer.setPixelRatio(dprOf(q));
    renderer.setSize(w, h, false);
    if (S.ext) { S.world.scene.remove(S.ext.group); S.ext.dispose(); S.ext = null; }
    S.world.dispose();
    S.world = createWorld({ P, world: WORLD, ground: GROUND, quality: q, renderer, time: S.time });
    flyView(0);   // the new world's first update (its whole base cover) here, not in a frame (world.js: one chunk a frame after it)
    S.dirty = true;
  }
  // the time of day (ق164, the settings' time): the world's sky, sun, haze and airfield lights, and the cockpit's own two lights
  // dimmed with it (UI factors: this cockpit has no panel or flood lighting of its own yet, TODO-VERIFY)
  const ckLights = ["cockpit-ambient", "cockpit-sun"].map((n) => scene.getObjectByName(n)).filter(Boolean).map((l) => ({ l, base: l.intensity }));
  function setTimeOfDay(t) {
    S.time = t;
    S.world.setTime(t);
    for (const c of ckLights) c.l.intensity = c.base * (COCKPIT_LIGHT[t] ?? 1);
    S.dirty = true;
  }
  // the adaptive pixel ratio (perf.js): quality "high" drops to 1 on frames that stay slow, and comes back
  function setDpr(d) {
    if (d === renderer.getPixelRatio()) return;
    renderer.setPixelRatio(d);
    renderer.setSize(w, h, false);
    S.dirty = true;
  }
  function ensureExt() {
    if (!S.ext) { S.ext = createExterior({ P, renderer, quality: S.quality }); S.world.scene.add(S.ext.group); }
    return S.ext;
  }
  // the camera's mode changed: the hit buttons only in the seat (the cockpit is not drawn from outside), the button's name, a toast
  function camChanged() {
    const m = S.extcam.mode;
    stage.dataset.cam = m;
    hitLayer.hidden = m !== "cockpit";
    const b = app.querySelector("[data-cam]");
    if (b) b.setAttribute("aria-label", `الكاميرا: ${CAM_AR[m]}`);
    syncPresets();
    S.relayout = true; S.dirty = true;
  }
  function cycleCam() {
    if (!S.extcam) return;
    if (S.walkUI && S.walkUI.isOpen) walkClose(false);   // the camera button leaves the walk-around for the next camera
    ensureExt();
    S.extcam.cycle();
    camChanged();
    S.ui.toast(["الكاميرا: ", CAM_AR[S.extcam.mode]], 1500);
  }
  // ---- the walk-around (Phase 6, M7, ق166): sim/walkaround.js on the exterior model, opened from the flight bar on the ground with
  // the engine stopped; a free flight plants what a parked aircraft has on (the covers) and one defect drawn by the page's seed and
  // the number of walk-arounds so far (a mission plants its own: window.__flight.walk.setItems). What the items still on do to the
  // aircraft (walk.holds(): the chocks and tie-downs hold it, the pitot cover blocks the pitot) is applied here while the page owns
  // them (S.walkOwn; a mission that applies its own effects turns it off)
  function walkAllowed() {
    const E = loop.env || {}, rpm = (sys.out.eng || {}).rpm || 0;
    return !!S.fly && !S.crash && !S.rotate && E.onGround !== false && Math.abs(E.gs_kt || 0) < WALK_GS_KT && rpm < WALK_RPM;
  }
  function applyWalk() {
    if (!S.walk || !S.walkOwn) return;
    const h = S.walk.holds(), sig = `${h.wheels}|${Object.keys(h.fails).sort().join(",")}|${S.walkSysOf === sys}`;
    if (sig === S.walkSig) return;
    S.walkSig = sig; S.walkSysOf = sys;
    if (h.wheels !== loop.chocks) loop.setChocks(h.wheels);
    for (const f of WALK_FAILS) { try { sys.fail(f, !!h.fails[f]); } catch {} }
    S.dirty = true;
  }
  function walkEvent(ev) {
    S.walkLog.push(ev); if (S.walkLog.length > 200) S.walkLog.shift();
    if (S.mis) missionWalk(ev);   // a mission's walk-around: the mission sees the area and the item put right (ق173)
    applyWalk();
    for (const fn of S.walkOn) { try { fn(ev); } catch {} }
  }
  function walkPlantFree() {
    // the free flight's walk-around: the covers of a parked aircraft and one defect, never the last walk-around's (ق17, ق166)
    const covers = ITEM_IDS.filter((i) => ITEMS[i].kind === "cover"), defects = ITEM_IDS.filter((i) => ITEMS[i].kind === "defect");
    S.walkN++;
    const d = pickItems(createRng(SEED * WALK_SEED_K + S.walkN), { n: 1, pool: defects, avoid: S.walkLast });
    S.walkLast = d;
    S.walk.setItems([...covers, ...d]);
    S.walkPlanted = true;
  }
  // the coach's line is seen only with no card over the stage (flight.css hides .fl-mstack under the walk-around's and the
  // radio's): meanwhile the hook's coach says nothing and counts no hint, and the item's waiting clock holds (review P6C-2)
  function syncCoachShown() { try { if (S.hook && S.hook.mission) S.hook.mission.coachShown(!(S.walkUI && S.walkUI.isOpen) && !S.radioOpen); } catch {} }
  function walkOpen() {
    if (!S.walkUI || S.walkUI.isOpen || !walkAllowed()) return false;
    if (!S.walkPlanted) walkPlantFree();
    if (S.radioOpen) radioClose(false);   // one card over the scene at a time
    applyWalk();
    modesOnce().then((m) => { S.walkTexts = (m && m.flight_walk) || null; if (C === S) S.walkUI.refresh(); });
    endHold(); S.ui.closeSheet(); closeSettings(); hushToasts();
    ensureExt();
    S.ctl.enable(false);
    S.extcam.setMode("chase");
    S.walkUI.open();
    syncCoachShown();
    camChanged();
    syncWalkBtn();
    return true;
  }
  // the covers still on the aircraft (chocks, tie-downs, the pitot cover): what they hold stays applied after the walk-around
  // closes, so the player is told (review B-3): a toast on the close, and the walk button keeps their count
  const walkLeft = () => (S.walk ? S.walk.result().left.filter((i) => ITEMS[i] && ITEMS[i].kind === "cover") : []);
  const walkLeftName = (i) => WALK_LEFT_AR[i] || ((WALK_POINTS.find((p) => p.id === ITEMS[i].point) || {}).name_ar) || i;
  function walkClose(toSeat = true, tell = true) {
    if (!S.walkUI || !S.walkUI.isOpen) return false;
    S.walkUI.close();
    syncCoachShown();
    if (toSeat) S.extcam.setMode("cockpit");
    S.ctl.enable(!S.rotate && !S.crash && !S.db);   // the debrief opened over a walk-around keeps the controls off (P6C-1)
    camChanged();
    syncWalkBtn();
    const left = walkLeft();
    if (S.mis && missionBoard(tell)) return true;   // a mission's walk-around done: the pilot boards (the toast is the mission's)
    if (tell && left.length && !S.crash && !S.rotate) S.ui.toast([WALK_LEFT_TXT, left.map(walkLeftName).join("، ")], TOAST_MS * 2);
    return true;
  }
  function syncWalkBtn() {
    const b = app.querySelector("[data-walk]");
    if (!b) return;
    const open = !!(S.walkUI && S.walkUI.isOpen), show = open || walkAllowed();
    if (b.hidden === show) b.hidden = !show;
    if (b.getAttribute("aria-pressed") !== String(open)) b.setAttribute("aria-pressed", String(open));
    const n = open ? 0 : walkLeft().length, was = b.dataset.left || "";
    if (was !== (n ? String(n) : "")) {
      if (n) b.dataset.left = String(n); else delete b.dataset.left;
      b.setAttribute("aria-label", n ? `${WALK_BTN_AR}: ${WALK_LEFT_TXT}${nf.format(n)}` : WALK_BTN_AR);
    }
  }
  // ---- the radio calls (Phase 6, M8, ق167–ق168): sim/radio_calls.js judges each call from the real radios' out (the PTT held, what
  // went out on which frequency), the station's answer goes to the radios as a message (heard only on a powered COM tuned to it: the
  // loop's radioMessages), and the card (radio_view.js) shows the field, the station, the calls, the phrase, the result and the log;
  // the words are the subscriber's (GET /api/cockpit/1 → modes.flight_radio)
  function radioEvent(ev) {
    S.radioLog.push(ev); if (S.radioLog.length > 200) S.radioLog.shift();
    if (ev.kind === "radio_call") S.radioResult = ev.why;
    if (ev.kind === "radio_missed") S.radioResult = "not_heard";
    for (const fn of S.radioOn) { try { fn(ev); } catch {} }
  }
  function radioCom() {   // the COM the audio panel transmits on (its MIC key; COM1 when the panel has no power, CRG fail-safe)
    const av = sys.out.av || {}, R = av.radio || {}, A = av.audio || {};
    const name = A.mic || "COM1", c = R[String(name).toLowerCase()];
    return c ? { name, act: c.act, powered: !!c.powered } : null;
  }
  const radioWords = (d) => { const w = sayText(S.radioTexts, "reply", d.id, { en: d.slots }); return w ? w.en : null; };
  function radioContext(force) {
    const E = loop.env || {}, t = loop.t;
    if (!force && t - S.radioCtxAt < 0.5 && t >= S.radioCtxAt) return;
    S.radioCtxAt = t;
    const wind = Number.isFinite(E.wind_kt) && Number.isFinite(E.wind_dir) ? { dir_deg: E.wind_dir, kt: E.wind_kt } : null;   // the flight model's wind (none: calm)
    S.radio.setContext({ x_m: E.x_m, z_m: E.z_m, onGround: E.onGround !== false, towerOpen: S.towerOpen, wind });
  }
  function radioTick() {
    const t = loop.t, av = sys.out.av || {};
    radioContext(false);
    S.radio.heard((av.audio && av.audio.heard) || [], t);
    // the card's key pressed since the last frame counts once even if already let go (a quick tap on a touch screen)
    S.radio.update(t, { ptt: S.radioTap || PTT_KEYS.some((k) => sys.held(k)), tx: (av.radio && av.radio.tx) || { on: false }, com: radioCom() });
    S.radioTap = false;
    const msgs = S.radio.messages(t, radioWords), sig = msgs.map((m) => `${m.mhz}|${m.t}`).join(",");
    if (sig !== S.radioMsgSig) { S.radioMsgSig = sig; ARR.radioMessages = msgs; loop.setArrays(ARR); }
    for (const ev of S.radio.events()) radioEvent(ev);
    if (S.radioOpen) radioPaint();
  }
  function radioPaint(force) {
    const info = S.radio.info(), sel = S.radio.selected, next = S.radio.suggest(), com = radioCom(), log = S.radio.log();
    const comSig = com ? `${com.name}|${Math.round(com.act * 1000)}|${com.powered}` : "";
    const cardSig = JSON.stringify([info.apt, info.kind, info.place, sel, next, comSig, S.towerOpen, S.radioResult, !!S.radioTexts]);
    const logSig = log.map((e) => `${e.n}${e.dir}${e.heard ? 1 : 0}${e.why}`).join(",") + (S.radioTexts ? "+" : "");
    // the card is not rewritten while its talk key is held (the key under the finger stays the same element)
    if ((force || cardSig !== S.radioSig) && !S.radioPtt) {
      S.radioSig = cardSig;
      const a = document.activeElement, keep = a && S.radioEl.contains(a) ? (a.id === "flRadioT" ? "title" : ["rcall", "rtower", "rptt", "rclose"].find((k) => k in a.dataset)) : null, keepV = keep && keep !== "title" ? a.dataset[keep] : null;
      S.radioEl.querySelector("[data-rcard]").innerHTML = radioCardHTML({ info, texts: S.radioTexts, sel, next, slots: sel ? S.radio.slotsOf(sel) : null, com, towerOpen: S.towerOpen, result: S.radioResult });
      if (keep) { const el = S.radioEl.querySelector(keep === "title" ? "#flRadioT" : keep === "rcall" ? `[data-rcall="${keepV}"]` : `[data-${keep}]`); try { if (el) el.focus({ preventScroll: true }); } catch {} }
    }
    if (force || logSig !== S.radioLogSig) { S.radioLogSig = logSig; S.radioEl.querySelector("[data-rlog]").innerHTML = radioLogHTML(log, S.radioTexts); }
  }
  // the chosen call's phrase in sight above the talk key (ق204): on a phone the calls fill the card, and the phrase to say lay under
  // the key; the card scrolls by as little as shows the phrase with its meaning, never past the phrase's own top
  function radioShowSay() {
    const el = S.radioEl, say = el.querySelector(".fl-radio-say"), tx = el.querySelector(".fl-radio-tx"), end = el.querySelector(".fl-radio-ar") || say;
    if (!say || !tx) return;
    const r = el.getBoundingClientRect(), a = say.getBoundingClientRect().top - r.top - 8, below = end.getBoundingClientRect().bottom + 6 - Math.min(tx.getBoundingClientRect().top, r.bottom);
    if (below > 0) el.scrollTop += Math.min(below, a);
    else if (a < 0) el.scrollTop += a;
  }
  function radioPress(b) {
    if (S.radioPtt) return;
    S.radioPtt = true; S.radioTap = true; if (b) b.dataset.on = "";
    input("press", PTT_ID);
  }
  function radioRelease() {
    if (!S.radioPtt) return;
    S.radioPtt = false;
    const b = S.radioEl.querySelector("[data-rptt]"); if (b) delete b.dataset.on;
    input("release", PTT_ID);
  }
  function radioOpen() {
    if (!S.radio || S.radioOpen) return false;
    if (S.walkUI && S.walkUI.isOpen) walkClose();
    S.ui.closeSheet(); closeSettings(); hushToasts();   // the news told before the card opened are not read over it (ق203)
    S.radioOpen = true; S.radioEl.hidden = false; syncCoachShown();
    radioContext(true);
    modesOnce().then((m) => { S.radioTexts = (m && m.flight_radio) || null; if (C === S && S.radioOpen) radioPaint(true); });
    radioPaint(true); syncRadioBtn();
    try { S.radioEl.querySelector("#flRadioT").focus({ preventScroll: true }); } catch {}
    return true;
  }
  function radioClose(focusBtn = true) {
    if (!S.radio || !S.radioOpen) return false;
    radioRelease();
    S.radioOpen = false; S.radioEl.hidden = true; syncRadioBtn(); syncCoachShown();
    if (focusBtn) try { app.querySelector("[data-radio]").focus({ preventScroll: true }); } catch {}
    return true;
  }
  function syncRadioBtn() { const b = app.querySelector("[data-radio]"); if (b && b.getAttribute("aria-pressed") !== String(!!S.radioOpen)) b.setAttribute("aria-pressed", String(!!S.radioOpen)); }
  function radioClick(e) {
    const b = e.target.closest("button"); if (!b || !S.radioEl.contains(b)) return;
    if ("rclose" in b.dataset) { radioClose(); return; }
    if (b.dataset.rcall) { S.radio.select(b.dataset.rcall === S.radio.selected ? null : b.dataset.rcall); S.radioResult = null; radioPaint(true); radioShowSay(); return; }
    if ("rtower" in b.dataset) { S.towerOpen = !S.towerOpen; radioContext(true); S.radioResult = null; radioPaint(true); }
  }
  // ---- the mission (Phase 6, core 1, ق173–ق176): sim/mission.js through the hook on this loop (hook.mission: the page drives it
  // once a frame with the frame's flight-model events). Over the stage: the top bar (the phase, the item the pilot is on,
  // «خذني إليه») and the coach's line; in the side panel: the phases and the open lists ticking themselves (a manual or a preset
  // item ticked by hand), the securing's covers; the walk-around bridged to the mission (an area looked at = walk(area), a cover
  // or the defect put right = fix(item), the walk closed complete = board()); at the mission's end the debrief and the logbook
  const mTopEl = app.querySelector(".fl-mtop"), coachEl = app.querySelector(".fl-coach"), mPanelEl = app.querySelector(".fl-mpanel");
  const mOn = () => !!(S.mis && S.hook.mission.runner);
  const factFmt = (s) => factHTML(s, FACTS, P);
  const ctlLabel = (item) => { const c = byId.get(ITEM_CTL.get(item)); return c && c.name_ar ? bidi(c.name_ar) : ""; };
  function missionDrain() { if (!mOn()) return; for (const e of S.hook.mission.events()) missionEvent(e); }
  function missionEvent(e) {
    S.mlog.push(e); if (S.mlog.length > MLOG_KEEP) S.mlog.splice(0, S.mlog.length - MLOG_KEEP);
    if (e.src === "assist" && e.kind === "coach") { S.coachN++; S.coach = { line: e, n: S.coachN, until: performance.now() + COACH_MS }; return; }
    if (e.src !== "mission") return;
    if (e.kind === "refused") { const w = REFUSE_AR[e.why]; if (w && !S.crash && !S.rotate) S.ui.toast([w], TOAST_MS); }
    else if (e.kind === "mission_done") finishMission(e);
    if (e.kind === "phase_change" || e.kind === "failure_fired" || e.kind === "item_installed") S.mPaintAt = 0;   // painted this frame
  }
  // the walk-around of a mission: the area of a point looked at (marked or acted on) is seen by the mission once; a cover off or
  // the defect put right is the mission's fix (its effects: the chocks and tie-downs, the pitot)
  function missionWalk(ev) {
    if (!mOn() || !S.hook.mission.active || !ev || !ev.area) return;
    const M = S.hook.mission;
    try {
      if ((ev.kind === "walk_mark" || ev.kind === "walk_act") && !M.state().walk.seen.includes(ev.area)) M.walk(ev.area);
      if (ev.kind === "walk_act" && ev.item) M.fix(ev.item);
    } catch { /* a point of no mission area: the walk-around's own result still counts at the close */ }
    S.mPaintAt = 0;
  }
  // the walk-around closed by the player in the preflight phase: complete = the pilot boards (the mission's board()); not complete
  // = a toast with the points left (the mission waits)
  function missionBoard(tell) {
    if (!tell || !mOn() || !S.hook.mission.active) return false;
    const st = S.hook.mission.state();
    if (st.phase !== "preflight" || st.walk.boarded) return false;
    const r = S.walk.result();
    if (r.complete) { S.hook.mission.board(); S.ui.toast(["انتهت الجولة: اصعد إلى القمرة"], TOAST_MS); }
    else S.ui.toast(["الجولة لم تكتمل: ", { ltr: `${r.marked}/${r.total}` }, " نقطة. أكملها من زر الفحص الخارجي"], TOAST_MS * 2);
    S.wantWalk = false;
    return true;
  }
  // the mission's end (mission_done): the logbook entry (stamped when the aircraft was secured, ق176), then the debrief with the
  // flight stopped. A mission that fails (a crash) has the crash screen and no entry
  function finishMission(e) {
    const lb = e.logbook || {};
    let saved;
    try {
      const r = BOOK.record({ date: new Date().toISOString(), mission: S.mis.id, dep: lb.dep, arr: lb.arr, times: { hobbs_h: lb.hobbs_h, air_h: lb.air_h, landings: lb.landings }, result: e.result, stamp: !!lb.secured });
      saved = { ok: !!(r.summary.ok || r.log.ok), stamp: !!(r.entry && r.entry.stamp) };
    } catch { saved = { ok: false, stamp: false }; }
    const i = MIS.findIndex((m) => m.id === S.mis.id), nx = i >= 0 ? MIS[i + 1] : null;
    S.db = { step: "self", self: null, result: e.result || null, logbook: lb, saved, next: nx && isOpen(nx.id) ? nx : null };
    loop.pause(); endHold();
    S.ctl.enable(false);
    if (S.walkUI && S.walkUI.isOpen) walkClose(true, false);
    if (S.radioOpen) radioClose(false);
    S.ui.closeSheet(); closeSettings(); hushToasts();
    S.coach = null;
    dbPaint();
    dbEl.hidden = false;
    syncInert();
    dbFocus();
    S.dirty = true; flyChrome();
  }
  function dbPaint() {
    const d = S.db;
    if (!d) return;
    dbEl.querySelector(".fl-db-box").innerHTML = debriefHTML({ def: S.mis, result: d.result, step: d.step, self: d.self, texts: GAME.texts, P, saved: d.saved, next: d.next, mfd: GAME.mfd });
  }
  function dbFocus() { try { const hd = dbEl.querySelector("#flDbT"); hd.tabIndex = -1; hd.focus({ preventScroll: true }); } catch {} }
  // a button of the debrief: the self-assessment first, then «أعد» (the next attempt here, no reload), «التالي» (the next mission's
  // briefing), «دفتر الطيار», «خروج» (back to this mission's briefing)
  function dbClick(e) {
    const b = e.target.closest("button");
    if (!b || !S.db || !dbEl.contains(b)) return;
    if (b.dataset.self) { S.db.self = b.dataset.self; S.db.step = "result"; dbPaint(); dbFocus(); return; }
    if ("dbAgain" in b.dataset) { restartFly(); return; }
    if (b.dataset.dbNext) { toStart("#mission-" + b.dataset.dbNext); return; }
    if ("dbLog" in b.dataset) { toStart("#logbook"); return; }
    if ("dbLeave" in b.dataset) exitFly();
  }
  // leave the flight screen for a screen of the start page (this history entry becomes that screen's: back = the briefing before)
  function toStart(hash) {
    history.replaceState(null, "", location.pathname + location.search + hash);
    leave({ fromHistory: true });
  }
  // «خذني إليه» (ق173): the mission counts an aid (sim/mission.js takeMe), the camera goes to the item's control in the seat, its
  // card opens, it is highlighted
  function missionTake() {
    if (!mOn() || S.db || S.crash) return null;
    const c = S.hook.mission.takeMe();
    if (!c || !c.control || !byId.has(c.control)) return c;
    if (S.walkUI && S.walkUI.isOpen) walkClose(true, false);
    if (S.extcam && S.extcam.mode !== "cockpit") { S.extcam.setMode("cockpit"); camChanged(); }
    const z = zoomsOf([c.control]);
    if (z.length) z[0].fn(); else { try { rig.focus([c.control]); } catch {} relayoutHits(); }
    S.selected = c.control;
    try { S.ui.card(c.control, sys); } catch {}
    try { cockpit.setHighlight([c.control], "select"); } catch {}
    S.mPaintAt = 0; S.dirty = true;
    return c;
  }
  // the top bar, the side panel and the coach's line, each rewritten only when what it shows changed
  function missionPaint() {
    const M = S.hook.mission, st = M.state(), cur = st.over ? null : M.current();
    const walking = !!(S.walkUI && S.walkUI.isOpen), ws = walking ? S.walk.state() : null;
    const take = !!(cur && cur.control) && !walking && st.aid_level !== "none" && !(S.mis.aids && S.mis.aids.take_me === false);
    // what ends this phase (ق197): in the bar when no checklist item waits there, always in the panel
    const gdef = misById.get(st.id), g = st.over || !gdef ? null : goalOf({ def: gdef, P, ctx: ctxOf(gdef), phase: st.phase, phases: st.phases });
    const goalHTML = g ? `<span class="fl-goal" data-en="${esc(g[1])}">${g[0]}</span>` : "";
    const topSig = JSON.stringify([st.phase, cur && cur.item, take, ws && ws.marked, loop.paused, !!GAME.mfd]);
    if (topSig !== S.mTopSig) {
      S.mTopSig = topSig;
      const keep = mTopEl.contains(document.activeElement) && document.activeElement.hasAttribute("data-take");
      mTopEl.innerHTML = topHTML({ phase: st.phase, itemHtml: itemHTML(cur, { texts: GAME.mfd, byId, fmt: factFmt }) || goalHTML, take, walk: ws ? { marked: ws.marked, total: ws.total } : null, paused: loop.paused });
      if (keep) try { (mTopEl.querySelector("[data-take]") || app.querySelector("[data-pause]")).focus({ preventScroll: true }); } catch {}
    }
    const ck = M.runner.checklist, open = ck.openLists();
    const lists = open.filter((l) => /^em_/.test(l)).reverse().concat(open.filter((l) => !/^em_/.test(l))).map((l) => ck.state(l));
    const inst = st.phase === "secure" ? (MISSIONS.walkaround && MISSIONS.walkaround.install) || [] : [];
    const pSig = JSON.stringify([st.phase, st.phases, lists.map((s) => [s.id, s.cursor, s.current, s.items.map((x) => `${+x.done}${+!!x.skipped}${+!!x.ooo}${+!!x.preset}`).join("")]), inst.map((x) => st.walk.installed.includes(x)), !!GAME.mfd]);
    if (pSig !== S.mPanelSig) {
      S.mPanelSig = pSig;
      const a = document.activeElement, keep = a && mPanelEl.contains(a) ? (a.dataset.tick ? `[data-tick="${a.dataset.tick}"]` : a.dataset.install ? `[data-install="${a.dataset.install}"]` : "mrestart" in a.dataset ? "[data-mrestart]" : null) : null;
      const instHTML = inst.length ? `<div class="fl-mp-inst"><h4 class="fl-chk-t">قبل أن تترك الطائرة</h4>${inst.map((x) => (st.walk.installed.includes(x) ? `<p class="fl-mp-done"><span aria-hidden="true">✓</span> ${esc(INSTALL_AR[x] || x)}</p>` : `<button type="button" class="btn ghost" data-install="${esc(x)}">${esc(INSTALL_AR[x] || x)}</button>`)).join("")}</div>` : "";
      mPanelEl.innerHTML = `${progressHTML(st)}${goalHTML ? `<p class="fl-mp-prog" data-goal>${goalHTML}</p>` : ""}${lists.length ? missionListsHTML(lists, { texts: GAME.mfd, label: ctlLabel, name: (id) => listName(GAME.mfd, id), facts: FACTS, values: P }) : '<p class="muted fl-mp-none">لا قائمة مفتوحة في هذه المرحلة.</p>'}${instHTML}<div class="fl-mp-btns"><button type="button" class="btn ghost" data-mrestart data-en="Restart the mission">ابدأ المهمة من جديد</button></div>`;
      if (keep) try { (mPanelEl.querySelector(keep) || mPanelEl.querySelector("[data-tick], [data-install]") || app.querySelector("[data-pause]")).focus({ preventScroll: true }); } catch {}
    }
    const now = performance.now();
    if (S.coach && now >= S.coach.until) S.coach = null;
    const line = S.coach ? S.coach.line : null, cSig = line ? `${S.coach.n}|${!!GAME.texts}` : "";
    if (cSig !== S.coachSig) {
      S.coachSig = cSig;
      coachEl.innerHTML = coachHTML(line, GAME.texts);
      coachEl.hidden = !line;
      if (line) coachEl.dataset.cls = line.cls === "hint" ? "hint" : "warn"; else delete coachEl.dataset.cls;
    }
  }
  // once a frame: the mission's events, the walk-around opened at the start of a preflight, the painting at most every MPAINT_MS
  function missionFrame(now) {
    if (!mOn()) return;
    syncCoachShown();
    missionDrain();
    if (S.wantWalk && !S.db && !S.crash && walkAllowed()) { S.wantWalk = false; if (S.hook.mission.active && S.hook.mission.state().phase === "preflight") walkOpen(); }
    if (now - S.mPaintAt >= MPAINT_MS) { S.mPaintAt = now; missionPaint(); }
  }
  function missionClick(e) {
    const b = e.target.closest("button");
    if (!b || !mOn()) return;
    const M = S.hook.mission;
    if ("take" in b.dataset) missionTake();
    else if (b.dataset.tick) { if (M.active) M.tick(b.dataset.tick, "hand"); }
    else if (b.dataset.install) { if (M.active) M.install(b.dataset.install); }
    else if ("mrestart" in b.dataset) { restartFly(); return; }
    else return;
    missionDrain();
    S.mPaintAt = 0;
  }
  if (MDEF) {
    on(mTopEl, "click", missionClick);
    on(mPanelEl, "click", missionClick);
    on(dbEl, "click", dbClick);
    S.mlog = []; S.coach = null; S.coachN = 0; S.coachSig = null; S.mTopSig = ""; S.mPanelSig = ""; S.mPaintAt = 0; S.wantWalk = false; S.db = null;
    const lv = (MDEF.aids && MDEF.aids.levels) || ["all", "some", "none"], want = aids || (store2 && store2.get().aids);
    S.aids = lv.includes(want) ? want : lv[0];
    S.attempt = Number.isInteger(attempt) && attempt > 0 ? attempt : attemptOf(MDEF.id);
    S.missionTake = missionTake; S.missionPaint = () => { S.mTopSig = ""; S.mPanelSig = ""; S.coachSig = null; missionPaint(); };
    S.missionDrain = missionDrain; S.dbClick = dbClick;
    // the subscriber's texts of the game (the briefing's, the coach's, the debrief's tip, the lists' lines), asked once
    if (!GAME.texts || !GAME.mfd) gameTexts().then(() => { if (C === S) { S.mTopSig = ""; S.mPanelSig = ""; S.coachSig = null; if (S.db) dbPaint(); } });
  }
  // free flight's logbook entry (ق176): the flight's clock from its start, written at «خروج» or at «أعد» when the engine ran or the
  // aircraft flew (nothing for a start that did neither)
  const hobbsNow = () => { const e = sys.out.eng; return e && Number.isFinite(e.hobbs_h) ? e.hobbs_h : null; };
  function freeLogEnd() {
    const tm0 = S.ftimer;
    if (!tm0) return null;
    S.ftimer = null;
    const tm = tm0.finish(loop.t), E = loop.env || {};
    if (!(tm.hobbs_h > 0 || tm.air_s > 0)) return null;
    try { return BOOK.record({ date: new Date().toISOString(), mission: "free", dep: S.fdep, arr: aptNear(Number(E.x_m) || 0, Number(E.z_m) || 0), times: tm, result: null, stamp: false }); } catch { return { summary: {}, log: {} }; }
  }
  if (FLY) {
    S.world = createWorld({ P, world: WORLD, ground: GROUND, quality, renderer, time: S.time });
    setTimeOfDay(S.time);
    // the frame budget (W10): the stage clock, the last frames' statistics, the adaptive pixel ratio, the ?perf=1 HUD
    S.clock = createStageClock(() => performance.now());
    S.stats = createFrameStats();
    S.gov = createDprGovernor({ cap: dprOf(quality) });
    S.drewLast = false; S.hudAt = 0;
    // the «slower than real time» notice (ق161): the flight's pace over the last frames, from the game rows game.slow_*
    S.slow = createSlowWatch({ ratio: P.v("game.slow_ratio"), holdS: P.v("game.slow_s") });
    S.slowShown = false;
    S.hud = null;
    if (PERF_ON) {
      S.hud = document.createElement("div");
      S.hud.className = "fl-perf"; S.hud.setAttribute("dir", "ltr"); S.hud.setAttribute("lang", "en"); S.hud.setAttribute("aria-hidden", "true");
      stage.append(S.hud);
    }
    // the controls' sets go straight to the systems (the 3D yoke and levers move with them); the cards follow once a frame
    S.ctl = createControls({ root: stage, dock: app.querySelector(".fl-dock"), P, controls: CONTROLS, sys: () => sys, settings: store2,
      set: (id, v) => { try { sys.set(id, v); } catch {} S.ctlSet = true; S.dirty = true; },
      onPause: togglePause, onCamera: () => cycleCam(), onSheet: (open) => { if (open) closeSettings(); },
      onActed: () => { S.quiet = false; } });   // ق162: a gamepad-only player acts too (review B-2)
    on(app.querySelector("[data-pause]"), "click", togglePause);
    // the cameras (ق141): the cockpit's eye and its presets, then the chase camera, then the tower's (extcam.js); the outside model
    // (exterior.js, 180–320 ms to build) is made the first time a camera leaves the seat
    S.extcam = createExtCam(P, { world: WORLD, heightAt: (x, z) => GROUND.height(x, z), reducedMotion: !!(RM && RM.matches) });
    S.ext = null;
    on(app.querySelector("[data-cam]"), "click", () => cycleCam());
    S.walk = createWalkaround({}); S.walkN = 0; S.walkLast = []; S.walkPlanted = false; S.walkOwn = true; S.walkSig = ""; S.walkLog = []; S.walkOn = new Set(); S.walkTexts = null;
    S.walkUI = createWalkUI({ P, stage, walk: S.walk, extcam: S.extcam, ext: () => S.ext, texts: () => S.walkTexts, onEvent: walkEvent, onEnd: () => walkClose() });
    S.off.push(() => S.walkUI.dispose());
    S.walkOpen = walkOpen; S.walkClose = walkClose; S.applyWalk = applyWalk;
    on(app.querySelector("[data-walk]"), "click", () => (S.walkUI.isOpen ? walkClose() : walkOpen()));
    // the radio card (ق168): over the scene, beside the flight; the talk key holds the cockpit's PTT for as long as it is held
    S.radio = createRadioCalls({ world: WORLD, P }); S.radioOpen = false; S.radioTexts = null; S.towerOpen = true; S.radioResult = null;
    S.radioSig = ""; S.radioLogSig = ""; S.radioMsgSig = ""; S.radioLog = []; S.radioOn = new Set(); S.radioPtt = false; S.radioTap = false; S.radioCtxAt = -1;
    ARR.radioMessages = []; loop.setArrays(ARR);
    S.off.push(() => { ARR.radioMessages = []; });
    S.radioEl = document.createElement("section");
    S.radioEl.className = "fl-radio"; S.radioEl.dir = "rtl"; S.radioEl.lang = "ar"; S.radioEl.hidden = true;
    S.radioEl.setAttribute("role", "region"); S.radioEl.setAttribute("aria-labelledby", "flRadioT");
    S.radioEl.innerHTML = `<div class="fl-radio-card" data-rcard></div><h4 class="fl-radio-lh">${RADIO_AR.log}</h4><ol class="fl-radio-log" data-rlog></ol>`;
    stage.append(S.radioEl);
    on(S.radioEl, "click", radioClick);
    on(S.radioEl, "pointerdown", (e) => { const b = e.target.closest("[data-rptt]"); if (!b) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} radioPress(b); });
    for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) on(S.radioEl, ev, (e) => { if (e.target.closest && e.target.closest("[data-rptt]")) radioRelease(); });
    on(S.radioEl, "keydown", (e) => {
      if (e.key === "Escape") { e.stopPropagation(); radioClose(); return; }
      const b = e.target.closest && e.target.closest("[data-rptt]");
      if (b && (e.key === " " || e.key === "Enter")) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) radioPress(b); }
    });
    on(S.radioEl, "keyup", (e) => { if (e.target.closest && e.target.closest("[data-rptt]") && (e.key === " " || e.key === "Enter")) { e.preventDefault(); e.stopPropagation(); radioRelease(); } });
    S.radioOpenFn = radioOpen; S.radioCloseFn = radioClose; S.radioPaint = radioPaint; S.radioContext = radioContext;
    on(app.querySelector("[data-radio]"), "click", () => (S.radioOpen ? radioClose() : radioOpen()));
    on(crashEl.querySelector("[data-again]"), "click", again);
    on(crashEl.querySelector("[data-crash-leave]"), "click", exitFly);
    // the sounds (ق145): made in the start button's tap when there is one (a browser starts sound only from a gesture), else at the
    // first tap or key; the volume and the mute are settings (the sound button is the settings' mute)
    const st0 = store2.get();
    S.audio = createAudio({ P, volume: st0.volume, muted: st0.muted });
    S.audio.attachUnlock(document);
    if (gesture) S.audio.unlock();
    S.sndK = audioConsts(P); S.snd = null; S.audPaused = false;
    S.ui.setMuted(!!st0.muted);
    S.off.push(store2.onChange((st) => {
      S.audio.setVolume(st.volume); S.audio.mute(!!st.muted); S.ui.setMuted(!!st.muted);
      syncSound();
      const box = S.setForm && S.setForm.el.elements.namedItem("muted");   // the sound button changed it: the open form follows
      if (box && box.checked !== !!st.muted) box.checked = !!st.muted;
      const q = qualityOf(st.quality);
      if (q !== S.quality) setQuality(q);
      if (st.time !== S.time) setTimeOfDay(st.time);
    }));
    on(app.querySelector("[data-snd]"), "click", () => store2.set({ muted: !store2.get().muted }));
    on(app.querySelector("[data-set]"), "click", () => (S.setForm ? closeSettings() : openSettings()));
    syncSound();
    // a start (and «أعد»): fresh systems of that start, the hook's teleport, the chocks out, the parking brake (freeflight.js)
    S.start = () => {
      if (S.walkUI) { walkClose(true, false); S.walk.clear(); S.walkPlanted = false; S.walkSig = ""; syncWalkBtn(); }   // a start (and «أعد»): no walk-around items yet
      if (S.radio) {   // and no call made, no answer on its way
        radioRelease(); S.radio.restore({ v: 1, sel: null, due: [], n: 0, log: [], last: null }); S.radioResult = null; S.radioSig = ""; S.radioLogSig = ""; S.radioCtxAt = -1;
        S.radioMsgSig = ""; ARR.radioMessages = []; loop.setArrays(ARR);
      }
      if (S.mis) {
        // a mission's start (ق173): its systems, wind, teleport and parking brake (hook.mission.start), the walk-around planted with
        // the mission's covers and defect (the mission applies their effects, so the page does not: walkOwn off)
        const st = S.hook.mission.start(S.mis.id, { seed: SEED, attempt: S.attempt, aids: S.aids });
        const d = S.hook.mission.runner.defect;
        S.walk.setItems([...st.walk.covers, ...(d ? [d] : [])].filter((i) => ITEMS[i]));
        S.walkPlanted = true; S.walkOwn = false; S.walkSig = ""; syncWalkBtn();
        S.mlog.length = 0; S.coach = null; S.coachSig = null; S.mTopSig = ""; S.mPanelSig = ""; S.mPaintAt = 0;
        S.wantWalk = st.phase === "preflight";
      } else {
        const bad = notSavedText(freeLogEnd());   // «أعد» of a free flight: the flight before it goes into the logbook
        if (bad) { logMsg = bad; S.ui.toast([bad], TOAST_MS * 2); }
        applyStart({ hook: S.hook, loop, makeSys: (st, env) => mkSys(variant, st, env), onSys: adoptSys }, FLY);
        const E = loop.env || {};
        S.ftimer = BOOK.timer({ t: loop.t, onGround: E.onGround !== false, hobbs_h: hobbsNow() });
        S.fdep = aptNear(Number(E.x_m) || 0, Number(E.z_m) || 0);
      }
      S.quiet = true;   // ق162: no annunciation toast until the player acts (a tap, a click or a key on the page, or the gamepad)
      S.fdmBuf.length = 0;
      if (S.slow) S.slow.reset();
      S.relayout = true; S.dirty = true;
    };
    S.start();
    const acted = () => { S.quiet = false; };
    on(document, "pointerdown", acted, true); on(document, "keydown", acted, true);
    rig.look(0, (FLY_HEAD_UP_DEG * h) / camera.fov);   // px of the stage's height per degree of the camera's field of view
    // a phone held upright (ق149): the rotate message over everything, the screen behind out of reach, the flight and the sounds
    // stopped; turned back, the flight goes on only if this message stopped it (a pause the player chose stays)
    on(rotEl.querySelector("[data-rot-leave]"), "click", exitFly);
    S.syncRotate = () => {
      const r = !!(ROT && ROT.matches);
      if (r === !!S.rotate || C !== S) return;
      S.rotate = r;
      if (r) { endHold(); S.ui.closeSheet(); closeSettings(); hushToasts(); if (!loop.paused) { loop.pause(); S.rotPaused = true; } }
      syncInert();
      rotEl.hidden = !r;
      // turned back over the crash screen or a mission's debrief: the flight controls stay off and the focus goes back into
      // that dialog (review P6C-1)
      S.ctl.enable(!r && !S.crash && !S.db);
      if (!r) { if (S.rotPaused && !S.crash && !S.db) loop.resume(); S.rotPaused = false; }
      S.dirty = true; S.relayout = true; flyChrome();
      if (!r && S.db && !S.crash) dbFocus();
      else try { (r ? rotEl.querySelector("[data-rot-leave]") : app.querySelector(S.crash ? "[data-again]" : "[data-pause]")).focus({ preventScroll: true }); } catch {}
    };
    if (ROT) on(ROT, "change", S.syncRotate);
    S.syncRotate();
  }

  // ---- size, visibility, context loss, font
  const ro = new ResizeObserver(() => {
    const s = size();
    if (s.w === w && s.h === h) return;
    w = s.w; h = s.h;
    renderer.setSize(w, h, false);
    rig.setViewport(w, h);
    S.relayout = true; S.dirty = true;
  });
  ro.observe(stage);
  S.off.push(() => ro.disconnect());
  on(document, "visibilitychange", () => {
    if (document.hidden) { cancelAnimationFrame(S.raf); S.raf = 0; endHold(); if (S.fly && !loop.paused) setPaused(true); if (S.fly) { S.rotPaused = false; S.slow.reset(); } }   // in flight: paused, the player resumes (ق147)
    else if (!S.raf && C === S) { S.last = performance.now(); S.drewLast = false; S.raf = requestAnimationFrame(frame); }
  });
  on(canvas, "webglcontextlost", (e) => { e.preventDefault(); leave({ lost: true }); });
  try { document.fonts?.load('500 16px "IBM Plex Mono"').then(() => { if (C === S) { cockpit.repaint(); S.dirty = true; } }, () => {}); } catch {}

  // ---- variant: the systems keep their state (serialize → a new sys of the other variant → restore)
  function setVariant(v) {
    if (!VARIANTS.includes(v) || v === variant || C !== S) return;
    variant = v; store.set(VAR_KEY, v);
    const sel = app.querySelector("[data-var]"); if (sel && sel.value !== v) sel.value = v;
    endHold();
    S.ui.closeSheet(); S.ui.closeCard();
    const snap = sys.serialize();
    let ns = mkSys(v);
    try { ns.restore(snap); } catch { ns = mkSys(v); }
    sys = ns;
    loop.setSys(ns);
    cockpit.setVariant(v);
    displays.invalidate();
    S.modes.setSys(sys); S.modes.setVariant(v);
    feedChecklists();   // the lists of this variant (vacuum items 2017-2022, the GI 275 2023+)
    S.ui.update(sys);
    if (rig.preset && rig.preset !== "focus") rig.setPreset(rig.preset, { instant: true, part: rig.part });
    renderPresets(); syncPresets();
    S.relayout = true; S.dirty = true;
  }
  S.setVariant = setVariant;
  S.cycleCam = cycleCam; S.again = again;
  S.openSettings = openSettings; S.closeSettings = closeSettings;

  // ---- the frame: fixed-step systems, then the view, the displays, the cockpit, the camera, the hit buttons, the render
  // A toast is a list of parts for ui.toast: Arabic text, and { ltr } for a Latin name (it goes into a <bdi>, as text)
  const toastOf = (ev) => {   // sim/systems.js events: { t, kind, ...fields }
    const d = ev;
    switch (ev.kind) {
      case "ap": return [d.on ? "الطيار الآلي يعمل" : "فُصل الطيار الآلي"];
      case "ap_disc": return ["فُصل الطيار الآلي"];
      case "alt_trip": return ["فُصل المولّد: الجهد مرتفع"];
      case "breaker": { const c = ROWS.find((x) => x.state_key === d.key); return ["انسحب قاطع ", { ltr: (c && c.label) || "ALT FIELD" }]; }
      case "stby": return [d.feeding ? "البطارية الاحتياطية تغذّي الناقل الأساسي" : "توقّفت البطارية الاحتياطية عن تغذية الناقل الأساسي"];
      default: return null;
    }
  };
  // An annunciation that comes on is told in a toast only when a display can show it (the PFD, or the MFD in reversion), and
  // LOW VACUUM is not told while the engine is stopped on the ground (no engine, no vacuum: on the ramp it is expected, not news).
  // The PFD annunciation itself stays; in the air LOW VACUUM is always told.
  const annunToast = (name) => {
    if (S.fly && S.quiet) return false;   // ق162: a flight start's own annunciations (LOW VOLTS at idle) are not news: the PFD shows them
    const o = sys.out, pw = o.pwr || {};
    if (!pw.pfd && !pw.mfd) return false;
    if (name === "LOW VACUUM" && fdm.env().onGround && !(o.eng && o.eng.running)) return false;
    return true;
  };
  // The toast on show keeps its parts: an annunciation that goes off while it shows leaves it (the engine started: OIL PRESSURE
  // and LOW VOLTS go off, the toast told at master ON no longer lists them), and a toast left with nothing goes.
  // Over the crash screen and the rotate message no system toast shows (ق162): the one on show goes when they open, and the
  // news that come while they show are not told.
  const TOAST_MS = 2600;
  function hushToasts() { told = null; S.ui.toast([]); }
  const showTold = () => {
    const parts = told.names.length ? [...told.msgs, ["تنبيه: ", { ltr: told.names }]] : told.msgs;   // the annunciations' own (Latin) names, one Latin list «A, B»
    if (!parts.length) { told = null; S.ui.toast([]); return; }
    S.ui.toast(parts.flatMap((m, i) => (i ? [" · ", ...m] : m)), Math.max(0, Math.round(told.until - performance.now())));   // all the news in one toast
  };
  function toasts(events, extra = []) {   // extra: the flight model's toasts in flight (flyNews), already parts
    if (S.fly && (S.crash || S.rotate)) { if (told) hushToasts(); return; }
    const msgs = [...extra], names = [], off = [];
    // the standby battery taken up and let go within one frame's events (the master switched, a fast step): not news, and not a toast
    // that says both (ق203); more than two changes: the last one
    const sb = events.filter((ev) => ev.kind === "stby"), sbNet = sb.length % 2 ? sb[sb.length - 1] : null;
    for (const ev of events) {
      if (ev.kind === "stby" && ev !== sbNet) continue;
      if (ev.kind === "annun") {
        const n = String(ev.name || "");
        if (!ev.on) { off.push(n); const i = names.indexOf(n); if (i >= 0) names.splice(i, 1); }
        else if (n && !names.includes(n) && annunToast(n)) names.push(n);
        continue;
      }
      const t = toastOf(ev);
      if (t) msgs.push(t);
    }
    const now = performance.now();
    if (told && now >= told.until) told = null;
    if (msgs.length || names.length) { told = { msgs, names, until: now + TOAST_MS }; showTold(); }
    else if (told && off.some((n) => told.names.includes(n))) { told.names = told.names.filter((n) => !off.includes(n)); showTold(); }
  }
  function view() {
    const o = sys.out, pw = o.pwr || {}, nav = o.nav || {};
    // the paid modes «محاكاة» and «أعطال» draw their sliders' flight on the cockpit screen (the aircraft chocked on the ramp, ق116);
    // in free flight never: the displays show the aircraft flying (review F1 of the free-flight core; modes.setLive where the modes are made)
    const sv = PAID && !S.fly && (S.modes.name === "sim" || S.modes.name === "fail") ? S.modes.state().simView : null;
    // the air data of the live aircraft (sim/airdata.js, decision ق116): the ADC's airspeed, pressure altitude, vertical speed, true
    // airspeed and OAT through the static source in use and the state of the pitot, the standby instruments on the same pitot and
    // static, the slip ball, the turn rate and the AoA; the attitude, heading, track and ground speed from the AHRS and the GPS
    // (the flight model's). Before the first step, and after a teleport or a restore until the next one (no air data yet: the
    // hook paused there), the loop's env stands in: the flight model's calibrated airspeed through the IM's table, its height.
    const E = loop.env, ad = loop.ad, adc = ad ? ad.adc : null;
    const ias0 = adc ? adc.ias_kt : Math.max(0, P.kiasFromKcas(Number(E.kcas) || 0, Number(o.flaps_deg) || 0)) || 0;
    const hdg = ((Number(E.hdg_deg) || 0) % 360 + 360) % 360, pa = adc ? adc.palt_ft : Number(E.palt_ft) || 0;
    const trk = ((Number(E.trk_deg) || 0) % 360 + 360) % 360;   // the GPS's: the heading when still (sim/loop.js, review F3)
    const sbBaro = variant === "2023+" ? nav.gi275_baro_inhg : nav.sb_baro_inhg;
    // the vacuum standby attitude indicator (2017-2022) shows its GYRO flag below the vacuum it needs (IM 7-60)
    const aiFlag = variant === "2017-2022" && !(Number(o.vac_inhg) >= P.v("sys.gyro_flag_vac_inhg"));
    const air = sv ? { ...sv.air, aoa: 0, oat_c: adc ? adc.oat_c : E.oat_c }
      : { ias_kt: ias0, tas_kt: adc ? adc.tas_kt : Number(E.tas_kt) || 0, gs_kt: Number(E.gs_kt) || 0, alt_ft: indicatedAlt(pa, nav.baro_inhg),
        vs_fpm: adc ? adc.vs_fpm : Number(E.vs_fpm) || 0, pitch_deg: Number(E.pitch_deg) || 0, roll_deg: Number(E.roll_deg) || 0,
        hdg_deg: hdg, trk_deg: trk, slip: ad ? ad.slip : 0, turn_dps: ad ? ad.turn_dps : 0, aoa: ad ? ad.aoa : 0, oat_c: adc ? adc.oat_c : E.oat_c };
    const sb = sv ? { ...sv.sb, aiFlag } : { ias_kt: ad ? ad.sb.ias_kt : ias0, alt_ft: indicatedAlt(ad ? ad.sb.palt_ft : pa, sbBaro), pitch_deg: air.pitch_deg, roll_deg: air.roll_deg, aiFlag };
    const eng = sv && Number.isFinite(sv.rpm) ? { ...o.eng, rpm: sv.rpm } : o.eng;
    // both radio pairs for the PFD's top bar (displays.js radioPairs takes [radio 1, radio 2]); the knobs' boxed radio stays in o.radio
    const R = o.radio || {}, pr = (a, b, f) => [a && a[f], b && b[f]];
    const radio = R.com1 ? { ...R, com_active: pr(R.com1, R.com2, "active"), com_stby: pr(R.com1, R.com2, "stby"),
      nav_active: pr(R.nav1, R.nav2, "active"), nav_stby: pr(R.nav1, R.nav2, "stby") } : R;
    return { t: S.t, variant, power: { pfd: !!pw.pfd, mfd: !!pw.mfd, gi275: !!pw.gi275, gi275Battery: !!pw.gi275Battery, adc: pw.adc !== false, ahrs: pw.ahrs !== false }, reversion: !!(o.disp && o.disp.reversion),
      air, sb, nav, ap: o.ap, radio, eng, fuel: o.fuel, elec: o.elec, eis: o.eis, vac_inhg: o.vac_inhg, annun: o.annun, flaps_deg: o.flaps_deg, trim: o.trim,
      ...(o.av ? { av: o.av } : {}), ...(o.avionics ? { avionics: o.avionics } : {}),
      map: { x_m: Number(E.x_m) || 0, z_m: Number(E.z_m) || 0, hdg_deg: hdg, airport: APT }, units: { altStep: 20 } };
  }
  function relayoutHits() {
    S.relayout = false;
    // a zoom (rig.focus) lays out the buttons of the elements it frames only, so that each gets its own (decision ق53): a key on the
    // wheel never shares one with a breaker seen behind it
    const r = cockpit.screenRects(camera, w, h), f = rig.focusIds;
    S.hits.layout(f ? r.filter((x) => f.includes(x.id)) : r);
  }
  // in flight the world is drawn first and the cockpit over it (world.js renderLayered: the cockpit scene's sky left out, so the
  // outside shows through the windshield and the side windows)
  function render() {
    if (S.fly && (!S.lastView || S.lastView.drawCockpit)) S.draw = renderLayered(renderer, S.world, scene, camera);
    else if (S.fly) {   // a chase or tower view (or the move between): the world and the outside model only
      renderer.autoClear = true;
      S.world.render(renderer);
      const r = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
      S.draw = { ...r, world: r };
    } else renderer.render(scene, camera);
    S.frames++; S.dirty = false;
  }
  // the flight model's news in flight: a touchdown with its sink rate (a hard one says so), a tail strike, a runway excursion, the
  // world's edge, too much g; nothing while crashed (the crash screen says it)
  function flyNews(list) {
    if (S.crash || fdm.crashed) return [];
    const hard = list.some((e) => e.kind === "hard_landing");
    const out = [];
    let td = false;
    for (const e of list) {
      if (e.kind === "touchdown") { if (td) continue; td = true; }
      const p = fdmToast(e, hard);
      if (p) out.push(p);
    }
    return out;
  }
  // the camera of the frame (docs/flight-design.md «ترتيب التحديث في الإطار»: drawn between the two last states, sim/loop.js
  // alpha / prevKin): the cockpit camera's place in the world, and the world's camera there
  function flyView(dt) {
    const kin = blendKin(loop.prevKin, fdm.kin(), loop.alpha);
    const pose = cameraPose(P, kin, camera.position.toArray(), camera.quaternion.toArray());
    const v = S.extcam.update(dt, { kin, cockpitPose: { eye: pose.eye, quat: pose.quat, fov: camera.fov }, viewport: { w, h } });
    S.world.update(v.eye, dt, { quat: v.quat, fov: v.fov, aspect: w / h, viewportH: h, near: v.near });
    if (v.showExterior) ensureExt();
    if (S.ext) {
      S.ext.setVisible(!!v.showExterior);
      if (v.showExterior) {
        const g = fdm.detail().gear || {};
        S.ext.update({ t: kin.t, dt, kin, origin: S.world.origin, inp: extInputs(sys.out, loop.servo, { nose_deg: g.nose_deg }), wheels: g.wheels });
      }
    }
    if (S.walkUI && v.showExterior) S.walkUI.frame(v, kin, { w, h });   // the walk-around's markers and the covers on the model
    S.lastView = v;
    return v;
  }
  // the small HTML of the flight screen, written only when it changes: the state chip, the pause button
  function flyChrome() {
    if (!S.fly) return;
    if (S.walkUI) { if (S.walkUI.isOpen && !walkAllowed()) walkClose(); applyWalk(); syncWalkBtn(); }
    const slow = !!S.slow.slow && !S.crash && !S.rotate;
    if (slow !== S.slowShown) { S.slowShown = slow; const b = app.querySelector("[data-slow]"); if (b) { b.hidden = !slow; if (slow) b.dataset.kept = ""; } }   // kept: its row stays, so the sheet under a finger does not jump each time it comes (ق192)
    const E = loop.env || {};
    const parts = stateParts({ crashed: !!S.crash, paused: loop.paused, rotate: !!S.rotate, onGround: !!E.onGround, park: sys.sw["ctl.park"] === "SET" });
    const sig = `${partsText(parts)}|${loop.paused}`;
    if (sig === S.chip) return;
    S.chip = sig;
    if (chipEl) chipEl.innerHTML = partsHTML(parts, esc);
    const pb = app.querySelector("[data-pause]");
    if (pb) { pb.setAttribute("aria-pressed", String(loop.paused)); pb.innerHTML = loop.paused ? ICON.play : ICON.pause; }
  }
  // the frame of free flight, in the design's order: (1) the controls, (2) the fixed steps, (3) the systems' and the flight model's
  // news, (4) the modes, (5) the cameras and the world, (6) the displays (displays.tick: the PFD at most 30 times a second, the MFD at
  // most 10, never both in one frame) and the 3D cockpit, (7) the sound, (8) the render between the two last states, (9) the HTML
  // when it changed
  // the frame's stages are timed (perf.js STAGES; with ?perf=1 also as User Timing measures «fl:<stage>»)
  function lap(stage) {
    const d = S.clock.lap(stage);
    if (PERF_ON) try { performance.measure("fl:" + stage, { start: S.clock.at - d, end: S.clock.at }); } catch {}
  }
  function flyFrame(dt, now, intervalMs) {
    if (S.rotate) {   // the rotate message covers everything: no steps, no drawing, the sounds paused
      if (S.audPaused !== loop.paused) { S.audPaused = loop.paused; S.audio.setPaused(loop.paused); }
      S.slow.reset();
      flyChrome();
      S.drewLast = false;
      return;
    }
    S.clock.start();
    const E0 = loop.env || {};
    // paused, the controls' own clocks stop with the flight (review F2): the auto-rudder would wind up on the frozen slip and a held
    // key would run the throttle or the trim; with dt 0 the springs, the key ramps and the integrator hold, while a drag (a
    // position, not a rate) and a gamepad's pause press still act
    S.ctl.tick(loop.paused ? 0 : dt, { onGround: E0.onGround !== false, slip: loop.ad ? loop.ad.slip : 0, flightDt: loop.paused ? 0 : Math.min(dt, MAX_STEPS * STEP) });
    lap("input");
    const n = loop.advance(dt);
    S.t = loop.t;
    // the flight's pace against real time (the interval as measured, not capped): paused, nothing is behind
    if (loop.paused) S.slow.reset(); else S.slow.update(n * STEP, intervalMs / 1000);
    lap("sim");
    const all = loop.events(), sysEv = [], fdmEv = [];
    for (const e of all) (e.src === "fdm" ? fdmEv : sysEv).push(e);
    if (fdmEv.length) { S.fdmBuf.push(...fdmEv); if (S.fdmBuf.length > FDM_KEEP) S.fdmBuf.splice(0, S.fdmBuf.length - FDM_KEEP); }
    toasts(sysEv, flyNews(fdmEv));
    // a mission sees the frame's steps once (its phases, the lists, the scorer, the coach; a crash fails it), before the crash
    // screen; free flight's clock for the logbook counts the same events (ق176)
    if (n && S.mis && S.hook.mission.active) S.hook.mission.drive(fdmEv);
    if (n && S.ftimer) S.ftimer.update({ t: loop.t, hobbs_h: hobbsNow(), events: fdmEv });
    if (fdm.crashed && !S.crash) showCrash(fdmEv.find((e) => e.kind === "crash"));
    if (S.radio) radioTick();   // the radio calls: a call ended, an answer due or heard (ق168)
    if (S.mis) missionFrame(now);
    lap("news");
    S.modes.tick(dt);
    lap("modes");
    const moving = rig.update(dt);
    const v = flyView(dt);
    lap("camera");
    // the displays and the 3D cockpit only while the camera is in the seat or on its way there (W10): outside, nothing of the
    // cockpit is drawn, and the screens repaint from their signatures when the camera comes back
    let changed = false;
    if (v.mode === "cockpit") {
      const flags = displays.tick(now, view());
      cockpit.markDirty(flags);
      changed = cockpit.update(sys.sw, sys.out, { dt, held: sys.held });
      if (Object.values(flags).some(Boolean)) changed = true;
    }
    lap("displays");
    const ys = JSON.stringify(sys.sw["ctl.yoke"] || null);
    if (ys !== S.yokeSig && now - S.hitsAt >= FLY_HITS_MS) { S.yokeSig = ys; S.relayout = true; }   // the keys on the yoke move with it
    if (v.drawCockpit && (S.relayout || moving)) { relayoutHits(); S.hitsAt = now; }
    lap("hits");
    // (7) the sound: what each voice should do now (audio.js soundParams, the same drained events as the toasts); silent while paused
    if (S.audPaused !== loop.paused) { S.audPaused = loop.paused; S.audio.setPaused(loop.paused); }
    S.snd = soundParams(sys.out, { ...loop.env, horn: fdm.sens().horn, crashed: !!fdm.crashed }, all, S.snd, S.sndK);
    S.audio.update(S.snd);
    lap("sound");
    const draw = !loop.paused || S.dirty || changed || moving || v.tween != null || S.world.stats().pending > 0;
    if (draw) render();
    lap("render");
    if (n || S.ctlSet) { S.ctlSet = false; S.ui.update(sys); }
    flyChrome();
    lap("html");
    frameDone(draw, n, intervalMs, now);
  }
  // after the frame: its record (perf.js), the adaptive pixel ratio from drawn frames that follow a drawn frame (the interval
  // between them is the device's drawing rate), the HUD
  function frameDone(drew, n, intervalMs, now) {
    S.stats.add({ stages: S.clock.stages, steps: n, interval: S.drewLast && drew ? intervalMs : null, calls: drew && S.draw ? S.draw.calls : null,
      triangles: drew && S.draw ? S.draw.triangles : null, dpr: renderer.getPixelRatio(), rendered: drew });
    if (drew && S.drewLast && intervalMs > 0) setDpr(S.gov.update(intervalMs, intervalMs / 1000));
    S.drewLast = drew;
    if (S.hud && now - S.hudAt >= PERF_HUD_MS) {
      S.hudAt = now;
      S.hud.textContent = hudLines(S.stats.summary(), { dpr: renderer.getPixelRatio(), cap: dprOf(S.quality), cam: S.extcam.mode }).join("\n");
      try { for (const st of STAGES) performance.clearMeasures("fl:" + st); } catch {}
    }
  }
  function frame(now) {
    if (C !== S) return;
    S.raf = requestAnimationFrame(frame);
    let dt = S.last ? (now - S.last) / 1000 : 0;
    S.last = now;
    if (!(dt > 0)) dt = 0;
    const intervalMs = dt * 1000;
    dt = Math.min(dt, MAX_FRAME);
    if (S.fly) { flyFrame(dt, now, intervalMs); return; }
    // the fixed steps of the live aircraft (sim/loop.js: at most MAX_STEPS a frame, a long stall dropped, nothing while paused);
    // the systems' news go to the toasts, the flight model's wait for window.__sim.events()
    const n = loop.advance(dt);
    S.t = loop.t;
    toasts(loop.events("sys"));
    S.modes.tick(dt);
    const moving = rig.update(dt);
    const flags = displays.tick(now, view());
    cockpit.markDirty(flags);
    const changed = cockpit.update(sys.sw, sys.out, { dt, held: sys.held });
    const ys = JSON.stringify(sys.sw["ctl.yoke"] || null);
    if (ys !== S.yokeSig) { S.yokeSig = ys; S.relayout = true; }   // the keys on the yoke move with it
    if (S.relayout || moving) relayoutHits();
    if (n) S.ui.update(sys);
    if (S.dirty || changed || moving || Object.values(flags).some(Boolean)) render();
  }
  S.view = view;
  S.render = () => {
    cockpit.update(sys.sw, sys.out, { dt: 0, held: sys.held });
    if (S.fly) flyView(0);
    render();
    return S.fly && S.draw ? { ...S.draw } : { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
  };
  S.relayoutHits = relayoutHits;
  S.rects = () => cockpit.screenRects(camera, w, h);

  if (!MDEF && FLY) S.onLeave = freeLogEnd;   // «خروج» of a free flight: its logbook entry
  if (push && location.hash !== S.hash) { history.pushState({ flight: MDEF ? "mission" : FLY ? "fly" : "cockpit" }, "", S.hash); pushed = true; }
  relayoutHits();
  if (FLY) { flyView(0); flyChrome(); }
  render();
  S.last = 0;
  S.raf = requestAnimationFrame(frame);
  startMsg = logMsg = "";
  try { app.querySelector("[data-leave]").focus({ preventScroll: true }); } catch {}
  S.ready = true;
}

function leave({ fromHistory = false, lost = false } = {}) {
  const S = C;
  if (!S) return;
  C = null;
  cancelAnimationFrame(S.raf); S.raf = 0;
  try { logMsg = notSavedText(S.onLeave?.()) || logMsg; } catch {}
  clearTimeout(S.longT);
  for (const f of S.off) try { f(); } catch {}
  try { if (S.holding) S.sys.release(S.holding); } catch {}
  try { S.ctl?.destroy(); } catch {}
  try { S.setForm?.destroy(); } catch {}
  try { S.audio?.dispose(); } catch {}
  try { S.hits.destroy(); } catch {}
  try { S.ui.destroy(); } catch {}
  try { S.modes.destroy(); } catch {}
  try { S.rig.dispose(); } catch {}
  try { S.cockpit.dispose(); } catch {}
  try { S.displays.dispose(); } catch {}
  try { S.ext?.dispose(); } catch {}
  try { S.world?.dispose(); } catch {}
  S.scene.clear();
  const end = S.mem();
  lastLeave = { start: S.memStart, end, same: ["geometries", "textures", "programs"].every((k) => end[k] === S.memStart[k]) };
  S.renderer.dispose();
  if (!lost) try { S.renderer.forceContextLoss(); } catch {}
  S.app.remove();
  document.documentElement.classList.remove("fl-lock");
  for (const e of S.inerted) e.inert = false;
  // a mission goes back to its briefing (#mission-<id>), free flight and the cockpit to the start screen
  if (!fromHistory && location.hash === S.hash) history.replaceState(null, "", location.pathname + location.search + (S.back || ""));
  pushed = false;
  // a mission lost over its debrief was graded already: the next attempt
  if (lost) noGL("lost", S.mis ? { mission: S.mis.id, attempt: S.db ? undefined : S.attempt, aids: S.aids } : S.fly ? { fly: S.fly.id } : {});
  else { renderStart(); try { (root.querySelector(S.mis ? "[data-go]" : S.fly ? `[data-fly="${S.fly.id}"]` : "[data-enter]") || root.querySelector("h2, [data-enter]")).focus({ preventScroll: true }); } catch {} }
  // the note is above the cards and the player may be further down: shown once the browser's back button has put its old scroll back
  if (logMsg) requestAnimationFrame(() => requestAnimationFrame(() => { if (logMsg && !C) root.scrollIntoView({ block: "start" }); }));
}

// ---------------------------------------------------------------- test hook (docs/flight-contract.md «Test hook»)
const need = () => { if (!C) throw new Error("flight: the cockpit screen is not open"); return C; };
window.__flight = {
  get sys() { return C ? C.sys : null; },
  controls: CONTROLS,
  get cockpit() { return C ? C.cockpit : null; },
  get rig() { return C ? C.rig : null; },
  get displays() { return C ? C.displays : null; },
  get renderer() { return C ? C.renderer : null; },
  get ready() { return !!(C && C.ready); },
  get screen() { return C ? (C.fly ? "flight" : "cockpit") : "start"; },
  get paid() { return PAID; },
  get lastLeave() { return lastLeave; },
  P,
  enter() { enter({ push: true }); return !!C; },
  // free flight from one of the starts (a subscriber's: false otherwise), as its button on the start screen
  fly(id) { enter({ push: true, fly: id }); return !!(C && C.fly); },
  starts: STARTS.map((s) => ({ id: s.id, teleport: s.teleport, sys: s.sys, air: s.air, title: partsText(s.title) })),
  // the flight screen's parts (null on the cockpit screen): the world, the controls, the settings, the camera of the last frame
  get flight() {
    const S = C;
    if (!S || !S.fly) return null;
    return { start: S.fly.id, world: S.world, controls: S.ctl, settings: S.settings, extcam: S.extcam, exterior: S.ext, audio: S.audio, sound: S.snd, view: S.lastView,
      openSettings() { S.openSettings(); return !!S.setForm; }, closeSettings() { S.closeSettings(); return !S.setForm; }, draw: S.draw, quality: S.quality, crash: S.crash || null, rotate: !!S.rotate,
      cycleCamera() { S.cycleCam(); return S.extcam.mode; }, again() { S.again(); return !S.crash; } };
  },
  // the walk-around of the flight screen (Phase 6, M7, ق166; null elsewhere): open / close it, plant items (a mission's: the covers
  // and its defect; the page then applies their holds unless own(false)), its state, result and events (also on(fn) as they happen)
  // the radio calls of the flight screen (Phase 6, M8, ق167–ق168; null elsewhere): the card, the field's calls, the call chosen, the
  // log, the events (radio_call, radio_heard, radio_missed; also on(fn) as they happen), the tower open or closed, the messages the
  // radios carry now, the PTT control the card's key holds
  get radio() {
    const S = C;
    if (!S || !S.radio) return null;
    return {
      open: () => S.radioOpenFn(), close: () => S.radioCloseFn(), get isOpen() { return !!S.radioOpen; },
      info: () => S.radio.info(), select(id) { S.radio.select(id || null); S.radioResult = null; if (S.radioOpen) S.radioPaint(true); return S.radio.selected; },
      get selected() { return S.radio.selected; }, suggest: () => S.radio.suggest(), log: () => S.radio.log(), state: () => S.radio.state(),
      events: () => S.radioLog.splice(0), on(fn) { S.radioOn.add(fn); return () => S.radioOn.delete(fn); },
      tower(open) { if (open !== undefined) { S.towerOpen = !!open; S.radioContext(true); if (S.radioOpen) S.radioPaint(true); } return S.towerOpen; },
      messages: () => (ARR.radioMessages || []).map((m) => ({ ...m })), ptt: PTT_ID, words: () => !!S.radioTexts,
    };
  },
  get walk() {
    const S = C;
    if (!S || !S.walk) return null;
    const sync = () => { S.walkSig = ""; S.applyWalk(); S.walkUI.refresh(); S.dirty = true; };
    return {
      open: () => S.walkOpen(), close: () => S.walkClose(),
      get isOpen() { return S.walkUI.isOpen; }, get area() { return S.walkUI.area; }, get card() { return S.walkUI.card; },
      setArea(i) { S.walkUI.setArea(i); return S.walkUI.area; }, openCard(id) { return S.walkUI.openCard(id); },
      setItems(ids) { const r = S.walk.setItems(ids); S.walkPlanted = true; sync(); return r; },
      clear() { S.walk.clear(); S.walkPlanted = true; sync(); return []; },
      items: () => S.walk.items(), state: () => S.walk.state(), result: () => S.walk.result(), holds: () => S.walk.holds(),
      events: () => S.walkLog.splice(0), on(fn) { S.walkOn.add(fn); return () => S.walkOn.delete(fn); },
      own(on) { if (on !== undefined) { S.walkOwn = !!on; if (S.walkOwn) sync(); } return S.walkOwn; },
    };
  },
  // the missions (Phase 6, core 1, ق170–ق176): the ladder, a mission's start on the flight screen (a subscriber's; the ladder's lock
  // is not asked here: tests start any mission), its state, current item, events (drained; also the coach's lines), the top bar's
  // and the coach's text, «خذني إليه», a tick by hand, the walk-around's steps straight to the mission (without the 3D walk-around),
  // the debrief (its state; rate(k), again(), next(): its buttons, clicked) and the logbook of this browser
  mission: {
    list: () => MIS.map((m) => ({ id: m.id, n: m.n, title: m.title_ar, open: isOpen(m.id), unlock: m.unlock || null })),
    start(id, o = {}) {
      if (C) leave();
      enter({ push: true, mission: id, attempt: o.attempt, aids: o.aids });
      return !!(C && C.mis && C.mis.id === id);
    },
    get id() { return C && C.mis ? C.mis.id : null; },
    state() { const S = C; if (!S || !S.mis) return null; S.missionDrain(); return S.hook.mission.state(); },
    current() { const S = C; return S && S.mis && S.hook.mission.runner && !S.hook.mission.runner.over ? S.hook.mission.current() : null; },
    events() { const S = C; if (!S || !S.mis) return []; S.missionDrain(); return S.mlog.splice(0); },
    get attempt() { return C && C.mis ? C.attempt : null; },
    get aids() { return C && C.mis ? C.aids : null; },
    top() { const S = C; if (!S || !S.mis) return null; S.missionPaint(); const t = S.app.querySelector(".fl-mtop"), co = S.app.querySelector(".fl-coach"); return { text: t.textContent, take: !!t.querySelector("[data-take]"), coach: co.hidden ? null : co.textContent, coachCls: co.dataset.cls || null, panel: S.app.querySelector(".fl-mpanel").textContent }; },
    takeMe() { const S = C; if (!S || !S.mis) return null; return S.missionTake(); },
    tick(item) { const S = need(); const r = S.hook.mission.tick(item, "hand"); S.missionDrain(); S.missionPaint(); return r; },
    install(item) { const S = need(); const r = S.hook.mission.install(item); S.missionDrain(); S.missionPaint(); return r; },
    walk(area) { const S = need(); const r = S.hook.mission.walk(area); S.missionDrain(); return r; },
    fix(item) { const S = need(); const r = S.hook.mission.fix(item); S.missionDrain(); return r; },
    board() { const S = need(); const r = S.hook.mission.board(); S.missionDrain(); return r; },
    abort() { const S = need(); const r = S.hook.mission.abort(); S.missionDrain(); return r; },
    debrief() {
      const S = C;
      if (!S || !S.mis) return null;
      S.missionDrain();
      if (!S.db) return null;
      const el = S.app.querySelector(".fl-debrief");
      return { open: !el.hidden, step: S.db.step, self: S.db.self, grade: S.db.result ? S.db.result.grade : null, points: S.db.result ? S.db.result.points : null, saved: S.db.saved, next: S.db.next ? S.db.next.id : null,
        criteria: [...el.querySelectorAll("[data-crit]")].map((li) => ({ id: li.dataset.crit, st: li.dataset.st })), text: el.textContent };
    },
    rate(k) { const S = need(); const b = S.app.querySelector(`.fl-debrief [data-self="${k}"]`); if (b) b.click(); return S.db ? S.db.step : null; },
    again() { const S = need(); const b = S.app.querySelector(".fl-debrief [data-db-again]"); if (b) b.click(); return !S.db; },
    next() { const S = need(); const b = S.app.querySelector(".fl-debrief [data-db-next]"); if (b) b.click(); return location.hash; },
    logbook: () => BOOK.read(),
  },
  leave() { leave(); return lastLeave; },
  // the flight screen's frame budget (W10; null on the other screens): the last frames' stage times (p50/p95/max ms), sim +
  // displays as run and scaled to a 60 fps frame's two steps, draw calls and triangles, the pixel ratio and its governor, the
  // world's chunk builds and merges, the displays' paint times; reset = true starts the statistics again
  perf(reset = false) {
    const S = C;
    if (!S || !S.fly) return null;
    if (reset) { S.stats.reset(); try { S.displays.resetStats(); } catch {} }
    const ws = S.world.stats();
    return { on: PERF_ON, ...S.stats.summary(), dprNow: S.renderer.getPixelRatio(), cap: dprOf(S.quality), gov: S.gov.state(), quality: S.quality, cam: S.extcam.mode,
      world: { frameBuilds: ws.frameBuilds, maxFrameBuilds: ws.maxFrameBuilds, frameMerges: ws.frameMerges, mergeMs: ws.mergeMs, buildMs: ws.buildMs, updateMs: ws.updateMs, builds: ws.builds, pending: ws.pending, triangles: ws.triangles },
      paint: S.displays.stats(), hud: S.hud ? S.hud.textContent : null };
  },
  press(id) { const S = need(); S.sys.press(id); S.sys.release(id); S.pokeScreens(id); S.dirty = true; S.ui.update(S.sys); return S.sys.sw[S.sys.controls.find((c) => c.id === id)?.state_key ?? id]; },
  set(id, v) { const S = need(); const r = S.sys.set(id, v); S.pokeScreens(id); S.dirty = true; S.ui.update(S.sys); return r; },
  turn(id, n) { const S = need(); const r = S.sys.turn(id, n); S.pokeScreens(id); S.dirty = true; S.ui.update(S.sys); return r; },
  move(id, d) { const S = need(); const r = S.sys.move(id, d); S.pokeScreens(id); S.dirty = true; S.ui.update(S.sys); return r; },   // a joystick's pan
  camera(name, part) { const S = need(); const ok = S.rig.setPreset(name, Number.isInteger(part) ? { part } : {}); S.relayoutHits(); return ok; },
  views() { return need().rig.views(); },
  // the projected rects of the elements at the current camera (cockpit.screenRects): [{ id, x, y, w, h, visible, copy }] in CSS px of
  // the hit layer, the rects the hit buttons are planned from
  rects() { return need().rects(); },
  focus(ids) { const S = need(); const ok = S.rig.focus(Array.isArray(ids) ? ids : [ids]); S.relayoutHits(); return ok; },
  mode(name) { const S = need(); S.modes.set(name); return S.modes.name; },
  card(id) { const S = need(); S.ui.card(id, S.sys); return S.ui.cardId; },   // an element's card, as a tap opens it (step B6-A: the MFD's checklist panel)
  variant(v) { const S = need(); S.setVariant(v); return variant; },
  render() { return need().render(); },
  // the view snapshot handed to the displays this frame (docs/flight-contract.md «The view snapshot»), and the parked environment
  view() { return need().view(); },
  // the env handed to sys.step at the last step (the loop's: the flight model's, the air data's, the servos', the page's arrays);
  // the parked environment on the start screen
  get env() { return C ? C.loop.env : { ...PARKED_ENV }; },
  hits() {
    if (!C) return [];
    C.relayoutHits();
    return C.hits.buttons().map((b) => { const r = b.el.getBoundingClientRect(); return { kind: b.kind, ids: b.ids, group: b.group, label: b.label, z: b.z, left: r.left, top: r.top, width: r.width, height: r.height }; });
  },
  state() {
    const S = C;
    if (!S) return { screen: "start", variant, paid: PAID, lastLeave };
    const fl = S.fly ? { start: S.fly.id, paused: S.loop.paused, cam: S.extcam.mode, audio: S.audio.state(), settingsOpen: !!S.setForm, hitsHidden: !!S.stage.querySelector(".fl-hitlayer").hidden, ext: S.ext ? S.ext.stats() : null, crash: S.crash || null, rotate: !!S.rotate, quality: S.quality, time: S.time, chip: S.chip.split("|")[0], slow: !!S.slowShown, quiet: !!S.quiet, mission: S.mis ? S.mis.id : null, debrief: !!S.db,
      world: (({ drawn, meshes, pending, triangles, rebases, origin }) => ({ drawn, meshes, pending, triangles, rebases, origin }))(S.world.stats()), draw: S.draw } : null;
    return { screen: S.fly ? "flight" : "cockpit", fly: fl, variant, paid: PAID, preset: S.rig.preset, part: S.rig.part, mode: S.modes.state(), memory: S.mem(), memStart: S.memStart,
      calls: S.renderer.info.render.calls, frames: S.frames, card: S.ui.cardId, sheet: S.ui.sheetIds, highlights: S.cockpit.highlights() };
  },
};

// ---------------------------------------------------------------- window.__sim (sim/hook.js on the open cockpit screen's loop; F14)
// The same object the Node tests drive (tests/sim/hook.test.mjs), here on the page's own loop: what it changes shows at the next
// frame (the cockpit, the cards and the displays follow the systems). It throws while the start screen is open.
const simDo = (f) => (...a) => { const S = need(); const r = f(S.hook, ...a); S.dirty = true; S.relayout = true; try { S.ui.update(S.sys); } catch {} return r; };
window.__sim = {
  pause: simDo((h) => h.pause()),
  resume: simDo((h) => h.resume()),
  get paused() { return need().hook.paused; },
  step: simDo((h, n) => h.step(n)),
  state: () => need().hook.state(),
  setState: simDo((h, p) => h.setState(p)),
  teleport: simDo((h, w) => h.teleport(w)),
  trim: simDo((h, t) => h.trim(t)),
  airStart: simDo((h) => h.airStart()),
  input: simDo((h, o) => h.input(o)),
  wind: simDo((h, o) => h.wind(o)),
  seed: simDo((h, n) => h.seed(n)),
  chocks: simDo((h, on) => h.chocks(on)),
  // in flight the page drains the flight model's events every frame (its toasts, the crash screen) and keeps them here for this call
  events: () => { const S = need(); return (S.fly ? S.fdmBuf.splice(0) : []).concat(S.hook.events()); },
  serialize: () => need().hook.serialize(),
  restore: simDo((h, o) => h.restore(o)),
};

if (root) start();   // last: every const above is initialised
