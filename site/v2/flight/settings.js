// The flight game's settings (docs/flight-design.md «الإعدادات», docs/flight-model-plan.md §4 «Controls», decisions ق12 and ق125):
// one local key, birjis-flight-settings = { v: 1, hand, overlay, yokeSens, invertPitch, autoRudder, gamepad, pads, volume, muted,
// quality, time, aids, yokeSide, btnSize, btnAlpha }. Local only (the server never sees it); no other key is read or written here (the old atlas-, birjis-, bw- keys
// and the IndexedDB birjis-notes are never touched). time (Phase 6, ق164) came after the first v:1 keys were written: a stored
// v:1 object without it reads the default ("day") and keeps v 1. aids (Phase 6 core, ق175: the missions' aid level, sim/assist.js
// LEVELS) came after it the same way: a stored v:1 object without it reads "all".
// yokeSide, btnSize and btnAlpha (docs/cockpit-restore-contract.md §5: the controls of a flight played over the whole screen) came last,
// the same way again. yokeSide takes the place of hand: the form asks for it («المقود تحت الإبهام»: الأيسر, الأيمن) where the two radios
// of hand were, and play reads it alone. hand stays in the file as it was stored (the choice of the arrangement before it; its default
// was the right thumb, so a stored "right" does not say that the player chose it) and is still what the controls outside play read.
//
// The rules of the key (ق125):
// - every read and write in try/catch: no storage (a private window, a blocked origin) = the defaults, nothing thrown;
// - a value that does not parse or is not an object is IGNORED (the defaults are used) and NEVER overwritten while the page only
//   reads it; the user's first change writes over it (no version of the game writes such a value, so nothing is lost);
// - an object with another `v` (a newer game, or not ours) is READ-ONLY (review F5): the defaults are used, the user's changes
//   hold for this session, and nothing is ever written over it (not by set, not by reset); the form says so (settingsNote);
// - a v:1 object with a bad field uses that field's default and keeps the rest; the key is written only when the user changes a
//   setting (set / reset), and then whole: the sanitized settings plus any unknown field of the stored v:1 object (a later step
//   may add fields);
// - nothing is written on load, on a read, or when the defaults are used.
//
// Pure part (Node tests import it): DEFAULTS, CHOICES, sanitize, parseSettings, serialize, mergeSettings.
// Browser part: createSettings({ storage }) (localStorage by default) and settingsForm(root, store) (the Arabic form; the page
// decides where it opens).

export const SETTINGS_KEY = "birjis-flight-settings";
export const SETTINGS_V = 1;
// The choices of each setting. UI preferences, not aircraft numbers: the defaults are named here (the game's input rates and
// curves are rows input.* of data/c172s-training-values.json).
export const CHOICES = Object.freeze({
  hand: ["right", "left"],                 // the yoke pad under this thumb; the throttle, trim and flaps under the other
  yokeSens: ["low", "normal", "high"],     // the yoke's sensitivity curve near the centre (input.yoke_expo, by index)
  quality: ["auto", "low", "high"],        // the 3D drawing (W10 reads it: auto = adaptive pixel ratio)
  time: ["day", "dusk", "night"],          // the time of day of the outside world (ق164: the airfield lights at dusk and night)
  aids: ["all", "some", "none"],           // the missions' aid level (ق175; sim/assist.js LEVELS): coach and «خذني إليه»
  yokeSide: ["left", "right"],             // play: the yoke pad under this thumb, the levers and the brakes under the other (flyframe.js)
  btnSize: ["small", "normal", "large"],   // play: the size of the pad and the levers, inside what the screen has (flyframe.js SIZES)
});
export const ALPHA = Object.freeze([0.35, 0.95]);   // UI: how solid the controls over the view may be: never gone, never a wall
export const ALPHA_DEFAULT = 0.62;                  // UI: the words stay readable over a white runway marking behind them (flight.css)
export const VOLUME_DEFAULT = 0.8;         // UI: the master volume a new player starts with (0..1)
export const PADS_MAX = 8;                 // UI: at most this many gamepads keep a mapping of their own
export const PAD_ID_MAX = 120;             // UI: a gamepad id is cut to this many characters
export const PAD_AXES = ["pitch", "roll", "rudder", "throttle"];   // the axes a gamepad mapping may move
export const PAD_AXIS_MAX = 15;            // UI: axis indexes 0..15 (the standard mapping has 4), −1 = not used
export const DEFAULTS = Object.freeze({
  v: SETTINGS_V,
  hand: "right",
  overlay: true,          // the touch controls over the cockpit in flight
  yokeSens: "normal",
  invertPitch: false,     // the pitch axis turned over (up = pull) for every source
  autoRudder: true,       // the rudder centres the ball in the air (an assist; off on the ground)
  gamepad: true,          // a connected gamepad flies the aircraft too
  pads: Object.freeze({}),   // { [gamepad id]: { pitch, roll, rudder, throttle } } axis indexes per device (ق12: «تعيين الذراع لكل جهاز»)
  volume: VOLUME_DEFAULT,
  muted: false,
  quality: "auto",
  time: "day",
  aids: "all",
  yokeSide: "left",       // the yoke under the left thumb, the throttle under the right
  btnSize: "normal",
  btnAlpha: ALPHA_DEFAULT,
});

const isObj = (o) => !!o && typeof o === "object" && !Array.isArray(o);
const bool = (x) => typeof x === "boolean";

// one gamepad's mapping: the known axes as integers in −1..PAD_AXIS_MAX; anything else dropped (null when nothing is left)
function padMap(m) {
  if (!isObj(m)) return null;
  const o = {};
  for (const a of PAD_AXES) if (Number.isInteger(m[a]) && m[a] >= -1 && m[a] <= PAD_AXIS_MAX) o[a] = m[a];
  return Object.keys(o).length ? o : null;
}

/** sanitize(obj) → { settings, bad }: every known field checked against its type and choices; a bad or missing field takes its
 *  default (named in `bad` when it was present but wrong). Unknown fields are not in `settings` (see mergeSettings). */
export function sanitize(obj) {
  const src = isObj(obj) ? obj : {};
  const s = { ...DEFAULTS, pads: {} }, bad = [];
  const take = (k, ok) => { if (!(k in src)) return; if (ok(src[k])) s[k] = src[k]; else bad.push(k); };
  take("hand", (x) => CHOICES.hand.includes(x));
  take("yokeSens", (x) => CHOICES.yokeSens.includes(x));
  take("quality", (x) => CHOICES.quality.includes(x));
  take("time", (x) => CHOICES.time.includes(x));
  take("aids", (x) => CHOICES.aids.includes(x));
  for (const k of ["yokeSide", "btnSize"]) take(k, (x) => CHOICES[k].includes(x));
  take("btnAlpha", (x) => typeof x === "number" && x >= ALPHA[0] && x <= ALPHA[1]);
  for (const k of ["overlay", "invertPitch", "autoRudder", "gamepad", "muted"]) take(k, bool);
  take("volume", (x) => typeof x === "number" && Number.isFinite(x) && x >= 0 && x <= 1);
  if ("pads" in src) {
    if (!isObj(src.pads)) bad.push("pads");
    else {
      let n = 0;
      for (const [id, m] of Object.entries(src.pads)) {
        const pm = padMap(m);
        if (!pm || typeof id !== "string" || !id || id.length > PAD_ID_MAX || n >= PADS_MAX) { if (!bad.includes("pads")) bad.push("pads"); continue; }
        s.pads[id] = pm; n++;
      }
    }
  }
  s.v = SETTINGS_V;
  return { settings: s, bad };
}

/** parseSettings(text) → { settings, state, extra }: what a stored value means. state: "absent" (null / ""), "ok", "fixed" (a v:1
 *  object with a bad field: that field's default), "corrupt" (not JSON, not an object), "other" (another `v`). `extra` = the
 *  unknown fields of a v:1 object (kept when the user saves). Never throws. */
export function parseSettings(text) {
  if (text == null || text === "") return { settings: sanitize({}).settings, state: "absent", extra: {} };
  let o;
  try { o = JSON.parse(String(text)); } catch { return { settings: sanitize({}).settings, state: "corrupt", extra: {} }; }
  if (!isObj(o)) return { settings: sanitize({}).settings, state: "corrupt", extra: {} };
  if (o.v !== SETTINGS_V) return { settings: sanitize({}).settings, state: "other", extra: {} };
  const { settings, bad } = sanitize(o);
  const extra = {};
  for (const [k, x] of Object.entries(o)) if (!(k in DEFAULTS)) extra[k] = x;
  return { settings, state: bad.length ? "fixed" : "ok", extra, bad };
}

/** mergeSettings(cur, patch) → the settings after a user change: the patch's known fields sanitized over cur (a bad value in the
 *  patch is ignored: the field keeps cur's value). */
export function mergeSettings(cur, patch) {
  const base = sanitize(cur).settings;
  if (!isObj(patch)) return base;
  const tried = sanitize({ ...base, ...patch });
  const out = { ...tried.settings };
  for (const k of tried.bad) out[k] = base[k];   // the patch's bad field: unchanged
  return out;
}

/** serialize(settings, extra) → the JSON text written to the key: the unknown fields first, the known ones over them. */
export const serialize = (settings, extra = {}) => JSON.stringify({ ...(isObj(extra) ? extra : {}), ...sanitize(settings).settings });

// ---------------------------------------------------------------- browser part
const localStore = () => ({
  get(k) { try { return globalThis.localStorage ? globalThis.localStorage.getItem(k) : null; } catch { return null; } },
  set(k, v) { try { if (!globalThis.localStorage) return false; globalThis.localStorage.setItem(k, v); return true; } catch { return false; } },
});

/** createSettings({ storage, key }) → store. storage = { get(key) → string|null, set(key, text) → bool } (localStorage behind
 *  try/catch by default). store.get() → a copy of the settings; store.state → how the stored value read (parseSettings);
 *  store.readOnly → the stored value is another version's ("other"): never written; store.set(patch) → the new settings,
 *  written whole (the user's change); store.reset() → the defaults, written; store.onChange(fn) → off(); store.saved → whether
 *  the last write reached the storage (false while readOnly). */
export function createSettings({ storage = localStore(), key = SETTINGS_KEY } = {}) {
  let raw = null;
  try { raw = storage.get(key); } catch { raw = null; }
  const first = parseSettings(raw);
  let cur = first.settings, extra = first.extra;
  const subs = new Set();
  const readOnly = first.state === "other";
  const store = {
    state: first.state,
    bad: first.bad || [],
    readOnly,
    saved: false,
    written: false,   // a write was tried (the form's note waits for one before saying it failed)
    get: () => ({ ...cur, pads: { ...cur.pads } }),
    set(patch) {
      const next = mergeSettings(cur, patch);
      cur = next;
      let ok = false;
      if (!readOnly) try { ok = storage.set(key, serialize(cur, extra)) !== false; } catch { ok = false; }
      store.saved = ok; store.written = true;
      for (const f of subs) try { f(store.get()); } catch {}
      return store.get();
    },
    reset() { extra = {}; cur = sanitize({}).settings; return store.set({}); },
    onChange(fn) { subs.add(fn); return () => subs.delete(fn); },
  };
  return store;
}

// the Arabic words of the form (HTML over the scene, never in it)
const AR = {
  title: "الإعدادات",
  yoke: "المقود تحت الإبهام", yokeLeft: "الأيسر", yokeRight: "الأيمن",
  size: "حجم الأزرار", szSmall: "صغير", szNormal: "عادي", szLarge: "كبير", clear: "شفافية الأزرار",
  ctl: "التحكم", overlay: "أظهر أدوات اللمس فوق القمرة أثناء الطيران", gamepad: "استعمل ذراع ألعاب (Gamepad) إذا كان موصولاً",
  help: "المساعدة", autoRudder: "الدفة التلقائية: تبقي كرة الانزلاق في الوسط بالجو", sens: "حساسية المقود قرب الوسط",
  sensLow: "منخفضة (أنعم)", sensNormal: "عادية", sensHigh: "عالية (مباشرة)", invert: "اعكس محور الخشم (للأعلى = سحب المقود)",
  sound: "الصوت", volume: "مستوى الصوت", muted: "اكتم الصوت",
  device: "الجهاز", quality: "جودة الرسم", qAuto: "تلقائية", qLow: "منخفضة (أسرع)", qHigh: "عالية",
  aids: "المساعدة في المهمات", aAll: "كاملة: تنبيهات المدرّب وتذكيره و«خذني إليه»", aSome: "بعضها: التنبيهات و«خذني إليه»، بلا تذكير",
  aNone: "بلا مساعدة (الدرجة S تحتاجها بلا تذكير ولا «خذني إليه»)",
  when: "الوقت", time: "وقت الطيران (أضواء المطار تشتغل بالغسق والليل)", tDay: "نهار", tDusk: "غسق", tNight: "ليل",
  reset: "أعد الإعدادات الأصلية", close: "أغلق",
  unsaved: "تعذّر حفظ الإعدادات في هذا المتصفح: ستبقى لهذه الجلسة فقط.",
  other: "الإعدادات المحفوظة في هذا المتصفح من نسخة أخرى من اللعبة، فلن نكتب فوقها: تغييراتك هنا لهذه الجلسة فقط.",
};

/** settingsNote(store) → what the form's note says: "other" (the stored value is another version's, from the start), "unsaved"
 *  (a write was tried and did not reach the storage) or null. */
export function settingsNote(store) {
  if (store && store.readOnly) return "other";
  return store && store.written && !store.saved ? "unsaved" : null;
}

let formN = 0;   // UI: the ids of the forms on this page
/** settingsForm(root, store, { onClose }) → { el, destroy() }: the settings as a form (radio groups, check boxes, a select, the
 *  volume); every change is a user change (store.set, written at once). Pure DOM, no styles of its own beyond flight.css. */
export function settingsForm(root, store, { onClose } = {}) {
  const s = store.get();
  const id = "flset" + ++formN;
  const ck = (k, label) => `<label class="fl-set-row"><input type="checkbox" name="${k}"${s[k] ? " checked" : ""}> <span>${label}</span></label>`;
  const radio = (k, v, label) => `<label class="fl-set-row"><input type="radio" name="${k}" value="${v}"${s[k] === v ? " checked" : ""}> <span>${label}</span></label>`;
  // «شفافية»: the slider tells how clear the controls are, the setting how solid (1 − it); its steps meet the default and both ends
  const clear = (a) => Math.round((1 - a) * 100) / 100, pct = (x) => `${Math.round(x * 100)}%`;
  const opt = (v, label, cur) => `<option value="${v}"${cur === v ? " selected" : ""}>${label}</option>`;
  const el = document.createElement("form");
  el.className = "fl-set fl-ui";
  el.setAttribute("dir", "rtl"); el.setAttribute("lang", "ar");
  el.setAttribute("aria-labelledby", id + "-t");
  el.innerHTML = `<div class="fl-set-head"><h3 class="fl-set-t" id="${id}-t">${AR.title}</h3>${onClose ? `<button type="button" class="fl-x" data-close aria-label="${AR.close}">×</button>` : ""}</div>
<fieldset><legend>${AR.yoke}</legend>${radio("yokeSide", "left", AR.yokeLeft)}${radio("yokeSide", "right", AR.yokeRight)}</fieldset>
<fieldset><legend>${AR.ctl}</legend><label class="fl-set-row fl-set-col"><span>${AR.size}</span><select name="btnSize" dir="auto">${opt("small", AR.szSmall, s.btnSize)}${opt("normal", AR.szNormal, s.btnSize)}${opt("large", AR.szLarge, s.btnSize)}</select></label>
<label class="fl-set-row fl-set-col"><span>${AR.clear} <bdi dir="ltr" data-clear>${pct(clear(s.btnAlpha))}</bdi></span><input type="range" name="btnAlpha" min="${clear(ALPHA[1])}" max="${clear(ALPHA[0])}" step="0.03" value="${clear(s.btnAlpha)}" aria-valuetext="${pct(clear(s.btnAlpha))}" dir="auto"></label>
${ck("overlay", AR.overlay)}${ck("gamepad", AR.gamepad.replace("Gamepad", '<bdi dir="ltr">Gamepad</bdi>'))}</fieldset>
<fieldset><legend>${AR.help}</legend>${ck("autoRudder", AR.autoRudder)}
<label class="fl-set-row fl-set-col"><span>${AR.sens}</span><select name="yokeSens" dir="auto">${opt("low", AR.sensLow, s.yokeSens)}${opt("normal", AR.sensNormal, s.yokeSens)}${opt("high", AR.sensHigh, s.yokeSens)}</select></label>
${ck("invertPitch", AR.invert)}</fieldset>
<fieldset><legend>${AR.aids}</legend>${radio("aids", "all", AR.aAll)}${radio("aids", "some", AR.aSome)}${radio("aids", "none", AR.aNone)}</fieldset>
<fieldset><legend>${AR.sound}</legend><label class="fl-set-row fl-set-col"><span>${AR.volume} <bdi dir="ltr" data-vol>${Math.round(s.volume * 100)}%</bdi></span><input type="range" name="volume" min="0" max="1" step="0.05" value="${s.volume}" dir="auto"></label>${ck("muted", AR.muted)}</fieldset>
<fieldset><legend>${AR.when}</legend><label class="fl-set-row fl-set-col"><span>${AR.time}</span><select name="time" dir="auto">${opt("day", AR.tDay, s.time)}${opt("dusk", AR.tDusk, s.time)}${opt("night", AR.tNight, s.time)}</select></label></fieldset>
<fieldset><legend>${AR.device}</legend><label class="fl-set-row fl-set-col"><span>${AR.quality}</span><select name="quality" dir="auto">${opt("auto", AR.qAuto, s.quality)}${opt("low", AR.qLow, s.quality)}${opt("high", AR.qHigh, s.quality)}</select></label></fieldset>
<p class="fl-set-note" data-note hidden></p>
<button type="button" class="btn ghost fl-set-reset" data-reset>${AR.reset}</button>`;
  const note = el.querySelector("[data-note]");
  const after = () => { const k = settingsNote(store); note.hidden = !k; note.textContent = k ? AR[k] : ""; };
  after();
  const read = (f) => {
    const n = f.name;
    if (f.type === "checkbox") return { [n]: f.checked };
    if (f.type === "radio") return f.checked ? { [n]: f.value } : null;
    if (f.type === "range") return { [n]: n === "btnAlpha" ? clear(Number(f.value)) : Number(f.value) };
    return { [n]: f.value };
  };
  // the percentages beside the two sliders
  const told = (d) => {
    el.querySelector("[data-vol]").textContent = pct(d.volume);
    const c = pct(clear(d.btnAlpha)); el.querySelector("[data-clear]").textContent = c; el.elements.btnAlpha.setAttribute("aria-valuetext", c);
  };
  const onInput = (e) => {
    const f = e.target;
    if (!f || !f.name) return;
    const p = read(f);
    if (!p) return;
    told(store.set(p));
    after();
  };
  el.addEventListener("change", onInput);
  el.addEventListener("input", (e) => { if (e.target && e.target.type === "range") onInput(e); });
  el.addEventListener("submit", (e) => e.preventDefault());
  el.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]")) { onClose && onClose(); return; }
    if (e.target.closest("[data-reset]")) {
      const d = store.reset();
      for (const f of el.elements) {
        if (!f.name) continue;
        if (f.type === "checkbox") f.checked = !!d[f.name];
        else if (f.type === "radio") f.checked = d[f.name] === f.value;
        else f.value = String(f.name === "btnAlpha" ? clear(d.btnAlpha) : d[f.name]);
      }
      told(d);
      after();
    }
  });
  root.append(el);
  return { el, destroy() { el.remove(); } };
}
