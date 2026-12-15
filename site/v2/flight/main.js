// /c172/flight/: the live Cessna 172S cockpit and the start screen of the flight game (docs/flight-design.md «الشاشات» 1 and 2,
// docs/flight-contract.md). The start screen offers the cockpit (the other cards say «قريباً» until their phase lands); the cockpit
// screen runs sim/systems.js at a fixed 1/120 s step with a parked environment, draws the panel with cockpit3d.js and displays.js,
// and puts the hit buttons (hits.js), the card and bottom sheet (ui.js) and the five modes (modes.js) over it.
//
// Gating (decision ق1): the same line as site/v2/cockpit/main.js. Explore is free; the other modes are for section 1 or an admin,
// and their texts come only from GET /api/cockpit/1 (loadModes), never from this bundle. To change who may play, change gate().
// Every control is a plain input forwarded to sys.set / press / release / turn (decision ق23); nothing here assumes a parked
// aircraft beyond ENV, the environment handed to sys.step (Phase 5 replaces it with the flight model's).
// window.__flight is the test hook of the contract (tests/flight_cockpit_test.js).
import * as THREE from "three";
import FACTS from "birjis:facts";   // content/facts + facts.d as {key:{value,unit,status}} (a virtual module of tools/pages/build.mjs)
import VALUES from "../../../data/c172s-training-values.json" with { type: "json" };
import CONTROLS from "../../../data/cockpit-controls.json" with { type: "json" };
import CK from "../../../content/c172/cockpit.json" with { type: "json" };
import WORLD from "../../../data/world.json" with { type: "json" };
import { me as whoAmI } from "../common.js";
import { makeParams } from "../../../sim/params.js";
import { createSystems } from "../../../sim/systems.js";
import { createDisplays } from "./displays.js";
import { createCockpit } from "./cockpit3d.js";
import { createCameraRig } from "./camera.js";
import { createHits } from "./hits.js";
import { createUI, sheetKind, springs, esc } from "./ui.js";
import { createModes } from "./modes.js";

const P = makeParams(VALUES);
const ROWS = CONTROLS.controls, byId = new Map(ROWS.map((c) => [c.id, c]));
const PRESETS = Object.entries(CONTROLS.cameras || {});   // [name, Arabic label] in the data's order
const VAR_KEY = "birjis-ck-var", VARIANTS = ["2023+", "2017-2022"];   // the flat cockpit's key and default (embed.js)
const STEP = 1 / 120, MAX_STEPS = 8, MAX_FRAME = 0.25;
const LONG_MS = 500;      // UI: a press this long on a spring position's element holds it (START, TEST, RESET)
const KNOB_PX = 12;       // UI: vertical drag per knob click
const LOOK_PX = 10;       // UI: a press that moves this far on empty space is a head look
const SKY = "#9cc3e6";    // UI: the sky seen through the windshield
const HELD_KEYS = new Set(["ptt", "hand_mic"]);   // keys that act while held down (transmit)
const APT = (WORLD.airports || [])[0] || null;
const PARK = (APT && APT.parking && APT.parking[0]) || { pos: [0, 0], hdg: 360 };
// The parked environment of sys.step: standing on the ramp, still air, sea-level ISA (physical constants, not aircraft numbers).
// The view reads the aircraft's motion and place from here too (x_m, z_m, roll_deg are ignored by sys.step), so the flight model of
// Phase 5 only has to hand over its own env.
const ENV = { tas_ms: 0, rho: 1.225, oat_c: 15, onGround: true, alt_ft: 0, hdg_deg: PARK.hdg, vs_fpm: 0, pitch_deg: 0, roll_deg: 0, x_m: PARK.pos[0], z_m: PARK.pos[1] };
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
const RM = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;

// decision ق1: explore is free; the other modes (and later the missions) need section 1 or an admin
async function gate() {
  const me = (await whoAmI()).user || null;
  return !!(me && (me.admin || me.ent?.["1"]?.live));
}
// the paid mode texts: null on 401/402, a network error or a broken answer (as site/v2/cockpit/main.js)
async function loadModes() {
  try { const r = await fetch("/api/cockpit/1", { credentials: "same-origin" }); return r.ok ? (await r.json()).modes || null : null; } catch { return null; }
}

// indicated altitude for a pressure altitude and a Kollsman setting (ISA, physical constants)
function indicatedAlt(pressureAltFt, baroInHg) {
  const b = Number(baroInHg);
  if (!(b > 0)) return pressureAltFt;
  const pStatic = 29.92126 * Math.pow(1 - pressureAltFt / 145366.45, 1 / 0.190284);
  return 145366.45 * (1 - Math.pow(pStatic / b, 0.190284));
}

let PAID = false, variant = VARIANTS.includes(store.get(VAR_KEY)) ? store.get(VAR_KEY) : "2023+";
let C = null;            // the open cockpit screen, or null on the start screen
let lastLeave = null;    // { start, end, same } renderer.info.memory around the last cockpit screen
let pushed = false;      // the #cockpit history entry is ours
const root = document.getElementById("flight");
const noticeEl = document.getElementById("flNotice");
if (noticeEl && P.notice) noticeEl.textContent = P.notice;

function start() {
  renderStart();
  gate().then((p) => { PAID = p; if (C) C.modes.setPaid(p); renderStart(); }, () => {});
  window.addEventListener("popstate", () => {
    if (C && location.hash !== "#cockpit") leave({ fromHistory: true });
    else if (!C && location.hash === "#cockpit") enter({ push: false });
  });
  if (location.hash === "#cockpit") enter({ push: false });
}

// ---------------------------------------------------------------- start screen
const SOON = [
  ["المهمات", "من الفحص الخارجي إلى الهبوط، مهمة بعد مهمة، مع مدرّب وتقييم."],
  ["رحلة كاملة", "من التشغيل في الساحة إلى الإطفاء بعد الهبوط."],
  ["طيران حر", "طِر حول المطار التدريبي كما تشاء."],
  ["دفتر الطيار", "درجاتك وساعاتك وأختامك في كل مهمة."],
];
let startMsg = "";   // the message above the cards (no WebGL), kept when the sign-in answer redraws them
function renderStart() {
  if (!root) return;
  const msg = startMsg;
  const focusEnter = root.contains(document.activeElement) && document.activeElement.hasAttribute("data-enter");
  root.innerHTML = `<div class="fl-start" dir="rtl" lang="ar">
${msg}
<div class="grid fl-cards">
<a class="card fl-go" href="#cockpit" data-enter><h3>القمرة</h3><p class="muted">قمرة ثلاثية الأبعاد: كل مفتاح ومقبض يعمل بوظيفته، والشاشات تتبع الأنظمة. نسختا اللوحة <bdi>2017-2022</bdi> و<bdi>2023+</bdi>.</p><span class="chip ok">${PAID ? "كل الأوضاع مفتوحة لك" : "الاستكشاف مجاني، وبقية الأوضاع للمشتركين"}</span></a>
${SOON.map(([t, d]) => `<div class="card fl-soon" aria-disabled="true"><h3>${esc(t)}</h3><p class="muted">${esc(d)}</p><span class="chip">قريباً</span></div>`).join("\n")}
</div>
<div class="toolbar"><a class="btn ghost" href="/c172/">سيسنا 172</a><a class="btn ghost" href="/c172/cockpit/">القمرة المسطّحة</a></div>
</div>`;
  root.querySelector("[data-enter]").addEventListener("click", (e) => { e.preventDefault(); enter({ push: true }); });
  const retry = root.querySelector("[data-retry]");
  if (retry) retry.addEventListener("click", () => enter({ push: true }));
  if (focusEnter) root.querySelector("[data-enter]").focus();
}
function noGL(why) {
  const text = why === "lost" ? "توقّف الرسم ثلاثي الأبعاد على هذا الجهاز (فُقد سياق <bdi>WebGL</bdi>)."
    : why === "init" ? "تعذّر تشغيل القمرة الحيّة على هذا الجهاز."
    : "القمرة الحيّة تحتاج <bdi>WebGL2</bdi>، وهذا المتصفح أو الجهاز لا يوفّره الآن.";
  startMsg = `<div class="err fl-nogl" role="alert" data-why="${esc(why)}"><p>${text} جرّب <a href="/c172/cockpit/">القمرة المسطّحة</a>: فيها الأجهزة نفسها والأوضاع الخمسة.</p><button type="button" class="btn ghost" data-retry>أعد المحاولة</button></div>`;
  renderStart();
}
function webgl2() {
  try { const c = document.createElement("canvas"); const gl = c.getContext("webgl2"); if (gl) gl.getExtension("WEBGL_lose_context")?.loseContext(); return !!gl; } catch { return false; }
}

// ---------------------------------------------------------------- cockpit screen
let BUILD = null;   // what enter() made so far ({ app, inerted, renderer }), so a failure half-way can be undone
function enter(o = {}) {
  if (C) return;
  if (!webgl2()) { noGL("webgl"); return; }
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
    noGL("init");
  }
  BUILD = null;
}
function openCockpit({ push = true } = {}) {
  const app = document.createElement("div");
  app.className = "fl-app";
  app.setAttribute("dir", "rtl"); app.setAttribute("lang", "ar");
  app.setAttribute("role", "region"); app.setAttribute("aria-label", "القمرة الحيّة");
  app.innerHTML = `<div class="fl-bar"><button type="button" class="btn ghost fl-back" data-leave><span class="dir-icon" aria-hidden="true">←</span> رجوع</button>
<h2 class="fl-title">القمرة</h2>
<label class="fl-var"><span>اللوحة</span> <select data-var aria-label="نسخة اللوحة">${VARIANTS.map((v) => `<option value="${v}"${v === variant ? " selected" : ""}>${v}</option>`).join("")}</select></label></div>
<div class="fl-presets" role="group" aria-label="زاوية النظر">${PRESETS.map(([k, ar]) => `<button type="button" class="fl-pre" data-preset="${esc(k)}" aria-pressed="false">${esc(ar)}</button>`).join("")}</div>
<div class="fl-stage" dir="ltr"><div class="fl-hitlayer"></div><div class="fl-uiroot"></div></div>
<div class="fl-panel"><div class="fl-modesroot"></div><p class="fl-small">${esc(P.notice)}</p></div>`;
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
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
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

  let sys = createSystems(P, { controls: CONTROLS, variant, seed: 1, start: "cold" });
  const displays = createDisplays({ P, variant, airport: APT });
  const cockpit = createCockpit({ P, controls: CONTROLS, variant, reducedMotion: !!(RM && RM.matches) });
  scene.add(cockpit.group);
  cockpit.setScreens(displays);
  const rig = createCameraRig(camera, cockpit.layout, { viewport: { w, h }, preset: "eye", cockpit });

  const S = { app, stage, renderer, scene, camera, cockpit, displays, rig, raf: 0, last: 0, acc: 0, t: 0, frames: 0, dirty: true, relayout: true,
    yokeSig: "", inerted, selected: null, hover: null, longT: 0, holding: null, swallow: null, drag: null, knobAcc: new Map(), sheetSel: false, memStart, mem, off: [] };
  C = S;
  Object.defineProperty(S, "sys", { get: () => sys });

  // ---- inputs: every control is a plain input to sys (decision ق23)
  const after = () => { S.dirty = true; try { S.ui.update(sys); } catch {} };
  function input(kind, id, a) {
    try {
      if (kind === "set") sys.set(id, a);
      else if (kind === "press") sys.press(id);
      else if (kind === "release") sys.release(id);
      else if (kind === "turn") sys.turn(id, a);
    } catch { /* an input this control does not take (e.g. set on a key) is ignored */ }
    after();
  }
  const quizOn = () => PAID && S.modes && S.modes.name === "quiz";
  const nonSpring = (c) => c.positions.filter((p) => !springs(c).includes(p));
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
  function openSheet(ids, opener) {
    try { cockpit.setHighlight(ids, "select"); } catch {}
    S.sheetSel = true;
    S.ui.sheet(ids, {
      sys,
      set: (id, v) => input("set", id, v), press: (id) => input("press", id), release: (id) => input("release", id), turn: (id, n) => input("turn", id, n),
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
    if (kind === "positions") stepPosition(c);
    else if (kind === "press") { input("press", id); input("release", id); }
    else if (kind !== "display") openSheet([id], ev && ev.currentTarget);
  }
  function onGroup(groupId, ids, ev) {
    let used = false;
    try { used = S.modes.onGroup(groupId, ids); } catch {}
    if (used) return;
    S.ui.feedback();
    openSheet(ids, ev && ev.currentTarget);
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
    const spr = Array.isArray(c.positions) ? springs(c) : [];
    if (spr.length) S.longT = setTimeout(() => { S.longT = 0; S.holding = id; S.swallow = id; input("set", id, spr[0]); S.ui.feedback(); }, LONG_MS);
  }
  function onUp() { clearTimeout(S.longT); S.longT = 0; if (S.holding) { const id = S.holding; S.holding = null; input("release", id); } }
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

  S.ui = createUI({ root: app.querySelector(".fl-uiroot"), controls: CONTROLS, hotspots: CK, facts: FACTS, sys,
    onControl: (id) => openSheet([id], null),
    onCardClose: () => { S.selected = null; if (!S.sheetSel) try { cockpit.setHighlight(S.hover ? [S.hover] : [], "select"); } catch {} S.dirty = true; } });
  S.modes = createModes({ root: app.querySelector(".fl-modesroot"), controls: CONTROLS, hotspots: CK, cockpit, rig, sys, ui: S.ui, paid: PAID, loadModes, facts: FACTS, store, variant, P });
  S.hits = createHits(hitLayer, { controls: CONTROLS, onActivate, onGroup, onDown, onUp, onHover, onDrag });

  // ---- head look: a drag on empty space (or one that leaves a hit button)
  const on = (el, type, fn, o) => { el.addEventListener(type, fn, o); S.off.push(() => el.removeEventListener(type, fn, o)); };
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
    rig.look(e.clientX - d.lx, e.clientY - d.ly);
    d.lx = e.clientX; d.ly = e.clientY;
  });
  const dragEnd = (e) => { if (S.drag && S.drag.id === e.pointerId) S.drag = null; };
  for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) on(stage, t, dragEnd);

  // ---- bar: back, variant, presets
  on(app.querySelector("[data-leave]"), "click", () => { if (pushed && location.hash === "#cockpit") history.back(); else leave(); });
  on(app.querySelector("[data-var]"), "change", (e) => setVariant(e.target.value));
  const preBtns = [...app.querySelectorAll("[data-preset]")];
  on(app.querySelector(".fl-presets"), "click", (e) => { const b = e.target.closest("[data-preset]"); if (b) { rig.setPreset(b.dataset.preset); S.ui.feedback(); } });
  const syncPresets = () => { for (const b of preBtns) { const v = String(b.dataset.preset === rig.preset); if (b.getAttribute("aria-pressed") !== v) b.setAttribute("aria-pressed", v); } };
  S.off.push(rig.onChange((ev) => { S.relayout = true; S.dirty = true; if (ev.phase === "start") syncPresets(); }));
  syncPresets();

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
    if (document.hidden) { cancelAnimationFrame(S.raf); S.raf = 0; endHold(); }
    else if (!S.raf && C === S) { S.last = performance.now(); S.raf = requestAnimationFrame(frame); }
  });
  on(canvas, "webglcontextlost", (e) => { e.preventDefault(); leave({ lost: true }); });
  try { document.fonts?.load('500 16px "IBM Plex Mono"').then(() => { if (C === S) { cockpit.repaint(); S.dirty = true; } }, () => {}); } catch {}

  // ---- variant: the systems keep their state (serialize → a new sys of the other variant → restore)
  function setVariant(v) {
    if (!VARIANTS.includes(v) || v === variant || C !== S) return;
    variant = v; store.set(VAR_KEY, v);
    const sel = app.querySelector("[data-var]"); if (sel.value !== v) sel.value = v;
    endHold();
    S.ui.closeSheet(); S.ui.closeCard();
    const snap = sys.serialize();
    let ns = createSystems(P, { controls: CONTROLS, variant: v, seed: 1, start: "cold" });
    try { ns.restore(snap); } catch { ns = createSystems(P, { controls: CONTROLS, variant: v, seed: 1, start: "cold" }); }
    sys = ns;
    cockpit.setVariant(v);
    displays.invalidate();
    S.modes.setSys(sys); S.modes.setVariant(v);
    S.ui.update(sys);
    if (rig.preset && rig.preset !== "focus") rig.setPreset(rig.preset, { instant: true });
    S.relayout = true; S.dirty = true;
  }
  S.setVariant = setVariant;

  // ---- the frame: fixed-step systems, then the view, the displays, the cockpit, the camera, the hit buttons, the render
  const toastOf = (ev) => {   // sim/systems.js events: { t, kind, ...fields }
    const d = ev;
    switch (ev.kind) {
      case "ap": return d.on ? "الطيار الآلي يعمل" : "فُصل الطيار الآلي";
      case "ap_disc": return "فُصل الطيار الآلي";
      case "alt_trip": return "فُصل المولّد: الجهد مرتفع";
      case "breaker": return "انسحب قاطع ALT FIELD";
      case "stby": return d.feeding ? "البطارية الاحتياطية تغذّي الناقل الأساسي" : "عاد الناقل الأساسي إلى التغذية العادية";
      case "annun": return d.on && d.name ? `تنبيه: ${d.name}` : "";   // the annunciation's own (Latin) name
      default: return "";
    }
  };
  function view() {
    const o = sys.out, pw = o.pwr || {}, nav = o.nav || {};
    const sv = PAID && (S.modes.name === "sim" || S.modes.name === "fail") ? S.modes.state().simView : null;
    const tasKt = (Number(ENV.tas_ms) || 0) / 0.514444, iasKt = tasKt * Math.sqrt((Number(ENV.rho) || 1.225) / 1.225), pa = Number(ENV.alt_ft) || 0, hdg = Number(ENV.hdg_deg) || 0;
    const sbBaro = variant === "2023+" ? nav.gi275_baro_inhg : nav.sb_baro_inhg;
    const aiFlag = variant === "2017-2022" && !(Number(o.vac_inhg) >= P.v("vac.low"));
    const air = sv ? { ...sv.air, aoa: 0, oat_c: ENV.oat_c }
      : { ias_kt: iasKt, tas_kt: tasKt, gs_kt: tasKt, alt_ft: indicatedAlt(pa, nav.baro_inhg), vs_fpm: Number(ENV.vs_fpm) || 0, pitch_deg: Number(ENV.pitch_deg) || 0, roll_deg: Number(ENV.roll_deg) || 0,
        hdg_deg: hdg, trk_deg: hdg, slip: 0, turn_dps: 0, aoa: 0, oat_c: ENV.oat_c };
    const sb = sv ? { ...sv.sb, aiFlag } : { ias_kt: iasKt, alt_ft: indicatedAlt(pa, sbBaro), pitch_deg: air.pitch_deg, roll_deg: air.roll_deg, aiFlag };
    const eng = sv && Number.isFinite(sv.rpm) ? { ...o.eng, rpm: sv.rpm } : o.eng;
    return { t: S.t, variant, power: { pfd: !!pw.pfd, mfd: !!pw.mfd, gi275: !!pw.gi275, gi275Battery: !!pw.gi275Battery }, reversion: !!(o.disp && o.disp.reversion),
      air, sb, nav, ap: o.ap, radio: o.radio, eng, fuel: o.fuel, elec: o.elec, vac_inhg: o.vac_inhg, annun: o.annun, flaps_deg: o.flaps_deg, trim: o.trim,
      ...(o.avionics ? { avionics: o.avionics } : {}),
      map: { x_m: Number(ENV.x_m) || 0, z_m: Number(ENV.z_m) || 0, hdg_deg: hdg, airport: APT }, units: { altStep: 20 } };
  }
  function relayoutHits() {
    S.relayout = false;
    S.hits.layout(cockpit.screenRects(camera, w, h));
  }
  function render() { renderer.render(scene, camera); S.frames++; S.dirty = false; }
  function frame(now) {
    if (C !== S) return;
    S.raf = requestAnimationFrame(frame);
    let dt = S.last ? (now - S.last) / 1000 : 0;
    S.last = now;
    if (!(dt > 0)) dt = 0;
    dt = Math.min(dt, MAX_FRAME);
    S.acc += dt;
    let n = 0;
    while (S.acc >= STEP && n < MAX_STEPS) { sys.step(STEP, ENV); S.acc -= STEP; S.t += STEP; n++; }
    if (n === MAX_STEPS) S.acc = Math.min(S.acc, STEP);   // a long stall is dropped, not replayed
    for (const ev of sys.drainEvents()) { const t = toastOf(ev); if (t) S.ui.toast(t); }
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
  S.render = () => { cockpit.update(sys.sw, sys.out, { dt: 0, held: sys.held }); render(); return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }; };
  S.relayoutHits = relayoutHits;

  if (push) { history.pushState({ flight: "cockpit" }, "", "#cockpit"); pushed = true; }
  relayoutHits();
  render();
  S.last = 0;
  S.raf = requestAnimationFrame(frame);
  try { app.querySelector("[data-leave]").focus({ preventScroll: true }); } catch {}
  S.ready = true;
}

function leave({ fromHistory = false, lost = false } = {}) {
  const S = C;
  if (!S) return;
  C = null;
  cancelAnimationFrame(S.raf); S.raf = 0;
  clearTimeout(S.longT);
  for (const f of S.off) try { f(); } catch {}
  try { if (S.holding) S.sys.release(S.holding); } catch {}
  try { S.hits.destroy(); } catch {}
  try { S.ui.destroy(); } catch {}
  try { S.modes.destroy(); } catch {}
  try { S.rig.dispose(); } catch {}
  try { S.cockpit.dispose(); } catch {}
  try { S.displays.dispose(); } catch {}
  S.scene.clear();
  const end = S.mem();
  lastLeave = { start: S.memStart, end, same: ["geometries", "textures", "programs"].every((k) => end[k] === S.memStart[k]) };
  S.renderer.dispose();
  if (!lost) try { S.renderer.forceContextLoss(); } catch {}
  S.app.remove();
  document.documentElement.classList.remove("fl-lock");
  for (const e of S.inerted) e.inert = false;
  if (!fromHistory && location.hash === "#cockpit") history.replaceState(null, "", location.pathname + location.search);
  pushed = false;
  if (lost) noGL("lost");
  else { renderStart(); try { root.querySelector("[data-enter]").focus({ preventScroll: true }); } catch {} }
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
  get screen() { return C ? "cockpit" : "start"; },
  get paid() { return PAID; },
  get lastLeave() { return lastLeave; },
  P,
  enter() { enter({ push: true }); return !!C; },
  leave() { leave(); return lastLeave; },
  press(id) { const S = need(); S.sys.press(id); S.sys.release(id); S.dirty = true; S.ui.update(S.sys); return S.sys.sw[S.sys.controls.find((c) => c.id === id)?.state_key ?? id]; },
  set(id, v) { const S = need(); const r = S.sys.set(id, v); S.dirty = true; S.ui.update(S.sys); return r; },
  turn(id, n) { const S = need(); const r = S.sys.turn(id, n); S.dirty = true; S.ui.update(S.sys); return r; },
  camera(name) { const S = need(); const ok = S.rig.setPreset(name); S.relayoutHits(); return ok; },
  focus(ids) { const S = need(); const ok = S.rig.focus(Array.isArray(ids) ? ids : [ids]); S.relayoutHits(); return ok; },
  mode(name) { const S = need(); S.modes.set(name); return S.modes.name; },
  variant(v) { const S = need(); S.setVariant(v); return variant; },
  render() { return need().render(); },
  hits() {
    if (!C) return [];
    C.relayoutHits();
    return C.hits.buttons().map((b) => { const r = b.el.getBoundingClientRect(); return { kind: b.kind, ids: b.ids, group: b.group, label: b.label, z: b.z, left: r.left, top: r.top, width: r.width, height: r.height }; });
  },
  state() {
    const S = C;
    if (!S) return { screen: "start", variant, paid: PAID, lastLeave };
    return { screen: "cockpit", variant, paid: PAID, preset: S.rig.preset, mode: S.modes.state(), memory: S.mem(), memStart: S.memStart,
      calls: S.renderer.info.render.calls, frames: S.frames, card: S.ui.cardId, sheet: S.ui.sheetIds, highlights: S.cockpit.highlights() };
  },
};

if (root) start();   // last: every const above is initialised
