// The play screen's own overlay (docs/cockpit-restore-contract.md §5): the buttons in the two upper corners, the stage's one line at the
// top centre with the student's own button under it, the small read-outs of the outside views, the pause card and the turn screen. The
// yoke, the levers and the rudder are controls.js; the words of the coach and the toasts are main.js. Its looks: play.css.
//
//   createPlayHud({ root, onAct, desktop, hasFull }) → { el, set(state), boxes(), resize(w, h), destroy() }
//     root      the stage (positioned, the whole frame); every tap goes through the overlay but on its buttons and its cards
//     onAct(name, event)   called inside the tap itself, so that full screen may be asked for in it. name: exit, pause, resume, hide, cam,
//               radio, map, full, walk, mute, settings, list, keys, restart, tick, take. Nothing here changes the flight: the page does
//               what it is told and says how things stand with set(). («المفاتيح» opens its list here too; keys is only a report)
//     desktop   the keyboard's list on the pause card; hasFull = the browser has full screen here: only then is its button there
//   set({ … })  called every frame with what is known; a key left out keeps its value, and only what changed is written (no layout is read)
//     paused, cam ("cockpit" | "chase" | "tower"), camName («من المقعد»), radioOpen, mapOpen, hidden, full, muted, canWalk, hasList
//     objective   ready HTML of the line, or null · tick   the words of the student's own button («تم», «أكّد») or null · take   «خذني إليه» shows
//     read        { ias_kt, alt_ft, hdg_deg, rpm, flaps } or null: shown only when given (the outside views)
//     edge        { t, r, b, l } the safe area in px · turn   the turn screen shows
//     what        what is flown (HTML: the mission's name, or the start's), said on the pause card; mission = its «ابدأ المهمة من جديد»
//     card        false = paused without the card (its settings are open, the walk-around, an end card); left out = the card shows when paused
//     aim         px from the left where the runway's far end stands in the seat view (aimX(rig.fly)); null = a careful guess
//     stand       the compass's box in the seat view (place.js standOf): the student's button stands beside it; null = where a phone has it
//     invert      the setting «invertPitch», for the words of the list of keys · alpha   the setting btnAlpha (0.35–0.95)
//   boxes() → { exit, pause, hide, cam, radio, map, full, line, tick, take, read, card, turn } of what shows now, { x, y, w, h } from the root's
//     corner: for the tests and for placing words. It reads the layout: not every frame
//
//   hudBoxes({ w, h, edge, full, seat, aim, stand, read, acts: [w of «أكّد», w of «خذني إليه»] }) → the corners' boxes and the middle's room, without a DOM (Node: tests/sim/playhud.test.mjs)
//   readOut(read) → [[key, number, unit]] · keysHTML({ invert }) · cardHTML(…) · turnHTML
//
// The corners are physical and never mirrored: the way out is at the right, the camera at the left, in both languages.

import { esc } from "./ui.js";
import { project } from "./flyframe.js";

// UI constants (px, parts, ms; not aircraft numbers)
export const BTN = 44, EDGE = 8, GAP = 6;
export const LINE_SEAT = 300, LINE_OUT = 460;   // the widest the line may be, from the seat and outside
export const READ_W = 322;                       // the read-outs' row (play.css gives its columns)
const ROOM_MIN = 160;          // a middle narrower than this: the line goes under the corners (an upright window)
const AIM = [0.26, 0.31];      // where the runway's far end stands from the seat, a part of the stage's width (flyframe.js, the stages lying down)
const CLEAR = 12;              // the line keeps this far from it
export const LINE_FRESH_MS = 7000;   // a new line too long for its room shows whole, on two lines, for this long; then it is one line again
const LINE_PX = [14, 12], PAD = 22;      // the line's letters, the smallest they get to stay on one line; its padding and borders (play.css)
const TICK_W = 64, TAKE_W = 84;                  // the student's buttons, about as wide as their words make them (measured once they stand)
const STAND = [0.505, 0.6], SHORT = 480;         // the compass on a phone on its side, parts of the stage's width: there it stands as high as those buttons

/** Where the runway's far end stands from the seat, px from the stage's left; frame = flyFrame()'s (rig.fly) */
export const aimX = (frame) => { const q = frame && project(frame, frame.w, frame.h, [frame.pos[0], frame.pos[1], -1e6]); return q ? q[0] : null; };

/** The boxes of the corner buttons and the room of the middle, for a stage of w × h px. full: its button is wanted. It is null where a
 *  fourth button would come near the runway's end (a small phone): the pause card has it there. drop: what stands under the line begins under the corners. */
export function hudBoxes({ w, h, edge = null, full = false, seat = true, aim = null, stand = null, read = false, acts = [0, 0] }) {
  const e = { t: 0, r: 0, b: 0, l: 0, ...(edge || {}) }, y = e.t + EDGE, L = e.l + EDGE, R = w - e.r - EDGE, step = BTN + GAP;
  const at = (x) => ({ x, y, w: BTN, h: BTN }), row = (n) => n * BTN + (n - 1) * GAP;
  const near = aim == null ? AIM[0] * w : aim, far = aim == null ? AIM[1] * w : aim;
  const out = { exit: at(R - BTN), pause: at(R - BTN - step), hide: at(R - BTN - 2 * step), cam: at(L), radio: at(L + step), map: at(L + 2 * step),
    full: full && L + row(4) + GAP <= near ? at(L + 3 * step) : null };
  const c = w / 2, side = Math.min(c - L, R - c), left = (out.full || out.map).x + BTN;
  const room = 2 * (Math.min(c - left, out.hide.x - c) - EDGE), beside = seat ? Math.min(LINE_SEAT, room, 2 * (c - far - CLEAR)) : Math.min(LINE_OUT, room);
  const low = beside < ROOM_MIN;
  // the student's buttons under the line: where the compass stands that high they go beside it, on the side away from the runway if that has the
  // room; where neither side holds both, one on each side of it (split = the room left between them)
  let dx = 0, split = 0; const [tw, kw] = acts, all = tw + kw + (tw && kw ? GAP : 0);
  if (seat && !low && all) {
    const s = stand || (h < SHORT ? { x: STAND[0] * w, y: y + BTN, w: (STAND[1] - STAND[0]) * w, h: BTN } : null), top = y + 28 + GAP;
    if (s && s.y < top + BTN && s.y + s.h > top && s.x < c + all / 2 && s.x + s.w > c - all / 2) {
      const a = [s.x + s.w + GAP, out.hide.x - EDGE], b = [far + CLEAR, s.x - GAP], fit = [a, b].find(([p, q]) => q - p >= all);
      if (fit) dx = Math.round((fit === a ? fit[0] + all / 2 : fit[1] - all / 2) - c);
      else if (tw && kw) { split = Math.round(s.w + 2 * GAP); dx = Math.round(s.x + s.w / 2 - c); }
    }
  }
  return { ...out, low, mid: { x: c - side, y: low ? y + step : y, w: 2 * side }, lineW: Math.round(low ? Math.min(seat ? LINE_SEAT : LINE_OUT, 2 * side) : beside), drop: !low && read && room < READ_W, dx, split };
}

const NF = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const READ = [["ias_kt", "السرعة", "kt"], ["alt_ft", "الارتفاع", "ft"], ["hdg_deg", "الاتجاه", "°"], ["rpm", "الدورات", "rpm"], ["flaps", "القلابات", "°"]];
// a compass heading: three digits, north is 360
const hdg = (x) => String(((Math.round(x) % 360) + 360) % 360 || 360).padStart(3, "0");
// what a read-out shows, rounded to what a glance needs: the altitude and the revolutions by tens
const shown = (k, x) => (typeof x === "string" ? x : !Number.isFinite(x) ? "–" : k === "hdg_deg" ? hdg(x) : NF.format(k === "alt_ft" || k === "rpm" ? Math.round(x / 10) * 10 || 0 : Math.round(x) || 0));
export const readOut = (r) => READ.map(([k, , unit]) => { const s = shown(k, r[k]); return [k, s, s === "–" || typeof r[k] === "string" ? "" : unit]; });

const svg = (d, more = "") => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"${more}>${d}</svg>`;
const LINE = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
const ICON = {
  exit: svg(`<path d="M14 4.5H6.5a1.5 1.5 0 0 0-1.5 1.5v12a1.5 1.5 0 0 0 1.5 1.5H14M10 12h10M16.5 8.5 20 12l-3.5 3.5" ${LINE}/>`),
  pause: svg('<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/>'),
  play: svg('<path d="M8 5l11 7-11 7z"/>'),
  cam: svg('<path d="M3 7h12v10H3zM16 10.5l5-3v9l-5-3z"/>'),
  radio: svg('<path d="M12 3a8 8 0 0 0-8 8v6a2 2 0 0 0 2 2h2.5v-7H6v-1a6 6 0 0 1 12 0v1h-2.5v7H18a2 2 0 0 0 2-2v-6a8 8 0 0 0-8-8z"/>'),
  map: svg(`<path d="M9 5 3.5 7v12L9 17l6 2 5.5-2V5L15 7zM9 5v12M15 7v12" ${LINE}/>`),
  eye: svg(`<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" ${LINE}/><circle cx="12" cy="12" r="2.8"/>`),
  hide: svg(`<path d="M4 4l16 16M9.5 6A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-3 3.6M6 7.7A15.5 15.5 0 0 0 2.5 12S6 18.5 12 18.5a9.5 9.5 0 0 0 4-.9" ${LINE}/>`),
  full: svg(`<path d="M4.5 9.5v-5h5M14.5 4.5h5v5M19.5 14.5v5h-5M9.5 19.5h-5v-5" ${LINE}/>`),
  small: svg(`<path d="M9.5 4.5v5h-5M19.5 9.5h-5v-5M14.5 19.5v-5h5M4.5 14.5h5v5" ${LINE}/>`),
  snd: svg(`<path d="M3 9h4l5-4v14l-5-4H3z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" ${LINE}/>`),
  mute: svg(`<path d="M3 9h4l5-4v14l-5-4H3z"/><path d="M15.5 9.5l5 5M20.5 9.5l-5 5" ${LINE}/>`),
  list: svg(`<path d="M10 6.5h10M10 12h10M10 17.5h10M4 6.5l1.3 1.3L7.5 5.5M4 12l1.3 1.3L7.5 11M4 17.5l1.3 1.3 2.2-2.3" ${LINE}/>`),
  walk: svg('<circle cx="13" cy="4.5" r="2"/><path d="M11 8.5l-3 3v4h2v-3l1.5-1.5 1 4-2.5 6h2.3l2.2-5 1.5 2v3h2v-3.8l-2.2-3.2.7-3 1.3 1.6 2.7.6v-2l-1.9-.4-2.4-3a1.8 1.8 0 0 0-1.6-.7z"/>'),
  set: svg('<path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="9" cy="7" r="2.5"/><circle cx="15" cy="12" r="2.5"/><circle cx="8" cy="17" r="2.5"/>'),
  keys: svg(`<rect x="2.5" y="6" width="19" height="12" rx="2" ${LINE}/><path d="M6 10h.01M9 10h.01M12 10h.01M15 10h.01M18 10h.01M6 14h.01M18 14h.01M9 14h6" ${LINE}/>`),
  again: svg(`<path d="M5 12a7 7 0 1 0 2.3-5.2M5 4v4h4" ${LINE}/>`),
};

// The keyboard (controls.js KEYS, and the page's own M, R, H, F and Escape): [the codes, the caps, what they do]. The first two swap their
// words with the setting «invertPitch» (tests/sim/playhud.test.mjs: every key of controls.js is here)
const NOSE = ["المقود للأمام: الأنف ينزل", "المقود للوراء: الأنف يصعد"];
export const KEYS = [
  [["ArrowUp", "KeyW"], ["↑", "W"], NOSE[0]], [["ArrowDown", "KeyS"], ["↓", "S"], NOSE[1]],
  [["ArrowLeft", "KeyA"], ["←", "A"], "المقود لليسار"], [["ArrowRight", "KeyD"], ["→", "D"], "المقود لليمين"],
  [["KeyZ", "Comma"], ["Z", ","], "الدفة لليسار"], [["KeyX", "Period"], ["X", "."], "الدفة لليمين"],
  [["PageUp", "F3"], ["PgUp", "F3"], "الخانق: زيادة"], [["PageDown", "F2"], ["PgDn", "F2"], "الخانق: تقليل"],
  [["F6"], ["F6"], "القلابات: درجة لفوق"], [["F7"], ["F7"], "القلابات: درجة لتحت"], [["F5"], ["F5"], "القلابات: ترتفع كلها"], [["F8"], ["F8"], "القلابات: تنزل كلها"],
  [["Home"], ["Home"], "الموازنة: الأنف لتحت"], [["End"], ["End"], "الموازنة: الأنف لفوق"],
  [["KeyB"], ["B"], "الفرامل، ما دام المفتاح مضغوطاً"], [["Shift+KeyB"], ["Shift", "B"], "فرامل الوقوف"],
  [["KeyP"], ["P"], "إيقاف مؤقت"], [["KeyC"], ["C"], "الكاميرا"], [["KeyM"], ["M"], "الخريطة"], [["KeyR"], ["R"], "الراديو"],
  [["KeyH"], ["H"], "إخفاء الأزرار وإظهارها"], [["KeyF"], ["F"], "الشاشة الكاملة"], [["Escape"], ["Esc"], "كمّل الطيران، أو اخرج من الشاشة الكاملة"],
];
export function keysHTML({ invert = false } = {}) {
  const what = (t) => (invert && NOSE.includes(t) ? `${t.split(":")[0]}:${NOSE[1 - NOSE.indexOf(t)].split(":")[1]}` : t);
  return `<dl class="fl-ph-keys">${KEYS.map(([codes, caps, t]) => `<div><dt dir="ltr">${caps.map((c) => `<kbd>${esc(c)}</kbd>`).join(codes[0].startsWith("Shift+") ? "+" : " ")}</dt><dd>${what(t)}</dd></div>`).join("")}</dl>`;
}

const tool = (act, icon, name, why = "") => `<button type="button" class="btn ghost" data-act="${act}">${icon}${why ? `<span><span>${name}</span>${why}</span>` : `<span>${name}</span>`}</button>`;
/** The pause card: the way on first, then what the page allows (set() hides «قائمة المهمة» with no mission; «الجولة» stays in its place and says why it cannot be opened now) */
export function cardHTML({ desktop = false, hasFull = false } = {}) {
  return `<div class="fl-ph-page" data-page="main"><h2 id="flPhT" tabindex="-1">إيقاف مؤقت</h2><p class="fl-ph-what" hidden></p><p class="fl-ph-now" hidden></p>
<button type="button" class="btn fl-ph-go" data-act="resume">${ICON.play}<span>كمّل</span></button>
<div class="fl-ph-grid">${tool("list", ICON.list, "قائمة المهمة")}${tool("walk", ICON.walk, "الجولة حول الطائرة", "<small hidden>على الأرض والمحرك متوقف</small>")}${tool("mute", ICON.snd, "اكتم الصوت")}${tool("settings", ICON.set, "الإعدادات")}${desktop ? tool("keys", ICON.keys, "المفاتيح") : ""}${hasFull ? tool("full", ICON.full, "الشاشة الكاملة") : ""}</div>
<div class="fl-ph-grid fl-ph-last">${tool("restart", ICON.again, "أعد من البداية")}${tool("exit", ICON.exit, "خروج")}</div><p class="fl-ph-edu">للاستخدام التعليمي فقط، وليس للتشغيل أو الصيانة.</p></div>
<div class="fl-ph-page" data-page="keys" hidden></div>`;
}

/** The turn screen (an upright phone or tablet, contract §5): a phone's outline upright, and the same phone lying down (it turns, where
 *  motion is wanted), with the arrow of the way round */
export const turnHTML = `<div class="fl-ph-turnbox"><svg class="fl-ph-turnart" viewBox="0 0 120 120" aria-hidden="true" focusable="false"><rect class="fl-ph-was" x="43" y="28" width="34" height="64" rx="6"/><g class="fl-ph-phone"><rect x="28" y="43" width="64" height="34" rx="6"/><path d="M84 56v8"/></g><path class="fl-ph-arc" d="M88 20a46 46 0 0 1 17 21M106.5 29.5 105.5 41.5 94 38"/></svg><h2 id="flTurnT">دوّر جهازك بالعرض</h2><p id="flTurnD">الطيران متوقف إلى أن تدوّره.</p><button type="button" class="btn ghost" data-act="exit">خروج</button></div>`;

export function createPlayHud({ root, onAct = () => {}, desktop = false, hasFull = false } = {}) {
  const doc = root.ownerDocument, el = doc.createElement("div"), wantFull = hasFull;
  el.className = "fl-ph"; el.setAttribute("dir", "ltr");
  const b = (act, name, icon, more = "") => `<button type="button" class="fl-ph-b" data-act="${act}" data-b="${act}" aria-label="${name}" title="${name}"${more}>${icon}</button>`;
  const read = READ.map(([k, name, unit]) => `<div data-r="${k}"><dt>${name}</dt><dd><bdi dir="ltr"><b>–</b><i data-u="${unit}"></i></bdi></dd></div>`).join("");
  el.innerHTML = `<div class="fl-ph-bar" role="group" aria-label="أدوات الطيران">${b("cam", "الكاميرا", ICON.cam)}${b("radio", "الراديو (R)", ICON.radio, ' aria-pressed="false"')}${b("map", "الخريطة (M)", ICON.map, ' aria-pressed="false"')}${wantFull ? b("full", "الشاشة الكاملة (F)", ICON.full, ' aria-pressed="false"') : ""}${b("hide", "إخفاء الأزرار (H)", ICON.hide, ' aria-pressed="false"')}${b("pause", "إيقاف مؤقت (P)", ICON.pause)}${b("exit", "خروج", ICON.exit)}</div>
<div class="fl-ph-mid" dir="rtl" lang="ar"><div class="fl-ph-top"><p class="fl-ph-line" role="status" hidden></p></div><dl class="fl-ph-read" hidden>${read}</dl><div class="fl-ph-acts"><button type="button" class="fl-ph-tick" data-act="tick" hidden></button><button type="button" class="fl-ph-take" data-act="take" hidden>خذني إليه</button></div></div>
<div class="fl-ph-veil" hidden><div class="fl-ph-card" role="dialog" aria-modal="true" aria-labelledby="flPhT" dir="rtl" lang="ar">${cardHTML({ desktop, hasFull: wantFull })}</div></div>
<div class="fl-ph-turn" role="alertdialog" aria-modal="true" aria-labelledby="flTurnT" aria-describedby="flTurnD" dir="rtl" lang="ar" hidden>${turnHTML}</div>`;
  root.append(el);
  const $ = (q) => el.querySelector(q), btn = Object.fromEntries([...el.querySelectorAll("[data-b]")].map((x) => [x.dataset.b, x]));
  const bar = $(".fl-ph-bar"), mid = $(".fl-ph-mid"), top = $(".fl-ph-top"), line = $(".fl-ph-line"), readEl = $(".fl-ph-read"), tick = $(".fl-ph-tick"), take = $(".fl-ph-take"), acts = $(".fl-ph-acts"), veil = $(".fl-ph-veil"), card = $(".fl-ph-card"), now = $(".fl-ph-now"), what = $(".fl-ph-what"), turn = $(".fl-ph-turn"), grid = $(".fl-ph-grid");
  const cell = Object.fromEntries(READ.map(([k]) => { const x = el.querySelector(`[data-r="${k}"]`); return [k, { n: x.querySelector("b"), u: x.querySelector("i"), was: null }]; }));
  const cards = Object.fromEntries([...card.querySelectorAll("[data-act]")].map((x) => [x.dataset.act, x])), pages = { main: card.querySelector('[data-page="main"]'), keys: card.querySelector('[data-page="keys"]') };
  const st = { paused: false, cam: "cockpit", camName: "", radioOpen: false, mapOpen: false, hidden: false, full: false, muted: false, canWalk: false, hasList: false, what: "", mission: false, objective: null, tick: null, take: false, turn: false, card: null, aim: null, stand: null, invert: false, alpha: null };
  const edge = { t: 0, r: 0, b: 0, l: 0 };
  let size = [el.clientWidth || root.clientWidth || 0, el.clientHeight || root.clientHeight || 0], hasRead = false, reading = null, laid = "", lineW = 0, freshT = 0, fitT = 0, actsT = 0, actsOf = "|false", wide = [0, 0], modal = "", back = null, dead = false;

  // ---- writing only what changed. It is compared with what was written, not with what stands there: in English i18n.js has put its words over ours
  const wrote = new Map(), once = (x, k, v) => { let m = wrote.get(x); if (!m) wrote.set(x, m = {}); return m[k] === v ? false : ((m[k] = v), true); };
  const put = (x, k, v) => { if (once(x, k, v)) x.setAttribute(k, v); };
  const text = (x, t) => { if (once(x, "text", t)) x.textContent = t; };
  const name = (x, t, key = "") => { const s = key ? `${t} (${key})` : t; put(x, "aria-label", s); put(x, "title", s); };
  const show = (x, on) => {
    if (x.hidden === !on) return;
    if (!on && x === doc.activeElement) btn.pause.focus({ preventScroll: true });   // the button that had the focus goes: the keyboard stays on the screen
    x.hidden = !on;
  };
  const icon = (x, id) => { if (once(x, "icon", id)) x.querySelector("svg").outerHTML = ICON[id]; };
  const label = (x, t) => text(x.querySelector("span"), t);

  function layout() {
    const [w, h] = size; if (!w || !h) return;
    const key = `${st.tick || ""}|${!!st.take}`; if (key !== actsOf) { actsOf = key; wide = [st.tick ? TICK_W : 0, st.take ? TAKE_W : 0]; if (key !== "|false") actsSoon(); }
    const seat = st.cam === "cockpit", aim = Number.isFinite(st.aim) ? Math.round(st.aim) : null, sig = [w, h, edge.t, edge.r, edge.b, edge.l, seat, aim, hasRead, wide, st.stand && [st.stand.x, st.stand.y, st.stand.w, st.stand.h].map(Math.round)].join();
    if (sig === laid) return; laid = sig;
    const B = hudBoxes({ w, h, edge, full: wantFull, seat, aim, stand: st.stand, read: hasRead, acts: wide });
    for (const k in btn) { const q = B[k]; btn[k].hidden = !q; if (q) { btn[k].style.left = `${q.x}px`; btn[k].style.top = `${q.y}px`; } }
    mid.style.left = `${B.mid.x}px`; mid.style.top = `${B.mid.y}px`; mid.style.width = `${B.mid.w}px`;
    line.style.maxWidth = `${B.lineW}px`; top.toggleAttribute("data-drop", B.drop); acts.style.translate = B.dx ? `${B.dx}px 0` : "";
    acts.toggleAttribute("data-split", !!B.split); acts.style.columnGap = B.split ? `${B.split}px` : "";
    if (lineW !== B.lineW) { lineW = B.lineW; fitSoon(false); }
    for (const k of ["t", "r", "b", "l"]) el.style.setProperty(`--e${k}`, `${edge[k]}px`);
  }

  // the buttons' own widths, once their words stand (in English they are longer): one look for each new button, in the next frame
  const actsSoon = () => { cancelAnimationFrame(actsT); actsT = requestAnimationFrame(() => { if (!dead) { wide = [tick.offsetWidth, take.offsetWidth]; layout(); } }); };
  // the line in one line: its letters get smaller for it, down to a size that is still read. One look at the layout for each new line, in the
  // next frame (in English the words are there by then); one too long even so is shown whole on two lines first
  const fitSoon = (fresh) => { cancelAnimationFrame(fitT); fitT = requestAnimationFrame(() => {
    if (dead || line.hidden) return;
    clearTimeout(freshT); line.removeAttribute("data-fresh"); line.style.fontSize = `${LINE_PX[0]}px`;
    const q = doc.createRange(); q.selectNodeContents(line);
    const need = Math.ceil(q.getBoundingClientRect().width), has = lineW - PAD, px = Math.floor((LINE_PX[0] * has * 2) / Math.max(1, need)) / 2;
    line.style.fontSize = `${Math.max(LINE_PX[1], Math.min(LINE_PX[0], px))}px`;
    if (fresh && px < LINE_PX[1]) { line.setAttribute("data-fresh", ""); freshT = setTimeout(() => line.removeAttribute("data-fresh"), LINE_FRESH_MS); }
  }); };

  // ---- a card over the flight: the focus goes into it and comes back; Tab stays in it
  function open(which) {
    if (which === modal) return;
    const was = modal; modal = which;
    veil.hidden = which !== "card"; turn.hidden = which !== "turn"; bar.inert = mid.inert = !!which;
    if (which !== "card") page("main");
    const a = doc.activeElement;
    if (which) { if (!was) back = a && a !== doc.body && (el.contains(a) || root.contains(a)) ? a : null; (which === "card" ? cards.resume : turn.querySelector("[data-act]")).focus({ preventScroll: true }); }
    else if (!a || a === doc.body || el.contains(a)) { (back && back.isConnected && !back.hidden && !veil.contains(back) ? back : btn.pause).focus({ preventScroll: true }); back = null; }
  }
  function page(p) {
    if (pages[p].hidden === false) return false;
    if (p === "keys") pages.keys.innerHTML = `<div class="fl-ph-head"><h2 tabindex="-1">المفاتيح</h2><button type="button" class="btn ghost" data-page-back>رجوع</button></div>${keysHTML({ invert: st.invert })}`;
    pages.main.hidden = p !== "main"; pages.keys.hidden = p !== "keys"; card.toggleAttribute("data-wide", p === "keys"); card.scrollTop = 0;
    return true;
  }

  function paint() {
    const { paused, hidden } = st;
    if (el.hasAttribute("data-hidden") !== !!hidden) el.toggleAttribute("data-hidden", !!hidden);
    icon(btn.pause, paused ? "play" : "pause"); name(btn.pause, paused ? "كمّل" : "إيقاف مؤقت", "P");
    icon(btn.hide, hidden ? "eye" : "hide"); name(btn.hide, hidden ? "إظهار الأزرار" : "إخفاء الأزرار", "H"); put(btn.hide, "aria-pressed", String(!!hidden));
    name(btn.cam, st.camName ? `الكاميرا: ${st.camName}` : "الكاميرا", "C");
    put(btn.radio, "aria-pressed", String(!!st.radioOpen)); put(btn.map, "aria-pressed", String(!!st.mapOpen));
    const fullName = st.full ? "الخروج من الشاشة الكاملة" : "الشاشة الكاملة";
    if (btn.full) { icon(btn.full, st.full ? "small" : "full"); name(btn.full, fullName, "F"); put(btn.full, "aria-pressed", String(!!st.full)); }
    if (cards.full) { icon(cards.full, st.full ? "small" : "full"); label(cards.full, fullName); }
    icon(cards.mute, st.muted ? "mute" : "snd"); label(cards.mute, st.muted ? "شغّل الصوت" : "اكتم الصوت");
    show(cards.list, !!st.hasList); if (cards.walk.disabled === !!st.canWalk) { cards.walk.disabled = !st.canWalk; cards.walk.querySelector("small").hidden = !!st.canWalk; }
    if (once(what, "html", st.what || "")) { what.innerHTML = st.what || ""; what.hidden = !st.what; }
    label(cards.restart, st.mission ? "ابدأ المهمة من جديد" : "أعد من البداية");
    put(grid, "data-n", String(grid.children.length - !st.hasList));
    const obj = st.objective || "";
    if (once(line, "html", obj)) {
      line.innerHTML = obj; line.hidden = !obj; now.innerHTML = obj; now.hidden = !obj;
      if (obj) fitSoon(true);
    }
    if (st.tick) text(tick, st.tick);
    show(tick, !!st.tick); show(take, !!st.take);
    if (st.alpha != null) el.style.setProperty("--ba", String(st.alpha));
    layout();
    open(st.turn ? "turn" : paused && st.card !== false ? "card" : "");
  }
  // the read-outs: the numbers are compared as they are rounded, and a text is written only when it changed
  function readings(r) {
    if (!!r !== hasRead) { hasRead = !!r; readEl.hidden = !r; layout(); }
    if (!r) return;
    for (const [k, , unit] of READ) {
      const c = cell[k], x = r[k], q = typeof x !== "number" ? x : k === "alt_ft" || k === "rpm" ? Math.round(x / 10) : Math.round(x);
      if (Object.is(q, c.was)) continue; c.was = q;
      const t = shown(k, x), u = t === "–" || typeof x === "string" ? "" : unit;
      if (c.n.textContent !== t) c.n.textContent = t;
      if (c.u.textContent !== u) c.u.textContent = u;
    }
  }
  function set(o) {
    if (dead || !o) return;
    let dirty = false;
    for (const k in o) {
      const v = o[k];
      if (k === "read") { reading = v || null; continue; }
      if (k === "edge") { for (const s in edge) { const x = Math.max(0, Number(v && v[s]) || 0); if (edge[s] !== x) { edge[s] = x; dirty = true; } } continue; }
      if (k in st && !Object.is(st[k], v)) { st[k] = v; dirty = true; }
    }
    if ("read" in o) readings(reading);
    if (dirty) paint();
  }

  // ---- taps and keys. What is pressed here is not a look round the scene (the stage listens for that under it)
  const on = (x, t, fn) => x.addEventListener(t, fn);
  on(el, "pointerdown", (e) => e.stopPropagation());
  on(el, "click", (e) => {
    e.stopPropagation();
    if (e.target.closest("[data-page-back]")) { page("main"); cards.keys.focus({ preventScroll: true }); return; }
    const x = e.target.closest("[data-act]"); if (!x) return;
    let act = x.dataset.act;
    if (act === "pause" && st.paused) act = "resume";
    if (act === "keys" && page("keys")) pages.keys.querySelector("[data-page-back]").focus({ preventScroll: true });
    onAct(act, e);
  });
  on(el, "keydown", (e) => {
    if (!modal) return;
    if (e.key === "Escape" && modal === "card") {
      e.preventDefault(); e.stopPropagation();
      if (!pages.keys.hidden) { page("main"); cards.keys.focus({ preventScroll: true }); } else onAct("resume", e);
    } else if (e.key === "Tab") {
      const all = [...(modal === "card" ? card : turn).querySelectorAll("button")].filter((x) => !x.hidden && !x.closest("[hidden]")), i = all.indexOf(doc.activeElement);
      const to = e.shiftKey ? (i <= 0 ? all.length - 1 : i - 1) : (i + 1) % all.length;
      e.preventDefault(); e.stopPropagation(); if (all[to]) all[to].focus();
    }
  });

  const RO = doc.defaultView && doc.defaultView.ResizeObserver;
  const resize = (w, h) => { if (dead || !(w > 0 && h > 0)) return; size = [Math.round(w), Math.round(h)]; layout(); };
  const ro = RO ? new RO(([r]) => resize(r.contentRect.width, r.contentRect.height)) : null;
  if (ro) ro.observe(el);
  paint();

  return {
    el, set, resize,
    boxes() {
      const o = el.getBoundingClientRect(), out = {}, box = (k, x) => { const r = x.getBoundingClientRect(); if (r.width && r.height && doc.defaultView.getComputedStyle(x).visibility !== "hidden") out[k] = { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height }; };
      for (const k in btn) box(k, btn[k]);
      for (const [k, x] of [["line", line], ["tick", tick], ["take", take], ["read", readEl], ["card", card], ["turn", turn]]) box(k, x);
      return out;
    },
    destroy() { if (dead) return; dead = true; clearTimeout(freshT); cancelAnimationFrame(fitT); cancelAnimationFrame(actsT); if (ro) ro.disconnect(); el.remove(); },
  };
}
