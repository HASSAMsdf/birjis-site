// The Cessna 172S cockpit: one scene, three views (docs/cockpit-unify-contract.md; docs/flight-contract.md for the parts). The live
// aircraft runs through sim/loop.js at a fixed 1/120 s step (the systems, the autopilot's servos, the flight model, the air data), the
// panel is drawn with cockpit3d.js and displays.js, the world under it with world.js, and over it lie the hit buttons (hits.js), the
// cards and sheets (ui.js), the modes (modes.js), the flight controls (controls.js), the radio, the walk-around and the missions.
//   the view   S.view: «استكشاف» explore, «طيران» fly, «قائمة الفحص» check. Only in «طيران» does the aircraft move; in the others
//              loop.hold(true): the systems, the engine and the displays go on, the aircraft stands where it is, on the ground or
//              in the air, and goes on from there. Switching changes no switch, lever or knob
//   the place  setPlace({ start | mission }): one of the starts (freeflight.js) or a mission, on the same scene, renderer and canvas
//   the screen a bar over the scene (the views' switch, the flight's buttons) and a drawer («اللوحة») with everything else; a
//              control's card floats beside it while the drawer is closed; the lists (scenarios, missions, a briefing, the logbook)
//              open over the held scene
// It runs in two frames (nav.js): inside the Birjis app (EMBED: window.__ck is what the app calls, post() what it hears), and alone at
// /c172/flight/?solo=1, where a start page with the same lists comes first and the addresses (#cockpit, #fly-<start>, #play-<id>,
// #missions, #mission-<id>, #logbook) are the browser's.
//
// Gating (decision ق1): the same line as site/v2/cockpit/main.js. Explore is free; the other modes and views and free flight are for
// section 1 or an admin, and the modes' texts come only from GET /api/cockpit/1 (loadModes), never from this bundle. To change who may
// play, change gate().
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
import { createHits, nearestFirst, NEAR_CAP, spread } from "./hits.js";   // NEAR_CAP: an ad hoc cluster's sheet lists at most this many
import { createUI, sheetKind, springs, stateOf, esc, factHTML, bidi, LOCK_SVG } from "./ui.js";
import { createModes, isaTempC, isaSigma } from "./modes.js";
import { buildChecklists } from "../../../sim/checklists.js";
import { checklistPanel, missionListsHTML, CHK_CSS } from "./chk_panel.js";
import { createWorld, renderLayered } from "./world.js";
import { createNose } from "./nose3d.js";
import { cameraPose } from "./world_frame.js";
import { createExterior } from "./exterior.js";
import { extInputs } from "./world_ext.js";
import { createExtCam } from "./extcam.js";
import { createControls } from "./controls.js";
import { createGrab, grabKind } from "./drag3d.js";
import { createSettings, settingsForm } from "./settings.js";
import { createAudio, soundParams, audioConsts } from "./audio.js";
import { freeStarts, startById, applyStart, homeEnd, nightLights, hashOf, idOfHash, partsHTML, partsText, stateParts, fdmToast, crashInfo, blendKin, FPM_PER_FPS } from "./freeflight.js";
import { createStageClock, createFrameStats, createDprGovernor, createSlowWatch, hudLines, STAGES, DPR_CAP } from "./perf.js";
import { createWalkaround, pickItems, ITEMS, ITEM_IDS, POINTS as WALK_POINTS } from "../../../sim/walkaround.js";
import { createRng } from "../../../sim/rng.js";
import { createWalkUI } from "./walkaround.js";
import { createRadioCalls } from "../../../sim/radio_calls.js";
import { radioCardHTML, radioLogHTML, sayText, AR as RADIO_AR } from "./radio_view.js";
import { createMission, unlocked, resolveRef, trafficOf } from "../../../sim/mission.js";
import { createLogbook, notSavedText } from "./logbook.js";
import { createLandingWatch } from "../../../sim/landing.js";
import { endHTML, runwayOf, bestSinkOf } from "./endcard.js";
import { tabOf, tabBarHTML, fullHTML, freeHTML, freeOpts, windOf, viewRowsHTML } from "./tabs.js";
import { createPlayHud, aimX } from "./playhud.js";
import { createMapView } from "./map_view.js";
import { logbookHTML } from "./logbook_view.js";
import { ladderHTML, briefHTML, topHTML, coachHTML, progressHTML, debriefHTML, itemHTML, listName, missionName, STAGE_AR } from "./mission_view.js";
import { goalOf, LEG_MISSED_AR } from "./mission_goal.js";
import { RULE_AR } from "./mission_view.js";
import { NAV, EMBED, post } from "./nav.js";
import { createSpot } from "./spot.js";
import { floatBox, stripRoom, standOf, besideStand, heldWords, sheetRoom, footSpot, latinParts } from "./place.js";
import { createI18n } from "./i18n.js";

const P = makeParams(VALUES);
const ROWS = CONTROLS.controls, byId = new Map(ROWS.map((c) => [c.id, c])), GROUP_NAMES = CONTROLS.groups || {};
const PRESETS = Object.entries(CONTROLS.cameras || {});   // [name, Arabic label] in the data's order
// UI words for the views the rig adds itself: a derived preset with no label in the data, and the halves of a split preset
const VIEW_AR = { yoke: "المقودان", selector: "محدِّد الوقود" };
const VAR_KEY = "birjis-ck-var", VARIANTS = ["2023+", "2017-2022"];   // the flat cockpit's key and default (embed.js)
const SEED = 1;           // the systems' and the turbulence's seed on this page (window.__sim.seed(n) changes the turbulence's)
const LONG_MS = 500;      // UI: a press this long on a spring position's element holds it (START, TEST, RESET)
const LOOK_PX = 10;       // UI: a press that moves this far on empty space is a head look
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
// still air, ISA at its pressure altitude (physical constants, not aircraft numbers). With the scene open the env is the loop's.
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
const HOME = "lineup";      // where the scene opens: on the runway, the engine running, both screens on
const HOME_END = homeEnd(WORLD);   // the runway in use at home (freeflight.js)
const hdgOfEnd = ({ apt, rwy }) => { for (const r of apt.runways || []) for (const q of r.ends || []) if (q.id === rwy) return q.hdg; return 0; };
const FAIL_AGL_FT = P.v("game.mission.efato_agl_ft");   // the free flight's engine failure comes where the mission's does
const COLD = "ramp_cold";   // cold and dark: one of the free flight's starts, and the aircraft of the checklist and of whoever learns the switches
const FREE = STARTS.filter((s) => s.id !== COLD);
// ---- the one scene's views and frame (docs/cockpit-unify-contract.md §4–§5)
const VIEWS = ["explore", "fly", "check"];   // «fly» is played over the whole screen (docs/cockpit-restore-contract.md §1)
const isView = (v) => VIEWS.includes(v);
// what the page holds of a free flight's conditions (tabs.js freeOpts), in memory: the time of day is the settings' own (settings.js)
const FREE_WX = { wind: "calm", turb: "0", fail: "" };
const FREE_OPTS = freeOpts(P);
const DRAWER_KEY = "birjis-ck-drawer";   // "1" | "0": the drawer as the user left it on a wide desktop
const DRAWER_W = 1024;      // UI: px, the narrowest frame of a mouse whose drawer is remembered; under it (a phone, a tablet) it starts closed
const LINE_MS = 2200;       // UI: the short line of a simple switch moved in flight (its name and new position)
// the switches that bring the screens up, in the order of the checklists' own data: the standby battery, the master, the two avionics
// buses; each step's item says when it is done (data/checklists.json expect), its hotspot what the switch is called
const POWER_ITEMS = ["bs_stby_arm", "st_master", "as_avn1", "as_avn2"].map((id) => (CHECKLISTS.groups || []).flatMap((g) => g.lists || []).flatMap((l) => l.items || []).find((it) => it.id === id)).filter(Boolean);
const POWER_AFTER_ENGINE = new Set((CHECKLISTS.groups || []).flatMap((g) => g.lists || []).filter((l) => l.id === "after_start").flatMap((l) => l.items || []).map((it) => it.id));
const isMet = (e, sw) => (e.all ? e.all.every((x) => isMet(x, sw)) : sw[e.sw] === e.is);
const HOTS = new Map((CK.hotspots || []).map((h) => [h.id, h]));
const FLY_HITS_MS = 100;    // UI: in flight the hit buttons follow the moving yoke at most this often (ms; ق144)
// what moves in the picture with its own state: the wheels (and the keys on them) and the push-pull knobs, whose buttons move with them
const MOVERS = ["ctl.yoke", ...ROWS.filter((c) => String(c.art).startsWith("pull")).map((c) => c.state_key)];
const FLY_HEAD_UP_DEG = 8;  // UI: in flight the eye starts with the head raised this much from the PFD, to see out (ق142)
const FDM_KEEP = 512;       // the flight model's events kept for window.__sim.events() in flight (as sim/loop.js MAX_EVENTS)
const COARSE = typeof matchMedia === "function" ? matchMedia("(pointer: coarse)") : null;   // a touch screen: quality "auto" = low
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
// the pixel ratio: the screen's, at most DPR_CAP (1.5), on a touch screen too (ق246: a phone drew one pixel per point and looked
// soft); the adaptive pixel ratio drops it to 1 on a slow device and puts it back (perf.js createDprGovernor). Who chooses "low" in
// the settings gets 1, always
const dprCap = () => Math.min((typeof window !== "undefined" && window.devicePixelRatio) || 1, DPR_CAP);
const dprOf = (setting) => (setting === "low" ? 1 : dprCap());
// at rest (the flight held or paused, the head still and no control in the hand for REST_MS) the scene is drawn as sharp as the screen, up to REST_DPR: the
// panel's small words are read then, and a frame may take its time; a device that needs more than REST_SLOW_MS for each of several
// frames in a row (the screens go on changing while the engine runs) stays at the flight's own ratio
const REST_DPR = 2, REST_MS = 350, REST_SLOW_MS = 60, REST_SLOW_N = 6;
const dprRest = (setting) => (setting === "low" ? 1 : Math.min((typeof window !== "undefined" && window.devicePixelRatio) || 1, REST_DPR));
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
const INSTALL_AR = { chocks: "ضع حواجز العجلة", pitot_cover: "ضع غطاء أنبوب البيتو" };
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
function modesOnce() { if (!modesP) modesP = loadModes().then((m) => { if (!m) modesP = null; I18N.learn(m); return m; }); return modesP; }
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
let C = null;            // the open scene, or null (the start page, or the app's frame before its first show())
let WISH = null;         // a route that needs the section, waiting for the sign-in answer: the newest one only
// the 3D library's table for its standard materials: one texture for the whole page, on the graphics card until somebody frees it
const freeTable = (r, groups) => { let t = null; for (const g of groups) if (g) g.traverse((o) => { const m = o.material; if (!t && m && m.isMeshStandardMaterial) t = (r.properties.get(m).uniforms || {}).dfgLUT?.value || null; }); if (t) t.dispose(); };
let lastLeave = null;    // { start, end, same } renderer.info.memory around the last scene
let pushed = false;      // the scene's history entry is ours
const root = document.getElementById("flight");
// the page in English (i18n.js): in the app's frame the app says which (__ck.lang); alone, the app's own stored choice
const I18N = createI18n({ roots: [root && (root.closest("main") || root)], data: { CONTROLS, CK, MISSIONS, WORLD, FACTS, P } });
if (!EMBED && store.get("birjis-lang") === "en") I18N.lang("en");
// a screen of this page shows from its top under the sticky header, whose height differs (one line on the site, two lines on a narrow phone in the Claude copy)
{ const head = document.querySelector("header.top,.rv-top"), fit = () => { root.style.scrollMarginBlockStart = `${Math.ceil(head.getBoundingClientRect().height) + 10}px`; };
  if (root && head) { fit(); try { new ResizeObserver(fit).observe(head); } catch {} } }
const noticeEl = document.getElementById("flNotice");
if (noticeEl && P.notice) noticeEl.textContent = P.notice;

function start() {
  if (EMBED) {
    document.documentElement.classList.add("emb");   // the app has its own bars: nothing of the page outside #flight shows (flight.css)
    // a link to another page of the site is the app's to open (the frame never goes anywhere itself)
    document.addEventListener("click", (e) => {
      const a = e.target.closest && e.target.closest("a[href]");
      if (!a || a.hasAttribute("data-nav") || a.getAttribute("href").startsWith("#") || e.defaultPrevented) return;
      if (post("go", { to: a.getAttribute("href") })) e.preventDefault();
    });
  }
  renderStart();
  GATE = gate().then((p) => { PAID = p; }, () => { PAID = false; }).then(() => {
    GATED = true;
    if (C) C.paidNow(); else renderStart();
    const w = WISH; WISH = null;
    if (w) show(w.r, w.o);
  });
  NAV.onPop(route);
  route();
  if (EMBED && window.parent === window) show({ view: "explore" });   // opened by itself, with no app around it to call show()
  post("ready");
}
// The addresses of the page on its own: #cockpit = the scene in «استكشاف», #fly-<start> = a start, #play-<mission> = a mission, both
// played over the whole screen (ق170); #missions (the ladder), #mission-<id> (its briefing), #full, #free and #logbook are screens of
// the start page (renderStart reads the address); else the start page
const flyIdOf = (h) => { const id = idOfHash(h); return id && startById(STARTS, id) ? id : null; };
function sceneOf(h) {
  if (h === "#cockpit") return { view: "explore" };
  if (flyIdOf(h)) return { view: "fly", start: flyIdOf(h) };
  return misHash(h, "play") ? { view: "fly", mission: misHash(h, "play") } : null;
}
function route() {
  if (EMBED) return;
  const h = NAV.hash, r = sceneOf(h);
  if (!r) { if (C) leave({ fromHistory: true }); else renderStart(); return; }   // leave() draws the screen of the address
  if (C) { if (h !== C.hash) show(r, { push: false }); return; }
  if (r.mission) playWhenAllowed(r.mission, false);
  else if (r.start) flyWhenAllowed(r.start, false);
  else show(r, { push: false });
}
// a click on a link of the start page to one of its screens (#missions, #mission-<id>, #logbook, back to the start): a history
// entry of ours, then the screen (the browser's back button comes back through popstate → route)
function nav(hash) {
  NAV.push(hash);
  startMsg = logMsg = "";
  renderStart({ top: true });
}
// a mission waits for the sign-in answer like free flight; a visitor (or a mission still locked) gets its briefing screen, where the
// lock shows; the test hook may start any mission (o.force) for a subscriber
function playWhenAllowed(id, push, gesture = false, o = {}) {
  const go = () => {
    if (C) return;
    if (PAID && (o.force || isOpen(id))) { show({ view: "fly", mission: id }, { push, gesture, attempt: o.attempt, aids: o.aids }); return; }
    if (misHash(NAV.hash, "play")) NAV.replace("#mission-" + id);
    renderStart();
  };
  if (GATED) go(); else if (GATE) GATE.then(go);
}
// free flight waits for the sign-in answer; a visitor without section 1 stays on the start screen, where the card shows the lock
function flyWhenAllowed(id, push, gesture = false) {
  const go = () => {
    if (C) return;
    if (PAID) { show({ view: "fly", start: id }, { push, gesture }); return; }
    if (flyIdOf(NAV.hash)) NAV.replace("");
    renderStart();
    try { root.querySelector(".fl-free")?.scrollIntoView({ block: "nearest" }); } catch {}
  };
  if (GATED) go(); else if (GATE) GATE.then(go);
}

// ---------------------------------------------------------------- the one way in (contract §2)
// A route { view, start | mission, hl, panel, screen } names what changes; what it does not name stays. It opens the scene when there
// is none (at HOME, in «استكشاف», unless it says otherwise) and else changes the open one. What a route needs of the section waits for
// the sign-in answer with the scene already there, held; a visitor gets the lock over it, and the scene stays as it was.
//   o = { push (the browser's history, alone), gesture (from a tap: sound may start), attempt, aids, inside (a tap in the page: the app is told) }
const oneOf = (v, ok) => (typeof v === "string" && ok(v) ? v : undefined);
// screen = a tab of the cockpit (tabs.js) or "brief", the briefing of the route's mission, which then does not start; "scenarios" = the old
// name of the free flight's list
const PAGES = ["missions", "full", "free", "logbook", "brief"];
function cleanRoute(r) {
  const x = r && typeof r === "object" ? r : {};
  let mission = oneOf(x.mission, (id) => misById.has(id) && misById.get(id).graded !== false), screen = oneOf(x.screen === "scenarios" ? "free" : x.screen, (s) => PAGES.includes(s)), brief;
  if (screen === "brief") { if (mission) brief = mission; else screen = "missions"; mission = undefined; }
  return { view: oneOf(x.view, isView), mission, brief, start: mission ? undefined : oneOf(x.start, (id) => !!startById(STARTS, id)),
    hl: (Array.isArray(x.hl) ? x.hl : typeof x.hl === "string" ? x.hl.split(",") : []).map(String).filter(Boolean),
    panel: typeof x.panel === "string" ? x.panel : undefined, screen };
}
// what of a route is the section's, in the lock's words («… يحتاج كود تفعيل»); null = free. A tab is free to open: its page says what a code opens
const paidPart = (r) => (r.mission ? "المهمات" : r.view === "fly" ? "الطيران" : r.view === "check" ? "وضع قائمة الفحص" : null);
const tabOfMission = (id) => tabOf("brief", id, FULL_ID);
function show(route = {}, o = {}) {
  let r = cleanRoute(route), lock = null;
  WISH = null;
  if (paidPart(r) && !PAID) {
    if (GATED) lock = paidPart(r);
    // the first opening that asks to fly gets the aircraft ready to take off when the answer comes, not the held one's parking brake
    else WISH = { r: { ...r, start: r.start || (r.view === "fly" && !r.mission && !C ? HOME : undefined) }, o };
    r = { view: C ? undefined : "explore", hl: r.hl, panel: r.panel };
  }
  // locked: its tab says what opens it
  if (r.mission && !lock && !o.force && !isOpen(r.mission)) r = { ...r, view: C ? undefined : "explore", mission: undefined, screen: tabOfMission(r.mission) };
  if (r.brief && GATED && PAID && !isOpen(r.brief)) r = { ...r, brief: undefined, screen: tabOfMission(r.brief) };
  if (C) { C.wake(); C.apply(r, o); }
  else enter({ push: false, ...o, view: r.view, start: r.start, mission: r.mission });
  if (!C) return false;
  if (lock) C.openOver("lock", lock);
  else if (r.screen) C.openPage(r.screen, r.brief);
  if (r.hl.length || r.panel) C.spot(r.hl, r.panel);
  return true;
}

// ---------------------------------------------------------------- start screen
// The lists of flights are the same in two places: on the start page (the page alone) and in the cockpit's tabs over the held scene
// (openPage): the missions, the full flight and the pilot's logbook (decisions ق138, ق171), the cold aircraft («تشغيل من الصفر»)
// and free flight. All are for section 1 or an admin (gate(), ق1): a visitor sees the lock with the subscribe link; before the sign-in
// answer a waiting line. listHTML() writes a list, bindList() its buttons, with the caller's way to go (o.nav, o.fly, o.play).
const WAIT_HTML = '<p class="muted" role="status">نتأكد من حسابك…</p>';
const lockHTML = (what, cls = "") => `<div class="locked ${cls}"><div class="lk" aria-hidden="true">${LOCK_SVG}</div><p>${what} يحتاج كود تفعيل لقسم سيسنا 172. استكشاف القمرة مفتوح للجميع.</p><a class="btn" href="/account/?next=%2Fc172%2Fflight%2F#code">عندي كود</a></div>`;
function freeCard() {
  const body = !GATED ? WAIT_HTML
    : PAID ? `<div class="fl-starts" role="group" aria-label="من أين تبدأ الرحلة؟">${FREE.map((st) => `<button type="button" class="fl-startbtn" data-fly="${esc(st.id)}"><span class="fl-st-t">${partsHTML(st.title, esc)}</span><span class="fl-st-n">${partsHTML(st.note, esc)}</span></button>`).join("")}</div>`
    : lockHTML("الطيران الحر", "fl-flylock");
  return `<section class="card fl-free" aria-labelledby="flFreeT"><h3 id="flFreeT" data-en="Free flight">طيران حر</h3><p class="muted">الطائرة نفسها بقمرتها الحيّة حول المطار التدريبي: كل مفتاح ومقبض يعمل، والعالم يظهر من النوافذ، مع أدوات تحكم باللمس ولوحة المفاتيح وكاميرا من الخلف ومن البرج وأصوات المحرك والريح. اختر من أين تبدأ.</p>${body}</section>`;
}
// «تشغيل من الصفر»: the aircraft cold and dark on the ramp, the checklist beside it (the view «قائمة الفحص»)
function coldCard() {
  const st = startById(STARTS, COLD);
  const body = !GATED ? WAIT_HTML : PAID ? `<button type="button" class="btn" data-fly="${COLD}" data-en="Start from cold">ابدأ التشغيل</button>` : lockHTML("تشغيل من الصفر", "fl-coldlock");
  return `<section class="card fl-mcard" data-card="cold" aria-labelledby="flColdT"><h3 id="flColdT" data-en="From cold and dark">تشغيل من الصفر</h3><p class="muted">${partsHTML(st.title, esc)}: ${partsHTML(st.note, esc)} شغّلها بنفسك خطوة خطوة، ثم انطلق.</p>${body}</section>`;
}
// the missions' cards: the ladder (with how far the pilot is), the full flight (mission 9, open by its own rule), the logbook
function missionCards() {
  const book = PAID ? (() => { try { return BOOK.read(); } catch { return null; } })() : null;
  const done = book ? MIS.filter((m) => { const x = book.summary.missions[m.id]; return x && x.best; }).length : 0;
  const full = misById.get(FULL_ID), fullOpen = PAID && isOpen(FULL_ID), after = full && full.unlock ? misById.get(full.unlock.after) : null;
  const misBody = !GATED ? WAIT_HTML : PAID ? `<p class="fl-mc-k">أنجزت ${ltrN(done)} من ${ltrN(MIS.length)}</p><a class="btn" href="#missions" data-nav data-en="Open the missions">افتح المهمات</a>` : lockHTML("المهمات", "fl-mlock");
  const fullBody = !GATED ? WAIT_HTML : !PAID ? lockHTML("الرحلة الكاملة", "fl-mlock")
    : fullOpen ? `<a class="btn" href="#mission-${FULL_ID}" data-nav data-en="Briefing">الإيجاز</a>`
    : `<p class="fl-mis-lock"><span class="fl-lk" aria-hidden="true">${LOCK_SVG}</span> تُفتح بعد «${after ? missionName(P, after)[0] : ""}» بدرجة <bdi dir="ltr">${esc((full && full.unlock && full.unlock.min_grade) || "C")}</bdi> أو أعلى.</p><a class="btn ghost" href="#missions" data-nav>المهمات</a>`;
  const t = book ? book.summary.total : null;
  const logBody = !GATED ? WAIT_HTML : !PAID ? lockHTML("دفتر الطيار", "fl-mlock")
    : `<p class="fl-mc-k">${t && t.n ? `${ltrN(t.n)} رحلة · ${ltrN(t.landings)} هبوط` : "لم تطر بعد على هذا الجهاز"}</p><a class="btn" href="#logbook" data-nav data-en="Open the logbook">افتح الدفتر</a>`;
  return [
    `<section class="card fl-mcard" data-card="missions" aria-labelledby="flMisT"><h3 id="flMisT" data-en="Missions">المهمات</h3><p class="muted">سلّم من مهمات قصيرة: الفحص الخارجي، التشغيل، التاكسي، الإقلاع، دورة المطار، الريح الجانبية، الأعطال، ورحلة بين مطارين. لكل مهمة إيجاز ومدرّب وقائمة فحص تؤشّر نفسها، وتقييم بمعايير الاختبار العملي.</p>${misBody}</section>`,
    `<section class="card fl-mcard" data-card="full" aria-labelledby="flFullT"><h3 id="flFullT" data-en="Full flight">رحلة كاملة</h3><p class="muted">${esc(full ? full.title_ar : "")}: من الجولة حول الطائرة وتشغيلها إلى الإقلاع ودورة المطار والهبوط ثم إيقافها وتأمينها، بكل القوائم.</p>${fullBody}</section>`,
    coldCard(),
    `<section class="card fl-mcard" data-card="logbook" aria-labelledby="flLogT"><h3 id="flLogT" data-en="Pilot logbook">دفتر الطيار</h3><p class="muted">كل رحلة بساعات المحرك والطيران ومرات الهبوط، وأفضل درجة لكل مهمة، محفوظة في هذا المتصفح.</p>${logBody}</section>`,
    freeCard(),   // last, over the whole row (flight.css): its starts make it much taller than the others
  ];
}
const ltrN = (n) => `<bdi dir="ltr">${nf.format(Number(n) || 0)}</bdi>`;
let startMsg = "";   // the message above the screen's body, whichever it is (no WebGL, or its context lost: ق206), kept when the sign-in answer redraws it
// what the app told of the screen around its frame: its safe area (null: the page reads its own), and whether the browser is in full screen
let EDGE_TOLD = null, FULL = false;
const UPRIGHT = typeof matchMedia === "function" ? matchMedia("(orientation:portrait) and (pointer:coarse)") : null;   // a phone or a tablet held upright
let retryTo = { r: {}, o: {} };   // what the message's «أعد المحاولة» opens (ق206): a route and its options (show())
let logMsg = "";     // above it: a free flight the logbook could not save (ق205); gone with the next screen or flight
let lastSub = "start";   // the start page's screen drawn last ("brief:<id>" for a briefing): a new one scrolls into view
// which list an address names: "start", "missions", "brief" (#mission-<id>) or "logbook"
const subOf = (h) => (["#missions", "#full", "#free", "#logbook"].includes(h) ? h.slice(1) : misHash(h, "mission") ? "brief" : "start");
const SETS = () => (C ? C.settings : createSettings());   // the open scene's own: it hears the change, and one file has one writer
// the lock or the waiting line in the place of what a code opens; "" = open
const gateOf = (what, cls = "fl-mlock") => (!GATED ? WAIT_HTML : PAID ? "" : lockHTML(what, cls));
// a list's HTML: sub as subOf(); id = the briefing's mission; first = what stands before the cards of "start" (the page's own card);
// up = the name of the way back from a list to the cards (null: the cockpit's tabs, which need none); again() draws it anew (the
// briefing's texts arrived)
function listHTML(sub, { id = null, first = "", up = "البداية", again = null } = {}) {
  const back = (href, name) => (name == null ? "" : `<div class="toolbar fl-sub-nav"><a class="btn ghost" href="${href}" data-nav><span class="dir-icon" aria-hidden="true">←</span> ${name}</a></div>`);
  const shut = (title, what) => { const g = gateOf(what); return g && `${back("#", up)}<section class="fl-shut"><h2>${title}</h2>${g}</section>`; };
  if (sub === "full") {
    const def = misById.get(FULL_ID), after = def.unlock ? misById.get(def.unlock.after) : null;
    let x = null; try { x = PAID ? BOOK.read().summary.missions[FULL_ID] : null; } catch {}
    const lock = gateOf("الرحلة الكاملة") || (isOpen(FULL_ID) ? "" : `<p class="fl-mis-lock"><span class="fl-lk" aria-hidden="true">${LOCK_SVG}</span> تُفتح بعد «${after ? missionName(P, after)[0] : ""}» بدرجة <bdi dir="ltr">${esc(def.unlock.min_grade || "C")}</bdi> أو أعلى.</p><a class="btn ghost" href="#missions" data-nav>المهمات</a>`);
    return `${back("#", up)}${fullHTML({ def, best: x && x.best, tries: (x && x.n) || 0, lock, names: STAGE_AR })}`;
  }
  if (sub === "free") return `${back("#", up)}${freeHTML({ starts: STARTS, opts: FREE_OPTS, wx: { ...FREE_WX, time: SETS().get().time }, lock: gateOf("الطيران الحر", "fl-flylock"), old: EMBED })}`;
  if (sub === "missions" && !PAID) return shut("المهمات", "المهمات");
  if (sub === "logbook" && !PAID) return shut("دفتر الطيار", "دفتر الطيار");
  if (sub === "brief" && !PAID) return shut("الإيجاز", "المهمات");
  if (sub === "missions") {
    let sum = null; try { sum = BOOK.read().summary; } catch {}
    return `${back("#", up)}${ladderHTML({ missions: MISSIONS, P, summary: sum, isOpen })}`;
  }
  if (sub === "logbook") {
    let book = null; try { book = BOOK.read(); } catch {}
    const titles = Object.fromEntries(MISSIONS.missions.map((m) => [m.id, missionName(P, m)[2]]));
    return `${back("#", up)}${logbookHTML(book, { titles, order: MISSIONS.missions.map((m) => m.id) })}`;
  }
  if (sub === "brief") {
    const def = misById.get(id), sets = SETS().get(), attempt = attemptOf(id);
    let setup = null;
    try { setup = createMission({ P, missions: MISSIONS, structure: CHECKLISTS, world: WORLD, controls: ROWS, variant, id, seed: SEED, attempt, aids: sets.aids }).setup(); } catch {}
    if (!GAME.texts && again) gameTexts().then(() => { if (GAME.texts) again(); });
    return `${id === FULL_ID ? back("#full", "رحلة كاملة") : back("#missions", "كل المهمات")}${briefHTML({ def, P, texts: GAME.texts, mfd: GAME.mfd, setup, qnh_inhg: FIELD_QNH, time: sets.time, aids: sets.aids, ctx: ctxOf(def), attempt })}`;
  }
  return `<div class="grid fl-cards">${first}
${missionCards().join("\n")}
</div>`;
}
// a list's links and buttons: nav(hash) another list, fly(id) a start, play(id, { aids }) the briefing's mission
function bindList(el, { id = null, nav: goTo, fly, play }) {
  for (const b of el.querySelectorAll("[data-fly]")) b.addEventListener("click", () => fly(b.dataset.fly));
  for (const b of el.querySelectorAll("[data-play]")) b.addEventListener("click", () => play(b.dataset.play, {}));
  for (const s of el.querySelectorAll("select[data-fopt]")) s.addEventListener("change", () => { if (s.dataset.fopt === "time") SETS().set({ time: s.value }); else FREE_WX[s.dataset.fopt] = s.value; });
  for (const a of el.querySelectorAll("a[data-nav], a.fl-mis[href]")) a.addEventListener("click", (e) => { e.preventDefault(); goTo(a.getAttribute("href")); });
  const go = el.querySelector("[data-go]");
  if (!go) return;
  for (const r of el.querySelectorAll('input[name="aids"]')) r.addEventListener("change", () => { if (r.checked) SETS().set({ aids: r.value }); });
  go.addEventListener("click", () => { const r = el.querySelector('input[name="aids"]:checked'); play(id, { aids: r ? r.value : undefined }); });
}
// what had the focus in a list drawn again, as a selector of the same thing in the new one
const focusKey = (el) => { const a = document.activeElement; return !el.contains(a) ? null : a.hasAttribute("data-enter") ? "[data-enter]" : a.dataset.fly ? `[data-fly="${a.dataset.fly}"]` : a.dataset.mission ? `[data-mission="${a.dataset.mission}"]` : a.dataset.play ? `[data-play="${a.dataset.play}"]` : a.dataset.fopt ? `[data-fopt="${a.dataset.fopt}"]` : a.hasAttribute("data-go") ? "[data-go]" : a.hasAttribute("data-retry") ? "[data-retry]" : null; };
const ENTER_CARD = () => `<a class="card fl-go" href="#cockpit" data-enter><h3 data-en="Cockpit">القمرة</h3><p class="muted">قمرة ثلاثية الأبعاد بنسختي اللوحة <bdi dir="ltr">2017-2022</bdi> و<bdi dir="ltr">2023+</bdi>: المفاتيح والأذرع والمقابض والراديو والطيار الآلي بأنماطه الأساسية تعمل، والشاشات تتبع الأنظمة. مفاتيح الشاشتين ونوافذهما تعمل، وصفحات الشاشة متعددة الوظائف تعمل: الخريطة وخطة الطيران والإجراءات والأقرب ومعلومات النقاط والصفحات المساعدة وصفحات المحرك.</p><span class="chip ok">${PAID ? "كل الأوضاع مفتوحة لك" : "الاستكشاف مفتوح للجميع، وبقية الأوضاع بكود"}</span></a>`;
function renderStart(o = {}) {
  if (!root || C) return;   // under the open scene the page is out of sight: leave() draws it
  // in the app's frame there is no start page: what shows before the scene is there, or in its place when it cannot be drawn
  if (EMBED) {
    root.innerHTML = `<div class="fl-start" dir="rtl" lang="ar">${startMsg || '<p class="muted fl-wait" role="status">نجهّز القمرة…</p>'}</div>`;
    bindRetry();
    return;
  }
  let sub = subOf(NAV.hash);
  // a visitor (or anyone before the sign-in answer, who sees the waiting lines) is on the start screen, where the cards show the lock;
  // after the answer a visitor's address goes back to the start page's own
  if (sub !== "start" && !(GATED && PAID)) { if (GATED) NAV.replace(""); sub = "start"; }
  // a locked mission's briefing: the ladder, which says what opens it
  if (sub === "brief" && !isOpen(misHash(NAV.hash, "mission"))) { NAV.replace("#missions"); sub = "missions"; }
  const had = focusKey(root), id = misHash(NAV.hash, "mission");
  const body = listHTML(sub, { id, first: ENTER_CARD(), again: () => { if (!C && subOf(NAV.hash) === "brief" && misHash(NAV.hash, "mission") === id) renderStart(); } });
  root.innerHTML = `<div class="fl-start" dir="rtl" lang="ar" data-sub="${sub}">
${logMsg && `<p class="fl-log-warn" role="alert">${logMsg}</p>`}${startMsg}${body}
<div class="toolbar"><a class="btn ghost" href="/c172/">سيسنا 172</a></div>
</div>`;
  root.querySelector("[data-enter]")?.addEventListener("click", (e) => { e.preventDefault(); show({ view: "explore" }, { push: true, gesture: true }); });
  bindList(root, { id, nav, fly: (st) => flyWhenAllowed(st, true, true), play: (m, x) => playWhenAllowed(m, true, true, x) });
  bindRetry();
  // the same screen drawn again (the sign-in answer, the briefing's texts) keeps the focus where it was; a new screen (another
  // briefing too, «التالي» of the debrief) shows from its top, even when the focus was on a button of the screen before it
  const key = sub === "brief" ? "brief:" + id : sub, fresh = o.top || key !== lastSub;
  if (had && !fresh) root.querySelector(had)?.focus();
  else if (fresh) {   // a new screen of the page: its heading takes the focus (a screen reader starts there) and shows
    try { const hd = root.querySelector(sub === "start" ? "[data-enter]" : "h2"); if (hd && sub !== "start") hd.tabIndex = -1; hd?.focus({ preventScroll: true }); root.scrollIntoView({ block: "start" }); } catch {}
  }
  lastSub = key;
}
// «أعد المحاولة» of a scene that could not be drawn, or was lost: the same place and view again (ق206)
function bindRetry() { root.querySelector("[data-flat]")?.addEventListener("click", () => post("flat")); root.querySelector("[data-retry]")?.addEventListener("click", () => show(retryTo.r, { ...retryTo.o, push: !EMBED, gesture: true })); }
// This device cannot show the cockpit, or its drawing was lost: said simply, with a second try and the way to the lessons
function noGL(why, to = {}) {
  const r = { view: to.view || "explore", start: to.start || undefined, mission: to.mission || undefined };
  const text = why === "lost" ? "توقّف الرسم ثلاثي الأبعاد على هذا الجهاز (فُقد سياق <bdi>WebGL</bdi>)." + (r.mission ? (to.attempt ? " المحاولة التي انقطعت لم تُقيَّم." : "") + " «أعد المحاولة» يبدأ المهمة نفسها من أولها." : r.start && r.view === "fly" ? " «أعد المحاولة» يبدأ الرحلة نفسها من أولها." : "")
    : why === "init" ? "تعذّر تشغيل القمرة ثلاثية الأبعاد على هذا الجهاز."
    : "هذا الجهاز لا يستطيع عرض القمرة ثلاثية الأبعاد الآن: تحتاج <bdi>WebGL2</bdi>، وهذا المتصفح لا يوفّره.";
  startMsg = `<div class="err fl-nogl" role="alert" data-why="${esc(why)}"><p>${text} الدروس تعمل بدونها.</p><div class="toolbar"><button type="button" class="btn" data-retry>أعد المحاولة</button>${EMBED ? `<button type="button" class="btn ghost" data-flat>القمرة المرسومة</button>` : ""}<a class="btn ghost" href="/c172/lessons/" data-lessons>افتح الدروس</a></div></div>`;
  retryTo = { r, o: { attempt: to.attempt, aids: to.aids } };
  renderStart();
  try { root.querySelector("[data-retry]").focus({ preventScroll: true }); root.scrollIntoView({ block: "start" }); } catch {}
  post("lost", { why });
}
function webgl2() {
  try { const c = document.createElement("canvas"); const gl = c.getContext("webgl2"); if (gl) gl.getExtension("WEBGL_lose_context")?.loseContext(); return !!gl; } catch { return false; }
}

// ---------------------------------------------------------------- cockpit screen
let BUILD = null;   // what enter() made so far ({ app, inerted, renderer }), so a failure half-way can be undone
function enter(o = {}) {
  if (C) return;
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
  ctl: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="8" cy="14" r="5.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="8" cy="14" r="2"/><path d="M18.5 4v16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><rect x="15.5" y="8" width="6" height="4" rx="1.2"/></svg>',
  drawer: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3.5" y="5" width="17" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M14.5 5v14" stroke="currentColor" stroke-width="2"/><path d="M16.8 9h1.4M16.8 12h1.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  walk: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="13" cy="4.5" r="2"/><path d="M11 8.5l-3 3v4h2v-3l1.5-1.5 1 4-2.5 6h2.3l2.2-5 1.5 2v3h2v-3.8l-2.2-3.2.7-3 1.3 1.6 2.7.6v-2l-1.9-.4-2.4-3a1.8 1.8 0 0 0-1.6-.7z"/></svg>',
  radio: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3a8 8 0 0 0-8 8v6a2 2 0 0 0 2 2h2.5v-7H6v-1a6 6 0 0 1 12 0v1h-2.5v7H18a2 2 0 0 0 2-2v-6a8 8 0 0 0-8-8z"/></svg>',
  set: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="9" cy="7" r="2.5"/><circle cx="15" cy="12" r="2.5"/><circle cx="8" cy="17" r="2.5"/></svg>',
};
ICON.dial = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 12l4-4M12 5.5v1.5M5.5 12H7M17 12h1.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
ICON.box = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
const EDU_AR = "للاستخدام التعليمي فقط، وليس للتشغيل أو الصيانة.";
// the two versions of the panel by their years and their standby instruments
const VARIANT_AR = { "2017-2022": "2017–2022 (احتياطي ميكانيكي)", "2023+": "2023+ (GI 275، بلا فاكيوم)" };
const CAM_AR = { cockpit: "من المقعد", chase: "من الخلف", tower: "من البرج" };   // the camera button's modes (extcam.js MODES)
// the walk-around's covers still on after it closes (review B-3): the toast and the walk button's name (the tie-downs keep their
// point's name, sim/walkaround.js POINTS)
const WALK_BTN_AR = "جولة الفحص الخارجي", WALK_LEFT_TXT = "ما زال على الطائرة: ";
const WALK_LEFT_AR = { pitot_cover: "غطاء أنبوب البيتو", chocks: "حواجز العجلة" };
const nf = new Intl.NumberFormat("en-US");
// the «slower than real time» badge of the flight bar (ق161): Arabic on the page; its English twin in title and data-en (the flight
// page has no English mode yet: this is the line an English page shows)
const SLOW_TXT = { ar: "الطيران أبطأ من الحقيقي", en: "Flying slower than real time" };
function openCockpit({ view = "explore", start = HOME, mission = null, push = true, gesture = false, attempt = null, aids = null, from = null } = {}) {
  const app = document.createElement("div");
  app.className = "fl-app";
  app.setAttribute("dir", "rtl"); app.setAttribute("lang", "ar");
  app.setAttribute("role", "region");
  // a tool of the drawer: its icon with its name
  const tool = (attr, name, icon, more = "", after = "") => `<button type="button" class="btn ghost fl-tool" ${attr}${more}>${icon}<span><span data-name>${name}</span>${after}</span></button>`;
  // the one bar over the scene: the way out and the five tabs (tabs.js). A flight has the whole screen, its buttons are playhud.js
  const bar = `<div class="fl-bar"><button type="button" class="btn ghost fl-back" data-leave aria-label="رجوع"><span class="dir-icon" aria-hidden="true">←</span> <span class="fl-back-t">رجوع</span></button>${tabBarHTML()}</div>`;
  app.innerHTML = `${bar}
<div class="fl-stage" dir="ltr" data-cam="cockpit"><div class="fl-hitlayer"></div><div class="fl-uiroot"></div><div class="fl-mstack" dir="rtl" lang="ar"><div class="fl-chip" role="status" aria-live="polite"></div><p class="fl-slow" data-slow role="status" title="${SLOW_TXT.en}" data-en="${SLOW_TXT.en}" hidden>${SLOW_TXT.ar}</p><p class="fl-coach" role="status" aria-live="polite" hidden></p><div class="fl-shint" role="status" aria-live="polite" hidden></div><button type="button" class="fl-seat" data-seat hidden>ارجع إلى المقعد</button></div>
<div class="fl-sbtns" dir="rtl" lang="ar"><button type="button" class="fl-sbtn" data-panel aria-expanded="false" aria-controls="flDrawer">${ICON.drawer}<span>اللوحة</span></button><button type="button" class="fl-sbtn fl-gofly" data-view="fly">${ICON.play}<span data-gofly>ابدأ الطيران</span></button></div><p class="fl-eduline" dir="rtl" lang="ar" aria-hidden="true">${EDU_AR}</p></div>
<aside class="fl-panel" id="flDrawer" aria-label="اللوحة" hidden><div class="fl-dbody">
<div class="fl-dtop"><button type="button" class="btn ghost" data-panel-x>أغلق اللوحة</button></div>
<section class="fl-mpanel" aria-label="المهمة" hidden></section>
<section class="fl-dsec" data-sec="modes" aria-labelledby="flModesT"><h3 class="fl-dh" id="flModesT">الوضع</h3><div class="fl-modesroot"></div><p class="fl-codeline" hidden>الاستكشاف مفتوح للجميع. كود التفعيل يفتح الاختبار والقوائم والمحاكاة والأعطال والمهمات والطيران.</p></section>
<section class="fl-dsec" data-sec="views"><h3 class="fl-dh" id="flViewsT">المنظر</h3><div class="fl-presets" role="group" aria-labelledby="flViewsT"></div><div class="fl-prow fl-near" dir="ltr" role="group" aria-label="تقريب المنظر"><button type="button" class="fl-pre" data-near="1" aria-label="قرّب">+</button><button type="button" class="fl-pre" data-near="-1" aria-label="بعّد">−</button></div></section>
<section class="fl-dsec fl-place" data-sec="place"><p><span class="fl-k">مكان الطائرة</span> <strong data-place></strong></p><div class="fl-goro"><button type="button" class="btn" data-view="fly" data-gofly>ابدأ الطيران</button><button type="button" class="btn ghost" data-cold>طائرة باردة ومطفأة</button></div></section>
<h3 class="fl-dh" id="flToolsT">أدوات</h3><div class="fl-tools" role="group" aria-labelledby="flToolsT">${tool("data-radio", "الراديو", ICON.radio, ' aria-pressed="false"')}${tool("data-walk", WALK_BTN_AR, ICON.walk, ' aria-pressed="false"', '<small data-why hidden>على الأرض والمحرك متوقف</small>')}${tool("data-snd", "كتم الصوت", ICON.snd, ' aria-pressed="false"')}${tool("data-set", "الإعدادات", ICON.set, ' aria-haspopup="dialog" aria-expanded="false"')}${EMBED ? tool("data-classic", "العدادات الدائرية", ICON.dial) + tool("data-model", "الشاشات على المجسّم", ICON.box) : ""}</div>
<label class="fl-var"><span>نسخة اللوحة</span> <select data-var>${VARIANTS.map((v) => `<option value="${v}"${v === variant ? " selected" : ""}>${VARIANT_AR[v] || v}</option>`).join("")}</select></label>
<details class="fl-allctl"><summary>كل العناصر بالاسم</summary><div data-allctl></div></details>
<p class="fl-small">${esc(P.notice)}</p></div><p class="fl-edu"><strong data-edu>${EDU_AR}</strong></p></aside><div class="fl-dock"></div>
<div class="fl-debrief" role="dialog" aria-modal="true" aria-labelledby="flDbT" hidden><div class="fl-db-box"></div></div>
<div class="fl-over" id="flPage" hidden><div class="fl-over-box"><div class="fl-over-head"><span data-over-up></span><h2 data-over-t tabindex="-1"></h2><button type="button" class="btn ghost" data-over-x>رجوع للقمرة</button></div><div class="fl-start fl-over-body" data-over-body></div><p class="fl-edu">${EDU_AR}</p></div></div><i class="fl-safe" aria-hidden="true"></i>`;
  document.body.append(app); I18N.attach(app);
  document.documentElement.classList.add("fl-lock");
  startMsg = "";
  root.innerHTML = "";   // the page's own lists: the same ones open over the scene, and two of an id would not do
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
  // the flight's settings (settings.js, local only) and the world's quality: "auto" = low on a touch screen (ق143); the pixel
  // ratio goes by the setting itself (dprOf)
  const store2 = createSettings(), quality = qualityOf(store2.get().quality);
  renderer.setPixelRatio(dprOf(store2.get().quality));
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
  const camera = new THREE.PerspectiveCamera(55, w / h, 0.01, 100);

  // the systems with the avionics wired in (step B2, decision ق33): the display units, the radios and the AFCS of sim/avionics.js
  const mkSys = (v, start = "cold", env) => createSystems(P, { controls: CONTROLS, variant: v, seed: SEED, start, env, avionics: AVIONICS, world: WORLD });
  let sys = mkSys(variant);
  // the live aircraft (F14, decision ق116): the loop steps the systems, the servos, the flight model and the air data; where it stands
  // or flies is the place's (setPlace below), and outside «طيران» the loop holds it there (loop.hold)
  if (!GROUND) GROUND = createGround(WORLD, createNav(WORLD));
  const fdm = createFdm(P, { ground: GROUND, world: WORLD, seed: SEED, wx: WX, state: { x_m: PARK.pos[0], z_m: PARK.pos[1], hdg_deg: PARK.hdg, onGround: true } });
  const loop = createLoop({ P, sys, fdm, airdata: createAirdata(P), autopilot: createAutopilot(P), arrays: ARR });
  const displays = createDisplays({ P, variant, airport: APT, world: WORLD });
  const cockpit = createCockpit({ P, controls: CONTROLS, variant, quality, reducedMotion: !!(RM && RM.matches) });
  cockpit.setRenderer(renderer);
  scene.add(cockpit.group);
  const nose = createNose({ P, quality, reducedMotion: !!(RM && RM.matches) });   // the cowling, the propeller, the wing and the wheels seen from the seat
  scene.add(nose.group);
  cockpit.setScreens(displays);
  const rig = createCameraRig(camera, cockpit.layout, { viewport: { w, h }, preset: "eye", cockpit });

  const S = { app, stage, renderer, scene, camera, cockpit, nose, displays, rig, loop, raf: 0, last: 0, t: 0, frames: 0, dirty: true, relayout: true,
    yokeSig: "", inerted, selected: null, lit: [], hover: null, longT: 0, holding: null, swallow: null, drag: null, sheetSel: false, memStart, mem, off: [],
    view: "", fly: null, mis: null, hash: "#cockpit", back: "", hidden: false, drawer: false, over: null, crash: null, db: null, playerPause: false,
    playFrom: null, flown: false, turn: false, turnPaused: false, edge: { t: 0, r: 0, b: 0, l: 0 }, full: false, bare: false, tabTold: "", landed: null, wx: null, failArm: false, fdm, settings: store2, quality, time: store2.get().time, fdmBuf: [], hitsAt: 0, chip: "", ctlSet: false, draw: null };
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
    S.quiet = false;   // ق162: the pilot acts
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
  // one half of the electric trim switch moves nothing by itself: a cluster's list with one of them (the ignition switch stands right behind
  // the wheel's keys, Figure 7-2 item 39) brings the other too, and with both the sheet has the combined control (ق52)
  const met = ROWS.filter((c) => c.state_key === "ap.met_l" || c.state_key === "ap.met_r").map((c) => c.id);
  const withMet = (ids) => (ids.length > 1 && ids.some((id) => met.includes(id)) ? [...new Set(ids.flatMap((id) => (met.includes(id) ? met : [id])))] : ids);
  function openSheet(ids, opener, extra = {}) {
    if (S.setForm) closeSettings();
    S.ctl.closeSheet();   // one thing at a time: the mixture's sheet kept its small box, and the control's was squeezed into it (review SC-1)
    if (S.radioOpen && small()) radioClose(false);
    // the sheet takes the place of its element's card, so that one close closes both; «ما هذا؟» in its head brings the card (review eyes5)
    const one = ids.length === 1 ? ids[0] : null;
    S.selected = null; S.ui.closeCard();
    ids = withMounted(ids);
    S.lit = [];
    try { cockpit.setHighlight(ids, "select"); } catch {}
    S.sheetSel = true;
    S.ui.sheet(ids, {
      ...extra,
      about: one ? () => showCard(one) : null,
      sys,
      // in flight the yoke and the pedals of a sheet go through the flight controls (ق191): over the trimmed rest, with the auto-rudder off
      set: (id, v) => { if (S.ctl && S.ctl.hand(id, v)) after(); else input("set", id, v); },
      press: (id) => input("press", id), release: (id) => input("release", id), turn: (id, n) => input("turn", id, n),
      move: (id, d) => input("move", id, d),
      returnFocus: opener || (one && hitLayer.querySelector(`button[data-ids="${one}"]`)) || null,
      onClose: () => { S.sheetSel = false; litNow(); placeDock(); S.dirty = true; },
    });
    placeDock();
  }
  function showCard(id) { S.ctl.closeSheet(); S.selected = id; S.ui.card(id, sys)?.querySelector("[data-close]")?.focus({ preventScroll: true }); litNow(); placeDock(); S.dirty = true; }
  // what is lit while no sheet is open: the element under the mouse, else the one whose card shows, else what «أرني» showed
  function litNow() { try { cockpit.setHighlight(S.hover ? [S.hover] : S.selected ? [S.selected] : S.lit, "select"); } catch {} }
  // the short line of a simple switch moved in flight with the drawer closed (contract §5): its name and its new position, no card over
  // the runway; a key says its name and what it switched (a displays' softkey: the word on the screen over it)
  const lineOnly = (id) => { const c = byId.get(id), k = c && sheetKind(c); return S.view === "fly" && !S.drawer && !quizOn() && (k === "press" || (k === "positions" && nonSpring(c).length >= 2)); };
  function sayLine(id) {
    const c = byId.get(id), st = stateOf(c, sys).filter((p) => p.latin || sheetKind(c) === "positions");
    S.ui.toast([...latinParts(c.name_ar), ...st.flatMap((p, i) => [i ? " · " : ": ", p.ar, ...(p.latin ? [" ", { ltr: p.latin }] : [])])], LINE_MS);
  }
  function onActivate(id, ev) {
    const c = byId.get(id);
    if (!c) return;
    S.lit = []; try { S.spotter?.clear(); } catch {}
    S.selected = lineOnly(id) ? null : id;
    if (S.swallow === id) {   // the click that ends a long press or a held key: it already acted, so only the card shows
      S.swallow = null;
      try { S.modes.onTap(id); } catch {}
      placeDock();
      S.dirty = true;
      return;
    }
    let used = false;
    try { used = S.modes.onTap(id); } catch {}
    S.ui.feedback();
    S.dirty = true;
    if (used) return;
    const kind = sheetKind(c), line = lineOnly(id);
    // an element whose only resting position is one (a MET half: NOSE DN / NOSE UP spring back to OFF) has no tap step: its group's
    // sheet opens, where the halves are held together (decision ق52)
    if (kind === "positions" && nonSpring(c).length < 2) { const g = groupIds(c).length ? groupIds(c) : [id]; openSheet(g, ev && ev.currentTarget, { zoom: zoomsOf(g) }); }
    else if (kind === "positions") stepPosition(c);
    else if (kind === "press") { input("press", id); input("release", id); }
    else if (kind !== "display") openSheet([id], ev && ev.currentTarget, c.art === "yoke" ? { zoom: zoomsOf([id]) } : {});   // the wheel's sheet holds its keys: their zooms
    if (line) sayLine(id);
    placeDock();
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
      const name = z.wheel == null ? "" : z.frame.length === 1 && !gs[0] ? byId.get(z.frame[0]).name_ar : gs.length === 1 && GROUP_NAMES[gs[0]] ? GROUP_NAMES[gs[0]] : "مفاتيح المقود";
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
      const shown = withMet(nearestFirst(ids, rects, at, NEAR_CAP).shown), more = ids.filter((id) => !shown.includes(id)).length;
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
  // one hand holds a key (the microphone, CWS), the other moves the wheel, a lever or the head: only the finger that pressed the key lets it go
  const ownHold = (e) => !S.holding || !e || S.holdBy === e.pointerId;
  function onDown(id, e) {
    const c = byId.get(id);
    if (!ownHold(e) && c && grabKind(c)) return;
    endHold();
    S.swallow = null; S.holdBy = e ? e.pointerId : null;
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
    if (!ownHold(e)) return;
    if (e && e.type === "pointerup" && !(e.target.closest && e.target.closest(".fl-hit"))) S.swallow = null;   // lifted off the key: no click follows
    clearTimeout(S.longT); S.longT = 0;
    if (S.holding) { const h = S.holding; S.holding = null; input("release", h); }
  }
  function onHover(id) {
    S.hover = id;
    if (S.sheetSel) return;
    litNow();
    S.dirty = true;
  }
  // the hand on a control of the scene (drag3d.js): its values go where the touch controls' go (S.ctl), a knob's clicks where a sheet's go
  const lcl = (e) => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const set3 = (id, v) => { S.quiet = false; try { sys.set(id, v); } catch {} S.ctlSet = true; S.dirty = true; };
  S.grab = createGrab({ byId, local: lcl, tau: P.v("input.spring_tau_s"),
    can: () => C === S && !quizOn() && !S.over && !S.crash && (!S.lastView || S.lastView.drawCockpit),
    pick: (x, y) => cockpit.pick((x / w) * 2 - 1, 1 - (y / h) * 2, camera),
    grip: (id, x, y) => cockpit.grip(id, camera, w, h, x, y),
    carrier: (id) => (cockpit.layout.mountOf(byId.get(id)) ? "yoke" : null),
    get: (id) => sys.sw[byId.get(id).state_key], set: (id, v) => { set3(id, v); if (Array.isArray(byId.get(id).positions)) S.ui.feedback(); },
    hand: (id, v) => { S.quiet = false; if (!S.ctl || !S.ctl.hand(id, v)) set3(id, v); },
    turn: (id, n) => { for (let i = Math.abs(n); i > 0; i--) input("turn", id, Math.sign(n)); S.ui.feedback(); },
    onStart: (id, e) => { if (!ownHold(e)) return; clearTimeout(S.longT); S.longT = 0; S.swallow = null; if (byId.get(id).art !== "yoke") endHold(); },   // a switch held on the grip (CWS, the microphone) stays held while the wheel moves
    capture: (e) => { try { stage.setPointerCapture(e.pointerId); } catch {} },
    cursor: (n) => { if (n) stage.dataset.grab = n; else delete stage.dataset.grab; } });
  const onGrab = (ids, e) => S.grab.down(ids, e);

  // the card over the mode panel, never over the scene (decision ق57): the next element is one tap away whatever card is open
  const dockEl = app.querySelector(".fl-dock"), panelEl = app.querySelector(".fl-panel"), modesEl = app.querySelector(".fl-modesroot");
  if (!document.getElementById("fl-chk-css")) { const st = document.createElement("style"); st.id = "fl-chk-css"; st.textContent = CHK_CSS; document.head.append(st); }
  // the sheets dock too (ق140): the stage's edges hold the flight controls, and a sheet over them would hide them
  S.ui = createUI({ root: app.querySelector(".fl-uiroot"), cardRoot: dockEl, sheetRoot: dockEl, toastRoot: app.querySelector(".fl-mstack"), controls: CONTROLS, hotspots: CK, facts: FACTS, values: P, avionics: AVIONICS, sys,
    extra: (c, sy) => checklistPanel(c, sy, { paid: PAID, texts: CHK.texts, loading: CHK.loading, facts: FACTS, values: P }),
    onControl: (id) => openSheet([id], null),
    onCardClose: () => { S.selected = null; if (!S.sheetSel) litNow(); placeDock(); S.dirty = true; } });
  // the modes open a tapped element's card, except where only the short line shows
  const modesUI = Object.create(S.ui, { card: { value: (id, sy) => { if (lineOnly(id)) return null; S.ctl.closeSheet(); return S.ui.card(id, sy); } } });
  // and what a mode brings near (a checklist's step) is seen from the seat, wherever the camera was
  const seatRig = { setPreset: (...a) => { toSeat(); return rig.setPreset(...a); }, focus: (...a) => { toSeat(); return rig.focus(...a); }, get viewport() { return rig.viewport; } };
  S.modes = createModes({ root: modesEl, controls: CONTROLS, hotspots: CK, cockpit, rig: seatRig, sys, ui: modesUI, paid: PAID, loadModes: modesOnce, facts: FACTS, store, variant, P,
    onPick: pickMode,
    onStep: () => { if (S.lit.length) { S.lit = []; litNow(); } },   // a new step lights its own elements only (review SCR-3)
    onCold: () => S.apply({ view: "check", start: COLD }, { gesture: true, inside: true }) });
  // the five modes of the drawer. «قائمة الفحص» is a view of its own (the aircraft held, its lists in the drawer) unless a flight goes on;
  // true = the mode came with the view
  function pickMode(m) {
    if (S.view === "fly") return false;
    if (m === "check" && PAID) { if (S.view !== "check") { setView("check"); post("view", { view: "check" }); return true; } }
    else if (S.view === "check") { setView("explore"); post("view", { view: "explore" }); }
    return false;
  }
  // a mode chosen in a low drawer (a phone on its side) comes in sight: half the drawer at least, or all of it when it is shorter
  modesEl.addEventListener("click", (e) => {
    if (!e.target.closest("[data-m]")) return;
    const box = panelEl.querySelector(".fl-dbody"), b = modesEl.querySelector(".fl-modebox").getBoundingClientRect(), p = box.getBoundingClientRect(), over = b.top + Math.min(b.height, p.height / 2) - p.bottom;
    if (over > 0) box.scrollTop += Math.ceil(over) + 8;
  });
  // «محاكاة» and «أعطال» read the aircraft while it flies or is held in the air: no sliders, the turn rate and the VSI of the air
  // data, the failures on the live systems (review F1; modes.js setLive); held on the ground the sliders draw their own flight
  const VSI_LAG = P.v("airdata.vs_tau_s") > 0;
  const liveNow = () => { const ad = loop.ad, E = loop.env || {}; return { turn_dps: ad ? ad.turn_dps : 0, vsi_fpm: ad ? ad.adc.vs_fpm : Number(E.vs_fpm) || 0, vs_fpm: Number(E.vs_fpm) || 0, lag: VSI_LAG }; };
  const syncLive = () => S.modes.setLive(S.view !== "fly" && !S.mis && (loop.env || {}).onGround !== false ? null : liveNow);
  feedChecklists();
  S.hits = createHits(hitLayer, { controls: CONTROLS, onActivate, onGroup, onDown, onUp, onHover, onGrab, onSlide });

  // ---- head look: a drag on empty space (or one that leaves a hit button)
  const on = (el, type, fn, o) => { el.addEventListener(type, fn, o); S.off.push(() => el.removeEventListener(type, fn, o)); };
  let told = null;   // the system toast on show, { msgs, names, until } (toasts() below); declared here: a list or a dialog that opens hushes it at once
  on(stage, "pointerdown", (e) => {
    if ((e.pointerType === "mouse" && e.button > 0) || e.target.closest(".fl-ui, .fl-mstack button, .fl-sbtns, .fl-ph, .fl-map")) return;
    if (!e.target.closest(".fl-hit") && S.grab.down(null, e)) return;   // a control without a button of its own here
    S.drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, lx: e.clientX, ly: e.clientY, on: false };
  });
  on(stage, "pointermove", (e) => {
    if (e.pointerType === "mouse" && !e.buttons) { const b = e.target.closest(".fl-hit"); if (e.target.closest(".fl-ui, .fl-mstack, .fl-sbtns, .fl-ph, .fl-map")) S.grab.leave(); else S.grab.hover(b ? b.dataset.ids.split(" ") : null, ...lcl(e)); }
    const d = S.drag;
    if (!d || d.id !== e.pointerId) return;
    if (!d.on) {
      if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) <= LOOK_PX) return;
      d.on = true;
      if (ownHold(e)) { S.swallow = null; endHold(); }
      try { stage.setPointerCapture(e.pointerId); } catch {}
    }
    const cm = S.extcam ? S.extcam.mode : "cockpit";   // in flight: the chase camera turns around the aircraft, the tower's does not
    if (cm === "cockpit") rig.look(e.clientX - d.lx, e.clientY - d.ly);
    else if (cm === "chase" && S.extcam.look(e.clientX - d.lx, e.clientY - d.ly)) S.dirty = true;
    d.lx = e.clientX; d.ly = e.clientY;
  });
  const dragEnd = (e) => { if (S.drag && S.drag.id === e.pointerId) S.drag = null; };
  // two fingers, or the wheel, bring the held cockpit nearer (in flight two fingers are two controls). Seen before the buttons: what the
  // first finger had begun is let go, and no click follows the pinch
  const fingers = new Map(), nearable = () => S.view !== "fly" && !(S.walkUI && S.walkUI.isOpen), gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  let pinch = 0, pinchEnd = 0;
  on(stage, "pointerdown", (e) => {
    if (e.pointerType !== "touch" || e.target.closest(".fl-ui, .fl-sbtns")) return;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size !== 2 || !nearable()) return;
    pinch = Math.max(gap(), 1); S.drag = null; S.grab.cancel(); endHold(); clearTimeout(S.longT); S.longT = 0; S.swallow = null; e.stopPropagation(); e.preventDefault();
  }, true);
  on(window, "pointermove", (e) => {
    if (!fingers.has(e.pointerId)) return;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (!pinch || fingers.size !== 2) return;
    const g = Math.max(gap(), 1); rig.zoom(g / pinch); pinch = g; e.stopPropagation();
  }, true);
  for (const t of ["pointerup", "pointercancel"]) on(window, t, (e) => { if (fingers.delete(e.pointerId) && pinch) { pinchEnd = performance.now(); if (fingers.size < 2) pinch = 0; S.drag = null; } }, true);
  on(stage, "click", (e) => { if (pinchEnd && performance.now() - pinchEnd < 400) { e.stopPropagation(); e.preventDefault(); } }, true);
  on(stage, "wheel", (e) => { if (!nearable() || e.target.closest(".fl-ui")) return; e.preventDefault(); rig.zoom(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0015))); }, { passive: false });
  for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) on(stage, t, dragEnd);

  // ---- the bar and the drawer: the way out, the tabs, the panel's version, the views of the cockpit (the rig's presets in the
  // data's order, a derived one after its source, the halves of a split one)
  const wayOut = () => { if (post("exit")) return; if (pushed && NAV.hash === S.hash) NAV.back(); else if (!EMBED) leave(); };
  on(app.querySelector("[data-leave]"), "click", wayOut);
  const tabsEl = app.querySelector(".fl-tabs"), tabBtns = [...tabsEl.querySelectorAll("[data-tab]")];
  on(tabsEl, "click", (e) => { const b = e.target.closest("[data-tab]"); if (b) openTab(b.dataset.tab); });
  on(tabsEl, "keydown", (e) => {   // the arrows go from tab to tab (in RTL the left one is the next), Home and End to the first and the last
    const i = tabBtns.indexOf(document.activeElement), n = tabBtns.length, rtl = getComputedStyle(tabsEl).direction === "rtl";
    const to = { ArrowLeft: i + (rtl ? 1 : -1), ArrowRight: i + (rtl ? -1 : 1), Home: 0, End: n - 1 }[e.key];
    if (i < 0 || to == null) return;
    e.preventDefault(); e.stopPropagation(); tabBtns[(to + n) % n].focus(); openTab(tabBtns[(to + n) % n].dataset.tab);
  });
  on(app, "click", (e) => { if (e.target.closest("[data-oldfly]")) { post("flat", { to: "fly" }); return; } const b = e.target.closest("[data-view]"); if (b && !b.closest(".fl-tabs")) pickView(b.dataset.view); });   // «ابدأ الطيران» and «كمّل الطيران», wherever they stand
  on(app.querySelector("[data-panel]"), "click", () => setDrawer(!S.drawer));
  on(app.querySelector("[data-panel-x]"), "click", () => setDrawer(false, S.view !== "fly"));
  const coldBtn = app.querySelector("[data-cold]");
  on(coldBtn, "click", () => { S.apply({ view: S.view === "check" ? "check" : "explore", start: !S.mis && S.fly.id === COLD ? HOME : COLD }, { gesture: true, inside: true }); coldBtn.focus({ preventScroll: true }); });
  // every control by its name, for whoever looks for one: a tap brings it near, lights it and opens its card
  const allBox = app.querySelector("[data-allctl]");
  on(app.querySelector(".fl-allctl"), "toggle", () => {
    if (allBox.firstChild) return;
    const by = new Map();
    for (const c of ROWS) { if (c.variant && c.variant !== variant) continue; const g = (CONTROLS.groups && CONTROLS.groups[c.group]) || "الأجهزة والأذرع"; if (!by.has(g)) by.set(g, []); by.get(g).push(c); }
    allBox.innerHTML = [...by].map(([g, list]) => `<h4>${bidi(g)}</h4><ul>${list.map((c) => `<li><button type="button" data-one="${esc(c.id)}">${bidi(c.name_ar)}</button></li>`).join("")}</ul>`).join("");
  });
  on(allBox, "click", (e) => { const b = e.target.closest("[data-one]"); if (!b) return; if (small()) setDrawer(false, false); S.spot([b.dataset.one]); S.ui.feedback(); });
  on(app.querySelector("[data-var]"), "change", (e) => setVariant(e.target.value));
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
    preBox.innerHTML = viewRowsHTML(vs, { base: baseOfView, word: (v) => labs.get(v).slice(baseOfView(v).length + 2) });
    preBtns = [...preBox.querySelectorAll("[data-preset]")];
    if (had) (preBtns.find((b) => b.dataset.preset === had.preset && b.dataset.part === had.part) || preBtns.find((b) => b.dataset.preset === had.preset))?.focus({ preventScroll: true });
  }
  on(preBox, "click", (e) => {
    const b = e.target.closest("[data-preset]");
    if (!b) return;
    toSeat();
    rig.setPreset(b.dataset.preset, { part: Number(b.dataset.part) || 0 }); S.ui.feedback();
  });
  on(app.querySelector(".fl-near"), "click", (e) => { const b = e.target.closest("[data-near]"); if (b) { rig.zoom(b.dataset.near === "1" ? 1.25 : 0.8); S.ui.feedback(); } });
  // what only the app around the page has: the round dials' panel of the drawn cockpit, and the displays on its model of the aircraft
  if (EMBED) {
    on(app.querySelector("[data-classic]"), "click", () => post("flat", { to: "classic" }));
    on(app.querySelector("[data-model]"), "click", () => post("part", { id: "c7_g1000_displays_gi275" }));
  }
  // a view of the cockpit: out of the walk-around and of the chase and tower cameras, back in the seat
  function toSeat() {
    if (S.walkUI && S.walkUI.isOpen) walkClose(false);
    if (S.extcam && S.extcam.mode !== "cockpit") { S.extcam.setMode("cockpit"); camChanged(); }
  }
  // «ارجع إلى المقعد»: over the scene while the camera is zoomed in with the drawer (and its list of views) closed
  const seatBtn = app.querySelector("[data-seat]");
  on(seatBtn, "click", () => { toSeat(); rig.setPreset("eye"); S.ui.feedback(); });
  // the pressed view button is scrolled into the drawer's sight
  const reveal = (b) => {
    const box = panelEl.querySelector(".fl-dbody"), r = b.getBoundingClientRect(), q = box.getBoundingClientRect();
    if (r.height && (r.top < q.top || r.bottom > q.bottom)) box.scrollTop += r.top < q.top ? r.top - q.top - 6 : r.bottom - q.bottom + 6;
  };
  // in flight, outside the seat (the chase or tower camera) no view of the cockpit is pressed
  const syncPresets = () => { const seat = !S.extcam || S.extcam.mode === "cockpit"; for (const b of preBtns) { const v = String(seat && b.dataset.preset === rig.preset && Number(b.dataset.part) === rig.part); if (b.getAttribute("aria-pressed") !== v) { b.setAttribute("aria-pressed", v); if (v === "true" && (!S.modes || S.modes.name === "explore")) reveal(b); } } };   // in the other modes the drawer shows the mode's own words: an answer of «أين الجهاز؟» moves the camera, not the question out of sight
  S.off.push(rig.onChange((ev) => { S.relayout = true; S.dirty = true; if (ev.phase === "end") placeDock(); if (ev.phase === "resize") renderPresets(); if (ev.phase === "start" || ev.phase === "resize") syncPresets(); }));
  renderPresets();
  syncPresets();

  // ---- the views, the drawer, the lists over the scene (docs/cockpit-unify-contract.md §4–§5)
  const chipEl = app.querySelector(".fl-chip"), dbEl = app.querySelector(".fl-debrief"), overEl = app.querySelector(".fl-over"), hintEl = app.querySelector(".fl-shint");
  const small = () => w < 700 || h < 480;   // UI: a stage where only one card fits beside the flight
  const barEl = app.querySelector(".fl-bar");
  // what lies over the scene: a tab's page (the bar of the tabs stays with it) and the modal cards (the lock, the end of a flight). The
  // rest of the screen is inert under them, so that Tab and a screen reader stay there (review F3 of the free-flight core)
  const syncInert = () => { const top = S.over ? overEl : S.crash || S.db ? dbEl : null; for (const c of app.children) c.inert = !!top && c !== top && !(S.over && S.over.page && c === barEl); };
  // only in «طيران» does the aircraft move, and not under a list: else it is held where it is, its systems running (sim/loop.js hold)
  const syncHold = () => loop.hold(S.view !== "fly" || !!S.over);
  const syncCtl = () => { S.ctl.enable(S.view === "fly" && !S.crash && !S.db && !S.over && !S.hidden && !S.turn && !(S.walkUI && S.walkUI.isOpen)); S.ctl.setCrowded(S.drawer); };
  const syncHash = () => {
    S.hash = S.view !== "fly" ? "#cockpit" : S.mis ? `#play-${S.mis.id}` : hashOf(S.fly.id);
    S.back = S.view === "fly" && S.mis ? `#mission-${S.mis.id}` : "";
    if (!EMBED && sceneOf(NAV.hash)) NAV.replace(S.hash);
  };
  // the tab the student is on: null while a flight has the screen
  const tabNow = () => (S.view === "fly" ? null : S.over && S.over.page ? tabOf(S.over.name, S.over.arg, FULL_ID) : "cockpit");
  // the bar's mark, the page's place in the frame, and the app told once for each change (a briefing by its mission)
  function syncTab() {
    const t = tabNow();
    if (!t) { S.tabTold = ""; return; }
    app.dataset.tab = t;
    for (const b of tabBtns) { const sel = b.dataset.tab === t; b.setAttribute("aria-selected", String(sel)); b.tabIndex = sel ? 0 : -1; if (S.over && S.over.page && sel) b.setAttribute("aria-controls", "flPage"); else b.removeAttribute("aria-controls"); }
    const mission = S.over && S.over.name === "brief" ? S.over.arg : undefined, key = `${t} ${mission || ""}`;
    if (key === S.tabTold) return;
    S.tabTold = key;
    post("tab", mission ? { tab: t, mission } : { tab: t });
  }
  // a tab: «القمرة» is the scene itself, the others are pages over it. The model, and where the aircraft is, stay as they are
  function openTab(t) {
    if (t === "cockpit") { if (S.over) closeOver(false); }
    else if (!S.over || S.over.name !== t) openOver(t, null, { focus: false });
  }
  /** a page of a route (show()): a tab, or a mission's briefing; a flight that goes on is left for it */
  S.openPage = (name, arg = null) => { if (S.view === "fly") exitPlay({ name, arg }); else openOver(name, arg); };
  // the switch pressed in the page: the app hears it; a view of the section's without a code gets the lock, and nothing changes
  function pickView(v) {
    if (v === S.view) return;
    const need = paidPart({ view: v });
    if (need && !PAID) { if (GATED) openOver("lock", need); else S.ui.toast(["نتأكد من حسابك…"], TOAST_MS); return; }
    if (v === "fly") { S.audio.unlock(); S.playFrom = S.over && S.over.page ? { name: S.over.name, arg: S.over.arg } : { name: "cockpit" }; closeOver(false); }
    setView(v);
    if (v !== "fly") post("view", { view: v });
  }
  // Out of the flight, back to the tab it was begun from (to = another page). The aircraft is held where it is and «كمّل الطيران» goes on
  // with it; one that has ended (the card at its end) is put back on the runway
  function exitPlay(to = null) {
    if (S.view !== "fly") return;
    const t = to || S.playFrom || { name: "cockpit" };
    if (S.crash || S.db) setPlace({ start: HOME }, "explore");
    S.exitTo = t.name === "cockpit" ? "cockpit" : tabOf(t.name, t.arg, FULL_ID);
    setView("explore");
    if (t.name !== "cockpit") openOver(t.name, t.arg); else { syncTab(); try { app.querySelector(".fl-gofly").focus({ preventScroll: true }); } catch {} }
  }
  // Change the view: no switch, lever or knob moves. A flight the player had paused stays so when he comes back to it
  function setView(v) {
    const was = S.view;
    if (v === was) return;
    // the bar's views are seen from the seat, the walk-around left too; a mission's, not done yet, opens again with «طيران» (missionFrame)
    const walking = was === "fly" && S.mis && S.walkUI && S.walkUI.isOpen && !S.walk.result().complete;
    if (was === "fly") { S.playerPause = loop.paused && !S.pagePause && !S.turnPaused; endHold(); }   // the page's own pause (out of sight, or the turn screen's) is not the player's (review SC-3)
    if (walking) { walkClose(false, false); S.wantWalk = true; }
    if (S.lit.length) { S.lit = []; litNow(); }   // what «أرني» lit does not stay for another view (review SCR-3)
    toSeat();
    S.view = v; app.dataset.view = v;
    const play = v === "fly";
    if (play !== (was === "fly")) {   // the flight takes the whole screen, or gives it back: the bar goes, the stage is all of it (the frame's size follows in resized())
      if (play) { app.dataset.play = ""; S.flown = true; S.drawerPlay = S.drawer; setDrawer(false, false); }
      else { delete app.dataset.play; S.bare = false; S.ctl.setBare(false); S.map.close(); setDrawer(!!S.drawerPlay && !small(), false); }
      placeNow(); S.ph.el.hidden = !play; S.ctl.setPlay(play, S.edge); syncTurn();
      post("play", play ? { on: true, ...(S.mis ? { mission: S.mis.id } : { start: S.fly.id }) } : { on: false, tab: S.exitTo || "cockpit" });
      S.exitTo = null; syncGo();
      resized();
    }
    if (!S.crash && !S.db) { if (v === "fly" && S.playerPause) { loop.pause(); S.turnPaused = false; } else goOn(); }
    syncHold();
    const m = S.modes.name;
    if (!S.mis) { if (v === "check") S.modes.set("check"); else if (m === "check" || (v === "fly" && m === "quiz")) S.modes.set("explore"); }
    syncLive();
    // the checklist is read in the drawer: it opens with this view, and goes back to how it was after it
    if (v === "check") { S.drawerWas = S.drawer; setDrawer(true, false); S.modes.reveal(); }
    else if (was === "check" && v !== "fly") setDrawer(!!S.drawerWas, false);
    if (v === "fly") { S.ui.closeSheet(); S.ui.closeCard(); }
    if (rig.setPlay) rig.setPlay(play, S.edge);
    if (rig.setView) rig.setView(play ? "fly" : "explore", { top: 0 });   // the bar is a row of its own: it covers nothing of the stage
    if (v === "fly") { if (rig.preset !== "eye") rig.setPreset("eye"); if (!rig.setView) headUp(); }
    S.radioCtxAt = -1;
    syncCtl(); syncHash(); syncPresets(); syncTab();
    S.dirty = true; S.relayout = true; S.chip = "";
    flyChrome();
  }
  // the eye raised a little towards the runway (px of the stage's height per degree of the camera's field of view)
  const headUp = () => rig.look(0, (FLY_HEAD_UP_DEG * h) / camera.fov);
  // ---- the drawer («اللوحة»): beside the scene, which it pushes (a sheet under it on an upright phone); its state is kept on a wide
  // desktop only, where it does not crowd the scene
  const WIDE = typeof matchMedia === "function" ? matchMedia(`(min-width:${DRAWER_W}px) and (hover:hover) and (pointer:fine)`) : null;
  const drawerBtn = app.querySelector("[data-panel]");
  function setDrawer(open, keep = true) {
    open = !!open;
    if (keep && WIDE && WIDE.matches) store.set(DRAWER_KEY, open ? "1" : "0");
    if (open === S.drawer) return;
    if (!open) { closeSettings(); if (panelEl.contains(document.activeElement)) (S.view === "fly" ? S.ph.el.querySelector('[data-b="pause"]') : drawerBtn).focus({ preventScroll: true }); }
    if (open && S.radioOpen && small()) radioClose(false);
    S.drawer = open; app.dataset.drawer = open ? "open" : "closed"; panelEl.hidden = !open;
    drawerBtn.setAttribute("aria-expanded", String(open));
    if (S.view === "fly") flyChrome();
    syncCtl(); placeDock();   // on a phone the drawer leaves no room for the touch controls: they step aside until it closes
    S.relayout = true; S.dirty = true;
  }
  // The dock holds a tapped element's card, its sheet, the settings and the mixture's sheet. Over the open drawer it covers the
  // drawer; else it floats over the scene, beside the element and never over it (place.js floatBox); it stays where it is while the
  // element does not come under it
  let dockAt = null;
  const dockBusy = () => !!dockEl.querySelector(":is(.fl-card,.fl-sheet,.fl-ctl-sheet,.fl-set):not([hidden])");
  function placeDock() {
    const st = dockEl.style;
    if (S.drawer || !dockBusy()) { if (dockAt) { dockAt = null; for (const k of ["--dx", "--dy", "--dw", "--dh"]) st.removeProperty(k); delete dockEl.dataset.at; delete dockEl.dataset.room; } return; }
    const mix = S.view === "fly" && S.ctl.sheet && rig.preset === "eye" && rig.fly;   // the mixture's sheet in flight, from the seat: clear of the runway, the displays and the brakes
    const ids = S.ui.sheetIds || (S.ui.cardId != null ? [S.ui.cardId] : []);
    const spot = S.spotter && S.spotter.on ? S.spotter.rect : null;   // a lesson's lit elements and their line, where the camera leaves them
    const rs = ids.length ? cockpit.screenRects(camera, w, h).filter((r) => ids.includes(r.id) && r.visible !== false).map((r) => r.reach || r) : [];   // a push-pull knob: all of its travel
    const x0 = Math.max(0, Math.min(...rs.map((r) => r.x))), y0 = Math.max(0, Math.min(...rs.map((r) => r.y)));
    const rect = spot || (rs.length ? { x: x0, y: y0, w: Math.min(w, Math.max(...rs.map((r) => r.x + r.w))) - x0, h: Math.min(h, Math.max(...rs.map((r) => r.y + r.h))) - y0 } : null);
    const key = mix ? `mix ${S.ctl.el.dataset.hand}` : `${ids.join(" ")}${spot ? ` spot ${S.spotter.at}` : ""}`, over = (b) => rect && rect.x < b.x + b.w && b.x < rect.x + rect.w && rect.y < b.y + b.h && b.y < rect.y + rect.h;
    if (dockAt && dockAt.key === key && dockAt.vw === w && dockAt.vh === h && (mix || !over(dockAt))) return;
    const b = mix ? sheetRoom(mix, S.ctl.boxes()) : floatBox({ w, h, rect });
    dockAt = { ...b, key, vw: w, vh: h };
    // the stage is never mirrored, the page is: the box's right edge is the inline start
    st.setProperty("--dx", `${Math.round(w - b.x - b.w)}px`); st.setProperty("--dy", `${Math.round(b.y)}px`); st.setProperty("--dw", `${Math.round(b.w)}px`); st.setProperty("--dh", `${Math.round(b.h)}px`);
    dockEl.dataset.at = b.at;
    if (b.room) dockEl.dataset.room = b.room; else delete dockEl.dataset.room;
  }
  // ---- over the held scene: the pages of the tabs (the missions, a briefing, the full flight, the free flight, the logbook), under the
  // bar; and the lock of what needs a code, a card over everything. «القمرة» and Escape close them, and the scene is as it was
  const OVER_AR = { missions: "المهمات", full: "رحلة كاملة", free: "طيران حر", brief: "إيجاز المهمة", logbook: "دفتر الطيار", lock: "يحتاج كود تفعيل" };
  const overOf = (href) => { const s = subOf(href); return s === "start" ? { name: "missions" } : { name: s, id: misHash(href, "mission") }; };
  function openOver(name, arg = null, { focus = true } = {}) {
    if (!S.over) { S.overFrom = document.activeElement; endHold(); S.ui.closeSheet(); S.ui.closeCard(); closeSettings(); S.ctl.closeSheet(); hushToasts(); if (S.radioPtt) radioRelease(); }
    if (name === "brief" && GATED && PAID && !isOpen(arg)) { name = tabOfMission(arg); arg = null; }   // a locked mission: its tab says what opens it
    S.logBad = notSavedText(freeLogSave());   // the lists read the book: the flight under them is in it, or the book says why not
    S.over = { name, arg, page: name !== "lock" };
    syncHold(); syncCtl(); syncInert();
    if (S.over.page) { overEl.setAttribute("role", "tabpanel"); overEl.removeAttribute("aria-modal"); } else { overEl.setAttribute("role", "dialog"); overEl.setAttribute("aria-modal", "true"); }
    overEl.toggleAttribute("data-page", S.over.page);
    paintOver();
    overEl.hidden = false;
    overEl.querySelector(".fl-over-box").scrollTop = 0;
    syncTab();
    if (focus) try { const t = S.over.page && overEl.querySelector("[data-over-body] h2"); if (t) t.tabIndex = -1; (t || overEl.querySelector("[data-over-t]")).focus({ preventScroll: true }); } catch {}
    S.dirty = true; flyChrome();
  }
  function paintOver() {
    if (!S.over) return;
    const { name, arg, page } = S.over, t = OVER_AR[name], h2 = overEl.querySelector("[data-over-t]"), body = overEl.querySelector("[data-over-body]"), had = focusKey(body);
    overEl.dataset.name = name; overEl.setAttribute("aria-label", t);
    h2.textContent = t; h2.hidden = page; overEl.querySelector("[data-over-x]").hidden = page;   // a page has its own heading, and the bar's tabs over it
    body.innerHTML = name === "lock" ? lockHTML(arg)
      : (S.flown && !S.crash && !S.db ? `<p class="fl-held"><span>عندك ${S.mis ? "مهمة واقفة" : "رحلة واقفة"}: ${S.mis ? esc(S.mis.title_ar) : partsHTML(S.fly.title, esc)}</span><button type="button" class="btn ghost" data-view="fly">كمّل الطيران</button></p>` : "")
      + (name === "logbook" && S.logBad ? `<p class="fl-log-warn" role="alert">${S.logBad}</p>` : "") + listHTML(name, { id: arg, up: null, again: () => { if (C === S && S.over && S.over.name === "brief" && S.over.arg === arg) paintOver(); } });
    // a briefing's way up stands in the box's head, which only it and the lock have
    const upEl = overEl.querySelector("[data-over-up]"), upA = body.querySelector(".fl-sub-nav a");
    upEl.replaceChildren(...(upA ? [upA] : [])); if (upA) body.querySelector(".fl-sub-nav").remove();
    overEl.querySelector(".fl-over-head").hidden = page && !upA;
    bindList(overEl, { id: arg, nav: (href) => { const o = overOf(href); openOver(o.name, o.id); },
      fly: (id) => S.apply({ view: "fly", start: id }, { gesture: true, inside: true }),
      play: (id, x) => S.apply({ view: "fly", mission: id }, { ...x, gesture: true, inside: true }) });
    if (had) body.querySelector(had)?.focus({ preventScroll: true });
  }
  function closeOver(focus = true) {
    if (!S.over) return;
    const page = S.over.page, refused = focus && S.over.name === "lock" && !PAID;   // the app has marked the place that needs the code: it is told where the student is
    S.over = null; overEl.hidden = true; overEl.querySelector("[data-over-body]").innerHTML = "";
    syncHold(); syncCtl(); syncInert();
    if (focus) try { const el = S.crash || S.db ? dbEl.querySelector("button") : page ? tabBtns[0] : S.overFrom && S.overFrom.isConnected && S.overFrom.getClientRects().length ? S.overFrom : drawerBtn; el.focus({ preventScroll: true }); } catch {}
    syncTab();
    S.dirty = true; flyChrome();
    if (refused) post("view", { view: S.view });
  }
  on(overEl.querySelector("[data-over-x]"), "click", () => closeOver());
  // Escape closes what lies on top, one thing at a time: a list, a sheet or a card (ui.js), the mixture's sheet, the settings, the radio, the drawer
  on(document, "keydown", (e) => {
    if (e.key !== "Escape" || e.defaultPrevented) return;
    if (S.over) { e.preventDefault(); e.stopPropagation(); if (S.over.name === "brief") openOver(tabOfMission(S.over.arg)); else closeOver(); return; }
    if (S.db && S.db.kind === "free") { e.preventDefault(); endClick("on"); return; }   // a landing's card: the flight goes on
    if (S.crash || S.db || S.ui.sheetIds || S.ui.cardId != null) return;
    if (dockEl.querySelector(".fl-ctl-sheet:not([hidden])")) S.ctl.closeSheet(); else if (S.setForm) closeSettings(); else if (S.radioOpen) radioClose(); else if (S.walkUI && S.walkUI.isOpen) return; else if (S.map && S.map.isOpen) S.map.close(); else if (S.drawer) setDrawer(false, S.view !== "fly"); else return;
    e.preventDefault();
  }, true);
  // ---- the place: which start, which mission; its name in the drawer, the panel for a mission's lists or the modes
  function placeNow() {
    if (S.mis) app.dataset.mission = S.mis.id; else delete app.dataset.mission;
    app.dataset.fly = S.fly.id;
    app.setAttribute("aria-label", S.mis ? `القمرة، المهمة: ${S.mis.title_ar}` : "القمرة");
    app.querySelector("[data-place]").innerHTML = S.mis ? `المهمة: ${esc(S.mis.title_ar)}` : partsHTML(S.fly.title, esc);
    // a mission's lists are the drawer's while it is flown; in the held cockpit the five modes are there, whatever waits
    const m = !!S.mis && S.view === "fly";
    mPanelEl.hidden = !m; app.querySelector('[data-sec="modes"]').hidden = m;
    if (!S.mis) coachEl.hidden = true;
    coldBtn.textContent = !S.mis && S.fly.id === COLD ? "طائرة جاهزة على المدرج" : "طائرة باردة ومطفأة";
    syncGo();
  }
  // «ابدأ الطيران» goes on with a flight that was left: then it says so
  function syncGo() { const t = S.flown ? "كمّل الطيران" : "ابدأ الطيران"; for (const b of app.querySelectorAll("[data-gofly]")) if (b.textContent !== t) b.textContent = t; }
  // Put the aircraft at a start or a mission's, on this same scene: fresh systems of that start, everything open over the scene
  // closed, the camera back in the seat. In the held views an aircraft on the ground stands on its parking brake; in «طيران» the
  // start's own brake counts (on the runway it is off: ready to take off)
  function setPlace({ start, mission, attempt, aids }, v) {
    endHold();
    if (S.spotter) try { S.spotter.clear(); } catch {}
    S.lit = []; litNow();
    S.crash = S.db = null; dbEl.hidden = true;
    S.flown = v === "fly"; S.wantWalk = false;
    if (S.walkUI && S.walkUI.isOpen) walkClose(false, false);   // the walk-around of the mission that is left: nothing said over the new flight (review SC-4)
    toSeat(); radioClose(false); closeSettings(); S.grab.cancel(); S.ctl.reset(); S.ui.closeSheet(); S.ui.closeCard();
    syncInert();
    if (S.mis && S.hook.mission.runner) try { S.hook.mission.end(); } catch {}
    const def = mission ? misById.get(mission) : null;
    S.mis = def;
    S.fly = def ? { id: def.id, mission: def, air: !!(def.start && def.start.sys === "air") } : startById(STARTS, start);
    S.mapRoute = null; S.mapPattern = def ? def.arr || def.dep || null : { apt: HOME_END.apt.ident, rwy: HOME_END.rwy };
    if (def) missionTexts(def, attempt, aids);
    placeNow();
    S.start();
    if (!def && v !== "fly" && loop.env.onGround !== false) sys.set("parking_brake", "SET");
    S.playerPause = false; goOn();
    S.snd = null; S.lit = [];
    S.extcam.resetLook({ instant: true });
    if (rig.preset !== "eye") rig.setPreset("eye", { instant: true }); else rig.resetLook({ instant: true });
    if (v === S.view) { if (v === "fly" && !rig.setView) headUp(); if (!def && v === "check") S.modes.set("check"); }
    if (def && S.modes.name !== "explore") S.modes.set("explore");
    syncLive(); syncCtl();
    S.dirty = true; S.relayout = true; S.chip = "";
  }
  // a route (show(), a choice of the lists) on the open scene
  S.apply = (r, o = {}) => {
    const v = r.view || S.view, page = S.over && S.over.page ? { name: S.over.name, arg: S.over.arg } : null;
    if (v === "fly" && S.view !== "fly") S.playFrom = page || (r.mission ? { name: "brief", arg: r.mission } : r.start && !o.inside ? { name: "free" } : { name: "cockpit" });
    if (S.view !== "fly" || r.view || r.start || r.mission) closeOver(false);
    if (o.gesture) S.audio.unlock();
    if (r.start || r.mission) setPlace({ ...r, attempt: o.attempt, aids: o.aids }, v);
    // the crash screen and the debrief stay for the cockpit as it was left; a held view or an element asked for gets a cockpit to see
    else if ((S.crash || S.db) && ((r.view && r.view !== "fly") || (r.hl && r.hl.length) || r.panel)) setPlace({ start: HOME }, v);
    const same = v === S.view;
    if (!same) { setView(v); if (o.inside && v !== "fly") post("view", { view: v }); }
    else if (v === "fly" && (r.start || r.mission)) post("play", { on: true, ...(S.mis ? { mission: S.mis.id } : { start: S.fly.id }) });   // another flight without leaving the screen
    syncHash(); syncTab(); syncTurn();   // a new flight from the end card, the device upright by then: the turn screen first
    if (o.push && !EMBED && NAV.hash !== S.hash) { NAV.push(S.hash); pushed = true; }
    flyChrome();
    if (o.inside && v === "fly") try { S.ph.el.querySelector('[data-b="pause"]').focus({ preventScroll: true }); } catch {}
  };
  // the sign-in answer came while the scene was open
  S.paidNow = () => {
    S.modes.setPaid(PAID); feedChecklists(); S.ui.update(sys);
    app.querySelector(".fl-codeline").hidden = PAID || !GATED;
    if (S.over) { if (S.over.name === "lock" && PAID) closeOver(); else if (S.over.name === "brief" && PAID && !isOpen(S.over.arg)) openOver("brief", S.over.arg); else paintOver(); }
  };
  // a lesson's elements (contract §2 hl, panel): framed, outlined, the first one's card open (spot.js)
  S.spotter = null;
  S.spot = (ids, panel) => {
    if (ids.length || panel) { toSeat(); closeSettings(); S.ctl.closeSheet(); if (S.radioOpen && small()) radioClose(false); }
    if (!S.spotter) S.spotter = createSpot({ layout: cockpit.layout, rig, hits: S.hits, displays, stage, ui: S.ui });
    let r = null;
    try { r = S.spotter.show(ids, panel); } catch (e) { console.error("flight: the lesson's elements could not be shown", e); }
    if (r && r.ids && r.ids.length && S.ui.cardId == null) { S.selected = byId.has(r.ids[0]) ? r.ids[0] : null; if (S.selected) S.ui.card(S.selected, sys); S.lit = r.ids; litNow(); }
    if (r && r.note_ar && !S.spotter.on) S.ui.toast([r.note_ar], TOAST_MS * 2);
    placeDock(); S.dirty = true; S.relayout = true;
    return r;
  };
  // ---- the frame of the app goes out of sight and comes back (contract §2 hide / show): a flight is paused as when the tab is hidden,
  // nothing is drawn, heard or read (no frame, no gamepad) and nothing is freed
  const quietAudio = (off) => { S.audio.setPaused(off || loop.paused); S.audPaused = off || loop.paused; const c = S.audio.context; try { if (off && c && c.state === "running") c.suspend(); else if (!off && c && c.state === "suspended" && S.audio.state().unlocked) c.resume(); } catch {} S.ui.suspend?.(off); };
  S.sleep = () => {
    if (S.hidden) return;
    S.hidden = true;
    cancelAnimationFrame(S.raf); S.raf = 0;
    endHold(); if (S.radioPtt) radioRelease();
    if (S.view === "fly" && !loop.paused) { setPaused(true); S.pagePause = true; }
    freeLogSave();
    syncCtl(); quietAudio(true); S.slow.reset();
  };
  S.wake = () => {
    if (!S.hidden) return;
    S.hidden = false;
    syncCtl(); quietAudio(false);
    S.last = 0; S.drewLast = false; S.dirty = true; S.relayout = true;
    if (!S.raf && !document.hidden) S.raf = requestAnimationFrame(frame);
  };
  // ---- short words over the scene, each with its button: the parking brake still set in «طيران», and the way to light the screens of a
  // cold aircraft (from the checklists' own data), until both are on; not in a mission, which has its own coach
  const POWER_ROWS = [];
  for (const it of POWER_ITEMS) { const c = byId.get(it.controls && it.controls[0]); if (!c) continue; const key = c.hotspot || c.id, r = POWER_ROWS.find((x) => x.key === key) || POWER_ROWS[POWER_ROWS.push({ key, name: (HOTS.get(key) || c).name_ar, items: [], after: POWER_AFTER_ENGINE.has(it.id) }) - 1]; r.items.push(it); }
  const toSay = (e) => (e.all ? toSay(e.all[0]) : e.is);
  const rowMet = (r) => r.items.every((it) => isMet(it.expect, sys.sw));
  const rowIds = (r) => r.items.flatMap((it) => it.controls);
  function hintNow() {
    if (S.mis || S.crash || S.over) return null;
    const o = sys.out, pw = o.pwr || {}, E = loop.env || {};
    S.darkHint = !pw.pfd && !pw.mfd;   // one of them lit: the words are not true any more, and lay over it (review SCR-2)
    if (S.darkHint) S.avnLeft = true; else if (pw.pfd && pw.mfd) S.avnLeft = false;
    // from the seat only: at a panel brought closer the student is at work, and the words would lie over its switches
    // (paused, no switch lights anything: the words come with the flight)
    if (S.darkHint && !(S.view === "fly" && loop.paused) && S.extcam.mode === "cockpit" && rig.preset === "eye") return { kind: "dark", rows: POWER_ROWS.map((r) => [r, rowMet(r)]) };
    // what is left of a start from cold once the engine runs: the avionics switches, and with them the right screen
    if (S.avnLeft && !S.darkHint && S.view !== "check" && !(S.view === "fly" && loop.paused) && S.extcam.mode === "cockpit" && rig.preset === "eye" && o.eng && o.eng.running) return { kind: "avn" };
    if (S.view === "fly" && !loop.paused && !(S.extcam.mode === "cockpit" && rig.preset !== "eye") && E.onGround !== false && sys.sw["ctl.park"] === "SET" && o.eng && o.eng.running) return { kind: "park" };
    return null;
  }
  function paintHint() {
    const k = hintNow(), sig = k ? k.kind + (k.rows ? k.rows.map((r) => +r[1]).join("") : "") : "";
    if (sig === S.hintSig) return;
    S.hintSig = sig;
    const had = hintEl.contains(document.activeElement);
    hintEl.dataset.kind = k ? k.kind : "";
    hintEl.innerHTML = !k ? "" : k.kind === "park" ? '<p>فرامل الوقوف مشدودة</p><button type="button" class="btn" data-hint="park">حرّرها</button>'
      : k.kind === "avn" ? '<p>بقيت الشاشة اليمنى مطفأة: شغّل مفتاحي الإلكترونيات.</p><button type="button" class="btn" data-hint="avn">أرني</button>'
      : `<p>الشاشتان مطفأتان. <span class="fl-shint-how">شغّلهما بهذا الترتيب:</span></p><ol>${k.rows.map(([r, ok]) => `<li${ok ? ' data-ok=""' : ""}>${bidi(r.name)}: <bdi dir="ltr">${esc(toSay(r.items[0].expect))}</bdi>${r.after && !ok ? "، بعد تشغيل المحرك" : ""}${ok ? ' <span class="fl-shint-ok">✓</span>' : ""}</li>`).join("")}</ol><button type="button" class="btn" data-hint="dark">أرني</button>`;
    hintEl.hidden = !k;
    if (had) try { (hintEl.querySelector("button") || drawerBtn).focus({ preventScroll: true }); } catch {}
  }
  on(hintEl, "click", (e) => {
    const b = e.target.closest("[data-hint]");
    if (!b) return;
    S.ui.feedback();
    if (b.dataset.hint === "park") { input("set", "parking_brake", "OFF"); sayLine("parking_brake"); return; }
    const left = POWER_ROWS.filter((r) => !rowMet(r)).flatMap(rowIds);
    toSeat(); S.ui.closeSheet(); S.ui.closeCard(); S.ctl.closeSheet();   // the mixture's sheet lay over the switches it brings near (review SC-2)
    try { rig.focus(left); } catch {}
    S.lit = left; litNow(); S.relayout = true; S.dirty = true;
  });
  // the crash card (ق148, ق264; endcard.js): the cause in Arabic (freeflight.js crashInfo), «حاول مرة ثانية» = the same start again on the
  // same page (applyStart: fresh systems, the teleport clears the crash, the chocks out). The loop and the sounds stop meanwhile.
  function showCrash(ev) {
    const c = ev || fdm.crashed || {};
    S.crash = { cause: String(c.cause || ""), id: c.id == null ? null : String(c.id) };
    const info = crashInfo(c);
    const saved = S.mis ? null : freeLogSave();   // a mission that ended in a crash is not written (ق175)
    endCard({ kind: "crash", landing: null, cause: info.cause, detail: info.detail, saved });
  }
  // The card at the end of a flight (contract §6, ق264): a safe landing of the free flight, a landing that was not, a crash. The flight
  // stands still behind it; the card's own words and buttons are endcard.js
  function endCard(o) {
    loop.pause(); endHold(); syncCtl();
    S.ui.closeSheet(); S.ui.closeCard(); closeSettings(); if (S.radioOpen) radioClose(false); if (S.map) S.map.close(); setDrawer(false, false); hushToasts();
    let best = null; try { best = bestSinkOf(BOOK.read()); } catch {}
    const times = S.ftimer ? S.ftimer.asOf(loop.t) : null, L = o.landing;
    dbEl.setAttribute("role", o.kind === "free" ? "dialog" : "alertdialog"); dbEl.setAttribute("aria-labelledby", "flEndT");
    dbEl.querySelector(".fl-db-box").innerHTML = endHTML({ ...o, times, best, name: S.mis ? missionName(P, S.mis)[2] : "", runway: L ? runwayOf(WORLD, L) : null });
    dbEl.hidden = false; dbEl.querySelector(".fl-db-box").scrollTop = 0;
    syncInert(); syncTurn();
    try { dbEl.querySelector("#flEndT").focus({ preventScroll: true }); } catch {}
    S.dirty = true; flyChrome();
  }
  // the end card's buttons (data-end)
  function endClick(what) {
    if (what === "on") { S.db = null; dbEl.hidden = true; syncInert(); S.playerPause = false; goOn(); syncHold(); syncCtl(); syncTurn(); S.dirty = true; flyChrome(); try { S.ph.el.querySelector('[data-b="pause"]').focus({ preventScroll: true }); } catch {} }
    else if (what === "again") restartFly();
    else if (what === "runway") S.apply({ view: "fly", start: HOME }, { gesture: true, inside: true });
    else if (what === "log") exitPlay({ name: "logbook", arg: null });
    else if (what === "cockpit") exitPlay({ name: "cockpit" });
  }
  // a landing the watcher closed (sim/landing.js): the aircraft was in the air, came down and stands
  function landed(L) {
    S.landed = L;
    if (!L.why.includes("off_runway")) post("landed", { sink: Math.round(L.sink_fps * FPM_PER_FPS) });
    if (S.mis) return;   // a mission's own stages go on, and its debrief tells the landing
    S.db = { kind: L.safe ? "free" : "unsafe", landing: L };
    endCard({ kind: S.db.kind, landing: L, saved: freeLogSave(), canGoOn: true });
  }
  function again() {
    if (!S.crash && !S.db) return;
    restartFly();
  }
  // «أعد» of the crash screen and of the debrief, and the mission panel's own restart: the same start again on this page; a
  // mission's next attempt (its own defect, ق17)
  function restartFly() {
    S.crash = S.db = null; dbEl.hidden = true;
    closeSettings(); setDrawer(false, false);   // «ابدأ المهمة من جديد» stands in the mission's list, over the scene
    syncInert();
    if (S.mis) S.attempt++;
    S.grab.cancel(); S.ctl.reset();   // the wheel let go behind the crash card springs back before the new flight, not in its first second
    S.start();
    S.snd = null;
    S.extcam.resetLook({ instant: true });
    S.playerPause = false; goOn();
    syncHold(); syncCtl(); syncTurn();
    S.dirty = true; flyChrome();
    try { S.ph.el.querySelector('[data-b="pause"]').focus({ preventScroll: true }); } catch {}
  }
  // the crash screen and a mission's debrief hold the flight: no resume under them (review P6C-1)
  function setPaused(on) {
    if (S.view !== "fly") return;   // the other views have no flight to pause: it is held already
    S.pagePause = false;
    if (on) loop.pause();
    else if (!S.crash && !S.db) { closeSettings(); setDrawer(false, false); goOn(); }   // what the pause card had opened does not stay over a flight that runs
    S.dirty = true;
    flyChrome();
  }
  // the flight goes on; on an upright phone or tablet it waits behind the turn screen, and goes on when the device is turned
  function goOn() { if (S.view === "fly" && S.turn) { loop.pause(); S.turnPaused = true; } else { S.turnPaused = false; loop.resume(); } }
  // an upright phone or tablet cannot be flown: the turn screen (playhud.js), and the flight waits until it lies on its side. A flight the
  // player had paused himself stays paused
  function syncTurn() {
    const t = S.view === "fly" && !S.crash && !S.db && !!(UPRIGHT && UPRIGHT.matches);
    if (t === S.turn) return;
    S.turn = t;
    if (t && !loop.paused) { endHold(); loop.pause(); S.turnPaused = true; }
    else if (!t && S.turnPaused) { S.turnPaused = false; if (S.view === "fly" && !S.crash && !S.db && !S.pagePause) loop.resume(); }
    syncCtl(); S.dirty = true; flyChrome();
  }
  const togglePause = () => setPaused(!loop.paused);
  function syncSound() {
    const b = app.querySelector("[data-snd]");
    if (!b || !S.settings) return;
    const m = !!S.settings.get().muted;
    if (b.getAttribute("aria-pressed") !== String(m)) { b.setAttribute("aria-pressed", String(m)); b.querySelector("svg").outerHTML = m ? ICON.mute : ICON.snd; }
  }
  // the settings sheet (ق146), docked over the drawer like the cards: settings.js's form (hand, overlay, gamepad, auto-rudder, the
  // yoke's sensitivity, invert, volume, mute, time of day, quality); the panel's version is in the drawer itself
  function openSettings() {
    if (S.setForm) return;
    if (S.view !== "fly") setDrawer(true, false);   // in play the sheet lies over the paused flight (flight.css)
    S.ui.closeSheet(); S.ui.closeCard(); S.ctl.closeSheet();   // the card too: it lay over the settings, which seemed not to open
    S.setForm = settingsForm(dockEl, S.settings, { onClose: closeSettings });
    const el = S.setForm.el;
    el.setAttribute("role", "dialog");
    app.querySelector("[data-set]").setAttribute("aria-expanded", "true");
    try { el.querySelector("input, select")?.focus({ preventScroll: true }); } catch {}
    if (S.view === "fly") flyChrome();
  }
  function closeSettings() {
    if (!S.setForm) return;
    const had = S.setForm.el.contains(document.activeElement);
    S.setForm.destroy(); S.setForm = null;
    const b = app.querySelector("[data-set]");
    b.setAttribute("aria-expanded", "false");
    if (S.view === "fly") flyChrome();
    if (had) try { (S.view === "fly" ? S.ph.el.querySelector('[data-act="resume"]') : b).focus({ preventScroll: true }); } catch {}
  }
  // a quality change rebuilds the world (and the outside model, at its next use) at that quality
  function setQuality(q) {
    S.quality = q;
    nose.setQuality(q); cockpit.setShadow(q !== "low");   // the cabin itself keeps the detail it was opened with until the page opens again
    if (S.ext) { S.world.scene.remove(S.ext.group); S.ext.dispose(); S.ext = null; }
    S.world.dispose();
    S.world = createWorld({ P, world: WORLD, ground: GROUND, quality: q, renderer, time: S.time });
    flyView(0);   // the new world's first update (its whole base cover) here, not in a frame (world.js: one chunk a frame after it)
    S.dirty = true;
  }
  // the time of day (ق164, the settings' time): the world's sky, sun, haze and airfield lights, and the cabin's own light with them
  // (mats3d.js CABIN_LIGHT, from the same sky and sun)
  function setTimeOfDay(t) {
    S.time = t;
    S.world.setTime(t); nose.setTime(t); if (S.ext) S.ext.setTime(t);
    cockpit.setTime(t);
    nightLights(loop.sys, t, P.v("ck.night_dim"));   // the flight's start does it too (S.start)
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
    if (!S.ext) { S.ext = createExterior({ P, renderer, quality: S.quality, time: S.time }); S.world.scene.add(S.ext.group); }
    return S.ext;
  }
  // the camera's mode changed: the hit buttons only in the seat (the cockpit is not drawn from outside), the button's name, a toast
  function camChanged() {
    const m = S.extcam.mode;
    stage.dataset.cam = m;
    hitLayer.hidden = m !== "cockpit";
    syncPresets(); placeMap();
    S.relayout = true; S.dirty = true;
    if (S.view === "fly") flyChrome();
  }
  function cycleCam() {
    if (S.view !== "fly") return;   // the outside cameras are the flight's
    if (S.walkUI && S.walkUI.isOpen) walkClose(false);   // the camera button leaves the walk-around for the next camera
    ensureExt();
    S.extcam.cycle();
    camChanged();
    S.ui.toast(["الكاميرا: ", CAM_AR[S.extcam.mode]], 1500);
  }
  // ---- the walk-around (Phase 6, M7, ق166): sim/walkaround.js on the exterior model, opened from the drawer on the ground with
  // the engine stopped; a free flight plants what a parked aircraft has on (the covers) and one defect drawn by the page's seed and
  // the number of walk-arounds so far (a mission plants its own: window.__flight.walk.setItems). What the items still on do to the
  // aircraft (walk.holds(): the chocks and tie-downs hold it, the pitot cover blocks the pitot) is applied here while the page owns
  // them (S.walkOwn; a mission that applies its own effects turns it off)
  function walkAllowed() {
    const E = loop.env || {}, rpm = (sys.out.eng || {}).rpm || 0;
    return !S.crash && !S.db && E.onGround !== false && Math.abs(E.gs_kt || 0) < WALK_GS_KT && rpm < WALK_RPM;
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
    if (!PAID) { openOver("lock", "الجولة حول الطائرة"); return false; }
    if (S.mis && S.view !== "fly") pickView("fly");   // a mission sees the walk-around only while its flight goes on
    if (small()) setDrawer(false, false);
    if (!S.walkPlanted) walkPlantFree();
    if (S.radioOpen) radioClose(false);   // one card over the scene at a time
    applyWalk();
    modesOnce().then((m) => { S.walkTexts = (m && m.flight_walk) || null; if (C === S) S.walkUI.refresh(); });
    endHold(); S.ui.closeSheet(); closeSettings(); hushToasts();
    ensureExt();
    S.ui.closeCard();
    S.extcam.setMode("chase");
    S.walkUI.open();
    syncCtl();
    syncCoachShown();
    camChanged();
    syncWalkBtn();
    return true;
  }
  // the covers still on the aircraft (chocks, tie-downs, the pitot cover): what they hold stays applied after the walk-around
  // closes, so the player is told (review B-3): a toast on the close, and the walk button keeps their count
  const walkLeft = () => (S.walk ? S.walk.result().left.filter((i) => ITEMS[i] && ITEMS[i].kind === "cover") : []);
  const walkLeftName = (i) => WALK_LEFT_AR[i] || ((WALK_POINTS.find((p) => p.id === ITEMS[i].point) || {}).name_ar) || i;
  function walkClose(seat = true, tell = true) {
    if (!S.walkUI || !S.walkUI.isOpen) return false;
    S.walkUI.close();
    syncCoachShown();
    if (seat) S.extcam.setMode("cockpit");
    syncCtl();   // the debrief opened over a walk-around keeps the controls off (P6C-1)
    camChanged();
    syncWalkBtn();
    const left = walkLeft();
    if (S.mis && missionBoard(tell)) return true;   // a mission's walk-around done: the pilot boards (the toast is the mission's)
    if (tell && left.length && !S.crash) S.ui.toast([WALK_LEFT_TXT, left.map(walkLeftName).join("، ")], TOAST_MS * 2);
    return true;
  }
  function syncWalkBtn() {
    const b = app.querySelector("[data-walk]");
    if (!b) return;
    const open = !!(S.walkUI && S.walkUI.isOpen), can = open || walkAllowed();
    if (b.disabled === can) { b.disabled = !can; b.querySelector("[data-why]").hidden = can; }
    if (b.getAttribute("aria-pressed") !== String(open)) b.setAttribute("aria-pressed", String(open));
    const n = open ? 0 : walkLeft().length, was = b.dataset.left || "";
    if (was !== (n ? String(n) : "")) {
      if (n) b.dataset.left = String(n); else delete b.dataset.left;
      b.querySelector("[data-name]").textContent = n ? `${WALK_BTN_AR}: ${WALK_LEFT_TXT}${nf.format(n)}` : WALK_BTN_AR;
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
    const E = loop.env || {}, t = loop.clock;   // the clock that runs while the aircraft is held too: the radio is heard in every view
    if (!force && t - S.radioCtxAt < 0.5 && t >= S.radioCtxAt) return;
    S.radioCtxAt = t;
    const wind = Number.isFinite(E.wind_kt) && Number.isFinite(E.wind_dir) ? { dir_deg: E.wind_dir, kt: E.wind_kt } : null;   // the flight model's wind (none: calm)
    S.radio.setContext({ x_m: E.x_m, z_m: E.z_m, onGround: E.onGround !== false, towerOpen: S.towerOpen, wind });
  }
  function radioTick() {
    const t = loop.clock, av = sys.out.av || {};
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
    const el = S.radioEl, say = el.querySelector(".fl-radio-say"), tx = el.querySelector(".fl-radio-tx"), ar = el.querySelector(".fl-radio-ar"), end = ar && ar.getClientRects().length ? ar : say;   // the Arabic meaning is not drawn in English (review EN-2)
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
    if (!PAID) { openOver("lock", "الراديو"); return false; }
    if (small()) setDrawer(false, false);
    if (S.walkUI && S.walkUI.isOpen) walkClose();
    S.ui.closeSheet(); S.ui.closeCard(); closeSettings(); hushToasts();   // the news told before the card opened are not read over it (ق203)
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
    if (focusBtn) try { (S.view === "fly" ? S.ph.el.querySelector('[data-b="radio"]') : S.drawer ? app.querySelector("[data-radio]") : drawerBtn).focus({ preventScroll: true }); } catch {}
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
  const coachEl = app.querySelector(".fl-coach"), mPanelEl = app.querySelector(".fl-mpanel");
  const mOn = () => !!(S.mis && S.hook.mission.runner);
  const factFmt = (s) => factHTML(s, FACTS, P);
  const ctlLabel = (item) => { const c = byId.get(ITEM_CTL.get(item)); return c && c.name_ar ? bidi(c.name_ar) : ""; };
  function missionDrain() { if (!mOn()) return; for (const e of S.hook.mission.events()) missionEvent(e); }
  function missionEvent(e) {
    S.mlog.push(e); if (S.mlog.length > MLOG_KEEP) S.mlog.splice(0, S.mlog.length - MLOG_KEEP);
    if (e.src === "assist" && e.kind === "coach") { S.coachN++; S.coach = { line: e, n: S.coachN, until: performance.now() + COACH_MS }; return; }
    if (e.src !== "mission") return;
    if (e.kind === "refused") { const w = REFUSE_AR[e.why]; if (w && !S.crash) S.ui.toast([w], TOAST_MS); }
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
    else S.ui.toast(["الجولة لم تكتمل: ", { ltr: `${r.marked}/${r.total}` }, " نقطة. أكملها من زر الإيقاف: «الجولة حول الطائرة»"], TOAST_MS * 2);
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
      saved = { ok: !!(r.summary.ok || r.log.ok), stamp: !!(r.entry && r.entry.stamp), text: notSavedText(r) };
    } catch { saved = { ok: false, stamp: false }; }
    const i = MIS.findIndex((m) => m.id === S.mis.id), nx = i >= 0 ? MIS[i + 1] : null;
    S.db = { kind: "mission", step: "self", self: null, result: e.result || null, logbook: lb, saved, next: nx && isOpen(nx.id) ? nx : null };
    loop.pause(); endHold();
    syncCtl();
    if (S.walkUI && S.walkUI.isOpen) walkClose(true, false);
    if (S.radioOpen) radioClose(false);
    S.ui.closeSheet(); S.ui.closeCard(); closeSettings(); setDrawer(false, false); S.map.close(); hushToasts();
    S.coach = null;
    dbEl.setAttribute("role", "dialog"); dbEl.setAttribute("aria-labelledby", "flDbT");
    dbPaint();
    dbEl.hidden = false;
    syncInert(); syncTurn();
    dbFocus();
    S.dirty = true; flyChrome();
  }
  function dbPaint() {
    const d = S.db;
    if (!d || d.kind !== "mission") return;
    dbEl.querySelector(".fl-db-box").innerHTML = debriefHTML({ def: S.mis, result: d.result, step: d.step, self: d.self, texts: GAME.texts, P, saved: d.saved, next: d.next, mfd: GAME.mfd });
  }
  function dbFocus() { try { const hd = dbEl.querySelector("#flDbT"); hd.tabIndex = -1; hd.focus({ preventScroll: true }); } catch {} }
  // a button of the cards at a flight's end: endcard.js's own (data-end), else the debrief's: the self-assessment first, then «أعد
  // المهمة» (the next attempt here, no reload), «المهمة التالية» (its briefing), «دفتر الطيار» and the way back to the mission's tab
  function dbClick(e) {
    const b = e.target.closest("button");
    if (!b || !(S.db || S.crash) || !dbEl.contains(b)) return;
    if (b.dataset.end) { endClick(b.dataset.end); return; }
    if (!S.db || S.db.kind !== "mission") return;
    if (b.dataset.self) { S.db.self = b.dataset.self; S.db.step = "result"; dbPaint(); dbFocus(); return; }
    if ("dbAgain" in b.dataset) { restartFly(); return; }
    if (b.dataset.dbNext) { exitPlay({ name: "brief", arg: b.dataset.dbNext }); return; }
    if ("dbLog" in b.dataset) { exitPlay({ name: "logbook", arg: null }); return; }
    if ("dbLeave" in b.dataset) exitPlay({ name: tabOfMission(S.mis.id), arg: null });
  }
  // «خذني إليه» (ق173): the mission counts an aid (sim/mission.js takeMe), the camera goes to the item's control in the seat, its
  // card opens, it is highlighted
  function missionTake() {
    if (!mOn() || S.db || S.crash) return null;
    const c = S.hook.mission.takeMe();
    if (!c || !c.control || !byId.has(c.control)) return c;
    if (S.walkUI && S.walkUI.isOpen) walkClose(true, false);
    toSeat();
    const z = zoomsOf([c.control]);
    if (z.length) z[0].fn(); else { try { rig.focus([c.control]); } catch {} relayoutHits(); }
    S.selected = c.control; S.lit = [];
    try { S.ctl.closeSheet(); S.ui.card(c.control, sys); placeDock(); } catch {}
    try { cockpit.setHighlight([c.control], "select"); } catch {}
    S.mPaintAt = 0; S.dirty = true;
    return c;
  }
  // the play screen's line (the phase, and the item the pilot is on or what ends the phase) with the student's own button for an item no
  // switch ticks; the lists in the drawer; the coach's line: each rewritten only when what it shows changed
  function missionPaint() {
    const M = S.hook.mission, st = M.state(), cur = st.over ? null : M.current();
    const walking = !!(S.walkUI && S.walkUI.isOpen), ws = walking ? S.walk.state() : null;
    const take = !!(cur && cur.control) && !walking && st.aid_level !== "none" && !(S.mis.aids && S.mis.aids.take_me === false);
    // what ends this phase (ق197): in the bar when no checklist item waits there, always in the panel
    const gdef = misById.get(st.id), g = st.over || !gdef ? null : goalOf({ def: gdef, P, ctx: ctxOf(gdef), phase: st.phase, phases: st.phases });
    const goalHTML = g ? `<span class="fl-goal" data-en="${esc(g[1])}">${g[0]}</span>` : "";
    const ck = M.runner.checklist, open = ck.openLists();
    const row = cur && !walking ? (ck.state(cur.list).items.find((x) => x.id === cur.item) || {}) : {};
    const put = cur || st.over ? null : putBack(st);   // the securing's last things have no switch and no list: the button says and does them
    const tick = put && !walking ? INSTALL_AR[put] : cur && !walking && !row.done && (!cur.auto || row.preset) ? (row.preset ? "أكّد" : "تم") : null;
    const topSig = JSON.stringify([st.phase, cur && cur.item, take, tick, ws && ws.marked, !!GAME.mfd]);
    if (topSig !== S.mTopSig) {
      S.mTopSig = topSig;
      S.goal = { objective: topHTML({ phase: st.phase, itemHtml: itemHTML(cur, { texts: GAME.mfd, byId, fmt: factFmt }) || goalHTML, walk: ws ? { marked: ws.marked, total: ws.total } : null }), tick, take };
    }
    const lists = open.filter((l) => /^em_/.test(l)).reverse().concat(open.filter((l) => !/^em_/.test(l))).map((l) => ck.state(l));
    const inst = installs(st);
    const pSig = JSON.stringify([st.phase, st.phases, lists.map((s) => [s.id, s.cursor, s.current, s.items.map((x) => `${+x.done}${+!!x.skipped}${+!!x.ooo}${+!!x.preset}`).join("")]), inst.map((x) => st.walk.installed.includes(x)), !!GAME.mfd]);
    if (pSig !== S.mPanelSig) {
      S.mPanelSig = pSig;
      const a = document.activeElement, keep = a && mPanelEl.contains(a) ? (a.dataset.tick ? `[data-tick="${a.dataset.tick}"]` : a.dataset.install ? `[data-install="${a.dataset.install}"]` : "mrestart" in a.dataset ? "[data-mrestart]" : null) : null;
      const instHTML = inst.length ? `<div class="fl-mp-inst"><h4 class="fl-chk-t">قبل أن تترك الطائرة</h4>${inst.map((x) => (st.walk.installed.includes(x) ? `<p class="fl-mp-done"><span aria-hidden="true">✓</span> ${esc(INSTALL_AR[x] || x)}</p>` : `<button type="button" class="btn ghost" data-install="${esc(x)}">${esc(INSTALL_AR[x] || x)}</button>`)).join("")}</div>` : "";
      mPanelEl.innerHTML = `${progressHTML(st)}${goalHTML ? `<p class="fl-mp-prog" data-goal>${goalHTML}</p>` : ""}${lists.length ? missionListsHTML(lists, { texts: GAME.mfd, label: ctlLabel, name: (id) => listName(GAME.mfd, id), facts: FACTS, values: P }) : '<p class="muted fl-mp-none">لا قائمة مفتوحة في هذه المرحلة.</p>'}${instHTML}<div class="fl-mp-btns"><button type="button" class="btn ghost" data-mrestart data-en="Restart the mission">ابدأ المهمة من جديد</button></div>`;
      if (keep) try { (mPanelEl.querySelector(keep) || mPanelEl.querySelector("[data-tick], [data-install]") || app.querySelector("[data-panel-x]")).focus({ preventScroll: true }); } catch {}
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
    if (S.wantWalk && S.view === "fly" && !S.over && !S.db && !S.crash && walkAllowed()) { S.wantWalk = false; if (S.hook.mission.active && S.hook.mission.state().phase === "preflight") walkOpen(); }
    if (now - S.mPaintAt >= MPAINT_MS) { S.mPaintAt = now; missionPaint(); }
  }
  function missionClick(e) {
    const b = e.target.closest("button");
    if (!b || !mOn()) return;
    const M = S.hook.mission;
    if (loop.held && (b.dataset.tick || b.dataset.install)) { S.ui.toast(["المهمة واقفة: اضغط «كمّل الطيران»"], TOAST_MS); return; }
    if (b.dataset.tick) { if (M.active) M.tick(b.dataset.tick, "hand"); }
    else if (b.dataset.install) { if (M.active) M.install(b.dataset.install); }
    else if ("mrestart" in b.dataset) { restartFly(); return; }
    else return;
    missionDrain();
    S.mPaintAt = 0;
  }
  // the student's own button under the line («تم», «أكّد»): the item it stands for
  function missionTick() {
    if (!mOn() || S.db || S.crash || !S.hook.mission.active) return;
    const c = S.hook.mission.current();
    if (c) S.hook.mission.tick(c.item, "hand"); else { const p = putBack(S.hook.mission.state()); if (p) S.hook.mission.install(p); }
    missionDrain(); S.mPaintAt = 0; missionPaint(); S.ui.feedback();
  }
  // what the aircraft gets back when it is secured (the chocks, the pitot cover), and the next of it
  function installs(st) { return st.phase === "secure" ? (MISSIONS.walkaround && MISSIONS.walkaround.install) || [] : []; }
  function putBack(st) { return installs(st).find((x) => !st.walk.installed.includes(x)) || null; }
  on(mPanelEl, "click", missionClick);
  on(dbEl, "click", dbClick);
  S.mlog = []; S.coach = null; S.coachN = 0; S.coachSig = null; S.mTopSig = ""; S.mPanelSig = ""; S.mPaintAt = 0; S.wantWalk = false; S.goal = null;
  S.missionTake = missionTake; S.missionPaint = () => { S.mTopSig = ""; S.mPanelSig = ""; S.coachSig = null; missionPaint(); };
  S.missionDrain = missionDrain; S.dbClick = dbClick;
  // a mission chosen: its level of help, its attempt, and the subscriber's texts of the game (the briefing's, the coach's, the
  // debrief's tip, the lists' lines), asked once
  function missionTexts(def, attempt, aids) {
    const lv = (def.aids && def.aids.levels) || ["all", "some", "none"], want = aids || store2.get().aids;
    S.aids = lv.includes(want) ? want : lv[0];
    S.attempt = Number.isInteger(attempt) && attempt > 0 ? attempt : attemptOf(def.id);
    if (!GAME.texts || !GAME.mfd) gameTexts().then(() => { if (C === S) { S.mTopSig = ""; S.mPanelSig = ""; S.coachSig = null; if (S.db) dbPaint(); } });
  }
  // free flight's logbook entry (ق176): the flight's clock from its start, when the engine ran or the aircraft flew (nothing for a
  // start that did neither). freeLogSave: whenever the student may not come back to this flight (the cockpit out of sight, the page
  // closed) or reads the book; one flight is one entry, and gone on since it is that entry changed. freeLogEnd: the flight is over
  // (another place, «أعد», the way out)
  const hobbsNow = () => { const e = sys.out.eng; return e && Number.isFinite(e.hobbs_h) ? e.hobbs_h : null; };
  function freeLogSave() {
    if (!S.ftimer) return null;
    const tm = S.ftimer.asOf(loop.t), E = loop.env || {};
    if (!(tm.hobbs_h > 0 || tm.air_s > 0)) return null;
    const f = { mission: "free", dep: S.fdep, arr: aptNear(Number(E.x_m) || 0, Number(E.z_m) || 0), times: tm, result: null, stamp: false }, sig = JSON.stringify(f), was = S.flog;
    if (was && was.sig === sig && !notSavedText(was.r)) return was.r;   // nothing flown since: not written again
    let r;
    try { r = BOOK.record({ date: new Date().toISOString(), ...f }, was && was.r); } catch { r = { summary: {}, log: {} }; }
    S.flog = { sig, r };
    return r;
  }
  function freeLogEnd() { const r = freeLogSave(); S.ftimer = S.flog = null; return r; }
  on(window, "pagehide", freeLogSave);
  {
    S.world = createWorld({ P, world: WORLD, ground: GROUND, quality, renderer, time: S.time });
    setTimeOfDay(S.time);
    // the frame budget (W10): the stage clock, the last frames' statistics, the adaptive pixel ratio, the ?perf=1 HUD
    S.clock = createStageClock(() => performance.now());
    S.stats = createFrameStats();
    S.gov = createDprGovernor({ cap: dprOf(S.settings.get().quality) });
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
    S.ctl = createControls({ root: stage, dock: dockEl, rig, P, controls: CONTROLS, sys: () => sys, settings: store2,
      set: (id, v) => { try { sys.set(id, v); } catch {} S.ctlSet = true; S.dirty = true; },
      onPause: togglePause, onCamera: () => cycleCam(), onSheet: (open) => { if (open) { closeSettings(); S.ui.closeCard(); } placeDock(); },
      onTuck: (t) => { if (rig.setBare) rig.setBare(t); S.relayout = true; S.dirty = true; }, onActed: () => { S.quiet = false; } });   // ق162: a gamepad-only player acts too (review B-2)
    // the play screen's own buttons, its line and its pause card (playhud.js), and the game's map (map_view.js): out of sight until a
    // flight takes the screen (setView)
    S.ph = createPlayHud({ root: stage, onAct: act, desktop: !!(typeof matchMedia === "function" && matchMedia("(hover:hover) and (pointer:fine)").matches), hasFull: canFull() });
    S.ph.el.hidden = true;
    S.map = createMapView({ root: stage, world: WORLD, P, onClose: () => { S.dirty = true; flyChrome(); } });
    S.off.push(() => { S.ph.destroy(); S.map.destroy(); });
    S.setEdge = setEdge; S.act = act;
    setEdge();
    // the page's own keys while a flight has the screen; the flight's are controls.js, and the pause card has its own while it shows
    on(window, "keydown", (e) => {
      if (S.view !== "fly" || S.over || S.crash || S.db || S.turn || S.hidden || e.defaultPrevented || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.target && e.target.closest && e.target.closest("input, select, textarea, [contenteditable]")) return;
      const a = { KeyM: "map", KeyR: "radio", KeyH: "hide", KeyF: "full" }[e.code];
      if (!a || (loop.paused && a !== "full")) return;
      e.preventDefault(); act(a);
    });
    // the cameras (ق141): the cockpit's eye and its presets, then the chase camera, then the tower's (extcam.js); the outside model
    // (exterior.js, 180–320 ms to build) is made the first time a camera leaves the seat
    S.extcam = createExtCam(P, { world: WORLD, heightAt: (x, z) => GROUND.height(x, z), reducedMotion: !!(RM && RM.matches) });
    S.ext = null;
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
      syncSound(); placeMap();
      const box = S.setForm && S.setForm.el.elements.namedItem("muted");   // the sound button changed it: the open form follows
      if (box && box.checked !== !!st.muted) box.checked = !!st.muted;
      const q = qualityOf(st.quality);
      const cap = dprOf(st.quality);
      if (cap !== S.gov.state().cap) { S.gov.reset(cap); setDpr(S.gov.dpr); S.restOff = false; S.restSlow = 0; }
      if (q !== S.quality) setQuality(q);
      if (st.time !== S.time) setTimeOfDay(st.time);
    }));
    on(app.querySelector("[data-snd]"), "click", () => store2.set({ muted: !store2.get().muted }));
    on(app.querySelector("[data-set]"), "click", () => (S.setForm ? closeSettings() : openSettings()));
    syncSound();
    // the place's start (and «أعد»): fresh systems of that start, the hook's teleport, the chocks out, the parking brake (freeflight.js)
    S.start = () => {
      const bad = notSavedText(freeLogEnd());   // the free flight before it goes into the logbook
      if (bad) { logMsg = bad; S.ui.toast([bad], TOAST_MS * 2); }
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
        S.walkOwn = true;
        S.hook.wind(windOf(P, FREE_WX, hdgOfEnd(HOME_END)));   // the student's choice (tabs.js), calm at first, whatever a mission's wind was before it
        applyStart({ hook: S.hook, loop, makeSys: (st, env) => mkSys(variant, st, env), onSys: adoptSys }, S.fly);
        const E = loop.env || {};
        S.ftimer = BOOK.timer({ t: loop.t, onGround: E.onGround !== false, hobbs_h: hobbsNow() });
        S.fdep = aptNear(Number(E.x_m) || 0, Number(E.z_m) || 0);
      }
      // the end of the flight (sim/landing.js, ق264), and a free flight's engine failure, armed until the height the mission of it uses
      const E1 = loop.env || {};
      S.land = createLandingWatch({ P, world: WORLD, t: loop.t, onGround: E1.onGround !== false }); S.landed = null;
      S.failArm = !S.mis && FREE_WX.fail === "engine" && !S.fly.air;
      S.goal = null;
      nightLights(loop.sys, S.time, P.v("ck.night_dim"));   // the panel's own lights, at dusk and at night (ق245)
      S.quiet = true;   // ق162: no annunciation toast until the player acts (a tap, a click or a key on the scene, or the gamepad)
      S.fdmBuf.length = 0;
      if (S.slow) S.slow.reset();
      S.relayout = true; S.dirty = true;
    };
    // moving between the views, the lists and a control's card is no act of the pilot: only a control moved (input) or the flight's own
    const acted = (e) => { if (S.view === "fly" && !(e.target && e.target.closest && e.target.closest(".fl-bar, .fl-panel, .fl-over, .fl-mstack, .fl-sbtns, .fl-ph, .fl-map"))) S.quiet = false; };
    on(document, "pointerdown", acted, true); on(document, "keydown", acted, true);
  }

  // ---- size, visibility, context loss, font
  function resized() {
    if (!stage.clientWidth || !stage.clientHeight) return;   // the app's frame out of sight has no size: the scene keeps its own
    setEdge(); if (S.view) syncTurn();
    const s = size();
    if (s.w === w && s.h === h) return;
    w = s.w; h = s.h;
    renderer.setSize(w, h, false);
    rig.setViewport(w, h);
    placeDock();
    S.map.resize(w, h); placeMap();
    S.relayout = true; S.dirty = true;
  }
  const ro = new ResizeObserver(resized);
  if (UPRIGHT && UPRIGHT.addEventListener) on(UPRIGHT, "change", () => { if (S.view) syncTurn(); });
  for (const t of ["fullscreenchange", "webkitfullscreenchange"]) on(document, t, () => { if (!EMBED) S.full = fullNow(); flyChrome(); });
  ro.observe(stage);
  S.off.push(() => ro.disconnect());
  on(document, "visibilitychange", () => {
    if (document.hidden) { cancelAnimationFrame(S.raf); S.raf = 0; endHold(); if (S.view === "fly" && !loop.paused) { setPaused(true); S.pagePause = true; } S.slow.reset(); freeLogSave(); }   // in flight: paused, the player resumes (ق147); a phone may close a hidden page without a word
    else if (S.hidden) quietAudio(true);   // the tab is back, the app's frame is not
    else if (!S.raf && C === S) { S.last = performance.now(); S.drewLast = false; S.raf = requestAnimationFrame(frame); }
  });
  on(canvas, "webglcontextlost", (e) => { e.preventDefault(); if (C === S) leave({ lost: true }); });
  try { Promise.all([document.fonts?.load('500 16px "IBM Plex Mono"'), document.fonts?.load('600 16px "IBM Plex Sans Arabic"', "PFD 1")]).then(() => { if (C === S) { cockpit.repaint(); S.dirty = true; } }, () => {}); } catch {}   // the panel's words (panelpaint.js FONT)

  // ---- variant: the systems keep their state (serialize → a new sys of the other variant → restore)
  function setVariant(v) {
    if (!VARIANTS.includes(v) || v === variant || C !== S) return;
    S.grab.cancel();
    variant = v; store.set(VAR_KEY, v);
    const sel = app.querySelector("[data-var]"); if (sel.value !== v) sel.value = v;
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
  S.cycleCam = cycleCam; S.setTimeOfDay = setTimeOfDay; S.again = again;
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
    if (S.quiet) return false;   // ق162: a flight start's own annunciations (LOW VOLTS at idle) are not news: the PFD shows them
    const o = sys.out, pw = o.pwr || {};
    if (!pw.pfd && !pw.mfd) return false;
    if (name === "LOW VACUUM" && fdm.env().onGround && !(o.eng && o.eng.running)) return false;
    return true;
  };
  // The toast on show keeps its parts: an annunciation that goes off while it shows leaves it (the engine started: OIL PRESSURE
  // and LOW VOLTS go off, the toast told at master ON no longer lists them), and a toast left with nothing goes.
  // Over the crash screen, a debrief and a list no system toast shows (ق162): the one on show goes when they open, and the news
  // that come while they show are not told.
  const TOAST_MS = 2600;
  function hushToasts() { told = null; S.ui.toast([]); }
  const showTold = () => {
    const parts = told.names.length ? [...told.msgs, ["تنبيه: ", { ltr: told.names }]] : told.msgs;   // the annunciations' own (Latin) names, one Latin list «A, B»
    if (!parts.length) { told = null; S.ui.toast([]); return; }
    S.ui.toast(parts.flatMap((m, i) => (i ? [" · ", ...m] : m)), Math.max(0, Math.round(told.until - performance.now())));   // all the news in one toast
  };
  function toasts(events, extra = []) {   // extra: the flight model's toasts in flight (flyNews), already parts
    if (S.crash || S.db || S.over) { if (told) hushToasts(); return; }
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
  function snap() {
    const o = sys.out, pw = o.pwr || {}, nav = o.nav || {};
    // the paid modes «محاكاة» and «أعطال» draw their sliders' flight while the aircraft is held on the ground (ق116); in flight never:
    // the displays show the aircraft flying (review F1 of the free-flight core; syncLive above: then simView is null)
    const sv = PAID && (S.modes.name === "sim" || S.modes.name === "fail") ? S.modes.state().simView : null;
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
    S.hits.layout(f ? spread(r.filter((x) => f.includes(x.id))) : r);
    S.seatOld = true;
  }
  // the world is drawn first and the cockpit over it (world.js renderLayered: the outside shows through the windshield and the side
  // windows)
  function render() {
    if (!S.lastView || S.lastView.drawCockpit) S.draw = renderLayered(renderer, S.world, scene, camera);
    else {   // a chase or tower view (or the move between): the world and the outside model only
      renderer.autoClear = true;
      S.world.render(renderer);
      const r = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
      S.draw = { ...r, world: r };
    }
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
    if (cockpit.setSun(kin)) S.dirty = true;   // the sun moves over the cabin as the aircraft turns
    const v = S.extcam.update(dt, { kin, cockpitPose: { eye: pose.eye, quat: pose.quat, fov: camera.fov }, viewport: { w, h } });
    const E = loop.env, W = S.skyWind || (S.skyWind = { dir_deg: 0, kt: 0 });   // the wind sock's wind, one object for every frame
    W.dir_deg = Number.isFinite(E.wind_dir) ? E.wind_dir : 0; W.kt = Number.isFinite(E.wind_kt) ? E.wind_kt : 0;
    S.world.update(v.eye, dt, { quat: v.quat, fov: v.fov, aspect: w / h, viewportH: h, near: v.near, kin, wind: W, t: RM && RM.matches ? 0 : kin.t });   // kin: the aircraft's shadow
    rig.lens?.(S.world.camera, !!v.drawCockpit);   // the outside through the same lens as the cockpit (camera.js)
    if (v.showExterior) ensureExt();
    if (S.ext) {
      S.ext.setVisible(!!v.showExterior);
      if (v.showExterior) {
        const g = fdm.detail().gear || {};
        S.ext.update({ t: kin.t, dt, kin, origin: S.world.origin, inp: extInputs(sys.out, loop.servo, { nose_deg: g.nose_deg }), wheels: g.wheels });
      }
    }
    S.noseMoved = v.drawCockpit && nose.update({ dt: loop.paused ? 0 : dt, kin, out: sys.out, servo: loop.servo });   // the aircraft seen from the seat
    if (S.walkUI && v.showExterior) S.walkUI.frame(v, kin, { w, h });   // the walk-around's markers and the covers on the model
    S.lastView = v;
    return v;
  }
  // the words over the scene never lie on the runway (ق201): in the pilot's eye they take the taller of its two empty rooms,
  // the sky over the horizon or the glareshield under the windshield (place.js stripRoom), there between the touch controls beside it;
  // elsewhere the top. Nor on a display: words too tall for their room are made smaller step by step, the least needed first (flight.css
  // [data-fit]); they are measured only when they or their room changed
  const wordsEl = app.querySelector(".fl-mstack");
  const wordsRo = new ResizeObserver(() => { S.wordsOld = true; });
  wordsRo.observe(wordsEl); S.off.push(() => wordsRo.disconnect());
  function placeWords() {
    const f = S.view === "fly" && S.extcam.mode === "cockpit" && rig.preset === "eye" && rig.fly;
    const s = f && f.pfd ? stripRoom(f, S.ctl.boxes()) : null; let y = s && s.h > f.horizon ? Math.round(f.glare) + (h > 480 ? 6 : 2) : null;
    // in play the top of the stage is the line's and its buttons' (playhud.js): the words that go up there stand under them
    const top = S.view !== "fly" ? 8 : S.edge.t + 58 + (S.goal && S.extcam.mode !== "cockpit" ? 34 : 0), m = S.view === "fly" && S.map.box;
    // the middle of the stage, as wide as the controls on both sides leave it; between controls of one side only, or beside the
    // mixture's open sheet, what is left of the strip (nothing of them when that is too narrow to read: they come back with its close)
    let a = 8, b = 8, off = false;
    if (y != null) {
      const d = dockAt && dockAt.room && dockAt.y < s.y + s.h && dockAt.x < s.x + s.w && dockAt.x + dockAt.w > s.x ? dockAt : null;
      let l = s.x, r = w - s.x - s.w;
      if (d) { if (d.x - l > w - r - d.x - d.w) r = w - d.x; else l = d.x + d.w; off = w - r - l < 180; }
      if (!d && !f.tight) l = r = Math.max(l, r);
      if (S.standFor !== f) { S.standFor = f; S.stand = standOf(f, cockpit.layout.onGlare); }   // and never on the compass
      // the state's two short words fit in a narrow place beside it; a mission's words, a hint or a notice want more
      const long = wordsEl.querySelector(":scope > :is(.fl-coach,.fl-shint,.fl-toast[data-on]):not([hidden])");
      const q = besideStand({ x: l, w: w - r - l }, S.stand, long ? undefined : 150); l = q.x; r = w - q.x - q.w;
      a = l + 8; b = r + 8;
    }
    // held, from the seat: the hint's card beside the compass and the indicator, placed anew with the stage's size (not while the view turns)
    let side = null;
    if (y == null && S.view !== "fly" && rig.preset === "eye" && !hintEl.hidden) {
      const k = `${w}x${h}`;
      if (S.heldAt !== k && !rig.moving) {
        S.heldAt = k;
        const q = S.rects().filter((r) => r.visible && cockpit.layout.onGlare[r.id]), x = Math.min(...q.map((r) => r.x));
        S.heldSide = q.length ? heldWords(w, { x, w: Math.max(...q.map((r) => r.x + r.w)) - x }) : null;
      }
      side = S.heldSide; if (side) ({ a, b } = side);
    }
    wordsEl.classList.toggle("off", off);
    if (m && m.y < (y ?? top) + 60 && m.y + m.h > (y ?? top)) a = Math.max(a, m.x + m.w + 8);   // beside the open map
    const sig = y == null && !side && top === 8 && a === 8 ? "" : `${y ?? top}px ${Math.round(b)}px ${Math.round(a)}px`, room = y != null ? s.y + s.h - y : f ? f.horizon - top : null;
    if (sig !== S.wordsAt) {
      S.wordsAt = sig; S.wordsOld = true;
      const [at, start, end] = sig.split(" ");
      for (const [k, v] of [["--words", at], ["--words-a", start], ["--words-b", end]]) if (v) wordsEl.style.setProperty(k, v); else wordsEl.style.removeProperty(k);
    }
    if (room !== S.wordsH) { S.wordsH = room; S.wordsOld = true; }
    if (!S.wordsOld) return;
    S.wordsOld = false;
    for (const v of room == null ? [""] : ["", "chip", "chip snug", "chip snug slow", "chip snug slow alone"]) {
      if (v) wordsEl.dataset.fit = v; else delete wordsEl.dataset.fit;
      if (room == null || wordsEl.offsetHeight <= room) break;
    }
  }
  // the small HTML over the scene, written only when it changes: the walk-around's button, the hint, the state chip; the play screen's buttons
  function flyChrome() {
    if (S.walkUI) { if (S.walkUI.isOpen && !walkAllowed()) walkClose(); applyWalk(); syncWalkBtn(); }
    const slow = S.view === "fly" && !!S.slow.slow && !S.crash;
    if (slow !== S.slowShown) { S.slowShown = slow; app.querySelector("[data-slow]").hidden = !slow; }
    paintHint(); if (S.view === "fly") playChrome(); placeWords();
    const seat = S.extcam.mode === "cockpit" && (rig.preset !== "eye" || rig.zoomed > 1) && !S.drawer && !S.over;
    if (seatBtn.hidden === seat) { seatBtn.hidden = !seat; S.seatOld = seat; }
    if (seat && S.seatOld && !rig.moving) {   // in the held views it stands at the foot, where it covers the least of what was enlarged
      S.seatOld = false;
      const dx = S.view === "fly" ? 0 : Math.round(footSpot({ w, h, bw: seatBtn.offsetWidth, bh: seatBtn.offsetHeight, rects: S.rects().filter((r) => r.visible && byId.get(r.id).type !== "display") }));
      seatBtn.style.translate = dx ? `${dx}px` : "";
    }
    const E = loop.env || {};
    const parts = stateParts({ crashed: !!S.crash, held: S.view !== "fly", paused: loop.paused, onGround: !!E.onGround, park: sys.sw["ctl.park"] === "SET" });
    const sig = `${partsText(parts)}|${S.view}`;
    if (sig === S.chip) return;
    S.chip = sig;
    chipEl.innerHTML = partsHTML(parts, esc); chipEl.hidden = !parts.length;
  }
  // ---- the play screen (contract §5): how things stand, told to its overlay and to the map once a frame (they write what changed)
  function playChrome() {
    const cam = S.extcam.mode, walking = !!(S.walkUI && S.walkUI.isOpen), E = loop.env || {}, o = sys.out || {}, set = store2.get(), g = S.mis && S.goal, f = cam === "cockpit" && rig.preset === "eye" && rig.fly;
    if (f && S.standOf !== f) { S.standOf = f; S.standBox = standOf(f, cockpit.layout.onGlare); S.aim = aimX(f); }
    S.ph.set({ paused: loop.paused, cam, camName: CAM_AR[cam], radioOpen: !!S.radioOpen, mapOpen: S.map.isOpen, hidden: S.bare, full: S.full || (EMBED && FULL), muted: !!set.muted, canWalk: walkAllowed(), hasList: !!S.mis, mission: !!S.mis, what: S.mis ? missionName(P, S.mis)[2] : S.fly && S.fly.title ? partsHTML(S.fly.title, esc) : "",
      objective: g ? g.objective : null, tick: g && !walking ? g.tick : null, take: !!(g && g.take && !walking),
      read: cam === "cockpit" || walking ? null : { ias_kt: loop.ad ? loop.ad.adc.ias_kt : Number(E.kcas) || 0, alt_ft: indicatedAlt(loop.ad ? loop.ad.adc.palt_ft : Number(E.palt_ft) || 0, (o.nav || {}).baro_inhg), hdg_deg: Number(E.hdg_deg) || 0, rpm: (o.eng || {}).rpm || 0, flaps: Number(o.flaps_deg) || 0 },
      edge: S.edge, turn: S.turn, card: S.setForm || S.drawer || walking || S.over || S.crash || S.db ? false : null, aim: f ? S.aim : null, stand: f ? S.standBox : null, invert: !!set.invertPitch, alpha: set.btnAlpha });
    if (!S.map.isOpen) return;
    const legs = ((o.av && o.av.mfd && o.av.mfd.fpl) || {}).legs, d = S.mis, dep = d && d.dep && d.dep.apt, arr = d && d.arr && d.arr.apt;
    S.map.update({ x_m: Number(E.x_m) || 0, z_m: Number(E.z_m) || 0, hdg_deg: Number(E.hdg_deg) || 0, trk_deg: Number(E.trk_deg) || 0, route: legs && legs.length ? legs : dep && arr && dep !== arr ? S.mapRoute || (S.mapRoute = [{ apt: dep }, { apt: arr }]) : null, pattern: S.mapPattern });
  }
  // the map's place: never over the yoke's pad, the throttle, a display, nor the runway's end (map_view.js)
  function placeMap() {
    if (!S.map || !S.map.isOpen) return;
    const z = S.ctl.boxes(), f = S.extcam.mode === "cockpit" && rig.fly;
    S.map.place({ edge: S.edge, aim: f ? aimX(f) : null, keep: [z.yoke, z.throttle, f ? f.pfd : S.ph.boxes().read].filter(Boolean), soft: [z.lock, z.more].filter(Boolean) });
  }
  // the screen's safe area: told by the app, else read from the page's own (flight.css .fl-safe)
  function setEdge() {
    let q = EDGE_TOLD;
    if (!q) { const c = getComputedStyle(app.querySelector(".fl-safe")), px = (k) => parseFloat(c[k]) || 0; q = { t: px("paddingTop"), r: px("paddingRight"), b: px("paddingBottom"), l: px("paddingLeft") }; }
    if (["t", "r", "b", "l"].every((k) => S.edge[k] === q[k]) && app.style.getPropertyValue("--et")) return;
    S.edge = { t: q.t || 0, r: q.r || 0, b: q.b || 0, l: q.l || 0 };
    for (const k in S.edge) { app.style.setProperty(`--e${k}`, `${S.edge[k]}px`); if (EDGE_TOLD) app.style.setProperty(`--s${k}`, `${S.edge[k]}px`); }   // flight.css: the drawer in play; the frame itself
    if (S.view === "fly") { S.ctl.setPlay(true, S.edge); placeMap(); S.relayout = true; S.dirty = true; }
  }
  // the browser's full screen: asked of the app around the frame (it asks for its own element), else for this page itself. Refused: nothing changes
  function canFull() { try { const d = EMBED && window.parent !== window ? window.parent.document : document; return !!(d.fullscreenEnabled || d.webkitFullscreenEnabled); } catch { return EMBED; } }
  const fullNow = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  function askFull(on) {
    if (EMBED) { post("full", { on }); return; }
    try { const p = on ? (app.requestFullscreen || app.webkitRequestFullscreen).call(app, { navigationUI: "hide" }) : fullNow() ? (document.exitFullscreen || document.webkitExitFullscreen).call(document) : null; if (p && p.catch) p.catch(() => {}); } catch {}
  }
  // one button hides the others and the touch controls with them; the 3D cockpit's own go on working
  function setBare(v) { S.bare = !!v; S.ctl.setBare(S.bare); if (S.bare) S.map.close(); S.dirty = true; flyChrome(); }
  // a button of the play screen, or its key
  function act(a) {
    if (S.view !== "fly") return;
    if (a === "exit") exitPlay();
    else if (a === "pause") setPaused(true);
    else if (a === "resume") setPaused(false);
    else if (a === "cam") cycleCam();
    else if (a === "radio") { if (S.radioOpen) radioClose(false); else radioOpen(); }
    else if (a === "map") { S.map.toggle(); if (S.map.isOpen) { S.map.resize(w, h); placeMap(); } }
    else if (a === "hide") setBare(!S.bare);
    else if (a === "full") askFull(!(S.full || (EMBED && FULL)));
    else if (a === "walk") { setPaused(false); walkOpen(); }
    else if (a === "mute") store2.set({ muted: !store2.get().muted });
    else if (a === "settings") openSettings();
    else if (a === "list") setDrawer(true, false);
    else if (a === "restart") restartFly();
    else if (a === "tick") missionTick();
    else if (a === "take") missionTake();
    if (S.view === "fly") flyChrome();
  }
  // the frame, in the design's order: (1) the controls, (2) the fixed steps, (3) the systems' and the flight model's
  // news, (4) the modes, (5) the cameras and the world, (6) the displays (displays.tick: the PFD at most 15 times a second, the MFD at
  // most 10, never both in one frame) and the 3D cockpit, (7) the sound, (8) the render between the two last states, (9) the HTML
  // when it changed
  // the frame's stages are timed (perf.js STAGES; with ?perf=1 also as User Timing measures «fl:<stage>»)
  function lap(stage) {
    const d = S.clock.lap(stage);
    if (PERF_ON) try { performance.measure("fl:" + stage, { start: S.clock.at - d, end: S.clock.at }); } catch {}
  }
  function flyFrame(dt, now, intervalMs) {
    S.clock.start();
    const E0 = loop.env || {};
    // paused, the controls' own clocks stop with the flight (review F2): the auto-rudder would wind up on the frozen slip and a held
    // key would run the throttle or the trim; with dt 0 the springs, the key ramps and the integrator hold, while a drag (a
    // position, not a rate) and a gamepad's pause press still act
    S.grab.tick(S.view === "fly" && loop.paused ? 0 : dt);
    if (S.view === "fly") S.ctl.tick(loop.paused ? 0 : dt, { onGround: E0.onGround !== false, slip: loop.ad ? loop.ad.slip : 0, flightDt: loop.paused ? 0 : Math.min(dt, MAX_STEPS * STEP) });
    lap("input");
    const n = loop.advance(dt), still = loop.paused || loop.held;
    S.t = loop.clock;   // runs while the aircraft is held too: what blinks on the screens goes on blinking
    // the flight's pace against real time (the interval as measured, not capped): paused or held, nothing is behind
    if (still) S.slow.reset(); else S.slow.update(n * STEP, intervalMs / 1000);
    lap("sim");
    const all = loop.events(), sysEv = [], fdmEv = [];
    for (const e of all) (e.src === "fdm" ? fdmEv : sysEv).push(e);
    if (fdmEv.length) { S.fdmBuf.push(...fdmEv); if (S.fdmBuf.length > FDM_KEEP) S.fdmBuf.splice(0, S.fdmBuf.length - FDM_KEEP); }
    toasts(sysEv, flyNews(fdmEv));
    // a mission sees the frame's steps once (its phases, the lists, the scorer, the coach; a crash fails it), before the crash
    // screen; free flight's clock for the logbook counts the same events (ق176)
    if (n && S.mis && S.hook.mission.active) S.hook.mission.drive(fdmEv);
    if (n && S.ftimer) S.ftimer.update({ t: loop.t, hobbs_h: hobbsNow(), events: fdmEv });
    // the end of a flight: down, and standing for some seconds (sim/landing.js); a free flight's engine stops at its height
    const done = n && S.land ? S.land.update({ t: loop.t, onGround: (loop.env || {}).onGround !== false, gs_kt: (loop.env || {}).gs_kt, events: fdmEv }) : null;
    if (n && S.failArm && (loop.env || {}).onGround === false && loop.env.agl_ft >= FAIL_AGL_FT) { S.failArm = false; try { sys.fail("engine", true); } catch {} }
    if (fdm.crashed && !S.crash) showCrash(fdmEv.find((e) => e.kind === "crash"));
    else if (done && S.view === "fly" && !S.crash && !S.db) landed(done);
    if (S.radio) radioTick();   // the radio calls: a call ended, an answer due or heard (ق168)
    if (S.mis) missionFrame(now);
    lap("news");
    S.modes.tick(dt);
    lap("modes");
    const moving = rig.update(dt);
    const v = flyView(dt);
    if (still && !moving && v.tween == null && !S.grab.active) S.stillAt = S.stillAt || now; else S.stillAt = 0;
    S.rest = S.sharp || (!S.restOff && !!S.stillAt && now - S.stillAt >= REST_MS);
    setDpr(S.rest ? dprRest(S.settings.get().quality) : S.gov.dpr);
    lap("camera");
    // the displays and the 3D cockpit only while the camera is in the seat or on its way there (W10): outside, nothing of the
    // cockpit is drawn, and the screens repaint from their signatures when the camera comes back
    let changed = false;
    if (v.mode === "cockpit") {
      const flags = displays.tick(now, snap());
      cockpit.markDirty(flags);
      changed = cockpit.update(sys.sw, sys.out, { dt, held: sys.held, servo: loop.servo });
      if (Object.values(flags).some(Boolean)) changed = true;
    }
    lap("displays");
    const ys = JSON.stringify(MOVERS.map((k) => sys.sw[k] ?? null));
    if (ys !== S.yokeSig && now - S.hitsAt >= FLY_HITS_MS) { S.yokeSig = ys; S.relayout = true; }   // the keys on the yoke and the push-pull knobs move with it
    if (v.drawCockpit && (S.relayout || moving)) { relayoutHits(); S.hitsAt = now; }
    lap("hits");
    // (7) the sound: what each voice should do now (audio.js soundParams, the same drained events as the toasts); silent while paused
    if (S.audPaused !== loop.paused) { S.audPaused = loop.paused; S.audio.setPaused(loop.paused); }
    S.snd = soundParams(sys.out, { ...loop.env, t: loop.clock, horn: fdm.sens().horn, crashed: !!fdm.crashed }, all, S.snd, S.sndK);
    S.audio.update(S.snd);
    lap("sound");
    const draw = !still || S.dirty || changed || S.noseMoved || moving || v.tween != null || !v.drawCockpit || S.world.stats().pending > 0;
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
    if (drew && S.drewLast && intervalMs > 0) {
      if (!S.rest) setDpr(S.gov.update(intervalMs, intervalMs / 1000));
      else if (!S.sharp) { S.restSlow = intervalMs > REST_SLOW_MS ? (S.restSlow || 0) + 1 : 0; if (S.restSlow >= REST_SLOW_N) S.restOff = true; }
    }
    S.drewLast = drew;
    if (S.hud && now - S.hudAt >= PERF_HUD_MS) {
      S.hudAt = now;
      S.hud.textContent = hudLines(S.stats.summary(), { dpr: renderer.getPixelRatio(), cap: dprOf(S.settings.get().quality), cam: S.extcam.mode }).join("\n");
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
    flyFrame(dt, now, intervalMs);
  }
  S.snap = snap;
  S.render = () => {
    cockpit.update(sys.sw, sys.out, { dt: 0, held: sys.held, servo: loop.servo });
    flyView(0);
    render();
    return { ...S.draw };
  };
  S.relayoutHits = relayoutHits;
  S.rects = () => cockpit.screenRects(camera, w, h);

  S.onLeave = freeLogEnd;   // the way out of a free flight: its logbook entry (nothing for a mission)
  S.tabNow = tabNow; S.openTab = openTab; S.chrome = flyChrome;
  S.exitTab = () => (S.playFrom && S.playFrom.name !== "cockpit" ? tabOf(S.playFrom.name, S.playFrom.arg, FULL_ID) || "cockpit" : "cockpit");   // in play: the tab it goes back to
  S.openOver = openOver; S.closeOver = closeOver; S.setDrawer = setDrawer; S.setPaused = setPaused; S.pickView = pickView;
  // the first place and view, then the first picture
  setDrawer(!!(WIDE && WIDE.matches && store.get(DRAWER_KEY) === "1"), false);
  panelEl.hidden = !S.drawer; app.dataset.drawer = S.drawer ? "open" : "closed";
  app.querySelector(".fl-codeline").hidden = PAID || !GATED;
  if (view === "fly") S.playFrom = from || (mission ? { name: "brief", arg: mission } : { name: "free", arg: null });
  setPlace({ start, mission, attempt, aids }, view);
  setView(view);
  syncTab();
  if (push && !EMBED && NAV.hash !== S.hash) { NAV.push(S.hash); pushed = true; }
  relayoutHits();
  flyView(0); flyChrome();
  render();
  S.last = 0;
  if (!document.hidden) S.raf = requestAnimationFrame(frame);
  startMsg = logMsg = "";
  // a page opened by a link inside the app's frame has had no touch yet: the browser refuses it the focus there and logs an error
  if (navigator.userActivation?.hasBeenActive ?? true) try { (view === "fly" ? S.ph.el.querySelector('[data-b="pause"]') : tabBtns[0]).focus({ preventScroll: true }); } catch {}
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
  try { S.grab?.cancel(); } catch {}
  try { S.ctl?.destroy(); } catch {}
  try { S.setForm?.destroy(); } catch {}
  try { S.audio?.dispose(); } catch {}
  try { S.hits.destroy(); } catch {}
  try { S.ui.destroy(); } catch {}
  try { S.modes.destroy(); } catch {}
  try { S.rig.dispose(); } catch {}
  try { freeTable(S.renderer, [S.cockpit.group, S.ext && S.ext.group]); } catch {}
  try { S.cockpit.dispose(); } catch {}
  try { S.nose.dispose(); } catch {}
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
  // a mission goes back to its briefing (#mission-<id>), the rest to the start page
  if (!fromHistory && !EMBED && NAV.hash === S.hash) NAV.replace(S.back);
  pushed = false;
  // a mission lost over its debrief was graded already: the next attempt
  if (lost) noGL("lost", S.mis ? { view: S.view, mission: S.mis.id, attempt: S.db ? undefined : S.attempt, aids: S.aids } : { view: S.view, start: S.fly.id });
  else { renderStart(); try { (root.querySelector(S.mis ? "[data-go]" : S.view === "fly" ? `[data-fly="${S.fly.id}"]` : "[data-enter]") || root.querySelector("h2, [data-enter]")).focus({ preventScroll: true }); } catch {} }
  // the note is above the cards and the player may be further down: shown once the browser's back button has put its old scroll back
  if (logMsg) requestAnimationFrame(() => requestAnimationFrame(() => { if (logMsg && !C) root.scrollIntoView({ block: "start" }); }));
}

// ---------------------------------------------------------------- the app's side of the frame (docs/cockpit-unify-contract.md §2)
window.__ck = {
  show: (r) => show(r),
  hide() { WISH = null; if (C) C.sleep(); },   // a flight still waiting for the sign-in answer does not start out of sight
  theme(t) { document.documentElement.dataset.theme = t === "light" ? "light" : "dark"; },
  lang: (l) => I18N.lang(l),   // i18n.js; the answer is the language now on
  safe(q) { const n = (x) => Math.max(0, Number(x) || 0), o = q && typeof q === "object" ? q : {}; EDGE_TOLD = { t: n(o.t), r: n(o.r), b: n(o.b), l: n(o.l) }; if (C) C.setEdge(); },
  full(on) { FULL = !!on; if (C) C.dirty = true; },
  state: () => ({ view: C ? C.view : null, tab: C ? C.tabNow() || C.exitTab() : null, play: !!(C && C.view === "fly"), turn: !!(C && C.turn), start: C && !C.mis ? C.fly.id : null, mission: C && C.mis ? C.mis.id : null, held: C ? C.loop.held : false, paused: C ? C.loop.paused : false, ready: !!(C && C.ready) }),
};

// ---------------------------------------------------------------- test hook (docs/flight-contract.md «Test hook»)
const need = () => { if (!C) throw new Error("flight: the cockpit screen is not open"); return C; };
const flyLine = (S) => { if (S.view === "fly") S.chrome(); };
window.__flight = {
  get sys() { return C ? C.sys : null; },
  controls: CONTROLS,
  get cockpit() { return C ? C.cockpit : null; },
  get nose() { return C ? C.nose : null; },
  get rig() { return C ? C.rig : null; },
  get displays() { return C ? C.displays : null; },
  get renderer() { return C ? C.renderer : null; },
  get ready() { return !!(C && C.ready); },
  // "start" (no scene), "flight" (the view «طيران»), "cockpit" (the held views); held, drawer and over say the rest
  get screen() { return C ? (C.view === "fly" ? "flight" : "cockpit") : "start"; },
  get held() { return C ? C.loop.held : false; },
  drawer(open) { const S = need(); if (open !== undefined) S.setDrawer(!!open, false); return S.drawer; },
  over(name, arg) { const S = need(); if (name) S.openOver(name, arg); else if (name === null) S.closeOver(); return S.over ? S.over.name : null; },
  view_(v) { const S = need(); if (v) S.pickView(v); return S.view; },
  get paid() { return PAID; },
  // the tabs and the play screen (docs/cockpit-restore-contract.md): the tab on show (null in play), a tab opened as its button does; the
  // overlay's boxes, a button of it pressed, its state; the landing the watcher closed last, the card at the flight's end
  tab(t) { const S = need(); if (t) S.openTab(t); return S.tabNow(); },
  get play() {
    const S = C;
    if (!S || S.view !== "fly") return null;
    S.chrome();
    return { from: S.playFrom, paused: S.loop.paused, watch: S.land ? S.land.state() : null, turn: S.turn, bare: S.bare, edge: { ...S.edge }, map: S.map.isOpen ? S.map.box : null, boxes: S.ph.boxes(), controls: S.ctl.boxes(), stage: [S.stage.clientWidth, S.stage.clientHeight], landed: S.landed,
      end: S.crash ? "crash" : S.db ? S.db.kind : null, frame: S.rig.fly ? { pfd: S.rig.fly.pfd, mfd: S.rig.fly.mfd, horizon: S.rig.fly.horizon } : null, act: (a) => S.act(a) };
  },
  get lastLeave() { return lastLeave; },
  P,
  // the scene in «استكشاف» at its first place (or at a start); free flight from one of the starts, in «طيران» (a subscriber's: false
  // otherwise), as its button on the start page
  enter(start) { show({ view: "explore", start }, { push: true }); return !!C; },
  fly(id) { show({ view: "fly", start: id }, { push: true }); return !!(C && C.view === "fly"); },
  starts: STARTS.map((s) => ({ id: s.id, teleport: s.teleport, sys: s.sys, air: s.air, title: partsText(s.title) })),
  // the scene's parts (null without it): the world, the controls, the settings, the camera of the last frame
  get flight() {
    const S = C;
    if (!S) return null;
    return { start: S.fly.id, world: S.world, controls: S.ctl, settings: S.settings, extcam: S.extcam, exterior: S.ext, audio: S.audio, sound: S.snd, view: S.lastView,
      openSettings() { S.openSettings(); return !!S.setForm; }, closeSettings() { S.closeSettings(); return !S.setForm; }, draw: S.draw, quality: S.quality, crash: S.crash || null,
      setTime(t) { S.setTimeOfDay(t); return S.time; }, sharp(on) { S.sharp = !!on; return S.renderer.getPixelRatio(); },   // sharp: for pictures, as at rest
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
      show({ view: "fly", mission: id }, { push: true, force: true, attempt: o.attempt, aids: o.aids });
      return !!(C && C.mis && C.mis.id === id);
    },
    get id() { return C && C.mis ? C.mis.id : null; },
    state() { const S = C; if (!S || !S.mis) return null; S.missionDrain(); return S.hook.mission.state(); },
    current() { const S = C; return S && S.mis && S.hook.mission.runner && !S.hook.mission.runner.over ? S.hook.mission.current() : null; },
    events() { const S = C; if (!S || !S.mis) return []; S.missionDrain(); return S.mlog.splice(0); },
    get attempt() { return C && C.mis ? C.attempt : null; },
    get aids() { return C && C.mis ? C.aids : null; },
    top() { const S = C; if (!S || !S.mis) return null; S.missionPaint(); flyLine(S); const t = S.ph.el.querySelector(".fl-ph-line"), co = S.app.querySelector(".fl-coach"); return { text: t.textContent, take: !S.ph.el.querySelector('[data-act="take"]').hidden, tick: S.goal && S.goal.tick, coach: co.hidden ? null : co.textContent, coachCls: co.dataset.cls || null, panel: S.app.querySelector(".fl-mpanel").textContent }; },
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
    next() { const S = need(); const b = S.app.querySelector(".fl-debrief [data-db-next]"); if (b) b.click(); return S.over ? { name: S.over.name, id: S.over.arg } : null; },
    logbook: () => BOOK.read(),
  },
  leave() { leave(); return lastLeave; },
  // the flight screen's frame budget (W10; null on the other screens): the last frames' stage times (p50/p95/max ms), sim +
  // displays as run and scaled to a 60 fps frame's two steps, draw calls and triangles, the pixel ratio and its governor, the
  // world's chunk builds and merges, the displays' paint times; reset = true starts the statistics again
  perf(reset = false) {
    const S = C;
    if (!S) return null;
    if (reset) { S.stats.reset(); try { S.displays.resetStats(); } catch {} }
    const ws = S.world.stats();
    return { on: PERF_ON, ...S.stats.summary(), dprNow: S.renderer.getPixelRatio(), cap: dprOf(S.settings.get().quality), gov: S.gov.state(), quality: S.quality, cam: S.extcam.mode,
      world: { frameBuilds: ws.frameBuilds, maxFrameBuilds: ws.maxFrameBuilds, frameMerges: ws.frameMerges, mergeMs: ws.mergeMs, buildMs: ws.buildMs, updateMs: ws.updateMs, builds: ws.builds, pending: ws.pending, triangles: ws.triangles },
      paint: S.displays.stats(), hud: S.hud ? S.hud.textContent : null };
  },
  // a control operated by code counts as the pilot's act (ق162: from then on the annunciations are told)
  press(id) { const S = need(); S.quiet = false; S.sys.press(id); S.sys.release(id); S.pokeScreens(id); S.dirty = true; S.ui.update(S.sys); return S.sys.sw[S.sys.controls.find((c) => c.id === id)?.state_key ?? id]; },
  set(id, v) { const S = need(); S.quiet = false; const r = S.sys.set(id, v); S.pokeScreens(id); S.dirty = true; S.ui.update(S.sys); return r; },
  turn(id, n) { const S = need(); S.quiet = false; const r = S.sys.turn(id, n); S.pokeScreens(id); S.dirty = true; S.ui.update(S.sys); return r; },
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
  view() { return need().snap(); },
  // the env handed to sys.step at the last step (the loop's: the flight model's, the air data's, the servos', the page's arrays);
  // the parked environment on the start screen
  get env() { return C ? C.loop.env : { ...PARKED_ENV }; },
  // where a point of a drawn part is on the page (role and point as cockpit.parts(id); copy = the other pilot's), what a press there is on,
  // and whether nothing of the page lies over it; hand() = the controls a hand holds now (drag3d.js)
  spot(id, role, v = [0, 0, 0], copy = 0) {
    const S = need(), r = S.stage.getBoundingClientRect(), p = S.cockpit.parts(id).find((q) => q.role === role && q.copy === copy), m = p.m;
    const q = new THREE.Vector3(...[0, 1, 2].map((i) => m[i] * v[0] + m[4 + i] * v[1] + m[8 + i] * v[2] + m[12 + i])).project(S.camera), x = r.left + ((q.x + 1) / 2) * r.width, y = r.top + ((1 - q.y) / 2) * r.height, e = document.elementFromPoint(x, y);
    return { x, y, on: S.cockpit.pick(q.x, q.y, S.camera), free: !!e && !!e.closest(".fl-hit, .fl-canvas") };
  },
  hand() { return need().grab.held(); },
  hits() {
    if (!C) return [];
    C.relayoutHits();
    return C.hits.buttons().map((b) => { const r = b.el.getBoundingClientRect(); return { kind: b.kind, ids: b.ids, group: b.group, label: b.label, z: b.z, left: r.left, top: r.top, width: r.width, height: r.height }; });
  },
  state() {
    const S = C;
    if (!S) return { screen: "start", variant, paid: PAID, lastLeave };
    const fl = { start: S.fly.id, paused: S.loop.paused, cam: S.extcam.mode, audio: S.audio.state(), settingsOpen: !!S.setForm, hitsHidden: !!S.stage.querySelector(".fl-hitlayer").hidden, ext: S.ext ? S.ext.stats() : null, crash: S.crash || null, quality: S.quality, time: S.time, chip: S.chip.split("|")[0], slow: !!S.slowShown, quiet: !!S.quiet, mission: S.mis ? S.mis.id : null, debrief: !!S.db,
      world: (({ drawn, meshes, pending, triangles, rebases, origin }) => ({ drawn, meshes, pending, triangles, rebases, origin }))(S.world.stats()), draw: S.draw };
    return { screen: S.view === "fly" ? "flight" : "cockpit", view: S.view, held: S.loop.held, drawer: S.drawer, over: S.over ? { ...S.over } : null, hint: S.hintSig || "", fly: fl, variant, paid: PAID, preset: S.rig.preset, part: S.rig.part, mode: S.modes.state(), memory: S.mem(), memStart: S.memStart,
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
  // the page drains the flight model's events every frame (its toasts, the crash screen) and keeps them here for this call
  events: () => { const S = need(); return S.fdmBuf.splice(0).concat(S.hook.events()); },
  serialize: () => need().hook.serialize(),
  restore: simDo((h, o) => h.restore(o)),
};

if (root) start();   // last: every const above is initialised
